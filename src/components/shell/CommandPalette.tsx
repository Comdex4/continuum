"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { api } from "@/lib/client/api";

interface Results {
  concepts: { id: string; title: string; course: string; summary: string }[];
  notes: { id: number; title: string; excerpt: string }[];
  documents: { documentId: number; title: string; page: number; text: string }[];
}

const PAGES = [
  { label: "Today", href: "/" },
  { label: "Universe", href: "/universe" },
  { label: "All concepts", href: "/concepts" },
  { label: "Learning paths", href: "/paths" },
  { label: "Practice", href: "/practice" },
  { label: "Review", href: "/review" },
  { label: "Practice exams", href: "/exams" },
  { label: "Notes", href: "/notes" },
  { label: "Library", href: "/library" },
  { label: "Instruments", href: "/instruments" },
  { label: "Settings", href: "/settings" },
];

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Results | null>(null);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    if (q.trim().length < 2) return setRes(null);
    const t = setTimeout(() => api<Results>(`/api/search?q=${encodeURIComponent(q)}`).then(setRes).catch(() => {}), 120);
    return () => clearTimeout(t);
  }, [q]);

  const items = useMemo(() => {
    const out: { group: string; label: string; sub?: string; href: string }[] = [];
    const ql = q.toLowerCase();
    for (const p of PAGES) if (!q || p.label.toLowerCase().includes(ql)) out.push({ group: "Go to", label: p.label, href: p.href });
    for (const c of res?.concepts ?? []) out.push({ group: "Concepts", label: c.title, sub: c.course, href: `/learn/${c.id}` });
    for (const n of res?.notes ?? []) out.push({ group: "Notes", label: n.title, sub: n.excerpt, href: `/notes/${n.id}` });
    for (const d of res?.documents ?? []) out.push({ group: "Library", label: `${d.title} · p. ${d.page}`, sub: d.text, href: `/library/${d.documentId}?page=${d.page}` });
    return out;
  }, [q, res]);

  useEffect(() => setSel(0), [items.length]);

  const go = (href: string) => {
    router.push(href);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/60 pt-[14vh]" onClick={onClose}>
      <div className="fade-up w-[620px] max-w-[92vw] border border-line-2 bg-bg-1 shadow-[0_30px_120px_rgba(0,0,0,.9)]" onClick={(e) => e.stopPropagation()}>
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") (e.preventDefault(), setSel((s) => Math.min(items.length - 1, s + 1)));
            if (e.key === "ArrowUp") (e.preventDefault(), setSel((s) => Math.max(0, s - 1)));
            if (e.key === "Enter" && items[sel]) go(items[sel].href);
            if (e.key === "Escape") onClose();
          }}
          placeholder="Search concepts, notes, documents…"
          className="w-full border-b border-line bg-transparent px-5 py-4 text-base outline-none placeholder:text-fg-4"
        />
        <div className="max-h-[50vh] overflow-y-auto py-2">
          {items.length === 0 && <p className="text-fg-3 px-5 py-4 text-sm">No results.</p>}
          {items.map((it, i) => (
            <div key={`${it.group}-${it.href}-${i}`}>
              {(i === 0 || items[i - 1].group !== it.group) && <p className="label px-5 pt-3 pb-1">{it.group}</p>}
              <button
                onMouseEnter={() => setSel(i)}
                onClick={() => go(it.href)}
                className={clsx("block w-full px-5 py-2 text-left", i === sel && "bg-white/[.05]")}
              >
                <span className="text-sm">{it.label}</span>
                {it.sub && <span className="text-fg-3 mt-0.5 block truncate text-xs">{it.sub}</span>}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
