"""Shared pytest fixtures using an isolated SQLite database and mocked AI service."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import Settings, get_settings
from app.database import Base, get_db
from app.main import create_app
from app.rate_limit import rate_limiter
from app.schemas import AIImprovementResult, ToneVariationItem
from app.services.ai_service import get_ai_service


class MockAIService:
    """Configurable mock AI service for deterministic route testing."""

    def __init__(self):
        self.improve_result = AIImprovementResult(
            improved_text="He doesn't know how to write properly.",
            corrections=[
                "Corrected subject-verb agreement from 'don't' to 'doesn't'.",
                "Corrected the verb form from 'knows' to 'know'.",
            ],
            explanation="Fixed subject-verb agreement and verb tense for grammatical accuracy.",
            detected_language="English",
        )
        self.improve_error = None
        self.variations_error = None
        self.last_call = None

    async def improve_writing(self, text: str, tone: str, mode: str) -> AIImprovementResult:
        self.last_call = {"text": text, "tone": tone, "mode": mode}
        if self.improve_error:
            raise self.improve_error
        return self.improve_result

    async def generate_variations(self, text: str, tones, mode: str):
        self.last_call = {"text": text, "tones": tones, "mode": mode}
        if self.variations_error:
            raise self.variations_error
        items = [
            ToneVariationItem(
                tone=t,
                improved_text=f"[{t}] {text}",
                explanation=f"Adapted into a {t} tone.",
                detected_language="English",
            )
            for t in tones
        ]
        return "English", items


@pytest.fixture()
def test_settings():
    return Settings(
        ai_provider="openai",
        ai_api_key="test-key-not-real",
        ai_model="gpt-4o-mini",
        max_input_chars=500,
        rate_limit_requests=20,
        rate_limit_window_seconds=60,
        database_url="sqlite:///:memory:",
    )


@pytest.fixture()
def mock_ai():
    return MockAIService()


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(db_session, test_settings, mock_ai):
    rate_limiter.reset()
    app = create_app()

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_ai_service] = lambda: mock_ai

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    rate_limiter.reset()
