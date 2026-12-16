"use client";

import { useSyncExternalStore } from "react";
import type { CodeLanguage } from "@/content/code/types";
import type { CallResult, CodeError, Entry, PerfResult, PrepareResult, RunResult, TraceResult } from "./engine";
import type { Runner } from "./judge";
import { describePackages, type SciPackage } from "./packages";

/**
 * Browser side of the sandbox: one worker per runtime, requests queued one at
 * a time, and a hard time limit per request. On timeout the worker is
 * terminated (the only reliable way to stop a runaway loop) and restarted on
 * the next request. Python requests are preceded by a "prepare" step that
 * loads any scientific packages the code imports (outside the code's own time
 * limit, which would otherwise be spent downloading).
 */

type Runtime = "python" | "javascript";
export type RuntimeStatus = "idle" | "loading" | "ready" | "error";

export const LIMITS = {
  run: 8000,
  call: { python: 5000, javascript: 3000 },
  perf: 30000,
  trace: 10000,
  init: 90000,
};

const PYODIDE_BASE = "/runtimes/pyodide/";

const listeners = new Set<() => void>();
const status: Record<Runtime, RuntimeStatus> = { python: "idle", javascript: "idle" };
let statusSnapshot = { ...status };

function setStatus(rt: Runtime, s: RuntimeStatus) {
  if (status[rt] === s) return;
  status[rt] = s;
  statusSnapshot = { ...status };
  listeners.forEach((l) => l());
}

export function useRuntimeStatus(): Record<Runtime, RuntimeStatus> {
  return useSyncExternalStore(subscribe, () => statusSnapshot, () => statusSnapshot);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Scientific packages being loaded into the Python runtime right now. */
let loadingPackages: SciPackage[] | null = null;

function setLoadingPackages(p: SciPackage[] | null) {
  if (loadingPackages === p) return;
  loadingPackages = p;
  listeners.forEach((l) => l());
}

/** "NumPy and Matplotlib (about 13 MB, downloaded once)" while they load, else null. */
export function usePackageStatus(): string | null {
  const p = useSyncExternalStore(subscribe, () => loadingPackages, () => null);
  return p && p.length ? describePackages(p) : null;
}

class Sandbox {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private seq = 0;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private rt: Runtime) {}

  private spawn() {
    const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<{ id?: number; result?: unknown; fail?: string; progress?: { packages: SciPackage[] } }>) => {
      if (e.data.progress) {
        setLoadingPackages(e.data.progress.packages);
        return;
      }
      if (e.data.id === undefined) return;
      const p = this.pending.get(e.data.id);
      if (!p) return;
      this.pending.delete(e.data.id);
      if (e.data.fail !== undefined) p.reject(new Error(e.data.fail));
      else p.resolve(e.data.result);
    };
    w.onerror = (e) => {
      for (const p of this.pending.values()) p.reject(new Error(e.message || "The sandbox stopped unexpectedly."));
      this.pending.clear();
      this.kill();
    };
    this.worker = w;
    setStatus(this.rt, "loading");
    this.ready = this.post({ op: "init", lang: this.rt, base: new URL(PYODIDE_BASE, window.location.href).href }, LIMITS.init).then(
      (r) => {
        if (r === TIMEOUT) throw new Error("The runtime took too long to start. Check your connection and try again.");
        setStatus(this.rt, "ready");
      },
      (err) => {
        setStatus(this.rt, "error");
        this.kill();
        throw err;
      },
    );
  }

  kill() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
    if (this.rt === "python") setLoadingPackages(null);
    if (status[this.rt] !== "error") setStatus(this.rt, "idle");
  }

  warm() {
    if (!this.worker) this.spawn();
    return this.ready!;
  }

  private post(msg: object, timeoutMs: number): Promise<unknown> {
    const id = ++this.seq;
    const w = this.worker!;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.kill();
        resolve(TIMEOUT);
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      w.postMessage({ id, ...msg });
    });
  }

  /**
   * Queue a request; resolves to TIMEOUT if it runs past the limit. With
   * `code`, Python first loads the packages that code imports, and the
   * request resolves to a PrepareFailure if they can't be loaded.
   */
  request(msg: object, timeoutMs: number, code?: string): Promise<unknown> {
    const job = this.queue.then(async () => {
      await this.warm();
      if (code !== undefined && this.rt === "python") {
        const prep = await this.post({ op: "prepare", code }, LIMITS.init);
        setLoadingPackages(null);
        if (prep === TIMEOUT) return new PrepareFailure(packageTimeout);
        const err = (prep as PrepareResult).error;
        if (err) return new PrepareFailure(err);
      }
      return this.post(msg, timeoutMs);
    });
    this.queue = job.catch(() => undefined);
    return job;
  }
}

