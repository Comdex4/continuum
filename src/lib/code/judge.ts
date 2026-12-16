import type { ClassExercise, CodeExercise, CodeLanguage, FunctionExercise } from "@/content/code/types";
import type { ErrorType } from "@/content/types";
import { createRng } from "@/lib/practice/rng";
import type { CallResult, CodeError, Entry, PerfResult, RunResult } from "./engine";
import { compareValues, sameOutput } from "./compare";
import { fastestEach, judgePerf, nearMiss, perfLimit, perfSizes, type PerfVerdict } from "./complexity";
import { entryFor, opsFor } from "./starter";

/** What the judge needs from an execution backend (a worker in the browser, an engine in tests). */
export interface Runner {
  run(lang: CodeLanguage, code: string, stdin?: string, echo?: boolean): Promise<RunResult & { timeout?: boolean }>;
  call(lang: CodeLanguage, code: string, entry: Entry, args: unknown[]): Promise<CallResult & { timeout?: boolean }>;
  perf(lang: CodeLanguage, code: string, entry: Entry, inputs: unknown[][], limitMs: number): Promise<PerfResult & { timeout?: boolean }>;
}

export interface TestOutcome {
  index: number;
  hidden: boolean;
  note?: string;
  status: "pass" | "fail" | "error" | "timeout" | "skipped";
  /** Inputs (function args, class ops or stdin). */
  input?: unknown;
  expected?: unknown;
  got?: unknown;
  /** Reason from a custom validator. */
  reason?: string;
  stdout?: string;
  error?: CodeError;
  ms?: number;
}

export interface Verdict {
  pass: boolean;
  /** Tests that were run (visible only for "run"; all for "submit"). */
  tests: TestOutcome[];
  passed: number;
  total: number;
  perf?: PerfVerdict;
  /** First error, for the explanation panel. */
  error?: CodeError;
  forbidden?: string;
  errorType?: ErrorType;
  summary: string;
}

const SYNTAX = /^(SyntaxError|IndentationError|TabError)$/;

export function classifyError(v: Omit<Verdict, "errorType" | "summary">): ErrorType | undefined {
  if (v.pass) return undefined;
  if (v.error && SYNTAX.test(v.error.type)) return "syntax";
  if (v.tests.some((t) => t.status === "error" || t.status === "timeout")) return "runtime";
  if (v.tests.some((t) => t.status === "fail")) return "logic";
  if (v.perf && !v.perf.pass) return "efficiency";
  if (v.forbidden) return "strategy";
  return "unknown";
}

function finish(v: Omit<Verdict, "errorType" | "summary">): Verdict {
  const errorType = classifyError(v);
  let summary: string;
  if (v.forbidden) summary = v.forbidden;
  else if (v.pass) summary = v.perf ? `All ${v.total} tests passed, and it's efficient.` : `All ${v.total} tests passed.`;
  else if (errorType === "syntax") summary = "The code has a syntax error, so nothing ran.";
  else if (errorType === "efficiency") summary = `All ${v.total} tests passed, but it is too slow on large inputs.`;
  else if (v.tests.some((t) => t.status === "timeout")) summary = "A test ran past the time limit.";
  else summary = `${v.passed} of ${v.total} tests passed.`;
  return { ...v, errorType, summary };
}

