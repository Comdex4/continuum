/**
 * Pure models shared by the experimental fluid mechanics instruments and
 * lessons: pitot-probe compressibility, circular-cylinder shedding regimes,
 * King's-law calibration fits, the PIV sub-pixel peak estimator and
 * wind-tunnel blockage corrections. No UI.
 */

import { GAMMA, isenP, machFromP } from "./gas";
import { gauss, mulberry, normalCdf } from "./stats";

// ---------------------------------------------------------------------------
// Pressure probes
// ---------------------------------------------------------------------------

/** p₀ − p for a gas brought isentropically to rest from Mach M (subsonic), static pressure p. */
export function pitotDeltaP(M: number, p: number, g = GAMMA) {
  return p * (1 / isenP(M, g) - 1);
}

/** Mach number from a subsonic pitot-static reading: Δp = p₀ − p and static pressure p. */
export function machFromPitot(dp: number, p: number, g = GAMMA) {
  return machFromP(p / (p + dp), g);
}

// ---------------------------------------------------------------------------
// Circular-cylinder wakes
// ---------------------------------------------------------------------------

export interface ShedRegime {
  name: string;
  /** Approximate Reynolds-number range [lo, hi). */
  lo: number;
  hi: number;
  note: string;
}

/**
 * Flow regimes behind a smooth circular cylinder in a uniform, low-turbulence
 * stream, after Lienhard (1966), with the onset of shedding at Re ≈ 47. All
 * boundaries are approximate: free-stream turbulence, roughness and the
 * cylinder's aspect ratio move them.
 */
export const CYLINDER_REGIMES: ShedRegime[] = [
  { name: "Steady wake", lo: 0, hi: 47, note: "No shedding: attached flow below Re ≈ 5, then a steady pair of recirculating eddies that lengthens with Re." },
  { name: "Laminar vortex street", lo: 47, hi: 150, note: "Periodic two-dimensional shedding; St rises from about 0.12 to 0.18." },
  { name: "Wake transition", lo: 150, hi: 300, note: "The wake becomes three-dimensional and turbulent; St scatters." },
  { name: "Subcritical", lo: 300, hi: 2e5, note: "Laminar separation near 80° from the front; turbulent wake; St ≈ 0.2 and C_D ≈ 1–1.2." },
  { name: "Critical / supercritical", lo: 2e5, hi: 3.5e6, note: "The boundary layer turns turbulent before separating: the drag crisis. Shedding is weak or irregular." },
  { name: "Transcritical", lo: 3.5e6, hi: Infinity, note: "Turbulent separation; regular shedding re-established at St ≈ 0.25–0.3." },
];

export function cylinderRegime(Re: number): number {
  const i = CYLINDER_REGIMES.findIndex((r) => Re >= r.lo && Re < r.hi);
  return i < 0 ? 0 : i;
}

export interface StrouhalEstimate {
  /** Representative value, or null where there is no single shedding frequency. */
  st: number | null;
  /** Range reported in measurements. */
  lo: number;
  hi: number;
}

/**
 * Strouhal number St = fD/U of a smooth circular cylinder: Roshko's (1954)
 * fit St = 0.212(1 − 21.2/Re) in the laminar range, a blend to 0.20 across
 * the wake transition, 0.20 (scatter 0.19–0.21) in the subcritical range,
 * no single value in the critical range (0.2–0.5 reported) and about 0.27
 * in the transcritical range (Roshko 1961). Null below the onset of shedding.
 */
export function cylinderStrouhal(Re: number): StrouhalEstimate | null {
  if (Re < 47) return null;
  if (Re < 150) {
    const st = 0.212 * (1 - 21.2 / Re);
    return { st, lo: st, hi: st };
  }
  if (Re < 300) {
    const a = 0.212 * (1 - 21.2 / 150);
    const t = Math.log(Re / 150) / Math.log(2);
    const st = a + (0.2 - a) * t;
    return { st, lo: st - 0.01, hi: st + 0.01 };
  }
  if (Re < 2e5) return { st: 0.2, lo: 0.19, hi: 0.21 };
  if (Re < 3.5e6) return { st: null, lo: 0.2, hi: 0.5 };
  return { st: 0.27, lo: 0.25, hi: 0.3 };
}

