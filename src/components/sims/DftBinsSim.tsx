"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * DFT bins and leakage: an N-sample record of one tone, the N-point DFT as
 * stems, and a zero-padded transform that traces the spectrum between bins.
 */

const FS = 1000;
const PHASE = 0.4;
const SPECS: ParamSpec[] = [
  { key: "N", label: "Record length N", min: 16, max: 64, step: 16, options: [16, 32, 64].map((v) => ({ value: v, label: `${v}` })) },
  { key: "cycles", label: "Tone (cycles in the record)", min: 1, max: 12, step: 0.1, format: (v) => `${v.toFixed(1)} cycles` },
  { key: "win", label: "Window", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Rectangular" }, { value: 1, label: "Hann" }] },
  { key: "pad", label: "Zero padding", min: 1, max: 16, step: 1, options: [1, 4, 16].map((v) => ({ value: v, label: `${v}×` })) },
  { key: "db", label: "Scale", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Linear" }, { value: 1, label: "dB" }] },
];

function dftMag(x: Float64Array, len: number, k: number): number {
  let re = 0;
  let im = 0;
  for (let n = 0; n < x.length; n++) {
    const a = (-2 * Math.PI * k * n) / len;
    re += x[n] * Math.cos(a);
    im += x[n] * Math.sin(a);
  }
  return Math.hypot(re, im);
}

export default function DftBinsSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { N: 32, cycles: 5, win: 0, pad: 1, db: 0 });
  const N = Math.round(p.N);
  const c = p.cycles;
  const hannOn = p.win === 1;
  const pad = Math.round(p.pad);
  const dB = p.db === 1;

  const r = useMemo(() => {
    const w = new Float64Array(N);
    const xw = new Float64Array(N);
    let sw = 0;
    for (let n = 0; n < N; n++) {
      w[n] = hannOn ? 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / N) : 1;
      xw[n] = w[n] * Math.cos((2 * Math.PI * c * n) / N + PHASE);
      sw += w[n];
    }
    // Amplitude scaling: an on-bin tone of amplitude 1 reads 1 (DC and N/2 are not doubled).
    const scale = (k: number, len: number) => (k === 0 || 2 * k === len ? 1 : 2) / sw;
    const bins = Array.from({ length: N / 2 + 1 }, (_, k) => dftMag(xw, N, k) * scale(k, N));
    const P = N * pad;
    const fine = Array.from({ length: P / 2 + 1 }, (_, k) => dftMag(xw, P, k) * scale(k, P));
    // Energy over all N bins, and the share within one bin of the tone or its mirror image.
    let total = 0;
    let near = 0;
    for (let k = 0; k < N; k++) {
      const e = dftMag(xw, N, k) ** 2;
      total += e;
      const d = Math.min(...[c, N - c, c - N, c + N].map((m) => Math.abs(k - m)));
      if (d <= 1 + 1e-9) near += e;
    }
    return { w, xw, bins, fine, leak: total > 0 ? 1 - near / total : 0 };
  }, [N, c, hannOn, pad]);

  const peak = Math.max(...r.bins);
  const aliased = c > N / 2;
  const toY = (a: number) => (dB ? 20 * Math.log10(Math.max(a, 1e-6)) : a);

  return (
    <SimFrame
      title="DFT bins and leakage"
      model="exact"
      height={400}
      assumptions={[
        `One tone x_n = cos(2πcn/N + ${PHASE}) sampled at f_s = ${FS} Hz, so bin k is at k·f_s/N Hz.`,
        "Each bin is computed directly from X_k = Σ w_n x_n e^(−i2πkn/N), with w the window.",
        "Amplitudes are scaled by 2/Σw_n, so a tone of amplitude 1 that sits exactly on a bin reads 1.",
        "Zero padding appends zeros to the windowed record: the longer transform samples the same underlying spectrum more finely.",
        "Leakage is the share of the record's energy (all N bins) more than one bin away from the tone and its mirror at N − c.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Bin spacing Δf = f_s/N", value: `${sig(FS / N, 4)} Hz` },
        { label: "Tone", value: `${c.toFixed(1)} bins = ${sig((c * FS) / N, 4)} Hz${aliased ? ": above N/2, so it aliases" : Math.abs(c - Math.round(c)) < 1e-6 ? " (on a bin)" : " (between bins)"}` },
        { label: "Highest bin reads", value: `${sig(peak, 3)} (${sig(20 * Math.log10(peak), 3)} dB)`, accent: true },
        { label: "Energy > 1 bin from the tone", value: `${sig(100 * r.leak, 2)} %` },
        { label: "Multiplications: N² vs N log₂N", value: `${N * N} vs ${N * Math.log2(N)}` },
      ]}
      draw={(ctx, w, h) => {
        const half = h * 0.42;
        // Time record and its periodic repetition, as the DFT implicitly assumes.
        const tx = axes(w, half, -0.5, 2 * N - 0.5, -1.2, 1.2, { l: 44, r: 16, t: 14, b: 24 });
        drawGrid(ctx, tx, { xLabel: "sample n", yLabel: "w·x" });
        ctx.save();
        for (let n = 0; n < 2 * N; n++) {
          const v = r.xw[n % N];
          ctx.globalAlpha = n < N ? 1 : 0.35;
          ctx.strokeStyle = INK.cool;
          ctx.beginPath();
          ctx.moveTo(tx.X(n), tx.Y(0));
          ctx.lineTo(tx.X(n), tx.Y(v));
          ctx.stroke();
          ctx.fillStyle = INK.cool;
          ctx.beginPath();
          ctx.arc(tx.X(n), tx.Y(v), 2.2, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.restore();
        if (hannOn) {
          ctx.save();
          ctx.strokeStyle = INK.fg3;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          for (let n = 0; n < N; n++) {
            if (n) ctx.lineTo(tx.X(n), tx.Y(r.w[n]));
            else ctx.moveTo(tx.X(n), tx.Y(r.w[n]));
          }
          ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(tx.X(N - 0.5), tx.top);
        ctx.lineTo(tx.X(N - 0.5), tx.top + tx.height);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "record", tx.X(N / 2), tx.top + 10, INK.fg2, "center");
        label(ctx, "the DFT treats it as repeating", tx.X(1.5 * N), tx.top + 10, INK.fg3, "center");

        // Spectrum
        const y0 = dB ? -80 : 0;
        const y1 = dB ? 6 : 1.15;
        const fx = axes(w, h, -0.5, N / 2 + 0.5, y0, y1, { l: 44, r: 16, t: half + 18, b: 26 });
        drawGrid(ctx, fx, { xLabel: "bin k", yLabel: dB ? "amplitude (dB)" : "amplitude" });
        ctx.save();
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1;
        ctx.beginPath();
        r.fine.forEach((a, k) => {
          const x = fx.X(k / pad);
          const y = fx.Y(Math.max(y0, toY(a)));
          if (k) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
        ctx.stroke();
        ctx.restore();
        r.bins.forEach((a, k) => {
          const y = fx.Y(Math.max(y0, toY(a)));
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx.X(k), fx.Y(y0));
          ctx.lineTo(fx.X(k), y);
          ctx.stroke();
          ctx.fillStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(fx.X(k), y, 2.6, 0, 2 * Math.PI);
          ctx.fill();
        });
        const shown = aliased ? N - c : c;
        ctx.strokeStyle = INK.good;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(fx.X(shown), fx.top);
        ctx.lineTo(fx.X(shown), fx.top + fx.height);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, aliased ? "tone's alias" : "true tone", fx.X(shown) + 4, fx.top + 12, INK.good);
        label(ctx, `N-point bins (stems); ${pad > 1 ? `${N * pad}-point zero-padded transform` : "line joins the bins"}`, fx.left + fx.width - 4, fx.top + 26, INK.fg3, "right");
      }}
    />
  );
}
