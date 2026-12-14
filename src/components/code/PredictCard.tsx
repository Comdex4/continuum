"use client";

import { useState } from "react";
import clsx from "clsx";
import type { PredictExercise } from "@/content/code/types";
import type { AttemptContext } from "@/lib/learning/mastery";
import type { TraceResult } from "@/lib/code/engine";
import { api } from "@/lib/client/api";
import { browserRunner } from "@/lib/code/client";
import { normalizeOutput, sameOutput } from "@/lib/code/compare";
import { Markdown } from "../Markdown";
import { useApp } from "../shell/AppProvider";
import { CodeEditor } from "./CodeEditor";
import { TraceViewer } from "./TraceViewer";

/**
 * Read code and predict its exact output before running it. Committing to a
 * prediction (and then seeing where it was wrong) builds a more accurate
 * mental model than running code and watching.
 */
export function PredictCard({ exercise: ex, context = "lesson-check", onDone, done = false }: { exercise: PredictExercise; context?: AttemptContext; onDone?: (correct: boolean) => void; done?: boolean }) {
  const { refresh } = useApp();
  const [guess, setGuess] = useState("");
  const [checked, setChecked] = useState<null | { correct: boolean }>(null);
  const [trace, setTrace] = useState<TraceResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function check() {
    if (!guess.trim()) return;
    const correct = sameOutput(guess, ex.output);
    setChecked({ correct });
    onDone?.(correct);
    await api("/api/code/attempt", { body: { exerciseId: ex.id, context, language: "python", code: guess, correct, score: correct ? 1 : 0, errorType: correct ? null : "conceptual" } }).catch(() => undefined);
    refresh();
  }

  async function step() {
    setBusy(true);
    try {
      setTrace(await browserRunner.trace(ex.code));
    } finally {
      setBusy(false);
    }
  }

  const expectedLines = normalizeOutput(ex.output).split("\n");
  const guessLines = normalizeOutput(guess).split("\n");

  return (
    <div data-testid="predict">
      <Markdown>{ex.prompt}</Markdown>
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="border border-line">
          <CodeEditor value={ex.code} language="python" readOnly minLines={2} />
        </div>
        <div className="flex flex-col">
          <label className="label" htmlFor={`predict-${ex.id}`}>
            Your prediction: exactly what it prints
          </label>
          <textarea
            id={`predict-${ex.id}`}
            className="field mono mt-2 min-h-[7rem] flex-1 text-[13px]"
            value={guess}
            disabled={!!checked}
            onChange={(e) => setGuess(e.target.value)}
            placeholder={done ? "Answered before. Try it again from memory." : "One line per print()"}
            data-testid="predict-input"
            spellCheck={false}
          />
          {!checked && (
            <button className="btn btn-primary mt-3 self-start" disabled={!guess.trim()} onClick={check} data-testid="predict-check">
              Check prediction
            </button>
          )}
        </div>
      </div>
      {checked && (
        <div className="fade-up mt-5 border border-line" data-testid="predict-result" data-correct={checked.correct ? "true" : "false"}>
          <div className="flex items-center gap-3 border-b border-line px-3 py-2">
            <span className={clsx("text-sm font-medium", checked.correct ? "text-good" : "text-bad")}>{checked.correct ? "Exactly right" : "Not quite"}</span>
            {!checked.correct && <span className="text-xs text-fg-3">Lines that differ are marked. Step through to see why.</span>}
          </div>
          <div className="grid gap-0 md:grid-cols-2">
            <div className="border-b border-line px-3 py-2 md:border-r md:border-b-0">
              <p className="label text-fg-4">Actual output</p>
              <pre className="mono mt-1 text-[12.5px] whitespace-pre-wrap">
                {expectedLines.map((l, i) => (
                  <div key={i} className={clsx(guessLines[i] === l ? "text-fg" : "text-accent")}>
                    {l || " "}
                  </div>
                ))}
              </pre>
            </div>
            <div className="px-3 py-2">
              <p className="label text-fg-4">You said</p>
              <pre className="mono mt-1 text-[12.5px] whitespace-pre-wrap">
                {guessLines.map((l, i) => (
                  <div key={i} className={clsx(expectedLines[i] === l ? "text-fg-2" : "text-bad line-through decoration-bad/40")}>
                    {l || " "}
                  </div>
                ))}
              </pre>
            </div>
          </div>
          {ex.explanation && <Markdown small className="border-t border-line px-3 py-2.5 text-fg-2">{ex.explanation}</Markdown>}
          <div className="flex gap-2 border-t border-line px-3 py-2">
            <button className="btn btn-sm" onClick={step} disabled={busy} data-testid="predict-step">
              {busy ? "Tracing…" : "Step through it"}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setChecked(null);
                setGuess("");
                setTrace(null);
              }}
            >
              Try again
            </button>
          </div>
        </div>
      )}
      {trace && (
        <div className="mt-4">
          <TraceViewer code={ex.code} trace={trace} onClose={() => setTrace(null)} />
        </div>
      )}
    </div>
  );
}
