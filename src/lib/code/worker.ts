/// <reference lib="webworker" />
/**
 * Sandbox worker. One instance per runtime (Python or JavaScript).
 *
 * Isolation: a dedicated Web Worker has no DOM, no cookies and no access to
 * the page. After the runtime has loaded, every network and storage API in
 * the worker's global scope is replaced with a function that throws, so
 * learner code (including Python via `import js`) cannot make requests. The
 * one exception is the Python package loader: `fetch` becomes a gate that
 * lets through GET requests for the exact URLs of the scientific package
 * files on this site (the packages in SCI_PACKAGES and their dependencies),
 * and only while a "prepare" request is loading them. The page enforces time
 * limits by terminating the worker; output is capped at 64 KB per run. See
 * docs/ARCHITECTURE.md, "Code sandbox".
 */
import { createJsEngine, createPythonEngine, type Engine } from "./engine";
import { packageClosure, SCI_PACKAGES } from "./packages";

declare const self: DedicatedWorkerGlobalScope;

let engine: Engine | null = null;

// Captured before lockdown and before any learner code runs, so later
// changes to the global scope can't affect the gate.
const realFetch = self.fetch.bind(self);
const URLCtor = URL;
const HERE = self.location.href;
const allowed = new Set<string>();
let gateOpen = false;

/**
 * `fetch` after lockdown, for the Python package loader only: a GET of one of
 * the allowed package-file URLs while a "prepare" request is running. The
 * request that goes out is built here from the checked URL string; nothing
 * else from the caller is passed on except a Subresource Integrity hash.
 */
function gatedFetch(input: unknown, init?: unknown): Promise<Response> {
  let href: string | null = null;
  try {
    if (typeof input === "string") href = new URLCtor(input, HERE).href;
    else if (input instanceof URLCtor) href = new URLCtor(String(input.href)).href;
  } catch {
    href = null;
  }
  const opts = init && typeof init === "object" ? (init as { method?: unknown; integrity?: unknown }) : {};
  const method = opts.method;
  const integrity = opts.integrity;
  const isGet = method === undefined || (typeof method === "string" && method.toUpperCase() === "GET");
  if (!gateOpen || href === null || !isGet || !allowed.has(href)) {
    return Promise.reject(new TypeError("fetch is disabled in the code sandbox (no network access)."));
  }
  return realFetch(href, typeof integrity === "string" ? { integrity } : {});
}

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

function lockdown(replace: Record<string, unknown> = {}) {
  const deny = (name: string) =>
    function blocked() {
      throw new Error(`${name} is disabled in the code sandbox (no network access).`);
    };
  let obj: object | null = self;
  while (obj && obj !== Object.prototype) {
    for (const name of BLOCKED) {
      if (Object.prototype.hasOwnProperty.call(obj, name)) {
        try {
          Object.defineProperty(obj, name, { value: replace[name] ?? deny(name), writable: false, configurable: false });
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
  | { id: number; op: "prepare"; code: string }
  | { id: number; op: "run"; code: string; stdin?: string; echo?: boolean }
  | { id: number; op: "call"; code: string; entry: Parameters<Engine["call"]>[1]; args: unknown[] }
  | { id: number; op: "perf"; code: string; entry: Parameters<Engine["perf"]>[1]; inputs: unknown[][]; limitMs: number }
  | { id: number; op: "trace"; code: string; stdin?: string; maxSteps?: number };

// Requests are handled one at a time, so nothing runs while packages load.
let queue: Promise<void> = Promise.resolve();
self.onmessage = (e: MessageEvent<Msg>) => {
  queue = queue.then(() => handle(e.data));
};

async function handle(m: Msg): Promise<void> {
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
        const py = (await mod.loadPyodide({ indexURL: m.base })) as Parameters<typeof createPythonEngine>[0] & {
          lockfile?: { packages: Record<string, { file_name: string; depends?: string[] }> };
          lockfileBaseUrl?: string;
        };
        engine = createPythonEngine(py);
        if (py.lockfile && py.lockfileBaseUrl) {
          const base = new URLCtor(py.lockfileBaseUrl, HERE);
          for (const name of packageClosure(py.lockfile, SCI_PACKAGES)) allowed.add(new URLCtor(py.lockfile.packages[name].file_name, base).href);
        }
        lockdown({ fetch: gatedFetch });
      } else {
        engine = createJsEngine();
        lockdown();
      }
      self.postMessage({ id: m.id, result: true });
      return;
    }
    if (!engine) throw new Error("Runtime not initialised");
    let result: unknown;
    if (m.op === "prepare") {
      if (!engine.prepare) result = { loaded: [] };
      else {
        gateOpen = true;
        try {
          result = await engine.prepare(m.code, (packages) => self.postMessage({ progress: { packages } }));
        } finally {
          gateOpen = false;
        }
      }
    } else if (m.op === "run") result = engine.run(m.code, m.stdin ?? "", m.echo ?? false);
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
}
