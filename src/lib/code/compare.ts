import type { CompareSpec } from "@/content/code/types";

/** Stable key for sorting values when order does not matter. */
function key(v: unknown): string {
  return JSON.stringify(v);
}

function sortDeep(v: unknown): unknown {
  if (!Array.isArray(v)) return v;
  return v.map(sortDeep).sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}

function numEq(a: number, b: number, tol: number) {
  if (Number.isInteger(a) && Number.isInteger(b) && tol === 0) return a === b;
  return Math.abs(a - b) <= Math.max(tol * Math.max(Math.abs(a), Math.abs(b)), tol);
}

export function deepEqual(a: unknown, b: unknown, tol = 1e-9): boolean {
  if (typeof a === "number" && typeof b === "number") return numEq(a, b, tol);
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => deepEqual(x, b[i], tol));
  const ka = Object.keys(a as object).sort();
  const kb = Object.keys(b as object).sort();
  return ka.length === kb.length && ka.every((k, i) => k === kb[i] && deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], tol));
}

export function compareValues(got: unknown, expected: unknown, spec: CompareSpec = {}): boolean {
  const mode = spec.mode ?? "exact";
  if (mode === "float") return deepEqual(got, expected, spec.tol ?? 1e-6);
  if (mode === "unordered" && Array.isArray(got) && Array.isArray(expected)) {
    const s = (x: unknown[]) => [...x].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
    return deepEqual(s(got), s(expected));
  }
  if (mode === "unordered-deep") return deepEqual(sortDeep(got), sortDeep(expected));
  return deepEqual(got, expected);
}

/** Output comparison for programs and predictions: trailing spaces and final newlines are ignored. */
export function normalizeOutput(s: string): string {
  return s
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .join("\n")
    .replace(/\n+$/, "");
}

export function sameOutput(a: string, b: string): boolean {
  return normalizeOutput(a) === normalizeOutput(b);
}

/** Python-like rendering of a JSON value for display ("None", "True", quotes). */
export function show(v: unknown, lang: "python" | "javascript" | "typescript" = "python"): string {
  const py = lang === "python";
  const rec = (x: unknown): string => {
    if (x === null || x === undefined) return py ? "None" : "null";
    if (typeof x === "boolean") return py ? (x ? "True" : "False") : String(x);
    if (typeof x === "string") return py ? `'${x.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n")}'` : JSON.stringify(x);
    if (typeof x === "number") return String(x);
    if (Array.isArray(x)) return `[${x.map(rec).join(", ")}]`;
    if (typeof x === "object") {
      const o = x as Record<string, unknown>;
      if ("__repr__" in o && Object.keys(o).length === 1) return String(o.__repr__);
      return `{${Object.entries(o).map(([k, val]) => `${py ? `'${k}'` : JSON.stringify(k)}: ${rec(val)}`).join(", ")}}`;
    }
    return String(x);
  };
  const s = rec(v);
  return s.length > 400 ? `${s.slice(0, 397)}...` : s;
}
