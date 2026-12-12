import unittest

from pdf_extraction import ExtractedPage
from text_chunking import CHUNK_OVERLAP, CHUNK_SIZE, chunk_pdf_pages


class TextChunkingTests(unittest.TestCase):
    def test_normal_text_produces_a_chunk_with_metadata(self) -> None:
        chunks = chunk_pdf_pages(
            [ExtractedPage(page_number=3, text="A short PDF paragraph.")],
            document_id=41,
            chat_id=12,
        )

        self.assertEqual(len(chunks), 1)
        self.assertEqual(chunks[0].text, "A short PDF paragraph.")
        self.assertEqual(
            chunks[0].metadata,
            {
                "document_id": 41,
                "chat_id": 12,
                "page_number": 3,
                "chunk_index": 0,
            },
        )

    def test_large_text_is_split_into_multiple_chunks(self) -> None:
        pages = [ExtractedPage(page_number=1, text="x" * (CHUNK_SIZE * 2))]

        chunks = chunk_pdf_pages(pages, document_id=1, chat_id=2)

        self.assertGreater(len(chunks), 1)
        self.assertEqual(
            [chunk.metadata["chunk_index"] for chunk in chunks],
            list(range(len(chunks))),
        )

    def test_chunks_overlap_by_the_configured_number_of_characters(self) -> None:
        text = "".join(chr(0x4E00 + index) for index in range(CHUNK_SIZE * 2))
        chunks = chunk_pdf_pages(
            [ExtractedPage(page_number=1, text=text)],
            document_id=1,
            chat_id=2,
        )

        self.assertGreaterEqual(len(chunks), 2)
        self.assertEqual(
            chunks[0].text[-CHUNK_OVERLAP:],
            chunks[1].text[:CHUNK_OVERLAP],
        )

    def test_page_numbers_and_chunk_indexes_are_preserved_per_page(self) -> None:
        chunks = chunk_pdf_pages(
            [
                ExtractedPage(page_number=2, text="first " * 400),
                ExtractedPage(page_number=7, text="second " * 400),
            ],
            document_id=5,
            chat_id=8,
        )

        page_two_indexes = [
            chunk.metadata["chunk_index"]
            for chunk in chunks
            if chunk.metadata["page_number"] == 2
        ]
        page_seven_indexes = [
            chunk.metadata["chunk_index"]
            for chunk in chunks
            if chunk.metadata["page_number"] == 7
        ]

        self.assertGreater(len(page_two_indexes), 1)
        self.assertGreater(len(page_seven_indexes), 1)
        self.assertEqual(page_two_indexes, list(range(len(page_two_indexes))))
        self.assertEqual(page_seven_indexes, list(range(len(page_seven_indexes))))
        self.assertTrue(all(chunk.metadata["document_id"] == 5 for chunk in chunks))
        self.assertTrue(all(chunk.metadata["chat_id"] == 8 for chunk in chunks))

    def test_empty_and_whitespace_only_pages_are_skipped(self) -> None:
        chunks = chunk_pdf_pages(
            [
                ExtractedPage(page_number=1, text=""),
                ExtractedPage(page_number=2, text=" \n\t "),
                ExtractedPage(page_number=3, text="Keep this page."),
            ],
            document_id=1,
            chat_id=2,
        )

        self.assertEqual(len(chunks), 1)
        self.assertEqual(chunks[0].metadata["page_number"], 3)

    def test_every_chunk_respects_the_configured_size(self) -> None:
        chunks = chunk_pdf_pages(
            [ExtractedPage(page_number=1, text="long text " * 300)],
            document_id=1,
            chat_id=2,
        )

        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(len(chunk.text) <= CHUNK_SIZE for chunk in chunks))


if __name__ == "__main__":
    unittest.main()
