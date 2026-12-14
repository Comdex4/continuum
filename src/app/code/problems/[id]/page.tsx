import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { EXERCISE_BY_ID, PROBLEM_SET } from "@/content/code";
import { CONCEPT_BY_ID } from "@/content/graph";
import { ProblemView } from "@/components/code/ProblemView";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: EXERCISE_BY_ID[id]?.title ?? "Problem" };
}

export default async function ProblemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ex = EXERCISE_BY_ID[id];
  if (!ex || (ex.type !== "function" && ex.type !== "class" && ex.type !== "program")) notFound();
  const i = PROBLEM_SET.findIndex((p) => p.id === id);
  return (
    <ProblemView
      id={id}
      concept={{ id: ex.conceptId, title: CONCEPT_BY_ID[ex.conceptId].title }}
      prev={i > 0 ? { id: PROBLEM_SET[i - 1].id, title: PROBLEM_SET[i - 1].title } : null}
      next={i >= 0 && i < PROBLEM_SET.length - 1 ? { id: PROBLEM_SET[i + 1].id, title: PROBLEM_SET[i + 1].title } : null}
    />
  );
}
