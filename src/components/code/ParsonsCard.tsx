"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import type { ParsonsExercise } from "@/content/code/types";
import type { AttemptContext } from "@/lib/learning/mastery";
import { api } from "@/lib/client/api";
import { browserRunner } from "@/lib/code/client";
import { judge, type Verdict } from "@/lib/code/judge";
import { Markdown } from "../Markdown";
import { useApp } from "../shell/AppProvider";
import { ErrorView } from "./OutputPanel";

function seeded(n: number, seedText: string) {
  let s = 2166136261;
  for (let i = 0; i < seedText.length; i++) s = Math.imul(s ^ seedText.charCodeAt(i), 16777619);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0;
    const j = s % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

interface Piece {
  key: number;
  text: string;
}

/**
 * Parsons problem: the right lines are given, scrambled (with a distractor or
 * two). Arranging them focuses attention on structure and order without the
 * load of typing syntax from scratch, a good bridge from reading to writing.
 */
export function ParsonsCard({ exercise: ex, context = "lesson-guided", onDone }: { exercise: ParsonsExercise; context?: AttemptContext; onDone?: (correct: boolean) => void }) {
  const { refresh } = useApp();
  const pieces = useMemo<Piece[]>(() => {
    const all = [...ex.lines, ...(ex.distractors ?? [])];
    return seeded(all.length, ex.id).map((i) => ({ key: i, text: all[i] }));
  }, [ex]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [tries, setTries] = useState(0);
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const byKey = new Map(pieces.map((p) => [p.key, p]));
  const pool = pieces.filter((p) => !placed.includes(p.key));

  const move = (i: number, d: -1 | 1) =>
    setPlaced((arr) => {
      const j = i + d;
      if (j < 0 || j >= arr.length) return arr;
      const next = [...arr];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  async function check() {
    setBusy(true);
    try {
      const program = placed.map((k) => byKey.get(k)!.text).join("\n");
      const v = await judge(ex, "python", program, browserRunner, { mode: "submit" });
      setVerdict(v);
      const first = tries === 0;
      setTries((t) => t + 1);
      if (v.pass || tries + 1 >= 3) onDone?.(v.pass);
      if (first || v.pass) {
        await api("/api/code/attempt", { body: { exerciseId: ex.id, context, language: "python", code: program, correct: v.pass, score: v.pass ? 1 : 0, errorType: v.errorType ?? null, hintsUsed: first ? 0 : 1 } }).catch(() => undefined);
        refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const Line = ({ text }: { text: string }) => {
    const indent = text.match(/^ */)![0].length;
    return (
      <span className="mono text-[13px] whitespace-pre text-fg">
        <span className="text-fg-4">{"·".repeat(indent).replace(/····/g, "·   ")}</span>
        {text.trimStart()}
      </span>
    );
  };

  return (
    <div data-testid="parsons">
      <Markdown>{ex.prompt}</Markdown>
      {(ex.distractors?.length ?? 0) > 0 && <p className="mt-2 text-xs text-fg-3">Not every line belongs: {ex.distractors!.length === 1 ? "one is" : `${ex.distractors!.length} are`} a distractor.</p>}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <p className="label">Lines · click to add</p>
          <ul className="mt-2 min-h-24 space-y-1 border border-dashed border-line-2 p-2">
            {pool.map((p) => (
              <li key={p.key}>
                <button className="w-full border border-line bg-bg-1 px-2.5 py-1.5 text-left hover:border-line-3" onClick={() => setPlaced((a) => [...a, p.key])} data-testid="parsons-pool-line">
                  <Line text={p.text} />
                </button>
              </li>
            ))}
            {pool.length === 0 && <li className="px-1 py-2 text-xs text-fg-4">All lines placed.</li>}
          </ul>
        </div>
        <div>
          <p className="label">Your program · top to bottom</p>
          <ol className="mt-2 min-h-24 space-y-1 border border-line-2 bg-bg-1 p-2">
            {placed.map((k, i) => (
              <li key={k} className="group flex items-center gap-1">
                <span className="mono w-5 text-right text-[10px] text-fg-4">{i + 1}</span>
                <button className="flex-1 border border-line bg-bg px-2.5 py-1.5 text-left hover:border-line-3" onClick={() => setPlaced((a) => a.filter((x) => x !== k))} title="Click to remove">
                  <Line text={byKey.get(k)!.text} />
                </button>
                <button className="btn btn-ghost btn-sm px-1.5" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                  ↑
                </button>
                <button className="btn btn-ghost btn-sm px-1.5" onClick={() => move(i, 1)} disabled={i === placed.length - 1} aria-label="Move down">
                  ↓
                </button>
              </li>
            ))}
            {placed.length === 0 && <li className="px-1 py-2 text-xs text-fg-4">Click lines on the left to build the program.</li>}
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-primary" disabled={placed.length === 0 || busy} onClick={check} data-testid="parsons-check">
              {busy ? "Running…" : "Run and check"}
            </button>
            {placed.length > 0 && (
              <button className="btn btn-ghost" onClick={() => setPlaced([])}>
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      {verdict && (
        <div className="fade-up mt-4 border border-line px-3 py-2.5" data-testid="parsons-result" data-pass={verdict.pass ? "true" : "false"}>
          <p className={clsx("text-sm font-medium", verdict.pass ? "text-good" : "text-bad")}>{verdict.pass ? "It runs and prints the right thing." : "Not yet."}</p>
          {!verdict.pass && verdict.error && <ErrorView error={verdict.error} />}
          {!verdict.pass && !verdict.error && (
            <div className="mt-2 grid gap-3 text-[12.5px] md:grid-cols-2">
              <div>
                <p className="label text-fg-4">It printed</p>
                <pre className="mono mt-1 whitespace-pre-wrap text-bad">{String(verdict.tests[0]?.got ?? "") || "(nothing)"}</pre>
              </div>
              <div>
                <p className="label text-fg-4">Expected</p>
                <pre className="mono mt-1 whitespace-pre-wrap text-fg-2">{ex.output}</pre>
              </div>
            </div>
          )}
          {!verdict.pass && tries >= 2 && !revealed && (
            <button className="btn btn-ghost btn-sm mt-3" onClick={() => setRevealed(true)}>
              Show the answer
            </button>
          )}
          {(revealed || verdict.pass) && (
            <pre className="mono mt-3 border-t border-line pt-2 text-[12.5px] whitespace-pre text-fg-2">{ex.lines.join("\n")}</pre>
          )}
          {(revealed || verdict.pass) && ex.explanation && <Markdown small className="mt-2 text-fg-2">{ex.explanation}</Markdown>}
        </div>
      )}
    </div>
  );
}
