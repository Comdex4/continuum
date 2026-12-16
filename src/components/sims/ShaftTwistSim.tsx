"use client";

import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * A solid or hollow circular shaft transmitting power P at speed n. Elastic torsion theory:
 * T = P/ω, τ(r) = T r / J, φ = T L / (G J). The view shows the twist of a surface line and
 * the linear shear-stress distribution across the section.
 */

const MATERIALS = [
  { name: "Steel", G: 80, tauY: 145 },
  { name: "Aluminium 6061-T6", G: 26, tauY: 160 },
  { name: "Titanium Ti-6Al-4V", G: 44, tauY: 510 },
];

const SPECS: ParamSpec[] = [
  { key: "power", label: "Power P", min: 1, max: 500, step: 1, unit: "kW", format: (v) => `${v} kW` },
  { key: "rpm", label: "Speed n", min: 100, max: 6000, step: 25, unit: "rpm", format: (v) => `${v} rpm` },
  { key: "dout", label: "Outer diameter", min: 10, max: 200, step: 1, unit: "mm", format: (v) => `${v} mm` },
  { key: "k", label: "Bore ratio dᵢ/dₒ (0 = solid)", min: 0, max: 0.9, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "L", label: "Length L", min: 0.2, max: 5, step: 0.1, unit: "m", format: (v) => `${v.toFixed(1)} m` },
  { key: "mat", label: "Material", min: 0, max: 2, step: 1, options: MATERIALS.map((m, i) => ({ value: i, label: `${m.name}, G = ${m.G} GPa` })) },
];

/** Torque (N·m), polar moment (mm⁴), peak and bore shear stress (MPa) and twist (rad). */
export function shaftResponse(PkW: number, rpm: number, dout: number, k: number, Lm: number, GGPa: number) {
  const omega = (2 * Math.PI * rpm) / 60;
  const T = (PkW * 1000) / omega;
  const din = k * dout;
  const J = (Math.PI * (dout ** 4 - din ** 4)) / 32;
  const tauMax = (T * 1000 * (dout / 2)) / J;
  const tauIn = (T * 1000 * (din / 2)) / J;
  const phi = (T * 1000 * Lm * 1000) / (GGPa * 1000 * J);
  return { omega, T, J, tauMax, tauIn, phi };
}

