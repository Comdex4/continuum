"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Finite-difference derivative estimates and their error as a function of the
 * step h, computed in real IEEE double (float64) or emulated single (float32,
 * via Math.fround after every operation). Shows truncation error falling as
 * h^p and round-off error growing as ε/h until they meet.
 */

const FNS = [
  { name: "sin x", f: Math.sin, d1: Math.cos, d2: (x: number) => -Math.sin(x) },
  { name: "eˣ", f: Math.exp, d1: Math.exp, d2: Math.exp },
  { name: "x³", f: (x: number) => x * x * x, d1: (x: number) => 3 * x * x, d2: (x: number) => 6 * x },
];
const SCHEMES = [
  { name: "Forward  (f(x+h) − f(x))/h", order: 1, second: false },
  { name: "Backward  (f(x) − f(x−h))/h", order: 1, second: false },
  { name: "Central  (f(x+h) − f(x−h))/2h", order: 2, second: false },
  { name: "Second derivative  (f₊ − 2f + f₋)/h²", order: 2, second: true },
  { name: "Fourth-order central (5-point)", order: 4, second: false },
];

const SPECS: ParamSpec[] = [
  { key: "fn", label: "Function", min: 0, max: FNS.length - 1, step: 1, options: FNS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "x0", label: "Point x₀", min: 0.2, max: 2, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "logh", label: "Step size h", min: -15, max: 0, step: 0.25, format: (v) => `h = 10^${v.toFixed(2)} ≈ ${sig(10 ** v, 2)}` },
  { key: "scheme", label: "Difference formula", min: 0, max: SCHEMES.length - 1, step: 1, options: SCHEMES.map((s, i) => ({ value: i, label: s.name })) },
  { key: "prec", label: "Arithmetic", min: 0, max: 1, step: 1, options: [{ value: 0, label: "float64 (NumPy default, ε ≈ 2.2×10⁻¹⁶)" }, { value: 1, label: "float32 (ε ≈ 1.2×10⁻⁷)" }] },
];

export const EPS = [2 ** -52, 2 ** -23];

/** Evaluate a difference formula at step h with float64 or emulated float32 arithmetic. */
export function fdEstimate(fn: number, scheme: number, x: number, h: number, prec: number) {
  const r = prec === 1 ? Math.fround : (v: number) => v;
  const f = (t: number) => r(FNS[fn].f(r(t)));
  const X = r(x);
  const H = r(h);
  const xp = r(X + H);
  const xm = r(X - H);
  // Use the step actually represented in the grid points (what a careful code does implicitly).
  switch (scheme) {
    case 0:
      return r(r(f(xp) - f(X)) / H);
    case 1:
      return r(r(f(X) - f(xm)) / H);
    case 2:
      return r(r(f(xp) - f(xm)) / r(2 * H));
    case 3:
      return r(r(r(f(xp) - r(2 * f(X))) + f(xm)) / r(H * H));
    default: {
      const xpp = r(X + r(2 * H));
      const xmm = r(X - r(2 * H));
      return r(r(r(r(-f(xpp) + r(8 * f(xp))) - r(8 * f(xm))) + f(xmm)) / r(12 * H));
    }
  }
}

