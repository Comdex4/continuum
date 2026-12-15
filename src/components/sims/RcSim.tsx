"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * RC low-pass filter driven by a 0–1 V square wave. The capacitor voltage is
 * integrated exactly piecewise: V → V_in + (V − V_in)·exp(−Δt/τ).
 */

const SPECS: ParamSpec[] = [
  { key: "tau", label: "Time constant τ = RC (ms)", min: 0.1, max: 20, step: 0.1 },
  { key: "period", label: "Square-wave period T (ms)", min: 1, max: 40, step: 0.5 },
];

export function rcTrace(tau: number, period: number, tEnd: number, n: number) {
  const out: { t: number; vin: number; vc: number }[] = [];
  let v = 0;
  const dt = tEnd / n;
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    const vin = (t % period) < period / 2 ? 1 : 0;
    out.push({ t, vin, vc: v });
    v = vin + (v - vin) * Math.exp(-dt / tau);
  }
  return out;
}

export default function RcSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { tau: 1, period: 8 });
  const tEnd = Math.max(5 * p.period, 6 * p.tau);
  const tr = rcTrace(p.tau, p.period, tEnd, 2000);
  // Steady-state ripple from the last full period.
  const last = tr.filter((s) => s.t >= tEnd - p.period);
  const hi = Math.max(...last.map((s) => s.vc));
  const lo = Math.min(...last.map((s) => s.vc));
  const fc = 1000 / (2 * Math.PI * p.tau);
  const f0 = 1000 / p.period;

  return (
    <SimFrame
      title="RC filter and a square wave"
      model="exact"
      height={340}
      assumptions={[
        "Ideal resistor and capacitor; the source has no internal resistance and the output is unloaded.",
        "Input switches between 0 and 1 V; the capacitor starts uncharged.",
        "Ripple is measured over the last period shown, once the start-up transient has decayed.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Steady ripple (peak to peak)", value: `${sig(hi - lo, 3)} V`, accent: true },
        { label: "Cutoff f_c = 1/(2πRC)", value: `${sig(fc, 3)} Hz` },
        { label: "Square-wave frequency", value: `${sig(f0, 3)} Hz` },
        { label: "Half-period / τ", value: sig(p.period / 2 / p.tau, 3) },
      ]}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, 0, tEnd, -0.1, 1.2, { l: 44, r: 16, t: 16, b: 30 });
        drawGrid(ctx, ax, { xLabel: "t (ms)", yLabel: "V" });
        for (const [key, col, lw] of [
          ["vin", INK.fg3, 1],
          ["vc", INK.accent, 1.8],
        ] as const) {
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.beginPath();
          tr.forEach((s, i) => (i ? ctx.lineTo(ax.X(s.t), ax.Y(s[key])) : ctx.moveTo(ax.X(s.t), ax.Y(s[key]))));
          ctx.stroke();
        }
        ctx.lineWidth = 1;
        label(ctx, "input", ax.X(tEnd) - 4, ax.top + 28, INK.fg3, "right");
        label(ctx, "capacitor voltage", ax.X(tEnd) - 4, ax.top + 42, INK.accent, "right");
      }}
    />
  );
}
