"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { pivCorrelate, pivImagePair, type PivCorrelation } from "./expfluids";

/**
 * One PIV interrogation window: a synthetic particle-image pair with a known
 * displacement, the cross-correlation map, and the peak-to-displacement step
 * (integer peak, then a three-point Gaussian fit in x and y).
 */

const PX_UM = 20; // example optics: one pixel sees 20 μm of the flow
const DT_US = 100; // example pulse separation

const SPECS: ParamSpec[] = [
  { key: "dx", label: "Imposed Δx", min: -12, max: 12, step: 0.1, unit: "px" },
  { key: "dy", label: "Imposed Δy", min: -12, max: 12, step: 0.1, unit: "px" },
  {
    key: "win",
    label: "Interrogation window",
    min: 16,
    max: 64,
    step: 16,
    options: [
      { value: 16, label: "16 px" },
      { value: 32, label: "32 px" },
      { value: 64, label: "64 px" },
    ],
  },
  { key: "ppw", label: "Particles per window", min: 2, max: 40, step: 1 },
  { key: "dp", label: "Particle-image diameter", min: 0.6, max: 5, step: 0.1, unit: "px" },
  { key: "loss", label: "Out-of-plane loss", min: 0, max: 80, step: 5, unit: "%" },
  { key: "shear", label: "Shear: change in Δx across the window", min: 0, max: 8, step: 0.5, unit: "px" },
  { key: "seed", label: "Particle pattern", min: 1, max: 20, step: 1 },
];

type RGB = [number, number, number];

const gray = (v: number): RGB => {
  const g = Math.round(255 * Math.max(0, Math.min(1, v)) ** 0.7);
  return [g, g, g];
};

/** Same colours as the shared amber ramp, as numbers for ImageData. */
const heat = (t: number): RGB => {
  const s = Math.max(0, Math.min(1, t));
  return [Math.round(20 + s * 212), Math.round(22 + s * 158), Math.round(28 + s * 98)];
};

const CACHE = new WeakMap<Float64Array, HTMLCanvasElement>();

