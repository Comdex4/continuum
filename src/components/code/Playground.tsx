"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FILE_EXT, LANGUAGES, type CodeLanguage } from "@/content/code/types";
import type { CodeError, TraceResult } from "@/lib/code/engine";
import { browserRunner, warmUp } from "@/lib/code/client";
import { loadDraft, saveDraft, usePreferredLanguage } from "@/lib/code/prefs";
import { CodeEditor } from "./CodeEditor";
import { LanguagePicker } from "./ExerciseWorkspace";
import { OutputPanel, RuntimeStatus } from "./OutputPanel";
import { TraceViewer } from "./TraceViewer";

const SAMPLES: Record<CodeLanguage, string> = {
  python: `# A scratchpad. Try anything; it runs in your browser.
from collections import Counter

text = "the quick brown fox jumps over the lazy dog the end"
counts = Counter(text.split())
for word, n in counts.most_common(3):
    print(f"{word:>6}  {'#' * n}")

name = input("Your name? ")
print(f"Hello, {name}!")
`,
  javascript: `// A scratchpad. Try anything; it runs in your browser.
const text = "the quick brown fox jumps over the lazy dog the end";
const counts = new Map();
for (const w of text.split(" ")) counts.set(w, (counts.get(w) ?? 0) + 1);
const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
for (const [word, n] of top) console.log(word.padStart(6), "#".repeat(n));
`,
  typescript: `// A scratchpad. Types are removed before running (not checked).
type Point = { x: number; y: number };
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
console.log(dist({ x: 0, y: 0 }, { x: 3, y: 4 }));
`,
};

/** NumPy + Matplotlib: the 1-D heat equation by explicit finite differences. */
const SCIENCE_SAMPLE = `# NumPy and Matplotlib load the first time they're imported (about 13 MB, once).
import numpy as np
import matplotlib.pyplot as plt

# Heat spreading along a rod: u_t = alpha * u_xx, both ends held at 0.
n, alpha = 101, 1.0
x = np.linspace(0, 1, n)
dx = x[1] - x[0]
dt = 0.4 * dx**2 / alpha          # stable while dt <= dx**2 / (2 * alpha)
u = np.exp(-200 * (x - 0.3)**2)   # a hot spot near the left end

for step in range(2001):
    if step % 500 == 0:
        plt.plot(x, u, label=f"t = {step * dt:.3f}")
    u[1:-1] += alpha * dt / dx**2 * (u[2:] - 2 * u[1:-1] + u[:-2])

plt.xlabel("x")
plt.ylabel("temperature")
plt.title("Explicit finite differences")
plt.legend()
plt.show()
print(f"peak temperature now {u.max():.3f}")
`;

/** Free-form editor in any supported language, with input and (for Python) step-through. */
export function Playground() {
  const [lang, setLang] = usePreferredLanguage();
  const [code, setCode] = useState(SAMPLES.python);
  const [loaded, setLoaded] = useState<CodeLanguage | null>(null);
  const [stdin, setStdin] = useState("Ada\n");
  const [out, setOut] = useState<{ stdout: string; error: CodeError | null; ms: number; images?: string[] } | null>(null);
  const [running, setRunning] = useState(false);
  const [trace, setTrace] = useState<TraceResult | null>(null);

  useEffect(() => {
    setCode(loadDraft("playground", lang) ?? SAMPLES[lang]);
    setLoaded(lang);
    setOut(null);
    setTrace(null);
    warmUp(lang);
  }, [lang]);

  useEffect(() => {
    if (loaded !== lang) return;
    const t = setTimeout(() => saveDraft("playground", lang, code === SAMPLES[lang] ? null : code), 400);
    return () => clearTimeout(t);
  }, [code, lang, loaded]);

  async function run() {
    if (running) return;
    setRunning(true);
    setTrace(null);
    try {
      setOut(await browserRunner.run(lang, code, stdin, true));
    } catch (e) {
      setOut({ stdout: "", error: { type: "SandboxError", message: (e as Error).message, line: null, text: (e as Error).message }, ms: 0 });
    } finally {
      setRunning(false);
    }
  }

  async function step() {
    setRunning(true);
    try {
      setTrace(await browserRunner.trace(code, stdin));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 pb-24">
      <header className="flex flex-wrap items-end gap-4 border-b border-line pt-10 pb-6">
        <div>
          <p className="label">
            <Link href="/code" className="hover:text-fg-2">
              Code
            </Link>{" "}
            / Playground
          </p>
          <h1 className="display mt-2 text-4xl">Playground</h1>
        </div>
        <span className="flex-1" />
        <LanguagePicker value={lang} options={["python", "javascript", "typescript"]} onChange={setLang} />
      </header>
      {trace ? (
        <div className="mt-6">
          <TraceViewer code={code} trace={trace} onClose={() => setTrace(null)} />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="border border-line">
              <CodeEditor value={code} onChange={setCode} language={lang} onRun={run} errorLine={out?.error?.line ?? null} minLines={18} maxHeight={640} label="Playground code" filename={`main.${FILE_EXT[lang]}`} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button className="btn btn-primary" onClick={run} disabled={running} data-testid="playground-run">
                {running ? "Running…" : "▶ Run"}
              </button>
              {lang === "python" && (
                <button className="btn" onClick={step} disabled={running}>
                  Step through
                </button>
              )}
              <button className="btn btn-ghost" onClick={() => setCode(SAMPLES[lang])}>
                Load sample
              </button>
              {lang === "python" && (
                <button className="btn btn-ghost" onClick={() => setCode(SCIENCE_SAMPLE)} data-testid="science-sample">
                  NumPy sample
                </button>
              )}
              <span className="flex-1" />
              <RuntimeStatus language={lang} />
              <span className="label hidden text-fg-4 md:inline">Ctrl+Enter runs</span>
            </div>
            {LANGUAGES[lang].note && <p className="mt-2 text-xs text-fg-4">{LANGUAGES[lang].note}</p>}
          </div>
          <div className="min-w-0 space-y-4">
            <label className="block">
              <span className="label">Input · one line per input() call</span>
              <textarea className="field mono mt-2 min-h-24 w-full text-[13px]" value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} />
            </label>
            <OutputPanel stdout={out?.stdout} error={out?.error} running={running} ms={out?.ms} images={out?.images} />
            <p className="text-xs leading-relaxed text-fg-4">
              Runs in a sandboxed worker in this tab: no network, no access to the page, stopped after 8 seconds. Python is CPython 3 compiled to WebAssembly (Pyodide); its standard library is available, and NumPy, Matplotlib, SciPy, pandas, SymPy and scikit-learn load from this site the first time you import them. Figures appear below the output. Your code is saved in this browser only.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
