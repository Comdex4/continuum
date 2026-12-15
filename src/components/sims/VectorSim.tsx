"use client";

import { useRef } from "react";
import { SimFrame, useParams, label, arrow, INK, f3, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Two plane vectors a and b with draggable tips. Modes: tip-to-tail sum,
 * dot product (projection of b on a), cross product (parallelogram area and
 * the out-of-plane component).
 */

const SPECS: ParamSpec[] = [
  { key: "mode", label: "Show", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Sum a + b" }, { value: 1, label: "Dot a · b" }, { value: 2, label: "Cross a × b" }] },
  { key: "ax", label: "a, x-component", min: -4, max: 4, step: 0.5 },
  { key: "ay", label: "a, y-component", min: -4, max: 4, step: 0.5 },
  { key: "bx", label: "b, x-component", min: -4, max: 4, step: 0.5 },
  { key: "by", label: "b, y-component", min: -4, max: 4, step: 0.5 },
];

const R = 5;

export default function VectorSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mode: 0, ax: 3, ay: 1, bx: 1, by: 2.5 });
  const drag = useRef<"a" | "b" | null>(null);
  const la = Math.hypot(p.ax, p.ay);
  const lb = Math.hypot(p.bx, p.by);
  const dot = p.ax * p.bx + p.ay * p.by;
  const cross = p.ax * p.by - p.ay * p.bx;
  const ang = la > 0 && lb > 0 ? (Math.acos(Math.max(-1, Math.min(1, dot / (la * lb)))) * 180) / Math.PI : NaN;
  const proj = la > 0 ? dot / la : NaN;

  const readouts =
    p.mode === 0
      ? [
          { label: "a + b", value: `(${f3(p.ax + p.bx, 1)}, ${f3(p.ay + p.by, 1)})`, accent: true },
          { label: "|a + b|", value: f3(Math.hypot(p.ax + p.bx, p.ay + p.by), 3) },
          { label: "|a| + |b|", value: f3(la + lb, 3) },
          { label: "a − b", value: `(${f3(p.ax - p.bx, 1)}, ${f3(p.ay - p.by, 1)})` },
        ]
      : p.mode === 1
        ? [
            { label: "a · b (components)", value: f3(dot, 3), accent: true },
            { label: "|a||b| cos θ", value: f3(la * lb * Math.cos((ang * Math.PI) / 180), 3) },
            { label: "Angle between", value: Number.isFinite(ang) ? `${f3(ang, 1)}°` : "—" },
            { label: "Projection of b on a", value: f3(proj, 3) },
          ]
        : [
            { label: "(a × b) z-component", value: f3(cross, 3), accent: true },
            { label: "Parallelogram area", value: f3(Math.abs(cross), 3) },
            { label: "|a||b| sin θ", value: f3(la * lb * Math.sin((ang * Math.PI) / 180), 3) },
            { label: "Direction", value: Math.abs(cross) < 1e-9 ? "zero (parallel)" : cross > 0 ? "out of screen ⊙" : "into screen ⊗" },
          ];

  const frame = (w: number, h: number) => {
    const s = Math.min(w, h) / (2 * R + 1);
    return { s, cx: w / 2, cy: h / 2, X: (x: number) => w / 2 + x * s, Y: (y: number) => h / 2 - y * s };
  };

  return (
    <SimFrame
      title="Vectors"
      model="exact"
      assumptions={["Vectors live in the plane; a × b points along the z-axis, perpendicular to the screen.", "Drag either arrow's tip, or use the sliders. Components snap to 0.5."]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      onPointer={(px, py, w, h, kind) => {
        const f = frame(w, h);
        const x = (px - f.cx) / f.s;
        const y = -(py - f.cy) / f.s;
        if (kind === "down") {
          const da = Math.hypot(x - p.ax, y - p.ay);
          const db = Math.hypot(x - p.bx, y - p.by);
          drag.current = da < db ? "a" : "b";
        }
        if (kind === "up") {
          drag.current = null;
          return;
        }
        if (!drag.current) return;
        const snap = (v: number) => Math.max(-4, Math.min(4, Math.round(v * 2) / 2));
        set(`${drag.current}x`, snap(x));
        set(`${drag.current}y`, snap(y));
      }}
      draw={(ctx, w, h) => {
        const f = frame(w, h);
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        for (let i = -R; i <= R; i++) {
          ctx.moveTo(f.X(i), f.Y(-R));
          ctx.lineTo(f.X(i), f.Y(R));
          ctx.moveTo(f.X(-R), f.Y(i));
          ctx.lineTo(f.X(R), f.Y(i));
        }
        ctx.stroke();
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(f.X(-R), f.Y(0));
        ctx.lineTo(f.X(R), f.Y(0));
        ctx.moveTo(f.X(0), f.Y(-R));
        ctx.lineTo(f.X(0), f.Y(R));
        ctx.stroke();

        if (p.mode === 0) {
          ctx.setLineDash([4, 4]);
          arrow(ctx, f.X(p.ax), f.Y(p.ay), f.X(p.ax + p.bx), f.Y(p.ay + p.by), "rgba(157,182,212,.6)", 6);
          arrow(ctx, f.X(p.bx), f.Y(p.by), f.X(p.ax + p.bx), f.Y(p.ay + p.by), "rgba(242,241,238,.4)", 6);
          ctx.setLineDash([]);
          ctx.lineWidth = 2;
          arrow(ctx, f.X(0), f.Y(0), f.X(p.ax + p.bx), f.Y(p.ay + p.by), INK.accent, 8);
          label(ctx, "a + b", f.X(p.ax + p.bx) + 8, f.Y(p.ay + p.by) - 6, INK.accent);
        }
        if (p.mode === 1 && la > 0) {
          const ux = p.ax / la;
          const uy = p.ay / la;
          const px = proj * ux;
          const py = proj * uy;
          ctx.strokeStyle = "rgba(232,180,126,.5)";
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(f.X(p.bx), f.Y(p.by));
          ctx.lineTo(f.X(px), f.Y(py));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(f.X(0), f.Y(0));
          ctx.lineTo(f.X(px), f.Y(py));
          ctx.stroke();
          ctx.lineWidth = 1;
          label(ctx, "projection", f.X(px) + 6, f.Y(py) + 14, INK.accent);
          const a0 = Math.atan2(p.ay, p.ax);
          const b0 = Math.atan2(p.by, p.bx);
          ctx.strokeStyle = INK.fg2;
          ctx.beginPath();
          let d = b0 - a0;
          while (d > Math.PI) d -= 2 * Math.PI;
          while (d < -Math.PI) d += 2 * Math.PI;
          ctx.arc(f.cx, f.cy, 22, -a0, -(a0 + d), d > 0);
          ctx.stroke();
          label(ctx, "θ", f.cx + 28 * Math.cos(a0 + d / 2), f.cy - 28 * Math.sin(a0 + d / 2), INK.fg2, "center");
        }
        if (p.mode === 2) {
          ctx.fillStyle = cross >= 0 ? "rgba(232,180,126,.16)" : "rgba(157,182,212,.18)";
          ctx.beginPath();
          ctx.moveTo(f.X(0), f.Y(0));
          ctx.lineTo(f.X(p.ax), f.Y(p.ay));
          ctx.lineTo(f.X(p.ax + p.bx), f.Y(p.ay + p.by));
          ctx.lineTo(f.X(p.bx), f.Y(p.by));
          ctx.closePath();
          ctx.fill();
          const cx = f.X((p.ax + p.bx) / 2);
          const cy = f.Y((p.ay + p.by) / 2);
          ctx.strokeStyle = cross >= 0 ? INK.accent : INK.cool;
          ctx.beginPath();
          ctx.arc(cx, cy, 9, 0, Math.PI * 2);
          ctx.stroke();
          if (cross >= 0) {
            ctx.beginPath();
            ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = INK.accent;
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.moveTo(cx - 6, cy - 6);
            ctx.lineTo(cx + 6, cy + 6);
            ctx.moveTo(cx + 6, cy - 6);
            ctx.lineTo(cx - 6, cy + 6);
            ctx.stroke();
          }
          label(ctx, `area ${f3(Math.abs(cross), 2)}`, cx + 14, cy + 4, cross >= 0 ? INK.accent : INK.cool);
        }
        ctx.lineWidth = 2;
        arrow(ctx, f.X(0), f.Y(0), f.X(p.ax), f.Y(p.ay), INK.fg, 8);
        arrow(ctx, f.X(0), f.Y(0), f.X(p.bx), f.Y(p.by), INK.cool, 8);
        ctx.lineWidth = 1;
        label(ctx, "a", f.X(p.ax) + 8, f.Y(p.ay) + 4, INK.fg);
        label(ctx, "b", f.X(p.bx) + 8, f.Y(p.by) + 4, INK.cool);
      }}
    />
  );
}
