"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, f3, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Riemann sums and the accumulation function. Mode 0 approximates ∫ₐᵇ f by
 * n strips; mode 1 draws A(x) = ∫ₐˣ f and its tangent at b, whose slope is f(b).
 * Exact integrals come from closed-form antiderivatives.
 */

const FNS = [
  { name: "x²", f: (x: number) => x * x, F: (x: number) => (x * x * x) / 3, y: [-1, 9.5] },
  { name: "sin x", f: Math.sin, F: (x: number) => -Math.cos(x), y: [-1.4, 1.6] },
  { name: "4 − x²", f: (x: number) => 4 - x * x, F: (x: number) => 4 * x - (x * x * x) / 3, y: [-5.5, 4.8] },
  { name: "1/(1+x²)", f: (x: number) => 1 / (1 + x * x), F: Math.atan, y: [-0.3, 1.3] },
  { name: "2x·cos(x²)", f: (x: number) => 2 * x * Math.cos(x * x), F: (x: number) => Math.sin(x * x), y: [-6.5, 6.5] },
];

const RULES = ["Left", "Right", "Midpoint", "Trapezoid"];

const SPECS: ParamSpec[] = [
  { key: "mode", label: "Show", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Riemann sum" }, { value: 1, label: "Accumulation A(x)" }] },
  { key: "fn", label: "Integrand f(x)", min: 0, max: FNS.length - 1, step: 1, options: FNS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "rule", label: "Rule", min: 0, max: 3, step: 1, options: RULES.map((r, i) => ({ value: i, label: r })) },
  { key: "n", label: "Strips n", min: 1, max: 100, step: 1, format: (v) => `n = ${v}` },
  { key: "a", label: "Lower limit a", min: -1, max: 3, step: 0.1, format: (v) => `a = ${v.toFixed(1)}` },
  { key: "b", label: "Upper limit b", min: -1, max: 3, step: 0.1, format: (v) => `b = ${v.toFixed(1)}` },
];

export function riemann(f: (x: number) => number, a: number, b: number, n: number, rule: number): number {
  const dx = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx;
    const x1 = x0 + dx;
    s += rule === 0 ? f(x0) : rule === 1 ? f(x1) : rule === 2 ? f((x0 + x1) / 2) : (f(x0) + f(x1)) / 2;
  }
  return s * dx;
}

