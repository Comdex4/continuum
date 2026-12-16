"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { contour } from "./contour";
import { objectives, runOpt, OPT_METHOD_NAMES } from "./numerics";

/**
 * Gradient-descent contour explorer: iterate paths of fixed-step gradient
 * descent, backtracking line search and Newton's method over the contours of
 * a quadratic bowl, the Rosenbrock valley or a double well, with an optional
 * linear constraint and its Lagrange-multiplier condition.
 */

const SPECS: ParamSpec[] = [
  {
    key: "obj",
    label: "Objective",
    min: 0,
    max: 2,
    step: 1,
    options: [
      { value: 0, label: "Quadratic bowl" },
      { value: 1, label: "Rosenbrock" },
      { value: 2, label: "Double well" },
    ],
  },
  { key: "kappa", label: "Bowl condition number κ", min: 1, max: 50, step: 1 },
  { key: "method", label: "Method", min: 0, max: 2, step: 1, options: OPT_METHOD_NAMES.map((m, i) => ({ value: i, label: m })) },
  { key: "la", label: "Step size α (fixed-step only)", min: -4, max: 0.5, step: 0.01, format: (v) => `α = ${sig(10 ** v, 3)}` },
  { key: "steps", label: "Iterations", min: 0, max: 300, step: 1 },
  { key: "sx", label: "Start x (or click the plot)", min: -3, max: 3, step: 0.01 },
  { key: "sy", label: "Start y", min: -2, max: 3, step: 0.01 },
  {
    key: "con",
    label: "Constraint",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "None" },
      { value: 1, label: "x + y = 1" },
    ],
  },
];

const GRID = 90;

/** Minimise f along the line x + y = 1 (x = t, y = 1 − t): dense scan, then golden-section refinement. */
function constrainedMin(f: (x: number, y: number) => number, lo: number, hi: number) {
  let best = lo;
  let fb = Infinity;
  for (let i = 0; i <= 400; i++) {
    const t = lo + ((hi - lo) * i) / 400;
    const v = f(t, 1 - t);
    if (v < fb) {
      fb = v;
      best = t;
    }
  }
  let a = best - (hi - lo) / 400;
  let b = best + (hi - lo) / 400;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 80; k++) {
    const c = b - g * (b - a);
    const d = a + g * (b - a);
    if (f(c, 1 - c) < f(d, 1 - d)) b = d;
    else a = c;
  }
  const t = 0.5 * (a + b);
  return [t, 1 - t] as [number, number];
}

