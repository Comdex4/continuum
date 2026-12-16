import type { PerfSpec } from "@/content/code/types";

/**
 * Empirical complexity from timings at growing input sizes.
 *
 * Fit log(time) = k·log(n) + c by least squares over the sizes whose time is
 * large enough to measure (≥ 0.5 ms), and read k as the growth exponent:
 * ≈1 for O(n) or O(n log n), ≈2 for O(n²). Timer noise makes small times
 * meaningless, so a solution that is fast at every size simply passes.
 */

export interface PerfVerdict {
  pass: boolean;
  /** Estimated exponent, or null when everything ran too fast to measure. */
  exponent: number | null;
  /** Plain-language growth class. */
  growth: string;
  sizes: number[];
  times: number[];
  limitMs: number;
  /** True when the run stopped early because one size was over the limit. */
  stoppedEarly: boolean;
  message: string;
}

export function fitExponent(sizes: number[], times: number[]): number | null {
  const pts = sizes.slice(0, times.length).map((n, i) => [Math.log(n), Math.log(times[i])] as const).filter((_, i) => times[i] >= 0.5);
  if (pts.length < 2) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  let num = 0;
  let den = 0;
  for (const [x, y] of pts) {
    num += (x - mx) * (y - my);
    den += (x - mx) ** 2;
  }
  return den ? num / den : null;
}

export function growthLabel(k: number | null): string {
  if (k === null) return "too fast to measure";
  if (k < 0.5) return "about constant or logarithmic";
  if (k < 1.35) return "about linear: O(n) or O(n log n)";
  if (k < 1.75) return "between linear and quadratic";
  if (k < 2.5) return "about quadratic: O(n²)";
  return "cubic or worse";
}

export function perfSizes(spec: PerfSpec, lang: string): number[] {
  const scale = lang === "python" ? 1 : (spec.jsScale ?? 8);
  return spec.sizes.map((n) => Math.round(n * scale));
}

export function perfLimit(spec: PerfSpec, lang: string): number {
  return lang === "python" ? spec.limitMs : Math.max(50, spec.limitMs / 5);
}

export function judgePerf(spec: PerfSpec, lang: string, times: number[]): PerfVerdict {
  const sizes = perfSizes(spec, lang);
  const limitMs = perfLimit(spec, lang);
  const stoppedEarly = times.length < sizes.length;
  const last = times[times.length - 1] ?? 0;
  const k = fitExponent(sizes, times);
  const overLimit = stoppedEarly || last > limitMs;
  const tooSteep = k !== null && k > spec.maxExponent && last > 5;
  const pass = !overLimit && !tooSteep;
  const growth = growthLabel(k);
  let message: string;
  if (pass) message = k === null ? `Fast at every size (largest n = ${sizes.at(-1)!.toLocaleString()}). Target: ${spec.target}.` : `Time grows ${growth}. Target: ${spec.target}. Within the limit.`;
  else if (overLimit) message = `Too slow: at n = ${sizes[times.length - 1]?.toLocaleString()} one call took ${Math.round(last)} ms (limit ${Math.round(limitMs)} ms). Time grows ${growth}; the target is ${spec.target}.`;
  else message = `Correct, but time grows ${growth}. The target is ${spec.target}: look for a way to avoid the repeated work.`;
  return { pass, exponent: k, growth, sizes, times, limitMs, stoppedEarly, message };
}

/**
 * Whether a failed verdict could plausibly be timing noise: the growth is close
 * to the allowed exponent and the last size is not far over the limit. Clearly
 * slow code (quadratic where linear is wanted, or many times over) is not.
 */
export function nearMiss(maxExponent: number, v: PerfVerdict): boolean {
  if (v.pass) return false;
  const last = v.times[v.times.length - 1] ?? 0;
  return (v.exponent === null || v.exponent <= maxExponent + 0.3) && last <= v.limitMs * 1.5;
}

/** Combine two timing runs by keeping the faster time at each size (noise only adds time). */
export function fastestEach(a: number[], b: number[]): number[] {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => Math.min(a[i] ?? Infinity, b[i] ?? Infinity));
}
