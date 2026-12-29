"""Health and metadata endpoint."""

import logging

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.constants import APP_NAME, APP_VERSION
from app.database import get_db
from app.schemas import HealthResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    """Return service, database, and AI configuration status."""
    db_status = "healthy"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        logger.exception("Database health check failed.")
        db_status = "unhealthy"

    overall_status = "ok" if db_status == "healthy" else "degraded"
    return HealthResponse(
        status=overall_status,
        service=APP_NAME,
        version=APP_VERSION,
        ai_provider=settings.normalized_provider,
        ai_model=settings.resolved_model,
        ai_configured=settings.is_ai_configured,
        database=db_status,
        max_input_chars=settings.max_input_chars,
    )
