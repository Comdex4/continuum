"use client";

import { SimFrame, useParams, label, axes, drawGrid, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { parisCycles } from "@/content/lessons/fatigue-fracture";

/**
 * Fatigue crack growth in a wide plate by the Paris law, da/dN = C ΔK^m with ΔK = YΔσ√(πa) and Y constant,
 * integrated in closed form from a₀ to the critical length a_c, where K_max = Yσ_max√(πa) reaches K_c.
 * σ_max = Δσ/(1 − R). The Paris law here has no mean-stress (R) effect on the growth rate and no threshold.
 */

const FITS = [
  { name: "Ferrite–pearlite steel (Barsom–Rolfe)", C: 6.9e-12, m: 3.0 },
  { name: "Martensitic steel (Barsom–Rolfe)", C: 1.35e-10, m: 2.25 },
  { name: "Austenitic stainless steel (Barsom–Rolfe)", C: 5.6e-12, m: 3.25 },
  { name: "Aluminium alloy, representative (C = 1e-11, m = 3)", C: 1e-11, m: 3.0 },
];

const SPECS: ParamSpec[] = [
  { key: "geom", label: "Crack", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Central through-crack, Y = 1 (a = half-length)" }, { value: 1, label: "Edge crack, Y = 1.12 (a = depth)" }] },
  { key: "ds", label: "Stress range Δσ", min: 20, max: 300, step: 5, unit: "MPa", format: (v) => `${v} MPa` },
  { key: "R", label: "Stress ratio R = σmin/σmax", min: 0, max: 0.7, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "a0", label: "Initial crack a₀", min: 0.1, max: 10, step: 0.1, unit: "mm", format: (v) => `${v.toFixed(1)} mm` },
  { key: "Kc", label: "Fracture toughness K_c", min: 15, max: 150, step: 1, unit: "MPa√m", format: (v) => `${v} MPa√m` },
  { key: "mat", label: "Paris-law fit (da/dN in m/cycle, ΔK in MPa√m)", min: 0, max: FITS.length - 1, step: 1, options: FITS.map((f, i) => ({ value: i, label: f.name })) },
];

export default function CrackGrowthSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { geom: 1, ds: 120, R: 0, a0: 1, Kc: 34, mat: 3 });
  const fit = FITS[Math.round(p.mat)] ?? FITS[0];
  const Y = p.geom >= 0.5 ? 1.12 : 1;
  const smax = p.ds / (1 - p.R);
  const a0 = p.a0 * 1e-3;
  const ac = (p.Kc / (Y * smax)) ** 2 / Math.PI;
  const alreadyCritical = ac <= a0;
  const Nf = alreadyCritical ? 0 : parisCycles(a0, ac, p.ds, Y, fit.C, fit.m);
  const N2 = !alreadyCritical && 2 * a0 < ac ? parisCycles(a0, 2 * a0, p.ds, Y, fit.C, fit.m) : NaN;
  const dK0 = Y * p.ds * Math.sqrt(Math.PI * a0);
  const dKc = Y * p.ds * Math.sqrt(Math.PI * ac);
  const constK = alreadyCritical ? 0 : (ac - a0) / (fit.C * dK0 ** fit.m);

  return (
    <SimFrame
      title="Crack growth: from a small flaw to fracture"
      model="exact"
      height={380}
      assumptions={[
        "Linear elastic fracture mechanics in a wide plate: K = Yσ√(πa) with Y constant (1 for a central crack, 1.12 for an edge crack); finite-width and plasticity corrections are ignored.",
        "Paris law da/dN = CΔK^m, integrated exactly in closed form; no growth threshold and no effect of R or of load sequence on the rate.",
        "Fracture when K_max = Yσ_max√(πa) reaches K_c, with σ_max = Δσ/(1 − R).",
        "The steel fits are Barsom and Rolfe's published scatter-band fits; the aluminium fit is a representative order of magnitude, not data for a particular alloy. Real C and m depend on alloy, environment and R.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Initial ΔK and σ_max", value: `${sig(dK0, 3)} MPa√m, σ_max = ${sig(smax, 4)} MPa` },
        { label: "Critical crack length a_c", value: alreadyCritical ? `${sig(ac * 1000, 3)} mm: the initial crack is already critical` : `${sig(ac * 1000, 4)} mm (ΔK there ${sig(dKc, 3)} MPa√m)` },
        { label: "Cycles to failure N_f", value: alreadyCritical ? "0" : `${sig(Nf, 4)}`, accent: true },
        { label: "Share of life to double a₀", value: Number.isFinite(N2) ? `${sig((100 * N2) / Nf, 3)}% (${sig(N2, 3)} cycles)` : "—" },
        { label: "Inspection interval (N_f/2)", value: alreadyCritical ? "—" : `${sig(Nf / 2, 3)} cycles` },
        { label: "If ΔK were held at its initial value", value: alreadyCritical ? "—" : `${sig(constK, 3)} cycles (${sig(constK / Nf, 3)}× too many)` },
      ]}
      draw={(ctx, w, h) => {
        if (alreadyCritical) {
          label(ctx, "K_max ≥ K_c at the initial crack length: the plate fractures on the first cycle.", w / 2, h / 2, INK.bad, "center");
          return;
        }
        const aMax = ac * 1000 * 1.1;
        const a = axes(w, h, 0, Nf * 1.05, 0, aMax, { l: 52, r: 18, t: 18, b: 32 });
        drawGrid(ctx, a, { xLabel: "cycles N", yLabel: "a (mm)" });
        // Closed-form a(N): a^(1 − m/2) = a₀^(1 − m/2) − (m/2 − 1)·B·N.
        const B = fit.C * (Y * p.ds * Math.sqrt(Math.PI)) ** fit.m;
        const e = 1 - fit.m / 2;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= 300; i++) {
          const N = (Nf * i) / 300;
          const base = a0 ** e - (fit.m / 2 - 1) * B * N;
          const aa = (base > 0 ? base ** (1 / e) : ac) * 1000;
          const x = a.X(N);
          const y = a.Y(Math.min(aa, ac * 1000));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        // Critical length and the inspection interval.
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = INK.bad;
        ctx.beginPath();
        ctx.moveTo(a.X(0), a.Y(ac * 1000));
        ctx.lineTo(a.X(Nf * 1.05), a.Y(ac * 1000));
        ctx.stroke();
        ctx.strokeStyle = INK.cool;
        ctx.beginPath();
        ctx.moveTo(a.X(Nf / 2), a.Y(0));
        ctx.lineTo(a.X(Nf / 2), a.Y(aMax));
        ctx.stroke();
        ctx.restore();
        label(ctx, `a_c = ${sig(ac * 1000, 3)} mm`, a.X(0) + 6, a.Y(ac * 1000) - 6, INK.bad);
        label(ctx, "N_f/2", a.X(Nf / 2) + 4, a.Y(aMax) + 12, INK.cool);
        label(ctx, `N_f = ${sig(Nf, 3)}`, a.X(Nf) - 4, a.Y(ac * 1000) + 14, INK.fg, "right");
      }}
    />
  );
}
