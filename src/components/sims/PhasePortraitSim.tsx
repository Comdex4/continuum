"use client";

import { useMemo, useRef, useState } from "react";
import { SimFrame, useParams, axes, drawGrid, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Phase portraits of planar autonomous systems ẋ = f(x, y), ẏ = g(x, y):
 * direction field, drifting tracers, RK4 trajectories through clicked points,
 * and equilibria classified from the eigenvalues of the Jacobian there.
 */

type Vec = [number, number];
type Field = (x: number, y: number) => Vec;
type Mat = [number, number, number, number];

const G = 4; // pendulum g/L, s⁻²
const LV = { alpha: 1, beta: 0.5, gamma: 0.75, delta: 0.25 }; // coexistence point (3, 2)

const SYSTEMS: { name: string; x: Vec; y: Vec; xLabel: string; yLabel: string; keys: string[] }[] = [
  { name: "Linear  ẋ = Ax", x: [-3, 3], y: [-3, 3], xLabel: "x", yLabel: "y", keys: ["a", "b", "c", "d"] },
  { name: "Damped pendulum", x: [-7, 7], y: [-5, 5], xLabel: "θ (rad)", yLabel: "ω (rad/s)", keys: ["damp"] },
  { name: "Lotka–Volterra", x: [0, 8], y: [0, 6], xLabel: "prey x", yLabel: "predators y", keys: [] },
  { name: "Van der Pol", x: [-3.5, 3.5], y: [-5.5, 5.5], xLabel: "x", yLabel: "y = ẋ", keys: ["mu"] },
];

const entry = (key: string, name: string): ParamSpec => ({ key, label: `Matrix entry ${name}`, min: -3, max: 3, step: 0.1, format: (v) => v.toFixed(1) });

const SPECS: ParamSpec[] = [
  { key: "system", label: "System", min: 0, max: SYSTEMS.length - 1, step: 1, options: SYSTEMS.map((s, i) => ({ value: i, label: s.name.split("  ")[0] })) },
  entry("a", "a (ẋ from x)"),
  entry("b", "b (ẋ from y)"),
  entry("c", "c (ẏ from x)"),
  entry("d", "d (ẏ from y)"),
  { key: "damp", label: "Damping c", min: 0, max: 1, step: 0.05, unit: "s⁻¹", format: (v) => v.toFixed(2) },
  { key: "mu", label: "Nonlinearity μ", min: 0.2, max: 3, step: 0.1, format: (v) => v.toFixed(1) },
];

function makeField(p: Record<string, number>): Field {
  switch (p.system) {
    case 1:
      return (x, y) => [y, -G * Math.sin(x) - p.damp * y];
    case 2:
      return (x, y) => [LV.alpha * x - LV.beta * x * y, LV.delta * x * y - LV.gamma * y];
    case 3:
      return (x, y) => [y, p.mu * (1 - x * x) * y - x];
    default:
      return (x, y) => [p.a * x + p.b * y, p.c * x + p.d * y];
  }
}

function jacobian(p: Record<string, number>, x: number, y: number): Mat {
  switch (p.system) {
    case 1:
      return [0, 1, -G * Math.cos(x), -p.damp];
    case 2:
      return [LV.alpha - LV.beta * y, -LV.beta * x, LV.delta * y, LV.delta * x - LV.gamma];
    case 3:
      return [0, 1, -2 * p.mu * x * y - 1, p.mu * (1 - x * x)];
    default:
      return [p.a, p.b, p.c, p.d];
  }
}

const EQUILIBRIA: Vec[][] = [
  [[0, 0]],
  [-2, -1, 0, 1, 2].map((k): Vec => [k * Math.PI, 0]),
  [[0, 0], [LV.gamma / LV.delta, LV.alpha / LV.beta]],
  [[0, 0]],
];

/** Equilibrium type from the trace and determinant of the Jacobian. */
function classify([a, b, c, d]: Mat): { kind: string; stable: boolean | null } {
  const tau = a + d;
  const det = a * d - b * c;
  const eps = 1e-9 * Math.max(1, Math.abs(a) + Math.abs(b) + Math.abs(c) + Math.abs(d)) ** 2;
  if (Math.abs(det) < eps) return { kind: "degenerate (det 0)", stable: null };
  if (det < 0) return { kind: "saddle", stable: false };
  if (Math.abs(tau) < 1e-9) return { kind: "centre", stable: null };
  const side = tau < 0 ? "stable" : "unstable";
  const disc = tau * tau - 4 * det;
  if (Math.abs(disc) < eps) return { kind: Math.abs(b) + Math.abs(c) < 1e-9 ? `${side} star node` : `${side} degenerate node`, stable: tau < 0 };
  return { kind: `${side} ${disc < 0 ? "spiral" : "node"}`, stable: tau < 0 };
}

function eigen([a, b, c, d]: Mat) {
  const tau = a + d;
  const disc = tau * tau - 4 * (a * d - b * c);
  if (disc >= 0) {
    const s = Math.sqrt(disc);
    return { real: true, l1: (tau + s) / 2, l2: (tau - s) / 2, im: 0 };
  }
  return { real: false, l1: tau / 2, l2: tau / 2, im: Math.sqrt(-disc) / 2 };
}

const fmtEig = (J: Mat) => {
  const e = eigen(J);
  if (!e.real) return `${Math.abs(e.l1) < 1e-9 ? "" : sig(e.l1, 3) + " "}± ${sig(e.im, 3)}i`;
  return Math.abs(e.l1 - e.l2) < 1e-9 ? `${sig(e.l1, 3)} (double)` : `${sig(e.l1, 3)}, ${sig(e.l2, 3)}`;
};

/** Unit eigenvector of J for the real eigenvalue l (null if every direction is one). */
function eigvec([a, b, c, d]: Mat, l: number): Vec | null {
  const v1: Vec = [b, l - a];
  const v2: Vec = [l - d, c];
  const n1 = Math.hypot(v1[0], v1[1]);
  const n2 = Math.hypot(v2[0], v2[1]);
  const v = n1 >= n2 ? v1 : v2;
  const n = Math.max(n1, n2);
  return n < 1e-9 ? null : [v[0] / n, v[1] / n];
}

function rk4(F: Field, x: number, y: number, h: number): Vec {
  const [k1x, k1y] = F(x, y);
  const [k2x, k2y] = F(x + (h / 2) * k1x, y + (h / 2) * k1y);
  const [k3x, k3y] = F(x + (h / 2) * k2x, y + (h / 2) * k2y);
  const [k4x, k4y] = F(x + h * k3x, y + h * k3y);
  return [x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x), y + (h / 6) * (k1y + 2 * k2y + 2 * k3y + k4y)];
}

