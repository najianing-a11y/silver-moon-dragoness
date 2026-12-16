import { FormEvent, useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string; id: number };
const API_BASE = import.meta.env.VITE_API_BASE_URL?.trim() || "";
const STORAGE_KEY = "silver-moon-dragoness-chat-v1";
const WELCOME: Message = {
  id: 1,
  role: "assistant",
  content: "晚上好呀。我是银月龙姬，终于等到你来啦。今天想和我聊些什么？"
};

function loadMessages(): Message[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [WELCOME];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [WELCOME];
    const valid = parsed.filter((item): item is Message =>
      item && (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string" && typeof item.id === "number"
    ).slice(-100);
    return valid.length ? valid : [WELCOME];
  } catch {
    return [WELCOME];
  }
}

function demoReply(message: string) {
  const text = message.trim();
  if (/(你好|嗨|早上好|晚上好|在吗)/.test(text)) return "在呢在呢～我一直在月光庭院里等你呀。今天过得怎么样？";
  if (/(难过|伤心|累|烦|压力大)/.test(text)) return "先到姐姐这里歇一会儿吧。今天不开心的事，可以慢慢讲给我听；不想说也没关系，我陪你安静待一会儿。";
  if (/(你是谁|银月龙姬)/.test(text)) return "我当然是银月龙姬啦。银白长发、紫色眼睛，还有一对漂亮的龙角和翅膀。现在还是体验版的我，不过我会一点点成长起来的。";
  if (/(喜欢你|爱你)/.test(text)) return "哼哼，嘴真甜。那我就把这句话收进今晚的月光里啦～❤️";
  if (text.includes("?") || text.includes("？")) return "这个问题有点意思呢。现在的体验版还没有接入真正的大语言模型，所以我只能先给你一些预设回应。等正式 AI 接入后，我们再认真聊个痛快。";
  return `我听见啦：「${text.slice(0, 100)}」。这只是银月龙姬的手机体验版，我还在学习怎样更自然地回应你。你可以继续试着和我聊天哦～`;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>(loadMessages);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline" | "demo">("checking");
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-100)));
    } catch {
      // Storage can be unavailable in private browsing or when device storage is full.
    }
  }, [messages]);

  useEffect(() => {
    if (!API_BASE) {
      setApiStatus("demo");
      return;
    }
    fetch(`${API_BASE}/health`)
      .then((r) => { if (!r.ok) throw new Error("offline"); return r.json(); })
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
  }, []);

  useEffect(() => {
    const panel = conversationRef.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [messages, busy]);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { id: Date.now(), role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      let reply: string;
      if (!API_BASE) {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
        reply = demoReply(text);
      } else {
        const response = await fetch(`${API_BASE}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, history: next.slice(-20).map(({ role, content }) => ({ role, content })) })
        });
        if (!response.ok) throw new Error(`服务器返回 ${response.status}`);
        const data: { reply: string } = await response.json();
        reply = data.reply;
      }
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", content: reply }]);
    } catch {
      setMessages((current) => [...current, {
        id: Date.now() + 1,
        role: "assistant",
        content: "唔……我暂时连不上后端。请确认服务已经启动，再试一次，好吗？"
      }]);
    } finally {
      setBusy(false);
    }
  }

  function clearConversation() {
    if (busy || !window.confirm("要清空这台设备上保存的聊天记录吗？")) return;
    setMessages([{ ...WELCOME, id: Date.now() }]);
  }

  return (
    <main className="app-shell">
      <aside className="side-panel">
        <div className="brand-mark">☾</div>
        <div className="brand-copy"><span>MOONLIGHT COMPANION</span><strong>银月龙姬</strong></div>
        <div className="character-card">
          <img className="avatar-image" src={`${import.meta.env.BASE_URL}mascot.svg`} alt="银月龙姬 Q 版形象" />
          <h2>银月龙姬</h2>
          <p>来自月色彼端的银白龙姬</p>
          <span className="status"><i /> 随时可以聊天</span>
        </div>
        <div className="side-note">
          <span className="eyebrow">TODAY'S NOTE</span>
          <p>“无论今天过得怎样，都给自己留一点温柔。”</p>
        </div>
        <div className="side-footer">EARLY ACCESS · 0.2.1</div>
      </aside>

      <section className="chat-panel">
        <header className="topbar">
          <div><span className="eyebrow">YOUR MOONLIT COMPANION</span><h1>与银月龙姬对话</h1></div>
          <div className="topbar-actions">
            <span className={`connection ${apiStatus}`}><i />{apiStatus === "online" ? "服务已连接" : apiStatus === "offline" ? "后端未连接" : apiStatus === "demo" ? "手机体验模式" : "正在检查"}</span>
            <button className="clear-button" type="button" onClick={clearConversation} disabled={busy}>清空记录</button>
          </div>
        </header>

        <div className="conversation" ref={conversationRef}>
          <div className="date-divider"><span>月光洒落的此刻</span></div>
          {messages.map((message) => (
            <article className={`message-row ${message.role}`} key={message.id}>
              {message.role === "assistant" && <img className="mini-avatar" src={`${import.meta.env.BASE_URL}mascot.svg`} alt="" />}
              <div className="message-content">
                <span className="sender">{message.role === "assistant" ? "银月龙姬" : "你"}</span>
                <div className="bubble">{message.content}</div>
              </div>
            </article>
          ))}
          {busy && <article className="message-row assistant"><img className="mini-avatar" src={`${import.meta.env.BASE_URL}mascot.svg`} alt="" /><div className="message-content"><span className="sender">银月龙姬</span><div className="bubble typing">正在想怎么回答你……</div></div></article>}
        </div>

        <form className="composer" onSubmit={sendMessage}>
          <label htmlFor="chat-input" className="sr-only">输入消息</label>
          <input id="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="和银月龙姬说说话吧……" disabled={busy} />
          <button type="submit" disabled={busy || !input.trim()} aria-label="发送消息">发送 <span>↗</span></button>
        </form>
        <p className="privacy-note">{apiStatus === "demo" ? "手机体验版 · 模拟回复 · 聊天记录仅保存在当前设备" : "开发预览版 · 聊天记录仅保存在当前设备"}</p>
      </section>
    </main>
  );
}
