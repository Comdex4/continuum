"use client";

import { useRef } from "react";
import { SimFrame, useParams, label, arrow, INK, f3, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Unit circle: a point at angle θ, its cosine and sine as projections, and
 * the sine wave traced out as θ advances, scaled by amplitude A.
 */

const SPECS: ParamSpec[] = [
  { key: "deg", label: "Angle θ", min: 0, max: 360, step: 1, format: (v) => `${v.toFixed(0)}° = ${(v * Math.PI / 180).toFixed(3)} rad` },
  { key: "A", label: "Amplitude A", min: 0.5, max: 2, step: 0.1, format: (v) => `A = ${v.toFixed(1)}` },
  { key: "spin", label: "Rotate", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Hold" }, { value: 1, label: "Spin" }] },
];

export default function UnitCircleSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { deg: 35, A: 1, spin: 0 });
  const angle = useRef(p.deg);
  if (!p.spin) angle.current = p.deg;
  const th = (p.deg * Math.PI) / 180;
  const c = Math.cos(th);
  const s = Math.sin(th);

  return (
    <SimFrame
      title="Unit circle"
      model="exact"
      assumptions={[
        "The point is (A cos θ, A sin θ) on a circle of radius A.",
        "θ is measured anticlockwise from the positive x-axis; 360° = 2π rad.",
        "The wave on the right plots A sin θ against θ for one full turn.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "cos θ", value: f3(c, 4) },
        { label: "sin θ", value: f3(s, 4), accent: true },
        { label: "tan θ = sin/cos", value: Math.abs(c) < 1e-9 ? "undefined" : f3(s / c, 4) },
        { label: "sin²θ + cos²θ", value: f3(s * s + c * c, 4) },
        { label: "Point (x, y)", value: `(${f3(p.A * c, 2)}, ${f3(p.A * s, 2)})` },
      ]}
      onPointer={(px, py, w, hh, kind) => {
        if (kind === "up") return;
        const R = Math.min(hh * 0.36, w * 0.17);
        const cx = R + 50;
        const cy = hh / 2;
        let d = (Math.atan2(-(py - cy), px - cx) * 180) / Math.PI;
        if (d < 0) d += 360;
        set("deg", Math.round(d));
        set("spin", 0);
      }}
      draw={(ctx, w, hh, _t, dt) => {
        if (p.spin && dt > 0) {
          angle.current = (angle.current + dt * 40) % 360;
          if (Math.round(angle.current) !== p.deg) set("deg", Math.round(angle.current));
        }
        const R = Math.min(hh * 0.36, w * 0.17);
        const scale = R / 2;
        const cx = R + 50;
        const cy = hh / 2;
        const rr = p.A * scale;
        // Axes
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(cx - R - 20, cy);
        ctx.lineTo(w - 16, cy);
        ctx.moveTo(cx, cy - R - 20);
        ctx.lineTo(cx, cy + R + 20);
        ctx.stroke();
        // Circle
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
        const x = cx + rr * c;
        const y = cy - rr * s;
        // Angle arc
        ctx.strokeStyle = INK.fg2;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, -th, true);
        ctx.stroke();
        label(ctx, "θ", cx + 22, cy - 6, INK.fg2);
        // Triangle
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, cy);
        ctx.stroke();
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.lineWidth = 1;
        arrow(ctx, cx, cy, x, y, INK.fg, 6);
        label(ctx, "cos θ", (cx + x) / 2, cy + (s >= 0 ? 14 : -6), INK.cool, "center");
        label(ctx, "sin θ", x + (c >= 0 ? 6 : -6), (cy + y) / 2, INK.accent, c >= 0 ? "left" : "right");
        // Wave
        const wx0 = cx + R + 40;
        const ww = w - 24 - wx0;
        if (ww > 60) {
          ctx.strokeStyle = INK.line;
          for (const k of [0.25, 0.5, 0.75, 1]) {
            ctx.beginPath();
            ctx.moveTo(wx0 + ww * k, cy - R - 10);
            ctx.lineTo(wx0 + ww * k, cy + R + 10);
            ctx.stroke();
          }
          ["90°", "180°", "270°", "360°"].forEach((t, i) => label(ctx, t, wx0 + ww * (0.25 * (i + 1)), cy + R + 22, INK.fg3, "center"));
          ctx.strokeStyle = "rgba(232,180,126,.35)";
          ctx.beginPath();
          for (let i = 0; i <= 360; i++) {
            const X = wx0 + (ww * i) / 360;
            const Y = cy - p.A * scale * Math.sin((i * Math.PI) / 180);
            if (i === 0) ctx.moveTo(X, Y);
            else ctx.lineTo(X, Y);
          }
          ctx.stroke();
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let i = 0; i <= p.deg; i++) {
            const X = wx0 + (ww * i) / 360;
            const Y = cy - p.A * scale * Math.sin((i * Math.PI) / 180);
            if (i === 0) ctx.moveTo(X, Y);
            else ctx.lineTo(X, Y);
          }
          ctx.stroke();
          ctx.lineWidth = 1;
          const px = wx0 + (ww * p.deg) / 360;
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(px, y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(px, y, 4, 0, Math.PI * 2);
          ctx.fillStyle = INK.accent;
          ctx.fill();
          label(ctx, "A sin θ", wx0, cy - R - 14, INK.accent);
        }
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#000";
        ctx.fill();
        ctx.strokeStyle = INK.fg;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.lineWidth = 1;
      }}
    />
  );
}
