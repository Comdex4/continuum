"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Mass–spring–damper: m x'' + c x' + k x = 0, released from rest at x₀.
 * The motion uses the closed-form solution for each damping regime.
 */

const SPECS: ParamSpec[] = [
  { key: "m", label: "Mass m", min: 0.2, max: 5, step: 0.1, unit: "kg" },
  { key: "k", label: "Spring stiffness k", min: 1, max: 50, step: 0.5, unit: "N/m" },
  { key: "c", label: "Damping c", min: 0, max: 20, step: 0.1, unit: "N·s/m" },
  { key: "x0", label: "Released from x₀", min: 0.1, max: 1, step: 0.05, unit: "m" },
];

export function oscillator(m: number, k: number, c: number, x0: number) {
  const wn = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  let x: (t: number) => number;
  if (zeta < 1 - 1e-6) {
    const wd = wn * Math.sqrt(1 - zeta * zeta);
    x = (t) => x0 * Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + ((zeta * wn) / wd) * Math.sin(wd * t));
  } else if (zeta > 1 + 1e-6) {
    const s = wn * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * wn + s;
    const r2 = -zeta * wn - s;
    // x = A e^{r1 t} + B e^{r2 t}, x(0) = x0, x'(0) = 0
    const A = (-r2 * x0) / (r1 - r2);
    const B = x0 - A;
    x = (t) => A * Math.exp(r1 * t) + B * Math.exp(r2 * t);
  } else {
    x = (t) => x0 * (1 + wn * t) * Math.exp(-wn * t);
  }
  return { wn, zeta, x, period: (2 * Math.PI) / wn, dampedPeriod: zeta < 1 ? (2 * Math.PI) / (wn * Math.sqrt(1 - zeta * zeta)) : Infinity };
}

export default function OscillatorSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { m: 1, k: 10, c: 0.4, x0: 0.6 });
  const o = oscillator(p.m, p.k, p.c, p.x0);
  const T = 12;
  const regime = o.zeta < 1e-6 ? "Undamped" : o.zeta < 1 - 1e-6 ? "Underdamped" : o.zeta > 1 + 1e-6 ? "Overdamped" : "Critically damped";

  return (
    <SimFrame
      title="Mass–spring–damper"
      model="exact"
      height={360}
      assumptions={[
        "Linear spring (force −kx) and linear viscous damper (force −c·v); no friction or gravity along the motion.",
        "Released from rest at x₀; x(t) is the closed-form solution of m x″ + c x′ + k x = 0.",
        "Natural frequency ωₙ = √(k/m); undamped period 2π√(m/k); damping ratio ζ = c / (2√(km)).",
        "The animation replays the first 12 seconds of motion.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Natural frequency √(k/m)", value: `${sig(o.wn, 3)} rad/s` },
        { label: "Undamped period", value: `${sig(o.period, 3)} s`, accent: true },
        { label: "Damping ratio", value: sig(o.zeta, 3) },
        { label: "Regime", value: regime },
        { label: "Damped period", value: Number.isFinite(o.dampedPeriod) ? `${sig(o.dampedPeriod, 3)} s` : "no oscillation" },
      ]}
      draw={(ctx, w, hh, t) => {
        const tt = t % T;
        const xNow = o.x(tt);
        // Mass and spring on the left
        const boxW = Math.min(170, w * 0.28);
        const cx = 18 + boxW / 2;
        const baseY = 26;
        const scale = (hh - 120) / 2.2;
        const restY = baseY + 40 + scale * 1.1;
        const my = restY + xNow * scale;
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(cx - 50, baseY);
        ctx.lineTo(cx + 50, baseY);
        ctx.stroke();
        // Spring zig-zag
        ctx.strokeStyle = INK.fg2;
        ctx.beginPath();
        ctx.moveTo(cx - 14, baseY);
        const n = 14;
        for (let i = 1; i < n; i++) {
          const yy = baseY + ((my - 18 - baseY) * i) / n;
          ctx.lineTo(cx - 14 + (i % 2 ? -10 : 10), yy);
        }
        ctx.lineTo(cx - 14, my - 18);
        ctx.stroke();
        // Damper
        ctx.strokeStyle = p.c > 0 ? INK.cool : INK.line2;
        ctx.strokeRect(cx + 8, baseY + 12, 14, (my - 18 - baseY) * 0.55);
        ctx.beginPath();
        ctx.moveTo(cx + 15, baseY);
        ctx.lineTo(cx + 15, baseY + 12);
        ctx.moveTo(cx + 15, my - 18);
        ctx.lineTo(cx + 15, baseY + 12 + (my - 18 - baseY) * 0.4);
        ctx.stroke();
        // Mass
        ctx.fillStyle = "#0c0e11";
        ctx.strokeStyle = INK.fg;
        ctx.fillRect(cx - 26, my - 18, 52, 36);
        ctx.strokeRect(cx - 26, my - 18, 52, 36);
        label(ctx, `${p.m} kg`, cx, my + 4, INK.fg, "center");
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(cx - 50, restY);
        ctx.lineTo(cx + 50, restY);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "rest", cx + 52, restY + 3, INK.fg3);
        // x(t) plot
        const ax = axes(w, hh, 0, T, -1.1, 1.1, { l: boxW + 70, r: 16, t: 18, b: 30 });
        drawGrid(ctx, ax, { xLabel: "t (s)", yLabel: "x (m)" });
        plotFn(ctx, ax, (s) => p.x0 * Math.exp(-o.zeta * o.wn * s), INK.fg3, 1, [3, 4]);
        plotFn(ctx, ax, (s) => -p.x0 * Math.exp(-o.zeta * o.wn * s), INK.fg3, 1, [3, 4]);
        plotFn(ctx, ax, (s) => (s <= tt ? o.x(s) : NaN), INK.accent, 1.8);
        ctx.beginPath();
        ctx.arc(ax.X(tt), ax.Y(xNow), 4, 0, Math.PI * 2);
        ctx.fillStyle = INK.accent;
        ctx.fill();
        label(ctx, "- - decay envelope", ax.left + 40, ax.top + 12, INK.fg3);
      }}
    />
  );
}
