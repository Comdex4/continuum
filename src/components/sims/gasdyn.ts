/**
 * Gas dynamics and combustion beyond the basics in gas.ts: oblique-shock
 * branches, Prandtl–Meyer expansion, shock–expansion theory for a diamond
 * aerofoil, Fanno and Rayleigh duct flow, rocket-nozzle performance and a
 * constant-cp adiabatic flame temperature. Calorically perfect gases
 * throughout; pure functions, no UI. Shared by the Gas Dynamics and
 * Combustion lessons and their instruments.
 */

import { GAMMA, areaRatio, machFromArea, isenP, normalShock, thetaFromBeta, maxDeflection } from "./gas";

export const DEG = Math.PI / 180;
/** Standard gravity, m/s² (the constant in the definition of specific impulse). */
export const G0 = 9.80665;
/** Universal gas constant, J/(mol·K). */
export const RU = 8.314;

/** Bisection for f(x) = 0 on [lo, hi]; f must change sign on the interval. */
export function bisect(f: (x: number) => number, lo: number, hi: number, iters = 100) {
  let a = lo;
  let b = hi;
  let fa = f(a);
  for (let i = 0; i < iters; i++) {
    const m = 0.5 * (a + b);
    const fm = f(m);
    if (fm > 0 === fa > 0) {
      a = m;
      fa = fm;
    } else b = m;
  }
  return 0.5 * (a + b);
}

// ---------------------------------------------------------------------------
// Oblique shocks and Prandtl–Meyer expansion
// ---------------------------------------------------------------------------

/** Shock angle β (rad) for deflection θ (rad) on the weak or strong branch; null if θ > θ_max. */
export function shockAngle(M1: number, theta: number, strong = false, g = GAMMA): number | null {
  const mu = Math.asin(1 / M1);
  const mx = maxDeflection(M1, g);
  if (theta > mx.theta) return null;
  if (theta <= 0) return strong ? Math.PI / 2 : mu;
  return strong
    ? bisect((b) => thetaFromBeta(M1, b, g) - theta, mx.beta, Math.PI / 2 - 1e-9)
    : bisect((b) => thetaFromBeta(M1, b, g) - theta, mu + 1e-12, mx.beta);
}

/** State behind an oblique shock of angle β (rad) that turns the flow by θ (rad). */
export function obliqueState(M1: number, beta: number, theta: number, g = GAMMA) {
  const n = normalShock(M1 * Math.sin(beta), g);
  return { M2: n.M2 / Math.sin(beta - theta), p: n.p, T: n.T, rho: n.rho, p0: n.p0, Mn1: M1 * Math.sin(beta) };
}

/** Prandtl–Meyer function ν(M) in radians. */
export function prandtlMeyer(M: number, g = GAMMA) {
  if (M <= 1) return 0;
  const k = Math.sqrt((g + 1) / (g - 1));
  const s = Math.sqrt(M * M - 1);
  return k * Math.atan(s / k) - Math.atan(s);
}

/** Largest possible turning angle, ν(∞) (rad): 130.45° for γ = 1.4. */
export const nuMax = (g = GAMMA) => (Math.PI / 2) * (Math.sqrt((g + 1) / (g - 1)) - 1);

/** Invert ν(M) = nu (rad) for M ≥ 1. */
export function machFromNu(nu: number, g = GAMMA) {
  if (nu <= 0) return 1;
  return bisect((M) => prandtlMeyer(M, g) - nu, 1, 100);
}

/**
 * Turn a supersonic stream by `turn` radians (positive = into the flow, a
 * compression through a weak oblique shock; negative = away from it, an
 * isentropic Prandtl–Meyer expansion). Pressure and stagnation-pressure
 * ratios are relative to the incoming stream. null if a shock would detach.
 */
