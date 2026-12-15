"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Steady 1D conduction through a two-layer wall with convective films on
 * both faces. Resistances per unit area add in series; the temperature drop
 * across each element is q·R.
 */

const T_IN = 20;
const T_OUT = -5;
const SPECS: ParamSpec[] = [
  { key: "k1", label: "Layer 1 conductivity k₁ (W/(m·K))", min: 0.1, max: 2, step: 0.05 },
  { key: "L1", label: "Layer 1 thickness (cm)", min: 0, max: 40, step: 1 },
  { key: "k2", label: "Insulation conductivity k₂ (W/(m·K))", min: 0.02, max: 0.2, step: 0.005 },
  { key: "L2", label: "Insulation thickness (cm)", min: 0, max: 30, step: 1 },
  { key: "h", label: "Outside film coefficient h (W/(m²·K))", min: 2, max: 50, step: 1 },
];

export function wallResistances(k1: number, L1cm: number, k2: number, L2cm: number, hOut: number) {
  const hIn = 7.7; // still indoor air, typical design value
  return [
    { name: "inside film", R: 1 / hIn },
    { name: "layer 1", R: L1cm / 100 / k1 },
    { name: "insulation", R: L2cm / 100 / k2 },
    { name: "outside film", R: 1 / hOut },
  ];
}

export default function ConductionSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { k1: 0.7, L1: 20, k2: 0.04, L2: 10, h: 10 });
  const Rs = wallResistances(p.k1, p.L1, p.k2, p.L2, p.h);
  const Rtot = Rs.reduce((s, r) => s + r.R, 0);
  const q = (T_IN - T_OUT) / Rtot;
  const temps = [T_IN];
  for (const r of Rs) temps.push(temps[temps.length - 1] - q * r.R);
  const big = Rs.reduce((m, r) => (r.R > m.R ? r : m), Rs[0]);

  return (
    <SimFrame
      title="Conduction through a composite wall"
      model="exact"
      height={430}
      assumptions={[
        `Steady one-dimensional conduction; indoor air ${T_IN} °C, outdoor air ${T_OUT} °C.`,
        "Inside film coefficient fixed at 7.7 W/(m²·K) (still indoor air, radiation included).",
        "Constant conductivities, perfect contact between layers, no thermal bridges.",
        "Films are drawn with a fixed width; their temperature drops are to scale.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Heat flux q", value: `${sig(q, 3)} W/m²`, accent: true },
        { label: "U-value 1/ΣR", value: `${sig(1 / Rtot, 3)} W/(m²·K)` },
        { label: "Interface temperature", value: `${sig(temps[2], 3)} °C` },
        { label: "Largest resistance", value: `${big.name} (${sig((big.R / Rtot) * 100, 3)} %)` },
      ]}
      draw={(ctx, w, h) => {
        const top = 30;
        const bot = h - 40;
        const left = 50;
        const right = w - 20;
        const film = 40;
        const wall = right - left - 2 * film;
        const tot = Math.max(1, p.L1 + p.L2);
        const w1 = (wall * p.L1) / tot;
        const w2 = (wall * p.L2) / tot;
        const xs = [left, left + film, left + film + w1, left + film + w1 + w2, right];
        const Y = (T: number) => top + ((T_IN + 2 - T) / (T_IN - T_OUT + 4)) * (bot - top);
        // Layers.
        ctx.fillStyle = "rgba(220,143,128,.14)";
        ctx.fillRect(xs[1], top, w1, bot - top);
        ctx.fillStyle = "rgba(242,241,238,.08)";
        ctx.fillRect(xs[2], top, w2, bot - top);
        ctx.strokeStyle = INK.line2;
        for (const x of xs.slice(1, 4)) {
          ctx.beginPath();
          ctx.moveTo(x, top);
          ctx.lineTo(x, bot);
          ctx.stroke();
        }
        label(ctx, "indoor air", left + film / 2, bot + 16, INK.fg3, "center");
        if (w1 > 40) label(ctx, "layer 1", xs[1] + w1 / 2, bot + 16, INK.fg3, "center");
        if (w2 > 40) label(ctx, "insulation", xs[2] + w2 / 2, bot + 16, INK.fg3, "center");
        label(ctx, "outdoor air", right - film / 2, bot + 16, INK.fg3, "center");
        // Temperature reference lines.
        for (const T of [T_IN, 0, T_OUT]) {
          ctx.strokeStyle = INK.line;
          ctx.beginPath();
          ctx.moveTo(left, Y(T));
          ctx.lineTo(right, Y(T));
          ctx.stroke();
          label(ctx, `${T} °C`, left - 6, Y(T) + 3, INK.fg3, "right");
        }
        // Profile.
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        xs.forEach((x, i) => (i ? ctx.lineTo(x, Y(temps[i])) : ctx.moveTo(x, Y(temps[i]))));
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = INK.fg;
        xs.slice(1, 4).forEach((x, i) => {
          ctx.beginPath();
          ctx.arc(x, Y(temps[i + 1]), 3, 0, Math.PI * 2);
          ctx.fill();
          label(ctx, `${sig(temps[i + 1], 3)}°`, x + 5, Y(temps[i + 1]) - 6, INK.fg2);
        });
        label(ctx, `q = ${sig(q, 3)} W/m² →`, left + 4, top - 10, INK.accent);
      }}
    />
  );
}
