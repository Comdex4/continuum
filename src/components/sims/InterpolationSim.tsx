"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { INTERP_TARGETS, equispacedNodes, chebyshevNodes, baryWeights, baryEval, linearEval, naturalSplineM, splineEval, nodalPoly } from "./numerics";

/**
 * Interpolation and Runge explorer: one polynomial through all the nodes,
 * piecewise-linear interpolation or a natural cubic spline, on equispaced or
 * Chebyshev nodes, with the pointwise error on a log scale.
 */

const SPECS: ParamSpec[] = [
  { key: "fn", label: "Function on [−1, 1]", min: 0, max: 4, step: 1, options: INTERP_TARGETS.map((t, i) => ({ value: i, label: t.label })) },
  {
    key: "method",
    label: "Interpolant",
    min: 0,
    max: 2,
    step: 1,
    options: [
      { value: 0, label: "One polynomial" },
      { value: 1, label: "Piecewise linear" },
      { value: 2, label: "Natural cubic spline" },
    ],
  },
  {
    key: "nodes",
    label: "Nodes",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "Equispaced" },
      { value: 1, label: "Chebyshev" },
    ],
  },
  { key: "n", label: "Number of nodes n", min: 2, max: 25, step: 1 },
];

const SAMPLES = 1200;

export default function InterpolationSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fn: 0, method: 0, nodes: 0, n: 11 });
  const target = INTERP_TARGETS[Math.round(p.fn)] ?? INTERP_TARGETS[0];
  const method = Math.round(p.method);
  const cheb = Math.round(p.nodes) === 1;
  const n = Math.max(2, Math.round(p.n));

  const model = useMemo(() => {
    const xs = cheb ? chebyshevNodes(n) : equispacedNodes(n);
    const ys = xs.map(target.f);
    const w = baryWeights(xs);
    const M = naturalSplineM(xs, ys);
    const evalAt = (x: number) => (method === 0 ? baryEval(xs, ys, w, x) : method === 1 ? linearEval(xs, ys, x) : splineEval(xs, ys, M, x));
    let maxErr = 0;
    let at = 0;
    let maxW = 0;
    const err = new Float64Array(SAMPLES + 1);
    for (let i = 0; i <= SAMPLES; i++) {
      const x = -1 + (2 * i) / SAMPLES;
      const e = Math.abs(evalAt(x) - target.f(x));
      err[i] = e;
      if (e > maxErr) {
        maxErr = e;
        at = x;
      }
      maxW = Math.max(maxW, nodalPoly(xs, x));
    }
    return { xs, ys, evalAt, err, maxErr, at, maxW };
  }, [target, method, cheb, n]);

  const names = ["polynomial of degree " + (n - 1), "piecewise linear", "natural cubic spline"];

  return (
    <SimFrame
      title="Interpolation and Runge's phenomenon"
      model="numerical"
      height={440}
      assumptions={[
        "Interpolants are computed exactly in double precision: the polynomial through all n nodes by the barycentric formula, piecewise-linear segments between neighbouring nodes, and the natural cubic spline (zero second derivative at the outer nodes) from its tridiagonal system.",
        "Equispaced nodes include ±1. Chebyshev nodes are the zeros of Tₙ, xₖ = −cos((2k + 1)π/2n), which stay inside (−1, 1); beyond the outermost node the linear interpolant is held constant and the spline continues its end cubic.",
        "The maximum error is sampled at 1201 evenly spaced points on [−1, 1], so very narrow spikes between samples could be slightly underestimated.",
        "The lower panel's dashed curve is the nodal polynomial |w(x)| = |∏(x − xᵢ)|, the part of the polynomial-interpolation error f⁽ⁿ⁾(ξ)·w(x)/n! that depends only on where the nodes are.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Interpolant", value: names[method] },
        { label: "Max error on [−1, 1]", value: `${sig(model.maxErr, 3)} at x = ${model.at.toFixed(3)}`, accent: true },
        { label: "Max |w(x)| for these nodes", value: `${sig(model.maxW, 3)}${cheb ? ` (2¹⁻ⁿ = ${sig(2 ** (1 - n), 3)})` : ""}` },
        { label: "Node spacing", value: cheb ? "clustered towards ±1" : `h = ${sig(2 / (n - 1), 3)}` },
      ]}
      draw={(ctx, w, h) => {
        const topH = h * 0.6;
        const ax = axes(w, topH, -1.05, 1.05, target.y0, target.y1, { l: 44, r: 16, t: 14, b: 24 });
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "f and its interpolant" });
        plotFn(ctx, ax, target.f, INK.fg2, 1.4, [4, 3]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        plotFn(ctx, ax, (x) => (x < -1 || x > 1 ? NaN : model.evalAt(x)), INK.accent, 1.8);
        ctx.restore();
        ctx.fillStyle = INK.cool;
        model.xs.forEach((x, i) => {
          ctx.beginPath();
          ctx.arc(ax.X(x), ax.Y(model.ys[i]), 3.2, 0, 2 * Math.PI);
          ctx.fill();
        });
        label(ctx, "f (dashed)  interpolant (amber)  nodes (blue)", ax.left + ax.width - 4, ax.top + 10, INK.fg3, "right");

        const ex = axes(w, h, -1.05, 1.05, -16, 2, { l: 44, r: 16, t: topH + 18, b: 26 });
        drawGrid(ctx, ex, { xLabel: "x", yLabel: "log₁₀ error" });
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let i = 0; i <= SAMPLES; i++) {
          const x = -1 + (2 * i) / SAMPLES;
          const v = Math.max(-16, Math.min(2, Math.log10(Math.max(model.err[i], 1e-16))));
          if (i) ctx.lineTo(ex.X(x), ex.Y(v));
          else ctx.moveTo(ex.X(x), ex.Y(v));
        }
        ctx.stroke();
        if (method === 0) {
          plotFn(ctx, ex, (x) => (x < -1 || x > 1 ? NaN : Math.max(-16, Math.log10(Math.max(nodalPoly(model.xs, x), 1e-16)))), INK.cool, 1, [3, 3]);
          label(ctx, "|w(x)|", ex.left + 6, ex.top + 12, INK.cool);
        }
      }}
    />
  );
}
