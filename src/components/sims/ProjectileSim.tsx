"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "v0", label: "Launch speed", min: 2, max: 40, step: 0.5, format: (v) => `${v} m/s` },
  { key: "angle", label: "Launch angle", min: 0, max: 90, step: 1, format: (v) => `${v}°` },
  { key: "h0", label: "Launch height", min: 0, max: 30, step: 1, format: (v) => `${v} m` },
  { key: "drag", label: "Air drag k/m", min: 0, max: 0.05, step: 0.002, format: (v) => (v === 0 ? "none (vacuum)" : `${v.toFixed(3)} 1/m`) },
  { key: "vectors", label: "Show", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Path only" }, { value: 1, label: "Velocity components" }, { value: 2, label: "Energy bars" }] },
];

const G = 9.81;

export interface Trajectory {
  t: number[];
  x: number[];
  y: number[];
  vx: number[];
  vy: number[];
}

/** Integrate a projectile with quadratic drag a = −g ŷ − c|v|v (RK4) until it lands on y = 0. */
export function trajectory(v0: number, angleDeg: number, h0: number, c: number, dt = 0.002): Trajectory {
  const th = (angleDeg * Math.PI) / 180;
  let x = 0;
  let y = h0;
  let vx = v0 * Math.cos(th);
  let vy = v0 * Math.sin(th);
  const out: Trajectory = { t: [0], x: [x], y: [y], vx: [vx], vy: [vy] };
  const acc = (ux: number, uy: number): [number, number] => {
    const s = Math.hypot(ux, uy);
    return [-c * s * ux, -G - c * s * uy];
  };
  if (y <= 0 && vy <= 0) return out;
  let t = 0;
  for (let i = 0; i < 200000; i++) {
    const [a1x, a1y] = acc(vx, vy);
    const [a2x, a2y] = acc(vx + (a1x * dt) / 2, vy + (a1y * dt) / 2);
    const [a3x, a3y] = acc(vx + (a2x * dt) / 2, vy + (a2y * dt) / 2);
    const [a4x, a4y] = acc(vx + a3x * dt, vy + a3y * dt);
    const nx = x + (dt / 6) * (vx + 2 * (vx + (a1x * dt) / 2) + 2 * (vx + (a2x * dt) / 2) + (vx + a3x * dt));
    const ny = y + (dt / 6) * (vy + 2 * (vy + (a1y * dt) / 2) + 2 * (vy + (a2y * dt) / 2) + (vy + a3y * dt));
    const nvx = vx + (dt / 6) * (a1x + 2 * a2x + 2 * a3x + a4x);
    const nvy = vy + (dt / 6) * (a1y + 2 * a2y + 2 * a3y + a4y);
    if (ny < 0) {
      // Interpolate to the ground.
      const f = y / (y - ny);
      out.t.push(t + f * dt);
      out.x.push(x + f * (nx - x));
      out.y.push(0);
      out.vx.push(vx + f * (nvx - vx));
      out.vy.push(vy + f * (nvy - vy));
      break;
    }
    x = nx;
    y = ny;
    vx = nvx;
    vy = nvy;
    t += dt;
    out.t.push(t);
    out.x.push(x);
    out.y.push(y);
    out.vx.push(vx);
    out.vy.push(vy);
  }
  return out;
}