// ---------------------------------------------------------------------------
// Hot-wire calibration
// ---------------------------------------------------------------------------

export interface KingFit {
  A: number;
  B: number;
  n: number;
  /** Sum of squared residuals in E² (V⁴). */
  sse: number;
}

/** Least-squares fit of King's law E² = A + B·Uⁿ for a fixed exponent n. */
export function fitKing(U: number[], E: number[], n: number): KingFit {
  const x = U.map((u) => u ** n);
  const y = E.map((e) => e * e);
  const N = x.length;
  const mx = x.reduce((s, v) => s + v, 0) / N;
  const my = y.reduce((s, v) => s + v, 0) / N;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < N; i++) {
    sxx += (x[i] - mx) ** 2;
    sxy += (x[i] - mx) * (y[i] - my);
  }
  const B = sxx > 0 ? sxy / sxx : 0;
  const A = my - B * mx;
  let sse = 0;
  for (let i = 0; i < N; i++) sse += (y[i] - A - B * x[i]) ** 2;
  return { A, B, n, sse };
}

/** King's law with the exponent also fitted (grid search on n, linear least squares for A and B). */
export function fitKingFree(U: number[], E: number[], lo = 0.3, hi = 0.7): KingFit {
  let best = fitKing(U, E, lo);
  for (let n = lo; n <= hi + 1e-9; n += 0.0025) {
    const f = fitKing(U, E, n);
    if (f.sse < best.sse) best = f;
  }
  return best;
}

/** Speed from a King's-law fit; NaN at or below the zero-flow voltage. */
export function kingSpeed(f: Pick<KingFit, "A" | "B" | "n">, E: number): number {
  const r = (E * E - f.A) / f.B;
  return r > 0 ? r ** (1 / f.n) : NaN;
}

export interface PolyFit {
  c: number[];
  e0: number;
  es: number;
}

/** Least-squares polynomial U = Σ cₖ xᵏ in the scaled voltage x = (E − e0)/es. */
export function fitPoly(E: number[], U: number[], order: number): PolyFit {
  const N = E.length;
  const e0 = E.reduce((s, v) => s + v, 0) / N;
  const es = Math.max(1e-9, Math.sqrt(E.reduce((s, v) => s + (v - e0) ** 2, 0) / N));
  const m = order + 1;
  const a: number[][] = Array.from({ length: m }, () => new Array(m + 1).fill(0));
  for (let i = 0; i < N; i++) {
    const x = (E[i] - e0) / es;
    const pw = Array.from({ length: 2 * m }, (_, k) => x ** k);
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < m; c++) a[r][c] += pw[r + c];
      a[r][m] += pw[r] * U[i];
    }
  }
  // Gaussian elimination with partial pivoting on the normal equations.
  for (let col = 0; col < m; col++) {
    let piv = col;
    for (let r = col + 1; r < m; r++) if (Math.abs(a[r][col]) > Math.abs(a[piv][col])) piv = r;
    [a[col], a[piv]] = [a[piv], a[col]];
    const d = a[col][col] || 1e-12;
    for (let r = col + 1; r < m; r++) {
      const f = a[r][col] / d;
      for (let c = col; c <= m; c++) a[r][c] -= f * a[col][c];
    }
  }
  const c = new Array(m).fill(0);
  for (let r = m - 1; r >= 0; r--) {
    let s = a[r][m];
    for (let k = r + 1; k < m; k++) s -= a[r][k] * c[k];
    c[r] = s / (a[r][r] || 1e-12);
  }
  return { c, e0, es };
}

export function polySpeed(f: PolyFit, E: number): number {
  const x = (E - f.e0) / f.es;
  return f.c.reduce((s, ck, k) => s + ck * x ** k, 0);
}

// ---------------------------------------------------------------------------
// PIV
// ---------------------------------------------------------------------------

/**
 * Sub-pixel position of a correlation peak from the peak value r0 and its two
 * neighbours: the three-point Gaussian estimator, or a parabola if any of the
 * three values is not positive. Returns the offset from the integer peak.
 */
