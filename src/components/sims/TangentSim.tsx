"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, f3, type SimProps, type ParamSpec } from "./SimFrame";

const FNS = [
  { name: "x²", f: (x: number) => x * x, d: (x: number) => 2 * x, y: [-1.5, 6.5] },
  { name: "sin x", f: Math.sin, d: Math.cos, y: [-1.8, 1.8] },
  { name: "x³ − 3x", f: (x: number) => x ** 3 - 3 * x, d: (x: number) => 3 * x * x - 3, y: [-4.5, 4.5] },
  { name: "eˣ / 4", f: (x: number) => Math.exp(x) / 4, d: (x: number) => Math.exp(x) / 4, y: [-0.8, 4.5] },
  { name: "sin(x²)", f: (x: number) => Math.sin(x * x), d: (x: number) => 2 * x * Math.cos(x * x), y: [-1.8, 1.8] },
  { name: "x sin x", f: (x: number) => x * Math.sin(x), d: (x: number) => Math.sin(x) + x * Math.cos(x), y: [-2.5, 2.5] },
  { name: "x / (1 + x²)", f: (x: number) => x / (1 + x * x), d: (x: number) => (1 - x * x) / (1 + x * x) ** 2, y: [-0.9, 0.9] },
];

const SPECS: ParamSpec[] = [
  { key: "fn", label: "Function", min: 0, max: FNS.length - 1, step: 1, options: FNS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "x", label: "Point P", min: -2.5, max: 2.5, step: 0.01, format: (v) => `x = ${v.toFixed(2)}` },
  { key: "h", label: "Step h", min: -2, max: 2, step: 0.001, format: (v) => `h = ${v.toFixed(3)}` },
];

export default function TangentSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fn: 0, x: 1, h: 1.5 });
  const F = FNS[p.fn] ?? FNS[0];
  const h = Math.abs(p.h) < 1e-4 ? 1e-4 : p.h;
  const secant = (F.f(p.x + h) - F.f(p.x)) / h;
  const exact = F.d(p.x);

  return (
    <SimFrame
      title="Secant → tangent"
      model="exact"
      assumptions={["f is differentiable at P.", "The secant slope is the difference quotient [f(x+h) − f(x)] / h.", "The tangent slope is the exact derivative f′(x), computed analytically."]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "f(x)", value: f3(F.f(p.x)) },
        { label: "Secant slope", value: f3(secant, 4) },
        { label: "Tangent slope f′(x)", value: f3(exact, 4), accent: true },
        { label: "Difference", value: f3(secant - exact, 4) },
      ]}
      onPointer={(px, _py, w, hgt, kind) => {
        if (kind === "up") return;
        const a = axes(w, hgt, -3, 3, F.y[0], F.y[1]);
        set("x", Math.max(-2.5, Math.min(2.5, +a.invX(px).toFixed(2))));
      }}
      draw={(ctx, w, hh) => {
        const a = axes(w, hh, -3, 3, F.y[0], F.y[1]);
        drawGrid(ctx, a, { xLabel: "x", yLabel: "f(x)" });
        plotFn(ctx, a, F.f, INK.fg, 1.6);
        const x0 = p.x;
        const y0 = F.f(x0);
        const x1 = x0 + h;
        const y1 = F.f(x1);
        // Secant
        plotFn(ctx, a, (x) => y0 + secant * (x - x0), "rgba(157,182,212,.75)", 1);
        // Tangent
        plotFn(ctx, a, (x) => y0 + exact * (x - x0), INK.accent, 1.2, [5, 4]);
        // Rise / run
        ctx.save();
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(a.X(x0), a.Y(y0));
        ctx.lineTo(a.X(x1), a.Y(y0));
        ctx.lineTo(a.X(x1), a.Y(y1));
        ctx.stroke();
        ctx.restore();
        label(ctx, "h", (a.X(x0) + a.X(x1)) / 2, a.Y(y0) + 14, INK.fg3, "center");
        for (const [x, y, c, l] of [
          [x0, y0, INK.fg, "P"],
          [x1, y1, INK.cool, "Q"],
        ] as const) {
          ctx.beginPath();
          ctx.arc(a.X(x), a.Y(y), 4, 0, Math.PI * 2);
          ctx.fillStyle = "#000";
          ctx.fill();
          ctx.strokeStyle = c;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          label(ctx, l, a.X(x) + 8, a.Y(y) - 8, c);
        }
        label(ctx, "— secant", a.left + 8, a.top + 26, INK.cool);
        label(ctx, "- - tangent", a.left + 8, a.top + 40, INK.accent);
      }}
      extra={
        <button className="btn btn-sm w-full" onClick={() => {
          const start = p.h || 1.5;
          const t0 = performance.now();
          const step = () => {
            const k = Math.min(1, (performance.now() - t0) / 2200);
            set("h", +(start * (1 - k) ** 3).toFixed(4) || 0.001);
            if (k < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }}>
          Animate h → 0
        </button>
      }
    />
  );
}
