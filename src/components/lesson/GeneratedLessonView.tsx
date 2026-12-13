"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import type { GeneratedLesson } from "@/lib/server/ai-features";
import { MASTERY_LABELS } from "@/lib/learning/mastery";
import { Markdown } from "../Markdown";
import { MasteryGlyph } from "../MasteryGlyph";
import { InlineCheck } from "./InlineCheck";
import { RecallStage } from "./RecallStage";
import { useApp } from "../shell/AppProvider";
import type { LessonContext } from "./LessonPlayer";

/**
 * Concepts without an authored lesson. With an AI provider, a lesson can be
 * generated (and is clearly labelled as such); without one, the page is an
 * honest concept overview.
 */
export function GeneratedLessonView({
  generated,
  concept,
  course,
  subject,
  progress,
  prereqs,
  instruments,
}: LessonContext & { generated: { lesson: GeneratedLesson; model: string | null; provider: string | null; createdAt: string } | null }) {
  const { aiAvailable, openTutor, openPeek, setFocus, refresh } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(!!progress?.lessonCompletedAt);
  const [workedShown, setWorkedShown] = useState(1);

  useEffect(() => {
    setFocus({ conceptId: concept.id });
    return () => setFocus({});
  }, [concept.id, setFocus]);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/ai/lesson/${concept.id}`, { method: "POST", body: {} });
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const L = generated?.lesson;
  const state = progress?.state ?? "unseen";

  return (
    <div className="mx-auto max-w-3xl px-6 pb-32">
      <header className="border-b border-line pt-12 pb-10">
        <p className="label">
          {subject.name} / {course.name}
        </p>
        <h1 className="display mt-5 text-5xl md:text-[68px]">{concept.title}</h1>
        <div className="mt-5" data-explain data-concept={concept.id}>
          <Markdown>{L?.objective ?? concept.summary}</Markdown>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="label flex items-center gap-2">
            <MasteryGlyph state={state} size={10} /> {MASTERY_LABELS[state]}
          </span>
          <span className="label">Level {concept.level}</span>
          <span className="label">~{concept.minutes} min</span>
          {instruments.map((s) => (
            <Link key={s.id} href={`/instruments/${s.id}`} className="label hover:text-fg-2">
              Instrument · {s.title}
            </Link>
          ))}
        </div>
      </header>

      {prereqs.length > 0 && (
        <section className="border-b border-line py-8">
          <p className="label">Builds on</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {prereqs.map((p) => (
              <button key={p.id} onClick={() => openPeek(p.id)} className="chip hover:text-fg">
                <MasteryGlyph state={p.state} size={9} /> {p.title}
              </button>
            ))}
          </div>
        </section>
      )}

      {!L && (
        <section className="py-12">
          <div className="ticks border border-line p-6">
            <p className="label">No authored lesson yet</p>
            <p className="mt-3 text-fg-2">
              Continuum’s demonstration course fully develops the path from derivatives to lift. This concept is mapped in the universe, with its prerequisites and
              dependents, but its lesson hasn’t been written by a human yet.
            </p>
            {aiAvailable ? (
              <>
                <p className="mt-3 text-sm text-fg-3">
                  You can generate a draft lesson with your AI provider. It will be labelled as AI-generated and stored, so it’s generated once. A lesson uses roughly
                  4–10k output tokens (about $0.10–0.25 with Claude Opus 5.5 at current list prices).
                </p>
                <div className="mt-5 flex gap-2">
                  <button className="btn btn-primary" onClick={generate} disabled={busy}>
                    {busy ? "Generating… (up to a minute)" : "Generate a lesson"}
                  </button>
                  <button className="btn" onClick={() => openTutor({ conceptId: concept.id, mode: "explain" })}>
                    Learn with the tutor instead
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/settings" className="btn">
                  Connect an AI provider to generate lessons
                </Link>
                <Link href="/concepts" className="btn btn-ghost">
                  Browse authored lessons
                </Link>
              </div>
            )}
            {error && <p className="mt-4 text-sm text-bad">{error}</p>}
          </div>
        </section>
      )}

      {L && (
        <>
          <div className="mt-8 border-l border-accent/60 pl-4 text-sm text-fg-2">
            <p className="label text-accent">AI-generated draft</p>
            <p className="mt-1">
              Written by {generated!.model ?? "a language model"} on {new Date(generated!.createdAt).toLocaleDateString()}. Not reviewed by a person: check important claims, and
              use the tutor or “Why?” on anything that looks off.
            </p>
          </div>
          {(
            [
              ["Why it matters", L.motivation],
              ["Intuition", L.intuition],
              ["Formal", L.formal],
            ] as const
          ).map(([label, body], i) => (
            <section key={label} className="border-b border-line py-12" data-explain data-concept={concept.id}>
              <p className="label">
                <span className="text-fg-4">{String(i + 1).padStart(2, "0")} — </span>
                {label}
              </p>
              <Markdown className="mt-5">{body}</Markdown>
              {i === 1 && L.checks[0] && <CheckFromAi q={L.checks[0]} conceptId={concept.id} />}
            </section>
          ))}
          <section className="border-b border-line py-12" data-explain data-concept={concept.id}>
            <p className="label">
              <span className="text-fg-4">04 — </span>Worked example
            </p>
            <div className="ticks mt-5 border border-line bg-bg-1/60 px-6 py-5">
              <Markdown>{L.worked.problem}</Markdown>
            </div>
            <ol className="mt-6 space-y-6">
              {L.worked.steps.slice(0, workedShown).map((s, i) => (
                <li key={i} className="fade-up">
                  <p className="label text-fg-2">
                    {i + 1}. {s.label}
                  </p>
                  <Markdown className="mt-1">{s.body}</Markdown>
                </li>
              ))}
            </ol>
            {workedShown < L.worked.steps.length && (
              <button className="btn mt-5" onClick={() => setWorkedShown((n) => n + 1)}>
                Next step
              </button>
            )}
          </section>
          <section className="border-b border-line py-12">
            <p className="label">
              <span className="text-fg-4">05 — </span>Checks
            </p>
            {L.checks.slice(1).map((q, i) => (
              <CheckFromAi key={i} q={q} conceptId={concept.id} />
            ))}
          </section>
          <section className="border-b border-line py-12">
            <p className="label">
              <span className="text-fg-4">06 — </span>Recall
            </p>
            <div className="mt-5">
              <RecallStage stage={{ kind: "recall", title: "Recall", prompt: L.recall.prompt, keyIdeas: L.recall.keyIdeas, modelAnswer: L.recall.modelAnswer }} conceptId={concept.id} onDone={() => {}} done={false} />
            </div>
          </section>
          <section className="border-b border-line py-12" data-explain data-concept={concept.id}>
            <p className="label">
              <span className="text-fg-4">07 — </span>In the world
            </p>
            <Markdown className="mt-5">{L.application}</Markdown>
          </section>
          <div className="flex flex-wrap gap-2 py-10">
            <button
              className="btn btn-primary"
              disabled={completed}
              onClick={async () => {
                await api(`/api/lesson/${concept.id}`, { body: { completed: true } });
                setCompleted(true);
                refresh();
              }}
            >
              {completed ? "Lesson complete" : "Mark lesson complete"}
            </button>
            <button className="btn" onClick={generate} disabled={busy}>
              {busy ? "Regenerating…" : "Regenerate"}
            </button>
            <button className="btn btn-ghost" onClick={() => openTutor({ conceptId: concept.id, mode: "practice" })}>
              Practise with the tutor
            </button>
          </div>
          {error && <p className="text-sm text-bad">{error}</p>}
        </>
      )}
    </div>
  );
}

function CheckFromAi({ q, conceptId }: { q: GeneratedLesson["checks"][number]; conceptId: string }) {
  return (
    <InlineCheck
      conceptId={conceptId}
      label="Check (AI-written)"
      question={{ type: "choice", prompt: q.prompt, options: q.options.map((text, i) => ({ text, correct: i === q.correctIndex })), explanation: q.explanation }}
    />
  );
}
