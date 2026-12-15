"use client";

import { SimFrame, useParams, label, arrow, diverge, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Electric field and potential of two point charges on a line, by direct
 * superposition of Coulomb fields. Charges in nC, distances in cm.
 */

const K = 8.99e9;
const SPECS: ParamSpec[] = [
  { key: "q1", label: "Left charge q₁ (nC)", min: -5, max: 5, step: 0.5 },
  { key: "q2", label: "Right charge q₂ (nC)", min: -5, max: 5, step: 0.5 },
  { key: "sep", label: "Separation (cm)", min: 1, max: 8, step: 0.5 },
];

/** Field (N/C) and potential (V) at (x, y) in metres from charges (q in C) at (xi, 0). */
export function fieldAt(charges: { q: number; x: number }[], x: number, y: number) {
  let Ex = 0;
  let Ey = 0;
  let V = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y;
    const r2 = Math.max(dx * dx + dy * dy, 1e-8);
    const r = Math.sqrt(r2);
    Ex += (K * c.q * dx) / (r2 * r);
    Ey += (K * c.q * dy) / (r2 * r);
    V += (K * c.q) / r;
  }
  return { Ex, Ey, V };
}

export default function ChargesSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { q1: 1, q2: -1, sep: 4 });
  const s = p.sep / 100;
  const charges = [
    { q: p.q1 * 1e-9, x: -s / 2 },
    { q: p.q2 * 1e-9, x: s / 2 },
  ];
  const probeY = 0.02;
  const probe = fieldAt(charges, 0, probeY);
  const mid = fieldAt(charges, 0, 0);
  // Null point on the axis, if any: scan for |E| minimum where Ex changes sign.
  let nul: number | null = null;
  if (p.q1 !== 0 && p.q2 !== 0) {
    let prev = fieldAt(charges, -0.2, 0).Ex;
    for (let i = 1; i <= 4000; i++) {
      const x = -0.2 + (0.4 * i) / 4000;
      if (Math.abs(Math.abs(x) - s / 2) < 0.002) {
        prev = NaN;
        continue;
      }
      const e = fieldAt(charges, x, 0).Ex;
      if (Number.isFinite(prev) && Math.sign(e) !== Math.sign(prev)) {
        const inside = Math.abs(x) < s / 2;
        if (!(inside && Math.sign(p.q1) !== Math.sign(p.q2))) nul = x;
      }
      prev = e;
    }
  }

  return (
    <SimFrame
      title="Field of two point charges"
      model="exact"
      height={380}
      assumptions={[
        "Two point charges in vacuum; field and potential by superposition of Coulomb's law.",
        "Arrows show direction; their brightness grows with log |E|. Shading shows potential (warm positive, cool negative).",
        "The probe sits 2 cm above the midpoint.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "|E| at the probe", value: `${sig(Math.hypot(probe.Ex, probe.Ey), 3)} N/C`, accent: true },
        { label: "V at the probe", value: `${sig(probe.V, 3)} V` },
        { label: "|E| at the midpoint", value: `${sig(Math.abs(mid.Ex), 3)} N/C` },
        { label: "Null point on the axis", value: nul === null ? "none" : `x = ${sig(nul * 100, 3)} cm` },
      ]}
      draw={(ctx, w, h) => {
        const span = 0.2; // metres across the width
        const scale = w / span;
        const X = (x: number) => w / 2 + x * scale;
        const Y = (y: number) => h / 2 - y * scale;
        const inv = (px: number, py: number) => ({ x: (px - w / 2) / scale, y: (h / 2 - py) / scale });
        const Vref = (K * 5e-9) / 0.02;
        const cell = 8;
        for (let py = 0; py < h; py += cell) {
          for (let px = 0; px < w; px += cell) {
            const pt = inv(px + cell / 2, py + cell / 2);
            const { V } = fieldAt(charges, pt.x, pt.y);
            ctx.fillStyle = diverge(Math.sign(V) * Math.min(1, Math.sqrt(Math.abs(V) / Vref)), 0.5);
            ctx.fillRect(px, py, cell, cell);
          }
        }
        const g = 26;
        for (let py = g / 2; py < h; py += g) {
          for (let px = g / 2; px < w; px += g) {
            const pt = inv(px, py);
            const { Ex, Ey } = fieldAt(charges, pt.x, pt.y);
            const m = Math.hypot(Ex, Ey);
            if (!m) continue;
            const b = Math.max(0.12, Math.min(1, (Math.log10(m) - 2) / 4));
            const len = 9;
            arrow(ctx, px - (Ex / m) * len * 0.5, py + (Ey / m) * len * 0.5, px + (Ex / m) * len * 0.5, py - (Ey / m) * len * 0.5, `rgba(242,241,238,${b})`, 3);
          }
        }
        for (const c of charges) {
          if (c.q === 0) continue;
          ctx.fillStyle = c.q > 0 ? INK.bad : INK.cool;
          ctx.beginPath();
          ctx.arc(X(c.x), Y(0), 9, 0, Math.PI * 2);
          ctx.fill();
          label(ctx, c.q > 0 ? "+" : "−", X(c.x), Y(0) + 4, "#000", "center");
          label(ctx, `${sig(c.q * 1e9, 2)} nC`, X(c.x), Y(0) + 24, INK.fg2, "center");
        }
        ctx.strokeStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(X(0), Y(probeY), 5, 0, Math.PI * 2);
        ctx.stroke();
        label(ctx, "probe", X(0) + 8, Y(probeY) - 6, INK.fg2);
        if (nul !== null) {
          ctx.strokeStyle = INK.good;
          ctx.beginPath();
          ctx.moveTo(X(nul) - 5, Y(0) - 5);
          ctx.lineTo(X(nul) + 5, Y(0) + 5);
          ctx.moveTo(X(nul) + 5, Y(0) - 5);
          ctx.lineTo(X(nul) - 5, Y(0) + 5);
          ctx.stroke();
          label(ctx, "E = 0", X(nul), Y(0) - 10, INK.good, "center");
        }
        label(ctx, "20 cm across", w - 8, h - 8, INK.fg3, "right");
      }}
    />
  );
}
