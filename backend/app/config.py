"""Application settings loaded from environment variables."""

from functools import lru_cache
from typing import List, Optional

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_MODELS = {
    "openai": "gpt-4o-mini",
    "gemini": "gemini-2.0-flash",
    "anthropic": "claude-3-5-haiku-latest",
}


class Settings(BaseSettings):
    """Runtime configuration for Lexora AI backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # AI Provider settings
    ai_provider: str = Field(default="openai", description="openai | gemini | anthropic")
    ai_api_key: Optional[str] = Field(default=None)
    ai_model: Optional[str] = Field(default=None)
    ai_base_url: Optional[str] = Field(default=None)
    ai_timeout_seconds: float = Field(default=120.0, gt=0, le=300)
    ai_connect_timeout_seconds: float = Field(default=10.0, gt=0, le=60)
    ai_temperature: float = Field(default=0.3, ge=0.0, le=1.5)
    ai_max_attempts: int = Field(default=3, ge=1, le=5)
    ai_retry_base_delay: float = Field(default=1.0, ge=0.0, le=30.0)
    ai_retry_max_delay: float = Field(default=10.0, ge=0.0, le=60.0)

    # Optional provider-specific key fallbacks
    openai_api_key: Optional[str] = Field(default=None)
    gemini_api_key: Optional[str] = Field(default=None)
    anthropic_api_key: Optional[str] = Field(default=None)

    # Database settings
    database_url: str = Field(default="sqlite:///./lexora.db")

    # Security & Limits
    max_input_chars: int = Field(default=5000, ge=100, le=50000)
    max_variation_tones: int = Field(default=5, ge=1, le=10)
    rate_limit_requests: int = Field(default=30, ge=1)
    rate_limit_window_seconds: int = Field(default=60, ge=1)
    cors_origins: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173"
    )
    log_level: str = Field(default="INFO")

    @property
    def normalized_provider(self) -> str:
        return (self.ai_provider or "openai").strip().lower()

    @property
    def resolved_api_key(self) -> Optional[str]:
        candidates = [self.ai_api_key]
        provider = self.normalized_provider
        if provider == "openai":
            candidates.append(self.openai_api_key)
        elif provider == "gemini":
            candidates.append(self.gemini_api_key)
        elif provider == "anthropic":
            candidates.append(self.anthropic_api_key)

        for key in candidates:
            if key and key.strip() and key.strip() != "your_api_key_here":
                return key.strip()
        return None

    @property
    def resolved_model(self) -> str:
        if self.ai_model and self.ai_model.strip():
            return self.ai_model.strip()
        return DEFAULT_MODELS.get(self.normalized_provider, "gpt-4o-mini")

    @property
    def is_ai_configured(self) -> bool:
        return self.resolved_api_key is not None

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        return origins or ["http://localhost:5173"]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
