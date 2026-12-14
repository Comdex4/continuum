"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { EXERCISE_BY_ID } from "@/content/code";
import { useApp } from "../shell/AppProvider";
import { ExerciseWorkspace, type RunnableExercise } from "./ExerciseWorkspace";

/** A run of code exercises for one concept or an interleaved mix. */
export function CodePractice({ title, conceptIds, queue, solved: initiallySolved }: { title: string; conceptIds: string[]; queue: string[]; solved: string[] }) {
  const { setFocus } = useApp();
  const [i, setI] = useState(0);
  const [solved, setSolved] = useState(() => new Set(initiallySolved));
  const ex = EXERCISE_BY_ID[queue[i]] as RunnableExercise;
  useEffect(() => {
    setFocus({ conceptId: ex.conceptId });
    return () => setFocus({});
  }, [ex.conceptId, setFocus]);
  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-24">
      <header className="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-line pt-10 pb-6">
        <div>
          <p className="label">Code practice{conceptIds.length > 1 ? " · interleaved" : ""}</p>
          <h1 className="display mt-2 text-4xl">{title}</h1>
        </div>
        <span className="flex-1" />
        <ol className="flex flex-wrap gap-1" aria-label="Exercises">
          {queue.map((id, j) => (
            <li key={id}>
              <button
                className={clsx("mono h-7 w-7 border text-[11px]", j === i ? "border-fg text-fg" : solved.has(id) ? "border-line-2 text-good" : "border-line text-fg-3 hover:border-line-3")}
                onClick={() => setI(j)}
                title={EXERCISE_BY_ID[id].title}
                aria-current={j === i}
              >
                {solved.has(id) ? "✓" : j + 1}
              </button>
            </li>
          ))}
        </ol>
      </header>
      <div className="mt-8 flex items-center gap-3">
        <h2 className="text-2xl font-medium">{ex.title}</h2>
        <span className="flex-1" />
        <button className="btn btn-ghost btn-sm" disabled={i === 0} onClick={() => setI(i - 1)}>
          ← Previous
        </button>
        <button className="btn btn-sm" disabled={i >= queue.length - 1} onClick={() => setI(i + 1)} data-testid="practice-next">
          Next →
        </button>
      </div>
      <div className="mt-6">
        <ExerciseWorkspace
          key={ex.id}
          exercise={ex}
          context="practice"
          layout="split"
          onVerdict={(e) => {
            if (e.verdict.pass) setSolved((s) => new Set(s).add(ex.id));
          }}
        />
      </div>
      <p className="mt-12 text-xs text-fg-4">
        Solved problems come back in review after a delay; re-solving from scratch is the point. <Link href="/code" className="underline hover:text-fg-3">Back to the track</Link>
      </p>
    </div>
  );
}
