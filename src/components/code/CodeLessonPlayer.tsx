"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { api } from "@/lib/client/api";
import type { CodeLesson, CodeStage, PredictExercise, ParsonsExercise } from "@/content/code/types";
import { EXERCISE_BY_ID } from "@/content/code";
import type { ConceptProgressView } from "@/lib/server/progress";
import { MASTERY_LABELS } from "@/lib/learning/mastery";
import { splitRunnable } from "@/lib/code/segments";
import { warmUp } from "@/lib/code/client";
import { Markdown } from "../Markdown";
import { MasteryGlyph } from "../MasteryGlyph";
import { InlineCheck } from "../lesson/InlineCheck";
import { RecallStage } from "../lesson/RecallStage";
import type { LessonContext } from "../lesson/LessonPlayer";
import { useApp } from "../shell/AppProvider";
import { ExerciseWorkspace, type RunnableExercise } from "./ExerciseWorkspace";
import { PredictCard } from "./PredictCard";
import { ParsonsCard } from "./ParsonsCard";
import { RunnableBlock } from "./RunnableBlock";

export const CODE_STAGE_LABELS: Record<CodeStage["kind"], string> = {
  read: "Read & run",
  predict: "Predict",
  parsons: "Arrange",
  exercise: "Write code",
  recall: "Recall",
  checkpoint: "Checkpoint",
};

/**
 * A coding lesson: short explanations with runnable examples, then the
 * learner does the work: predict output, arrange lines, write and fix code,
 * explain it from memory, and pass a checkpoint without the walkthrough.
 */
