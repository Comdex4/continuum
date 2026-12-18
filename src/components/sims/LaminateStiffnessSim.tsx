"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { PLIES, plyQ } from "@/content/lessons/composite-laminates";

/**
 * Classical lamination theory for in-plane loads. Each ply's stiffness is transformed to the load axes,
 * Q̄(θ − φ), and averaged by thickness to give A/h; the effective modulus along the load is 1/(h·a₁₁) with
 * a = A⁻¹. Symmetric layups only (B = 0), so bending coupling is absent by construction.
 */

const LAYUPS: { name: string; plies: number[] }[] = [
  { name: "[0]₈ unidirectional", plies: [0, 0, 0, 0] },
  { name: "[0/90]ₛ cross-ply", plies: [0, 90] },
  { name: "[±45]ₛ", plies: [45, -45] },
  { name: "[0/±45/90]ₛ quasi-isotropic", plies: [0, 45, -45, 90] },
  { name: "[0/±60]ₛ quasi-isotropic", plies: [0, 60, -60] },
  { name: "[0₂/±45]ₛ", plies: [0, 0, 45, -45] },
  { name: "[±30]ₛ", plies: [30, -30] },
  { name: "[0/30]ₛ unbalanced", plies: [0, 30] },
];

const SPECS: ParamSpec[] = [
  { key: "mat", label: "Ply material", min: 0, max: PLIES.length - 1, step: 1, options: PLIES.map((m, i) => ({ value: i, label: m.name })) },
  { key: "layup", label: "Layup (symmetric, equal plies)", min: 0, max: LAYUPS.length - 1, step: 1, options: LAYUPS.map((l, i) => ({ value: i, label: l.name })) },
  { key: "phi", label: "Load direction φ from 0°", min: -90, max: 90, step: 1, unit: "°", format: (v) => `${v}°` },
];

type Q = ReturnType<typeof plyQ>;

/** Transformed ply stiffness [Q̄11, Q̄12, Q̄16, Q̄22, Q̄26, Q̄66] for fibres at θ degrees to the x axis. */
function qbar(q: Q, deg: number) {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  const { Q11, Q22, Q12, Q66 } = q;
  return [
    Q11 * c ** 4 + 2 * (Q12 + 2 * Q66) * s * s * c * c + Q22 * s ** 4,
    (Q11 + Q22 - 4 * Q66) * s * s * c * c + Q12 * (s ** 4 + c ** 4),
    (Q11 - Q12 - 2 * Q66) * s * c ** 3 + (Q12 - Q22 + 2 * Q66) * s ** 3 * c,
    Q11 * s ** 4 + 2 * (Q12 + 2 * Q66) * s * s * c * c + Q22 * c ** 4,
    (Q11 - Q12 - 2 * Q66) * s ** 3 * c + (Q12 - Q22 + 2 * Q66) * s * c ** 3,
    (Q11 + Q22 - 2 * Q12 - 2 * Q66) * s * s * c * c + Q66 * (s ** 4 + c ** 4),
  ];
}

/** A/h (GPa) of a layup measured in axes rotated by φ, and the effective engineering constants in those axes. */
export function laminate(q: Q, plies: number[], phi: number) {
  const A = [0, 0, 0, 0, 0, 0];
  for (const th of plies) {
    const b = qbar(q, th - phi);
    for (let i = 0; i < 6; i++) A[i] += b[i] / plies.length;
  }
  const [A11, A12, A16, A22, A26, A66] = A;
  const det = A11 * (A22 * A66 - A26 * A26) - A12 * (A12 * A66 - A26 * A16) + A16 * (A12 * A26 - A22 * A16);
  const a11 = (A22 * A66 - A26 * A26) / det;
  const a22 = (A11 * A66 - A16 * A16) / det;
  const a66 = (A11 * A22 - A12 * A12) / det;
  const a12 = -(A12 * A66 - A26 * A16) / det;
  return { A, Ex: 1 / a11, Ey: 1 / a22, Gxy: 1 / a66, nuxy: -a12 / a11 };
}

