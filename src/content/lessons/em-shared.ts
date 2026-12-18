import type { Misconception } from "../types";

/**
 * Constants and helpers shared by the electrodynamics lessons (Batch AC).
 *
 * CODATA 2022 values. Since the 2019 SI redefinition, e and c are exact while
 * μ0 is measured: μ0 = 1.25663706127 × 10⁻⁶ N/A², which differs from the old
 * exact 4π × 10⁻⁷ by about one part in 10¹⁰, far below anything these
 * problems can resolve. ε0 = 1/(μ0c²).
 */
export const EPS0 = 8.8541878188e-12; // F/m
export const MU0 = 1.25663706127e-6; // N/A²
export const C_LIGHT = 299792458; // m/s, exact
export const E_CHARGE = 1.602176634e-19; // C, exact
export const K_E = 1 / (4 * Math.PI * EPS0); // ≈ 8.988 × 10⁹ N m²/C²

/** Keep misconceptions that are finite and clearly apart from the answer and from each other. */
export function distinct(ans: number, list: Misconception[], gap = 0.025): Misconception[] {
  const kept: Misconception[] = [];
  const far = (a: number, b: number) => Math.abs(a - b) > gap * Math.max(Math.abs(a), Math.abs(b));
  for (const m of list) {
    const v = m.value as number;
    if (Number.isFinite(v) && far(v, ans) && kept.every((k) => far(v, k.value as number))) kept.push(m);
  }
  return kept;
}
