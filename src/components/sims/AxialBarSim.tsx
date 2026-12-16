"use client";

import { SimFrame, useParams, label, arrow, axes, drawGrid, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * A round bar under axial load and temperature change, with an elastic–perfectly plastic
 * material: Hooke's law up to the yield stress, then a flat plateau. Free ends: the load sets
 * the stress and heating adds free thermal strain. Held between rigid walls: the total strain
 * is zero, so heating produces stress instead.
 */

export interface BarMaterial {
  name: string;
  /** GPa */
  E: number;
  nu: number;
  /** MPa */
  sy: number;
  /** 1/K */
  alpha: number;
}

/** Typical room-temperature handbook values. */
export const BAR_MATERIALS: BarMaterial[] = [
  { name: "Structural steel (A36)", E: 200, nu: 0.26, sy: 250, alpha: 11.7e-6 },
  { name: "Aluminium 6061-T6", E: 68.9, nu: 0.33, sy: 276, alpha: 23.6e-6 },
  { name: "Titanium Ti-6Al-4V", E: 113.8, nu: 0.342, sy: 880, alpha: 8.6e-6 },
  { name: "Copper C11000 (annealed)", E: 115, nu: 0.31, sy: 69, alpha: 17e-6 },
];

const SPECS: ParamSpec[] = [
  { key: "mat", label: "Material", min: 0, max: 3, step: 1, options: BAR_MATERIALS.map((m, i) => ({ value: i, label: m.name })) },
  { key: "mode", label: "Ends", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Free, axial load P" }, { value: 1, label: "Held between rigid walls" }] },
  { key: "P", label: "Axial load P (tension +)", min: -200, max: 200, step: 1, unit: "kN", format: (v) => `${v} kN` },
  { key: "d", label: "Diameter d", min: 5, max: 50, step: 1, unit: "mm", format: (v) => `${v} mm` },
  { key: "L", label: "Length L", min: 0.2, max: 5, step: 0.1, unit: "m", format: (v) => `${v.toFixed(1)} m` },
  { key: "dT", label: "Temperature change ΔT", min: -50, max: 150, step: 1, unit: "K", format: (v) => `${v} K` },
];

export interface BarState {
  /** Stress, MPa (tension positive). */
  sigma: number;
  /** Mechanical (stress-producing) strain and free thermal strain. */
  epsMech: number;
  epsTh: number;
  yielded: boolean;
}

export function barState(m: BarMaterial, fixed: boolean, PkN: number, dmm: number, dT: number): BarState {
  const A = (Math.PI * dmm * dmm) / 4; // mm²
  const Emp = m.E * 1000; // MPa
  const epsTh = m.alpha * dT;
  if (fixed) {
    const epsMech = -epsTh;
    const trial = Emp * epsMech;
    const yielded = Math.abs(trial) > m.sy;
    return { sigma: yielded ? Math.sign(trial) * m.sy : trial, epsMech, epsTh, yielded };
  }
  const trial = (PkN * 1000) / A;
  const yielded = Math.abs(trial) > m.sy;
  return { sigma: yielded ? Math.sign(trial) * m.sy : trial, epsMech: yielded ? Math.sign(trial) * Infinity : trial / Emp, epsTh, yielded };
}

export default function AxialBarSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mat: 0, mode: 0, P: 50, d: 20, L: 3, dT: 0 });
  const m = BAR_MATERIALS[p.mat] ?? BAR_MATERIALS[0];
  const fixed = p.mode === 1;
  const st = barState(m, fixed, p.P, p.d, p.dT);
  const A = (Math.PI * p.d * p.d) / 4;
  const Emp = m.E * 1000;
  const epsY = m.sy / Emp;
  const finite = Number.isFinite(st.epsMech);
  const epsTot = fixed ? 0 : st.epsMech + st.epsTh;
  const delta = epsTot * p.L * 1000; // mm
  const dd = p.d * 1000 * (finite ? -m.nu * st.epsMech + st.epsTh : NaN); // µm
  const Icirc = (Math.PI * p.d ** 4) / 64; // mm⁴
  const Peuler = (Math.PI ** 2 * Emp * Icirc) / (p.L * 1000) ** 2 / 1000; // kN, pinned ends
  const force = (st.sigma * A) / 1000; // kN
  const buckles = force < 0 && -force > Peuler;
  const fos = Math.abs(st.sigma) > 1e-9 ? m.sy / Math.abs(st.sigma) : Infinity;

  return (
    <SimFrame
      title="Axial bar: stress, strain and temperature"
      model="exact"
      height={400}
      assumptions={[
        "Prismatic round bar, uniform stress over the cross-section (away from the ends, by Saint-Venant's principle).",
        "Elastic–perfectly plastic material: σ = Eε up to the yield stress, then a flat plateau. Real metals strain-harden and their stress–strain curves are not this sharp; this is the standard idealisation.",
        "Material constants are typical room-temperature handbook values and are taken as independent of temperature.",
        "Thermal strain αΔT is free and isotropic; Poisson contraction applies only to the stress-producing strain.",
        "Held between walls: the walls are rigid, so the total strain is zero and the applied load slider is not used.",
        "Compressive cases are compared with the Euler load of a pinned-pinned strut, π²EI/L²; the bar is otherwise assumed straight.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Stress σ", value: `${sig(st.sigma + 0, 4)} MPa${st.yielded ? " (yielded)" : ""}`, accent: true },
        { label: "Mechanical strain σ/E, thermal strain αΔT", value: `${finite ? sig(st.epsMech * 1e6 + 0, 4) : "unbounded"}, ${sig(st.epsTh * 1e6 + 0, 4)} µε` },
        { label: "Change in length δ", value: fixed ? "0 (held)" : Number.isFinite(delta) ? `${sig(delta + 0, 4)} mm` : "unbounded (plastic flow)" },
        { label: "Change in diameter", value: Number.isFinite(dd) ? `${sig(dd + 0, 3)} µm` : "—" },
        { label: "Factor of safety σ_y/|σ|", value: st.yielded ? "< 1 (yielded)" : Number.isFinite(fos) ? sig(fos, 3) : "∞ (no stress)" },
        { label: "Euler load, pinned ends", value: `${sig(Peuler, 3)} kN${buckles ? ": buckles first!" : ""}` },
      ]}
      draw={(ctx, w, h) => {
        // ── Bar ──────────────────────────────────────────────────────
        const barH = h * 0.38;
        const cy = barH / 2 + 6;
        const L0 = Math.min(w * 0.6, 120 + p.L * 70);
        const x0 = w / 2 - L0 / 2;
        const t0 = Math.min(10 + p.d * 0.9, 50);
        // Exaggerate: three times the yield strain draws as 25% of the length.
        const ex = finite || fixed ? Math.max(-0.4, Math.min(0.4, (epsTot / (3 * epsY)) * 0.25)) : 0.4 * Math.sign(st.sigma);
        const lat = Number.isFinite(dd) ? Math.max(-0.4, Math.min(0.4, (dd / 1000 / p.d / (3 * epsY)) * 0.25)) : 0;
        const L1 = L0 * (1 + ex);
        const t1 = t0 * (1 + lat);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = INK.fg3;
        ctx.strokeRect(x0, cy - t0 / 2, L0, t0);
        ctx.restore();
        const frac = Math.max(-1, Math.min(1, st.sigma / m.sy));
        ctx.fillStyle = frac >= 0 ? `rgba(157,182,212,${0.12 + 0.4 * frac})` : `rgba(220,143,128,${0.12 - 0.4 * frac})`;
        ctx.fillRect(x0, cy - t1 / 2, L1, t1);
        ctx.strokeStyle = st.yielded ? INK.bad : INK.accent;
        ctx.strokeRect(x0, cy - t1 / 2, L1, t1);
        if (fixed) {
          ctx.strokeStyle = INK.line2;
          for (const xw of [x0, x0 + L0]) {
            ctx.beginPath();
            ctx.moveTo(xw, cy - 40);
            ctx.lineTo(xw, cy + 40);
            for (let yy = cy - 40; yy < cy + 40; yy += 8) {
              ctx.moveTo(xw, yy);
              ctx.lineTo(xw + (xw === x0 ? -8 : 8), yy + 8);
            }
            ctx.stroke();
          }
          if (Math.abs(st.sigma) > 1e-9) label(ctx, `walls push with ${sig(Math.abs(force), 3)} kN`, w / 2, cy + t1 / 2 + 22, INK.fg2, "center");
        } else if (p.P !== 0) {
          const len = 50;
          const dir = Math.sign(p.P);
          arrow(ctx, x0 - (dir > 0 ? 6 : len + 6), cy, x0 - (dir > 0 ? len + 6 : 6), cy, INK.fg, 7);
          arrow(ctx, x0 + L1 + (dir > 0 ? 6 : len + 6), cy, x0 + L1 + (dir > 0 ? len + 6 : 6), cy, INK.fg, 7);
          label(ctx, `P = ${p.P} kN`, x0 + L1 + 8, cy - 10, INK.fg2);
        }
        label(ctx, "Deformation exaggerated · dashed = unloaded, room temperature", 12, 14, INK.fg3);
        // ── σ–ε diagram ──────────────────────────────────────────────
        const top = barH;
        const em = 3 * epsY * 1000; // milli-strain
        const A2 = axes(w, h - top, -em, em, -1.3 * m.sy, 1.3 * m.sy, { l: 56, r: 16, t: 10, b: 30 });
        ctx.save();
        ctx.translate(0, top);
        drawGrid(ctx, A2, { xLabel: "mechanical strain ε (×10⁻³)", yLabel: "σ (MPa)" });
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(A2.X(-em), A2.Y(-m.sy));
        ctx.lineTo(A2.X(-epsY * 1000), A2.Y(-m.sy));
        ctx.lineTo(A2.X(epsY * 1000), A2.Y(m.sy));
        ctx.lineTo(A2.X(em), A2.Y(m.sy));
        ctx.stroke();
        label(ctx, `slope E = ${m.E} GPa`, A2.X(epsY * 300) + 8, A2.Y(m.sy * 0.3), INK.fg2);
        label(ctx, `σ_y = ${m.sy} MPa`, A2.X(em) - 4, A2.Y(m.sy) - 6, INK.fg2, "right");
        const ePlot = finite ? Math.max(-em, Math.min(em, st.epsMech * 1000)) : Math.sign(st.sigma) * em;
        ctx.fillStyle = st.yielded ? INK.bad : INK.fg;
        ctx.beginPath();
        ctx.arc(A2.X(ePlot), A2.Y(st.sigma), 4, 0, Math.PI * 2);
        ctx.fill();
        if (st.yielded && !fixed) label(ctx, "load exceeds σ_y·A: unbounded plastic flow →", A2.X(em) - 4, A2.Y(st.sigma) + (st.sigma > 0 ? 16 : -10), INK.bad, "right");
        ctx.restore();
      }}
    />
  );
}
