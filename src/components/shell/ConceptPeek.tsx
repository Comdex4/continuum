"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client/api";
import type { Concept, Course } from "@/content/types";
import { MASTERY_DESCRIPTIONS, MASTERY_LABELS, type MasteryState } from "@/lib/learning/mastery";
import type { ConceptProgressView } from "@/lib/server/progress";
import { Drawer, CloseButton } from "./Drawer";
import { MasteryGlyph } from "../MasteryGlyph";
import { Markdown } from "../Markdown";
import { useApp } from "./AppProvider";

interface PeekData {
  concept: Concept;
  course: Course;
  progress: ConceptProgressView | null;
  prereqs: { id: string; title: string; state: MasteryState }[];
  dependents: { id: string; title: string; state: MasteryState }[];
  missing: { id: string; title: string; state: MasteryState }[];
  hasLesson: boolean;
  practiceCount: number;
  notes: { id: number; title: string }[];
}

/** Concept peek: any concept, one click away, with a breadcrumb trail of where you came from. */
export function ConceptPeek({ stack, onStack }: { stack: string[]; onStack: (s: string[]) => void }) {
  const id = stack.at(-1);
  const [data, setData] = useState<PeekData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { openTutor } = useApp();

  useEffect(() => {
    if (!id) return;
    setData(null);
    setError(null);
    api<PeekData>(`/api/concepts/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  const go = (next: string) => onStack([...stack, next]);
  const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${Math.round(v * 100)}%`);

  return (
    <Drawer open={!!id} onClose={() => onStack([])} label="Concept">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <div className="mono flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-[10px] tracking-[0.1em] text-fg-3 uppercase">
          {stack.map((s, i) => (
            <span key={`${s}-${i}`} className="flex shrink-0 items-center gap-1">
              {i > 0 && <span className="text-fg-4">/</span>}
              <button onClick={() => onStack(stack.slice(0, i + 1))} className={i === stack.length - 1 ? "text-fg-2" : "hover:text-fg-2"}>
                {s.replace(/-/g, " ")}
              </button>
            </span>
          ))}
        </div>
        <CloseButton onClick={() => onStack([])} />
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {error && <p className="text-bad text-sm">{error}</p>}
        {!data && !error && <p className="label pulse-dot">Loading</p>}
        {data && (
          <div className="fade-up space-y-7">
            <div>
              <p className="label">{data.course.name} · Level {data.concept.level}</p>
              <h2 className="display mt-2 text-4xl">{data.concept.title}</h2>
              <Markdown className="mt-3" small>
                {data.concept.summary}
              </Markdown>
            </div>
            <div className="grid grid-cols-3 border-y border-line">
              <Stat label="State">
                <span className="flex items-center gap-2">
                  <MasteryGlyph state={data.progress?.state ?? "unseen"} due={!!data.progress?.due && new Date(data.progress.due) <= new Date()} />
                  {MASTERY_LABELS[data.progress?.state ?? "unseen"]}
                </span>
              </Stat>
              <Stat label="Accuracy">{pct(data.progress?.profile.accuracy)}</Stat>
              <Stat label="Recall now">{pct(data.progress?.retrievability)}</Stat>
            </div>
            <p className="text-fg-3 -mt-4 text-xs">{MASTERY_DESCRIPTIONS[data.progress?.state ?? "unseen"]}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/learn/${data.concept.id}`} className="btn btn-primary">
                {data.hasLesson ? (data.progress?.lessonCompletedAt ? "Revisit lesson" : "Start lesson") : "Learn"}
              </Link>
              {data.practiceCount > 0 && (
                <Link href={`/practice/${data.concept.id}`} className="btn">
                  Practice
                </Link>
              )}
              <button className="btn" onClick={() => openTutor({ conceptId: data.concept.id })}>
                Ask tutor
              </button>
              <Link href={`/universe?focus=${data.concept.id}`} className="btn btn-ghost">
                Locate in universe
              </Link>
            </div>
            {data.missing.length > 0 && (
              <Section title={`Missing prerequisites · ${data.missing.length}`} accent>
                <ConceptList items={data.missing} onPick={go} />
              </Section>
            )}
            <Section title="Builds on">{data.prereqs.length ? <ConceptList items={data.prereqs} onPick={go} /> : <p className="text-fg-3 text-sm">A starting point.</p>}</Section>
            <Section title="Leads to">{data.dependents.length ? <ConceptList items={data.dependents} onPick={go} /> : <p className="text-fg-3 text-sm">A frontier concept.</p>}</Section>
            {data.notes.length > 0 && (
              <Section title="Your notes">
                <ul className="space-y-1">
                  {data.notes.map((n) => (
                    <li key={n.id}>
                      <Link href={`/notes/${n.id}`} className="link text-sm">
                        {n.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-r border-line px-3 py-3 last:border-r-0">
      <p className="label">{label}</p>
      <div className="mt-1.5 text-sm">{children}</div>
    </div>
  );
}

function Section({ title, children, accent }: { title: string; children: React.ReactNode; accent?: boolean }) {
  return (
    <div>
      <p className={accent ? "label text-accent" : "label"}>{title}</p>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

function ConceptList({ items, onPick }: { items: { id: string; title: string; state: MasteryState }[]; onPick: (id: string) => void }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((p) => (
        <li key={p.id}>
          <button onClick={() => onPick(p.id)} className="group flex w-full items-center gap-3 py-2 text-left text-sm">
            <MasteryGlyph state={p.state} />
            <span className="flex-1 text-fg-2 group-hover:text-fg">{p.title}</span>
            <span className="text-fg-4 group-hover:text-fg-3">→</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
