"use client";

import clsx from "clsx";
import type { CodeError } from "@/lib/code/engine";
import { explainError } from "@/lib/code/explain";
import { usePackageStatus, useRuntimeStatus } from "@/lib/code/client";
import type { CodeLanguage } from "@/content/code/types";
import { Markdown } from "../Markdown";

/** Printed output plus, on failure, the trimmed traceback and a plain-language reading of it. */
export function OutputPanel({ stdout, error, running, ms, images, empty = "Run the code to see its output.", className }: { stdout?: string; error?: CodeError | null; running?: boolean; ms?: number; images?: string[]; empty?: string; className?: string }) {
  const explanation = error ? explainError(error) : null;
  const figures = running ? [] : (images ?? []);
  const nothing = !running && !stdout && !error && !figures.length;
  return (
    <div className={clsx("border border-line bg-bg-1", className)} data-testid="output">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span className="label">Output</span>
        {running ? <span className="label text-accent">Running…</span> : ms !== undefined && !nothing ? <span className="label text-fg-4">{ms < 1 ? "<1" : Math.round(ms)} ms</span> : null}
      </div>
      <div className="px-3 py-2.5">
        {nothing && <p className="text-xs text-fg-4">{empty}</p>}
        {!!stdout && <pre className="mono max-h-72 overflow-auto whitespace-pre-wrap text-[13px] leading-relaxed text-fg" data-testid="stdout">{stdout}</pre>}
        {!running && !stdout && !error && !figures.length && ms !== undefined && <p className="text-xs text-fg-4">(nothing was printed)</p>}
        {figures.length > 0 && (
          <div className={clsx("grid gap-2", stdout && "mt-2.5", figures.length > 1 && "sm:grid-cols-2")} data-testid="figures">
            {figures.map((src, i) => (
              // A data URL drawn by the learner's code: nothing for next/image to optimise.
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={`data:image/png;base64,${src}`} alt={`Figure ${i + 1} drawn by the code`} className="h-auto w-full max-w-[640px] bg-white" />
            ))}
          </div>
        )}
        {error && <ErrorView error={error} explanation={explanation} />}
      </div>
    </div>
  );
}

export function ErrorView({ error, explanation = explainError(error) }: { error: CodeError; explanation?: ReturnType<typeof explainError> }) {
  return (
    <div className="mt-1" data-testid="code-error">
      <pre className="mono max-h-56 overflow-auto whitespace-pre-wrap text-[12.5px] leading-relaxed text-bad">{error.text || `${error.type}: ${error.message}`}</pre>
      {explanation && (
        <div className="mt-3 border-l-2 border-accent/60 pl-3">
          <p className="text-[13px] font-medium text-fg">{explanation.title}</p>
          <Markdown small className="mt-1 text-fg-2">{explanation.body}</Markdown>
          {error.line && <p className="label mt-1.5 text-fg-4">Line {error.line} is highlighted in the editor</p>}
        </div>
      )}
    </div>
  );
}

/**
 * Small status line for the sandbox runtime (the first Python run downloads
 * ~13 MB once; NumPy, Matplotlib and SciPy load on their first import).
 */
export function RuntimeStatus({ language }: { language: CodeLanguage }) {
  const status = useRuntimeStatus();
  const packages = usePackageStatus();
  const rt = language === "python" ? "python" : "javascript";
  const s = status[rt];
  if (rt === "python" && packages && s === "ready")
    return (
      <span className="label text-fg-3" data-testid="runtime-status">
        Loading {packages}…
      </span>
    );
  if (s === "ready" || s === "idle") return null;
  return (
    <span className={clsx("label", s === "error" ? "text-bad" : "text-fg-3")} data-testid="runtime-status">
      {s === "loading" ? (rt === "python" ? "Starting Python…" : "Starting sandbox…") : "Sandbox failed to start · try again"}
    </span>
  );
}
