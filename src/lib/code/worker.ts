/// <reference lib="webworker" />
/**
 * Sandbox worker. One instance per runtime (Python or JavaScript).
 *
 * Isolation: a dedicated Web Worker has no DOM, no cookies and no access to
 * the page. After the runtime has loaded, every network and storage API in
 * the worker's global scope is replaced with a function that throws, so
 * learner code (including Python via `import js`) cannot make requests. The
 * page enforces time limits by terminating the worker; output is capped at
 * 64 KB per run. See docs/ARCHITECTURE.md, "Code sandbox".
 */
import { createJsEngine, createPythonEngine, type Engine } from "./engine";

declare const self: DedicatedWorkerGlobalScope;

let engine: Engine | null = null;

const BLOCKED = [
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "WebSocketStream",
  "EventSource",
  "WebTransport",
  "RTCPeerConnection",
  "importScripts",
  "indexedDB",
  "caches",
  "BroadcastChannel",
  "Worker",
  "SharedWorker",
  "Request",
  "Response",
];

function lockdown() {
  const deny = (name: string) =>
    function blocked() {
      throw new Error(`${name} is disabled in the code sandbox (no network access).`);
    };
  let obj: object | null = self;
  while (obj && obj !== Object.prototype) {
    for (const name of BLOCKED) {
      if (Object.prototype.hasOwnProperty.call(obj, name)) {
        try {
          Object.defineProperty(obj, name, { value: deny(name), writable: false, configurable: false });
        } catch {
          // Non-configurable built-in: fall back to deleting where possible.
          try {
            delete (obj as Record<string, unknown>)[name];
          } catch {
            /* ignore */
          }
        }
      }
    }
    obj = Object.getPrototypeOf(obj);
  }
  if (self.navigator && "sendBeacon" in self.navigator) {
    try {
      Object.defineProperty(self.navigator, "sendBeacon", { value: deny("sendBeacon") });
    } catch {
      /* ignore */
    }
  }
}

type Msg =
  | { id: number; op: "init"; lang: "python" | "javascript"; base: string }
  | { id: number; op: "run"; code: string; stdin?: string; echo?: boolean }
  | { id: number; op: "call"; code: string; entry: Parameters<Engine["call"]>[1]; args: unknown[] }
  | { id: number; op: "perf"; code: string; entry: Parameters<Engine["perf"]>[1]; inputs: unknown[][]; limitMs: number }
  | { id: number; op: "trace"; code: string; stdin?: string; maxSteps?: number };

self.onmessage = async (e: MessageEvent<Msg>) => {
  const m = e.data;
  try {
    if (m.op === "init") {
      if (m.lang === "python") {
        // Loaded from /runtimes (copied from node_modules/pyodide by scripts/copy-runtimes.mjs);
        // the indirect import keeps the bundler from trying to resolve it.
        // The bundler may start this file as a classic worker, which Pyodide
        // rejects by probing importScripts. Learner code never needs
        // importScripts, so disable it first (lockdown() blocks it anyway).
        if (typeof self.importScripts === "function") {
          Object.defineProperty(self, "importScripts", {
            value: () => {
              throw new TypeError("importScripts is disabled in the code sandbox.");
            },
            configurable: true,
            writable: true,
          });
        }
        const load = new Function("u", "return import(u)") as (u: string) => Promise<{ loadPyodide: (o: object) => Promise<unknown> }>;
        const mod = await load(`${m.base}pyodide.mjs`);
        const py = await mod.loadPyodide({ indexURL: m.base });
        engine = createPythonEngine(py as Parameters<typeof createPythonEngine>[0]);
      } else {
        engine = createJsEngine();
      }
      lockdown();
      self.postMessage({ id: m.id, result: true });
      return;
    }
    if (!engine) throw new Error("Runtime not initialised");
    let result: unknown;
    if (m.op === "run") result = engine.run(m.code, m.stdin ?? "", m.echo ?? false);
    else if (m.op === "call") result = engine.call(m.code, m.entry, m.args);
    else if (m.op === "perf") result = engine.perf(m.code, m.entry, m.inputs, m.limitMs);
    else if (m.op === "trace") {
      if (!engine.trace) throw new Error("Step-through is available for Python only.");
      result = engine.trace(m.code, m.stdin ?? "", m.maxSteps ?? 600);
    }
    self.postMessage({ id: m.id, result });
  } catch (err) {
    self.postMessage({ id: m.id, fail: err instanceof Error ? err.message : String(err) });
  }
};
