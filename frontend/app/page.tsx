"use client";
import { API_URL } from "@/lib/api";
import { useState, useRef, useEffect, useCallback } from "react";
import {
  Send, Paperclip, X, NotebookPen, Bot,
  Sparkles, BarChart2, Code2, Bug, Zap,
  MessageSquarePlus, Hash, Trash2
} from "lucide-react";
import FileUpload, { UploadedFile } from "@/components/FileUpload";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import ColabModal, { NotebookCell } from "@/components/ColabModal";
import ThemeToggle from "@/components/ThemeToggle";
import { ChatSession } from "@/components/Sidebar";

/* ─── Types ─── */
interface Message { id: string; role: "user" | "assistant"; content: string; }

/* ─── Utils ─── */
const uid = () => Math.random().toString(36).slice(2, 10);

function extractCells(messages: Message[]): NotebookCell[] {
  const cells: NotebookCell[] = [];
  for (const msg of messages) {
    if (msg.role === "user") {
      cells.push({ type: "markdown", content: `**User:** ${msg.content}` });
    } else {
      const re = /```(\w+)?\n([\s\S]*?)```/g;
      let last = 0, m: RegExpExecArray | null;
      while ((m = re.exec(msg.content)) !== null) {
        const before = msg.content.slice(last, m.index).trim();
        if (before) cells.push({ type: "markdown", content: before });
        cells.push({ type: "code", content: m[2].trim() });
        last = m.index + m[0].length;
      }
      const rest = msg.content.slice(last).trim();
      if (rest) cells.push({ type: "markdown", content: rest });
    }
  }
  return cells;
}

const SUGGESTIONS = [
  { emoji: "📊", label: "Analyze my dataset", prompt: "Analyze my dataset and create visualizations" },
  { emoji: "💻", label: "Write a script", prompt: "Write a Python script to process CSV files" },
  { emoji: "🐛", label: "Debug code", prompt: "Debug this Python error and suggest a fix" },
  { emoji: "⚡", label: "Optimize code", prompt: "Optimize my Python code for better performance" },
];