export function turnFlow(M: number, turn: number, g = GAMMA) {
  if (Math.abs(turn) < 1e-12) return { M, p: 1, p0: 1, wave: "none" as const, beta: NaN };
  if (turn > 0) {
    const beta = shockAngle(M, turn, false, g);
    if (beta === null) return null;
    const s = obliqueState(M, beta, turn, g);
    return { M: s.M2, p: s.p, p0: s.p0, wave: "shock" as const, beta };
  }
  const nu2 = prandtlMeyer(M, g) - turn;
  if (nu2 >= nuMax(g)) return { M: Infinity, p: 0, p0: 1, wave: "fan" as const, beta: NaN };
  const M2 = machFromNu(nu2, g);
  return { M: M2, p: isenP(M2, g) / isenP(M, g), p0: 1, wave: "fan" as const, beta: NaN };
}

export interface FaceState {
  /** Flow deflection relative to the upstream stream (rad); + compression. */
  turn: number;
  M: number;
  /** p/p∞ */
  p: number;
  wave: "shock" | "fan" | "none";
  beta: number;
}

/**
 * Shock–expansion theory for a symmetric diamond (double-wedge) aerofoil of
 * thickness ratio tc (0 = flat plate) at incidence α (rad) in a stream of
 * Mach M. Faces: upper front, upper rear, lower front, lower rear.
 * Coefficients are based on chord and free-stream dynamic pressure.
 */
export function diamondAerofoil(M: number, alpha: number, tc: number, g = GAMMA) {
  const eps = Math.atan(tc);
  const faces = (front: number): [FaceState, FaceState] | null => {
    const f = turnFlow(M, front, g);
    if (!f) return null;
    const r = turnFlow(f.M, -2 * eps, g);
    if (!r) return null;
    return [
      { turn: front, M: f.M, p: f.p, wave: f.wave, beta: f.beta },
      { turn: front - 2 * eps, M: r.M, p: f.p * r.p, wave: r.wave, beta: r.beta },
    ];
  };
  const upper = faces(eps - alpha);
  const lower = faces(eps + alpha);
  if (!upper || !lower) return null;
  const [uf, ur] = upper;
  const [lf, lr] = lower;
  // Pressure forces per unit span with p in units of p∞ and chord 1 (gauge pressures; a closed body feels no net force from p∞).
  const N = 0.5 * (lf.p + lr.p - uf.p - ur.p);
  const A = 0.5 * tc * (uf.p - ur.p + lf.p - lr.p);
  const q = (g / 2) * M * M; // dynamic pressure / p∞
  const cn = N / q;
  const ca = A / q;
  const cl = cn * Math.cos(alpha) - ca * Math.sin(alpha);
  const cd = cn * Math.sin(alpha) + ca * Math.cos(alpha);
  return { uf, ur, lf, lr, cl, cd, eps };
}

/** Ackeret (linearised supersonic) theory for the same diamond aerofoil. */
export function ackeret(M: number, alpha: number, tc: number) {
  const b = Math.sqrt(M * M - 1);
  return { cl: (4 * alpha) / b, cd: (4 * (alpha * alpha + tc * tc)) / b };
}

// ---------------------------------------------------------------------------
// Fanno flow (adiabatic, constant area, with friction) and Rayleigh flow
// (frictionless, constant area, with heat transfer). Ratios to the sonic (*) state.
// f is the Darcy friction factor (4 × the Fanning factor).
// ---------------------------------------------------------------------------

/** f·L_max/D: the duct length (in diameters × f) that brings Mach M to M = 1. */
export function fannoFLD(M: number, g = GAMMA) {
  const m2 = M * M;
  return (1 - m2) / (g * m2) + ((g + 1) / (2 * g)) * Math.log(((g + 1) * m2) / (2 + (g - 1) * m2));
}
export const fannoT = (M: number, g = GAMMA) => (g + 1) / (2 + (g - 1) * M * M);
export const fannoP = (M: number, g = GAMMA) => Math.sqrt(fannoT(M, g)) / M;
export const fannoV = (M: number, g = GAMMA) => M * Math.sqrt(fannoT(M, g));
/** p₀/p₀*, which equals the isentropic A/A*. */
export const fannoP0 = (M: number, g = GAMMA) => areaRatio(M, g);

