"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Prandtl's lifting-line theory solved by Glauert's method. With
 * y = −(b/2)cos θ and Γ = 2bV Σ A_n sin nθ (odd n, symmetric loading), the
 * monoplane equation Σ A_n sin nθ (nμ + sin θ) = μ α(θ) sin θ, μ = a₀c/(4b),
 * is collocated at N stations on the half-span and solved as a linear system.
 * Then C_L = πAR·A₁, C_Di = πAR Σ nA_n², e = 1/(1 + δ).
 */

const N = 24; // odd harmonics 1, 3, …, 2N − 1
const A0 = 2 * Math.PI; // section lift slope, per rad (thin airfoil)
const DEG = Math.PI / 180;

const SPECS: ParamSpec[] = [
  { key: "planform", label: "Planform", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Tapered" }, { value: 1, label: "Elliptical" }] },
  { key: "AR", label: "Aspect ratio AR = b²/S", min: 4, max: 14, step: 0.5, format: (v) => v.toFixed(1) },
  { key: "taper", label: "Taper ratio λ = c_tip/c_root", min: 0.1, max: 1, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "washout", label: "Washout (tip twisted nose-down)", min: 0, max: 6, step: 0.5, format: (v) => `${v.toFixed(1)}°` },
  { key: "alpha", label: "Root angle above zero lift α − α_L0", min: 1, max: 12, step: 0.5, format: (v) => `${v.toFixed(1)}°` },
];

/** Chord at θ for a wing of span 1 (lengths in units of the span). */
function chord(theta: number, AR: number, taper: number, elliptic: boolean) {
  const eta = Math.abs(Math.cos(theta));
  if (elliptic) return (4 / (Math.PI * AR)) * Math.sqrt(Math.max(0, 1 - eta * eta));
  const cr = 2 / (AR * (1 + taper));
  return cr * (1 - (1 - taper) * eta);
}

function solveLinear(M: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const a = M.map((row, i) => [...row, rhs[i]]);
  for (let k = 0; k < n; k++) {
    let piv = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[piv][k])) piv = i;
    [a[k], a[piv]] = [a[piv], a[k]];
    for (let i = k + 1; i < n; i++) {
      const f = a[i][k] / a[k][k];
      for (let j = k; j <= n; j++) a[i][j] -= f * a[k][j];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = a[i][n];
    for (let j = i + 1; j < n; j++) s -= a[i][j] * x[j];
    x[i] = s / a[i][i];
  }
  return x;
}

/** Glauert coefficients A_n (n = 1, 3, 5, …) for root angle α (rad) and linear washout (rad). */
export function liftingLine(AR: number, taper: number, elliptic: boolean, alpha: number, washout: number) {
  const M: number[][] = [];
  const rhs: number[] = [];
  for (let i = 1; i <= N; i++) {
    const th = (i * Math.PI) / (2 * N);
    const mu = (A0 * chord(th, AR, taper, elliptic)) / 4;
    const al = alpha - washout * Math.abs(Math.cos(th));
    const row: number[] = [];
    for (let k = 0; k < N; k++) {
      const n = 2 * k + 1;
      row.push(Math.sin(n * th) * (n * mu + Math.sin(th)));
    }
    M.push(row);
    rhs.push(mu * al * Math.sin(th));
  }
  const A = solveLinear(M, rhs);
  const CL = Math.PI * AR * A[0];
  let sum = 0;
  for (let k = 0; k < N; k++) sum += (2 * k + 1) * A[k] * A[k];
  const CDi = Math.PI * AR * sum;
  const delta = A[0] !== 0 ? sum / (A[0] * A[0]) - 1 : 0;
  return { A, CL, CDi, delta, e: 1 / (1 + delta) };
}

function series(A: number[], th: number, weighted: boolean) {
  let s = 0;
  for (let k = 0; k < A.length; k++) {
    const n = 2 * k + 1;
    s += (weighted ? n : 1) * A[k] * Math.sin(n * th);
  }
  return s;
}

