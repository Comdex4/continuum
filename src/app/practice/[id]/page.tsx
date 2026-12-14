import { notFound, redirect } from "next/navigation";
import { isCodeConcept, practiceExercisesFor } from "@/content/code";
import type { Metadata } from "next";
import { CONCEPT_BY_ID } from "@/content/graph";
import { templatesFor } from "@/content/lessons";
import { currentUserId } from "@/lib/server/user";
import { allProgress } from "@/lib/server/progress";
import { PracticeSession } from "@/components/practice/PracticeSession";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: id === "mix" ? "Mixed practice" : `Practice · ${CONCEPT_BY_ID[id]?.title ?? ""}` };
}

export default async function PracticePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ c?: string; n?: string }> }) {
  const { id } = await params;
  const { c, n } = await searchParams;
  if (id !== "mix" && isCodeConcept(id) && practiceExercisesFor(id).length) redirect(`/code/practice/${id}`);
  const ids = id === "mix" ? (c ?? "").split(",").filter((x) => CONCEPT_BY_ID[x] && templatesFor(x).length) : [id];
  if (!ids.length || (id !== "mix" && !CONCEPT_BY_ID[id])) notFound();
  const userId = await currentUserId();
  const progress = await allProgress(userId);
  const concepts = ids.map((x) => ({
    id: x,
    title: CONCEPT_BY_ID[x].title,
    hasProblems: templatesFor(x).length > 0,
    accuracy: progress[x]?.profile.accuracy ?? null,
    state: progress[x]?.state ?? "unseen",
  }));
  return <PracticeSession mode={id === "mix" ? "mix" : "single"} concepts={concepts} length={Math.min(30, Math.max(3, Number(n) || 8))} />;
}