/** Mach number with a given f·L_max/D on the subsonic or supersonic branch. */
export function machFromFanno(fld: number, supersonic: boolean, g = GAMMA) {
  if (fld <= 0) return 1;
  if (supersonic) {
    const lim = ((g + 1) / (2 * g)) * Math.log((g + 1) / (g - 1)) - 1 / g;
    if (fld >= lim) return Infinity;
    return bisect((M) => fannoFLD(M, g) - fld, 1, 1e3);
  }
  return bisect((M) => fannoFLD(M, g) - fld, 1e-4, 1);
}

export const rayP = (M: number, g = GAMMA) => (1 + g) / (1 + g * M * M);
export const rayT = (M: number, g = GAMMA) => M * M * rayP(M, g) ** 2;
export const rayV = (M: number, g = GAMMA) => (M * M * (1 + g)) / (1 + g * M * M);
export const rayT0 = (M: number, g = GAMMA) => (2 * (g + 1) * M * M * (1 + ((g - 1) / 2) * M * M)) / (1 + g * M * M) ** 2;
export const rayP0 = (M: number, g = GAMMA) => rayP(M, g) * ((2 + (g - 1) * M * M) / (g + 1)) ** (g / (g - 1));

/** Mach number with a given T₀/T₀* (≤ 1) on the subsonic or supersonic branch. */
export function machFromRayleighT0(r: number, supersonic: boolean, g = GAMMA) {
  if (r >= 1) return 1;
  if (supersonic) {
    const lim = (g * g - 1) / (g * g);
    if (r <= lim) return Infinity;
    return bisect((M) => rayT0(M, g) - r, 1, 1e3);
  }
  return bisect((M) => rayT0(M, g) - r, 1e-6, 1);
}

/** Entropy relative to the sonic state, (s − s*)/c_p, from T/T* and p/p*. */
export const entropyCp = (T: number, p: number, g = GAMMA) => Math.log(T) - ((g - 1) / g) * Math.log(p);

// ---------------------------------------------------------------------------
// Rocket nozzle performance (ideal, frozen, calorically perfect gas)
// ---------------------------------------------------------------------------

/** Γ(γ) = √γ (2/(γ+1))^((γ+1)/(2(γ−1))), the choked mass-flow function. */
export const vandenkerckhove = (g: number) => Math.sqrt(g) * (2 / (g + 1)) ** ((g + 1) / (2 * (g - 1)));

/** Characteristic velocity c* = √(R T_c)/Γ, m/s. T in K, molar mass in g/mol. */
export function cStar(Tc: number, molarMass: number, g: number) {
  const R = RU / (molarMass / 1000);
  return Math.sqrt(R * Tc) / vandenkerckhove(g);
}

/** Exit-to-chamber pressure ratio for expansion ratio ε = A_e/A_t (supersonic exit). */
export const exitPressureRatio = (eps: number, g: number) => isenP(machFromArea(eps, true, g), g);

/** Thrust coefficient C_F for expansion ratio ε, with ambient pressure pa/pc. */
export function thrustCoefficient(eps: number, paPc: number, g: number) {
  const pePc = exitPressureRatio(eps, g);
  const momentum = Math.sqrt(((2 * g * g) / (g - 1)) * (2 / (g + 1)) ** ((g + 1) / (g - 1)) * (1 - pePc ** ((g - 1) / g)));
  return { cf: momentum + (pePc - paPc) * eps, momentum, pePc };
}

/** Expansion ratio that expands exactly to pe/pc (the optimum when pe = pa). */
export function expansionForPressure(pePc: number, g: number) {
  const Me = Math.sqrt((2 / (g - 1)) * (pePc ** (-(g - 1) / g) - 1));
  return areaRatio(Me, g);
}

