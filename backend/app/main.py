from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

app = FastAPI(
    title="Silver Moon Dragoness API",
    version="0.1.0",
    description="Backend API for the Silver Moon Dragoness AI companion.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class ChatMessage(BaseModel):
    role: str
    content: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=20)

    @field_validator("message")
    @classmethod
    def message_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("message must not be blank")
        return value.strip()


class ChatResponse(BaseModel):
    reply: str
    provider: str = "mock"


def mock_reply(message: str) -> str:
    normalized = message.strip()
    if any(word in normalized for word in ("你好", "嗨", "早上好", "晚上好")):
        return "你好呀，终于见到你啦。今天有什么新鲜事想和我分享？"
    if any(word in normalized for word in ("难过", "伤心", "累", "烦")):
        return "先过来歇一会儿吧。你不必急着把所有事情都处理好，我愿意听你慢慢说。"
    if "银月龙姬" in normalized or "你是谁" in normalized:
        return "我就是银月龙姬呀。银白的龙角、月色般的长发，还有一点点爱捉弄人的小脾气。很高兴认识你。"
    return f"我认真听见啦。你刚才说的是「{normalized[:120]}」。再多告诉我一点吧，我想更了解这件事。"


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "silver-moon-dragoness-api"}


@app.post("/api/chat", response_model=ChatResponse)
def chat(payload: ChatRequest) -> ChatResponse:
    return ChatResponse(reply=mock_reply(payload.message))
