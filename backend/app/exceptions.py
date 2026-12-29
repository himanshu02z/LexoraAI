"""Custom domain exceptions for clean error handling."""

from typing import Optional


class LexoraError(Exception):
    """Base error with user-safe message and HTTP status code."""

    def __init__(
        self,
        message: str,
        status_code: int = 500,
        code: str = "internal_error",
        provider_status: Optional[str] = None,
        provider_message: Optional[str] = None,
        attempts: Optional[int] = None,
        retry_after: Optional[int] = None,
    ):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.provider_status = provider_status
        self.provider_message = provider_message
        self.attempts = attempts
        self.retry_after = retry_after


class AIConfigurationError(LexoraError):
    """Raised when AI provider credentials or settings are missing/invalid."""

    def __init__(
        self,
        message: str = (
            "The AI writing service is not configured yet. "
            "Please add a valid API key in backend/.env and restart the server."
        ),
        status_code: int = 503,
        code: str = "ai_not_configured",
        provider_status: Optional[str] = None,
        provider_message: Optional[str] = None,
    ):
        super().__init__(
            message=message,
            status_code=status_code,
            code=code,
            provider_status=provider_status,
            provider_message=provider_message,
        )


class AIProviderError(LexoraError):
    """Raised when the upstream AI provider fails or times out."""

    def __init__(
        self,
        message: str = (
            "Lexora AI is temporarily unable to reach the writing engine. "
            "Please try again in a moment."
        ),
        status_code: int = 502,
        code: str = "ai_provider_error",
        provider_status: Optional[str] = None,
        provider_message: Optional[str] = None,
        attempts: Optional[int] = None,
        retry_after: Optional[int] = None,
    ):
        super().__init__(
            message=message,
            status_code=status_code,
            code=code,
            provider_status=provider_status,
            provider_message=provider_message,
            attempts=attempts,
            retry_after=retry_after,
        )


class AIResponseFormatError(LexoraError):
    """Raised when the AI provider returns malformed or invalid JSON."""

    def __init__(
        self,
        message: str = (
            "Lexora AI received an unexpected response format from the writing engine. "
            "Please try again."
        ),
    ):
        super().__init__(message=message, status_code=502, code="ai_invalid_response")


class RateLimitExceededError(LexoraError):
    """Raised when a client exceeds the allowed request rate."""

    def __init__(self, retry_after: int = 60):
        super().__init__(
            message="Too many requests. Please pause briefly and try again.",
            status_code=429,
            code="rate_limit_exceeded",
        )
        self.retry_after = retry_after
