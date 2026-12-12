from dataclasses import dataclass
from math import hypot, isfinite
from numbers import Real
from threading import Lock
from typing import Sequence

from langchain_huggingface import HuggingFaceEmbeddings

from text_chunking import ChunkMetadata, TextChunk


MODEL_NAME: str = "BAAI/bge-small-en-v1.5"
VECTOR_DIMENSIONS: int = 384
QUERY_INSTRUCTION: str = (
    "Represent this sentence for searching relevant passages: "
)

_embedding_model: HuggingFaceEmbeddings | None = None
_embedding_model_lock: Lock = Lock()


@dataclass(frozen=True)
class EmbeddedChunk:
    text: str
    metadata: ChunkMetadata
    embedding: list[float]


def _get_embedding_model() -> HuggingFaceEmbeddings:
    global _embedding_model

    if _embedding_model is None:
        with _embedding_model_lock:
            if _embedding_model is None:
                _embedding_model = HuggingFaceEmbeddings(
                    model=MODEL_NAME,
                    model_kwargs={"device": "cpu"},
                    encode_kwargs={"normalize_embeddings": True},
                )

    return _embedding_model


class EmbeddingService:
    def embed_query(self, question: str) -> list[float]:
        if not isinstance(question, str):
            raise TypeError("question must be a string")
        question = question.strip()
        if not question:
            raise ValueError("question must not be empty")

        vector = _get_embedding_model().embed_query(
            f"{QUERY_INSTRUCTION}{question}"
        )
        if not isinstance(vector, Sequence) or isinstance(vector, (str, bytes)):
            raise RuntimeError("Embedding model returned an invalid query vector")
        if len(vector) != VECTOR_DIMENSIONS:
            raise RuntimeError(
                f"Embedding model returned {len(vector)} dimensions; "
                f"expected {VECTOR_DIMENSIONS}"
            )

        values: list[float] = []
        for index, value in enumerate(vector):
            if isinstance(value, bool) or not isinstance(value, Real):
                raise RuntimeError(
                    f"Embedding model returned a non-numeric value at index {index}"
                )
            if not isfinite(value):
                raise RuntimeError(
                    f"Embedding model returned a non-finite value at index {index}"
                )
            values.append(float(value))

        norm = hypot(*values)
        if norm == 0:
            raise RuntimeError("Embedding model returned a zero-norm vector")
        if not isfinite(norm):
            raise RuntimeError("Embedding model returned a vector with invalid magnitude")

        return [value / norm for value in values]

    def embed_chunks(self, chunks: Sequence[TextChunk]) -> list[EmbeddedChunk]:
        if not isinstance(chunks, Sequence):
            raise TypeError("chunks must be a sequence of TextChunk objects")
        if not chunks:
            return []

        for index, chunk in enumerate(chunks):
            if not isinstance(chunk, TextChunk):
                raise TypeError(f"chunks[{index}] must be a TextChunk")
            if not isinstance(chunk.text, str):
                raise TypeError(f"chunks[{index}].text must be a string")
            if not chunk.text.strip():
                raise ValueError(f"chunks[{index}].text must not be empty")

        model = _get_embedding_model()
        vectors = model.embed_documents([chunk.text for chunk in chunks])
        if len(vectors) != len(chunks):
            raise RuntimeError(
                "Embedding model returned a different number of vectors "
                "than input chunks"
            )

        embedded_chunks: list[EmbeddedChunk] = []
        for chunk, vector in zip(chunks, vectors):
            if len(vector) != VECTOR_DIMENSIONS:
                raise RuntimeError(
                    f"Embedding model returned {len(vector)} dimensions; "
                    f"expected {VECTOR_DIMENSIONS}"
                )

            embedding = [float(value) for value in vector]
            if not all(isfinite(value) for value in embedding):
                raise RuntimeError("Embedding model returned a non-finite value")

            metadata: ChunkMetadata = {
                "document_id": chunk.metadata["document_id"],
                "chat_id": chunk.metadata["chat_id"],
                "page_number": chunk.metadata["page_number"],
                "chunk_index": chunk.metadata["chunk_index"],
            }
            embedded_chunks.append(
                EmbeddedChunk(
                    text=chunk.text,
                    metadata=metadata,
                    embedding=embedding,
                )
            )

        return embedded_chunks
