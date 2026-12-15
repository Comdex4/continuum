"use client";

import { useMemo, useRef } from "react";
import { SimFrame, useParams, useTick, arrow, label, diverge, INK, f3, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Planar vector fields u(x, y) = (u, v). Divergence and curl are shown as
 * colour; a movable control box reports its net outflow ∮u·n ds and
 * circulation ∮u·t ds, which approach div·area and curl·area as it shrinks.
 * Tracer particles are carried by the flow (RK2), illustrating the Lagrangian
 * view and the material derivative.
 */

type Field = { name: string; u: (x: number, y: number) => [number, number]; note: string };

const TWO_PI = 2 * Math.PI;

export const FIELDS: Field[] = [
  { name: "Uniform", u: () => [0.8, 0.3], note: "u = (0.8, 0.3): no divergence, no curl" },
  { name: "Expansion", u: (x, y) => [0.5 * x, 0.5 * y], note: "u = ½(x, y): ∇·u = 1 everywhere" },
  { name: "Point source", u: (x, y) => { const r2 = x * x + y * y + 1e-9; return [(4 * x) / (TWO_PI * r2), (4 * y) / (TWO_PI * r2)]; }, note: "strength m = 4 at the origin; ∇·u = 0 elsewhere" },
  { name: "Solid rotation", u: (x, y) => [-0.5 * y, 0.5 * x], note: "u = ½(−y, x): ∇×u = 1 everywhere" },
  { name: "Free vortex", u: (x, y) => { const r2 = x * x + y * y + 1e-9; return [(-3 * y) / (TWO_PI * r2), (3 * x) / (TWO_PI * r2)]; }, note: "circulation Γ = 3 about the origin; ∇×u = 0 elsewhere" },
  { name: "Shear", u: (_x, y) => [0.6 * y, 0], note: "u = (0.6y, 0): curl −0.6, yet streamlines are straight" },
  { name: "Stagnation", u: (x, y) => [0.6 * x, -0.6 * y], note: "u = 0.6(x, −y): flow hitting a wall" },
  { name: "Swirling drain", u: (x, y) => [-0.3 * x - 0.5 * y, 0.5 * x - 0.3 * y], note: "∇·u = −0.6, ∇×u = 1" },
];

const SPECS: ParamSpec[] = [
  { key: "field", label: "Field", min: 0, max: FIELDS.length - 1, step: 1, options: FIELDS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "overlay", label: "Colour by", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Nothing" }, { value: 1, label: "Divergence" }, { value: 2, label: "Curl" }] },
  { key: "bx", label: "Box centre x", min: -1.5, max: 1.5, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "by", label: "Box centre y", min: -1.5, max: 1.5, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "bs", label: "Box size", min: 0.1, max: 2, step: 0.05, format: (v) => `${v.toFixed(2)} × ${v.toFixed(2)}` },
  { key: "particles", label: "Tracer particles", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Off" }, { value: 1, label: "On" }] },
];

const R = 2;
const H = 1e-4;

export function divCurl(F: Field, x: number, y: number) {
  const [uxp] = F.u(x + H, y);
  const [uxm] = F.u(x - H, y);
  const [, vyp] = F.u(x, y + H);
  const [, vym] = F.u(x, y - H);
  const [, vxp] = F.u(x + H, y);
  const [, vxm] = F.u(x - H, y);
  const [uyp] = F.u(x, y + H);
  const [uym] = F.u(x, y - H);
  return { div: (uxp - uxm) / (2 * H) + (vyp - vym) / (2 * H), curl: (vxp - vxm) / (2 * H) - (uyp - uym) / (2 * H) };
}

/** Net outflow and anticlockwise circulation around an axis-aligned square. */
export function boxIntegrals(F: Field, cx: number, cy: number, s: number, n = 400) {
  const h = s / 2;
  const ds = s / n;
  let flux = 0;
  let circ = 0;
  for (let k = 0; k < n; k++) {
    const t = -h + (k + 0.5) * ds;
    const [ur] = F.u(cx + h, cy + t); // right, n = +x
    const [ul] = F.u(cx - h, cy + t); // left, n = −x
    const [, vt] = F.u(cx + t, cy + h); // top, n = +y
    const [, vb] = F.u(cx + t, cy - h); // bottom, n = −y
    flux += (ur - ul + vt - vb) * ds;
    const [, vr] = F.u(cx + h, cy + t);
    const [, vl] = F.u(cx - h, cy + t);
    const [ut] = F.u(cx + t, cy + h);
    const [ub] = F.u(cx + t, cy - h);
    circ += (vr - vl - ut + ub) * ds; // right edge upward, left downward, top leftward, bottom rightward
  }
  return { flux, circ };
}

export default function VectorFieldSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { field: 2, overlay: 1, bx: 0, by: 0, bs: 1, particles: 0 });
  useTick(500);
  const F = FIELDS[p.field] ?? FIELDS[0];
  const { div, curl } = divCurl(F, p.bx, p.by);
  const { flux, circ } = boxIntegrals(F, p.bx, p.by, p.bs);
  const area = p.bs * p.bs;
  const contains = Math.abs(p.bx) < p.bs / 2 && Math.abs(p.by) < p.bs / 2;
  const singular = p.field === 2 || p.field === 4;

  const overlay = useMemo(() => {
    if (p.overlay === 0) return null;
    const n = 80;
    const vals = new Float32Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = -R + ((i + 0.5) * 2 * R) / n;
        const y = R - ((j + 0.5) * 2 * R) / n;
        const d = divCurl(F, x, y);
        vals[j * n + i] = p.overlay === 1 ? d.div : d.curl;
      }
    return { n, vals };
  }, [F, p.overlay]);

  const parts = useRef<{ key: string; pts: { x: number; y: number; age: number }[] }>({ key: "", pts: [] });
  const key = `${p.field}`;
  if (parts.current.key !== key) {
    parts.current = {
      key,
      pts: Array.from({ length: 160 }, (_, i) => ({ x: -R + ((i * 0.618034) % 1) * 2 * R, y: -R + ((i * 0.381966 * 3.1) % 1) * 2 * R, age: (i % 40) / 10 })),
    };
  }

  return (
    <SimFrame
      title={`${F.name}: ${F.note}`}
      model="exact"
      height={380}
      assumptions={[
        "Velocity fields are given analytically; divergence and curl are evaluated by central differences.",
        "The box integrals use 400 points per side. As the box shrinks, outflow/area → ∇·u and circulation/area → ∇×u at its centre.",
        "Point source and free vortex are singular at the origin: their divergence or curl is concentrated there.",
        "Tracer particles move with the local velocity (second-order Runge–Kutta).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "∇·u at box centre", value: singular && Math.hypot(p.bx, p.by) < 0.05 ? "singular" : f3(div, 3) },
        { label: "Net outflow ∮u·n ds (per area)", value: `${f3(flux, 3)} (${f3(flux / area, 3)})`, accent: true },
        { label: "∇×u at box centre", value: singular && Math.hypot(p.bx, p.by) < 0.05 ? "singular" : f3(curl, 3) },
        { label: "Circulation ∮u·t ds (per area)", value: `${f3(circ, 3)} (${f3(circ / area, 3)})` },
        { label: "Box contains the origin", value: contains ? "yes" : "no" },
      ]}
      onPointer={(px, py, w, h, kind) => {
        if (kind === "up") return;
        const side = Math.min(w, h) - 20;
        const ox = (w - side) / 2;
        const x = -R + ((px - ox) / side) * 2 * R;
        const y = R - ((py - 10) / side) * 2 * R;
        if (Math.abs(x) > R || Math.abs(y) > R) return;
        set("bx", Math.round(Math.max(-1.5, Math.min(1.5, x)) * 20) / 20);
        set("by", Math.round(Math.max(-1.5, Math.min(1.5, y)) * 20) / 20);
      }}
      draw={(ctx, w, h, _t, dt) => {
        const side = Math.min(w, h) - 20;
        const ox = (w - side) / 2;
        const oy = 10;
        const PX = (x: number) => ox + ((x + R) / (2 * R)) * side;
        const PY = (y: number) => oy + ((R - y) / (2 * R)) * side;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, oy, side, side);
        ctx.clip();
        if (overlay) {
          const cell = side / overlay.n;
          let span = 0;
          for (const v of overlay.vals) if (Number.isFinite(v)) span = Math.max(span, Math.min(3, Math.abs(v)));
          for (let j = 0; j < overlay.n; j++)
            for (let i = 0; i < overlay.n; i++) {
              const v = overlay.vals[j * overlay.n + i];
              ctx.fillStyle = diverge(span > 1e-6 ? v / Math.max(span, 0.5) : 0, 0.6);
              ctx.fillRect(ox + i * cell, oy + j * cell, cell + 0.6, cell + 0.6);
            }
        }
        // Quiver
        const n = 17;
        let max = 0;
        const grid: [number, number, number, number][] = [];
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const x = -R + ((i + 0.5) * 2 * R) / n;
            const y = -R + ((j + 0.5) * 2 * R) / n;
            const [u, v] = F.u(x, y);
            const m = Math.hypot(u, v);
            if (Number.isFinite(m)) max = Math.max(max, Math.min(m, 2));
            grid.push([x, y, u, v]);
          }
        const cell = side / n;
        for (const [x, y, u, v] of grid) {
          const m = Math.hypot(u, v);
          if (m < 1e-9 || !Number.isFinite(m)) continue;
          const L = 0.85 * cell * Math.min(1, Math.sqrt(m / (max || 1)));
          arrow(ctx, PX(x) - ((u / m) * L) / 2, PY(y) + ((v / m) * L) / 2, PX(x) + ((u / m) * L) / 2, PY(y) - ((v / m) * L) / 2, "rgba(242,241,238,.55)", 3);
        }
        // Particles
        if (p.particles) {
          const s = parts.current;
          for (const q of s.pts) {
            if (dt > 0) {
              const [u1, v1] = F.u(q.x, q.y);
              const [u2, v2] = F.u(q.x + 0.5 * dt * u1, q.y + 0.5 * dt * v1);
              q.x += dt * u2;
              q.y += dt * v2;
              q.age += dt;
              if (Math.abs(q.x) > R || Math.abs(q.y) > R || q.age > 6 || Math.hypot(q.x, q.y) < 0.05 || !Number.isFinite(q.x)) {
                q.x = -R + Math.random() * 2 * R;
                q.y = -R + Math.random() * 2 * R;
                q.age = 0;
              }
            }
            ctx.fillStyle = INK.accent;
            ctx.beginPath();
            ctx.arc(PX(q.x), PY(q.y), 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Control box
        const hh = p.bs / 2;
        ctx.strokeStyle = INK.good;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(PX(p.bx - hh), PY(p.by + hh), PX(p.bx + hh) - PX(p.bx - hh), PY(p.by - hh) - PY(p.by + hh));
        ctx.lineWidth = 1;
        ctx.restore();
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(ox, oy, side, side);
        label(ctx, "control box", PX(p.bx - hh) + 3, PY(p.by + hh) - 4, INK.good);
        if (p.overlay) {
          ctx.fillStyle = "rgba(0,0,0,.75)";
          ctx.fillRect(ox + 1, oy + side - 20, side - 2, 19);
        }
        if (p.overlay) label(ctx, p.overlay === 1 ? "amber: outflow (∇·u > 0), blue: inflow" : "amber: anticlockwise spin (∇×u > 0), blue: clockwise", ox + 6, oy + side - 6, INK.fg2);
      }}
    />
  );
}
