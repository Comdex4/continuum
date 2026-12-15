"use client";

import { useMemo, useRef } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, arrow, INK, f3, type SimProps, type ParamSpec } from "./SimFrame";
import { renderField, sampleField } from "./field";

/**
 * The gradient as the direction of steepest ascent. A unit vector u at angle θ
 * gives the directional derivative ∇f·u, plotted against θ on the right; it
 * peaks when u points along ∇f. Paths of steepest ascent/descent are traced
 * by integrating dx/ds = ±∇f/|∇f|.
 */

const g = (x: number, y: number, cx: number, cy: number, s: number) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / s);

const FNS = [
  { name: "Bowl", tex: "x² + y²", f: (x: number, y: number) => x * x + y * y, gx: (x: number) => 2 * x, gy: (_x: number, y: number) => 2 * y },
  { name: "Saddle", tex: "x² − y²", f: (x: number, y: number) => x * x - y * y, gx: (x: number) => 2 * x, gy: (_x: number, y: number) => -2 * y },
  {
    name: "Hill",
    tex: "3·exp(−(x² + 2y²)/2)",
    f: (x: number, y: number) => 3 * Math.exp(-(x * x + 2 * y * y) / 2),
    gx: (x: number, y: number) => -3 * x * Math.exp(-(x * x + 2 * y * y) / 2),
    gy: (x: number, y: number) => -6 * y * Math.exp(-(x * x + 2 * y * y) / 2),
  },
  {
    name: "Two peaks",
    tex: "two Gaussian hills",
    f: (x: number, y: number) => 2 * g(x, y, -0.8, 0.4, 0.5) + 1.4 * g(x, y, 0.9, -0.5, 0.4),
    gx: (x: number, y: number) => 2 * g(x, y, -0.8, 0.4, 0.5) * (-2 * (x + 0.8)) / 0.5 + 1.4 * g(x, y, 0.9, -0.5, 0.4) * (-2 * (x - 0.9)) / 0.4,
    gy: (x: number, y: number) => 2 * g(x, y, -0.8, 0.4, 0.5) * (-2 * (y - 0.4)) / 0.5 + 1.4 * g(x, y, 0.9, -0.5, 0.4) * (-2 * (y + 0.5)) / 0.4,
  },
  { name: "Plane", tex: "2x + y", f: (x: number, y: number) => 2 * x + y, gx: () => 2, gy: () => 1 },
];

