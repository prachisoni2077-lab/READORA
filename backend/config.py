from pathlib import Path

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    database_path: Path = BASE_DIR / "readora.db"
    uploads_dir: Path = BASE_DIR / "uploads"
    chroma_persist_dir: Path = BASE_DIR / "chroma_db"
    gemini_api_key: SecretStr | None = None
    gemini_model: str = Field(default="gemini-3.5-flash-lite", min_length=1)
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

    @field_validator("gemini_api_key", mode="before")
    @classmethod
    def normalize_gemini_api_key(cls, value: str | SecretStr | None) -> str | SecretStr | None:
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("gemini_model", mode="before")
    @classmethod
    def normalize_gemini_model(cls, value: str) -> str:
        return value.strip()


settings = Settings()
