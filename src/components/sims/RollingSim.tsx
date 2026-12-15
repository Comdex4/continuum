"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Bodies rolling without slipping down a slope: a = g sin β / (1 + k)
 * with I = k m R². A frictionless sliding block (k = 0) is shown for reference.
 */

const G = 9.81;
const RAMP = 3; // ramp length along the slope, m
const BODIES = [
  { name: "Solid sphere", k: 0.4 },
  { name: "Solid cylinder", k: 0.5 },
  { name: "Spherical shell", k: 2 / 3 },
  { name: "Hoop", k: 1 },
];
const SPECS: ParamSpec[] = [
  { key: "angle", label: "Slope angle β (°)", min: 3, max: 45, step: 1 },
  { key: "shape", label: "Highlight", min: 0, max: 3, step: 1, options: BODIES.map((b, i) => ({ value: i, label: b.name })) },
];

export const rollingAccel = (beta: number, k: number) => (G * Math.sin(beta)) / (1 + k);

export default function RollingSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { angle: 20, shape: 1 });
  const beta = (p.angle * Math.PI) / 180;
  const sel = BODIES[Math.round(p.shape)];
  const a = rollingAccel(beta, sel.k);
  const tEnd = Math.sqrt((2 * RAMP) / a);
  const vEnd = a * tEnd;
  const slowest = Math.sqrt((2 * RAMP) / rollingAccel(beta, 1));

  return (
    <SimFrame
      title="The rolling race"
      model="exact"
      height={360}
      assumptions={[
        "Rigid bodies rolling without slipping on a 3 m slope; no rolling resistance or air drag.",
        "All bodies have the same mass and radius; only the shape factor k in I = kmR² differs.",
        "The sliding block is frictionless (k = 0) for comparison.",
        "The race replays in real time and restarts once the hoop finishes.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `Acceleration (${sel.name.toLowerCase()})`, value: `${sig(a, 3)} m/s²`, accent: true },
        { label: "Time to roll 3 m", value: `${sig(tEnd, 3)} s` },
        { label: "Speed at the bottom", value: `${sig(vEnd, 3)} m/s` },
        { label: "Share of KE in rotation k/(1 + k)", value: `${sig((sel.k / (1 + sel.k)) * 100, 3)} %` },
      ]}
      draw={(ctx, w, h, t) => {
        const cycle = slowest + 1.2;
        const tt = t % cycle;
        const pad = 30;
        const lanes = [{ name: "Sliding block", k: 0 }, ...BODIES];
        const laneH = (h - 2 * pad) / lanes.length;
        const x0 = 130;
        const x1 = w - 30;
        lanes.forEach((b, i) => {
          const y = pad + laneH * (i + 0.5);
          const acc = rollingAccel(beta, b.k);
          const s = Math.min(RAMP, 0.5 * acc * tt * tt);
          const done = s >= RAMP;
          const isSel = b.name === sel.name;
          const col = isSel ? INK.accent : b.k === 0 ? INK.cool : INK.fg2;
          label(ctx, b.name, 12, y + 4, isSel ? INK.accent : INK.fg3);
          ctx.strokeStyle = INK.line2;
          ctx.beginPath();
          ctx.moveTo(x0, y + 10);
          ctx.lineTo(x1, y + 10);
          ctx.stroke();
          const X = x0 + ((x1 - x0) * s) / RAMP;
          const r = 9;
          ctx.strokeStyle = col;
          ctx.fillStyle = col;
          ctx.lineWidth = isSel ? 2 : 1.2;
          if (b.k === 0) {
            ctx.fillRect(X - r, y - 8, 2 * r, 18);
          } else {
            ctx.beginPath();
            ctx.arc(X, y, r, 0, Math.PI * 2);
            ctx.stroke();
            // Spoke shows rotation: angle = s / R with R scaled to the drawing.
            const ang = (s / RAMP) * ((x1 - x0) / r);
            ctx.beginPath();
            ctx.moveTo(X, y);
            ctx.lineTo(X + r * Math.cos(ang), y + r * Math.sin(ang));
            ctx.stroke();
          }
          ctx.lineWidth = 1;
          const tFin = Math.sqrt((2 * RAMP) / acc);
          if (done) label(ctx, `${sig(tFin, 3)} s`, x1 - 4, y - 12, col, "right");
        });
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(x1, pad - 6);
        ctx.lineTo(x1, h - pad + 6);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `slope ${Math.round(p.angle)}°, distance along slope →`, x0, h - 10, INK.fg3);
      }}
    />
  );
}
