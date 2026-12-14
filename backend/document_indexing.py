import logging
from pathlib import Path

from chroma_service import ChromaService
from embedding_service import EmbeddingService
from pdf_extraction import PdfExtractionError, extract_pdf_text
from text_chunking import chunk_pdf_pages


logger = logging.getLogger(__name__)


class DocumentIndexingError(RuntimeError):
    pass


def index_pdf_document(
    file_path: Path,
    *,
    document_id: int,
    chat_id: int,
    embedding_service: EmbeddingService,
    chroma_service: ChromaService,
) -> int:
    try:
        pages = extract_pdf_text(file_path)
        chunks = chunk_pdf_pages(
            pages,
            document_id=document_id,
            chat_id=chat_id,
        )
        if not chunks:
            raise PdfExtractionError("PDF contains no text to index.")

        embedded_chunks = embedding_service.embed_chunks(chunks)
        if len(embedded_chunks) != len(chunks):
            raise DocumentIndexingError(
                "Embedding service returned a different number of chunks."
            )

        stored_ids = chroma_service.replace_document_chunks(
            document_id,
            chat_id,
            embedded_chunks,
        )
        if len(stored_ids) != len(chunks):
            raise DocumentIndexingError(
                "ChromaDB stored a different number of chunks than expected."
            )
        return len(stored_ids)
    except Exception as error:
        try:
            chroma_service.delete_document_chunks(document_id)
        except Exception as cleanup_error:
            logger.exception(
                "Could not clean up ChromaDB chunks for document %s after indexing failed.",
                document_id,
            )
            raise DocumentIndexingError(
                "PDF indexing failed and its ChromaDB data could not be cleaned up."
            ) from cleanup_error

        if isinstance(error, PdfExtractionError):
            raise
        if isinstance(error, DocumentIndexingError):
            raise
        raise DocumentIndexingError("Could not index the uploaded PDF.") from error