/* ════════════════════════════════════════════════ */
export default function Home() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [showFiles, setShowFiles] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showColab, setShowColab] = useState(false);
  const [colabTitle, setColabTitle] = useState("Python Colab Solver");

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const newChat = useCallback(() => {
    const s: ChatSession = { id: uid(), title: "New chat", timestamp: new Date() };
    setSessions(p => [s, ...p]);
    setActiveId(s.id); setMessages([]); setFiles([]); setShowFiles(false);
  }, []);

  /* Load sessions */
  useEffect(() => {
    try {
      const s = localStorage.getItem("sessions");
      if (s) {
        const raw = JSON.parse(s) as ChatSession[];
        const arr = raw.map((x) => ({ ...x, timestamp: new Date(x.timestamp) }));
        setSessions(arr);
        if (arr.length) { setActiveId(arr[0].id); }
        else newChat();
      } else newChat();
    } catch { newChat(); }
  }, [newChat]);

  useEffect(() => {
    if (sessions.length) localStorage.setItem("sessions", JSON.stringify(sessions));
  }, [sessions]);

  const delSession = (id: string) => {
    setSessions(p => p.filter(s => s.id !== id));
    if (id === activeId) {
      const rest = sessions.filter(s => s.id !== id);
      if (rest.length) setActiveId(rest[0].id); else newChat();
    }
  };

  const setTitle = (id: string, t: string) =>
    setSessions(p => p.map(s => s.id === id ? { ...s, title: t.slice(0, 50) } : s));

  /* File handlers */
  const addFiles = (f: UploadedFile[]) => setFiles(p => [...p, ...f]);
  const rmFile = async (id: string) => {
    try { await fetch(`${API_URL}/api/files/${id}`, { method: "DELETE" }); } catch { }
    setFiles(p => p.filter(f => f.id !== id));
  };

  /* Send */
  const send = useCallback(async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || isTyping) return;

    setInput(""); setIsTyping(true);
    if (inputRef.current) { inputRef.current.style.height = "auto"; }

    const userMsg: Message = { id: uid(), role: "user", content: text };
    setMessages(p => [...p, userMsg]);

    if (messages.length === 0) { setTitle(activeId, text); setColabTitle(text.slice(0, 55)); }

    const history = messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", content: m.content }));
    const ctx = files.map(f => ({ id: f.id, name: f.name, type: f.type, size: f.size, preview: f.preview }));
    const aiMsg: Message = { id: uid(), role: "assistant", content: "" };
    setMessages(p => [...p, aiMsg]);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, files: ctx }),
      });
      if (!res.body) throw new Error("No response body");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const line of dec.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          const p = line.slice(6);
          if (p === "[DONE]") break;
          try {
            const { text: t } = JSON.parse(p);
            if (t) setMessages(prev => prev.map(m => m.id === aiMsg.id ? { ...m, content: m.content + t } : m));
          } catch { }
        }
      }
    } catch (e) {
      setMessages(p =>
        p.map(m => m.id === aiMsg.id
          ? { ...m, content: `**Error:** ${String(e)}\n\nMake sure the backend is running at ${API_URL}` }
          : m)
      );
    } finally { setIsTyping(false); }
  }, [input, isTyping, messages, activeId, files]);

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };
  const autoResize = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  };

  const fileMap = files.reduce((a, f) => ({ ...a, [f.name]: f.path }), {} as Record<string, string>);
  const canSend = !!input.trim() && !isTyping;
  const hasConvo = messages.length > 0;

  /* ══════════════════════════════════════════════ */
  /* WELCOME VIEW (no messages yet)               */
  /* ══════════════════════════════════════════════ */
  if (!hasConvo) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
        {/* Top-right controls */}
        <div style={{ position: "fixed", top: 16, right: 16, zIndex: 10, display: "flex", gap: 8 }}>
          {sessions.length > 0 && (
            <button className="btn-icon" onClick={() => setShowSidebar(p => !p)} title="Chat history">
              <Hash size={14} />
            </button>
          )}
          <ThemeToggle />
        </div>

        {/* Centered content */}
        <div style={{
          flex: 1, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          padding: "40px 24px 120px",
          maxWidth: 680, margin: "0 auto", width: "100%",
        }}>
          {/* Badge */}
          <div className="welcome-pill" style={{ marginBottom: 20 }}>
            <Sparkles size={11} /> Python Colab Solver AI
          </div>

          {/* Heading */}
          <h1 style={{
            fontSize: 40, fontWeight: 800, textAlign: "center",
            letterSpacing: "-0.03em", lineHeight: 1.15, color: "var(--text)",
            marginBottom: 14,
          }}>
            Your AI Python Expert
          </h1>

          {/* Subtext */}
          <p style={{ fontSize: 15, color: "var(--text-2)", textAlign: "center", lineHeight: 1.65, marginBottom: 36, maxWidth: 440 }}>
            Upload files, ask questions, execute code — get production-ready Python solutions instantly.
          </p>

          {/* Suggestion grid */}
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 8px",
            marginBottom: 40, width: "100%", maxWidth: 480,
          }}>
            {SUGGESTIONS.map(s => (
              <button key={s.label} className="sugg-btn" onClick={() => send(s.prompt)}>
                <span className="sugg-emoji">{s.emoji}</span>
                {s.label}
              </button>
            ))}
          </div>

          {/* Big pill input */}
          <div className="big-input-wrap" style={{ width: "100%", maxWidth: 560 }}>
            <button
              className={`btn-icon ${showFiles ? "on" : ""}`}
              style={{ width: 28, height: 28, border: "none", background: "transparent", flexShrink: 0 }}
              onClick={() => setShowFiles(p => !p)}
              title="Attach files"
            >
              <Paperclip size={15} />
            </button>

            <textarea
              ref={inputRef}
              className="big-input-textarea"
              placeholder="Ask anything about Python..."
              value={input}
              onChange={e => { setInput(e.target.value); autoResize(e.target); }}
              onKeyDown={onKey}
              rows={1}
            />

            <button className="btn-send" onClick={() => send()} disabled={!canSend}>
              Send
            </button>
          </div>

          {/* File panel below input */}
          {showFiles && (
            <div className="file-panel animate-in" style={{ marginTop: 10, width: "100%", maxWidth: 560 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Attach files</span>
                <button className="btn-icon" style={{ width: 26, height: 26 }} onClick={() => setShowFiles(false)}>
                  <X size={13} />
                </button>
              </div>
              <FileUpload files={files} onFilesAdded={addFiles} onFileRemove={rmFile} />
            </div>
          )}

          {/* Chips for attached files */}
          {files.length > 0 && !showFiles && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8, justifyContent: "center" }}>
              {files.map(f => (
                <span key={f.id} className="chip">
                  <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--accent)", fontWeight: 700 }}>.{f.type}</span>
                  {f.name}
                  <button className="chip-rm" onClick={() => rmFile(f.id)}><X size={10} /></button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Slide-over sidebar for history */}
        {showSidebar && (
          <div style={{ position: "fixed", inset: 0, zIndex: 50 }} onClick={() => setShowSidebar(false)}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 260, background: "var(--bg-card)", borderRight: "1px solid var(--border)", padding: "10px 8px", overflow: "auto" }}
              onClick={e => e.stopPropagation()}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 12px" }}>
                <span style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>Chats</span>
                <button className="btn-icon" style={{ width: 26, height: 26 }} onClick={() => setShowSidebar(false)}><X size={13} /></button>
              </div>
              <button className="btn-new-chat" onClick={() => { newChat(); setShowSidebar(false); }}>
                <MessageSquarePlus size={13} /> New chat
              </button>
              {sessions.map(s => (
                <div key={s.id} className={`sidebar-item ${s.id === activeId ? "active" : ""}`}
                  onClick={() => { setActiveId(s.id); setMessages([]); setShowSidebar(false); }}>
                  <Hash size={12} style={{ flexShrink: 0, color: "var(--text-4)" }} />
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>{s.title}</span>
                  <button className="sidebar-del" onClick={e => { e.stopPropagation(); delSession(s.id); }}>
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ══════════════════════════════════════════════ */
  /* CHAT VIEW (has messages)                     */
  /* ══════════════════════════════════════════════ */
  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "var(--bg)" }}>
      {/* Sidebar */}
      <aside className="sidebar">
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon"><Bot size={13} color="#fff" /></div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", lineHeight: 1.2 }}>Colab Solver</div>
            <div style={{ fontSize: 11, color: "var(--text-3)", lineHeight: 1.2 }}>AI · GPT-4o</div>
          </div>
        </div>
        <div className="divider" />
        <button className="btn-new-chat" style={{ marginTop: 8 }} onClick={newChat}>
          <MessageSquarePlus size={13} /> New chat
        </button>
        {sessions.length > 0 && (
          <>
            <div className="sidebar-section" style={{ marginTop: 8 }}>Recent</div>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 1 }}>
              {sessions.map(s => (
                <div key={s.id}
                  className={`sidebar-item ${s.id === activeId ? "active" : ""}`}
                  onClick={() => { setActiveId(s.id); setMessages([]); }}>
                  <Hash size={12} style={{ flexShrink: 0, color: "var(--text-4)" }} />
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>{s.title}</span>
                  <button className="sidebar-del" onClick={e => { e.stopPropagation(); delSession(s.id); }}><Trash2 size={12} /></button>
                </div>
              ))}
            </div>
          </>
        )}
        {sessions.length === 0 && <div style={{ flex: 1 }} />}
        <div className="divider" />
        <div style={{ padding: "8px 8px 2px", fontSize: 11, color: "var(--text-4)" }}>Powered by GPT-4o</div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-name">
            <div className="sidebar-logo-icon" style={{ width: 26, height: 26 }}><Bot size={12} color="#fff" /></div>
            Python Colab Solver AI
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="btn-ghost" onClick={() => setShowColab(true)}>
              <NotebookPen size={13} /> Colab Mode
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 0" }}>
          <div style={{ maxWidth: 740, margin: "0 auto", padding: "0 24px", display: "flex", flexDirection: "column", gap: 20 }}>
            {messages.map(msg => (
              <div key={msg.id} className="animate-in"
                style={{ display: "flex", gap: 10, flexDirection: msg.role === "user" ? "row-reverse" : "row" }}>
                {msg.role === "assistant" && (
                  <div className="ai-avatar"><Bot size={12} color="#fff" /></div>
                )}
                {msg.role === "user" ? (
                  <div className="msg-user">{msg.content}</div>
                ) : (
                  <div className="msg-ai">
                    {msg.content
                      ? <MarkdownRenderer content={msg.content} uploadedFiles={fileMap} />
                      : <div style={{ display: "flex", gap: 5, padding: "4px 0" }}>
                        <span className="dot" /><span className="dot" /><span className="dot" />
                      </div>
                    }
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Input zone */}
        <div style={{ padding: "0 24px 20px", maxWidth: 740, margin: "0 auto", width: "100%" }}>
          {/* Chips */}
          {files.length > 0 && !showFiles && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
              {files.map(f => (
                <span key={f.id} className="chip">
                  <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--accent)", fontWeight: 700 }}>.{f.type}</span>
                  {f.name}
                  <button className="chip-rm" onClick={() => rmFile(f.id)}><X size={10} /></button>
                </span>
              ))}
            </div>
          )}

          {/* File panel */}
          {showFiles && (
            <div className="file-panel animate-in" style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Attach files</span>
                <button className="btn-icon" style={{ width: 26, height: 26 }} onClick={() => setShowFiles(false)}><X size={13} /></button>
              </div>
              <FileUpload files={files} onFilesAdded={addFiles} onFileRemove={rmFile} />
            </div>
          )}

          {/* Chat input */}
          <div className="chat-input-wrap">
            <button
              className={`btn-icon ${showFiles ? "on" : ""}`}
              style={{ width: 30, height: 30, flexShrink: 0 }}
              onClick={() => setShowFiles(p => !p)}
              title="Attach files"
            >
              <Paperclip size={14} />
            </button>
            <textarea
              ref={inputRef}
              className="chat-input-textarea"
              placeholder="Ask anything about Python…"
              value={input}
              onChange={e => { setInput(e.target.value); autoResize(e.target); }}
              onKeyDown={onKey}
              rows={1}
            />
            <button
              className={`chat-send-btn ${canSend ? "on" : "off"}`}
              onClick={() => send()}
              disabled={!canSend}
            >
              <Send size={14} />
            </button>
          </div>
          <div style={{ textAlign: "center", fontSize: 11, color: "var(--text-4)", marginTop: 7 }}>
            Enter · Shift+Enter for newline
          </div>
        </div>
      </div>

      {/* Colab modal */}
      {showColab && (
        <ColabModal title={colabTitle} cells={extractCells(messages)} onClose={() => setShowColab(false)} />
      )}
    </div>
  );
}
