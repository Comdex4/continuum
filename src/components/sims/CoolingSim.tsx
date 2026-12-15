"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Lumped-capacitance cooling of a sphere: (T − T∞)/(Tᵢ − T∞) = exp(−t/τ),
 * τ = ρcD/(6h). The Biot number hD/(6k) flags when the model is unreliable.
 */

const MATS = [
  { name: "Steel", rho: 7850, c: 470, k: 45 },
  { name: "Aluminium", rho: 2700, c: 900, k: 237 },
  { name: "Copper", rho: 8930, c: 385, k: 400 },
  { name: "Glass", rho: 2500, c: 840, k: 1.0 },
];
const TI = 400;
const TINF = 25;
const SPECS: ParamSpec[] = [
  { key: "h", label: "Heat transfer coefficient h (W/(m²·K))", min: 5, max: 500, step: 5 },
  { key: "D", label: "Diameter D (mm)", min: 1, max: 100, step: 1 },
  { key: "mat", label: "Material", min: 0, max: 3, step: 1, options: MATS.map((m, i) => ({ value: i, label: m.name })) },
];

export const coolingTau = (rho: number, c: number, Dm: number, h: number) => (rho * c * Dm) / (6 * h);

export default function CoolingSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { h: 50, D: 10, mat: 0 });
  const m = MATS[Math.round(p.mat)];
  const D = p.D / 1000;
  const tau = coolingTau(m.rho, m.c, D, p.h);
  const Bi = (p.h * (D / 6)) / m.k;
  const t100 = tau * Math.log((TI - TINF) / (100 - TINF));
  const tMax = 5 * tau;
  const ok = Bi < 0.1;

  return (
    <SimFrame
      title="Lumped cooling of a sphere"
      model="exact"
      height={360}
      assumptions={[
        `Sphere starts at ${TI} °C in fluid at ${TINF} °C with constant h and properties.`,
        "Lumped model: temperature uniform inside the sphere. Valid when Bi = h(V/A)/k < 0.1.",
        "Radiation is folded into h; no phase change.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Time constant τ = ρcD/(6h)", value: `${sig(tau, 3)} s`, accent: true },
        { label: "Time to reach 100 °C", value: `${sig(t100, 3)} s` },
        { label: "Biot number h(D/6)/k", value: sig(Bi, 2) },
        { label: "Lumped model", value: ok ? "valid (Bi < 0.1)" : "unreliable: interior lags the surface" },
      ]}
      draw={(ctx, w, h) => {
        const ax = axes(w, h, 0, tMax, 0, 420, { l: 52, r: 20, t: 16, b: 32 });
        drawGrid(ctx, ax, { xLabel: "t (s)", yLabel: "T (°C)" });
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(ax.X(0), ax.Y(TINF));
        ctx.lineTo(ax.X(tMax), ax.Y(TINF));
        ctx.moveTo(ax.X(tau), ax.Y(0));
        ctx.lineTo(ax.X(tau), ax.Y(420));
        ctx.stroke();
        ctx.setLineDash([]);
        plotFn(ctx, ax, (t) => TINF + (TI - TINF) * Math.exp(-t / tau), ok ? INK.accent : INK.bad, 1.8, ok ? undefined : [6, 4]);
        label(ctx, "τ", ax.X(tau) + 4, ax.top + 40, INK.fg3);
        label(ctx, `fluid ${TINF} °C`, ax.X(tMax) - 4, ax.Y(TINF) - 6, INK.fg3, "right");
        label(ctx, `${m.name}, D = ${Math.round(p.D)} mm`, ax.X(tMax) - 4, ax.top + 28, INK.fg2, "right");
        if (!ok) label(ctx, "Bi > 0.1: curve shown dashed", ax.X(tMax) - 4, ax.top + 42, INK.bad, "right");
      }}
    />
  );
}