export default function LaminateStiffnessSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mat: 0, layup: 3, phi: 0 });
  const mat = PLIES[Math.round(p.mat)] ?? PLIES[0];
  const lay = LAYUPS[Math.round(p.layup)] ?? LAYUPS[0];
  const q = useMemo(() => plyQ(mat), [mat]);
  const base = useMemo(() => laminate(q, lay.plies, 0), [q, lay]);
  const polar = useMemo(() => Array.from({ length: 181 }, (_, i) => laminate(q, lay.plies, i - 90).Ex), [q, lay]);
  const here = laminate(q, lay.plies, p.phi);
  const eMax = Math.max(...polar);
  const eMin = Math.min(...polar);
  const isotropic = eMax / eMin < 1.001;
  const [A11, A12, A16, A22, A26, A66] = base.A;

  return (
    <SimFrame
      title="Laminate stiffness: stacking plies and turning the load"
      model="exact"
      height={400}
      assumptions={[
        "Classical lamination theory: thin, perfectly bonded plies in plane stress; strain uniform through the thickness for in-plane loads.",
        "Symmetric layups only (B = 0), all plies of equal thickness; the layup name lists one half of the stack.",
        "Ply stiffness from E₁, E₂, G₁₂ and ν₁₂ (typical published values for each material system); linear elastic, no damage or temperature effects.",
        "Effective modulus along the load direction φ: E(φ) = 1/(h·a₁₁) with a = A⁻¹ computed in axes rotated by φ. Stiffness only: this says nothing about strength.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `E along φ = ${p.phi}°`, value: `${sig(here.Ex, 4)} GPa`, accent: true },
        { label: "Eₓ, Eᵧ, Gₓᵧ, νₓᵧ (laminate axes)", value: `${sig(base.Ex, 4)}, ${sig(base.Ey, 4)}, ${sig(base.Gxy, 4)} GPa, ${sig(base.nuxy, 3)}` },
        { label: "A/h row 1: A₁₁, A₁₂, A₁₆", value: `${sig(A11, 4)}, ${sig(A12, 4)}, ${sig(Math.abs(A16) < 1e-9 ? 0 : A16, 3)} GPa` },
        { label: "A/h: A₂₂, A₂₆, A₆₆", value: `${sig(A22, 4)}, ${sig(Math.abs(A26) < 1e-9 ? 0 : A26, 3)}, ${sig(A66, 4)} GPa` },
        { label: "Range of E over all directions", value: isotropic ? `${sig(eMax, 4)} GPa in every direction: quasi-isotropic` : `${sig(eMin, 4)} to ${sig(eMax, 4)} GPa` },
        { label: "Shear–extension coupling", value: Math.abs(A16) > 1e-6 * A11 ? "A₁₆ ≠ 0: unbalanced, pulling along x makes it shear" : "none (balanced)" },
      ]}
      draw={(ctx, w, h) => {
        // ── Left: ply stack with fibre directions ────────────────────
        const half = lay.plies;
        const stack = [...half, ...[...half].reverse()];
        const sw = Math.min(150, w * 0.26);
        const sh = Math.min(26, (h - 60) / stack.length);
        const sx = 24;
        const sy = (h - sh * stack.length) / 2;
        stack.forEach((th, i) => {
          const y = sy + i * sh;
          const side = sh - 3;
          // Strip for the ply in section, plus a small plan-view square showing its fibre direction.
          ctx.fillStyle = i % 2 ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.08)";
          ctx.fillRect(sx + side + 6, y, sw - side - 6, sh - 2);
          ctx.save();
          ctx.beginPath();
          ctx.rect(sx, y, side, side);
          ctx.clip();
          ctx.strokeStyle = th === 0 ? INK.accent : Math.abs(th) === 90 ? INK.cool : INK.fg2;
          const a = (th * Math.PI) / 180;
          const ux = Math.cos(a);
          const uy = -Math.sin(a);
          const mx = sx + side / 2;
          const my = y + side / 2;
          for (let k = -4; k <= 4; k++) {
            const ox = -uy * k * (side / 5);
            const oy = ux * k * (side / 5);
            ctx.beginPath();
            ctx.moveTo(mx + ox - ux * side, my + oy - uy * side);
            ctx.lineTo(mx + ox + ux * side, my + oy + uy * side);
            ctx.stroke();
          }
          ctx.restore();
          ctx.strokeStyle = INK.line2;
          ctx.strokeRect(sx, y, side, side);
          label(ctx, `${th}°`, sx + sw + 6, y + sh / 2 + 3, INK.fg3);
        });
        label(ctx, "ply stack", sx, sy - 6, INK.fg3);

        // ── Right: polar plot of E(φ) ────────────────────────────────
        const cx = sx + sw + 50 + (w - sx - sw - 50) / 2;
        const cy = h / 2;
        const R = Math.min((w - sx - sw - 70) / 2, h / 2 - 24);
        const scale = R / Math.max(mat.E1, 1);
        ctx.strokeStyle = INK.line2;
        for (const f of [0.25, 0.5, 0.75, 1]) {
          ctx.beginPath();
          ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
          ctx.stroke();
        }
        label(ctx, `E₁ = ${mat.E1} GPa`, cx + R + 2, cy - 4, INK.fg3);
        ctx.beginPath();
        ctx.moveTo(cx - R, cy);
        ctx.lineTo(cx + R, cy);
        ctx.moveTo(cx, cy - R);
        ctx.lineTo(cx, cy + R);
        ctx.stroke();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 360; i++) {
          const ang = i - 90; // −90 … 270
          const e = polar[(((Math.round(ang) + 90) % 180) + 180) % 180];
          const r = e * scale;
          const x = cx + r * Math.cos((ang * Math.PI) / 180);
          const y = cy - r * Math.sin((ang * Math.PI) / 180);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        const ar = (p.phi * Math.PI) / 180;
        const rr = here.Ex * scale;
        ctx.strokeStyle = INK.fg;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R * Math.cos(ar), cy - R * Math.sin(ar));
        ctx.stroke();
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(cx + rr * Math.cos(ar), cy - rr * Math.sin(ar), 4, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, `E(${p.phi}°) = ${sig(here.Ex, 3)} GPa`, cx - R, cy + R + 16, INK.fg);
        label(ctx, "x (0°)", cx + R - 30, cy + 14, INK.fg3);
      }}
    />
  );
}
