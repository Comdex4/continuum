"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { LANGUAGES, type ClassExercise, type CodeLanguage, type FunctionExercise, type ProgramExercise } from "@/content/code/types";
import { ERROR_LABELS } from "@/content/types";
import type { AttemptContext } from "@/lib/learning/mastery";
import { api } from "@/lib/client/api";
import { browserRunner, warmUp } from "@/lib/code/client";
import { judge, type TestOutcome, type Verdict } from "@/lib/code/judge";
import { show } from "@/lib/code/compare";
import { classStarter, languagesOf, starterFor } from "@/lib/code/starter";
import { loadDraft, saveDraft, usePreferredLanguage } from "@/lib/code/prefs";
import { Markdown } from "../Markdown";
import { useApp } from "../shell/AppProvider";
import { CodeEditor } from "./CodeEditor";
import { ErrorView, RuntimeStatus } from "./OutputPanel";

export type RunnableExercise = FunctionExercise | ClassExercise | ProgramExercise;

export interface VerdictEvent {
  verdict: Verdict;
  /** This was the first submission of the exercise in this workspace. */
  first: boolean;
  hintsUsed: number;
  /** The reference solution was shown before this submission. */
  sawSolution: boolean;
}

export function starterIn(ex: RunnableExercise, lang: CodeLanguage): string {
  if (ex.type === "program") return ex.starter;
  if (ex.type === "class") return classStarter(ex, lang);
  return ex.starter?.[lang] ?? starterFor(ex, lang);
}

export function solutionIn(ex: RunnableExercise, lang: CodeLanguage): string | undefined {
  if (ex.type === "program") return ex.solution;
  return ex.solutions[lang] ?? (lang === "typescript" ? ex.solutions.javascript : undefined);
}

function useLanguageFor(ex: RunnableExercise): [CodeLanguage, (l: CodeLanguage) => void, CodeLanguage[]] {
  const langs = languagesOf(ex);
  const [pref, setPref] = usePreferredLanguage();
  const lang = langs.includes(pref) ? pref : langs[0];
  return [lang, setPref, langs];
}

export function LanguagePicker({ value, options, onChange }: { value: CodeLanguage; options: CodeLanguage[]; onChange: (l: CodeLanguage) => void }) {
  if (options.length < 2) return <span className="label">{LANGUAGES[value].name}</span>;
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Language">
      {options.map((l) => (
        <button key={l} role="radio" aria-checked={l === value} className={clsx("chip", l === value && "chip-on")} onClick={() => onChange(l)} title={LANGUAGES[l].note} data-testid={`lang-${l}`}>
          {LANGUAGES[l].name}
        </button>
      ))}
    </div>
  );
}

/**
 * Write code, run it against the examples, submit it against hidden tests and
 * (for algorithm problems) an efficiency check. Hints come one at a time; the
 * reference solution unlocks after solving or after three failed submissions.
 */
