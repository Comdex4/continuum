"use client";

import { SimFrame, useParams, axes, drawGrid, label, arrow, INK, f3, type SimProps, type ParamSpec, type Axes } from "./SimFrame";

/**
 * A 2×2 matrix three ways: as a transformation of the plane (grid, unit square,
 * determinant), as a search for eigenvectors (v and Av turn until parallel),
 * and as a pair of lines whose intersection solves Ax = b.
 */

const SPECS: ParamSpec[] = [
  { key: "mode", label: "View", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Transform" }, { value: 1, label: "Eigenvectors" }, { value: 2, label: "Solve Ax = b" }] },
  { key: "a", label: "a (row 1, col 1)", min: -3, max: 3, step: 0.25, format: (v) => v.toFixed(2) },
  { key: "b", label: "b (row 1, col 2)", min: -3, max: 3, step: 0.25, format: (v) => v.toFixed(2) },
  { key: "c", label: "c (row 2, col 1)", min: -3, max: 3, step: 0.25, format: (v) => v.toFixed(2) },
  { key: "d", label: "d (row 2, col 2)", min: -3, max: 3, step: 0.25, format: (v) => v.toFixed(2) },
  { key: "angle", label: "Test vector v (eigen view)", min: 0, max: 180, step: 1, format: (v) => `${v}°` },
  { key: "e", label: "b₁ (solve view)", min: -4, max: 4, step: 0.5, format: (v) => v.toFixed(1) },
  { key: "f", label: "b₂ (solve view)", min: -4, max: 4, step: 0.5, format: (v) => v.toFixed(1) },
];

export function eig2(a: number, b: number, c: number, d: number) {
  const tr = a + d;
  const det = a * d - b * c;
  const disc = tr * tr - 4 * det;
  if (disc < 0) return { real: false as const, re: tr / 2, im: Math.sqrt(-disc) / 2, tr, det };
  const s = Math.sqrt(disc);
  const l1 = (tr + s) / 2;
  const l2 = (tr - s) / 2;
  const vec = (l: number): [number, number] => {
    // (A − λI)v = 0
    if (Math.abs(b) > 1e-9) return norm([b, l - a]);
    if (Math.abs(c) > 1e-9) return norm([l - d, c]);
    return Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1];
  };
  return { real: true as const, l1, l2, v1: vec(l1), v2: vec(l2), tr, det };
}

const norm = (v: [number, number]): [number, number] => {
  const m = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / m, v[1] / m];
};

function line(ctx: CanvasRenderingContext2D, ax: Axes, p: number, q: number, r: number, color: string) {
  // p x + q y = r, clipped to the view
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (Math.abs(q) > 1e-9) {
    ctx.moveTo(ax.X(ax.x0), ax.Y((r - p * ax.x0) / q));
    ctx.lineTo(ax.X(ax.x1), ax.Y((r - p * ax.x1) / q));
  } else if (Math.abs(p) > 1e-9) {
    ctx.moveTo(ax.X(r / p), ax.Y(ax.y0));
    ctx.lineTo(ax.X(r / p), ax.Y(ax.y1));
  }
  ctx.stroke();
  ctx.lineWidth = 1;
}

