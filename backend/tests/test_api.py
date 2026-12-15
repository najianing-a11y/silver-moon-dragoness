from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_chat_returns_mock_reply():
    response = client.post("/api/chat", json={"message": "你好", "history": []})
    assert response.status_code == 200
    assert response.json()["provider"] == "mock"
    assert "你好呀" in response.json()["reply"]


def test_chat_rejects_empty_message():
    response = client.post("/api/chat", json={"message": "   "})
    assert response.status_code == 422
