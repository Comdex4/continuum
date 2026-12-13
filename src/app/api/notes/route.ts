import { route, body } from "@/lib/server/api";
import { listNotes, saveNote } from "@/lib/server/notes";

export const GET = route(async (_req, { userId }) => listNotes(userId));

export const POST = route(async (req, { userId }) => {
  const n = await body<{ title: string; body: string; folder?: string; source?: string; conceptIds?: string[] }>(req);
  return saveNote(userId, n);
});
