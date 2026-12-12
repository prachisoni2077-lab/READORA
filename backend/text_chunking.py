from dataclasses import dataclass
from typing import TypedDict

from langchain_text_splitters import RecursiveCharacterTextSplitter

from pdf_extraction import ExtractedPage


CHUNK_SIZE = 1000
CHUNK_OVERLAP = 150


class ChunkMetadata(TypedDict):
    document_id: int
    chat_id: int
    page_number: int
    chunk_index: int


@dataclass(frozen=True)
class TextChunk:
    text: str
    metadata: ChunkMetadata


def chunk_pdf_pages(
    pages: list[ExtractedPage],
    *,
    document_id: int,
    chat_id: int,
) -> list[TextChunk]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )
    chunks: list[TextChunk] = []

    for page in pages:
        if not page.text.strip():
            continue

        page_chunks = splitter.split_text(page.text.strip())
        for chunk_index, text in enumerate(page_chunks):
            chunks.append(
                TextChunk(
                    text=text,
                    metadata={
                        "document_id": document_id,
                        "chat_id": chat_id,
                        "page_number": page.page_number,
                        "chunk_index": chunk_index,
                    },
                )
            )

    return chunks
