"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Steady 1D convection–diffusion u φ′ = Γ φ″ on [0, 1], φ(0) = 0, φ(1) = 1,
 * discretised on N uniform cells (N + 1 nodes) and solved exactly with the
 * Thomas algorithm. The exact solution (e^{Pe x} − 1)/(e^{Pe} − 1) has a thin
 * layer of width ~1/Pe at the outlet, which is what makes the mesh matter.
 */

const SCHEMES = ["Central differencing", "First-order upwind", "Hybrid (central if P ≤ 2, else upwind)"];

const SPECS: ParamSpec[] = [
  { key: "Pe", label: "Péclet number Pe = uL/Γ", min: 1, max: 100, step: 1, format: (v) => `${v}` },
  { key: "N", label: "Cells N", min: 4, max: 160, step: 1, format: (v) => `N = ${v}` },
  { key: "scheme", label: "Convection scheme", min: 0, max: SCHEMES.length - 1, step: 1, options: SCHEMES.map((s, i) => ({ value: i, label: s })) },
];

export function exactPhi(Pe: number, x: number) {
  // (e^{Pe x} − 1)/(e^{Pe} − 1), written to avoid overflow
  return Pe > 30 ? Math.exp(Pe * (x - 1)) * (1 - Math.exp(-Pe * x)) / (1 - Math.exp(-Pe)) : Math.expm1(Pe * x) / Math.expm1(Pe);
}

/** Solve on N cells; returns nodal values φ₀..φ_N. */
export function solveCD(Pe: number, N: number, scheme: number) {
  const P = Pe / N; // cell Péclet number
  const up = scheme === 1 || (scheme === 2 && P > 2);
  // Coefficients for interior node i:  aW φ_{i−1} + aP φ_i + aE φ_{i+1} = 0
  let aW: number, aP: number, aE: number;
  if (!up) {
    aW = -1 - P / 2;
    aP = 2;
    aE = -1 + P / 2;
  } else if (scheme === 1) {
    aW = -1 - P;
    aP = 2 + P;
    aE = -1;
  } else {
    // Hybrid at P > 2: diffusion dropped, pure upwind convection
    aW = -P;
    aP = P;
    aE = 0;
  }
  const n = N - 1; // unknowns
  const phi = new Float64Array(N + 1);
  phi[N] = 1;
  if (n <= 0) return phi;
  const c = new Float64Array(n);
  const d = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const rhs = k === n - 1 ? -aE * 1 : 0;
    const a = k === 0 ? 0 : aW;
    const cPrev = k === 0 ? 0 : c[k - 1];
    const dPrev = k === 0 ? 0 : d[k - 1];
    const m = aP - a * cPrev;
    c[k] = k === n - 1 ? 0 : aE / m;
    d[k] = (rhs - a * dPrev) / m;
  }
  phi[n] = d[n - 1];
  for (let k = n - 2; k >= 0; k--) phi[k + 1] = d[k] - c[k] * phi[k + 2];
  return phi;
}

export function maxError(Pe: number, N: number, scheme: number) {
  const phi = solveCD(Pe, N, scheme);
  let e = 0;
  for (let i = 0; i <= N; i++) e = Math.max(e, Math.abs(phi[i] - exactPhi(Pe, i / N)));
  return e;
}

