import { route } from "@/lib/server/api";
import { exportNotesMarkdown } from "@/lib/server/notes";

export const GET = route(async (_req, { userId }) => {
  const md = await exportNotesMarkdown(userId);
  return new Response(md, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": 'attachment; filename="continuum-notes.md"' },
  });
});
