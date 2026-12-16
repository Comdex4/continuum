"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { gaussianNoise } from "./signals-dsp";

/**
 * Digital filter explorer: the exact frequency response of a moving average,
 * a first-order low-pass (exponential smoothing) and its complementary
 * high-pass, and their output for a test signal.
 */

const FS = 100;
const WARMUP = 2;
const NOISE_SD = 0.3;
const TYPES = ["Moving average", "Low-pass (1st order)", "High-pass (1st order)"];
const INPUTS = ["Sine", "Sine + noise", "Step"];
const SPECS: ParamSpec[] = [
  { key: "type", label: "Filter", min: 0, max: 2, step: 1, options: TYPES.map((l, i) => ({ value: i, label: l })) },
  { key: "M", label: "Moving-average length M", min: 2, max: 40, step: 1, format: (v) => `${v} samples` },
  { key: "fc", label: "Cutoff f_c (low/high-pass)", min: 0.5, max: 20, step: 0.1, unit: "Hz" },
  { key: "f0", label: "Test frequency f₀", min: 0.5, max: 45, step: 0.5, unit: "Hz" },
  { key: "input", label: "Input", min: 0, max: 2, step: 1, options: INPUTS.map((l, i) => ({ value: i, label: l })) },
];

/** H(f) as [re, im] for the chosen filter, from its difference equation. */
function response(type: number, M: number, alpha: number, f: number): [number, number] {
  const w = (2 * Math.PI * f) / FS;
  if (type === 0) {
    let re = 0;
    let im = 0;
    for (let k = 0; k < M; k++) {
      re += Math.cos(w * k);
      im -= Math.sin(w * k);
    }
    return [re / M, im / M];
  }
  // Low-pass α/(1 − (1 − α)e^(−iω)); high-pass = 1 − low-pass.
  const b = 1 - alpha;
  const dr = 1 - b * Math.cos(w);
  const di = b * Math.sin(w);
  const den = dr * dr + di * di;
  const lp: [number, number] = [(alpha * dr) / den, (-alpha * di) / den];
  return type === 1 ? lp : [1 - lp[0], -lp[1]];
}

/** Smoothing factor of the first-order low-pass with cutoff fc. */
function alphaOf(fc: number): number {
  return 1 - Math.exp((-2 * Math.PI * fc) / FS);
}

/** Seconds of output shown: a few cycles of the input, or 2 s for the step. */
function spanOf(input: number, f0: number): number {
  return input === 2 ? 2 : Math.max(1, Math.min(6, 4 / f0));
}

/** First frequency where the gain crosses 1/√2 (rising for the high-pass), by a fine scan. */
function minus3dB(type: number, M: number, alpha: number): number {
  const g = (f: number) => Math.hypot(...response(type, M, alpha, f));
  for (let f = 0.005; f <= FS / 2; f += 0.005) {
    if (type === 2 ? g(f) >= Math.SQRT1_2 : g(f) < Math.SQRT1_2) return f;
  }
  return NaN;
}

/** Input and output after a warm-up, so the filter has settled. */
function simulate(type: number, M: number, alpha: number, f0: number, input: number, span: number) {
  const n0 = WARMUP * FS;
  const n = n0 + Math.round(span * FS) + 1;
  const nz = gaussianNoise(n, 4242);
  const x = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = (i - n0) / FS;
    x[i] = input === 2 ? (t >= 0.1 ? 1 : 0) : Math.sin(2 * Math.PI * f0 * t) + (input === 1 ? NOISE_SD * nz[i] : 0);
  }
  const y = new Float64Array(n);
  let state = 0;
  for (let i = 0; i < n; i++) {
    if (type === 0) {
      let s = 0;
      for (let k = 0; k < M; k++) s += i - k >= 0 ? x[i - k] : 0;
      y[i] = s / M;
    } else {
      state += alpha * (x[i] - state);
      y[i] = type === 1 ? state : x[i] - state;
    }
  }
  return { x: x.subarray(n0), y: y.subarray(n0) };
}

