"use client";
import { API_URL } from "@/lib/api";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X } from "lucide-react";

export interface UploadedFile {
    id: string;
    name: string;
    type: string;
    size: number;
    path: string;
    preview: string;
}

interface FileUploadProps {
    files: UploadedFile[];
    onFilesAdded: (files: UploadedFile[]) => void;
    onFileRemove: (id: string) => void;
}

function formatSize(b: number) {
    if (b < 1024) return `${b}B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)}KB`;
    return `${(b / 1024 / 1024).toFixed(1)}MB`;
}

const EXT_CLASS: Record<string, string> = {
    py: "ext-py", csv: "ext-csv", xlsx: "ext-xlsx",
    json: "ext-json", txt: "ext-txt", ipynb: "ext-ipynb",
};

export default function FileUpload({ files, onFilesAdded, onFileRemove }: FileUploadProps) {
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);

    const onDrop = useCallback(async (accepted: File[]) => {
        if (!accepted.length) return;
        setUploading(true); setProgress(10);
        const fd = new FormData();
        accepted.forEach(f => fd.append("files", f));
        try {
            const interval = setInterval(() => setProgress(p => Math.min(p + 12, 88)), 120);
            const res = await fetch(`${API_URL}/api/upload`, { method: "POST", body: fd });
            clearInterval(interval); setProgress(100);
            const data = await res.json();
            if (data.files) onFilesAdded(data.files);
        } catch { alert("Upload failed — is the backend running?"); }
        finally { setTimeout(() => { setUploading(false); setProgress(0); }, 500); }
    }, [onFilesAdded]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            "text/x-python": [".py"], "application/x-ipynb+json": [".ipynb"],
            "text/csv": [".csv"],
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
            "text/plain": [".txt"], "application/json": [".json"],
        },
        multiple: true,
    });

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {/* Drop zone */}
            <div {...getRootProps()} className={`drop-zone ${isDragActive ? "drag-over" : ""}`}>
                <input {...getInputProps()} />
                <Upload size={20} style={{ margin: "0 auto 8px", display: "block", color: isDragActive ? "var(--accent-2)" : "var(--text-4)" }} />
                <div style={{ fontSize: 13, fontWeight: 500, color: isDragActive ? "var(--accent-2)" : "var(--text-2)", marginBottom: 3 }}>
                    {isDragActive ? "Drop files…" : "Drag files here or click to browse"}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-4)" }}>
                    .py · .ipynb · .csv · .xlsx · .txt · .json — max 10MB
                </div>
            </div>

            {/* Progress */}
            {uploading && (
                <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-3)", marginBottom: 4 }}>
                        <span>Uploading…</span><span>{progress}%</span>
                    </div>
                    <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${progress}%` }} />
                    </div>
                </div>
            )}

            {/* File list */}
            {files.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: ".06em" }}>
                        {files.length} attached
                    </div>
                    {files.map(f => (
                        <div key={f.id} className="file-item">
                            <span className={`file-ext-badge ${EXT_CLASS[f.type] || "ext-txt"}`}>.{f.type}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text)" }}>{f.name}</div>
                                <div style={{ fontSize: 11, color: "var(--text-3)" }}>{formatSize(f.size)}</div>
                            </div>
                            <button onClick={() => onFileRemove(f.id)}
                                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)", display: "flex", padding: 2, borderRadius: 4 }}
                                onMouseOver={e => (e.currentTarget.style.color = "var(--red)")}
                                onMouseOut={e => (e.currentTarget.style.color = "var(--text-3)")}>
                                <X size={13} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
