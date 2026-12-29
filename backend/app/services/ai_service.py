"""Dedicated backend AI service supporting configurable LLM providers.

Supported providers:
- openai (and any OpenAI-compatible API via AI_BASE_URL)
- gemini (Google Gemini REST API)
- anthropic (Anthropic Messages API)

All calls use real HTTP requests with timeouts, retry with exponential backoff
for transient HTTP 429 and 503 responses, sanitized error diagnostics,
structured JSON extraction, and Pydantic validation. Never falls back to
hardcoded fake responses.
"""

import asyncio
import json
import logging
import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any, Awaitable, Callable, Dict, List, Optional, Tuple

import httpx
from pydantic import ValidationError

from app.config import Settings, get_settings
from app.exceptions import (
    AIConfigurationError,
    AIProviderError,
    AIResponseFormatError,
)
from app.schemas import AIImprovementResult, ToneVariationItem
from app.services.prompt_builder import (
    SYSTEM_PROMPT,
    build_improve_user_prompt,
    build_variations_system_prompt,
    build_variations_user_prompt,
)

logger = logging.getLogger(__name__)

_JSON_FENCE_RE = re.compile(r"```(?:json)?\s*([\s\S]*?)\s*```", re.IGNORECASE)

# Only transient overload/rate-limit HTTP status codes are retried.
RETRYABLE_STATUS_CODES = frozenset({429, 503})
MAX_ERROR_SNIPPET_LENGTH = 500

_SECRET_PATTERNS = (
    re.compile(r"AIza[0-9A-Za-z_\-]{20,}"),
    re.compile(r"sk-[0-9A-Za-z_\-]{16,}"),
    re.compile(r"(?i)(key=)[^&\s\"']+"),
    re.compile(r"(?i)(Bearer\s+)[A-Za-z0-9._\-]+"),
)


def sanitize_provider_text(raw_text: Optional[str], api_key: Optional[str] = None) -> str:
    """Redact API keys/tokens and truncate upstream error text for safe logging and responses."""
    if not raw_text:
        return ""
    sanitized = str(raw_text)
    if api_key and api_key.strip():
        sanitized = sanitized.replace(api_key.strip(), "[REDACTED]")
    sanitized = _SECRET_PATTERNS[0].sub("[REDACTED]", sanitized)
    sanitized = _SECRET_PATTERNS[1].sub("[REDACTED]", sanitized)
    sanitized = _SECRET_PATTERNS[2].sub(r"\1[REDACTED]", sanitized)
    sanitized = _SECRET_PATTERNS[3].sub(r"\1[REDACTED]", sanitized)
    sanitized = " ".join(sanitized.split())
    if len(sanitized) > MAX_ERROR_SNIPPET_LENGTH:
        return sanitized[:MAX_ERROR_SNIPPET_LENGTH] + "..."
    return sanitized


def extract_provider_error(
    response: httpx.Response,
    api_key: Optional[str] = None,
) -> Tuple[Optional[str], str]:
    """Extract sanitized (status, message) details from an upstream error response."""
    provider_status: Optional[str] = None
    provider_message: str = ""

    try:
        body = response.json()
    except ValueError:
        body = None

    if isinstance(body, dict):
        err = body.get("error")
        if isinstance(err, dict):
            raw_status = err.get("status") or err.get("type") or err.get("code")
            if raw_status is not None:
                provider_status = sanitize_provider_text(str(raw_status), api_key)
            raw_message = err.get("message")
            if raw_message is not None:
                provider_message = sanitize_provider_text(str(raw_message), api_key)
        elif isinstance(err, str):
            provider_message = sanitize_provider_text(err, api_key)
        elif body.get("message"):
            provider_message = sanitize_provider_text(str(body.get("message")), api_key)

    if not provider_message:
        provider_message = sanitize_provider_text(response.text, api_key)

    return provider_status, provider_message


def parse_retry_after(header_value: Optional[str]) -> Optional[float]:
    """Parse an HTTP Retry-After header (seconds or HTTP-date) into delay seconds."""
    if not header_value:
        return None
    raw = header_value.strip()
    if not raw:
        return None

    try:
        seconds = float(raw)
        if seconds >= 0:
            return seconds
    except ValueError:
        pass

    try:
        target = parsedate_to_datetime(raw)
        if target.tzinfo is None:
            target = target.replace(tzinfo=timezone.utc)
        delay = (target - datetime.now(timezone.utc)).total_seconds()
        return max(0.0, delay)
    except (TypeError, ValueError, OverflowError):
        return None


