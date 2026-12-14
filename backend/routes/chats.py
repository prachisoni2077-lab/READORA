import logging
from typing import NoReturn

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from chroma_service import ChromaService, ChromaStorageError
from database import get_db
from dependencies import get_chroma_service
from models import Chat, Document, utc_now
from schemas import ChatCreate, ChatDeleteResponse, ChatRead, ChatUpdate
from storage import resolve_upload_path


router = APIRouter(prefix="/chats", tags=["chats"])
logger = logging.getLogger(__name__)


def _raise_database_error(database: Session, error: SQLAlchemyError) -> NoReturn:
    database.rollback()
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="A database operation failed.",
    ) from error


def _get_chat_or_404(database: Session, chat_id: int) -> Chat:
    try:
        chat = database.get(Chat, chat_id)
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    if chat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat not found.",
        )
    return chat


@router.post("", response_model=ChatRead, status_code=status.HTTP_201_CREATED)
def create_chat(payload: ChatCreate | None = None, database: Session = Depends(get_db)) -> Chat:
    title = payload.title if payload is not None and payload.title is not None else "New chat"
    chat = Chat(title=title)
    try:
        database.add(chat)
        database.commit()
        database.refresh(chat)
    except SQLAlchemyError as error:
        _raise_database_error(database, error)
    return chat


@router.get("", response_model=list[ChatRead])
def list_chats(database: Session = Depends(get_db)) -> list[Chat]:
    try:
        return list(
            database.scalars(
                select(Chat).order_by(Chat.updated_at.desc(), Chat.id.desc())
            ).all()
        )
    except SQLAlchemyError as error:
        _raise_database_error(database, error)


@router.get("/{chat_id}", response_model=ChatRead)
def get_chat(chat_id: int, database: Session = Depends(get_db)) -> Chat:
    return _get_chat_or_404(database, chat_id)


@router.patch("/{chat_id}", response_model=ChatRead)
def update_chat(chat_id: int, payload: ChatUpdate, database: Session = Depends(get_db)) -> Chat:
    chat = _get_chat_or_404(database, chat_id)
    chat.title = payload.title
    chat.updated_at = utc_now()

    try:
        database.commit()
        database.refresh(chat)
    except SQLAlchemyError as error:
        _raise_database_error(database, error)
    return chat


@router.delete("/{chat_id}", response_model=ChatDeleteResponse)
def delete_chat(
    chat_id: int,
    database: Session = Depends(get_db),
    chroma_service: ChromaService = Depends(get_chroma_service),
) -> ChatDeleteResponse:
    chat = _get_chat_or_404(database, chat_id)
    try:
        document_paths = database.scalars(
            select(Document.file_path).where(Document.chat_id == chat_id)
        ).all()
        stored_paths = [
            path
            for file_path in document_paths
            if (path := resolve_upload_path(file_path)) is not None
        ]
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    try:
        chroma_service.delete_chat_chunks(chat_id)
    except ChromaStorageError as error:
        database.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not clean up chat vectors.",
        ) from error

    try:
        database.delete(chat)
        database.commit()
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    cleanup_failed = False
    for path in stored_paths:
        try:
            path.unlink(missing_ok=True)
        except OSError:
            cleanup_failed = True
            logger.exception("Could not remove an uploaded file while deleting chat %s.", chat_id)

    if cleanup_failed:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Chat was deleted, but one or more uploaded files could not be removed.",
        )
    return ChatDeleteResponse(message="Chat deleted successfully.")
