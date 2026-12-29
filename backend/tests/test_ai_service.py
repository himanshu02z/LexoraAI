"""Unit tests for AIWritingService JSON extraction, retries, sanitization, and provider adapters."""

import json
import logging
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime

import httpx
import pytest

from app.config import Settings
from app.exceptions import (
    AIConfigurationError,
    AIProviderError,
    AIResponseFormatError,
)
from app.services.ai_service import (
    AIWritingService,
    build_http_timeout,
    extract_json_payload,
    parse_retry_after,
    sanitize_provider_text,
)


def _gemini_success_response(payload: dict, include_thought: bool = False) -> httpx.Response:
    parts = []
    if include_thought:
        parts.append({"text": "Internal reasoning that is not JSON", "thought": True})
    parts.append({"text": json.dumps(payload)})
    return httpx.Response(
        200,
        json={"candidates": [{"content": {"parts": parts}}]},
    )


def _gemini_error_response(
    status_code: int,
    status: str,
    message: str,
    headers: dict = None,
) -> httpx.Response:
    return httpx.Response(
        status_code,
        headers=headers or {},
        json={"error": {"code": status_code, "status": status, "message": message}},
    )


def test_extract_json_handles_plain_and_fenced_json():
    raw = '{"improved_text": "Hello.", "corrections": [], "explanation": "OK", "detected_language": "English"}'
    assert extract_json_payload(raw)["improved_text"] == "Hello."

    fenced = f"```json\n{raw}\n```"
    assert extract_json_payload(fenced)["improved_text"] == "Hello."

    with pytest.raises(AIResponseFormatError):
        extract_json_payload("Not valid JSON at all")


def test_sanitize_provider_text_redacts_secrets():
    secret = "custom-secret-value-12345"
    raw = (
        f"Failed with {secret}, AIzaSyFakeKeyValueThatIsLongEnough12345, "
        "sk-1234567890abcdefghijklmnop, ?key=abc123def, and Bearer tok_987654"
    )
    cleaned = sanitize_provider_text(raw, api_key=secret)
    assert secret not in cleaned
    assert "AIzaSyFakeKeyValueThatIsLongEnough12345" not in cleaned
    assert "sk-1234567890abcdefghijklmnop" not in cleaned
    assert "abc123def" not in cleaned
    assert "tok_987654" not in cleaned
    assert "[REDACTED]" in cleaned


def test_parse_retry_after_numeric_and_http_date():
    assert parse_retry_after(None) is None
    assert parse_retry_after("") is None
    assert parse_retry_after("not-a-date") is None
    assert parse_retry_after("3") == 3.0
    assert parse_retry_after("1.5") == 1.5

    future = datetime.now(timezone.utc) + timedelta(seconds=5)
    parsed = parse_retry_after(format_datetime(future, usegmt=True))
    assert parsed is not None
    assert 0.0 <= parsed <= 6.0


@pytest.mark.asyncio
async def test_ai_service_missing_key_raises_config_error():
    settings = Settings(ai_provider="openai", ai_api_key=None)
    service = AIWritingService(settings=settings)
    with pytest.raises(AIConfigurationError):
        await service.improve_writing("Hello world", "professional", "fix_grammar")


@pytest.mark.asyncio
async def test_ai_service_openai_success():
    payload = {
        "improved_text": "Could you please submit the project by tomorrow?",
        "corrections": ["Softened phrasing for a professional tone."],
        "explanation": "Rewrote the request politely.",
        "detected_language": "English",
    }

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path.endswith("/chat/completions")
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": json.dumps(payload)}}]},
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(ai_provider="openai", ai_api_key="sk-test")
        service = AIWritingService(settings=settings, http_client=http_client)
        result = await service.improve_writing("Need project tmrw", "professional", "rewrite")

    assert result.improved_text == payload["improved_text"]
    assert result.detected_language == "English"


