"use client";

import { useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/client/api";
import type { LessonStage } from "@/content/types";
import { Markdown } from "../Markdown";
import { useApp } from "../shell/AppProvider";

interface GradeResult {
  graded: "ai" | "self" | "unavailable";
  score?: number;
  covered?: string[];
  missing?: string[];
  misconceptions?: string[];
  feedback?: string;
}

/**
 * Free recall: explain the idea from memory (earlier stages are blurred).
 * Graded against key ideas by AI when available, otherwise self-assessed
 * against the model answer (weighted as weaker evidence).
 */
export function RecallStage({ stage, conceptId, onDone, done }: { stage: Extract<LessonStage, { kind: "recall" }>; conceptId: string; onDone: () => void; done: boolean }) {
  const { aiAvailable } = useApp();
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"write" | "grading" | "self" | "result">(done ? "result" : "write");
  const [result, setResult] = useState<GradeResult | null>(null);
  const [ticked, setTicked] = useState<boolean[]>(() => stage.keyIdeas.map(() => false));
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (text.trim().length < 15) return setError("Write at least a sentence or two: the effort of retrieval is what builds memory.");
    setError(null);
    if (!aiAvailable) return setPhase("self");
    setPhase("grading");
    try {
      const r = await api<GradeResult>("/api/grade", {
        body: { conceptId, context: "recall", prompt: stage.prompt, keyIdeas: stage.keyIdeas, modelAnswer: stage.modelAnswer, response: text },
      });
      if (r.graded === "unavailable") return setPhase("self");
      setResult(r);
      setPhase("result");
      onDone();
    } catch (e) {
      setError(`${(e as Error).message} You can assess yourself instead.`);
      setPhase("self");
    }
  }

  async function selfGrade() {
    const score = ticked.filter(Boolean).length / stage.keyIdeas.length;
    await api("/api/grade", {
      body: { conceptId, context: "recall", prompt: stage.prompt, keyIdeas: stage.keyIdeas, modelAnswer: stage.modelAnswer, response: text, selfScore: score },
    }).catch(() => {});
    setResult({ graded: "self", score });
    setPhase("result");
    onDone();
  }

  return (
    <div>
      <Markdown>{stage.prompt}</Markdown>
      <p className="mt-2 text-xs text-fg-3">The lesson above is hidden while you write. Explain it in your own words, as if to a friend.</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={phase !== "write"}
        rows={7}
        className="field mt-4 leading-relaxed"
        placeholder={done ? "Recall completed earlier. Write again to practise." : "Start writing…"}
        data-testid="recall-input"
      />
      {error && <p className="mt-2 text-sm text-accent">{error}</p>}
      {phase === "write" && (
        <button className="btn btn-primary mt-3" onClick={submit}>
          {aiAvailable ? "Submit for feedback" : "Compare with model answer"}
        </button>
      )}
      {phase === "grading" && <p className="label pulse-dot mt-3">Reading your explanation</p>}
      {phase === "self" && (
        <div className="fade-up mt-6 border border-line p-5">
          <p className="label">Model answer</p>
          <Markdown className="mt-2" small>
            {stage.modelAnswer}
          </Markdown>
          <p className="label mt-6">Which key ideas did your explanation include?</p>
          <div className="mt-3 space-y-1.5">
            {stage.keyIdeas.map((k, i) => (
              <label key={i} className={clsx("flex cursor-pointer items-start gap-3 border px-3 py-2 text-sm", ticked[i] ? "border-fg-3" : "border-line")}>
                <input type="checkbox" checked={ticked[i]} onChange={() => setTicked((t) => t.map((x, j) => (j === i ? !x : x)))} className="mt-1 accent-[#e8b47e]" />
                <Markdown small className="[&_p]:m-0">
                  {k}
                </Markdown>
              </label>
            ))}
          </div>
          <button className="btn btn-primary mt-4" onClick={selfGrade}>
            Record self-assessment
          </button>
          <p className="mt-2 text-xs text-fg-3">Self-assessment counts as weaker evidence than graded explanations. Be honest; this only affects your own review schedule.</p>
        </div>
      )}
      {phase === "result" && result && (
        <div className="fade-up mt-6 border-l border-line-3 pl-5">
          <p className="label">{result.graded === "ai" ? "Feedback" : "Self-assessment recorded"} · {Math.round((result.score ?? 0) * 100)}%</p>
          {result.feedback && <Markdown className="mt-2" small>{result.feedback}</Markdown>}
          {!!result.covered?.length && (
            <p className="mt-3 text-sm text-good">Covered: <span className="text-fg-2">{result.covered.join("; ")}</span></p>
          )}
          {!!result.missing?.length && (
            <p className="mt-1 text-sm text-accent">Missing: <span className="text-fg-2">{result.missing.join("; ")}</span></p>
          )}
          {!!result.misconceptions?.length && (
            <p className="mt-1 text-sm text-bad">Check: <span className="text-fg-2">{result.misconceptions.join("; ")}</span></p>
          )}
          {result.graded === "ai" && (
            <details className="mt-4">
              <summary className="label cursor-pointer">Model answer</summary>
              <Markdown className="mt-2" small>
                {stage.modelAnswer}
              </Markdown>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
