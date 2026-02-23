"use client";
import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CodeBlock from "./CodeBlock";

interface MarkdownRendererProps {
    content: string;
    uploadedFiles?: Record<string, string>;
}

export default function MarkdownRenderer({ content, uploadedFiles = {} }: MarkdownRendererProps) {
    return (
        <div className="prose">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    code({ className, children, ...props }) {
                        const inline = !className;
                        const match = /language-(\w+)/.exec(className || "");
                        const lang = match ? match[1] : "text";
                        if (inline) {
                            return <code {...props}>{children}</code>;
                        }
                        return (
                            <CodeBlock
                                code={String(children).replace(/\n$/, "")}
                                language={lang}
                                uploadedFiles={uploadedFiles}
                            />
                        );
                    },
                    pre({ children }: { children?: React.ReactNode }) {
                        return <>{children}</>;
                    },
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}
