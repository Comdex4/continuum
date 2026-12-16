/**
 * Small signal-processing helpers shared by the Signals & Spectral Analysis
 * instruments: a radix-2 FFT, a seeded Gaussian noise generator, the Hann
 * window and the analogue Butterworth response used as an anti-alias filter.
 */

/**
 * In-place iterative radix-2 FFT, X_k = Σ x_n e^(−i2πkn/N).
 * The length must be a power of two.
 */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  if (n & (n - 1)) throw new Error("FFT length must be a power of two");
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  // Twiddle factors computed directly (not by recurrence) to keep round-off near machine precision.
  const cos = new Float64Array(n / 2);
  const sin = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k++) {
    cos[k] = Math.cos((2 * Math.PI * k) / n);
    sin[k] = -Math.sin((2 * Math.PI * k) / n);
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const step = n / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < half; k++) {
        const wr = cos[k * step];
        const wi = sin[k * step];
        const a = i + k;
        const b = a + half;
        const tr = re[b] * wr - im[b] * wi;
        const ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
}

/** Seeded uniform generator on [0, 1) (mulberry32), so instruments are reproducible. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n samples of zero-mean, unit-variance white Gaussian noise (Box–Muller), from a fixed seed. */
export function gaussianNoise(n: number, seed: number): Float64Array {
  const rand = seeded(seed);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 2) {
    let u = rand();
    while (u <= 1e-300) u = rand();
    const v = rand();
    const r = Math.sqrt(-2 * Math.log(u));
    out[i] = r * Math.cos(2 * Math.PI * v);
    if (i + 1 < n) out[i + 1] = r * Math.sin(2 * Math.PI * v);
  }
  return out;
}

/** Periodic Hann window w_n = ½ − ½cos(2πn/N): coherent gain ½, noise bandwidth 1.5 bins. */
export function hann(n: number): Float64Array {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  return w;
}

/**
 * Analogue 4-pole Butterworth low-pass at frequency ratio u = f/fc:
 * H(s) = 1/[(s² + 2sin(π/8)s + 1)(s² + 2sin(3π/8)s + 1)] with s = iu.
 * Returns the gain |H| and the phase (radians, negative = lag).
 */
export function butterworth4(u: number): { gain: number; phase: number } {
  const a = 2 * Math.sin(Math.PI / 8);
  const b = 2 * Math.sin((3 * Math.PI) / 8);
  const re = 1 - u * u;
  const gain = 1 / Math.sqrt((re * re + (a * u) ** 2) * (re * re + (b * u) ** 2));
  const phase = -(Math.atan2(a * u, re) + Math.atan2(b * u, re));
  return { gain, phase };
}

/** The frequency a tone at f appears at after sampling at fs, and the multiple k of fs it is folded by. */
export function aliasOf(f: number, fs: number): { fa: number; k: number; signed: number } {
  const k = Math.round(f / fs);
  const signed = f - k * fs;
  return { fa: Math.abs(signed), k, signed };
}
