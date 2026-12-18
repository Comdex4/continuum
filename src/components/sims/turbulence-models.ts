/**
 * Models shared by the Turbulent Flows instruments: Pope's model energy
 * spectrum, Spalding's law of the wall, turbulent pipe-friction correlations,
 * and a synthetic Gaussian "turbulent" signal with a stated spectrum.
 */

import { fft, gaussianNoise } from "./signals-dsp";

// ---------------------------------------------------------------------------
// Pope's model spectrum (Pope, Turbulent Flows, 2000, eq. 6.246)
// ---------------------------------------------------------------------------

/** Kolmogorov constant of the three-dimensional spectrum (empirical, about 1.4–1.7). */
export const POPE_C = 1.5;
const POPE_BETA = 5.2;
const POPE_P0 = 2;

export interface PopeModel {
  /** Re_L = k^(1/2) L / ν with L = k^(3/2)/ε, so L/η = Re_L^(3/4). */
  ReL: number;
  LoverEta: number;
  cL: number;
  cEta: number;
  /** Spectrum in Kolmogorov units: Ê(x) = E(κ)/(εν⁵)^(1/4) at x = κη. */
  E: (x: number) => number;
  /** Fraction of k at wavenumbers below x = κη. */
  energyBelow: (x: number) => number;
  /** Fraction of ε at wavenumbers below x = κη. */
  dissipationBelow: (x: number) => number;
  /** The κη below which a fraction φ of k lies. */
  xForEnergy: (phi: number) => number;
}

/**
 * E(κ) = C ε^(2/3) κ^(−5/3) f_L(κL) f_η(κη), with
 * f_L = (κL/√((κL)² + c_L))^(5/3 + p₀) and f_η = exp(−β[((κη)⁴ + c_η⁴)^(1/4) − c_η]).
 * c_L and c_η are solved so that ∫E dκ = k and ∫2νκ²E dκ = ε, which in
 * Kolmogorov units read ∫Ê dx = Re_L^(1/2) and ∫2x²Ê dx = 1.
 */
export function popeModel(ReL: number, n = 480): PopeModel {
  const LoE = ReL ** 0.75;
  const a = Math.log(1e-3 / LoE);
  const b = Math.log(12);
  const x = new Float64Array(n);
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) x[i] = Math.exp(a + ((b - a) * i) / (n - 1));
  for (let i = 0; i < n; i++) w[i] = 0.5 * ((i < n - 1 ? x[i + 1] : x[i]) - (i > 0 ? x[i - 1] : x[i]));
  const fL = new Float64Array(n);
  const fe = new Float64Array(n);
  let cL = 6.78;
  let cEta = 0.4;
  const setL = () => {
    for (let i = 0; i < n; i++) {
      const kL = x[i] * LoE;
      fL[i] = POPE_C * x[i] ** (-5 / 3) * (kL / Math.sqrt(kL * kL + cL)) ** (5 / 3 + POPE_P0);
    }
  };
  const setE = () => {
    for (let i = 0; i < n; i++) fe[i] = Math.exp(-POPE_BETA * ((x[i] ** 4 + cEta ** 4) ** 0.25 - cEta));
  };
  const K = () => {
    let s = 0;
    for (let i = 0; i < n; i++) s += w[i] * fL[i] * fe[i];
    return s;
  };
  const D = () => {
    let s = 0;
    for (let i = 0; i < n; i++) s += w[i] * 2 * x[i] * x[i] * fL[i] * fe[i];
    return s;
  };
  const Kt = Math.sqrt(ReL);
  for (let it = 0; it < 8; it++) {
    setL();
    let lo = 0;
    let hi = 2;
    for (let j = 0; j < 36; j++) {
      cEta = (lo + hi) / 2;
      setE();
      if (D() > 1) hi = cEta;
      else lo = cEta;
    }
    setE();
    let l2 = Math.log(0.02);
    let h2 = Math.log(100);
    for (let j = 0; j < 36; j++) {
      cL = Math.exp((l2 + h2) / 2);
      setL();
      if (K() > Kt) l2 = Math.log(cL);
      else h2 = Math.log(cL);
    }
  }
  setL();
  setE();
  const cl = cL;
  const ce = cEta;
  const E = (xx: number) => {
    const kL = xx * LoE;
    return POPE_C * xx ** (-5 / 3) * (kL / Math.sqrt(kL * kL + cl)) ** (5 / 3 + POPE_P0) * Math.exp(-POPE_BETA * ((xx ** 4 + ce ** 4) ** 0.25 - ce));
  };
  // Cumulative integrals on the same grid.
  const cumK = new Float64Array(n);
  const cumD = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const dx = x[i] - x[i - 1];
    const e0 = fL[i - 1] * fe[i - 1];
    const e1 = fL[i] * fe[i];
    cumK[i] = cumK[i - 1] + 0.5 * (e0 + e1) * dx;
    cumD[i] = cumD[i - 1] + 0.5 * (2 * x[i - 1] * x[i - 1] * e0 + 2 * x[i] * x[i] * e1) * dx;
  }
  const totK = cumK[n - 1];
  const totD = cumD[n - 1];
  const interp = (cum: Float64Array, tot: number, xx: number) => {
    if (xx <= x[0]) return 0;
    if (xx >= x[n - 1]) return 1;
    const t = (Math.log(xx) - a) / (b - a) * (n - 1);
    const i = Math.min(n - 2, Math.floor(t));
    const f = t - i;
    return (cum[i] * (1 - f) + cum[i + 1] * f) / tot;
  };
  return {
    ReL,
    LoverEta: LoE,
    cL: cl,
    cEta: ce,
    E,
    energyBelow: (xx) => interp(cumK, totK, xx),
    dissipationBelow: (xx) => interp(cumD, totD, xx),
    xForEnergy: (phi) => {
      let lo = Math.log(x[0]);
      let hi = Math.log(x[n - 1]);
      for (let j = 0; j < 50; j++) {
        const m = (lo + hi) / 2;
        if (interp(cumK, totK, Math.exp(m)) < phi) lo = m;
        else hi = m;
      }
      return Math.exp((lo + hi) / 2);
    },
  };
}

