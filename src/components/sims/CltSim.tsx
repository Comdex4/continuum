"use client";

import { useRef } from "react";
import { SimFrame, useParams, useTick, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { mulberry, normalPdf } from "./stats";

/**
 * Central limit theorem: draw n values from a chosen population, average
 * them, and histogram the averages. The histogram approaches a normal curve
 * with standard deviation σ/√n, whatever the population's shape.
 */

const POPS = [
  { label: "Uniform 0–1", mu: 0.5, sd: Math.sqrt(1 / 12), draw: (u: () => number) => u() },
  { label: "Exponential, mean 1", mu: 1, sd: 1, draw: (u: () => number) => -Math.log(Math.max(1e-12, u())) },
  { label: "Fair die", mu: 3.5, sd: Math.sqrt(35 / 12), draw: (u: () => number) => 1 + Math.floor(u() * 6) },
  { label: "Biased coin, P(1) = 0.2", mu: 0.2, sd: 0.4, draw: (u: () => number) => (u() < 0.2 ? 1 : 0) },
];

const SPECS: ParamSpec[] = [
  { key: "pop", label: "Population", min: 0, max: 3, step: 1, options: POPS.map((p, i) => ({ value: i, label: p.label })) },
  { key: "n", label: "Sample size n (values averaged)", min: 1, max: 50, step: 1 },
  { key: "speed", label: "Samples per second", min: 20, max: 600, step: 10 },
];

const BINS = 41;
const MAX = 20000;

export default function CltSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { pop: 1, n: 1, speed: 200 });
  // Samples accumulate inside the draw loop; re-render a few times a second so the readouts follow.
  useTick(300);
  const pop = POPS[Math.round(p.pop)];
  const n = Math.round(p.n);
  const se = pop.sd / Math.sqrt(n);
  const lo = pop.mu - 4.2 * se;
  const hi = pop.mu + 4.2 * se;
  const width = (hi - lo) / BINS;
  const key = `${p.pop}|${n}`;
  const st = useRef({ key: "", counts: new Array(BINS).fill(0) as number[], total: 0, sum: 0, sum2: 0, u: mulberry(7), carry: 0 });
  if (st.current.key !== key) st.current = { key, counts: new Array(BINS).fill(0), total: 0, sum: 0, sum2: 0, u: mulberry(7 + n * 31 + p.pop), carry: 0 };
  const s = st.current;
  const obsMean = s.total ? s.sum / s.total : NaN;
  const obsSd = s.total > 1 ? Math.sqrt(Math.max(0, s.sum2 / s.total - obsMean * obsMean)) : NaN;

  return (
    <SimFrame
      title="Central limit theorem"
      model="numerical"
      height={360}
      assumptions={[
        "Each sample is the average of n independent draws from the chosen population (seeded random numbers).",
        "The curve is the normal distribution predicted by the CLT: mean μ, standard deviation σ/√n.",
        `Sampling stops at ${MAX.toLocaleString()} averages; values outside μ ± 4.2σ/√n are counted but not drawn.`,
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Averages drawn", value: s.total.toLocaleString() },
        { label: "Predicted SD σ/√n", value: sig(se, 3), accent: true },
        { label: "Observed SD", value: sig(obsSd, 3) },
        { label: "Observed mean (μ)", value: `${sig(obsMean, 4)} (${sig(pop.mu, 3)})` },
      ]}
      draw={(ctx, w, h, _t, dt) => {
        if (s.total < MAX) {
          s.carry += p.speed * dt;
          const k = Math.min(MAX - s.total, Math.floor(s.carry));
          s.carry -= k;
          for (let i = 0; i < k; i++) {
            let a = 0;
            for (let j = 0; j < n; j++) a += pop.draw(s.u);
            a /= n;
            s.total++;
            s.sum += a;
            s.sum2 += a * a;
            const b = Math.floor((a - lo) / width);
            if (b >= 0 && b < BINS) s.counts[b]++;
          }
        }
        const peakPdf = normalPdf(pop.mu, pop.mu, se);
        const maxDensity = Math.max(peakPdf, ...s.counts.map((c) => (s.total ? c / (s.total * width) : 0)));
        const ax = axes(w, h, lo, hi, 0, maxDensity * 1.15);
        drawGrid(ctx, ax, { xLabel: "sample average", yLabel: "density" });
        const bw = ax.X(lo + width) - ax.X(lo);
        s.counts.forEach((c, i) => {
          if (!s.total) return;
          const d = c / (s.total * width);
          ctx.fillStyle = INK.cool;
          ctx.fillRect(ax.X(lo + i * width) + 0.5, ax.Y(d), Math.max(1, bw - 1), ax.Y(0) - ax.Y(d));
        });
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const x = lo + ((hi - lo) * i) / 200;
          const y = normalPdf(x, pop.mu, se);
          if (i) ctx.lineTo(ax.X(x), ax.Y(y));
          else ctx.moveTo(ax.X(x), ax.Y(y));
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        label(ctx, "histogram of averages", ax.left + ax.width - 4, ax.top + 28, INK.cool, "right");
        label(ctx, "CLT normal curve", ax.left + ax.width - 4, ax.top + 42, INK.accent, "right");
      }}
    />
  );
}
