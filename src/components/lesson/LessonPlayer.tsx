"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { api } from "@/lib/client/api";
import type { Concept, Course, Lesson, LessonStage, Subject } from "@/content/types";
import type { ConceptProgressView } from "@/lib/server/progress";
import type { ProblemPayload } from "@/lib/practice/payload";
import { MASTERY_LABELS, type MasteryState } from "@/lib/learning/mastery";
import type { SimMeta } from "../sims/meta";
import { Markdown } from "../Markdown";
import { MasteryGlyph } from "../MasteryGlyph";
import { ProblemCard, type AttemptOutcome } from "../practice/ProblemCard";
import { Sim } from "../sims/registry";
import { InlineCheck } from "./InlineCheck";
import { RecallStage } from "./RecallStage";
import { useApp } from "../shell/AppProvider";

export const STAGE_LABELS: Record<LessonStage["kind"], string> = {
  motivation: "Why it matters",
  intuition: "Intuition",
  formal: "Formal",
  visualize: "Explore",
  worked: "Worked example",
  guided: "Guided practice",
  independent: "On your own",
  recall: "Recall",
  application: "In the world",
  mastery: "Mastery check",
};

export interface LessonContext {
  concept: Concept;
  course: Course;
  subject: Subject;
  progress: ConceptProgressView | null;
  prereqs: { id: string; title: string; state: MasteryState }[];
  trail: { id: string; title: string }[];
  instruments: SimMeta[];
}

