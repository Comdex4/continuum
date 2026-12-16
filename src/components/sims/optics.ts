/**
 * Pure models shared by the optics and modern-physics lessons and
 * instruments (Batch U): physical constants, ray optics, slit and grating
 * intensity, special relativity, photons, the particle in a box and the
 * hydrogen atom. No UI.
 *
 * Constants: c, h and e are exact in the 2019 SI; the rest are CODATA 2022
 * recommended values.
 */

export const C_LIGHT = 2.99792458e8; // m/s
export const H_PLANCK = 6.62607015e-34; // J·s
export const HBAR = H_PLANCK / (2 * Math.PI);
export const E_CHARGE = 1.602176634e-19; // C
export const M_ELECTRON = 9.1093837139e-31; // kg
export const M_PROTON = 1.67262192595e-27; // kg
export const M_NEUTRON = 1.67492750056e-27; // kg
export const M_MUON = 1.883531627e-28; // kg
/** Mean lifetime of a muon at rest (Particle Data Group), s. */
export const MUON_LIFETIME = 2.1969811e-6;
/** Rydberg energy R∞hc in eV (infinitely heavy nucleus). */
export const RYDBERG_EV = 13.605693122990;
/** hc in eV·nm (1239.84…). */
export const HC_EV_NM = ((H_PLANCK * C_LIGHT) / E_CHARGE) * 1e9;

/** Rest energy mc² in MeV. */
export function restEnergyMeV(m: number): number {
  return (m * C_LIGHT * C_LIGHT) / E_CHARGE / 1e6;
}

// ---------------------------------------------------------------------------
// Geometric optics
// ---------------------------------------------------------------------------

const RAD = Math.PI / 180;

/** Refraction angle (degrees from the normal) by Snell's law, or NaN past the critical angle. */
export function snellDeg(n1: number, n2: number, theta1Deg: number): number {
  const s = (n1 / n2) * Math.sin(theta1Deg * RAD);
  return Math.abs(s) > 1 ? NaN : Math.asin(s) / RAD;
}

/** Critical angle (degrees) for light going from n1 into a less dense n2. */
export function criticalDeg(n1: number, n2: number): number {
  return n2 >= n1 ? NaN : Math.asin(n2 / n1) / RAD;
}

/**
 * Thin lens, real-is-positive convention: 1/d_o + 1/d_i = 1/f, f > 0 for a
 * converging lens, d_i > 0 for a real image on the far side, m = −d_i/d_o.
 * An object at the focal point gives d_i = ±Infinity.
 */
export function thinLens(f: number, dO: number): { dI: number; m: number } {
  const inv = 1 / f - 1 / dO;
  const dI = inv === 0 ? Infinity : 1 / inv;
  return { dI, m: Number.isFinite(dI) ? -dI / dO : Infinity };
}

// ---------------------------------------------------------------------------
// Wave optics
// ---------------------------------------------------------------------------

/** sinc u = sin(πu)/(πu). */
export function sincPi(u: number): number {
  return Math.abs(u) < 1e-9 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u);
}

/**
 * Fraunhofer intensity, normalised to 1 on axis, of N slits of width a and
 * centre spacing d lit by wavelength λ (all in the same length unit):
 * I = sinc²(a sinθ/λ) · [sin(Nφ/2) / (N sin(φ/2))]², with φ = 2πd sinθ/λ.
 */
export function slitIntensity(sinTheta: number, lambda: number, d: number, a: number, N: number): number {
  const env = sincPi((a * sinTheta) / lambda) ** 2;
  if (N <= 1) return env;
  const half = (Math.PI * d * sinTheta) / lambda;
  const s = Math.sin(half);
  const arr = Math.abs(s) < 1e-9 ? 1 : Math.sin(N * half) / (N * s);
  return env * arr * arr;
}

/** Number of interference maxima strictly inside the central diffraction envelope (|m| < d/a). */
export function fringesInEnvelope(d: number, a: number): number {
  return 2 * Math.ceil(d / a - 1e-9) - 1;
}

// ---------------------------------------------------------------------------
// Special relativity
// ---------------------------------------------------------------------------

