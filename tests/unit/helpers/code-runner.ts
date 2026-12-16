import { loadPyodide } from "pyodide";
import path from "node:path";
import { createJsEngine, createPythonEngine, type Engine } from "@/lib/code/engine";
import type { Runner } from "@/lib/code/judge";
import { transform } from "sucrase";

let py: Promise<Engine> | null = null;

/**
 * Wheels copied by scripts/copy-runtimes.mjs. Pyodide in Node loads a package
 * from here when it is present and downloads (then caches) it otherwise.
 */
const PACKAGE_DIR = path.resolve(__dirname, "../../../public/runtimes/pyodide");

/** One shared Pyodide per test file (about 2 s to load). */
export function pythonEngine(): Promise<Engine> {
  py ??= loadPyodide({ packageCacheDir: PACKAGE_DIR }).then((p) => createPythonEngine(p as never));
  return py;
}

/** Load whatever scientific packages the code imports, failing loudly if they can't be. */
export async function preparePython(engine: Engine, code: string): Promise<void> {
  const r = await engine.prepare?.(code);
  if (r?.error) throw new Error(r.error.text);
}

export const jsEngine = createJsEngine();

/** A Runner over the engines, with TypeScript compiled the same way as in the browser. */
export async function nodeRunner(): Promise<Runner> {
  const python = await pythonEngine();
  const prep = (lang: string, code: string) => (lang === "typescript" ? transform(code, { transforms: ["typescript"], disableESTransforms: true }).code : code);
  const pick = async (l: string, code: string) => {
    if (l !== "python") return jsEngine;
    await preparePython(python, code);
    return python;
  };
  return {
    run: async (l, c, s, e) => (await pick(l, c)).run(prep(l, c), s, e),
    call: async (l, c, en, a) => (await pick(l, c)).call(prep(l, c), en, a),
    perf: async (l, c, en, i, lim) => (await pick(l, c)).perf(prep(l, c), en, i, lim),
  };
}
