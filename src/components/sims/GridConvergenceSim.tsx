"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { CONV_PROBLEMS, threeGrid } from "./numerics";

/**
 * Grid-convergence and Richardson calculator: run a method with a known
 * exact answer on three systematically refined grids, then apply the
 * three-grid procedure (observed order, Richardson extrapolation, grid
 * convergence index) and compare its estimates with the true errors.
 */

const SPECS: ParamSpec[] = [
  { key: "pb", label: "Computation", min: 0, max: 4, step: 1, options: CONV_PROBLEMS.map((c, i) => ({ value: i, label: c.label })) },
  { key: "N3", label: "Coarse grid N₃ (cells or steps)", min: 2, max: 128, step: 2 },
  {
    key: "r",
    label: "Refinement ratio r",
    min: 2,
    max: 3,
    step: 1,
    options: [
      { value: 2, label: "r = 2" },
      { value: 3, label: "r = 3" },
    ],
  },
  {
    key: "Fs",
    label: "Safety factor F_s",
    min: 1.25,
    max: 3,
    step: 1.75,
    options: [
      { value: 1.25, label: "1.25 (three grids)" },
      { value: 3, label: "3 (two grids)" },
    ],
  },
];

export default function GridConvergenceSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { pb: 0, N3: 8, r: 2, Fs: 1.25 });
  const pb = CONV_PROBLEMS[Math.round(p.pb)] ?? CONV_PROBLEMS[0];
  const r = Math.round(p.r) === 3 ? 3 : 2;
  const N3 = Math.max(2, Math.round(p.N3 / 2) * 2);
  const N2 = N3 * r;
  const N1 = N2 * r;

  const study = useMemo(() => {
    const f3 = pb.run(N3);
    const f2 = pb.run(N2);
    const f1 = pb.run(N1);
    const seq: { h: number; e: number }[] = [];
    for (let N = 2; N <= 4096; N *= 2) seq.push({ h: pb.length / N, e: Math.abs(pb.run(N) - pb.exact) });
    return { f1, f2, f3, seq };
  }, [pb, N1, N2, N3]);

  const tg = threeGrid(study.f1, study.f2, study.f3, r, p.Fs);
  const trueErr1 = Math.abs(study.f1 - pb.exact);
  const trueErrExt = Math.abs(tg.ext - pb.exact);
  const kind = tg.R > 0 && tg.R < 1 ? "monotone convergence" : tg.R < 0 && tg.R > -1 ? "oscillatory convergence" : "divergence: the procedure does not apply";
  const band = tg.gci21 * Math.abs(study.f1);

  return (
    <SimFrame
      title="Grid convergence and Richardson extrapolation"
      model="numerical"
      height={420}
      assumptions={[
        "Each computation is carried out exactly as named, in double precision, on N₃, r·N₃ and r²·N₃ cells or steps; h is the domain length divided by N. Simpson's rule uses an even N.",
        "Three-grid procedure (Roache; Celik et al. 2008) with constant r: ε₂₁ = f₂ − f₁, ε₃₂ = f₃ − f₂, p = ln|ε₃₂/ε₂₁|/ln r, f_ext = f₁ + (f₁ − f₂)/(rᵖ − 1), GCI₂₁ = F_s·|ε₂₁/f₁|/(rᵖ − 1).",
        "The procedure assumes the error behaves like C·hᵖ (the asymptotic range) and that round-off and iteration errors are negligible; the asymptotic check GCI₃₂/(rᵖ·GCI₂₁) should be close to 1.",
        "Because every problem here has a known exact answer, the true errors are shown alongside the estimates. In a real study they are not available: that is the point of the GCI.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `f₃, f₂, f₁ (N = ${N3}, ${N2}, ${N1})`, value: `${study.f3.toPrecision(8)}, ${study.f2.toPrecision(8)}, ${study.f1.toPrecision(8)}` },
        { label: "Convergence ratio R = ε₂₁/ε₃₂", value: `${sig(tg.R, 3)}: ${kind}` },
        { label: "Observed order p", value: `${Number.isFinite(tg.p) ? tg.p.toFixed(3) : "—"} (formal ${pb.formal})`, accent: true },
        { label: "Richardson extrapolation f_ext", value: tg.ext.toPrecision(10) },
        { label: "GCI on the fine grid", value: `${sig(100 * tg.gci21, 3)} % (band ± ${sig(band, 2)})` },
        { label: "Asymptotic check (≈ 1)", value: sig(tg.asym, 4) },
        { label: "True error: f₁ and f_ext", value: `${sig(trueErr1, 3)} and ${sig(trueErrExt, 3)}${trueErr1 <= band ? "; f₁ inside the GCI band" : "; f₁ outside the GCI band"}` },
      ]}
      draw={(ctx, w, h) => {
        const lh = study.seq.map((s) => Math.log10(s.h));
        const le = study.seq.map((s) => Math.log10(Math.max(s.e, 1e-17)));
        const xMin = Math.min(...lh) - 0.2;
        const xMax = Math.max(...lh) + 0.2;
        const yMin = Math.max(-17, Math.min(...le) - 0.5);
        const yMax = Math.max(...le) + 0.5;
        const ax = axes(w, h, xMin, xMax, yMin, yMax, { l: 44, r: 16, t: 16, b: 30 });
        drawGrid(ctx, ax, { xLabel: "log₁₀ h", yLabel: "log₁₀ |f(h) − exact|" });
        // Formal-order reference line through the fine-grid point.
        const hf = pb.length / N1;
        const ef = Math.log10(Math.max(trueErr1, 1e-17));
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(ax.X(xMin), ax.Y(ef + pb.formal * (xMin - Math.log10(hf))));
        ctx.lineTo(ax.X(xMax), ax.Y(ef + pb.formal * (xMax - Math.log10(hf))));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        lh.forEach((x, i) => (i ? ctx.lineTo(ax.X(x), ax.Y(le[i])) : ctx.moveTo(ax.X(x), ax.Y(le[i]))));
        ctx.stroke();
        ctx.fillStyle = INK.cool;
        lh.forEach((x, i) => {
          ctx.beginPath();
          ctx.arc(ax.X(x), ax.Y(le[i]), 2.4, 0, 2 * Math.PI);
          ctx.fill();
        });
        // The three grids of the study
        [N3, N2, N1].forEach((N, i) => {
          const f = [study.f3, study.f2, study.f1][i];
          const x = Math.log10(pb.length / N);
          const y = Math.log10(Math.max(Math.abs(f - pb.exact), 1e-17));
          ctx.fillStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(ax.X(x), ax.Y(y), 5, 0, 2 * Math.PI);
          ctx.fill();
          label(ctx, `f${3 - i}`, ax.X(x) + 7, ax.Y(y) - 7, INK.accent);
        });
        // Error left after Richardson extrapolation, plotted at the fine-grid h.
        const yx = Math.log10(Math.max(trueErrExt, 1e-17));
        ctx.strokeStyle = INK.good;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ax.X(Math.log10(hf)), ax.Y(yx), 5, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
        label(ctx, "f_ext", ax.X(Math.log10(hf)) + 8, ax.Y(yx) + 4, INK.good);
        label(ctx, `dashed: slope ${pb.formal} (formal order)`, ax.left + ax.width - 4, ax.top + 12, INK.fg3, "right");
        label(ctx, pb.note, ax.left + ax.width - 4, ax.top + 26, INK.fg3, "right");
      }}
    />
  );
}
