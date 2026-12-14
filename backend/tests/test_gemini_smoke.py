import contextlib
import io
import os
import unittest
from unittest.mock import Mock, patch

from google import genai
import langchain_google_genai
from pydantic import SecretStr

from smoke_gemini import (
    OPT_IN_VARIABLE,
    PROMPT,
    _failure_message,
    _run_smoke_test,
    main,
)


class ProviderError(Exception):
    def __init__(self, code: int, message: str) -> None:
        super().__init__(message)
        self.code = code


class GeminiSmokeTestHelpersTests(unittest.TestCase):
    def test_api_statuses_have_sanitized_actionable_messages(self) -> None:
        expected_fragments = {
            401: "Authentication failed",
            402: "Billing/payment is required",
            403: "Access was denied",
            404: "model is unavailable",
            429: "Quota or rate limit exceeded",
        }

        for status_code, expected in expected_fragments.items():
            with self.subTest(status_code=status_code):
                message = _failure_message(
                    ProviderError(status_code, "private provider detail")
                )
                self.assertIn(expected, message)
                self.assertNotIn("private provider detail", message)

    def test_status_is_found_through_sdk_adapter_exception_chain(self) -> None:
        provider_error = ProviderError(429, "private provider detail")
        try:
            raise RuntimeError("adapter error") from provider_error
        except RuntimeError as error:
            message = _failure_message(error)

        self.assertIn("Quota or rate limit exceeded", message)
        self.assertNotIn("private provider detail", message)

    def test_live_request_requires_explicit_opt_in(self) -> None:
        output = io.StringIO()
        with (
            patch.dict(os.environ, {OPT_IN_VARIABLE: "0"}),
            patch("smoke_gemini._run_smoke_test") as run_smoke_test,
            contextlib.redirect_stdout(output),
        ):
            result = main()

        self.assertEqual(result, 2)
        self.assertIn(OPT_IN_VARIABLE, output.getvalue())
        run_smoke_test.assert_not_called()

    def test_smoke_invocation_disables_retries_at_both_sdk_layers(self) -> None:
        api_key = SecretStr("smoke-test-key")
        model_client = Mock()
        model_client.invoke.return_value = Mock(
            content=[
                {"type": "thinking", "thinking": "Internal reasoning"},
                {"type": "text", "text": "Smoke response."},
            ]
        )
        output = io.StringIO()

        with (
            patch("config.settings.gemini_api_key", api_key),
            patch("config.settings.gemini_model", "gemini-3.5-flash-lite"),
            patch.object(genai, "Client") as google_client_factory,
            patch.object(
                langchain_google_genai,
                "ChatGoogleGenerativeAI",
                return_value=model_client,
            ) as model_factory,
            contextlib.redirect_stdout(output),
        ):
            result = _run_smoke_test()

        self.assertEqual(result, 0)
        lower_level_options = google_client_factory.call_args.kwargs[
            "http_options"
        ].retry_options
        self.assertEqual(lower_level_options.attempts, 1)
        self.assertEqual(model_factory.call_args.kwargs["max_retries"], 0)
        model_client.invoke.assert_called_once()
        messages = model_client.invoke.call_args.args[0]
        self.assertEqual(len(messages), 1)
        self.assertEqual(messages[0].content, PROMPT)
        self.assertNotIn("smoke-test-key", output.getvalue())

    def test_empty_response_reports_only_allowlisted_metadata(self) -> None:
        api_key = SecretStr("smoke-test-key")
        model_client = Mock()
        model_client.invoke.return_value = Mock(
            content=[{"type": "thinking", "thinking": "not user-facing text"}],
            response_metadata={
                "finish_reason": "SAFETY",
                "normalized_finish_reason": "CONTENT_FILTER",
                "prompt_feedback": {
                    "block_reason": "SAFETY",
                    "block_reason_message": "private provider detail",
                },
                "safety_ratings": [
                    {
                        "category": "HARM_CATEGORY_HARASSMENT",
                        "probability": "HIGH",
                        "blocked": True,
                        "private": "do not show",
                    }
                ],
                "private": "do not show",
            },
        )
        output = io.StringIO()

        with (
            patch("config.settings.gemini_api_key", api_key),
            patch("config.settings.gemini_model", "gemini-3.5-flash-lite"),
            patch.object(genai, "Client"),
            patch.object(
                langchain_google_genai,
                "ChatGoogleGenerativeAI",
                return_value=model_client,
            ),
            contextlib.redirect_stdout(output),
        ):
            result = _run_smoke_test()

        self.assertEqual(result, 1)
        message = output.getvalue()
        self.assertIn("finish_reason=SAFETY", message)
        self.assertIn("prompt_block_reason=SAFETY", message)
        self.assertIn(
            "safety_ratings=HARM_CATEGORY_HARASSMENT/HIGH/blocked=true",
            message,
        )
        self.assertNotIn("private provider detail", message)
        self.assertNotIn("do not show", message)
        self.assertNotIn("smoke-test-key", message)


if __name__ == "__main__":
    unittest.main()