export function subPixelPeak(rm: number, r0: number, rp: number): { offset: number; method: "gaussian" | "parabolic" } {
  if (rm > 0 && r0 > 0 && rp > 0) {
    const lm = Math.log(rm);
    const l0 = Math.log(r0);
    const lp = Math.log(rp);
    const den = 2 * (lm - 2 * l0 + lp);
    if (den < 0) return { offset: (lm - lp) / den, method: "gaussian" };
  }
  const den = 2 * (rm - 2 * r0 + rp);
  return { offset: den < 0 ? (rm - rp) / den : 0, method: "parabolic" };
}

export interface PivPairOptions {
  /** Window size in pixels. */
  W: number;
  /** Mean number of particle centres per window. */
  ppw: number;
  /** Particle-image diameter (e⁻² intensity) in pixels. */
  dp: number;
  /** Imposed displacement in pixels (y upward). */
  dx: number;
  dy: number;
  /** Percentage of particles that leave the sheet between pulses (replaced by new ones). */
  loss: number;
  /** Change of Δx across the window height, in pixels (linear shear). */
  shear: number;
  seed: number;
  /** Camera noise, standard deviation relative to a bright particle's peak. */
  noise?: number;
}

export interface PivPair {
  W: number;
  /** Frame A and frame B, row-major with row j at height y = j (upward). */
  a: Float64Array;
  b: Float64Array;
  /** Particle centres inside the window in frame A, and how many of those remain in it (and in the sheet) in frame B. */
  nA: number;
  pairs: number;
}

/**
 * A synthetic PIV image pair for one interrogation window. Particles are
 * seeded uniformly over the window plus a margin (so particles move in and
 * out across the edges), rendered as pixel-integrated Gaussian spots with
 * random brightness, and moved by the imposed displacement plus shear.
 */
export function pivImagePair(o: PivPairOptions): PivPair {
  const { W, ppw, dp, dx, dy, loss, shear, seed } = o;
  const noise = o.noise ?? 0.02;
  const margin = 20;
  const L = W + 2 * margin;
  const count = Math.round(ppw * (L / W) ** 2);
  const rnd = mulberry(seed * 7919 + 13);
  const a = new Float64Array(W * W);
  const b = new Float64Array(W * W);
  const sigma = dp / 4;
  const e0 = normalCdf(0.5 / sigma) - normalCdf(-0.5 / sigma);
  const reach = Math.ceil(3 * sigma + 1);
  const splat = (img: Float64Array, x: number, y: number, bright: number) => {
    const i0 = Math.floor(x);
    const j0 = Math.floor(y);
    for (let j = Math.max(0, j0 - reach); j <= Math.min(W - 1, j0 + reach); j++) {
      const ey = normalCdf((j + 1 - y) / sigma) - normalCdf((j - y) / sigma);
      for (let i = Math.max(0, i0 - reach); i <= Math.min(W - 1, i0 + reach); i++) {
        const ex = normalCdf((i + 1 - x) / sigma) - normalCdf((i - x) / sigma);
        img[j * W + i] += (bright * ex * ey) / (e0 * e0);
      }
    }
  };
  const inside = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < W;
  let nA = 0;
  let pairs = 0;
  for (let k = 0; k < count; k++) {
    // A fixed number of draws per particle keeps the pattern stable as sliders move.
    const xA = -margin + L * rnd();
    const yA = -margin + L * rnd();
    const bright = 0.45 + 0.55 * rnd();
    const lost = rnd() < loss / 100;
    const xNew = -margin + L * rnd();
    const yNew = -margin + L * rnd();
    const bNew = 0.45 + 0.55 * rnd();
    const xB = lost ? xNew : xA + dx + (shear * (yA - W / 2)) / W;
    const yB = lost ? yNew : yA + dy;
    splat(a, xA, yA, bright);
    splat(b, xB, yB, lost ? bNew : bright);
    if (inside(xA, yA)) {
      nA++;
      if (!lost && inside(xB, yB)) pairs++;
    }
  }
  const rn = mulberry(seed * 104729 + W);
  for (let i = 0; i < W * W; i++) {
    a[i] += noise * gauss(rn);
    b[i] += noise * gauss(rn);
  }
  return { W, a, b, nA, pairs };
}