@pytest.mark.asyncio
async def test_ai_service_malformed_json_raises_format_error():
    def handler(_: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "{not valid json"}}]},
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(ai_provider="openai", ai_api_key="sk-test")
        service = AIWritingService(settings=settings, http_client=http_client)
        with pytest.raises(AIResponseFormatError):
            await service.improve_writing("Hello", "casual", "rewrite")


@pytest.mark.asyncio
async def test_ai_service_provider_500_not_retried_raises_provider_error():
    attempts = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        return httpx.Response(500, text="Internal failure")

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(ai_provider="openai", ai_api_key="sk-test", ai_max_attempts=3)
        service = AIWritingService(settings=settings, http_client=http_client)
        with pytest.raises(AIProviderError) as exc_info:
            await service.improve_writing("Hello", "casual", "rewrite")

    assert attempts == 1
    assert "Internal failure" in exc_info.value.provider_message


@pytest.mark.asyncio
async def test_ai_service_gemini_adapter_filters_thought_parts():
    payload = {
        "improved_text": "Please send the report by tomorrow.",
        "corrections": ["Improved politeness."],
        "explanation": "Adjusted to a polite tone.",
        "detected_language": "English",
    }

    def handler(request: httpx.Request) -> httpx.Response:
        assert "generateContent" in str(request.url)
        assert "gemini-3.8-flash" in str(request.url)
        assert request.headers.get("x-goog-api-key") == "gem-test-key"
        return _gemini_success_response(payload, include_thought=True)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(
            ai_provider="gemini",
            ai_api_key="gem-test-key",
            ai_model="gemini-3.8-flash",
        )
        service = AIWritingService(settings=settings, http_client=http_client)
        result = await service.improve_writing("Send report tmrw", "professional", "rewrite")

    assert result.improved_text == payload["improved_text"]


@pytest.mark.asyncio
async def test_gemini_503_retries_with_exponential_backoff_and_succeeds():
    payload = {
        "improved_text": "He doesn't know how to write properly.",
        "corrections": ["Corrected subject-verb agreement."],
        "explanation": "Fixed grammar.",
        "detected_language": "English",
    }
    attempts = 0
    delays = []

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        if attempts < 3:
            return _gemini_error_response(
                503,
                "UNAVAILABLE",
                "This model is currently experiencing high demand. Please try again later.",
            )
        return _gemini_success_response(payload)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(
            ai_provider="gemini",
            ai_api_key="gem-test-key",
            ai_model="gemini-3.8-flash",
            ai_max_attempts=3,
            ai_retry_base_delay=1.0,
            ai_retry_max_delay=8.0,
        )
        service = AIWritingService(
            settings=settings,
            http_client=http_client,
            sleep_fn=fake_sleep,
        )
        result = await service.improve_writing("He dont knows.", "professional", "fix_grammar")

    assert attempts == 3
    assert delays == [1.0, 2.0]
    assert result.improved_text == payload["improved_text"]


@pytest.mark.asyncio
async def test_gemini_503_exhausts_retries_and_preserves_sanitized_error(caplog):
    secret_key = "gem-super-secret-value-999"
    attempts = 0
    delays = []

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        return _gemini_error_response(
            503,
            "UNAVAILABLE",
            f"This model is currently experiencing high demand. key={secret_key}",
        )

    transport = httpx.MockTransport(handler)
    with caplog.at_level(logging.WARNING):
        async with httpx.AsyncClient(transport=transport) as http_client:
            settings = Settings(
                ai_provider="gemini",
                ai_api_key=secret_key,
                ai_model="gemini-3.8-flash",
                ai_max_attempts=3,
                ai_retry_base_delay=0.5,
                ai_retry_max_delay=5.0,
            )
            service = AIWritingService(
                settings=settings,
                http_client=http_client,
                sleep_fn=fake_sleep,
            )
            with pytest.raises(AIProviderError) as exc_info:
                await service.improve_writing("Hello.", "casual", "rewrite")

    assert attempts == 3
    assert delays == [0.5, 1.0]
    err = exc_info.value
    assert err.status_code == 503
    assert err.code == "provider_unavailable"
    assert err.provider_status == "UNAVAILABLE"
    assert err.attempts == 3
    assert "high demand" in err.message
    assert secret_key not in err.message
    assert secret_key not in err.provider_message
    assert secret_key not in caplog.text


