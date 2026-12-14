"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/client/api";
import type { ProblemPayload } from "@/lib/practice/payload";
import { EXERCISE_BY_ID } from "@/content/code";
import { ExerciseWorkspace, type RunnableExercise } from "../code/ExerciseWorkspace";
import type { ReviewItem } from "@/lib/server/progress";
import { ProblemCard } from "@/components/practice/ProblemCard";
import { Markdown } from "@/components/Markdown";
import { Bars } from "@/components/dashboard/Bars";
import { useApp } from "@/components/shell/AppProvider";

interface Card {
  id: number;
  front: string;
  back: string;
  noteId: number | null;
  noteTitle: string | null;
}

type Next =
  | { remaining: 0 }
  | { remaining: number; item: ReviewItem; problem: ProblemPayload }
  | { remaining: number; item: ReviewItem; check: { prompt: string; options: { text: string; index: number }[] } }
  | { remaining: number; item: ReviewItem; recallOnly: true }
  | { remaining: number; item: ReviewItem; codeExercise: { id: string } };

const RATINGS = [
  { v: 1, label: "Again", hint: "Forgot" },
  { v: 2, label: "Hard", hint: "Recalled with effort" },
  { v: 3, label: "Good", hint: "Recalled" },
  { v: 4, label: "Easy", hint: "Instant" },
] as const;

