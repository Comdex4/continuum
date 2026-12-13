import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUserId } from "@/lib/server/user";
import { listNotes } from "@/lib/server/notes";
import { CONCEPTS } from "@/content/graph";
import { NotesWorkspace } from "@/components/notes/NotesWorkspace";
import { toSummary } from "@/lib/notes/summary";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notes" };

export default async function NotesIndex({ searchParams }: { searchParams: Promise<{ title?: string }> }) {
  const { title } = await searchParams;
  const userId = await currentUserId();
  const notes = await listNotes(userId);
  if (title) {
    const hit = notes.find((n) => n.title.toLowerCase() === title.toLowerCase());
    if (hit) redirect(`/notes/${hit.id}`);
  }
  return (
    <NotesWorkspace
      notes={notes.map(toSummary)}
      selected={null}
      missingTitle={title ?? null}
      concepts={CONCEPTS.map((c) => ({ id: c.id, title: c.title }))}
    />
  );
}
