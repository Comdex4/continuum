"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, f3, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Function explorer: a base function under the transformation
 * y = a·f(b(x − h)) + k, a target line y = c with its solutions, and an
 * optional reflection in y = x (the inverse function).
 */

const BASES = [
  { name: "x", f: (x: number) => x, tex: "x" },
  { name: "x²", f: (x: number) => x * x, tex: "x²" },
  { name: "√x", f: (x: number) => (x >= 0 ? Math.sqrt(x) : NaN), tex: "√x" },
  { name: "1/x", f: (x: number) => (Math.abs(x) < 1e-9 ? NaN : 1 / x), tex: "1/x" },
  { name: "2ˣ", f: (x: number) => 2 ** x, tex: "2^x" },
  { name: "ln x", f: (x: number) => (x > 0 ? Math.log(x) : NaN), tex: "ln x" },
  { name: "sin x", f: Math.sin, tex: "sin x" },
  { name: "|x|", f: Math.abs, tex: "|x|" },
];

const SPECS: ParamSpec[] = [
  { key: "fn", label: "Base function f", min: 0, max: BASES.length - 1, step: 1, options: BASES.map((b, i) => ({ value: i, label: b.name })) },
  { key: "a", label: "Vertical stretch a", min: -3, max: 3, step: 0.1, format: (v) => `a = ${v.toFixed(1)}` },
  { key: "b", label: "Horizontal factor b", min: 0.2, max: 3, step: 0.1, format: (v) => `b = ${v.toFixed(1)}` },
  { key: "h", label: "Shift right h", min: -4, max: 4, step: 0.1, format: (v) => `h = ${v.toFixed(1)}` },
  { key: "k", label: "Shift up k", min: -4, max: 4, step: 0.1, format: (v) => `k = ${v.toFixed(1)}` },
  { key: "c", label: "Target line y = c", min: -5, max: 5, step: 0.1, format: (v) => `c = ${v.toFixed(1)}` },
  { key: "inverse", label: "Reflect in y = x", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Off" }, { value: 1, label: "Show inverse" }] },
];

const X0 = -6;
const X1 = 6;

/** Solutions of g(x) = c on [X0, X1], by sign changes and bisection. */
function solve(g: (x: number) => number, c: number): number[] {
  const out: number[] = [];
  const n = 2400;
  let px = X0;
  let pv = g(px) - c;
  for (let i = 1; i <= n; i++) {
    const x = X0 + ((X1 - X0) * i) / n;
    const v = g(x) - c;
    if (Number.isFinite(pv) && Number.isFinite(v)) {
      if (v === 0) out.push(x);
      else if (pv * v < 0 && Math.abs(v - pv) < 2) {
        let lo = px;
        let hi = x;
        for (let j = 0; j < 50; j++) {
          const m = (lo + hi) / 2;
          if ((g(lo) - c) * (g(m) - c) <= 0) hi = m;
          else lo = m;
        }
        out.push((lo + hi) / 2);
      }
    }
    px = x;
    pv = v;
  }
  return out.filter((x, i) => i === 0 || Math.abs(x - out[i - 1]) > 1e-3).slice(0, 6);
}

export default function FunctionSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fn: 1, a: 1, b: 1, h: 0, k: 0, c: 2, inverse: 0 });
  const B = BASES[p.fn] ?? BASES[0];
  const g = (x: number) => p.a * B.f(p.b * (x - p.h)) + p.k;
  const sols = solve(g, p.c);
  const sgn = (v: number) => (v < 0 ? "−" : "+");
  const xs = p.h === 0 ? "x" : `x ${sgn(-p.h)} ${Math.abs(p.h).toFixed(1)}`;
  const inner = p.b === 1 ? xs : p.h === 0 ? `${p.b.toFixed(1)}x` : `${p.b.toFixed(1)}(${xs})`;
  const core = B.name === "|x|" ? `|${inner}|` : inner === "x" ? B.tex : B.tex.replace("x", `(${inner})`);
  const lead = p.a === 1 ? "" : p.a === -1 ? "−" : `${p.a.toFixed(1)}·`;
  const formula = `y = ${lead}${core}${p.k === 0 ? "" : ` ${sgn(p.k)} ${Math.abs(p.k).toFixed(1)}`}`;

  return (
    <SimFrame
      title="Function explorer"
      model="exact"
      assumptions={[
        "The curve is y = a·f(b(x − h)) + k for the chosen base function f.",
        "Solutions of a·f(b(x − h)) + k = c are found numerically on −6 ≤ x ≤ 6 and shown to three decimals.",
        "The inverse is drawn by reflecting the curve in y = x; it is a function only where the original passes the horizontal-line test.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Curve", value: formula },
        { label: `Solutions of y = ${p.c.toFixed(1)}`, value: sols.length ? sols.map((x) => f3(x, 3)).join(", ") : "none on screen", accent: true },
        { label: "Number of solutions", value: String(sols.length) },
        { label: "y at x = 0", value: f3(g(0)) },
      ]}
      onPointer={(_px, py, w, hh, kind) => {
        if (kind === "up") return;
        const ax = axes(w, hh, X0, X1, -6, 6);
        set("c", Math.max(-5, Math.min(5, +ax.invY(py).toFixed(1))));
      }}
      draw={(ctx, w, hh) => {
        const ax = axes(w, hh, X0, X1, -6, 6);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });
        if (p.inverse) {
          plotFn(ctx, ax, (x) => x, INK.fg3, 1, [3, 4]);
          // Reflection: plot parametric (g(t), t).
          ctx.save();
          ctx.strokeStyle = INK.cool;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          let pen = false;
          for (let i = 0; i <= 1200; i++) {
            const t = X0 + ((X1 - X0) * i) / 1200;
            const y = g(t);
            if (!Number.isFinite(y) || Math.abs(y) > 12) {
              pen = false;
              continue;
            }
            if (pen) ctx.lineTo(ax.X(y), ax.Y(t));
            else ctx.moveTo(ax.X(y), ax.Y(t));
            pen = true;
          }
          ctx.stroke();
          ctx.restore();
          label(ctx, "— inverse (reflected in y = x)", ax.left + 14, ax.top + 42, INK.cool);
        }
        plotFn(ctx, ax, (x) => B.f(x), "rgba(242,241,238,.22)", 1, [2, 3]);
        plotFn(ctx, ax, g, INK.fg, 1.8);
        plotFn(ctx, ax, () => p.c, INK.accent, 1, [5, 4]);
        for (const x of sols) {
          ctx.beginPath();
          ctx.arc(ax.X(x), ax.Y(p.c), 4, 0, Math.PI * 2);
          ctx.fillStyle = "#000";
          ctx.fill();
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.save();
          ctx.strokeStyle = "rgba(232,180,126,.35)";
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(ax.X(x), ax.Y(p.c));
          ctx.lineTo(ax.X(x), ax.Y(0));
          ctx.stroke();
          ctx.restore();
        }
        label(ctx, `— ${formula}`, ax.left + 14, ax.top + 14, INK.fg);
        label(ctx, `- - base ${B.tex}    - - y = c`, ax.left + 14, ax.top + 28, INK.fg3);
      }}
    />
  );
}
