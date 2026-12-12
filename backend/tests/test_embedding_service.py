import os
from math import isfinite
import unittest
from unittest.mock import Mock, patch

import embedding_service
from embedding_service import (
    MODEL_NAME,
    QUERY_INSTRUCTION,
    VECTOR_DIMENSIONS,
    EmbeddedChunk,
    EmbeddingService,
)
from text_chunking import ChunkMetadata, TextChunk


def make_chunk(
    text: str = "A passage about READORA.",
    *,
    document_id: int = 17,
    chat_id: int = 23,
    page_number: int = 4,
    chunk_index: int = 2,
) -> TextChunk:
    metadata: ChunkMetadata = {
        "document_id": document_id,
        "chat_id": chat_id,
        "page_number": page_number,
        "chunk_index": chunk_index,
    }
    return TextChunk(text=text, metadata=metadata)


def make_vector(value: float = 0.25) -> list[float]:
    return [value] * VECTOR_DIMENSIONS


class EmbeddingServiceTests(unittest.TestCase):
    def test_empty_input_returns_no_results_without_loading_model(self) -> None:
        with patch("embedding_service._get_embedding_model") as get_model:
            self.assertEqual(EmbeddingService().embed_chunks([]), [])

        get_model.assert_not_called()

    def test_multiple_chunks_produce_one_384_dimension_vector_each(self) -> None:
        chunks = [
            make_chunk("First passage", chunk_index=0),
            make_chunk("Second passage", page_number=5, chunk_index=0),
        ]
        model = Mock()
        model.embed_documents.return_value = [make_vector(0.1), make_vector(0.2)]

        with patch("embedding_service._get_embedding_model", return_value=model):
            results = EmbeddingService().embed_chunks(chunks)

        self.assertEqual(len(results), len(chunks))
        self.assertTrue(all(isinstance(result, EmbeddedChunk) for result in results))
        self.assertEqual(
            [result.text for result in results],
            ["First passage", "Second passage"],
        )
        self.assertEqual(
            [len(result.embedding) for result in results],
            [VECTOR_DIMENSIONS, VECTOR_DIMENSIONS],
        )
        model.embed_documents.assert_called_once_with(
            ["First passage", "Second passage"]
        )

    def test_chunk_metadata_is_preserved_with_each_embedding(self) -> None:
        chunks = [
            make_chunk(
                document_id=31,
                chat_id=42,
                page_number=8,
                chunk_index=3,
            ),
            make_chunk(
                "Another passage",
                document_id=32,
                chat_id=43,
                page_number=9,
                chunk_index=0,
            ),
        ]
        model = Mock()
        model.embed_documents.return_value = [make_vector(), make_vector()]

        with patch("embedding_service._get_embedding_model", return_value=model):
            results = EmbeddingService().embed_chunks(chunks)

        self.assertEqual(
            [result.metadata for result in results],
            [
                {
                    "document_id": 31,
                    "chat_id": 42,
                    "page_number": 8,
                    "chunk_index": 3,
                },
                {
                    "document_id": 32,
                    "chat_id": 43,
                    "page_number": 9,
                    "chunk_index": 0,
                },
            ],
        )

    def test_blank_or_non_string_text_is_rejected_before_model_loading(self) -> None:
        with patch("embedding_service._get_embedding_model") as get_model:
            with self.assertRaisesRegex(ValueError, "must not be empty"):
                EmbeddingService().embed_chunks([make_chunk(" \n\t ")])

            with self.assertRaisesRegex(TypeError, "text must be a string"):
                EmbeddingService().embed_chunks([make_chunk(None)])  # type: ignore[arg-type]

        get_model.assert_not_called()

    def test_model_is_loaded_lazily_and_reused_across_service_instances(self) -> None:
        model = Mock()
        model.embed_documents.return_value = [make_vector()]

        with (
            patch.object(embedding_service, "_embedding_model", None),
            patch(
                "embedding_service.HuggingFaceEmbeddings",
                return_value=model,
            ) as model_factory,
        ):
            first_service = EmbeddingService()
            second_service = EmbeddingService()

            self.assertEqual(
                first_service.embed_chunks([make_chunk()])[0].embedding,
                make_vector(),
            )
            self.assertEqual(
                second_service.embed_chunks([make_chunk()])[0].embedding,
                make_vector(),
            )

        model_factory.assert_called_once_with(
            model=MODEL_NAME,
            model_kwargs={"device": "cpu"},
            encode_kwargs={"normalize_embeddings": True},
        )

    def test_model_returning_wrong_vector_count_is_rejected(self) -> None:
        model = Mock()
        model.embed_documents.return_value = [make_vector()]

        with patch("embedding_service._get_embedding_model", return_value=model):
            with self.assertRaisesRegex(RuntimeError, "different number of vectors"):
                EmbeddingService().embed_chunks([make_chunk(), make_chunk("Other")])

    def test_model_returning_wrong_vector_dimensions_is_rejected(self) -> None:
        model = Mock()
        model.embed_documents.return_value = [[0.1] * (VECTOR_DIMENSIONS - 1)]

        with patch("embedding_service._get_embedding_model", return_value=model):
            with self.assertRaisesRegex(RuntimeError, "expected 384"):
                EmbeddingService().embed_chunks([make_chunk()])

    def test_non_finite_vector_values_are_rejected(self) -> None:
        model = Mock()
        model.embed_documents.return_value = [
            [float("nan")] + [0.1] * (VECTOR_DIMENSIONS - 1)
        ]

        with patch("embedding_service._get_embedding_model", return_value=model):
            with self.assertRaisesRegex(RuntimeError, "non-finite"):
                EmbeddingService().embed_chunks([make_chunk()])

    def test_query_prefix_is_used_only_for_questions(self) -> None:
        model = Mock()
        model.embed_query.return_value = [2.0] + [0.0] * (VECTOR_DIMENSIONS - 1)
        model.embed_documents.return_value = [make_vector()]

        with patch("embedding_service._get_embedding_model", return_value=model):
            query_vector = EmbeddingService().embed_query("  Where is the topic?  ")
            chunks = EmbeddingService().embed_chunks(
                [make_chunk("Unprefixed document text.")]
            )

        model.embed_query.assert_called_once_with(
            f"{QUERY_INSTRUCTION}Where is the topic?"
        )
        model.embed_documents.assert_called_once_with(["Unprefixed document text."])
        self.assertEqual(len(query_vector), VECTOR_DIMENSIONS)
        self.assertAlmostEqual(sum(value * value for value in query_vector), 1.0)
        self.assertEqual(chunks[0].text, "Unprefixed document text.")

    def test_empty_query_is_rejected_without_loading_model(self) -> None:
        with patch("embedding_service._get_embedding_model") as get_model:
            with self.assertRaisesRegex(ValueError, "question must not be empty"):
                EmbeddingService().embed_query(" \n ")

        get_model.assert_not_called()

    def test_invalid_query_model_output_is_rejected(self) -> None:
        invalid_vectors = [
            [0.1] * (VECTOR_DIMENSIONS - 1),
            [float("nan")] + [0.1] * (VECTOR_DIMENSIONS - 1),
            [0.0] * VECTOR_DIMENSIONS,
        ]
        expected_errors = ("expected 384", "non-finite", "zero-norm")

        for vector, expected_error in zip(invalid_vectors, expected_errors):
            model = Mock()
            model.embed_query.return_value = vector
            with patch(
                "embedding_service._get_embedding_model",
                return_value=model,
            ):
                with self.assertRaisesRegex(RuntimeError, expected_error):
                    EmbeddingService().embed_query("A valid question")


@unittest.skipUnless(
    os.environ.get("READORA_RUN_REAL_EMBEDDING_SMOKE") == "1",
    "Set READORA_RUN_REAL_EMBEDDING_SMOKE=1 to load the real model",
)
class RealModelSmokeTests(unittest.TestCase):
    def test_real_model_returns_a_384_dimension_vector(self) -> None:
        result = EmbeddingService().embed_chunks(
            [make_chunk("A short test passage about document search.")]
        )

        self.assertEqual(len(result), 1)
        self.assertEqual(len(result[0].embedding), VECTOR_DIMENSIONS)
        self.assertTrue(all(isfinite(value) for value in result[0].embedding))


if __name__ == "__main__":
    unittest.main()