// ---------------------------------------------------------------------------
// Law of the wall and pipe friction
// ---------------------------------------------------------------------------

/** Spalding's (1961) single formula: y⁺ = u⁺ + e^(−κB)[e^(κu⁺) − 1 − κu⁺ − (κu⁺)²/2 − (κu⁺)³/6]. */
export function spaldingYplus(up: number, kappa: number, B: number): number {
  const ku = kappa * up;
  return up + Math.exp(-kappa * B) * (Math.exp(ku) - 1 - ku - (ku * ku) / 2 - (ku * ku * ku) / 6);
}

/** u⁺ from Spalding's law at a given y⁺ (Newton's method; y⁺(u⁺) is monotonic). */
export function spaldingUplus(yp: number, kappa: number, B: number): number {
  let u = yp < 10 ? yp : Math.log(yp) / kappa + B;
  for (let i = 0; i < 40; i++) {
    const ku = kappa * u;
    const f = spaldingYplus(u, kappa, B) - yp;
    const df = 1 + kappa * Math.exp(-kappa * B) * (Math.exp(ku) - 1 - ku - (ku * ku) / 2);
    const du = f / df;
    u -= du;
    if (u < 0) u = 0;
    if (Math.abs(du) < 1e-10 * Math.max(1, u)) break;
  }
  return u;
}

/** Darcy friction factor from the log law integrated over a smooth pipe: √(8/f) = (1/κ)ln(Re√f/(2√8)) + B − 3/(2κ). */
export function frictionLogLaw(Re: number, kappa: number, B: number): number {
  let f = 0.02;
  for (let i = 0; i < 80; i++) {
    const s = (1 / kappa) * Math.log((Re * Math.sqrt(f)) / (2 * Math.sqrt(8))) + B - 1.5 / kappa;
    f = 8 / (s * s);
  }
  return f;
}

/** Colebrook–White, 1/√f = −2 log₁₀(ε/(3.7D) + 2.51/(Re√f)), by fixed-point iteration. */
export function frictionColebrook(Re: number, relRough = 0): number {
  let f = 0.02;
  for (let i = 0; i < 80; i++) {
    const s = -2 * Math.log10(relRough / 3.7 + 2.51 / (Re * Math.sqrt(f)));
    f = 1 / (s * s);
  }
  return f;
}

/** Haaland (1983), explicit: 1/√f = −1.8 log₁₀[(ε/(3.7D))^1.11 + 6.9/Re]. */
export function frictionHaaland(Re: number, relRough = 0): number {
  const s = -1.8 * Math.log10((relRough / 3.7) ** 1.11 + 6.9 / Re);
  return 1 / (s * s);
}

// ---------------------------------------------------------------------------
// Synthetic turbulent signal
// ---------------------------------------------------------------------------

/** Samples per integral time scale and total generated length (the first half is used). */
export const SYN_PER_TI = 64;
export const SYN_N = 131072;
/** Kármán shape constant: (1 + 70.8 x²)^(−5/6) integrates to 1/4, so S(0) = 4σ²T_I. */
const KARMAN_A = 70.8;
/** Dissipation cut-off of the synthetic spectrum, in units of 1/T₀. */
export const SYN_CUTOFF = 15;

function karmanShape(x: number) {
  return (1 + KARMAN_A * x * x) ** (-5 / 6) * Math.exp(-((x / SYN_CUTOFF) ** 2));
}

