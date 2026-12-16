"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { ROOT_PROBLEMS, ROOT_METHOD_NAMES, runRoot, observedOrder, type RootMethod } from "./numerics";

/**
 * Root-finding iteration visualiser: bisection brackets, Newton tangents and
 * secant lines on a chosen equation, with the error history on a log scale
 * and the order of convergence estimated from the last three errors.
 */

const SPECS: ParamSpec[] = [
  { key: "fn", label: "Equation f(x) = 0", min: 0, max: 4, step: 1, options: ROOT_PROBLEMS.map((pb, i) => ({ value: i, label: pb.label })) },
  { key: "method", label: "Method", min: 0, max: 2, step: 1, options: ROOT_METHOD_NAMES.map((m, i) => ({ value: i, label: m })) },
  { key: "a", label: "a (bracket start, Newton x₀, secant x₀)", min: -6, max: 6, step: 0.01 },
  { key: "b", label: "b (bracket end, secant x₁)", min: -6, max: 6, step: 0.01 },
  { key: "steps", label: "Iterations shown", min: 0, max: 12, step: 1 },
];

export default function RootFindingSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fn: 0, method: 1, a: 2, b: 3, steps: 4 });
  const pb = ROOT_PROBLEMS[Math.round(p.fn)] ?? ROOT_PROBLEMS[0];
  const method = Math.round(p.method) as RootMethod;
  const steps = Math.round(p.steps);
  const run = useMemo(() => runRoot(pb, method, p.a, p.b, steps), [pb, method, p.a, p.b, steps]);
  const errs = run.xs.map((x) => Math.abs(x - pb.root));
  const last = run.xs.length ? run.xs[run.xs.length - 1] : NaN;
  // Order from the last three errors that are still well above round-off.
  const usable = errs.filter((e) => e > 1e-13);
  const order = usable.length >= 3 ? observedOrder(usable[usable.length - 3], usable[usable.length - 2], usable[usable.length - 1]) : NaN;
  const lastBracket = run.brackets.length ? run.brackets[run.brackets.length - 1] : null;

  return (
    <SimFrame
      title="Root-finding iterations"
      model="numerical"
      height={440}
      assumptions={[
        "Each step is computed exactly as stated, in double-precision arithmetic: bisection keeps the half of [a, b] whose ends have opposite signs; Newton uses x − f(x)/f′(x) with the exact derivative; the secant method replaces f′ by the slope through the last two iterates.",
        "Errors are measured against the root the equation's note names (computed to full precision); for a run that converges to a different root, the error does not go to zero.",
        "The order is estimated from the last three errors above 10⁻¹³ as p ≈ ln(eₖ₊₁/eₖ)/ln(eₖ/eₖ₋₁); it only approaches the theoretical order (1, about 1.618, 2) once the iterates are close to a simple root.",
        "Bisection's errors need not shrink every step (the midpoint can land closer by luck), but its bracket halves every time.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Equation", value: pb.note },
        { label: `Latest iterate (step ${Math.max(0, run.xs.length - 1)})`, value: Number.isFinite(last) ? last.toPrecision(12) : "—", accent: true },
        { label: "|f(x)| there", value: Number.isFinite(last) ? sig(Math.abs(pb.f(last)), 3) : "—" },
        { label: "Error |x − root|", value: errs.length ? sig(errs[errs.length - 1], 3) : "—" },
        { label: method === 0 ? "Bracket width" : "Observed order p", value: method === 0 ? (lastBracket ? sig((lastBracket[1] - lastBracket[0]) / 2, 3) + " after this step" : "—") : Number.isFinite(order) ? order.toFixed(2) : "needs three errors" },
        { label: "Status", value: run.stop ?? (errs.length && errs[errs.length - 1] < 1e-12 ? "Converged to machine precision." : "Running.") },
      ]}
      draw={(ctx, w, h) => {
        const topH = h * 0.6;
        const ax = axes(w, topH, pb.x0, pb.x1, pb.y0, pb.y1, { l: 44, r: 16, t: 14, b: 24 });
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "f(x)" });
        plotFn(ctx, ax, pb.f, INK.fg, 1.6);
        const clipX = (x: number) => Math.max(pb.x0, Math.min(pb.x1, x));
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        // Root marker
        ctx.fillStyle = INK.good;
        ctx.beginPath();
        ctx.arc(ax.X(pb.root), ax.Y(0), 3.5, 0, 2 * Math.PI);
        ctx.fill();
        if (method === 0) {
          run.brackets.forEach(([lo, hi], k) => {
            const y = ax.top + ax.height - 8 - k * 6;
            ctx.strokeStyle = k === run.brackets.length - 1 ? INK.accent : INK.cool;
            ctx.globalAlpha = 0.4 + (0.6 * (k + 1)) / run.brackets.length;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ax.X(clipX(lo)), y);
            ctx.lineTo(ax.X(clipX(hi)), y);
            ctx.stroke();
          });
          ctx.globalAlpha = 1;
        } else {
          const start = method === 1 ? 0 : 1;
          for (let k = start; k < run.xs.length - 1; k++) {
            const xk = run.xs[k];
            const xn = run.xs[k + 1];
            const anchor = method === 1 ? xk : run.xs[k - 1];
            // Tangent (Newton) or secant line, drawn from its anchor point(s) to the x-axis crossing.
            ctx.strokeStyle = k === run.xs.length - 2 ? INK.accent : "rgba(157,182,212,.65)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(ax.X(anchor), ax.Y(pb.f(anchor)));
            ctx.lineTo(ax.X(xk), ax.Y(pb.f(xk)));
            ctx.lineTo(ax.X(xn), ax.Y(0));
            ctx.stroke();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = INK.fg3;
            ctx.beginPath();
            ctx.moveTo(ax.X(xn), ax.Y(0));
            ctx.lineTo(ax.X(xn), ax.Y(pb.f(xn)));
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        run.xs.forEach((x, k) => {
          ctx.fillStyle = k === run.xs.length - 1 ? INK.accent : INK.cool;
          ctx.beginPath();
          ctx.arc(ax.X(x), ax.Y(method === 0 ? 0 : pb.f(x)), 3, 0, 2 * Math.PI);
          ctx.fill();
          if (k < 6 && x >= pb.x0 && x <= pb.x1) label(ctx, `x${k}`, ax.X(x) + 4, ax.Y(0) - 6, INK.fg3);
        });
        ctx.restore();
        label(ctx, "root", ax.X(pb.root), ax.Y(0) + 14, INK.good, "center");

        // Error history
        const kmax = Math.max(4, run.xs.length - 1);
        const ex = axes(w, h, 0, kmax, -16, 1, { l: 44, r: 16, t: topH + 18, b: 26 });
        drawGrid(ctx, ex, { xLabel: "iteration k", yLabel: "log₁₀ |error|" });
        ctx.strokeStyle = INK.accent;
        ctx.fillStyle = INK.accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        let pen = false;
        errs.forEach((e, k) => {
          const v = Math.max(-16, Math.min(1, Math.log10(Math.max(e, 1e-16))));
          if (pen) ctx.lineTo(ex.X(k), ex.Y(v));
          else ctx.moveTo(ex.X(k), ex.Y(v));
          pen = true;
        });
        ctx.stroke();
        errs.forEach((e, k) => {
          const v = Math.max(-16, Math.min(1, Math.log10(Math.max(e, 1e-16))));
          ctx.beginPath();
          ctx.arc(ex.X(k), ex.Y(v), 2.5, 0, 2 * Math.PI);
          ctx.fill();
        });
        if (method === 0 && lastBracket && run.brackets.length) {
          // Guaranteed bound: half the bracket width, halving each step.
          const w0 = (run.brackets[0][1] - run.brackets[0][0]) / 2;
          ctx.strokeStyle = INK.fg3;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          for (let k = 0; k < run.xs.length; k++) {
            const v = Math.log10(w0 / 2 ** k);
            if (k) ctx.lineTo(ex.X(k), ex.Y(v));
            else ctx.moveTo(ex.X(k), ex.Y(v));
          }
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "bound: half the bracket", ex.left + ex.width - 4, ex.top + 12, INK.fg3, "right");
        }
      }}
    />
  );
}
