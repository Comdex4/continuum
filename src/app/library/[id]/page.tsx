import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CONCEPT_BY_ID } from "@/content/graph";
import { currentUserId } from "@/lib/server/user";
import { documentPages } from "@/lib/server/documents";
import { DocumentReader } from "@/components/library/DocumentReader";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const userId = await currentUserId();
  const d = await documentPages(userId, Number(id));
  return { title: d?.doc.title ?? "Document" };
}

export default async function DocumentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string; q?: string }> }) {
  const { id } = await params;
  const { page, q } = await searchParams;
  const userId = await currentUserId();
  const d = await documentPages(userId, Number(id));
  if (!d) notFound();
  return (
    <DocumentReader
      doc={{ id: d.doc.id, title: d.doc.title, filename: d.doc.filename, pageCount: d.doc.pageCount, createdAt: d.doc.createdAt.toISOString() }}
      pages={d.pages}
      concepts={d.doc.conceptIds.filter((c) => CONCEPT_BY_ID[c]).map((c) => ({ id: c, title: CONCEPT_BY_ID[c].title }))}
      initialPage={Math.max(1, Number(page) || 1)}
      initialQuery={q ?? ""}
    />
  );
}
