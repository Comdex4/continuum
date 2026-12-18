"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { FUELS, CP_PRODUCTS, H_FG_WATER, afrStoich, lhvMolar, flameTemperature } from "./gasdyn";

/**
 * Adiabatic flame temperature of a lean or stoichiometric mixture by the
 * textbook simplification: complete combustion, no dissociation, constant
 * product heat capacities, reactants at 298 K. The point is to see the
 * trends (dilution by excess air and nitrogen) and the model's limits.
 */

const SPECS: ParamSpec[] = [
  { key: "fuel", label: "Fuel", min: 0, max: FUELS.length - 1, step: 1, options: FUELS.map((f, i) => ({ value: i, label: `${f.name} ${f.formula}` })) },
  { key: "oxidiser", label: "Oxidiser", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Air (21% O₂)" }, { value: 1, label: "Pure oxygen" }] },
  { key: "phi", label: "Equivalence ratio φ (lean to stoichiometric)", min: 0.3, max: 1, step: 0.01, format: (v) => v.toFixed(2) },
];

const PHIS = Array.from({ length: 71 }, (_, i) => 0.3 + i * 0.01);
const SPECIES = [
  { key: "N2" as const, name: "N₂", color: "rgba(242,241,238,.35)" },
  { key: "H2O" as const, name: "H₂O", color: "#9db6d4" },
  { key: "CO2" as const, name: "CO₂", color: "#e8b47e" },
  { key: "O2" as const, name: "excess O₂", color: "#a3cbb0" },
];

export default function AdiabaticFlameSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fuel: 1, oxidiser: 0, phi: 1 });
  const fuel = FUELS[Math.round(p.fuel)] ?? FUELS[1];
  const ox = p.oxidiser === 1 ? "o2" : "air";
  const r = flameTemperature(fuel, p.phi, ox);
  const curves = useMemo(
    () => ({
      air: PHIS.map((phi) => flameTemperature(fuel, phi, "air").T),
      o2: PHIS.map((phi) => flameTemperature(fuel, phi, "o2").T),
    }),
    [fuel],
  );
  const lhvKg = lhvMolar(fuel) / fuel.M;
  const hhvKg = (lhvMolar(fuel) + (fuel.H / 2) * H_FG_WATER) / fuel.M;
  const afrSt = afrStoich(fuel);
  const shares = SPECIES.map((s) => ({ ...s, share: (r.n[s.key] * CP_PRODUCTS[s.key]) / r.sumCp }));

  return (
    <SimFrame
      title="Adiabatic flame temperature"
      model="exact"
      height={380}
      assumptions={[
        "Complete combustion of a lean or stoichiometric mixture (φ ≤ 1) to CO₂, H₂O (vapour), O₂ and N₂: no CO, H₂, OH or other dissociation products. Rich mixtures are not modelled.",
        "Reactants enter at 298 K; the burner is adiabatic, does no work, and kinetic energy is negligible, so the lower heating value goes entirely into heating the products.",
        "Product heat capacities are held constant at about their 1200 K values (CO₂ 56.3, H₂O 43.9, O₂ 35.7, N₂ 33.7 J/(mol·K)). Heats of formation are standard 298 K values for the gaseous fuels.",
        "Because dissociation is ignored the result overestimates real flames, by about 90 K for stoichiometric methane–air and by thousands of kelvin for oxy-fuel flames: treat those numbers as the model's failure, not a prediction.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Adiabatic flame temperature (model)", value: `${sig(r.T, 4)} K`, accent: true },
        { label: "Air–fuel ratio: stoichiometric, actual", value: ox === "air" ? `${sig(afrSt, 3)}, ${sig(afrSt / p.phi, 3)}` : "— (pure oxygen)" },
        { label: "Heating value LHV / HHV", value: `${sig(lhvKg, 3)} / ${sig(hhvKg, 3)} MJ/kg (LHV ${sig(lhvMolar(fuel), 4)} kJ/mol)` },
        { label: "Products per mol fuel", value: `${sig(r.n.CO2, 3)} CO₂, ${sig(r.n.H2O, 3)} H₂O, ${sig(r.n.O2, 3)} O₂, ${sig(r.n.N2, 3)} N₂` },
        { label: "Heat taken up by N₂", value: `${sig(100 * shares[0].share, 3)}%` },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.68);
        const tMax = Math.max(...curves.o2, ...curves.air);
        const top = p.oxidiser === 1 ? Math.ceil(tMax / 500) * 500 : 3000;
        const A = axes(split, h, 0.3, 1, 0, top, { l: 52, r: 14, t: 14, b: 30 });
        drawGrid(ctx, A, { xLabel: "equivalence ratio φ", yLabel: "T_ad (K)" });
        const plot = (vals: number[], color: string, dash: number[], width: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.setLineDash(dash);
          ctx.beginPath();
          let pen = false;
          PHIS.forEach((phi, i) => {
            const v = vals[i];
            if (v > top) {
              pen = false;
              return;
            }
            if (pen) ctx.lineTo(A.X(phi), A.Y(v));
            else ctx.moveTo(A.X(phi), A.Y(v));
            pen = true;
          });
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineWidth = 1;
        };
        plot(curves.air, ox === "air" ? INK.accent : INK.fg3, [], ox === "air" ? 2 : 1.2);
        plot(curves.o2, ox === "o2" ? INK.accent : INK.fg3, [5, 4], ox === "o2" ? 2 : 1.2);
        if (r.T <= top) {
          ctx.fillStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(A.X(p.phi), A.Y(r.T), 4.5, 0, 2 * Math.PI);
          ctx.fill();
        }
        // Dissociation becomes significant above about 2000 K.
        if (top > 2000) {
          ctx.fillStyle = "rgba(220,143,128,.08)";
          ctx.fillRect(A.left, A.top, A.width, A.Y(2000) - A.top);
          label(ctx, "above ~2000 K: dissociation (not modelled) matters", A.left + 6, A.Y(2000) - 6, INK.bad);
        }
        label(ctx, "solid: air   dashed: oxygen", A.left + 6, A.top + 10, INK.fg3);

        // Heat-capacity share bar
        const bx = split + 24;
        const bw = Math.min(46, (w - split) * 0.3);
        const by0 = h - 30;
        const bh = h - 60;
        let y = by0;
        label(ctx, "where the heat goes", bx - 10, 16, INK.fg2);
        for (const s of shares) {
          const hh = s.share * bh;
          ctx.fillStyle = s.color;
          ctx.fillRect(bx, y - hh, bw, hh);
          if (hh > 12) label(ctx, `${s.name} ${sig(100 * s.share, 2)}%`, bx + bw + 6, y - hh / 2 + 3, INK.fg2);
          y -= hh;
        }
        label(ctx, "share of Σ n·c_p", bx - 10, h - 12, INK.fg3);
      }}
    />
  );
}
