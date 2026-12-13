"use client";

import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import clsx from "clsx";
import { linkConcepts, noteToMarkdown } from "@/lib/notes/parse";
import { useApp } from "./shell/AppProvider";

/**
 * Markdown + LaTeX renderer. [[concept-id]] links open the concept peek
 * panel (infinite depth: any concept mentioned is one click from its own page).
 */
function MarkdownImpl({ children, className, note = false, small = false }: { children: string; className?: string; note?: boolean; small?: boolean }) {
  const { openPeek } = useApp();
  const source = note ? noteToMarkdown(children) : linkConcepts(children);
  return (
    <div className={clsx("prose-c", small && "prose-sm", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkGfm]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore" }]]}
        components={{
          a({ href, children: kids }) {
            if (href?.startsWith("#concept:")) {
              const id = href.slice(9);
              return (
                <a
                  href={`/learn/${id}`}
                  className="concept-link"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey) return;
                    e.preventDefault();
                    openPeek(id);
                  }}
                >
                  {kids}
                </a>
              );
            }
            if (href?.startsWith("#note:")) {
              return <a href={`/notes?title=${href.slice(6)}`}>{kids}</a>;
            }
            return (
              <a href={href} target="_blank" rel="noreferrer noopener">
                {kids}
              </a>
            );
          },
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}

export const Markdown = memo(MarkdownImpl);