export default function ProjectileSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { v0: 20, angle: 45, h0: 0, drag: 0, vectors: 1 });
  const tr = useMemo(() => trajectory(p.v0, p.angle, p.h0, p.drag), [p.v0, p.angle, p.h0, p.drag]);
  const vac = useMemo(() => trajectory(p.v0, p.angle, p.h0, 0), [p.v0, p.angle, p.h0]);
  const n = tr.t.length - 1;
  const T = tr.t[n];
  const range = tr.x[n];
  const hmax = Math.max(...tr.y);
  const vImpact = Math.hypot(tr.vx[n], tr.vy[n]);
  const E0 = 0.5 * p.v0 * p.v0 + G * p.h0; // per kg
  const Eend = 0.5 * vImpact * vImpact;
  const lost = E0 - Eend;

  const xMax = Math.max(Math.max(...vac.x), 1) * 1.08;
  const yMax = Math.max(Math.max(...vac.y), 1) * 1.15;

  return (
    <SimFrame
      title="Projectile motion"
      model={p.drag > 0 ? "numerical" : "exact"}
      height={380}
      assumptions={[
        "Point mass, uniform gravity g = 9.81 m/s², flat ground at y = 0.",
        "Drag (when on) is quadratic: a = −(k/m)|v|v, integrated with RK4 (Δt = 2 ms). In vacuum the path is the exact parabola.",
        "Energies are per kilogram (J/kg). Animation runs in real time.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Flight time", value: `${sig(T, 4)} s` },
        { label: "Range", value: `${sig(range, 4)} m`, accent: true },
        { label: "Max height", value: `${sig(hmax, 4)} m` },
        { label: "Impact speed", value: `${sig(vImpact, 4)} m/s` },
        { label: "Energy lost to drag", value: p.drag > 0 ? `${sig(lost, 3)} J/kg (${sig((100 * lost) / E0, 3)}%)` : "0 (vacuum)" },
      ]}
      draw={(ctx, w, h, t) => {
        const plotW = p.vectors === 2 ? w - 110 : w;
        const ax = axes(plotW, h, 0, xMax, 0, yMax);
        drawGrid(ctx, ax, { xLabel: "x (m)", yLabel: "y (m)" });
        // Vacuum ghost
        if (p.drag > 0) {
          ctx.strokeStyle = INK.fg3;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          vac.x.forEach((x, i) => (i ? ctx.lineTo(ax.X(x), ax.Y(vac.y[i])) : ctx.moveTo(ax.X(x), ax.Y(vac.y[i]))));
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "- - vacuum", ax.left + 8, ax.top + 14, INK.fg3);
        }
        // Path
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        tr.x.forEach((x, i) => (i ? ctx.lineTo(ax.X(x), ax.Y(tr.y[i])) : ctx.moveTo(ax.X(x), ax.Y(tr.y[i]))));
        ctx.stroke();
        ctx.lineWidth = 1;
        // Launch platform
        if (p.h0 > 0) {
          ctx.fillStyle = "rgba(255,255,255,.06)";
          ctx.fillRect(ax.X(0) - 10, ax.Y(p.h0), 10, ax.Y(0) - ax.Y(p.h0));
        }
        // Animated ball: real time, with a pause at landing.
        const tt = t % (T + 1);
        const tc = Math.min(tt, T);
        let i = 0;
        while (i < n && tr.t[i + 1] < tc) i++;
        const bx = tr.x[i];
        const by = tr.y[i];
        const vx = tr.vx[i];
        const vy = tr.vy[i];
        const X = ax.X(bx);
        const Y = ax.Y(by);
        if (p.vectors === 1) {
          const s = 4;
          arrow(ctx, X, Y, X + vx * s, Y, INK.cool, 5);
          arrow(ctx, X, Y, X, Y - vy * s, INK.good, 5);
          arrow(ctx, X, Y, X + vx * s, Y - vy * s, INK.fg, 5);
          label(ctx, `vx = ${vx.toFixed(1)}`, X + 8, Y + 14, INK.cool);
          label(ctx, `vy = ${vy.toFixed(1)}`, X + 8, Y + 26, INK.good);
        }
        ctx.beginPath();
        ctx.arc(X, Y, 5, 0, Math.PI * 2);
        ctx.fillStyle = INK.fg;
        ctx.fill();
        label(ctx, `t = ${tc.toFixed(2)} s`, ax.left + ax.width - 4, ax.top + 14, INK.fg2, "right");
        // Energy bars
        if (p.vectors === 2) {
          const ke = 0.5 * (vx * vx + vy * vy);
          const pe = G * by;
          const lostNow = Math.max(0, E0 - ke - pe);
          const bx0 = w - 96;
          const top = ax.top + 10;
          const H = ax.height - 30;
          const sc = H / E0;
          const bars: [string, number, string][] = [
            ["KE", ke, INK.accent],
            ["PE", pe, INK.cool],
            ["Drag", lostNow, INK.bad],
          ];
          bars.forEach(([name, val, col], k) => {
            const x0 = bx0 + k * 30;
            ctx.strokeStyle = INK.line2;
            ctx.strokeRect(x0, top, 22, H);
            ctx.fillStyle = col;
            ctx.fillRect(x0, top + H - val * sc, 22, val * sc);
            label(ctx, name, x0 + 11, top + H + 14, INK.fg2, "center");
          });
          label(ctx, `E₀ = ${sig(E0, 3)} J/kg`, bx0 - 4, top - 2, INK.fg3);
        }
      }}
    />
  );
}
