"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, f3, sig, diverge, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Double integrals as sums over small cells. The region is covered by an n×n
 * grid; cells whose centres fall inside contribute f(centre)·ΔA. Exact values
 * are tabulated from iterated integrals (polar coordinates for the disk).
 */

const REGIONS = [
  { name: "Rectangle", desc: "0 ≤ x ≤ 2, 0 ≤ y ≤ 1", inside: (x: number, y: number) => x >= 0 && x <= 2 && y >= 0 && y <= 1, box: [0, 2, 0, 1], yLim: () => [0, 1], xLim: () => [0, 2] },
  { name: "Triangle", desc: "0 ≤ y ≤ x ≤ 2", inside: (x: number, y: number) => y >= 0 && y <= x && x <= 2, box: [0, 2, 0, 2], yLim: (x: number) => [0, x], xLim: (y: number) => [y, 2] },
  {
    name: "Disk",
    desc: "x² + y² ≤ 1",
    inside: (x: number, y: number) => x * x + y * y <= 1,
    box: [-1, 1, -1, 1],
    yLim: (x: number) => [-Math.sqrt(Math.max(0, 1 - x * x)), Math.sqrt(Math.max(0, 1 - x * x))],
    xLim: (y: number) => [-Math.sqrt(Math.max(0, 1 - y * y)), Math.sqrt(Math.max(0, 1 - y * y))],
  },
];

const FNS = [
  { name: "1 (area)", f: () => 1 },
  { name: "x + y", f: (x: number, y: number) => x + y },
  { name: "x·y", f: (x: number, y: number) => x * y },
  { name: "x² + y²", f: (x: number, y: number) => x * x + y * y },
];

/** EXACT[region][fn] */
const EXACT = [
  [2, 3, 1, 10 / 3],
  [2, 4, 2, 16 / 3],
  [Math.PI, 0, 0, Math.PI / 2],
];

