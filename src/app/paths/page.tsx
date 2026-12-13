import type { Metadata } from "next";
import { CONCEPTS, COURSE_BY_ID } from "@/content/graph";
import { currentUserId } from "@/lib/server/user";
import { listPaths, pathStatus } from "@/lib/server/paths";
import { isAiAvailable } from "@/lib/ai/server";
import { PathPlanner } from "@/components/paths/PathPlanner";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Paths" };

export default async function PathsPage() {
  const userId = await currentUserId();
  const [paths, ai] = await Promise.all([listPaths(userId), isAiAvailable(userId)]);
  const existing = await Promise.all(
    paths
      .filter((p) => p.status !== "archived")
      .map(async (p) => {
        const s = await pathStatus(userId, p);
        return { id: p.id, goal: p.goal, status: p.status, progress: s.progress, concepts: s.order.length, finish: s.projectedFinish, createdAt: p.createdAt.toISOString() };
      }),
  );
  return (
    <PathPlanner
      ai={ai}
      existing={existing}
      catalogue={CONCEPTS.map((c) => ({ id: c.id, title: c.title, course: COURSE_BY_ID[c.course].name, minutes: c.minutes }))}
    />
  );
}
