from typing import NoReturn

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db
from models import Chat, Message, utc_now
from schemas import MessageCreate, MessageDeleteResponse, MessageRead


router = APIRouter(tags=["messages"])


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


@router.post(
    "/chats/{chat_id}/messages",
    response_model=MessageRead,
    status_code=status.HTTP_201_CREATED,
)
def create_message(
    chat_id: int,
    payload: MessageCreate,
    database: Session = Depends(get_db),
) -> Message:
    chat = _get_chat_or_404(database, chat_id)
    message = Message(chat_id=chat_id, role=payload.role, content=payload.content)

    try:
        database.add(message)
        database.flush()
        chat.updated_at = utc_now()
        database.commit()
        database.refresh(message)
    except SQLAlchemyError as error:
        _raise_database_error(database, error)
    return message


@router.get("/chats/{chat_id}/messages", response_model=list[MessageRead])
def list_messages(chat_id: int, database: Session = Depends(get_db)) -> list[Message]:
    _get_chat_or_404(database, chat_id)
    try:
        return list(
            database.scalars(
                select(Message)
                .where(Message.chat_id == chat_id)
                .order_by(Message.created_at.asc(), Message.id.asc())
            ).all()
        )
    except SQLAlchemyError as error:
        _raise_database_error(database, error)


@router.delete(
    "/messages/{message_id}",
    response_model=MessageDeleteResponse,
)
def delete_message(message_id: int, database: Session = Depends(get_db)) -> MessageDeleteResponse:
    try:
        message = database.get(Message, message_id)
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    if message is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Message not found.",
        )

    try:
        database.delete(message)
        database.commit()
    except SQLAlchemyError as error:
        _raise_database_error(database, error)
    return MessageDeleteResponse(message="Message deleted successfully.")
