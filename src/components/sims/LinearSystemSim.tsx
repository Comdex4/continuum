"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * A 2 × 2 linear system as two lines in the plane: the condition number as
 * the shape of the region of solutions consistent with an uncertain right-hand
 * side, and Jacobi, Gauss–Seidel and SOR iterations as paths towards the
 * intersection.
 */

const SPECS: ParamSpec[] = [
  { key: "a11", label: "a₁₁", min: -5, max: 5, step: 0.1 },
  { key: "a12", label: "a₁₂", min: -5, max: 5, step: 0.1 },
  { key: "a21", label: "a₂₁", min: -5, max: 5, step: 0.1 },
  { key: "a22", label: "a₂₂", min: -5, max: 5, step: 0.1 },
  { key: "db", label: "Uncertainty in b (relative)", min: 0, max: 10, step: 0.5, unit: "%" },
  {
    key: "method",
    label: "Iteration from (0, 0)",
    min: 0,
    max: 3,
    step: 1,
    options: [
      { value: 0, label: "None" },
      { value: 1, label: "Jacobi" },
      { value: 2, label: "Gauss–Seidel" },
      { value: 3, label: "SOR" },
    ],
  },
  { key: "omega", label: "SOR relaxation ω", min: 0.1, max: 1.95, step: 0.05 },
  { key: "iters", label: "Iterations", min: 1, max: 40, step: 1 },
];

/** Spectral radius of a real 2 × 2 matrix [[p, q], [r, s]]. */
function rho2(p: number, q: number, r: number, s: number): number {
  const tr = p + s;
  const det = p * s - q * r;
  const disc = (tr * tr) / 4 - det;
  if (disc >= 0) return Math.max(Math.abs(tr / 2 + Math.sqrt(disc)), Math.abs(tr / 2 - Math.sqrt(disc)));
  return Math.sqrt(Math.abs(det));
}

