/**
 * One-dimensional gas dynamics for a calorically perfect gas (default γ = 1.4):
 * isentropic relations, the area–Mach relation, normal and oblique shocks.
 * Shared by the nozzle and shock instruments; pure functions, no UI.
 */

export const GAMMA = 1.4;

export const isenP = (M: number, g = GAMMA) => (1 + ((g - 1) / 2) * M * M) ** (-g / (g - 1));
export const isenT = (M: number, g = GAMMA) => 1 / (1 + ((g - 1) / 2) * M * M);
export const isenRho = (M: number, g = GAMMA) => (1 + ((g - 1) / 2) * M * M) ** (-1 / (g - 1));

/** A/A* for Mach M. */
export function areaRatio(M: number, g = GAMMA) {
  return (1 / M) * ((2 / (g + 1)) * (1 + ((g - 1) / 2) * M * M)) ** ((g + 1) / (2 * (g - 1)));
}

/** Invert A/A* (≥ 1) on the subsonic or supersonic branch by bisection. */
export function machFromArea(ratio: number, supersonic: boolean, g = GAMMA) {
  if (ratio <= 1) return 1;
  let lo = supersonic ? 1 : 1e-6;
  let hi = supersonic ? 50 : 1;
  for (let i = 0; i < 100; i++) {
    const mid = 0.5 * (lo + hi);
    const f = areaRatio(mid, g) - ratio;
    // A/A* decreases with M on the subsonic branch and increases on the supersonic one.
    if (supersonic ? f > 0 : f < 0) hi = mid;
    else lo = mid;
  }
  return 0.5 * (lo + hi);
}

/** Mach number from a static-to-stagnation pressure ratio (isentropic). */
export function machFromP(pp0: number, g = GAMMA) {
  return Math.sqrt((2 / (g - 1)) * (pp0 ** (-(g - 1) / g) - 1));
}

export interface ShockJump {
  M2: number;
  p: number; // p2/p1
  rho: number; // ρ2/ρ1
  T: number; // T2/T1
  p0: number; // p02/p01
}

/** Normal-shock jump conditions for upstream Mach M1 ≥ 1. */
export function normalShock(M1: number, g = GAMMA): ShockJump {
  const m2 = M1 * M1;
  const M2 = Math.sqrt((1 + ((g - 1) / 2) * m2) / (g * m2 - (g - 1) / 2));
  const p = 1 + ((2 * g) / (g + 1)) * (m2 - 1);
  const rho = ((g + 1) * m2) / ((g - 1) * m2 + 2);
  const p0 = rho ** (g / (g - 1)) * ((g + 1) / (2 * g * m2 - (g - 1))) ** (1 / (g - 1));
  return { M2, p, rho, T: p / rho, p0 };
}

/** Flow deflection θ (rad) produced by an oblique shock at angle β (rad). */
export function thetaFromBeta(M1: number, beta: number, g = GAMMA) {
  const s = Math.sin(beta);
  const num = 2 * (1 / Math.tan(beta)) * (M1 * M1 * s * s - 1);
  const den = M1 * M1 * (g + Math.cos(2 * beta)) + 2;
  return Math.atan(num / den);
}

/** Maximum deflection for M1, and the shock angle where it occurs. */
export function maxDeflection(M1: number, g = GAMMA) {
  const mu = Math.asin(1 / M1);
  let best = { theta: 0, beta: mu };
  for (let i = 0; i <= 2000; i++) {
    const b = mu + ((Math.PI / 2 - mu) * i) / 2000;
    const t = thetaFromBeta(M1, b, g);
    if (t > best.theta) best = { theta: t, beta: b };
  }
  return best;
}

