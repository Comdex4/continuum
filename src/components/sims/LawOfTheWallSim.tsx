"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { frictionColebrook, frictionHaaland, frictionLogLaw, spaldingUplus } from "./turbulence-models";
import { band, drawLogGrid, logAxes, strokePath, vmark } from "./turbulence-plot";

/**
 * The law of the wall in wall units (viscous sublayer, buffer layer, log law,
 * with Spalding's composite through all three) for a smooth pipe, with the
 * friction factor the log law implies compared with Colebrook and Haaland.
 */

const FLUIDS = [
  { nu: 1.0e-6, rho: 998, name: "Water" },
  { nu: 1.5e-5, rho: 1.2, name: "Air" },
];
const DIAMS = [0.025, 0.05, 0.1, 0.5];

const SPECS: ParamSpec[] = [
  { key: "logRe", label: "Pipe Reynolds number Re = U_b D/ν", min: 3.7, max: 7, step: 0.05, format: (v) => `${sig(10 ** v, 3)}` },
  { key: "fluid", label: "Fluid", min: 0, max: 1, step: 1, options: FLUIDS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "D", label: "Pipe diameter", min: 0, max: 3, step: 1, options: DIAMS.map((d, i) => ({ value: i, label: `${d * 1000} mm` })) },
  { key: "yp1", label: "First-cell target y⁺", min: 1, max: 100, step: 1, options: [1, 5, 30, 100].map((v) => ({ value: v, label: `${v}` })) },
  { key: "kappa", label: "von Kármán constant κ (empirical)", min: 0.37, max: 0.44, step: 0.005, format: (v) => v.toFixed(3) },
  { key: "B", label: "Log-law intercept B (empirical)", min: 4.5, max: 6, step: 0.1, format: (v) => v.toFixed(1) },
];

