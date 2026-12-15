"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Fourier partial sums of standard periodic waves on (−π, π), with their
 * line spectra. Coefficients are the exact closed forms.
 */

const WAVES = ["Square", "Sawtooth", "Triangle", "Pulse (25 % duty)"];
const SPECS: ParamSpec[] = [
  { key: "wave", label: "Wave", min: 0, max: 3, step: 1, options: WAVES.map((l, i) => ({ value: i, label: l })) },
  { key: "N", label: "Harmonics included N", min: 1, max: 60, step: 1 },
];

/** Target waveform on one period, x in (−π, π]. */
export function waveValue(wave: number, x: number): number {
  const y = ((((x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  if (wave === 0) return y > 0 ? 1 : y < 0 ? -1 : 0;
  if (wave === 1) return y / Math.PI;
  if (wave === 2) return 1 - (2 * Math.abs(y)) / Math.PI;
  return Math.abs(y) < Math.PI / 4 ? 1 : 0;
}

/** Coefficients (a0, a_k, b_k) for k = 1..N, with f ≈ a0 + Σ a_k cos kx + b_k sin kx. */
export function fourierCoeffs(wave: number, N: number) {
  const a: number[] = [];
  const b: number[] = [];
  let a0 = 0;
  for (let k = 1; k <= N; k++) {
    let ak = 0;
    let bk = 0;
    if (wave === 0) bk = k % 2 ? 4 / (Math.PI * k) : 0;
    else if (wave === 1) bk = (2 * (k % 2 ? 1 : -1)) / (Math.PI * k);
    else if (wave === 2) ak = k % 2 ? 8 / (Math.PI * Math.PI * k * k) : 0;
    else ak = (2 * Math.sin((k * Math.PI) / 4)) / (Math.PI * k);
    a.push(ak);
    b.push(bk);
  }
  if (wave === 3) a0 = 0.25;
  return { a0, a, b };
}

export function partialSum(c: ReturnType<typeof fourierCoeffs>, x: number): number {
  let s = c.a0;
  for (let k = 1; k <= c.a.length; k++) s += c.a[k - 1] * Math.cos(k * x) + c.b[k - 1] * Math.sin(k * x);
  return s;
}

export default function FourierSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { wave: 0, N: 5 });
  const wave = Math.round(p.wave);
  const N = Math.round(p.N);
  const c = fourierCoeffs(wave, N);
  let maxV = -Infinity;
  let err2 = 0;
  const M = 2000;
  for (let i = 0; i < M; i++) {
    const x = -Math.PI + ((i + 0.5) * 2 * Math.PI) / M;
    const s = partialSum(c, x);
    maxV = Math.max(maxV, s);
    err2 += (s - waveValue(wave, x)) ** 2;
  }
  const rms = Math.sqrt(err2 / M);
  const mags = c.a.map((ak, i) => Math.hypot(ak, c.b[i]));
  const jumpy = wave === 0 || wave === 1 || wave === 3;

  return (
    <SimFrame
      title="Fourier series"
      model="exact"
      height={380}
      assumptions={[
        "Period 2π. Square: ±1; sawtooth: x/π; triangle: 1 − 2|x|/π; pulse: 1 for |x| < π/4, else 0.",
        "Coefficients use their closed forms; the partial sum includes harmonics k = 1…N (plus the mean).",
        "RMS error and peak are computed on 2000 points over one period.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "RMS error", value: sig(rms, 3), accent: true },
        { label: "Peak of partial sum", value: sig(maxV, 4) },
        { label: "Coefficients decay like", value: wave === 2 ? "1/k² (continuous wave)" : "1/k (wave has jumps)" },
        { label: "Gibbs overshoot", value: jumpy ? "≈ 9 % of the jump, never vanishes" : "none (no jumps)" },
      ]}
      draw={(ctx, w, h) => {
        const specH = Math.min(110, h * 0.3);
        const ax = axes(w, h - specH, -2 * Math.PI, 2 * Math.PI, -1.4, 1.4, { l: 44, r: 16, t: 14, b: 26 });
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "f(x)" });
        plotFn(ctx, ax, (x) => waveValue(wave, x), INK.fg3, 1.2);
        plotFn(ctx, ax, (x) => partialSum(c, x), INK.accent, 1.6);
        label(ctx, "target", ax.left + ax.width - 4, ax.top + 28, INK.fg3, "right");
        label(ctx, `sum of ${N} harmonic${N === 1 ? "" : "s"}`, ax.left + ax.width - 4, ax.top + 42, INK.accent, "right");
        // Spectrum
        const top = h - specH + 14;
        const base = h - 18;
        const peak = Math.max(...mags, 1e-9);
        const bw = Math.min(14, (w - 60) / 60);
        label(ctx, "amplitude of harmonic k", 44, top - 2, INK.fg3);
        mags.forEach((m, i) => {
          const x = 52 + i * (bw + 1);
          const hh = ((base - top - 8) * m) / peak;
          ctx.fillStyle = INK.cool;
          ctx.fillRect(x, base - hh, bw, hh);
        });
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(48, base);
        ctx.lineTo(w - 16, base);
        ctx.stroke();
      }}
    />
  );
}
