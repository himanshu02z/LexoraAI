"""Pydantic schemas for request validation and structured responses."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.constants import VALID_MODES, VALID_TONES


class ImproveRequest(BaseModel):
    """Incoming payload for POST /api/v1/improve."""

    text: str = Field(..., description="Original text to improve.")
    tone: str = Field(default="professional", description="Desired writing tone.")
    mode: str = Field(default="fix_grammar", description="Writing improvement mode.")

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Please enter some text to improve.")
        return cleaned

    @field_validator("tone")
    @classmethod
    def validate_tone(cls, value: str) -> str:
        normalized = value.strip().lower()
        if normalized not in VALID_TONES:
            allowed = ", ".join(VALID_TONES)
            raise ValueError(f"Invalid tone '{value}'. Choose one of: {allowed}.")
        return normalized

    @field_validator("mode")
    @classmethod
    def validate_mode(cls, value: str) -> str:
        normalized = value.strip().lower()
        if normalized not in VALID_MODES:
            allowed = ", ".join(VALID_MODES)
            raise ValueError(f"Invalid improvement mode '{value}'. Choose one of: {allowed}.")
        return normalized


class AIImprovementResult(BaseModel):
    """Validated structured JSON output expected from the AI provider."""

    improved_text: str = Field(..., min_length=1)
    corrections: List[str] = Field(default_factory=list)
    explanation: str = Field(default="")
    detected_language: str = Field(default="English")

    @field_validator("improved_text")
    @classmethod
    def strip_improved(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("AI returned an empty improved_text.")
        return cleaned

    @field_validator("corrections", mode="before")
    @classmethod
    def normalize_corrections(cls, value):
        if value is None:
            return []
        if isinstance(value, str):
            return [value.strip()] if value.strip() else []
        if isinstance(value, list):
            result = []
            for item in value:
                if isinstance(item, str) and item.strip():
                    result.append(item.strip())
                elif isinstance(item, dict):
                    desc = item.get("description") or item.get("reason") or item.get("change")
                    if desc and str(desc).strip():
                        result.append(str(desc).strip())
            return result
        raise ValueError("corrections must be a list of strings.")

    @field_validator("explanation", mode="before")
    @classmethod
    def normalize_explanation(cls, value):
        if value is None:
            return ""
        return str(value).strip()

    @field_validator("detected_language", mode="before")
    @classmethod
    def normalize_language(cls, value):
        if value is None or not str(value).strip():
            return "English"
        return str(value).strip()[:64]


class ImproveResponse(BaseModel):
    """Response payload for POST /api/v1/improve."""

    id: Optional[int] = None
    original_text: str
    improved_text: str
    corrections: List[str]
    explanation: str
    detected_language: str
    tone: str
    mode: str
    created_at: Optional[datetime] = None


class VariationsRequest(BaseModel):
    """Incoming payload for POST /api/v1/variations."""

    text: str = Field(..., description="Original text to adapt across multiple tones.")
    tones: List[str] = Field(
        default_factory=lambda: ["professional", "casual", "friendly"],
        min_length=1,
        max_length=5,
        description="List of tones to generate variations for.",
    )
    mode: str = Field(default="rewrite", description="Improvement mode for variations.")

    @field_validator("text")
    @classmethod
    def validate_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Please enter some text to generate tone variations.")
        return cleaned

    @field_validator("tones")
    @classmethod
    def validate_tones(cls, values: List[str]) -> List[str]:
        seen = []
        for tone in values:
            normalized = tone.strip().lower()
            if normalized not in VALID_TONES:
                allowed = ", ".join(VALID_TONES)
                raise ValueError(f"Invalid tone '{tone}'. Choose one of: {allowed}.")
            if normalized not in seen:
                seen.append(normalized)
        if not seen:
            raise ValueError("Select at least one valid tone.")
        return seen

    @field_validator("mode")
    @classmethod
    def validate_mode(cls, value: str) -> str:
        normalized = value.strip().lower()
        if normalized not in VALID_MODES:
            allowed = ", ".join(VALID_MODES)
            raise ValueError(f"Invalid improvement mode '{value}'. Choose one of: {allowed}.")
        return normalized


class ToneVariationItem(BaseModel):
    """Single tone variation entry."""

    tone: str
    improved_text: str
    explanation: str = ""
    detected_language: str = "English"


class VariationsResponse(BaseModel):
    """Response payload for POST /api/v1/variations."""

    original_text: str
    mode: str
    variations: List[ToneVariationItem]


class HistoryItemResponse(BaseModel):
    """Serialized writing history record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    original_text: str
    improved_text: str
    tone: str
    mode: str
    corrections: List[str]
    explanation: str
    detected_language: str
    created_at: datetime


class HistoryListResponse(BaseModel):
    """Paginated history response."""

    items: List[HistoryItemResponse]
    total: int
    limit: int
    offset: int


class DeleteHistoryResponse(BaseModel):
    """Confirmation payload for deleting a history entry."""

    deleted: bool
    id: int


class HealthResponse(BaseModel):
    """Health check response payload."""

    status: str
    service: str
    version: str
    ai_provider: str
    ai_model: str
    ai_configured: bool
    database: str
    max_input_chars: int


class ErrorResponse(BaseModel):
    """Consistent error response schema."""

    error: str
    detail: str
