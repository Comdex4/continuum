"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * The Carnot cycle on a T–s diagram and the Carnot efficiency curve.
 * Heat in = T_H Δs, heat out = T_C Δs, work = (T_H − T_C) Δs, with Δs = 1 kJ/K.
 */

const SPECS: ParamSpec[] = [
  { key: "TH", label: "Hot reservoir T_H (K)", min: 320, max: 2000, step: 10 },
  { key: "TC", label: "Cold reservoir T_C (K)", min: 200, max: 600, step: 5 },
];

export default function CarnotSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { TH: 800, TC: 300 });
  const TC = Math.min(p.TC, p.TH - 10);
  const TH = p.TH;
  const eta = 1 - TC / TH;

  return (
    <SimFrame
      title="Carnot cycle"
      model="exact"
      height={360}
      assumptions={[
        "Reversible cycle between two reservoirs: two isotherms and two isentropes.",
        "The entropy change on each isotherm is taken as 1 kJ/K, so the areas read directly in kJ.",
        "If T_C is set above T_H it is held 10 K below T_H.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Carnot efficiency 1 − T_C/T_H", value: `${sig(eta * 100, 3)} %`, accent: true },
        { label: "Per 1 kJ/K: heat in / work / rejected", value: `${sig(TH, 4)} / ${sig(TH - TC, 4)} / ${sig(TC, 4)} kJ` },
        { label: "Refrigerator COP T_C/(T_H − T_C)", value: sig(TC / (TH - TC), 3) },
        { label: "Heat pump COP T_H/(T_H − T_C)", value: sig(TH / (TH - TC), 3) },
      ]}
      draw={(ctx, w, h) => {
        const half = Math.floor(w * 0.5);
        const ax = axes(half, h, 0, 3, 0, 2100, { l: 48, r: 14, t: 14, b: 30 });
        drawGrid(ctx, ax, { xLabel: "s (kJ/K)", yLabel: "T (K)" });
        const s1 = 1;
        const s2 = 2;
        // Rejected heat: below T_C.
        ctx.fillStyle = "rgba(157,182,212,.18)";
        ctx.fillRect(ax.X(s1), ax.Y(TC), ax.X(s2) - ax.X(s1), ax.Y(0) - ax.Y(TC));
        // Work: between T_C and T_H.
        ctx.fillStyle = "rgba(232,180,126,.32)";
        ctx.fillRect(ax.X(s1), ax.Y(TH), ax.X(s2) - ax.X(s1), ax.Y(TC) - ax.Y(TH));
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(ax.X(s1), ax.Y(TH), ax.X(s2) - ax.X(s1), ax.Y(TC) - ax.Y(TH));
        ctx.lineWidth = 1;
        const cx = (ax.X(s1) + ax.X(s2)) / 2;
        label(ctx, "W", cx, (ax.Y(TH) + ax.Y(TC)) / 2 + 4, INK.fg, "center");
        if (ax.Y(0) - ax.Y(TC) > 18) label(ctx, "Q_C", cx, (ax.Y(TC) + ax.Y(0)) / 2 + 4, INK.cool, "center");
        label(ctx, "isothermal heat addition", cx, ax.Y(TH) - 6, INK.fg3, "center");
        label(ctx, "isentropic", ax.X(s2) + 4, (ax.Y(TH) + ax.Y(TC)) / 2, INK.fg3);
        // Efficiency against T_H at fixed T_C.
        const left = half + 10;
        const ax2 = axes(w - left, h, 0, 2000, 0, 100, { l: 44, r: 14, t: 14, b: 30 });
        ctx.save();
        ctx.translate(left, 0);
        drawGrid(ctx, ax2, { xLabel: "T_H (K)", yLabel: "η_Carnot (%)" });
        plotFn(ctx, ax2, (x) => (x > TC ? (1 - TC / x) * 100 : NaN), INK.accent, 1.6);
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(ax2.X(TH), ax2.Y(eta * 100), 4, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, `T_C = ${Math.round(TC)} K`, ax2.left + 8, ax2.top + 28, INK.fg3);
        ctx.restore();
      }}
    />
  );
}
