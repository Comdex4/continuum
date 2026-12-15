"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { LANGUAGES, type CodeLanguage } from "@/content/code/types";
import { MASTERY_LABELS, type MasteryState } from "@/lib/learning/mastery";
import { usePreferredLanguage } from "@/lib/code/prefs";
import { MasteryGlyph } from "../MasteryGlyph";

export interface HubConcept {
  id: string;
  title: string;
  summary: string;
  course: string;
  minutes: number;
  hasLesson: boolean;
  exercises: number;
  solved: number;
  state: MasteryState;
  due: boolean;
  started: boolean;
  completed: boolean;
}

export interface HubProblem {
  id: string;
  title: string;
  conceptId: string;
  difficulty: number;
  tags: string[];
  languages: CodeLanguage[];
  status: "new" | "attempted" | "solved";
}

const DIFF = (d: number) => (d <= 2 ? "Easy" : d === 3 ? "Medium" : "Hard");

/**
 * The coding track: four courses from first program to interview-style
 * algorithms, then a problem set. Everything is done by writing and running
 * code; mastery is tracked per concept like the rest of the universe.
 */
export function CodeHub({ courses, concepts, problems }: { courses: { id: string; name: string; description: string }[]; concepts: HubConcept[]; problems: HubProblem[] }) {
  const [lang, setLang] = usePreferredLanguage();
  const next = concepts.find((c) => c.hasLesson && !c.completed) ?? concepts.find((c) => c.hasLesson && c.state !== "mastered");
  const mastered = concepts.filter((c) => c.state === "mastered").length;
  const due = concepts.filter((c) => c.due);
  const solved = problems.filter((p) => p.status === "solved").length;
  const titleOf = Object.fromEntries(concepts.map((c) => [c.id, c.title]));

  return (
    <div className="mx-auto max-w-[1180px] px-6 pb-32">
      <header className="grid gap-10 border-b border-line pt-14 pb-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <p className="label">Programming · learn by doing</p>
          <h1 className="display mt-4 text-6xl md:text-[80px]">Code</h1>
          <p className="mt-5 max-w-xl text-lg text-fg-2">
            From your first <span className="mono text-[0.92em] text-fg">print()</span> to interview-grade algorithms. Every lesson is mostly doing: run and edit examples, predict output, fix bugs, write
            functions against real tests, and make them fast.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {next && (
              <Link href={`/learn/${next.id}`} className="btn btn-primary" data-testid="code-continue">
                {next.started ? "Continue" : "Start"} · {next.title}
              </Link>
            )}
            <Link href="/code/playground" className="btn">
              Open the playground
            </Link>
            {due.length > 0 && (
              <Link href="/review" className="btn btn-accent">
                {due.length} due for review
              </Link>
            )}
          </div>
        </div>
        <div className="space-y-6">
          <div className="grid grid-cols-3 border border-line">
            <Stat value={`${mastered}/${concepts.length}`} label="Concepts mastered" />
            <Stat value={`${solved}/${problems.length}`} label="Problems solved" />
            <Stat value={String(concepts.reduce((s, c) => s + c.solved, 0))} label="Exercises solved" />
          </div>
          <div>
            <p className="label">Language for problems</p>
            <div className="mt-2 flex flex-wrap gap-1" role="radiogroup" aria-label="Preferred language">
              {(Object.keys(LANGUAGES) as CodeLanguage[]).map((l) => (
                <button key={l} role="radio" aria-checked={lang === l} className={clsx("chip", lang === l && "chip-on")} onClick={() => setLang(l)} data-testid={`pref-${l}`}>
                  {LANGUAGES[l].name}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-fg-3">
              The Python track teaches Python. Algorithm problems can be solved in Python, JavaScript or TypeScript; your choice is remembered.{LANGUAGES[lang].note ? ` ${LANGUAGES[lang].note}` : ""}
            </p>
          </div>
          <p className="text-xs leading-relaxed text-fg-4">
            Code runs in your browser in a sandboxed worker with no network access and a time limit. Python is real CPython (Pyodide), downloaded once (~13 MB) the first time you run something.
          </p>
        </div>
      </header>

      <section className="py-12">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[26px] font-medium tracking-[-0.01em]">The track</h2>
          <span className="label">{concepts.length} concepts · 4 courses</span>
        </div>
        <div className="mt-8 grid gap-x-10 gap-y-12 md:grid-cols-2">
          {courses.map((course, ci) => {
            const list = concepts.filter((c) => c.course === course.id);
            const done = list.filter((c) => c.state === "mastered" || c.state === "proficient").length;
            return (
              <div key={course.id} data-testid="code-course">
                <div className="flex items-baseline gap-3 border-b border-line pb-3">
                  <span className="mono text-xs text-fg-4">{String(ci + 1).padStart(2, "0")}</span>
                  <h3 className="text-lg font-medium">{course.name}</h3>
                  <span className="label ml-auto text-fg-4">
                    {done}/{list.length}
                  </span>
                </div>
                <p className="mt-2 text-sm text-fg-3">{course.description}</p>
                <ol className="mt-4">
                  {list.map((c) => (
                    <li key={c.id} className="border-b border-line last:border-b-0">
                      <Link href={`/learn/${c.id}`} className="group flex items-center gap-3 py-2.5" title={c.summary}>
                        <MasteryGlyph state={c.state} size={11} />
                        <span className={clsx("flex-1 text-[14px]", c.hasLesson ? "text-fg group-hover:text-fg" : "text-fg-3")}>{c.title}</span>
                        {c.due && <span className="label text-accent">Due</span>}
                        {c.exercises > 0 && (
                          <span className="label text-fg-4" title="Exercises solved">
                            {c.solved}/{c.exercises}
                          </span>
                        )}
                        <span className="label w-32 text-right whitespace-nowrap text-fg-4">{c.hasLesson ? (c.state === "unseen" ? "Not started" : MASTERY_LABELS[c.state]) : "Coming soon"}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      </section>

      <ProblemSet problems={problems} titleOf={titleOf} />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="border-r border-line px-4 py-4 last:border-r-0">
      <p className="mono text-2xl text-fg">{value}</p>
      <p className="label mt-1">{label}</p>
    </div>
  );
}

function ProblemSet({ problems, titleOf }: { problems: HubProblem[]; titleOf: Record<string, string> }) {
  const [q, setQ] = useState("");
  const [diff, setDiff] = useState<"all" | "Easy" | "Medium" | "Hard">("all");
  const [status, setStatus] = useState<"all" | "new" | "attempted" | "solved">("all");
  const [topic, setTopic] = useState<string>("all");
  const topics = useMemo(() => [...new Set(problems.map((p) => p.conceptId))], [problems]);
  const shown = problems.filter(
    (p) =>
      (diff === "all" || DIFF(p.difficulty) === diff) &&
      (status === "all" || p.status === status) &&
      (topic === "all" || p.conceptId === topic) &&
      (!q || `${p.title} ${p.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <section className="border-t border-line py-12" id="problems">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="text-[26px] font-medium tracking-[-0.01em]">Problem set</h2>
          <p className="mt-1 max-w-2xl text-sm text-fg-3">Interview-style problems, checked against hidden tests and timed on large inputs: a correct answer that is too slow does not pass.</p>
        </div>
        <span className="label">{problems.length} problems</span>
      </div>
      {problems.length === 0 ? (
        <p className="mt-6 text-sm text-fg-3">No problems yet.</p>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <input className="field w-56" placeholder="Search problems or tags" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search problems" />
            <select className="field" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic">
              <option value="all">All topics</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {titleOf[t] ?? t}
                </option>
              ))}
            </select>
            <div className="flex gap-1">
              {(["all", "Easy", "Medium", "Hard"] as const).map((d) => (
                <button key={d} className={clsx("chip", diff === d && "chip-on")} onClick={() => setDiff(d)}>
                  {d === "all" ? "Any difficulty" : d}
                </button>
              ))}
            </div>
            <div className="flex gap-1">
              {(["all", "new", "attempted", "solved"] as const).map((s) => (
                <button key={s} className={clsx("chip", status === s && "chip-on")} onClick={() => setStatus(s)}>
                  {s === "all" ? "Any status" : s[0].toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            {shown.find((p) => p.status !== "solved") && (
              <Link href={`/code/problems/${shown.find((p) => p.status !== "solved")!.id}`} className="btn ml-auto" data-testid="next-unsolved">
                Next unsolved →
              </Link>
            )}
          </div>
          <table className="mt-5 w-full text-left text-sm" data-testid="problem-table">
            <thead>
              <tr className="border-b border-line">
                <th className="label w-10 py-2 font-normal"></th>
                <th className="label py-2 font-normal">Problem</th>
                <th className="label hidden py-2 font-normal md:table-cell">Topic</th>
                <th className="label hidden py-2 font-normal lg:table-cell">Tags</th>
                <th className="label py-2 text-right font-normal">Difficulty</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className="border-b border-line hover:bg-bg-1">
                  <td className="py-2.5">
                    <span className={clsx("mono text-xs", p.status === "solved" ? "text-good" : p.status === "attempted" ? "text-accent" : "text-fg-4")} title={p.status}>
                      {p.status === "solved" ? "✓" : p.status === "attempted" ? "◐" : "○"}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <Link href={`/code/problems/${p.id}`} className="text-fg hover:underline">
                      {p.title}
                    </Link>
                  </td>
                  <td className="hidden py-2.5 text-fg-3 md:table-cell">{titleOf[p.conceptId]}</td>
                  <td className="hidden py-2.5 lg:table-cell">
                    <span className="text-xs text-fg-4">{p.tags.join(" · ")}</span>
                  </td>
                  <td className={clsx("py-2.5 text-right text-xs", p.difficulty <= 2 ? "text-good" : p.difficulty === 3 ? "text-accent" : "text-bad")}>{DIFF(p.difficulty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <p className="mt-4 text-sm text-fg-3">No problems match these filters.</p>}
        </>
      )}
    </section>
  );
}
