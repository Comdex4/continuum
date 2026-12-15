"use client";

import { SimFrame, useParams, axes, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Model testing of a sphere: a scaled model in air or water predicts the
 * full-size drag through C_D, which only works if the Reynolds numbers match.
 * C_D(Re) is Morrison's (2013) curve fit to measured sphere drag.
 */

const FLUIDS = [
  { name: "air", rho: 1.2, nu: 1.5e-5 },
  { name: "water", rho: 998, nu: 1.0e-6 },
];

const SPECS: ParamSpec[] = [
  { key: "Vp", label: "Full-size speed in air (m/s)", min: 2, max: 40, step: 0.5 },
  { key: "Dp", label: "Full-size diameter (m)", min: 0.2, max: 2, step: 0.05 },
  { key: "scale", label: "Model scale 1 : S", min: 1, max: 20, step: 1 },
  {
    key: "fluid",
    label: "Model tested in",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "Air" },
      { value: 1, label: "Water" },
    ],
  },
  { key: "Vm", label: "Model test speed (m/s)", min: 1, max: 120, step: 0.5 },
];

/** Sphere drag coefficient, Morrison (2013); valid for Re up to about 10⁶. */
export function sphereCd(Re: number) {
  const a = 24 / Re;
  const b = (2.6 * (Re / 5)) / (1 + (Re / 5) ** 1.52);
  const c = (0.411 * (Re / 263000) ** -7.94) / (1 + (Re / 263000) ** -8);
  const d = (0.25 * (Re / 1e6)) / (1 + Re / 1e6);
  return a + b + c + d;
}

export default function SimilaritySim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { Vp: 20, Dp: 1, scale: 10, fluid: 0, Vm: 40 });
  const air = FLUIDS[0];
  const fm = FLUIDS[Math.round(p.fluid)];
  const Dm = p.Dp / p.scale;
  const Rep = (p.Vp * p.Dp) / air.nu;
  const Rem = (p.Vm * Dm) / fm.nu;
  const VmMatch = (Rep * fm.nu) / Dm;
  const area = (d: number) => (Math.PI * d * d) / 4;
  const Fm = 0.5 * fm.rho * p.Vm ** 2 * area(Dm) * sphereCd(Rem);
  const CdMeasured = Fm / (0.5 * fm.rho * p.Vm ** 2 * area(Dm));
  const Fpred = CdMeasured * 0.5 * air.rho * p.Vp ** 2 * area(p.Dp);
  const Ftrue = 0.5 * air.rho * p.Vp ** 2 * area(p.Dp) * sphereCd(Rep);
  const err = (Fpred - Ftrue) / Ftrue;
  const machM = fm.name === "air" ? p.Vm / 343 : 0;

  return (
    <SimFrame
      title="Model testing and Reynolds-number matching"
      model="exact"
      height={440}
      assumptions={[
        "A smooth sphere. C_D(Re) is Morrison's 2013 curve fit to measured sphere drag, good to a few per cent for Re up to 10⁶.",
        "Air: ρ = 1.2 kg/m³, ν = 1.5 × 10⁻⁵ m²/s. Water: ρ = 998 kg/m³, ν = 1.0 × 10⁻⁶ m²/s.",
        "The model's measured drag is converted to C_D and then scaled up with the full-size ½ρV²A: correct only when Re matches.",
        "Compressibility is ignored; above Mach 0.3 in an air tunnel that assumption itself starts to fail.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Re full size / Re model", value: `${sig(Rep, 3)} / ${sig(Rem, 3)}`, accent: true },
        { label: "Model speed for matching Re", value: `${sig(VmMatch, 3)} m/s${fm.name === "air" && VmMatch > 100 ? " (compressible!)" : ""}` },
        { label: "Predicted vs true full-size drag", value: `${sig(Fpred, 3)} N vs ${sig(Ftrue, 3)} N` },
        { label: "Prediction error", value: `${err >= 0 ? "+" : ""}${sig(err * 100, 3)} %${machM > 0.3 ? ` · model at Mach ${sig(machM, 2)}` : ""}` },
      ]}
      draw={(ctx, w, h) => {
        const lx0 = 2;
        const lx1 = 7;
        const ax = axes(w, h, lx0, lx1, Math.log10(0.05), Math.log10(3), { l: 48, r: 16, t: 16, b: 32 });
        ctx.font = INK.mono;
        ctx.lineWidth = 1;
        for (let k = lx0; k <= lx1; k++) {
          ctx.strokeStyle = INK.line2;
          ctx.beginPath();
          ctx.moveTo(ax.X(k), ax.top);
          ctx.lineTo(ax.X(k), ax.top + ax.height);
          ctx.stroke();
          ctx.fillStyle = INK.fg3;
          ctx.textAlign = "center";
          ctx.fillText(`10^${k}`, ax.X(k), ax.top + ax.height + 14);
        }
        for (const v of [0.05, 0.1, 0.2, 0.5, 1, 2]) {
          ctx.strokeStyle = INK.line;
          ctx.beginPath();
          ctx.moveTo(ax.left, ax.Y(Math.log10(v)));
          ctx.lineTo(ax.left + ax.width, ax.Y(Math.log10(v)));
          ctx.stroke();
          ctx.fillStyle = INK.fg3;
          ctx.textAlign = "right";
          ctx.fillText(String(v), ax.left - 6, ax.Y(Math.log10(v)) + 3);
        }
        ctx.textAlign = "left";
        label(ctx, "Reynolds number Re = VD/ν", ax.left + ax.width / 2, h - 4, INK.fg3, "center");
        label(ctx, "C_D", 6, ax.top + 8, INK.fg3);
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 400; i++) {
          const lr = lx0 + ((lx1 - lx0) * i) / 400;
          const y = ax.Y(Math.log10(sphereCd(10 ** lr)));
          if (i) ctx.lineTo(ax.X(lr), y);
          else ctx.moveTo(ax.X(lr), y);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        label(ctx, "drag crisis: boundary layer turns turbulent", ax.X(5.45), ax.Y(Math.log10(0.07)) + 14, INK.fg3, "center");
        const dot = (Re: number, col: string, txt: string, up: boolean) => {
          const lr = Math.max(lx0, Math.min(lx1, Math.log10(Re)));
          const x = ax.X(lr);
          const y = ax.Y(Math.log10(sphereCd(10 ** lr)));
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
          label(ctx, txt, x, y + (up ? -10 : 18), col, "center");
        };
        dot(Rep, INK.accent, "full size", true);
        dot(Rem, INK.cool, "model", false);
      }}
    />
  );
}
