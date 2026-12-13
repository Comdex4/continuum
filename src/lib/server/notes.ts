import "server-only";
import { and, asc, desc, eq, inArray, lte } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import { parseCards, parseLinks, parseTags } from "@/lib/notes/parse";
import { newCard, review, type Grade } from "@/lib/learning/fsrs";
import { getSettings } from "./user";

export type Note = typeof schema.notes.$inferSelect;

const VERSION_INTERVAL_MS = 5 * 60_000;

export async function listNotes(userId: string) {
  const db = await getDb();
  return db.select().from(schema.notes).where(eq(schema.notes.userId, userId)).orderBy(desc(schema.notes.updatedAt));
}

export async function getNote(userId: string, id: number) {
  const db = await getDb();
  const [n] = await db.select().from(schema.notes).where(and(eq(schema.notes.userId, userId), eq(schema.notes.id, id)));
  return n ?? null;
}

export async function backlinks(userId: string, note: Note) {
  const all = await listNotes(userId);
  const t = note.title.toLowerCase();
  return all.filter((n) => n.id !== note.id && n.noteLinks.some((l) => l.toLowerCase() === t)).map((n) => ({ id: n.id, title: n.title }));
}

export async function notesForConcept(userId: string, conceptId: string) {
  const all = await listNotes(userId);
  return all.filter((n) => n.conceptIds.includes(conceptId));
}

async function uniqueTitle(userId: string, title: string, exceptId?: number) {
  const all = await listNotes(userId);
  const taken = new Set(all.filter((n) => n.id !== exceptId).map((n) => n.title.toLowerCase()));
  if (!taken.has(title.toLowerCase())) return title;
  for (let i = 2; ; i++) if (!taken.has(`${title} ${i}`.toLowerCase())) return `${title} ${i}`;
}

export async function saveNote(
  userId: string,
  input: { id?: number; title: string; body: string; folder?: string; source?: string | null; conceptIds?: string[] },
): Promise<Note> {
  const db = await getDb();
  const links = parseLinks(input.body);
  const conceptIds = [...new Set([...(input.conceptIds ?? []), ...links.filter((l) => l.kind === "concept").map((l) => l.target)])];
  const noteLinks = [...new Set(links.filter((l) => l.kind === "note").map((l) => l.target))];
  const tags = parseTags(input.body);
  const title = await uniqueTitle(userId, input.title.trim() || "Untitled", input.id);
  let note: Note;
  if (input.id) {
    const existing = await getNote(userId, input.id);
    if (!existing) throw new Error("Note not found");
    // Version history: snapshot the previous text at most every few minutes.
    if (existing.body !== input.body || existing.title !== title) {
      const [last] = await db
        .select()
        .from(schema.noteVersions)
        .where(eq(schema.noteVersions.noteId, existing.id))
        .orderBy(desc(schema.noteVersions.createdAt))
        .limit(1);
      if (!last || Date.now() - last.createdAt.getTime() > VERSION_INTERVAL_MS) {
        await db.insert(schema.noteVersions).values({ noteId: existing.id, title: existing.title, body: existing.body });
      }
    }
    // Keep explicitly attached concepts that aren't linked in the body.
    const keep = existing.conceptIds.filter((c) => !conceptIds.includes(c) && (input.conceptIds ?? []).includes(c));
    [note] = await db
      .update(schema.notes)
      .set({
        title,
        body: input.body,
        folder: input.folder ?? existing.folder,
        tags,
        conceptIds: [...conceptIds, ...keep],
        noteLinks,
        updatedAt: new Date(),
      })
      .where(and(eq(schema.notes.userId, userId), eq(schema.notes.id, input.id)))
      .returning();
  } else {
    [note] = await db
      .insert(schema.notes)
      .values({ userId, title, body: input.body, folder: input.folder ?? "", tags, conceptIds, noteLinks, source: input.source ?? null })
      .returning();
  }
  await syncFlashcards(userId, note);
  return note;
}

/** Create, update or remove a note's cards, preserving review history for unchanged keys. */
async function syncFlashcards(userId: string, note: Note) {
  const db = await getDb();
  const parsed = parseCards(note.body);
  const existing = await db.select().from(schema.flashcards).where(eq(schema.flashcards.noteId, note.id));
  const byKey = new Map(existing.map((c) => [c.clozeKey, c]));
  const conceptId = note.conceptIds[0] ?? null;
  for (const p of parsed) {
    const e = byKey.get(p.key);
    if (e) {
      if (e.front !== p.front || e.back !== p.back) {
        await db.update(schema.flashcards).set({ front: p.front, back: p.back, conceptId }).where(eq(schema.flashcards.id, e.id));
      }
      byKey.delete(p.key);
    } else {
      const card = newCard();
      await db.insert(schema.flashcards).values({
        userId,
        noteId: note.id,
        conceptId,
        clozeKey: p.key,
        front: p.front,
        back: p.back,
        card,
        due: new Date(card.due),
      });
    }
  }
  const stale = [...byKey.values()].map((c) => c.id);
  if (stale.length) await db.delete(schema.flashcards).where(inArray(schema.flashcards.id, stale));
}

export async function deleteNote(userId: string, id: number) {
  const db = await getDb();
  await db.delete(schema.notes).where(and(eq(schema.notes.userId, userId), eq(schema.notes.id, id)));
}

export async function noteVersions(userId: string, id: number) {
  const note = await getNote(userId, id);
  if (!note) return [];
  const db = await getDb();
  return db.select().from(schema.noteVersions).where(eq(schema.noteVersions.noteId, id)).orderBy(desc(schema.noteVersions.createdAt));
}

export async function dueFlashcards(userId: string, limit = 50) {
  const db = await getDb();
  return db
    .select()
    .from(schema.flashcards)
    .where(and(eq(schema.flashcards.userId, userId), eq(schema.flashcards.suspended, false), lte(schema.flashcards.due, new Date())))
    .orderBy(asc(schema.flashcards.due))
    .limit(limit);
}

export async function flashcardsForNote(userId: string, noteId: number) {
  const db = await getDb();
  return db
    .select()
    .from(schema.flashcards)
    .where(and(eq(schema.flashcards.userId, userId), eq(schema.flashcards.noteId, noteId)));
}

export async function reviewFlashcard(userId: string, id: number, rating: Grade) {
  const db = await getDb();
  const [c] = await db.select().from(schema.flashcards).where(and(eq(schema.flashcards.userId, userId), eq(schema.flashcards.id, id)));
  if (!c) throw new Error("Card not found");
  const settings = await getSettings(userId);
  const after = review(c.card, rating, new Date(), settings.desiredRetention);
  await db.update(schema.flashcards).set({ card: after, due: new Date(after.due) }).where(eq(schema.flashcards.id, id));
  await db.insert(schema.reviewLogs).values({ userId, itemKey: `flashcard:${id}`, rating, before: c.card, after });
  return after;
}

/** Export all notes as a single Markdown bundle (one section per note). */
export async function exportNotesMarkdown(userId: string): Promise<string> {
  const all = await listNotes(userId);
  return all
    .map((n) => {
      const front = [`title: ${JSON.stringify(n.title)}`, `folder: ${JSON.stringify(n.folder)}`, `tags: [${n.tags.join(", ")}]`, `updated: ${n.updatedAt.toISOString()}`];
      return `---\n${front.join("\n")}\n---\n\n${n.body}\n`;
    })
    .join("\n\n");
}
