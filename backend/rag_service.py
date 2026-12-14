import logging
import re
from dataclasses import dataclass
from typing import Mapping

from chroma_service import ChromaService, RetrievedChunk
from embedding_service import EmbeddingService
from gemini_service import (
    INSUFFICIENT_CONTEXT_ANSWER,
    GeminiService,
)


logger = logging.getLogger(__name__)
NO_PROCESSED_PDFS_ANSWER = "No processed PDFs are available in this chat yet."
SOURCE_LABEL_PATTERN = re.compile(r"\[(S\d+)\]")
TOP_K = 5


@dataclass(frozen=True)
class SourceCitation:
    source_id: str
    document_id: int
    filename: str
    page_number: int


@dataclass(frozen=True)
class RAGAnswer:
    answer: str
    sources: list[SourceCitation]


class RAGRetrievalError(RuntimeError):
    pass


class RAGService:
    def __init__(
        self,
        *,
        embedding_service: EmbeddingService,
        chroma_service: ChromaService,
        gemini_service: GeminiService,
    ) -> None:
        self.embedding_service = embedding_service
        self.chroma_service = chroma_service
        self.gemini_service = gemini_service

    def answer_question(
        self,
        question: str,
        chat_id: int,
        document_names: Mapping[int, str],
    ) -> RAGAnswer:
        if not document_names:
            return RAGAnswer(answer=NO_PROCESSED_PDFS_ANSWER, sources=[])

        try:
            query_embedding = self.embedding_service.embed_query(question)
            retrieved_chunks = self.chroma_service.search_chunks(
                query_embedding,
                chat_id,
                top_k=TOP_K,
            )
        except Exception as error:
            logger.error(
                "PDF retrieval failed for chat %s (%s).",
                chat_id,
                type(error).__name__,
            )
            raise RAGRetrievalError("Could not retrieve PDF context.") from None

        scoped_chunks = [
            chunk
            for chunk in retrieved_chunks
            if chunk.chat_id == chat_id and chunk.document_id in document_names
        ]
        if not scoped_chunks:
            return RAGAnswer(
                answer=INSUFFICIENT_CONTEXT_ANSWER,
                sources=[],
            )

        sources_by_page: dict[tuple[int, int], SourceCitation] = {}
        context_parts: list[str] = []
        for chunk in scoped_chunks:
            key = (chunk.document_id, chunk.page_number)
            source = sources_by_page.get(key)
            if source is None:
                source = SourceCitation(
                    source_id=f"S{len(sources_by_page) + 1}",
                    document_id=chunk.document_id,
                    filename=document_names[chunk.document_id],
                    page_number=chunk.page_number,
                )
                sources_by_page[key] = source

            context_parts.append(
                f"[{source.source_id}] {source.filename}, "
                f"page {source.page_number}\n{chunk.text}"
            )

        generated_answer = self.gemini_service.generate_answer(
            question,
            "\n\n".join(context_parts),
        ).strip()
        if generated_answer == INSUFFICIENT_CONTEXT_ANSWER:
            return RAGAnswer(answer=generated_answer, sources=[])

        valid_source_ids = {
            source.source_id for source in sources_by_page.values()
        }
        answer = SOURCE_LABEL_PATTERN.sub(
            lambda match: (
                match.group(0)
                if match.group(1) in valid_source_ids
                else ""
            ),
            generated_answer,
        ).strip()
        sources = list(sources_by_page.values())
        source_summary = "; ".join(
            f"[{source.source_id}] {source.filename}, page {source.page_number}"
            for source in sources
        )
        answer = f"{answer}\n\nSources: {source_summary}"
        return RAGAnswer(answer=answer, sources=sources)