export default function ConvectionDiffusionSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { Pe: 20, N: 10, scheme: 0 });
  const N = Math.round(p.N);
  const P = p.Pe / N;
  const phi = useMemo(() => solveCD(p.Pe, N, p.scheme), [p.Pe, N, p.scheme]);
  const err = maxError(p.Pe, N, p.scheme);
  const err2 = maxError(p.Pe, 2 * N, p.scheme);
  const order = Math.log2(err / err2);
  let wiggles = false;
  for (let i = 1; i <= N; i++) if (phi[i] < phi[i - 1] - 1e-12) wiggles = true;
  const conv = useMemo(() => {
    const pts: [number, number][] = [];
    for (let lg = Math.log10(4); lg <= Math.log10(1024) + 1e-9; lg += 0.02) {
      const n = Math.round(10 ** lg);
      pts.push([Math.log10(n), Math.log10(Math.max(maxError(p.Pe, n, p.scheme), 1e-16))]);
    }
    return pts;
  }, [p.Pe, p.scheme]);

  return (
    <SimFrame
      title="Grid convergence: steady convection–diffusion"
      model="exact"
      height={400}
      assumptions={[
        "Steady 1D transport u dφ/dx = Γ d²φ/dx² with φ(0) = 0, φ(1) = 1, on N uniform cells. The discrete equations are solved exactly (Thomas algorithm).",
        "Exact solution: φ = (e^{Pe·x} − 1)/(e^{Pe} − 1); the layer at x = 1 is about 1/Pe thick.",
        "Central differencing is second order but produces wiggles when the cell Péclet number P = Pe/N exceeds 2. Upwind never wiggles but is first order (numerical diffusion ≈ uΔx/2).",
        "Error is the maximum nodal error; observed order compares N and 2N cells.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Cell Péclet number P = Pe·Δx", value: `${sig(P, 3)}${P > 2 ? " (> 2)" : ""}`, accent: true },
        { label: "Max nodal error", value: sig(err, 3) },
        { label: "Observed order (N → 2N)", value: Number.isFinite(order) ? order.toFixed(2) : "—" },
        { label: "Bounded (no wiggles)?", value: wiggles ? "no: non-physical oscillations" : "yes" },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.58);
        const A = axes(split, h, 0, 1, -0.6, 1.3, { l: 44, r: 14, t: 16, b: 30 });
        drawGrid(ctx, A, { xLabel: "x", yLabel: "φ" });
        plotFn(ctx, A, (x) => exactPhi(p.Pe, x), INK.fg, 1.6, [5, 4]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(A.left, A.top, A.width, A.height);
        ctx.clip();
        ctx.strokeStyle = wiggles ? INK.bad : INK.accent;
        ctx.fillStyle = wiggles ? INK.bad : INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const X = A.X(i / N);
          const Y = A.Y(Math.max(-5, Math.min(5, phi[i])));
          if (i) ctx.lineTo(X, Y);
          else ctx.moveTo(X, Y);
        }
        ctx.stroke();
        if (N <= 80)
          for (let i = 0; i <= N; i++) {
            ctx.beginPath();
            ctx.arc(A.X(i / N), A.Y(Math.max(-5, Math.min(5, phi[i]))), 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        ctx.restore();
        label(ctx, "- - exact", A.left + 8, A.top + 28, INK.fg);
        label(ctx, `— ${SCHEMES[p.scheme].split(" (")[0]}, N = ${N}`, A.left + 8, A.top + 42, wiggles ? INK.bad : INK.accent);

        // Convergence plot
        ctx.save();
        ctx.translate(split, 0);
        const B = axes(w - split, h, Math.log10(4), Math.log10(1024), -7, 0.3, { l: 44, r: 14, t: 16, b: 30 });
        drawGrid(ctx, B, { xLabel: "log₁₀ N", yLabel: "log₁₀ max error" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(B.left, B.top, B.width, B.height);
        ctx.clip();
        const [lx1, le1] = conv[conv.length - 1];
        plotFn(ctx, B, (lx) => le1 - (lx - lx1), INK.fg3, 1, [4, 4]);
        plotFn(ctx, B, (lx) => le1 - 2 * (lx - lx1), INK.cool, 1, [4, 4]);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        conv.forEach(([x, y], i) => (i ? ctx.lineTo(B.X(x), B.Y(y)) : ctx.moveTo(B.X(x), B.Y(y))));
        ctx.stroke();
        // P = 2 line
        const lP2 = Math.log10(p.Pe / 2);
        if (lP2 > B.x0) {
          ctx.strokeStyle = INK.bad;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(B.X(lP2), B.top);
          ctx.lineTo(B.X(lP2), B.top + B.height);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(B.X(Math.log10(N)), B.Y(Math.max(-7, Math.log10(Math.max(err, 1e-16)))), 5, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, "- - slope −1", B.left + B.width - 4, B.top + 28, INK.fg3, "right");
        label(ctx, "- - slope −2", B.left + B.width - 4, B.top + 42, INK.cool, "right");
        if (lP2 > B.x0) label(ctx, "P = 2", B.X(lP2) + 4, B.top + B.height - 8, INK.bad);
        ctx.restore();
      }}
    />
  );
}
