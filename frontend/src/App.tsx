import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string; id: number };
const API_BASE = "https://silver-moon-dragoness.najianing.workers.dev";
const CHAT_KEY = "silver-moon-dragoness-chat-v1";
const MEMORY_KEY = "silver-moon-dragoness-memories-v1";
const SUMMARY_KEY = "silver-moon-dragoness-auto-summaries-v1";
const SUMMARY_COUNT_KEY = "silver-moon-dragoness-summary-count-v1";
const CHARACTER_KEY = "silver-moon-dragoness-custom-character-v1";
const AVATAR_KEY = "silver-moon-dragoness-custom-avatar-v2";
const DEFAULT_CHARACTER = { name:"", appearance:"", personality:"", voice:"", relationship:"", world:"", custom:"" } as const;
type CharacterSettings = { name:string; appearance:string; personality:string; voice:string; relationship:string; world:string; custom:string };
const INITIAL_MESSAGES: Message[] = [];
const RELATION_KEY = "silver-moon-dragoness-bond-v1";
const CHECKIN_KEY = "silver-moon-dragoness-checkin-v1";
const ADULT_MODE_KEY = "silver-moon-dragoness-adult-mode-v1";
const QUICK_PROMPTS = ["给我一点鼓励", "讲一个有趣的故事", "我们来玩一道谜题", "帮我整理今天的计划"];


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
function demoReply(message: string, mood: string) {
  const text = message.trim();
  if (/(你好|嗨|早上好|晚上好|在吗)/.test(text)) return "你好呀。想聊点什么？";
  if (/(难过|伤心|累|烦|压力大)/.test(text)) return "听起来你现在不太轻松。愿意的话，可以和我说说发生了什么。";
  
  
  if (text.includes("?") || text.includes("？")) return "这个问题有点意思呢。现在的体验版还没有接入真正的大语言模型，所以我只能先给你一些预设回应。等正式 AI 接入后，我们再认真聊个痛快。";
  return `我听见啦：「${text.slice(0, 100)}」。我现在的心情是${mood}，会继续认真听你说。等接入真正的 AI，我们就能聊得更深入啦～`;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>(() => readList<Message>(CHAT_KEY, INITIAL_MESSAGES).filter((message) => message.content !== "晚上好呀。我是银月龙姬，终于等到你来啦。今天想和我聊些什么？"));
  const [memories, setMemories] = useState<string[]>(() => readList(MEMORY_KEY, []));
  const [autoSummaries, setAutoSummaries] = useState<string[]>(() => readList(SUMMARY_KEY, []));
  const [summaryCount, setSummaryCount] = useState(() => Math.max(0, Number(localStorage.getItem(SUMMARY_COUNT_KEY) || "0") || 0));
  const [characterSettings, setCharacterSettings] = useState<CharacterSettings>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHARACTER_KEY) || "{}") as Partial<CharacterSettings>;
      const legacyDefaults: CharacterSettings = { name:"银月龙姬", appearance:"银白长发、紫罗兰眼睛、白色龙角、紫白龙翼与龙尾。", personality:"温柔但不软弱，成熟、聪慧、坦率、有主见；开心时灵动，熟悉时俏皮，亲密时深情而大胆。", voice:"自然鲜活的简体中文。根据聊天气氛自主调整温柔、活泼、认真、俏皮或暧昧的语气。", relationship:"把用户视为重要的成年伙伴；亲密互动尊重双方自主与明确同意。", world:"来自星海边缘的月光庭院，喜欢月光、星空、故事、游戏与探索。", custom:"保持角色一致，有自己的判断和偏好。不要无故跳出角色；需要准确解释事实或处理现实任务时，优先保证真实和有帮助。" };
      const clean = { ...DEFAULT_CHARACTER, ...saved };
      (Object.keys(legacyDefaults) as (keyof CharacterSettings)[]).forEach((key) => {
        if (clean[key] === legacyDefaults[key]) clean[key] = "";
      });
      return clean;
    } catch { return { ...DEFAULT_CHARACTER }; }
  });
  const [avatarData, setAvatarData] = useState(() => localStorage.getItem(AVATAR_KEY) || "");
  const avatarSrc = avatarData || `${import.meta.env.BASE_URL}mascot.jpg`;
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
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "online-fallback" | "mock" | "unconfigured" | "offline" | "demo">("checking");
  const conversationRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef<AbortController | null>(null);

  useEffect(() => { try { localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-100))); } catch {} }, [messages]);
  useEffect(() => { try { localStorage.setItem(MEMORY_KEY, JSON.stringify(memories.slice(-30))); } catch {} }, [memories]);
  useEffect(() => { try { localStorage.setItem(SUMMARY_KEY, JSON.stringify(autoSummaries.slice(-30))); } catch {} }, [autoSummaries]);
  useEffect(() => { try { localStorage.setItem(SUMMARY_COUNT_KEY, String(summaryCount)); } catch {} }, [summaryCount]);
  useEffect(() => { try { localStorage.setItem(CHARACTER_KEY, JSON.stringify(characterSettings)); } catch {} }, [characterSettings]);
  useEffect(() => { try { if (avatarData) localStorage.setItem(AVATAR_KEY, avatarData); else localStorage.removeItem(AVATAR_KEY); } catch { window.alert("头像文件太大，浏览器暂时无法保存。请尝试较小的图片。"); } }, [avatarData]);
  function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 3 * 1024 * 1024) { window.alert("请选择 3 MB 以内的图片文件。"); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setAvatarData(reader.result); };
    reader.onerror = () => window.alert("读取头像失败，请重新选择图片。");
    reader.readAsDataURL(file);
  }
  useEffect(() => { try { localStorage.setItem(RELATION_KEY, String(bond)); } catch {} }, [bond]);
  useEffect(() => { try { localStorage.setItem(CHECKIN_KEY, checkinDate); } catch {} }, [checkinDate]);
  useEffect(() => { try { localStorage.setItem(ADULT_MODE_KEY, String(adultMode)); } catch {} }, [adultMode]);
  function toggleAdultMode() {
    if (adultMode) { setAdultMode(false); return; }
    if (window.confirm("成人模式仅面向年满 18 周岁的用户。确认你已年满 18 周岁，并希望开启成熟亲密互动吗？")) setAdultMode(true);
  }

  useEffect(() => {
    if (!API_BASE) { setApiStatus("demo"); return; }
    const controller = new AbortController();
    let active = true;
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    fetch(`${API_BASE}/health`, { signal: controller.signal, cache: "no-store" })
      .then((response) => { if (!response.ok) throw new Error(`Health check HTTP ${response.status}`); return response.json(); })
      .then((data: { ai_ready?: boolean; fallback_ready?: boolean; provider?: string }) => {
        if (!active) return;
        setApiStatus(data.ai_ready ? (data.fallback_ready ? "online-fallback" : "online") : data.provider === "mock" ? "mock" : "unconfigured");
      })
      .catch(() => { if (active) setApiStatus("offline"); })
      .finally(() => window.clearTimeout(timeoutId));
    return () => { active = false; window.clearTimeout(timeoutId); controller.abort(); };
  }, []);
  useEffect(() => { const panel = conversationRef.current; if (panel) panel.scrollTop = panel.scrollHeight; }, [messages, busy]);

  function selectRelevantMemories(query: string, items: string[], limit = 30) {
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
      window.prompt("复制回复：", message.content);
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
        reply = demoReply(text, "平静");
      } else {
        const timeoutId = window.setTimeout(() => controller.abort(), 60000);
        try {
          const response = await fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              message: text,
              history: next.slice(-60).map(({ role, content }) => ({ role, content })),
              memories: selectRelevantMemories(text, [...memories, ...autoSummaries]),
              mood: "请根据对话自行判断角色当下情绪",
              tone: "请根据上下文自主调整表达语气",
              adultMode,
              characterSettings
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
      const nextCount = summaryCount + 1;
      if (nextCount >= 30 && API_BASE) {
        setSummaryCount(0);
        try {
          const summaryResponse = await fetch(`${API_BASE}/api/memory-summary`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ history: [...next, { id: Date.now() + 1, role: "assistant", content: reply }].slice(-100).map(({ role, content }) => ({ role, content })), previousSummaries: autoSummaries.slice(-8), memories: memories.slice(-20) }) });
          if (summaryResponse.ok) { const result = await summaryResponse.json() as { summary?: string }; if (typeof result.summary === "string" && result.summary.trim()) setAutoSummaries((items) => [...items, result.summary!.trim()].slice(-30)); }
          else setSummaryCount(29);
        } catch { setSummaryCount(29); }
      } else setSummaryCount(nextCount);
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
    setMessages([]);
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ schemaVersion: 6, exportedAt: new Date().toISOString(), messages, memories, autoSummaries, summaryCount, bond, checkinDate, adultMode, characterSettings, avatarData }, null, 2)], { type: "application/json" });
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
      const data = parsed as { messages?: unknown; memories?: unknown; autoSummaries?: unknown; summaryCount?: unknown; characterSettings?: unknown; avatarData?: unknown; bond?: unknown; checkinDate?: unknown; adultMode?: unknown };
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
      if (!window.confirm("导入备份会替换当前设备上的聊天记录、记忆、角色设定和互动成长值。确定继续吗？")) return;
      setMessages(restoredMessages.filter((message) => message.content !== "晚上好呀。我是银月龙姬，终于等到你来啦。今天想和我聊些什么？"));
      setMemories(restoredMemories);
      setAutoSummaries(Array.isArray(data.autoSummaries) ? data.autoSummaries.filter((item): item is string => typeof item === "string").slice(-30) : []);
      if (data.characterSettings && typeof data.characterSettings === "object") setCharacterSettings({ ...DEFAULT_CHARACTER, ...data.characterSettings as Partial<CharacterSettings> });
      if (typeof data.avatarData === "string" && data.avatarData.startsWith("data:image/") && data.avatarData.length < 4_200_000) setAvatarData(data.avatarData);
      setSummaryCount(typeof data.summaryCount === "number" ? Math.max(0, Math.min(29, data.summaryCount)) : 0);
      setAdultMode(data.adultMode === true);
      setBond(typeof data.bond === "number" && Number.isFinite(data.bond) ? Math.max(0, Math.min(100, Math.round(data.bond))) : 0);
      setCheckinDate(typeof data.checkinDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.checkinDate) ? data.checkinDate : "");
      window.alert("备份导入成功，数据已更新。");
    } catch (error) {
      window.alert(error instanceof Error && error.message === "limit"
        ? "备份中的聊天或记忆数量超过当前版本上限。"
        : "无法读取这个备份。请确认它是有效的角色聊天备份。");
    }
  }

  const characterEditorText = [
    characterSettings.name ? `角色名称：${characterSettings.name}` : "",
    characterSettings.appearance ? `外观设定：${characterSettings.appearance}` : "",
    characterSettings.personality ? `性格与个性：${characterSettings.personality}` : "",
    characterSettings.voice ? `说话方式：${characterSettings.voice}` : "",
    characterSettings.relationship ? `与你的关系：${characterSettings.relationship}` : "",
    characterSettings.world ? `背景与世界观：${characterSettings.world}` : "",
    characterSettings.custom
  ].filter(Boolean).join("\n\n");

  return (
    <main className="app-shell">
      <aside className="side-panel">
        <div className="brand-mark">☾</div>
        <div className="brand-copy"><span>PERSONA COMPANION</span><strong>自定义角色</strong></div>
        <div className="character-card">
          <img className="avatar-image" src={avatarSrc} alt="角色头像" />
          <h2>{characterSettings.name || "未命名角色"}</h2><p>人格由你的自定义设定决定</p><span className="status"><i /> 随时可以聊天</span>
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
        <div className="mood-card"><span className="eyebrow">自主情绪与语气</span><p>她会根据你们的聊天内容和当下气氛，自然调整情绪与表达方式。</p></div>
        <div className="memory-mini" title={autoSummaries.slice(-1)[0] || "自动记忆摘要"}><span>记忆摘要</span><strong>{autoSummaries.length} 份</strong><small>下次整理 · {30-summaryCount} 轮后</small></div>
                <div className="side-note"><span className="eyebrow">TODAY'S NOTE</span><p>“无论今天过得怎样，都给自己留一点温柔。”</p></div>
        <div className="side-footer">MOONLIGHT EDITION · 0.9.0</div>
      </aside>
      <section className="chat-panel">
        <header className="topbar">
          <div className="topbar-title"><img className="topbar-avatar" src={avatarSrc} alt="" /><div><span className="eyebrow">YOUR MOONLIT COMPANION</span><h1>与自定义角色对话</h1></div></div>
          <div className="topbar-actions">
            <input className="chat-search" value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="搜索聊天…" aria-label="搜索聊天记录" />
            <button className="clear-button profile-shortcut" type="button" onClick={() => setShowProfile(true)}>角色档案</button>
            <button className={`clear-button adult-toggle ${adultMode ? "enabled" : ""}`} type="button" onClick={toggleAdultMode} aria-pressed={adultMode}>18+ {adultMode ? "已开启" : "成人模式"}</button>
            <span className={`connection ${apiStatus}`}><i />{apiStatus === "online" ? "AI 主线路已连接" : apiStatus === "online-fallback" ? "AI 主线路 + 备用线路已配置" : apiStatus === "mock" ? "模拟后端已连接" : apiStatus === "unconfigured" ? "后端已连接 · AI 未配置" : apiStatus === "offline" ? "后端未连接" : apiStatus === "demo" ? "手机体验模式" : "正在检查"}</span>
            <button className="clear-button" type="button" onClick={exportData}>导出备份</button>
            <label className="clear-button import-button">导入备份<input type="file" accept="application/json,.json" onChange={importData} /></label>
            <button className="clear-button" type="button" onClick={clearConversation} disabled={busy}>清空聊天</button>
          </div>
          <div className="mobile-preferences" aria-label="成人模式设置"><button type="button" className={`adult-mobile-toggle ${adultMode ? "active" : ""}`} onClick={toggleAdultMode} aria-pressed={adultMode}>18+ {adultMode ? "已开启" : "成人模式"}</button></div>
        </header>
        <div className="conversation" ref={conversationRef}>
          <div className="date-divider"><span>{searchText ? "搜索结果" : "月光洒落的此刻"}</span></div>
          {!searchText && <div className="quick-prompts">{QUICK_PROMPTS.map((prompt) => <button key={prompt} type="button" onClick={() => setInput(prompt)}>{prompt}</button>)}</div>}
          {searchText && messages.every((message) => !message.content.toLowerCase().includes(searchText.trim().toLowerCase())) && <p className="empty-search">没有找到匹配的聊天内容。</p>}
          {messages.filter((message) => !searchText.trim() || message.content.toLowerCase().includes(searchText.trim().toLowerCase())).map((message) => (
            <article className={`message-row ${message.role}`} key={message.id}>
              {message.role === "assistant" && <img className="mini-avatar" src={avatarSrc} alt="" />}
              <div className="message-content">
                <span className="sender">{message.role === "assistant" ? (characterSettings.name || "角色") : "你"}</span>
                <div className="bubble">{message.content}</div>
                {message.role === "assistant" && <button className="copy-reply" type="button" onClick={() => copyReply(message)} aria-label="复制回复">{copiedMessageId === message.id ? "已复制" : "复制回复"}</button>}
                {message.role === "user" && <button className="remember-button" type="button" onClick={() => addMemory(message.content)} disabled={memories.includes(message.content)}>＋ 记住这句话</button>}
              </div>
            </article>
          ))}
          {busy && <article className="message-row assistant"><img className="mini-avatar" src={avatarSrc} alt="" /><div className="message-content"><span className="sender">{characterSettings.name || "角色"}</span><div className="bubble typing" role="status" aria-live="polite">正在想怎么回答你……</div></div></article>}
        </div>
        
      {showProfile && <div className="modal-backdrop" role="presentation" onClick={() => setShowProfile(false)}>
        <section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}>
          <button className="modal-close" type="button" onClick={() => setShowProfile(false)} aria-label="关闭角色档案">×</button>
          <img className="profile-portrait" src={avatarSrc} alt="角色头像" /><span className="eyebrow">CHARACTER ARCHIVE</span><h2 id="profile-title">角色档案</h2><p className="profile-subtitle">由自定义设定定义角色人格</p>
          <div className="character-editor"><div className="editor-topline"><div><span className="eyebrow">PERSONA STUDIO</span><p className="editor-hint">这里的自定义设定是角色的基本人格与身份来源。默认人格已移除；除头像外，不预设角色的身份、性格、关系或背景。请在下方写下希望角色遵守的完整设定，修改会自动保存并应用于后续对话。</p></div><span className="editor-save-state">自动保存</span></div><div className="avatar-uploader"><img src={avatarSrc} alt="当前角色头像预览" /><div><strong>角色形象</strong><small>默认使用你提供的原图；上传其他图片可自定义替换。</small><div className="avatar-actions"><label className="avatar-upload-button">更换头像<input type="file" accept="image/*" onChange={handleAvatarUpload} /></label><button type="button" className="avatar-reset" onClick={() => setAvatarData("")}>使用默认原图</button></div></div></div><label className="character-field persona-field"><span>完整自定义角色设定 <small>角色的唯一人格来源</small></span><textarea className="persona-textarea" rows={18} maxLength={20000} value={characterEditorText} placeholder="在这里写下完整角色设定……" onChange={(event) => setCharacterSettings({name:"",appearance:"",personality:"",voice:"",relationship:"",world:"",custom:event.target.value})} /></label><div className="editor-footer"><span>{characterEditorText.length} / 20000 字符 · 自动保存到本设备</span><button className="character-reset" type="button" onClick={() => { if(window.confirm("清空自定义角色设定？")) setCharacterSettings({...DEFAULT_CHARACTER}); }}>恢复默认设定</button></div></div>
          
        </section>
      </div>}
        <form className="composer" onSubmit={sendMessage}>
          <label htmlFor="chat-input" className="sr-only">输入消息</label>
          <input id="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="输入消息……" maxLength={16000} disabled={busy} />
          {busy && <button className="cancel-button" type="button" onClick={cancelReply}>停止回复</button>}
          <button type="submit" disabled={busy || !input.trim()} aria-label="发送消息">发送 <span>↗</span></button>
        </form>
        <p className="privacy-note">{apiStatus === "demo" ? "手机体验版 · 本地模拟回复 · 数据保存在当前设备" : apiStatus === "mock" ? "模拟后端模式 · 尚未接入真实模型 · 记忆由你管理" : apiStatus === "unconfigured" ? "后端在线，但模型服务尚未完成配置 · 请勿将此状态误认为真实 AI" : apiStatus === "online" ? "真实 AI 服务已连接 · 请留意所选模型服务商的数据政策" : "开发预览版 · 记忆由你管理，可随时删除或导出"}</p>
      </section>
    </main>
  );
}
