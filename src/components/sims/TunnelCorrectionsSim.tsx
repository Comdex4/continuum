"use client";

import { SimFrame, useParams, axes, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { blockageFactor } from "./expfluids";

/**
 * Blockage correction and uncertainty budget for a drag measurement in a
 * closed test section: C_D = F/(qS), corrected for wake blockage, with the
 * standard uncertainties combined in quadrature.
 */

const SPECS: ParamSpec[] = [
  { key: "sc", label: "Blockage ratio S/C", min: 0.5, max: 20, step: 0.1, unit: "%" },
  { key: "cdu", label: "Uncorrected C_D = F/(q_u S)", min: 0.05, max: 1.5, step: 0.005 },
  {
    key: "wake",
    label: "Model type",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "Bluff (Maskell)" },
      { value: 1, label: "Streamlined (wake term only)" },
    ],
  },
  { key: "uF", label: "Force uncertainty u(F)/F", min: 0, max: 3, step: 0.1, unit: "%" },
  { key: "uq", label: "Dynamic-pressure uncertainty u(q)/q", min: 0, max: 3, step: 0.1, unit: "%" },
  { key: "uS", label: "Reference-area uncertainty u(S)/S", min: 0, max: 3, step: 0.1, unit: "%" },
  { key: "uc", label: "Uncertainty of the correction itself", min: 0, max: 100, step: 5, unit: "% of it" },
];

const NAMES = ["force", "dynamic pressure", "reference area", "blockage correction"];

