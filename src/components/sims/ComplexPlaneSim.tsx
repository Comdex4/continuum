"use client";

import { SimFrame, useParams, axes, drawGrid, arrow, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/** Complex arithmetic on the Argand plane: multiplication multiplies moduli and adds arguments. */

const OPS = ["z + w", "z · w", "z / w", "conjugate z̄"];
const SPECS: ParamSpec[] = [
  { key: "r1", label: "|z|", min: 0.2, max: 2, step: 0.05 },
  { key: "a1", label: "arg z", min: -180, max: 180, step: 5, unit: "°" },
  { key: "r2", label: "|w|", min: 0.2, max: 2, step: 0.05 },
  { key: "a2", label: "arg w", min: -180, max: 180, step: 5, unit: "°" },
  { key: "op", label: "Operation", min: 0, max: 3, step: 1, options: OPS.map((l, i) => ({ value: i, label: l })) },
];

type C = [number, number];
const polar = (r: number, deg: number): C => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
export function cmul(a: C, b: C): C {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}
export function cdiv(a: C, b: C): C {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
}
const fmtC = (z: C) => `${sig(z[0], 3)} ${z[1] < 0 ? "−" : "+"} ${sig(Math.abs(z[1]), 3)}i`;
const argDeg = (z: C) => (Math.atan2(z[1], z[0]) * 180) / Math.PI;

export default function ComplexPlaneSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { r1: 1.2, a1: 30, r2: 1.5, a2: 60, op: 1 });
  const z = polar(p.r1, p.a1);
  const w = polar(p.r2, p.a2);
  const op = Math.round(p.op);
  const res: C = op === 0 ? [z[0] + w[0], z[1] + w[1]] : op === 1 ? cmul(z, w) : op === 2 ? cdiv(z, w) : [z[0], -z[1]];
  const mod = Math.hypot(res[0], res[1]);
  const R = Math.max(2.2, mod * 1.1);

  return (
    <SimFrame
      title="The complex plane"
      model="exact"
      height={380}
      assumptions={["z = |z|(cos θ + i sin θ) is drawn as the point (Re z, Im z).", "Results are exact complex arithmetic; angles are shown in degrees in (−180°, 180°]."]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "z", value: fmtC(z) },
        { label: "w", value: fmtC(w) },
        { label: OPS[op], value: fmtC(res), accent: true },
        { label: "Modulus, argument", value: `${sig(mod, 3)}, ${sig(argDeg(res), 3)}°` },
      ]}
      draw={(ctx, w0, h) => {
        const side = Math.min(w0, h);
        const pad = { l: (w0 - side) / 2 + 30, r: (w0 - side) / 2 + 10, t: 12, b: 28 };
        const ax = axes(w0, h, -R, R, -R, R, pad);
        drawGrid(ctx, ax, { xLabel: "Re", yLabel: "Im" });
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.arc(ax.X(0), ax.Y(0), ax.X(1) - ax.X(0), 0, Math.PI * 2);
        ctx.stroke();
        label(ctx, "|z| = 1", ax.X(0.72), ax.Y(-0.78), INK.fg3);
        arrow(ctx, ax.X(0), ax.Y(0), ax.X(z[0]), ax.Y(z[1]), INK.accent);
        label(ctx, "z", ax.X(z[0]) + 6, ax.Y(z[1]) - 4, INK.accent);
        if (op !== 3) {
          arrow(ctx, ax.X(0), ax.Y(0), ax.X(w[0]), ax.Y(w[1]), INK.cool);
          label(ctx, "w", ax.X(w[0]) + 6, ax.Y(w[1]) - 4, INK.cool);
        }
        if (op === 0) {
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(ax.X(z[0]), ax.Y(z[1]));
          ctx.lineTo(ax.X(res[0]), ax.Y(res[1]));
          ctx.lineTo(ax.X(w[0]), ax.Y(w[1]));
          ctx.stroke();
          ctx.setLineDash([]);
        }
        arrow(ctx, ax.X(0), ax.Y(0), ax.X(res[0]), ax.Y(res[1]), INK.fg, 7);
        label(ctx, OPS[op], ax.X(res[0]) + 6, ax.Y(res[1]) + 12, INK.fg);
      }}
    />
  );
}
