import { route, body, intParam, HttpError } from "@/lib/server/api";
import { backlinks, deleteNote, flashcardsForNote, getNote, saveNote } from "@/lib/server/notes";

export const GET = route(async (_req, { userId, params }) => {
  const note = await getNote(userId, intParam(params.id));
  if (!note) throw new HttpError(404, "Note not found");
  return { note, backlinks: await backlinks(userId, note), flashcards: await flashcardsForNote(userId, note.id) };
});

export const PUT = route(async (req, { userId, params }) => {
  const n = await body<{ title: string; body: string; folder?: string; conceptIds?: string[] }>(req);
  const note = await saveNote(userId, { ...n, id: intParam(params.id) });
  return { note, backlinks: await backlinks(userId, note), flashcards: await flashcardsForNote(userId, note.id) };
});

export const DELETE = route(async (_req, { userId, params }) => {
  await deleteNote(userId, intParam(params.id));
  return { ok: true };
});
