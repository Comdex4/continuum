"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, arrow, diverge, ramp, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Pressure projection on a staggered (MAC) grid in a closed unit box.
 * A predicted velocity u* (as after the momentum step) generally has ∇·u* ≠ 0.
 * Solve ∇²p = ∇·u* with zero-gradient walls by Jacobi, Gauss–Seidel or SOR,
 * then correct u = u* − ∇p. With enough iterations the corrected field is
 * divergence-free to round-off; with too few, mass errors remain.
 */

const N = 32;
const FIELDS = ["Head-on jets", "Source–sink pair plus a vortex", "Uniform push into a closed box"];
const SOLVERS = ["Jacobi", "Gauss–Seidel", "SOR (ω = 1.85)"];

const SPECS: ParamSpec[] = [
  { key: "field", label: "Predicted velocity u*", min: 0, max: FIELDS.length - 1, step: 1, options: FIELDS.map((f, i) => ({ value: i, label: f })) },
  { key: "stage", label: "Show", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Before: u* (after the momentum step)" }, { value: 1, label: "After: u = u* − ∇p" }] },
  { key: "solver", label: "Pressure solver", min: 0, max: SOLVERS.length - 1, step: 1, options: SOLVERS.map((s, i) => ({ value: i, label: s })) },
  { key: "iters", label: "Solver iterations", min: 0, max: 3000, step: 10, format: (v) => `${v}` },
  { key: "color", label: "Colour cells by", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Divergence ∇·u" }, { value: 1, label: "Pressure p" }] },
];

function predicted(field: number, x: number, y: number): [number, number] {
  if (field === 0) {
    const g = Math.exp(-(((y - 0.5) / 0.15) ** 2));
    return [Math.sin(2 * Math.PI * x) * g, 0];
  }
  if (field === 1) {
    const s = 0.12;
    const src = (cx: number, cy: number, q: number): [number, number] => {
      const e = q * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (s * s));
      return [(e * (x - cx)) / (s * s), (e * (y - cy)) / (s * s)];
    };
    const a = src(0.3, 0.5, 0.12);
    const b = src(0.7, 0.5, -0.12);
    // vortex from ψ = sin²(πx) sin²(πy): u = ∂ψ/∂y, v = −∂ψ/∂x
    const u = Math.sin(Math.PI * x) ** 2 * 2 * Math.PI * Math.sin(Math.PI * y) * Math.cos(Math.PI * y);
    const v = -(Math.sin(Math.PI * y) ** 2) * 2 * Math.PI * Math.sin(Math.PI * x) * Math.cos(Math.PI * x);
    return [a[0] + b[0] + 0.25 * u, a[1] + b[1] + 0.25 * v];
  }
  return [1, 0];
}

/** Build u* on faces, solve the pressure Poisson equation, and project. */
export function project(field: number, solver: number, iters: number) {
  const h = 1 / N;
  // u on vertical faces: (N+1) × N, index [j*(N+1)+i], i = 0..N; walls at i = 0, N.
  const u = new Float64Array((N + 1) * N);
  const v = new Float64Array(N * (N + 1));
  for (let j = 0; j < N; j++) for (let i = 1; i < N; i++) u[j * (N + 1) + i] = predicted(field, i * h, (j + 0.5) * h)[0];
  for (let j = 1; j < N; j++) for (let i = 0; i < N; i++) v[j * N + i] = predicted(field, (i + 0.5) * h, j * h)[1];
  const div = (uu: Float64Array, vv: Float64Array) => {
    const d = new Float64Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] = (uu[j * (N + 1) + i + 1] - uu[j * (N + 1) + i] + vv[(j + 1) * N + i] - vv[j * N + i]) / h;
    return d;
  };
  const d0 = div(u, v);
  const p = new Float64Array(N * N);
  const rhs = (k: number) => h * h * d0[k];
  const omega = solver === 2 ? 1.85 : 1;
  for (let it = 0; it < iters; it++) {
    const src = solver === 0 ? p.slice() : p;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        let s = 0;
        let n = 0;
        if (i > 0) (s += src[j * N + i - 1]), n++;
        if (i < N - 1) (s += src[j * N + i + 1]), n++;
        if (j > 0) (s += src[(j - 1) * N + i]), n++;
        if (j < N - 1) (s += src[(j + 1) * N + i]), n++;
        const k = j * N + i;
        const gs = (s - rhs(k)) / n;
        p[k] = solver === 0 ? gs : (1 - omega) * p[k] + omega * gs;
      }
    }
    // Fix the free constant in pure-Neumann pressure.
    if (it % 50 === 49) {
      let m = 0;
      for (let k = 0; k < N * N; k++) m += p[k];
      m /= N * N;
      for (let k = 0; k < N * N; k++) p[k] -= m;
    }
  }
  const uc = u.slice();
  const vc = v.slice();
  for (let j = 0; j < N; j++) for (let i = 1; i < N; i++) uc[j * (N + 1) + i] -= (p[j * N + i] - p[j * N + i - 1]) / h;
  for (let j = 1; j < N; j++) for (let i = 0; i < N; i++) vc[j * N + i] -= (p[j * N + i] - p[(j - 1) * N + i]) / h;
  const d1 = div(uc, vc);
  const maxAbs = (a: Float64Array) => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const ke = (uu: Float64Array, vv: Float64Array) => {
    let e = 0;
    for (const x of uu) e += x * x;
    for (const x of vv) e += x * x;
    return 0.5 * e * h * h;
  };
  return { u, v, uc, vc, d0, d1, p, div0: maxAbs(d0), div1: maxAbs(d1), ke0: ke(u, v), ke1: ke(uc, vc) };
}