export function ExerciseWorkspace({
  exercise: ex,
  context,
  layout = "inline",
  showPrompt = true,
  checkpoint = false,
  record = true,
  firstOnly = false,
  onVerdict,
}: {
  exercise: RunnableExercise;
  context: AttemptContext;
  layout?: "inline" | "split";
  showPrompt?: boolean;
  checkpoint?: boolean;
  record?: boolean;
  /** Record only the first submission (reviews: one graded attempt per review). */
  firstOnly?: boolean;
  onVerdict?: (e: VerdictEvent) => void;
}) {
  const { openTutor, refresh } = useApp();
  const [lang, setLang, langs] = useLanguageFor(ex);
  const [code, setCode] = useState(() => starterIn(ex, lang));
  const [verdict, setVerdict] = useState<(Verdict & { mode: "run" | "submit" }) | null>(null);
  const [running, setRunning] = useState<"run" | "submit" | null>(null);
  const [hints, setHints] = useState(0);
  const [submits, setSubmits] = useState(0);
  const [failed, setFailed] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [sawSolution, setSawSolution] = useState(false);
  const [crash, setCrash] = useState<string | null>(null);
  const [verdictKey, setVerdictKey] = useState(0);
  const started = useRef(Date.now());
  const loadedFor = useRef<string>("");

  // Load the draft for this exercise + language (client only).
  useEffect(() => {
    const key = `${ex.id}:${lang}`;
    if (loadedFor.current === key) return;
    loadedFor.current = key;
    setCode(loadDraft(ex.id, lang) ?? starterIn(ex, lang));
    setVerdict(null);
    warmUp(lang);
  }, [ex, lang]);

  useEffect(() => {
    if (loadedFor.current !== `${ex.id}:${lang}`) return;
    const t = setTimeout(() => saveDraft(ex.id, lang, code === starterIn(ex, lang) ? null : code), 400);
    return () => clearTimeout(t);
  }, [code, ex, lang]);

  const exec = useCallback(
    async (mode: "run" | "submit") => {
      if (running) return;
      setRunning(mode);
      setCrash(null);
      try {
        const v = await judge(ex, lang, code, browserRunner, { mode, seed: (Date.now() % 100000) + 1 });
        setVerdict({ ...v, mode });
        setVerdictKey((k) => k + 1);
        if (mode !== "submit") return;
        const first = submits === 0;
        setSubmits((n) => n + 1);
        if (v.pass) setSolved(true);
        else setFailed((n) => n + 1);
        onVerdict?.({ verdict: v, first, hintsUsed: hints, sawSolution });
        const shouldRecord = record && !sawSolution && !solved && (!(checkpoint || firstOnly) || first);
        if (shouldRecord) {
          await api("/api/code/attempt", {
            body: {
              exerciseId: ex.id,
              context,
              language: lang,
              code,
              correct: v.pass,
              score: v.total ? v.passed / v.total : 0,
              errorType: v.errorType ?? null,
              hintsUsed: hints,
              timeMs: Date.now() - started.current,
            },
          }).catch(() => undefined);
          refresh();
        }
      } catch (e) {
        setCrash((e as Error).message || "The sandbox failed.");
      } finally {
        setRunning(null);
      }
    },
    [running, ex, lang, code, submits, hints, sawSolution, solved, record, checkpoint, firstOnly, context, onVerdict, refresh],
  );

  const solutionUnlocked = solved || failed >= 3 || ((checkpoint || firstOnly) && submits > 0);
  const solution = solutionIn(ex, lang);
  const errorLine = verdict?.error?.line ?? null;
  const fixNote = ex.type === "function" && ex.fix;

  const prompt = showPrompt && (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Difficulty level={ex.difficulty} />
        {ex.kind === "transfer" && <span className="label text-cool">Transfer</span>}
        {fixNote && <span className="label text-accent">Fix the bug</span>}
        {ex.tags?.map((t) => (
          <span key={t} className="label text-fg-4">
            {t}
          </span>
        ))}
      </div>
      <Markdown className="mt-3">{ex.prompt}</Markdown>
      {ex.type === "function" && <Examples ex={ex} lang={lang} />}
      {ex.type === "class" && <ClassExamples ex={ex} />}
      {ex.type === "program" && <ProgramExamples ex={ex} />}
    </div>
  );

  const aside = (
    <div className="space-y-4">
      {ex.hints.length > 0 && (
        <div>
          <div className="flex items-center gap-3">
            <button className="btn btn-sm" disabled={hints >= ex.hints.length} onClick={() => setHints((h) => h + 1)} data-testid="hint">
              {hints === 0 ? "Hint" : hints >= ex.hints.length ? "No more hints" : "Next hint"}
            </button>
            <span className="label text-fg-4">
              {hints}/{ex.hints.length}
              {checkpoint && " · hints count against the check"}
            </span>
          </div>
          {hints > 0 && (
            <ol className="mt-3 space-y-2">
              {ex.hints.slice(0, hints).map((h, i) => (
                <li key={i} className="fade-up flex gap-3 border-l border-line-2 pl-3 text-sm text-fg-2">
                  <span className="mono text-[10px] text-fg-4">{i + 1}</span>
                  <Markdown small>{h}</Markdown>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      {solution && (
        <div>
          {!showSolution ? (
            <button
              className="btn btn-ghost btn-sm"
              disabled={!solutionUnlocked}
              onClick={() => {
                setShowSolution(true);
                if (!solved) setSawSolution(true);
              }}
              data-testid="show-solution"
              title={solutionUnlocked ? undefined : "Unlocks after you solve it or after three failed submissions"}
            >
              {solutionUnlocked ? (solved ? "Compare with a reference solution" : "Show a reference solution") : `Solution unlocks after solving${checkpoint ? "" : " or 3 tries"}`}
            </button>
          ) : (
            <div className="fade-up">
              <p className="label">Reference solution · {LANGUAGES[lang].name}</p>
              <div className="mt-2 border border-line">
                <CodeEditor value={solution} language={ex.type === "program" ? "python" : lang} readOnly minLines={2} />
              </div>
              {"complexity" in ex && ex.complexity && (
                <p className="mt-2 text-xs text-fg-3">
                  Time <span className="mono text-fg-2">{ex.complexity.time}</span> · Space <span className="mono text-fg-2">{ex.complexity.space}</span>
                </p>
              )}
              {ex.explanation && <Markdown className="mt-3" small>{ex.explanation}</Markdown>}
              {!solved && <p className="mt-2 text-xs text-fg-3">Read it, close it, then write it again yourself from memory: that is what makes it stick.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const editor = (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 border border-b-0 border-line bg-bg-1 px-2 py-1.5">
        <LanguagePicker
          value={lang}
          options={langs}
          onChange={(l) => {
            setLang(l);
          }}
        />
        <div className="flex items-center gap-2">
          <RuntimeStatus language={lang} />
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (code === starterIn(ex, lang) || window.confirm("Reset to the starter code? Your changes will be lost.")) {
                setCode(starterIn(ex, lang));
                setVerdict(null);
              }
            }}
          >
            Reset
          </button>
        </div>
      </div>
      <div className="border border-line">
        <CodeEditor value={code} onChange={setCode} language={ex.type === "program" ? "python" : lang} onRun={() => exec("run")} onSubmit={() => exec("submit")} errorLine={errorLine} minLines={layout === "split" ? 14 : 6} maxHeight={layout === "split" ? 560 : 460} label={`${ex.title} solution`} />
      </div>
      {LANGUAGES[lang].note && langs.length > 1 && <p className="mt-1 text-[11px] text-fg-4">{LANGUAGES[lang].note}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className="btn" onClick={() => exec("run")} disabled={!!running} data-testid="run">
          {running === "run" ? "Running…" : "▶ Run examples"}
        </button>
        <button className="btn btn-primary" onClick={() => exec("submit")} disabled={!!running} data-testid="submit">
          {running === "submit" ? "Checking…" : "Submit"}
        </button>
        <span className="label hidden text-fg-4 md:inline">Ctrl+Enter run · Ctrl+Shift+Enter submit</span>
        <span className="flex-1" />
        <button
          className="btn btn-ghost btn-sm"
          onClick={() =>
            openTutor({
              conceptId: ex.conceptId,
              selection: `Exercise "${ex.title}" (${LANGUAGES[lang].name}).\n\nMy code:\n${code}\n\n${verdict ? `Last result: ${verdict.summary}${verdict.error ? `\n${verdict.error.text}` : ""}` : "Not run yet."}`,
            })
          }
        >
          Ask the tutor
        </button>
      </div>
      {crash && <p className="mt-3 text-sm text-bad">{crash}</p>}
      {verdict && <Results key={verdictKey} verdict={verdict} lang={lang} ex={ex} />}
    </div>
  );

  if (layout === "split")
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" data-testid="workspace">
        <div className="min-w-0 space-y-6">
          {prompt}
          {aside}
        </div>
        <div className="min-w-0">{editor}</div>
      </div>
    );

  return (
    <div className="space-y-5" data-testid="workspace">
      {prompt}
      {editor}
      {aside}
    </div>
  );
}

function Difficulty({ level }: { level: number }) {
  const name = level <= 2 ? "Easy" : level === 3 ? "Medium" : "Hard";
  return (
    <span className={clsx("label", level <= 2 ? "text-good" : level === 3 ? "text-accent" : "text-bad")} title={`Difficulty ${level} of 5`}>
      {name}
    </span>
  );
}

function Examples({ ex, lang }: { ex: FunctionExercise; lang: CodeLanguage }) {
  const visible = ex.tests.filter((t) => !t.hidden).slice(0, 3);
  if (!visible.length) return null;
  const params = ex.signature.params.map((p) => p.name);
  return (
    <div className="mt-4 space-y-2">
      {visible.map((t, i) => (
        <div key={i} className="border-l border-line-2 pl-3">
          <p className="label text-fg-4">Example {i + 1}</p>
          <pre className="mono mt-1 text-[12.5px] whitespace-pre-wrap text-fg-2">
            <span className="text-fg-3">Input: </span>
            {t.args.map((a, j) => `${params[j] ?? `arg${j}`} = ${show(a, lang)}`).join(", ")}
            {"\n"}
            <span className="text-fg-3">Output: </span>
            {ex.mutates !== undefined ? `${params[ex.mutates]} becomes ${show(t.expected, lang)}` : ex.validate ? "(any valid answer)" : show(t.expected, lang)}
          </pre>
          {t.note && <p className="text-xs text-fg-3">{t.note}</p>}
        </div>
      ))}
    </div>
  );
}

function opsLine(ops: string[], args: unknown[][], expected?: unknown[]) {
  return ops
    .map((op, i) => {
      const call = `${op}(${(args[i] ?? []).map((a) => show(a)).join(", ")})`;
      const out = expected?.[i];
      return i === 0 || out === null || out === undefined ? call : `${call} → ${show(out)}`;
    })
    .join("\n");
}

function ClassExamples({ ex }: { ex: ClassExercise }) {
  const t = ex.tests.find((x) => !x.hidden);
  if (!t) return null;
  return (
    <div className="mt-4 border-l border-line-2 pl-3">
      <p className="label text-fg-4">Example</p>
      <pre className="mono mt-1 text-[12.5px] whitespace-pre-wrap text-fg-2">{opsLine(t.ops, t.args, t.expected)}</pre>
    </div>
  );
}

function ProgramExamples({ ex }: { ex: ProgramExercise }) {
  const visible = ex.tests.filter((t) => !t.hidden).slice(0, 2);
  return (
    <div className="mt-4 space-y-2">
      {visible.map((t, i) => (
        <div key={i} className="border-l border-line-2 pl-3">
          <p className="label text-fg-4">Example {i + 1}</p>
          {t.stdin && (
            <pre className="mono mt-1 text-[12.5px] whitespace-pre-wrap text-fg-3">
              Typed in:{"\n"}
              <span className="text-fg-2">{t.stdin.trimEnd()}</span>
            </pre>
          )}
          <pre className="mono mt-1 text-[12.5px] whitespace-pre-wrap text-fg-3">
            Prints:{"\n"}
            <span className="text-fg-2">{t.stdout}</span>
          </pre>
        </div>
      ))}
    </div>
  );
}

function Results({ verdict, lang, ex }: { verdict: Verdict & { mode: "run" | "submit" }; lang: CodeLanguage; ex: RunnableExercise }) {
  const firstFail = verdict.tests.findIndex((t) => t.status !== "pass" && t.status !== "skipped");
  const [open, setOpen] = useState<number>(firstFail >= 0 ? firstFail : 0);
  const good = verdict.pass;
  return (
    <div className="fade-up mt-5 border border-line" data-testid="verdict" data-pass={good ? "true" : "false"}>
      <div className={clsx("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5", good ? "bg-[rgb(163_203_176/0.07)]" : "bg-[rgb(220_143_128/0.06)]")}>
        <span className={clsx("text-sm font-medium", good ? "text-good" : "text-bad")}>{good ? (verdict.mode === "submit" ? "Accepted" : "Examples pass") : verdict.errorType === "efficiency" ? "Too slow" : "Not yet"}</span>
        <span className="text-sm text-fg-2">{verdict.summary}</span>
        {!good && verdict.errorType && <span className="label text-fg-4">{ERROR_LABELS[verdict.errorType]}</span>}
        {good && verdict.mode === "run" && <span className="text-xs text-fg-3">Submit to run the hidden tests{"perf" in ex && ex.perf ? " and the efficiency check" : ""}.</span>}
      </div>
      {verdict.error && verdict.tests.every((t) => t.status !== "pass") && (
        <div className="border-b border-line px-3 py-2.5">
          <ErrorView error={verdict.error} />
        </div>
      )}
      <div className="flex flex-wrap gap-1 px-3 pt-2.5">
        {verdict.tests.map((t, i) => (
          <button key={i} onClick={() => setOpen(i)} className={clsx("chip", open === i && "chip-on")} data-testid="test-chip" data-status={t.status}>
            <span className={clsx(open !== i && (t.status === "pass" ? "text-good" : t.status === "skipped" ? "text-fg-4" : "text-bad"))}>{t.status === "pass" ? "✓" : t.status === "skipped" ? "–" : "✗"}</span>
            {t.hidden ? `Hidden ${i + 1}` : `Test ${i + 1}`}
          </button>
        ))}
      </div>
      {verdict.tests[open] && <TestDetail t={verdict.tests[open]} lang={lang} ex={ex} />}
      {verdict.perf && <PerfPanel perf={verdict.perf} complexity={"complexity" in ex ? ex.complexity : undefined} />}
    </div>
  );
}

function TestDetail({ t, lang, ex }: { t: TestOutcome; lang: CodeLanguage; ex: RunnableExercise }) {
  if (t.status === "skipped") return <p className="px-3 py-3 text-xs text-fg-3">Not run: an earlier test stopped the run.</p>;
  const isProgram = ex.type === "program";
  const params = ex.type === "function" ? ex.signature.params.map((p) => p.name) : [];
  let input: string | null = null;
  if (ex.type === "class" && t.input) {
    const ci = t.input as { ops: string[]; args: unknown[][] };
    input = opsLine(ci.ops, ci.args);
  } else if (ex.type === "function" && Array.isArray(t.input)) input = (t.input as unknown[]).map((a, j) => `${params[j] ?? `arg${j}`} = ${show(a, lang)}`).join("\n");
  else if (isProgram && typeof t.input === "string" && t.input) input = t.input.trimEnd();
  const fmt = (v: unknown) => (isProgram ? String(v ?? "") : ex.type === "class" ? (v as unknown[] | undefined)?.map((x) => show(x, lang)).join(", ") ?? "" : show(v, lang));
  return (
    <div className="space-y-3 px-3 py-3 text-[12.5px]">
      {t.note && <p className="text-xs text-fg-3">{t.note}</p>}
      {input !== null && (
        <Field label={isProgram ? "Typed in" : "Input"}>
          <pre className="mono whitespace-pre-wrap text-fg-2">{input}</pre>
        </Field>
      )}
      {t.status !== "error" && t.status !== "timeout" && (
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={isProgram ? "Your output" : "Your result"}>
            <pre className={clsx("mono whitespace-pre-wrap", t.status === "pass" ? "text-good" : "text-bad")} data-testid="got">
              {fmt(t.got) || <span className="text-fg-4">(nothing)</span>}
            </pre>
          </Field>
          <Field label="Expected">
            <pre className="mono whitespace-pre-wrap text-fg-2">{ex.type === "function" && ex.validate ? "any valid answer" : fmt(t.expected)}</pre>
          </Field>
        </div>
      )}
      {t.reason && <p className="text-xs text-bad">{t.reason}</p>}
      {t.status === "timeout" && <p className="text-xs text-bad">This test ran past the time limit. Look for a loop that never ends, or an approach that does far too much work.</p>}
      {t.error && <ErrorView error={t.error} />}
      {!isProgram && t.stdout && (
        <Field label="Printed">
          <pre className="mono max-h-40 overflow-auto whitespace-pre-wrap text-fg-3">{t.stdout}</pre>
        </Field>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="label text-fg-4">{label}</p>
      <div className="mt-1 border border-line bg-bg px-2.5 py-2">{children}</div>
    </div>
  );
}

function PerfPanel({ perf, complexity }: { perf: NonNullable<Verdict["perf"]>; complexity?: { time: string; space: string } }) {
  const max = Math.max(perf.limitMs, ...perf.times);
  return (
    <div className="border-t border-line px-3 py-3" data-testid="perf">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className="label">Efficiency</span>
        <span className={clsx("text-sm", perf.pass ? "text-good" : "text-bad")}>{perf.growth}</span>
        {complexity && <span className="label text-fg-4">Target {complexity.time}</span>}
      </div>
      <p className="mt-1 text-xs text-fg-2">{perf.message}</p>
      <div className="mt-3 space-y-1">
        {perf.sizes.map((n, i) => {
          const ms = perf.times[i];
          const ran = ms !== undefined;
          return (
            <div key={n} className="grid grid-cols-[72px_minmax(0,1fr)_64px] items-center gap-2 text-[11px]">
              <span className="mono text-right text-fg-3">n = {n.toLocaleString()}</span>
              <div className="relative h-2 bg-bg-3">
                {ran && <div className={clsx("absolute inset-y-0 left-0", ms > perf.limitMs ? "bg-bad" : "bg-fg-3")} style={{ width: `${Math.max(1, Math.min(100, (Math.sqrt(ms) / Math.sqrt(max)) * 100))}%` }} />}
              </div>
              <span className="mono text-fg-3">{ran ? `${ms < 1 ? ms.toFixed(2) : Math.round(ms)} ms` : "skipped"}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-fg-4">Measured in your browser (bar length on a square-root scale). Limit {perf.limitMs} ms per call at the largest size.</p>
    </div>
  );
}
