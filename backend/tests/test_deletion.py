from pathlib import Path
from sqlite3 import Connection as SQLiteConnection
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from chroma_service import ChromaService, ChromaStorageError
from config import settings
from embedding_service import VECTOR_DIMENSIONS, EmbeddedChunk
from models import Base, Chat, Document
from routes.chats import delete_chat
from routes.documents import delete_document


def make_embedded_chunk(
    *,
    document_id: int,
    chat_id: int,
    page_number: int = 1,
    chunk_index: int = 0,
) -> EmbeddedChunk:
    return EmbeddedChunk(
        text=f"Document {document_id}, page {page_number}.",
        metadata={
            "document_id": document_id,
            "chat_id": chat_id,
            "page_number": page_number,
            "chunk_index": chunk_index,
        },
        embedding=[0.1] * VECTOR_DIMENSIONS,
    )


class VectorCleanupRouteTests(unittest.TestCase):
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

        @event.listens_for(self.engine, "connect")
        def enable_foreign_keys(connection: SQLiteConnection, _: object) -> None:
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        self.database = Session(self.engine)
        self.addCleanup(self.database.close)

        self.chroma_service = ChromaService(
            Path(self.temporary_directory.name) / "chroma"
        )
        self.addCleanup(self.chroma_service.close)

        chat = Chat(title="Test chat")
        self.database.add(chat)
        self.database.commit()
        self.chat_id = chat.id

    def create_document(self, chat_id: int, name: str) -> Document:
        file_path = self.uploads_directory / f"{name}.pdf"
        file_path.write_bytes(b"%PDF-1.4 test")
        document = Document(
            chat_id=chat_id,
            filename=f"{name}.pdf",
            stored_filename=f"{name}.pdf",
            file_path=str(file_path),
            file_size=file_path.stat().st_size,
            processing_status="processed",
        )
        self.database.add(document)
        self.database.commit()
        self.database.refresh(document)
        return document

    def add_document_vectors(self, document: Document) -> None:
        self.chroma_service.add_chunks(
            [
                make_embedded_chunk(
                    document_id=document.id,
                    chat_id=document.chat_id,
                )
            ]
        )

    def test_document_deletion_removes_vectors_file_and_record(self) -> None:
        document = self.create_document(self.chat_id, "remove")
        other_document = self.create_document(self.chat_id, "keep")
        self.add_document_vectors(document)
        self.add_document_vectors(other_document)
        file_path = Path(document.file_path)

        response = delete_document(
            document.id,
            self.database,
            self.chroma_service,
        )

        self.assertEqual(response.message, "Document deleted successfully.")
        self.assertIsNone(self.database.get(Document, document.id))
        self.assertFalse(file_path.exists())
        self.assertEqual(self.chroma_service.get_document_chunks(document.id), [])
        self.assertEqual(
            len(self.chroma_service.get_document_chunks(other_document.id)),
            1,
        )

    def test_document_deletion_succeeds_when_vectors_are_missing(self) -> None:
        document = self.create_document(self.chat_id, "no-vectors")
        file_path = Path(document.file_path)

        response = delete_document(
            document.id,
            self.database,
            self.chroma_service,
        )

        self.assertEqual(response.message, "Document deleted successfully.")
        self.assertIsNone(self.database.get(Document, document.id))
        self.assertFalse(file_path.exists())

    def test_document_vector_cleanup_failure_preserves_record_and_file(self) -> None:
        document = self.create_document(self.chat_id, "cleanup-failure")
        self.add_document_vectors(document)
        file_path = Path(document.file_path)

        with patch.object(
            self.chroma_service,
            "delete_document_chunks",
            side_effect=ChromaStorageError("mock cleanup failure"),
        ):
            with self.assertRaises(HTTPException) as raised:
                delete_document(
                    document.id,
                    self.database,
                    self.chroma_service,
                )

        self.assertEqual(raised.exception.status_code, 500)
        self.assertIsNotNone(self.database.get(Document, document.id))
        self.assertTrue(file_path.is_file())
        self.assertEqual(
            len(self.chroma_service.get_document_chunks(document.id)),
            1,
        )

    def test_chat_deletion_removes_chat_vectors_files_and_records(self) -> None:
        first_document = self.create_document(self.chat_id, "chat-first")
        second_document = self.create_document(self.chat_id, "chat-second")
        other_chat = Chat(title="Other chat")
        self.database.add(other_chat)
        self.database.commit()
        self.database.refresh(other_chat)
        other_document = self.create_document(other_chat.id, "other-chat")

        for document in (first_document, second_document, other_document):
            self.add_document_vectors(document)
        first_document_id = first_document.id
        second_document_id = second_document.id
        other_document_id = other_document.id
        file_paths = [Path(first_document.file_path), Path(second_document.file_path)]

        response = delete_chat(
            self.chat_id,
            self.database,
            self.chroma_service,
        )

        self.assertEqual(response.message, "Chat deleted successfully.")
        self.assertIsNone(self.database.get(Chat, self.chat_id))
        self.assertIsNone(self.database.get(Document, first_document_id))
        self.assertIsNone(self.database.get(Document, second_document_id))
        self.assertTrue(all(not path.exists() for path in file_paths))
        self.assertEqual(
            self.chroma_service.get_document_chunks(first_document_id),
            [],
        )
        self.assertEqual(
            self.chroma_service.get_document_chunks(second_document_id),
            [],
        )
        self.assertEqual(
            len(self.chroma_service.get_document_chunks(other_document_id)),
            1,
        )

    def test_chat_deletion_succeeds_when_vectors_are_missing(self) -> None:
        document = self.create_document(self.chat_id, "chat-no-vectors")
        document_id = document.id
        file_path = Path(document.file_path)

        response = delete_chat(
            self.chat_id,
            self.database,
            self.chroma_service,
        )

        self.assertEqual(response.message, "Chat deleted successfully.")
        self.assertIsNone(self.database.get(Chat, self.chat_id))
        self.assertIsNone(self.database.get(Document, document_id))
        self.assertFalse(file_path.exists())

    def test_chat_vector_cleanup_failure_preserves_chat_documents_and_files(self) -> None:
        document = self.create_document(self.chat_id, "chat-cleanup-failure")
        self.add_document_vectors(document)
        file_path = Path(document.file_path)

        with patch.object(
            self.chroma_service,
            "delete_chat_chunks",
            side_effect=ChromaStorageError("mock cleanup failure"),
        ):
            with self.assertRaises(HTTPException) as raised:
                delete_chat(
                    self.chat_id,
                    self.database,
                    self.chroma_service,
                )

        self.assertEqual(raised.exception.status_code, 500)
        self.assertIsNotNone(self.database.get(Chat, self.chat_id))
        self.assertIsNotNone(self.database.get(Document, document.id))
        self.assertTrue(file_path.is_file())
        self.assertEqual(
            len(self.chroma_service.get_document_chunks(document.id)),
            1,
        )


if __name__ == "__main__":
    unittest.main()