export default function FiniteDifferenceSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fn: 0, x0: 1, logh: -2, scheme: 0, prec: 0 });
  const F = FNS[p.fn];
  const S = SCHEMES[p.scheme];
  const h = 10 ** p.logh;
  const exact = S.second ? F.d2(p.x0) : F.d1(p.x0);
  const approx = fdEstimate(p.fn, p.scheme, p.x0, h, p.prec);
  const err = Math.abs(approx - exact);
  const eps = EPS[p.prec];
  const hOpt = S.second ? eps ** 0.25 : eps ** (1 / (S.order + 1));

  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let lh = -15; lh <= 0.001; lh += 0.05) {
      const e = Math.abs(fdEstimate(p.fn, p.scheme, p.x0, 10 ** lh, p.prec) - exact);
      pts.push([lh, Math.log10(Math.max(e, 1e-18))]);
    }
    return pts;
  }, [p.fn, p.scheme, p.x0, p.prec, exact]);
  const best = curve.reduce((a, b) => (b[1] < a[1] ? b : a));

  return (
    <SimFrame
      title="Finite differences: truncation versus round-off"
      model="exact"
      height={420}
      assumptions={[
        "Every value is really computed: float64 uses the browser's IEEE double arithmetic, the same as a NumPy float64 array; float32 is emulated by rounding after every operation.",
        "Truncation error (from the Taylor series) falls like h^p, where p is the formula's order.",
        "Round-off error grows like ε·|f|/h (or ε·|f|/h² for the second derivative), because nearly equal numbers are subtracted.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: S.second ? "Estimate of f″(x₀)" : "Estimate of f′(x₀)", value: sig(approx, 10) },
        { label: "Exact value", value: sig(exact, 10) },
        { label: "Absolute error", value: sig(err, 3), accent: true },
        { label: "Formula order p", value: `${S.order} (error ∝ h^${S.order} while truncation dominates)` },
        { label: "Best h on this curve", value: `≈ 10^${best[0].toFixed(1)} (estimate ε^(1/${S.second ? 4 : S.order + 1}) ≈ ${sig(hOpt, 2)}), error ≈ ${sig(10 ** best[1], 2)}` },
      ]}
      draw={(ctx, w, h0) => {
        // --- Top: the function and the stencil ---
        const topH = Math.round(h0 * 0.42);
        const a1 = axes(w, topH, p.x0 - 1.2, p.x0 + 1.2, 0, 1, { l: 50, r: 16, t: 14, b: 22 });
        let lo = Infinity;
        let hi = -Infinity;
        for (let i = 0; i <= 60; i++) {
          const v = F.f(a1.x0 + ((a1.x1 - a1.x0) * i) / 60);
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
        const pad = (hi - lo) * 0.15 + 1e-6;
        const A = axes(w, topH, a1.x0, a1.x1, lo - pad, hi + pad, { l: 50, r: 16, t: 14, b: 22 });
        drawGrid(ctx, A, { xLabel: "x", yLabel: `f(x) = ${F.name}` });
        plotFn(ctx, A, F.f, INK.fg, 1.6);
        // Stencil points (only meaningful to draw when h is visible)
        const hv = Math.min(h, 1);
        const offs = p.scheme === 0 ? [0, 1] : p.scheme === 1 ? [-1, 0] : p.scheme === 4 ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
        ctx.fillStyle = INK.accent;
        for (const o of offs) {
          const x = p.x0 + o * hv;
          ctx.beginPath();
          ctx.arc(A.X(x), A.Y(F.f(x)), 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!S.second && Number.isFinite(approx)) {
          const y0 = F.f(p.x0);
          plotFn(ctx, A, (x) => y0 + exact * (x - p.x0), INK.fg3, 1, [4, 4]);
          plotFn(ctx, A, (x) => y0 + approx * (x - p.x0), INK.accent, 1.4);
          label(ctx, "— slope from the formula", A.left + 6, A.top + 22, INK.accent);
          label(ctx, "- - true tangent", A.left + 6, A.top + 36, INK.fg3);
        }
        if (h < 0.02) label(ctx, `h = ${sig(h, 2)}: the stencil points sit on top of each other at this scale`, A.left + A.width - 4, A.top + A.height - 6, INK.fg3, "right");

        // --- Bottom: log–log error curve ---
        ctx.save();
        ctx.translate(0, topH + 8);
        const B = axes(w, h0 - topH - 8, -15, 0, -17, 1, { l: 50, r: 16, t: 14, b: 30 });
        drawGrid(ctx, B, { xLabel: "log₁₀ h", yLabel: "log₁₀ |error|" });
        // Reference lines: truncation slope p and round-off slope −1 (or −2)
        const e0 = curve[curve.length - 1][1];
        ctx.save();
        ctx.beginPath();
        ctx.rect(B.left, B.top, B.width, B.height);
        ctx.clip();
        plotFn(ctx, B, (lh) => e0 + S.order * lh, INK.cool, 1, [5, 4]);
        const fx = Math.abs(F.f(p.x0)) || 1;
        const k = S.second ? 2 : 1;
        plotFn(ctx, B, (lh) => Math.log10(eps * fx) - k * lh, INK.bad, 1, [5, 4]);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        curve.forEach(([lh, le], i) => (i ? ctx.lineTo(B.X(lh), B.Y(le)) : ctx.moveTo(B.X(lh), B.Y(le))));
        ctx.stroke();
        ctx.restore();
        const le = Math.log10(Math.max(err, 1e-18));
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(B.X(p.logh), B.Y(Math.min(1, le)), 5, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, `- - truncation ∝ h^${S.order}`, B.left + B.width - 6, B.top + 14, INK.cool, "right");
        label(ctx, `- - round-off ∝ ε/h${S.second ? "²" : ""}`, B.left + B.width - 6, B.top + 28, INK.bad, "right");
        label(ctx, "● current h", B.left + B.width - 6, B.top + 42, INK.fg, "right");
        ctx.restore();
      }}
    />
  );
}
