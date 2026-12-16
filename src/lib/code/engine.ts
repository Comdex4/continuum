/**
 * Runtime-agnostic execution engines. The browser runs these inside a
 * locked-down Web Worker (worker.ts); the unit tests run them directly in
 * Node to check every exercise and reference solution.
 */
import { PYTHON_HARNESS } from "./python-harness";
import { PACKAGE_INFO, packagesFor, type SciPackage } from "./packages";

export interface CodeError {
  type: string;
  message: string;
  /** 1-based line in the learner's code, when known. */
  line: number | null;
  /** Traceback trimmed to the learner's code. */
  text: string;
}

export interface RunResult {
  stdout: string;
  error: CodeError | null;
  ms: number;
  /** Matplotlib figures, as base64 PNG. */
  images?: string[];
}

export interface PrepareResult {
  /** Packages loaded by this call (already-loaded ones are not repeated). */
  loaded: SciPackage[];
  error?: CodeError;
}

export interface CallResult {
  ok: boolean;
  value?: unknown;
  stdout: string;
  error?: CodeError;
  ms?: number;
}

export interface PerfResult {
  ok: boolean;
  /** Best time in ms for each input size that was run (stops early when over the limit). */
  times: number[];
  error?: CodeError;
}

export interface TraceStep {
  line: number;
  event: "line" | "return" | "exception";
  stack: { name: string; vars: [name: string, repr: string, type: string][] }[];
  /** Length of stdout at this step. */
  out: number;
  ret?: string;
}

export interface TraceResult {
  steps: TraceStep[];
  stdout: string;
  error: CodeError | null;
  limited: boolean;
}

export type Entry =
  | { kind: "function"; name: string; params: string[]; returns: string; mutates?: number }
  | { kind: "class"; name: string };

export interface Engine {
  run(code: string, stdin?: string, echo?: boolean): RunResult;
  /** Call the learner's function (or replay class operations) once. */
  call(code: string, entry: Entry, args: unknown[]): CallResult;
  perf(code: string, entry: Entry, inputs: unknown[][], limitMs: number): PerfResult;
  trace?(code: string, stdin?: string, maxSteps?: number): TraceResult;
  /**
   * Load the scientific packages the code imports (Python only). Runs before
   * the code, outside its time limit; `onStart` is told what is about to load.
   */
  prepare?(code: string, onStart?: (pkgs: SciPackage[]) => void): Promise<PrepareResult>;
}

// ---------------------------------------------------------------------------
// Python (Pyodide)
// ---------------------------------------------------------------------------

/** Minimal shape of a Pyodide instance that the engine needs. */
export interface PyodideLike {
  runPython(code: string): unknown;
  globals: { get(name: string): unknown };
  loadPackage?(names: string[], options?: { messageCallback?: (m: string) => void; errorCallback?: (m: string) => void }): Promise<unknown>;
}

type PyFn = (...args: unknown[]) => string;

export function createPythonEngine(py: PyodideLike): Engine {
  py.runPython(PYTHON_HARNESS);
  const fn = (name: string) => py.globals.get(name) as PyFn;
  const run = fn("_c_run");
  const call = fn("_c_call");
  const perf = fn("_c_perf");
  const trace = fn("_c_trace");
  const imports = fn("_c_imports");
  const warm = fn("_c_warm");
  const loaded = new Set<SciPackage>();
  const prepare = async (code: string, onStart?: (pkgs: SciPackage[]) => void): Promise<PrepareResult> => {
    const want = packagesFor(JSON.parse(imports(code)) as string[]).filter((p) => !loaded.has(p));
    if (!want.length) return { loaded: [] };
    if (!py.loadPackage) return { loaded: [], error: packageError(want, "this runtime can't load packages") };
    onStart?.(want);
    const problems: string[] = [];
    await py.loadPackage(want, { messageCallback: () => {}, errorCallback: (m) => problems.push(m) });
    const failed = JSON.parse(warm(JSON.stringify(want.map((p) => PACKAGE_INFO[p].module)))) as string[];
    if (failed.length) return { loaded: [], error: packageError(want, [...problems, ...failed].join("; ")) };
    want.forEach((p) => loaded.add(p));
    return { loaded: want };
  };
  return {
    prepare,
    run: (code, stdin = "", echo = false) => JSON.parse(run(code, stdin, echo)),
    call: (code, entry, args) => JSON.parse(call(code, JSON.stringify(entry), JSON.stringify(args))),
    perf: (code, entry, inputs, limitMs) => JSON.parse(perf(code, JSON.stringify(entry), JSON.stringify(inputs.map((a) => JSON.stringify(a))), limitMs)),
    trace: (code, stdin = "", maxSteps = 600) => JSON.parse(trace(code, stdin, maxSteps)),
  };
}

