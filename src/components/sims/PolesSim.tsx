"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * The standard second-order system G(s) = ωn² / (s² + 2ζωn s + ωn²):
 * pole locations in the s-plane beside the closed-form unit-step response.
 */

const SPECS: ParamSpec[] = [
  { key: "zeta", label: "Damping ratio ζ", min: -0.4, max: 2, step: 0.01 },
  { key: "wn", label: "Natural frequency ωn (rad/s)", min: 0.5, max: 4, step: 0.05 },
];

export function secondOrderPoles(zeta: number, wn: number): { re: number; im: number }[] {
  const d = zeta * zeta - 1;
  if (d >= 0) {
    const r = Math.sqrt(d);
    return [
      { re: -wn * (zeta - r), im: 0 },
      { re: -wn * (zeta + r), im: 0 },
    ];
  }
  const wd = wn * Math.sqrt(-d);
  return [
    { re: -zeta * wn, im: wd },
    { re: -zeta * wn, im: -wd },
  ];
}

/** Closed-form unit-step response y(t), y(0) = y'(0) = 0. */
export function stepResponse(zeta: number, wn: number, t: number) {
  if (Math.abs(zeta - 1) < 1e-6) return 1 - Math.exp(-wn * t) * (1 + wn * t);
  if (Math.abs(zeta) < 1) {
    const r = Math.sqrt(1 - zeta * zeta);
    const wd = wn * r;
    return 1 - Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + (zeta / r) * Math.sin(wd * t));
  }
  const [a, b] = secondOrderPoles(zeta, wn);
  const p1 = a.re;
  const p2 = b.re;
  return 1 + (p2 * Math.exp(p1 * t) - p1 * Math.exp(p2 * t)) / (p1 - p2);
}

export default function PolesSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { zeta: 0.3, wn: 2 });
  const poles = secondOrderPoles(p.zeta, p.wn);
  const stable = poles.every((q) => q.re < -1e-9);
  const tEnd = 12;
  const N = 1200;
  const ys: number[] = [];
  for (let i = 0; i <= N; i++) ys.push(stepResponse(p.zeta, p.wn, (i / N) * tEnd));
  const peak = Math.max(...ys);
  let settle = NaN;
  if (stable) {
    // Search a long horizon so slow responses are timed correctly.
    const T = 40 / Math.max(0.05, Math.min(...poles.map((q) => -q.re)));
    const n = 20000;
    settle = 0;
    for (let i = n; i >= 0; i--) {
      const t = (i / n) * T;
      if (Math.abs(stepResponse(p.zeta, p.wn, t) - 1) > 0.02) {
        settle = t;
        break;
      }
    }
  }
  const under = p.zeta > 0 && p.zeta < 1;
  const tp = under ? Math.PI / (p.wn * Math.sqrt(1 - p.zeta * p.zeta)) : NaN;
  const poleText = poles[0].im !== 0 ? `${sig(poles[0].re, 3)} ± ${sig(Math.abs(poles[0].im), 3)}i` : `${sig(poles[0].re, 3)}, ${sig(poles[1].re, 3)}`;

  return (
    <SimFrame
      title="Poles and the step response"
      model="exact"
      height={340}
      assumptions={[
        "G(s) = ωn²/(s² + 2ζωn s + ωn²), starting at rest; input is a unit step at t = 0.",
        "Settling time uses a ±2 % band; overshoot is measured from the final value of 1.",
        "Negative ζ puts the poles in the right half-plane: the response grows without bound.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Poles s", value: poleText, accent: true },
        { label: "Overshoot", value: stable ? `${sig(Math.max(0, (peak - 1) * 100), 3)} %` : "unstable" },
        { label: "2 % settling time", value: stable ? `${sig(settle, 3)} s` : "never" },
        { label: "Peak time π/ωd", value: Number.isFinite(tp) ? `${sig(tp, 3)} s` : "no overshoot" },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.38);
        // s-plane
        const R = 4.5;
        const sp = axes(split, h, -R, 2, -R * 0.9, R * 0.9, { l: 40, r: 14, t: 16, b: 30 });
        ctx.fillStyle = "rgba(220,143,128,.08)";
        ctx.fillRect(sp.X(0), sp.top, sp.X(2) - sp.X(0), sp.height);
        drawGrid(ctx, sp, { xLabel: "Re s", yLabel: "Im s" });
        ctx.strokeStyle = INK.fg2;
        ctx.beginPath();
        ctx.moveTo(sp.X(0), sp.top);
        ctx.lineTo(sp.X(0), sp.top + sp.height);
        ctx.stroke();
        label(ctx, "unstable", sp.X(1), sp.top + 12, INK.bad, "center");
        ctx.strokeStyle = "rgba(242,241,238,.25)";
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(sp.X(0), sp.Y(0), sp.X(p.wn) - sp.X(0), Math.PI / 2, (3 * Math.PI) / 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const q of poles) {
          const x = sp.X(Math.max(-R, Math.min(2, q.re)));
          const y = sp.Y(q.im);
          ctx.strokeStyle = stable ? INK.accent : INK.bad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x - 5, y - 5);
          ctx.lineTo(x + 5, y + 5);
          ctx.moveTo(x + 5, y - 5);
          ctx.lineTo(x - 5, y + 5);
          ctx.stroke();
        }
        ctx.lineWidth = 1;
        label(ctx, "|s| = ωn", sp.X(-p.wn * 0.7), sp.Y(p.wn * 0.75) - 4, INK.fg3, "center");

        // Step response
        const yMax = Math.min(3, Math.max(1.6, peak + 0.15));
        const yMin = Math.max(-1.5, Math.min(0, Math.min(...ys) - 0.1));
        const ax = axes(w - split, h, 0, tEnd, yMin, yMax, { l: 40, r: 14, t: 16, b: 30 });
        ctx.save();
        ctx.translate(split, 0);
        drawGrid(ctx, ax, { xLabel: "t (s)", yLabel: "y" });
        ctx.fillStyle = "rgba(163,203,176,.10)";
        ctx.fillRect(ax.left, ax.Y(1.02), ax.width, ax.Y(0.98) - ax.Y(1.02));
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ax.X(0), ax.Y(1));
        ctx.lineTo(ax.X(tEnd), ax.Y(1));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        ctx.strokeStyle = stable ? INK.accent : INK.bad;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ys.forEach((y, i) => {
          const X = ax.X((i / N) * tEnd);
          const Y = ax.Y(Math.max(yMin - 1, Math.min(yMax + 1, y)));
          if (i) ctx.lineTo(X, Y);
          else ctx.moveTo(X, Y);
        });
        ctx.stroke();
        ctx.restore();
        ctx.lineWidth = 1;
        if (stable && settle <= tEnd) {
          ctx.strokeStyle = INK.good;
          ctx.beginPath();
          ctx.moveTo(ax.X(settle), ax.top);
          ctx.lineTo(ax.X(settle), ax.top + ax.height);
          ctx.stroke();
          label(ctx, "settled", ax.X(settle) + 4, ax.top + 12, INK.good);
        }
        label(ctx, "±2 % band", ax.X(tEnd) - 4, ax.Y(1.02) - 4, INK.good, "right");
        ctx.restore();
      }}
    />
  );
}
