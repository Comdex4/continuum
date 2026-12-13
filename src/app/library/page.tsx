import type { Metadata } from "next";
import { CONCEPT_BY_ID } from "@/content/graph";
import { currentUserId } from "@/lib/server/user";
import { listDocuments } from "@/lib/server/documents";
import { isAiAvailable } from "@/lib/ai/server";
import { LibraryIndex } from "@/components/library/LibraryIndex";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Library" };

export default async function LibraryPage() {
  const userId = await currentUserId();
  const [docs, ai] = await Promise.all([listDocuments(userId), isAiAvailable(userId)]);
  return (
    <LibraryIndex
      ai={ai}
      docs={docs.map((d) => ({
        id: d.id,
        title: d.title,
        filename: d.filename,
        mime: d.mime,
        size: d.size,
        pageCount: d.pageCount,
        createdAt: d.createdAt.toISOString(),
        concepts: d.conceptIds.filter((c) => CONCEPT_BY_ID[c]).map((c) => ({ id: c, title: CONCEPT_BY_ID[c].title })),
      }))}
    />
  );
}
