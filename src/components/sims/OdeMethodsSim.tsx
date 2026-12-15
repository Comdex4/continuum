"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Time-stepping methods on three linear test problems written as x′ = A x + g(t)
 * with x ∈ ℝ². Exact solutions are known, so the error is the true global
 * error. The right panel draws each method's region of absolute stability
 * |R(z)| ≤ 1 in the complex z = λΔt plane, with the problem's eigenvalues marked.
 */

type Vec = [number, number];
interface Problem {
  name: string;
  A: [number, number, number, number];
  g: (t: number) => Vec;
  x0: Vec;
  exact: (t: number) => number;
  eig: [number, number][]; // eigenvalues (re, im)
  T: number;
  yr: [number, number];
}

const S50 = 2501;
const PROBS: Problem[] = [
  { name: "Decay  y′ = −y", A: [-1, 0, 0, 0], g: () => [0, 0], x0: [1, 0], exact: (t) => Math.exp(-t), eig: [[-1, 0]], T: 10, yr: [-1.2, 1.4] },
  { name: "Oscillator  y″ = −y", A: [0, 1, -1, 0], g: () => [0, 0], x0: [1, 0], exact: (t) => Math.cos(t), eig: [[0, 1], [0, -1]], T: 20, yr: [-2.2, 2.2] },
  {
    name: "Stiff  y′ = −50(y − cos t)",
    A: [-50, 0, 0, 0],
    g: (t) => [50 * Math.cos(t), 0],
    x0: [0, 0],
    exact: (t) => (2500 * Math.cos(t) + 50 * Math.sin(t)) / S50 - (2500 / S50) * Math.exp(-50 * t),
    eig: [[-50, 0]],
    T: 6,
    yr: [-1.6, 1.6],
  },
];
const METHODS = [
  { name: "Forward Euler", order: 1 },
  { name: "Backward Euler (implicit)", order: 1 },
  { name: "Heun (RK2)", order: 2 },
  { name: "Classical RK4", order: 4 },
];

const SPECS: ParamSpec[] = [
  { key: "prob", label: "Problem", min: 0, max: PROBS.length - 1, step: 1, options: PROBS.map((q, i) => ({ value: i, label: q.name })) },
  { key: "method", label: "Method", min: 0, max: METHODS.length - 1, step: 1, options: METHODS.map((m, i) => ({ value: i, label: m.name })) },
  { key: "dt", label: "Time step Δt", min: 0.005, max: 1.5, step: 0.005, format: (v) => `Δt = ${v.toFixed(3)}` },
];

const mul = (A: Problem["A"], x: Vec): Vec => [A[0] * x[0] + A[1] * x[1], A[2] * x[0] + A[3] * x[1]];

function rhs(P: Problem, t: number, x: Vec): Vec {
  const a = mul(P.A, x);
  const g = P.g(t);
  return [a[0] + g[0], a[1] + g[1]];
}