export interface PivCorrelation {
  /** Largest shift evaluated; the map is (2S+1)², row n + S, column m + S. */
  S: number;
  R: Float64Array;
  /** Integer location and height of the highest peak. */
  m: number;
  n: number;
  peak: number;
  /** Height of the highest other local maximum (more than 2 px from the peak). */
  second: number;
  fx: { offset: number; method: "gaussian" | "parabolic" };
  fy: { offset: number; method: "gaussian" | "parabolic" };
}

/**
 * Direct (zero-padded) cross-correlation of two mean-subtracted windows,
 * normalised by their energies, at every integer shift up to ±S, with the
 * three-point sub-pixel fit in x and y.
 */
export function pivCorrelate(a: Float64Array, b: Float64Array, W: number, S: number): PivCorrelation {
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < W * W; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= W * W;
  mb /= W * W;
  const A = new Float64Array(W * W);
  const B = new Float64Array(W * W);
  let ea = 0;
  let eb = 0;
  for (let i = 0; i < W * W; i++) {
    A[i] = a[i] - ma;
    B[i] = b[i] - mb;
    ea += A[i] * A[i];
    eb += B[i] * B[i];
  }
  const norm = Math.sqrt(ea * eb) || 1;
  const N = 2 * S + 1;
  const R = new Float64Array(N * N);
  for (let n = -S; n <= S; n++) {
    const j0 = Math.max(0, -n);
    const j1 = Math.min(W, W - n);
    for (let m = -S; m <= S; m++) {
      const i0 = Math.max(0, -m);
      const i1 = Math.min(W, W - m);
      let sum = 0;
      for (let j = j0; j < j1; j++) {
        const ra = j * W;
        const rb = (j + n) * W + m;
        for (let i = i0; i < i1; i++) sum += A[ra + i] * B[rb + i];
      }
      R[(n + S) * N + (m + S)] = sum / norm;
    }
  }
  let best = 0;
  for (let k = 1; k < N * N; k++) if (R[k] > R[best]) best = k;
  const m = (best % N) - S;
  const n = Math.floor(best / N) - S;
  let second = -Infinity;
  for (let q = 1; q < N - 1; q++) {
    for (let p = 1; p < N - 1; p++) {
      if (Math.max(Math.abs(p - S - m), Math.abs(q - S - n)) <= 2) continue;
      const v = R[q * N + p];
      if (v <= second) continue;
      let isMax = true;
      for (let dq = -1; dq <= 1 && isMax; dq++) {
        for (let dp = -1; dp <= 1; dp++) {
          if ((dq !== 0 || dp !== 0) && R[(q + dq) * N + p + dp] > v) {
            isMax = false;
            break;
          }
        }
      }
      if (isMax) second = v;
    }
  }
  const at = (mm: number, nn: number) => R[(nn + S) * N + (mm + S)];
  const edge = { offset: 0, method: "parabolic" as const };
  const fx = Math.abs(m) < S ? subPixelPeak(at(m - 1, n), at(m, n), at(m + 1, n)) : edge;
  const fy = Math.abs(n) < S ? subPixelPeak(at(m, n - 1), at(m, n), at(m, n + 1)) : edge;
  return { S, R, m, n, peak: R[best], second, fx, fy };
}

/** Particle response time τₚ = ρₚdₚ²/(18μ) (Stokes drag). */
export function particleResponseTime(rhoP: number, dP: number, mu: number) {
  return (rhoP * dP * dP) / (18 * mu);
}

// ---------------------------------------------------------------------------
// Wind tunnels
// ---------------------------------------------------------------------------

/**
 * Wake-blockage dynamic-pressure ratio q_c/q_u in a closed test section:
 * Maskell's (1963) bluff-body value 1 + (5/2)C_Du·S/C, or, for attached
 * flow, 1 + ½C_Du·S/C (wake blockage ε_wb = C_Du·S/4C), about one fifth of it.
 */
export function blockageFactor(cdu: number, sOverC: number, bluff: boolean) {
  return 1 + (bluff ? 2.5 : 0.5) * cdu * sOverC;
}
