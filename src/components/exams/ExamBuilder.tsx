"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { api, ApiError } from "@/lib/client/api";
import { PageHeader } from "@/components/ui";

interface C {
  id: string;
  title: string;
  course: string;
  started: boolean;
}

interface Past {
  id: number;
  title: string;
  items: number;
  score: number | null;
  startedAt: string;
  submittedAt: string | null;
  /** Timed out before it was submitted. */
  expired?: boolean;
}

const COUNTS = [5, 8, 12];
const TIMES = [{ v: 15, l: "15 min" }, { v: 30, l: "30 min" }, { v: 45, l: "45 min" }, { v: 0, l: "Untimed" }];

export function ExamBuilder({ concepts, past }: { concepts: C[]; past: Past[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>(() => {
    const s = concepts.filter((c) => c.started).map((c) => c.id);
    return s.length ? s : [];
  });
  const [count, setCount] = useState(8);
  const [minutes, setMinutes] = useState(30);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ exam: { id: number } }>("/api/exams", { method: "POST", body: { conceptIds: picked, count, minutes } });
      router.push(`/exams/${r.exam.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <PageHeader
        eyebrow="Practice exams"
        title="Test yourself under exam conditions"
        lede="Interleaved problems across the concepts you choose, weighted toward harder and transfer items. No hints and no feedback until you submit; then every answer is marked exactly, with worked solutions and what to revisit."
      />
      <div className="mt-10 grid gap-px border border-line bg-line lg:grid-cols-[1fr_300px]">
        <section className="bg-bg p-6">
          <div className="flex items-baseline justify-between">
            <p className="label">Concepts · {picked.length} selected</p>
            <div className="flex gap-3">
              <button className="link text-[12px]" onClick={() => setPicked(concepts.filter((c) => c.started).map((c) => c.id))}>
                Started
              </button>
              <button className="link text-[12px]" onClick={() => setPicked(concepts.map((c) => c.id))}>
                All
              </button>
              <button className="link text-[12px]" onClick={() => setPicked([])}>
                None
              </button>
            </div>
          </div>
          <ul className="mt-4 grid gap-px border border-line bg-line sm:grid-cols-2">
            {concepts.map((c) => (
              <li key={c.id} className="bg-bg">
                <label className={clsx("flex cursor-pointer items-center gap-3 px-4 py-3", picked.includes(c.id) && "bg-white/[0.03]")}>
                  <input type="checkbox" className="accent-white" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] text-fg-2">{c.title}</span>
                    <span className="block text-[11.5px] text-fg-4">{c.course}</span>
                  </span>
                  {!c.started && <span className="mono text-[10px] text-fg-4">not started</span>}
                </label>
              </li>
            ))}
          </ul>
        </section>
        <aside className="flex flex-col gap-6 bg-bg p-6">
          <div>
            <p className="label">Questions</p>
            <div className="mt-3 flex border border-line-2">
              {COUNTS.map((n) => (
                <button key={n} className={clsx("mono flex-1 py-1.5 text-[12px]", count === n ? "bg-fg text-bg" : "text-fg-3 hover:text-fg")} onClick={() => setCount(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Time limit</p>
            <div className="mt-3 grid grid-cols-2 gap-px border border-line-2 bg-line-2">
              {TIMES.map((t) => (
                <button key={t.v} className={clsx("mono py-1.5 text-[12px]", minutes === t.v ? "bg-fg text-bg" : "bg-bg text-fg-3 hover:text-fg")} onClick={() => setMinutes(t.v)}>
                  {t.l}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[12.5px] leading-relaxed text-fg-4">Exam answers count as strong evidence of mastery, because they’re unassisted and mixed.</p>
          {error && <p className="text-[12.5px] text-bad">{error}</p>}
          <button className="btn btn-primary mt-auto justify-center" disabled={!picked.length || busy} onClick={start}>
            {busy ? "Preparing…" : "Start exam"}
          </button>
        </aside>
      </div>

      {past.length > 0 && (
        <section className="mt-14">
          <p className="label">Previous exams</p>
          <ul className="mt-4 border-t border-line">
            {past.map((e) => (
              <li key={e.id} className="border-b border-line">
                <Link href={`/exams/${e.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-6 py-3.5 md:grid-cols-[1fr_120px_90px]">
                  <span className="text-[14px] text-fg-2 group-hover:text-fg">{e.title}</span>
                  <span className="mono hidden text-[11px] text-fg-4 md:block">
                    {new Date(e.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {e.items} q
                  </span>
                  <span className={clsx("mono text-right text-[12px]", e.score == null ? "text-fg-4" : e.score >= 0.7 ? "text-good" : e.score >= 0.5 ? "text-fg-2" : "text-bad")}>
                    {e.submittedAt ? `${Math.round((e.score ?? 0) * 100)}%` : e.expired ? "time ran out" : "in progress"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
