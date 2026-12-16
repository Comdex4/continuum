"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { aliasOf, butterworth4 } from "./signals-dsp";

/**
 * Aliasing scope: a pure tone, its samples, and the slower sinusoid that the
 * samples actually describe. Below: the folding diagram of apparent against
 * true frequency.
 */

const SPECS: ParamSpec[] = [
  { key: "f", label: "Signal frequency f", min: 0, max: 100, step: 0.5, unit: "Hz" },
  { key: "fs", label: "Sampling rate f_s", min: 5, max: 100, step: 1, unit: "Hz" },
  { key: "aa", label: "Anti-alias filter", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Off" }, { value: 1, label: "4-pole at 0.4 f_s" }] },
  { key: "bits", label: "Converter", min: 0, max: 8, step: 1, options: [{ value: 0, label: "Ideal" }, { value: 8, label: "8-bit" }, { value: 4, label: "4-bit" }, { value: 3, label: "3-bit" }] },
];

const AMP = 0.9;
const PHASE = 0.3;
/** Sample intervals shown on the time axis. */
const SHOWN = 20;

function quantise(v: number, bits: number): number {
  if (!bits) return v;
  const step = 2 / 2 ** bits;
  const level = Math.min(2 ** bits - 1, Math.max(0, Math.floor((v + 1) / step)));
  return -1 + (level + 0.5) * step;
}

export default function AliasingScopeSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { f: 46, fs: 50, aa: 0, bits: 0 });
  const f = p.f;
  const fs = Math.max(1, p.fs);
  const bits = Math.round(p.bits);
  const filtered = p.aa === 1;
  const fc = 0.4 * fs;
  const H = filtered ? butterworth4(f / fc) : { gain: 1, phase: 0 };
  const A = AMP * H.gain;
  const ph = PHASE + H.phase;
  const { fa, k, signed } = aliasOf(f, fs);
  const aliased = f > fs / 2;
  const atNyquist = Math.abs(fa - fs / 2) < 1e-9;
  const T = SHOWN / fs;
  const input = (t: number) => AMP * Math.cos(2 * Math.PI * f * t + PHASE);
  const atConverter = (t: number) => A * Math.cos(2 * Math.PI * f * t + ph);
  const reconstructed = (t: number) => A * Math.cos(2 * Math.PI * signed * t + ph);
  const step = bits ? 2 / 2 ** bits : 0;

  return (
    <SimFrame
      title="Aliasing scope"
      model="exact"
      height={400}
      assumptions={[
        "Input: x(t) = 0.9 cos(2πft + 0.3), a pure tone in arbitrary units; the converter's full scale is ±1.",
        "Samples are taken instantaneously at t = n/f_s, with no timing jitter.",
        "The reconstruction is the band-limited (sinc) interpolation of the samples. For a pure tone that is the sinusoid at the folded frequency |f − k·f_s|, with k = round(f/f_s). At exactly f_s/2 the samples cannot separate amplitude from phase.",
        "Anti-alias filter: an analogue 4-pole Butterworth low-pass with cutoff 0.4·f_s, applied before sampling; its gain and phase are exact.",
        "Converter: b-bit, mid-rise, over ±1. The reconstruction curve is drawn from the unquantised samples.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Nyquist frequency f_s/2", value: `${sig(fs / 2, 4)} Hz` },
        { label: "Apparent frequency", value: `${sig(fa, 4)} Hz${atNyquist ? " (at f_s/2: ambiguous)" : ""}`, accent: true },
        { label: "Folding", value: aliased ? `f − ${k}·f_s = ${sig(signed, 4)} Hz: aliased` : "f < f_s/2: no aliasing" },
        { label: "Filter gain at f", value: filtered ? `${sig(H.gain, 3)} (${sig(20 * Math.log10(H.gain), 3)} dB)` : "no filter" },
        { label: "Quantisation step", value: bits ? `${sig(step, 3)} (SQNR ≈ ${sig(6.02 * bits + 1.76, 3)} dB)` : "ideal (none)" },
      ]}
      draw={(ctx, w, h) => {
        const foldH = Math.min(130, h * 0.34);
        const ax = axes(w, h - foldH, 0, T, -1.15, 1.15, { l: 44, r: 16, t: 14, b: 26 });
        drawGrid(ctx, ax, { xLabel: "t (s)", yLabel: "x" });
        // True signal: draw it if the canvas can resolve its cycles, otherwise show its envelope.
        const cycles = f * T;
        const pxPerCycle = cycles > 0 ? ax.width / cycles : Infinity;
        const curve = (fn: (t: number) => number, color: string, lw: number, cyc: number) => {
          const n = Math.min(12000, Math.max(400, Math.ceil(cyc * 24)));
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.beginPath();
          for (let i = 0; i <= n; i++) {
            const t = (T * i) / n;
            const y = ax.Y(fn(t));
            if (i) ctx.lineTo(ax.X(t), y);
            else ctx.moveTo(ax.X(t), y);
          }
          ctx.stroke();
          ctx.restore();
        };
        if (pxPerCycle < 5) {
          ctx.fillStyle = "rgba(242,241,238,.08)";
          ctx.fillRect(ax.left, ax.Y(AMP), ax.width, ax.Y(-AMP) - ax.Y(AMP));
          label(ctx, `true signal: ${Math.round(cycles)} cycles, too fast to draw here`, ax.left + 6, ax.top + 12, INK.fg3);
        } else {
          curve(input, INK.fg3, 1, cycles);
          if (filtered) curve(atConverter, INK.fg2, 1.2, cycles);
        }
        curve(reconstructed, INK.accent, 1.8, Math.abs(signed) * T);
        // Samples
        for (let n = 0; n <= SHOWN; n++) {
          const t = n / fs;
          const v = quantise(atConverter(t), bits);
          ctx.strokeStyle = INK.cool;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax.X(t), ax.Y(0));
          ctx.lineTo(ax.X(t), ax.Y(v));
          ctx.stroke();
          ctx.fillStyle = INK.cool;
          ctx.beginPath();
          ctx.arc(ax.X(t), ax.Y(v), 3, 0, 2 * Math.PI);
          ctx.fill();
        }
        label(ctx, filtered ? "input (grey), after filter (white)" : "input", ax.left + ax.width - 4, ax.top + 12, INK.fg3, "right");
        label(ctx, `samples every ${sig(1000 / fs, 3)} ms`, ax.left + ax.width - 4, ax.top + 26, INK.cool, "right");
        label(ctx, `what the samples describe: ${sig(fa, 4)} Hz`, ax.left + ax.width - 4, ax.top + 40, INK.accent, "right");

        // Folding diagram
        const fMax = 105;
        const fx = axes(w, h, 0, fMax, 0, (fs / 2) * 1.25, { l: 44, r: 16, t: h - foldH + 10, b: 24 });
        const top = fx.top;
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(fx.left, top + fx.height + 0.5);
        ctx.lineTo(fx.left + fx.width, top + fx.height + 0.5);
        ctx.stroke();
        // Region above f_s/2 is folded back
        ctx.fillStyle = "rgba(220,143,128,.07)";
        ctx.fillRect(fx.X(fs / 2), top, fx.left + fx.width - fx.X(fs / 2), fx.height);
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(fx.X(fs / 2), top);
        ctx.lineTo(fx.X(fs / 2), top + fx.height);
        ctx.stroke();
        if (filtered) {
          ctx.strokeStyle = INK.good;
          ctx.beginPath();
          ctx.moveTo(fx.X(fc), top);
          ctx.lineTo(fx.X(fc), top + fx.height);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const n = 600;
        for (let i = 0; i <= n; i++) {
          const ff = (fMax * i) / n;
          const y = fx.Y(aliasOf(ff, fs).fa);
          if (i) ctx.lineTo(fx.X(ff), y);
          else ctx.moveTo(fx.X(ff), y);
        }
        ctx.stroke();
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(fx.X(f), fx.Y(fa), 4, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "apparent frequency (0 to f_s/2) against true frequency", fx.left + 4, top + 10, INK.fg3);
        label(ctx, `f_s/2 = ${sig(fs / 2, 3)} Hz`, fx.X(fs / 2) + 4, top + 24, INK.fg3);
        if (filtered) label(ctx, "filter cutoff", fx.X(fc) - 4, top + 38, INK.good, "right");
        ctx.font = INK.mono;
        ctx.fillStyle = INK.fg3;
        ctx.textAlign = "center";
        for (let ff = 0; ff <= 100; ff += 20) ctx.fillText(`${ff}`, fx.X(ff), top + fx.height + 13);
        ctx.textAlign = "right";
        ctx.fillText("true f (Hz)", fx.left + fx.width, top + fx.height + 23);
      }}
    />
  );
}
