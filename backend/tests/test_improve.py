"""Tests for POST /api/v1/improve validation, success, errors, and rate limiting."""

from app.config import Settings, get_settings
from app.exceptions import (
    AIConfigurationError,
    AIProviderError,
    AIResponseFormatError,
)


def test_improve_empty_input(client):
    response = client.post(
        "/api/v1/improve",
        json={"text": "   ", "tone": "professional", "mode": "fix_grammar"},
    )
    assert response.status_code == 422
    assert "text" in response.json()["detail"].lower()


def test_improve_excessively_long_input(client):
    long_text = "a" * 501
    response = client.post(
        "/api/v1/improve",
        json={"text": long_text, "tone": "professional", "mode": "fix_grammar"},
    )
    assert response.status_code == 422
    assert "500" in response.json()["detail"]


def test_improve_invalid_tone(client):
    response = client.post(
        "/api/v1/improve",
        json={"text": "Hello world.", "tone": "sarcastic_alien", "mode": "fix_grammar"},
    )
    assert response.status_code == 422
    assert "invalid tone" in response.json()["detail"].lower()


def test_improve_invalid_mode(client):
    response = client.post(
        "/api/v1/improve",
        json={"text": "Hello world.", "tone": "professional", "mode": "translate_klingon"},
    )
    assert response.status_code == 422
    assert "invalid improvement mode" in response.json()["detail"].lower()


def test_improve_success_and_persists_history(client, mock_ai):
    response = client.post(
        "/api/v1/improve",
        json={
            "text": "He don't knows how to write properly.",
            "tone": "Professional",
            "mode": "FIX_GRAMMAR",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["id"] is not None
    assert data["improved_text"] == "He doesn't know how to write properly."
    assert len(data["corrections"]) == 2
    assert data["explanation"]
    assert data["detected_language"] == "English"
    assert data["tone"] == "professional"
    assert data["mode"] == "fix_grammar"
    assert mock_ai.last_call["tone"] == "professional"

    history_resp = client.get("/api/v1/history")
    assert history_resp.status_code == 200
    assert history_resp.json()["total"] == 1


def test_improve_ai_provider_failure(client, mock_ai):
    mock_ai.improve_error = AIProviderError()
    response = client.post(
        "/api/v1/improve",
        json={"text": "Hello world.", "tone": "casual", "mode": "rewrite"},
    )
    assert response.status_code == 502
    body = response.json()
    assert body["error"] == "ai_provider_error"
    assert "traceback" not in body["detail"].lower()


def test_improve_ai_not_configured(client, mock_ai):
    mock_ai.improve_error = AIConfigurationError()
    response = client.post(
        "/api/v1/improve",
        json={"text": "Hello world.", "tone": "casual", "mode": "rewrite"},
    )
    assert response.status_code == 503
    assert response.json()["error"] == "ai_not_configured"


def test_improve_malformed_ai_response(client, mock_ai):
    mock_ai.improve_error = AIResponseFormatError()
    response = client.post(
        "/api/v1/improve",
        json={"text": "Hello world.", "tone": "casual", "mode": "rewrite"},
    )
    assert response.status_code == 502
    assert response.json()["error"] == "ai_invalid_response"


def test_improve_rate_limiting(client):
    tight_settings = Settings(
        ai_provider="openai",
        ai_api_key="test-key",
        max_input_chars=500,
        rate_limit_requests=2,
        rate_limit_window_seconds=60,
    )
    client.app.dependency_overrides[get_settings] = lambda: tight_settings

    r1 = client.post("/api/v1/improve", json={"text": "First.", "tone": "simple", "mode": "rewrite"})
    r2 = client.post("/api/v1/improve", json={"text": "Second.", "tone": "simple", "mode": "rewrite"})
    r3 = client.post("/api/v1/improve", json={"text": "Third.", "tone": "simple", "mode": "rewrite"})

    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r3.status_code == 429
    assert "Retry-After" in r3.headers
