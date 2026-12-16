"use client";

import { SimFrame, useParams, label, arrow, axes, drawGrid, INK, sig, type SimProps, type ParamSpec, type Axes } from "./SimFrame";

/**
 * A prismatic Euler–Bernoulli beam, simply supported or cantilevered, carrying a point load
 * and a full-length uniform load. Reactions, shear force, bending moment, bending stress and
 * deflection all come from the closed-form solutions of the standard cases, superposed.
 */

const SPECS: ParamSpec[] = [
  { key: "support", label: "Supports", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Simply supported" }, { value: 1, label: "Cantilever" }] },
  { key: "L", label: "Span L", min: 2, max: 10, step: 0.5, unit: "m", format: (v) => `${v} m` },
  { key: "P", label: "Point load P", min: 0, max: 50, step: 1, unit: "kN", format: (v) => `${v} kN` },
  { key: "a", label: "Load position a (from left)", min: 0, max: 10, step: 0.1, unit: "m", format: (v) => `${v.toFixed(1)} m` },
  { key: "w", label: "Uniform load w", min: 0, max: 20, step: 0.5, unit: "kN/m", format: (v) => `${v} kN/m` },
  { key: "b", label: "Section width b", min: 50, max: 300, step: 10, unit: "mm", format: (v) => `${v} mm` },
  { key: "h", label: "Section depth h", min: 100, max: 600, step: 10, unit: "mm", format: (v) => `${v} mm` },
  { key: "E", label: "Material", min: 11, max: 200, step: 1, options: [{ value: 200, label: "Steel 200 GPa" }, { value: 70, label: "Aluminium 70 GPa" }, { value: 11, label: "Timber 11 GPa" }] },
];

export interface BeamCase {
  cantilever: boolean;
  /** Span, m. */
  L: number;
  /** Point load, kN (downward), at a metres from the left end. */
  P: number;
  a: number;
  /** Uniform load over the whole span, kN/m (downward). */
  w: number;
  /** Flexural rigidity, kN·m². */
  EI: number;
}

/** Support reactions: left vertical force (kN), right vertical force, and the fixed-end moment (kN·m, counterclockwise on the beam). */
export function beamReactions({ cantilever, L, P, a, w }: BeamCase) {
  if (cantilever) return { RA: P + w * L, RB: 0, MA: P * a + (w * L * L) / 2 };
  const RB = (P * a + (w * L * L) / 2) / L;
  return { RA: P + w * L - RB, RB, MA: 0 };
}

/** Shear force just to the right of x (left part pushed up = positive), kN. */
export function beamShear(c: BeamCase, x: number) {
  const { RA } = beamReactions(c);
  return RA - c.w * x - (x > c.a ? c.P : 0);
}

/** Bending moment at x (sagging positive), kN·m. */
export function beamMoment(c: BeamCase, x: number) {
  const { RA, MA } = beamReactions(c);
  return -MA + RA * x - (c.w * x * x) / 2 - c.P * Math.max(0, x - c.a);
}

/** Deflection at x (upward positive), m, from the standard closed-form cases. */
export function beamDeflection({ cantilever, L, P, a, w, EI }: BeamCase, x: number) {
  if (cantilever) {
    const yp = x <= a ? (-P * x * x * (3 * a - x)) / (6 * EI) : (-P * a * a * (3 * x - a)) / (6 * EI);
    const yw = (-w * x * x * (6 * L * L - 4 * L * x + x * x)) / (24 * EI);
    return yp + yw;
  }
  const bb = L - a;
  const yp =
    x <= a
      ? (-P * bb * x * (L * L - bb * bb - x * x)) / (6 * EI * L)
      : (-P * a * (L - x) * (L * L - a * a - (L - x) * (L - x))) / (6 * EI * L);
  const yw = (-w * x * (L * L * L - 2 * L * x * x + x * x * x)) / (24 * EI);
  return yp + yw;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const mag = 10 ** Math.floor(Math.log10(v));
  const n = v / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

function polyline(ctx: CanvasRenderingContext2D, A: Axes, pts: [number, number][], color: string, fill: string) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(A.X(pts[0][0]), A.Y(0));
  for (const [x, y] of pts) ctx.lineTo(A.X(x), A.Y(y));
  ctx.lineTo(A.X(pts[pts.length - 1][0]), A.Y(0));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(A.X(x), A.Y(y)) : ctx.moveTo(A.X(x), A.Y(y))));
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export default function BeamLoaderSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { support: 0, L: 6, P: 20, a: 2, w: 0, b: 100, h: 200, E: 200 });
  const cantilever = p.support === 1;
  const L = p.L;
  const a = Math.min(Math.max(p.a, 0), L);
  const I = (p.b * p.h ** 3) / 12; // mm⁴
  const EI = p.E * 1e6 * (I * 1e-12); // kN·m²
  const c: BeamCase = { cantilever, L, P: p.P, a, w: p.w, EI };
  const R = beamReactions(c);

  // Sampled diagrams, with the shear jump at the point load drawn as a vertical step.
  const N = 240;
  const vPts: [number, number][] = [[0, 0]];
  const mPts: [number, number][] = [];
  const yPts: [number, number][] = [];
  let mMax = 0;
  let xM = 0;
  let yMax = 0;
  let xY = 0;
  let vMax = 0;
  for (let i = 0; i <= N; i++) {
    const x = (L * i) / N;
    const xPrev = (L * (i - 1)) / N;
    if (i === 0 ? a === 0 : xPrev < a && x >= a) {
      const vl = R.RA - c.w * a;
      vPts.push([a, vl], [a, vl - c.P]);
    }
    const v = R.RA - c.w * x - (x >= a ? c.P : 0);
    vPts.push([x, v]);
    const m = beamMoment(c, x);
    mPts.push([x, m]);
    const y = beamDeflection(c, x);
    yPts.push([x, y]);
    if (Math.abs(m) > Math.abs(mMax)) [mMax, xM] = [m, x];
    if (Math.abs(y) > Math.abs(yMax)) [yMax, xY] = [y, x];
  }
  const ma = beamMoment(c, a);
  if (Math.abs(ma) > Math.abs(mMax)) [mMax, xM] = [ma, a];
  vPts.push([L, 0]);
  for (const [, v] of vPts) vMax = Math.max(vMax, Math.abs(v));
  const sigma = (Math.abs(mMax) * 1e6 * (p.h / 2)) / I; // MPa
  const defl = Math.abs(yMax) * 1000; // mm
  const zero = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v);

  return (
    <SimFrame
      title="Beam loader: shear and moment diagrams"
      model="exact"
      height={470}
      assumptions={[
        "Euler–Bernoulli beam: straight, prismatic, linear elastic, small deflections; shear deformation neglected.",
        "Rectangular b × h section, I = bh³/12; bending stress σ = Mc/I with c = h/2 at the extreme fibre.",
        "The uniform load w covers the whole span; the beam's own weight is not added unless you include it in w.",
        "Simply supported: pin at the left, roller at the right. Cantilever: fixed at the left, free at the right.",
        "Sign convention: shear positive when the part to the left is pushed up; sagging moment positive (plotted upward).",
        "The deflected shape is exaggerated for visibility; the readout gives the true value.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        cantilever
          ? { label: "Wall reaction R, moment M_A", value: `${sig(R.RA, 4)} kN, ${sig(R.MA, 4)} kN·m` }
          : { label: "Reactions R_A, R_B", value: `${sig(zero(R.RA), 4)} kN, ${sig(zero(R.RB), 4)} kN`, accent: true },
        { label: "Largest |shear|", value: `${sig(vMax, 4)} kN` },
        { label: "Largest |moment|", value: `${sig(Math.abs(mMax), 4)} kN·m at x = ${sig(xM, 3)} m (${mMax >= 0 ? "sagging" : "hogging"})` },
        { label: "I = bh³/12", value: `${sig(I / 1e6, 4)} × 10⁶ mm⁴` },
        { label: "Peak bending stress Mc/I", value: `${sig(sigma, 4)} MPa`, accent: true },
        { label: "Largest deflection", value: defl > 0 ? `${sig(defl, 3)} mm at x = ${sig(xY, 3)} m (L/${Math.round((L * 1000) / defl)})` : "0" },
      ]}
      draw={(ctx, w, h) => {
        const padL = 56;
        const padR = 20;
        const X = (x: number) => padL + (x / L) * (w - padL - padR);
        // ── Beam panel ───────────────────────────────────────────────
        const beamY = h * 0.2;
        const fmax = Math.max(p.P, R.RA, R.RB, p.w * L * 0.5, 1e-9);
        const k = 46 / fmax;
        if (cantilever) {
          ctx.strokeStyle = INK.line2;
          ctx.beginPath();
          ctx.moveTo(X(0), beamY - 40);
          ctx.lineTo(X(0), beamY + 40);
          for (let yy = beamY - 40; yy < beamY + 40; yy += 8) {
            ctx.moveTo(X(0), yy);
            ctx.lineTo(X(0) - 8, yy + 8);
          }
          ctx.stroke();
        } else {
          for (const [xx, pin] of [[0, true], [L, false]] as const) {
            ctx.strokeStyle = INK.line2;
            ctx.beginPath();
            ctx.moveTo(X(xx), beamY + 4);
            ctx.lineTo(X(xx) - 8, beamY + 16);
            ctx.lineTo(X(xx) + 8, beamY + 16);
            ctx.closePath();
            ctx.stroke();
            if (!pin) {
              ctx.beginPath();
              ctx.moveTo(X(xx) - 10, beamY + 20);
              ctx.lineTo(X(xx) + 10, beamY + 20);
              ctx.stroke();
            }
          }
        }
        // Deflected shape (exaggerated) under the undeformed beam.
        const yScale = Math.abs(yMax) > 1e-12 ? 16 / Math.abs(yMax) : 0;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        yPts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), beamY - y * yScale) : ctx.moveTo(X(x), beamY - y * yScale)));
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "rgba(232,180,126,.16)";
        ctx.strokeStyle = INK.accent;
        ctx.fillRect(X(0), beamY - 4, X(L) - X(0), 8);
        ctx.strokeRect(X(0), beamY - 4, X(L) - X(0), 8);
        // Loads
        if (p.w > 0) {
          const n = Math.max(4, Math.round(L * 2));
          for (let i = 0; i <= n; i++) arrow(ctx, X((L * i) / n), beamY - 6 - p.w * k * 0.5 - 4, X((L * i) / n), beamY - 6, INK.fg2, 4);
          ctx.strokeStyle = INK.fg2;
          ctx.beginPath();
          ctx.moveTo(X(0), beamY - 10 - p.w * k * 0.5);
          ctx.lineTo(X(L), beamY - 10 - p.w * k * 0.5);
          ctx.stroke();
          label(ctx, `w = ${p.w} kN/m`, X(L) - 4, beamY - 14 - p.w * k * 0.5, INK.fg2, "right");
        }
        if (p.P > 0) {
          arrow(ctx, X(a), beamY - 6 - p.P * k, X(a), beamY - 6, INK.fg, 7);
          label(ctx, `P = ${p.P} kN`, X(a) + 6, beamY - p.P * k, INK.fg);
        }
        // Reactions
        if (R.RA > 1e-9) {
          arrow(ctx, X(0) + (cantilever ? 10 : 0), beamY + 24 + R.RA * k, X(0) + (cantilever ? 10 : 0), beamY + 22, INK.cool, 7);
          label(ctx, `${sig(R.RA, 3)} kN`, X(0) + (cantilever ? 16 : 6), beamY + 26 + R.RA * k * 0.6, INK.cool);
        }
        if (!cantilever && R.RB > 1e-9) {
          arrow(ctx, X(L), beamY + 24 + R.RB * k, X(L), beamY + 22, INK.cool, 7);
          label(ctx, `${sig(R.RB, 3)} kN`, X(L) - 6, beamY + 26 + R.RB * k * 0.6, INK.cool, "right");
        }
        if (cantilever && R.MA > 1e-9) label(ctx, `M_A = ${sig(R.MA, 3)} kN·m ↺`, X(0) + 14, beamY - 30, INK.cool);
        label(ctx, "Free-body diagram · deflection dashed (exaggerated)", 12, 14, INK.fg3);
        // ── Shear and moment diagrams ───────────────────────────────
        const top = h * 0.39;
        const ph = (h - top) / 2;
        const vLim = niceMax(vMax * 1.1);
        const mLo = Math.min(0, ...mPts.map((q) => q[1]));
        const mHi = Math.max(0, ...mPts.map((q) => q[1]));
        const mSpan = niceMax(Math.max(mHi - mLo, 1e-6) * 1.1);
        const mBot = mLo < 0 && mHi > 0 ? -niceMax(-mLo * 1.15) : mLo < 0 ? -mSpan : 0;
        const mTop = mLo < 0 && mHi > 0 ? niceMax(mHi * 1.15) : mHi > 0 ? mSpan : 0;
        const AV = axes(w, ph, 0, L, -vLim, vLim, { l: padL, r: padR, t: 8, b: 22 });
        const AM = axes(w, ph, 0, L, mBot === mTop ? -1 : mBot, mBot === mTop ? 1 : mTop, { l: padL, r: padR, t: 8, b: 22 });
        ctx.save();
        ctx.translate(0, top);
        drawGrid(ctx, AV, { yLabel: "V (kN)" });
        polyline(ctx, AV, vPts, INK.cool, "rgba(157,182,212,.14)");
        ctx.restore();
        ctx.save();
        ctx.translate(0, top + ph);
        drawGrid(ctx, AM, { xLabel: "x (m)", yLabel: "M (kN·m)" });
        polyline(ctx, AM, mPts, INK.accent, "rgba(232,180,126,.14)");
        if (Math.abs(mMax) > 1e-9) {
          ctx.fillStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(AM.X(xM), AM.Y(mMax), 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }}
    />
  );
}
