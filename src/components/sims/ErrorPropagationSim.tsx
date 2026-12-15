"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { gauss, mean, mulberry, normalPdf, sd } from "./stats";

/**
 * Measuring g with a pendulum: g = 4π²L/T². Uncertainties in L and T are
 * propagated two ways: the first-order (partial-derivative) formula, and a
 * Monte Carlo experiment that simply repeats the calculation with noisy inputs.
 */

const SPECS: ParamSpec[] = [
  { key: "L", label: "Length L", min: 0.2, max: 2, step: 0.01, unit: "m" },
  { key: "sL", label: "Uncertainty in L", min: 0, max: 50, step: 1, unit: "mm" },
  { key: "sT", label: "Uncertainty in T", min: 0, max: 0.1, step: 0.002, unit: "s" },
  { key: "N", label: "Periods timed together", min: 1, max: 20, step: 1 },
];

export function propagateG(L: number, sL: number, T: number, sT: number) {
  const g = (4 * Math.PI ** 2 * L) / (T * T);
  const relL = sL / L;
  const relT = (2 * sT) / T;
  return { g, sg: g * Math.hypot(relL, relT), relL, relT };
}

const TRIALS = 4000;

export default function ErrorPropagationSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { L: 1, sL: 5, sT: 0.02, N: 1 });
  const T = 2 * Math.PI * Math.sqrt(p.L / 9.81);
  // Timing N periods and dividing by N shrinks the timing uncertainty per period by N.
  const sT = p.sT / p.N;
  const sL = p.sL / 1000;
  const lin = propagateG(p.L, sL, T, sT);
  const mc = useMemo(() => {
    const u = mulberry(1234);
    const gs: number[] = [];
    for (let i = 0; i < TRIALS; i++) {
      const L = p.L + sL * gauss(u);
      const t = T + sT * gauss(u);
      gs.push((4 * Math.PI ** 2 * L) / (t * t));
    }
    return { gs, m: mean(gs), s: sd(gs) };
  }, [p.L, sL, sT, T]);

  const spread = Math.max(lin.sg, 0.01);
  const lo = lin.g - 4.5 * spread;
  const hi = lin.g + 4.5 * spread;
  const BINS = 45;
  const bw = (hi - lo) / BINS;
  const counts = new Array(BINS).fill(0);
  for (const g of mc.gs) {
    const b = Math.floor((g - lo) / bw);
    if (b >= 0 && b < BINS) counts[b]++;
  }
  const dominant = lin.relL > lin.relT ? "length" : "timing";

  return (
    <SimFrame
      title="Error propagation: g from a pendulum"
      model="numerical"
      height={340}
      assumptions={[
        "Small-angle pendulum, T = 2π√(L/g) with true g = 9.81 m/s²; the measured T is the true period plus noise.",
        "Errors in L and T are independent and normally distributed with the standard deviations set.",
        "Timing N periods at once and dividing by N divides the per-period timing uncertainty by N (reaction-time error is made once).",
        `Linear propagation: σ_g/g = √((σ_L/L)² + (2σ_T/T)²). Monte Carlo: ${TRIALS} repeated calculations with seeded noise.`,
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Period T", value: `${sig(T, 4)} s` },
        { label: "g ± σ (linear formula)", value: `${sig(lin.g, 4)} ± ${sig(lin.sg, 2)}`, accent: true },
        { label: "σ from Monte Carlo", value: sig(mc.s, 2) },
        { label: "Relative: from L / from T", value: `${sig(lin.relL * 100, 2)} % / ${sig(lin.relT * 100, 2)} %` },
        { label: "Dominant source", value: lin.sg === 0 ? "none" : dominant },
      ]}
      draw={(ctx, w, h) => {
        const peak = Math.max(normalPdf(lin.g, lin.g, spread), ...counts.map((c) => c / (TRIALS * bw)));
        const ax = axes(w, h, lo, hi, 0, peak * 1.15);
        drawGrid(ctx, ax, { xLabel: "computed g (m/s²)", yLabel: "density" });
        const px = ax.X(lo + bw) - ax.X(lo);
        counts.forEach((c, i) => {
          const d = c / (TRIALS * bw);
          ctx.fillStyle = INK.cool;
          ctx.fillRect(ax.X(lo + i * bw) + 0.5, ax.Y(d), Math.max(1, px - 1), ax.Y(0) - ax.Y(d));
        });
        if (lin.sg > 0) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i <= 200; i++) {
            const x = lo + ((hi - lo) * i) / 200;
            const y = normalPdf(x, lin.g, lin.sg);
            if (i) ctx.lineTo(ax.X(x), ax.Y(y));
            else ctx.moveTo(ax.X(x), ax.Y(y));
          }
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        label(ctx, `Monte Carlo (${TRIALS} trials)`, ax.left + ax.width - 4, ax.top + 28, INK.cool, "right");
        label(ctx, "linear propagation", ax.left + ax.width - 4, ax.top + 42, INK.accent, "right");
      }}
    />
  );
}