export default function LawOfTheWallSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { logRe: 5, fluid: 0, D: 1, yp1: 1, kappa: 0.41, B: 5.0 });
  const fl = FLUIDS[Math.round(p.fluid)] ?? FLUIDS[0];
  const D = DIAMS[Math.round(p.D)] ?? 0.05;
  const Re = 10 ** p.logRe;
  const Ub = (Re * fl.nu) / D;
  const fC = frictionColebrook(Re);
  const fH = frictionHaaland(Re);
  const fLog = frictionLogLaw(Re, p.kappa, p.B);
  const ut = Ub * Math.sqrt(fC / 8);
  const lnu = fl.nu / ut;
  const ReTau = D / 2 / lnu;
  const y1 = p.yp1 * lnu;
  const dpdx = (fC * fl.rho * Ub * Ub) / (2 * D);
  const logTop = 0.15 * ReTau;
  const fmtLen = (m: number) => (m < 1e-3 ? `${sig(m * 1e6, 3)} μm` : `${sig(m * 1000, 3)} mm`);

  return (
    <SimFrame
      title="Law of the wall"
      model="exact"
      height={460}
      assumptions={[
        "Smooth wall, fully developed turbulent pipe flow, zero pressure-gradient effects on the inner layer. Wall units: u_τ = (τ_w/ρ)^(1/2), y⁺ = y u_τ/ν, u⁺ = U/u_τ.",
        "Viscous sublayer u⁺ = y⁺ (y⁺ < 5); log law u⁺ = (1/κ) ln y⁺ + B (y⁺ > 30 and y/R < 0.15, a common choice for its upper limit). κ ≈ 0.41 and B ≈ 5.0 are empirical: published fits range over about 0.38–0.42 and 4.9–5.5.",
        "The solid curve is Spalding's (1961) single formula, which follows the sublayer, bridges the buffer layer and joins the log law. The outer (wake) region near the pipe centre is not modelled.",
        "u_τ is computed from the Colebrook friction factor: τ_w = f ρU_b²/8, so u_τ = U_b (f/8)^(1/2).",
        "Log-law friction: integrating the log law over the whole cross-section gives √(8/f) = (1/κ) ln(Re√f / (2√8)) + B − 3/(2κ). It ignores the sublayer and the wake, which is why it differs from Colebrook by several per cent.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Bulk velocity U_b", value: `${sig(Ub, 3)} m/s` },
        { label: "f Colebrook / Haaland", value: `${sig(fC, 4)} / ${sig(fH, 4)}` },
        { label: "f from the log law", value: `${sig(fLog, 4)} (${fLog > fC ? "+" : ""}${sig((fLog / fC - 1) * 100, 2)} %)`, accent: true },
        { label: "u_τ, viscous length ν/u_τ", value: `${sig(ut, 3)} m/s, ${fmtLen(lnu)}` },
        { label: "Re_τ = R u_τ/ν", value: sig(ReTau, 3) },
        { label: `First cell at y⁺ = ${p.yp1}`, value: fmtLen(y1) },
        { label: "Sublayer edge (y⁺ = 5)", value: fmtLen(5 * lnu) },
        { label: "Pressure drop Δp/L", value: `${sig(dpdx, 3)} Pa/m` },
      ]}
      draw={(ctx, w, h) => {
        // --- Profile in wall units ---
        const topH = h * 0.58;
        const lx1 = Math.max(3, Math.ceil(Math.log10(ReTau) + 0.05));
        const a = logAxes(w, topH, -0.5, lx1, 0, 32, { l: 44, r: 16, t: 14, b: 28 });
        band(ctx, a, -0.5, Math.log10(5), "rgba(157,182,212,.07)");
        band(ctx, a, Math.log10(5), Math.log10(30), "rgba(242,241,238,.04)");
        if (logTop > 30) band(ctx, a, Math.log10(30), Math.log10(logTop), "rgba(232,180,126,.06)");
        band(ctx, a, Math.log10(Math.max(30, logTop)), Math.log10(ReTau), "rgba(220,143,128,.05)");
        drawLogGrid(ctx, a, { xLabel: "y⁺ (log)", yLabel: "u⁺", yLog: false });
        const n = 300;
        const sub: [number, number][] = [];
        const lg: [number, number][] = [];
        const sp: [number, number][] = [];
        for (let i = 0; i <= n; i++) {
          const ly = a.x0 + ((Math.min(a.x1, Math.log10(ReTau)) - a.x0) * i) / n;
          const yp = 10 ** ly;
          sub.push([ly, yp]);
          lg.push([ly, yp > 1 ? Math.log(yp) / p.kappa + p.B : NaN]);
          sp.push([ly, spaldingUplus(yp, p.kappa, p.B)]);
        }
        strokePath(ctx, a, sub, INK.cool, 1, [5, 4]);
        strokePath(ctx, a, lg, INK.good, 1, [5, 4]);
        strokePath(ctx, a, sp, INK.accent, 2);
        vmark(ctx, a, Math.log10(p.yp1), INK.fg2, `first cell y⁺ = ${p.yp1}`, 0, [2, 3]);
        vmark(ctx, a, Math.log10(ReTau), INK.bad, "pipe centre y⁺ = Re_τ", 1);
        const yl = a.top + a.height - 8;
        label(ctx, "sublayer", a.X(Math.log10(1.2)), yl, INK.cool);
        label(ctx, "buffer", a.X(Math.log10(12)), yl, INK.fg2, "center");
        if (logTop > 60) label(ctx, "log region", a.X((Math.log10(30) + Math.log10(logTop)) / 2), yl, INK.accent, "center");
        label(ctx, "- - u⁺ = y⁺", a.left + 6, a.top + 24, INK.cool);
        label(ctx, `- - u⁺ = ln(y⁺)/${p.kappa.toFixed(3)} + ${p.B.toFixed(1)}`, a.left + 6, a.top + 36, INK.good);
        label(ctx, "— Spalding's composite", a.left + 6, a.top + 48, INK.accent);

        // --- Friction factor against Re ---
        const b = logAxes(w, h, 3, 7.2, Math.log10(0.005), Math.log10(0.06), { l: 44, r: 16, t: topH + 18, b: 28 });
        drawLogGrid(ctx, b, { xLabel: "Re (log)", yLabel: "Darcy f (log)" });
        const m = 160;
        const cC: [number, number][] = [];
        const cH: [number, number][] = [];
        const cL: [number, number][] = [];
        const lam: [number, number][] = [];
        for (let i = 0; i <= m; i++) {
          const lr = 3 + (4.2 * i) / m;
          const r = 10 ** lr;
          if (r >= 4000) {
            cC.push([lr, Math.log10(frictionColebrook(r))]);
            cH.push([lr, Math.log10(frictionHaaland(r))]);
            cL.push([lr, Math.log10(frictionLogLaw(r, p.kappa, p.B))]);
          }
          if (r <= 2300) lam.push([lr, Math.log10(64 / r)]);
        }
        strokePath(ctx, b, lam, INK.fg3, 1);
        strokePath(ctx, b, cH, INK.cool, 1, [5, 4]);
        strokePath(ctx, b, cC, INK.good, 2);
        strokePath(ctx, b, cL, INK.accent, 1.5);
        vmark(ctx, b, p.logRe, INK.fg2, undefined, 0, [2, 3]);
        label(ctx, "— Colebrook (smooth)", b.left + b.width - 6, b.top + 12, INK.good, "right");
        label(ctx, "- - Haaland", b.left + b.width - 6, b.top + 24, INK.cool, "right");
        label(ctx, "— log law integrated", b.left + b.width - 6, b.top + 36, INK.accent, "right");
        label(ctx, "— 64/Re (laminar)", b.left + 6, b.top + 26, INK.fg3);
      }}
    />
  );
}