function packageError(pkgs: SciPackage[], detail: string): CodeError {
  const names = pkgs.map((p) => PACKAGE_INFO[p].label).join(", ");
  const message = `${names} couldn't be loaded. The package files may be missing from this installation (run "node scripts/copy-runtimes.mjs" with network access) or the download was interrupted.`;
  return { type: "PackageError", message, line: null, text: `PackageError: ${message}\n${detail.slice(0, 400)}` };
}

// ---------------------------------------------------------------------------
// JavaScript (TypeScript is compiled to JavaScript before it gets here)
// ---------------------------------------------------------------------------

export class ListNode {
  val: unknown;
  next: ListNode | null;
  constructor(val: unknown = 0, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

export class TreeNode {
  val: unknown;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val: unknown = 0, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function buildList(arr: unknown[]): ListNode | null {
  const dummy = new ListNode();
  let cur = dummy;
  for (const v of arr) cur = cur.next = new ListNode(v);
  return dummy.next;
}

function listValues(node: ListNode | null): unknown[] {
  const out: unknown[] = [];
  while (node) {
    out.push(jsonable(node.val));
    node = node.next;
    if (out.length > 200000) throw new Error("The returned linked list never ends (is there a cycle?)");
  }
  return out;
}

function buildTree(arr: unknown[]): TreeNode | null {
  if (!arr.length || arr[0] === null) return null;
  const root = new TreeNode(arr[0]);
  const q: TreeNode[] = [root];
  let i = 1;
  let h = 0;
  while (h < q.length && i < arr.length) {
    const node = q[h++];
    if (i < arr.length && arr[i] !== null) q.push((node.left = new TreeNode(arr[i])));
    i++;
    if (i < arr.length && arr[i] !== null) q.push((node.right = new TreeNode(arr[i])));
    i++;
  }
  return root;
}

function treeValues(root: TreeNode | null): unknown[] {
  if (!root) return [];
  const out: unknown[] = [];
  const q: (TreeNode | null)[] = [root];
  for (let h = 0; h < q.length; h++) {
    const n = q[h];
    if (!n) {
      out.push(null);
      continue;
    }
    out.push(jsonable(n.val));
    if (out.length > 400000) throw new Error("The returned tree is too large (is there a cycle?)");
    q.push(n.left, n.right);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

function convertIn(v: unknown, t: string): unknown {
  if (t === "ListNode") return buildList(v as unknown[]);
  if (t === "TreeNode") return buildTree(v as unknown[]);
  if (t === "ListNode[]") return (v as unknown[][]).map(buildList);
  return v;
}

export function jsonable(v: unknown, depth = 0): unknown {
  if (v === undefined || v === null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : String(v);
  if (typeof v === "string" || typeof v === "boolean") return v;
  if (typeof v === "bigint") return Number(v);
  if (depth > 60) return "[too deep]";
  if (Array.isArray(v)) return v.map((x) => jsonable(x, depth + 1));
  if (v instanceof ListNode) return listValues(v);
  if (v instanceof TreeNode) return treeValues(v);
  if (v instanceof Set) return [...v].map((x) => jsonable(x, depth + 1)).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  if (v instanceof Map) return Object.fromEntries([...v].map(([k, x]) => [String(k), jsonable(x, depth + 1)]));
  if (typeof v === "object") {
    const proto = Object.getPrototypeOf(v);
    if (proto === Object.prototype || proto === null) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, jsonable(x, depth + 1)]));
    return { __repr__: inspect(v) };
  }
  if (typeof v === "function") return { __repr__: `[Function ${v.name || "anonymous"}]` };
  return String(v);
}

function convertOut(v: unknown, t: string): unknown {
  if (t === "ListNode" && (v === null || v === undefined || v instanceof ListNode)) return listValues((v as ListNode) ?? null);
  if (t === "TreeNode" && (v === null || v === undefined || v instanceof TreeNode)) return treeValues((v as TreeNode) ?? null);
  return jsonable(v);
}

/** Node-like formatting for console.log. */
export function inspect(v: unknown, depth = 0): string {
  if (typeof v === "string") return depth ? JSON.stringify(v) : v;
  if (v === undefined) return "undefined";
  if (v === null || typeof v !== "object") {
    if (typeof v === "function") return `[Function: ${v.name || "anonymous"}]`;
    if (typeof v === "bigint") return `${v}n`;
    return String(v);
  }
  if (depth > 3) return Array.isArray(v) ? "[Array]" : "[Object]";
  if (Array.isArray(v)) {
    const items = v.slice(0, 50).map((x) => inspect(x, depth + 1));
    if (v.length > 50) items.push(`... ${v.length - 50} more items`);
    return `[ ${items.join(", ")} ]`.replace("[  ]", "[]");
  }
  if (v instanceof Map) return `Map(${v.size}) { ${[...v].slice(0, 20).map(([k, x]) => `${inspect(k, depth + 1)} => ${inspect(x, depth + 1)}`).join(", ")} }`;
  if (v instanceof Set) return `Set(${v.size}) { ${[...v].slice(0, 20).map((x) => inspect(x, depth + 1)).join(", ")} }`;
  if (v instanceof ListNode) return `ListNode(${listValues(v).slice(0, 12).join(" -> ")})`;
  if (v instanceof TreeNode) return `TreeNode(${inspect(v.val)})`;
  if (v instanceof Error) return v.stack ?? `${v.name}: ${v.message}`;
  const name = v.constructor && v.constructor !== Object ? `${v.constructor.name} ` : "";
  const entries = Object.entries(v).slice(0, 30).map(([k, x]) => `${k}: ${inspect(x, depth + 1)}`);
  return entries.length ? `${name}{ ${entries.join(", ")} }` : `${name}{}`;
}

const OUT_CAP = 65536;

function makeConsole() {
  let out = "";
  let truncated = false;
  const write = (args: unknown[]) => {
    const line = args.map((a) => inspect(a)).join(" ") + "\n";
    if (out.length < OUT_CAP) out += line.slice(0, OUT_CAP - out.length);
    if (out.length >= OUT_CAP) truncated = true;
  };
  const c = { log: (...a: unknown[]) => write(a), info: (...a: unknown[]) => write(a), warn: (...a: unknown[]) => write(a), error: (...a: unknown[]) => write(a), debug: (...a: unknown[]) => write(a), table: (...a: unknown[]) => write(a) };
  return { console: c, output: () => out + (truncated ? "\n[output truncated at 64 KB]\n" : "") };
}

function makeInput(stdin: string, con: ReturnType<typeof makeConsole>["console"], echo: boolean) {
  const lines = stdin.split("\n");
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  let i = 0;
  return (prompt = "") => {
    if (i >= lines.length) throw new Error("input() was called but there is no more input");
    const line = lines[i++];
    if (prompt || echo) con.log(String(prompt) + (echo ? line : ""));
    return line;
  };
}

/** Line in the learner's code from a V8/SpiderMonkey stack (main.js is line 1 of the wrapper). */
function jsLine(err: unknown): number | null {
  const stack = err instanceof Error ? (err.stack ?? "") : "";
  const m = stack.match(/main\.js:(\d+)(?::\d+)?/);
  return m ? Math.max(1, Number(m[1]) - 1) : null;
}

export function jsError(err: unknown): CodeError {
  if (err instanceof Error) {
    const line = jsLine(err);
    return { type: err.name || "Error", message: err.message, line, text: `${err.name}: ${err.message}${line ? `\n    at line ${line}` : ""}` };
  }
  return { type: "Error", message: String(err), line: null, text: `Uncaught ${inspect(err)}` };
}

type Compiled = (console: unknown, input: unknown, ln: unknown, tn: unknown) => unknown;

function compile(code: string, ret: string): Compiled {
  const src = `(function(console, input, ListNode, TreeNode){\n${code}\n;return (${ret});\n})\n//# sourceURL=main.js`;
  return (0, eval)(src) as Compiled;
}

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function createJsEngine(): Engine {
  return {
    run(code, stdin = "", echo = false) {
      const c = makeConsole();
      const t0 = now();
      let error: CodeError | null = null;
      try {
        compile(code, "undefined")(c.console, makeInput(stdin, c.console, echo), ListNode, TreeNode);
      } catch (e) {
        error = jsError(e);
      }
      return { stdout: c.output(), error, ms: now() - t0 };
    },
    call(code, entry, args) {
      const c = makeConsole();
      try {
        const f = compile(code, `typeof ${entry.name} !== "undefined" ? ${entry.name} : undefined`)(c.console, makeInput("", c.console, false), ListNode, TreeNode);
        if (typeof f !== "function") {
          const what = entry.kind === "class" ? "class" : "function";
          return { ok: false, stdout: c.output(), error: { type: "SetupError", message: `Define a ${what} named ${entry.name} (check the spelling).`, line: null, text: `Define a ${what} named ${entry.name}.` } };
        }
        if (entry.kind === "class") {
          const [ops, opArgs] = args as [string[], unknown[][]];
          const Cls = f as new (...a: unknown[]) => Record<string, (...a: unknown[]) => unknown>;
          let obj: Record<string, (...a: unknown[]) => unknown> | null = null;
          const results: unknown[] = [];
          const t0 = now();
          ops.forEach((op, i) => {
            if (!obj) {
              obj = new Cls(...structuredClone(opArgs[i]));
              results.push(null);
            } else {
              if (typeof obj[op] !== "function") throw Object.assign(new Error(`${entry.name} has no method ${op}().`), { name: "SetupError" });
              results.push(jsonable(obj[op](...structuredClone(opArgs[i]))));
            }
          });
          return { ok: true, value: results, stdout: c.output(), ms: now() - t0 };
        }
        const conv = (args as unknown[]).map((a, i) => convertIn(structuredClone(a), entry.params[i]));
        const t0 = now();
        const result = (f as (...a: unknown[]) => unknown)(...conv);
        const ms = now() - t0;
        const value = entry.mutates !== undefined ? convertOut(conv[entry.mutates], entry.params[entry.mutates]) : convertOut(result, entry.returns);
        return { ok: true, value, stdout: c.output(), ms };
      } catch (e) {
        return { ok: false, stdout: c.output(), error: jsError(e) };
      }
    },
    perf(code, entry, inputs, limitMs) {
      const c = makeConsole();
      const times: number[] = [];
      try {
        const f = compile(code, `typeof ${entry.name} !== "undefined" ? ${entry.name} : undefined`)(c.console, makeInput("", c.console, false), ListNode, TreeNode);
        if (typeof f !== "function") throw Object.assign(new Error(`Define ${entry.name}.`), { name: "SetupError" });
        for (const raw of inputs) {
          let best = Infinity;
          let total = 0;
          for (let rep = 0; rep < 3 && total < 250; rep++) {
            const args = structuredClone(raw);
            let dt: number;
            if (entry.kind === "class") {
              const [ops, opArgs] = args as [string[], unknown[][]];
              const t0 = now();
              const obj = new (f as new (...a: unknown[]) => Record<string, (...a: unknown[]) => unknown>)(...opArgs[0]);
              for (let i = 1; i < ops.length; i++) obj[ops[i]](...opArgs[i]);
              dt = now() - t0;
            } else {
              const conv = args.map((a, i) => convertIn(a, entry.params[i]));
              const t0 = now();
              (f as (...a: unknown[]) => unknown)(...conv);
              dt = now() - t0;
            }
            best = Math.min(best, dt);
            total += dt;
          }
          times.push(best);
          if (best > limitMs) break;
        }
        return { ok: true, times };
      } catch (e) {
        return { ok: false, times, error: jsError(e) };
      }
    },
  };
}