export default function TunnelCorrectionsSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { sc: 4.6, cdu: 0.315, wake: 0, uF: 0.3, uq: 0.8, uS: 0.5, uc: 25 });
  const bluff = p.wake === 0;
  const k = blockageFactor(p.cdu, p.sc / 100, bluff);
  const cdc = p.cdu / k;
  const corr = (1 - 1 / k) * 100;
  const terms = [p.uF, p.uq, p.uS, (p.uc / 100) * corr];
  const comb = Math.sqrt(terms.reduce((s, v) => s + v * v, 0));
  const uC = (comb / 100) * cdc;
  const top = terms.indexOf(Math.max(...terms));
  const big = p.sc > 10;

  return (
    <SimFrame
      title="Wind-tunnel blockage correction and uncertainty budget"
      model="exact"
      height={400}
      assumptions={[
        "Closed test section of cross-section C; model frontal area S. Bluff bodies: Maskell's (1963) correction q_c/q_u = 1 + (5/2)·C_Du·S/C. Streamlined bodies: wake blockage only, ε_wb = C_Du·S/(4C), so q_c/q_u ≈ 1 + ½·C_Du·S/C; solid blockage, which depends on the model's volume and shape, is not included.",
        "The corrections are themselves approximations, valid for modest blockage; the warning above 10% is a display threshold, and test practice usually aims for a few per cent.",
        "C_D = F/(qS), so its relative standard uncertainty is the root-sum-square of those of F, q and S (independent errors, first-order propagation), plus the stated uncertainty of the correction.",
        "Standard (one-sigma) uncertainties; multiply by about 2 for a 95% interval.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "q_c / q_u", value: k.toFixed(4) },
        { label: "Corrected C_D", value: `${cdc.toFixed(4)} ± ${uC.toFixed(4)}`, accent: true },
        { label: "Size of the correction", value: `${sig(corr, 3)} % of C_D${big ? " · blockage above 10%: correction unreliable" : ""}` },
        { label: "Combined uncertainty", value: `${sig(comb, 3)} % · largest term: ${NAMES[top]}` },
        { label: "Bias if the correction is skipped", value: comb > 0 ? `${sig(corr / comb, 2)} standard uncertainties` : "—" },
      ]}
      draw={(ctx, w, h) => {
        // Test-section cross-section with the model's frontal area to scale.
        const boxH = Math.min(h * 0.42, 150);
        const boxW = boxH * 4 / 3;
        const bx = 24;
        const by = 26;
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, boxW, boxH);
        const area = (p.sc / 100) * boxW * boxH;
        const mw = Math.sqrt(area * 1.6);
        const mh = area / mw;
        ctx.fillStyle = big ? "rgba(220,143,128,.55)" : "rgba(232,180,126,.55)";
        ctx.fillRect(bx + boxW / 2 - mw / 2, by + boxH - mh - 4, mw, mh);
        label(ctx, "test section, looking downstream", bx, by - 8, INK.fg3);
        label(ctx, `S/C = ${p.sc.toFixed(1)}%`, bx + boxW / 2, by + boxH - mh - 10, big ? INK.bad : INK.accent, "center");

        // Uncertainty budget bars.
        const gx = bx + boxW + 40;
        const gw = w - gx - 16;
        const rows = [...terms.map((v, i) => ({ name: NAMES[i], v, color: INK.cool })), { name: "combined (RSS)", v: comb, color: INK.accent }, { name: "correction size", v: corr, color: INK.fg3 }];
        const vmax = Math.max(0.5, ...rows.map((r) => r.v)) * 1.1;
        const rh = Math.min(20, (boxH + 10) / rows.length);
        label(ctx, "relative standard uncertainty (%)", gx, by - 8, INK.fg3);
        rows.forEach((r, i) => {
          const y = by + i * rh;
          const bw = gw > 120 ? ((gw - 120) * r.v) / vmax : 0;
          ctx.fillStyle = r.color;
          ctx.globalAlpha = i === top ? 1 : 0.7;
          ctx.fillRect(gx + 120, y + 3, bw, rh - 7);
          ctx.globalAlpha = 1;
          label(ctx, r.name, gx, y + rh - 6, i === top ? INK.fg : INK.fg2);
          label(ctx, `${sig(r.v, 2)}`, gx + 124 + bw, y + rh - 6, INK.fg3);
        });

        // C_D number line: uncorrected and corrected with ±u and ±2u.
        const lo = Math.min(cdc - 3 * uC, p.cdu) - 0.01 * p.cdu;
        const hi = Math.max(cdc + 3 * uC, p.cdu) + 0.01 * p.cdu;
        const ax = axes(w, h, lo, hi, 0, 1, { l: 24, r: 24, t: by + boxH + 40, b: 30 });
        const base = ax.Y(0);
        ctx.strokeStyle = INK.line2;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax.left, base);
        ctx.lineTo(ax.left + ax.width, base);
        for (let i = 0; i <= 4; i++) {
          const x = ax.X(lo + ((hi - lo) * i) / 4);
          ctx.moveTo(x, base);
          ctx.lineTo(x, base + 4);
        }
        ctx.stroke();
        for (let i = 0; i <= 4; i++) label(ctx, (lo + ((hi - lo) * i) / 4).toFixed(3), ax.X(lo + ((hi - lo) * i) / 4), base + 15, INK.fg3, "center");
        label(ctx, "drag coefficient C_D", ax.left + ax.width, base + 27, INK.fg3, "right");
        const yy = ax.Y(0.55);
        ctx.strokeStyle = "rgba(232,180,126,.35)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(ax.X(cdc - 2 * uC), yy);
        ctx.lineTo(ax.X(cdc + 2 * uC), yy);
        ctx.stroke();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax.X(cdc - uC), yy);
        ctx.lineTo(ax.X(cdc + uC), yy);
        ctx.stroke();
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(ax.X(cdc), yy, 5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "corrected ± u, ± 2u", ax.X(cdc), yy - 14, INK.accent, "center");
        ctx.fillStyle = INK.fg2;
        ctx.beginPath();
        ctx.arc(ax.X(p.cdu), yy, 4, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "uncorrected", ax.X(p.cdu), yy + 20, INK.fg2, "center");
        ctx.lineWidth = 1;
      }}
    />
  );
}