export default function GradientDescentSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { obj: 0, kappa: 10, method: 0, la: -1, steps: 30, sx: -2.5, sy: 1.5, con: 0 });
  const which = Math.round(p.obj);
  const kappa = Math.round(p.kappa);
  const ob = useMemo(() => objectives(kappa)[which] ?? objectives(kappa)[0], [kappa, which]);
  const method = Math.round(p.method);
  const alpha = 10 ** p.la;
  const steps = Math.round(p.steps);
  const run = useMemo(() => runOpt(ob, method, alpha, [p.sx, p.sy], steps), [ob, method, alpha, p.sx, p.sy, steps]);
  const [x0, x1, y0, y1] = ob.box;

  const field = useMemo(() => {
    const vals = new Float64Array(GRID * GRID);
    for (let j = 0; j < GRID; j++)
      for (let i = 0; i < GRID; i++) {
        const x = x0 + ((x1 - x0) * i) / (GRID - 1);
        const y = y0 + ((y1 - y0) * j) / (GRID - 1);
        vals[j * GRID + i] = Math.log10(ob.f(x, y) - ob.fmin + 1e-3);
      }
    return contour(vals, GRID, GRID, (i, j) => [x0 + ((x1 - x0) * i) / (GRID - 1), y0 + ((y1 - y0) * j) / (GRID - 1)], { step: 0.5 });
  }, [ob, x0, x1, y0, y1]);

  const con = Math.round(p.con) === 1;
  const cmin = useMemo(() => (con ? constrainedMin(ob.f, Math.max(x0, 1 - y1), Math.min(x1, 1 - y0)) : null), [con, ob, x0, x1, y0, y1]);

  const last = run.path[run.path.length - 1];
  const g = ob.grad(last[0], last[1]);
  const gn = Math.hypot(g[0], g[1]);
  const firstConv = run.path.findIndex(([x, y]) => Math.hypot(...ob.grad(x, y)) < 1e-6);
  const [ha, hb, hc] = ob.hess(last[0], last[1]);
  const tr = ha + hc;
  const disc = Math.sqrt(Math.max(0, ((ha - hc) / 2) ** 2 + hb * hb));
  const l1 = tr / 2 - disc;
  const l2 = tr / 2 + disc;
  const curvature = l1 > 0 ? "both positive: locally convex" : l2 < 0 ? "both negative: a maximum direction" : "mixed signs: a saddle direction";
  const cg = cmin ? ob.grad(cmin[0], cmin[1]) : null;
  const lambda = cg ? (cg[0] + cg[1]) / 2 : NaN;

  return (
    <SimFrame
      title="Gradient descent on a contour map"
      model="numerical"
      height={440}
      assumptions={[
        "Objectives: f = ½(x² + κy²), whose Hessian has eigenvalues 1 and κ; Rosenbrock's (1 − x)² + 100(y − x²)², minimum at (1, 1); and (x² − 1)² + y², two minima at (±1, 0) with a saddle at the origin.",
        "Fixed-step gradient descent: xₖ₊₁ = xₖ − α∇f(xₖ). Backtracking: start from a unit step and halve it until f falls by at least 10⁻⁴·t·|∇f|² (the Armijo condition). Newton: xₖ₊₁ = xₖ − H⁻¹∇f with the exact Hessian, no safeguards.",
        "Contours are equally spaced in log₁₀(f − f_min + 10⁻³), so they crowd where f changes fastest relative to its size.",
        "With the constraint on, the constrained minimiser is found by a dense scan along x + y = 1 refined by golden-section search, and λ is read from ∇f = λ∇g with g = x + y. The iterates themselves are unconstrained.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      onPointer={(px, py, w, h, kind) => {
        if (kind !== "down") return;
        const ax = axes(w, h, x0, x1, y0, y1, { l: 44, r: 16, t: 14, b: 30 });
        const x = ax.invX(px);
        const y = ax.invY(py);
        if (x < -3 || x > 3 || y < -2 || y > 3) return;
        set("sx", Math.round(x * 100) / 100);
        set("sy", Math.round(y * 100) / 100);
      }}
      readouts={[
        { label: "f at the last iterate", value: sig(ob.f(last[0], last[1]), 4), accent: true },
        { label: "|∇f| there", value: sig(gn, 3) },
        { label: "Distance to the minimum", value: sig(Math.hypot(last[0] - ob.min[0], last[1] - ob.min[1]), 3) + (which === 2 ? " (to (1, 0))" : "") },
        { label: "First iterate with |∇f| < 10⁻⁶", value: firstConv >= 0 ? `k = ${firstConv}` : run.stop ?? "not yet" },
        { label: "Hessian eigenvalues there", value: `${sig(l1, 3)}, ${sig(l2, 3)}: ${curvature}` },
        which === 0
          ? { label: "Fixed-step stability limit 2/λ_max", value: `α < ${sig(2 / Math.max(1, kappa), 3)}${method === 0 ? (alpha < 2 / Math.max(1, kappa) ? " (stable)" : " (unstable)") : ""}` }
          : { label: "Status", value: run.stop ?? `${run.path.length - 1} steps taken` },
        ...(cmin ? [{ label: "Constrained minimum on x + y = 1", value: `(${cmin[0].toFixed(3)}, ${cmin[1].toFixed(3)}), λ = ${sig(lambda, 3)}` }] : []),
      ]}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, x0, x1, y0, y1, { l: 44, r: 16, t: 14, b: 30 });
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        const s = field.segs;
        ctx.lineWidth = 1;
        for (let k = 0; k < s.length; k += 4) {
          const lev = field.level[k / 4];
          ctx.strokeStyle = lev <= -4 ? "rgba(157,182,212,.75)" : lev <= 0 ? "rgba(157,182,212,.45)" : "rgba(242,241,238,.18)";
          ctx.beginPath();
          ctx.moveTo(ax.X(s[k]), ax.Y(s[k + 1]));
          ctx.lineTo(ax.X(s[k + 2]), ax.Y(s[k + 3]));
          ctx.stroke();
        }
        if (con) {
          ctx.strokeStyle = INK.good;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ax.X(x0), ax.Y(1 - x0));
          ctx.lineTo(ax.X(x1), ax.Y(1 - x1));
          ctx.stroke();
        }
        // Path
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        run.path.forEach(([x, y], k) => (k ? ctx.lineTo(ax.X(x), ax.Y(y)) : ctx.moveTo(ax.X(x), ax.Y(y))));
        ctx.stroke();
        ctx.fillStyle = INK.accent;
        run.path.forEach(([x, y], k) => {
          if (k > 60 && k !== run.path.length - 1) return;
          ctx.beginPath();
          ctx.arc(ax.X(x), ax.Y(y), k === 0 ? 4 : 2.2, 0, 2 * Math.PI);
          ctx.fill();
        });
        ctx.restore();
        ctx.fillStyle = INK.good;
        ctx.beginPath();
        ctx.arc(ax.X(ob.min[0]), ax.Y(ob.min[1]), 4, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "minimum", ax.X(ob.min[0]) + 6, ax.Y(ob.min[1]) + 12, INK.good);
        label(ctx, "start", ax.X(p.sx) + 6, ax.Y(p.sy) - 6, INK.accent);
        if (cmin && cg) {
          const cx = ax.X(cmin[0]);
          const cy = ax.Y(cmin[1]);
          ctx.fillStyle = INK.good;
          ctx.beginPath();
          ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
          ctx.fill();
          // ∇f and ∇g at the constrained minimum, scaled to the same pixel length.
          const gl = Math.hypot(cg[0], cg[1]) || 1;
          const L = 40;
          arrow(ctx, cx, cy, cx + (L * cg[0]) / gl, cy - (L * cg[1]) / gl, INK.fg);
          arrow(ctx, cx, cy, cx + L * 0.7071, cy - L * 0.7071, INK.good);
          label(ctx, "∇f", cx + (L * cg[0]) / gl + 4, cy - (L * cg[1]) / gl, INK.fg);
          label(ctx, "∇g", cx - 22, cy - 6, INK.good);
        }
      }}
    />
  );
}
