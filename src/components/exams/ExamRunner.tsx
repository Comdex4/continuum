"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { api, ApiError } from "@/lib/client/api";
import type { ProblemPayload } from "@/lib/practice/payload";
import type { LearnerResponse } from "@/lib/practice/verify";
import { ERROR_LABELS } from "@/content/types";
import { Markdown } from "@/components/Markdown";
import { Tex } from "@/components/Tex";
import { useApp } from "@/components/shell/AppProvider";

interface Exam {
  id: number;
  title: string;
  config: { minutes: number; conceptIds: string[]; count: number };
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  results: Summary | null;
}

interface Result {
  conceptId: string;
  correct: boolean;
  score: number;
  message: string;
  errorType: string | null;
  solution: string[];
}

interface Summary {
  results: Result[];
  byConcept: Record<string, { total: number; score: number }>;
  errors: Record<string, number>;
  remediation: { conceptId: string; title: string }[];
  elapsedMs: number | null;
}

type Answer = { text?: string; index?: number };

export function ExamRunner({ id }: { id: number }) {
  const { refresh } = useApp();
  const [exam, setExam] = useState<Exam | null>(null);
  const [problems, setProblems] = useState<ProblemPayload[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [i, setI] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [summary, setSummary] = useState<(Summary & { score: number }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const key = `continuum.exam.${id}`;
  const submitted = useRef(false);

  useEffect(() => {
    api<{ exam: Exam; problems: ProblemPayload[] }>(`/api/exams/${id}`)
      .then((r) => {
        setExam(r.exam);
        setProblems(r.problems);
        if (r.exam.submittedAt && r.exam.results) setSummary({ ...r.exam.results, score: r.exam.score ?? 0 });
        const saved = typeof window !== "undefined" ? sessionStorage.getItem(key) : null;
        const restored: Answer[] = saved ? JSON.parse(saved) : r.problems.map(() => ({}));
        setAnswers(restored);
        // A timed exam whose clock ran out while nobody was answering it: say so,
        // rather than marking a blank paper.
        const expired = !r.exam.submittedAt && r.exam.config.minutes > 0 && Date.now() >= new Date(r.exam.startedAt).getTime() + r.exam.config.minutes * 60_000;
        if (expired && !restored.some((x) => x.index != null || !!x.text?.trim())) setStale(true);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : String(e)));
  }, [id, key]);

  useEffect(() => {
    if (answers.length && !summary) sessionStorage.setItem(key, JSON.stringify(answers));
  }, [answers, key, summary]);

  const deadline = exam && exam.config.minutes > 0 ? new Date(exam.startedAt).getTime() + exam.config.minutes * 60_000 : null;

  const submit = useCallback(async () => {
    if (!exam || submitted.current) return;
    submitted.current = true;
    setBusy(true);
    const responses: (LearnerResponse | null)[] = problems.map((p, k) => {
      const a = answers[k] ?? {};
      if (p.answerType === "choice") return a.index == null ? null : { type: "choice", index: a.index };
      if (!a.text?.trim()) return null;
      return p.answerType === "expression" ? { type: "expression", text: a.text } : { type: "numeric", text: a.text };
    });
    try {
      const r = await api<Summary & { score: number }>(`/api/exams/${id}`, { method: "POST", body: { responses, elapsedMs: Date.now() - new Date(exam.startedAt).getTime() } });
      setSummary(r);
      sessionStorage.removeItem(key);
      refresh();
      window.scrollTo({ top: 0 });
    } catch (e) {
      submitted.current = false;
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [exam, problems, answers, id, key, refresh]);

  useEffect(() => {
    if (!deadline || summary) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline, summary]);

  useEffect(() => {
    if (deadline && !summary && !stale && now >= deadline) submit();
  }, [now, deadline, summary, stale, submit]);

  if (error && !exam) return <div className="mx-auto max-w-3xl px-6 py-20 text-bad">{error}</div>;
  if (!exam) return <div className="mx-auto mt-20 h-64 max-w-4xl animate-pulse border border-line bg-bg-1" />;

  if (summary) return <Results exam={exam} problems={problems} summary={summary} answers={answers} />;
  if (stale) return <Expired exam={exam} />;

  const p = problems[i];
  const a = answers[i] ?? {};
  const answered = answers.filter((x, k) => (problems[k]?.answerType === "choice" ? x.index != null : !!x.text?.trim())).length;
  const left = deadline ? Math.max(0, deadline - now) : null;
  const set = (patch: Answer) => setAnswers((xs) => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  return (
    <div className="mx-auto max-w-4xl px-6 pt-12 pb-24">
      <div className="flex flex-wrap items-end gap-6 border-b border-line pb-6">
        <div className="min-w-0 flex-1">
          <p className="label">
            <Link href="/exams" className="hover:text-fg-2">
              Practice exam
            </Link>{" "}
            · {problems.length} questions
          </p>
          <h1 className="display mt-3 text-4xl leading-tight">{exam.title}</h1>
        </div>
        <div className="text-right">
          <p className="label">{left == null ? "Untimed" : "Time left"}</p>
          <p className={clsx("mono mt-1 text-3xl tabular-nums", left != null && left < 60_000 ? "text-bad" : left != null && left < 5 * 60_000 ? "text-accent" : "text-fg")}>
            {left == null ? "—" : `${Math.floor(left / 60_000)}:${String(Math.floor((left % 60_000) / 1000)).padStart(2, "0")}`}
          </p>
        </div>
      </div>

      <nav className="mt-5 flex flex-wrap gap-1.5" aria-label="Questions">
        {problems.map((q, k) => {
          const done = q.answerType === "choice" ? answers[k]?.index != null : !!answers[k]?.text?.trim();
          return (
            <button
              key={k}
              onClick={() => setI(k)}
              className={clsx("mono h-8 w-8 border text-[11px]", k === i ? "border-fg text-fg" : done ? "border-line-3 bg-white/[0.06] text-fg-2" : "border-line-2 text-fg-4 hover:text-fg-2")}
              aria-current={k === i}
            >
              {k + 1}
            </button>
          );
        })}
      </nav>

      {p && (
        <div className="ticks mt-6 border border-line bg-bg-1">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <p className="label">
              Question {i + 1} · {p.context}
            </p>
            <p className="mono text-[10.5px] text-fg-4">{"▮".repeat(p.difficulty)}</p>
          </div>
          <div className="px-5 py-5 text-[16px] leading-relaxed">
            <Markdown>{p.prompt}</Markdown>
          </div>
          <div className="border-t border-line px-5 py-5">
            {p.answerType === "choice" ? (
              <div className="grid gap-2">
                {(p.options ?? []).map((o, k) => (
                  <button key={k} onClick={() => set({ index: k })} className={clsx("border px-4 py-2.5 text-left text-[14px]", a.index === k ? "border-fg text-fg" : "border-line-2 text-fg-2 hover:border-line-3")}>
                    <Markdown small>{o}</Markdown>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {p.answerLabel && <Tex className="shrink-0 text-fg-2">{p.answerLabel}</Tex>}
                <input
                  className="field flex-1"
                  value={a.text ?? ""}
                  onChange={(e) => set({ text: e.target.value })}
                  placeholder={p.answerType === "expression" ? `Expression in ${(p.variables ?? []).join(", ")}` : `Value with units${p.unit ? `, e.g. … ${p.unit}` : ""}`}
                  aria-label="Answer"
                  onKeyDown={(e) => e.key === "Enter" && i < problems.length - 1 && setI(i + 1)}
                />
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button className="btn btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
          ← Previous
        </button>
        {i < problems.length - 1 ? (
          <button className="btn" onClick={() => setI(i + 1)}>
            Next →
          </button>
        ) : null}
        <span className="mono ml-auto text-[11px] text-fg-4">
          {answered}/{problems.length} answered
        </span>
        <button
          className="btn btn-primary"
          disabled={busy}
          onClick={() => {
            const missing = problems.length - answered;
            if (!missing || confirm(`${missing} question${missing > 1 ? "s are" : " is"} unanswered. Submit anyway?`)) submit();
          }}
        >
          {busy ? "Marking…" : "Submit exam"}
        </button>
      </div>
      {error && <p className="mt-4 text-[13px] text-bad">{error}</p>}
    </div>
  );
}

function Expired({ exam }: { exam: Exam }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async (retake: boolean) => {
    setBusy(true);
    setErr(null);
    try {
      let next: number | null = null;
      if (retake) {
        const r = await api<{ exam: { id: number } }>("/api/exams", {
          method: "POST",
          body: { conceptIds: exam.config.conceptIds, count: exam.config.count, minutes: exam.config.minutes, title: exam.title },
        });
        next = r.exam.id;
      }
      await api(`/api/exams/${exam.id}`, { method: "DELETE" });
      router.push(next ? `/exams/${next}` : "/exams");
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : String(e));
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-3xl px-6 pt-12 pb-24">
      <p className="label">
        <Link href="/exams" className="hover:text-fg-2">
          Practice exams
        </Link>{" "}
        / time ran out
      </p>
      <h1 className="display mt-3 text-4xl leading-tight">{exam.title}</h1>
      <div className="ticks mt-8 border border-line bg-bg-1 p-6">
        <p className="text-[15px] leading-relaxed text-fg-2">
          The {exam.config.minutes}-minute clock on this exam ran out before any question was answered, so there is nothing to mark and nothing was recorded against
          your progress.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={busy} onClick={() => go(true)}>
            Take it again with new questions
          </button>
          <button className="btn btn-ghost" disabled={busy} onClick={() => go(false)}>
            Discard it
          </button>
        </div>
        {err && <p className="mt-3 text-[13px] text-bad">{err}</p>}
      </div>
    </div>
  );
}

function Results({ exam, problems, summary, answers }: { exam: Exam; problems: ProblemPayload[]; summary: Summary & { score: number }; answers: Answer[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const titles = Object.fromEntries(summary.remediation.map((r) => [r.conceptId, r.title]));
  const correct = summary.results.filter((r) => r.correct).length;
  return (
    <div className="mx-auto max-w-4xl px-6 pt-12 pb-24">
      <p className="label">
        <Link href="/exams" className="hover:text-fg-2">
          Practice exams
        </Link>{" "}
        / results
      </p>
      <h1 className="display mt-3 text-4xl leading-tight">{exam.title}</h1>

      <section className="mt-8 grid gap-px border border-line bg-line md:grid-cols-3">
        <div className="bg-bg p-6">
          <p className="label">Score</p>
          <p className={clsx("display mt-2 text-7xl", summary.score >= 0.7 ? "text-fg" : "text-fg-2")}>{Math.round(summary.score * 100)}%</p>
          <p className="mono mt-1 text-[11px] text-fg-4">
            {correct}/{summary.results.length} correct{summary.elapsedMs ? ` · ${Math.round(summary.elapsedMs / 60_000)} min` : ""}
          </p>
        </div>
        <div className="bg-bg p-6">
          <p className="label">Revisit</p>
          {summary.remediation.length === 0 ? (
            <p className="mt-3 text-[13px] text-fg-2">Nothing below 60%. Reviews will keep it fresh.</p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {summary.remediation.map((r) => (
                <li key={r.conceptId} className="flex items-center justify-between gap-2 text-[13px]">
                  <Link href={`/learn/${r.conceptId}`} className="link">
                    {r.title}
                  </Link>
                  <Link href={`/practice/${r.conceptId}`} className="mono text-[11px] text-fg-4 hover:text-fg">
                    practise →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="bg-bg p-6">
          <p className="label">Error types</p>
          {Object.keys(summary.errors).length === 0 ? (
            <p className="mt-3 text-[13px] text-fg-3">No classified errors.</p>
          ) : (
            <ul className="mt-3 space-y-1">
              {Object.entries(summary.errors).map(([e, n]) => (
                <li key={e} className="flex justify-between text-[13px] text-fg-2">
                  <span>{ERROR_LABELS[e as keyof typeof ERROR_LABELS] ?? e}</span>
                  <span className="mono text-fg-3">{n}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <ol className="mt-8 border-t border-line">
        {summary.results.map((r, k) => {
          const p = problems[k];
          const a = answers[k];
          return (
            <li key={k} className="border-b border-line">
              <button className="flex w-full items-center gap-4 py-3.5 text-left" onClick={() => setOpen(open === k ? null : k)} aria-expanded={open === k}>
                <span className={clsx("mono w-6 text-[12px]", r.correct ? "text-good" : "text-bad")}>{r.correct ? "✓" : "✗"}</span>
                <span className="mono w-6 text-[11px] text-fg-4">{k + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[14px] text-fg-2 first-letter:uppercase">{p?.context ?? titles[r.conceptId] ?? r.conceptId}</span>
                {r.errorType && r.errorType !== "unknown" && <span className="chip">{ERROR_LABELS[r.errorType as keyof typeof ERROR_LABELS] ?? r.errorType}</span>}
                <span className="text-fg-4">{open === k ? "−" : "+"}</span>
              </button>
              {open === k && p && (
                <div className="grid gap-6 pb-6 pl-[3.25rem] md:grid-cols-2">
                  <div>
                    <Markdown small>{p.prompt}</Markdown>
                    <p className="mono mt-3 text-[12px] text-fg-3">
                      Your answer: {p.answerType === "choice" ? (a?.index != null ? p.options?.[a.index] : "—") : a?.text?.trim() || "—"}
                    </p>
                    <p className={clsx("mt-2 text-[13px]", r.correct ? "text-good" : "text-fg-2")}>{r.message}</p>
                  </div>
                  <div className="border-l border-line pl-5">
                    <p className="label">Worked solution</p>
                    <ol className="mt-2 space-y-2">
                      {r.solution.map((s, j) => (
                        <li key={j}>
                          <Markdown small>{s}</Markdown>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-8 flex gap-2">
        <Link href="/exams" className="btn btn-primary">
          New exam
        </Link>
        <Link href="/" className="btn">
          Today
        </Link>
      </div>
    </div>
  );
}
