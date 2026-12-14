import os
import sys
from collections.abc import Iterator
from typing import Any


OPT_IN_VARIABLE = "READORA_RUN_GEMINI_SMOKE"
PROMPT = "Reply with exactly: READORA_GEMINI_SMOKE_OK"


def _error_chain(error: BaseException) -> Iterator[BaseException]:
    seen: set[int] = set()
    current: BaseException | None = error
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        yield current
        current = current.__cause__ or current.__context__


def _provider_status_code(error: BaseException) -> int | None:
    for cause in _error_chain(error):
        code: Any = getattr(cause, "code", None)
        if isinstance(code, int) and not isinstance(code, bool):
            return code
    return None


def _failure_message(error: BaseException) -> str:
    status_code = _provider_status_code(error)
    if status_code == 401:
        return "Authentication failed (HTTP 401). Check the API key and project."
    if status_code == 402:
        return "Billing/payment is required (HTTP 402). Check project billing."
    if status_code == 403:
        return (
            "Access was denied (HTTP 403). Check key restrictions, project status, "
            "and paid-tier eligibility."
        )
    if status_code == 404:
        return (
            "The model is unavailable (HTTP 404). Check the model ID and its "
            "availability to this project."
        )
    if status_code == 429:
        return "Quota or rate limit exceeded (HTTP 429). Check project limits."
    if status_code is not None and status_code >= 500:
        return f"Gemini service returned HTTP {status_code}; retry later."
    if status_code is not None:
        return (
            f"Gemini rejected the request (HTTP {status_code}). Check model and "
            "request compatibility."
        )
    return (
        "Gemini smoke test failed before a classified API response "
        f"({type(error).__name__}). Check the SDK setup and network connection."
    )


def _extract_response_text(content: Any) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        text_parts = []
        for block in content:
            if isinstance(block, str):
                text_parts.append(block)
            elif isinstance(block, dict) and block.get("type") == "text":
                text = block.get("text")
                if isinstance(text, str):
                    text_parts.append(text)
        return "".join(text_parts)
    return ""


def _safe_metadata_label(value: Any) -> str | None:
    if isinstance(value, bool):
        return str(value).lower()
    if isinstance(value, int):
        return str(value)
    if not isinstance(value, str):
        value = getattr(value, "name", None)
    if isinstance(value, str) and value.replace("_", "").replace("-", "").isalnum():
        return value
    return None


def _empty_response_details(response: Any) -> str:
    metadata = getattr(response, "response_metadata", None)
    if not isinstance(metadata, dict):
        return ""

    details = []
    for field in ("finish_reason", "normalized_finish_reason"):
        value = _safe_metadata_label(metadata.get(field))
        if value is not None:
            details.append(f"{field}={value}")

    prompt_feedback = metadata.get("prompt_feedback")
    if isinstance(prompt_feedback, dict):
        block_reason = _safe_metadata_label(prompt_feedback.get("block_reason"))
        if block_reason is not None:
            details.append(f"prompt_block_reason={block_reason}")

    safety_ratings = metadata.get("safety_ratings")
    if isinstance(safety_ratings, list):
        ratings = []
        for rating in safety_ratings:
            if not isinstance(rating, dict):
                continue
            category = _safe_metadata_label(rating.get("category"))
            probability = _safe_metadata_label(rating.get("probability"))
            blocked = rating.get("blocked")
            if category is not None:
                rating_detail = category
                if probability is not None:
                    rating_detail += f"/{probability}"
                if isinstance(blocked, bool):
                    rating_detail += f"/blocked={str(blocked).lower()}"
                ratings.append(rating_detail)
        if ratings:
            details.append(f"safety_ratings={','.join(ratings)}")

    return f" Details: {'; '.join(details)}." if details else ""


def _run_smoke_test() -> int:
    from google import genai
    from google.genai import types
    from langchain_core.messages import HumanMessage
    from langchain_google_genai import ChatGoogleGenerativeAI

    from config import settings

    api_key = settings.gemini_api_key
    if api_key is None or not api_key.get_secret_value().strip():
        print("Gemini smoke test cannot run: GEMINI_API_KEY is not configured.")
        return 1

    try:
        client = genai.Client(
            api_key=api_key.get_secret_value(),
            vertexai=False,
            http_options=types.HttpOptions(
                retry_options=types.HttpRetryOptions(attempts=1)
            ),
        )
        model = ChatGoogleGenerativeAI(
            model=settings.gemini_model,
            api_key=api_key,
            vertexai=False,
            client=client,
            temperature=None,
            max_retries=0,
            request_timeout=30.0,
        )
        response = model.invoke([HumanMessage(content=PROMPT)])
    except Exception as error:
        print(_failure_message(error))
        return 1

    if not _extract_response_text(response.content).strip():
        print(
            "Gemini smoke test failed: no text was returned."
            f"{_empty_response_details(response)}"
        )
        return 1

    print(f"Gemini smoke test passed using model {settings.gemini_model}.")
    return 0


def main() -> int:
    if os.environ.get(OPT_IN_VARIABLE) != "1":
        print(
            "Gemini smoke test not run. Set "
            f"{OPT_IN_VARIABLE}=1 to authorize a live API request."
        )
        return 2
    return _run_smoke_test()


if __name__ == "__main__":
    sys.exit(main())
