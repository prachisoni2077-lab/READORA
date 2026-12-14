import os
import unittest
from unittest.mock import Mock, patch

from langchain_core.messages import AIMessage
from pydantic import SecretStr

from config import Settings
from gemini_service import (
    GeminiAPIError,
    GeminiConfigurationError,
    GeminiService,
    SYSTEM_INSTRUCTIONS,
)


class GeminiServiceTests(unittest.TestCase):
    def test_environment_configuration_keeps_api_key_secret(self) -> None:
        with patch.dict(
            os.environ,
            {
                "GEMINI_API_KEY": "test-key-not-for-logs",
                "GEMINI_MODEL": "gemini-3.5-flash-lite",
            },
        ):
            configured = Settings(_env_file=None)

        self.assertIsInstance(configured.gemini_api_key, SecretStr)
        self.assertEqual(configured.gemini_model, "gemini-3.5-flash-lite")
        self.assertEqual(str(configured.gemini_api_key), "**********")

    def test_model_default_uses_free_tier_recommendation(self) -> None:
        with patch.dict(os.environ, {}, clear=True):
            configured = Settings(_env_file=None)

        self.assertEqual(configured.gemini_model, "gemini-3.5-flash-lite")

    def test_empty_environment_api_key_is_treated_as_unconfigured(self) -> None:
        with patch.dict(
            os.environ,
            {"GEMINI_API_KEY": "", "GEMINI_MODEL": "gemini-4-neon"},
        ):
            configured = Settings(_env_file=None)

        self.assertIsNone(configured.gemini_api_key)

    def test_builds_gemini_client_from_secret_and_configured_model(self) -> None:
        api_key = SecretStr("test-gemini-key")
        model_client = Mock()
        model_client.invoke.return_value = AIMessage(content="Grounded answer.")

        with (
            patch("gemini_service.settings.gemini_api_key", api_key),
            patch(
                "gemini_service.settings.gemini_model",
                "gemini-3.5-flash-lite",
            ),
            patch(
                "gemini_service.ChatGoogleGenerativeAI",
                return_value=model_client,
            ) as model_factory,
        ):
            answer = GeminiService().generate_answer(
                "What does the report say?",
                "[S1] report.pdf, page 3\nRelevant excerpt.",
            )

        self.assertEqual(answer, "Grounded answer.")
        model_factory.assert_called_once_with(
            model="gemini-3.5-flash-lite",
            api_key=api_key,
            vertexai=False,
            retries=2,
            request_timeout=45.0,
        )
        messages = model_client.invoke.call_args.args[0]
        self.assertEqual(messages[0].content, SYSTEM_INSTRUCTIONS)
        self.assertIn("Question:\nWhat does the report say?", messages[1].content)
        self.assertIn("[S1] report.pdf, page 3", messages[1].content)

    def test_text_content_blocks_are_joined_and_non_text_blocks_ignored(self) -> None:
        model_client = Mock()
        model_client.invoke.return_value = AIMessage(
            content=[
                {"type": "text", "text": "Grounded "},
                {"type": "image", "data": "ignored"},
                {"type": "text", "text": "answer."},
            ]
        )

        answer = GeminiService(model_client=model_client).generate_answer(
            "Question",
            "Context",
        )

        self.assertEqual(answer, "Grounded answer.")

    def test_content_blocks_without_text_raise_safe_api_error(self) -> None:
        model_client = Mock()
        model_client.invoke.return_value = AIMessage(
            content=[{"type": "image", "data": "ignored"}]
        )

        with self.assertRaisesRegex(
            GeminiAPIError,
            "Gemini returned an empty or invalid response.",
        ):
            GeminiService(model_client=model_client).generate_answer(
                "Question",
                "Context",
            )

    def test_missing_api_key_fails_without_creating_client(self) -> None:
        with (
            patch("gemini_service.settings.gemini_api_key", None),
            patch("gemini_service.ChatGoogleGenerativeAI") as model_factory,
        ):
            with self.assertRaises(GeminiConfigurationError):
                GeminiService().generate_answer("Question", "Context")

        model_factory.assert_not_called()

    def test_api_error_does_not_expose_provider_error_or_api_key(self) -> None:
        secret = "test-key-not-for-logs"
        model_client = Mock()
        model_client.invoke.side_effect = RuntimeError(
            f"provider error included {secret}"
        )

        with self.assertLogs("gemini_service", level="ERROR") as captured:
            with self.assertRaises(GeminiAPIError) as raised:
                GeminiService(model_client=model_client).generate_answer(
                    "Question",
                    "Context",
                )

        self.assertNotIn(secret, str(raised.exception))
        self.assertNotIn(secret, "\n".join(captured.output))
        self.assertEqual(str(raised.exception), "Gemini request failed.")


if __name__ == "__main__":
    unittest.main()
