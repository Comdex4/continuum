import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CONCEPT_BY_ID, COURSE_BY_ID } from "@/content/graph";
import { currentUserId } from "@/lib/server/user";
import { getPath, pathStatus } from "@/lib/server/paths";
import { allProgress } from "@/lib/server/progress";
import { PathView } from "@/components/paths/PathView";
import { isAiAvailable } from "@/lib/ai/server";
import type { MasteryState } from "@/lib/learning/mastery";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Path" };

export default async function PathPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ placement?: string }> }) {
  const { id } = await params;
  const { placement } = await searchParams;
  const userId = await currentUserId();
  const path = await getPath(userId, Number(id));
  if (!path) notFound();
  const [status, progress, ai] = await Promise.all([pathStatus(userId, path), allProgress(userId), isAiAvailable(userId)]);
  const ids = [...new Set([...status.order, ...path.targets, ...status.schedule.flatMap((d) => d.concepts)])];
  const concepts = Object.fromEntries(
    ids.map((c) => [
      c,
      {
        id: c,
        title: CONCEPT_BY_ID[c]?.title ?? c,
        course: COURSE_BY_ID[CONCEPT_BY_ID[c]?.course]?.name ?? "",
        minutes: CONCEPT_BY_ID[c]?.minutes ?? 30,
        state: (progress[c]?.state ?? "unseen") as MasteryState,
        testedOut: progress[c]?.testedOut ?? false,
      },
    ]),
  );
  const diag = path.diagnostic as { asked: string[]; known: string[] } | null;
  return (
    <PathView
      path={{
        id: path.id,
        goal: path.goal,
        status: path.status,
        targets: path.targets,
        minutesPerDay: path.minutesPerDay,
        deadline: path.deadline?.toISOString() ?? null,
        plannedBy: path.plannedBy,
        rationale: path.rationale,
        createdAt: path.createdAt.toISOString(),
      }}
      status={status}
      concepts={concepts}
      diagnostic={diag ? { asked: diag.asked.length, known: diag.known.length } : null}
      openPlacement={placement === "1" && !diag}
      ai={ai}
    />
  );
}
