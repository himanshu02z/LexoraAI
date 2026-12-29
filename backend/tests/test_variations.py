"""Tests for POST /api/v1/variations."""


def test_variations_success(client):
    response = client.post(
        "/api/v1/variations",
        json={
            "text": "Hey, I need the project by tomorrow.",
            "tones": ["professional", "casual", "friendly"],
            "mode": "rewrite",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["original_text"] == "Hey, I need the project by tomorrow."
    assert len(data["variations"]) == 3
    assert [v["tone"] for v in data["variations"]] == ["professional", "casual", "friendly"]


def test_variations_rejects_empty_text(client):
    response = client.post(
        "/api/v1/variations",
        json={"text": "  ", "tones": ["professional"], "mode": "rewrite"},
    )
    assert response.status_code == 422


def test_variations_rejects_invalid_tone(client):
    response = client.post(
        "/api/v1/variations",
        json={"text": "Hello.", "tones": ["professional", "robotic"], "mode": "rewrite"},
    )
    assert response.status_code == 422