@pytest.mark.asyncio
async def test_gemini_429_respects_retry_after_and_succeeds():
    payload = {
        "improved_text": "Hello there!",
        "corrections": [],
        "explanation": "Polished greeting.",
        "detected_language": "English",
    }
    attempts = 0
    delays = []

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            return _gemini_error_response(
                429,
                "RESOURCE_EXHAUSTED",
                "Rate limit exceeded.",
                headers={"Retry-After": "4"},
            )
        return _gemini_success_response(payload)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(
            ai_provider="gemini",
            ai_api_key="gem-test-key",
            ai_model="gemini-3.8-flash",
            ai_max_attempts=3,
            ai_retry_base_delay=1.0,
            ai_retry_max_delay=10.0,
        )
        service = AIWritingService(
            settings=settings,
            http_client=http_client,
            sleep_fn=fake_sleep,
        )
        result = await service.improve_writing("hey", "friendly", "rewrite")

    assert attempts == 2
    assert delays == [4.0]
    assert result.improved_text == "Hello there!"


@pytest.mark.asyncio
async def test_gemini_429_caps_excessive_retry_after_and_exhausts():
    attempts = 0
    delays = []

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        return _gemini_error_response(
            429,
            "RESOURCE_EXHAUSTED",
            "Quota exceeded for this minute.",
            headers={"Retry-After": "120"},
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(
            ai_provider="gemini",
            ai_api_key="gem-test-key",
            ai_model="gemini-3.8-flash",
            ai_max_attempts=3,
            ai_retry_base_delay=1.0,
            ai_retry_max_delay=6.0,
        )
        service = AIWritingService(
            settings=settings,
            http_client=http_client,
            sleep_fn=fake_sleep,
        )
        with pytest.raises(AIProviderError) as exc_info:
            await service.improve_writing("Hello.", "casual", "rewrite")

    assert attempts == 3
    assert delays == [6.0, 6.0]
    assert exc_info.value.status_code == 429
    assert exc_info.value.code == "provider_rate_limit"
    assert exc_info.value.provider_status == "RESOURCE_EXHAUSTED"
    assert exc_info.value.attempts == 3
    assert "Quota exceeded" in exc_info.value.message


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "status_code,provider_status,expected_exc,expected_code",
    [
        (401, "UNAUTHENTICATED", AIConfigurationError, "ai_auth_error"),
        (403, "PERMISSION_DENIED", AIConfigurationError, "ai_auth_error"),
        (404, "NOT_FOUND", AIConfigurationError, "ai_model_not_found"),
        (400, "INVALID_ARGUMENT", AIProviderError, "ai_invalid_request"),
    ],
)
async def test_gemini_permanent_errors_are_not_retried(
    status_code, provider_status, expected_exc, expected_code
):
    attempts = 0
    delays = []

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        return _gemini_error_response(
            status_code,
            provider_status,
            f"Permanent failure ({provider_status}).",
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(
            ai_provider="gemini",
            ai_api_key="gem-test-key",
            ai_model="gemini-3.8-flash",
            ai_max_attempts=3,
        )
        service = AIWritingService(
            settings=settings,
            http_client=http_client,
            sleep_fn=fake_sleep,
        )
        with pytest.raises(expected_exc) as exc_info:
            await service.improve_writing("Hello.", "casual", "rewrite")

    assert attempts == 1
    assert delays == []
    assert exc_info.value.code == expected_code
    assert exc_info.value.status_code == status_code
    assert provider_status in exc_info.value.provider_message


def test_build_http_timeout_defaults_to_120s_read_and_10s_connect():
    settings = Settings(ai_provider="gemini", ai_api_key="gem-test-key")
    timeout = build_http_timeout(settings)
    assert timeout.read == 120.0
    assert timeout.connect == 10.0
    assert timeout.write == 30.0
    assert timeout.pool == 10.0


@pytest.mark.asyncio
async def test_gemini_timeout_retries_with_backoff_and_succeeds():
    payload = {
        "improved_text": "Please review the attached report.",
        "corrections": ["Clarified phrasing."],
        "explanation": "Made the request clearer.",
        "detected_language": "English",
    }
    attempts = 0
    delays = []

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        if attempts < 3:
            raise httpx.ReadTimeout("Read timed out", request=request)
        return _gemini_success_response(payload)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(
            ai_provider="gemini",
            ai_api_key="gem-test-key",
            ai_model="gemini-3.8-flash",
            ai_timeout_seconds=120.0,
            ai_max_attempts=3,
            ai_retry_base_delay=1.0,
            ai_retry_max_delay=10.0,
        )
        service = AIWritingService(
            settings=settings,
            http_client=http_client,
            sleep_fn=fake_sleep,
        )
        result = await service.improve_writing("pls check report", "professional", "rewrite")

    assert attempts == 3
    assert delays == [1.0, 2.0]
    assert result.improved_text == payload["improved_text"]


@pytest.mark.asyncio
async def test_gemini_timeout_exhausts_retries_and_returns_504(caplog):
    secret_key = "gem-timeout-secret-xyz"
    attempts = 0
    delays = []

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        raise httpx.ReadTimeout(f"Timed out calling endpoint with key={secret_key}", request=request)

    transport = httpx.MockTransport(handler)
    with caplog.at_level(logging.WARNING):
        async with httpx.AsyncClient(transport=transport) as http_client:
            settings = Settings(
                ai_provider="gemini",
                ai_api_key=secret_key,
                ai_model="gemini-3.8-flash",
                ai_timeout_seconds=120.0,
                ai_max_attempts=3,
                ai_retry_base_delay=1.0,
                ai_retry_max_delay=10.0,
            )
            service = AIWritingService(
                settings=settings,
                http_client=http_client,
                sleep_fn=fake_sleep,
            )
            with pytest.raises(AIProviderError) as exc_info:
                await service.improve_writing("Hello.", "casual", "rewrite")

    assert attempts == 3
    assert delays == [1.0, 2.0]
    err = exc_info.value
    assert err.status_code == 504
    assert err.code == "ai_timeout"
    assert err.provider_status == "TIMEOUT"
    assert err.attempts == 3
    assert "120s" in err.message
    assert secret_key not in err.message
    assert secret_key not in caplog.text


@pytest.mark.asyncio
async def test_gemini_mixed_timeout_and_503_retries_and_succeeds():
    payload = {
        "improved_text": "We will share the update shortly.",
        "corrections": ["Improved professionalism."],
        "explanation": "Made wording concise and polite.",
        "detected_language": "English",
    }
    attempts = 0
    delays = []

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            raise httpx.ConnectTimeout("Connection timed out", request=request)
        if attempts == 2:
            return _gemini_error_response(
                503,
                "UNAVAILABLE",
                "This model is currently experiencing high demand.",
            )
        return _gemini_success_response(payload)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as http_client:
        settings = Settings(
            ai_provider="gemini",
            ai_api_key="gem-test-key",
            ai_model="gemini-3.8-flash",
            ai_timeout_seconds=120.0,
            ai_max_attempts=3,
            ai_retry_base_delay=1.0,
            ai_retry_max_delay=10.0,
        )
        service = AIWritingService(
            settings=settings,
            http_client=http_client,
            sleep_fn=fake_sleep,
        )
        result = await service.improve_writing("update soon", "professional", "rewrite")

    assert attempts == 3
    assert delays == [1.0, 2.0]
    assert result.improved_text == payload["improved_text"]
