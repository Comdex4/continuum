"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/client/api";
import { normalizeChoice, type ChoiceQuestion, ERROR_LABELS } from "@/content/types";
import { Markdown } from "../Markdown";

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Deterministic shuffle (stable between server and client renders). */
function order(n: number, seed: number) {
  const idx = Array.from({ length: n }, (_, i) => i);
  let s = seed || 1;
  for (let i = n - 1; i > 0; i--) {
    s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0;
    const j = s % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

/**
 * A retrieval check or prediction. The learner commits before seeing the
 * answer (generation effect); the choice is recorded as lesson evidence.
 */
export function InlineCheck({
  question,
  conceptId,
  label = "Check",
  record = true,
  onAnswered,
  answered,
}: {
  question: ChoiceQuestion;
  conceptId: string;
  label?: string;
  record?: boolean;
  onAnswered?: (correct: boolean) => void;
  answered?: boolean;
}) {
  const { options, correctIndex } = useMemo(() => normalizeChoice(question), [question]);
  const perm = useMemo(() => order(options.length, hash(question.prompt)), [options.length, question.prompt]);
  const [picked, setPicked] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const done = picked !== null;
  const correct = picked === correctIndex;

  const choose = (i: number) => {
    if (done) return;
    setPicked(i);
    const ok = i === correctIndex;
    onAnswered?.(ok);
    if (record) {
      void api("/api/evidence", {
        body: { conceptId, context: "lesson-check", correct: ok, score: ok ? 1 : 0, confidence, errorType: options[i].errorType ?? null, response: { option: i } },
      }).catch(() => {});
    }
  };

  return (
    <div className="mt-6 border-l border-line-3 pl-5" data-testid="inline-check">
      <p className="label">{label}</p>
      <Markdown className="mt-2" small>
        {question.prompt}
      </Markdown>
      {!done && (
        <div className="mt-3 flex items-center gap-1">
          <span className="label mr-1">How sure?</span>
          {["Guess", "Unsure", "Sure"].map((l, i) => (
            <button key={l} onClick={() => setConfidence(i + 1)} className={clsx("mono px-2 py-0.5 text-[10px] uppercase", confidence === i + 1 ? "bg-fg text-black" : "text-fg-3 hover:text-fg")}>
              {l}
            </button>
          ))}
        </div>
      )}
      <div className="mt-3 space-y-1.5">
        {perm.map((i) => {
          const o = options[i];
          return (
            <button
              key={i}
              disabled={done || answered}
              onClick={() => choose(i)}
              className={clsx(
                "flex w-full items-start gap-3 border px-3 py-2 text-left text-sm transition-colors",
                !done && "border-line hover:border-line-3",
                done && i === correctIndex && "border-good/60 bg-good/[.04]",
                done && i === picked && i !== correctIndex && "border-bad/60 bg-bad/[.04]",
                done && i !== picked && i !== correctIndex && "border-line opacity-50",
              )}
            >
              <Markdown small className="flex-1 [&_p]:m-0">
                {o.text}
              </Markdown>
              {done && i === correctIndex && <span className="mono text-[10px] text-good uppercase">correct</span>}
            </button>
          );
        })}
      </div>
      {done && (
        <div className="fade-up mt-3 text-sm">
          <p className={clsx("mono text-[11px] tracking-[0.14em] uppercase", correct ? "text-good" : "text-bad")}>
            {correct ? "Correct" : "Not quite"}
            {!correct && options[picked!].errorType && <span className="ml-2 text-fg-3">· {ERROR_LABELS[options[picked!].errorType!]}</span>}
          </p>
          {!correct && options[picked!].feedback && <Markdown small className="mt-1">{options[picked!].feedback!}</Markdown>}
          {question.explanation && <Markdown small className="mt-1 text-fg-2">{question.explanation}</Markdown>}
        </div>
      )}
    </div>
  );
}