export default function ShaftTwistSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { power: 30, rpm: 1450, dout: 25, k: 0, L: 0.8, mat: 0 });
  const m = MATERIALS[p.mat] ?? MATERIALS[0];
  const r = shaftResponse(p.power, p.rpm, p.dout, p.k, p.L, m.G);
  // A solid shaft with the same peak stress, for comparison of material used.
  const dSolid = Math.cbrt((16 * r.T * 1000) / (Math.PI * r.tauMax));
  const areaRatio = (p.dout ** 2 * (1 - p.k ** 2)) / dSolid ** 2;
  const gamma = r.tauMax / (m.G * 1000);
  const deg = (r.phi * 180) / Math.PI;

  return (
    <SimFrame
      title="Shaft twist: torque, shear stress and angle"
      model="exact"
      height={380}
      assumptions={[
        "Straight circular shaft (solid or hollow), linear elastic and isotropic: cross-sections stay plane and radii stay straight.",
        "Uniform torque along the length, T = P/ω; no bending, axial load or stress concentrations (keyways, shoulders).",
        "Shear stress grows linearly with radius: τ = Tr/J, with J = π(dₒ⁴ − dᵢ⁴)/32.",
        "Angle of twist φ = TL/(GJ); the drawn twist of the surface line is exaggerated when small.",
        "Shear yield strengths are typical values (about 0.58σ_y by the von Mises criterion), for comparison only.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Torque T = P/ω", value: `${sig(r.T, 4)} N·m (ω = ${sig(r.omega, 4)} rad/s)` },
        { label: "Polar moment J", value: `${sig(r.J, 4)} mm⁴` },
        { label: "Peak shear stress (surface)", value: `${sig(r.tauMax, 4)} MPa${r.tauMax > m.tauY ? " > shear yield!" : ""}`, accent: true },
        { label: "Shear stress at the bore", value: p.k > 0 ? `${sig(r.tauIn, 4)} MPa` : "0 (solid: zero at the centre)" },
        { label: "Angle of twist φ", value: `${sig(deg, 3)}° (${sig(r.phi, 3)} rad), surface strain γ = ${sig(gamma * 1e6, 3)} µrad` },
        { label: "Material vs solid shaft of equal peak stress", value: `${sig(100 * areaRatio, 3)}% (solid would need d = ${sig(dSolid, 3)} mm)` },
      ]}
      draw={(ctx, w, h) => {
        // ── Side view ────────────────────────────────────────────────
        const sx0 = 30;
        const sx1 = w * 0.62;
        const cy = h / 2;
        const R = Math.min(60, 18 + p.dout * 0.25);
        ctx.fillStyle = "rgba(232,180,126,.10)";
        ctx.strokeStyle = INK.accent;
        ctx.fillRect(sx0, cy - R, sx1 - sx0, 2 * R);
        ctx.strokeRect(sx0, cy - R, sx1 - sx0, 2 * R);
        if (p.k > 0) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = INK.fg3;
          ctx.strokeRect(sx0, cy - R * p.k, sx1 - sx0, 2 * R * p.k);
          ctx.restore();
        }
        // Surface lines: originally straight (dashed), twisted through φ at the right end.
        const shown = Math.min(Math.PI * 0.45, Math.max(r.phi, 0.05));
        for (const th0 of [-1.2, -0.6, 0, 0.6, 1.2]) {
          ctx.save();
          ctx.setLineDash([2, 4]);
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(sx0, cy - R * Math.sin(th0));
          ctx.lineTo(sx1, cy - R * Math.sin(th0));
          ctx.stroke();
          ctx.restore();
          ctx.strokeStyle = INK.cool;
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const s = i / 40;
            const th = th0 + shown * s;
            if (Math.cos(th) < 0) continue;
            const x = sx0 + (sx1 - sx0) * s;
            const y = cy - R * Math.sin(th);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        // Wall at the left, applied torque at the right.
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(sx0, cy - R - 16);
        ctx.lineTo(sx0, cy + R + 16);
        ctx.stroke();
        ctx.strokeStyle = INK.fg;
        ctx.beginPath();
        ctx.ellipse(sx1 + 10, cy, 10, R + 10, 0, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        arrow(ctx, sx1 + 12, cy + R + 6, sx1 + 2, cy + R + 10, INK.fg, 6);
        label(ctx, `T = ${sig(r.T, 3)} N·m`, sx1 - 4, cy - R - 20, INK.fg, "right");
        label(ctx, `twist ${sig(deg, 3)}°${r.phi < 0.05 ? " (drawn exaggerated)" : ""}`, sx0 + 4, cy + R + 28, INK.fg2);
        // ── Cross-section with shear-stress distribution ────────────
        const ccx = w * 0.82;
        const Rc = Math.min(w * 0.14, h * 0.32);
        ctx.strokeStyle = INK.accent;
        ctx.fillStyle = "rgba(232,180,126,.10)";
        ctx.beginPath();
        ctx.arc(ccx, cy, Rc, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (p.k > 0) {
          ctx.fillStyle = "#0e0e0e";
          ctx.beginPath();
          ctx.arc(ccx, cy, Rc * p.k, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Stress arrows along a radius (tangential, length ∝ r).
        const sMax = 0.55 * Rc;
        for (let i = 1; i <= 6; i++) {
          const rr = (Rc * i) / 6;
          if (rr < Rc * p.k - 1e-9) continue;
          arrow(ctx, ccx + rr, cy, ccx + rr, cy - (sMax * rr) / Rc, INK.cool, 4);
        }
        ctx.strokeStyle = INK.cool;
        ctx.beginPath();
        ctx.moveTo(ccx, cy);
        ctx.lineTo(ccx + Rc, cy - sMax);
        ctx.stroke();
        label(ctx, `τ = ${sig(r.tauMax, 3)} MPa`, ccx + Rc, cy - sMax - 8, INK.cool, "right");
        label(ctx, "τ ∝ r", ccx - Rc, cy + Rc + 16, INK.fg3);
      }}
    />
  );
}
