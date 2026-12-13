"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { useApp } from "@/components/shell/AppProvider";
import { Highlight } from "./Highlight";

interface Page {
  page: number;
  text: string;
}

export function DocumentReader({
  doc,
  pages,
  concepts,
  initialPage,
  initialQuery,
}: {
  doc: { id: number; title: string; filename: string; pageCount: number; createdAt: string };
  pages: Page[];
  concepts: { id: string; title: string }[];
  initialPage: number;
  initialQuery: string;
}) {
  const { openTutor, openPeek, setFocus, aiAvailable } = useApp();
  const [q, setQ] = useState(initialQuery);
  const [current, setCurrent] = useState(initialPage);
  const refs = useRef<Record<number, HTMLElement | null>>({});

  useEffect(() => {
    setFocus({ documentId: doc.id, conceptId: null });
    return () => setFocus({ documentId: null });
  }, [doc.id, setFocus]);

  useEffect(() => {
    if (initialPage > 1) refs.current[initialPage]?.scrollIntoView({ block: "start" });
  }, [initialPage]);

  // Track the page in view.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setCurrent(Number((vis.target as HTMLElement).dataset.page));
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    Object.values(refs.current).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [pages]);

  const matches = useMemo(() => {
    const terms = q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 2);
    if (!terms.length) return null;
    return pages.filter((p) => terms.some((t) => p.text.toLowerCase().includes(t))).map((p) => p.page);
  }, [q, pages]);

  const go = (n: number) => refs.current[n]?.scrollIntoView({ behavior: "smooth", block: "start" });
  const pathHref = `/paths?goal=${encodeURIComponent(`Understand “${doc.title}”`)}&targets=${concepts.map((c) => c.id).join(",")}`;

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-6 pb-24 lg:grid-cols-[220px_1fr_260px]">
      {/* Page rail */}
      <nav className="sticky top-12 hidden h-[calc(100dvh-3rem)] overflow-y-auto py-10 lg:block" aria-label="Pages">
        <Link href="/library" className="label hover:text-fg-2">
          ← Library
        </Link>
        <input className="field mt-5 w-full" placeholder="Find in document" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find in document" />
        {matches && <p className="mono mt-2 text-[11px] text-fg-4">{matches.length} page{matches.length === 1 ? "" : "s"} match</p>}
        <ol className="mt-4 space-y-px">
          {pages.map((p) => (
            <li key={p.page}>
              <button
                className={clsx(
                  "mono flex w-full items-center justify-between px-2 py-1 text-[11px]",
                  current === p.page ? "bg-white/[0.06] text-fg" : "text-fg-4 hover:text-fg-2",
                  matches && !matches.includes(p.page) && "opacity-30",
                )}
                onClick={() => go(p.page)}
              >
                <span>p. {p.page}</span>
                {matches?.includes(p.page) && <span className="h-1 w-1 rounded-full bg-accent" />}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* Text */}
      <article className="min-w-0 py-12">
        <p className="label">
          {doc.filename} · {doc.pageCount} page{doc.pageCount === 1 ? "" : "s"}
        </p>
        <h1 className="display mt-3 text-5xl leading-[1.05]">{doc.title}</h1>
        <p className="mt-4 text-[12.5px] text-fg-4">Extracted text. Select any passage to have it explained, quizzed or saved to notes.</p>
        <div className="mt-10 space-y-12">
          {pages.map((p) => (
            <section key={p.page} ref={(el) => void (refs.current[p.page] = el)} data-page={p.page} className="scroll-mt-16">
              <div className="mb-4 flex items-center gap-3">
                <span className="mono text-[10.5px] tracking-[0.14em] text-fg-4 uppercase">Page {p.page}</span>
                <span className="h-px flex-1 bg-line" />
              </div>
              <div className="text-[15px] leading-[1.8] whitespace-pre-wrap text-fg-2">{q ? <Highlight text={p.text} query={q} /> : p.text}</div>
            </section>
          ))}
          {pages.length === 0 && <p className="text-fg-3">No text could be extracted from this document.</p>}
        </div>
      </article>

      {/* Actions */}
      <aside className="sticky top-12 hidden h-fit space-y-8 py-12 lg:block">
        <div>
          <p className="label">Ask</p>
          {aiAvailable ? (
            <>
              <p className="mt-2 text-[12.5px] leading-relaxed text-fg-3">The tutor answers from this document’s passages and cites pages. If the document doesn’t say, it says so.</p>
              <button className="btn btn-primary mt-3 w-full justify-center" onClick={() => openTutor({ documentId: doc.id, mode: "research" })}>
                Ask about this document
              </button>
              <button className="btn mt-2 w-full justify-center" onClick={() => openTutor({ documentId: doc.id, mode: "explain", message: `Summarise page ${current} and explain its key idea.` })}>
                Explain page {current}
              </button>
            </>
          ) : (
            <p className="mt-2 text-[12.5px] leading-relaxed text-fg-4">
              Connect an AI model in{" "}
              <Link href="/settings" className="link">
                Settings
              </Link>{" "}
              to ask questions with page-cited answers. Search and reading work without it.
            </p>
          )}
        </div>
        <div>
          <p className="label">Concepts mentioned · {concepts.length}</p>
          {concepts.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-fg-4">None of the catalogue’s concepts were detected.</p>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap gap-1">
                {concepts.map((c) => (
                  <button key={c.id} className="chip normal-case tracking-normal" onClick={() => openPeek(c.id)}>
                    {c.title}
                  </button>
                ))}
              </div>
              <Link href={pathHref} className="link mt-4 inline-block text-[12px]">
                Build a path to understand this →
              </Link>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
