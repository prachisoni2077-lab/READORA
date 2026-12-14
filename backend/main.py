from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import models
from chroma_service import ChromaService
from config import settings
from database import create_db_and_tables
from routes.chats import router as chats_router
from routes.documents import router as documents_router
from routes.messages import router as messages_router


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    settings.chroma_persist_dir.mkdir(parents=True, exist_ok=True)
    settings.database_path.parent.mkdir(parents=True, exist_ok=True)
    create_db_and_tables()
    app.state.chroma_service = ChromaService()
    try:
        yield
    finally:
        app.state.chroma_service.close()


app = FastAPI(
    title="Readora API",
    description="AI-powered PDF Chatbot",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=[
        "DELETE",
        "GET",
        "HEAD",
        "OPTIONS",
        "PATCH",
        "POST",
        "PUT",
        "QUERY",
    ],
    allow_headers=["*"],
)

app.include_router(chats_router)
app.include_router(documents_router)
app.include_router(messages_router)


@app.get("/")
def home() -> dict[str, str]:
    return {"message": "Welcome to Readora API!"}


@app.get("/health")
def health_check() -> dict[str, str]:
    return {
        "status": "healthy",
        "application": "Readora",
    }
