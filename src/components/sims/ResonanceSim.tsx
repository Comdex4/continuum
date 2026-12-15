"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Steady-state response of m x'' + c x' + k x = F₀ cos ωt.
 * Amplitude ratio X/(F₀/k) = 1/√((1 − r²)² + (2ζr)²), phase lag
 * φ = atan2(2ζr, 1 − r²), with r = ω/ωₙ.
 */

const SPECS: ParamSpec[] = [
  { key: "r", label: "Drive frequency ratio ω/ωₙ", min: 0.05, max: 3, step: 0.01 },
  { key: "zeta", label: "Damping ratio ζ", min: 0.02, max: 1.2, step: 0.01 },
];

export function amplitudeRatio(r: number, zeta: number): number {
  return 1 / Math.sqrt((1 - r * r) ** 2 + (2 * zeta * r) ** 2);
}

export function phaseLag(r: number, zeta: number): number {
  return Math.atan2(2 * zeta * r, 1 - r * r);
}

export default function ResonanceSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { r: 0.5, zeta: 0.1 });
  const A = amplitudeRatio(p.r, p.zeta);
  const phi = phaseLag(p.r, p.zeta);
  const peakR = p.zeta < Math.SQRT1_2 ? Math.sqrt(1 - 2 * p.zeta * p.zeta) : 0;
  const peakA = p.zeta < Math.SQRT1_2 ? 1 / (2 * p.zeta * Math.sqrt(1 - p.zeta * p.zeta)) : 1;
  const yMax = Math.min(12, Math.max(3, peakA * 1.15));

  return (
    <SimFrame
      title="Resonance: the frequency response"
      model="exact"
      height={380}
      assumptions={[
        "Linear mass–spring–damper driven by F₀ cos ωt; only the steady state is shown (the transient has decayed).",
        "Amplitude is shown as the dynamic magnification X/(F₀/k): 1 means the static deflection.",
        "The time trace uses a slowed clock: the drive completes one cycle every 2 s.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Magnification X/(F₀/k)", value: sig(A, 3), accent: true },
        { label: "Phase lag", value: `${sig((phi * 180) / Math.PI, 3)}°` },
        { label: "Peak (at r)", value: p.zeta < Math.SQRT1_2 ? `${sig(peakA, 3)} at ${sig(peakR, 3)}` : "no peak (ζ ≥ 0.707)" },
        { label: "Quality factor Q ≈ 1/(2ζ)", value: sig(1 / (2 * p.zeta), 3) },
      ]}
      draw={(ctx, w, h, t) => {
        const half = Math.floor(w * 0.58);
        const ax = axes(half, h, 0, 3, 0, yMax, { l: 44, r: 14, t: 14, b: 30 });
        drawGrid(ctx, ax, { xLabel: "ω/ωₙ", yLabel: "X/(F₀/k)" });
        plotFn(ctx, ax, (r) => Math.min(yMax * 1.5, amplitudeRatio(r, p.zeta)), INK.accent, 1.6);
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(ax.X(1), ax.top);
        ctx.lineTo(ax.X(1), ax.Y(0));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(ax.X(p.r), ax.Y(Math.min(A, yMax)), 4, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, "ωₙ", ax.X(1) + 4, ax.Y(0) - 6, INK.fg3);
        // Time trace of force and response.
        const left = half + 20;
        const right = w - 12;
        const mid = h / 2;
        const sc = (h / 2 - 30) / Math.max(1, Math.min(A, yMax));
        label(ctx, "drive (scaled to 1)", left, 18, INK.fg3);
        label(ctx, "response", left, 32, INK.accent);
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.moveTo(left, mid);
        ctx.lineTo(right, mid);
        ctx.stroke();
        const cyc = 3;
        for (const [col, amp, lag] of [
          [INK.fg3, 1, 0],
          [INK.accent, Math.min(A, yMax), phi],
        ] as const) {
          ctx.strokeStyle = col;
          ctx.lineWidth = col === INK.accent ? 1.6 : 1;
          ctx.beginPath();
          for (let i = 0; i <= 300; i++) {
            const s = (i / 300) * cyc;
            const ph = 2 * Math.PI * (s + t / 2) - lag;
            const X = left + ((right - left) * i) / 300;
            const Y = mid - sc * amp * Math.cos(ph);
            if (i) ctx.lineTo(X, Y);
            else ctx.moveTo(X, Y);
          }
          ctx.stroke();
        }
        ctx.lineWidth = 1;
      }}
    />
  );
}
