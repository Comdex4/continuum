import { eq } from "drizzle-orm";
import { route } from "@/lib/server/api";
import { getDb, schema } from "@/lib/db/client";

/** Full export of the learner's data (no credentials). */
export const GET = route(async (_req, { userId }) => {
  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId));
  const data = {
    exportedAt: new Date().toISOString(),
    format: "continuum-export/1",
    settings: user?.settings,
    progress: await db.select().from(schema.conceptProgress).where(eq(schema.conceptProgress.userId, userId)),
    attempts: await db.select().from(schema.attempts).where(eq(schema.attempts.userId, userId)),
    reviewLogs: await db.select().from(schema.reviewLogs).where(eq(schema.reviewLogs.userId, userId)),
    paths: await db.select().from(schema.learningPaths).where(eq(schema.learningPaths.userId, userId)),
    notes: await db.select().from(schema.notes).where(eq(schema.notes.userId, userId)),
    flashcards: await db.select().from(schema.flashcards).where(eq(schema.flashcards.userId, userId)),
    documents: await db.select().from(schema.documents).where(eq(schema.documents.userId, userId)),
    exams: await db.select().from(schema.exams).where(eq(schema.exams.userId, userId)),
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="continuum-export.json"' },
  });
});