/** Weak oblique-shock solution for deflection θ (rad); null if the shock detaches. */
export function obliqueShock(M1: number, theta: number, g = GAMMA) {
  const mu = Math.asin(1 / M1);
  const mx = maxDeflection(M1, g);
  if (theta > mx.theta) return null;
  let lo = mu;
  let hi = mx.beta;
  for (let i = 0; i < 100; i++) {
    const mid = 0.5 * (lo + hi);
    if (thetaFromBeta(M1, mid, g) < theta) lo = mid;
    else hi = mid;
  }
  const beta = 0.5 * (lo + hi);
  const n = normalShock(M1 * Math.sin(beta), g);
  return { beta, M2: n.M2 / Math.sin(beta - theta), p: n.p, rho: n.rho, T: n.T, p0: n.p0, Mn1: M1 * Math.sin(beta) };
}

export type NozzleRegime = "subsonic" | "shock-in-nozzle" | "overexpanded" | "design" | "underexpanded";

/**
 * Quasi-1D converging–diverging nozzle with exit-to-throat area ratio `Ae`
 * and back pressure pb/p0. Returns the regime and a function giving
 * (M, p/p0) at any area ratio along the nozzle (x from 0 = inlet to 1 = exit,
 * throat at xt).
 */
export function solveNozzle(Ae: number, pb: number, g = GAMMA) {
  const MeSub = machFromArea(Ae, false, g);
  const MeSup = machFromArea(Ae, true, g);
  const p1 = isenP(MeSub, g); // choked, subsonic exit
  const p3 = isenP(MeSup, g); // design (supersonic exit, no shock)
  const sAtExit = normalShock(MeSup, g);
  const p2 = p3 * sAtExit.p; // normal shock standing at the exit
  let regime: NozzleRegime;
  let shockA = NaN; // A/At where the shock sits
  let p02 = 1; // stagnation pressure after the shock
  let unchokedAstar = 1; // for the subsonic case: At/A* < 1
  if (pb >= 1) {
    regime = "subsonic";
    unchokedAstar = 0;
  } else if (pb >= p1) {
    regime = "subsonic";
    const Me = machFromP(pb, g);
    unchokedAstar = Ae / areaRatio(Me, g); // A*/At ≤ 1 (virtual throat)
  } else if (pb > p2) {
    regime = "shock-in-nozzle";
    // Bisect on shock area ratio: exit pressure rises as the shock moves upstream.
    let lo = 1.000001;
    let hi = Ae;
    const exitP = (As: number) => {
      const Ms = machFromArea(As, true, g);
      const s = normalShock(Ms, g);
      // After the shock: subsonic isentropic flow with p02 = s.p0 and A*2 = At / s.p0.
      const Me = machFromArea(Ae * s.p0, false, g);
      return s.p0 * isenP(Me, g);
    };
    for (let i = 0; i < 80; i++) {
      const mid = 0.5 * (lo + hi);
      if (exitP(mid) > pb) lo = mid;
      else hi = mid;
    }
    shockA = 0.5 * (lo + hi);
    p02 = normalShock(machFromArea(shockA, true, g), g).p0;
  } else if (pb > p3 * 1.0005) regime = "overexpanded";
  else if (pb >= p3 * 0.9995) regime = "design";
  else regime = "underexpanded";

  /** Local state at area ratio A (= A/At) on the converging (conv = true) or diverging part. */
  const at = (A: number, conv: boolean) => {
    if (regime === "subsonic") {
      if (unchokedAstar <= 0) return { M: 0, p: 1 };
      const M = machFromArea(A / unchokedAstar, false, g);
      return { M, p: isenP(M, g) };
    }
    if (conv) {
      const M = machFromArea(A, false, g);
      return { M, p: isenP(M, g) };
    }
    if (regime === "shock-in-nozzle" && A > shockA) {
      const M = machFromArea(A * p02, false, g);
      return { M, p: p02 * isenP(M, g) };
    }
    const M = machFromArea(A, true, g);
    return { M, p: isenP(M, g) };
  };
  return { regime, p1, p2, p3, MeSub, MeSup, shockA, p02, at, choked: regime !== "subsonic" || pb <= p1 + 1e-9 };
}
