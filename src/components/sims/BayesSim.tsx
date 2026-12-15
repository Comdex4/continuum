"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { bayesPositive } from "./stats";

/**
 * Bayes' theorem as counting: 1000 people, a condition with some base rate,
 * and an imperfect test. The posterior is the share of positives that are real.
 */

const SPECS: ParamSpec[] = [
  { key: "prior", label: "Base rate (prevalence)", min: 0.1, max: 50, step: 0.1, unit: "%" },
  { key: "sens", label: "Sensitivity P(+ | has it)", min: 50, max: 100, step: 0.5, unit: "%" },
  { key: "fpr", label: "False-positive rate P(+ | not)", min: 0, max: 30, step: 0.5, unit: "%" },
];

export default function BayesSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { prior: 1, sens: 90, fpr: 5 });
  const N = 1000;
  const prior = p.prior / 100;
  const sens = p.sens / 100;
  const fpr = p.fpr / 100;
  const post = bayesPositive(prior, sens, fpr);
  const sick = prior * N;
  const tp = sick * sens;
  const fp = (N - sick) * fpr;
  const nSick = Math.round(sick);
  const nTp = Math.round(tp);
  const nFp = Math.round(fp);

  return (
    <SimFrame
      title="Bayes' theorem as counting"
      model="exact"
      height={360}
      assumptions={[
        "A population of 1000 people; the dots show expected counts, rounded to whole people.",
        "Sensitivity is the probability a person with the condition tests positive; the false-positive rate is the probability a person without it tests positive.",
        "P(has it | +) = P(+ | has it)·P(has it) / P(+), computed exactly (the readout is not rounded).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "P(has it | positive)", value: `${sig(post * 100, 3)} %`, accent: true },
        { label: "True positives", value: sig(tp, 3) },
        { label: "False positives", value: sig(fp, 3) },
        { label: "P(positive)", value: `${sig(((tp + fp) / N) * 100, 3)} %` },
      ]}
      draw={(ctx, w, h) => {
        const cols = 50;
        const rows = 20;
        const gridW = Math.min(w * 0.68, w - 220);
        const cell = Math.min(gridW / cols, (h - 40) / rows);
        const x0 = 16;
        const y0 = (h - cell * rows) / 2;
        // People are laid out column by column so each group forms a block.
        for (let i = 0; i < N; i++) {
          const c = Math.floor(i / rows);
          const r = i % rows;
          const isSick = i < nSick;
          const pos = isSick ? i < nTp : i - nSick < nFp;
          let color = INK.line2;
          if (isSick && pos) color = INK.accent;
          else if (isSick) color = INK.bad;
          else if (pos) color = INK.cool;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x0 + c * cell + cell / 2, y0 + r * cell + cell / 2, Math.max(1.2, cell * 0.32), 0, Math.PI * 2);
          ctx.fill();
        }
        const lx = x0 + cols * cell + 24;
        let ly = y0 + 8;
        const row = (color: string, text: string) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(lx + 4, ly - 3, 4, 0, Math.PI * 2);
          ctx.fill();
          label(ctx, text, lx + 14, ly, INK.fg2);
          ly += 18;
        };
        row(INK.accent, `has it, tests + (${nTp})`);
        row(INK.bad, `has it, tests − (${nSick - nTp})`);
        row(INK.cool, `doesn't, tests + (${nFp})`);
        row(INK.line2, `doesn't, tests − (${N - nSick - nFp})`);
        ly += 12;
        label(ctx, "Of everyone who tests positive,", lx, ly, INK.fg3);
        label(ctx, `${sig(post * 100, 3)} % actually have it.`, lx, ly + 16, INK.fg);
      }}
    />
  );
}