/** T₀ chosen so that the integral time scale of the cut-off spectrum is 1. */
const T0 = (() => {
  let s = 0;
  const dx = 0.001;
  for (let x = dx / 2; x < 200; x += dx) s += karmanShape(x) * dx;
  return 4 * s;
})();

export interface SyntheticOptions {
  /** Probe length as a fraction of the integral length scale L = U·T_I (box average of duration ℓ/U). */
  probe: number;
  /** Decimation: keep every M-th sample. */
  M: number;
  /** Ideal anti-alias filter before decimation. */
  antiAlias: boolean;
  /** RMS of added white electronic noise, in units of u′. */
  noise: number;
  seed: number;
}

export interface SyntheticSignal {
  /** Fluctuation samples (units of u′), at spacing dt (units of T_I), M-decimated. */
  x: Float64Array;
  dt: number;
  /** True one-sided spectrum of the flow (before the probe), S(f)/(u′²T_I), at f = k/(N·dt₀). */
  trueSpectrum: (f: number) => number;
  /** True autocorrelation of the flow, ρ(τ) for τ in units of T_I. */
  trueRho: (tau: number) => number;
  /** Exact integral time scale of the generated process (≈ 1). */
  TI: number;
  /** ∫₀^∞ ρⁿ dτ for n = 1…4, used for the expected scatter of moments. */
  rhoIntegrals: number[];
}

/**
 * Gaussian noise shaped in the frequency domain: X_k = H_k W_k, with |H_k|² following
 * a von Kármán spectrum (flat below 1/T_I, f^(−5/3) above) with a Gaussian dissipation
 * cut-off. The probe's box average, decimation and noise are then applied.
 */
export function syntheticSignal(o: SyntheticOptions): SyntheticSignal {
  const N = SYN_N;
  const dt0 = 1 / SYN_PER_TI;
  const df = 1 / (N * dt0);
  const g = new Float64Array(N / 2 + 1);
  let sum = 0;
  for (let k = 0; k <= N / 2; k++) {
    g[k] = karmanShape(k * df * T0);
    sum += (k === 0 || k === N / 2 ? 1 : 2) * g[k];
  }
  // |H_k|² = N g_k / Σg gives unit variance.
  const H2 = new Float64Array(N / 2 + 1);
  for (let k = 0; k <= N / 2; k++) H2[k] = (N * g[k]) / sum;
  const TI = (H2[0] * dt0) / 2;
  // True autocorrelation from |H|² (inverse transform of an even, real spectrum).
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  for (let k = 0; k < N; k++) re[k] = H2[k <= N / 2 ? k : N - k] / N;
  fft(re, im);
  const rho = re.slice(0, 16 * SYN_PER_TI);
  const rhoIntegrals = [1, 2, 3, 4].map((p) => {
    let s = 0;
    for (let m = 0; m < rho.length; m++) s += (m === 0 ? 0.5 : 1) * rho[m] ** p;
    return s * dt0;
  });
  // Shape white noise.
  const w = gaussianNoise(N, o.seed);
  const xr = new Float64Array(N);
  const xi = new Float64Array(N);
  xr.set(w);
  fft(xr, xi);
  const tauP = o.probe; // ℓ/U in units of T_I, since L = U·T_I
  const fNyq = 1 / (2 * o.M * dt0);
  for (let k = 0; k < N; k++) {
    const kk = k <= N / 2 ? k : N - k;
    const f = kk * df;
    let h = Math.sqrt(H2[kk]);
    if (tauP > 0 && f > 0) {
      const s = Math.PI * f * tauP;
      h *= Math.sin(s) / s;
    }
    if (o.antiAlias && o.M > 1 && f > fNyq) h = 0;
    xr[k] *= h;
    xi[k] *= h;
  }
  // Inverse FFT via conjugation.
  for (let k = 0; k < N; k++) xi[k] = -xi[k];
  fft(xr, xi);
  const nOut = Math.floor(N / 2 / o.M);
  const out = new Float64Array(nOut);
  const nz = o.noise > 0 ? gaussianNoise(nOut, o.seed + 101) : null;
  for (let i = 0; i < nOut; i++) out[i] = xr[i * o.M] / N + (nz ? o.noise * nz[i] : 0);
  return {
    x: out,
    dt: dt0 * o.M,
    TI,
    rhoIntegrals,
    trueSpectrum: (f) => {
      const kf = f / df;
      const k0 = Math.min(N / 2 - 1, Math.max(0, Math.floor(kf)));
      const t = Math.min(1, Math.max(0, kf - k0));
      return 2 * dt0 * (H2[k0] * (1 - t) + H2[k0 + 1] * t);
    },
    trueRho: (tau) => {
      const m = tau / dt0;
      const m0 = Math.min(rho.length - 2, Math.max(0, Math.floor(m)));
      const t = Math.min(1, Math.max(0, m - m0));
      return rho[m0] * (1 - t) + rho[m0 + 1] * t;
    },
  };
}