export default function RiemannSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mode: 0, fn: 0, rule: 2, n: 6, a: 0, b: 2 });
  const F = FNS[p.fn] ?? FNS[0];
  const exact = F.F(p.b) - F.F(p.a);
  const approx = riemann(F.f, p.a, p.b, p.n, p.rule);
  const A = (x: number) => F.F(x) - F.F(p.a);
  const accum = p.mode === 1;

  const readouts = accum
    ? [
        { label: "A(b) = area from a to b", value: f3(exact, 4), accent: true },
        { label: "f(b)", value: f3(F.f(p.b), 4) },
        { label: "Slope of A at b", value: f3((A(p.b + 1e-4) - A(p.b - 1e-4)) / 2e-4, 4) },
        { label: "So A′(x) = f(x)", value: "FTC part 1" },
      ]
    : [
        { label: `${RULES[p.rule]} sum, n = ${p.n}`, value: f3(approx, 5), accent: true },
        { label: "Exact ∫ f dx", value: f3(exact, 5) },
        { label: "Error", value: sig(approx - exact, 3) },
        { label: "Δx", value: f3((p.b - p.a) / p.n, 4) },
      ];

  return (
    <SimFrame
      title={accum ? "Accumulating area" : "Riemann sums"}
      model="exact"
      assumptions={[
        "Exact integrals use closed-form antiderivatives: F(b) − F(a).",
        "Area below the axis counts as negative (signed area).",
        "If b < a, Δx is negative and the integral changes sign.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      onPointer={(px, _py, w, h, kind) => {
        if (kind === "up") return;
        const ax = axes(w, h, -1.2, 3.2, F.y[0], F.y[1]);
        set("b", Math.max(-1, Math.min(3, Math.round(ax.invX(px) * 10) / 10)));
      }}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, -1.2, 3.2, F.y[0], F.y[1]);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });
        const fill = (v: number) => (v >= 0 ? "rgba(232,180,126,.28)" : "rgba(220,143,128,.28)");
        if (!accum) {
          const dx = (p.b - p.a) / p.n;
          for (let i = 0; i < p.n; i++) {
            const x0 = p.a + i * dx;
            const x1 = x0 + dx;
            ctx.beginPath();
            if (p.rule === 3) {
              ctx.moveTo(ax.X(x0), ax.Y(0));
              ctx.lineTo(ax.X(x0), ax.Y(F.f(x0)));
              ctx.lineTo(ax.X(x1), ax.Y(F.f(x1)));
              ctx.lineTo(ax.X(x1), ax.Y(0));
            } else {
              const hgt = p.rule === 0 ? F.f(x0) : p.rule === 1 ? F.f(x1) : F.f((x0 + x1) / 2);
              ctx.rect(ax.X(Math.min(x0, x1)), ax.Y(Math.max(0, hgt)), Math.abs(ax.X(x1) - ax.X(x0)), Math.abs(ax.Y(hgt) - ax.Y(0)));
            }
            const mid = F.f((x0 + x1) / 2);
            ctx.fillStyle = fill(dx >= 0 ? mid : -mid);
            ctx.fill();
            if (p.n <= 60) {
              ctx.strokeStyle = "rgba(232,180,126,.7)";
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }
          plotFn(ctx, ax, F.f, INK.fg, 1.8);
          label(ctx, `— f(x) = ${F.name}`, ax.left + 40, ax.top + 14, INK.fg);
          label(ctx, "▮ strips: positive / negative", ax.left + 40, ax.top + 28, INK.accent);
        } else {
          // Fine shading of the exact area.
          const steps = 200;
          for (let i = 0; i < steps; i++) {
            const x0 = p.a + ((p.b - p.a) * i) / steps;
            const x1 = p.a + ((p.b - p.a) * (i + 1)) / steps;
            const v = F.f((x0 + x1) / 2);
            ctx.fillStyle = fill(p.b >= p.a ? v : -v);
            ctx.fillRect(ax.X(Math.min(x0, x1)), ax.Y(Math.max(0, v)), Math.abs(ax.X(x1) - ax.X(x0)) + 0.5, Math.abs(ax.Y(v) - ax.Y(0)));
          }
          plotFn(ctx, ax, F.f, INK.fg2, 1.4);
          plotFn(ctx, ax, A, INK.cool, 2);
          const s = F.f(p.b);
          plotFn(ctx, ax, (x) => (Math.abs(x - p.b) < 0.6 ? A(p.b) + s * (x - p.b) : NaN), INK.fg, 1, [4, 3]);
          ctx.beginPath();
          ctx.arc(ax.X(p.b), ax.Y(A(p.b)), 4, 0, Math.PI * 2);
          ctx.fillStyle = INK.cool;
          ctx.fill();
          label(ctx, `— f(x) = ${F.name}`, ax.left + 40, ax.top + 14, INK.fg2);
          label(ctx, "— A(x) = ∫ₐˣ f(t) dt", ax.left + 40, ax.top + 28, INK.cool);
          label(ctx, "-- tangent to A at b: slope f(b)", ax.left + 40, ax.top + 42, INK.fg);
        }
        ctx.strokeStyle = INK.line2;
        ctx.setLineDash([3, 3]);
        for (const [x, t] of [[p.a, "a"], [p.b, "b"]] as const) {
          ctx.beginPath();
          ctx.moveTo(ax.X(x), ax.top);
          ctx.lineTo(ax.X(x), ax.top + ax.height);
          ctx.stroke();
          label(ctx, t, ax.X(x) + 4, ax.top + ax.height - 6, INK.fg2);
        }
        ctx.setLineDash([]);
      }}
    />
  );
}
