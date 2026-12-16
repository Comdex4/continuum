"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { C_LIGHT, E_CHARGE, HC_EV_NM, H_PLANCK, M_ELECTRON, band, photonEV, spectralCss } from "./optics";

/**
 * Einstein's photoelectric equation K_max = hf − φ for four metals, and a
 * schematic photocurrent–voltage curve for the chosen one.
 */

const METALS = [
  { name: "Cs", phi: 2.1 },
  { name: "K", phi: 2.3 },
  { name: "Zn", phi: 4.3 },
  { name: "Cu", phi: 4.7 },
];

const SPECS: ParamSpec[] = [
  { key: "lam", label: "Wavelength λ", min: 150, max: 700, step: 1, unit: "nm" },
  {
    key: "metal",
    label: "Metal (typical work function)",
    min: 0,
    max: 3,
    step: 1,
    options: METALS.map((m, i) => ({ value: i, label: `${m.name} ${m.phi} eV` })),
  },
  { key: "P", label: "Light power P", min: 0.1, max: 2, step: 0.1, unit: "mW" },
  { key: "V", label: "Collector voltage V", min: -4, max: 3, step: 0.05, unit: "V" },
];

const H_EV_PHZ = (H_PLANCK / E_CHARGE) * 1e15; // eV per 10¹⁵ Hz

/** Fraction of emitted electrons reaching the collector (schematic: emitted energies spread evenly from 0 to K_max). */
function collected(V: number, Kmax: number): number {
  if (Kmax <= 0) return 0;
  if (V >= 0) return 1;
  return Math.max(0, 1 + V / Kmax);
}

export default function PhotoelectricSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { lam: 400, metal: 1, P: 1, V: 0 });
  const metal = METALS[Math.round(p.metal)] ?? METALS[1];
  const E = photonEV(p.lam);
  const Kmax = E - metal.phi;
  const emits = Kmax > 0;
  const f = C_LIGHT / (p.lam * 1e-9);
  const rate = (p.P * 1e-3) / (E * E_CHARGE);
  const vmax = emits ? Math.sqrt((2 * Kmax * E_CHARGE) / M_ELECTRON) : 0;

  return (
    <SimFrame
      title="Photoelectric effect"
      model="illustrative"
      height={360}
      assumptions={[
        "Einstein's equation K_max = hf − φ, with h exact. K_max, the stopping potential V₀ = K_max/e, the threshold wavelength and the photon rate are computed exactly.",
        "Work functions are typical values: measured ones depend on the crystal face and on surface cleanliness, and vary by a few tenths of an eV between sources.",
        "The current–voltage curve is schematic: it assumes the emitted electrons' energies are spread evenly between 0 and K_max and that every electron is collected at positive voltage. Real curves are rounded by the energy distribution and the electrode geometry, but always cut off at −V₀.",
        "Current is shown relative to the saturation current at the maximum power of 2 mW; the quantum efficiency (electrons per photon) of a real surface is well below 1 and is not modelled.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Photon energy hf", value: `${sig(E, 3)} eV (${band(p.lam)})` },
        { label: "K_max = hf − φ", value: emits ? `${sig(Kmax, 3)} eV · v_max = ${sig(vmax / 1e3, 3)} km/s` : "no emission: hf < φ", accent: true },
        { label: "Stopping potential V₀", value: emits ? `${sig(Kmax, 3)} V` : "—" },
        { label: "Threshold wavelength hc/φ", value: `${sig(HC_EV_NM / metal.phi, 4)} nm` },
        { label: "Photons per second", value: sig(rate, 3) },
      ]}
      draw={(ctx, w, h) => {
        const half = compact ? w : w / 2;
        // Left: K_max against frequency.
        const fPHz = f / 1e15;
        const A = axes(half, compact ? h / 2 : h, 0, 2.2, -1, 5, { l: 40, r: 14, t: 18, b: 32 });
        drawGrid(ctx, A, { xLabel: "frequency f (10¹⁵ Hz)", yLabel: "K_max (eV)" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(A.left, A.top, A.width, A.height);
        ctx.clip();
        METALS.forEach((m, i) => {
          const f0 = m.phi / H_EV_PHZ;
          const cur = i === Math.round(p.metal);
          ctx.strokeStyle = cur ? INK.accent : INK.fg3;
          ctx.lineWidth = cur ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(A.X(f0), A.Y(0));
          ctx.lineTo(A.X(2.2), A.Y(H_EV_PHZ * 2.2 - m.phi));
          ctx.stroke();
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(A.X((m.phi - 1) / H_EV_PHZ), A.Y(-1));
          ctx.lineTo(A.X(f0), A.Y(0));
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, m.name, A.X(f0), A.Y(0) + 12, cur ? INK.accent : INK.fg3, "center");
        });
        if (fPHz <= 2.2) {
          ctx.fillStyle = spectralCss(p.lam);
          ctx.beginPath();
          ctx.arc(A.X(fPHz), A.Y(Math.max(0, Kmax)), 5, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.restore();
        label(ctx, "slope h for every metal", A.left + 6, A.top + 10, INK.fg3);
        // Right: photocurrent against collector voltage.
        const ox = compact ? 0 : half;
        const oy = compact ? h / 2 : 0;
        ctx.save();
        ctx.translate(ox, oy);
        const B = axes(compact ? w : w - half, compact ? h / 2 : h, -4, 3, 0, 1.1, { l: 40, r: 14, t: 18, b: 32 });
        drawGrid(ctx, B, { xLabel: "collector voltage V (V)", yLabel: "I / I_sat(2 mW)" });
        const scale = p.P / 2;
        ctx.strokeStyle = spectralCss(p.lam);
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 280; i++) {
          const V = -4 + (7 * i) / 280;
          const y = scale * collected(V, Kmax);
          if (i === 0) ctx.moveTo(B.X(V), B.Y(y));
          else ctx.lineTo(B.X(V), B.Y(y));
        }
        ctx.stroke();
        if (emits && Kmax <= 4) {
          ctx.strokeStyle = INK.fg3;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(B.X(-Kmax), B.Y(0));
          ctx.lineTo(B.X(-Kmax), B.Y(1.05));
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "−V₀", B.X(-Kmax), B.top + 10, INK.fg2, "center");
        }
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(B.X(p.V), B.Y(scale * collected(p.V, Kmax)), 4, 0, 2 * Math.PI);
        ctx.fill();
        if (!emits) label(ctx, "below threshold: no photoelectrons at any brightness", B.left + 6, B.top + 24, INK.bad);
        ctx.restore();
      }}
    />
  );
}
