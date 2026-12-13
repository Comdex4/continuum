"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import katex from "katex";
import { api } from "@/lib/client/api";
import type { ProblemPayload } from "@/lib/practice/payload";
import type { LearnerResponse, VerifyResult } from "@/lib/practice/verify";
import type { AttemptContext, MasteryState } from "@/lib/learning/mastery";
import { MASTERY_LABELS, masteryRank } from "@/lib/learning/mastery";
import type { ConceptProgressView } from "@/lib/server/progress";
import { ERROR_LABELS } from "@/content/types";
import { Markdown } from "../Markdown";
import { useApp } from "../shell/AppProvider";

export interface AttemptOutcome {
  result: VerifyResult;
  solution: string[];
  progress: ConceptProgressView | null;
  previousState: MasteryState | null;
  revealed?: boolean;
}

const CONFIDENCE = [
  { v: 1, label: "Guessing" },
  { v: 2, label: "Unsure" },
  { v: 3, label: "Confident" },
];

/**
 * One problem: answer input, hint ladder, confidence, verification and
 * feedback. Correctness is decided on the server.
 */
export function ProblemCard({
  problem,
  context,
  onOutcome,
  onNext,
  nextLabel = "Next problem",
  allowRetry = true,
  askConfidence = true,
  number,
}: {
  problem: ProblemPayload;
  context: AttemptContext;
  onOutcome?: (o: AttemptOutcome) => void;
  onNext?: () => void;
  nextLabel?: string;
  allowRetry?: boolean;
  askConfidence?: boolean;
  number?: string;
}) {
  const { openTutor, refresh } = useApp();
  const [text, setText] = useState("");
  const [choice, setChoice] = useState<number | null>(null);
  const [hints, setHints] = useState(0);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<AttemptOutcome | null>(null);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const started = useRef(Date.now());

  useEffect(() => {
    setText("");
    setChoice(null);
    setHints(0);
    setConfidence(null);
    setOutcome(null);
    setInvalid(null);
    setTries(0);
    setShowSolution(false);
    started.current = Date.now();
  }, [problem.templateId, problem.seed]);

  const response = (): LearnerResponse | null => {
    if (problem.answerType === "choice") return choice === null ? null : { type: "choice", index: choice };
    if (!text.trim()) return null;
    if (problem.answerType === "numeric") return { type: "numeric", text };
    if (problem.answerType === "expression") return { type: "expression", text };
    return { type: "free", text };
  };

  async function submit() {
    const r = response();
    if (!r || busy) return;
    setBusy(true);
    setInvalid(null);
    try {
      const o = await api<AttemptOutcome>("/api/attempts", {
        body: {
          templateId: problem.templateId,
          seed: problem.seed,
          response: r,
          context,
          hintsUsed: hints,
          timeMs: Date.now() - started.current,
          confidence: askConfidence ? confidence : null,
        },
      });
      if (o.result.invalid) {
        setInvalid(o.result.message);
      } else {
        setOutcome(o);
        setTries((t) => t + 1);
        onOutcome?.(o);
        refresh();
      }
    } catch (e) {
      setInvalid((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function reveal() {
    setBusy(true);
    try {
      const o = await api<AttemptOutcome>("/api/attempts", { body: { templateId: problem.templateId, seed: problem.seed, context, reveal: true, response: { type: "free", text: "" } } });
      const out = { ...o, revealed: true };
      setOutcome(out);
      setShowSolution(true);
      onOutcome?.(out);
    } finally {
      setBusy(false);
    }
  }

  const retry = () => {
    setOutcome(null);
    setShowSolution(false);
    started.current = Date.now();
  };

  const done = !!outcome && (outcome.result.correct || outcome.revealed || !allowRetry);
  const locked = !!outcome;
  const kindLabel = problem.kind === "transfer" ? "Transfer" : problem.kind === "conceptual" ? "Conceptual" : problem.kind === "estimation" ? "Estimation" : null;

  return (
    <div className="ticks border border-line bg-bg-1/60" data-testid="problem">
      <div className="flex items-center gap-3 border-b border-line px-5 py-2.5">
        <p className="label flex-1">
          {number && <span className="text-fg-2">{number} · </span>}
          {problem.context}
        </p>
        {kindLabel && <span className="chip">{kindLabel}</span>}
        <span className="label" title="Difficulty">
          {"▮".repeat(problem.difficulty)}
          <span className="text-fg-4">{"▮".repeat(5 - problem.difficulty)}</span>
        </span>
      </div>
      <div className="px-5 py-5" data-explain data-concept={problem.conceptId}>
        <Markdown>{problem.prompt}</Markdown>
      </div>

      <div className="border-t border-line px-5 py-4">
        {problem.answerType === "choice" ? (
          <div className="space-y-1.5" role="radiogroup">
            {problem.options!.map((o, i) => (
              <button
                key={i}
                role="radio"
                aria-checked={choice === i}
                disabled={locked}
                onClick={() => setChoice(i)}
                className={clsx(
                  "flex w-full items-start gap-3 border px-3 py-2.5 text-left transition-colors",
                  choice === i ? "border-fg-2 bg-white/[.04]" : "border-line hover:border-line-2",
                  locked && outcome?.result.correct && choice === i && "border-good/60",
                  locked && !outcome?.result.correct && choice === i && "border-bad/60",
                )}
              >
                <span className="mono mt-1 text-[10px] text-fg-3">{String.fromCharCode(65 + i)}</span>
                <Markdown small className="flex-1 [&_p]:m-0">
                  {o}
                </Markdown>
              </button>
            ))}
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3">
              {problem.answerLabel && (
                <span className="shrink-0 text-fg-2" dangerouslySetInnerHTML={{ __html: tex(problem.answerLabel) }} />
              )}
              {problem.answerType === "free" ? (
                <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={locked} rows={4} className="field" />
              ) : (
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !locked && submit()}
                  disabled={locked}
                  placeholder={problem.answerType === "expression" ? `Expression in ${problem.variables?.join(", ")}` : problem.unit ? `Value with units, e.g. 12.5 ${problem.unit}` : "Value"}
                  className="field mono"
                  aria-label="Answer"
                  autoComplete="off"
                  spellCheck={false}
                />
              )}
            </div>
            {problem.answerType === "expression" && <ExpressionPreview text={text} />}
            {problem.unit && <p className="text-fg-3 mt-2 text-xs">Any compatible unit is accepted (e.g. kPa or Pa). A bare number is read as {problem.unit}.</p>}
          </div>
        )}

        {invalid && <p className="text-accent mt-3 text-sm">{invalid}</p>}

        {!locked && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {askConfidence && (
              <div className="mr-2 flex items-center gap-1" role="radiogroup" aria-label="Confidence">
                <span className="label mr-1">Confidence</span>
                {CONFIDENCE.map((c) => (
                  <button
                    key={c.v}
                    onClick={() => setConfidence(c.v)}
                    className={clsx("mono px-2 py-1 text-[10px] tracking-[0.08em] uppercase", confidence === c.v ? "bg-fg text-black" : "text-fg-3 hover:text-fg")}
                    aria-checked={confidence === c.v}
                    role="radio"
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}
            <span className="flex-1" />
            {hints < problem.hints.length && (
              <button className="btn btn-ghost btn-sm" onClick={() => setHints((h) => h + 1)}>
                Hint {hints + 1}/{problem.hints.length}
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={reveal} disabled={busy}>
              Show solution
            </button>
            <button className="btn btn-primary" onClick={submit} disabled={busy || !response()}>
              Check
            </button>
          </div>
        )}

        {hints > 0 && (
          <ol className="mt-4 space-y-2 border-l border-line-2 pl-4">
            {problem.hints.slice(0, hints).map((h, i) => (
              <li key={i} className="fade-up">
                <p className="label">Hint {i + 1}</p>
                <Markdown small>{h}</Markdown>
              </li>
            ))}
          </ol>
        )}
      </div>

      {outcome && (
        <div className={clsx("fade-up border-t px-5 py-4", outcome.result.correct ? "border-good/30 bg-good/[.03]" : "border-line bg-bad/[.03]")} aria-live="polite">
          <div className="flex flex-wrap items-center gap-3">
            <p className={clsx("mono text-[11px] tracking-[0.14em] uppercase", outcome.result.correct ? "text-good" : outcome.revealed ? "text-fg-2" : "text-bad")}>
              {outcome.result.correct ? "Correct" : outcome.revealed ? "Solution" : "Not yet"}
            </p>
            {outcome.result.errorType && outcome.result.errorType !== "unknown" && <span className="chip">{ERROR_LABELS[outcome.result.errorType]}</span>}
            {outcome.progress && outcome.previousState && masteryRank(outcome.progress.state) > masteryRank(outcome.previousState) && (
              <span className="chip border-accent/50 text-accent">Now {MASTERY_LABELS[outcome.progress.state]}</span>
            )}
          </div>
          {!outcome.revealed && (
            <Markdown small className="mt-2">
              {outcome.result.message}
            </Markdown>
          )}
          {(showSolution || outcome.result.correct) && outcome.solution.length > 0 && (
            <ol className="mt-3 space-y-1.5 border-l border-line-2 pl-4" data-explain data-concept={problem.conceptId}>
              {outcome.solution.map((s, i) => (
                <li key={i}>
                  <Markdown small>{s}</Markdown>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {!outcome.result.correct && !outcome.revealed && allowRetry && (
              <button className="btn btn-sm" onClick={retry}>
                Try again
              </button>
            )}
            {!showSolution && !outcome.result.correct && (
              <button className="btn btn-ghost btn-sm" onClick={() => setShowSolution(true)}>
                Show solution
              </button>
            )}
            {!outcome.result.correct && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  openTutor({
                    conceptId: problem.conceptId,
                    mode: "check",
                    selection: problem.prompt,
                    message: `My answer was: ${choice !== null ? problem.options?.[choice] : text}. Feedback said: ${outcome.result.message}. Help me find where my reasoning went wrong, without giving away the answer yet.`,
                  })
                }
              >
                Discuss with tutor
              </button>
            )}
            <span className="flex-1" />
            {onNext && (done || tries >= 2 || showSolution) && (
              <button className="btn btn-primary btn-sm" onClick={onNext}>
                {nextLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function tex(s: string): string {
  try {
    return katex.renderToString(s, { throwOnError: false, strict: "ignore" });
  } catch {
    return s;
  }
}

function ExpressionPreview({ text }: { text: string }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (!text.trim()) return setHtml(null);
    import("@/lib/practice/math").then(({ parse, normalizeInput }) => {
      try {
        const t = parse(normalizeInput(text)).toTex({ parenthesis: "auto", implicit: "hide" });
        if (alive) setHtml(katex.renderToString(t, { throwOnError: false }));
      } catch {
        if (alive) setHtml(null);
      }
    });
    return () => {
      alive = false;
    };
  }, [text]);
  return (
    <p className="mt-2 min-h-6 text-sm text-fg-2">
      {html ? <span dangerouslySetInnerHTML={{ __html: html }} /> : text.trim() ? <span className="text-fg-4">…</span> : null}
    </p>
  );
}