export default function MatrixSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mode: 0, a: 2, b: 1, c: 0, d: 1, angle: 30, e: 3, f: 1 });
  const { a, b, c, d } = p;
  const det = a * d - b * c;
  const E = eig2(a, b, c, d);
  const th = (p.angle * Math.PI) / 180;
  const v: [number, number] = [Math.cos(th), Math.sin(th)];
  const Av: [number, number] = [a * v[0] + b * v[1], c * v[0] + d * v[1]];
  const cross = v[0] * Av[1] - v[1] * Av[0];
  const parallel = Math.hypot(Av[0], Av[1]) > 1e-9 && Math.abs(cross) / Math.hypot(Av[0], Av[1]) < 0.03;
  const sol = Math.abs(det) > 1e-9 ? [(p.e * d - b * p.f) / det, (a * p.f - c * p.e) / det] : null;

  const readouts =
    p.mode === 0
      ? [
          { label: "det A = ad − bc", value: f3(det, 3), accent: true },
          { label: "Area scale factor", value: `${f3(Math.abs(det), 3)}×${det < 0 ? " (flipped)" : ""}` },
          { label: "A·i (first column)", value: `(${f3(a, 2)}, ${f3(c, 2)})` },
          { label: "A·j (second column)", value: `(${f3(b, 2)}, ${f3(d, 2)})` },
        ]
      : p.mode === 1
        ? [
            { label: "Eigenvalues", value: E.real ? `${f3(E.l1, 3)}, ${f3(E.l2, 3)}` : `${f3(E.re, 3)} ± ${f3(E.im, 3)}i`, accent: true },
            { label: "Eigenvectors", value: E.real ? `(${f3(E.v1[0], 2)}, ${f3(E.v1[1], 2)}), (${f3(E.v2[0], 2)}, ${f3(E.v2[1], 2)})` : "none real: A rotates" },
            { label: "v and Av", value: parallel ? `parallel: λ ≈ ${f3((Av[0] * v[0] + Av[1] * v[1]), 3)}` : "not parallel" },
            { label: "trace, det", value: `${f3(E.tr, 2)}, ${f3(E.det, 2)}` },
          ]
        : [
            { label: "Solution (x, y)", value: sol ? `(${f3(sol[0], 3)}, ${f3(sol[1], 3)})` : "no unique solution", accent: true },
            { label: "det A", value: f3(det, 3) },
            { label: "Lines are", value: sol ? "crossing once" : Math.abs(a * p.f - c * p.e) < 1e-9 && Math.abs(b * p.f - d * p.e) < 1e-9 ? "the same line: infinitely many" : "parallel: no solution" },
            { label: "System", value: `${f3(a, 2)}x + ${f3(b, 2)}y = ${f3(p.e, 1)}; ${f3(c, 2)}x + ${f3(d, 2)}y = ${f3(p.f, 1)}` },
          ];

  return (
    <SimFrame
      title={p.mode === 0 ? "A matrix as a transformation" : p.mode === 1 ? "Hunting for eigenvectors" : "Ax = b as intersecting lines"}
      model="exact"
      assumptions={["A = [[a, b], [c, d]] acts on column vectors: A(x, y) = (ax + by, cx + dy).", "Eigenvalues solve λ² − (trace)λ + det = 0.", "A unique solution of Ax = b exists exactly when det A ≠ 0."]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      draw={(ctx, w, h) => {
        const side = Math.min(w, h);
        const ax = axes(side, side, -4, 4, -4, 4, { l: 30, r: 10, t: 10, b: 24 });
        ctx.save();
        ctx.translate((w - side) / 2, 0);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        const T = (x: number, y: number): [number, number] => [a * x + b * y, c * x + d * y];
        if (p.mode === 0) {
          // Transformed grid
          ctx.strokeStyle = "rgba(157,182,212,.35)";
          for (let k = -6; k <= 6; k++) {
            ctx.beginPath();
            let s = T(k, -6);
            ctx.moveTo(ax.X(s[0]), ax.Y(s[1]));
            s = T(k, 6);
            ctx.lineTo(ax.X(s[0]), ax.Y(s[1]));
            s = T(-6, k);
            ctx.moveTo(ax.X(s[0]), ax.Y(s[1]));
            s = T(6, k);
            ctx.lineTo(ax.X(s[0]), ax.Y(s[1]));
            ctx.stroke();
          }
          // Unit square and its image
          ctx.strokeStyle = INK.fg3;
          ctx.strokeRect(ax.X(0), ax.Y(1), ax.X(1) - ax.X(0), ax.Y(0) - ax.Y(1));
          const q = [T(0, 0), T(1, 0), T(1, 1), T(0, 1)];
          ctx.beginPath();
          q.forEach(([x, y], i) => (i ? ctx.lineTo(ax.X(x), ax.Y(y)) : ctx.moveTo(ax.X(x), ax.Y(y))));
          ctx.closePath();
          ctx.fillStyle = det >= 0 ? "rgba(232,180,126,.25)" : "rgba(220,143,128,.3)";
          ctx.fill();
          arrow(ctx, ax.X(0), ax.Y(0), ax.X(a), ax.Y(c), INK.accent, 6);
          arrow(ctx, ax.X(0), ax.Y(0), ax.X(b), ax.Y(d), INK.good, 6);
          label(ctx, "A·i", ax.X(a) + 5, ax.Y(c) - 5, INK.accent);
          label(ctx, "A·j", ax.X(b) + 5, ax.Y(d) - 5, INK.good);
          label(ctx, `area ${f3(Math.abs(det), 2)}`, ax.X((a + b) / 2) + 6, ax.Y((c + d) / 2) + 4, INK.fg);
        } else if (p.mode === 1) {
          if (E.real) {
            ctx.setLineDash([4, 4]);
            for (const [ev, col] of [[E.v1, INK.accent], [E.v2, INK.good]] as const) {
              ctx.strokeStyle = col;
              ctx.beginPath();
              ctx.moveTo(ax.X(-6 * ev[0]), ax.Y(-6 * ev[1]));
              ctx.lineTo(ax.X(6 * ev[0]), ax.Y(6 * ev[1]));
              ctx.stroke();
            }
            ctx.setLineDash([]);
          }
          // Unit circle and its image ellipse
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.arc(ax.X(0), ax.Y(0), ax.X(1) - ax.X(0), 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "rgba(157,182,212,.5)";
          ctx.beginPath();
          for (let k = 0; k <= 100; k++) {
            const t = (k / 100) * Math.PI * 2;
            const [x, y] = T(Math.cos(t), Math.sin(t));
            if (k) ctx.lineTo(ax.X(x), ax.Y(y));
            else ctx.moveTo(ax.X(x), ax.Y(y));
          }
          ctx.stroke();
          arrow(ctx, ax.X(0), ax.Y(0), ax.X(v[0]), ax.Y(v[1]), INK.fg, 6);
          arrow(ctx, ax.X(0), ax.Y(0), ax.X(Av[0]), ax.Y(Av[1]), parallel ? INK.good : INK.cool, 6);
          label(ctx, "v", ax.X(v[0]) + 5, ax.Y(v[1]) - 5, INK.fg);
          label(ctx, parallel ? "Av = λv" : "Av", ax.X(Av[0]) + 5, ax.Y(Av[1]) - 5, parallel ? INK.good : INK.cool);
          label(ctx, "-- eigenvector directions", ax.left + 6, ax.top + 12, INK.fg2);
        } else {
          line(ctx, ax, a, b, p.e, INK.accent);
          line(ctx, ax, c, d, p.f, INK.cool);
          if (sol && Math.abs(sol[0]) < 5 && Math.abs(sol[1]) < 5) {
            ctx.beginPath();
            ctx.arc(ax.X(sol[0]), ax.Y(sol[1]), 5, 0, Math.PI * 2);
            ctx.fillStyle = INK.fg;
            ctx.fill();
            label(ctx, `(${f3(sol[0], 2)}, ${f3(sol[1], 2)})`, ax.X(sol[0]) + 8, ax.Y(sol[1]) - 8, INK.fg);
          }
          label(ctx, "— row 1", ax.left + 6, ax.top + 12, INK.accent);
          label(ctx, "— row 2", ax.left + 6, ax.top + 26, INK.cool);
        }
        ctx.restore();
      }}
    />
  );
}
