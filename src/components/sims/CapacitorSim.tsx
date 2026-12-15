"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Ideal parallel-plate capacitor: C = εᵣε₀A/d, Q = CV, E = V/d,
 * U = ½CV². Fringing fields are neglected.
 */

const EPS0 = 8.854e-12;
const SPECS: ParamSpec[] = [
  { key: "A", label: "Plate area A (cm²)", min: 10, max: 400, step: 10 },
  { key: "d", label: "Gap d (mm)", min: 0.05, max: 5, step: 0.05 },
  { key: "er", label: "Dielectric εᵣ", min: 1, max: 10, step: 0.1 },
  { key: "V", label: "Voltage V", min: 1, max: 5000, step: 1 },
];

export default function CapacitorSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { A: 100, d: 1, er: 1, V: 100 });
  const A = p.A * 1e-4;
  const d = p.d * 1e-3;
  const C = (p.er * EPS0 * A) / d;
  const Q = C * p.V;
  const E = p.V / d;
  const U = 0.5 * C * p.V * p.V;
  const breakdown = p.er === 1 && E > 3e6;

  return (
    <SimFrame
      title="Parallel-plate capacitor"
      model="exact"
      height={340}
      assumptions={[
        "Ideal parallel plates: uniform field between them, fringing at the edges neglected (valid when the gap is small compared with the plate size).",
        "The dielectric fills the gap completely and is linear.",
        "Air breakdown is flagged at about 3 MV/m, its value at atmospheric pressure over gaps of a few millimetres.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Capacitance C", value: `${sig(C * 1e12, 3)} pF`, accent: true },
        { label: "Charge Q = CV", value: `${sig(Q * 1e9, 3)} nC` },
        { label: "Field E = V/d", value: `${sig(E / 1e6, 3)} MV/m${breakdown ? " (air breaks down!)" : ""}` },
        { label: "Stored energy ½CV²", value: `${sig(U * 1e6, 3)} µJ` },
      ]}
      draw={(ctx, w, h) => {
        const cx = w / 2;
        const plateW = Math.min(w * 0.7, 120 + Math.sqrt(p.A) * 22);
        const gap = 20 + p.d * 44;
        const top = h / 2 - gap / 2;
        const bot = h / 2 + gap / 2;
        if (p.er > 1) {
          ctx.fillStyle = `rgba(157,182,212,${Math.min(0.35, 0.05 + p.er * 0.03)})`;
          ctx.fillRect(cx - plateW / 2, top, plateW, gap);
          label(ctx, `dielectric εᵣ = ${sig(p.er, 2)}`, cx + plateW / 2 + 8, h / 2 + 4, INK.cool);
        }
        ctx.fillStyle = INK.bad;
        ctx.fillRect(cx - plateW / 2, top - 6, plateW, 6);
        ctx.fillStyle = INK.cool;
        ctx.fillRect(cx - plateW / 2, bot, plateW, 6);
        // Charges drawn in proportion to surface density (log-scaled to stay readable).
        const n = Math.max(3, Math.min(24, Math.round(4 * Math.log10(1 + Q * 1e10))));
        for (let i = 0; i < n; i++) {
          const x = cx - plateW / 2 + ((i + 0.5) * plateW) / n;
          label(ctx, "+", x, top - 10, INK.bad, "center");
          label(ctx, "−", x, bot + 18, INK.cool, "center");
        }
        // Field lines.
        const lines = Math.max(3, Math.min(18, Math.round(2 + Math.log10(1 + E) * 2)));
        ctx.strokeStyle = breakdown ? INK.bad : INK.accent;
        for (let i = 0; i < lines; i++) {
          const x = cx - plateW / 2 + ((i + 0.5) * plateW) / lines;
          ctx.beginPath();
          ctx.moveTo(x, top + 2);
          ctx.lineTo(x, bot - 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x - 3, h / 2 - 2);
          ctx.lineTo(x, h / 2 + 3);
          ctx.lineTo(x + 3, h / 2 - 2);
          ctx.stroke();
        }
        label(ctx, `+${sig(p.V, 4)} V`, cx - plateW / 2 - 8, top, INK.fg2, "right");
        label(ctx, "0 V", cx - plateW / 2 - 8, bot + 8, INK.fg2, "right");
        label(ctx, `d = ${sig(p.d, 3)} mm (gap not to scale)`, cx, h - 14, INK.fg3, "center");
        if (breakdown) label(ctx, "field exceeds air breakdown: it would spark", cx, 20, INK.bad, "center");
      }}
    />
  );
}
