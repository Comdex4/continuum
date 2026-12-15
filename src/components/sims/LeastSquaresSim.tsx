"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { fitLine, gauss, mulberry } from "./stats";

/**
 * Least squares: noisy data from y = 2 + b·x, a fitted line, residuals,
 * R² and the standard error of the slope. Optional outlier shows how one
 * bad point drags a squared-error fit.
 */

const SPECS: ParamSpec[] = [
  { key: "b", label: "True slope b", min: -2, max: 3, step: 0.1 },
  { key: "noise", label: "Noise σ", min: 0, max: 4, step: 0.1 },
  { key: "N", label: "Number of points", min: 3, max: 60, step: 1 },
  { key: "outlier", label: "Outlier", min: 0, max: 1, step: 1, options: [{ value: 0, label: "None" }, { value: 1, label: "Add one" }] },
  { key: "seed", label: "Data set", min: 1, max: 20, step: 1 },
];

export default function LeastSquaresSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { b: 1, noise: 1, N: 12, outlier: 0, seed: 1 });
  const data = useMemo(() => {
    const u = mulberry(p.seed * 977);
    const N = Math.round(p.N);
    const x: number[] = [];
    const y: number[] = [];
    for (let i = 0; i < N; i++) {
      const xi = (10 * (i + 0.5)) / N;
      x.push(xi);
      y.push(2 + p.b * xi + p.noise * gauss(u));
    }
    if (p.outlier) {
      x.push(9.5);
      y.push(2 + p.b * 9.5 - 12);
    }
    return { x, y };
  }, [p.seed, p.N, p.b, p.noise, p.outlier]);
  const fit = fitLine(data.x, data.y);
  const ys = data.y.concat([2, 2 + 10 * p.b]);
  const y0 = Math.min(...ys) - 1;
  const y1 = Math.max(...ys) + 1;

  return (
    <SimFrame
      title="Least-squares line"
      model="numerical"
      height={360}
      assumptions={[
        "Data are y = 2 + b·x plus independent normal noise of standard deviation σ, at evenly spaced x (seeded random numbers).",
        "The fit minimises the sum of squared vertical residuals (ordinary least squares, closed form).",
        "Standard errors use the residual scatter, s = √(SSE/(n − 2)); with fewer than 3 points they are undefined.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Fitted slope ± SE", value: `${sig(fit.slope, 3)} ± ${sig(fit.seSlope, 2)}`, accent: true },
        { label: "Fitted intercept ± SE", value: `${sig(fit.intercept, 3)} ± ${sig(fit.seIntercept, 2)}` },
        { label: "R²", value: sig(fit.r2, 3) },
        { label: "Residual SD", value: sig(fit.residualSd, 3) },
        { label: "True line", value: `y = 2 + ${p.b}x` },
      ]}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, 0, 10, y0, y1);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(ax.X(0), ax.Y(2));
        ctx.lineTo(ax.X(10), ax.Y(2 + 10 * p.b));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = INK.bad;
        data.x.forEach((x, i) => {
          ctx.beginPath();
          ctx.moveTo(ax.X(x), ax.Y(data.y[i]));
          ctx.lineTo(ax.X(x), ax.Y(fit.intercept + fit.slope * x));
          ctx.stroke();
        });
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ax.X(0), ax.Y(fit.intercept));
        ctx.lineTo(ax.X(10), ax.Y(fit.intercept + 10 * fit.slope));
        ctx.stroke();
        ctx.lineWidth = 1;
        data.x.forEach((x, i) => {
          ctx.fillStyle = p.outlier && i === data.x.length - 1 ? INK.bad : INK.fg;
          ctx.beginPath();
          ctx.arc(ax.X(x), ax.Y(data.y[i]), 3, 0, Math.PI * 2);
          ctx.fill();
        });
        label(ctx, "fitted line", ax.left + 8, ax.top + 28, INK.accent);
        label(ctx, "true line", ax.left + 8, ax.top + 42, INK.fg3);
        label(ctx, "residuals", ax.left + 8, ax.top + 56, INK.bad);
      }}
    />
  );
}
