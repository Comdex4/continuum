"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { api, ApiError } from "@/lib/client/api";
import type { MasteryState } from "@/lib/learning/mastery";
import type { MilestoneView, Probe } from "@/lib/server/paths";
import type { ScheduleDay } from "@/lib/learning/curriculum";
import type { PathExtras } from "@/lib/learning/project-tasks";
import { MasteryGlyph } from "@/components/MasteryGlyph";
import { Markdown } from "@/components/Markdown";
import { Tex } from "@/components/Tex";

interface ConceptInfo {
  id: string;
  title: string;
  course: string;
  minutes: number;
  state: MasteryState;
  testedOut: boolean;
}

interface PathInfo {
  id: number;
  goal: string;
  status: string;
  targets: string[];
  minutesPerDay: number;
  deadline: string | null;
  plannedBy: string;
  rationale: string | null;
  createdAt: string;
}

interface Status {
  order: string[];
  done: string[];
  next: string[];
  remainingMinutes: number;
  schedule: ScheduleDay[];
  progress: number;
  projectedFinish: string | null;
  onTrack: boolean | null;
  milestones: MilestoneView[];
  extras: PathExtras;
  final: { tasks: string[]; tailored: boolean };
}

const taskKey = (scope: string, text: string) => `${scope}::${text}`;

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function PathView({
  path,
  status,
  concepts,
  diagnostic,
  openPlacement,
  ai,
}: {
  path: PathInfo;
  status: Status;
  concepts: Record<string, ConceptInfo>;
  diagnostic: { asked: number; known: number } | null;
  openPlacement: boolean;
  ai: boolean;
}) {
  const router = useRouter();
  const [placing, setPlacing] = useState(openPlacement);
  const [busy, setBusy] = useState(false);
  const doneSet = new Set(status.done);
  const next = status.next[0];
  const [extras, setExtras] = useState<PathExtras>(status.extras);
  const [tailoring, setTailoring] = useState<string | null>(null);
  const [tailorErr, setTailorErr] = useState<string | null>(null);
  const [newTopic, setNewTopic] = useState("");
  useEffect(() => setExtras(status.extras), [status.extras]);
  const doneTasks = new Set(extras.doneTasks);

  const change = async (c: { op: "toggleTopic"; id: string } | { op: "addTopic"; title: string } | { op: "removeTopic"; id: string } | { op: "toggleTask"; scope: string; text: string }) => {
    // Optimistic for ticks; the server's answer is authoritative.
    if (c.op === "toggleTask") {
      const k = taskKey(c.scope, c.text);
      setExtras((x) => ({ ...x, doneTasks: x.doneTasks.includes(k) ? x.doneTasks.filter((d) => d !== k) : [...x.doneTasks, k] }));
    } else if (c.op === "toggleTopic") setExtras((x) => ({ ...x, topics: x.topics.map((t) => (t.id === c.id ? { ...t, done: !t.done } : t)) }));
    try {
      const r = await api<{ extras: PathExtras }>(`/api/paths/${path.id}`, { method: "PATCH", body: { change: c } });
      setExtras(r.extras);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : String(e));
      setExtras(status.extras);
    }
  };

  const tailor = async (revert = false) => {
    setTailoring(revert ? "Reverting…" : "Writing tasks for your project…");
    setTailorErr(null);
    try {
      await api(`/api/paths/${path.id}/tailor`, { method: revert ? "DELETE" : "POST" });
      router.refresh();
    } catch (e) {
      setTailorErr(e instanceof ApiError ? e.message : String(e));
    } finally {
      setTailoring(null);
    }
  };

  const addTopic = () => {
    const t = newTopic.trim();
    setNewTopic("");
    if (t) change({ op: "addTopic", title: t });
  };

  const tailoredAny = !!extras.tailored;
  const topicsDone = extras.topics.filter((t) => t.done).length;

  const setStatus = async (s: "active" | "paused" | "archived") => {
    setBusy(true);
    await api(`/api/paths/${path.id}`, { method: "PATCH", body: { status: s } });
    if (s === "archived") router.push("/paths");
    else router.refresh();
    setBusy(false);
  };

  const checkpoint = async (m: MilestoneView) => {
    setBusy(true);
    try {
      const r = await api<{ exam: { id: number } }>("/api/exams", {
        method: "POST",
        body: { conceptIds: m.concepts, count: Math.min(12, Math.max(5, m.concepts.length)), minutes: 30, title: `Checkpoint · Milestone ${m.index + 1}: ${m.title}` },
      });
      router.push(`/exams/${r.exam.id}`);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <header className="border-b border-line pt-14 pb-10">
        <p className="label">
          <Link href="/paths" className="hover:text-fg-2">
            Paths
          </Link>{" "}
          / {path.plannedBy === "ai" ? "AI-interpreted" : "Graph-matched"} · started {fmt(path.createdAt)}
        </p>
        <h1
          className={clsx(
            "display mt-4 max-w-4xl leading-[1.05]",
            // A pasted project summary can run to several sentences; keep it from filling a phone screen.
            path.goal.length > 140 ? "text-3xl md:text-4xl" : path.goal.length > 70 ? "text-4xl md:text-5xl" : "text-5xl md:text-6xl",
          )}
        >
          {path.goal}
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className={clsx("chip", path.status === "active" && "border-accent/50 text-accent")}>{path.status}</span>
          {path.targets.map((t) => (
            <span key={t} className="chip text-fg-2">
              ◆ {concepts[t]?.title}
            </span>
          ))}
          <span className="ml-auto flex gap-1.5">
            {path.status !== "active" ? (
              <button className="btn btn-sm" disabled={busy} onClick={() => setStatus("active")}>
                Make active
              </button>
            ) : (
              <button className="btn btn-sm btn-ghost" disabled={busy} onClick={() => setStatus("paused")}>
                Pause
              </button>
            )}
            <button className="btn btn-sm btn-ghost" disabled={busy} onClick={() => confirm("Archive this path? Your progress on its concepts is kept.") && setStatus("archived")}>
              Archive
            </button>
          </span>
        </div>
      </header>

      <section className="mt-10 grid gap-px border border-line bg-line md:grid-cols-5">
        <Cell k="Progress" v={`${Math.round(status.progress * 100)}%`} />
        <Cell k="Concepts" v={`${status.done.length}/${status.order.length}`} />
        <Cell k="Remaining" v={`~${Math.round(status.remainingMinutes / 60)} h`} />
        <Cell k="Pace" v={`${path.minutesPerDay} min/day`} />
        <Cell
          k={path.deadline ? `Finish · due ${new Date(path.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : "Projected finish"}
          v={status.projectedFinish ? fmt(status.projectedFinish) : "Done"}
          warn={status.onTrack === false}
        />
      </section>

      <div className="mt-px grid gap-px border border-t-0 border-line bg-line lg:grid-cols-[1fr_360px]">
        <section className="bg-bg p-6">
          <div className="flex items-baseline justify-between">
            <p className="label">Route</p>
            <Link href={`/universe${next ? `?focus=${next}` : ""}`} className="link text-[12px]">
              See it in the universe →
            </Link>
          </div>
          <div className="mt-5 space-y-8">
            {status.milestones.map((m) => {
              const doneCount = m.concepts.filter((id) => doneSet.has(id)).length;
              const complete = doneCount === m.concepts.length;
              const current = !complete && (m.concepts.includes(next) || (!next && doneCount > 0));
              return (
                <div key={m.index} className={clsx("border-l pl-5", current ? "border-accent/60" : complete ? "border-fg-3" : "border-line-2")}>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p className="mono text-[11px] tracking-[0.12em] text-fg-4 uppercase">Milestone {m.index + 1}</p>
                    <h3 className={clsx("text-[17px]", complete ? "text-fg-3" : "text-fg")}>{m.title}</h3>
                    <span className="mono ml-auto text-[11px] text-fg-4">
                      {doneCount}/{m.concepts.length} · ~{Math.max(1, Math.round(m.minutes / 60))} h
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-fg-4">{m.courses.join(" · ")}</p>
                  {m.outcome && (
                    <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-fg-3">
                      <span className="text-fg-4">Goal: </span>
                      {m.outcome}
                    </p>
                  )}
                  <ol className="relative mt-3">
                    <span className="absolute top-2 bottom-2 left-[5.5px] w-px bg-line-2" aria-hidden />
                    {m.concepts.map((id) => {
                      const c = concepts[id];
                      const isDone = doneSet.has(id);
                      const isNext = id === next;
                      return (
                        <li key={id} className="relative">
                          <Link href={`/learn/${id}`} className={clsx("group flex items-center gap-4 py-1.5", isNext && "-mx-3 bg-white/[0.03] px-3")}>
                            <span className="relative z-[1] bg-bg">
                              <MasteryGlyph state={c.state} />
                            </span>
                            <span className={clsx("min-w-0 flex-1 text-[14px]", isDone ? "text-fg-3" : "text-fg-2 group-hover:text-fg", isNext && "text-fg")}>
                              {c.title}
                              {path.targets.includes(id) && <span className="ml-2 text-[11px] text-accent">◆</span>}
                              {c.testedOut && <span className="mono ml-2 text-[10.5px] text-fg-4">placed out</span>}
                            </span>
                            {isNext && <span className="mono text-[10.5px] tracking-[0.12em] text-accent uppercase">Next</span>}
                            <span className="mono hidden text-[11px] text-fg-4 sm:block">{c.course}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                  {m.tasks.length > 0 && (
                    <div className="mt-3 border-t border-line pt-3">
                      <p className="label">
                        On your project <span className="text-fg-4">· {m.tailored ? "written for your goal" : "general"}</span>
                      </p>
                      <TaskList scope={m.capstone} tasks={m.tasks} done={doneTasks} onToggle={(text) => change({ op: "toggleTask", scope: m.capstone, text })} />
                    </div>
                  )}
                  {m.examinable && (
                    <button className={clsx("btn btn-sm mt-3", !complete && "btn-ghost")} disabled={busy} onClick={() => checkpoint(m)}>
                      {complete ? "Take the checkpoint exam" : "Checkpoint exam (when you're ready)"}
                    </button>
                  )}
                </div>
              );
            })}

            <div className={clsx("border-l pl-5", extras.topics.length && topicsDone === extras.topics.length ? "border-fg-3" : "border-line-2")}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="mono text-[11px] tracking-[0.12em] text-fg-4 uppercase">Beyond the catalogue</p>
                <h3 className="text-[17px] text-fg">Topics Continuum doesn’t teach</h3>
                <span className="mono ml-auto text-[11px] text-fg-4">
                  {topicsDone}/{extras.topics.length}
                </span>
              </div>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-fg-3">
                {ai
                  ? "Open a topic to draft a lesson on it with your AI provider. Drafts are not reviewed, so check them against the sources they suggest."
                  : "Study these from your own sources (upload papers to the Library to ask the tutor about them) and tick them off here. Connect an AI provider in Settings to draft a lesson for each."}
              </p>
              <ul className="mt-3">
                {extras.topics.map((t) => (
                  <li key={t.id} className="group flex items-center gap-3 py-1.5">
                    <input type="checkbox" className="accent-white" checked={t.done} onChange={() => change({ op: "toggleTopic", id: t.id })} aria-label={`Mark ${t.title} done`} />
                    <Link href={`/paths/${path.id}/topics/${t.id}`} className={clsx("min-w-0 flex-1 text-[14px]", t.done ? "text-fg-3" : "text-fg-2 hover:text-fg")}>
                      {t.title}
                      <span className="mono ml-2 text-[10.5px] text-fg-4">{ai ? "lesson →" : "open →"}</span>
                    </Link>
                    <button
                      className="text-[12px] text-fg-4 opacity-0 group-hover:opacity-100 hover:text-fg focus:opacity-100"
                      aria-label={`Remove ${t.title}`}
                      onClick={() => confirm(`Remove “${t.title}” from this plan?`) && change({ op: "removeTopic", id: t.id })}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex gap-2">
                <input
                  className="field h-8 w-64 py-0 text-[13px]"
                  placeholder="Add a topic your project needs"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTopic()}
                />
                <button className="btn btn-sm btn-ghost" disabled={!newTopic.trim()} onClick={addTopic}>
                  Add
                </button>
              </div>
            </div>

            <div className="border-l border-line-2 pl-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="mono text-[11px] tracking-[0.12em] text-fg-4 uppercase">Finally</p>
                <h3 className="text-[17px] text-fg">Apply it to your project</h3>
                <span className="mono ml-auto text-[11px] text-fg-4">
                  {status.final.tasks.filter((t) => doneTasks.has(taskKey("final", t))).length}/{status.final.tasks.length}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-fg-4">{status.final.tailored ? "Written for your goal" : "General steps for any research-style goal"}</p>
              <TaskList scope="final" tasks={status.final.tasks} done={doneTasks} onToggle={(text) => change({ op: "toggleTask", scope: "final", text })} />
            </div>
          </div>
        </section>
        <aside className="flex flex-col gap-px bg-line">
          <section className="bg-bg p-6">
            <p className="label">Placement</p>
            {diagnostic ? (
              <p className="mt-3 text-[13.5px] leading-relaxed text-fg-2">
                {diagnostic.asked} question{diagnostic.asked === 1 ? "" : "s"} answered; {diagnostic.known} concept{diagnostic.known === 1 ? "" : "s"} placed out.
                <button className="link ml-1" onClick={() => setPlacing(true)}>
                  Continue
                </button>
              </p>
            ) : (
              <>
                <p className="mt-3 text-[13.5px] leading-relaxed text-fg-2">
                  Up to 8 adaptive questions. Each correct answer also credits the prerequisites beneath it, so you skip what you already know.
                </p>
                <button className="btn btn-sm mt-4" onClick={() => setPlacing(true)}>
                  Take placement check
                </button>
              </>
            )}
          </section>
          <section className="bg-bg p-6">
            <p className="label">Your plan</p>
            <p className="mt-3 text-[13px] leading-relaxed text-fg-3">
              {tailoredAny
                ? `Project tasks were written for your goal${extras.tailored?.model ? ` by ${extras.tailored.model}` : ""}. They are suggestions; skip any that don’t fit.`
                : "Project tasks are general ones that fit any goal in these subjects."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {ai ? (
                <button className="btn btn-sm" disabled={!!tailoring} onClick={() => tailor(false)}>
                  {tailoring ?? (tailoredAny ? "Rewrite tasks for my project" : "Tailor tasks to my project")}
                </button>
              ) : null}
              {tailoredAny && (
                <button className="btn btn-sm btn-ghost" disabled={!!tailoring} onClick={() => tailor(true)}>
                  Use general tasks
                </button>
              )}
              <a className="btn btn-sm btn-ghost" href={`/api/paths/${path.id}/plan`} download>
                Download lesson plan (.md)
              </a>
            </div>
            {ai ? (
              <p className="mt-3 text-[11.5px] leading-relaxed text-fg-4">Tailoring makes one request to your AI provider (a few thousand tokens), billed to your key or plan.</p>
            ) : (
              <p className="mt-3 text-[11.5px] leading-relaxed text-fg-4">
                <Link href="/settings" className="link">
                  Connect an AI provider
                </Link>{" "}
                to have the tasks written for your specific project.
              </p>
            )}
            {tailorErr && <p className="mt-3 text-[12.5px] text-bad">{tailorErr}</p>}
          </section>
          {path.rationale && (
            <section className="bg-bg p-6">
              <p className="label">Why this route</p>
              <p className="mt-3 text-[13px] leading-relaxed text-fg-3">{path.rationale}</p>
            </section>
          )}
          <section className="flex-1 bg-bg p-6">
            <p className="label">Schedule</p>
            {status.schedule.length === 0 ? (
              <p className="mt-3 text-[13px] text-fg-3">Every concept on this path is learned. Reviews keep it that way.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {status.schedule.slice(0, 10).map((d) => (
                  <li key={d.date} className="border-l border-line-2 pl-3">
                    <p className="mono text-[11px] text-fg-3">
                      {fmt(d.date)} · {d.minutes + d.reviewMinutes} min
                      {d.reviewMinutes > 0 && <span className="text-fg-4"> (incl. {d.reviewMinutes} review)</span>}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-fg-2">{d.concepts.map((c) => concepts[c]?.title).join(" · ")}</p>
                  </li>
                ))}
                {status.schedule.length > 10 && <li className="mono text-[11px] text-fg-4">+ {status.schedule.length - 10} more days</li>}
              </ol>
            )}
          </section>
        </aside>
      </div>

      {next && (
        <div className="mt-8 flex justify-end">
          <Link href={`/learn/${next}`} className="btn btn-primary">
            Continue: {concepts[next]?.title} →
          </Link>
        </div>
      )}

      {placing && (
        <Placement
          pathId={path.id}
          titles={Object.fromEntries(Object.values(concepts).map((c) => [c.id, c.title]))}
          onClose={() => {
            setPlacing(false);
            router.replace(`/paths/${path.id}`);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function TaskList({ scope, tasks, done, onToggle }: { scope: string; tasks: string[]; done: Set<string>; onToggle: (text: string) => void }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {tasks.map((t) => {
        const d = done.has(taskKey(scope, t));
        return (
          <li key={t}>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1 accent-white" checked={d} onChange={() => onToggle(t)} />
              <span className={clsx("max-w-2xl text-[13.5px] leading-relaxed", d ? "text-fg-4 line-through decoration-fg-4/50" : "text-fg-2")}>{t}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function Cell({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <div className="bg-bg px-5 py-4">
      <p className="label">{k}</p>
      <p className={clsx("mono mt-2 text-xl", warn ? "text-accent" : "text-fg")}>{v}</p>
      {warn && <p className="mt-1 text-[11px] text-accent">Behind the deadline at this pace</p>}
    </div>
  );
}

type NextResp = { done: true } | { done: false; probe: Probe; questionNumber: number };
type AnswerResp = { invalid: true; message: string } | { invalid: false; correct: boolean; feedback: string; done: boolean; state: { known: string[]; unknown: string[] } };

function Placement({ pathId, titles, onClose }: { pathId: number; titles: Record<string, string>; onClose: () => void }) {
  const [probe, setProbe] = useState<Probe | null>(null);
  const [n, setN] = useState(1);
  const [text, setText] = useState("");
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<{ correct: boolean; feedback: string } | null>(null);
  const [finished, setFinished] = useState<{ known: string[]; unknown: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    setBusy(true);
    setResult(null);
    setText("");
    setChoice(null);
    setErr(null);
    try {
      const r = await api<NextResp>(`/api/paths/${pathId}/diagnostic`);
      if (r.done) setFinished((f) => f ?? { known: [], unknown: [] });
      else {
        setProbe(r.probe);
        setN(r.questionNumber);
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const answer = async (skip = false) => {
    if (!probe) return;
    setBusy(true);
    setErr(null);
    try {
      let payload: Record<string, unknown> = { conceptId: probe.conceptId, skip };
      if (!skip) {
        if (probe.kind === "check") payload = { ...payload, optionIndex: choice };
        else {
          const response =
            probe.answerType === "choice" ? { type: "choice", index: choice } : probe.answerType === "expression" ? { type: "expression", text } : { type: "numeric", text };
          payload = { ...payload, templateId: probe.templateId, seed: probe.seed, response };
        }
      }
      const r = await api<AnswerResp>(`/api/paths/${pathId}/diagnostic`, { method: "POST", body: payload });
      if (r.invalid) {
        setErr(r.message);
        return;
      }
      setResult({ correct: r.correct, feedback: r.feedback });
      if (r.done) setFinished(r.state);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const options = probe ? (probe.kind === "check" ? probe.options.map((o) => ({ text: o.text, index: o.index })) : (probe.options ?? []).map((t, i) => ({ text: t, index: i }))) : [];
  const isChoice = probe && (probe.kind === "check" || probe.answerType === "choice");
  const canSubmit = isChoice ? choice !== null : text.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal aria-label="Placement check">
      <div className="ticks w-full max-w-2xl border border-line-2 bg-bg-1">
        <div className="flex items-center justify-between border-b border-line px-6 py-3">
          <p className="label">Placement · {finished ? "complete" : `question ${n} of up to 8`}</p>
          <button className="btn btn-ghost btn-sm -mr-2" onClick={onClose}>
            {finished ? "Done" : "Stop"}
          </button>
        </div>
        <div className="px-6 py-6">
          {finished && !probe && <p className="text-[14px] text-fg-2">Placement is complete for this path.</p>}
          {probe && (
            <>
              <p className="label text-fg-4">{titles[probe.conceptId] ?? probe.conceptId}</p>
              <div className="mt-3 text-[15.5px] leading-relaxed">
                <Markdown>{probe.prompt}</Markdown>
              </div>
              {!result && (
                <div className="mt-5">
                  {isChoice ? (
                    <div className="grid gap-2">
                      {options.map((o) => (
                        <button
                          key={o.index}
                          className={clsx("border px-4 py-2.5 text-left text-[14px]", choice === o.index ? "border-fg text-fg" : "border-line-2 text-fg-2 hover:border-line-3")}
                          onClick={() => setChoice(o.index)}
                        >
                          <Markdown small>{o.text}</Markdown>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      {probe.kind === "problem" && probe.answerLabel && <Tex className="shrink-0 text-fg-2">{probe.answerLabel}</Tex>}
                      <input
                        className="field flex-1"
                        autoFocus
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && canSubmit && answer()}
                        placeholder={probe.kind === "problem" && probe.unit ? `Value with units, e.g. … ${probe.unit}` : "Your answer"}
                      />
                    </div>
                  )}
                  {err && <p className="mt-3 text-[12.5px] text-bad">{err}</p>}
                  <div className="mt-5 flex items-center gap-2">
                    <button className="btn btn-primary" disabled={!canSubmit || busy} onClick={() => answer()}>
                      Submit
                    </button>
                    <button className="btn btn-ghost" disabled={busy} onClick={() => answer(true)}>
                      I don’t know this yet
                    </button>
                  </div>
                </div>
              )}
              {result && (
                <div className="mt-5 border-t border-line pt-4">
                  <p className={clsx("text-[14px]", result.correct ? "text-good" : "text-fg-2")}>
                    {result.correct ? "Correct. You can skip this and what it builds on." : "No problem: this goes on the route."}
                  </p>
                  {finished ? (
                    <div className="mt-4">
                      <p className="text-[13.5px] text-fg-2">
                        Placement complete: {finished.known.length} concept{finished.known.length === 1 ? "" : "s"} placed out, {finished.unknown.length} to learn.
                      </p>
                      <button className="btn btn-primary mt-4" onClick={onClose}>
                        See the updated route
                      </button>
                    </div>
                  ) : (
                    <button className="btn btn-primary mt-4" onClick={load} autoFocus>
                      Next question
                    </button>
                  )}
                </div>
              )}
            </>
          )}
          {!probe && !finished && <div className="h-32 animate-pulse bg-bg-2" />}
        </div>
      </div>
    </div>
  );
}