export default function ProjectionSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { field: 0, stage: 1, solver: 1, iters: 200, color: 0 });
  const r = useMemo(() => project(p.field, p.solver, Math.round(p.iters)), [p.field, p.solver, p.iters]);
  const after = p.stage === 1;
  const ratio = r.div1 / r.div0;

  return (
    <SimFrame
      title="Pressure projection: making the velocity divergence-free"
      model="numerical"
      height={420}
      assumptions={[
        `Staggered (MAC) grid, ${N} × ${N} cells in a closed box: normal velocity is zero on all walls.`,
        "Projection step of a fractional-step solver with Δt/ρ absorbed into p: solve ∇²p = ∇·u*, then u = u* − ∇p.",
        "Pressure has zero normal gradient at the walls, so it is defined only up to a constant; its mean is set to zero.",
        "Each solver iteration sweeps every cell once; the exact discrete solution would make ∇·u zero to round-off.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "max |∇·u*| before", value: sig(r.div0, 3) },
        { label: "max |∇·u| after projection", value: `${sig(r.div1, 3)} (${r.div0 > 0 ? `${sig(ratio * 100, 3)}% of before` : "—"})`, accent: true },
        { label: "Kinetic energy before → after", value: `${sig(r.ke0, 3)} → ${sig(r.ke1, 3)}` },
        { label: "Solver", value: `${SOLVERS[p.solver]}, ${Math.round(p.iters)} sweeps` },
      ]}
      draw={(ctx, w, h) => {
        const side = Math.min(h - 40, w - 180);
        const ox = (w - side) / 2 - 40;
        const oy = 16;
        const c = side / N;
        const d = after ? r.d1 : r.d0;
        const field = p.color === 0 ? d : r.p;
        let scale = 0;
        if (p.color === 0) scale = Math.max(r.div0, 1e-12);
        else for (const x of r.p) scale = Math.max(scale, Math.abs(x));
        scale = scale || 1;
        for (let j = 0; j < N; j++) {
          for (let i = 0; i < N; i++) {
            const val = field[j * N + i] / scale;
            ctx.fillStyle = p.color === 0 ? diverge(val, 0.85) : ramp(0.5 + 0.5 * val, 0.8);
            ctx.fillRect(ox + i * c, oy + (N - 1 - j) * c, c + 0.5, c + 0.5);
          }
        }
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 2;
        ctx.strokeRect(ox, oy, side, side);
        ctx.lineWidth = 1;
        // Arrows at cell centres (every 2 cells)
        const uu = after ? r.uc : r.u;
        const vv = after ? r.vc : r.v;
        let vmax = 1e-9;
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const uc = 0.5 * (uu[j * (N + 1) + i] + uu[j * (N + 1) + i + 1]);
            const vc = 0.5 * (vv[j * N + i] + vv[(j + 1) * N + i]);
            vmax = Math.max(vmax, Math.hypot(uc, vc));
          }
        const L = (2 * c * 0.9) / vmax;
        for (let j = 1; j < N; j += 2) {
          for (let i = 1; i < N; i += 2) {
            const uc = 0.5 * (uu[j * (N + 1) + i] + uu[j * (N + 1) + i + 1]);
            const vc = 0.5 * (vv[j * N + i] + vv[(j + 1) * N + i]);
            const x = ox + (i + 0.5) * c;
            const y = oy + (N - j - 0.5) * c;
            if (Math.hypot(uc, vc) / vmax < 0.03) continue;
            arrow(ctx, x, y, x + uc * L, y - vc * L, INK.fg, 3);
          }
        }
        // Legend
        const lx = ox + side + 18;
        label(ctx, after ? "u = u* − ∇p" : "u* (predicted)", lx, oy + 12, INK.fg);
        label(ctx, p.color === 0 ? "colour: ∇·u" : "colour: pressure p", lx, oy + 30, INK.fg2);
        const bar = 120;
        for (let k = 0; k < bar; k++) {
          const val = 1 - (2 * k) / bar;
          ctx.fillStyle = p.color === 0 ? diverge(val, 0.85) : ramp(0.5 + 0.5 * val, 0.8);
          ctx.fillRect(lx, oy + 42 + k, 14, 1.2);
        }
        label(ctx, `+${sig(scale, 2)}`, lx + 20, oy + 50, INK.fg3);
        label(ctx, "0", lx + 20, oy + 42 + bar / 2 + 4, INK.fg3);
        label(ctx, `−${sig(scale, 2)}`, lx + 20, oy + 42 + bar, INK.fg3);
        if (p.color === 0) label(ctx, "scale = max |∇·u*|", lx, oy + 180, INK.fg3);
      }}
    />
  );
}
