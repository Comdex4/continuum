import Link from "next/link";
import type { Metadata } from "next";
import { SIM_LIST } from "@/components/sims/meta";
import { CONCEPT_BY_ID } from "@/content/graph";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Instruments" };

export default function InstrumentsPage() {
  const groups = [...new Set(SIM_LIST.map((s) => s.subject))];
  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <PageHeader eyebrow="Instruments" title="Simulations you can interrogate" lede="Each instrument states its model and assumptions. Analytic instruments compute closed-form solutions; numerical ones integrate the equations; illustrative ones say so." />
      {groups.map((g) => (
        <section key={g} className="mt-12">
          <p className="label">{g}</p>
          <div className="mt-4 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {SIM_LIST.filter((s) => s.subject === g).map((s) => (
              <Link key={s.id} href={`/instruments/${s.id}`} className="group bg-bg p-6 transition-colors hover:bg-bg-1">
                <p className="label">{s.model === "exact" ? "Analytic" : s.model === "numerical" ? "Numerical" : "Illustrative"}</p>
                <h2 className="display mt-3 text-3xl group-hover:text-white">{s.title}</h2>
                <p className="mt-3 text-sm text-fg-2">{s.description}</p>
                <p className="label mt-6 text-fg-4 group-hover:text-fg-3">Concept · {CONCEPT_BY_ID[s.conceptId]?.title} →</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