const TIMEOUT = Symbol("timeout");

class PrepareFailure {
  constructor(readonly error: CodeError) {}
}

const packageTimeout: CodeError = {
  type: "PackageError",
  message: "Loading the scientific packages took too long.",
  line: null,
  text: `PackageError: loading the scientific packages took longer than ${LIMITS.init / 1000} s. Check your connection and run again; once loaded they stay cached by the browser.`,
};
const boxes: Partial<Record<Runtime, Sandbox>> = {};
const box = (rt: Runtime) => (boxes[rt] ??= new Sandbox(rt));
const runtimeOf = (lang: CodeLanguage): Runtime => (lang === "python" ? "python" : "javascript");

/** Start a runtime ahead of time (e.g. when a lesson opens). */
export function warmUp(lang: CodeLanguage) {
  if (typeof window === "undefined") return;
  box(runtimeOf(lang))
    .warm()
    .catch(() => undefined);
}

/** Compile JavaScript/TypeScript with Sucrase: strips types and reports syntax errors with positions. */
async function prepare(lang: CodeLanguage, code: string): Promise<{ code: string } | { error: CodeError }> {
  if (lang === "python") return { code };
  const { transform } = await import("sucrase");
  try {
    return { code: transform(code, { transforms: lang === "typescript" ? ["typescript"] : [], disableESTransforms: true }).code };
  } catch (e) {
    const err = e as Error & { loc?: { line: number; column: number } };
    const message = err.message.replace(/\s*\(\d+:\d+\)$/, "");
    const line = err.loc?.line ?? null;
    return { error: { type: "SyntaxError", message, line, text: `SyntaxError: ${message}${line ? `\n    at line ${line}` : ""}` } };
  }
}

const timeoutError = (what: string): CodeError => ({ type: "TimeLimit", message: `Time limit exceeded (${what})`, line: null, text: `Stopped after the time limit (${what}).` });

export const browserRunner: Runner & { trace(code: string, stdin?: string): Promise<TraceResult & { timeout?: boolean }> } = {
  async run(lang, code, stdin = "", echo = false) {
    const p = await prepare(lang, code);
    if ("error" in p) return { stdout: "", error: p.error, ms: 0 };
    const r = await box(runtimeOf(lang)).request({ op: "run", code: p.code, stdin, echo }, LIMITS.run, p.code);
    if (r instanceof PrepareFailure) return { stdout: "", error: r.error, ms: 0 };
    if (r === TIMEOUT) return { stdout: "", error: timeoutError(`${LIMITS.run / 1000} s`), ms: LIMITS.run, timeout: true };
    return r as RunResult;
  },
  async call(lang, code, entry: Entry, args) {
    const p = await prepare(lang, code);
    if ("error" in p) return { ok: false, stdout: "", error: p.error };
    const rt = runtimeOf(lang);
    const r = await box(rt).request({ op: "call", code: p.code, entry, args }, LIMITS.call[rt], p.code);
    if (r instanceof PrepareFailure) return { ok: false, stdout: "", error: r.error };
    if (r === TIMEOUT) return { ok: false, stdout: "", timeout: true };
    return r as CallResult;
  },
  async perf(lang, code, entry, inputs, limitMs) {
    const p = await prepare(lang, code);
    if ("error" in p) return { ok: false, times: [], error: p.error };
    const r = await box(runtimeOf(lang)).request({ op: "perf", code: p.code, entry, inputs, limitMs }, LIMITS.perf, p.code);
    if (r instanceof PrepareFailure) return { ok: false, times: [], error: r.error };
    if (r === TIMEOUT) return { ok: false, times: [], timeout: true };
    return r as PerfResult;
  },
  async trace(code, stdin = "") {
    const r = await box("python").request({ op: "trace", code, stdin, maxSteps: 600 }, LIMITS.trace, code);
    if (r instanceof PrepareFailure) return { steps: [], stdout: "", error: r.error, limited: false };
    if (r === TIMEOUT) return { steps: [], stdout: "", error: timeoutError(`${LIMITS.trace / 1000} s`), limited: false, timeout: true };
    return r as TraceResult;
  },
};