function checkForbidden(ex: { forbid?: { pattern: string; message: string }[] }, code: string): string | undefined {
  const stripped = code.replace(/#.*$/gm, "").replace(/\/\/.*$/gm, "");
  for (const f of ex.forbid ?? []) if (new RegExp(f.pattern).test(stripped)) return f.message;
  return undefined;
}

export interface JudgeOptions {
  mode: "run" | "submit";
  /** Seed for generated performance inputs. */
  seed?: number;
  /** Skip the efficiency check even on submit (used by fast unit tests). */
  skipPerf?: boolean;
}

async function judgeFunctionLike(ex: FunctionExercise | ClassExercise, lang: CodeLanguage, code: string, runner: Runner, opts: JudgeOptions): Promise<Verdict> {
  const forbidden = ex.type === "function" ? checkForbidden(ex, code) : undefined;
  const entry = entryFor(ex, lang);
  const all = ex.tests.map((t, index) => ({ t, index }));
  const cases = opts.mode === "run" ? all.filter((c) => !c.t.hidden) : all;
  const tests: TestOutcome[] = [];
  let error: CodeError | undefined;
  let stop = false;
  for (const { t, index } of cases) {
    const hidden = !!t.hidden;
    if (stop) {
      tests.push({ index, hidden, note: t.note, status: "skipped" });
      continue;
    }
    let args: unknown[];
    let expected: unknown;
    let input: unknown;
    if (ex.type === "class") {
      const ct = t as ClassExercise["tests"][number];
      args = [opsFor(ex, lang, ct.ops), ct.args];
      expected = ct.expected;
      input = { ops: ct.ops, args: ct.args };
    } else {
      const ft = t as FunctionExercise["tests"][number];
      args = ft.args;
      expected = ft.expected;
      input = ft.args;
    }
    const r = await runner.call(lang, code, entry, args);
    if (r.timeout) {
      tests.push({ index, hidden, note: t.note, status: "timeout", input, expected });
      error ??= { type: "TimeLimit", message: "Time limit exceeded", line: null, text: "Stopped: this test ran past the time limit." };
      stop = true;
      continue;
    }
    if (!r.ok) {
      tests.push({ index, hidden, note: t.note, status: "error", input, expected, stdout: r.stdout, error: r.error });
      error ??= r.error;
      // A syntax or setup error fails every test the same way.
      if (r.error && (SYNTAX.test(r.error.type) || r.error.type === "SetupError")) stop = true;
      continue;
    }
    let pass: boolean;
    let reason: string | undefined;
    if (ex.type === "function" && ex.validate) {
      const res = ex.validate(structuredClone(args), r.value);
      pass = res === true;
      if (res !== true) reason = res;
    } else {
      pass = compareValues(r.value, expected, ex.type === "function" ? ex.compare : undefined);
    }
    tests.push({ index, hidden, note: t.note, status: pass ? "pass" : "fail", input, expected, got: r.value, reason, stdout: r.stdout, ms: r.ms });
  }
  const passed = tests.filter((t) => t.status === "pass").length;
  const allPass = passed === tests.length && !forbidden;
  let perf: PerfVerdict | undefined;
  if (allPass && opts.mode === "submit" && ex.perf && !opts.skipPerf) {
    const rng = createRng(opts.seed ?? 12345);
    const sizes = perfSizes(ex.perf, lang);
    const inputs = sizes.map((n) => {
      const a = ex.perf!.gen(n, rng);
      return ex.type === "class" ? [opsFor(ex, lang, a[0] as string[]), a[1]] : a;
    });
    const limit = perfLimit(ex.perf, lang);
    const measure = async () => {
      const pr = await runner.perf(lang, code, entry, inputs, limit);
      if (!pr.ok && pr.error) error ??= pr.error;
      // A timeout means the next size never finished: count it as over the limit.
      return { times: pr.timeout ? [...pr.times, limit * 10] : pr.times, timeout: !!pr.timeout };
    };
    const first = await measure();
    perf = judgePerf(ex.perf, lang, first.times);
    // Noise (a garbage collection, a busy machine) only ever adds time, so a narrow
    // failure is measured once more and the faster time at each size is kept.
    if (!perf.pass && !first.timeout && nearMiss(ex.perf.maxExponent, perf)) {
      const again = await measure();
      if (!again.timeout) perf = judgePerf(ex.perf, lang, fastestEach(first.times, again.times));
    }
  }
  return finish({ pass: allPass && (!perf || perf.pass), tests, passed, total: tests.length, perf, error, forbidden });
}

export async function judge(ex: CodeExercise, lang: CodeLanguage, code: string, runner: Runner, opts: JudgeOptions): Promise<Verdict> {
  if (ex.type === "function" || ex.type === "class") return judgeFunctionLike(ex, lang, code, runner, opts);
  if (ex.type === "program") {
    const forbidden = checkForbidden(ex, code);
    const cases = ex.tests.map((t, index) => ({ t, index })).filter((c) => opts.mode === "submit" || !c.t.hidden);
    const tests: TestOutcome[] = [];
    let error: CodeError | undefined;
    for (const { t, index } of cases) {
      const r = await runner.run("python", code, t.stdin ?? "", false);
      if (r.timeout) {
        tests.push({ index, hidden: !!t.hidden, note: t.note, status: "timeout", input: t.stdin, expected: t.stdout });
        error ??= { type: "TimeLimit", message: "Time limit exceeded", line: null, text: "Stopped: the program ran past the time limit." };
        break;
      }
      if (r.error) {
        tests.push({ index, hidden: !!t.hidden, note: t.note, status: "error", input: t.stdin, expected: t.stdout, got: r.stdout, stdout: r.stdout, error: r.error });
        error ??= r.error;
        if (SYNTAX.test(r.error.type)) break;
        continue;
      }
      const pass = sameOutput(r.stdout, t.stdout);
      tests.push({ index, hidden: !!t.hidden, note: t.note, status: pass ? "pass" : "fail", input: t.stdin, expected: t.stdout, got: r.stdout, ms: r.ms });
    }
    const passed = tests.filter((t) => t.status === "pass").length;
    return finish({ pass: passed === cases.length && !forbidden, tests, passed, total: cases.length, error, forbidden });
  }
  if (ex.type === "parsons") {
    const r = await runner.run("python", code, "", false);
    const pass = !r.timeout && !r.error && sameOutput(r.stdout, ex.output);
    const t: TestOutcome = { index: 0, hidden: false, status: r.timeout ? "timeout" : r.error ? "error" : pass ? "pass" : "fail", expected: ex.output, got: r.stdout, error: r.error ?? undefined };
    return finish({ pass, tests: [t], passed: pass ? 1 : 0, total: 1, error: r.error ?? undefined });
  }
  // predict: `code` is the learner's predicted output.
  const pass = sameOutput(code, ex.output);
  return finish({ pass, tests: [{ index: 0, hidden: false, status: pass ? "pass" : "fail", expected: ex.output, got: code }], passed: pass ? 1 : 0, total: 1 });
}
