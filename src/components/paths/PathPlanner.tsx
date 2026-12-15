"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { api, ApiError } from "@/lib/client/api";
import type { PathPreview } from "@/lib/server/paths";
import type { GoalInterpretation } from "@/app/api/plan-goal/route";
import { PageHeader } from "@/components/ui";

interface CatalogueItem {
  id: string;
  title: string;
  course: string;
  minutes: number;
}

interface Existing {
  id: number;
  goal: string;
  status: string;
  progress: number;
  concepts: number;
  finish: string | null;
  createdAt: string;
}

const EXAMPLES = [
  "My research project: simulate supersonic flow through an engine inlet with CFD and compare the shock positions to oblique-shock theory",
  "Write a Python solver for laminar pipe flow and validate it against the Poiseuille solution",
  "Understand how aircraft wings generate lift",
  "Learn the Navier–Stokes equations from scratch",
  "Get comfortable with the Reynolds number before my fluids exam",
  "Write my first computational fluid dynamics solver",
];

const PACE = [15, 30, 45, 60, 90];

export function PathPlanner({
  ai,
  existing,
  catalogue,
  initial,
}: {
  ai: boolean;
  existing: Existing[];
  catalogue: CatalogueItem[];
  initial: { goal: string; targets: string[] } | null;
}) {
  const router = useRouter();
  const byId = useMemo(() => Object.fromEntries(catalogue.map((c) => [c.id, c])), [catalogue]);
  const [goal, setGoal] = useState(initial?.goal ?? "");
  const [minutes, setMinutes] = useState(45);
  const [deadline, setDeadline] = useState("");
  const [useAi, setUseAi] = useState(ai);
  const [targets, setTargets] = useState<string[] | null>(null);
  const [meta, setMeta] = useState<{ plannedBy: "graph" | "ai"; rationale?: string; note?: string; evidence?: Record<string, string[]>; uncovered?: string[] } | null>(null);
  const [openMilestone, setOpenMilestone] = useState<number | null>(null);
  const [preview, setPreview] = useState<PathPreview | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState("");
  const [topics, setTopics] = useState<string[]>([]);
  const [newTopic, setNewTopic] = useState("");

  const runPreview = async (ts: string[], m = meta) => {
    setBusy("Laying out the route…");
    setError(null);
    try {
      const p = await api<PathPreview>("/api/paths/preview", {
        method: "POST",
        body: { goal, targets: ts, minutesPerDay: minutes, deadline: deadline || null, rationale: m?.rationale, plannedBy: m?.plannedBy },
      });
      setPreview(p);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
      setPreview(null);
    } finally {
      setBusy(null);
    }
  };

  const interpret = async () => {
    if (!goal.trim()) return;
    setBusy(useAi ? "Interpreting your goal…" : "Matching your goal to the catalogue…");
    setError(null);
    setPreview(null);
    try {
      const r = await api<GoalInterpretation>("/api/plan-goal", {
        method: "POST",
        body: { goal, useAi },
      });
      if (!r.targets.length) {
        setTargets([]);
        setMeta(r);
        setTopics(r.uncovered ?? []);
        setError("Nothing in the catalogue matched. Name a topic (e.g. “boundary layers”) or add a destination below.");
        setBusy(null);
        return;
      }
      setTargets(r.targets);
      setMeta(r);
      setTopics(r.uncovered ?? []);
      if (r.minutesPerDay && !deadline) setMinutes(r.minutesPerDay);
      await runPreview(r.targets, r);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
      setBusy(null);
    }
  };

  const create = async () => {
    if (!preview || !targets) return;
    setBusy("Saving…");
    try {
      const p = await api<{ id: number }>("/api/paths", {
        method: "POST",
        body: {
          goal,
          targets,
          minutesPerDay: preview.minutesPerDay,
          deadline: deadline || null,
          plannedBy: preview.plannedBy,
          rationale: preview.rationale,
          topics,
        },
      });
      router.push(`/paths/${p.id}?placement=1`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
      setBusy(null);
    }
  };

  // Arriving with explicit destinations (e.g. from a document): preview straight away.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || !initial?.targets.length) return;
    prefilled.current = true;
    const ts = initial.targets.filter((t) => byId[t]);
    const m = { plannedBy: "graph" as const, rationale: "Built from the concepts detected in a document in your library." };
    setTargets(ts);
    setMeta(m);
    runPreview(ts, m);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addable = adding.trim()
    ? catalogue.filter((c) => !targets?.includes(c.id) && (c.title.toLowerCase().includes(adding.toLowerCase()) || c.course.toLowerCase().includes(adding.toLowerCase()))).slice(0, 6)
    : [];

  const addTopic = () => {
    const t = newTopic.trim().replace(/\s+/g, " ");
    if (t && !topics.some((x) => x.toLowerCase() === t.toLowerCase())) setTopics([...topics, t].slice(0, 20));
    setNewTopic("");
  };

  const days = preview?.schedule.length ?? 0;
  const finish = preview?.schedule.at(-1)?.date;

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <PageHeader
        eyebrow="Paths"
        title="What are you working toward?"
        lede="Describe a goal in your own words: an exam, a skill, or a whole research project. Continuum finds the concepts it needs, adds every prerequisite you haven’t shown you know, orders them into milestones with a checkpoint exam each, and schedules the work around spaced review. It also tells you what your goal needs that it doesn’t teach."
      />

      <section className="mt-10 grid gap-px border border-line bg-line lg:grid-cols-[1fr_300px]">
        <div className="bg-bg p-6">
          <label className="label" htmlFor="goal">
            Goal
          </label>
          <textarea
            id="goal"
            className="field mt-3 min-h-[120px] w-full resize-y text-[16px] leading-relaxed"
            placeholder="e.g. For my research project I need to model turbulent flow over a wing in CFD and read papers on RANS models. Paste your project summary here if you like."
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) interpret();
            }}
          />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {EXAMPLES.map((x) => (
              <button key={x} className="chip normal-case tracking-normal" onClick={() => setGoal(x)}>
                {x}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-5 bg-bg p-6">
          <div>
            <p className="label">Minutes per day</p>
            <div className="mt-3 flex border border-line-2">
              {PACE.map((m) => (
                <button key={m} className={clsx("mono flex-1 py-1.5 text-[12px]", minutes === m ? "bg-fg text-bg" : "text-fg-3 hover:text-fg")} onClick={() => setMinutes(m)}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="deadline">
              Deadline <span className="text-fg-4">· optional</span>
            </label>
            <input id="deadline" type="date" className="field mt-3 w-full" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <label className={clsx("flex items-start gap-2.5 text-[12.5px] leading-snug", ai ? "text-fg-2" : "text-fg-4")}>
            <input type="checkbox" className="mt-0.5 accent-white" checked={useAi && ai} disabled={!ai} onChange={(e) => setUseAi(e.target.checked)} />
            <span>
              Interpret with AI
              <span className="block text-fg-4">{ai ? "Better with vague goals. Falls back to keyword matching." : "Connect a model in Settings. Keyword matching is used."}</span>
            </span>
          </label>
          <button className="btn btn-primary mt-auto justify-center" disabled={!goal.trim() || !!busy} onClick={interpret}>
            {busy ?? "Map the route"}
          </button>
        </div>
      </section>

      {error && <p className="mt-4 border-l border-bad pl-3 text-[13px] text-bad">{error}</p>}

      {targets && (
        <section className="mt-10">
          <div className="flex flex-wrap items-center gap-2">
            <p className="label mr-2">Destination{targets.length > 1 ? "s" : ""}</p>
            {targets.map((t) => (
              <span key={t} className="chip text-fg" title={meta?.evidence?.[t]?.length ? `Matched: ${meta.evidence[t].join(", ")}` : undefined}>
                {byId[t]?.title ?? t}
                {meta?.evidence?.[t]?.length ? <span className="text-fg-4 normal-case tracking-normal">· “{meta.evidence[t].slice(0, 2).join("”, “")}”</span> : null}
                <button
                  className="text-fg-4 hover:text-fg"
                  aria-label={`Remove ${byId[t]?.title}`}
                  onClick={() => {
                    const ts = targets.filter((x) => x !== t);
                    setTargets(ts);
                    if (ts.length) runPreview(ts);
                    else setPreview(null);
                  }}
                >
                  ✕
                </button>
              </span>
            ))}
            <div className="relative">
              <input className="field h-7 w-48 py-0 text-[12px]" placeholder="+ add destination" value={adding} onChange={(e) => setAdding(e.target.value)} />
              {addable.length > 0 && (
                <ul className="absolute top-full left-0 z-10 mt-1 w-72 border border-line-2 bg-bg-1">
                  {addable.map((c) => (
                    <li key={c.id}>
                      <button
                        className="block w-full px-3 py-2 text-left text-[13px] hover:bg-white/[0.04]"
                        onClick={() => {
                          const ts = [...targets, c.id];
                          setTargets(ts);
                          setAdding("");
                          runPreview(ts);
                        }}
                      >
                        {c.title} <span className="text-fg-4">· {c.course}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          {meta?.note && <p className="mono mt-3 text-[11px] text-fg-4">{meta.note}</p>}
          <div className="mt-5 max-w-3xl border-l border-accent pl-3">
            <p className="text-[13px] text-fg-2">
              Beyond the catalogue
              <span className="ml-2 text-fg-4">{topics.length ? "· your goal mentions these, and Continuum doesn’t teach them" : "· nothing detected; add any topic your project needs"}</span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {topics.map((t) => (
                <span key={t} className="chip normal-case tracking-normal text-fg-2">
                  {t}
                  <button className="text-fg-4 hover:text-fg" aria-label={`Remove ${t}`} onClick={() => setTopics(topics.filter((x) => x !== t))}>
                    ✕
                  </button>
                </span>
              ))}
              <input
                className="field h-7 w-52 py-0 text-[12px]"
                placeholder="+ add a topic (e.g. PIV)"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addTopic();
                }}
                onBlur={addTopic}
              />
            </div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-fg-4">
              They become steps in your plan that you tick off yourself. {ai ? "With your AI provider connected, each can get a drafted lesson (unreviewed, so check it against a textbook or paper)." : "Connect an AI provider in Settings to draft a lesson for each; otherwise study them from your own sources and upload papers to the Library."}
            </p>
          </div>
        </section>
      )}

      {preview && (
        <section className="fade-up mt-6 border border-line">
          <div className="grid gap-px border-b border-line bg-line md:grid-cols-4">
            {[
              { k: "Lessons · milestones", v: `${preview.plan.order.length} · ${preview.milestones.length}` },
              { k: "Already known", v: preview.plan.known.length },
              { k: "Estimated time", v: `${Math.round(preview.plan.totalMinutes / 60)} h` },
              { k: "Finish", v: finish ? `${new Date(finish).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ${days} days` : "—" },
            ].map((s) => (
              <div key={s.k} className="bg-bg px-5 py-4">
                <p className="label">{s.k}</p>
                <p className="mono mt-2 text-2xl text-fg">{s.v}</p>
              </div>
            ))}
          </div>
          <div className="px-6 py-5">
            <p className="flex items-center gap-2">
              <span className="chip">{preview.plannedBy === "ai" ? "AI-interpreted" : "Graph-matched"}</span>
              <span className="mono text-[11px] text-fg-4">{preview.minutesPerDay} min/day</span>
            </p>
            <p className="mt-3 max-w-3xl text-[14px] leading-relaxed text-fg-2">{preview.rationale}</p>
          </div>
          <ol className="border-t border-line">
            {preview.milestones.map((m) => {
              const open = openMilestone === m.index;
              return (
                <li key={m.index} className="border-b border-line last:border-b-0">
                  <button className="grid w-full grid-cols-[40px_1fr_auto] items-start gap-4 px-6 py-4 text-left hover:bg-white/[0.02]" onClick={() => setOpenMilestone(open ? null : m.index)} aria-expanded={open}>
                    <span className="mono pt-1 text-[11px] text-fg-4">{String(m.index + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="text-[15px] text-fg">
                        {m.title}
                        {m.targets.length > 0 && <span className="ml-2 text-[11px] text-accent">◆ destination</span>}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-fg-4">{m.courses.join(" · ")}</span>
                      {m.outcome && <span className="mt-1.5 block max-w-3xl text-[13px] leading-relaxed text-fg-3">{m.outcome}</span>}
                    </span>
                    <span className="mono pt-1 text-right text-[11px] text-fg-4">
                      {m.concepts.length} lessons · ~{Math.max(1, Math.round(m.minutes / 60))} h
                      <span className="block">{open ? "▴" : "▾"}</span>
                    </span>
                  </button>
                  {open && (
                    <ol className="pb-3">
                      {m.concepts.map((id) => (
                        <li key={id} className="grid grid-cols-[40px_1fr_auto] items-center gap-4 px-6 py-1.5 pl-[88px]">
                          <span />
                          <Link href={`/learn/${id}`} className="text-[13.5px] text-fg-2 hover:text-fg">
                            {byId[id]?.title}
                            {preview.plan.targets.includes(id) && <span className="ml-2 text-[11px] text-accent">◆</span>}
                            <span className="ml-3 text-[12px] text-fg-4">{byId[id]?.course}</span>
                          </Link>
                          <span className="mono text-[11px] text-fg-4">~{Math.round((byId[id]?.minutes ?? 30) * 1.5)} min</span>
                        </li>
                      ))}
                      {m.tasks.length > 0 && (
                        <li className="mt-2 px-6 pl-[88px]">
                          <p className="label">On your project · general</p>
                          <ul className="mt-1.5 space-y-1">
                            {m.tasks.map((t) => (
                              <li key={t} className="max-w-3xl text-[13px] leading-relaxed text-fg-3">
                                <span className="mr-2 text-fg-4">○</span>
                                {t}
                              </li>
                            ))}
                          </ul>
                        </li>
                      )}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
          {(topics.length > 0 || preview.final.length > 0) && (
            <div className="grid gap-px border-t border-line bg-line md:grid-cols-2">
              <div className="bg-bg px-6 py-4">
                <p className="label">Then · beyond the catalogue</p>
                {topics.length ? (
                  <ul className="mt-2 space-y-1">
                    {topics.map((t) => (
                      <li key={t} className="text-[13px] text-fg-3">
                        <span className="mr-2 text-fg-4">○</span>
                        {t}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[13px] text-fg-4">No outside topics. Add any above.</p>
                )}
              </div>
              <div className="bg-bg px-6 py-4">
                <p className="label">Finally · apply it to your project</p>
                <ul className="mt-2 space-y-1">
                  {preview.final.map((t) => (
                    <li key={t} className="text-[13px] leading-relaxed text-fg-3">
                      <span className="mr-2 text-fg-4">○</span>
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-4">
            <button className="btn btn-primary" onClick={create} disabled={!!busy}>
              Start this path
            </button>
            <p className="text-[12.5px] text-fg-3">Next you can take a short placement check to skip what you already know.{ai ? " On the saved plan you can tailor the project tasks to your goal and download the whole plan." : " On the saved plan you can download the whole plan as a document."}</p>
          </div>
        </section>
      )}

      {existing.length > 0 && (
        <section className="mt-16">
          <p className="label">Your paths</p>
          <ul className="mt-4 border-t border-line">
            {existing.map((p) => (
              <li key={p.id} className="border-b border-line">
                <Link href={`/paths/${p.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-6 py-4 md:grid-cols-[1fr_160px_120px_90px]">
                  <span className="text-[15px] text-fg-2 group-hover:text-fg">{p.goal}</span>
                  <span className="hidden md:block">
                    <span className="block h-px bg-line-2">
                      <span className="block h-px bg-fg" style={{ width: `${p.progress * 100}%` }} />
                    </span>
                  </span>
                  <span className="mono hidden text-right text-[11px] text-fg-3 md:block">
                    {Math.round(p.progress * 100)}% · {p.concepts}
                  </span>
                  <span className={clsx("mono text-right text-[11px] uppercase", p.status === "active" ? "text-accent" : "text-fg-4")}>{p.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
