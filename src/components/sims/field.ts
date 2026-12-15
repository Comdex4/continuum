import { diverge } from "./SimFrame";

/** Heat map + marching-squares contours, rendered once per function to an offscreen canvas. */
export function renderField({ n, vals, lo, hi }: { n: number; vals: Float32Array; lo: number; hi: number }): HTMLCanvasElement {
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

/** Sample f on an n×n grid over [x0, x1] × [y0, y1], row 0 at the top (y1). */
export function sampleField(f: (x: number, y: number) => number, x0: number, x1: number, y0: number, y1: number, n = 120) {
  const vals = new Float32Array(n * n);
  let lo = Infinity;
  let hi = -Infinity;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const v = f(x0 + ((x1 - x0) * i) / (n - 1), y1 - ((y1 - y0) * j) / (n - 1));
      vals[j * n + i] = v;
      if (Number.isFinite(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
  return { n, vals, lo, hi };
}
