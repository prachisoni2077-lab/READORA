import logging
from pathlib import Path
from typing import NoReturn
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from chroma_service import ChromaService, ChromaStorageError
from config import settings
from database import get_db
from dependencies import get_chroma_service, get_embedding_service
from document_indexing import DocumentIndexingError, index_pdf_document
from embedding_service import EmbeddingService
from models import Chat, Document, utc_now
from pdf_extraction import PdfExtractionError
from schemas import DocumentDeleteResponse, DocumentUploadResponse
from storage import resolve_upload_path


MAX_UPLOAD_SIZE = 20 * 1024 * 1024
UPLOAD_CHUNK_SIZE = 64 * 1024
PDF_HEADER_SCAN_SIZE = 1024

router = APIRouter(tags=["documents"])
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


def _remove_file(file_path: Path) -> None:
    try:
        file_path.unlink(missing_ok=True)
    except OSError as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not clean up the uploaded file.",
        ) from error


def _document_response(document: Document) -> DocumentUploadResponse:
    return DocumentUploadResponse(
        document_id=document.id,
        chat_id=document.chat_id,
        original_filename=document.filename,
        file_size=document.file_size,
        processing_status=document.processing_status,
        created_at=document.created_at,
    )


def _set_processing_status(
    database: Session,
    document: Document,
    processing_status: str,
) -> None:
    document.processing_status = processing_status
    try:
        database.commit()
    except SQLAlchemyError as error:
        _raise_database_error(database, error)


async def _save_pdf(file: UploadFile) -> tuple[str, Path, int]:
    try:
        upload_directory = settings.uploads_dir.resolve()
        upload_directory.mkdir(parents=True, exist_ok=True)
    except OSError as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Upload storage is unavailable.",
        ) from error

    stored_filename = f"{uuid4().hex}.pdf"
    file_path = upload_directory / stored_filename
    file_size = 0
    header = bytearray()
    file_created = False

    try:
        with file_path.open("xb") as destination:
            file_created = True
            while chunk := await file.read(UPLOAD_CHUNK_SIZE):
                file_size += len(chunk)
                if file_size > MAX_UPLOAD_SIZE:
                    raise HTTPException(
                        status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                        detail="PDF exceeds the 20 MB upload limit.",
                    )

                if len(header) < PDF_HEADER_SCAN_SIZE:
                    header.extend(chunk[: PDF_HEADER_SCAN_SIZE - len(header)])
                destination.write(chunk)

        if file_size == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )
        if b"%PDF-" not in header:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="Uploaded file is not a valid PDF.",
            )
    except HTTPException:
        if file_created:
            _remove_file(file_path)
        raise
    except OSError as error:
        if file_created:
            _remove_file(file_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not store the uploaded file.",
        ) from error

    return stored_filename, file_path, file_size


@router.post(
    "/chats/{chat_id}/documents",
    response_model=DocumentUploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    chat_id: int,
    file: UploadFile = File(...),
    database: Session = Depends(get_db),
    embedding_service: EmbeddingService = Depends(get_embedding_service),
    chroma_service: ChromaService = Depends(get_chroma_service),
) -> DocumentUploadResponse:
    try:
        chat = _get_chat_or_404(database, chat_id)
        raw_filename = (file.filename or "").replace("\\", "/")
        original_filename = raw_filename.rsplit("/", 1)[-1]
        if not original_filename or original_filename in {".", ".."}:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A filename is required.",
            )
        if len(original_filename) > 255:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Filename must be 255 characters or fewer.",
            )
        if Path(original_filename).suffix.lower() != ".pdf":
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="Only PDF files are supported.",
            )
        content_type = (file.content_type or "").partition(";")[0].strip().lower()
        if content_type not in {"", "application/pdf", "application/x-pdf", "application/octet-stream"}:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="Only PDF files are supported.",
            )

        stored_filename, file_path, file_size = await _save_pdf(file)
        document = Document(
            chat_id=chat.id,
            filename=original_filename,
            stored_filename=stored_filename,
            file_path=str(file_path),
            file_size=file_size,
            processing_status="uploaded",
        )

        try:
            database.add(document)
            database.flush()
            database.refresh(document)
            chat.updated_at = utc_now()
            database.commit()
        except SQLAlchemyError as error:
            database.rollback()
            _remove_file(file_path)
            _raise_database_error(database, error)

        _set_processing_status(database, document, "processing")
        try:
            indexed_chunk_count = await run_in_threadpool(
                index_pdf_document,
                file_path,
                document_id=document.id,
                chat_id=document.chat_id,
                embedding_service=embedding_service,
                chroma_service=chroma_service,
            )
        except (PdfExtractionError, DocumentIndexingError) as error:
            _set_processing_status(database, document, "failed")
            logger.warning(
                "Indexing failed for document %s: %s",
                document.id,
                error,
            )
        else:
            _set_processing_status(database, document, "processed")
            logger.info(
                "Indexed %d chunks for document %s.",
                indexed_chunk_count,
                document.id,
            )

        return _document_response(document)
    finally:
        await file.close()


@router.get(
    "/chats/{chat_id}/documents",
    response_model=list[DocumentUploadResponse],
)
def list_chat_documents(
    chat_id: int,
    database: Session = Depends(get_db),
) -> list[DocumentUploadResponse]:
    _get_chat_or_404(database, chat_id)
    try:
        documents = database.scalars(
            select(Document)
            .where(Document.chat_id == chat_id)
            .order_by(Document.created_at.desc(), Document.id.desc())
        ).all()
    except SQLAlchemyError as error:
        _raise_database_error(database, error)
    return [_document_response(document) for document in documents]


@router.delete(
    "/documents/{document_id}",
    response_model=DocumentDeleteResponse,
)
def delete_document(
    document_id: int,
    database: Session = Depends(get_db),
    chroma_service: ChromaService = Depends(get_chroma_service),
) -> DocumentDeleteResponse:
    try:
        document = database.get(Document, document_id)
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )

    file_path = resolve_upload_path(document.file_path)
    try:
        chroma_service.delete_document_chunks(document.id)
    except ChromaStorageError as error:
        database.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not clean up document vectors.",
        ) from error

    try:
        database.delete(document)
        database.commit()
    except SQLAlchemyError as error:
        _raise_database_error(database, error)

    if file_path is not None:
        _remove_file(file_path)
    return DocumentDeleteResponse(message="Document deleted successfully.")
