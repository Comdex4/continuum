"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Thin-walled beam sections modelled by their wall centrelines (terms in t³ and corner overlaps neglected).
 * Bending: σ = [(MyIxx − MxIxy)x + (MxIyy − MyIxy)y]/(IxxIyy − Ixy²) about centroidal axes.
 * Shear: open-section shear flow q(s) = q₀ − (SxIxx − SyIxy)/D ∫tx ds − (SyIyy − SxIxy)/D ∫ty ds,
 * integrated from free edges (q = 0) towards junctions. The shear centre is found numerically by equating
 * the moment of the shear flows to the moment of the applied shear. The closed box is doubly symmetric and
 * carries only Sy, so q = 0 where its axis of symmetry cuts the flanges.
 */

const SHAPES = ["Channel", "I-section", "Z-section", "Angle", "Box (closed)"];
const N = 40; // sub-intervals per wall (even, for Simpson's rule)

const SPECS: ParamSpec[] = [
  { key: "shape", label: "Section", min: 0, max: 4, step: 1, options: SHAPES.map((s, i) => ({ value: i, label: s })) },
  { key: "view", label: "Show", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Bending stress σ" }, { value: 1, label: "Shear flow q" }] },
  { key: "h", label: "Depth h (web / vertical leg)", min: 40, max: 300, step: 5, unit: "mm", format: (v) => `${v} mm` },
  { key: "b", label: "Flange width b", min: 20, max: 160, step: 5, unit: "mm", format: (v) => `${v} mm` },
  { key: "t", label: "Wall thickness t", min: 0.5, max: 5, step: 0.1, unit: "mm", format: (v) => `${v.toFixed(1)} mm` },
  { key: "Mx", label: "Moment Mₓ (bending view)", min: -3, max: 3, step: 0.1, unit: "kN·m", format: (v) => `${v.toFixed(1)} kN·m` },
  { key: "My", label: "Moment Mᵧ (bending view)", min: -3, max: 3, step: 0.1, unit: "kN·m", format: (v) => `${v.toFixed(1)} kN·m` },
  { key: "Sy", label: "Vertical shear Sᵧ (shear view)", min: 0.5, max: 20, step: 0.5, unit: "kN", format: (v) => `${v.toFixed(1)} kN` },
  { key: "load", label: "Load line (shear view)", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Through the shear centre" }, { value: 1, label: "Through the centroid" }, { value: 2, label: "Along the web / vertical wall" }] },
];

interface Wall {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Indices of walls whose end flow feeds this wall's start (empty: a free edge or a cut with q = 0). */
  from: number[];
}

/** Wall centrelines in mm, before shifting to the centroid. For the I-section and box, b is the full width. */
function walls(shape: number, h: number, b: number): Wall[] {
  const H = h / 2;
  const w = (x0: number, y0: number, x1: number, y1: number, from: number[] = []): Wall => ({ x0, y0, x1, y1, from });
  switch (shape) {
    case 1:
      return [w(-b / 2, H, 0, H), w(b / 2, H, 0, H), w(0, H, 0, -H, [0, 1]), w(-b / 2, -H, 0, -H), w(b / 2, -H, 0, -H)];
    case 2:
      return [w(b, H, 0, H), w(0, H, 0, -H, [0]), w(0, -H, -b, -H, [1])];
    case 3:
      return [w(0, h, 0, 0), w(0, 0, b, 0, [0])];
    case 4:
      return [w(0, H, b / 2, H), w(b / 2, H, b / 2, -H, [0]), w(b / 2, -H, 0, -H, [1]), w(0, H, -b / 2, H), w(-b / 2, H, -b / 2, -H, [3]), w(-b / 2, -H, 0, -H, [4])];
    default:
      return [w(b, H, 0, H), w(0, H, 0, -H, [0]), w(0, -H, b, -H, [1])];
  }
}

/** Centroid, second moments (mm⁴) and walls relative to the centroid, for uniform thickness t. */
export function sectionProperties(shape: number, h: number, b: number, t: number) {
  const raw = walls(shape, h, b);
  let A = 0;
  let Sx = 0;
  let Sy = 0;
  for (const s of raw) {
    const L = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    A += t * L;
    Sx += (t * L * (s.x0 + s.x1)) / 2;
    Sy += (t * L * (s.y0 + s.y1)) / 2;
  }
  const xc = Sx / A;
  const yc = Sy / A;
  const ws = raw.map((s) => ({ ...s, x0: s.x0 - xc, x1: s.x1 - xc, y0: s.y0 - yc, y1: s.y1 - yc }));
  let Ixx = 0;
  let Iyy = 0;
  let Ixy = 0;
  for (const s of ws) {
    const k = t * Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    Ixx += (k * (s.y0 * s.y0 + s.y0 * s.y1 + s.y1 * s.y1)) / 3;
    Iyy += (k * (s.x0 * s.x0 + s.x0 * s.x1 + s.x1 * s.x1)) / 3;
    Ixy += (k * (2 * s.x0 * s.y0 + s.x0 * s.y1 + s.x1 * s.y0 + 2 * s.x1 * s.y1)) / 6;
  }
  // Exact zeros for sections with an axis of symmetry (rounding noise otherwise tilts the axes).
  if (shape === 0 || shape === 1 || shape === 4) Ixy = 0;
  return { walls: ws, xc, yc, A, Ixx, Iyy, Ixy, D: Ixx * Iyy - Ixy * Ixy };
}

type Section = ReturnType<typeof sectionProperties>;

/** Shear flow (N/mm) at N + 1 points along each wall for shear forces Sx, Sy (N), and its moment about the centroid (N·mm). */
export function shearFlows(sec: Section, t: number, Sx: number, Sy: number) {
  const cx = -(Sx * sec.Ixx - Sy * sec.Ixy) / sec.D;
  const cy = -(Sy * sec.Iyy - Sx * sec.Ixy) / sec.D;
  const q: number[][] = [];
  let moment = 0;
  let Fx = 0;
  let Fy = 0;
  sec.walls.forEach((s, i) => {
    const L = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    const q0 = s.from.reduce((acc, j) => acc + q[j][N], 0);
    const row: number[] = [];
    for (let k = 0; k <= N; k++) {
      const u = (k / N) * L;
      // Exact integrals of the linear x(s), y(s) from the start of the wall.
      const ix = s.x0 * u + ((s.x1 - s.x0) * u * u) / (2 * L);
      const iy = s.y0 * u + ((s.y1 - s.y0) * u * u) / (2 * L);
      row.push(q0 + cx * t * ix + cy * t * iy);
    }
    q[i] = row;
    // Simpson's rule (exact: q is quadratic in s on a straight wall).
    let int = 0;
    for (let k = 0; k <= N; k++) int += row[k] * (k === 0 || k === N ? 1 : k % 2 ? 4 : 2);
    int *= L / N / 3;
    const ex = (s.x1 - s.x0) / L;
    const ey = (s.y1 - s.y0) / L;
    Fx += int * ex;
    Fy += int * ey;
    moment += int * (s.x0 * ey - s.y0 * ex);
  });
  return { q, moment, Fx, Fy };
}

/** Shear-centre position (mm) relative to the centroid. */
export function shearCentre(shape: number, sec: Section, t: number) {
  if (shape === 1 || shape === 4) return { xs: 0, ys: 0 };
  const a = shearFlows(sec, t, 0, 1);
  const c = shearFlows(sec, t, 1, 0);
  return { xs: a.moment, ys: -c.moment };
}

export function bendingStress(sec: Section, Mx: number, My: number, x: number, y: number) {
  return ((My * sec.Ixx - Mx * sec.Ixy) * x + (Mx * sec.Iyy - My * sec.Ixy) * y) / sec.D;
}

export default function ThinWalledSectionSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { shape: 0, view: 1, h: 200, b: 80, t: 2, Mx: 1.5, My: 0, Sy: 10, load: 0 });
  const shape = Math.round(p.shape);
  const sec = useMemo(() => sectionProperties(shape, p.h, p.b, p.t), [shape, p.h, p.b, p.t]);
  const sc = useMemo(() => shearCentre(shape, sec, p.t), [shape, sec, p.t]);
  const flow = useMemo(() => shearFlows(sec, p.t, 0, p.Sy * 1000), [sec, p.t, p.Sy]);
  const shear = p.view >= 0.5;
  const Mx = p.Mx * 1e6;
  const My = p.My * 1e6;

  // Stresses at every sample point, for the peak values.
  let sMax = 0;
  let sMin = 0;
  let qPeak = 0;
  for (const [i, s] of sec.walls.entries()) {
    for (let k = 0; k <= N; k++) {
      const x = s.x0 + ((s.x1 - s.x0) * k) / N;
      const y = s.y0 + ((s.y1 - s.y0) * k) / N;
      const v = bendingStress(sec, Mx, My, x, y);
      sMax = Math.max(sMax, v);
      sMin = Math.min(sMin, v);
      qPeak = Math.max(qPeak, Math.abs(flow.q[i][k]));
    }
  }
  // Neutral axis direction: points where σ = 0 satisfy A x + B y = 0.
  const nA = My * sec.Ixx - Mx * sec.Ixy;
  const nB = Mx * sec.Iyy - My * sec.Ixy;
  const naAngle = (Math.atan2(-nA, nB) * 180) / Math.PI;
  const naDeg = ((naAngle % 180) + 270) % 180 - 90;
  const phiMin = 0.5 * Math.atan2(2 * sec.Ixy, sec.Iyy - sec.Ixx);
  const avg = (sec.Ixx + sec.Iyy) / 2;
  const R = Math.hypot((sec.Ixx - sec.Iyy) / 2, sec.Ixy);
  // Load line (x relative to the centroid) and the torque it adds about the shear centre.
  const webX = sec.walls[[1, 2, 1, 0, 1][shape] ?? 1].x0;
  const loadX = p.load === 0 ? sc.xs : p.load === 1 ? 0 : webX;
  const torque = (p.Sy * 1000 * (loadX - sc.xs)) / 1000; // N·m
  const channelClosed = (3 * p.b * p.b) / (p.h + 6 * p.b);

  const readouts = [
    { label: "Iₓₓ, Iᵧᵧ, Iₓᵧ (centroidal)", value: `${sig(sec.Ixx, 4)}, ${sig(sec.Iyy, 4)}, ${sig(sec.Ixy, 4)} mm⁴` },
    { label: "Principal Iₘₐₓ, Iₘᵢₙ", value: `${sig(avg + R, 4)}, ${sig(avg - R, 4)} mm⁴ (minor axis at ${sig((phiMin * 180) / Math.PI, 3)}°)` },
    ...(shear
      ? [
          { label: "Peak shear flow |q| and shear stress", value: `${sig(qPeak, 4)} N/mm, τ = ${sig(qPeak / p.t, 4)} MPa`, accent: true },
          { label: "Shear centre from the centroid (x, y)", value: `(${sig(sc.xs, 4)}, ${sig(sc.ys, 4)}) mm${shape === 0 ? `; from the web 3b²/(h + 6b) = ${sig(channelClosed, 4)} mm` : ""}` },
          { label: "Torque about the shear centre from the load line", value: Math.abs(torque) < 1e-6 ? "0: bends without twisting" : `${sig(torque, 3)} N·m: the section twists as well as bends` },
          { label: "Check: resultant of the shear flows", value: `(${sig(flow.Fx / 1000, 3)}, ${sig(flow.Fy / 1000, 3)}) kN` },
        ]
      : [
          { label: "Largest tension, compression", value: `${sig(sMax, 4)} MPa, ${sig(sMin, 4)} MPa`, accent: true },
          { label: "Neutral axis angle from x", value: Math.hypot(nA, nB) < 1e-9 ? "no moment applied" : `${sig(naDeg, 3)}°` },
          { label: "Symmetric formula Mₓc/Iₓₓ would give", value: `${sig((Math.abs(Mx) * Math.max(...sec.walls.map((s) => Math.max(Math.abs(s.y0), Math.abs(s.y1))))) / sec.Ixx, 4)} MPa` },
        ]),
  ];

  return (
    <SimFrame
      title="Thin-walled section: bending stress, shear flow and shear centre"
      model="exact"
      height={420}
      assumptions={[
        "Thin walls of uniform thickness t, described by their centrelines; terms in t³ and overlaps at corners are neglected.",
        "Linear elastic, plane sections remain plane; x and y are centroidal axes with y up. Mₓ is positive when it stretches fibres at y > 0, Mᵧ when it stretches fibres at x > 0.",
        "Bending stress from the general (unsymmetric) formula, so Iₓᵧ ≠ 0 is handled exactly.",
        "Shear flow from q = −(SₓIₓₓ − SᵧIₓᵧ)/D·∫tx ds − (SᵧIᵧᵧ − SₓIₓᵧ)/D·∫ty ds, starting from q = 0 at free edges; the box uses q = 0 on its axis of symmetry, valid for vertical shear only.",
        "The shear centre comes from equating the moment of the computed shear flows to that of the applied shear (no closed-form shortcut), so it is an independent check on textbook formulas.",
        "For the I-section and the box, b is the full flange width; for the channel, Z and angle it is measured from the web.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      draw={(ctx, w, hh) => {
        // Fit the section (plus the shear centre) into the canvas.
        const xs = sec.walls.flatMap((s) => [s.x0, s.x1]).concat([sc.xs, loadX]);
        const ys = sec.walls.flatMap((s) => [s.y0, s.y1]).concat([sc.ys]);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        const pad = 70;
        const scale = Math.min((w - 2 * pad) / Math.max(maxX - minX, 1), (hh - 2 * pad) / Math.max(maxY - minY, 1));
        const ox = w / 2 - ((minX + maxX) / 2) * scale;
        const oy = hh / 2 + ((minY + maxY) / 2) * scale;
        const X = (x: number) => ox + x * scale;
        const Y = (y: number) => oy - y * scale;

        // Centroidal axes.
        ctx.save();
        ctx.setLineDash([2, 4]);
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(10, Y(0));
        ctx.lineTo(w - 10, Y(0));
        ctx.moveTo(X(0), 10);
        ctx.lineTo(X(0), hh - 10);
        ctx.stroke();
        ctx.restore();
        label(ctx, "x", w - 18, Y(0) - 4, INK.fg3);
        label(ctx, "y", X(0) + 4, 20, INK.fg3);

        // The fence: σ or q plotted perpendicular to each wall.
        const peak = shear ? Math.max(qPeak, 1e-12) : Math.max(sMax, -sMin, 1e-12);
        const fence = 0.16 * Math.min(w, hh);
        sec.walls.forEach((s, i) => {
          const L = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
          const nx = -(s.y1 - s.y0) / L;
          const ny = (s.x1 - s.x0) / L;
          for (let k = 0; k < N; k++) {
            const pts = [k, k + 1].map((kk) => {
              const x = s.x0 + ((s.x1 - s.x0) * kk) / N;
              const y = s.y0 + ((s.y1 - s.y0) * kk) / N;
              const v = shear ? flow.q[i][kk] : bendingStress(sec, Mx, My, x, y);
              return { x: X(x), y: Y(y), v, d: (v / peak) * fence };
            });
            const mid = (pts[0].v + pts[1].v) / 2;
            ctx.fillStyle = shear ? "rgba(157,182,212,.28)" : mid >= 0 ? "rgba(232,180,126,.35)" : "rgba(157,182,212,.35)";
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            ctx.lineTo(pts[1].x, pts[1].y);
            ctx.lineTo(pts[1].x + nx * pts[1].d, pts[1].y - ny * pts[1].d);
            ctx.lineTo(pts[0].x + nx * pts[0].d, pts[0].y - ny * pts[0].d);
            ctx.closePath();
            ctx.fill();
          }
          // Direction arrows for the shear flow.
          if (shear) {
            for (const f of [0.3, 0.7]) {
              const k = Math.round(f * N);
              const v = flow.q[i][k];
              if (Math.abs(v) < 0.08 * peak) continue;
              const x = X(s.x0 + (s.x1 - s.x0) * f);
              const y = Y(s.y0 + (s.y1 - s.y0) * f);
              const dir = Math.sign(v);
              const dx = ((s.x1 - s.x0) / L) * dir * 9;
              const dy = (-(s.y1 - s.y0) / L) * dir * 9;
              arrow(ctx, x - dx, y - dy, x + dx, y + dy, INK.cool, 5);
            }
          }
          // The wall itself.
          ctx.strokeStyle = INK.fg;
          ctx.lineWidth = Math.max(1.5, Math.min(5, p.t * scale));
          ctx.beginPath();
          ctx.moveTo(X(s.x0), Y(s.y0));
          ctx.lineTo(X(s.x1), Y(s.y1));
          ctx.stroke();
          ctx.lineWidth = 1;
        });

        // Centroid.
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(X(0), Y(0), 3, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, "C", X(0) + 6, Y(0) + 12, INK.fg2);

        if (shear) {
          // Shear centre and the load line.
          ctx.strokeStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(X(sc.xs), Y(sc.ys), 6, 0, Math.PI * 2);
          ctx.moveTo(X(sc.xs) - 10, Y(sc.ys));
          ctx.lineTo(X(sc.xs) + 10, Y(sc.ys));
          ctx.moveTo(X(sc.xs), Y(sc.ys) - 10);
          ctx.lineTo(X(sc.xs), Y(sc.ys) + 10);
          ctx.stroke();
          label(ctx, "shear centre", X(sc.xs) + 9, Y(sc.ys) - 9, INK.accent);
          const top = Math.min(Y(maxY) - 30, hh * 0.12);
          arrow(ctx, X(loadX), top - 28, X(loadX), top, INK.fg, 7);
          label(ctx, `Sᵧ = ${sig(p.Sy, 3)} kN`, X(loadX) + 6, top - 16, INK.fg);
          if (Math.abs(torque) > 1e-6) label(ctx, `twisting torque ${sig(torque, 3)} N·m about the shear centre`, 12, hh - 12, INK.bad);
          else label(ctx, "load through the shear centre: no twist", 12, hh - 12, INK.good);
          label(ctx, `fence: q, peak ${sig(qPeak, 3)} N/mm`, w - 12, hh - 12, INK.fg3, "right");
        } else {
          // Neutral axis (dashed) and principal axes (thin).
          const Lr = Math.max(w, hh);
          if (Math.hypot(nA, nB) > 1e-9) {
            const a = (naDeg * Math.PI) / 180;
            ctx.save();
            ctx.setLineDash([6, 4]);
            ctx.strokeStyle = INK.fg2;
            ctx.beginPath();
            ctx.moveTo(X(0) - Lr * Math.cos(a), Y(0) + Lr * Math.sin(a));
            ctx.lineTo(X(0) + Lr * Math.cos(a), Y(0) - Lr * Math.sin(a));
            ctx.stroke();
            ctx.restore();
            label(ctx, `neutral axis ${sig(naDeg, 3)}°`, X(0) + 60 * Math.cos(a) + 6, Y(0) - 60 * Math.sin(a) - 6, INK.fg2);
          }
          if (Math.abs(sec.Ixy) > 1e-6 * avg) {
            for (const a of [phiMin, phiMin + Math.PI / 2]) {
              ctx.strokeStyle = "rgba(163,203,176,.45)";
              ctx.beginPath();
              ctx.moveTo(X(0) - 0.3 * Lr * Math.cos(a), Y(0) + 0.3 * Lr * Math.sin(a));
              ctx.lineTo(X(0) + 0.3 * Lr * Math.cos(a), Y(0) - 0.3 * Lr * Math.sin(a));
              ctx.stroke();
            }
            label(ctx, "principal axes", X(0) + 0.3 * Lr * Math.cos(phiMin) * 0.6, Y(0) - 0.3 * Lr * Math.sin(phiMin) * 0.6, INK.good);
          }
          label(ctx, "fence: σ (amber tension, blue compression)", 12, hh - 12, INK.fg3);
        }
      }}
    />
  );
}
