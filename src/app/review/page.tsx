import type { Metadata } from "next";
import { inArray } from "drizzle-orm";
import { currentUserId } from "@/lib/server/user";
import { reviewForecast, reviewQueue } from "@/lib/server/progress";
import { dueFlashcards } from "@/lib/server/notes";
import { getDb, schema } from "@/lib/db/client";
import { ReviewSession } from "@/components/review/ReviewSession";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review" };

export default async function ReviewPage() {
  const userId = await currentUserId();
  const [queue, cards, forecast] = await Promise.all([reviewQueue(userId), dueFlashcards(userId, 200), reviewForecast(userId, 14)]);
  const noteIds = [...new Set(cards.map((c) => c.noteId).filter((x): x is number => x != null))];
  const db = await getDb();
  const notes = noteIds.length ? await db.select({ id: schema.notes.id, title: schema.notes.title }).from(schema.notes).where(inArray(schema.notes.id, noteIds)) : [];
  const noteTitle = Object.fromEntries(notes.map((n) => [n.id, n.title]));
  return (
    <ReviewSession
      concepts={queue}
      cards={cards.map((c) => ({ id: c.id, front: c.front, back: c.back, noteId: c.noteId, noteTitle: c.noteId ? (noteTitle[c.noteId] ?? null) : null }))}
      forecast={forecast}
    />
  );
}
