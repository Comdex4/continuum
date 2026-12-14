import { loadPyodide } from "pyodide";
import { createJsEngine, createPythonEngine, type Engine } from "@/lib/code/engine";
import type { Runner } from "@/lib/code/judge";
import { transform } from "sucrase";

let py: Promise<Engine> | null = null;

/** One shared Pyodide per test file (about 2 s to load). */
export function pythonEngine(): Promise<Engine> {
  py ??= loadPyodide().then((p) => createPythonEngine(p as never));
  return py;
}

export const jsEngine = createJsEngine();

/** A synchronous Runner over the engines, with TypeScript compiled the same way as in the browser. */
export async function nodeRunner(): Promise<Runner> {
  const python = await pythonEngine();
  const prep = (lang: string, code: string) => (lang === "typescript" ? transform(code, { transforms: ["typescript"], disableESTransforms: true }).code : code);
  const pick = (l: string) => (l === "python" ? python : jsEngine);
  return {
    run: async (l, c, s, e) => pick(l).run(prep(l, c), s, e),
    call: async (l, c, en, a) => pick(l).call(prep(l, c), en, a),
    perf: async (l, c, en, i, lim) => pick(l).perf(prep(l, c), en, i, lim),
  };
}