/** International Standard Atmosphere pressure (kPa) at geopotential altitude h (km), valid to 51 km. */
export function isaPressure(hKm: number) {
  const layers = [
    { h: 0, T: 288.15, p: 101.325, L: -6.5 },
    { h: 11, T: 216.65, p: 22.632, L: 0 },
    { h: 20, T: 216.65, p: 5.4748, L: 1 },
    { h: 32, T: 228.65, p: 0.86801, L: 2.8 },
    { h: 47, T: 270.65, p: 0.11091, L: 0 },
  ];
  const h = Math.min(Math.max(hKm, 0), 51);
  let k = 0;
  for (let i = 0; i < layers.length; i++) if (h >= layers[i].h) k = i;
  const b = layers[k];
  const gR = (9.80665 * 0.0289644) / 8.31447; // g₀M/R, K/m
  const dh = (h - b.h) * 1000;
  if (b.L === 0) return b.p * Math.exp((-gR * dh) / b.T);
  const L = b.L / 1000;
  return b.p * ((b.T + L * dh) / b.T) ** (-gR / L);
}

// ---------------------------------------------------------------------------
// Combustion thermochemistry: complete lean combustion of CxHy, constant cp
// ---------------------------------------------------------------------------

export interface Fuel {
  key: string;
  name: string;
  formula: string;
  C: number;
  H: number;
  /** Molar mass, g/mol. */
  M: number;
  /** Standard heat of formation of the gaseous fuel at 298 K, kJ/mol. */
  hf: number;
}

/** Gas-phase fuels with standard heats of formation (kJ/mol, 298.15 K). */
export const FUELS: Fuel[] = [
  { key: "h2", name: "Hydrogen", formula: "H₂", C: 0, H: 2, M: 2.016, hf: 0 },
  { key: "ch4", name: "Methane", formula: "CH₄", C: 1, H: 4, M: 16.043, hf: -74.87 },
  { key: "c3h8", name: "Propane", formula: "C₃H₈", C: 3, H: 8, M: 44.097, hf: -104.7 },
  { key: "c8h18", name: "n-Octane (vapour)", formula: "C₈H₁₈", C: 8, H: 18, M: 114.23, hf: -208.7 },
];

/** Heats of formation of products, kJ/mol (298.15 K). */
export const HF = { CO2: -393.51, H2Og: -241.83, H2Ol: -285.83 };
/** Latent heat of water at 298 K, kJ/mol. */
export const H_FG_WATER = 44.0;
/** Molar masses, g/mol. */
export const MW = { O2: 31.999, N2: 28.013, air: 28.965 };
/** Moles of N₂ carried per mole of O₂ in air (79/21). */
export const N2_PER_O2 = 3.76;
/**
 * Constant molar heat capacities of the products, J/(mol·K), taken at about
 * 1200 K, roughly the middle of the range a flame's products heat through.
 */
export const CP_PRODUCTS = { CO2: 56.3, H2O: 43.9, N2: 33.7, O2: 35.7 };

/** Stoichiometric O₂ per mole of fuel, a = x + y/4. */
export const o2Stoich = (f: Fuel) => f.C + f.H / 4;

/** Stoichiometric air–fuel mass ratio. */
export const afrStoich = (f: Fuel) => (o2Stoich(f) * (1 + N2_PER_O2) * MW.air) / f.M;

/** Lower heating value, kJ per mole of fuel (water as vapour). */
export const lhvMolar = (f: Fuel) => f.hf - (f.C * HF.CO2 + (f.H / 2) * HF.H2Og);

/**
 * Adiabatic flame temperature for complete combustion of a lean or
 * stoichiometric mixture (φ ≤ 1) at 298 K, with no dissociation and constant
 * product heat capacities. oxidiser "air" or "o2".
 */
export function flameTemperature(f: Fuel, phi: number, oxidiser: "air" | "o2" = "air", T0 = 298.15) {
  const a = o2Stoich(f);
  const n = {
    CO2: f.C,
    H2O: f.H / 2,
    O2: a * (1 / phi - 1),
    N2: oxidiser === "air" ? (N2_PER_O2 * a) / phi : 0,
  };
  const sumCp = n.CO2 * CP_PRODUCTS.CO2 + n.H2O * CP_PRODUCTS.H2O + n.O2 * CP_PRODUCTS.O2 + n.N2 * CP_PRODUCTS.N2;
  const lhv = lhvMolar(f) * 1000; // J/mol fuel
  return { T: T0 + lhv / sumCp, n, sumCp, lhv };
}
