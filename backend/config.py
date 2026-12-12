from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    database_path: Path = BASE_DIR / "readora.db"
    uploads_dir: Path = BASE_DIR / "uploads"
    chroma_persist_dir: Path = BASE_DIR / "chroma_db"
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("database_path", "uploads_dir", "chroma_persist_dir", mode="before")
    @classmethod
    def resolve_backend_paths(cls, value: str | Path) -> Path:
        path = Path(value)
        return path if path.is_absolute() else BASE_DIR / path


settings = Settings()