export function CodeLessonPlayer({ lesson, concept, course, subject, progress, prereqs, trail }: LessonContext & { lesson: CodeLesson }) {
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
    warmUp(lesson.language);
    return () => setFocus({});
  }, [concept.id, setFocus, lesson.language]);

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
    <div className="mx-auto grid max-w-[1180px] gap-10 px-6 pb-32 lg:grid-cols-[200px_minmax(0,1fr)]">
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
                  {CODE_STAGE_LABELS[s.kind]}
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-8 border-t border-line pt-5">
            <p className="label">Knowledge state</p>
            <p className="mt-2 flex items-center gap-2 text-sm">
              <MasteryGlyph state={pState} /> {MASTERY_LABELS[pState]}
            </p>
            <p className="mt-2 text-xs text-fg-3">Mastery comes from solving problems unaided, then again days later in review.</p>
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
            <Link href={`/code/practice/${concept.id}`} className="btn btn-ghost btn-sm">
              Practice
            </Link>
            <Link href="/code/playground" className="btn btn-ghost btn-sm">
              Playground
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
            <Link href="/code" className="hover:text-fg-2">
              {subject.name}
            </Link>
            <span className="text-fg-4">/</span>
            <span>{course.name}</span>
          </nav>
          <h1 className="display mt-5 text-5xl md:text-[64px]">{concept.title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-fg-2">{lesson.objective}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="label">{lesson.minutes} min</span>
            <span className="label">{total} stages</span>
            <span className="label">Level {concept.level}</span>
            <span className="label text-fg-4">Every example is editable and runs in your browser</span>
          </div>
        </header>

        <div>
          {lesson.stages.slice(0, Math.min(current + 1, total)).map((stage, i) => (
            <section
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className={clsx("scroll-mt-16 border-b border-line py-12", veil && i < recallIndex && "recall-veil")}
              aria-label={CODE_STAGE_LABELS[stage.kind]}
              data-stage={stage.kind}
            >
              <p className="label">
                <span className="text-fg-4">{String(i + 1).padStart(2, "0")} — </span>
                {CODE_STAGE_LABELS[stage.kind]}
              </p>
              <h2 className="mt-3 text-[26px] font-medium tracking-[-0.01em]">{stage.title}</h2>
              <div className="mt-6">
                <Stage stage={stage} conceptId={concept.id} onDone={() => markDone(i)} done={done[i]} />
              </div>
              {i === current && current < total && (
                <div className="mt-10 flex items-center gap-4">
                  <button className="btn btn-primary" disabled={!done[i]} onClick={() => advance(i)} data-testid="continue">
                    {i === total - 1 ? "Finish lesson" : `Continue · ${CODE_STAGE_LABELS[lesson.stages[i + 1].kind]}`}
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
              {state?.due ? `A first review is scheduled for ${new Date(state.due).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}. ` : ""}Solving fresh problems
              without hints is what turns this into skill. Practice now, and come back when the review is due.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href={`/code/practice/${concept.id}`} className="btn btn-primary">
                Practice {concept.title.toLowerCase()}
              </Link>
              <Link href="/code" className="btn">
                Back to the track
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

function requirement(s: CodeStage): string {
  switch (s.kind) {
    case "read":
      return s.question ? "Run an example and answer the check to continue." : "Run at least one example to continue.";
    case "predict":
      return "Commit to a prediction to continue.";
    case "parsons":
      return "Get the program running (or try three times) to continue.";
    case "exercise":
      return "Solve it (or submit twice) to continue.";
    case "recall":
      return "Write your explanation to continue.";
    case "checkpoint":
      return "Submit each problem once to finish.";
  }
}

function Stage({ stage, conceptId, onDone, done }: { stage: CodeStage; conceptId: string; onDone: () => void; done: boolean }) {
  switch (stage.kind) {
    case "read":
      return <ReadStage stage={stage} conceptId={conceptId} onDone={onDone} done={done} />;
    case "predict": {
      const ex = EXERCISE_BY_ID[stage.exerciseId] as PredictExercise;
      return (
        <div>
          {stage.intro && <Markdown className="mb-5">{stage.intro}</Markdown>}
          <PredictCard exercise={ex} onDone={onDone} done={done} />
        </div>
      );
    }
    case "parsons": {
      const ex = EXERCISE_BY_ID[stage.exerciseId] as ParsonsExercise;
      return (
        <div>
          {stage.intro && <Markdown className="mb-5">{stage.intro}</Markdown>}
          <ParsonsCard exercise={ex} onDone={onDone} />
        </div>
      );
    }
    case "exercise":
      return <ExerciseStage stage={stage} onDone={onDone} />;
    case "recall":
      return <RecallStage stage={stage} conceptId={conceptId} onDone={onDone} done={done} />;
    case "checkpoint":
      return <CheckpointStage stage={stage} onDone={onDone} done={done} />;
  }
}

function ReadStage({ stage, conceptId, onDone, done }: { stage: Extract<CodeStage, { kind: "read" }>; conceptId: string; onDone: () => void; done: boolean }) {
  const segments = splitRunnable(stage.body);
  const hasCode = segments.some((s) => s.type === "code");
  const [ran, setRan] = useState(done || !hasCode);
  const [answered, setAnswered] = useState(done || !stage.question);
  useEffect(() => {
    if (ran && answered) onDone();
  }, [ran, answered, onDone]);
  return (
    <div data-explain data-concept={conceptId}>
      {segments.map((s, i) => (s.type === "md" ? <Markdown key={i}>{s.text}</Markdown> : <RunnableBlock key={i} code={s.code} expectError={s.expectError} onRun={() => setRan(true)} />))}
      {stage.question && <InlineCheck question={stage.question} conceptId={conceptId} onAnswered={() => setAnswered(true)} answered={false} label={done ? "Check · answered before" : "Check"} />}
    </div>
  );
}

function ExerciseStage({ stage, onDone }: { stage: Extract<CodeStage, { kind: "exercise" }>; onDone: () => void }) {
  const ex = EXERCISE_BY_ID[stage.exerciseId] as RunnableExercise;
  const submits = useRef(0);
  return (
    <div>
      {stage.intro && <Markdown className="mb-5">{stage.intro}</Markdown>}
      <ExerciseWorkspace
        exercise={ex}
        context="lesson-independent"
        onVerdict={(e) => {
          submits.current += 1;
          if (e.verdict.pass || submits.current >= 2) onDone();
        }}
      />
    </div>
  );
}

function CheckpointStage({ stage, onDone, done }: { stage: Extract<CodeStage, { kind: "checkpoint" }>; onDone: () => void; done: boolean }) {
  const [results, setResults] = useState<Record<string, { pass: boolean; hintsUsed: number }>>({});
  const n = stage.exerciseIds.length;
  const firsts = Object.values(results);
  const finished = firsts.length === n;
  const clean = firsts.filter((r) => r.pass && r.hintsUsed === 0).length;
  const passed = finished && clean / n >= stage.pass - 1e-9;
  useEffect(() => {
    if (finished) onDone();
  }, [finished, onDone]);
  return (
    <div>
      <p className="text-fg-2">
        {n} problem{n > 1 ? "s" : ""}, no walkthrough. Your <span className="text-fg">first submission</span> of each counts; hints are allowed but count against you. Pass {Math.ceil(stage.pass * n - 1e-9)} of {n} to pass the checkpoint.
        {done && " (You finished this before; this attempt still counts as fresh evidence.)"}
      </p>
      <div className="mt-8 space-y-14">
        {stage.exerciseIds.map((id, i) => {
          const ex = EXERCISE_BY_ID[id];
          const r = results[id];
          const record = (res: { pass: boolean; hintsUsed: number }) => setResults((m) => (m[id] ? m : { ...m, [id]: res }));
          return (
            <div key={id} data-testid="checkpoint-item">
              <div className="mb-4 flex items-center gap-3">
                <span className="mono text-xs text-fg-4">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-lg font-medium">{ex.title}</h3>
                {r && <span className={clsx("label", r.pass && r.hintsUsed === 0 ? "text-good" : "text-bad")}>{r.pass ? (r.hintsUsed ? "Passed with hints" : "Passed first time") : "Missed"}</span>}
              </div>
              {ex.type === "predict" ? (
                <PredictCard exercise={ex} context="lesson-mastery" onDone={(pass) => record({ pass, hintsUsed: 0 })} />
              ) : ex.type === "parsons" ? (
                <ParsonsCard exercise={ex} context="lesson-mastery" onDone={(pass) => record({ pass, hintsUsed: 0 })} />
              ) : (
                <ExerciseWorkspace
                  exercise={ex}
                  context="lesson-mastery"
                  checkpoint
                  onVerdict={(e) => {
                    if (e.first) record({ pass: e.verdict.pass, hintsUsed: e.hintsUsed });
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      {finished && (
        <div className="fade-up mt-10 border border-line px-4 py-3" data-testid="checkpoint-result" data-pass={passed ? "true" : "false"}>
          <p className={clsx("text-sm font-medium", passed ? "text-good" : "text-accent")}>{passed ? "Checkpoint passed" : "Checkpoint not passed yet"}</p>
          <p className="mt-1 text-sm text-fg-2">
            {clean} of {n} solved on the first submission without hints.{" "}
            {passed ? "That is strong evidence you can do this on your own." : "That is useful information, not a failure: practice this concept, and the next review will check it again."}
          </p>
        </div>
      )}
    </div>
  );
}