def extract_json_payload(raw_text: str) -> Dict[str, Any]:
    """Extract and parse a JSON object from an LLM response string."""
    if not raw_text or not isinstance(raw_text, str):
        raise AIResponseFormatError()

    candidate = raw_text.strip()

    # Handle providers/models that wrap JSON in markdown code fences.
    fence_match = _JSON_FENCE_RE.search(candidate)
    if fence_match:
        candidate = fence_match.group(1).strip()

    # Attempt direct parse first.
    try:
        parsed = json.loads(candidate)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    # Fallback: locate the outermost JSON object braces.
    start = candidate.find("{")
    end = candidate.rfind("}")
    if start != -1 and end != -1 and end > start:
        try:
            parsed = json.loads(candidate[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

    logger.warning("Failed to parse JSON object from AI response.")
    raise AIResponseFormatError()


def build_http_timeout(settings: Settings) -> httpx.Timeout:
    """Build a granular HTTPX timeout with a 120s default read/overall timeout."""
    overall_timeout = settings.ai_timeout_seconds
    connect_timeout = min(settings.ai_connect_timeout_seconds, overall_timeout)
    write_timeout = min(30.0, overall_timeout)
    return httpx.Timeout(
        timeout=overall_timeout,
        connect=connect_timeout,
        read=overall_timeout,
        write=write_timeout,
        pool=connect_timeout,
    )


class AIWritingService:
    """Calls the configured LLM provider and returns validated writing outputs."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        http_client: Optional[httpx.AsyncClient] = None,
        sleep_fn: Optional[Callable[[float], Awaitable[None]]] = None,
    ) -> None:
        self._settings = settings
        self._http_client = http_client
        self._sleep = sleep_fn or asyncio.sleep

    @property
    def settings(self) -> Settings:
        return self._settings or get_settings()

    def _ensure_configured(self) -> str:
        api_key = self.settings.resolved_api_key
        if not api_key:
            raise AIConfigurationError()
        provider = self.settings.normalized_provider
        if provider not in {"openai", "gemini", "anthropic"}:
            raise AIConfigurationError(
                f"Unsupported AI provider '{provider}'. Use openai, gemini, or anthropic."
            )
        return api_key

    async def improve_writing(
        self,
        text: str,
        tone: str,
        mode: str,
    ) -> AIImprovementResult:
        """Improve user text according to tone and improvement mode."""
        user_prompt = build_improve_user_prompt(text=text, tone=tone, mode=mode)
        raw_content = await self._call_provider(
            system_prompt=SYSTEM_PROMPT,
            user_prompt=user_prompt,
        )
        payload = extract_json_payload(raw_content)

        try:
            return AIImprovementResult.model_validate(payload)
        except ValidationError as exc:
            logger.warning("AI response failed schema validation: %s", exc)
            raise AIResponseFormatError()

    async def generate_variations(
        self,
        text: str,
        tones: List[str],
        mode: str,
    ) -> tuple:
        """Generate multiple tone variations in a single structured LLM request.

        Returns:
            (detected_language: str, variations: List[ToneVariationItem])
        """
        system_prompt = build_variations_system_prompt()
        user_prompt = build_variations_user_prompt(text=text, tones=tones, mode=mode)
        raw_content = await self._call_provider(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
        )
        payload = extract_json_payload(raw_content)

        raw_variations = payload.get("variations")
        if not isinstance(raw_variations, list) or not raw_variations:
            logger.warning("AI variations response missing non-empty 'variations' list.")
            raise AIResponseFormatError()

        detected_language = str(payload.get("detected_language") or "English").strip()[:64]
        by_tone: Dict[str, ToneVariationItem] = {}

        for item in raw_variations:
            if not isinstance(item, dict):
                continue
            tone_id = str(item.get("tone") or "").strip().lower()
            improved = str(item.get("improved_text") or "").strip()
            explanation = str(item.get("explanation") or "").strip()
            if tone_id and improved:
                by_tone[tone_id] = ToneVariationItem(
                    tone=tone_id,
                    improved_text=improved,
                    explanation=explanation,
                    detected_language=detected_language,
                )

        ordered: List[ToneVariationItem] = [
            by_tone[t] for t in tones if t in by_tone
        ]
        if not ordered:
            logger.warning("AI variations response did not match any requested tone IDs.")
            raise AIResponseFormatError()

        return detected_language, ordered

    async def _call_provider(self, system_prompt: str, user_prompt: str) -> str:
        api_key = self._ensure_configured()
        provider = self.settings.normalized_provider

        if self._http_client is not None:
            return await self._dispatch_request(
                client=self._http_client,
                provider=provider,
                api_key=api_key,
                system_prompt=system_prompt,
                user_prompt=user_prompt,
            )

        timeout = build_http_timeout(self.settings)
        async with httpx.AsyncClient(timeout=timeout) as client:
            return await self._dispatch_request(
                client=client,
                provider=provider,
                api_key=api_key,
                system_prompt=system_prompt,
                user_prompt=user_prompt,
            )

    async def _dispatch_request(
        self,
        client: httpx.AsyncClient,
        provider: str,
        api_key: str,
        system_prompt: str,
        user_prompt: str,
    ) -> str:
        try:
            if provider == "openai":
                return await self._call_openai_compatible(
                    client, api_key, system_prompt, user_prompt
                )
            if provider == "gemini":
                return await self._call_gemini(
                    client, api_key, system_prompt, user_prompt
                )
            if provider == "anthropic":
                return await self._call_anthropic(
                    client, api_key, system_prompt, user_prompt
                )
        except (AIConfigurationError, AIProviderError, AIResponseFormatError):
            raise
        except httpx.TimeoutException:
            logger.warning("AI provider '%s' request timed out.", provider)
            raise AIProviderError(
                message="The writing engine took too long to respond. Please try again.",
                status_code=504,
                code="ai_timeout",
            )
        except httpx.RequestError as exc:
            sanitized_exc = sanitize_provider_text(str(exc), api_key)
            logger.warning(
                "Network error calling AI provider '%s': %s", provider, sanitized_exc
            )
            raise AIProviderError()
        except Exception as exc:
            sanitized_exc = sanitize_provider_text(str(exc), api_key)
            logger.error(
                "Unexpected error calling AI provider '%s': %s", provider, sanitized_exc
            )
            raise AIProviderError()

        raise AIConfigurationError()

    def _compute_retry_delay(
        self,
        attempt: int,
        response: Optional[httpx.Response] = None,
    ) -> float:
        """Compute retry delay using Retry-After when valid, else exponential backoff."""
        max_delay = self.settings.ai_retry_max_delay
        if response is not None:
            retry_after = parse_retry_after(response.headers.get("retry-after"))
            if retry_after is not None:
                return min(retry_after, max_delay)
        base_delay = self.settings.ai_retry_base_delay
        return min(base_delay * (2 ** (attempt - 1)), max_delay)

    async def _post_with_retry(
        self,
        client: httpx.AsyncClient,
        provider: str,
        api_key: str,
        url: str,
        headers: Dict[str, str],
        body: Dict[str, Any],
    ) -> httpx.Response:
        """Execute POST with bounded retries for transient timeouts and HTTP 429/503."""
        max_attempts = max(1, self.settings.ai_max_attempts)
        model = self.settings.resolved_model
        timeout_seconds = self.settings.ai_timeout_seconds

        for attempt in range(1, max_attempts + 1):
            try:
                response = await client.post(url, headers=headers, json=body)
            except httpx.TimeoutException as exc:
                timeout_kind = type(exc).__name__
                sanitized_exc = sanitize_provider_text(str(exc), api_key)
                if attempt < max_attempts:
                    delay = self._compute_retry_delay(attempt)
                    logger.warning(
                        "AI provider '%s' (model=%s) timed out on attempt %d/%d "
                        "(%s, timeout=%.0fs). Retrying in %.2fs.",
                        provider,
                        model,
                        attempt,
                        max_attempts,
                        timeout_kind,
                        timeout_seconds,
                        delay,
                    )
                    await self._sleep(delay)
                    continue

                logger.warning(
                    "AI provider '%s' (model=%s) timed out after %d attempt(s) "
                    "(%s, timeout=%.0fs, detail=%s).",
                    provider,
                    model,
                    attempt,
                    timeout_kind,
                    timeout_seconds,
                    sanitized_exc or "none",
                )
                attempt_note = f" after {attempt} attempts" if attempt > 1 else ""
                raise AIProviderError(
                    message=(
                        f"The {provider} model '{model}' timed out{attempt_note} "
                        f"(limit: {timeout_seconds:.0f}s per attempt). "
                        "The service may be experiencing heavy demand — please try again."
                    ),
                    status_code=504,
                    code="ai_timeout",
                    provider_status="TIMEOUT",
                    provider_message=f"{timeout_kind} after {timeout_seconds:.0f}s",
                    attempts=attempt,
                )

            if response.status_code < 400:
                return response

            provider_status, provider_message = extract_provider_error(response, api_key)
            is_retryable = response.status_code in RETRYABLE_STATUS_CODES

            if is_retryable and attempt < max_attempts:
                delay = self._compute_retry_delay(attempt, response)
                logger.warning(
                    "AI provider '%s' (model=%s) returned HTTP %s on attempt %d/%d "
                    "(status=%s, message=%s). Retrying in %.2fs.",
                    provider,
                    model,
                    response.status_code,
                    attempt,
                    max_attempts,
                    provider_status or "unknown",
                    provider_message or "no message",
                    delay,
                )
                await self._sleep(delay)
                continue

            self._raise_for_provider_status(
                response=response,
                provider=provider,
                model=model,
                provider_status=provider_status,
                provider_message=provider_message,
                attempts=attempt,
            )

        raise AIProviderError()

    def _raise_for_provider_status(
        self,
        response: httpx.Response,
        provider: str,
        model: str,
        provider_status: Optional[str],
        provider_message: str,
        attempts: int,
    ) -> None:
        """Log sanitized upstream error details and raise a clear, user-friendly error."""
        status_code = response.status_code
        retry_after_val = parse_retry_after(response.headers.get("retry-after"))
        retry_after_int = int(retry_after_val) if retry_after_val is not None else None

        logger.warning(
            "AI provider '%s' (model=%s) failed with HTTP %s after %d attempt(s) "
            "(status=%s, message=%s).",
            provider,
            model,
            status_code,
            attempts,
            provider_status or "unknown",
            provider_message or "no message",
        )

        detail_suffix = f" Provider error: {provider_message}" if provider_message else ""

        if status_code in (401, 403):
            raise AIConfigurationError(
                message=(
                    f"The configured {provider} API key was rejected by the provider "
                    f"(HTTP {status_code}). Please verify your credentials in backend/.env."
                    f"{detail_suffix}"
                ),
                status_code=status_code,
                code="ai_auth_error",
                provider_status=provider_status,
                provider_message=provider_message or None,
            )

        if status_code == 404:
            raise AIConfigurationError(
                message=(
                    f"The configured {provider} model '{model}' was not found or is "
                    f"unavailable for generateContent (HTTP 404).{detail_suffix}"
                ),
                status_code=404,
                code="ai_model_not_found",
                provider_status=provider_status,
                provider_message=provider_message or None,
            )

        if status_code in (400, 422):
            raise AIProviderError(
                message=(
                    f"The {provider} API rejected the request as invalid "
                    f"(HTTP {status_code}).{detail_suffix}"
                ),
                status_code=400,
                code="ai_invalid_request",
                provider_status=provider_status,
                provider_message=provider_message or None,
                attempts=attempts,
            )

        if status_code == 429:
            attempt_note = (
                f" after {attempts} attempts" if attempts > 1 else ""
            )
            raise AIProviderError(
                message=(
                    f"The {provider} writing service rate limit was exceeded"
                    f"{attempt_note}. Please wait briefly and try again."
                    f"{detail_suffix}"
                ),
                status_code=429,
                code="provider_rate_limit",
                provider_status=provider_status,
                provider_message=provider_message or None,
                attempts=attempts,
                retry_after=retry_after_int,
            )

        if status_code == 503:
            attempt_note = (
                f" after {attempts} attempts" if attempts > 1 else ""
            )
            raise AIProviderError(
                message=(
                    f"The {provider} model '{model}' is temporarily unavailable due to "
                    f"high demand{attempt_note}. Please try again in a moment."
                    f"{detail_suffix}"
                ),
                status_code=503,
                code="provider_unavailable",
                provider_status=provider_status,
                provider_message=provider_message or None,
                attempts=attempts,
                retry_after=retry_after_int,
            )

        if status_code >= 500:
            raise AIProviderError(
                message=(
                    f"The {provider} writing service returned a server error "
                    f"(HTTP {status_code}). Please try again in a moment."
                    f"{detail_suffix}"
                ),
                status_code=502,
                code="provider_unavailable",
                provider_status=provider_status,
                provider_message=provider_message or None,
                attempts=attempts,
            )

        raise AIProviderError(
            message=(
                f"The {provider} writing service returned an unexpected error "
                f"(HTTP {status_code}).{detail_suffix}"
            ),
            status_code=502,
            code="ai_provider_error",
            provider_status=provider_status,
            provider_message=provider_message or None,
            attempts=attempts,
        )

    async def _call_openai_compatible(
        self,
        client: httpx.AsyncClient,
        api_key: str,
        system_prompt: str,
        user_prompt: str,
    ) -> str:
        base_url = (
            self.settings.ai_base_url.strip().rstrip("/")
            if self.settings.ai_base_url and self.settings.ai_base_url.strip()
            else "https://api.openai.com/v1"
        )
        url = f"{base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        body: Dict[str, Any] = {
            "model": self.settings.resolved_model,
            "temperature": self.settings.ai_temperature,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        response = await self._post_with_retry(
            client=client,
            provider="openai",
            api_key=api_key,
            url=url,
            headers=headers,
            body=body,
        )

        try:
            data = response.json()
            return data["choices"][0]["message"]["content"]
        except (ValueError, KeyError, IndexError, TypeError):
            logger.warning("Unexpected response structure from OpenAI-compatible provider.")
            raise AIResponseFormatError()

    async def _call_gemini(
        self,
        client: httpx.AsyncClient,
        api_key: str,
        system_prompt: str,
        user_prompt: str,
    ) -> str:
        model = self.settings.resolved_model
        base_url = (
            self.settings.ai_base_url.strip().rstrip("/")
            if self.settings.ai_base_url and self.settings.ai_base_url.strip()
            else "https://generativelanguage.googleapis.com/v1beta"
        )
        url = f"{base_url}/models/{model}:generateContent"
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        }
        body: Dict[str, Any] = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": self.settings.ai_temperature,
                "responseMimeType": "application/json",
            },
        }
        response = await self._post_with_retry(
            client=client,
            provider="gemini",
            api_key=api_key,
            url=url,
            headers=headers,
            body=body,
        )

        try:
            data = response.json()
            parts = data["candidates"][0]["content"]["parts"]
            # Skip internal thinking parts emitted by thinking-enabled Gemini models.
            output_parts = [
                str(p.get("text", ""))
                for p in parts
                if isinstance(p, dict) and not p.get("thought")
            ]
            combined = "".join(output_parts)
            if not combined.strip():
                raise ValueError("No non-thought text content in Gemini response.")
            return combined
        except (ValueError, KeyError, IndexError, TypeError):
            logger.warning("Unexpected response structure from Gemini provider.")
            raise AIResponseFormatError()

    async def _call_anthropic(
        self,
        client: httpx.AsyncClient,
        api_key: str,
        system_prompt: str,
        user_prompt: str,
    ) -> str:
        base_url = (
            self.settings.ai_base_url.strip().rstrip("/")
            if self.settings.ai_base_url and self.settings.ai_base_url.strip()
            else "https://api.anthropic.com/v1"
        )
        url = f"{base_url}/messages"
        headers = {
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
        }
        body: Dict[str, Any] = {
            "model": self.settings.resolved_model,
            "max_tokens": 2048,
            "temperature": self.settings.ai_temperature,
            "system": system_prompt,
            "messages": [{"role": "user", "content": user_prompt}],
        }
        response = await self._post_with_retry(
            client=client,
            provider="anthropic",
            api_key=api_key,
            url=url,
            headers=headers,
            body=body,
        )

        try:
            data = response.json()
            content_blocks = data["content"]
            return "".join(
                str(block.get("text", ""))
                for block in content_blocks
                if block.get("type") == "text"
            )
        except (ValueError, KeyError, IndexError, TypeError):
            logger.warning("Unexpected response structure from Anthropic provider.")
            raise AIResponseFormatError()


def get_ai_service() -> AIWritingService:
    """FastAPI dependency returning an AIWritingService instance."""
    return AIWritingService()
