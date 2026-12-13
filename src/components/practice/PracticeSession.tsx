"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/client/api";
import type { ProblemPayload } from "@/lib/practice/payload";
import { MASTERY_LABELS, masteryRank, type MasteryState } from "@/lib/learning/mastery";
import { ERROR_LABELS } from "@/content/types";
import { ProblemCard, type AttemptOutcome } from "./ProblemCard";
import { MasteryGlyph } from "../MasteryGlyph";
import { useApp } from "../shell/AppProvider";

interface SessionConcept {
  id: string;
  title: string;
  hasProblems: boolean;
  accuracy: number | null;
  state: MasteryState;
}

interface Played {
  problem: ProblemPayload;
  first: AttemptOutcome | null;
  last: AttemptOutcome | null;
}

/** Choose the next concept: weaker concepts more often, never the same twice running (interleaving). */
function pickConcept(concepts: SessionConcept[], previous: string | null, acc: Record<string, number | null>): string {
  if (concepts.length === 1) return concepts[0].id;
  const pool = concepts.filter((c) => c.id !== previous);
  const weights = pool.map((c) => 0.35 + (1 - (acc[c.id] ?? 0.5)));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i].id;
  }
  return pool[pool.length - 1].id;
}

export function PracticeSession({ mode, concepts, length }: { mode: "single" | "mix"; concepts: SessionConcept[]; length: number }) {
  const { openTutor, aiAvailable, setFocus } = useApp();
  const [played, setPlayed] = useState<Played[]>([]);
  const [current, setCurrent] = useState<ProblemPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [none, setNone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  const accRef = useRef<Record<string, number | null>>(Object.fromEntries(concepts.map((c) => [c.id, c.accuracy])));
  const lastConcept = useRef<string | null>(null);
  const title = Object.fromEntries(concepts.map((c) => [c.id, c.title]));
  const single = mode === "single" ? concepts[0] : null;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const conceptId = pickConcept(concepts, lastConcept.current, accRef.current);
      lastConcept.current = conceptId;
      const p = await api<ProblemPayload | { none: true }>("/api/problems/next", { method: "POST", body: { conceptId } });
      if ("none" in p) {
        setNone(true);
        setCurrent(null);
      } else {
        setCurrent(p);
        setPlayed((xs) => [...xs, { problem: p, first: null, last: null }]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [concepts]);

  const started = useRef(false);
  useEffect(() => {
    // Load the first problem once (guards against the dev double-invoke).
    if (started.current) return;
    started.current = true;
    load();
  }, [load]);

  useEffect(() => {
    setFocus({ conceptId: current?.conceptId ?? single?.id ?? null });
  }, [current, single, setFocus]);

  const onOutcome = (o: AttemptOutcome) => {
    setPlayed((xs) => {
      const copy = [...xs];
      const last = copy[copy.length - 1];
      if (!last) return xs;
      copy[copy.length - 1] = { ...last, first: last.first ?? o, last: o };
      return copy;
    });
    if (o.progress?.profile.accuracy != null) accRef.current[o.progress.conceptId] = o.progress.profile.accuracy;
  };

  const next = () => {
    if (played.length >= length) setFinished(true);
    else load();
  };

  const answered = played.filter((p) => p.first);
  const correctFirst = answered.filter((p) => p.first!.result.correct && !p.first!.revealed).length;

  if (none && played.length === 0) {
    return (
      <Shell mode={mode} single={single} concepts={concepts} n={0} length={length} played={played}>
        <div className="ticks mt-10 border border-line p-8">
          <p className="label">No problem set yet</p>
          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-fg-2">
            {single?.title} doesn’t have authored problem templates yet, so there’s nothing Continuum can generate and verify exactly.
            {aiAvailable ? " The tutor can quiz you instead; its questions are AI-written and its marking isn’t machine-verified." : " Connect an AI model in Settings to be quizzed by the tutor instead."}
          </p>
          <div className="mt-6 flex gap-2">
            {aiAvailable && single && (
              <button className="btn btn-primary" onClick={() => openTutor({ conceptId: single.id, mode: "practice" })}>
                Quiz me with the tutor
              </button>
            )}
            {single && (
              <Link href={`/learn/${single.id}`} className="btn">
                Open the lesson
              </Link>
            )}
          </div>
        </div>
      </Shell>
    );
  }

  if (finished) {
    const changes = new Map<string, { from: MasteryState; to: MasteryState }>();
    for (const p of played) {
      if (!p.first?.progress) continue;
      const id = p.problem.conceptId;
      const prev = changes.get(id)?.from ?? p.first.previousState ?? "unseen";
      changes.set(id, { from: prev, to: (p.last ?? p.first).progress!.state });
    }
    const errors: Record<string, number> = {};
    for (const p of answered) if (!p.first!.result.correct && p.first!.result.errorType) errors[p.first!.result.errorType] = (errors[p.first!.result.errorType] ?? 0) + 1;
    const perConcept = concepts
      .map((c) => {
        const xs = answered.filter((p) => p.problem.conceptId === c.id);
        return { c, n: xs.length, ok: xs.filter((p) => p.first!.result.correct && !p.first!.revealed).length };
      })
      .filter((x) => x.n > 0);
    return (
      <Shell mode={mode} single={single} concepts={concepts} n={played.length} length={length} played={played}>
        <section className="mt-10 grid gap-px border border-line bg-line md:grid-cols-3">
          <div className="bg-bg p-7">
            <p className="label">First-try accuracy</p>
            <p className="display mt-3 text-7xl">
              {correctFirst}
              <span className="text-fg-4">/{answered.length}</span>
            </p>
            <p className="mt-3 text-[13px] text-fg-3">Only first attempts without the solution revealed count as independent evidence.</p>
          </div>
          <div className="bg-bg p-7">
            <p className="label">Mastery</p>
            <ul className="mt-4 space-y-2.5">
              {[...changes.entries()].map(([id, ch]) => (
                <li key={id} className="flex items-center gap-2.5 text-[13px]">
                  <MasteryGlyph state={ch.to} />
                  <span className="min-w-0 flex-1 truncate text-fg-2">{title[id]}</span>
                  <span className={clsx("mono text-[11px]", masteryRank(ch.to) > masteryRank(ch.from) ? "text-good" : "text-fg-4")}>
                    {ch.from === ch.to ? MASTERY_LABELS[ch.to] : `${MASTERY_LABELS[ch.from]} → ${MASTERY_LABELS[ch.to]}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-bg p-7">
            <p className="label">Mistakes</p>
            {Object.keys(errors).length === 0 ? (
              <p className="mt-4 text-[13px] text-fg-3">No classified mistakes this set.</p>
            ) : (
              <ul className="mt-4 space-y-1.5">
                {Object.entries(errors)
                  .sort((a, b) => b[1] - a[1])
                  .map(([e, n]) => (
                    <li key={e} className="flex justify-between text-[13px] text-fg-2">
                      <span>{ERROR_LABELS[e as keyof typeof ERROR_LABELS] ?? e}</span>
                      <span className="mono text-fg-3">{n}</span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </section>
        {mode === "mix" && perConcept.length > 1 && (
          <ul className="mt-px border border-t-0 border-line">
            {perConcept.map((x) => (
              <li key={x.c.id} className="flex items-center gap-4 border-b border-line px-6 py-2.5 text-[13px] last:border-b-0">
                <span className="flex-1 text-fg-2">{x.c.title}</span>
                <span className="mono text-[11px] text-fg-3">
                  {x.ok}/{x.n}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 flex flex-wrap gap-2">
          <button
            className="btn btn-primary"
            onClick={() => {
              setPlayed([]);
              setFinished(false);
              load();
            }}
          >
            Another set
          </button>
          <Link href="/review" className="btn">
            Go to review
          </Link>
          <Link href="/practice" className="btn btn-ghost">
            All practice
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell mode={mode} single={single} concepts={concepts} n={played.length} length={length} played={played}>
      <div className="mt-8">
        {error && (
          <div className="border border-bad/40 p-4 text-sm text-bad">
            {error}{" "}
            <button className="link" onClick={load}>
              Retry
            </button>
          </div>
        )}
        {loading && !current && <div className="h-64 animate-pulse border border-line bg-bg-1" />}
        {current && (
          <div className={clsx(loading && "pointer-events-none opacity-50")}>
            {mode === "mix" && (
              <p className="label mb-3">
                {played.at(-1)?.first ? `Concept · ${title[current.conceptId]}` : "Concept hidden until you answer: decide which idea applies"}
              </p>
            )}
            <ProblemCard
              key={`${current.templateId}:${current.seed}:${played.length}`}
              problem={current}
              context="practice"
              number={`${String(played.length).padStart(2, "0")}/${String(length).padStart(2, "0")}`}
              onOutcome={onOutcome}
              onNext={next}
              nextLabel={played.length >= length ? "Finish set" : "Next problem"}
            />
          </div>
        )}
      </div>
    </Shell>
  );
}

function Shell({
  mode,
  single,
  concepts,
  n,
  length,
  played,
  children,
}: {
  mode: "single" | "mix";
  single: SessionConcept | null;
  concepts: SessionConcept[];
  n: number;
  length: number;
  played: Played[];
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl px-6 pt-12 pb-24">
      <div className="flex flex-wrap items-end gap-6 border-b border-line pb-6">
        <div className="min-w-0 flex-1">
          <p className="label">
            <Link href="/practice" className="hover:text-fg-2">
              Practice
            </Link>{" "}
            / {mode === "mix" ? `Interleaved · ${concepts.length} concepts` : "Single concept"}
          </p>
          <h1 className="display mt-3 text-5xl">{mode === "mix" ? "Mixed practice" : single?.title}</h1>
        </div>
        {single && (
          <Link href={`/learn/${single.id}`} className="btn btn-ghost btn-sm">
            Lesson →
          </Link>
        )}
      </div>
      <div className="mt-4 flex items-center gap-1" aria-label={`Problem ${n} of ${length}`}>
        {Array.from({ length }).map((_, i) => {
          const p = played[i];
          const ok = p?.first && p.first.result.correct && !p.first.revealed;
          const bad = p?.first && !ok;
          return <span key={i} className={clsx("h-[3px] flex-1", ok ? "bg-good" : bad ? "bg-bad/80" : i < n ? "bg-fg-3" : "bg-line-2")} />;
        })}
      </div>
      {children}
    </div>
  );
}
