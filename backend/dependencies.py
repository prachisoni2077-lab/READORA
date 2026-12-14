from fastapi import Depends, Request

from chroma_service import ChromaService
from embedding_service import EmbeddingService
from gemini_service import GeminiService
from rag_service import RAGService


def get_chroma_service(request: Request) -> ChromaService:
    return request.app.state.chroma_service


def get_embedding_service() -> EmbeddingService:
    return EmbeddingService()


def get_gemini_service() -> GeminiService:
    return GeminiService()


def get_rag_service(
    chroma_service: ChromaService = Depends(get_chroma_service),
    embedding_service: EmbeddingService = Depends(get_embedding_service),
    gemini_service: GeminiService = Depends(get_gemini_service),
) -> RAGService:
    return RAGService(
        embedding_service=embedding_service,
        chroma_service=chroma_service,
        gemini_service=gemini_service,
    )
