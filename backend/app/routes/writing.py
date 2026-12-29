"""Writing improvement and tone variations endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.database import get_db
from app.models import WritingHistory
from app.rate_limit import enforce_rate_limit
from app.schemas import (
    ImproveRequest,
    ImproveResponse,
    VariationsRequest,
    VariationsResponse,
)
from app.services.ai_service import AIWritingService, get_ai_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["Writing"])


def _validate_input_length(text: str, settings: Settings) -> None:
    if len(text) > settings.max_input_chars:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Input text exceeds the maximum limit of {settings.max_input_chars:,} "
                f"characters (received {len(text):,})."
            ),
        )


@router.post(
    "/improve",
    response_model=ImproveResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def improve_text(
    payload: ImproveRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    ai_service: AIWritingService = Depends(get_ai_service),
) -> ImproveResponse:
    """Improve user writing using the configured AI provider and persist history."""
    _validate_input_length(payload.text, settings)

    ai_result = await ai_service.improve_writing(
        text=payload.text,
        tone=payload.tone,
        mode=payload.mode,
    )

    record = WritingHistory(
        original_text=payload.text,
        improved_text=ai_result.improved_text,
        tone=payload.tone,
        mode=payload.mode,
        corrections=ai_result.corrections,
        explanation=ai_result.explanation,
        detected_language=ai_result.detected_language,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return ImproveResponse(
        id=record.id,
        original_text=record.original_text,
        improved_text=record.improved_text,
        corrections=record.corrections,
        explanation=record.explanation,
        detected_language=record.detected_language,
        tone=record.tone,
        mode=record.mode,
        created_at=record.created_at,
    )


@router.post(
    "/variations",
    response_model=VariationsResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def generate_variations(
    payload: VariationsRequest,
    settings: Settings = Depends(get_settings),
    ai_service: AIWritingService = Depends(get_ai_service),
) -> VariationsResponse:
    """Generate multiple tone variations on demand without unnecessary storage."""
    _validate_input_length(payload.text, settings)
    tones = payload.tones[: settings.max_variation_tones]

    _, variations = await ai_service.generate_variations(
        text=payload.text,
        tones=tones,
        mode=payload.mode,
    )

    return VariationsResponse(
        original_text=payload.text,
        mode=payload.mode,
        variations=variations,
    )
