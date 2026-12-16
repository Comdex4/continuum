import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { CONCEPTS, COURSE_BY_ID } from "@/content/graph";
import { templatesFor } from "@/content/lessons";
import { currentUserId } from "@/lib/server/user";
import { allProgress } from "@/lib/server/progress";
import { getDb, schema } from "@/lib/db/client";
import { ExamBuilder } from "@/components/exams/ExamBuilder";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Practice exams" };

/** A timed exam whose clock has run out without a submission. */
function timedOut(e: { submittedAt: Date | null; startedAt: Date; config: unknown }) {
  const minutes = (e.config as { minutes?: number } | null)?.minutes ?? 0;
  return !e.submittedAt && minutes > 0 && Date.now() > e.startedAt.getTime() + minutes * 60_000;
}

export default async function ExamsPage() {
  const userId = await currentUserId();
  const db = await getDb();
  const [progress, exams] = await Promise.all([
    allProgress(userId),
    db.select().from(schema.exams).where(eq(schema.exams.userId, userId)).orderBy(desc(schema.exams.startedAt)).limit(30),
  ]);
  const concepts = CONCEPTS.filter((c) => templatesFor(c.id).length).map((c) => ({
    id: c.id,
    title: c.title,
    course: COURSE_BY_ID[c.course].name,
    started: (progress[c.id]?.state ?? "unseen") !== "unseen",
  }));
  return (
    <ExamBuilder
      concepts={concepts}
      past={exams.map((e) => ({
        id: e.id,
        title: e.title,
        items: e.items.length,
        score: e.score,
        startedAt: e.startedAt.toISOString(),
        submittedAt: e.submittedAt?.toISOString() ?? null,
        expired: timedOut(e),
      }))}
    />
  );
}
