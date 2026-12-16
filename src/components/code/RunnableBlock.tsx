"use client";

import { useState } from "react";
import type { CodeLanguage } from "@/content/code/types";
import type { CodeError, TraceResult } from "@/lib/code/engine";
import { browserRunner } from "@/lib/code/client";
import { defaultStdin } from "@/lib/code/segments";
import { CodeEditor } from "./CodeEditor";
import { OutputPanel, RuntimeStatus } from "./OutputPanel";
import { TraceViewer } from "./TraceViewer";

/**
 * An editable, runnable example inside a lesson. Learners are encouraged to
 * change it and run it again: tinkering is how the rules become intuitive.
 */
export function RunnableBlock({ code: initial, language = "python", expectError = false, onRun }: { code: string; language?: CodeLanguage; expectError?: boolean; onRun?: () => void }) {
  const [code, setCode] = useState(initial);
  const [stdin, setStdin] = useState(() => defaultStdin(initial));
  const [out, setOut] = useState<{ stdout: string; error: CodeError | null; ms: number; images?: string[] } | null>(null);
  const [running, setRunning] = useState(false);
  const [trace, setTrace] = useState<TraceResult | null>(null);
  const usesInput = /\binput\(/.test(code);

  async function run() {
    if (running) return;
    setRunning(true);
    setTrace(null);
    try {
      const r = await browserRunner.run(language, code, stdin, true);
      setOut(r);
    } catch (e) {
      setOut({ stdout: "", error: { type: "SandboxError", message: (e as Error).message, line: null, text: (e as Error).message }, ms: 0 });
    } finally {
      setRunning(false);
      onRun?.();
    }
  }

  async function step() {
    if (running) return;
    setRunning(true);
    try {
      setTrace(await browserRunner.trace(code, stdin));
    } finally {
      setRunning(false);
      onRun?.();
    }
  }

  const edited = code !== initial;
  return (
    <div className="not-prose my-6" data-testid="runnable">
      {trace ? (
        <TraceViewer code={code} trace={trace} onClose={() => setTrace(null)} />
      ) : (
        <>
          <div className="border border-line">
            <CodeEditor value={code} onChange={setCode} language={language} onRun={run} errorLine={out?.error?.line ?? null} minLines={1} label="Example code" />
            <div className="flex flex-wrap items-center gap-2 border-t border-line bg-bg-1 px-2 py-1.5">
              <button className="btn btn-sm btn-primary" onClick={run} disabled={running} data-testid="run-example">
                ▶ Run
              </button>
              {language === "python" && (
                <button className="btn btn-sm" onClick={step} disabled={running} title="Watch it run one line at a time">
                  Step through
                </button>
              )}
              {edited && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setCode(initial);
                    setOut(null);
                  }}
                >
                  Reset
                </button>
              )}
              <span className="flex-1" />
              <RuntimeStatus language={language} />
              {expectError && !out && <span className="label text-fg-4">This one fails on purpose</span>}
              <span className="label hidden text-fg-4 sm:inline">Edit me · Ctrl+Enter runs</span>
            </div>
          </div>
          {usesInput && (
            <label className="mt-2 flex items-start gap-3 text-xs text-fg-3">
              <span className="label mt-2 shrink-0">Input</span>
              <textarea className="field mono min-h-[2.4rem] flex-1 text-[12.5px]" rows={Math.min(4, Math.max(1, stdin.split("\n").length - 1))} value={stdin} onChange={(e) => setStdin(e.target.value)} aria-label="Typed input, one line per input() call" />
            </label>
          )}
          {(out || running) && <OutputPanel className="mt-2" stdout={out?.stdout} error={out?.error} running={running} ms={out?.ms} images={out?.images} />}
        </>
      )}
    </div>
  );
}
