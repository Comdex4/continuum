import Link from "next/link";
import { notFound } from "next/navigation";
import { SIM_LIST } from "@/components/sims/meta";
import { CONCEPT_BY_ID } from "@/content/graph";
import { SimClient } from "@/components/sims/SimClient";

export default async function InstrumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = SIM_LIST.find((s) => s.id === id);
  if (!meta) notFound();
  const concept = CONCEPT_BY_ID[meta.conceptId];
  return (
    <div className="mx-auto max-w-6xl px-6 pt-10 pb-24">
      <Link href="/instruments" className="label hover:text-fg-2">← Instruments</Link>
      <div className="mt-6 flex flex-wrap items-end gap-6">
        <div className="flex-1">
          <p className="label">{meta.subject}</p>
          <h1 className="display mt-3 text-5xl md:text-6xl">{meta.title}</h1>
          <p className="mt-4 max-w-2xl text-fg-2">{meta.description}</p>
        </div>
        {concept && (
          <Link href={`/learn/${concept.id}`} className="btn">
            Learn {concept.title} →
          </Link>
        )}
      </div>
      <div className="mt-10">
        <SimClient id={meta.id} />
      </div>
    </div>
  );
}
