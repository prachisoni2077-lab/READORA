from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch

from fastapi import UploadFile
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from config import settings
from chroma_service import ChromaService
from embedding_service import EmbeddedChunk, EmbeddingService
from models import Base, Chat, Document
from pdf_extraction import (
    EncryptedPdfError,
    ExtractedPage,
    InvalidPdfError,
    NoExtractableTextError,
    extract_pdf_text,
)
from routes.documents import upload_document
from schemas import DocumentUploadResponse


def create_pdf(page_texts: list[str | None], password: str | None = None) -> bytes:
    writer = PdfWriter()
    font = DictionaryObject(
        {
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        }
    )
    font_reference = writer._add_object(font)

    for text in page_texts:
        page = writer.add_blank_page(width=72, height=72)
        if text is None:
            continue

        page[NameObject("/Resources")] = DictionaryObject(
            {
                NameObject("/Font"): DictionaryObject(
                    {NameObject("/F1"): font_reference}
                )
            }
        )
        content = DecodedStreamObject()
        content.set_data(f"BT /F1 12 Tf 10 50 Td ({text}) Tj ET".encode())
        page[NameObject("/Contents")] = writer._add_object(content)

    if password is not None:
        writer.encrypt(password)

    output = BytesIO()
    writer.write(output)
    return output.getvalue()


class PdfExtractionTests(unittest.TestCase):
    def test_extracts_text_with_one_based_page_numbers(self) -> None:
        with TemporaryDirectory() as temporary_directory:
            pdf_path = Path(temporary_directory) / "two-pages.pdf"
            pdf_path.write_bytes(create_pdf(["First page", "Second page"]))

            result = extract_pdf_text(pdf_path)

        self.assertEqual(
            result,
            [
                ExtractedPage(page_number=1, text="First page"),
                ExtractedPage(page_number=2, text="Second page"),
            ],
        )

    def test_rejects_pdf_with_no_extractable_text(self) -> None:
        with TemporaryDirectory() as temporary_directory:
            pdf_path = Path(temporary_directory) / "blank.pdf"
            pdf_path.write_bytes(create_pdf([None]))

            with self.assertRaises(NoExtractableTextError):
                extract_pdf_text(pdf_path)

    def test_rejects_corrupted_pdf(self) -> None:
        with TemporaryDirectory() as temporary_directory:
            pdf_path = Path(temporary_directory) / "corrupted.pdf"
            pdf_path.write_bytes(b"%PDF-1.4\nnot a valid PDF")

            with self.assertRaises(InvalidPdfError):
                extract_pdf_text(pdf_path)

    def test_rejects_encrypted_pdf_without_a_blank_password(self) -> None:
        with TemporaryDirectory() as temporary_directory:
            pdf_path = Path(temporary_directory) / "encrypted.pdf"
            pdf_path.write_bytes(create_pdf(["Secret text"], password="secret"))

            with self.assertRaises(EncryptedPdfError):
                extract_pdf_text(pdf_path)


class DocumentUploadExtractionTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.temporary_directory = TemporaryDirectory()
        self.addCleanup(self.temporary_directory.cleanup)

        self.uploads_directory = Path(self.temporary_directory.name) / "uploads"
        self.uploads_directory.mkdir()
        self.uploads_patch = patch.object(
            settings,
            "uploads_dir",
            self.uploads_directory,
        )
        self.uploads_patch.start()
        self.addCleanup(self.uploads_patch.stop)

        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)

        self.database = Session(self.engine)
        self.addCleanup(self.database.close)
        chat = Chat(title="Test chat")
        self.database.add(chat)
        self.database.commit()
        self.chat_id = chat.id

        self.chroma_service = ChromaService(
            Path(self.temporary_directory.name) / "chroma"
        )
        self.addCleanup(self.chroma_service.close)

        self.embedding_model = Mock()
        self.embedding_model.embed_documents.side_effect = lambda texts: [
            [1.0] + [0.0] * 383 for _ in texts
        ]
        self.embedding_patch = patch(
            "embedding_service._get_embedding_model",
            return_value=self.embedding_model,
        )
        self.embedding_patch.start()
        self.addCleanup(self.embedding_patch.stop)
        self.embedding_service = EmbeddingService()

    def upload(self, content: bytes) -> UploadFile:
        return UploadFile(
            file=BytesIO(content),
            filename="test.pdf",
        )

    async def upload_document(self, content: bytes) -> DocumentUploadResponse:
        return await upload_document(
            self.chat_id,
            self.upload(content),
            self.database,
            self.embedding_service,
            self.chroma_service,
        )

    async def test_successful_upload_is_marked_processed(self) -> None:
        response = await self.upload_document(create_pdf(["Readable text"]))

        document = self.database.get(Document, response.document_id)
        self.assertEqual(response.processing_status, "processed")
        self.assertIsNotNone(document)
        self.assertTrue(Path(document.file_path).is_file())
        stored_chunks = self.chroma_service.get_document_chunks(response.document_id)
        self.assertEqual(len(stored_chunks), 1)
        self.assertEqual(stored_chunks[0].text, "Readable text")
        self.assertEqual(
            stored_chunks[0].metadata,
            {
                "document_id": response.document_id,
                "chat_id": self.chat_id,
                "page_number": 1,
                "chunk_index": 0,
            },
        )
        self.assertEqual(len(stored_chunks[0].embedding), 384)

    async def test_empty_text_upload_is_retained_and_marked_failed(self) -> None:
        response = await self.upload_document(create_pdf([None]))

        document = self.database.get(Document, response.document_id)
        self.assertEqual(response.processing_status, "failed")
        self.assertIsNotNone(document)
        self.assertTrue(Path(document.file_path).is_file())
        self.assertEqual(
            self.chroma_service.get_document_chunks(response.document_id),
            [],
        )

    async def test_corrupted_upload_is_retained_and_marked_failed(self) -> None:
        response = await self.upload_document(b"%PDF-1.4\ncorrupted")

        document = self.database.get(Document, response.document_id)
        self.assertEqual(response.processing_status, "failed")
        self.assertIsNotNone(document)
        self.assertTrue(Path(document.file_path).is_file())

    async def test_embedding_failure_cleans_existing_document_chunks(self) -> None:
        self.chroma_service.add_chunks(
            [
                # The first document inserted into this test database receives ID 1.
                EmbeddedChunk(
                    text="Old indexed content.",
                    metadata={
                        "document_id": 1,
                        "chat_id": self.chat_id,
                        "page_number": 1,
                        "chunk_index": 0,
                    },
                    embedding=[1.0] + [0.0] * 383,
                )
            ]
        )
        self.embedding_model.embed_documents.side_effect = RuntimeError(
            "mock embedding failure"
        )

        response = await self.upload_document(create_pdf(["New content"]))

        self.assertEqual(response.processing_status, "failed")
        self.assertEqual(self.chroma_service.get_document_chunks(1), [])

    async def test_storage_failure_cleans_partially_written_chunks(self) -> None:
        original_replace = self.chroma_service.replace_document_chunks

        def write_then_fail(
            document_id: int,
            chat_id: int,
            chunks: list[EmbeddedChunk],
        ) -> None:
            original_replace(document_id, chat_id, chunks)
            raise RuntimeError("mock post-write failure")

        with patch.object(
            self.chroma_service,
            "replace_document_chunks",
            side_effect=write_then_fail,
        ):
            response = await self.upload_document(create_pdf(["Readable text"]))

        self.assertEqual(response.processing_status, "failed")
        self.assertEqual(
            self.chroma_service.get_document_chunks(response.document_id),
            [],
        )
