"use client";

import { SimFrame, useParams, label, arrow, axes, drawGrid, plotFn, diverge, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Elastic buckling of a flat rectangular plate (length a along the load, width b, thickness t) under uniform
 * in-plane compression: σ_cr = kπ²E/[12(1 − ν²)]·(t/b)². All edges simply supported: k = (mb/a + a/mb)²,
 * minimised over m. Unloaded edges clamped: long-plate value k = 6.97. One unloaded edge free, the other simply
 * supported: k ≈ 0.425 + (b/a)². Postbuckling by von Kármán's effective width b_e = b√(σ_cr/σ).
 */

const MATERIALS = [
  { name: "Aluminium 2024-T3", E: 73, nu: 0.33, sy: 345 },
  { name: "Aluminium 7075-T6", E: 72, nu: 0.33, sy: 503 },
  { name: "Titanium Ti-6Al-4V", E: 114, nu: 0.34, sy: 880 },
];

const EDGES = ["All four edges simply supported", "Unloaded edges clamped (long plate)", "One unloaded edge free, other simply supported"];

const SPECS: ParamSpec[] = [
  { key: "ar", label: "Aspect ratio a/b", min: 0.3, max: 5, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "bt", label: "Slenderness b/t", min: 20, max: 200, step: 1, format: (v) => `${v}` },
  { key: "edge", label: "Unloaded edges", min: 0, max: 2, step: 1, options: EDGES.map((e, i) => ({ value: i, label: e })) },
  { key: "mat", label: "Material", min: 0, max: 2, step: 1, options: MATERIALS.map((m, i) => ({ value: i, label: `${m.name} (E = ${m.E} GPa, σy ≈ ${m.sy} MPa)` })) },
  { key: "sigma", label: "Applied edge stress σ", min: 5, max: 600, step: 5, unit: "MPa", format: (v) => `${v} MPa` },
];

const kSS = (r: number, m: number) => (m / r + r / m) ** 2;

/** Buckling coefficient and number of half-waves for aspect ratio r = a/b and edge case. */
export function plateK(r: number, edge: number) {
  if (edge === 1) return { k: 6.97, m: Math.max(1, Math.round(r / 0.66)), lowerBound: r < 1 };
  if (edge === 2) return { k: 0.425 + 1 / (r * r), m: 1, lowerBound: false };
  let best = Infinity;
  let mBest = 1;
  for (let m = 1; m <= 40; m++) {
    const k = kSS(r, m);
    if (k < best) {
      best = k;
      mBest = m;
    }
  }
  return { k: best, m: mBest, lowerBound: false };
}

export default function PlateBucklingSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { ar: 3.3, bt: 94, edge: 0, mat: 0, sigma: 150 });
  const edge = Math.round(p.edge);
  const mat = MATERIALS[p.mat] ?? MATERIALS[0];
  const plate = (Math.PI ** 2 * mat.E * 1000) / (12 * (1 - mat.nu ** 2));
  const { k, m, lowerBound } = plateK(p.ar, edge);
  const scr = k * plate * (1 / p.bt) ** 2;
  const yieldsFirst = scr >= mat.sy;
  const buckled = p.sigma > scr && !yieldsFirst;
  const beFrac = buckled ? Math.sqrt(scr / p.sigma) : 1;
  const overYield = p.sigma > mat.sy;

  return (
    <SimFrame
      title="Plate buckling: half-waves, the coefficient k and effective width"
      model="exact"
      height={440}
      assumptions={[
        "Flat, initially perfect, thin elastic isotropic plate under uniform compression on its loaded edges (a is the loaded length, b the width between unloaded edges).",
        "σ_cr = kπ²E/[12(1 − ν²)](t/b)². Simple supports: exact k = (mb/a + a/mb)², minimised over the number of half-waves m.",
        "Clamped unloaded edges: the long-plate value k = 6.97 is used; shorter plates (a/b < 1) are stiffer, so it is then a lower bound.",
        "One free edge: the approximation k ≈ 0.425 + (b/a)² with one half-wave.",
        "Elastic only: if σ_cr exceeds the yield stress the plate yields before it buckles and the formula no longer applies.",
        "Postbuckling: von Kármán effective width b_e = b√(σ_cr/σ) for a skin between stiff, straight stringers. Material values are typical, not design allowables.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Buckling coefficient k", value: `${sig(k, 4)}${lowerBound ? " (lower bound: short plate)" : ""}, ${m} half-wave${m > 1 ? "s" : ""}` },
        { label: "Plate buckling stress σ_cr", value: `${sig(scr, 4)} MPa = ${sig((100 * scr) / mat.sy, 3)}% of yield${yieldsFirst ? " (yields first: elastic formula invalid)" : ""}`, accent: true },
        { label: "Plate constant π²E/[12(1 − ν²)]", value: `${sig(plate, 4)} MPa` },
        {
          label: "At the applied stress",
          value: overYield ? "above yield: the edges and stringers yield" : buckled ? `buckled; effective width b_e/b = ${sig(beFrac, 3)} (≈ 1.9 t√(E/σ) = ${sig((1.9 * Math.sqrt((mat.E * 1000) / p.sigma)) / p.bt, 3)} b)` : "flat: the whole width is effective",
        },
      ]}
      draw={(ctx, w, h) => {
        // ── Top: plate with buckle pattern ───────────────────────────
        const topH = h * 0.42;
        const maxW = w - 80;
        const maxH = topH - 30;
        const pw = Math.min(maxW, maxH * p.ar);
        const ph = pw / p.ar;
        const x0 = (w - pw) / 2;
        const y0 = 12 + (maxH - ph) / 2;
        const nx = 80;
        const ny = 24;
        for (let i = 0; i < nx; i++) {
          for (let j = 0; j < ny; j++) {
            const X = (i + 0.5) / nx;
            const Y = (j + 0.5) / ny; // 0 at the bottom edge, 1 at the top
            const across = edge === 2 ? Y : edge === 1 ? Math.sin(Math.PI * Y) ** 2 : Math.sin(Math.PI * Y);
            const v = Math.sin(m * Math.PI * X) * across;
            ctx.fillStyle = diverge(v, 0.85);
            ctx.fillRect(x0 + (i * pw) / nx, y0 + ph - ((j + 1) * ph) / ny, pw / nx + 0.5, ph / ny + 0.5);
          }
        }
        // Edges: simply supported thin, clamped thick, free dashed.
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1;
        ctx.strokeRect(x0, y0, pw, ph);
        ctx.lineWidth = edge === 1 ? 4 : 1.5;
        ctx.strokeStyle = INK.fg;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + ph);
        ctx.lineTo(x0 + pw, y0 + ph);
        ctx.stroke();
        ctx.save();
        if (edge === 2) {
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1;
          ctx.strokeStyle = INK.bad;
        }
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + pw, y0);
        ctx.stroke();
        ctx.restore();
        ctx.lineWidth = 1;
        if (edge === 2) label(ctx, "free edge", x0 + pw / 2, y0 - 4, INK.bad, "center");
        for (let s = 0; s < 5; s++) {
          const yy = y0 + ((s + 0.5) / 5) * ph;
          arrow(ctx, x0 - 30, yy, x0 - 4, yy, INK.fg2, 5);
          arrow(ctx, x0 + pw + 30, yy, x0 + pw + 4, yy, INK.fg2, 5);
        }
        label(ctx, `a/b = ${p.ar.toFixed(2)}, ${m} half-wave${m > 1 ? "s" : ""}`, x0, y0 + ph + 14, INK.fg2);

        // ── Bottom: k against a/b ────────────────────────────────────
        ctx.save();
        ctx.translate(0, topH);
        const a = axes(w, h - topH, 0, 5, 0, 10, { l: 44, r: 16, t: 14, b: 30 });
        drawGrid(ctx, a, { xLabel: "a/b", yLabel: "k" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(a.left, a.top, a.width, a.height);
        ctx.clip();
        if (edge === 0) {
          for (let mm = 1; mm <= 6; mm++) plotFn(ctx, a, (r) => kSS(Math.max(r, 0.05), mm), mm === m ? INK.accent : INK.fg3, mm === m ? 1.8 : 1);
        } else if (edge === 1) {
          plotFn(ctx, a, (r) => (r >= 1 ? 6.97 : NaN), INK.accent, 1.8);
          plotFn(ctx, a, (r) => (r < 1 ? 6.97 : NaN), INK.fg3, 1, [4, 4]);
        } else {
          plotFn(ctx, a, (r) => 0.425 + 1 / Math.max(r, 0.05) ** 2, INK.accent, 1.8);
        }
        plotFn(ctx, a, () => 4, INK.line2, 1, [2, 4]);
        ctx.restore();
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(a.X(p.ar), a.Y(Math.min(k, 10)), 4, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, `k = ${sig(k, 3)}`, a.X(p.ar) + 8, a.Y(Math.min(k, 10)) - 6, INK.fg);
        ctx.restore();
      }}
    />
  );
}
