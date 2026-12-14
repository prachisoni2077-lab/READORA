from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ChatCreate(BaseModel):
    title: str | None = Field(default=None, max_length=255)


class ChatUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=255)


class ChatRead(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatDeleteResponse(BaseModel):
    message: str


class MessageCreate(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class MessageDeleteResponse(BaseModel):
    message: str


class MessageRead(BaseModel):
    id: int
    chat_id: int
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class QuestionCreate(BaseModel):
    question: str = Field(min_length=1, max_length=4000)

    @field_validator("question")
    @classmethod
    def strip_question(cls, value: str) -> str:
        question = value.strip()
        if not question:
            raise ValueError("question must not be empty")
        return question


class SourceCitationRead(BaseModel):
    source_id: str
    document_id: int
    filename: str
    page_number: int


class QuestionResponse(BaseModel):
    user_message: MessageRead
    assistant_message: MessageRead
    sources: list[SourceCitationRead]


class DocumentCreate(BaseModel):
    chat_id: int
    filename: str = Field(max_length=255)
    file_path: str
    file_size: int = Field(ge=0)
    processing_status: Literal["uploaded", "processing", "processed", "failed"] = "uploaded"


class DocumentRead(BaseModel):
    id: int
    chat_id: int
    filename: str
    file_path: str
    file_size: int
    processing_status: Literal["uploaded", "processing", "processed", "failed"]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DocumentUploadResponse(BaseModel):
    document_id: int
    chat_id: int
    original_filename: str
    file_size: int
    processing_status: Literal["uploaded", "processing", "processed", "failed"]
    created_at: datetime


class DocumentDeleteResponse(BaseModel):
    message: str
