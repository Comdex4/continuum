"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, f3, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Slope field of a first-order ODE dy/dt = f(t, y), with the exact solution
 * and numerical solutions by Euler's method and classical RK4 at step h.
 */

const ODES = [
  {
    name: "Decay  y′ = −ky",
    f: (_t: number, y: number, k: number) => -k * y,
    exact: (t: number, y0: number, k: number) => y0 * Math.exp(-k * t),
    y: [-1.5, 3],
  },
  {
    name: "Logistic  y′ = ky(1 − y/2)",
    f: (_t: number, y: number, k: number) => k * y * (1 - y / 2),
    exact: (t: number, y0: number, k: number) => (y0 === 0 ? 0 : 2 / (1 + (2 / y0 - 1) * Math.exp(-k * t))),
    y: [-0.5, 3],
  },
  {
    name: "Tracking  y′ = k(t − y)",
    f: (t: number, y: number, k: number) => k * (t - y),
    exact: (t: number, y0: number, k: number) => t - 1 / k + (y0 + 1 / k) * Math.exp(-k * t),
    y: [-1.5, 6.5],
  },
];

const T_END = 6;

const SPECS: ParamSpec[] = [
  { key: "ode", label: "Equation", min: 0, max: ODES.length - 1, step: 1, options: ODES.map((o, i) => ({ value: i, label: o.name.split("  ")[0] })) },
  { key: "k", label: "Rate constant k", min: 0.1, max: 4, step: 0.1, format: (v) => `k = ${v.toFixed(1)}` },
  { key: "y0", label: "Initial value y(0)", min: 0, max: 2.5, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "h", label: "Step size h", min: 0.05, max: 1.5, step: 0.05, format: (v) => `h = ${v.toFixed(2)}` },
  { key: "method", label: "Numerical method", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Euler" }, { value: 1, label: "RK4" }, { value: 2, label: "Both" }] },
];

type F = (t: number, y: number) => number;

export function euler(f: F, y0: number, h: number, tEnd: number) {
  const pts: [number, number][] = [[0, y0]];
  let t = 0;
  let y = y0;
  while (t < tEnd - 1e-9) {
    const s = Math.min(h, tEnd - t);
    y += s * f(t, y);
    t += s;
    pts.push([t, y]);
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) break;
  }
  return pts;
}

export function rk4(f: F, y0: number, h: number, tEnd: number) {
  const pts: [number, number][] = [[0, y0]];
  let t = 0;
  let y = y0;
  while (t < tEnd - 1e-9) {
    const s = Math.min(h, tEnd - t);
    const k1 = f(t, y);
    const k2 = f(t + s / 2, y + (s / 2) * k1);
    const k3 = f(t + s / 2, y + (s / 2) * k2);
    const k4 = f(t + s, y + s * k3);
    y += (s / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    t += s;
    pts.push([t, y]);
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) break;
  }
  return pts;
}

export default function SlopeFieldSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { ode: 0, k: 1, y0: 2, h: 0.5, method: 2 });
  const O = ODES[p.ode] ?? ODES[0];
  const f: F = (t, y) => O.f(t, y, p.k);
  const exact = (t: number) => O.exact(t, p.y0, p.k);
  const eu = euler(f, p.y0, p.h, T_END);
  const rk = rk4(f, p.y0, p.h, T_END);
  const yEx = exact(T_END);
  const yEu = eu[eu.length - 1];
  const yRk = rk[rk.length - 1];
  const euDone = Math.abs(yEu[0] - T_END) < 1e-6;
  const rkDone = Math.abs(yRk[0] - T_END) < 1e-6;
  const stiff = p.ode === 0 || p.ode === 2 ? p.k * p.h : NaN;

  return (
    <SimFrame
      title={O.name}
      model="exact"
      assumptions={[
        "Short segments show the slope f(t, y) prescribed by the equation at each point.",
        "The exact solution is the closed form; Euler and RK4 use fixed steps of size h.",
        "For y′ = −ky, Euler is stable only when kh < 2 and stops oscillating only when kh < 1.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `Exact y(${T_END})`, value: f3(yEx, 5) },
        { label: "Euler error", value: euDone ? sig(yEu[1] - yEx, 3) : "blew up", accent: true },
        { label: "RK4 error", value: rkDone ? sig(yRk[1] - yEx, 3) : "blew up" },
        { label: "k·h (stability number)", value: Number.isFinite(stiff) ? `${f3(stiff, 2)}${stiff >= 2 ? ": Euler unstable" : stiff >= 1 ? ": Euler oscillates" : ""}` : "—" },
      ]}
      onPointer={(_px, py, w, h, kind) => {
        if (kind === "up") return;
        const ax = axes(w, h, 0, T_END, O.y[0], O.y[1]);
        set("y0", Math.max(0, Math.min(2.5, Math.round(ax.invY(py) * 20) / 20)));
      }}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, 0, T_END, O.y[0], O.y[1]);
        drawGrid(ctx, ax, { xLabel: "t", yLabel: "y" });
        // Slope field
        ctx.strokeStyle = "rgba(242,241,238,.28)";
        const nx = 24;
        const ny = 14;
        const sx = ax.width / ax.x1;
        const sy = ax.height / (O.y[1] - O.y[0]);
        for (let i = 0; i <= nx; i++)
          for (let j = 0; j <= ny; j++) {
            const t = (T_END * i) / nx;
            const y = O.y[0] + ((O.y[1] - O.y[0]) * j) / ny;
            const s = f(t, y);
            const dx = 1;
            const dy = s;
            const L = Math.hypot(dx * sx, dy * sy) || 1;
            const half = 7;
            ctx.beginPath();
            ctx.moveTo(ax.X(t) - (dx * sx * half) / L, ax.Y(y) + (dy * sy * half) / L);
            ctx.lineTo(ax.X(t) + (dx * sx * half) / L, ax.Y(y) - (dy * sy * half) / L);
            ctx.stroke();
          }
        plotFn(ctx, ax, exact, INK.fg, 2);
        const poly = (pts: [number, number][], col: string) => {
          ctx.strokeStyle = col;
          ctx.fillStyle = col;
          ctx.lineWidth = 1.6;
          ctx.save();
          ctx.beginPath();
          ctx.rect(ax.left, ax.top, ax.width, ax.height);
          ctx.clip();
          ctx.beginPath();
          pts.forEach(([t, y], i) => {
            const Y = ax.Y(Math.max(O.y[0] - 5, Math.min(O.y[1] + 5, y)));
            if (i) ctx.lineTo(ax.X(t), Y);
            else ctx.moveTo(ax.X(t), Y);
          });
          ctx.stroke();
          for (const [t, y] of pts) {
            if (y < O.y[0] || y > O.y[1]) continue;
            ctx.beginPath();
            ctx.arc(ax.X(t), ax.Y(y), 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          ctx.lineWidth = 1;
        };
        if (p.method !== 1) poly(eu, INK.accent);
        if (p.method !== 0) poly(rk, INK.good);
        label(ctx, "— exact", ax.left + 40, ax.top + 14, INK.fg);
        if (p.method !== 1) label(ctx, "— Euler", ax.left + 40, ax.top + 28, INK.accent);
        if (p.method !== 0) label(ctx, "— RK4", ax.left + 40, ax.top + (p.method === 2 ? 42 : 28), INK.good);
      }}
    />
  );
}