export default function LinearSystemSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { a11: 4, a12: 1, a21: 1, a22: 3, db: 2, method: 1, omega: 1.1, iters: 10 });
  const { a11, a12, a21, a22 } = p;
  // Right-hand side chosen so that the exact solution is (1, 1).
  const b1 = a11 + a12;
  const b2 = a21 + a22;
  const det = a11 * a22 - a12 * a21;
  const singular = Math.abs(det) < 1e-9;
  // Singular values from the eigenvalues of AᵀA.
  const g11 = a11 * a11 + a21 * a21;
  const g22 = a12 * a12 + a22 * a22;
  const g12 = a11 * a12 + a21 * a22;
  const mid = (g11 + g22) / 2;
  const rad = Math.sqrt(((g11 - g22) / 2) ** 2 + g12 * g12);
  const smax = Math.sqrt(mid + rad);
  const smin = Math.sqrt(Math.max(0, mid - rad));
  const kappa = smin > 0 ? smax / smin : Infinity;
  const solve = (r1: number, r2: number): [number, number] => [(r1 * a22 - a12 * r2) / det, (a11 * r2 - a21 * r1) / det];

  // Worst observed amplification over the corners of the b-uncertainty box.
  const nb = Math.hypot(b1, b2);
  const d = (p.db / 100) * nb / Math.SQRT2;
  const corners: [number, number][] = singular ? [] : [[d, d], [d, -d], [-d, -d], [-d, d]].map(([e1, e2]) => solve(b1 + e1, b2 + e2));
  let amp = 0;
  for (const [x, y] of corners) amp = Math.max(amp, Math.hypot(x - 1, y - 1) / Math.SQRT2 / (p.db / 100 || 1));

  const zeroDiag = a11 === 0 || a22 === 0;
  const m = Math.round(p.method);
  const w = m === 3 ? p.omega : 1;
  const path: [number, number][] = [[0, 0]];
  let stop = "";
  if (m > 0 && !zeroDiag) {
    let [x, y] = [0, 0];
    for (let k = 0; k < Math.round(p.iters); k++) {
      if (m === 1) {
        const nx = (b1 - a12 * y) / a11;
        const ny = (b2 - a21 * x) / a22;
        x = nx;
        y = ny;
      } else {
        x = (1 - w) * x + (w * (b1 - a12 * y)) / a11;
        y = (1 - w) * y + (w * (b2 - a21 * x)) / a22;
      }
      if (!Number.isFinite(x) || Math.hypot(x, y) > 1e6) {
        stop = "diverged";
        break;
      }
      path.push([x, y]);
    }
  }
  const c = (a12 * a21) / (a11 * a22);
  const rhoJ = zeroDiag ? NaN : Math.sqrt(Math.abs(c));
  const rhoGS = zeroDiag ? NaN : Math.abs(c);
  // SOR iteration matrix (D + ωL)⁻¹((1 − ω)D − ωU) for the 2 × 2 case, written out.
  const rhoSOR = zeroDiag ? NaN : rho2(1 - p.omega, (-p.omega * a12) / a11, ((p.omega * a21) / a22) * (p.omega - 1), (1 - p.omega) + (p.omega * p.omega * a12 * a21) / (a11 * a22));
  const rhoNow = m === 1 ? rhoJ : m === 2 ? rhoGS : m === 3 ? rhoSOR : NaN;
  const last = path[path.length - 1];
  const dominant = Math.abs(a11) > Math.abs(a12) && Math.abs(a22) > Math.abs(a21);

  return (
    <SimFrame
      title="A 2 × 2 system: conditioning and iteration"
      model="exact"
      height={420}
      assumptions={[
        "The system is a₁₁x + a₁₂y = b₁, a₂₁x + a₂₂y = b₂ with b chosen so that the exact solution is (1, 1). Each equation is a line; the solution is where they cross.",
        "The shaded parallelogram is every solution obtained when b moves within a box whose half-diagonal is the stated fraction of |b|. κ₂ = σ_max/σ_min, from the singular values of A, bounds the ratio of relative errors: |δx|/|x| ≤ κ₂·|δb|/|b|.",
        "Jacobi updates both unknowns from the previous iterate; Gauss–Seidel uses the new x at once; SOR blends the Gauss–Seidel value with the old one using ω. The spectral radii are exact for this 2 × 2 iteration matrix; the error shrinks by about that factor per iteration once one mode dominates.",
        "Arithmetic is double precision; a zero diagonal entry makes these iterations undefined.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "det A", value: sig(det, 3) + (singular ? " (singular)" : "") },
        { label: "Condition number κ₂", value: Number.isFinite(kappa) ? sig(kappa, 3) : "∞", accent: true },
        { label: "Worst amplification seen", value: singular || p.db === 0 ? "—" : `${sig(amp, 3)} (bound κ₂)` },
        { label: "Spectral radius: Jacobi, GS, SOR(ω)", value: zeroDiag ? "zero diagonal" : `${sig(rhoJ, 3)}, ${sig(rhoGS, 3)}, ${sig(rhoSOR, 3)}` },
        { label: "Diagonally dominant rows?", value: dominant ? "yes: Jacobi and GS must converge" : "no: convergence decided by ρ alone" },
        { label: "Latest iterate", value: m === 0 ? "—" : stop ? "diverged" : `(${last[0].toFixed(4)}, ${last[1].toFixed(4)}), error ${sig(Math.hypot(last[0] - 1, last[1] - 1), 3)}${Number.isFinite(rhoNow) ? (rhoNow < 1 ? " · converging" : " · ρ ≥ 1, will not converge") : ""}` },
      ]}
      draw={(ctx, W, H) => {
        const span = 4.2 * Math.max(1, W / H) * 0.5;
        const ax = axes(W, H, 1 - span, 1 + span, -1.2, 3.2, { l: 44, r: 16, t: 14, b: 30 });
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        if (corners.length && p.db > 0) {
          ctx.fillStyle = "rgba(232,180,126,.22)";
          ctx.strokeStyle = "rgba(232,180,126,.6)";
          ctx.beginPath();
          corners.forEach(([x, y], i) => (i ? ctx.lineTo(ax.X(x), ax.Y(y)) : ctx.moveTo(ax.X(x), ax.Y(y))));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        const line = (a: number, bb: number, rhs: number, color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          if (Math.abs(bb) > 1e-9) {
            ctx.moveTo(ax.X(ax.x0), ax.Y((rhs - a * ax.x0) / bb));
            ctx.lineTo(ax.X(ax.x1), ax.Y((rhs - a * ax.x1) / bb));
          } else if (Math.abs(a) > 1e-9) {
            ctx.moveTo(ax.X(rhs / a), ax.Y(ax.y0));
            ctx.lineTo(ax.X(rhs / a), ax.Y(ax.y1));
          }
          ctx.stroke();
        };
        line(a11, a12, b1, INK.cool);
        line(a21, a22, b2, INK.fg2);
        if (path.length > 1) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          path.forEach(([x, y], k) => (k ? ctx.lineTo(ax.X(x), ax.Y(y)) : ctx.moveTo(ax.X(x), ax.Y(y))));
          ctx.stroke();
          ctx.fillStyle = INK.accent;
          path.forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(ax.X(x), ax.Y(y), 2.4, 0, 2 * Math.PI);
            ctx.fill();
          });
        }
        ctx.restore();
        ctx.fillStyle = INK.good;
        ctx.beginPath();
        ctx.arc(ax.X(1), ax.Y(1), 4, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "row 1 (blue), row 2 (grey), solution (1, 1)", ax.left + ax.width - 4, ax.top + 10, INK.fg3, "right");
        if (singular) label(ctx, "det A = 0: the lines are parallel", ax.left + 8, ax.top + 26, INK.bad);
      }}
    />
  );
}