export function ReviewSession({ concepts, cards, forecast }: { concepts: ReviewItem[]; cards: Card[]; forecast: { date: string; count: number }[] }) {
  const { refresh, setFocus } = useApp();
  const [phase, setPhase] = useState<"intro" | "concepts" | "cards" | "done">("intro");
  const [done, setDone] = useState<string[]>([]);
  const [next, setNext] = useState<Next | null>(null);
  const [loading, setLoading] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [lastOk, setLastOk] = useState(false);
  const [stats, setStats] = useState({ concepts: 0, conceptsOk: 0, cards: 0, cardsOk: 0 });
  const total = concepts.length + cards.length;
  const estimate = Math.ceil(concepts.length * 2 + cards.length * 0.4);

  const loadNext = useCallback(
    async (skip: string[]) => {
      setLoading(true);
      try {
        const n = await api<Next>("/api/review/next", { method: "POST", body: { skip } });
        if (n.remaining === 0 || !("item" in n)) {
          setNext(null);
          setPhase(cards.length ? "cards" : "done");
        } else {
          setNext(n);
          setFocus({ conceptId: n.item.conceptId });
        }
      } finally {
        setLoading(false);
      }
    },
    [cards.length, setFocus],
  );

  useEffect(() => {
    if (phase === "done") refresh();
  }, [phase, refresh]);

  const start = () => {
    if (concepts.length) {
      setPhase("concepts");
      loadNext([]);
    } else setPhase("cards");
  };

  const finishConcept = (ok: boolean) => {
    if (!next || !("item" in next)) return;
    const id = next.item.conceptId;
    setStats((s) => ({ ...s, concepts: s.concepts + 1, conceptsOk: s.conceptsOk + (ok ? 1 : 0) }));
    const skip = [...done, id];
    setDone(skip);
    return skip;
  };

  return (
    <div className="mx-auto max-w-4xl px-6 pt-12 pb-24">
      <div className="flex flex-wrap items-end gap-6 border-b border-line pb-6">
        <div className="min-w-0 flex-1">
          <p className="label">Review</p>
          <h1 className="display mt-3 text-5xl">{phase === "done" ? "Done for now" : total ? "Retrieval practice" : "Nothing due"}</h1>
        </div>
        {phase !== "intro" && phase !== "done" && (
          <p className="mono text-[11px] text-fg-3">
            {phase === "concepts" ? `Concepts · ${stats.concepts + 1} of ${concepts.length}` : `Flashcards · ${Math.min(cardIdx + 1, cards.length)} of ${cards.length}`}
          </p>
        )}
      </div>

      {phase === "intro" && (
        <div className="mt-10 grid gap-px border border-line bg-line md:grid-cols-[1fr_320px]">
          <div className="bg-bg p-7">
            {total ? (
              <>
                <p className="text-[15px] leading-relaxed text-fg-2">
                  {concepts.length > 0 && (
                    <>
                      <span className="text-fg">{concepts.length}</span> concept{concepts.length > 1 ? "s" : ""}
                    </>
                  )}
                  {concepts.length > 0 && cards.length > 0 && " and "}
                  {cards.length > 0 && (
                    <>
                      <span className="text-fg">{cards.length}</span> flashcard{cards.length > 1 ? "s" : ""}
                    </>
                  )}{" "}
                  {concepts.length + cards.length === 1 ? "is" : "are"} due, about {estimate} minute{estimate === 1 ? "" : "s"}.{" "}
                  {concepts.length > 0 ? (
                    <>
                      Each concept comes back as a <em>new</em> problem, not the one you saw before, so you’re testing understanding rather than recognising an answer. Concepts
                      most at risk of being forgotten come first.
                    </>
                  ) : (
                    <>Try to answer each card in your head before revealing it, then rate honestly; the rating sets when you’ll see it next.</>
                  )}
                </p>
                {concepts.length > 0 && (
                  <ul className="mt-6 border-t border-line">
                    {concepts.slice(0, 8).map((c) => (
                      <li key={c.conceptId} className="flex items-center gap-3 border-b border-line py-2 text-[13px]">
                        <span className="flex-1 text-fg-2">{c.title}</span>
                        <span className="mono text-[11px] text-fg-4" title="Predicted recall now">
                          {c.retrievability != null ? `${Math.round(c.retrievability * 100)}% recall` : ""}
                        </span>
                        {c.overdueDays >= 1 && <span className="mono text-[11px] text-accent">{Math.floor(c.overdueDays)}d overdue</span>}
                      </li>
                    ))}
                    {concepts.length > 8 && <li className="py-2 text-[12px] text-fg-4">+ {concepts.length - 8} more</li>}
                  </ul>
                )}
                <button className="btn btn-primary mt-7" onClick={start} autoFocus>
                  Begin review
                </button>
              </>
            ) : (
              <p className="text-[15px] leading-relaxed text-fg-2">
                Nothing is due. Reviews appear when Continuum predicts your recall has dropped to your target retention, so you review just before you’d forget.{" "}
                <Link href="/practice" className="link">
                  Practise something
                </Link>{" "}
                or{" "}
                <Link href="/" className="link">
                  return to Today
                </Link>
                .
              </p>
            )}
          </div>
          <div className="bg-bg p-7">
            <p className="label">Next 14 days</p>
            <div className="mt-8">
              <Bars label="Reviews due per day" unit="due" highlightFirst data={forecast.map((d, i) => ({ key: d.date, label: i === 0 ? "Today" : new Date(d.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }), value: d.count }))} />
            </div>
            <p className="mt-6 text-[12px] leading-relaxed text-fg-4">
              Scheduling uses FSRS, a memory model fitted to each item’s history. Target retention is adjustable in Settings.
            </p>
          </div>
        </div>
      )}

      {phase === "concepts" && (
        <div className="mt-8">
          {loading && !next && <div className="h-64 animate-pulse border border-line bg-bg-1" />}
          {next && "problem" in next && (
            <div className={clsx(loading && "pointer-events-none opacity-50")}>
              <p className="label mb-3">
                <Link href={`/learn/${next.item.conceptId}`} className="hover:text-fg-2">
                  {next.item.title}
                </Link>
              </p>
              <ProblemCard
                key={`${next.problem.templateId}:${next.problem.seed}`}
                problem={next.problem}
                context="review"
                allowRetry={false}
                onOutcome={(o) => setLastOk(o.result.correct && !o.revealed)}
                onNext={() => {
                  // The server has already rescheduled the card; record the outcome locally.
                  const skip = finishConcept(lastOk);
                  if (skip) loadNext(skip);
                }}
                nextLabel="Next"
              />
            </div>
          )}
          {next && "codeExercise" in next && <CodeReview key={next.item.conceptId} item={next.item} exerciseId={next.codeExercise.id} onDone={(ok) => loadNext(finishConcept(ok) ?? [])} />}
          {next && "check" in next && <CheckReview key={next.item.conceptId} item={next.item} check={next.check} onDone={(ok) => loadNext(finishConcept(ok) ?? [])} />}
          {next && "recallOnly" in next && <RecallReview key={next.item.conceptId} item={next.item} onDone={(ok) => loadNext(finishConcept(ok) ?? [])} />}
        </div>
      )}

      {phase === "cards" && cards[cardIdx] && (
        <FlashcardReview
          key={cards[cardIdx].id}
          card={cards[cardIdx]}
          onRated={(r) => {
            setStats((s) => ({ ...s, cards: s.cards + 1, cardsOk: s.cardsOk + (r > 1 ? 1 : 0) }));
            if (cardIdx + 1 >= cards.length) setPhase("done");
            else setCardIdx(cardIdx + 1);
          }}
        />
      )}

      {phase === "done" && (
        <div className="mt-10 grid gap-px border border-line bg-line md:grid-cols-3">
          <div className="bg-bg p-7">
            <p className="label">Concepts recalled</p>
            <p className="display mt-3 text-6xl">
              {stats.conceptsOk}
              <span className="text-fg-4">/{stats.concepts}</span>
            </p>
          </div>
          <div className="bg-bg p-7">
            <p className="label">Flashcards</p>
            <p className="display mt-3 text-6xl">
              {stats.cardsOk}
              <span className="text-fg-4">/{stats.cards}</span>
            </p>
          </div>
          <div className="flex flex-col justify-between bg-bg p-7">
            <p className="text-[13px] leading-relaxed text-fg-2">Each item has been rescheduled. Ones you found hard come back sooner.</p>
            <div className="mt-4 flex gap-2">
              <Link href="/" className="btn btn-primary">
                Today
              </Link>
              <Link href="/practice" className="btn">
                Practice
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CodeReview({ item, exerciseId, onDone }: { item: ReviewItem; exerciseId: string; onDone: (ok: boolean) => void }) {
  const [result, setResult] = useState<boolean | null>(null);
  const ex = EXERCISE_BY_ID[exerciseId] as RunnableExercise;
  return (
    <div>
      <p className="label mb-3">
        <Link href={`/learn/${item.conceptId}`} className="hover:text-fg-2">
          {item.title}
        </Link>{" "}
        · {ex.title}
      </p>
      <ExerciseWorkspace exercise={ex} context="review" firstOnly onVerdict={(e) => e.first && setResult(e.verdict.pass && e.hintsUsed === 0)} />
      {result !== null && (
        <div className="mt-6 flex items-center gap-4">
          <button className="btn btn-primary" onClick={() => onDone(result)} data-testid="review-next">
            Next
          </button>
          <p className="text-xs text-fg-3">{result ? "Recalled: the next review will be further out." : "Scheduled sooner. Keep working on it here if you like; only the first submission counted."}</p>
        </div>
      )}
    </div>
  );
}

function CheckReview({ item, check, onDone }: { item: ReviewItem; check: { prompt: string; options: { text: string; index: number }[] }; onDone: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [res, setRes] = useState<{ correct: boolean; explanation: string | null; feedback: string | null } | null>(null);
  const submit = async (index: number) => {
    setPicked(index);
    setRes(await api("/api/review/grade", { method: "POST", body: { conceptId: item.conceptId, optionIndex: index } }));
  };
  return (
    <div className="ticks border border-line bg-bg-1">
      <div className="border-b border-line px-5 py-3">
        <p className="label">{item.title} · check</p>
      </div>
      <div className="px-5 py-5">
        <Markdown>{check.prompt}</Markdown>
        <div className="mt-5 grid gap-2">
          {check.options.map((o) => (
            <button
              key={o.index}
              disabled={!!res}
              onClick={() => submit(o.index)}
              className={clsx(
                "border px-4 py-3 text-left text-[14px] transition-colors",
                picked === o.index ? (res ? (res.correct ? "border-good text-good" : "border-bad text-bad") : "border-fg") : "border-line-2 text-fg-2 hover:border-line-3",
              )}
            >
              <Markdown small>{o.text}</Markdown>
            </button>
          ))}
        </div>
        {res && (
          <div className="mt-5 border-t border-line pt-4 text-[13.5px] text-fg-2">
            <p className={res.correct ? "text-good" : "text-bad"}>{res.correct ? "Correct." : "Not quite."}</p>
            {res.feedback && <Markdown small>{res.feedback}</Markdown>}
            {res.explanation && <Markdown small>{res.explanation}</Markdown>}
            <button className="btn btn-primary mt-4" onClick={() => onDone(res.correct)} autoFocus>
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function RecallReview({ item, onDone }: { item: ReviewItem; onDone: (ok: boolean) => void }) {
  const [shown, setShown] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const reveal = async () => {
    setShown(true);
    try {
      const c = await api<{ concept: { summary: string } }>(`/api/concepts/${item.conceptId}`);
      setSummary(c.concept.summary);
    } catch {
      setSummary(null);
    }
  };
  const rate = async (r: number) => {
    await api("/api/review/grade", { method: "POST", body: { conceptId: item.conceptId, selfRating: r } });
    onDone(r > 1);
  };
  return (
    <div className="ticks border border-line bg-bg-1 px-6 py-6">
      <p className="label">Free recall</p>
      <h2 className="display mt-3 text-4xl">{item.title}</h2>
      <p className="mt-3 text-[14px] text-fg-2">Before revealing anything: say or write what this is, why it matters, and one example. Then compare.</p>
      {!shown ? (
        <button className="btn btn-primary mt-6" onClick={reveal}>
          Reveal summary
        </button>
      ) : (
        <>
          <div className="mt-5 border-l border-line-3 pl-4 text-[14px] text-fg">{summary ?? "…"}</div>
          <Ratings onRate={rate} />
        </>
      )}
    </div>
  );
}

function FlashcardReview({ card, onRated }: { card: Card; onRated: (r: number) => void }) {
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT" || (e.target as HTMLElement).tagName === "TEXTAREA") return;
      if (!shown && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setShown(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown]);
  const rate = async (r: number) => {
    if (busy) return;
    setBusy(true);
    try {
      await api(`/api/flashcards/${card.id}`, { method: "POST", body: { rating: r } });
      onRated(r);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-8">
      {card.noteTitle && (
        <p className="label mb-3">
          From note ·{" "}
          <Link href={`/notes/${card.noteId}`} className="hover:text-fg-2">
            {card.noteTitle}
          </Link>
        </p>
      )}
      <div className="ticks border border-line bg-bg-1">
        <div className="min-h-[180px] px-7 py-8 text-[17px] leading-relaxed">
          <Markdown note>{shown ? card.back : card.front}</Markdown>
        </div>
        <div className="border-t border-line px-7 py-4">
          {!shown ? (
            <button className="btn btn-primary" onClick={() => setShown(true)}>
              Show answer <span className="kbd ml-1">Space</span>
            </button>
          ) : (
            <Ratings onRate={rate} disabled={busy} />
          )}
        </div>
      </div>
    </div>
  );
}

function Ratings({ onRate, disabled }: { onRate: (r: number) => void; disabled?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabled) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) onRate(n);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onRate, disabled]);
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      <span className="label mr-2">How well did you recall it?</span>
      {RATINGS.map((r) => (
        <button key={r.v} className={clsx("btn btn-sm", r.v === 1 && "hover:border-bad hover:text-bad")} onClick={() => onRate(r.v)} disabled={disabled} title={r.hint}>
          {r.label} <span className="kbd">{r.v}</span>
        </button>
      ))}
    </div>
  );
}
