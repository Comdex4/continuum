"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { fft, gaussianNoise, hann } from "./signals-dsp";

/**
 * Spectrum analyser: the averaged, windowed periodogram (Bartlett/Welch style)
 * of a synthetic hot-wire record behind a cylinder: a shedding tone, an
 * optional weak tone and white noise.
 */

const FS = 1000;
const NT = 16384;
const U = 10;
const A1 = 1;
const D = 0.023;
const SEED = 7177;
const SPECS: ParamSpec[] = [
  { key: "f1", label: "Shedding frequency f₁", min: 20, max: 400, step: 0.1, unit: "Hz" },
  { key: "sigma", label: "Noise σ", min: 0, max: 2, step: 0.01, unit: "m/s" },
  { key: "tone2", label: "Weak tone at f₁ + 12 Hz", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Off" }, { value: 1, label: "−40 dB" }, { value: 2, label: "−60 dB" }] },
  { key: "win", label: "Window", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Rectangular" }, { value: 1, label: "Hann" }] },
  { key: "K", label: "Segments averaged K", min: 1, max: 64, step: 1, options: [1, 4, 16, 64].map((v) => ({ value: v, label: `${v}` })) },
];

let noiseCache: Float64Array | null = null;
const noise = () => (noiseCache ??= gaussianNoise(NT, SEED));

/** One-sided PSD, P_k = 2|X_k|²/(f_s Σw²), averaged over K non-overlapping segments with their means removed. */
function averagedPsd(sample: (i: number) => number, K: number, hannOn: boolean) {
  const L = NT / K;
  const w = hannOn ? hann(L) : new Float64Array(L).fill(1);
  let sw2 = 0;
  for (let n = 0; n < L; n++) sw2 += w[n] * w[n];
  const acc = new Float64Array(L / 2 + 1);
  const re = new Float64Array(L);
  const im = new Float64Array(L);
  for (let s = 0; s < K; s++) {
    let mean = 0;
    for (let n = 0; n < L; n++) mean += sample(s * L + n);
    mean /= L;
    for (let n = 0; n < L; n++) {
      re[n] = (sample(s * L + n) - mean) * w[n];
      im[n] = 0;
    }
    fft(re, im);
    for (let k = 0; k <= L / 2; k++) acc[k] += re[k] * re[k] + im[k] * im[k];
  }
  const P = new Float64Array(L / 2 + 1);
  for (let k = 0; k <= L / 2; k++) P[k] = ((k === 0 || k === L / 2 ? 1 : 2) * acc[k]) / K / (FS * sw2);
  return { P, L };
}

export default function SpectrumAnalyserSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { f1: 87.3, sigma: 0.3, tone2: 0, win: 0, K: 1 });
  const { f1, sigma } = p;
  const K = Math.round(p.K);
  const hannOn = p.win === 1;
  const a2 = p.tone2 === 1 ? 0.01 : p.tone2 === 2 ? 0.001 : 0;
  const sample = useMemo(() => {
    const nz = noise();
    return (i: number) => U + A1 * Math.sin((2 * Math.PI * f1 * i) / FS) + a2 * Math.sin((2 * Math.PI * (f1 + 12) * i) / FS) + sigma * nz[i];
  }, [f1, a2, sigma]);
  const { P, L } = useMemo(() => averagedPsd(sample, K, hannOn), [sample, K, hannOn]);
  const df = FS / L;
  let kPk = 1;
  for (let k = 2; k < P.length; k++) if (P[k] > P[kPk]) kPk = k;
  const fPk = kPk * df;
  const floor = (2 * sigma * sigma) / FS;
  const dbMin = -90;
  const dbMax = 15;
  const toDb = (v: number) => Math.max(dbMin, 10 * Math.log10(Math.max(v, 1e-30)));

  return (
    <SimFrame
      title="Spectrum analyser"
      model="numerical"
      height={420}
      assumptions={[
        "Synthetic hot-wire record behind a cylinder: u(t) = U + a·sin(2πf₁t) + an optional weak tone at f₁ + 12 Hz + white Gaussian noise of standard deviation σ, with U = 10 m/s and a = 1 m/s.",
        "f_s = 1000 Hz and 16 384 samples (16.4 s). The noise comes from a fixed seed, so every setting re-analyses the same record.",
        "The record is cut into K segments of L = 16 384/K samples. Each segment has its mean removed and is windowed. Segments do not overlap (Bartlett averaging); Welch's method usually overlaps them by 50 %.",
        "One-sided PSD: P_k = 2|X_k|²/(f_s·Σw²) in (m/s)²/Hz, shown in dB re 1 (m/s)²/Hz. The area under a tone's peak is a²/2, and white noise sits at 2σ²/f_s.",
        "Real wake turbulence is not white: its broadband part falls with frequency. The Strouhal readout assumes a 23 mm cylinder.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Resolution Δf = f_s/L", value: `${sig(df, 3)} Hz` },
        { label: "Segments × length", value: `${K} × ${L} samples` },
        { label: "Highest peak", value: `${sig(fPk, 4)} Hz (± ${sig(df / 2, 2)})`, accent: true },
        { label: "Scatter of a noise bin", value: `± ${sig(100 / Math.sqrt(K), 2)} % (1/√K)` },
        { label: "Noise floor 2σ²/f_s", value: sigma > 0 ? `${sig(10 * Math.log10(floor), 3)} dB` : "no noise" },
        { label: "St = f D/U (D = 23 mm)", value: sig((fPk * D) / U, 3) },
      ]}
      draw={(ctx, w, h) => {
        // A short stretch of the record
        const top = Math.min(110, h * 0.27);
        const span = 1 + 3 * sigma + 0.2;
        const tx = axes(w, top, 0, 0.25, U - span, U + span, { l: 44, r: 16, t: 12, b: 20 });
        drawGrid(ctx, tx, { xLabel: "t (s)", yLabel: "u (m/s)" });
        ctx.save();
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 250; i++) {
          const x = tx.X(i / FS);
          const y = tx.Y(sample(i));
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // PSD, drawn as the min–max envelope of the bins in each pixel column so no peak is lost.
        const fx = axes(w, h, 0, FS / 2, dbMin, dbMax, { l: 44, r: 16, t: top + 16, b: 26 });
        drawGrid(ctx, fx, { xLabel: "f (Hz)", yLabel: "PSD (dB)" });
        const cols = Math.max(1, Math.floor(fx.width));
        ctx.save();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (P.length - 1 <= cols) {
          // Fewer bins than pixels: join the bin values.
          for (let k = 0; k < P.length; k++) {
            if (k) ctx.lineTo(fx.X(k * df), fx.Y(toDb(P[k])));
            else ctx.moveTo(fx.X(0), fx.Y(toDb(P[0])));
          }
        } else {
          for (let c = 0; c < cols; c++) {
            const k0 = Math.floor((c / cols) * (P.length - 1));
            const k1 = Math.max(k0 + 1, Math.floor(((c + 1) / cols) * (P.length - 1)));
            let lo = Infinity;
            let hi = -Infinity;
            for (let k = k0; k < k1 && k < P.length; k++) {
              const v = toDb(P[k]);
              lo = Math.min(lo, v);
              hi = Math.max(hi, v);
            }
            const x = fx.left + c + 0.5;
            if (c) ctx.lineTo(x, fx.Y(hi));
            else ctx.moveTo(x, fx.Y(hi));
            ctx.lineTo(x, fx.Y(lo));
          }
        }
        ctx.stroke();
        ctx.restore();
        if (sigma > 0 && 10 * Math.log10(floor) > dbMin) {
          ctx.save();
          ctx.strokeStyle = INK.good;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(fx.left, fx.Y(10 * Math.log10(floor)));
          ctx.lineTo(fx.left + fx.width, fx.Y(10 * Math.log10(floor)));
          ctx.stroke();
          ctx.restore();
          label(ctx, "theoretical noise floor 2σ²/f_s", fx.left + fx.width - 4, fx.Y(10 * Math.log10(floor)) - 4, INK.good, "right");
        }
        label(ctx, `peak ${sig(fPk, 4)} Hz`, fx.X(fPk) + 6, fx.Y(toDb(P[kPk])) + 4, INK.fg2);
      }}
    />
  );
}