/** Paint an n×n array (row j at height j, so y runs upward) into a cached offscreen canvas. */
function toCanvas(data: Float64Array, n: number, color: (v: number) => RGB): HTMLCanvasElement {
  const hit = CACHE.get(data);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = n;
  c.height = n;
  const g = c.getContext("2d");
  if (g) {
    const img = g.createImageData(n, n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const [r, gg, b] = color(data[j * n + i]);
        const o = ((n - 1 - j) * n + i) * 4;
        img.data[o] = r;
        img.data[o + 1] = gg;
        img.data[o + 2] = b;
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }
  CACHE.set(data, c);
  return c;
}

/** Correlation profile through the peak along x (axis 0) or y (axis 1). */
function profile(cor: PivCorrelation, axis: 0 | 1) {
  const N = 2 * cor.S + 1;
  const c0 = axis === 0 ? cor.m : cor.n;
  const at = (k: number) => {
    if (Math.abs(k) > cor.S) return NaN;
    const mm = axis === 0 ? k : cor.m;
    const nn = axis === 0 ? cor.n : k;
    return cor.R[(nn + cor.S) * N + (mm + cor.S)];
  };
  const pts: { k: number; v: number }[] = [];
  for (let k = c0 - 3; k <= c0 + 3; k++) {
    const v = at(k);
    if (Number.isFinite(v)) pts.push({ k, v });
  }
  const fit = axis === 0 ? cor.fx : cor.fy;
  const rm = at(c0 - 1);
  const r0 = at(c0);
  const rp = at(c0 + 1);
  // Curve through the three points: Gaussian (parabola in ln R) or parabola in R.
  let curve: ((t: number) => number) | null = null;
  if (Number.isFinite(rm) && Number.isFinite(rp)) {
    if (fit.method === "gaussian") {
      const [lm, l0, lp] = [Math.log(rm), Math.log(r0), Math.log(rp)];
      const b = (lp - lm) / 2;
      const c = (lp + lm - 2 * l0) / 2;
      curve = (t) => Math.exp(l0 + b * t + c * t * t);
    } else {
      const b = (rp - rm) / 2;
      const c = (rp + rm - 2 * r0) / 2;
      curve = (t) => r0 + b * t + c * t * t;
    }
  }
  return { c0, pts, fit, curve };
}

export default function PivCorrelationSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { dx: 5.3, dy: 1.7, win: 32, ppw: 12, dp: 2.5, loss: 10, shear: 0, seed: 1 });

  const pair = useMemo(
    () => pivImagePair({ W: p.win, ppw: p.ppw, dp: p.dp, dx: p.dx, dy: p.dy, loss: p.loss, shear: p.shear, seed: p.seed }),
    [p.win, p.ppw, p.dp, p.dx, p.dy, p.loss, p.shear, p.seed],
  );
  const cor = useMemo(() => pivCorrelate(pair.a, pair.b, pair.W, Math.min(pair.W / 2 - 1, 24)), [pair]);

  const mx = cor.m + cor.fx.offset;
  const my = cor.n + cor.fy.offset;
  const err = Math.hypot(mx - p.dx, my - p.dy);
  const outlier = err > 1;
  const ratio = cor.second > 0 ? cor.peak / cor.second : Infinity;
  const frac = Math.hypot(p.dx, p.dy) / p.win;
  const method = cor.fx.method === "gaussian" && cor.fy.method === "gaussian" ? "Gaussian fit" : "parabolic fallback";
  const toV = (d: number) => (d * PX_UM) / DT_US; // μm/μs = m/s

  return (
    <SimFrame
      title="PIV: from particle images to a displacement"
      model="numerical"
      height={470}
      assumptions={[
        "Synthetic images, not recorded data: particles at random positions (one pattern per setting of the pattern slider), drawn as pixel-integrated Gaussian spots of the set e⁻² diameter with random brightness, plus camera noise of 2% of a bright particle's peak.",
        "Frame B moves every particle by the imposed displacement plus a linear shear (Δx varies with height across the window). Particles are seeded beyond the window too, so they cross its edges; out-of-plane loss replaces the chosen share of particles with new ones at random positions.",
        "Direct cross-correlation of the mean-subtracted windows at every integer shift up to min(W/2 − 1, 24) px, normalised by the windows' energies. No window offset, deformation or multi-pass refinement, so a small bias toward zero displacement remains.",
        "Sub-pixel position from the three-point Gaussian fit in x and y separately (a parabola if a neighbour is not positive). Velocities use example optics of 20 μm per pixel and Δt = 100 μs.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Displacement ÷ window", value: `${Math.round(frac * 100)} %${frac > 0.25 ? " · beyond the quarter rule" : ""}` },
        { label: "Particle pairs in the window", value: `${pair.pairs} of ${pair.nA} particles in frame A` },
        { label: "Integer peak", value: `(${cor.m}, ${cor.n}) px · height ${cor.peak.toFixed(2)}` },
        { label: "Sub-pixel displacement", value: `(${mx.toFixed(2)}, ${my.toFixed(2)}) px · ${method}` },
        { label: "Error against the imposed shift", value: `${err.toFixed(3)} px${outlier ? " · outlier: a noise peak won" : ""}`, accent: true },
        { label: "Peak ratio (highest ÷ next)", value: Number.isFinite(ratio) ? `${sig(ratio, 3)}${ratio < 1.5 ? " · weak, unreliable" : ""}` : "no second peak" },
        { label: "Velocity (20 μm/px, Δt = 100 μs)", value: `u = ${toV(mx).toFixed(3)}, v = ${toV(my).toFixed(3)} m/s` },
      ]}
      draw={(ctx, w, h) => {
        const W = pair.W;
        const S = cor.S;
        const N = 2 * S + 1;
        const gap = 18;
        const top = 22;
        const size = Math.max(70, Math.min((w - 2 * gap - 20) / 3, h * 0.6 - 40));
        const left = (w - (3 * size + 2 * gap)) / 2;
        const peakVal = cor.peak > 0 ? cor.peak : 1;
        const panels = [
          { c: toCanvas(pair.a, W, gray), title: "Frame A" },
          { c: toCanvas(pair.b, W, gray), title: "Frame B" },
          { c: toCanvas(cor.R, N, (v) => heat(v / peakVal)), title: "R(Δx, Δy)" },
        ];
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        panels.forEach((pn, k) => {
          const x = left + k * (size + gap);
          ctx.drawImage(pn.c, x, top, size, size);
          ctx.strokeStyle = INK.line2;
          ctx.strokeRect(x + 0.5, top + 0.5, size - 1, size - 1);
          label(ctx, pn.title, x, top - 7, INK.fg2);
        });
        ctx.restore();

        // Imposed displacement drawn from the centre of frame B.
        const xb = left + size + gap;
        const px = size / W;
        arrow(ctx, xb + size / 2, top + size / 2, xb + size / 2 + p.dx * px, top + size / 2 - p.dy * px, INK.cool);
        label(ctx, `W = ${W} px · synthetic`, left, top + size + 14, INK.fg3);

        // Correlation-plane overlays.
        const xc = left + 2 * (size + gap);
        const cell = size / N;
        const MX = (m: number) => xc + (m + S + 0.5) * cell;
        const MY = (n: number) => top + (S - n + 0.5) * cell;
        ctx.save();
        ctx.beginPath();
        ctx.rect(xc, top, size, size);
        ctx.clip();
        ctx.strokeStyle = INK.line2;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(MX(0), top);
        ctx.lineTo(MX(0), top + size);
        ctx.moveTo(xc, MY(0));
        ctx.lineTo(xc + size, MY(0));
        ctx.stroke();
        ctx.strokeStyle = INK.good;
        ctx.strokeRect(MX(-W / 4), MY(W / 4), MX(W / 4) - MX(-W / 4), MY(-W / 4) - MY(W / 4));
        ctx.setLineDash([]);
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(MX(p.dx), MY(p.dy), Math.max(5, cell * 1.2), 0, 2 * Math.PI);
        ctx.stroke();
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        const r = Math.max(4, cell * 0.8);
        ctx.moveTo(MX(mx) - r, MY(my));
        ctx.lineTo(MX(mx) + r, MY(my));
        ctx.moveTo(MX(mx), MY(my) - r);
        ctx.lineTo(MX(mx), MY(my) + r);
        ctx.stroke();
        ctx.restore();
        if (size >= 170) {
          label(ctx, "○ imposed", xc, top + size + 14, INK.cool);
          label(ctx, "+ fitted peak", xc + 66, top + size + 14, INK.accent);
          label(ctx, "▭ W/4", xc + size, top + size + 14, INK.good, "right");
        } else {
          label(ctx, "○ true + fit ▭ W/4", xc + size, top + size + 14, INK.fg2, "right");
        }

        // Profiles through the peak: the three points and the fitted curve.
        const pTop = top + size + 34;
        if (h - pTop < 80) return;
        const half = (w - gap) / 2;
        ([0, 1] as const).forEach((axis) => {
          const pr = profile(cor, axis);
          const x0 = axis === 0 ? 0 : half + gap;
          const vals = pr.pts.map((q) => q.v);
          const lo = Math.min(0, ...vals) - 0.05;
          const hi = Math.max(0.1, ...vals) * 1.2;
          const ax = axes(w, h, pr.c0 - 3.5, pr.c0 + 3.5, lo, hi, { l: x0 + 40, r: w - x0 - half + 6, t: pTop, b: 26 });
          drawGrid(ctx, ax, { xLabel: axis === 0 ? "Δx (px)" : "Δy (px)", yLabel: "R" });
          ctx.save();
          ctx.beginPath();
          ctx.rect(ax.left, ax.top, ax.width, ax.height);
          ctx.clip();
          for (const q of pr.pts) {
            const used = Math.abs(q.k - pr.c0) <= 1;
            ctx.strokeStyle = used ? INK.accent : INK.fg3;
            ctx.fillStyle = used ? INK.accent : INK.fg3;
            ctx.beginPath();
            ctx.moveTo(ax.X(q.k), ax.Y(0));
            ctx.lineTo(ax.X(q.k), ax.Y(q.v));
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(ax.X(q.k), ax.Y(q.v), 3, 0, 2 * Math.PI);
            ctx.fill();
          }
          const curve = pr.curve;
          if (curve) {
            ctx.strokeStyle = INK.fg2;
            ctx.beginPath();
            for (let i = 0; i <= 60; i++) {
              const t = -1.8 + (3.6 * i) / 60;
              const y = ax.Y(curve(t));
              if (i === 0) ctx.moveTo(ax.X(pr.c0 + t), y);
              else ctx.lineTo(ax.X(pr.c0 + t), y);
            }
            ctx.stroke();
          }
          const est = pr.c0 + pr.fit.offset;
          const truth = axis === 0 ? p.dx : p.dy;
          ctx.strokeStyle = INK.accent;
          ctx.beginPath();
          ctx.moveTo(ax.X(est), ax.top);
          ctx.lineTo(ax.X(est), ax.top + ax.height);
          ctx.stroke();
          ctx.strokeStyle = INK.cool;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(ax.X(truth), ax.top);
          ctx.lineTo(ax.X(truth), ax.top + ax.height);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          const sign = pr.fit.offset >= 0 ? "+" : "−";
          label(ctx, `${axis === 0 ? "x" : "y"} through the peak: ε = ${sign}${Math.abs(pr.fit.offset).toFixed(2)} px`, ax.left + 4, ax.top + 10, INK.fg2);
        });
      }}
    />
  );
}
