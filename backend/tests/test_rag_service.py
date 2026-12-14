import unittest
from unittest.mock import Mock

from chroma_service import RetrievedChunk
from embedding_service import EmbeddingService
from gemini_service import (
    INSUFFICIENT_CONTEXT_ANSWER,
    GeminiService,
)
from rag_service import NO_PROCESSED_PDFS_ANSWER, RAGService


def make_retrieved_chunk(
    *,
    chunk_id: str = "document-4-page-3-chunk-0",
    document_id: int = 4,
    chat_id: int = 12,
    page_number: int = 3,
    text: str = "A relevant passage.",
) -> RetrievedChunk:
    return RetrievedChunk(
        id=chunk_id,
        text=text,
        document_id=document_id,
        chat_id=chat_id,
        page_number=page_number,
        chunk_index=0,
        cosine_distance=0.1,
    )


class RAGServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.embedding_service = Mock(spec=EmbeddingService)
        self.embedding_service.embed_query.return_value = [0.1] * 384
        self.chroma_service = Mock()
        self.gemini_service = Mock(spec=GeminiService)
        self.service = RAGService(
            embedding_service=self.embedding_service,
            chroma_service=self.chroma_service,
            gemini_service=self.gemini_service,
        )

    def test_retrieves_chat_scoped_context_and_adds_verified_page_citations(self) -> None:
        self.chroma_service.search_chunks.return_value = [
            make_retrieved_chunk(),
            make_retrieved_chunk(
                chunk_id="document-4-page-8-chunk-0",
                page_number=8,
                text="Another relevant passage.",
            ),
        ]
        self.gemini_service.generate_answer.return_value = (
            "The report states the key finding [S1]. It also notes a follow-up [S2]. "
            "An invalid reference [S9] must not survive."
        )

        result = self.service.answer_question(
            "What does the report say?",
            12,
            {4: "report.pdf"},
        )

        self.embedding_service.embed_query.assert_called_once_with(
            "What does the report say?"
        )
        self.chroma_service.search_chunks.assert_called_once_with(
            [0.1] * 384,
            12,
            top_k=5,
        )
        context = self.gemini_service.generate_answer.call_args.args[1]
        self.assertIn("[S1] report.pdf, page 3", context)
        self.assertIn("[S2] report.pdf, page 8", context)
        self.assertIn("A relevant passage.", context)
        self.assertNotIn("[S9]", result.answer)
        self.assertIn("Sources: [S1] report.pdf, page 3", result.answer)
        self.assertIn("[S2] report.pdf, page 8", result.answer)
        self.assertEqual(
            [(source.document_id, source.page_number) for source in result.sources],
            [(4, 3), (4, 8)],
        )

    def test_no_processed_documents_skips_embedding_and_generation(self) -> None:
        result = self.service.answer_question("Question", 12, {})

        self.assertEqual(result.answer, NO_PROCESSED_PDFS_ANSWER)
        self.assertEqual(result.sources, [])
        self.embedding_service.embed_query.assert_not_called()
        self.chroma_service.search_chunks.assert_not_called()
        self.gemini_service.generate_answer.assert_not_called()

    def test_no_retrieved_chunks_skips_generation(self) -> None:
        self.chroma_service.search_chunks.return_value = []

        result = self.service.answer_question(
            "Question",
            12,
            {4: "report.pdf"},
        )

        self.assertEqual(result.answer, INSUFFICIENT_CONTEXT_ANSWER)
        self.assertEqual(result.sources, [])
        self.gemini_service.generate_answer.assert_not_called()

    def test_ignores_chunks_outside_chat_or_without_processed_documents(self) -> None:
        self.chroma_service.search_chunks.return_value = [
            make_retrieved_chunk(chat_id=99),
            make_retrieved_chunk(document_id=8),
        ]

        result = self.service.answer_question(
            "Question",
            12,
            {4: "report.pdf"},
        )

        self.assertEqual(result.answer, INSUFFICIENT_CONTEXT_ANSWER)
        self.assertEqual(result.sources, [])
        self.gemini_service.generate_answer.assert_not_called()

    def test_model_no_answer_does_not_attach_irrelevant_sources(self) -> None:
        self.chroma_service.search_chunks.return_value = [make_retrieved_chunk()]
        self.gemini_service.generate_answer.return_value = INSUFFICIENT_CONTEXT_ANSWER

        result = self.service.answer_question(
            "Question",
            12,
            {4: "report.pdf"},
        )

        self.assertEqual(result.answer, INSUFFICIENT_CONTEXT_ANSWER)
        self.assertEqual(result.sources, [])


if __name__ == "__main__":
    unittest.main()
