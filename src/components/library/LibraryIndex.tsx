"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import clsx from "clsx";
import { api, ApiError } from "@/lib/client/api";
import { PageHeader } from "@/components/ui";
import { useApp } from "@/components/shell/AppProvider";
import { Highlight } from "./Highlight";

interface Doc {
  id: number;
  title: string;
  filename: string;
  mime: string;
  size: number;
  pageCount: number;
  createdAt: string;
  concepts: { id: string; title: string }[];
}

interface Hit {
  documentId: number;
  title: string;
  page: number;
  text: string;
  score: number;
}

const ACCEPT = ".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown";

export function LibraryIndex({ docs, ai }: { docs: Doc[]; ai: boolean }) {
  const router = useRouter();
  const { openPeek, openTutor } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [searching, setSearching] = useState(false);

  const upload = async (files: FileList | File[]) => {
    setError(null);
    for (const f of Array.from(files)) {
      setUploading(f.name);
      const form = new FormData();
      form.append("file", f);
      try {
        const res = await fetch("/api/documents", { method: "POST", body: form });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? `Upload failed (${res.status})`);
      } catch (e) {
        setError(`${f.name}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    setUploading(null);
    router.refresh();
  };

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!q.trim()) {
      setHits(null);
      return;
    }
    setSearching(true);
    try {
      setHits(await api<Hit[]>(`/api/documents/search?q=${encodeURIComponent(q)}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : String(err));
    } finally {
      setSearching(false);
    }
  };

  const remove = async (d: Doc) => {
    if (!confirm(`Remove “${d.title}” from your library?`)) return;
    await api(`/api/documents/${d.id}`, { method: "DELETE" });
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <PageHeader
        eyebrow="Library"
        title="Your sources, searchable"
        lede="Upload papers, textbook chapters or lecture notes. Text is indexed by page so search results and tutor answers cite exactly where they came from. Concepts mentioned are linked to the universe."
      />

      <div className="mt-10 grid gap-px border border-line bg-line lg:grid-cols-[1fr_1fr]">
        <div
          className={clsx("flex flex-col justify-center bg-bg p-8 transition-colors", drag && "bg-bg-2")}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
          }}
        >
          <p className="label">Add a document</p>
          <p className="mt-3 text-[14px] leading-relaxed text-fg-2">Drop a PDF, Markdown or text file here. Up to 25 MB. Scanned PDFs without a text layer aren’t supported yet (no OCR).</p>
          <div className="mt-5 flex items-center gap-3">
            <button className="btn btn-primary" onClick={() => input.current?.click()} disabled={!!uploading}>
              {uploading ? `Indexing ${uploading}…` : "Choose files"}
            </button>
            <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
            <span className="mono text-[11px] text-fg-4">Files stay on this server.</span>
          </div>
        </div>
        <form className="bg-bg p-8" onSubmit={search}>
          <label className="label" htmlFor="lib-q">
            Search every document
          </label>
          <div className="mt-3 flex gap-2">
            <input id="lib-q" className="field flex-1" placeholder="e.g. boundary layer separation" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn" disabled={searching || !docs.length}>
              {searching ? "…" : "Search"}
            </button>
          </div>
          <p className="mt-3 text-[12.5px] leading-relaxed text-fg-4">
            Lexical ranking (BM25) over page-sized passages: exact terms matter. {ai ? "For questions, ask the tutor: it answers from these passages with page citations." : "Connect an AI model to ask questions with cited answers."}
          </p>
        </form>
      </div>
      {error && <p className="mt-4 border-l border-bad pl-3 text-[13px] text-bad">{error}</p>}

      {hits && (
        <section className="mt-10">
          <div className="flex items-baseline justify-between">
            <p className="label">
              {hits.length} passage{hits.length === 1 ? "" : "s"} for “{q}”
            </p>
            {ai && hits.length > 0 && (
              <button className="link text-[12px]" onClick={() => openTutor({ mode: "research", message: q, documentId: hits[0].documentId })}>
                Ask the tutor instead →
              </button>
            )}
          </div>
          <ul className="mt-4 border-t border-line">
            {hits.map((h, i) => (
              <li key={i} className="border-b border-line">
                <Link href={`/library/${h.documentId}?page=${h.page}&q=${encodeURIComponent(q)}`} className="group block py-4">
                  <p className="mono text-[11px] text-fg-4">
                    {h.title} · p. {h.page}
                  </p>
                  <p className="mt-1.5 line-clamp-3 text-[13.5px] leading-relaxed text-fg-2 group-hover:text-fg">
                    <Highlight text={snippet(h.text, q)} query={q} />
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-14">
        <p className="label">Documents · {docs.length}</p>
        {docs.length === 0 ? (
          <p className="mt-4 text-[13.5px] text-fg-3">Nothing uploaded yet.</p>
        ) : (
          <ul className="mt-4 border-t border-line">
            {docs.map((d) => (
              <li key={d.id} className="grid gap-x-6 border-b border-line py-4 md:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <Link href={`/library/${d.id}`} className="text-[15px] text-fg-2 hover:text-fg">
                    {d.title}
                  </Link>
                  <p className="mono mt-1 text-[11px] text-fg-4">
                    {d.filename} · {d.pageCount} page{d.pageCount === 1 ? "" : "s"} · {formatSize(d.size)} · {new Date(d.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                  {d.concepts.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {d.concepts.slice(0, 8).map((c) => (
                        <button key={c.id} className="chip normal-case tracking-normal" onClick={() => openPeek(c.id)}>
                          {c.title}
                        </button>
                      ))}
                      {d.concepts.length > 8 && <span className="chip">+{d.concepts.length - 8}</span>}
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-start gap-1.5 md:mt-0">
                  <Link href={`/library/${d.id}`} className="btn btn-sm">
                    Read
                  </Link>
                  {ai && (
                    <button className="btn btn-sm" onClick={() => openTutor({ documentId: d.id, mode: "research" })}>
                      Ask
                    </button>
                  )}
                  <button className="btn btn-sm btn-ghost" onClick={() => remove(d)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function formatSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** A window of the passage around the first query term. */
export function snippet(text: string, q: string, width = 320) {
  const terms = q.toLowerCase().split(/\W+/).filter((t) => t.length > 2);
  const lower = text.toLowerCase();
  const at = terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? 0;
  const start = Math.max(0, at - width / 3);
  return (start > 0 ? "…" : "") + text.slice(start, start + width).replace(/\s+/g, " ") + (start + width < text.length ? "…" : "");
}