/** Integrate a problem with a method; returns times and first components. */
export function integrate(prob: number, method: number, dt: number, T?: number) {
  const P = PROBS[prob];
  const tEnd = T ?? P.T;
  const n = Math.max(1, Math.round(tEnd / dt));
  const ts = [0];
  const ys = [P.x0[0]];
  let x: Vec = [...P.x0];
  let t = 0;
  for (let i = 0; i < n; i++) {
    if (method === 0) {
      const k = rhs(P, t, x);
      x = [x[0] + dt * k[0], x[1] + dt * k[1]];
    } else if (method === 1) {
      // (I − ΔtA) x₊ = x + Δt g(t₊)
      const g = P.g(t + dt);
      const b: Vec = [x[0] + dt * g[0], x[1] + dt * g[1]];
      const m = [1 - dt * P.A[0], -dt * P.A[1], -dt * P.A[2], 1 - dt * P.A[3]];
      const det = m[0] * m[3] - m[1] * m[2];
      x = [(m[3] * b[0] - m[1] * b[1]) / det, (-m[2] * b[0] + m[0] * b[1]) / det];
    } else if (method === 2) {
      const k1 = rhs(P, t, x);
      const k2 = rhs(P, t + dt, [x[0] + dt * k1[0], x[1] + dt * k1[1]]);
      x = [x[0] + (dt / 2) * (k1[0] + k2[0]), x[1] + (dt / 2) * (k1[1] + k2[1])];
    } else {
      const k1 = rhs(P, t, x);
      const k2 = rhs(P, t + dt / 2, [x[0] + (dt / 2) * k1[0], x[1] + (dt / 2) * k1[1]]);
      const k3 = rhs(P, t + dt / 2, [x[0] + (dt / 2) * k2[0], x[1] + (dt / 2) * k2[1]]);
      const k4 = rhs(P, t + dt, [x[0] + dt * k3[0], x[1] + dt * k3[1]]);
      x = [x[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), x[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
    }
    t += dt;
    ts.push(t);
    ys.push(x[0]);
    if (!Number.isFinite(x[0]) || Math.abs(x[0]) > 1e12) break;
  }
  return { ts, ys };
}

/** Amplification factor |R(z)| for z = λΔt. */
export function amp(method: number, re: number, im: number) {
  // complex helpers
  const z = { re, im };
  const add = (a: typeof z, b: typeof z) => ({ re: a.re + b.re, im: a.im + b.im });
  const mulc = (a: typeof z, b: typeof z) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
  const sc = (a: typeof z, s: number) => ({ re: a.re * s, im: a.im * s });
  const one = { re: 1, im: 0 };
  if (method === 1) {
    const d = { re: 1 - re, im: -im };
    return 1 / Math.hypot(d.re, d.im);
  }
  const z2 = mulc(z, z);
  let R = add(one, z);
  if (method >= 2) R = add(R, sc(z2, 0.5));
  if (method === 3) {
    const z3 = mulc(z2, z);
    R = add(R, add(sc(z3, 1 / 6), sc(mulc(z3, z), 1 / 24)));
  }
  return Math.hypot(R.re, R.im);
}

export default function OdeMethodsSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { prob: 0, method: 0, dt: 0.5 });
  const P = PROBS[p.prob];
  const M = METHODS[p.method];
  const run = useMemo(() => integrate(p.prob, p.method, p.dt), [p.prob, p.method, p.dt]);
  const half = useMemo(() => integrate(p.prob, p.method, p.dt / 2), [p.prob, p.method, p.dt]);
  const errAt = (r: { ts: number[]; ys: number[] }) => {
    let e = 0;
    r.ts.forEach((t, i) => (e = Math.max(e, Math.abs(r.ys[i] - P.exact(t)))));
    return e;
  };
  const e1 = errAt(run);
  const e2 = errAt(half);
  const blown = !Number.isFinite(e1) || e1 > 1e6;
  const observed = Math.log2(e1 / e2);
  const zs = P.eig.map(([re, im]) => [re * p.dt, im * p.dt] as [number, number]);
  const Rz = Math.max(...zs.map(([re, im]) => amp(p.method, re, im)));
  const verdict = Rz > 1 + 1e-9 ? "unstable: |R| > 1, errors grow every step" : Math.abs(Rz - 1) < 1e-9 ? "neutral: |R| = 1" : Rz > 0.9999 ? "barely damped" : "stable: |R| < 1";

  return (
    <SimFrame
      title="Time-stepping: accuracy and stability"
      model="exact"
      height={380}
      assumptions={[
        "Each problem is linear with a known exact solution, so the error shown is the true global error.",
        "Stability is judged with the test equation y′ = λy: one step multiplies the error by R(z), z = λΔt. The shaded region is |R(z)| ≤ 1.",
        "Observed order compares the maximum error at Δt and Δt/2: error ∝ Δt^p gives log₂(e(Δt)/e(Δt/2)) ≈ p.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Steps taken", value: `${run.ts.length - 1}${blown ? " (stopped: solution blew up)" : ""}` },
        { label: "Max error vs exact", value: blown ? "blew up" : sig(e1, 3), accent: true },
        { label: "Observed order (Δt vs Δt/2)", value: blown || !Number.isFinite(observed) ? "—" : `${observed.toFixed(2)} (theory: ${M.order})` },
        { label: "Amplification |R(λΔt)|", value: `${sig(Rz, 4)}: ${verdict}` },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.62);
        // --- Solution ---
        const A = axes(split, h, 0, P.T, P.yr[0], P.yr[1], { l: 44, r: 14, t: 16, b: 30 });
        drawGrid(ctx, A, { xLabel: "t", yLabel: "y" });
        plotFn(ctx, A, P.exact, INK.fg, 1.6, [5, 4]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(A.left, A.top, A.width, A.height);
        ctx.clip();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        run.ts.forEach((t, i) => {
          const y = A.Y(Math.max(-50, Math.min(50, run.ys[i])));
          if (i) ctx.lineTo(A.X(t), y);
          else ctx.moveTo(A.X(t), y);
        });
        ctx.stroke();
        if (run.ts.length < 120) {
          ctx.fillStyle = INK.accent;
          run.ts.forEach((t, i) => {
            ctx.beginPath();
            ctx.arc(A.X(t), A.Y(Math.max(-50, Math.min(50, run.ys[i]))), 2.5, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.restore();
        label(ctx, "- - exact", A.left + 8, A.top + 28, INK.fg);
        label(ctx, `— ${M.name}, Δt = ${p.dt}`, A.left + 8, A.top + 42, INK.accent);

        // --- Stability region ---
        const R = 3.2;
        const side = Math.min(w - split - 20, h - 50);
        const ox = split + 10 + (w - split - 20 - side) / 2;
        const oy = 24;
        const cell = 4;
        const Xc = (re: number) => ox + ((re + R) / (2 * R)) * side;
        const Yc = (im: number) => oy + ((R - im) / (2 * R)) * side;
        for (let py = 0; py < side; py += cell) {
          for (let px = 0; px < side; px += cell) {
            const re = -R + ((px + cell / 2) / side) * 2 * R;
            const im = R - ((py + cell / 2) / side) * 2 * R;
            if (amp(p.method, re, im) <= 1) {
              ctx.fillStyle = "rgba(163,203,176,.22)";
              ctx.fillRect(ox + px, oy + py, cell, cell);
            }
          }
        }
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(ox, oy, side, side);
        ctx.beginPath();
        ctx.moveTo(Xc(-R), Yc(0));
        ctx.lineTo(Xc(R), Yc(0));
        ctx.moveTo(Xc(0), Yc(-R));
        ctx.lineTo(Xc(0), Yc(R));
        ctx.stroke();
        label(ctx, "Re(λΔt)", ox + side, Yc(0) - 4, INK.fg3, "right");
        label(ctx, "Im(λΔt)", Xc(0) + 4, oy + 12, INK.fg3);
        label(ctx, "shaded: stable, |R| ≤ 1", ox, oy + side + 16, INK.good);
        for (const [re, im] of zs) {
          const inside = re >= -R && re <= R && im >= -R && im <= R;
          const x = Math.max(ox + 4, Math.min(ox + side - 4, Xc(re)));
          const y = Math.max(oy + 4, Math.min(oy + side - 4, Yc(im)));
          ctx.fillStyle = amp(p.method, re, im) > 1 + 1e-9 ? INK.bad : INK.fg;
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          if (!inside) label(ctx, `λΔt = ${sig(re, 3)} (off-scale)`, x + (re < 0 ? 8 : -8), y - 8, INK.fg2, re < 0 ? "left" : "right");
        }
        label(ctx, "● λΔt for this problem", ox, oy - 8, INK.fg2);
      }}
    />
  );
}