export default function LiftingLineSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { planform: 0, AR: 8, taper: 1, washout: 0, alpha: 5 });
  const elliptic = p.planform === 1;
  const sol = useMemo(() => liftingLine(p.AR, p.taper, elliptic, p.alpha * DEG, elliptic ? 0 : p.washout * DEG), [p.AR, p.taper, p.alpha, p.washout, elliptic]);
  const slope = useMemo(() => liftingLine(p.AR, p.taper, elliptic, 1, 0).CL, [p.AR, p.taper, elliptic]);
  const ellSlope = A0 / (1 + A0 / (Math.PI * p.AR));
  const thetaOf = (eta: number) => Math.acos(Math.max(-1, Math.min(1, -eta)));
  const clRatio = (eta: number) => {
    const th = thetaOf(eta);
    const c = chord(th, p.AR, p.taper, elliptic);
    return c > 1e-6 ? (4 * series(sol.A, th, false)) / c / sol.CL : NaN;
  };
  const alphaI = (eta: number) => {
    const th = thetaOf(eta);
    return (series(sol.A, th, true) / Math.sin(th)) / DEG;
  };
  // Peak section c_l relative to C_L, searched on the half span (tips excluded for the elliptic planform).
  let peak = 0;
  let peakEta = 0;
  for (let i = 0; i <= 200; i++) {
    const eta = (i / 200) * (elliptic ? 0.98 : 0.995);
    const r = clRatio(eta);
    if (Number.isFinite(r) && r > peak) {
      peak = r;
      peakEta = eta;
    }
  }

  return (
    <SimFrame
      title="Lifting line: loading and induced drag"
      model="numerical"
      height={420}
      assumptions={[
        "Prandtl's lifting-line theory: an unswept wing of moderate to high aspect ratio, attached flow, small angles, incompressible.",
        "Thin-airfoil section lift slope a₀ = 2π per radian everywhere along the span; washout varies linearly from root to tip.",
        `Solved by Glauert's method with ${N} odd harmonics collocated on the half span; the elliptic case reproduces the closed-form results exactly.`,
        "Section lift coefficient shows where stall would begin; stall itself is not modelled.",
      ]}
      specs={elliptic ? SPECS.filter((s) => s.key !== "taper" && s.key !== "washout") : SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "C_L, C_Di", value: `${sig(sol.CL, 3)}, ${sig(sol.CDi, 3)}` },
        { label: "Span efficiency e = 1/(1 + δ)", value: `${sig(sol.e, 4)} (δ = ${sig(sol.delta, 2)})`, accent: true },
        { label: "Lift slope a (per rad)", value: `${sig(slope, 3)} (elliptic ${sig(ellSlope, 3)}, 2D 6.28)` },
        { label: "Peak section c_l / C_L", value: `${sig(peak, 3)} at ${sig(100 * peakEta, 2)}% semi-span` },
      ]}
      draw={(ctx, w, h) => {
        // --- Planform (full span, chord to scale) ---
        const top = 14;
        const pfH = 70;
        const left = 44;
        const right = w - 14;
        const span = right - left;
        const cRoot = chord(Math.PI / 2, p.AR, p.taper, elliptic);
        const k = Math.min(1, (pfH - 18) / (cRoot * span)); // shrink chords if the wing would not fit
        const cs = span * k; // pixels per unit chord length
        const mid = (left + right) / 2;
        ctx.save();
        ctx.fillStyle = "rgba(232,180,126,.15)";
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        const steps = 120;
        // quarter-chord line straight (unswept)
        for (let i = 0; i <= steps; i++) {
          const eta = -1 + (2 * i) / steps;
          const c = chord(thetaOf(eta), p.AR, p.taper, elliptic);
          const x = mid + (eta * span) / 2;
          const y = top + 4 + 0.25 * (cRoot - c) * cs;
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        for (let i = steps; i >= 0; i--) {
          const eta = -1 + (2 * i) / steps;
          const c = chord(thetaOf(eta), p.AR, p.taper, elliptic);
          const x = mid + (eta * span) / 2;
          const y = top + 4 + 0.25 * (cRoot - c) * cs + c * cs;
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        label(ctx, `${elliptic ? "elliptical planform" : `taper ${p.taper.toFixed(2)}`}, AR ${p.AR}${k < 1 ? `, chord drawn ×${k.toFixed(2)}` : ""}`, left, top + pfH - 2, INK.fg3);

        // --- Spanwise loading against the ellipse ---
        const y1 = top + pfH + 6;
        const midH = Math.round((h - y1) * 0.5);
        ctx.save();
        ctx.translate(0, y1);
        const L = axes(w, midH, -1, 1, 0, 1.4, { l: 44, r: 14, t: 10, b: 22 });
        drawGrid(ctx, L, { xLabel: "2y/b", yLabel: "Γ / Γ₀,elliptic" });
        plotFn(ctx, L, (eta) => Math.sqrt(Math.max(0, 1 - eta * eta)), INK.fg3, 1.5, [5, 4]);
        plotFn(ctx, L, (eta) => series(sol.A, thetaOf(eta), false) / sol.A[0], INK.accent, 2);
        label(ctx, "- - elliptic, same lift   — this wing", L.left + 8, L.top + 10, INK.fg2);
        ctx.restore();

        // --- Section lift coefficient and induced angle on the half span ---
        ctx.save();
        ctx.translate(0, y1 + midH);
        const half = Math.round(w / 2);
        const ymax = Math.max(1.6, peak * 1.15);
        const C = axes(half, h - y1 - midH, 0, 1, 0, ymax, { l: 44, r: 10, t: 10, b: 28 });
        drawGrid(ctx, C, { xLabel: "2y/b", yLabel: "c_l / C_L" });
        plotFn(ctx, C, (eta) => clRatio(Math.min(eta, elliptic ? 0.98 : 1)), INK.cool, 2);
        ctx.translate(half, 0);
        const ai = [0, 0.25, 0.5, 0.75, 0.95].map(alphaI).filter(Number.isFinite);
        const amax = Math.max(1, ...ai) * 1.4;
        const D = axes(w - half, h - y1 - midH, 0, 1, 0, amax, { l: 44, r: 14, t: 10, b: 28 });
        drawGrid(ctx, D, { xLabel: "2y/b", yLabel: "α_i (°)" });
        plotFn(ctx, D, (eta) => alphaI(Math.min(eta, 0.995)), INK.good, 2);
        plotFn(ctx, D, () => sol.CL / (Math.PI * p.AR) / DEG, INK.fg3, 1, [5, 4]);
        label(ctx, "- - C_L/(πAR)", D.left + 6, D.top + 10, INK.fg3);
        ctx.restore();
      }}
    />
  );
}
