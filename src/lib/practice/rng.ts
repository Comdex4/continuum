import type { Rng } from "@/content/types";

/**
 * Small deterministic PRNG (mulberry32). Problems are generated from
 * (templateId, seed), so the server can regenerate any problem a learner saw
 * and verify the answer without trusting the client.
 */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(min, max) {
      return Math.floor(next() * (max - min + 1)) + min;
    },
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    nice(min, max, sig = 2) {
      const v = min + next() * (max - min);
      return roundSig(v, sig);
    },
  };
}

export function roundSig(v: number, sig: number): number {
  if (v === 0 || !Number.isFinite(v)) return v;
  const d = Math.ceil(Math.log10(Math.abs(v)));
  const p = sig - d;
  const m = Math.pow(10, p);
  return Math.round(v * m) / m;
}

/** Format a number for display in problems and feedback. */
export function fmt(v: number, sig = 3): string {
  if (!Number.isFinite(v)) return String(v);
  const r = roundSig(v, sig);
  const abs = Math.abs(r);
  if (abs !== 0 && (abs >= 1e6 || abs < 1e-3)) {
    const [m, e] = r.toExponential(sig - 1).split("e");
    return `${m} \\times 10^{${Number(e)}}`;
  }
  // Avoid trailing float noise, and use thin spaces for thousands.
  const s = Number(r.toPrecision(sig)).toString();
  const [int, dec] = s.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
  return dec ? `${grouped}.${dec}` : grouped;
}

/** Plain-text number formatting (no LaTeX), for inputs and logs. */
export function fmtPlain(v: number, sig = 3): string {
  return Number(roundSig(v, sig).toPrecision(sig)).toString();
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}
