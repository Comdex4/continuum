"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { MASTERY_LABELS, type MasteryState } from "@/lib/learning/mastery";
import { MasteryGlyph } from "@/components/MasteryGlyph";
import { PageHeader } from "@/components/ui";

export interface ListConcept {
  id: string;
  title: string;
  summary: string;
  course: string;
  level: number;
  minutes: number;
  prereqs: number;
  authored: boolean;
  instrument: boolean;
  state: MasteryState;
  testedOut: boolean;
  due: boolean;
}

const FILTERS = [
  { id: "all", label: "All" },
  { id: "progress", label: "In progress" },
  { id: "learned", label: "Learned" },
  { id: "due", label: "Due" },
  { id: "new", label: "Not started" },
  { id: "authored", label: "Authored lessons" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

const LEARNED: MasteryState[] = ["familiar", "proficient", "mastered"];

export function ConceptList({
  subjects,
  courses,
  concepts,
}: {
  subjects: { id: string; name: string; description: string }[];
  courses: { id: string; name: string; subject: string; order: number }[];
  concepts: ListConcept[];
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return concepts.filter((c) => {
      if (s && !c.title.toLowerCase().includes(s) && !c.summary.toLowerCase().includes(s)) return false;
      switch (filter) {
        case "progress":
          return c.state !== "unseen" && !LEARNED.includes(c.state);
        case "learned":
          return LEARNED.includes(c.state) || c.testedOut;
        case "due":
          return c.due;
        case "new":
          return c.state === "unseen" && !c.testedOut;
        case "authored":
          return c.authored;
        default:
          return true;
      }
    });
  }, [concepts, q, filter]);
  const learned = concepts.filter((c) => LEARNED.includes(c.state) || c.testedOut).length;

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <PageHeader
        eyebrow="Curriculum"
        title="Every concept, in order"
        lede="The same map as the universe, as a list: subjects, then courses in syllabus order, then concepts by prerequisite depth."
      >
        <div className="flex border border-line-2">
          <Link href="/universe" className="mono px-3 py-1.5 text-[10.5px] tracking-[0.14em] text-fg-3 uppercase hover:text-fg-2">
            Universe
          </Link>
          <span className="mono bg-white/[0.06] px-3 py-1.5 text-[10.5px] tracking-[0.14em] text-fg uppercase">List</span>
        </div>
      </PageHeader>

      <div className="sticky top-12 z-10 -mx-6 flex flex-wrap items-center gap-3 border-b border-line bg-bg/90 px-6 py-3 backdrop-blur">
        <input className="field w-64" placeholder="Filter concepts…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter concepts" />
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button key={f.id} className={clsx("chip", filter === f.id && "chip-on")} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <span className="mono ml-auto text-[11px] text-fg-3">
          {learned}/{concepts.length} learned · showing {shown.length}
        </span>
      </div>

      {subjects.map((s) => {
        const sCourses = courses.filter((c) => c.subject === s.id && shown.some((x) => x.course === c.id));
        if (!sCourses.length) return null;
        return (
          <section key={s.id} className="mt-14">
            <div className="flex items-baseline gap-4">
              <h2 className="display text-4xl">{s.name}</h2>
              <p className="hidden text-sm text-fg-3 md:block">{s.description}</p>
            </div>
            <div className="mt-5 border-t border-line">
              {sCourses.map((c) => (
                <div key={c.id} className="grid gap-x-8 border-b border-line py-5 md:grid-cols-[220px_1fr]">
                  <div>
                    <p className="mono text-[11px] text-fg-4">{String(c.order).padStart(2, "0")}</p>
                    <p className="mt-1 text-[15px] text-fg">{c.name}</p>
                  </div>
                  <ul className="mt-3 md:mt-0">
                    {shown
                      .filter((x) => x.course === c.id)
                      .map((x) => (
                        <li key={x.id}>
                          <Link href={`/learn/${x.id}`} className="group flex items-center gap-3 py-1.5">
                            <MasteryGlyph state={x.state} due={x.due} />
                            <span className="min-w-0 flex-1">
                              <span className="text-[14px] text-fg-2 group-hover:text-fg">{x.title}</span>
                              <span className="ml-3 hidden text-[12.5px] text-fg-4 lg:inline">{x.summary.length > 90 ? x.summary.slice(0, 88) + "…" : x.summary}</span>
                            </span>
                            {x.instrument && <span className="chip">Instrument</span>}
                            <span className={clsx("chip", !x.authored && "opacity-50")} title={x.authored ? "Hand-authored lesson" : "Lesson generated by AI on request"}>
                              {x.authored ? "Authored" : "AI"}
                            </span>
                            <span className="mono w-28 text-right text-[11px] text-fg-4">
                              {x.due ? <span className="text-accent">Due</span> : x.testedOut && x.state === "unseen" ? "Tested out" : MASTERY_LABELS[x.state]}
                            </span>
                            <span className="mono w-14 text-right text-[11px] text-fg-4">{x.minutes}m</span>
                          </Link>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {shown.length === 0 && <p className="mt-16 text-center text-sm text-fg-3">Nothing matches this filter.</p>}
    </div>
  );
}