export function lorentzGamma(beta: number): number {
  return 1 / Math.sqrt(1 - beta * beta);
}

/** Speed (as a fraction of c) of a particle of rest energy mc² with kinetic energy K (same units). */
export function betaFromKinetic(K: number, mc2: number): number {
  const g = 1 + K / mc2;
  return Math.sqrt(1 - 1 / (g * g));
}

/** Momentum × c of a particle of rest energy mc² with kinetic energy K (same units). */
export function pcFromKinetic(K: number, mc2: number): number {
  return Math.sqrt(K * K + 2 * K * mc2);
}

// ---------------------------------------------------------------------------
// Quantum foundations and bound states
// ---------------------------------------------------------------------------

/** Photon energy in eV for a vacuum wavelength in nm. */
export function photonEV(nm: number): number {
  return HC_EV_NM / nm;
}

/** de Broglie wavelength (m) of a particle of mass m (kg) with kinetic energy K (eV), relativistically correct. */
export function deBroglie(m: number, KeV: number): number {
  const mc2 = (m * C_LIGHT * C_LIGHT) / E_CHARGE;
  const pc = pcFromKinetic(KeV, mc2) * E_CHARGE; // J
  return (H_PLANCK * C_LIGHT) / pc;
}

/** Energy (eV) of level n of an infinite square well of width L (m) for mass m (kg): n²h²/(8mL²). */
export function boxLevelEV(n: number, L: number, m: number): number {
  return (n * n * H_PLANCK * H_PLANCK) / (8 * m * L * L) / E_CHARGE;
}

/** Probability of finding the particle in level n of a well [0, L] between a and b (fractions of L). */
export function boxProbability(n: number, a: number, b: number): number {
  const k = 2 * n * Math.PI;
  return b - a - (Math.sin(k * b) - Math.sin(k * a)) / k;
}

/** Hydrogen's Rydberg energy with the reduced-mass correction (≈ 13.598 eV). */
export const HYDROGEN_RYDBERG_EV = RYDBERG_EV / (1 + M_ELECTRON / M_PROTON);

/** Bohr-model energy (eV) of hydrogen level n, with the reduced-mass correction. */
export function hydrogenLevelEV(n: number): number {
  return -HYDROGEN_RYDBERG_EV / (n * n);
}

/** Vacuum wavelength (nm) of the hydrogen line from level nUpper down to nLower. */
export function hydrogenLineNm(nUpper: number, nLower: number): number {
  return HC_EV_NM / (hydrogenLevelEV(nUpper) - hydrogenLevelEV(nLower));
}

export const SERIES_NAMES: Record<number, string> = { 1: "Lyman", 2: "Balmer", 3: "Paschen", 4: "Brackett", 5: "Pfund" };

// ---------------------------------------------------------------------------
// Colour
// ---------------------------------------------------------------------------

/** Where a vacuum wavelength falls in the spectrum, for labels. */
export function band(nm: number): string {
  if (nm < 10) return "X-ray";
  if (nm < 380) return "ultraviolet";
  if (nm <= 750) return "visible";
  if (nm <= 1e6) return "infrared";
  return "microwave";
}

/**
 * Approximate display colour of monochromatic light (after Bruton's
 * piecewise-linear fit), dimmed toward the edges of vision. Wavelengths
 * outside 380–750 nm get a muted stand-in colour, since they are invisible.
 */
export function spectralRgb(nm: number): [number, number, number] {
  if (nm < 380) return [150, 120, 220];
  if (nm > 750) return [150, 70, 60];
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) {
    r = (440 - nm) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = (510 - nm) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = (645 - nm) / 65;
  } else {
    r = 1;
  }
  const edge = nm < 420 ? 0.35 + (0.65 * (nm - 380)) / 40 : nm > 700 ? 0.35 + (0.65 * (750 - nm)) / 50 : 1;
  const k = (v: number) => Math.round(255 * Math.pow(Math.max(0, v) * edge, 0.8));
  return [k(r), k(g), k(b)];
}

export function spectralCss(nm: number, alpha = 1): string {
  const [r, g, b] = spectralRgb(nm);
  return `rgba(${r},${g},${b},${alpha})`;
}
