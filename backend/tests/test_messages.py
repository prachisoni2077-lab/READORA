import unittest
from unittest.mock import Mock

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from models import Base, Chat, Message
from gemini_service import GeminiAPIError, GeminiConfigurationError
from rag_service import RAGAnswer, SourceCitation
from routes.messages import create_message, create_question
from schemas import MessageCreate, QuestionCreate


class QuestionRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        self.database = Session(self.engine)
        self.addCleanup(self.database.close)

        chat = Chat(title="Question test")
        self.database.add(chat)
        self.database.commit()
        self.chat_id = chat.id

        self.rag_service = Mock()
        self.rag_service.answer_question.return_value = RAGAnswer(
            answer="The document gives the answer.\n\nSources: [S1] guide.pdf, page 2",
            sources=[
                SourceCitation(
                    source_id="S1",
                    document_id=7,
                    filename="guide.pdf",
                    page_number=2,
                )
            ],
        )

    def test_question_endpoint_persists_both_messages_and_returns_sources(self) -> None:
        response = create_question(
            self.chat_id,
            QuestionCreate(question="  What does it say?  "),
            self.database,
            self.rag_service,
        )

        self.assertEqual(response.user_message.role, "user")
        self.assertEqual(response.user_message.content, "What does it say?")
        self.assertEqual(response.assistant_message.role, "assistant")
        self.assertIn("page 2", response.assistant_message.content)
        self.assertEqual(response.sources[0].filename, "guide.pdf")
        self.assertEqual(response.sources[0].page_number, 2)
        self.assertEqual(
            [
                (message.role, message.content)
                for message in self.database.query(Message)
                .order_by(Message.id)
                .all()
            ],
            [
                ("user", "What does it say?"),
                (
                    "assistant",
                    "The document gives the answer.\n\nSources: [S1] guide.pdf, page 2",
                ),
            ],
        )
        self.rag_service.answer_question.assert_called_once_with(
            "What does it say?",
            self.chat_id,
            {},
        )

    def test_generic_message_endpoint_contract_is_unchanged(self) -> None:
        result = create_message(
            self.chat_id,
            MessageCreate(role="user", content="Existing generic message."),
            self.database,
        )

        self.assertIsInstance(result, Message)
        self.assertEqual(result.role, "user")
        self.assertEqual(result.content, "Existing generic message.")

    def test_gemini_errors_return_safe_http_responses(self) -> None:
        secret = "test-key-not-for-response"
        failures = (
            (GeminiConfigurationError(f"missing config {secret}"), 503),
            (GeminiAPIError(f"provider failure {secret}"), 502),
        )

        for error, expected_status in failures:
            with self.subTest(expected_status=expected_status):
                self.rag_service.answer_question.side_effect = error
                with self.assertRaises(HTTPException) as raised:
                    create_question(
                        self.chat_id,
                        QuestionCreate(question="Question"),
                        self.database,
                        self.rag_service,
                    )

                self.assertEqual(raised.exception.status_code, expected_status)
                self.assertNotIn(secret, raised.exception.detail)
                self.rag_service.answer_question.side_effect = None
                self.rag_service.answer_question.return_value = RAGAnswer(
                    answer="Fallback.",
                    sources=[],
                )

        messages = self.database.query(Message).all()
        self.assertEqual([message.role for message in messages], ["user", "user"])


if __name__ == "__main__":
    unittest.main()
