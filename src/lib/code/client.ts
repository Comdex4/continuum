"use client";

import { useSyncExternalStore } from "react";
import type { CodeLanguage } from "@/content/code/types";
import type { CallResult, CodeError, Entry, PerfResult, RunResult, TraceResult } from "./engine";
import type { Runner } from "./judge";

/**
 * Browser side of the sandbox: one worker per runtime, requests queued one at
 * a time, and a hard time limit per request. On timeout the worker is
 * terminated (the only reliable way to stop a runaway loop) and restarted on
 * the next request.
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
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => statusSnapshot,
    () => statusSnapshot,
  );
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
    w.onmessage = (e: MessageEvent<{ id: number; result?: unknown; fail?: string }>) => {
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

  /** Queue a request; resolves to TIMEOUT if it runs past the limit. */
  request(msg: object, timeoutMs: number): Promise<unknown> {
    const job = this.queue.then(async () => {
      await this.warm();
      return this.post(msg, timeoutMs);
    });
    this.queue = job.catch(() => undefined);
    return job;
  }
}

const TIMEOUT = Symbol("timeout");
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
    const r = await box(runtimeOf(lang)).request({ op: "run", code: p.code, stdin, echo }, LIMITS.run);
    if (r === TIMEOUT) return { stdout: "", error: timeoutError(`${LIMITS.run / 1000} s`), ms: LIMITS.run, timeout: true };
    return r as RunResult;
  },
  async call(lang, code, entry: Entry, args) {
    const p = await prepare(lang, code);
    if ("error" in p) return { ok: false, stdout: "", error: p.error };
    const rt = runtimeOf(lang);
    const r = await box(rt).request({ op: "call", code: p.code, entry, args }, LIMITS.call[rt]);
    if (r === TIMEOUT) return { ok: false, stdout: "", timeout: true };
    return r as CallResult;
  },
  async perf(lang, code, entry, inputs, limitMs) {
    const p = await prepare(lang, code);
    if ("error" in p) return { ok: false, times: [], error: p.error };
    const r = await box(runtimeOf(lang)).request({ op: "perf", code: p.code, entry, inputs, limitMs }, LIMITS.perf);
    if (r === TIMEOUT) return { ok: false, times: [], timeout: true };
    return r as PerfResult;
  },
  async trace(code, stdin = "") {
    const r = await box("python").request({ op: "trace", code, stdin, maxSteps: 600 }, LIMITS.trace);
    if (r === TIMEOUT) return { steps: [], stdout: "", error: timeoutError(`${LIMITS.trace / 1000} s`), limited: false, timeout: true };
    return r as TraceResult;
  },
};