/** RK4 path from a seed, forward (dir 1) or backward (dir −1), with steps shortened where the flow is fast. */
function trajectory(F: Field, seed: Vec, dir: 1 | -1, box: { x: Vec; y: Vec }): Vec[] {
  const pts: Vec[] = [seed];
  const wx = box.x[1] - box.x[0];
  const wy = box.y[1] - box.y[0];
  const ds = Math.hypot(wx, wy) / 600;
  let [x, y] = seed;
  let t = 0;
  for (let n = 0; n < 4000 && t < 60; n++) {
    const [fx, fy] = F(x, y);
    const speed = Math.hypot(fx, fy);
    if (!(speed > 1e-7)) break;
    const h = Math.min(0.05, ds / speed);
    [x, y] = rk4(F, x, y, dir * h);
    t += h;
    if (!Number.isFinite(x) || !Number.isFinite(y)) break;
    pts.push([x, y]);
    if (x < box.x[0] - wx / 4 || x > box.x[1] + wx / 4 || y < box.y[0] - wy / 4 || y > box.y[1] + wy / 4) break;
  }
  return pts;
}

const DEFAULT_SEEDS: Vec[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7].map((k): Vec => [2.7 * Math.cos(((k + 0.5) * Math.PI) / 4), 2.7 * Math.sin(((k + 0.5) * Math.PI) / 4)]).concat([[1.2, 0], [0, 1.2], [-1.2, 0], [0, -1.2]]),
  [[1, 0], [2.5, 0], [-2, 0], [-6.9, 3.6], [-6.9, 4.6], [6.9, -3.6], [6.9, -4.6], [0, 4.6], [0, -4.6]],
  [[3, 1.5], [3, 1], [3, 0.55], [3, 0.25]],
  [[0.1, 0], [-0.1, 0], [3.3, 5], [-3.3, -5], [3.4, -2], [-3.4, 2]],
];

