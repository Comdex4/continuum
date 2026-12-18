"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { popeModel, POPE_C } from "./turbulence-models";
import { band, drawLogGrid, logAxes, strokePath, vmark } from "./turbulence-plot";

/**
 * Pope's model energy spectrum for given Re_L, ε and ν: the energy-containing,
 * inertial and dissipation ranges, the Kolmogorov scales, and the compensated
 * and premultiplied forms used to read ε and to see where k and ε live.
 */

const FLUIDS = [
  { nu: 1.5e-5, name: "air at 20 °C" },
  { nu: 1.0e-6, name: "water at 20 °C" },
];

const SPECS: ParamSpec[] = [
  { key: "logRe", label: "Reynolds number Re_L = k²/(εν)", min: 1.5, max: 8, step: 0.1, format: (v) => `10^${v.toFixed(1)} ≈ ${sig(10 ** v, 2)}` },
  { key: "logEps", label: "Dissipation rate ε", min: -4, max: 3, step: 0.1, format: (v) => `${sig(10 ** v, 2)} W/kg` },
  { key: "fluid", label: "Fluid", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Air" }, { value: 1, label: "Water" }] },
  { key: "view", label: "Plot", min: 0, max: 2, step: 1, options: [{ value: 0, label: "E(κ)" }, { value: 1, label: "Compensated" }, { value: 2, label: "Premultiplied" }] },
];

export default function TurbulenceModelSpectrumSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { logRe: 5, logEps: 0, fluid: 0, view: 0 });
  const ReL = 10 ** p.logRe;
  const model = useMemo(() => popeModel(10 ** p.logRe), [p.logRe]);
  const fl = FLUIDS[Math.round(p.fluid)] ?? FLUIDS[0];
  const nu = fl.nu;
  const eps = 10 ** p.logEps;
  const k = Math.sqrt(ReL * eps * nu);
  const L = k ** 1.5 / eps;
  const up = Math.sqrt((2 * k) / 3);
  const eta = (nu ** 3 / eps) ** 0.25;
  const tauEta = Math.sqrt(nu / eps);
  const vEta = (nu * eps) ** 0.25;
  const ReLam = Math.sqrt((20 / 3) * ReL);
  const kEI = (2 * Math.PI) / (L / 6);
  const kDI = (2 * Math.PI) / (60 * eta);
  const hasInertial = kDI > kEI;
  const fracK = model.energyBelow(kEI * eta);
  const fracD = 1 - model.dissipationBelow(kDI * eta);
  const scaleE = (eps * nu ** 5) ** 0.25;
  const view = Math.round(p.view);

  return (
    <SimFrame
      title="Model energy spectrum"
      model="numerical"
      height={420}
      assumptions={[
        "Pope's model spectrum for isotropic turbulence (Turbulent Flows, 2000): E(κ) = C ε^(2/3) κ^(−5/3) f_L(κL) f_η(κη), with C = 1.5, p₀ = 2 and β = 5.2. C is the empirical Kolmogorov constant (measurements give about 1.4–1.7).",
        "c_L and c_η are solved numerically at each Re_L so that the spectrum integrates to k and its dissipation 2ν∫κ²E dκ equals ε (at high Re they tend to 6.78 and 0.40).",
        "L = k^(3/2)/ε and Re_L = k^(1/2)L/ν = k²/(εν), so L/η = Re_L^(3/4) exactly. Re_λ = (20Re_L/3)^(1/2) assumes isotropy.",
        "The range boundaries are Pope's conventional demarcations, κ_EI = 2π/(L/6) and κ_DI = 2π/(60η); the ranges blend into each other rather than switch.",
        "This is a fitted model of measured spectra, not a solution of the Navier–Stokes equations; real flows are not exactly isotropic.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "k, u′ = (2k/3)^(1/2)", value: `${sig(k, 3)} m²/s², ${sig(up, 3)} m/s` },
        { label: "L = k^(3/2)/ε", value: `${sig(L, 3)} m` },
        { label: "η = (ν³/ε)^(1/4)", value: `${sig(eta * 1000, 3)} mm`, accent: true },
        { label: "τ_η = (ν/ε)^(1/2), v_η = (νε)^(1/4)", value: `${sig(tauEta * 1000, 3)} ms, ${sig(vEta, 3)} m/s` },
        { label: "L/η = Re_L^(3/4)", value: sig(model.LoverEta, 3) },
        { label: "Re_λ", value: sig(ReLam, 3) },
        { label: "k below κ_EI", value: `${sig(fracK * 100, 3)} %` },
        { label: "ε above κ_DI", value: `${sig(fracD * 100, 3)} %` },
        { label: "Fitted c_L, c_η", value: `${sig(model.cL, 3)}, ${sig(model.cEta, 3)}` },
      ]}
      draw={(ctx, w, h) => {
        const lk0 = Math.floor(Math.log10(0.1 / L));
        const lk1 = Math.ceil(Math.log10(3 / eta));
        const shadeRanges = (a: ReturnType<typeof logAxes>) => {
          band(ctx, a, a.x0, Math.log10(kEI), "rgba(157,182,212,.06)");
          if (hasInertial) band(ctx, a, Math.log10(kEI), Math.log10(kDI), "rgba(232,180,126,.05)");
          band(ctx, a, Math.log10(kDI), a.x1, "rgba(220,143,128,.06)");
        };
        const marks = (a: ReturnType<typeof logAxes>) => {
          vmark(ctx, a, Math.log10(kEI), INK.cool, "κ_EI = 12π/L", 0);
          vmark(ctx, a, Math.log10(kDI), INK.bad, "κ_DI = 2π/60η", 1);
          vmark(ctx, a, Math.log10(1 / eta), INK.fg2, "κ = 1/η", 2, [2, 3]);
          const yb = a.top + a.height - 22;
          label(ctx, "energy-containing", a.left + 4, yb, INK.cool);
          if (hasInertial) label(ctx, "inertial", (a.X(Math.log10(kEI)) + a.X(Math.log10(kDI))) / 2, yb, INK.accent, "center");
          else label(ctx, "no inertial range", (a.X(Math.log10(kEI)) + a.X(Math.log10(kDI))) / 2, yb, INK.fg2, "center");
          label(ctx, "dissipation", Math.min(a.left + a.width - 4, a.X(Math.log10(kDI)) + 60), yb, INK.bad, "right");
        };
        const n = 360;
        const ks: number[] = [];
        for (let i = 0; i <= n; i++) ks.push(10 ** (lk0 + ((lk1 - lk0) * i) / n));
        const Ek = ks.map((kk) => model.E(kk * eta) * scaleE);
        if (view === 0) {
          let emax = 0;
          for (const e of Ek) emax = Math.max(emax, e);
          const ly1 = Math.ceil(Math.log10(emax) + 0.2);
          const ly0 = ly1 - 10;
          const a = logAxes(w, h, lk0, lk1, ly0, ly1);
          shadeRanges(a);
          drawLogGrid(ctx, a, { xLabel: "κ (1/m)", yLabel: "E(κ) (m³/s²)" });
          const inert = ks.map((kk) => [Math.log10(kk), Math.log10(POPE_C * eps ** (2 / 3) * kk ** (-5 / 3))] as [number, number]);
          strokePath(ctx, a, inert, INK.fg3, 1, [5, 4]);
          strokePath(ctx, a, ks.map((kk, i) => [Math.log10(kk), Math.log10(Ek[i])] as [number, number]), INK.accent, 2);
          marks(a);
          label(ctx, "dashed: C ε^(2/3) κ^(−5/3)", a.left + a.width - 4, a.top + a.height - 8, INK.fg3, "right");
        } else if (view === 1) {
          const a = logAxes(w, h, Math.log10(eta) + lk0, Math.log10(eta) + lk1, 0, 2.5, { l: 44, r: 16, t: 16, b: 30 });
          drawLogGrid(ctx, a, { xLabel: "κη", yLabel: "E κ^(5/3) ε^(−2/3)", yLog: false });
          const comp = ks.map((kk, i) => [Math.log10(kk * eta), (Ek[i] * kk ** (5 / 3)) / eps ** (2 / 3)] as [number, number]);
          strokePath(ctx, a, [[a.x0, POPE_C], [a.x1, POPE_C]], INK.good, 1, [5, 4]);
          label(ctx, `C = ${POPE_C} (empirical)`, a.left + 6, a.Y(POPE_C) - 6, INK.good);
          strokePath(ctx, a, comp, INK.accent, 2);
          vmark(ctx, a, Math.log10(kEI * eta), INK.cool, "κ_EI", 0);
          vmark(ctx, a, Math.log10(kDI * eta), INK.bad, "κ_DI", 1);
          label(ctx, hasInertial ? "a plateau at C marks the inertial range" : "no plateau: Re too low for an inertial range", a.left + a.width - 6, a.top + a.height - 8, INK.fg2, "right");
        } else {
          let m = 0;
          const pk = ks.map((kk, i) => (kk * Ek[i]) / k);
          const pd = ks.map((kk, i) => (kk * 2 * nu * kk * kk * Ek[i]) / eps);
          for (let i = 0; i <= n; i++) m = Math.max(m, pk[i], pd[i]);
          const a = logAxes(w, h, Math.log10(eta) + lk0, Math.log10(eta) + lk1, 0, m * 1.15, { l: 44, r: 16, t: 16, b: 30 });
          drawLogGrid(ctx, a, { xLabel: "κη", yLabel: "premultiplied (area ∝ share)", yLog: false });
          strokePath(ctx, a, ks.map((kk, i) => [Math.log10(kk * eta), pk[i]] as [number, number]), INK.accent, 2);
          strokePath(ctx, a, ks.map((kk, i) => [Math.log10(kk * eta), pd[i]] as [number, number]), INK.bad, 2);
          vmark(ctx, a, Math.log10(kEI * eta), INK.cool, "κ_EI", 0);
          vmark(ctx, a, Math.log10(kDI * eta), INK.cool, "κ_DI", 1);
          label(ctx, "— κE(κ)/k: where the energy is", a.left + 6, a.top + a.height - 22, INK.accent);
          label(ctx, "— 2νκ³E(κ)/ε: where it is dissipated", a.left + 6, a.top + a.height - 8, INK.bad);
        }

      }}
    />
  );
}
