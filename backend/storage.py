from pathlib import Path

from config import settings


def resolve_upload_path(file_path: str) -> Path | None:
    uploads_root = settings.uploads_dir.resolve()
    candidate = Path(file_path).resolve()
    try:
        candidate.relative_to(uploads_root)
    except ValueError:
        return None
    return candidate
