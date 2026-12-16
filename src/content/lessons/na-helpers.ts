import type { Misconception } from "../types";

/**
 * Keep only misconceptions that a verifier can tell apart: each must differ
 * from the correct answer, and from every misconception kept before it, by
 * more than `gap` (relative). Used by the Batch S numerical-analysis templates,
 * whose wrong answers can coincide with the right one for some parameters.
 */
export function keepDistinct(ms: Misconception[], answer: number, gap = 0.03): Misconception[] {
  const far = (a: number, b: number) => Math.abs(a - b) > gap * Math.max(Math.abs(a), Math.abs(b), 1e-300);
  const out: Misconception[] = [];
  for (const m of ms) {
    if (typeof m.value !== "number" || !Number.isFinite(m.value)) continue;
    const v = m.value;
    if (!far(v, answer)) continue;
    // The verifier matches misconceptions within 0.5 %, so keep them at least 1 % apart.
    if (out.some((o) => Math.abs(v - (o.value as number)) <= Math.max(gap, 0.01) * Math.max(Math.abs(v), Math.abs(o.value as number)))) continue;
    out.push(m);
  }
  return out;
}

/** Round to s significant figures and return the number (for values shown in prompts). */
export function sigRound(v: number, s: number): number {
  if (v === 0 || !Number.isFinite(v)) return v;
  return Number(v.toPrecision(s));
}

/** Wrap a formatted number in parentheses if it is negative, for products like 2 × (−3). */
export function paren(s: string): string {
  return s.startsWith("-") ? `(${s})` : s;
}
