"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * A plucked string fixed at both ends: the exact solution of u_tt = c² u_xx
 * as a sum of normal modes, u = Σ bₙ sin(nπx/L) cos(nπct/L).
 */

const SPECS: ParamSpec[] = [
  { key: "a", label: "Pluck position (fraction of length)", min: 0.05, max: 0.5, step: 0.01 },
  { key: "N", label: "Modes included", min: 1, max: 40, step: 1 },
  { key: "T", label: "Tension", min: 20, max: 150, step: 1, unit: "N" },
  { key: "mu", label: "Linear density", min: 0.5, max: 8, step: 0.1, unit: "g/m" },
];

const L = 0.65;

/** Mode amplitudes for a triangular pluck of unit height at x = aL. */
export function pluckModes(a: number, N: number): number[] {
  return Array.from({ length: N }, (_, i) => {
    const n = i + 1;
    return (2 * Math.sin(n * Math.PI * a)) / (n * n * Math.PI * Math.PI * a * (1 - a));
  });
}

export default function StringSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { a: 0.2, N: 20, T: 70, mu: 1.5 });
  const N = Math.round(p.N);
  const b = pluckModes(p.a, N);
  const c = Math.sqrt(p.T / (p.mu / 1000));
  const f1 = c / (2 * L);
  const energy = b.map((bn, i) => (i + 1) ** 2 * bn * bn);
  const eTot = energy.reduce((s, v) => s + v, 0);
  const missing = b.map((bn, i) => ({ n: i + 1, bn })).filter((m) => Math.abs(m.bn) < 1e-9 * Math.abs(b[0])).map((m) => m.n);

  return (
    <SimFrame
      title="Plucked string: normal modes"
      model="exact"
      height={360}
      assumptions={[
        "Ideal string of length 0.65 m fixed at both ends, small displacements, no stiffness or damping.",
        "Released from rest in a triangle peaked at the pluck point; the shape is the sum of the first N modes.",
        "Wave speed c = √(T/μ); mode n vibrates at fₙ = n·c/(2L). The animation is slowed so the fundamental takes 2 s per cycle.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Wave speed c", value: `${sig(c, 3)} m/s` },
        { label: "Fundamental f₁", value: `${sig(f1, 3)} Hz`, accent: true },
        { label: "Energy in mode 1", value: `${sig((energy[0] / eTot) * 100, 3)} %` },
        { label: "Silent modes", value: missing.length ? missing.slice(0, 5).join(", ") + (missing.length > 5 ? "…" : "") : "none" },
      ]}
      draw={(ctx, w, h, t) => {
        const specH = Math.min(100, h * 0.3);
        const x0 = 30;
        const x1 = w - 20;
        const mid = (h - specH) / 2 + 4;
        const amp = (h - specH) / 2 - 24;
        const tau = t / 2; // fundamental period = 2 s on screen
        ctx.fillStyle = INK.fg3;
        ctx.fillRect(x0 - 4, mid - 14, 4, 28);
        ctx.fillRect(x1, mid - 14, 4, 28);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 300; i++) {
          const x = i / 300;
          let u = 0;
          for (let n = 1; n <= N; n++) u += b[n - 1] * Math.sin(n * Math.PI * x) * Math.cos(2 * Math.PI * n * tau);
          const X = x0 + (x1 - x0) * x;
          const Y = mid - amp * u;
          if (i) ctx.lineTo(X, Y);
          else ctx.moveTo(X, Y);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(x0 + (x1 - x0) * p.a, mid - amp - 6);
        ctx.lineTo(x0 + (x1 - x0) * p.a, mid + amp + 6);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "pluck", x0 + (x1 - x0) * p.a + 4, mid - amp, INK.fg3);
        const top = h - specH + 14;
        const base = h - 16;
        const peak = Math.max(...b.map(Math.abs));
        const bw = Math.min(16, (w - 70) / 40 - 2);
        label(ctx, "|bₙ| for mode n", x0, top - 2, INK.fg3);
        b.forEach((bn, i) => {
          const hh = ((base - top - 8) * Math.abs(bn)) / peak;
          ctx.fillStyle = INK.cool;
          ctx.fillRect(x0 + 6 + i * (bw + 2), base - hh, bw, hh);
        });
      }}
    />
  );
}
