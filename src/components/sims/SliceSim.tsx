"use client";

import { useMemo, useRef } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, f3, diverge, type SimProps, type ParamSpec } from "./SimFrame";

const FNS = [
  { name: "Bowl", tex: "x² + y²", f: (x: number, y: number) => x * x + y * y, fx: (x: number) => 2 * x, fy: (_: number, y: number) => 2 * y },
  { name: "Saddle", tex: "x² − y²", f: (x: number, y: number) => x * x - y * y, fx: (x: number) => 2 * x, fy: (_: number, y: number) => -2 * y },
  {
    name: "Waves",
    tex: "sin(2x)·cos(y)",
    f: (x: number, y: number) => Math.sin(2 * x) * Math.cos(y),
    fx: (x: number, y: number) => 2 * Math.cos(2 * x) * Math.cos(y),
    fy: (x: number, y: number) => -Math.sin(2 * x) * Math.sin(y),
  },
  {
    // A high-pressure region and a low: what a weather map or a flow's pressure field looks like.
    name: "Pressure field",
    tex: "e^{−r₁²} − e^{−r₂²}",
    f: (x: number, y: number) => Math.exp(-((x + 0.7) ** 2 + (y - 0.3) ** 2) * 2) - Math.exp(-((x - 0.8) ** 2 + (y + 0.4) ** 2) * 2),
    fx: (x: number, y: number) => -4 * (x + 0.7) * Math.exp(-((x + 0.7) ** 2 + (y - 0.3) ** 2) * 2) + 4 * (x - 0.8) * Math.exp(-((x - 0.8) ** 2 + (y + 0.4) ** 2) * 2),
    fy: (x: number, y: number) => -4 * (y - 0.3) * Math.exp(-((x + 0.7) ** 2 + (y - 0.3) ** 2) * 2) + 4 * (y + 0.4) * Math.exp(-((x - 0.8) ** 2 + (y + 0.4) ** 2) * 2),
  },
];

const SPECS: ParamSpec[] = [
  { key: "fn", label: "Function", min: 0, max: 3, step: 1, options: FNS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "x", label: "x", min: -1.8, max: 1.8, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "y", label: "y", min: -1.8, max: 1.8, step: 0.01, format: (v) => v.toFixed(2) },
];

const R = 2;