export default function DigitalFilterSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { type: 0, M: 5, fc: 2, f0: 20, input: 0 });
  const type = Math.round(p.type);
  const M = Math.round(p.M);
  const { fc, f0 } = p;
  const input = Math.round(p.input);
  const alpha = alphaOf(fc);
  const [hr, hi] = response(type, M, alpha, f0);
  const gain = Math.hypot(hr, hi);
  const phase = Math.atan2(hi, hr);
  const span = spanOf(input, f0);

  // −3 dB point by a fine scan of the exact response.
  const f3 = useMemo(() => minus3dB(Math.round(p.type), Math.round(p.M), alphaOf(p.fc)), [p.type, p.M, p.fc]);

  const trace = useMemo(
    () => simulate(Math.round(p.type), Math.round(p.M), alphaOf(p.fc), p.f0, Math.round(p.input), spanOf(Math.round(p.input), p.f0)),
    [p.type, p.M, p.fc, p.f0, p.input],
  );

  const shiftMs = type === 0 ? ((M - 1) / 2 / FS) * 1000 : (-phase / (2 * Math.PI * f0)) * 1000;
  const shiftText =
    type === 0
      ? `lag ${sig((M - 1) / 2, 3)} samples = ${sig(shiftMs, 3)} ms at every f`
      : shiftMs >= 0
        ? `lag ${sig(shiftMs, 3)} ms`
        : `lead ${sig(-shiftMs, 3)} ms`;

  return (
    <SimFrame
      title="Digital filter explorer"
      model="exact"
      height={420}
      assumptions={[
        "f_s = 100 Hz. Each frequency response is exact for its difference equation: H(f) = Σ h[n] e^(−i2πfn/f_s).",
        "Moving average: y[n] = (x[n] + x[n−1] + … + x[n−M+1])/M. It is causal and delays every frequency by (M − 1)/2 samples.",
        "Low-pass (exponential smoothing): y[n] = y[n−1] + α(x[n] − y[n−1]) with α = 1 − e^(−2πf_c/f_s), which gives the same time constant as an RC filter, τ = 1/(2πf_c).",
        "High-pass: x[n] minus the low-pass output, the complementary filter. It removes the mean and slow drift.",
        "Time traces start from rest 2 s before the window shown, so start-up transients have died away (the step starts at t = 0.1 s). Noise: white Gaussian, σ = 0.3, fixed seed.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Gain at f₀", value: gain < 1e-9 ? "0 (an exact null)" : `${sig(gain, 3)} (${sig(20 * Math.log10(gain), 3)} dB)`, accent: true },
        { label: "Phase at f₀", value: `${sig((phase * 180) / Math.PI, 3)}°` },
        { label: "Time shift at f₀", value: shiftText },
        { label: "−3 dB frequency", value: Number.isFinite(f3) ? `${sig(f3, 3)} Hz` : "none below f_s/2" },
        { label: "Coefficient", value: type === 0 ? `1/M = ${sig(1 / M, 3)}` : `α = ${sig(alpha, 4)}` },
      ]}
      draw={(ctx, w, h) => {
        const split = h * 0.45;
        const gx = axes(w, split, 0, FS / 2, 0, 1.15, { l: 44, r: 16, t: 14, b: 24 });
        drawGrid(ctx, gx, { xLabel: "f (Hz)", yLabel: "|H(f)|" });
        ctx.save();
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(gx.left, gx.Y(Math.SQRT1_2));
        ctx.lineTo(gx.left + gx.width, gx.Y(Math.SQRT1_2));
        ctx.stroke();
        ctx.restore();
        label(ctx, "−3 dB", gx.left + 4, gx.Y(Math.SQRT1_2) - 4, INK.fg3);
        plotFn(ctx, gx, (f) => Math.hypot(...response(type, M, alpha, f)), INK.accent, 1.8);
        ctx.fillStyle = INK.cool;
        ctx.beginPath();
        ctx.arc(gx.X(f0), gx.Y(gain), 4, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, `f₀ = ${sig(f0, 3)} Hz`, gx.X(f0) + 6, gx.Y(gain) - 6, INK.cool);

        const lo = input === 2 ? -0.3 : input === 1 ? -2.2 : -1.4;
        const hiY = input === 2 ? 1.3 : input === 1 ? 2.2 : 1.4;
        const tx = axes(w, h, 0, span, lo, hiY, { l: 44, r: 16, t: split + 16, b: 26 });
        drawGrid(ctx, tx, { xLabel: "t (s)", yLabel: "x, y" });
        const line = (v: Float64Array, color: string, lw: number) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.beginPath();
          for (let i = 0; i < v.length; i++) {
            const X = tx.X(i / FS);
            const Y = tx.Y(Math.max(lo, Math.min(hiY, v[i])));
            if (i) ctx.lineTo(X, Y);
            else ctx.moveTo(X, Y);
          }
          ctx.stroke();
          ctx.restore();
        };
        line(trace.x, INK.fg3, 1);
        line(trace.y, INK.accent, 1.8);
        label(ctx, "input x", tx.left + tx.width - 4, tx.top + 12, INK.fg3, "right");
        label(ctx, "output y", tx.left + tx.width - 4, tx.top + 26, INK.accent, "right");
      }}
    />
  );
}
