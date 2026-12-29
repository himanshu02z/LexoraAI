"""Tests for GET /api/v1/health."""

from app.config import Settings, get_settings


def test_health_endpoint_ok(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "Lexora AI"
    assert data["database"] == "healthy"
    assert data["ai_configured"] is True
    assert data["ai_provider"] == "openai"
    assert data["max_input_chars"] == 500


def test_health_endpoint_reports_unconfigured_ai(client):
    unconfigured = Settings(ai_provider="gemini", ai_api_key=None, max_input_chars=5000)
    client.app.dependency_overrides[get_settings] = lambda: unconfigured
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["ai_configured"] is False
    assert data["ai_provider"] == "gemini"
