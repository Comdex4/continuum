import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import { chunkPages, detectConcepts, paginateText, rankChunks } from "@/lib/documents/text";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const TEXT_TYPES = ["text/plain", "text/markdown", "text/x-markdown", "text/csv", "application/json"];

export async function extractPages(file: File): Promise<{ pages: string[]; mime: string }> {
  const name = file.name.toLowerCase();
  const buf = new Uint8Array(await file.arrayBuffer());
  if (file.type === "application/pdf" || name.endsWith(".pdf")) {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(buf);
    const { text } = await extractText(pdf, { mergePages: false });
    return { pages: text, mime: "application/pdf" };
  }
  if (TEXT_TYPES.includes(file.type) || /\.(txt|md|markdown|csv|json|tex|py|ts|js)$/.test(name)) {
    const mime = /\.(md|markdown)$/.test(name) ? "text/markdown" : file.type && file.type !== "application/octet-stream" ? file.type : "text/plain";
    return { pages: paginateText(new TextDecoder().decode(buf)), mime };
  }
  throw new Error("Unsupported file type. Upload a PDF, Markdown, or plain-text file.");
}

export async function ingestDocument(userId: string, file: File) {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("File is larger than 25 MB.");
  const { pages, mime } = await extractPages(file);
  const full = pages.join("\n\n");
  if (full.trim().length < 20) {
    throw new Error("No extractable text found. Scanned PDFs need OCR, which Continuum doesn't do yet.");
  }
  const chunks = chunkPages(pages);
  const concepts = detectConcepts(full).map((c) => c.conceptId);
  const db = await getDb();
  const [doc] = await db
    .insert(schema.documents)
    .values({
      userId,
      title: guessTitle(file.name, pages[0] ?? ""),
      filename: file.name,
      mime,
      size: file.size,
      pageCount: pages.length,
      conceptIds: concepts,
    })
    .returning();
  for (let i = 0; i < chunks.length; i += 200) {
    await db.insert(schema.documentChunks).values(chunks.slice(i, i + 200).map((c) => ({ documentId: doc.id, ...c })));
  }
  return doc;
}

export async function listDocuments(userId: string) {
  const db = await getDb();
  return db.select().from(schema.documents).where(eq(schema.documents.userId, userId)).orderBy(desc(schema.documents.createdAt));
}

export async function getDocument(userId: string, id: number) {
  const db = await getDb();
  const [doc] = await db.select().from(schema.documents).where(and(eq(schema.documents.userId, userId), eq(schema.documents.id, id)));
  return doc ?? null;
}

export async function documentPages(userId: string, id: number) {
  const doc = await getDocument(userId, id);
  if (!doc) return null;
  const db = await getDb();
  const chunks = await db.select().from(schema.documentChunks).where(eq(schema.documentChunks.documentId, id));
  const pages = new Map<number, string[]>();
  for (const c of chunks.sort((a, b) => a.page - b.page || a.idx - b.idx)) {
    if (!pages.has(c.page)) pages.set(c.page, []);
    pages.get(c.page)!.push(c.text);
  }
  return { doc, pages: [...pages.entries()].map(([page, texts]) => ({ page, text: texts.join("\n\n") })) };
}

export async function searchDocuments(userId: string, query: string, documentIds?: number[], limit = 8) {
  const db = await getDb();
  const docs = await listDocuments(userId);
  const ids = docs.map((d) => d.id).filter((id) => !documentIds || documentIds.includes(id));
  if (!ids.length) return [];
  const chunks = await db.select().from(schema.documentChunks).where(inArray(schema.documentChunks.documentId, ids));
  const titles = new Map(docs.map((d) => [d.id, d.title]));
  return rankChunks(chunks, query, limit).map((c) => ({
    documentId: c.documentId,
    title: titles.get(c.documentId) ?? "",
    page: c.page,
    text: c.text,
    score: c.score,
  }));
}

export async function deleteDocument(userId: string, id: number) {
  const db = await getDb();
  await db.delete(schema.documents).where(and(eq(schema.documents.userId, userId), eq(schema.documents.id, id)));
}

/** A Markdown heading or a short first line beats the file name. */
export function guessTitle(filename: string, firstPage: string): string {
  const heading = firstPage.match(/^\s*#\s+(.{3,120})$/m);
  if (heading) return heading[1].trim();
  return filename.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Untitled document";
}
