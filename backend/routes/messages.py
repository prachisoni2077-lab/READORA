from typing import NoReturn

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from dependencies import get_rag_service
from gemini_service import GeminiAPIError, GeminiConfigurationError
from database import get_db
from models import Chat, Document, Message, utc_now
from rag_service import RAGRetrievalError, RAGService
from schemas import (
    MessageCreate,
    MessageDeleteResponse,
    MessageRead,
    QuestionCreate,
    QuestionResponse,
    SourceCitationRead,
)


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


@router.post(
    "/chats/{chat_id}/questions",
    response_model=QuestionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_question(
    chat_id: int,
    payload: QuestionCreate,
    database: Session = Depends(get_db),
    rag_service: RAGService = Depends(get_rag_service),
) -> QuestionResponse:
    chat = _get_chat_or_404(database, chat_id)
    try:
        processed_documents = database.scalars(
            select(Document).where(
                Document.chat_id == chat_id,
                Document.processing_status == "processed",
            )
        ).all()
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    user_message = Message(
        chat_id=chat_id,
        role="user",
        content=payload.question,
    )
    try:
        database.add(user_message)
        chat.updated_at = utc_now()
        database.commit()
        database.refresh(user_message)
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    document_names = {
        document.id: document.filename for document in processed_documents
    }
    try:
        rag_answer = rag_service.answer_question(
            payload.question,
            chat_id,
            document_names,
        )
    except GeminiConfigurationError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini is not configured on this server.",
        ) from error
    except GeminiAPIError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini could not generate an answer.",
        ) from error
    except RAGRetrievalError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="PDF context could not be retrieved.",
        ) from error

    assistant_message = Message(
        chat_id=chat_id,
        role="assistant",
        content=rag_answer.answer,
    )
    chat.updated_at = utc_now()
    try:
        database.add(assistant_message)
        database.commit()
        database.refresh(assistant_message)
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    return QuestionResponse(
        user_message=MessageRead.model_validate(user_message),
        assistant_message=MessageRead.model_validate(assistant_message),
        sources=[
            SourceCitationRead(
                source_id=source.source_id,
                document_id=source.document_id,
                filename=source.filename,
                page_number=source.page_number,
            )
            for source in rag_answer.sources
        ],
    )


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
