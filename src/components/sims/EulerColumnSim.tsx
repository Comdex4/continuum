"use client";

import { SimFrame, useParams, label, axes, drawGrid, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * An ideal (perfectly straight, centrally loaded, linear elastic) solid round column. The
 * Euler load π²EI/(KL)² is compared with the squash load σ_y·A, and the column is placed on
 * the critical-stress-against-slenderness chart.
 */

const MU_FP = 4.493409457909064; // first root of tan μ = μ (fixed–pinned)

export const END_CONDITIONS = [
  { name: "Pinned–pinned", K: 1 },
  { name: "Fixed–free", K: 2 },
  { name: "Fixed–pinned", K: Math.PI / MU_FP },
  { name: "Fixed–fixed", K: 0.5 },
];

const MATERIALS = [
  { name: "Structural steel", E: 200, sy: 250 },
  { name: "Aluminium 6061-T6", E: 69, sy: 276 },
  { name: "Titanium Ti-6Al-4V", E: 114, sy: 880 },
];

const SPECS: ParamSpec[] = [
  { key: "ends", label: "End conditions (base–top)", min: 0, max: 3, step: 1, options: END_CONDITIONS.map((e, i) => ({ value: i, label: `${e.name}, K = ${e.K.toFixed(2)}` })) },
  { key: "L", label: "Length L", min: 0.2, max: 6, step: 0.1, unit: "m", format: (v) => `${v.toFixed(1)} m` },
  { key: "d", label: "Diameter d (solid round)", min: 10, max: 150, step: 1, unit: "mm", format: (v) => `${v} mm` },
  { key: "mat", label: "Material", min: 0, max: 2, step: 1, options: MATERIALS.map((m, i) => ({ value: i, label: `${m.name} (E ${m.E} GPa, σ_y ${m.sy} MPa)` })) },
];

/** First buckling mode for each end condition, s = 0 at the base, normalised to peak 1. */
function modeShape(ends: number, s: number): number {
  switch (ends) {
    case 1:
      return 1 - Math.cos((Math.PI * s) / 2);
    case 2: {
      const y = Math.sin(MU_FP * s) - MU_FP * Math.cos(MU_FP * s) + MU_FP * (1 - s);
      return y / (2 * Math.PI); // the peak of this shape is 2π, at s ≈ 0.6
    }
    case 3:
      return (1 - Math.cos(2 * Math.PI * s)) / 2;
    default:
      return Math.sin(Math.PI * s);
  }
}

export function columnCapacity(ends: number, Lm: number, dmm: number, EGPa: number, syMPa: number) {
  const K = END_CONDITIONS[ends]?.K ?? 1;
  const A = (Math.PI * dmm * dmm) / 4;
  const I = (Math.PI * dmm ** 4) / 64;
  const r = Math.sqrt(I / A); // = d/4
  const Le = K * Lm * 1000;
  const lambda = Le / r;
  const E = EGPa * 1000;
  const Pcr = (Math.PI ** 2 * E * I) / (Le * Le) / 1000; // kN
  const Py = (syMPa * A) / 1000; // kN
  const lambdaC = Math.PI * Math.sqrt(E / syMPa);
  return { K, A, I, r, Le, lambda, Pcr, Py, lambdaC, euler: Pcr < Py };
}

export default function EulerColumnSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { ends: 0, L: 2.5, d: 40, mat: 0 });
  const m = MATERIALS[p.mat] ?? MATERIALS[0];
  const c = columnCapacity(p.ends, p.L, p.d, m.E, m.sy);
  const fail = Math.min(c.Pcr, c.Py);
  const nearTransition = c.lambda > 0.5 * c.lambdaC && c.lambda < 1.5 * c.lambdaC;

  return (
    <SimFrame
      title="Euler column: buckling or yielding?"
      model="exact"
      height={400}
      assumptions={[
        "Ideal column: perfectly straight, load exactly on the axis, linear elastic up to a sharp yield stress, no residual stresses.",
        "Euler load P_cr = π²EI/(KL)² with the theoretical effective-length factors K (fixed–pinned K = 0.699 from tan μ = μ). Real end fixity is never perfect, so codes use larger K.",
        "Squash load P_y = σ_y·A. The ideal model predicts failure at the smaller of the two.",
        "Real columns near the transition slenderness fail below both curves, because imperfections and residual stresses interact with yield; design codes use reduced curves (Johnson, Perry–Robertson) that are not modelled here.",
        "The drawn mode shape is the first buckling mode; its amplitude is arbitrary (linear theory fixes the shape, not the size).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Effective length KL", value: `${sig(c.Le / 1000, 3)} m (K = ${c.K.toFixed(3)})` },
        { label: "I, radius of gyration r", value: `${sig(c.I, 4)} mm⁴, ${sig(c.r, 3)} mm` },
        { label: "Slenderness KL/r", value: `${sig(c.lambda, 3)} (transition π√(E/σ_y) = ${sig(c.lambdaC, 3)})` },
        { label: "Euler load P_cr", value: `${sig(c.Pcr, 4)} kN` },
        { label: "Squash load σ_y·A", value: `${sig(c.Py, 4)} kN` },
        { label: "Ideal failure load", value: `${sig(fail, 4)} kN: ${c.euler ? "buckling governs" : "yielding governs"}${nearTransition ? " (near transition: real columns fail lower)" : ""}`, accent: true },
      ]}
      draw={(ctx, w, h) => {
        // ── Column ───────────────────────────────────────────────────
        const cx = w * 0.17;
        const top = 40;
        const bot = h - 40;
        const amp = Math.min(w * 0.08, 40);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(cx, bot);
        ctx.lineTo(cx, top);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = c.euler ? INK.bad : INK.accent;
        ctx.lineWidth = Math.max(2, Math.min(10, p.d / 10));
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const s = i / 60;
          const x = cx + amp * modeShape(p.ends, s) * (c.euler ? 1 : 0.25);
          const y = bot - (bot - top) * s;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        const fixedBase = p.ends !== 0;
        const topKind = p.ends === 1 ? "free" : p.ends === 3 ? "fixed" : "pin";
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(cx - 24, bot + (fixedBase ? 0 : 12));
        ctx.lineTo(cx + 24, bot + (fixedBase ? 0 : 12));
        ctx.stroke();
        if (!fixedBase) {
          ctx.beginPath();
          ctx.moveTo(cx, bot);
          ctx.lineTo(cx - 8, bot + 12);
          ctx.lineTo(cx + 8, bot + 12);
          ctx.closePath();
          ctx.stroke();
        }
        const tx = cx + amp * modeShape(p.ends, 1) * (c.euler ? 1 : 0.25);
        if (topKind !== "free") {
          ctx.beginPath();
          ctx.moveTo(tx - 24, top - (topKind === "pin" ? 12 : 0));
          ctx.lineTo(tx + 24, top - (topKind === "pin" ? 12 : 0));
          ctx.stroke();
          if (topKind === "pin") {
            ctx.beginPath();
            ctx.moveTo(tx, top);
            ctx.lineTo(tx - 8, top - 12);
            ctx.lineTo(tx + 8, top - 12);
            ctx.closePath();
            ctx.stroke();
          }
        }
        label(ctx, "P ↓", tx + 10, top - 18, INK.fg);
        label(ctx, c.euler ? "buckles sideways" : "squashes (yield)", cx, h - 12, c.euler ? INK.bad : INK.accent, "center");
        // ── σ_cr against slenderness ─────────────────────────────────
        const lMax = 250;
        const sTop = 1.6 * m.sy;
        const A2 = axes(w, h, 0, lMax, 0, sTop, { l: w * 0.36 + 44, r: 16, t: 16, b: 30 });
        drawGrid(ctx, A2, { xLabel: "slenderness KL/r", yLabel: "critical stress (MPa)" });
        const euler = (lam: number) => (Math.PI ** 2 * m.E * 1000) / (lam * lam);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        let pen = false;
        for (let i = 1; i <= 300; i++) {
          const lam = (lMax * i) / 300;
          const s = euler(lam);
          if (s > sTop) continue;
          if (pen) ctx.lineTo(A2.X(lam), A2.Y(s));
          else ctx.moveTo(A2.X(lam), A2.Y(s));
          pen = true;
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(A2.X(c.lambdaC), A2.Y(0));
        ctx.lineTo(A2.X(c.lambdaC), A2.Y(sTop));
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 300; i++) {
          const lam = (lMax * i) / 300;
          const s = Math.min(m.sy, lam > 0 ? euler(lam) : Infinity);
          if (i === 0) ctx.moveTo(A2.X(lam), A2.Y(s));
          else ctx.lineTo(A2.X(lam), A2.Y(s));
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        label(ctx, "yield σ_y", A2.X(4), A2.Y(m.sy) - 6, INK.accent);
        label(ctx, "Euler π²E/λ²", A2.X(Math.min(lMax * 0.7, c.lambdaC * 1.6)) + 4, A2.Y(euler(Math.min(lMax * 0.7, c.lambdaC * 1.6))) - 6, INK.fg2);
        label(ctx, "λ_c", A2.X(c.lambdaC) + 4, A2.Y(sTop) + 12, INK.fg3);
        const lamPlot = Math.min(c.lambda, lMax);
        const sPlot = (fail * 1000) / c.A;
        ctx.fillStyle = c.euler ? INK.bad : INK.accent;
        ctx.beginPath();
        ctx.arc(A2.X(lamPlot), A2.Y(Math.min(sPlot, sTop)), 5, 0, Math.PI * 2);
        ctx.fill();
        if (c.lambda > lMax) label(ctx, `λ = ${sig(c.lambda, 3)} →`, A2.X(lMax) - 4, A2.Y(sPlot) - 10, INK.bad, "right");
      }}
    />
  );
}
