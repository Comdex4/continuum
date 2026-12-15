"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, f3, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Taylor polynomials of degree n about x = a, with the error at a chosen
 * point. Derivatives are exact closed forms for each function.
 */

const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));

const FNS = [
  { name: "sin x", f: Math.sin, d: (k: number, a: number) => [Math.sin, Math.cos, (x: number) => -Math.sin(x), (x: number) => -Math.cos(x)][k % 4](a), view: [-7, 7, -2.5, 2.5], dom: [-7, 7] },
  { name: "eˣ", f: Math.exp, d: (_k: number, a: number) => Math.exp(a), view: [-4, 3, -1, 12], dom: [-4, 3] },
  { name: "cos x", f: Math.cos, d: (k: number, a: number) => [Math.cos, (x: number) => -Math.sin(x), (x: number) => -Math.cos(x), Math.sin][k % 4](a), view: [-7, 7, -2.5, 2.5], dom: [-7, 7] },
  {
    name: "ln(1+x)",
    f: (x: number) => (x > -1 ? Math.log(1 + x) : NaN),
    d: (k: number, a: number) => (k === 0 ? Math.log(1 + a) : ((-1) ** (k + 1) * fact(k - 1)) / (1 + a) ** k),
    view: [-1, 3, -3, 2],
    dom: [-0.9, 2],
  },
  {
    name: "1/(1−x)",
    f: (x: number) => (Math.abs(1 - x) < 1e-9 ? NaN : 1 / (1 - x)),
    d: (k: number, a: number) => fact(k) / (1 - a) ** (k + 1),
    view: [-2, 2, -3, 8],
    dom: [-0.9, 0.9],
  },
];

const SPECS: ParamSpec[] = [
  { key: "fn", label: "Function", min: 0, max: FNS.length - 1, step: 1, options: FNS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "n", label: "Degree n", min: 0, max: 12, step: 1, format: (v) => `n = ${v}` },
  { key: "a", label: "Centre a", min: -2, max: 2, step: 0.1, format: (v) => `a = ${v.toFixed(1)}` },
  { key: "x", label: "Evaluate at x", min: -3, max: 3, step: 0.05, format: (v) => `x = ${v.toFixed(2)}` },
];

export default function TaylorSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fn: 0, n: 1, a: 0, x: 0.5 });
  const F = FNS[p.fn] ?? FNS[0];
  const a = Math.max(F.dom[0], Math.min(F.dom[1], p.a));
  const coeffs = Array.from({ length: p.n + 1 }, (_, k) => F.d(k, a) / fact(k));
  const T = (x: number) => coeffs.reduce((s, c, k) => s + c * (x - a) ** k, 0);
  const exact = F.f(p.x);
  const approx = T(p.x);

  return (
    <SimFrame
      title="Taylor polynomials"
      model="exact"
      assumptions={[
        "Tₙ(x) = Σ f⁽ᵏ⁾(a)(x − a)ᵏ / k! for k = 0…n, with exact derivatives.",
        "ln(1+x) and 1/(1−x) only converge for |x − a| less than the distance to their singularity at x = −1 or x = 1.",
        "The centre is clamped to where the function is defined.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `f(${p.x.toFixed(2)})`, value: f3(exact, 6) },
        { label: `T${p.n}(${p.x.toFixed(2)})`, value: f3(approx, 6), accent: true },
        { label: "Error", value: sig(approx - exact, 3) },
        { label: "Linear part (n = 1)", value: `${f3(F.d(0, a), 3)} + ${f3(F.d(1, a), 3)}(x − ${a.toFixed(1)})` },
      ]}
      onPointer={(px, _py, w, h, kind) => {
        if (kind === "up") return;
        const ax = axes(w, h, F.view[0], F.view[1], F.view[2], F.view[3]);
        set("x", Math.max(-3, Math.min(3, +ax.invX(px).toFixed(2))));
      }}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, F.view[0], F.view[1], F.view[2], F.view[3]);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });
        plotFn(ctx, ax, F.f, INK.fg, 1.8);
        plotFn(ctx, ax, T, INK.accent, 1.6);
        ctx.beginPath();
        ctx.arc(ax.X(a), ax.Y(F.f(a)), 4, 0, Math.PI * 2);
        ctx.fillStyle = INK.fg;
        ctx.fill();
        label(ctx, "a", ax.X(a) + 6, ax.Y(F.f(a)) + 14, INK.fg2);
        if (Number.isFinite(exact) && Number.isFinite(approx)) {
          ctx.strokeStyle = INK.bad;
          ctx.beginPath();
          ctx.moveTo(ax.X(p.x), ax.Y(exact));
          ctx.lineTo(ax.X(p.x), ax.Y(Math.max(F.view[2], Math.min(F.view[3], approx))));
          ctx.stroke();
        }
        label(ctx, `— ${F.name}`, ax.left + 40, ax.top + 14, INK.fg);
        label(ctx, `— Taylor polynomial, degree ${p.n}`, ax.left + 40, ax.top + 28, INK.accent);
        label(ctx, "| error at x", ax.left + 40, ax.top + 42, INK.bad);
      }}
    />
  );
}
