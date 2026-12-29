"""Tests for writing history creation, retrieval, and deletion."""


def test_history_empty_state(client):
    response = client.get("/api/v1/history")
    assert response.status_code == 200
    data = response.json()
    assert data["items"] == []
    assert data["total"] == 0


def test_history_create_retrieve_and_delete(client):
    created = client.post(
        "/api/v1/improve",
        json={
            "text": "He don't knows how to write properly.",
            "tone": "professional",
            "mode": "fix_grammar",
        },
    )
    assert created.status_code == 200
    entry_id = created.json()["id"]

    listing = client.get("/api/v1/history")
    assert listing.status_code == 200
    body = listing.json()
    assert body["total"] == 1
    assert body["items"][0]["id"] == entry_id
    assert body["items"][0]["tone"] == "professional"

    deleted = client.delete(f"/api/v1/history/{entry_id}")
    assert deleted.status_code == 200
    assert deleted.json() == {"deleted": True, "id": entry_id}

    after = client.get("/api/v1/history")
    assert after.json()["total"] == 0


def test_history_delete_nonexistent(client):
    response = client.delete("/api/v1/history/99999")
    assert response.status_code == 404
