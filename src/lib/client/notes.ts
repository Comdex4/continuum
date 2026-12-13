"use client";

import { api } from "./api";
import { CONCEPT_BY_ID } from "@/content/graph";

interface NoteRow {
  id: number;
  title: string;
  body: string;
  conceptIds: string[];
}

/** Append a passage to the learner's note for a concept (creating it if needed). */
export async function addToNotes(text: string, conceptId?: string | null, source?: string): Promise<NoteRow> {
  const concept = conceptId ? CONCEPT_BY_ID[conceptId] : null;
  const title = concept ? concept.title : "Inbox";
  const notes = await api<NoteRow[]>("/api/notes");
  const existing = notes.find((n) => n.title === title);
  const quote = `> ${text.trim().replace(/\n/g, "\n> ")}${source ? `\n> — ${source}` : ""}\n`;
  if (existing) {
    const r = await api<{ note: NoteRow }>(`/api/notes/${existing.id}`, { method: "PUT", body: { title, body: `${existing.body.trimEnd()}\n\n${quote}` } });
    return r.note;
  }
  const header = concept ? `Notes on [[${concept.id}]].\n\n` : "";
  return api<NoteRow>("/api/notes", { body: { title, body: `${header}${quote}`, conceptIds: concept ? [concept.id] : [] } });
}
