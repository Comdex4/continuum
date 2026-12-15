"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Phasors: A·e^{i(2πft + φ)} rotates in the complex plane; its real part is
 * the oscillation you measure. Two phasors add tip to tail, which is how
 * beats and interference arise.
 */

const SPECS: ParamSpec[] = [
  { key: "f1", label: "Frequency f₁", min: 0.1, max: 1.5, step: 0.05, unit: "Hz" },
  { key: "A1", label: "Amplitude A₁", min: 0, max: 1, step: 0.05 },
  { key: "f2", label: "Frequency f₂", min: 0.1, max: 1.5, step: 0.05, unit: "Hz" },
  { key: "A2", label: "Amplitude A₂", min: 0, max: 1, step: 0.05 },
  { key: "ph", label: "Phase of second φ", min: -180, max: 180, step: 5, unit: "°" },
];

const WINDOW = 8;

export default function PhasorSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { f1: 0.5, A1: 0.8, f2: 0.55, A2: 0.6, ph: 0 });
  const phi = (p.ph * Math.PI) / 180;
  const same = Math.abs(p.f1 - p.f2) < 1e-9;
  const combined = same ? Math.sqrt(p.A1 ** 2 + p.A2 ** 2 + 2 * p.A1 * p.A2 * Math.cos(phi)) : NaN;
  const sum = (t: number) => p.A1 * Math.cos(2 * Math.PI * p.f1 * t) + p.A2 * Math.cos(2 * Math.PI * p.f2 * t + phi);

  return (
    <SimFrame
      title="Phasors: rotating complex numbers"
      model="exact"
      height={340}
      assumptions={[
        "Each signal is the real part of A·e^{i(2πft + φ)}: a vector of length A rotating at f revolutions per second.",
        "The sum is drawn tip to tail; its real part (projection on the horizontal axis) is plotted against time.",
        "Real time: one revolution of a 0.5 Hz phasor takes 2 s.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Beat frequency |f₁ − f₂|", value: same ? "none (same frequency)" : `${sig(Math.abs(p.f1 - p.f2), 3)} Hz`, accent: true },
        { label: same ? "Combined amplitude" : "Amplitude swings between", value: same ? sig(combined, 3) : `${sig(Math.abs(p.A1 - p.A2), 3)} and ${sig(p.A1 + p.A2, 3)}` },
      ]}
      draw={(ctx, w, h, t) => {
        const R = Math.min(h / 2 - 20, w * 0.18);
        const cx = 24 + R * 1.05;
        const cy = h / 2;
        const s = R / 2;
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.moveTo(cx - R, cy);
        ctx.lineTo(cx + R, cy);
        ctx.moveTo(cx, cy - R);
        ctx.lineTo(cx, cy + R);
        ctx.stroke();
        label(ctx, "Re", cx + R - 14, cy - 6, INK.fg3);
        label(ctx, "Im", cx + 4, cy - R + 10, INK.fg3);
        const a1 = 2 * Math.PI * p.f1 * t;
        const a2 = 2 * Math.PI * p.f2 * t + phi;
        const x1 = cx + s * p.A1 * Math.cos(a1);
        const y1 = cy - s * p.A1 * Math.sin(a1);
        const x2 = x1 + s * p.A2 * Math.cos(a2);
        const y2 = y1 - s * p.A2 * Math.sin(a2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.strokeStyle = INK.cool;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2, cy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(x2, cy, 3.5, 0, Math.PI * 2);
        ctx.fill();
        // Time trace: real part, latest time at the left edge of the plot.
        const left = cx + R + 40;
        const right = w - 16;
        const amp = (h / 2 - 24) / Math.max(1e-6, p.A1 + p.A2, 1);
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.moveTo(left, cy);
        ctx.lineTo(right, cy);
        ctx.stroke();
        label(ctx, "Re(sum) vs time →  (now at left)", left, 16, INK.fg3);
        ctx.strokeStyle = INK.fg;
        ctx.beginPath();
        for (let i = 0; i <= 400; i++) {
          const tau = t - (WINDOW * i) / 400;
          const X = left + ((right - left) * i) / 400;
          const Y = cy - amp * sum(tau) * 1;
          if (i) ctx.lineTo(X, Y);
          else ctx.moveTo(X, Y);
        }
        ctx.stroke();
        if (!same && p.A1 > 0 && p.A2 > 0) {
          ctx.setLineDash([2, 4]);
          ctx.strokeStyle = INK.fg3;
          for (const sgn of [1, -1]) {
            ctx.beginPath();
            for (let i = 0; i <= 200; i++) {
              const tau = t - (WINDOW * i) / 200;
              const d = 2 * Math.PI * (p.f2 - p.f1) * tau + phi;
              const env = Math.sqrt(p.A1 ** 2 + p.A2 ** 2 + 2 * p.A1 * p.A2 * Math.cos(d));
              const X = left + ((right - left) * i) / 200;
              if (i) ctx.lineTo(X, cy - sgn * amp * env);
              else ctx.moveTo(X, cy - sgn * amp * env);
            }
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
      }}
    />
  );
}
