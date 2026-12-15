"use client";

import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "m1", label: "Mass m₁", min: 0.5, max: 10, step: 0.5, format: (v) => `${v} kg` },
  { key: "v1", label: "Velocity v₁", min: -4, max: 6, step: 0.1, format: (v) => `${v.toFixed(1)} m/s` },
  { key: "m2", label: "Mass m₂", min: 0.5, max: 10, step: 0.5, format: (v) => `${v} kg` },
  { key: "v2", label: "Velocity v₂", min: -6, max: 4, step: 0.1, format: (v) => `${v.toFixed(1)} m/s` },
  { key: "e", label: "Restitution e", min: 0, max: 1, step: 0.05, format: (v) => (v === 1 ? "1 (elastic)" : v === 0 ? "0 (sticks)" : v.toFixed(2)) },
];

/** 1D collision with coefficient of restitution e. */
export function collide(m1: number, v1: number, m2: number, v2: number, e: number): [number, number] {
  const P = m1 * v1 + m2 * v2;
  const M = m1 + m2;
  return [(P + m2 * e * (v2 - v1)) / M, (P + m1 * e * (v1 - v2)) / M];
}

const X1 = -3;
const X2 = 1;
const TMAX = 5;

export default function CollisionSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { m1: 2, v1: 3, m2: 1, v2: -1, e: 1 });
  const w1 = 0.4 + 0.08 * p.m1; // cart half-widths (m)
  const w2 = 0.4 + 0.08 * p.m2;
  const gap = X2 - w2 - (X1 + w1);
  const closing = p.v1 - p.v2;
  const tc = closing > 0 ? gap / closing : Infinity;
  const [u1, u2] = Number.isFinite(tc) ? collide(p.m1, p.v1, p.m2, p.v2, p.e) : [p.v1, p.v2];
  const P0 = p.m1 * p.v1 + p.m2 * p.v2;
  const K0 = 0.5 * p.m1 * p.v1 ** 2 + 0.5 * p.m2 * p.v2 ** 2;
  const K1raw = 0.5 * p.m1 * u1 ** 2 + 0.5 * p.m2 * u2 ** 2;
  const K1 = Math.abs(K1raw - K0) < 1e-9 * Math.max(K0, 1) ? K0 : K1raw;
  const vcm = P0 / (p.m1 + p.m2);

  return (
    <SimFrame
      title="1D collisions"
      model="exact"
      height={340}
      assumptions={["Frictionless track; the collision is instantaneous.", "Restitution e = (relative speed after)/(relative speed before): 1 is elastic, 0 perfectly inelastic.", "Animation loops every 5 s."]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Momentum before → after", value: `${sig(P0, 4)} → ${sig(p.m1 * u1 + p.m2 * u2, 4)} kg·m/s`, accent: true },
        { label: "Velocities after", value: Number.isFinite(tc) ? `v₁′ = ${sig(u1, 3)}, v₂′ = ${sig(u2, 3)} m/s` : "No collision" },
        { label: "Kinetic energy before → after", value: `${sig(K0, 4)} → ${sig(K1, 4)} J` },
        { label: "KE lost", value: `${sig(K0 - K1, 3)} J (${K0 > 0 ? sig((100 * (K0 - K1)) / K0, 3) : 0}%)` },
        { label: "Centre-of-mass velocity", value: `${sig(vcm, 4)} m/s` },
      ]}
      draw={(ctx, w, h, t) => {
        const tt = t % TMAX;
        const pos = (x0: number, v: number, u: number) => (tt < tc ? x0 + v * tt : x0 + v * tc + u * (tt - tc));
        const x1 = pos(X1, p.v1, u1);
        const x2 = pos(X2, p.v2, u2);
        const xc = (p.m1 * x1 + p.m2 * x2) / (p.m1 + p.m2);
        const sc = w / 16;
        const X = (x: number) => w / 2 + x * sc;
        const ty = h * 0.55;
        // Track
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(0, ty);
        ctx.lineTo(w, ty);
        ctx.stroke();
        const cart = (x: number, hw: number, m: number, v: number, col: string, name: string) => {
          const ch = 20 + 4 * m;
          ctx.fillStyle = "rgba(255,255,255,.06)";
          ctx.fillRect(X(x - hw), ty - ch, 2 * hw * sc, ch);
          ctx.strokeStyle = col;
          ctx.strokeRect(X(x - hw), ty - ch, 2 * hw * sc, ch);
          label(ctx, name, X(x), ty - ch / 2 + 4, col, "center");
          if (Math.abs(v) > 0.01) arrow(ctx, X(x), ty - ch - 10, X(x) + v * sc * 0.6, ty - ch - 10, col, 5);
          label(ctx, `${v.toFixed(2)} m/s`, X(x), ty - ch - 18, INK.fg2, "center");
        };
        const after = tt >= tc;
        cart(x1, w1, p.m1, after ? u1 : p.v1, INK.accent, `m₁ = ${p.m1}`);
        cart(x2, w2, p.m2, after ? u2 : p.v2, INK.cool, `m₂ = ${p.m2}`);
        // Centre of mass marker
        ctx.beginPath();
        ctx.moveTo(X(xc), ty + 4);
        ctx.lineTo(X(xc) - 5, ty + 12);
        ctx.lineTo(X(xc) + 5, ty + 12);
        ctx.closePath();
        ctx.fillStyle = INK.fg;
        ctx.fill();
        label(ctx, "centre of mass", X(xc), ty + 26, INK.fg3, "center");
        // Momentum bars
        const bar = (y: number, a: number, b: number, title: string) => {
          const s = (w * 0.3) / Math.max(Math.abs(p.m1 * p.v1) + Math.abs(p.m2 * p.v2), 1);
          const x0 = w / 2;
          label(ctx, title, 12, y + 9, INK.fg3);
          ctx.fillStyle = INK.accent;
          ctx.fillRect(x0, y, a * s, 10);
          ctx.fillStyle = INK.cool;
          ctx.fillRect(x0 + a * s, y, b * s, 10);
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(x0, y - 3);
          ctx.lineTo(x0, y + 13);
          ctx.stroke();
        };
        bar(h - 46, p.m1 * p.v1, p.m2 * p.v2, "p before");
        bar(h - 26, after ? p.m1 * u1 : p.m1 * p.v1, after ? p.m2 * u2 : p.m2 * p.v2, after ? "p after" : "p now");
        label(ctx, after ? "after collision" : Number.isFinite(tc) ? "before collision" : "carts never meet", w - 12, 18, INK.fg2, "right");
      }}
    />
  );
}
