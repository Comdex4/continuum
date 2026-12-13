import { eq } from "drizzle-orm";
import { route, body } from "@/lib/server/api";
import { getDb, schema } from "@/lib/db/client";

/** Erase learning progress (keeps notes, documents and API keys unless asked). */
export const POST = route(async (req, { userId }) => {
  const { scope } = await body<{ scope: "progress" | "everything" }>(req);
  const db = await getDb();
  await db.delete(schema.attempts).where(eq(schema.attempts.userId, userId));
  await db.delete(schema.conceptProgress).where(eq(schema.conceptProgress.userId, userId));
  await db.delete(schema.reviewLogs).where(eq(schema.reviewLogs.userId, userId));
  await db.delete(schema.learningPaths).where(eq(schema.learningPaths.userId, userId));
  await db.delete(schema.activity).where(eq(schema.activity.userId, userId));
  await db.delete(schema.exams).where(eq(schema.exams.userId, userId));
  if (scope === "everything") {
    await db.delete(schema.notes).where(eq(schema.notes.userId, userId));
    await db.delete(schema.flashcards).where(eq(schema.flashcards.userId, userId));
    await db.delete(schema.documents).where(eq(schema.documents.userId, userId));
    await db.delete(schema.tutorThreads).where(eq(schema.tutorThreads.userId, userId));
    await db.delete(schema.generatedContent).where(eq(schema.generatedContent.userId, userId));
    await db.delete(schema.aiCredentials).where(eq(schema.aiCredentials.userId, userId));
    await db.update(schema.users).set({ settings: {} }).where(eq(schema.users.id, userId));
  }
  return { ok: true };
});
