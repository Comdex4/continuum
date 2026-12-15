"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Planck's law for spectral emissive power E_λ = 2πhc²/λ⁵ / (exp(hc/λkT) − 1),
 * with the grey-body curve ε·E_λ. Band fractions are integrated numerically.
 */

const H = 6.62607015e-34;
const C = 2.99792458e8;
const KB = 1.380649e-23;
const SIGMA = 5.670374e-8;
const SPECS: ParamSpec[] = [
  { key: "T", label: "Temperature T (K)", min: 300, max: 6000, step: 50 },
  { key: "eps", label: "Emissivity ε (grey)", min: 0.05, max: 1, step: 0.05 },
];

/** Spectral emissive power in W/(m²·µm), λ in µm. */
export function planck(lambdaUm: number, T: number): number {
  const l = lambdaUm * 1e-6;
  const x = (H * C) / (l * KB * T);
  if (x > 700) return 0;
  return (2 * Math.PI * H * C * C) / (l ** 5 * Math.expm1(x)) * 1e-6;
}

/** Fraction of blackbody emission between λ1 and λ2 (µm). */
export function bandFraction(l1: number, l2: number, T: number): number {
  const n = 400;
  let s = 0;
  const d = (l2 - l1) / n;
  for (let i = 0; i < n; i++) s += planck(l1 + (i + 0.5) * d, T) * d;
  return s / (SIGMA * T ** 4);
}

export default function BlackbodySim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { T: 1500, eps: 0.8 });
  const peak = 2898 / p.T;
  const lMax = Math.min(40, Math.max(2, peak * 6));
  const Emax = planck(peak, p.T);
  const vis = bandFraction(0.38, 0.75, p.T);

  return (
    <SimFrame
      title="Blackbody spectrum"
      model="exact"
      height={360}
      assumptions={[
        "Planck's law for a blackbody; the grey surface emits the fraction ε at every wavelength.",
        "The wavelength axis rescales with temperature so the peak stays in view.",
        "Visible fraction integrates the blackbody curve from 0.38 to 0.75 µm.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Total emission εσT⁴", value: `${sig(p.eps * SIGMA * p.T ** 4, 3)} W/m²`, accent: true },
        { label: "Peak wavelength 2898/T", value: `${sig(peak, 3)} µm` },
        { label: "Fraction in visible band", value: `${sig(vis * 100, 2)} %` },
        { label: "Blackbody peak E_λ", value: `${sig(Emax, 3)} W/(m²·µm)` },
      ]}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, 0, lMax, 0, 1.1, { l: 44, r: 20, t: 16, b: 32 });
        drawGrid(ctx, ax, { xLabel: "λ (µm)", yLabel: "E_λ / peak" });
        if (0.38 < lMax) {
          const g = ctx.createLinearGradient(ax.X(0.38), 0, ax.X(0.75), 0);
          ["#7a4bd1", "#3b6fd8", "#3fae6a", "#e0d040", "#e8893a", "#d24a3a"].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = g;
          ctx.fillRect(ax.X(0.38), ax.top, ax.X(Math.min(0.75, lMax)) - ax.X(0.38), ax.height);
          ctx.globalAlpha = 1;
          label(ctx, "visible", ax.X(0.75) + 4, ax.Y(0.5), INK.fg3);
        }
        plotFn(ctx, ax, (l) => (l > 0.01 ? planck(l, p.T) / Emax : 0), INK.accent, 1.8);
        plotFn(ctx, ax, (l) => (l > 0.01 ? (p.eps * planck(l, p.T)) / Emax : 0), INK.cool, 1.4, [5, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(ax.X(peak), ax.Y(0));
        ctx.lineTo(ax.X(peak), ax.Y(1));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "blackbody", ax.X(lMax) - 4, ax.top + 28, INK.accent, "right");
        label(ctx, `grey, ε = ${sig(p.eps, 2)}`, ax.X(lMax) - 4, ax.top + 42, INK.cool, "right");
        label(ctx, `λmax`, ax.X(peak) + 4, ax.Y(1.04), INK.fg3);
      }}
    />
  );
}
