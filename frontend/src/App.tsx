import { FormEvent, useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string; id: number };

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, role: "assistant", content: "晚上好呀。我是银月龙姬，终于等到你来啦。今天想和我聊些什么？" }
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((r) => { if (!r.ok) throw new Error("offline"); return r.json(); })
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
  }, []);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, busy]);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const next = [...messages, { id: Date.now(), role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: next.slice(-10).map(({ role, content }) => ({ role, content })) })
      });
      if (!response.ok) throw new Error(`服务器返回 ${response.status}`);
      const data: { reply: string } = await response.json();
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", content: data.reply }]);
    } catch {
      setMessages((current) => [...current, {
        id: Date.now() + 1,
        role: "assistant",
        content: "唔……我暂时连不上后端。请确认 FastAPI 服务已经启动，再试一次，好吗？"
      }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="side-panel">
        <div className="brand-mark">☾</div>
        <div className="brand-copy"><span>MOONLIGHT COMPANION</span><strong>银月龙姬</strong></div>
        <div className="character-card">
          <div className="avatar">月</div>
          <h2>银月龙姬</h2>
          <p>来自月色彼端的银白龙姬</p>
          <span className="status"><i /> 随时可以聊天</span>
        </div>
        <div className="side-note">
          <span className="eyebrow">TODAY'S NOTE</span>
          <p>“无论今天过得怎样，都给自己留一点温柔。”</p>
        </div>
        <div className="side-footer">EARLY ACCESS · 0.1.0</div>
      </aside>

      <section className="chat-panel">
        <header className="topbar">
          <div><span className="eyebrow">YOUR MOONLIT COMPANION</span><h1>与银月龙姬对话</h1></div>
          <span className={`connection ${apiStatus}`}><i />{apiStatus === "online" ? "服务已连接" : apiStatus === "offline" ? "后端未连接" : "正在检查"}</span>
        </header>

        <div className="conversation">
          <div className="date-divider"><span>月光洒落的此刻</span></div>
          {messages.map((message) => (
            <article className={`message-row ${message.role}`} key={message.id}>
              {message.role === "assistant" && <div className="mini-avatar">月</div>}
              <div className="message-content">
                <span className="sender">{message.role === "assistant" ? "银月龙姬" : "你"}</span>
                <div className="bubble">{message.content}</div>
              </div>
            </article>
          ))}
          {busy && <article className="message-row assistant"><div className="mini-avatar">月</div><div className="message-content"><span className="sender">银月龙姬</span><div className="bubble typing">正在想怎么回答你……</div></div></article>}
          <div ref={endRef} />
        </div>

        <form className="composer" onSubmit={sendMessage}>
          <label htmlFor="chat-input" className="sr-only">输入消息</label>
          <input id="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="和银月龙姬说说话吧……" disabled={busy} />
          <button type="submit" disabled={busy || !input.trim()} aria-label="发送消息">发送 <span>↗</span></button>
        </form>
        <p className="privacy-note">当前为本地 Mock 对话版本 · 暂不需要 API Key</p>
      </section>
    </main>
  );
}
