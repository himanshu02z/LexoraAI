"""FastAPI application entrypoint for Lexora AI."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.constants import APP_NAME, APP_VERSION
from app.database import init_db
from app.exceptions import LexoraError, RateLimitExceededError
from app.routes import health, history, writing

settings = get_settings()

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize database schema on startup."""
    init_db()
    logger.info(
        "%s v%s started (provider=%s, configured=%s)",
        APP_NAME,
        APP_VERSION,
        settings.normalized_provider,
        settings.is_ai_configured,
    )
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=APP_NAME,
        description="Intelligent AI-Powered Writing Assistant API — Every word. Better.",
        version=APP_VERSION,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    @app.exception_handler(RateLimitExceededError)
    async def rate_limit_handler(_: Request, exc: RateLimitExceededError):
        return JSONResponse(
            status_code=exc.status_code,
            headers={"Retry-After": str(exc.retry_after)},
            content={"error": exc.code, "detail": exc.message},
        )

    @app.exception_handler(LexoraError)
    async def lexora_error_handler(_: Request, exc: LexoraError):
        content = {"error": exc.code, "detail": exc.message}
        if exc.provider_status:
            content["provider_status"] = exc.provider_status
        if exc.provider_message:
            content["provider_message"] = exc.provider_message
        if exc.attempts is not None:
            content["attempts"] = exc.attempts
        headers = {}
        if exc.retry_after is not None:
            headers["Retry-After"] = str(exc.retry_after)
        return JSONResponse(
            status_code=exc.status_code,
            headers=headers or None,
            content=content,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(_: Request, exc: RequestValidationError):
        first_error = exc.errors()[0] if exc.errors() else {}
        raw_msg = str(first_error.get("msg", "Invalid request payload."))
        # Strip Pydantic's "Value error, " prefix for cleaner user-facing messages.
        message = raw_msg.replace("Value error, ", "", 1)
        return JSONResponse(
            status_code=422,
            content={"error": "validation_error", "detail": message},
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_: Request, exc: HTTPException):
        detail = exc.detail if isinstance(exc.detail, str) else "Request failed."
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": "http_error", "detail": detail},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_: Request, exc: Exception):
        logger.exception("Unhandled server exception: %s", exc)
        return JSONResponse(
            status_code=500,
            content={
                "error": "internal_error",
                "detail": "An unexpected server error occurred. Please try again later.",
            },
        )

    app.include_router(health.router)
    app.include_router(writing.router)
    app.include_router(history.router)

    return app


app = create_app()
