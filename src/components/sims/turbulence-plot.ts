import { axes, INK, type Axes } from "./SimFrame";

/**
 * Log–log (or log–linear) axes for the Turbulent Flows instruments. The Axes
 * returned work in log₁₀ units on the log directions: pass Math.log10(value).
 */
export function logAxes(w: number, h: number, lx0: number, lx1: number, y0: number, y1: number, pad = { l: 52, r: 16, t: 16, b: 30 }): Axes {
  return axes(w, h, lx0, lx1, y0, y1, pad);
}

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export const pow10Label = (n: number) => `10${String(n).split("").map((c) => SUP[c] ?? c).join("")}`;

/** Grid with decade lines on log axes (and nice steps on a linear y axis when yLog is false). */
export function drawLogGrid(ctx: CanvasRenderingContext2D, a: Axes, opts: { xLabel?: string; yLabel?: string; yLog?: boolean; xLog?: boolean } = {}) {
  const xLog = opts.xLog ?? true;
  const yLog = opts.yLog ?? true;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.font = INK.mono;
  ctx.fillStyle = INK.fg3;
  ctx.strokeStyle = INK.line;
  const xs: { v: number; text: string }[] = [];
  const ys: { v: number; text: string }[] = [];
  if (xLog) {
    const span = a.x1 - a.x0;
    const every = span > 12 ? 2 : 1;
    for (let d = Math.ceil(a.x0); d <= Math.floor(a.x1); d++) if (d % every === 0) xs.push({ v: d, text: pow10Label(d) });
  } else {
    const st = niceStep(a.x1 - a.x0);
    for (let v = Math.ceil(a.x0 / st) * st; v <= a.x1 + 1e-9; v += st) xs.push({ v, text: `${+v.toFixed(3)}` });
  }
  if (yLog) {
    const span = a.y1 - a.y0;
    const every = span > 12 ? 3 : span > 7 ? 2 : 1;
    for (let d = Math.ceil(a.y0); d <= Math.floor(a.y1); d++) if (d % every === 0) ys.push({ v: d, text: pow10Label(d) });
  } else {
    const st = niceStep(a.y1 - a.y0);
    for (let v = Math.ceil(a.y0 / st) * st; v <= a.y1 + 1e-9; v += st) ys.push({ v, text: `${+v.toFixed(3)}` });
  }
  ctx.beginPath();
  for (const t of xs) {
    ctx.moveTo(Math.round(a.X(t.v)) + 0.5, a.top);
    ctx.lineTo(Math.round(a.X(t.v)) + 0.5, a.top + a.height);
  }
  for (const t of ys) {
    ctx.moveTo(a.left, Math.round(a.Y(t.v)) + 0.5);
    ctx.lineTo(a.left + a.width, Math.round(a.Y(t.v)) + 0.5);
  }
  ctx.stroke();
  ctx.strokeStyle = INK.line2;
  ctx.strokeRect(a.left + 0.5, a.top + 0.5, a.width, a.height);
  ctx.textAlign = "center";
  for (const t of xs) ctx.fillText(t.text, a.X(t.v), a.top + a.height + 14);
  ctx.textAlign = "right";
  for (const t of ys) ctx.fillText(t.text, a.left - 6, a.Y(t.v) + 3);
  if (opts.xLabel) {
    ctx.textAlign = "right";
    ctx.fillText(opts.xLabel, a.left + a.width, a.top + a.height + 26);
  }
  if (opts.yLabel) {
    ctx.textAlign = "left";
    ctx.fillText(opts.yLabel, a.left + 4, a.top + 11);
  }
  ctx.restore();
}

function niceStep(range: number, target = 5) {
  const raw = range / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag;
}

/** Stroke a curve given as points in axis units, skipping non-finite values and clipping to the plot box. */
export function strokePath(ctx: CanvasRenderingContext2D, a: Axes, pts: [number, number][], color: string, width = 1.5, dash?: number[]) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(a.left, a.top, a.width, a.height);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  let pen = false;
  for (const [x, y] of pts) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      pen = false;
      continue;
    }
    if (pen) ctx.lineTo(a.X(x), a.Y(y));
    else ctx.moveTo(a.X(x), a.Y(y));
    pen = true;
  }
  ctx.stroke();
  ctx.restore();
}

/** Shade a vertical band between two x values (axis units). */
export function band(ctx: CanvasRenderingContext2D, a: Axes, x0: number, x1: number, fill: string) {
  const l = Math.max(a.left, Math.min(a.X(x0), a.X(x1)));
  const r = Math.min(a.left + a.width, Math.max(a.X(x0), a.X(x1)));
  if (r <= l) return;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.fillRect(l, a.top, r - l, a.height);
  ctx.restore();
}

/** A vertical marker line with a label. */
export function vmark(ctx: CanvasRenderingContext2D, a: Axes, x: number, color: string, text?: string, row = 0, dash: number[] = [4, 3]) {
  const px = a.X(x);
  if (px < a.left - 0.5 || px > a.left + a.width + 0.5) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(px, a.top);
  ctx.lineTo(px, a.top + a.height);
  ctx.stroke();
  if (text) {
    ctx.setLineDash([]);
    ctx.font = INK.mono;
    ctx.fillStyle = color;
    const right = px > a.left + a.width * 0.7;
    ctx.textAlign = right ? "right" : "left";
    ctx.fillText(text, px + (right ? -4 : 4), a.top + 24 + row * 12);
  }
  ctx.restore();
}
