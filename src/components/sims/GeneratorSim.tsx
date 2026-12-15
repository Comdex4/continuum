"use client";

import { SimFrame, useParams, axes, drawGrid, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * A flat coil rotating at ω in a uniform field: Φ = BA cos ωt per turn,
 * ℰ = NBAω sin ωt. The animation runs on a slowed clock.
 */

const SPECS: ParamSpec[] = [
  { key: "N", label: "Turns N", min: 1, max: 500, step: 1 },
  { key: "B", label: "Field B (T)", min: 0.01, max: 1, step: 0.01 },
  { key: "A", label: "Coil area A (m²)", min: 0.001, max: 0.05, step: 0.001 },
  { key: "rpm", label: "Speed (rpm)", min: 60, max: 3600, step: 60 },
];

export default function GeneratorSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { N: 100, B: 0.2, A: 0.01, rpm: 600 });
  const w0 = (p.rpm * 2 * Math.PI) / 60;
  const peak = p.N * p.B * p.A * w0;
  const f = p.rpm / 60;

  return (
    <SimFrame
      title="AC generator"
      model="exact"
      height={340}
      assumptions={[
        "Flat coil rotating at constant speed in a uniform magnetic field; open-circuit EMF (no load current).",
        "The animation is slowed so that one revolution takes 4 s; the traces use real time in milliseconds.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Peak EMF NBAω", value: `${sig(peak, 3)} V`, accent: true },
        { label: "RMS EMF", value: `${sig(peak / Math.SQRT2, 3)} V` },
        { label: "Frequency", value: `${sig(f, 3)} Hz` },
        { label: "Peak flux linkage NBA", value: `${sig(p.N * p.B * p.A, 3)} Wb` },
      ]}
      draw={(ctx, w, h, t) => {
        const phase = (t / 4) * 2 * Math.PI;
        // Coil seen end-on: a line segment rotating in a horizontal field.
        const cw = Math.min(200, w * 0.32);
        const cx = cw / 2 + 10;
        const cy = h / 2;
        for (let i = -3; i <= 3; i++) arrow(ctx, 14, cy + i * 24, cw + 6, cy + i * 24, INK.line2, 5);
        label(ctx, "B →", cw - 10, 22, INK.fg3);
        const L = cw * 0.38;
        // Normal at angle phase from B: the coil plane is perpendicular to the normal.
        const nx = Math.cos(phase);
        const ny = Math.sin(phase);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - ny * L, cy - nx * L);
        ctx.lineTo(cx + ny * L, cy + nx * L);
        ctx.stroke();
        ctx.lineWidth = 1;
        arrow(ctx, cx, cy, cx + nx * 30, cy - ny * 30, INK.fg2, 4);
        label(ctx, "normal", cx + nx * 34, cy - ny * 34, INK.fg3);
        // Traces against time.
        const left = cw + 30;
        const T = 2000 / f; // two periods in ms
        const ax = axes(w - left, h, 0, T, -1.25, 1.25, { l: 36, r: 14, t: 16, b: 30 });
        ctx.save();
        ctx.translate(left, 0);
        drawGrid(ctx, ax, { xLabel: "t (ms)", yLabel: "scaled to peak" });
        for (const [fn, col] of [
          [(s: number) => Math.cos(w0 * s / 1000), INK.cool],
          [(s: number) => Math.sin(w0 * s / 1000), INK.accent],
        ] as const) {
          ctx.strokeStyle = col;
          ctx.lineWidth = col === INK.accent ? 1.8 : 1.2;
          ctx.beginPath();
          for (let i = 0; i <= 400; i++) {
            const s = (T * i) / 400;
            const y = fn(s);
            if (i) ctx.lineTo(ax.X(s), ax.Y(y));
            else ctx.moveTo(ax.X(s), ax.Y(y));
          }
          ctx.stroke();
        }
        ctx.lineWidth = 1;
        // Marker for the current coil angle.
        const sNow = ((phase % (2 * Math.PI)) / w0) * 1000;
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(ax.X(sNow), ax.top);
        ctx.lineTo(ax.X(sNow), ax.top + ax.height);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "flux Φ", ax.X(T) - 4, ax.top + 28, INK.cool, "right");
        label(ctx, "EMF ℰ", ax.X(T) - 4, ax.top + 42, INK.accent, "right");
        ctx.restore();
      }}
    />
  );
}
