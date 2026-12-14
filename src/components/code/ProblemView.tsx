"use client";

import { useEffect } from "react";
import Link from "next/link";
import { EXERCISE_BY_ID } from "@/content/code";
import { useApp } from "../shell/AppProvider";
import { ExerciseWorkspace, type RunnableExercise } from "./ExerciseWorkspace";

type Ref = { id: string; title: string };

/** One problem, LeetCode-style: description and hints on the left, editor and results on the right. */
export function ProblemView({ id, concept, prev, next }: { id: string; concept: Ref; prev: Ref | null; next: Ref | null }) {
  const { setFocus } = useApp();
  const ex = EXERCISE_BY_ID[id] as RunnableExercise;
  useEffect(() => {
    setFocus({ conceptId: concept.id });
    return () => setFocus({});
  }, [concept.id, setFocus]);
  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-24">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pt-8 pb-5">
        <nav className="label flex items-center gap-1.5" aria-label="Breadcrumb">
          <Link href="/code#problems" className="hover:text-fg-2">
            Problems
          </Link>
          <span className="text-fg-4">/</span>
          <Link href={`/learn/${concept.id}`} className="hover:text-fg-2">
            {concept.title}
          </Link>
        </nav>
        <span className="flex-1" />
        {prev && (
          <Link href={`/code/problems/${prev.id}`} className="btn btn-ghost btn-sm" title={prev.title}>
            ← Previous
          </Link>
        )}
        {next && (
          <Link href={`/code/problems/${next.id}`} className="btn btn-ghost btn-sm" title={next.title}>
            Next →
          </Link>
        )}
      </div>
      <h1 className="mt-8 mb-6 text-3xl font-medium tracking-[-0.01em]">{ex.title}</h1>
      <ExerciseWorkspace key={id} exercise={ex} context="practice" layout="split" />
    </div>
  );
}
