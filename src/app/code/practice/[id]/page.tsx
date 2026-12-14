import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CONCEPT_BY_ID } from "@/content/graph";
import { practiceExercisesFor } from "@/content/code";
import { currentUserId } from "@/lib/server/user";
import { codeExerciseStatus } from "@/lib/server/progress";
import { CodePractice } from "@/components/code/CodePractice";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: id === "mix" ? "Mixed code practice" : `Practice · ${CONCEPT_BY_ID[id]?.title ?? ""}` };
}

/** Practice a concept (or a mix: ?c=a,b,c) with code exercises, unsolved ones first. */
export default async function CodePracticePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ c?: string }> }) {
  const { id } = await params;
  const { c } = await searchParams;
  const ids = id === "mix" ? (c ?? "").split(",").filter((x) => CONCEPT_BY_ID[x]) : [id];
  const pools = ids.map((x) => practiceExercisesFor(x));
  if (!ids.length || pools.every((p) => !p.length)) notFound();
  const status = await codeExerciseStatus(await currentUserId());
  // Unsolved first (easiest first), then solved ones for spaced re-solving; mixes are interleaved.
  const ordered = pools.map((pool) => [...pool].sort((a, b) => Number(!!status[a.id]?.solved) - Number(!!status[b.id]?.solved) || a.difficulty - b.difficulty));
  const queue: string[] = [];
  for (let i = 0; queue.length < pools.flat().length; i++) for (const p of ordered) if (p[i]) queue.push(p[i].id);
  return (
    <CodePractice
      title={id === "mix" ? "Mixed practice" : CONCEPT_BY_ID[id].title}
      conceptIds={ids}
      queue={queue}
      solved={queue.filter((x) => status[x]?.solved)}
    />
  );
}
