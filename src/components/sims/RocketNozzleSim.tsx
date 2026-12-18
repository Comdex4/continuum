"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { G0, cStar, exitPressureRatio, thrustCoefficient, expansionForPressure, isaPressure } from "./gasdyn";

/**
 * Ideal rocket performance: c* from chamber temperature, molar mass and γ;
 * the thrust coefficient from the expansion ratio and the ambient pressure
 * (ISA, by altitude); I_sp = c*·C_F/g₀. Frozen, calorically perfect,
 * one-dimensional isentropic expansion with the nozzle flowing full.
 */

const SPECS: ParamSpec[] = [
  { key: "Tc", label: "Chamber temperature T_c", min: 2000, max: 3800, step: 10, format: (v) => `${v.toFixed(0)} K` },
  { key: "molar", label: "Molar mass of products 𝓜", min: 2, max: 30, step: 0.5, format: (v) => `${v.toFixed(1)} g/mol` },
  { key: "gamma", label: "Ratio of specific heats γ", min: 1.12, max: 1.4, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "pc", label: "Chamber pressure p_c", min: 1, max: 25, step: 0.5, format: (v) => `${v.toFixed(1)} MPa` },
  { key: "eps", label: "Expansion ratio ε = A_e/A_t", min: 2, max: 150, step: 0.5, format: (v) => v.toFixed(1) },
  { key: "alt", label: "Altitude (ISA)", min: 0, max: 50, step: 0.5, format: (v) => `${v.toFixed(1)} km` },
];

/** Separation is likely once p_e falls below roughly this fraction of p_a (Summerfield). */
const SUMMERFIELD = 0.4;
const EPS_GRID = Array.from({ length: 121 }, (_, i) => 1.5 * Math.pow(300 / 1.5, i / 120));
const ALT_GRID = Array.from({ length: 101 }, (_, i) => i * 0.5);

