"use client";
import { API_URL } from "@/lib/api";
import { useState } from "react";
import { Copy, Check, Play, Loader2 } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

interface OutputResult {
    stdout: string;
    stderr: string;
    images: { filename: string; data: string }[];
    output_files: { filename: string; url: string }[];
    success: boolean;
}

interface CodeBlockProps {
    code: string;
    language?: string;
    uploadedFiles?: Record<string, string>;
}

export default function CodeBlock({ code, language = "python", uploadedFiles = {} }: CodeBlockProps) {
    const [copied, setCopied] = useState(false);
    const [running, setRunning] = useState(false);
    const [output, setOutput] = useState<OutputResult | null>(null);

    const handleCopy = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleRun = async () => {
        if (language !== "python") return;
        setRunning(true);
        setOutput(null);
        try {
            const res = await fetch(`${API_URL}/api/execute`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code, uploaded_files: uploadedFiles }),
            });
            setOutput(await res.json());
        } catch {
            setOutput({ stdout: "", stderr: "Could not connect to backend.", images: [], output_files: [], success: false });
        } finally {
            setRunning(false);
        }
    };

    return (
        <div className="code-block">
            {/* Header */}
            <div className="code-block-header">
                <span className="code-lang">{language}</span>
                <div className="code-actions">
                    {language === "python" && (
                        <button className="btn-run" onClick={handleRun} disabled={running}>
                            {running
                                ? <><Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} /> Running</>
                                : <><Play size={10} /> Run</>
                            }
                        </button>
                    )}
                    <button className="btn-copy" onClick={handleCopy}>
                        {copied ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy</>}
                    </button>
                </div>
            </div>

            {/* Code */}
            <SyntaxHighlighter
                language={language}
                style={vscDarkPlus}
                showLineNumbers
                customStyle={{
                    margin: 0,
                    borderRadius: 0,
                    fontSize: "12.5px",
                    background: "#0d0d10",
                    padding: "14px 16px",
                    maxHeight: "420px",
                    overflowY: "auto",
                }}
                lineNumberStyle={{ color: "#3f3f46", minWidth: "2.5em" }}
            >
                {code}
            </SyntaxHighlighter>

            {/* Output */}
            {output && (
                <div className="output-block">
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                        <div style={{
                            width: 5, height: 5, borderRadius: "50%",
                            background: output.success ? "var(--green)" : "var(--red)"
                        }} />
                        <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: ".06em" }}>
                            {output.success ? "Output" : "Error"}
                        </span>
                    </div>

                    {output.stdout && <div className="output-stdout">{output.stdout}</div>}
                    {output.stderr && <div className="output-stderr" style={{ marginTop: output.stdout ? 8 : 0 }}>{output.stderr}</div>}

                    {output.images.map((img, i) => (
                        <img key={i} src={img.data} alt={img.filename}
                            style={{ marginTop: 10, borderRadius: "var(--radius)", maxWidth: "100%", border: "1px solid var(--border)" }} />
                    ))}

                    {output.output_files.length > 0 && (
                        <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
                            {output.output_files.map((f, i) => (
                                <a key={i} href={`${API_URL}${f.url}`} download={f.filename} className="btn btn-ghost" style={{ fontSize: 11 }}>
                                    ↓ {f.filename}
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