export function LessonPlayer({ lesson, concept, course, subject, progress, prereqs, trail, instruments }: LessonContext & { lesson: Lesson }) {
  const { setFocus, openTutor, openPeek, refresh } = useApp();
  const total = lesson.stages.length;
  const initial = progress?.lessonCompletedAt ? total : Math.min(progress?.lessonStage ?? 0, total - 1);
  const [current, setCurrent] = useState(initial);
  const [done, setDone] = useState<boolean[]>(() => lesson.stages.map((_, i) => i < initial));
  const [state, setState] = useState<ConceptProgressView | null>(progress);
  const [completed, setCompleted] = useState(!!progress?.lessonCompletedAt);
  const lastPost = useRef(Date.now());
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    setFocus({ conceptId: concept.id });
    return () => setFocus({});
  }, [concept.id, setFocus]);

  // Mark the lesson started.
  useEffect(() => {
    if (!progress?.lessonStartedAt) void api(`/api/lesson/${concept.id}`, { body: { stage: 0 } }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const post = useCallback(
    async (body: { stage?: number; completed?: boolean }) => {
      const elapsedMs = Date.now() - lastPost.current;
      lastPost.current = Date.now();
      const r = await api<ConceptProgressView>(`/api/lesson/${concept.id}`, { body: { ...body, elapsedMs } });
      setState(r);
      refresh();
      return r;
    },
    [concept.id, refresh],
  );

  const markDone = useCallback((i: number) => setDone((d) => (d[i] ? d : d.map((x, j) => (j === i ? true : x)))), []);

  const advance = async (i: number) => {
    const next = i + 1;
    if (next >= total) {
      setCurrent(total);
      setCompleted(true);
      await post({ stage: total, completed: true });
      setTimeout(() => document.getElementById("lesson-complete")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      return;
    }
    setCurrent((c) => Math.max(c, next));
    void post({ stage: next });
    setTimeout(() => refs.current[next]?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const recallIndex = lesson.stages.findIndex((s) => s.kind === "recall");
  const veil = recallIndex >= 0 && current === recallIndex && !done[recallIndex];
  const pState = state?.state ?? "unseen";

  return (
    <div className="mx-auto grid max-w-[1180px] gap-10 px-6 pb-32 lg:grid-cols-[220px_minmax(0,1fr)]">
      {/* Rail */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 pt-14">
          <p className="label">Stages</p>
          <ol className="mt-4 space-y-0.5">
            {lesson.stages.map((s, i) => (
              <li key={i}>
                <button
                  disabled={i > current}
                  onClick={() => refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className={clsx("flex w-full items-center gap-3 py-1.5 text-left text-[13px] transition-colors", i > current ? "text-fg-4" : i === current ? "text-fg" : "text-fg-3 hover:text-fg-2")}
                >
                  <span className="mono w-5 text-[10px] text-fg-4">{String(i + 1).padStart(2, "0")}</span>
                  <span className={clsx("h-px w-3", done[i] ? "bg-fg-2" : i === current ? "bg-accent" : "bg-line-2")} />
                  {STAGE_LABELS[s.kind]}
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-8 border-t border-line pt-5">
            <p className="label">Knowledge state</p>
            <p className="mt-2 flex items-center gap-2 text-sm">
              <MasteryGlyph state={pState} /> {MASTERY_LABELS[pState]}
            </p>
            <p className="mt-2 text-xs text-fg-3">Finishing the lesson doesn’t make it mastered: that takes independent practice and a correct review days later.</p>
          </div>
          {prereqs.length > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="label">Builds on</p>
              <ul className="mt-2 space-y-1">
                {prereqs.map((p) => (
                  <li key={p.id}>
                    <button onClick={() => openPeek(p.id)} className="flex items-center gap-2 text-left text-[13px] text-fg-2 hover:text-fg">
                      <MasteryGlyph state={p.state} size={10} /> {p.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-6 flex flex-col gap-2 border-t border-line pt-5">
            <button className="btn btn-sm" onClick={() => openTutor({ conceptId: concept.id })}>
              Ask the tutor
            </button>
            <Link href={`/practice/${concept.id}`} className="btn btn-ghost btn-sm">
              Practice
            </Link>
          </div>
        </div>
      </aside>

      <article className="min-w-0">
        <header className="border-b border-line pt-12 pb-10">
          <nav className="label flex flex-wrap items-center gap-1.5" aria-label="Breadcrumb">
            {trail.map((t, i) => (
              <span key={t.id} className="flex items-center gap-1.5">
                <Link href={`/learn/${t.id}${i > 0 ? `?from=${trail.slice(0, i).map((x) => x.id).join(",")}` : ""}`} className="hover:text-fg-2">
                  ← {t.title}
                </Link>
                <span className="text-fg-4">/</span>
              </span>
            ))}
            <span>{subject.name}</span>
            <span className="text-fg-4">/</span>
            <span>{course.name}</span>
          </nav>
          <h1 className="display mt-5 text-5xl md:text-[68px]">{concept.title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-fg-2">{lesson.objective}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="label">{lesson.minutes} min</span>
            <span className="label">{total} stages</span>
            <span className="label">Level {concept.level}</span>
            {instruments.map((s) => (
              <Link key={s.id} href={`/instruments/${s.id}`} className="label hover:text-fg-2">
                Instrument · {s.title}
              </Link>
            ))}
            <span className="label text-fg-4">Select any text to branch deeper</span>
          </div>
        </header>

        <div className="space-y-0">
          {lesson.stages.slice(0, Math.min(current + 1, total)).map((stage, i) => (
            <section
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className={clsx("scroll-mt-16 border-b border-line py-12", veil && i < recallIndex && "recall-veil")}
              aria-label={STAGE_LABELS[stage.kind]}
            >
              <p className="label">
                <span className="text-fg-4">{String(i + 1).padStart(2, "0")} — </span>
                {STAGE_LABELS[stage.kind]}
              </p>
              <h2 className="mt-3 text-[26px] font-medium tracking-[-0.01em]">{stage.title}</h2>
              <div className="mt-6">
                <Stage stage={stage} conceptId={concept.id} onDone={() => markDone(i)} done={done[i]} />
              </div>
              {i === current && current < total && (
                <div className="mt-10 flex items-center gap-4">
                  <button className="btn btn-primary" disabled={!done[i]} onClick={() => advance(i)} data-testid="continue">
                    {i === total - 1 ? "Finish lesson" : `Continue · ${STAGE_LABELS[lesson.stages[i + 1].kind]}`}
                  </button>
                  {!done[i] && <p className="text-xs text-fg-3">{requirement(stage)}</p>}
                </div>
              )}
            </section>
          ))}
        </div>

        {completed && (
          <section id="lesson-complete" className="fade-up scroll-mt-16 py-14">
            <p className="label text-accent">Lesson complete</p>
            <h2 className="display mt-3 text-4xl">
              {concept.title} is now <span className="italic">{MASTERY_LABELS[pState].toLowerCase()}</span>.
            </h2>
            <p className="mt-4 max-w-2xl text-fg-2">
              A first review is scheduled{state?.due ? ` for ${new Date(state.due).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}` : ""}. Spacing it out is the point: retrieving it after
              some forgetting is what makes it stick. Practice now to build independence; come back when it’s due.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href={`/practice/${concept.id}`} className="btn btn-primary">
                Practice {concept.title.toLowerCase()}
              </Link>
              <Link href="/" className="btn">
                Back to today
              </Link>
              <Link href={`/universe?focus=${concept.id}`} className="btn btn-ghost">
                See it in the universe
              </Link>
            </div>
          </section>
        )}
      </article>
    </div>
  );
}

function requirement(s: LessonStage): string {
  switch (s.kind) {
    case "visualize":
      return "Commit a prediction to continue.";
    case "worked":
      return "Step through the solution to continue.";
    case "guided":
      return "Attempt the problem to continue.";
    case "independent":
      return "Solve one problem (or make two attempts) to continue.";
    case "recall":
      return "Write your explanation to continue.";
    case "mastery":
      return "Complete the check to finish.";
    default:
      return "Answer the question to continue.";
  }
}

function Stage({ stage, conceptId, onDone, done }: { stage: LessonStage; conceptId: string; onDone: () => void; done: boolean }) {
  switch (stage.kind) {
    case "motivation":
    case "intuition":
    case "formal":
    case "application":
      return <TextStage body={stage.body} question={stage.question} conceptId={conceptId} onDone={onDone} done={done} />;
    case "visualize":
      return <VisualizeStage stage={stage} conceptId={conceptId} onDone={onDone} done={done} />;
    case "worked":
      return <WorkedStage stage={stage} conceptId={conceptId} onDone={onDone} done={done} />;
    case "guided":
      return (
        <div>
          {stage.intro && <Markdown className="mb-6">{stage.intro}</Markdown>}
          <ProblemSequence templateIds={[stage.templateId]} conceptId={conceptId} context="lesson-guided" onProgress={(s) => s.attempted >= 1 && onDone()} />
        </div>
      );
    case "independent":
      return (
        <div>
          {stage.intro && <Markdown className="mb-6">{stage.intro}</Markdown>}
          <ProblemSequence
            templateIds={stage.templateIds}
            conceptId={conceptId}
            context="lesson-independent"
            askConfidence
            onProgress={(s) => (s.correct >= 1 || s.attempted >= 2) && onDone()}
          />
        </div>
      );
    case "recall":
      return <RecallStage stage={stage} conceptId={conceptId} onDone={onDone} done={done} />;
    case "mastery":
      return <MasteryStage stage={stage} conceptId={conceptId} onDone={onDone} />;
  }
}

function TextStage({ body, question, conceptId, onDone, done }: { body: string; question?: import("@/content/types").ChoiceQuestion; conceptId: string; onDone: () => void; done: boolean }) {
  useEffect(() => {
    if (!question) onDone();
  }, [question, onDone]);
  return (
    <div data-explain data-concept={conceptId}>
      <Markdown>{body}</Markdown>
      {question && <InlineCheck question={question} conceptId={conceptId} onAnswered={onDone} answered={false} label={done ? "Check · answered before" : "Check"} />}
    </div>
  );
}

function VisualizeStage({ stage, conceptId, onDone, done }: { stage: Extract<LessonStage, { kind: "visualize" }>; conceptId: string; onDone: () => void; done: boolean }) {
  const [committed, setCommitted] = useState(done || !stage.prediction);
  useEffect(() => {
    if (!stage.prediction) onDone();
  }, [stage.prediction, onDone]);
  return (
    <div>
      <div data-explain data-concept={conceptId}>
        <Markdown>{stage.intro}</Markdown>
      </div>
      {stage.prediction && (
        <InlineCheck
          question={stage.prediction}
          conceptId={conceptId}
          label="Predict first"
          record={false}
          onAnswered={() => {
            setCommitted(true);
            onDone();
          }}
        />
      )}
      <div className="mt-8 -mx-2 md:-mx-10 lg:-mx-16">
        <Sim id={stage.simId} params={stage.params} locked={!committed} />
      </div>
      {committed && (
        <div className="fade-up mt-8" data-explain data-concept={conceptId}>
          <p className="label">What to try</p>
          <Markdown className="mt-2">{stage.explore}</Markdown>
        </div>
      )}
    </div>
  );
}

function WorkedStage({ stage, conceptId, onDone, done }: { stage: Extract<LessonStage, { kind: "worked" }>; conceptId: string; onDone: () => void; done: boolean }) {
  const [shown, setShown] = useState(done ? stage.steps.length : 1);
  useEffect(() => {
    if (shown >= stage.steps.length) onDone();
  }, [shown, stage.steps.length, onDone]);
  return (
    <div data-explain data-concept={conceptId}>
      <div className="ticks border border-line bg-bg-1/60 px-6 py-5">
        <p className="label">Problem</p>
        <Markdown className="mt-2">{stage.problem}</Markdown>
      </div>
      <ol className="mt-6 space-y-6">
        {stage.steps.slice(0, shown).map((s, i) => (
          <li key={i} className="fade-up grid grid-cols-[28px_1fr] gap-3">
            <span className="mono pt-1 text-[11px] text-fg-3">{i + 1}.</span>
            <div>
              <p className="label text-fg-2">{s.label}</p>
              <Markdown className="mt-1">{s.body}</Markdown>
            </div>
          </li>
        ))}
      </ol>
      {shown < stage.steps.length ? (
        <div className="mt-6 flex items-center gap-3">
          <button className="btn" onClick={() => setShown((n) => n + 1)}>
            Next step · {stage.steps[shown].label}
          </button>
          <p className="text-xs text-fg-3">Before revealing it, try to predict the next step.</p>
        </div>
      ) : (
        stage.takeaway && (
          <div className="fade-up mt-8 border-l border-accent/60 pl-5">
            <p className="label text-accent">Takeaway</p>
            <Markdown className="mt-1">{stage.takeaway}</Markdown>
          </div>
        )
      )}
    </div>
  );
}

interface SeqStats {
  attempted: number;
  correct: number;
}

/** A sequence of problems drawn from templates (fresh numbers every time). */
function ProblemSequence({
  templateIds,
  conceptId,
  context,
  askConfidence = false,
  onProgress,
  count,
  allowRetry = true,
}: {
  templateIds: string[];
  conceptId: string;
  context: "lesson-guided" | "lesson-independent" | "lesson-mastery";
  askConfidence?: boolean;
  onProgress?: (s: SeqStats & { results: boolean[] }) => void;
  count?: number;
  allowRetry?: boolean;
}) {
  const [problem, setProblem] = useState<ProblemPayload | null>(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [error, setError] = useState<string | null>(null);
  const n = count ?? templateIds.length;

  useEffect(() => {
    if (index >= n) return;
    setProblem(null);
    api<ProblemPayload>("/api/problems/next", { body: { conceptId, templateId: templateIds[index % templateIds.length] } })
      .then(setProblem)
      .catch((e) => setError(e.message));
  }, [index, n, templateIds, conceptId]);

  const onOutcome = (o: AttemptOutcome) => {
    // Only the first attempt on each problem counts.
    setResults((r) => (r.length === index ? [...r, o.result.correct && !o.revealed] : r));
  };

  const progressRef = useRef(onProgress);
  progressRef.current = onProgress;
  useEffect(() => {
    if (results.length) progressRef.current?.({ attempted: results.length, correct: results.filter(Boolean).length, results });
  }, [results]);

  if (error) return <p className="text-bad text-sm">{error}</p>;
  if (index >= n) return null;
  return (
    <div>
      {n > 1 && (
        <div className="mb-3 flex items-center gap-2">
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className={clsx("h-1 w-6", i < results.length ? (results[i] ? "bg-good" : "bg-bad") : i === index ? "bg-fg-2" : "bg-line-2")} />
          ))}
        </div>
      )}
      {problem ? (
        <ProblemCard
          problem={problem}
          context={context}
          askConfidence={askConfidence}
          allowRetry={allowRetry}
          onOutcome={onOutcome}
          number={n > 1 ? `${index + 1} of ${n}` : undefined}
          onNext={index + 1 < n ? () => setIndex((i) => i + 1) : undefined}
          nextLabel="Next problem"
        />
      ) : (
        <div className="ticks h-40 border border-line" />
      )}
    </div>
  );
}

function MasteryStage({ stage, conceptId, onDone }: { stage: Extract<LessonStage, { kind: "mastery" }>; conceptId: string; onDone: () => void }) {
  const [order] = useState(() => [...stage.templateIds].sort(() => Math.random() - 0.5));
  const [stats, setStats] = useState<{ attempted: number; correct: number } | null>(null);
  const [round, setRound] = useState(0);
  const finished = stats && stats.attempted >= stage.count;
  const passed = finished && stats.correct / stage.count >= stage.pass;
  useEffect(() => {
    if (finished) onDone();
  }, [finished, onDone]);
  return (
    <div>
      <p className="max-w-2xl text-fg-2">
        {stage.count} fresh problems, no hints counted against you, but first attempts are what count. Pass mark: {Math.round(stage.pass * 100)}%. This is evidence for your knowledge
        profile, not a gate: you can finish the lesson either way.
      </p>
      <div className="mt-6">
        <ProblemSequence key={round} templateIds={order} conceptId={conceptId} context="lesson-mastery" count={stage.count} askConfidence allowRetry={false} onProgress={(s) => setStats(s)} />
      </div>
      {finished && (
        <div className={clsx("fade-up mt-6 border-l pl-5", passed ? "border-good/60" : "border-bad/60")}>
          <p className={clsx("mono text-[11px] tracking-[0.14em] uppercase", passed ? "text-good" : "text-bad")}>
            {passed ? "Passed" : "Not yet"} · {stats.correct}/{stage.count}
          </p>
          <p className="mt-2 text-sm text-fg-2">
            {passed
              ? "Solid. A delayed review will confirm it sticks."
              : "Worth another pass. Review the worked example, try a few practice problems, then take the check again; or finish and let spaced review bring it back."}
          </p>
          {!passed && (
            <button className="btn btn-sm mt-3" onClick={() => { setStats(null); setRound((r) => r + 1); }}>
              Retake the check
            </button>
          )}
        </div>
      )}
    </div>
  );
}
