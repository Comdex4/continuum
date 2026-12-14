import type { Metadata } from "next";
import { CONCEPTS, COURSES, SUBJECTS } from "@/content/graph";
import { LESSONS } from "@/content/lessons";
import { CODE_LESSONS } from "@/content/code";
import { currentUserId } from "@/lib/server/user";
import { allProgress } from "@/lib/server/progress";
import { activePath, pathStatus } from "@/lib/server/paths";
import { computeLayout } from "@/lib/universe/layout";
import { UniverseClient, type UniverseData } from "@/components/universe/UniverseClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Universe" };

export default async function UniversePage({ searchParams }: { searchParams: Promise<{ focus?: string }> }) {
  const { focus } = await searchParams;
  const userId = await currentUserId();
  const [progress, path] = await Promise.all([allProgress(userId), activePath(userId)]);
  const status = path ? await pathStatus(userId, path) : null;
  const layout = computeLayout();
  const now = Date.now();
  const data: UniverseData = {
    layout,
    subjects: SUBJECTS.map((s) => ({ id: s.id, name: s.name })),
    courses: COURSES.map((c) => ({ id: c.id, name: c.name, subject: c.subject, order: c.order })),
    concepts: CONCEPTS.map((c) => {
      const p = progress[c.id];
      return {
        id: c.id,
        title: c.title,
        course: c.course,
        summary: c.summary,
        prereqs: c.prereqs,
        level: c.level,
        minutes: c.minutes,
        authored: !!LESSONS[c.id] || !!CODE_LESSONS[c.id],
        state: p?.state ?? "unseen",
        testedOut: p?.testedOut ?? false,
        due: !!p?.due && new Date(p.due).getTime() <= now,
        retrievability: p?.retrievability ?? null,
      };
    }),
    path: path && status ? { id: path.id, goal: path.goal, order: status.order, next: status.next, progress: status.progress } : null,
    focus: focus ?? null,
  };
  return <UniverseClient data={data} />;
}
