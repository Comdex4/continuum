"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { binomialPmf, normalPdf } from "./stats";

/** The binomial distribution: n independent trials, each a success with probability p. */

const SPECS: ParamSpec[] = [
  { key: "n", label: "Trials n", min: 1, max: 60, step: 1 },
  { key: "p", label: "Success probability p", min: 0.01, max: 0.99, step: 0.01 },
  { key: "normal", label: "Normal approximation", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Hide" }, { value: 1, label: "Show" }] },
];

export default function BinomialSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { n: 10, p: 0.5, normal: 0 });
  const n = Math.round(p.n);
  const pmf = Array.from({ length: n + 1 }, (_, k) => binomialPmf(n, p.p, k));
  const mu = n * p.p;
  const sd = Math.sqrt(n * p.p * (1 - p.p));
  const peak = Math.max(...pmf);
  const within = pmf.reduce((s, v, k) => (Math.abs(k - mu) <= sd ? s + v : s), 0);

  return (
    <SimFrame
      title="Binomial distribution"
      model="exact"
      height={340}
      assumptions={[
        "Each of n trials is independent and succeeds with the same probability p.",
        "P(K = k) = C(n,k) pᵏ (1 − p)ⁿ⁻ᵏ, computed exactly.",
        "Mean np and variance np(1 − p). The normal curve, when shown, has the same mean and variance.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Mean np", value: sig(mu, 3), accent: true },
        { label: "Standard deviation", value: sig(sd, 3) },
        { label: "Most likely k", value: String(pmf.indexOf(peak)) },
        { label: "P(within 1 SD of mean)", value: `${sig(within * 100, 3)} %` },
      ]}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, -0.5, n + 0.5, 0, peak * 1.18);
        drawGrid(ctx, ax, { xLabel: "successes k", yLabel: "P(K = k)" });
        ctx.fillStyle = "rgba(157,182,212,.10)";
        ctx.fillRect(ax.X(mu - sd), ax.top, ax.X(mu + sd) - ax.X(mu - sd), ax.height);
        const bw = Math.max(1, (ax.width / (n + 1)) * 0.7);
        pmf.forEach((v, k) => {
          ctx.fillStyle = Math.abs(k - mu) <= sd ? INK.cool : INK.fg3;
          ctx.fillRect(ax.X(k) - bw / 2, ax.Y(v), bw, ax.Y(0) - ax.Y(v));
        });
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(ax.X(mu), ax.top);
        ctx.lineTo(ax.X(mu), ax.Y(0));
        ctx.stroke();
        label(ctx, `mean ${sig(mu, 3)}`, ax.X(mu) + 4, ax.top + 28, INK.accent);
        if (p.normal && sd > 0) {
          ctx.strokeStyle = INK.fg;
          ctx.beginPath();
          for (let i = 0; i <= 200; i++) {
            const x = -0.5 + ((n + 1) * i) / 200;
            const y = normalPdf(x, mu, sd);
            if (i) ctx.lineTo(ax.X(x), ax.Y(y));
            else ctx.moveTo(ax.X(x), ax.Y(y));
          }
          ctx.stroke();
          label(ctx, "normal, same mean and SD", ax.left + ax.width - 4, ax.top + 28, INK.fg2, "right");
        }
      }}
    />
  );
}
