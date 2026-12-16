"use client";

import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * A symmetric 2D tensor at a point, seen from a turned element and on Mohr's circle.
 * Stress mode: σ with face tractions. Velocity-gradient mode: L = S + Ω, with a material
 * square carried by the linear flow u = L·x and Mohr's circle of the strain rate S.
 */

const SPECS: ParamSpec[] = [
  { key: "mode", label: "Tensor", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Stress σ" }, { value: 1, label: "Velocity gradient" }] },
  { key: "sxx", label: "σxx", min: -100, max: 100, step: 1, unit: "MPa", format: (v) => `${v} MPa` },
  { key: "syy", label: "σyy", min: -100, max: 100, step: 1, unit: "MPa", format: (v) => `${v} MPa` },
  { key: "txy", label: "τxy", min: -60, max: 60, step: 1, unit: "MPa", format: (v) => `${v} MPa` },
  { key: "dudx", label: "∂u/∂x (= −∂v/∂y)", min: -2, max: 2, step: 0.1, unit: "s⁻¹", format: (v) => `${v.toFixed(1)} s⁻¹` },
  { key: "dudy", label: "∂u/∂y", min: -2, max: 2, step: 0.1, unit: "s⁻¹", format: (v) => `${v.toFixed(1)} s⁻¹` },
  { key: "dvdx", label: "∂v/∂x", min: -2, max: 2, step: 0.1, unit: "s⁻¹", format: (v) => `${v.toFixed(1)} s⁻¹` },
  { key: "theta", label: "Element angle θ", min: -90, max: 90, step: 1, unit: "°", format: (v) => `${v}°` },
];

const DEG = Math.PI / 180;

/** Components on faces turned by θ (counterclockwise) for a symmetric tensor [[xx, xy], [xy, yy]]. */
function rotate(xx: number, yy: number, xy: number, th: number) {
  const C = (xx + yy) / 2;
  const D = (xx - yy) / 2;
  const c2 = Math.cos(2 * th);
  const s2 = Math.sin(2 * th);
  return { nx: C + D * c2 + xy * s2, ny: C - D * c2 - xy * s2, sh: -D * s2 + xy * c2 };
}

function principal(xx: number, yy: number, xy: number) {
  const C = (xx + yy) / 2;
  const D = (xx - yy) / 2;
  const R = Math.hypot(D, xy);
  return { C, R, s1: C + R, s2: C - R, th1: R > 1e-12 ? 0.5 * Math.atan2(xy, D) : 0 };
}

/** exp(Lt) for a traceless 2×2 matrix L = [[p, q], [r, −p]]. */
function expTraceless(p: number, q: number, r: number, t: number): [number, number, number, number] {
  const k = p * p + q * r; // L² = k·I
  let c: number;
  let s: number;
  if (k > 1e-12) {
    const w = Math.sqrt(k);
    c = Math.cosh(w * t);
    s = Math.sinh(w * t) / w;
  } else if (k < -1e-12) {
    const w = Math.sqrt(-k);
    c = Math.cos(w * t);
    s = Math.sin(w * t) / w;
  } else {
    c = 1;
    s = t;
  }
  return [c + s * p, s * q, s * r, c - s * p];
}

export default function TensorMohrSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mode: 0, sxx: 80, syy: -20, txy: 30, dudx: 0, dudy: 1, dvdx: 0, theta: 0 });
  const flow = p.mode === 1;
  const th = p.theta * DEG;
  // The symmetric tensor shown on Mohr's circle: σ, or the strain rate S.
  const S12 = (p.dudy + p.dvdx) / 2;
  const [xx, yy, xy] = flow ? [p.dudx, -p.dudx, S12] : [p.sxx, p.syy, p.txy];
  const P = principal(xx, yy, xy);
  const rot = rotate(xx, yy, xy, th);
  const unit = flow ? "s⁻¹" : "MPa";
  const omega = p.dvdx - p.dudy;
  const Q = -(p.dudx * p.dudx + p.dudy * p.dvdx);
  const v = (x: number) => `${sig(Math.abs(x) < 1e-12 ? 0 : x, 3)} ${unit}`;

  const readouts = flow
    ? [
        { label: "Strain rate S₁₁, S₁₂", value: `${sig(p.dudx, 3)}, ${sig(S12, 3)} s⁻¹` },
        { label: "Rotation Ω₁₂ = −ω/2; vorticity ω", value: `${sig(-omega / 2 + 0, 3)}; ${sig(omega + 0, 3)} s⁻¹` },
        { label: "Principal strain rates", value: `±${sig(P.R, 3)} s⁻¹ at ${(P.th1 / DEG).toFixed(1)}°`, accent: true },
        { label: "On the turned face: S_nn, S_nt", value: `${sig(rot.nx, 3)}, ${sig(rot.sh, 3)} s⁻¹` },
        { label: "Q = ½(ΩᵢⱼΩᵢⱼ − SᵢⱼSᵢⱼ)", value: `${sig(Q + 0, 3)} s⁻² (${Q > 1e-12 ? "rotation wins" : Q < -1e-12 ? "strain wins" : "balanced"})` },
      ]
    : [
        { label: "Principal stresses σ₁, σ₂", value: `${sig(P.s1, 3)}, ${sig(P.s2, 3)} MPa`, accent: true },
        { label: "σ₁ direction θ₁", value: `${(P.th1 / DEG).toFixed(1)}°` },
        { label: "Maximum shear τmax = R", value: v(P.R) },
        { label: "On the turned face: σx′, τx′y′", value: `${sig(rot.nx, 3)}, ${sig(Math.abs(rot.sh) < 1e-9 ? 0 : rot.sh, 3)} MPa` },
        { label: "Invariants tr σ, det σ", value: `${sig(xx + yy, 3)} MPa, ${sig(xx * yy - xy * xy, 3)} MPa²` },
      ];

  return (
    <SimFrame
      title={flow ? "Velocity gradient = strain rate + rotation" : "Stress at a point and Mohr's circle"}
      model="exact"
      assumptions={[
        "Plane (2D) state at a single point: a stress tensor in MPa, or the velocity gradient of an incompressible flow, so ∂v/∂y = −∂u/∂x.",
        "The element is turned counterclockwise by θ. Face tractions t = σ·n are split into normal and shear parts and drawn to scale (arrows away from a face are tension).",
        "Mohr's circle plots each face as (normal, shear) with shear positive downward, so the face's point turns the same way as the element, through 2θ.",
        "Velocity gradient: the square is a material element carried by the linear flow u = L·x, x(t) = exp(Lt)x₀, over a short repeating time window; S = ½(L + Lᵀ) and Ω = ½(L − Lᵀ).",
      ]}
      specs={SPECS.filter((s) => s.key === "mode" || s.key === "theta" || (flow ? s.key.startsWith("d") : s.key.startsWith("s") || s.key === "txy"))}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      draw={(ctx, w, h, t) => {
        const half = w / 2;
        const cx = half / 2;
        const cy = h / 2 + 6;
        const hs = Math.min(half, h) * 0.17;
        const n: [number, number] = [Math.cos(th), Math.sin(th)];
        const m: [number, number] = [-Math.sin(th), Math.cos(th)];
        const S = (x: number, y: number): [number, number] => [cx + x, cy - y]; // y up

        label(ctx, flow ? "material element in the flow u = L·x" : `element turned by θ = ${p.theta}°`, 8, 14, INK.fg2);
        label(ctx, flow ? "Mohr's circle of the strain rate S" : "Mohr's circle", half + 8, 14, INK.fg2);
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.moveTo(half, 22);
        ctx.lineTo(half, h - 8);
        ctx.stroke();

        // Principal directions through the element
        const dashed = (ang: number, color: string, text: string) => {
          const L = hs * 2.3;
          const [x0, y0] = S(-L * Math.cos(ang), -L * Math.sin(ang));
          const [x1, y1] = S(L * Math.cos(ang), L * Math.sin(ang));
          ctx.strokeStyle = color;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, text, x1 + 4, y1, color);
        };
        if (P.R > 1e-9) {
          dashed(P.th1, "rgba(232,180,126,.6)", flow ? "stretch" : "σ₁");
          dashed(P.th1 + Math.PI / 2, "rgba(157,182,212,.7)", flow ? "squeeze" : "σ₂");
        }

        if (!flow) {
          // Element turned by θ with its face tractions
          const corner = (a: number, b: number) => S(hs * (a * n[0] + b * m[0]), hs * (a * n[1] + b * m[1]));
          ctx.fillStyle = "rgba(242,241,238,.08)";
          ctx.strokeStyle = INK.fg;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          [corner(1, 1), corner(-1, 1), corner(-1, -1), corner(1, -1)].forEach(([X, Y], k) => (k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y)));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.lineWidth = 1;
          const big = Math.max(Math.abs(P.s1), Math.abs(P.s2), P.R, 1);
          const k = (hs * 1.1) / big;
          // faces: normal direction, normal value, shear value along the face's tangent
          const faces: { nn: [number, number]; tt: [number, number]; sn: number; st: number }[] = [
            { nn: n, tt: m, sn: rot.nx, st: rot.sh },
            { nn: [-n[0], -n[1]], tt: [-m[0], -m[1]], sn: rot.nx, st: rot.sh },
            { nn: m, tt: n, sn: rot.ny, st: rot.sh },
            { nn: [-m[0], -m[1]], tt: [-n[0], -n[1]], sn: rot.ny, st: rot.sh },
          ];
          faces.forEach((f, idx) => {
            const fx = hs * f.nn[0];
            const fy = hs * f.nn[1];
            if (Math.abs(f.sn) > 1e-9) {
              const L = f.sn * k;
              const from = f.sn > 0 ? S(fx, fy) : S(fx + f.nn[0] * -L, fy + f.nn[1] * -L);
              const to = f.sn > 0 ? S(fx + f.nn[0] * L, fy + f.nn[1] * L) : S(fx, fy);
              arrow(ctx, from[0], from[1], to[0], to[1], INK.accent, 6);
            }
            if (Math.abs(f.st) > 1e-9) {
              const L = f.st * k;
              const o = 4; // offset the shear arrow just outside the face
              const base: [number, number] = [fx + f.nn[0] * o, fy + f.nn[1] * o];
              const from = S(base[0] - (f.tt[0] * L) / 2, base[1] - (f.tt[1] * L) / 2);
              const to = S(base[0] + (f.tt[0] * L) / 2, base[1] + (f.tt[1] * L) / 2);
              arrow(ctx, from[0], from[1], to[0], to[1], INK.cool, 6);
            }
            if (idx === 0) {
              const [X, Y] = S(fx + f.nn[0] * (Math.abs(f.sn * k) + 10), fy + f.nn[1] * (Math.abs(f.sn * k) + 10));
              label(ctx, "x′", X, Y, INK.fg2);
            }
          });
          label(ctx, "→ normal (tension out)", 8, h - 24, INK.accent);
          label(ctx, "→ shear", 8, h - 10, INK.cool);
        } else {
          // Faint velocity field u = L·x around the element
          const ext = hs * 2.4;
          const Lnorm = Math.hypot(p.dudx, p.dudy, p.dvdx, p.dudx) || 1;
          for (let i = -3; i <= 3; i++)
            for (let j = -3; j <= 3; j++) {
              const X = (i / 3) * ext;
              const Y = (j / 3) * ext;
              const u = p.dudx * X + p.dudy * Y;
              const vv = p.dvdx * X - p.dudx * Y;
              const sc = 0.22 / Lnorm;
              const [x0, y0] = S(X, Y);
              const [x1, y1] = S(X + u * sc, Y + vv * sc);
              if (Math.hypot(x1 - x0, y1 - y0) > 1) arrow(ctx, x0, y0, x1, y1, "rgba(242,241,238,.22)", 4);
            }
          // Material square, initially aligned with the turned axes, deformed by exp(Lt)
          const tEnd = 0.8 / Math.max(0.3, Lnorm / Math.SQRT2); // largest stretch at most e^0.8
          const tau = ((t % 4) / 4) * tEnd;
          const [a11, a12, a21, a22] = expTraceless(p.dudx, p.dudy, p.dvdx, tau);
          const pts: [number, number][] = [];
          const edge = (a0: number, b0: number, a1: number, b1: number) => {
            for (let s = 0; s < 12; s++) {
              const a = a0 + ((a1 - a0) * s) / 12;
              const b = b0 + ((b1 - b0) * s) / 12;
              const X = hs * (a * n[0] + b * m[0]);
              const Y = hs * (a * n[1] + b * m[1]);
              pts.push(S(a11 * X + a12 * Y, a21 * X + a22 * Y));
            }
          };
          edge(1, 1, -1, 1);
          edge(-1, 1, -1, -1);
          edge(-1, -1, 1, -1);
          edge(1, -1, 1, 1);
          // reference outline at t = 0
          ctx.strokeStyle = INK.line2;
          ctx.beginPath();
          [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], k) => {
            const [X, Y] = S(hs * (a * n[0] + b * m[0]), hs * (a * n[1] + b * m[1]));
            if (k) ctx.lineTo(X, Y);
            else ctx.moveTo(X, Y);
          });
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = "rgba(232,180,126,.12)";
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          pts.forEach(([X, Y], k) => (k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y)));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.lineWidth = 1;
          // one diagonal, to show rotation
          const d0 = pts[0];
          const d1 = pts[24];
          ctx.strokeStyle = INK.fg2;
          ctx.beginPath();
          ctx.moveTo(d0[0], d0[1]);
          ctx.lineTo(d1[0], d1[1]);
          ctx.stroke();
          label(ctx, `t = ${tau.toFixed(2)} s`, 8, h - 10, INK.fg3);
        }

        // Mohr's circle (equal scales; shear positive downward)
        const mw = half - 28;
        const mh = h - 60;
        const R = Math.max(P.R, flow ? 0.05 : 2);
        const lo = Math.min(0, P.C - R);
        const hi = Math.max(0, P.C + R);
        const sc = Math.min(mw / (hi - lo || 1), mh / (2 * R));
        const ox = half + 14 + (mw - (hi - lo) * sc) / 2 - lo * sc;
        const oy = 26 + mh / 2 + 6;
        const M = (sn: number, st: number): [number, number] => [ox + sn * sc, oy + st * sc];
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(half + 10, oy);
        ctx.lineTo(w - 8, oy);
        ctx.moveTo(ox, 26);
        ctx.lineTo(ox, h - 18);
        ctx.stroke();
        label(ctx, flow ? "Sₙₙ" : "σ", w - 10, oy - 6, INK.fg3, "right");
        label(ctx, flow ? "Sₙₜ ↓" : "τ ↓", ox + 6, h - 20, INK.fg3);
        ctx.strokeStyle = INK.fg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(M(P.C, 0)[0], oy, P.R * sc, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.lineWidth = 1;
        // principal values on the axis
        for (const [val, col, txt] of [[P.s1, INK.accent, flow ? "+R" : "σ₁"], [P.s2, INK.cool, flow ? "−R" : "σ₂"]] as const) {
          const [X, Y] = M(val, 0);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(X, Y, 3.5, 0, 2 * Math.PI);
          ctx.fill();
          label(ctx, txt, X, Y + 14, col, "center");
        }
        // original x-face (θ = 0) and the turned faces
        const X0 = M(xx, xy);
        const X1 = M(rot.nx, rot.sh);
        const Y1 = M(rot.ny, -rot.sh);
        ctx.strokeStyle = INK.fg2;
        ctx.beginPath();
        ctx.moveTo(X1[0], X1[1]);
        ctx.lineTo(Y1[0], Y1[1]);
        ctx.stroke();
        ctx.fillStyle = INK.fg3;
        ctx.beginPath();
        ctx.arc(X0[0], X0[1], 3, 0, 2 * Math.PI);
        ctx.fill();
        if (Math.abs(p.theta) > 0.5) label(ctx, "x (θ = 0)", X0[0] + 6, X0[1] - 6, INK.fg3);
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(X1[0], X1[1], 4.5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "x′", X1[0] + 7, X1[1] + 4, INK.accent);
        ctx.fillStyle = INK.fg2;
        ctx.beginPath();
        ctx.arc(Y1[0], Y1[1], 3.5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "y′", Y1[0] + 7, Y1[1] + 4, INK.fg2);
        label(ctx, `R = ${sig(P.R, 3)} ${unit}`, w - 10, 30, INK.fg3, "right");
      }}
    />
  );
}
