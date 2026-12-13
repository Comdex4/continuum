import { route } from "@/lib/server/api";
import { searchDocuments } from "@/lib/server/documents";

export const GET = route(async (req, { userId }) => {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";
  const doc = url.searchParams.get("doc");
  return searchDocuments(userId, q, doc ? [Number(doc)] : undefined, 10);
});
