from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader
from pypdf.errors import PdfReadError


@dataclass(frozen=True)
class ExtractedPage:
    page_number: int
    text: str


class PdfExtractionError(Exception):
    pass


class InvalidPdfError(PdfExtractionError):
    pass


class EncryptedPdfError(PdfExtractionError):
    pass


class NoExtractableTextError(PdfExtractionError):
    pass


def extract_pdf_text(file_path: Path) -> list[ExtractedPage]:
    try:
        with file_path.open("rb") as pdf_file:
            reader = PdfReader(pdf_file, strict=True)
            if reader.is_encrypted:
                try:
                    decrypted = reader.decrypt("")
                except PdfReadError as error:
                    raise EncryptedPdfError(
                        "PDF is encrypted and requires a password."
                    ) from error
                if not decrypted:
                    raise EncryptedPdfError(
                        "PDF is encrypted and requires a password."
                    )

            pages = [
                ExtractedPage(page_number, (page.extract_text() or "").strip())
                for page_number, page in enumerate(reader.pages, start=1)
            ]
    except PdfExtractionError:
        raise
    except (OSError, PdfReadError, ValueError) as error:
        raise InvalidPdfError("PDF is invalid, corrupted, or unreadable.") from error

    if not any(page.text for page in pages):
        raise NoExtractableTextError(
            "PDF contains no extractable text; it may be empty or scanned."
        )

    return pages
