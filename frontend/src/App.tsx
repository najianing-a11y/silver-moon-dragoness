import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { PROFILE } from "./data/character";

type Message = { role: "user" | "assistant"; content: string; id: number };
type Mood = "开心" | "平静" | "好奇" | "疲惫" | "低落";
type Tone = "自然" | "温柔" | "活泼" | "理性" | "简洁";
const API_BASE = "https://silver-moon-dragoness.najianing.workers.dev";
const CHAT_KEY = "silver-moon-dragoness-chat-v1";
const MEMORY_KEY = "silver-moon-dragoness-memories-v1";
const MOOD_KEY = "silver-moon-dragoness-mood-v1";
const TONE_KEY = "silver-moon-dragoness-tone-v1";
const WELCOME: Message = { id: 1, role: "assistant", content: "晚上好呀。我是银月龙姬，终于等到你来啦。今天想和我聊些什么？" };
const MOODS: Mood[] = ["开心", "平静", "好奇", "疲惫", "低落"];
const TONES: Tone[] = ["自然", "温柔", "活泼", "理性", "简洁"];
const RELATION_KEY = "silver-moon-dragoness-bond-v1";
const CHECKIN_KEY = "silver-moon-dragoness-checkin-v1";
const ADULT_MODE_KEY = "silver-moon-dragoness-adult-mode-v1";
const QUICK_PROMPTS = ["今天给我一点鼓励吧", "讲一个月光庭院的小故事", "我们来玩一道谜题", "帮我整理今天的计划"];


function localDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function readList<T>(key: string, fallback: T[]): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "null");
    return Array.isArray(value) ? value.slice(-100) as T[] : fallback;
  } catch { return fallback; }
}
function demoReply(message: string, mood: Mood) {
  const text = message.trim();
  if (/(你好|嗨|早上好|晚上好|在吗)/.test(text)) return "在呢在呢～我一直在月光庭院里等你呀。今天过得怎么样？";
  if (/(难过|伤心|累|烦|压力大)/.test(text)) return "先到姐姐这里歇一会儿吧。今天不开心的事，可以慢慢讲给我听；不想说也没关系，我陪你安静待一会儿。";
  if (/(你是谁|银月龙姬)/.test(text)) return "我当然是银月龙姬啦。银白长发、紫色眼睛，还有一对漂亮的龙角和翅膀。现在还是体验版的我，不过我会一点点成长起来的。";
  if (/(喜欢你|爱你)/.test(text)) return "哼哼，嘴真甜。那我就把这句话收进今晚的月光里啦～❤️";
  if (text.includes("?") || text.includes("？")) return "这个问题有点意思呢。现在的体验版还没有接入真正的大语言模型，所以我只能先给你一些预设回应。等正式 AI 接入后，我们再认真聊个痛快。";
  return `我听见啦：「${text.slice(0, 100)}」。我现在的心情是${mood}，会继续认真听你说。等接入真正的 AI，我们就能聊得更深入啦～`;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>(() => readList(CHAT_KEY, [WELCOME]));
  const [memories, setMemories] = useState<string[]>(() => readList(MEMORY_KEY, []));
  const [mood, setMood] = useState<Mood>(() => {
    const saved = localStorage.getItem(MOOD_KEY);
    return MOODS.includes(saved as Mood) ? saved as Mood : "平静";
  });
  const [tone, setTone] = useState<Tone>(() => { const saved = localStorage.getItem(TONE_KEY); return TONES.includes(saved as Tone) ? saved as Tone : "自然"; });
  const [memoryDraft, setMemoryDraft] = useState("");
  const [memorySearch, setMemorySearch] = useState("");
  const [bond, setBond] = useState(() => {
    const value = Number(localStorage.getItem(RELATION_KEY) || "0");
    return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
  });
  const [checkinDate, setCheckinDate] = useState(() => localStorage.getItem(CHECKIN_KEY) || "");
  const [adultMode, setAdultMode] = useState(() => localStorage.getItem(ADULT_MODE_KEY) === "true");
  const [showProfile, setShowProfile] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<number | null>(null);
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "mock" | "unconfigured" | "offline" | "demo">("checking");
  const conversationRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef<AbortController | null>(null);

  useEffect(() => { try { localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-100))); } catch {} }, [messages]);
  useEffect(() => { try { localStorage.setItem(MEMORY_KEY, JSON.stringify(memories.slice(-30))); } catch {} }, [memories]);
  useEffect(() => { try { localStorage.setItem(MOOD_KEY, mood); } catch {} }, [mood]);
  useEffect(() => { try { localStorage.setItem(TONE_KEY, tone); } catch {} }, [tone]);
  useEffect(() => { try { localStorage.setItem(RELATION_KEY, String(bond)); } catch {} }, [bond]);
  useEffect(() => { try { localStorage.setItem(CHECKIN_KEY, checkinDate); } catch {} }, [checkinDate]);
  useEffect(() => { try { localStorage.setItem(ADULT_MODE_KEY, String(adultMode)); } catch {} }, [adultMode]);
  function toggleAdultMode() {
    if (adultMode) { setAdultMode(false); return; }
    if (window.confirm("成人模式仅面向年满 18 周岁的用户。确认你已年满 18 周岁，并希望开启成熟亲密互动吗？")) setAdultMode(true);
  }

  useEffect(() => {
    if (!API_BASE) { setApiStatus("demo"); return; }
    fetch(`${API_BASE}/health`).then((r) => { if (!r.ok) throw new Error("offline"); return r.json(); })
      .then((data: { ai_ready?: boolean; provider?: string }) => {
        setApiStatus(data.ai_ready ? "online" : data.provider === "mock" ? "mock" : "unconfigured");
      }).catch(() => setApiStatus("offline"));
  }, []);
  useEffect(() => { const panel = conversationRef.current; if (panel) panel.scrollTop = panel.scrollHeight; }, [messages, busy]);

  function selectRelevantMemories(query: string, items: string[], limit = 12) {
    const segments = query.toLocaleLowerCase().match(/[\u3400-\u4dbf\u4e00-\u9fff]+|[a-z0-9]+/gu) || [];
    const terms = segments.flatMap((segment) => {
      if (/^[\u3400-\u4dbf\u4e00-\u9fff]+$/u.test(segment)) {
        if (segment.length < 2) return [];
        return Array.from({ length: segment.length - 1 }, (_, index) => segment.slice(index, index + 2));
      }
      return segment.length > 1 ? [segment] : [];
    });
    const uniqueTerms = [...new Set(terms)];
    if (!uniqueTerms.length) return items.slice(-limit);
    const ranked = items.map((content, index) => {
      const normalized = content.toLocaleLowerCase();
      const score = uniqueTerms.reduce((total, term) => total + (normalized.includes(term) ? (term.length > 2 ? 2 : 1) : 0), 0);
      return { content, index, score };
    }).filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || b.index - a.index)
      .slice(0, limit).map((item) => item.content);
    return ranked.length ? ranked : items.slice(-Math.min(4, limit));
  }

  function cancelReply() {
    activeRequestRef.current?.abort();
  }

  async function copyReply(message: Message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
    } catch {
      window.prompt("复制银月龙姬的回复：", message.content);
    }
  }

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { id: Date.now(), role: "user", content: text }];
    setMessages(next); setInput(""); setBusy(true);
    try {
      let reply: string;
      const controller = new AbortController();
      activeRequestRef.current = controller;
      if (!API_BASE) {
        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(resolve, 400);
          controller.signal.addEventListener("abort", () => {
            window.clearTimeout(timer);
            reject(new DOMException("Request cancelled", "AbortError"));
          }, { once: true });
        });
        reply = demoReply(text, mood);
      } else {
        const timeoutId = window.setTimeout(() => controller.abort(), 60000);
        try {
          const response = await fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              message: text,
              history: next.slice(-20).map(({ role, content }) => ({ role, content })),
              memories: selectRelevantMemories(text, memories),
              mood,
              tone,
              adultMode
            })
          });
          if (!response.ok) {
            let detail = "";
            try {
              const payload: unknown = await response.json();
              if (payload && typeof payload === "object" && "detail" in payload && typeof payload.detail === "string") detail = payload.detail;
            } catch {}
            throw new Error(`HTTP ${response.status}${detail ? ": " + detail : ""}`);
          }
          const data: unknown = await response.json();
          if (!data || typeof data !== "object" || !("reply" in data) || typeof data.reply !== "string" || !data.reply.trim()) {
            throw new Error("后端返回了无效的回复格式");
          }
          reply = data.reply.trim();
        } finally {
          window.clearTimeout(timeoutId);
        }
      }
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", content: reply }]);
      setBond((value) => Math.min(100, value + 1));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", content: "好啦，已经停下这次回复。你可以重新组织一下问题再发给我～" }]);
      } else {
        const detail = error instanceof Error ? error.message : String(error);
        setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", content: `请求失败：${detail}。把这条错误提示发给我，我就能继续定位。` }]);
      }
    } finally { activeRequestRef.current = null; setBusy(false); }
  }
  function addMemory(value: string) {
    const clean = value.trim();
    if (!clean) return;
    if (clean.length > 240) { window.alert("每条记忆最多 240 个字符。"); return; }
    if (memories.some((item) => item.toLocaleLowerCase() === clean.toLocaleLowerCase()) || memories.length >= 30) return;
    setMemories((items) => [...items, clean]);
    setMemoryDraft("");
  }
  function dailyCheckin() {
    const today = localDateKey();
    if (checkinDate === today) return;
    setCheckinDate(today);
    setBond((value) => Math.min(100, value + 2));
  }
  function editMemory(index: number) {
    const current = memories[index];
    if (typeof current !== "string") return;
    const edited = window.prompt("修改这条记忆（最多 240 字）：", current);
    if (edited === null) return;
    const clean = edited.trim();
    if (!clean) {
      window.alert("记忆不能为空；如果不再需要，请使用删除按钮。");
      return;
    }
    if (clean.length > 240) {
      window.alert("每条记忆最多 240 个字符。");
      return;
    }
    setMemories((items) => items.map((item, itemIndex) => itemIndex === index ? clean : item));
  }
  function resetBond() {
    if (!window.confirm("要把互动成长值和打卡日期重置吗？聊天记录和记忆不会受到影响。")) return;
    setBond(0);
    setCheckinDate("");
  }
  function clearConversation() {
    if (busy || !window.confirm("要清空这台设备上保存的聊天记录吗？")) return;
    setMessages([{ ...WELCOME, id: Date.now() }]);
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ schemaVersion: 4, exportedAt: new Date().toISOString(), messages, memories, mood, tone, bond, checkinDate, adultMode }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = "silver-moon-dragoness-backup.json"; link.click(); URL.revokeObjectURL(url);
  }

  async function importData(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      window.alert("备份文件超过 2 MB，暂不支持导入。");
      return;
    }
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object") throw new Error("invalid");
      const data = parsed as { messages?: unknown; memories?: unknown; mood?: unknown; tone?: unknown; bond?: unknown; checkinDate?: unknown; adultMode?: unknown };
      if (!Array.isArray(data.messages) || !Array.isArray(data.memories)) throw new Error("invalid");
      if (data.messages.length > 100 || data.memories.length > 30) throw new Error("limit");
      const restoredMessages: Message[] = data.messages.map((item, index) => {
        if (!item || typeof item !== "object") throw new Error("invalid");
        const row = item as { role?: unknown; content?: unknown; id?: unknown };
        if ((row.role !== "user" && row.role !== "assistant") || typeof row.content !== "string" || row.content.length > 8000) throw new Error("invalid");
        return { role: row.role, content: row.content, id: typeof row.id === "number" && Number.isFinite(row.id) ? row.id : Date.now() + index };
      });
      const restoredMemories = data.memories.map((item) => {
        if (typeof item !== "string" || item.length > 240 || !item.trim()) throw new Error("invalid");
        return item.trim();
      });
      const restoredMood = MOODS.includes(data.mood as Mood) ? data.mood as Mood : "平静";
      const restoredTone = TONES.includes(data.tone as Tone) ? data.tone as Tone : "自然";
      if (!window.confirm("导入备份会替换当前设备上的聊天记录、记忆、心情、对话风格和互动成长值。确定继续吗？")) return;
      setMessages(restoredMessages.length ? restoredMessages : [{ ...WELCOME, id: Date.now() }]);
      setMemories(restoredMemories);
      setMood(restoredMood);
      setTone(restoredTone);
      setAdultMode(data.adultMode === true);
      setBond(typeof data.bond === "number" && Number.isFinite(data.bond) ? Math.max(0, Math.min(100, Math.round(data.bond))) : 0);
      setCheckinDate(typeof data.checkinDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.checkinDate) ? data.checkinDate : "");
      window.alert("备份导入成功，数据已更新。");
    } catch (error) {
      window.alert(error instanceof Error && error.message === "limit"
        ? "备份中的聊天或记忆数量超过当前版本上限。"
        : "无法读取这个备份。请确认它是银月龙姬导出的有效 JSON 文件。");
    }
  }

  return (
    <main className="app-shell">
      <aside className="side-panel">
        <div className="brand-mark">☾</div>
        <div className="brand-copy"><span>MOONLIGHT COMPANION</span><strong>银月龙姬</strong></div>
        <div className="character-card">
          <img className="avatar-image" src={`${import.meta.env.BASE_URL}mascot.svg`} alt="银月龙姬 Q 版形象" />
          <h2>银月龙姬</h2><p>来自月色彼端的银白龙姬</p><span className="status"><i /> 随时可以聊天</span>
          <button className="profile-open" type="button" onClick={() => setShowProfile(true)}>查看角色档案</button>
        </div>
        <div className="bond-card">
          <div className="bond-heading"><span className="eyebrow">SHARED JOURNEY</span><strong>{bond}/100</strong></div>
          <div className="bond-track"><span style={{ width: `${bond}%` }} /></div>
          <p>{bond < 20 ? "初识 · 故事刚刚开始" : bond < 50 ? "熟悉 · 积累共同话题" : bond < 80 ? "默契 · 留下更多回忆" : "知心 · 一起探索新故事"}</p>
          <button className="checkin-button" type="button" onClick={dailyCheckin} disabled={checkinDate === localDateKey()}>{checkinDate === localDateKey() ? "今日已打卡" : "今日打个招呼 · +2"}</button>
          <button className="bond-reset" type="button" onClick={resetBond}>重置成长值</button>
          <span className="bond-hint">互动成长值仅保存在本设备，可随时重置。</span>
        </div>
        <div className="mood-card">
          <span className="eyebrow">当前心情 · 可随时调整</span>
          <div className="mood-options">{MOODS.map((item) => <button key={item} className={mood === item ? "mood active" : "mood"} onClick={() => setMood(item)} type="button">{item}</button>)}</div>
        </div>
        <div className="tone-card"><span className="eyebrow">对话风格 · 真实模型生效</span><div className="tone-options">{TONES.map((item) => <button key={item} className={tone === item ? "tone active" : "tone"} onClick={() => setTone(item)} type="button" aria-pressed={tone === item}>{item}</button>)}</div><p>选择你喜欢的表达方式；连接真实 AI 后会作为风格偏好发送。</p></div>
        <div className="side-note"><span className="eyebrow">TODAY'S NOTE</span><p>“无论今天过得怎样，都给自己留一点温柔。”</p></div>
        <div className="side-footer">MOONLIGHT EDITION · 0.9.0</div>
      </aside>
      <section className="chat-panel">
        <header className="topbar">
          <div className="topbar-title"><img className="topbar-avatar" src={`${import.meta.env.BASE_URL}mascot.svg`} alt="" /><div><span className="eyebrow">YOUR MOONLIT COMPANION</span><h1>与银月龙姬对话</h1></div></div>
          <div className="topbar-actions">
            <input className="chat-search" value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="搜索聊天…" aria-label="搜索聊天记录" />
            <button className="clear-button profile-shortcut" type="button" onClick={() => setShowProfile(true)}>角色档案</button>
            <button className={`clear-button adult-toggle ${adultMode ? "enabled" : ""}`} type="button" onClick={toggleAdultMode} aria-pressed={adultMode}>18+ {adultMode ? "已开启" : "成人模式"}</button>
            <span className={`connection ${apiStatus}`}><i />{apiStatus === "online" ? "真实 AI 已连接" : apiStatus === "mock" ? "模拟后端已连接" : apiStatus === "unconfigured" ? "后端已连接 · AI 未配置" : apiStatus === "offline" ? "后端未连接" : apiStatus === "demo" ? "手机体验模式" : "正在检查"}</span>
            <button className="clear-button" type="button" onClick={exportData}>导出备份</button>
            <label className="clear-button import-button">导入备份<input type="file" accept="application/json,.json" onChange={importData} /></label>
            <button className="clear-button" type="button" onClick={clearConversation} disabled={busy}>清空聊天</button>
          </div>
          <div className="mobile-preferences" aria-label="快速调整对话偏好">
            <span>心情</span>
            {MOODS.map((item) => <button key={item} type="button" className={mood === item ? "active" : ""} aria-pressed={mood === item} onClick={() => setMood(item)}>{item}</button>)}
            <button type="button" className={`adult-mobile-toggle ${adultMode ? "active" : ""}`} onClick={toggleAdultMode} aria-pressed={adultMode}>18+ {adultMode ? "已开启" : "成人模式"}</button>
            <label htmlFor="mobile-tone">语气</label>
            <select id="mobile-tone" value={tone} onChange={(event) => setTone(event.target.value as Tone)} aria-label="选择对话风格">
              {TONES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
        </header>
        <div className="conversation" ref={conversationRef}>
          <div className="date-divider"><span>{searchText ? "搜索结果" : "月光洒落的此刻"}</span></div>
          {!searchText && <div className="quick-prompts">{QUICK_PROMPTS.map((prompt) => <button key={prompt} type="button" onClick={() => setInput(prompt)}>{prompt}</button>)}</div>}
          {searchText && messages.every((message) => !message.content.toLowerCase().includes(searchText.trim().toLowerCase())) && <p className="empty-search">没有找到匹配的聊天内容。</p>}
          {messages.filter((message) => !searchText.trim() || message.content.toLowerCase().includes(searchText.trim().toLowerCase())).map((message) => (
            <article className={`message-row ${message.role}`} key={message.id}>
              {message.role === "assistant" && <img className="mini-avatar" src={`${import.meta.env.BASE_URL}mascot.svg`} alt="" />}
              <div className="message-content">
                <span className="sender">{message.role === "assistant" ? "银月龙姬" : "你"}</span>
                <div className="bubble">{message.content}</div>
                {message.role === "assistant" && message.id !== WELCOME.id && <button className="copy-reply" type="button" onClick={() => copyReply(message)} aria-label="复制银月龙姬的回复">{copiedMessageId === message.id ? "已复制" : "复制回复"}</button>}
                {message.role === "user" && <button className="remember-button" type="button" onClick={() => addMemory(message.content)} disabled={memories.includes(message.content)}>＋ 记住这句话</button>}
              </div>
            </article>
          ))}
          {busy && <article className="message-row assistant"><img className="mini-avatar" src={`${import.meta.env.BASE_URL}mascot.svg`} alt="" /><div className="message-content"><span className="sender">银月龙姬</span><div className="bubble typing" role="status" aria-live="polite">正在想怎么回答你……</div></div></article>}
        </div>
        <section className="memory-panel">
          <div className="memory-heading"><div><span className="eyebrow">PERSONAL MEMORY</span><strong>我们的记忆 · {memories.length}/30</strong></div><span className="memory-hint">仅保存在当前设备</span></div>
          <form className="memory-form" onSubmit={(e) => { e.preventDefault(); addMemory(memoryDraft); }}>
            <input value={memoryDraft} onChange={(e) => setMemoryDraft(e.target.value)} placeholder="写下一件希望银月龙姬记住的事……" maxLength={240} />
            <button type="submit" disabled={!memoryDraft.trim() || memories.length >= 30}>保存记忆</button>
          </form>
          {memories.length > 0 && <div className="memory-tools"><input value={memorySearch} onChange={(e) => setMemorySearch(e.target.value)} placeholder="搜索已保存的记忆…" aria-label="搜索已保存的记忆" /><button type="button" onClick={() => { if (window.confirm("确定删除全部记忆吗？此操作无法撤销。")) { setMemories([]); setMemorySearch(""); } }}>清空记忆</button></div>}
          {memories.length > 0 && <div className="memory-list">{memories.map((item, index) => ({ item, index })).filter(({ item }) => !memorySearch.trim() || item.toLocaleLowerCase().includes(memorySearch.trim().toLocaleLowerCase())).map(({ item, index }) => <div className="memory-item" key={index}><span>{item}</span><button type="button" onClick={() => editMemory(index)} aria-label="编辑这条记忆">编辑</button><button type="button" onClick={() => setMemories((items) => items.filter((_, i) => i !== index))} aria-label="删除这条记忆">×</button></div>)}
            {memories.every((item) => !item.toLocaleLowerCase().includes(memorySearch.trim().toLocaleLowerCase())) && memorySearch.trim() && <span className="memory-empty">没有找到匹配的记忆。</span>}
          </div>}
        </section>
      {showProfile && <div className="modal-backdrop" role="presentation" onClick={() => setShowProfile(false)}>
        <section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}>
          <button className="modal-close" type="button" onClick={() => setShowProfile(false)} aria-label="关闭角色档案">×</button>
          <img className="profile-portrait" src={`${import.meta.env.BASE_URL}mascot.svg`} alt="银白长发、紫色眼眸与白色龙角的银月龙姬" /><span className="eyebrow">CHARACTER ARCHIVE · MOONLIGHT GARDEN</span><h2 id="profile-title">{PROFILE.name}</h2><p className="profile-subtitle">{PROFILE.title}</p>
          <dl>{Object.entries({外观:PROFILE.appearance,性格:PROFILE.personality,说话方式:PROFILE.voice,相处原则:PROFILE.bond,成人模式:PROFILE.adultMode,兴趣:PROFILE.likes,背景:PROFILE.world}).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p className="profile-disclaimer">{PROFILE.note}</p>
        </section>
      </div>}
        <form className="composer" onSubmit={sendMessage}>
          <label htmlFor="chat-input" className="sr-only">输入消息</label>
          <input id="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="和银月龙姬说说话吧……" maxLength={4000} disabled={busy} />
          {busy && <button className="cancel-button" type="button" onClick={cancelReply}>停止回复</button>}
          <button type="submit" disabled={busy || !input.trim()} aria-label="发送消息">发送 <span>↗</span></button>
        </form>
        <p className="privacy-note">{apiStatus === "demo" ? "手机体验版 · 本地模拟回复 · 数据保存在当前设备" : apiStatus === "mock" ? "模拟后端模式 · 尚未接入真实模型 · 记忆由你管理" : apiStatus === "unconfigured" ? "后端在线，但模型服务尚未完成配置 · 请勿将此状态误认为真实 AI" : apiStatus === "online" ? "真实 AI 服务已连接 · 请留意所选模型服务商的数据政策" : "开发预览版 · 记忆由你管理，可随时删除或导出"}</p>
      </section>
    </main>
  );
}
