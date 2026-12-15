"use client";

import { useRef } from "react";
import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "angle", label: "Slope angle θ", min: 0, max: 60, step: 1, format: (v) => `${v}°` },
  { key: "m", label: "Mass m", min: 1, max: 20, step: 0.5, format: (v) => `${v} kg` },
  { key: "F", label: "Applied force (up the slope +)", min: -100, max: 100, step: 1, format: (v) => `${v} N` },
  { key: "mus", label: "Static friction μs", min: 0, max: 1, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "muk", label: "Kinetic friction μk", min: 0, max: 1, step: 0.01, format: (v) => v.toFixed(2) },
];

const G = 9.81;

export interface InclineResult {
  N: number;
  W: number;
  drive: number;
  friction: number;
  a: number;
  sliding: boolean;
}

/** Block starting at rest on an incline: up-slope positive. */
export function solveIncline(m: number, angleDeg: number, F: number, mus: number, muk: number): InclineResult {
  const th = (angleDeg * Math.PI) / 180;
  const W = m * G;
  const N = W * Math.cos(th);
  const drive = F - W * Math.sin(th);
  const k = Math.min(muk, mus);
  if (Math.abs(drive) <= mus * N + 1e-12) return { N, W, drive, friction: -drive, a: 0, sliding: false };
  const friction = -Math.sign(drive) * k * N;
  return { N, W, drive, friction, a: (drive + friction) / m, sliding: true };
}

export default function InclineSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { angle: 25, m: 5, F: 0, mus: 0.3, muk: 0.2 });
  const r = solveIncline(p.m, p.angle, p.F, p.mus, p.muk);
  const st = useRef({ s: 0, v: 0, key: "" });

  return (
    <SimFrame
      title="Forces on an incline"
      model="exact"
      height={380}
      assumptions={[
        "Rigid block released from rest; g = 9.81 m/s².",
        "Coulomb friction: static up to μs·N, then kinetic μk·N opposing sliding (μk is capped at μs).",
        "Force arrows are drawn to scale relative to the weight.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Normal force N", value: `${sig(r.N, 4)} N` },
        { label: "Gravity along slope", value: `${sig(-r.W * Math.sin((p.angle * Math.PI) / 180), 4)} N` },
        { label: "Friction", value: `${sig(r.friction, 4)} N (${r.sliding ? "kinetic" : "static"})` },
        { label: "Acceleration (up +)", value: `${sig(r.a, 4)} m/s²`, accent: true },
        { label: "State", value: r.sliding ? (r.a > 0 ? "Sliding up" : "Sliding down") : "Held by static friction" },
      ]}
      draw={(ctx, w, h, _t, dt) => {
        const key = `${p.angle}|${p.m}|${p.F}|${p.mus}|${p.muk}`;
        const s = st.current;
        if (s.key !== key) Object.assign(s, { s: 0, v: 0, key });
        const th = (p.angle * Math.PI) / 180;
        const L = Math.min(w * 0.75, (h - 60) / Math.max(Math.sin(th), 0.25)) ;
        const x0 = w / 2 - (L * Math.cos(th)) / 2;
        const y0 = h - 30;
        // Slope
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + L * Math.cos(th), y0);
        ctx.lineTo(x0 + L * Math.cos(th), y0 - L * Math.sin(th));
        ctx.closePath();
        ctx.fillStyle = "rgba(255,255,255,.04)";
        ctx.fill();
        ctx.strokeStyle = INK.line2;
        ctx.stroke();
        label(ctx, `θ = ${p.angle}°`, x0 + 40, y0 - 6, INK.fg3);
        // Motion (s measured along slope from middle, metres → px at 40 px/m)
        if (r.sliding && dt > 0) {
          s.v += r.a * dt;
          s.s += s.v * dt * 40;
          if (Math.abs(s.s) > L * 0.42) Object.assign(s, { s: 0, v: 0 });
        }
        // Block centre on the slope, offset by half its height along the normal.
        const ux = Math.cos(th);
        const uy = -Math.sin(th);
        const nx = -Math.sin(th);
        const ny = -Math.cos(th);
        const mid = L / 2 + s.s;
        const bs = 34;
        const cx = x0 + ux * mid + (nx * bs) / 2;
        const cy = y0 + uy * mid + (ny * bs) / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-th);
        ctx.fillStyle = "rgba(232,180,126,.18)";
        ctx.strokeStyle = INK.accent;
        ctx.fillRect(-bs / 2, -bs / 2, bs, bs);
        ctx.strokeRect(-bs / 2, -bs / 2, bs, bs);
        ctx.restore();
        // Free-body arrows (scale: weight = 90 px)
        const k = 90 / r.W;
        arrow(ctx, cx, cy, cx, cy + r.W * k, INK.fg, 6);
        label(ctx, "mg", cx + 6, cy + r.W * k, INK.fg);
        arrow(ctx, cx, cy, cx + nx * r.N * k, cy + ny * r.N * k, INK.cool, 6);
        label(ctx, "N", cx + nx * r.N * k - 14, cy + ny * r.N * k, INK.cool);
        if (Math.abs(r.friction) > 1e-6) {
          arrow(ctx, cx, cy, cx + ux * r.friction * k, cy + uy * r.friction * k, INK.bad, 6);
          label(ctx, "f", cx + ux * r.friction * k + 4, cy + uy * r.friction * k - 4, INK.bad);
        }
        if (p.F !== 0) {
          arrow(ctx, cx, cy, cx + ux * p.F * k, cy + uy * p.F * k, INK.good, 6);
          label(ctx, "F", cx + ux * p.F * k + 4, cy + uy * p.F * k + 12, INK.good);
        }
        label(ctx, "Arrows to scale · mg drawn 90 px", 12, 18, INK.fg3);
      }}
    />
  );
}
