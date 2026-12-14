import logging
import sqlite3
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from math import isfinite
from numbers import Real
from pathlib import Path

import chromadb
from chromadb.api import ClientAPI
from chromadb.api.models.Collection import Collection
from chromadb.errors import ChromaError

from config import settings
from embedding_service import EmbeddedChunk, VECTOR_DIMENSIONS
from text_chunking import ChunkMetadata


COLLECTION_NAME = "readora_document_chunks"
logger = logging.getLogger(__name__)


class ChromaStorageError(RuntimeError):
    pass


@dataclass(frozen=True)
class StoredChunk:
    id: str
    text: str
    metadata: ChunkMetadata
    embedding: list[float]


@dataclass(frozen=True)
class RetrievedChunk:
    id: str
    text: str
    document_id: int
    chat_id: int
    page_number: int
    chunk_index: int
    cosine_distance: float


class ChromaService:
    def __init__(self, persist_directory: str | Path | None = None) -> None:
        if isinstance(persist_directory, str) and not persist_directory.strip():
            raise ValueError("persist_directory must not be empty")
        self.persist_directory = Path(
            settings.chroma_persist_dir
            if persist_directory is None
            else persist_directory
        )

        try:
            self.persist_directory.mkdir(parents=True, exist_ok=True)
            self._client: ClientAPI = chromadb.PersistentClient(
                path=str(self.persist_directory)
            )
            self._collection: Collection = self._client.get_or_create_collection(
                name=COLLECTION_NAME,
                metadata={"hnsw:space": "cosine"},
                embedding_function=None,
            )
        except (ChromaError, OSError, ValueError, sqlite3.Error) as error:
            logger.exception(
                "Could not initialize ChromaDB at %s.",
                self.persist_directory,
            )
            raise ChromaStorageError(
                f"Could not initialize ChromaDB at {self.persist_directory}."
            ) from error

        logger.info(
            "Using ChromaDB collection %s at %s.",
            COLLECTION_NAME,
            self.persist_directory,
        )

    def close(self) -> None:
        close_client = getattr(self._client, "close", None)
        if not callable(close_client):
            raise ChromaStorageError("The ChromaDB client does not support close().")

        try:
            close_client()
        except (ChromaError, OSError, sqlite3.Error) as error:
            logger.exception("Could not close the ChromaDB client.")
            raise ChromaStorageError("Could not close the ChromaDB client.") from error

    @staticmethod
    def _validate_document_id(document_id: int) -> None:
        if isinstance(document_id, bool) or not isinstance(document_id, int):
            raise TypeError("document_id must be an integer")
        if document_id <= 0:
            raise ValueError("document_id must be greater than zero")

    @staticmethod
    def _validate_chat_id(chat_id: int) -> None:
        if isinstance(chat_id, bool) or not isinstance(chat_id, int):
            raise TypeError("chat_id must be an integer")
        if chat_id <= 0:
            raise ValueError("chat_id must be greater than zero")

    @staticmethod
    def _validate_metadata(metadata: object, chunk_index: int) -> ChunkMetadata:
        if not isinstance(metadata, dict):
            raise TypeError(f"chunks[{chunk_index}].metadata must be a dictionary")

        fields = ("document_id", "chat_id", "page_number", "chunk_index")
        for field in fields:
            value = metadata.get(field)
            if isinstance(value, bool) or not isinstance(value, int):
                raise TypeError(
                    f"chunks[{chunk_index}].metadata[{field!r}] must be an integer"
                )

        if metadata["document_id"] <= 0:
            raise ValueError("document_id must be greater than zero")
        if metadata["chat_id"] <= 0:
            raise ValueError("chat_id must be greater than zero")
        if metadata["page_number"] <= 0:
            raise ValueError("page_number must be greater than zero")
        if metadata["chunk_index"] < 0:
            raise ValueError("chunk_index cannot be negative")

        return {
            "document_id": metadata["document_id"],
            "chat_id": metadata["chat_id"],
            "page_number": metadata["page_number"],
            "chunk_index": metadata["chunk_index"],
        }

    @staticmethod
    def _validate_vector(vector: object, label: str) -> list[float]:
        if not isinstance(vector, Iterable) or isinstance(vector, (str, bytes)):
            raise TypeError(f"{label} must be a sequence")
        values = list(vector)
        if len(values) != VECTOR_DIMENSIONS:
            raise ValueError(
                f"{label} must contain {VECTOR_DIMENSIONS} values"
            )

        finite_values: list[float] = []
        for value_index, value in enumerate(values):
            if isinstance(value, bool) or not isinstance(value, Real):
                raise TypeError(
                    f"{label}[{value_index}] must be a finite number"
                )
            if not isfinite(value):
                raise ValueError(f"{label}[{value_index}] must be finite")
            finite_values.append(float(value))

        return finite_values

    @classmethod
    def _validate_embedding(cls, embedding: object, chunk_index: int) -> list[float]:
        return cls._validate_vector(embedding, f"chunks[{chunk_index}].embedding")

    def add_chunks(self, chunks: Sequence[EmbeddedChunk]) -> list[str]:
        if not isinstance(chunks, Sequence):
            raise TypeError("chunks must be a sequence of EmbeddedChunk objects")
        if not chunks:
            return []

        ids: list[str] = []
        documents: list[str] = []
        embeddings: list[list[float]] = []
        metadatas: list[ChunkMetadata] = []

        for index, chunk in enumerate(chunks):
            if not isinstance(chunk, EmbeddedChunk):
                raise TypeError(f"chunks[{index}] must be an EmbeddedChunk")
            if not isinstance(chunk.text, str):
                raise TypeError(f"chunks[{index}].text must be a string")
            if not chunk.text.strip():
                raise ValueError(f"chunks[{index}].text must not be empty")

            metadata = self._validate_metadata(chunk.metadata, index)
            embedding = self._validate_embedding(chunk.embedding, index)
            chunk_id = (
                f"document-{metadata['document_id']}"
                f"-page-{metadata['page_number']}"
                f"-chunk-{metadata['chunk_index']}"
            )

            ids.append(chunk_id)
            documents.append(chunk.text)
            embeddings.append(embedding)
            metadatas.append(metadata)

        if len(set(ids)) != len(ids):
            raise ValueError("chunks contain duplicate stable IDs")
        if not (
            len(ids)
            == len(documents)
            == len(embeddings)
            == len(metadatas)
            == len(chunks)
        ):
            raise ValueError("chunk, embedding, text, and metadata counts must match")

        try:
            self._collection.upsert(
                ids=ids,
                documents=documents,
                embeddings=embeddings,
                metadatas=metadatas,
            )
        except (ChromaError, OSError, ValueError, sqlite3.Error) as error:
            logger.exception("Could not store chunks in the ChromaDB collection.")
            raise ChromaStorageError("Could not store chunks in ChromaDB.") from error

        logger.info("Stored %d chunks in ChromaDB.", len(chunks))
        return ids

    def replace_document_chunks(
        self,
        document_id: int,
        chat_id: int,
        chunks: Sequence[EmbeddedChunk],
    ) -> list[str]:
        self._validate_document_id(document_id)
        self._validate_chat_id(chat_id)
        if not isinstance(chunks, Sequence):
            raise TypeError("chunks must be a sequence of EmbeddedChunk objects")

        for index, chunk in enumerate(chunks):
            if not isinstance(chunk, EmbeddedChunk):
                raise TypeError(f"chunks[{index}] must be an EmbeddedChunk")
            metadata = self._validate_metadata(chunk.metadata, index)
            if metadata["document_id"] != document_id:
                raise ValueError(
                    f"chunks[{index}] belongs to a different document"
                )
            if metadata["chat_id"] != chat_id:
                raise ValueError(f"chunks[{index}] belongs to a different chat")

        ids = self.add_chunks(chunks)
        try:
            existing = self._collection.get(where={"document_id": document_id})
            stale_ids = sorted(set(existing["ids"]) - set(ids))
            if stale_ids:
                self._collection.delete(ids=stale_ids)
        except (ChromaError, OSError, ValueError, sqlite3.Error) as error:
            logger.exception(
                "Could not remove stale ChromaDB chunks for document %s.",
                document_id,
            )
            raise ChromaStorageError(
                f"Could not replace chunks for document {document_id}."
            ) from error

        return ids

    def _delete_chunks(self, where: dict[str, int], description: str) -> None:
        try:
            self._collection.delete(where=where)
        except (ChromaError, OSError, ValueError, sqlite3.Error) as error:
            logger.exception(
                "Could not delete ChromaDB chunks for %s.",
                description,
            )
            raise ChromaStorageError(
                f"Could not delete chunks for {description} from ChromaDB."
            ) from error
        logger.info("Deleted ChromaDB chunks for %s.", description)

    def delete_document_chunks(self, document_id: int) -> None:
        self._validate_document_id(document_id)
        self._delete_chunks(
            {"document_id": document_id},
            f"document {document_id}",
        )

    def delete_chat_chunks(self, chat_id: int) -> None:
        self._validate_chat_id(chat_id)
        self._delete_chunks({"chat_id": chat_id}, f"chat {chat_id}")

    def get_document_chunks(self, document_id: int) -> list[StoredChunk]:
        self._validate_document_id(document_id)

        try:
            result = self._collection.get(
                where={"document_id": document_id},
                include=["documents", "metadatas", "embeddings"],
            )
        except (ChromaError, OSError, ValueError, sqlite3.Error) as error:
            logger.exception(
                "Could not read chunks for document %s from ChromaDB.",
                document_id,
            )
            raise ChromaStorageError(
                f"Could not read chunks for document {document_id} from ChromaDB."
            ) from error

        ids = result["ids"]
        documents = result["documents"]
        metadatas = result["metadatas"]
        embeddings = result["embeddings"]
        if not ids:
            return []
        if (
            documents is None
            or metadatas is None
            or embeddings is None
            or len(documents) != len(ids)
            or len(metadatas) != len(ids)
            or len(embeddings) != len(ids)
        ):
            raise ChromaStorageError(
                f"ChromaDB returned incomplete data for document {document_id}."
            )

        stored_chunks = [
            StoredChunk(
                id=chunk_id,
                text=text,
                metadata=self._validate_metadata(metadata, index),
                embedding=self._validate_embedding(embedding, index),
            )
            for index, (chunk_id, text, metadata, embedding) in enumerate(
                zip(ids, documents, metadatas, embeddings)
            )
        ]
        return sorted(
            stored_chunks,
            key=lambda chunk: (
                chunk.metadata["page_number"],
                chunk.metadata["chunk_index"],
            ),
        )

    def search_chunks(
        self,
        query_embedding: Sequence[float],
        chat_id: int,
        *,
        document_id: int | None = None,
        top_k: int = 5,
    ) -> list[RetrievedChunk]:
        self._validate_chat_id(chat_id)
        if document_id is not None:
            self._validate_document_id(document_id)
        if isinstance(top_k, bool) or not isinstance(top_k, int):
            raise TypeError("top_k must be an integer")
        if top_k <= 0:
            raise ValueError("top_k must be greater than zero")

        vector = self._validate_vector(query_embedding, "query_embedding")
        where: dict[str, object]
        if document_id is None:
            where = {"chat_id": chat_id}
        else:
            where = {
                "$and": [
                    {"chat_id": chat_id},
                    {"document_id": document_id},
                ]
            }

        try:
            collection_count = self._collection.count()
            if collection_count == 0:
                return []

            result = self._collection.query(
                query_embeddings=[vector],
                n_results=min(top_k, collection_count),
                where=where,
                include=["documents", "metadatas", "distances"],
            )
        except (ChromaError, OSError, ValueError, sqlite3.Error) as error:
            logger.exception("Could not search the ChromaDB collection.")
            raise ChromaStorageError("Could not search ChromaDB.") from error

        ids = result.get("ids")
        documents = result.get("documents")
        metadatas = result.get("metadatas")
        distances = result.get("distances")
        if not ids or not ids[0]:
            return []
        if (
            documents is None
            or metadatas is None
            or distances is None
            or documents[0] is None
            or metadatas[0] is None
            or distances[0] is None
            or len(documents[0]) != len(ids[0])
            or len(metadatas[0]) != len(ids[0])
            or len(distances[0]) != len(ids[0])
        ):
            raise ChromaStorageError("ChromaDB returned incomplete search results.")

        retrieved_chunks: list[RetrievedChunk] = []
        for index, (chunk_id, text, raw_metadata, raw_distance) in enumerate(
            zip(ids[0], documents[0], metadatas[0], distances[0])
        ):
            metadata = self._validate_metadata(raw_metadata, index)
            if metadata["chat_id"] != chat_id or (
                document_id is not None
                and metadata["document_id"] != document_id
            ):
                raise ChromaStorageError(
                    "ChromaDB returned a chunk outside the requested chat/document."
                )
            if not isinstance(text, str):
                raise ChromaStorageError("ChromaDB returned invalid chunk text.")
            if isinstance(raw_distance, bool) or not isinstance(raw_distance, Real):
                raise ChromaStorageError("ChromaDB returned an invalid cosine distance.")
            distance = float(raw_distance)
            if not isfinite(distance):
                raise ChromaStorageError(
                    "ChromaDB returned a non-finite cosine distance."
                )

            retrieved_chunks.append(
                RetrievedChunk(
                    id=chunk_id,
                    text=text,
                    document_id=metadata["document_id"],
                    chat_id=metadata["chat_id"],
                    page_number=metadata["page_number"],
                    chunk_index=metadata["chunk_index"],
                    cosine_distance=distance,
                )
            )

        return sorted(retrieved_chunks, key=lambda chunk: chunk.cosine_distance)

    def get_collection_count(self) -> int:
        try:
            return self._collection.count()
        except (ChromaError, OSError, ValueError, sqlite3.Error) as error:
            logger.exception("Could not read the ChromaDB collection count.")
            raise ChromaStorageError(
                "Could not read the ChromaDB collection count."
            ) from error
