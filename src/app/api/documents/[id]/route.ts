import { route, intParam, HttpError } from "@/lib/server/api";
import { deleteDocument, documentPages } from "@/lib/server/documents";

export const GET = route(async (_req, { userId, params }) => {
  const d = await documentPages(userId, intParam(params.id));
  if (!d) throw new HttpError(404, "Document not found");
  return d;
});

export const DELETE = route(async (_req, { userId, params }) => {
  await deleteDocument(userId, intParam(params.id));
  return { ok: true };
});
