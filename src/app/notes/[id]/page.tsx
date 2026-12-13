import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { currentUserId } from "@/lib/server/user";
import { backlinks, flashcardsForNote, getNote, listNotes } from "@/lib/server/notes";
import { CONCEPTS } from "@/content/graph";
import { NotesWorkspace } from "@/components/notes/NotesWorkspace";
import { toSummary } from "@/lib/notes/summary";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notes" };

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await currentUserId();
  const note = await getNote(userId, Number(id));
  if (!note) notFound();
  const [notes, links, cards] = await Promise.all([listNotes(userId), backlinks(userId, note), flashcardsForNote(userId, note.id)]);
  return (
    <NotesWorkspace
      key={note.id}
      notes={notes.map(toSummary)}
      selected={{
        id: note.id,
        title: note.title,
        body: note.body,
        tags: note.tags,
        conceptIds: note.conceptIds,
        updatedAt: note.updatedAt.toISOString(),
        backlinks: links,
        flashcards: cards.map((c) => ({ id: c.id, front: c.front, due: c.due.toISOString() })),
      }}
      missingTitle={null}
      concepts={CONCEPTS.map((c) => ({ id: c.id, title: c.title }))}
    />
  );
}