const SPECS: ParamSpec[] = [
  { key: "region", label: "Region R", min: 0, max: 2, step: 1, options: REGIONS.map((r, i) => ({ value: i, label: r.name })) },
  { key: "fn", label: "Integrand f(x, y)", min: 0, max: 3, step: 1, options: FNS.map((f, i) => ({ value: i, label: f.name })) },
  { key: "n", label: "Cells per side", min: 2, max: 60, step: 1, format: (v) => `${v} × ${v}` },
  { key: "order", label: "Iterated integral", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Cells only" }, { value: 1, label: "dy then dx" }, { value: 2, label: "dx then dy" }] },
  { key: "s", label: "Strip position", min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
];

export function cellSum(region: number, fn: number, n: number) {
  const R = REGIONS[region];
  const f = FNS[fn].f;
  const [x0, x1, y0, y1] = R.box;
  const dx = (x1 - x0) / n;
  const dy = (y1 - y0) / n;
  let s = 0;
  let cells = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = x0 + (i + 0.5) * dx;
      const y = y0 + (j + 0.5) * dy;
      if (R.inside(x, y)) {
        s += f(x, y) * dx * dy;
        cells++;
      }
    }
  return { s, cells };
}

export default function DoubleIntegralSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { region: 0, fn: 3, n: 8, order: 0, s: 0.5 });
  const R = REGIONS[p.region] ?? REGIONS[0];
  const F = FNS[p.fn] ?? FNS[0];
  const exact = EXACT[p.region][p.fn];
  const { s, cells } = cellSum(p.region, p.fn, p.n);
  const [bx0, bx1, by0, by1] = R.box;
  const sx = bx0 + p.s * (bx1 - bx0);
  const sy = by0 + p.s * (by1 - by0);

  // Inner integral along the highlighted strip (exact enough: 400-point midpoint).
  const inner = (() => {
    if (p.order === 1) {
      const [a, b] = R.yLim(sx);
      let t = 0;
      for (let k = 0; k < 400; k++) t += F.f(sx, a + ((k + 0.5) * (b - a)) / 400);
      return { text: `∫ f(${sx.toFixed(2)}, y) dy`, v: (t * (b - a)) / 400, lim: `y from ${f3(a, 2)} to ${f3(b, 2)}` };
    }
    if (p.order === 2) {
      const [a, b] = R.xLim(sy);
      let t = 0;
      for (let k = 0; k < 400; k++) t += F.f(a + ((k + 0.5) * (b - a)) / 400, sy);
      return { text: `∫ f(x, ${sy.toFixed(2)}) dx`, v: (t * (b - a)) / 400, lim: `x from ${f3(a, 2)} to ${f3(b, 2)}` };
    }
    return null;
  })();

  return (
    <SimFrame
      title={`∬ ${F.name} over the ${R.name.toLowerCase()} ${R.desc}`}
      model="exact"
      assumptions={[
        "The sum uses the midpoint of each grid cell; cells whose centres lie outside R are dropped, so curved boundaries add error.",
        "Exact values come from iterated integrals (polar coordinates for the disk).",
        "Inner integrals along a strip are evaluated with a fine 400-point rule.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `Cell sum, ${cells} cells`, value: f3(s, 5), accent: true },
        { label: "Exact ∬ f dA", value: f3(exact, 5) },
        { label: "Error", value: sig(s - exact, 3) },
        inner ? { label: `${inner.text}, ${inner.lim}`, value: f3(inner.v, 4) } : { label: "ΔA per cell", value: f3(((bx1 - bx0) * (by1 - by0)) / (p.n * p.n), 5) },
      ]}
      draw={(ctx, w, h) => {
        const span = 2.6;
        const side = Math.min(w, h);
        const ax = axes(side, side, bx0 - 0.3, bx0 - 0.3 + span, by0 - 0.3, by0 - 0.3 + span);
        ctx.save();
        ctx.translate((w - side) / 2, 0);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });
        const dx = (bx1 - bx0) / p.n;
        const dy = (by1 - by0) / p.n;
        let maxAbs = 0;
        for (let i = 0; i < p.n; i++)
          for (let j = 0; j < p.n; j++) {
            const x = bx0 + (i + 0.5) * dx;
            const y = by0 + (j + 0.5) * dy;
            if (R.inside(x, y)) maxAbs = Math.max(maxAbs, Math.abs(F.f(x, y)));
          }
        for (let i = 0; i < p.n; i++)
          for (let j = 0; j < p.n; j++) {
            const x = bx0 + (i + 0.5) * dx;
            const y = by0 + (j + 0.5) * dy;
            if (!R.inside(x, y)) continue;
            const v = F.f(x, y) / (maxAbs || 1);
            ctx.fillStyle = diverge(p.fn === 0 ? 0.55 : v, 0.85);
            ctx.fillRect(ax.X(x - dx / 2), ax.Y(y + dy / 2), ax.X(x + dx / 2) - ax.X(x - dx / 2), ax.Y(y - dy / 2) - ax.Y(y + dy / 2));
            if (p.n <= 30) {
              ctx.strokeStyle = "rgba(0,0,0,.6)";
              ctx.strokeRect(ax.X(x - dx / 2), ax.Y(y + dy / 2), ax.X(x + dx / 2) - ax.X(x - dx / 2), ax.Y(y - dy / 2) - ax.Y(y + dy / 2));
            }
          }
        // Region boundary
        ctx.strokeStyle = INK.fg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (p.region === 2) ctx.arc(ax.X(0), ax.Y(0), ax.X(1) - ax.X(0), 0, Math.PI * 2);
        else if (p.region === 1) {
          ctx.moveTo(ax.X(0), ax.Y(0));
          ctx.lineTo(ax.X(2), ax.Y(0));
          ctx.lineTo(ax.X(2), ax.Y(2));
          ctx.closePath();
        } else ctx.rect(ax.X(0), ax.Y(1), ax.X(2) - ax.X(0), ax.Y(0) - ax.Y(1));
        ctx.stroke();
        ctx.lineWidth = 1;
        // Strip for the iterated integral
        if (p.order === 1) {
          const [a, b] = R.yLim(sx);
          ctx.fillStyle = "rgba(163,203,176,.35)";
          ctx.fillRect(ax.X(sx - 0.03), ax.Y(b), ax.X(sx + 0.03) - ax.X(sx - 0.03), ax.Y(a) - ax.Y(b));
          label(ctx, "inner ∫ dy along this strip", Math.min(ax.X(sx) + 8, side - 170), ax.Y(b) - 6, INK.good);
        } else if (p.order === 2) {
          const [a, b] = R.xLim(sy);
          ctx.fillStyle = "rgba(163,203,176,.35)";
          ctx.fillRect(ax.X(a), ax.Y(sy + 0.03), ax.X(b) - ax.X(a), ax.Y(sy - 0.03) - ax.Y(sy + 0.03));
          label(ctx, "inner ∫ dx along this strip", ax.X(a) + 4, ax.Y(sy) - 8, INK.good);
        }
        ctx.restore();
        label(ctx, "cell colour: f at its centre", 12, h - 10, INK.fg3);
      }}
    />
  );
}
