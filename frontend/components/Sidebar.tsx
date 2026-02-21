"use client";
import { MessageSquarePlus, Bot, Trash2, Hash } from "lucide-react";

export interface ChatSession {
    id: string;
    title: string;
    timestamp: Date;
}

interface SidebarProps {
    sessions: ChatSession[];
    activeId: string;
    onSelect: (id: string) => void;
    onNew: () => void;
    onDelete: (id: string) => void;
}

export default function Sidebar({ sessions, activeId, onSelect, onNew, onDelete }: SidebarProps) {
    return (
        <aside className="sidebar">
            {/* Logo */}
            <div style={{ padding: "8px 8px 12px", display: "flex", alignItems: "center", gap: 10 }}>
                <div className="logo-icon">
                    <Bot size={14} color="#fff" />
                </div>
                <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", lineHeight: 1.2 }}>
                        Colab Solver
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-3)", lineHeight: 1.2 }}>AI Assistant</div>
                </div>
            </div>

            <div className="divider" />

            {/* New Chat */}
            <button className="btn-new-chat" onClick={onNew} style={{ marginTop: 8 }}>
                <MessageSquarePlus size={14} />
                New chat
            </button>

            {/* History */}
            {sessions.length > 0 && (
                <>
                    <div className="sidebar-section-label" style={{ marginTop: 8 }}>Recent</div>
                    <div style={{ overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 1 }}>
                        {sessions.map((s) => (
                            <div
                                key={s.id}
                                className={`sidebar-item ${s.id === activeId ? "active" : ""}`}
                                onClick={() => onSelect(s.id)}
                            >
                                <Hash size={13} style={{ flexShrink: 0, color: "var(--text-4)" }} />
                                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>
                                    {s.title}
                                </span>
                                <button
                                    className="del-btn"
                                    onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {sessions.length === 0 && (
                <div style={{ flex: 1 }} />
            )}

            {/* Footer */}
            <div className="divider" />
            <div style={{ padding: "8px 8px 4px", fontSize: 11, color: "var(--text-4)" }}>
                Powered by GPT-4o
            </div>
        </aside>
    );
}