/** Limit cycle of Van der Pol: amplitude (max |x|) and period, after transients die out. */
function vanDerPolCycle(mu: number) {
  const F: Field = (x, y) => [y, mu * (1 - x * x) * y - x];
  const h = 0.002;
  let [x, y] = [2, 0];
  let t = 0;
  let amp = 0;
  let last = NaN;
  let period = NaN;
  while (t < 80) {
    const [nx, ny] = rk4(F, x, y, h);
    if (t > 40) {
      amp = Math.max(amp, Math.abs(nx));
      if (x < 0 && nx >= 0) {
        const tc = t + (h * -x) / (nx - x);
        if (Number.isFinite(last)) period = tc - last;
        last = tc;
      }
    }
    [x, y] = [nx, ny];
    t += h;
  }
  return { amp, period };
}

interface Tracer {
  x: number;
  y: number;
  age: number;
  life: number;
}

export default function PhasePortraitSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { system: 0, a: -0.5, b: 2, c: -2, d: -0.5, damp: 0.4, mu: 1 });
  const sys = Math.max(0, Math.min(SYSTEMS.length - 1, Math.round(p.system)));
  const S = SYSTEMS[sys];
  const F = makeField({ ...p, system: sys });
  const key = sys === 0 ? `0:${p.a},${p.b},${p.c},${p.d}` : sys === 1 ? `1:${p.damp}` : sys === 3 ? `3:${p.mu}` : "2";
  const [seeds, setSeeds] = useState<{ sys: number; at: Vec }[]>([]);
  const mine = seeds.filter((s) => s.sys === sys);
  const cache = useRef<Map<string, Vec[]>>(new Map());
  const tracers = useRef<{ sys: number; list: Tracer[] }>({ sys: -1, list: [] });
  const cycle = useMemo(() => (sys === 3 ? vanDerPolCycle(p.mu) : null), [sys, p.mu]);

  const eqs = EQUILIBRIA[sys].map((e) => {
    const J = jacobian({ ...p, system: sys }, e[0], e[1]);
    return { at: e, J, ...classify(J) };
  });

  const paths = (seed: Vec): Vec[] => {
    const k = `${key}|${seed[0]},${seed[1]}`;
    let path = cache.current.get(k);
    if (!path) {
      const back = trajectory(F, seed, -1, S).reverse();
      path = back.concat(trajectory(F, seed, 1, S).slice(1));
      if (cache.current.size > 400) cache.current.clear();
      cache.current.set(k, path);
    }
    return path;
  };

  let readouts: { label: string; value: string; accent?: boolean }[];
  if (sys === 0) {
    const J = eqs[0].J;
    readouts = [
      { label: "Trace τ = a + d", value: sig(J[0] + J[3], 3) },
      { label: "Determinant Δ = ad − bc", value: sig(J[0] * J[3] - J[1] * J[2], 3) },
      { label: "Eigenvalues λ", value: fmtEig(J) },
      { label: "Origin", value: eqs[0].kind, accent: true },
    ];
  } else if (sys === 1) {
    const wd2 = G - (p.damp * p.damp) / 4;
    const T = (2 * Math.PI) / Math.sqrt(wd2);
    readouts = [
      { label: "Hanging (0, 0)", value: `${eqs[2].kind}, λ = ${fmtEig(eqs[2].J)}`, accent: true },
      { label: "Inverted (π, 0)", value: `${eqs[3].kind}, λ = ${fmtEig(eqs[3].J)}` },
      { label: "Small-swing period", value: `${sig(T, 3)} s` },
      { label: "Amplitude ratio per swing", value: sig(Math.exp((-p.damp / 2) * T), 3) },
    ];
  } else if (sys === 2) {
    readouts = [
      { label: "Coexistence (3, 2)", value: `${eqs[1].kind}, λ = ${fmtEig(eqs[1].J)}`, accent: true },
      { label: "Extinction (0, 0)", value: `${eqs[0].kind}, λ = ${fmtEig(eqs[0].J)}` },
      { label: "Small-orbit period 2π/√(αγ)", value: sig((2 * Math.PI) / Math.sqrt(LV.alpha * LV.gamma), 3) },
    ];
  } else {
    readouts = [
      { label: "Origin", value: `${eqs[0].kind}, λ = ${fmtEig(eqs[0].J)}`, accent: true },
      { label: "Limit cycle amplitude (max |x|)", value: cycle ? sig(cycle.amp, 3) : "—" },
      { label: "Limit cycle period", value: cycle ? sig(cycle.period, 3) : "—" },
    ];
  }

  return (
    <SimFrame
      title={S.name}
      model="numerical"
      assumptions={[
        "Linear: ẋ = ax + by, ẏ = cx + dy. Pendulum: θ̇ = ω, ω̇ = −(g/L) sin θ − cω with g/L = 4 s⁻². Lotka–Volterra: ẋ = x − 0.5xy, ẏ = 0.25xy − 0.75y (time in arbitrary units). Van der Pol: ẋ = y, ẏ = μ(1 − x²)y − x.",
        "Arrows give the direction of motion only (equal lengths). Trajectories are integrated forward and backward in time with RK4, with shorter steps where the flow is fast.",
        "Equilibria are classified from the eigenvalues of the Jacobian. Where linearisation predicts a centre, the nonlinear terms decide; the pendulum without damping and Lotka–Volterra conserve a quantity, so their orbits really do close.",
      ]}
      specs={SPECS.filter((s) => s.key === "system" || S.keys.includes(s.key))}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      onPointer={(px, py, w, h, kind) => {
        if (kind !== "down") return;
        const ax = axes(w, h, S.x[0], S.x[1], S.y[0], S.y[1]);
        if (px < ax.left || px > ax.left + ax.width || py < ax.top || py > ax.top + ax.height) return;
        const at: Vec = [ax.invX(px), ax.invY(py)];
        setSeeds((s) => [...s.filter((q) => q.sys === sys).slice(-5), { sys, at }]);
      }}
      draw={(ctx, w, h, _t, dt) => {
        const B = S;
        const ax = axes(w, h, B.x[0], B.x[1], B.y[0], B.y[1]);
        drawGrid(ctx, ax, { xLabel: B.xLabel, yLabel: B.yLabel });
        const sx = ax.width / (B.x[1] - B.x[0]);
        const sy = ax.height / (B.y[1] - B.y[0]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();

        // Direction field
        const nx = 21;
        const ny = 15;
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++) {
            const x = B.x[0] + ((i + 0.5) / nx) * (B.x[1] - B.x[0]);
            const y = B.y[0] + ((j + 0.5) / ny) * (B.y[1] - B.y[0]);
            const [fx, fy] = F(x, y);
            const vx = fx * sx;
            const vy = -fy * sy;
            const L = Math.hypot(vx, vy);
            if (!(L > 1e-9)) continue;
            const ux = (vx / L) * 5;
            const uy = (vy / L) * 5;
            arrow(ctx, ax.X(x) - ux, ax.Y(y) - uy, ax.X(x) + ux, ax.Y(y) + uy, "rgba(242,241,238,.2)", 3.5);
          }

        const stroke = (pts: Vec[], color: string, width: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          pts.forEach(([x, y], k) => (k ? ctx.lineTo(ax.X(x), ax.Y(y)) : ctx.moveTo(ax.X(x), ax.Y(y))));
          ctx.stroke();
          ctx.lineWidth = 1;
        };

        // Background trajectories
        for (const s of DEFAULT_SEEDS[sys]) stroke(paths(s), "rgba(242,241,238,.3)", 1);

        // Eigenvector directions at equilibria with real, distinct eigenvalues
        ctx.setLineDash([5, 4]);
        for (const e of eqs) {
          const ev = eigen(e.J);
          if (!ev.real || Math.abs(ev.l1 - ev.l2) < 1e-9 || e.kind.startsWith("degenerate")) continue;
          for (const l of [ev.l1, ev.l2]) {
            const v = eigvec(e.J, l);
            if (!v) continue;
            const px = v[0] * sx;
            const py = -v[1] * sy;
            const n = Math.hypot(px, py);
            const len = sys === 0 ? Math.hypot(ax.width, ax.height) : 46;
            const X0 = ax.X(e.at[0]);
            const Y0 = ax.Y(e.at[1]);
            ctx.strokeStyle = l > 0 ? INK.bad : INK.good;
            ctx.beginPath();
            ctx.moveTo(X0 - (px / n) * len, Y0 - (py / n) * len);
            ctx.lineTo(X0 + (px / n) * len, Y0 + (py / n) * len);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);

        // Clicked trajectories, with an arrowhead showing the direction of travel
        for (const s of mine) {
          const path = paths(s.at);
          stroke(path, INK.accent, 1.8);
          const k = path.findIndex((r) => r[0] === s.at[0] && r[1] === s.at[1]);
          const k1 = Math.min(path.length - 1, k + 12);
          if (k >= 0 && k1 > k) arrow(ctx, ax.X(path[k1 - 1][0]), ax.Y(path[k1 - 1][1]), ax.X(path[k1][0]), ax.Y(path[k1][1]), INK.accent, 7);
          ctx.fillStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(ax.X(s.at[0]), ax.Y(s.at[1]), 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tracers drifting with the flow
        const T = tracers.current;
        const spawn = (): Tracer => ({
          x: B.x[0] + Math.random() * (B.x[1] - B.x[0]),
          y: B.y[0] + Math.random() * (B.y[1] - B.y[0]),
          age: 0,
          life: 2 + Math.random() * 3,
        });
        if (T.sys !== sys) {
          T.sys = sys;
          T.list = Array.from({ length: 140 }, () => {
            const q = spawn();
            q.age = Math.random() * q.life;
            return q;
          });
        }
        ctx.fillStyle = INK.fg;
        for (let n = 0; n < T.list.length; n++) {
          let q = T.list[n];
          if (dt > 0) {
            const [x, y] = rk4(F, q.x, q.y, dt);
            q.x = x;
            q.y = y;
            q.age += dt;
          }
          if (q.age > q.life || !Number.isFinite(q.x) || !Number.isFinite(q.y) || q.x < B.x[0] || q.x > B.x[1] || q.y < B.y[0] || q.y > B.y[1]) {
            q = T.list[n] = spawn();
          }
          ctx.globalAlpha = 0.75 * Math.max(0, Math.min(1, q.age / 0.4, (q.life - q.age) / 0.4));
          ctx.beginPath();
          ctx.arc(ax.X(q.x), ax.Y(q.y), 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        // Equilibria
        for (const e of eqs) {
          const X0 = ax.X(e.at[0]);
          const Y0 = ax.Y(e.at[1]);
          if (X0 < ax.left - 1 || X0 > ax.left + ax.width + 1) continue;
          const col = e.kind === "saddle" ? INK.accent : e.stable === true ? INK.good : e.stable === false ? INK.bad : INK.cool;
          ctx.strokeStyle = col;
          ctx.fillStyle = col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(X0, Y0, 4.5, 0, Math.PI * 2);
          if (e.stable === true) ctx.fill();
          else ctx.stroke();
          ctx.lineWidth = 1;
          const lx = Math.min(X0 + 7, ax.left + ax.width - 4);
          label(ctx, e.kind, lx, Math.max(ax.top + 10, Y0 - 8), col, lx === X0 + 7 ? "left" : "right");
        }
        label(ctx, "click to launch a trajectory", ax.left + ax.width - 6, ax.top + ax.height - 8, INK.fg3, "right");
      }}
    />
  );
}
