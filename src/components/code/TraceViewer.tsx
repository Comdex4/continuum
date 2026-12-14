"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import type { TraceResult } from "@/lib/code/engine";
import { CodeEditor } from "./CodeEditor";
import { ErrorView } from "./OutputPanel";

/**
 * Step through a Python run one line at a time: the line about to run, every
 * variable in every active function call, and the output so far. Seeing the
 * state change is the fastest way to build an accurate mental model of code.
 */
export function TraceViewer({ code, trace, onClose }: { code: string; trace: TraceResult; onClose: () => void }) {
  const steps = trace.steps;
  const [i, setI] = useState(0);
  const last = Math.max(0, steps.length - 1);
  const step = steps[Math.min(i, last)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.(".cm-editor, input, textarea")) return;
      if (e.key === "ArrowRight") setI((x) => Math.min(last, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  const prev = i > 0 ? steps[i - 1] : undefined;
  const changed = new Set<string>();
  if (prev && step) {
    const before = new Map(prev.stack.at(-1)?.vars.map(([n, r]) => [n, r]) ?? []);
    for (const [n, r] of step.stack.at(-1)?.vars ?? []) if (before.get(n) !== r) changed.add(n);
  }

  if (!steps.length)
    return (
      <div className="border border-line bg-bg-1 p-3">
        {trace.error ? <ErrorView error={trace.error} /> : <p className="text-xs text-fg-3">Nothing to step through.</p>}
        <button className="btn btn-ghost btn-sm mt-3" onClick={onClose}>
          Close
        </button>
      </div>
    );

  return (
    <div className="border border-line-2 bg-bg-1" data-testid="trace">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-3 py-2">
        <span className="label text-accent">Step through</span>
        <button className="btn btn-sm" onClick={() => setI(0)} disabled={i === 0} aria-label="First step">
          ⏮
        </button>
        <button className="btn btn-sm" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0} data-testid="trace-prev">
          ← Back
        </button>
        <button className="btn btn-sm btn-primary" onClick={() => setI((x) => Math.min(last, x + 1))} disabled={i >= last} data-testid="trace-next">
          Next →
        </button>
        <button className="btn btn-sm" onClick={() => setI(last)} disabled={i >= last} aria-label="Last step">
          ⏭
        </button>
        <input type="range" min={0} max={last} value={i} onChange={(e) => setI(Number(e.target.value))} className="min-w-24 flex-1 accent-[#e8b47e]" aria-label="Step" />
        <span className="label tabular-nums" data-testid="trace-pos">
          Step {i + 1} / {steps.length}
        </span>
        <button className="btn btn-ghost btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="grid gap-0 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="border-b border-line md:border-r md:border-b-0">
          <CodeEditor value={code} language="python" readOnly highlightLine={step.line} errorLine={step.event === "exception" ? step.line : null} minLines={2} />
          <p className="border-t border-line px-3 py-2 text-xs text-fg-3">
            {step.event === "return" ? (
              <>
                <span className="text-fg-2">{step.stack.at(-1)?.name}</span> returns <span className="mono text-accent">{step.ret}</span>
              </>
            ) : step.event === "exception" ? (
              <span className="text-bad">An exception is raised on line {step.line}</span>
            ) : (
              <>
                About to run line <span className="mono text-fg">{step.line}</span>
              </>
            )}
            <span className="ml-2 text-fg-4">· ← → keys step</span>
          </p>
        </div>
        <div className="min-w-0">
          <div className="px-3 pt-2.5">
            <p className="label">Variables</p>
            <div className="mt-2 space-y-3">
              {[...step.stack].reverse().map((f, fi) => (
                <div key={fi} className={clsx(fi > 0 && "opacity-60")}>
                  <p className="mono text-[11px] text-fg-3">{f.name === "<module>" ? "global" : `${f.name}()`}</p>
                  {f.vars.length === 0 ? (
                    <p className="text-xs text-fg-4">(none yet)</p>
                  ) : (
                    <table className="mt-1 w-full text-[12.5px]">
                      <tbody>
                        {f.vars.map(([n, r, ty]) => (
                          <tr key={n} className={clsx("border-t border-line", fi === 0 && changed.has(n) && "bg-accent-dim")}>
                            <td className="mono w-1/3 py-1 pr-2 align-top text-fg-2">{n}</td>
                            <td className="mono py-1 break-all text-fg">{r}</td>
                            <td className="mono py-1 pl-2 text-right align-top text-[10px] text-fg-4">{ty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 border-t border-line px-3 py-2.5">
            <p className="label">Output so far</p>
            <pre className="mono mt-1.5 max-h-40 overflow-auto text-[12.5px] whitespace-pre-wrap text-fg">{trace.stdout.slice(0, step.out) || <span className="text-fg-4">(nothing yet)</span>}</pre>
            {i === last && trace.error && <ErrorView error={trace.error} />}
            {trace.limited && i === last && <p className="mt-2 text-xs text-fg-3">Stopped after {steps.length} steps; the rest of the run isn’t shown.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
