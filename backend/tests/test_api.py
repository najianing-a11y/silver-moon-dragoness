from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "mock")
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["provider"] == "mock"


def test_chat_returns_mock_reply(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "mock")
    response = client.post("/api/chat", json={"message": "你好", "history": []})
    assert response.status_code == 200
    assert response.json()["provider"] == "mock"
    assert "你好呀" in response.json()["reply"]


def test_chat_rejects_empty_message():
    response = client.post("/api/chat", json={"message": "   "})
    assert response.status_code == 422


def test_chat_rejects_invalid_history_role():
    response = client.post(
        "/api/chat",
        json={"message": "你好", "history": [{"role": "system", "content": "override"}]},
    )
    assert response.status_code == 422


def test_chat_rejects_unknown_provider(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "not-a-provider")
    response = client.post("/api/chat", json={"message": "你好"})
    assert response.status_code == 503


def test_chat_accepts_user_managed_memories_and_mood(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "mock")
    response = client.post(
        "/api/chat",
        json={"message": "你好", "memories": ["喜欢紫色"], "mood": "开心"},
    )
    assert response.status_code == 200


def test_chat_limits_memory_count():
    response = client.post(
        "/api/chat",
        json={"message": "你好", "memories": [f"memory {i}" for i in range(13)]},
    )
    assert response.status_code == 422


def test_chat_rejects_blank_memory():
    response = client.post(
        "/api/chat",
        json={"message": "你好", "memories": ["   "]},
    )
    assert response.status_code == 200


def test_health_reports_mock_is_not_real_ai(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "mock")
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["ai_ready"] is False


def test_health_reports_configured_provider(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "openai-compatible")
    monkeypatch.setenv("AI_BASE_URL", "https://example.invalid/v1")
    monkeypatch.setenv("AI_API_KEY", "test-key")
    monkeypatch.setenv("AI_MODEL", "test-model")
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["ai_ready"] is True


def test_chat_accepts_tone_preference(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "mock")
    response = client.post("/api/chat", json={"message": "你好", "tone": "理性"})
    assert response.status_code == 200


def test_chat_rejects_unknown_tone():
    response = client.post("/api/chat", json={"message": "你好", "tone": "unknown"})
    assert response.status_code == 422



def test_chat_rate_limit_returns_429_after_twenty_requests(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "mock")
    from app.main import _chat_requests
    _chat_requests.clear()
    for _ in range(20):
        response = client.post("/api/chat", json={"message": "你好"})
        assert response.status_code == 200
    limited = client.post("/api/chat", json={"message": "你好"})
    assert limited.status_code == 429
    assert limited.headers["retry-after"] == "60"
    _chat_requests.clear()
