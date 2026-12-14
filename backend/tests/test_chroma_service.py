from math import isclose, sqrt
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from chroma_service import (
    ChromaService,
    RetrievedChunk,
    StoredChunk,
)
from embedding_service import VECTOR_DIMENSIONS, EmbeddedChunk
from text_chunking import ChunkMetadata


def make_embedded_chunk(
    text: str = "A passage about READORA.",
    *,
    document_id: int = 17,
    chat_id: int = 23,
    page_number: int = 4,
    chunk_index: int = 2,
    value: float = 0.25,
    dimensions: int = VECTOR_DIMENSIONS,
    vector: list[float] | None = None,
) -> EmbeddedChunk:
    metadata: ChunkMetadata = {
        "document_id": document_id,
        "chat_id": chat_id,
        "page_number": page_number,
        "chunk_index": chunk_index,
    }
    return EmbeddedChunk(
        text=text,
        metadata=metadata,
        embedding=vector if vector is not None else [value] * dimensions,
    )


def vector_with_cosine_similarity(similarity: float) -> list[float]:
    return [
        similarity,
        sqrt(1 - similarity * similarity),
        *([0.0] * (VECTOR_DIMENSIONS - 2)),
    ]


class ChromaServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary_directory = TemporaryDirectory()
        self.addCleanup(self.temporary_directory.cleanup)
        self.addCleanup(self._close_service)
        self.persist_directory = Path(self.temporary_directory.name)
        self.service: ChromaService = ChromaService(self.persist_directory)

    def _close_service(self) -> None:
        if hasattr(self, "service"):
            self.service.close()

    def assert_vector_matches(self, actual: list[float], expected: float) -> None:
        self.assertTrue(
            all(isclose(value, expected, abs_tol=1e-6) for value in actual)
        )

    def test_stores_and_reads_back_chunks_with_metadata_and_embeddings(self) -> None:
        chunks = [
            make_embedded_chunk(
                "Page one content.",
                page_number=1,
                chunk_index=0,
                value=0.1,
            ),
            make_embedded_chunk(
                "Page two content.",
                page_number=2,
                chunk_index=0,
                value=0.2,
            ),
        ]

        ids = self.service.add_chunks(chunks)
        stored = self.service.get_document_chunks(document_id=17)

        self.assertEqual(
            ids,
            [
                "document-17-page-1-chunk-0",
                "document-17-page-2-chunk-0",
            ],
        )
        self.assertEqual(len(stored), len(chunks))
        self.assertTrue(all(isinstance(chunk, StoredChunk) for chunk in stored))
        self.assertEqual([chunk.text for chunk in stored], [chunk.text for chunk in chunks])
        self.assertEqual(
            [chunk.metadata for chunk in stored],
            [chunk.metadata for chunk in chunks],
        )
        self.assertTrue(
            all(len(chunk.embedding) == VECTOR_DIMENSIONS for chunk in stored)
        )
        self.assert_vector_matches(stored[0].embedding, 0.1)
        self.assert_vector_matches(stored[1].embedding, 0.2)

    def test_repeated_upsert_updates_the_same_stable_id(self) -> None:
        first = make_embedded_chunk("Original text.", value=0.1)
        replacement = make_embedded_chunk("Updated text.", value=0.3)

        first_ids = self.service.add_chunks([first])
        second_ids = self.service.add_chunks([replacement])
        stored = self.service.get_document_chunks(document_id=17)

        self.assertEqual(first_ids, ["document-17-page-4-chunk-2"])
        self.assertEqual(second_ids, first_ids)
        self.assertEqual(self.service.get_collection_count(), 1)
        self.assertEqual(len(stored), 1)
        self.assertEqual(stored[0].text, "Updated text.")
        self.assert_vector_matches(stored[0].embedding, 0.3)

    def test_replacing_document_chunks_removes_stale_chunks(self) -> None:
        self.service.replace_document_chunks(
            17,
            23,
            [
                make_embedded_chunk("Page one.", page_number=1, chunk_index=0),
                make_embedded_chunk("Page two.", page_number=2, chunk_index=0),
            ],
        )

        ids = self.service.replace_document_chunks(
            17,
            23,
            [make_embedded_chunk("Updated page one.", page_number=1, chunk_index=0)],
        )

        self.assertEqual(ids, ["document-17-page-1-chunk-0"])
        stored = self.service.get_document_chunks(document_id=17)
        self.assertEqual(len(stored), 1)
        self.assertEqual(stored[0].text, "Updated page one.")

    def test_replacing_document_chunks_rejects_other_document_or_chat(self) -> None:
        with self.assertRaisesRegex(ValueError, "different document"):
            self.service.replace_document_chunks(
                17,
                23,
                [make_embedded_chunk(document_id=18)],
            )
        with self.assertRaisesRegex(ValueError, "different chat"):
            self.service.replace_document_chunks(
                17,
                23,
                [make_embedded_chunk(chat_id=24)],
            )

    def test_delete_document_chunks_removes_all_document_vectors(self) -> None:
        self.service.add_chunks(
            [
                make_embedded_chunk(page_number=1, chunk_index=0),
                make_embedded_chunk(page_number=2, chunk_index=0),
                make_embedded_chunk(document_id=18),
            ]
        )

        self.service.delete_document_chunks(document_id=17)

        self.assertEqual(self.service.get_document_chunks(document_id=17), [])
        self.assertEqual(self.service.get_collection_count(), 1)

    def test_collection_count_matches_stored_chunks(self) -> None:
        self.service.add_chunks(
            [
                make_embedded_chunk(page_number=1, chunk_index=0),
                make_embedded_chunk(page_number=1, chunk_index=1),
                make_embedded_chunk(page_number=2, chunk_index=0),
            ]
        )

        self.assertEqual(self.service.get_collection_count(), 3)

    def test_empty_input_is_a_no_op(self) -> None:
        self.assertEqual(self.service.add_chunks([]), [])
        self.assertEqual(self.service.get_collection_count(), 0)

    def test_empty_text_is_rejected_before_writing(self) -> None:
        with self.assertRaisesRegex(ValueError, "text must not be empty"):
            self.service.add_chunks([make_embedded_chunk(" \n\t ")])

        self.assertEqual(self.service.get_collection_count(), 0)

    def test_wrong_embedding_dimension_is_rejected(self) -> None:
        with self.assertRaisesRegex(ValueError, "contain 384 values"):
            self.service.add_chunks(
                [make_embedded_chunk(dimensions=VECTOR_DIMENSIONS - 1)]
            )

        self.assertEqual(self.service.get_collection_count(), 0)

    def test_non_finite_embedding_value_is_rejected(self) -> None:
        with self.assertRaisesRegex(ValueError, "must be finite"):
            self.service.add_chunks(
                [make_embedded_chunk(value=float("inf"))]
            )

        self.assertEqual(self.service.get_collection_count(), 0)

    def test_invalid_page_and_chunk_indexes_are_rejected(self) -> None:
        invalid_page = make_embedded_chunk(page_number=0)
        invalid_chunk = make_embedded_chunk(chunk_index=-1)

        with self.assertRaisesRegex(ValueError, "page_number"):
            self.service.add_chunks([invalid_page])
        with self.assertRaisesRegex(ValueError, "chunk_index"):
            self.service.add_chunks([invalid_chunk])

        self.assertEqual(self.service.get_collection_count(), 0)

    def test_non_positive_document_and_chat_ids_are_rejected(self) -> None:
        invalid_document = make_embedded_chunk(document_id=0)
        invalid_chat = make_embedded_chunk(chat_id=0)

        with self.assertRaisesRegex(ValueError, "document_id"):
            self.service.add_chunks([invalid_document])
        with self.assertRaisesRegex(ValueError, "chat_id"):
            self.service.add_chunks([invalid_chat])

        self.assertEqual(self.service.get_collection_count(), 0)

    def test_duplicate_ids_in_one_batch_are_rejected(self) -> None:
        with self.assertRaisesRegex(ValueError, "duplicate stable IDs"):
            self.service.add_chunks(
                [
                    make_embedded_chunk("First copy."),
                    make_embedded_chunk("Second copy."),
                ]
            )

        self.assertEqual(self.service.get_collection_count(), 0)

    def test_data_survives_reopening_the_persistent_client(self) -> None:
        persist_directory = self.persist_directory
        self.service.add_chunks([make_embedded_chunk("Persistent content.")])

        self.service.close()
        self.service = ChromaService(persist_directory)

        stored = self.service.get_document_chunks(document_id=17)
        self.assertEqual(self.service.get_collection_count(), 1)
        self.assertEqual(len(stored), 1)
        self.assertEqual(stored[0].text, "Persistent content.")
        self.assertEqual(stored[0].id, "document-17-page-4-chunk-2")

    def test_search_returns_top_five_chat_matches_in_distance_order(self) -> None:
        similarities = [0.99, 0.95, 0.90, 0.85, 0.80, 0.75]
        chunks = [
            make_embedded_chunk(
                f"Chat five passage {index}.",
                document_id=40,
                chat_id=5,
                page_number=1,
                chunk_index=index,
                vector=vector_with_cosine_similarity(similarity),
            )
            for index, similarity in enumerate(similarities)
        ]
        chunks.append(
            make_embedded_chunk(
                "Closer passage from another chat.",
                document_id=90,
                chat_id=9,
                page_number=1,
                chunk_index=0,
                vector=vector_with_cosine_similarity(1.0),
            )
        )
        self.service.add_chunks(chunks)

        results = self.service.search_chunks(
            query_embedding=[1.0] + [0.0] * (VECTOR_DIMENSIONS - 1),
            chat_id=5,
        )

        self.assertEqual(len(results), 5)
        self.assertTrue(all(isinstance(result, RetrievedChunk) for result in results))
        self.assertEqual(
            [result.id for result in results],
            [f"document-40-page-1-chunk-{index}" for index in range(5)],
        )
        self.assertTrue(all(result.chat_id == 5 for result in results))
        self.assertTrue(
            all(
                results[index].cosine_distance
                <= results[index + 1].cosine_distance
                for index in range(len(results) - 1)
            )
        )

    def test_search_filters_by_chat_and_optional_document(self) -> None:
        self.service.add_chunks(
            [
                make_embedded_chunk(
                    "Selected document passage.",
                    document_id=12,
                    chat_id=3,
                    page_number=2,
                    chunk_index=0,
                    vector=vector_with_cosine_similarity(0.9),
                ),
                make_embedded_chunk(
                    "Other document in this chat.",
                    document_id=13,
                    chat_id=3,
                    page_number=1,
                    chunk_index=0,
                    vector=vector_with_cosine_similarity(1.0),
                ),
                make_embedded_chunk(
                    "Same document ID in another chat.",
                    document_id=12,
                    chat_id=4,
                    page_number=1,
                    chunk_index=0,
                    vector=vector_with_cosine_similarity(1.0),
                ),
            ]
        )

        results = self.service.search_chunks(
            query_embedding=[1.0] + [0.0] * (VECTOR_DIMENSIONS - 1),
            chat_id=3,
            document_id=12,
        )

        self.assertEqual(len(results), 1)
        self.assertEqual(results[0].text, "Selected document passage.")
        self.assertEqual(results[0].document_id, 12)
        self.assertEqual(results[0].chat_id, 3)

    def test_search_returns_complete_chunk_metadata_and_text(self) -> None:
        self.service.add_chunks(
            [
                make_embedded_chunk(
                    "Return this exact passage.",
                    document_id=27,
                    chat_id=6,
                    page_number=8,
                    chunk_index=4,
                    vector=vector_with_cosine_similarity(1.0),
                )
            ]
        )

        results = self.service.search_chunks(
            query_embedding=[1.0] + [0.0] * (VECTOR_DIMENSIONS - 1),
            chat_id=6,
        )

        self.assertEqual(len(results), 1)
        self.assertEqual(results[0].id, "document-27-page-8-chunk-4")
        self.assertEqual(results[0].text, "Return this exact passage.")
        self.assertEqual(results[0].document_id, 27)
        self.assertEqual(results[0].chat_id, 6)
        self.assertEqual(results[0].page_number, 8)
        self.assertEqual(results[0].chunk_index, 4)
        self.assertAlmostEqual(results[0].cosine_distance, 0.0, places=5)

    def test_search_returns_empty_list_when_there_are_no_matches(self) -> None:
        self.service.add_chunks([make_embedded_chunk(chat_id=3)])

        results = self.service.search_chunks(
            query_embedding=[1.0] + [0.0] * (VECTOR_DIMENSIONS - 1),
            chat_id=99,
        )

        self.assertEqual(results, [])

    def test_invalid_query_vectors_are_rejected(self) -> None:
        invalid_vectors = [
            [0.1] * (VECTOR_DIMENSIONS - 1),
            [float("inf")] + [0.1] * (VECTOR_DIMENSIONS - 1),
        ]
        expected_errors = ("contain 384 values", "must be finite")

        for vector, expected_error in zip(invalid_vectors, expected_errors):
            with self.subTest(expected_error=expected_error):
                with self.assertRaisesRegex(ValueError, expected_error):
                    self.service.search_chunks(vector, chat_id=23)

        self.assertEqual(self.service.get_collection_count(), 0)


if __name__ == "__main__":
    unittest.main()