export default function RocketNozzleSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { Tc: 3500, molar: 22, gamma: 1.22, pc: 7, eps: 16, alt: 0 });
  const g = p.gamma;
  const pcKPa = p.pc * 1000;
  const pa = isaPressure(p.alt);
  const paPc = pa / pcKPa;
  const cs = cStar(p.Tc, p.molar, g);
  const here = thrustCoefficient(p.eps, paPc, g);
  const vac = thrustCoefficient(p.eps, 0, g);
  const pe = here.pePc * pcKPa;
  const epsOpt = expansionForPressure(paPc, g);
  const cfOpt = thrustCoefficient(epsOpt, paPc, g).cf;
  const separated = pe < SUMMERFIELD * pa;
  const state = Math.abs(pe - pa) < 0.02 * pa ? "matched" : pe > pa ? "under-expanded" : separated ? "over-expanded: separation likely" : "over-expanded";

  const cfCurves = useMemo(
    () =>
      EPS_GRID.map((e) => ({
        e,
        amb: thrustCoefficient(e, paPc, g).cf,
        vac: thrustCoefficient(e, 0, g).cf,
        sep: exitPressureRatio(e, g) * pcKPa < SUMMERFIELD * paPc * pcKPa,
      })),
    [paPc, g, pcKPa],
  );
  const ispCurves = useMemo(
    () =>
      ALT_GRID.map((h) => {
        const r = isaPressure(h) / pcKPa;
        const fixed = (cs * thrustCoefficient(p.eps, r, g).cf) / G0;
        const best = (cs * thrustCoefficient(Math.min(expansionForPressure(r, g), 1e5), r, g).cf) / G0;
        return { h, fixed, best };
      }),
    [cs, p.eps, g, pcKPa],
  );

  return (
    <SimFrame
      title="Rocket nozzle performance"
      model="exact"
      height={400}
      assumptions={[
        "Ideal rocket: steady, one-dimensional, adiabatic, isentropic expansion of a calorically perfect gas with constant γ and molar mass (frozen composition) from stagnation conditions p_c, T_c in the chamber.",
        "The nozzle flows full and the exhaust leaves axially: no divergence, boundary-layer or recombination effects. Real engines deliver a few per cent less C_F.",
        "Ambient pressure from the International Standard Atmosphere (geopotential altitude, valid to 51 km).",
        "When p_e < 0.4 p_a (Summerfield's criterion, a rough guide) the flow will probably separate from the wall and the full-flowing formula no longer applies; those states are flagged, not modelled.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Characteristic velocity c*", value: `${sig(cs, 4)} m/s` },
        { label: "Exit pressure p_e vs ambient p_a", value: `${sig(pe, 3)} kPa vs ${sig(pa, 3)} kPa: ${state}`, accent: separated },
        { label: "C_F here / in vacuum", value: `${sig(here.cf, 4)} / ${sig(vac.cf, 4)}` },
        { label: "I_sp here / in vacuum", value: `${sig((cs * here.cf) / G0, 4)} s / ${sig((cs * vac.cf) / G0, 4)} s`, accent: !separated },
        { label: "Optimum ε at this altitude", value: `${sig(epsOpt, 4)} (C_F ${sig(cfOpt, 4)})` },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.5);
        // ---------- C_F against expansion ratio (log scale) ----------
        const lx = (e: number) => Math.log10(e);
        const cfMax = Math.max(...cfCurves.map((c) => c.vac)) * 1.08;
        const cfMin = Math.min(1, ...cfCurves.map((c) => c.amb).filter((v) => v > 0));
        const A = axes(split, h, lx(1.5), lx(300), Math.max(0, cfMin - 0.1), cfMax, { l: 46, r: 12, t: 14, b: 30 });
        drawGrid(ctx, A, { xLabel: "log₁₀ ε", yLabel: "C_F" });
        const line = (key: "amb" | "vac", color: string, dash: number[]) => {
          ctx.strokeStyle = color;
          ctx.setLineDash(dash);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          cfCurves.forEach((c, i) => (i ? ctx.lineTo(A.X(lx(c.e)), A.Y(c[key])) : ctx.moveTo(A.X(lx(c.e)), A.Y(c[key]))));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineWidth = 1;
        };
        // shade the likely-separation range
        const firstSep = cfCurves.find((c) => c.sep);
        if (firstSep) {
          ctx.fillStyle = "rgba(220,143,128,.1)";
          ctx.fillRect(A.X(lx(firstSep.e)), A.top, A.left + A.width - A.X(lx(firstSep.e)), A.height);
          label(ctx, "p_e < 0.4 p_a: separation likely", A.X(lx(firstSep.e)) + 4, A.top + A.height - 6, INK.bad);
        }
        line("vac", INK.fg3, [5, 4]);
        line("amb", INK.accent, []);
        if (epsOpt >= 1.5 && epsOpt <= 300) {
          ctx.strokeStyle = INK.good;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(A.X(lx(epsOpt)), A.top);
          ctx.lineTo(A.X(lx(epsOpt)), A.top + A.height);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "p_e = p_a", A.X(lx(epsOpt)) + 4, A.top + 22, INK.good);
        }
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(A.X(lx(p.eps)), A.Y(here.cf), 4.5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "solid: at this altitude   dashed: vacuum", A.left + 6, A.top + 10, INK.fg3);

        // ---------- I_sp against altitude ----------
        ctx.save();
        ctx.translate(split, 0);
        const vals = ispCurves.flatMap((c) => [c.fixed, c.best]);
        const iMax = Math.max(...vals) * 1.04;
        const iMin = Math.min(...vals) * 0.94;
        const B = axes(w - split, h, 0, 50, iMin, iMax, { l: 46, r: 14, t: 14, b: 30 });
        drawGrid(ctx, B, { xLabel: "altitude (km)", yLabel: "I_sp (s)" });
        const curve = (key: "fixed" | "best", color: string, dash: number[]) => {
          ctx.strokeStyle = color;
          ctx.setLineDash(dash);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ispCurves.forEach((c, i) => (i ? ctx.lineTo(B.X(c.h), B.Y(c[key])) : ctx.moveTo(B.X(c.h), B.Y(c[key]))));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineWidth = 1;
        };
        curve("best", INK.good, [2, 3]);
        curve("fixed", INK.accent, []);
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(B.X(p.alt), B.Y((cs * here.cf) / G0), 4.5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, `solid: ε = ${p.eps.toFixed(1)}   dotted: always matched`, B.left + 6, B.top + 10, INK.fg3);
        ctx.restore();
      }}
    />
  );
}