export default function SliceSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fn: 0, x: 0.6, y: -0.4 });
  const F = FNS[p.fn] ?? FNS[0];
  // Precompute the contour image for the current function.
  const field = useMemo(() => {
    const n = 120;
    const vals = new Float32Array(n * n);
    let lo = Infinity;
    let hi = -Infinity;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = F.f(-R + (2 * R * i) / (n - 1), R - (2 * R * j) / (n - 1));
        vals[j * n + i] = v;
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    return { n, vals, lo, hi };
  }, [F]);

  const cache = useRef<{ fn: number; img: HTMLCanvasElement } | null>(null);
  const fx = F.fx(p.x, p.y);
  const fy = F.fy(p.x, p.y);

  return (
    <SimFrame
      title={`Partial derivatives of f = ${F.tex}`}
      model="exact"
      height={360}
      assumptions={["f is smooth, so both partial derivatives exist everywhere.", "Partials are computed analytically; slices are exact cuts of the surface.", "Contours are lines of constant f, drawn at equal spacing."]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "f(x, y)", value: f3(F.f(p.x, p.y)) },
        { label: "∂f/∂x", value: f3(fx), accent: true },
        { label: "∂f/∂y", value: f3(fy), accent: true },
        { label: "|∇f|", value: f3(Math.hypot(fx, fy)) },
      ]}
      onPointer={(px, py, w, h, kind) => {
        if (kind === "up") return;
        const size = Math.min(w * 0.5, h) - 24;
        const x = -R + ((px - 12) / size) * 2 * R;
        const y = R - ((py - 12) / size) * 2 * R;
        if (x < -R || x > R || y < -R || y > R) return;
        set("x", +Math.max(-1.8, Math.min(1.8, x)).toFixed(2));
        set("y", +Math.max(-1.8, Math.min(1.8, y)).toFixed(2));
      }}
      draw={(ctx, w, h) => {
        const size = Math.min(w * 0.5, h) - 24;
        const ox = 12;
        const oy = 12;
        const { lo, hi } = field;
        if (!cache.current || cache.current.fn !== p.fn) cache.current = { fn: p.fn, img: renderField(field) };
        ctx.drawImage(cache.current.img, ox, oy, size, size);
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(ox, oy, size, size);
        const PX = (x: number) => ox + ((x + R) / (2 * R)) * size;
        const PY = (y: number) => oy + ((R - y) / (2 * R)) * size;
        // Slice lines
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(ox, PY(p.y));
        ctx.lineTo(ox + size, PY(p.y));
        ctx.stroke();
        ctx.strokeStyle = INK.cool;
        ctx.beginPath();
        ctx.moveTo(PX(p.x), oy);
        ctx.lineTo(PX(p.x), oy + size);
        ctx.stroke();
        ctx.setLineDash([]);
        // Gradient arrow
        const g = Math.hypot(fx, fy) || 1;
        const len = Math.min(40, 14 * g);
        ctx.strokeStyle = INK.fg;
        ctx.beginPath();
        ctx.moveTo(PX(p.x), PY(p.y));
        ctx.lineTo(PX(p.x) + (fx / g) * len, PY(p.y) - (fy / g) * len);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(PX(p.x), PY(p.y), 4, 0, Math.PI * 2);
        ctx.fillStyle = "#000";
        ctx.fill();
        ctx.strokeStyle = INK.fg;
        ctx.stroke();
        label(ctx, "∇f", PX(p.x) + (fx / g) * len + 4, PY(p.y) - (fy / g) * len - 4, INK.fg2);
        label(ctx, "x →", ox + size - 26, oy + size + 12);

        // Slice plots on the right
        const rx = ox + size + 16;
        const rw = w - rx;
        if (rw < 120) return;
        const half = (h - 8) / 2;
        const yRange = [Math.min(lo, -0.2), Math.max(hi, 0.2)];
        const s1 = axes(rw, half, -R, R, yRange[0], yRange[1], { l: 40, r: 10, t: 14, b: 24 });
        const s2 = axes(rw, half, -R, R, yRange[0], yRange[1], { l: 40, r: 10, t: 14, b: 24 });
        ctx.save();
        ctx.translate(rx, 0);
        drawGrid(ctx, s1, { xLabel: "x", yLabel: `f(x, ${p.y.toFixed(2)})` });
        plotFn(ctx, s1, (x) => F.f(x, p.y), INK.accent, 1.5);
        plotFn(ctx, s1, (x) => F.f(p.x, p.y) + fx * (x - p.x), INK.fg2, 1, [4, 3]);
        ctx.beginPath();
        ctx.arc(s1.X(p.x), s1.Y(F.f(p.x, p.y)), 3, 0, Math.PI * 2);
        ctx.fillStyle = INK.fg;
        ctx.fill();
        label(ctx, `slope ∂f/∂x = ${f3(fx, 2)}`, s1.left + 6, s1.top + s1.height - 6, INK.accent);
        ctx.translate(0, half + 8);
        drawGrid(ctx, s2, { xLabel: "y", yLabel: `f(${p.x.toFixed(2)}, y)` });
        plotFn(ctx, s2, (y) => F.f(p.x, y), INK.cool, 1.5);
        plotFn(ctx, s2, (y) => F.f(p.x, p.y) + fy * (y - p.y), INK.fg2, 1, [4, 3]);
        ctx.beginPath();
        ctx.arc(s2.X(p.y), s2.Y(F.f(p.x, p.y)), 3, 0, Math.PI * 2);
        ctx.fillStyle = INK.fg;
        ctx.fill();
        label(ctx, `slope ∂f/∂y = ${f3(fy, 2)}`, s2.left + 6, s2.top + s2.height - 6, INK.cool);
        ctx.restore();
      }}
    />
  );
}

/** Heat map + marching-squares contours, rendered once per function to an offscreen canvas. */
function renderField({ n, vals, lo, hi }: { n: number; vals: Float32Array; lo: number; hi: number }): HTMLCanvasElement {
  const S = 480;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  const cell = S / n;
  const span = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = diverge(vals[j * n + i] / span, 0.55);
      ctx.fillRect(i * cell, j * cell, cell + 0.6, cell + 0.6);
    }
  ctx.strokeStyle = "rgba(255,255,255,.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let L = 1; L < 12; L++) {
    const level = lo + ((hi - lo) * L) / 12;
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const a = vals[j * n + i] - level, b = vals[j * n + i + 1] - level, cc = vals[(j + 1) * n + i + 1] - level, d = vals[(j + 1) * n + i] - level;
        const pts: [number, number][] = [];
        if (a * b < 0) pts.push([i + a / (a - b), j]);
        if (b * cc < 0) pts.push([i + 1, j + b / (b - cc)]);
        if (cc * d < 0) pts.push([i + 1 - cc / (cc - d), j + 1]);
        if (d * a < 0) pts.push([i, j + 1 - d / (d - a)]);
        if (pts.length >= 2) {
          ctx.moveTo((pts[0][0] + 0.5) * cell, (pts[0][1] + 0.5) * cell);
          ctx.lineTo((pts[1][0] + 0.5) * cell, (pts[1][1] + 0.5) * cell);
        }
      }
  }
  ctx.stroke();
  return c;
}
