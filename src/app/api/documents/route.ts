import { route } from "@/lib/server/api";
import { ingestDocument, listDocuments } from "@/lib/server/documents";

export const GET = route(async (_req, { userId }) => listDocuments(userId));

export const POST = route(async (req, { userId }) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new Error("No file uploaded");
  return ingestDocument(userId, file);
});
