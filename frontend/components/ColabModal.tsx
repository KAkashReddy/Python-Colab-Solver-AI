"use client";
import { API_URL } from "@/lib/api";
import { X, Download, ExternalLink, NotebookPen } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

export interface NotebookCell {
    type: "code" | "markdown";
    content: string;
}

interface ColabModalProps {
    title: string;
    cells: NotebookCell[];
    onClose: () => void;
}

export default function ColabModal({ title, cells, onClose }: ColabModalProps) {
    const handleDownload = async () => {
        try {
            const res = await fetch(`${API_URL}/api/notebook`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title, cells }),
            });
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.style.display = "none";
            a.href = url;
            a.download = "colab_output.ipynb";
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch { alert("Download failed."); }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="modal-header">
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="logo-icon"><NotebookPen size={13} color="#fff" /></div>
                        <div>
                            <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>Colab Notebook</div>
                            <div style={{ fontSize: 11, color: "var(--text-3)" }}>{title}</div>
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <button className="btn btn-ghost" onClick={() => { handleDownload(); window.open("https://colab.research.google.com/", "_blank"); }}>
                            <ExternalLink size={12} /> Open in Colab
                        </button>
                        <button className="btn btn-primary" onClick={handleDownload}>
                            <Download size={12} /> Download .ipynb
                        </button>
                        <button className="btn-icon" onClick={onClose}><X size={14} /></button>
                    </div>
                </div>

                {/* Cells */}
                <div style={{ padding: "16px 0 20px" }}>
                    {cells.map((cell, i) => (
                        <div key={i} className="nb-cell">
                            {cell.type === "markdown" ? (
                                <div className="nb-md">{cell.content}</div>
                            ) : (
                                <div className="nb-code">
                                    <div style={{ padding: "6px 14px", background: "#0d0d10", borderBottom: "1px solid var(--border-subtle)", display: "flex", alignItems: "center", gap: 8 }}>
                                        <span style={{ fontSize: 10, fontWeight: 600, color: "var(--text-4)", letterSpacing: ".06em", fontFamily: "monospace" }}>
                                            IN [{i + 1}]
                                        </span>
                                    </div>
                                    <SyntaxHighlighter
                                        language="python"
                                        style={vscDarkPlus}
                                        customStyle={{ margin: 0, borderRadius: 0, fontSize: "12.5px", background: "#0d0d10", padding: "12px 16px" }}
                                        showLineNumbers
                                        lineNumberStyle={{ color: "#3f3f46", minWidth: "2.5em" }}
                                    >
                                        {cell.content}
                                    </SyntaxHighlighter>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