const SPECS: ParamSpec[] = [
  { key: "fn", label: "Function", min: 0, max: FNS.length - 1, step: 1, options: FNS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "x", label: "Point x", min: -1.8, max: 1.8, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "y", label: "Point y", min: -1.8, max: 1.8, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "theta", label: "Direction of u", min: 0, max: 355, step: 5, format: (v) => `θ = ${v}°` },
  { key: "field", label: "Gradient field", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Hide" }, { value: 1, label: "Show" }] },
  { key: "path", label: "Steepest paths", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Hide" }, { value: 1, label: "Show" }] },
];

const R = 2;

function trace(F: (typeof FNS)[number], x: number, y: number, sign: number): [number, number][] {
  const pts: [number, number][] = [[x, y]];
  for (let k = 0; k < 400; k++) {
    const gx = F.gx(x, y);
    const gy = F.gy(x, y);
    const m = Math.hypot(gx, gy);
    if (m < 1e-3) break;
    x += (sign * 0.015 * gx) / m;
    y += (sign * 0.015 * gy) / m;
    if (Math.abs(x) > R || Math.abs(y) > R) break;
    pts.push([x, y]);
  }
  return pts;
}

export default function GradientSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fn: 2, x: 0.8, y: 0.6, theta: 0, field: 0, path: 0 });
  const F = FNS[p.fn] ?? FNS[0];
  const field = useMemo(() => sampleField(F.f, -R, R, -R, R), [F]);
  const cache = useRef<{ fn: number; img: HTMLCanvasElement } | null>(null);
  const gx = F.gx(p.x, p.y);
  const gy = F.gy(p.x, p.y);
  const gm = Math.hypot(gx, gy);
  const th = (p.theta * Math.PI) / 180;
  const ux = Math.cos(th);
  const uy = Math.sin(th);
  const Du = gx * ux + gy * uy;
  const phi = (((Math.atan2(gy, gx) * 180) / Math.PI) + 360) % 360;

  return (
    <SimFrame
      title={`Gradient of f = ${F.tex}`}
      model="exact"
      height={360}
      assumptions={[
        "∇f = (∂f/∂x, ∂f/∂y) is computed analytically.",
        "The directional derivative is D_u f = ∇f · u for a unit vector u = (cos θ, sin θ).",
        "Steepest-ascent and descent paths are integrated numerically in small steps along ±∇f/|∇f|.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "∇f at the point", value: `(${f3(gx, 3)}, ${f3(gy, 3)})`, accent: true },
        { label: "|∇f|, the steepest slope", value: f3(gm, 3) },
        { label: "Direction of ∇f", value: gm < 1e-9 ? "none (flat)" : `${phi.toFixed(0)}°` },
        { label: "Slope along u: ∇f · u", value: f3(Du, 3) },
      ]}
      onPointer={(px, py, w, h, kind) => {
        if (kind === "up") return;
        const size = Math.min(w * 0.55, h) - 24;
        const x = -R + ((px - 12) / size) * 2 * R;
        const y = R - ((py - 12) / size) * 2 * R;
        if (x < -R || x > R || y < -R || y > R) return;
        set("x", Math.round(Math.max(-1.8, Math.min(1.8, x)) * 20) / 20);
        set("y", Math.round(Math.max(-1.8, Math.min(1.8, y)) * 20) / 20);
      }}
      draw={(ctx, w, h) => {
        const size = Math.min(w * 0.55, h) - 24;
        const ox = 12;
        const oy = 12;
        if (!cache.current || cache.current.fn !== p.fn) cache.current = { fn: p.fn, img: renderField(field) };
        ctx.drawImage(cache.current.img, ox, oy, size, size);
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(ox, oy, size, size);
        const PX = (x: number) => ox + ((x + R) / (2 * R)) * size;
        const PY = (y: number) => oy + ((R - y) / (2 * R)) * size;

        if (p.field) {
          let max = 0;
          const pts: [number, number, number, number][] = [];
          for (let i = 0; i < 13; i++)
            for (let j = 0; j < 13; j++) {
              const x = -R + ((i + 0.5) * 2 * R) / 13;
              const y = -R + ((j + 0.5) * 2 * R) / 13;
              const a = F.gx(x, y);
              const b = F.gy(x, y);
              max = Math.max(max, Math.hypot(a, b));
              pts.push([x, y, a, b]);
            }
          const cell = size / 13;
          for (const [x, y, a, b] of pts) {
            const m = Math.hypot(a, b);
            if (m < 1e-6) continue;
            const L = 0.42 * cell * Math.sqrt(m / (max || 1));
            arrow(ctx, PX(x), PY(y), PX(x) + (a / m) * L, PY(y) - (b / m) * L, "rgba(242,241,238,.45)", 3);
          }
        }
        if (p.path) {
          for (const [sign, col] of [[1, INK.accent], [-1, INK.cool]] as const) {
            const pts = trace(F, p.x, p.y, sign);
            ctx.strokeStyle = col;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            pts.forEach(([x, y], k) => (k ? ctx.lineTo(PX(x), PY(y)) : ctx.moveTo(PX(x), PY(y))));
            ctx.stroke();
          }
          ctx.lineWidth = 1;
        }
        // ∇f and u at the point
        const cx = PX(p.x);
        const cy = PY(p.y);
        if (gm > 1e-9) {
          const L = 46;
          arrow(ctx, cx, cy, cx + (gx / gm) * L, cy - (gy / gm) * L, INK.fg, 6);
          label(ctx, "∇f", cx + (gx / gm) * (L + 8), cy - (gy / gm) * (L + 8), INK.fg);
        }
        arrow(ctx, cx, cy, cx + ux * 34, cy - uy * 34, INK.good, 5);
        label(ctx, "u", cx + ux * 42, cy - uy * 42, INK.good);
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#000";
        ctx.fill();
        ctx.strokeStyle = INK.fg;
        ctx.stroke();

        // Directional derivative vs angle
        const rx = ox + size + 16;
        const rw = w - rx;
        if (rw < 140) return;
        const top = Math.max(1, gm) * 1.15;
        const s = axes(rw, h - 10, 0, 360, -top, top, { l: 40, r: 12, t: 30, b: 30 });
        ctx.save();
        ctx.translate(rx, 0);
        label(ctx, "SLOPE ALONG u AS u TURNS", s.left, 14, INK.fg3);
        drawGrid(ctx, s, { xLabel: "θ (deg)", yLabel: "∇f·u" });
        plotFn(ctx, s, (t) => gx * Math.cos((t * Math.PI) / 180) + gy * Math.sin((t * Math.PI) / 180), INK.good, 1.6);
        if (gm > 1e-9) {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = INK.fg2;
          ctx.beginPath();
          ctx.moveTo(s.X(phi), s.top);
          ctx.lineTo(s.X(phi), s.top + s.height);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "max = |∇f|, along ∇f", Math.min(s.X(phi) + 4, s.left + s.width - 130), s.Y(gm) - 8, INK.fg2);
        }
        ctx.beginPath();
        ctx.arc(s.X(p.theta), s.Y(Du), 4, 0, Math.PI * 2);
        ctx.fillStyle = INK.good;
        ctx.fill();
        ctx.restore();
        if (p.path) {
          label(ctx, "— ascent  — descent", ox + 6, oy + size - 8, INK.fg2);
        }
      }}
    />
  );
}
