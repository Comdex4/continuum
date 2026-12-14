import type { Rng } from "../../types";
import type { CodeLanguage } from "../types";

/** Algorithm problems can be solved in all three languages. */
export const ALL: CodeLanguage[] = ["python", "javascript", "typescript"];

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function randInts(n: number, rng: Rng, lo: number, hi: number): number[] {
  return Array.from({ length: n }, () => rng.int(lo, hi));
}

/** Standard efficiency check for "O(n) instead of O(n²)" problems. */
export function linearPerf(gen: (n: number, rng: Rng) => unknown[], target = "O(n)", limitMs = 200) {
  return { gen, sizes: [1000, 2000, 4000, 8000, 16000], target, maxExponent: 1.4, limitMs };
}
