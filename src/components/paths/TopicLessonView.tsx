"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { api, ApiError } from "@/lib/client/api";
import type { GeneratedLesson } from "@/lib/server/ai-features";
import type { PlanTopic } from "@/lib/learning/project-tasks";
import { Markdown } from "@/components/Markdown";
import { InlineCheck } from "@/components/lesson/InlineCheck";

/**
 * A topic the learner's goal needs that the catalogue doesn't teach. With an
 * AI provider it can hold a drafted lesson (labelled as unreviewed); without
 * one, the page says so plainly and lets the learner track it by hand.
 */
export function TopicLessonView({
  path,
  topic,
  ai,
  generated,
}: {
  path: { id: number; goal: string };
  topic: PlanTopic;
  ai: boolean;
  generated: { lesson: GeneratedLesson; model: string | null; provider: string | null; createdAt: string } | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(topic.done);
  const [shown, setShown] = useState(1);
  const L = generated?.lesson;

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/paths/${path.id}/topics/${topic.id}/lesson`, { method: "POST", body: {} });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const toggleDone = async () => {
    setDone(!done);
    try {
      await api(`/api/paths/${path.id}`, { method: "PATCH", body: { change: { op: "toggleTopic", id: topic.id } } });
    } catch {
      setDone(done);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 pb-32">
      <header className="border-b border-line pt-12 pb-10">
        <p className="label">
          <Link href={`/paths/${path.id}`} className="hover:text-fg-2">
            {path.goal.length > 60 ? `${path.goal.slice(0, 60)}…` : path.goal}
          </Link>{" "}
          / Beyond the catalogue
        </p>
        <h1 className="display mt-5 text-5xl md:text-[64px]">{topic.title}</h1>
        {L && (
          <div className="mt-5">
            <Markdown>{L.objective}</Markdown>
          </div>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button className={clsx("btn btn-sm", done ? "" : "btn-primary")} onClick={toggleDone}>
            {done ? "✓ Done · undo" : "Mark done"}
          </button>
          <span className="label">Not part of Continuum’s authored catalogue</span>
        </div>
      </header>

      {!L && (
        <section className="py-12">
          <div className="ticks border border-line p-6">
            <p className="label">No lesson for this topic</p>
            <p className="mt-3 text-[14.5px] leading-relaxed text-fg-2">
              Your goal needs this, and Continuum doesn’t teach it. The rest of your plan builds the foundations it rests on.
            </p>
            {ai ? (
              <>
                <p className="mt-3 text-[13px] leading-relaxed text-fg-3">
                  You can draft a lesson with your AI provider, pitched at your goal and linked to the lessons on your route. It is stored, so it’s written once, and
                  labelled as unreviewed. A lesson uses roughly 4–10k output tokens (about $0.10–0.25 with Claude Opus 5.5 at current list prices; less on a cheaper model).
                </p>
                <button className="btn btn-primary mt-5" onClick={generate} disabled={busy}>
                  {busy ? "Writing… (up to a minute)" : "Draft a lesson"}
                </button>
              </>
            ) : (
              <>
                <p className="mt-3 text-[13px] leading-relaxed text-fg-3">
                  Drafting a lesson needs an AI provider, which isn’t connected. Until then, study it from a textbook or review paper. Uploading papers to the Library lets
                  you search them and link them to concepts.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/settings" className="btn">
                    Connect an AI provider
                  </Link>
                  <Link href="/library" className="btn btn-ghost">
                    Open the Library
                  </Link>
                </div>
              </>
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
              Written by {generated!.model ?? "a language model"} on {new Date(generated!.createdAt).toLocaleDateString()} for this plan. Not reviewed by a person: check
              important claims against the sources it suggests at the end.
            </p>
          </div>
          {(
            [
              ["Why it matters for your goal", L.motivation],
              ["Intuition", L.intuition],
              ["Formal", L.formal],
            ] as const
          ).map(([label, body], i) => (
            <section key={label} className="border-b border-line py-12">
              <p className="label">
                <span className="text-fg-4">{String(i + 1).padStart(2, "0")} — </span>
                {label}
              </p>
              <Markdown className="mt-5">{body}</Markdown>
              {i === 1 && L.checks[0] && <Check q={L.checks[0]} id={`${topic.id}-0`} />}
            </section>
          ))}
          <section className="border-b border-line py-12">
            <p className="label">
              <span className="text-fg-4">04 — </span>Worked example
            </p>
            <div className="ticks mt-5 border border-line bg-bg-1/60 px-6 py-5">
              <Markdown>{L.worked.problem}</Markdown>
            </div>
            <ol className="mt-6 space-y-6">
              {L.worked.steps.slice(0, shown).map((s, i) => (
                <li key={i} className="fade-up">
                  <p className="label text-fg-2">
                    {i + 1}. {s.label}
                  </p>
                  <Markdown className="mt-1">{s.body}</Markdown>
                </li>
              ))}
            </ol>
            {shown < L.worked.steps.length && (
              <button className="btn mt-5" onClick={() => setShown((n) => n + 1)}>
                Next step
              </button>
            )}
          </section>
          {L.checks.length > 1 && (
            <section className="border-b border-line py-12">
              <p className="label">
                <span className="text-fg-4">05 — </span>Checks
              </p>
              {L.checks.slice(1).map((q, i) => (
                <Check key={i} q={q} id={`${topic.id}-${i + 1}`} />
              ))}
            </section>
          )}
          <section className="border-b border-line py-12">
            <p className="label">
              <span className="text-fg-4">06 — </span>Recall
            </p>
            <Recall prompt={L.recall.prompt} keyIdeas={L.recall.keyIdeas} modelAnswer={L.recall.modelAnswer} />
          </section>
          <section className="border-b border-line py-12">
            <p className="label">
              <span className="text-fg-4">07 — </span>Applying it, and where to read next
            </p>
            <Markdown className="mt-5">{L.application}</Markdown>
          </section>
          <div className="flex flex-wrap gap-2 py-10">
            <button className={clsx("btn", !done && "btn-primary")} onClick={toggleDone}>
              {done ? "✓ Done · undo" : "Mark topic done"}
            </button>
            <button className="btn" onClick={generate} disabled={busy}>
              {busy ? "Rewriting…" : "Redraft"}
            </button>
            <Link href={`/paths/${path.id}`} className="btn btn-ghost">
              Back to the plan
            </Link>
          </div>
          {error && <p className="text-sm text-bad">{error}</p>}
        </>
      )}
    </div>
  );
}

function Check({ q, id }: { q: GeneratedLesson["checks"][number]; id: string }) {
  // Not recorded as mastery evidence: the topic isn't a catalogue concept.
  return (
    <InlineCheck
      conceptId={id}
      record={false}
      label="Check (AI-written)"
      question={{ type: "choice", prompt: q.prompt, options: q.options.map((text, i) => ({ text, correct: i === q.correctIndex })), explanation: q.explanation }}
    />
  );
}

function Recall({ prompt, keyIdeas, modelAnswer }: { prompt: string; keyIdeas: string[]; modelAnswer: string }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-5">
      <Markdown>{prompt}</Markdown>
      <textarea
        className="field mt-4 min-h-[120px] w-full text-[14.5px] leading-relaxed"
        placeholder="Write it from memory first, then compare."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {!open ? (
        <button className="btn mt-3" disabled={text.trim().length < 20} onClick={() => setOpen(true)}>
          Compare with the key ideas
        </button>
      ) : (
        <div className="fade-up mt-5 border-l border-line-2 pl-4">
          <p className="label">Key ideas: did you have each?</p>
          <ul className="mt-2 space-y-1">
            {keyIdeas.map((k) => (
              <li key={k} className="text-[14px] text-fg-2">
                ○ {k}
              </li>
            ))}
          </ul>
          <p className="label mt-5">A model answer</p>
          <Markdown className="mt-2">{modelAnswer}</Markdown>
        </div>
      )}
    </div>
  );
}
