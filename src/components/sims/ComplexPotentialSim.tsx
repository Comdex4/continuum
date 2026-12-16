"use client";

import { useRef } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec, type Axes } from "./SimFrame";
import { contour, strokeSegments, niceStep, type ContourSet } from "./contour";

/**
 * One analytic function w(z) = φ + iψ drawn two ways: contours of φ (equipotentials)
 * and ψ (streamlines). A probe checks the Cauchy–Riemann equations by finite differences.
 * Ideal 2D flow with U = 1 and unit body size.
 */

type C = [number, number];
type P = Record<string, number>;

const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cinv = (a: C): C => {
  const d = a[0] * a[0] + a[1] * a[1];
  return [a[0] / d, -a[1] / d];
};
const TAU = 2 * Math.PI;
const theta0 = (x: number, y: number) => {
  const t = Math.atan2(y, x);
  return t < 0 ? t + TAU : t;
};

interface Flow {
  name: string;
  keys: string[];
  /** φ and ψ at (x, y). */
  w: (x: number, y: number, p: P) => C;
  /** dw/dz = u − iv; absent when w is not analytic. */
  dw?: (x: number, y: number, p: P) => C;
  /** Periods of φ and ψ across the branch cut (0 = single valued). */
  period: (p: P) => C;
  /** Contour spacing, or null to choose one from the values in view. */
  step: (p: P) => number | null;
  solid: (x: number, y: number, p: P) => boolean;
  stagnation: (p: P) => C[];
  /** Streamline level index to emphasise (dividing streamline), if any. */
  dividing?: (k: number, p: P, step: number) => boolean;
}

const circ = (p: P) => 4 * Math.PI * p.spin; // Γ for U = a = 1

const FLOWS: Flow[] = [
  {
    name: "Corner flow  w = zⁿ",
    keys: ["n"],
    w: (x, y, p) => {
      const r = Math.hypot(x, y) ** p.n;
      const t = p.n * theta0(x, y);
      return [r * Math.cos(t), r * Math.sin(t)];
    },
    dw: (x, y, p) => {
      const r = p.n * Math.hypot(x, y) ** (p.n - 1);
      const t = (p.n - 1) * theta0(x, y);
      return [r * Math.cos(t), r * Math.sin(t)];
    },
    period: () => [0, 0],
    step: () => null,
    solid: (x, y, p) => theta0(x, y) > Math.PI / p.n + 1e-9,
    stagnation: (p) => (p.n > 1 ? [[0, 0]] : []),
    dividing: (k) => k === 0,
  },
  {
    name: "Source in a stream  w = z + (Q/2π) ln z",
    keys: ["q"],
    w: (x, y, p) => [x + (p.q / TAU) * Math.log(Math.hypot(x, y)), y + (p.q / TAU) * Math.atan2(y, x)],
    dw: (x, y, p) => {
      const i = cinv([x, y]);
      return [1 + (p.q / TAU) * i[0], (p.q / TAU) * i[1]];
    },
    period: (p) => [0, p.q],
    step: () => 0.25,
    solid: () => false,
    stagnation: (p) => [[-p.q / TAU, 0]],
    dividing: (k, p, step) => Math.abs(Math.abs(k * step) - p.q / 2) < 1e-6,
  },
  {
    name: "Vortex  w = (iΓ/2π) ln z,  Γ = 2π",
    keys: [],
    w: (x, y) => [-Math.atan2(y, x), Math.log(Math.hypot(x, y))],
    dw: (x, y) => cmul([0, 1], cinv([x, y])),
    period: () => [TAU, 0],
    step: () => TAU / 24,
    solid: () => false,
    stagnation: () => [],
  },
  {
    name: "Doublet  w = 1/z",
    keys: [],
    w: (x, y) => cinv([x, y]),
    dw: (x, y) => {
      const i = cinv([x, y]);
      const s = cmul(i, i);
      return [-s[0], -s[1]];
    },
    period: () => [0, 0],
    step: () => 0.25,
    solid: () => false,
    stagnation: () => [],
  },
  {
    name: "Cylinder with circulation  w = z + 1/z + (iΓ/2π) ln z",
    keys: ["spin"],
    w: (x, y, p) => {
      const r2 = x * x + y * y;
      const g = circ(p) / TAU;
      return [x + x / r2 - g * Math.atan2(y, x), y - y / r2 + g * Math.log(Math.sqrt(r2))];
    },
    dw: (x, y, p) => {
      const i = cinv([x, y]);
      const s = cmul(i, i);
      const g = circ(p) / TAU;
      return [1 - s[0] - g * i[1], -s[1] + g * i[0]];
    },
    period: (p) => [circ(p), 0],
    step: (p) => (p.spin > 0 ? circ(p) / Math.max(1, Math.round(circ(p) / 0.25)) : 0.25),
    solid: (x, y) => x * x + y * y < 1,
    stagnation: (p) => {
      const s = p.spin;
      if (s <= 1) return [[Math.cos(-Math.asin(s)), Math.sin(-Math.asin(s))], [Math.cos(Math.PI + Math.asin(s)), Math.sin(Math.PI + Math.asin(s))]];
      return [[0, -(s + Math.sqrt(s * s - 1))]];
    },
    dividing: (k) => k === 0,
  },
  {
    name: "Not analytic  φ = x² + y²,  ψ = 2xy",
    keys: [],
    w: (x, y) => [x * x + y * y, 2 * x * y],
    period: () => [0, 0],
    step: () => null,
    solid: () => false,
    stagnation: () => [],
  },
];

const SPECS: ParamSpec[] = [
  { key: "flow", label: "Function", min: 0, max: FLOWS.length - 1, step: 1, options: FLOWS.map((f, i) => ({ value: i, label: f.name.split("  ")[0] })) },
  { key: "n", label: "Corner exponent n", min: 0.5, max: 4, step: 0.1, format: (v) => `n = ${v.toFixed(1)} (${Math.round(180 / v)}° corner)` },
  { key: "q", label: "Source strength Q", min: 0.5, max: 8, step: 0.5, format: (v) => `Q = ${v.toFixed(1)}` },
  { key: "spin", label: "Circulation Γ/(4πUa)", min: 0, max: 1.5, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "px", label: "Probe x", min: -3, max: 3, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "py", label: "Probe y", min: -2, max: 2, step: 0.05, format: (v) => v.toFixed(2) },
];

const YH = 2; // half-height of the view

function view(w: number, h: number): Axes {
  const pad = { l: 44, r: 16, t: 16, b: 30 };
  const XH = (YH * (w - pad.l - pad.r)) / Math.max(1, h - pad.t - pad.b);
  return axes(w, h, -XH, XH, -YH, YH, pad);
}

const cstr = (z: C, s = 3) => `${sig(z[0], s)} ${z[1] < 0 ? "−" : "+"} ${sig(Math.abs(z[1]), s)}i`;

interface Cache {
  key: string;
  phi: ContourSet;
  psi: ContourSet;
  step: number;
  speed: number;
}

interface Tracer {
  x: number;
  y: number;
  age: number;
  life: number;
}

export default function ComplexPotentialSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { flow: 0, n: 2, q: 4, spin: 0.5, px: 1, py: 0.5 });
  const fi = Math.max(0, Math.min(FLOWS.length - 1, Math.round(p.flow)));
  const F = FLOWS[fi];
  const cache = useRef<Cache | null>(null);
  const tracers = useRef<{ key: string; list: Tracer[] }>({ key: "", list: [] });
  const drag = useRef(false);

  // Probe: nudge off the real axis, where the branch cuts lie.
  const x = p.px;
  const y = Math.abs(p.py) < 1e-3 ? (p.py < 0 ? -1e-3 : 1e-3) : p.py;
  const W = F.w(x, y, p);
  const hh = 1e-5;
  const wx1 = F.w(x + hh, y, p);
  const wx0 = F.w(x - hh, y, p);
  const wy1 = F.w(x, y + hh, p);
  const wy0 = F.w(x, y - hh, p);
  const phix = (wx1[0] - wx0[0]) / (2 * hh);
  const psix = (wx1[1] - wx0[1]) / (2 * hh);
  const phiy = (wy1[0] - wy0[0]) / (2 * hh);
  const psiy = (wy1[1] - wy0[1]) / (2 * hh);
  const inside = F.solid(x, y, p);
  const D = F.dw ? F.dw(x, y, p) : null;

  const readouts = [
    { label: "Probe z", value: cstr([x, y], 3) },
    { label: "w = φ + iψ", value: cstr(W, 4) },
    D
      ? { label: "dw/dz = u − iv", value: cstr(D, 4) }
      : { label: "dw/dz", value: "does not exist" },
    D
      ? { label: "Velocity (u, v)", value: inside ? "probe is inside the solid" : `(${sig(D[0], 3)}, ${sig(-D[1], 3)}), speed ${sig(Math.hypot(D[0], D[1]), 3)}` }
      : { label: "(u, v) from φ vs from ψ", value: `(${sig(phix, 3)}, ${sig(phiy, 3)}) vs (${sig(psiy, 3)}, ${sig(-psix, 3)})` },
    { label: "φx − ψy", value: sig(phix - psiy, 2), accent: true },
    { label: "φy + ψx", value: sig(phiy + psix, 2), accent: true },
  ];

  const toData = (px: number, py: number, w: number, h: number) => {
    const ax = view(w, h);
    return [ax.invX(px), ax.invY(py)] as C;
  };

  return (
    <SimFrame
      title={F.name}
      model="exact"
      assumptions={[
        "Ideal two-dimensional flow (inviscid, incompressible, irrotational) with free-stream speed U = 1 and unit body size; φ and ψ are the real and imaginary parts of w(z).",
        "Equipotentials (blue) and streamlines (white) are drawn at the same spacing, so an analytic w gives curvilinear squares. Lines are left out where they crowd together near singular points.",
        "Logarithms use the principal branch; the jump of the multivalued part across the cut on the negative real axis is removed before contouring.",
        "The Cauchy–Riemann residuals come from central differences (step 10⁻⁵) of φ and ψ, so analytic functions show round-off-sized residuals rather than exact zeros. The probe is kept 0.001 off the real axis.",
      ]}
      specs={SPECS.filter((s) => s.key === "flow" || s.key === "px" || s.key === "py" || F.keys.includes(s.key))}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      onPointer={(px, py, w, h, kind) => {
        if (kind === "up") {
          drag.current = false;
          return;
        }
        if (kind === "down") drag.current = true;
        if (!drag.current) return;
        const [zx, zy] = toData(px, py, w, h);
        set("px", Math.round(Math.max(-3, Math.min(3, zx)) * 20) / 20);
        set("py", Math.round(Math.max(-2, Math.min(2, zy)) * 20) / 20);
      }}
      draw={(ctx, w, h, _t, dt) => {
        const ax = view(w, h);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "y" });

        // Contours (cached per function, parameters and canvas size)
        const key = `${fi}|${p.n}|${p.q}|${p.spin}|${w}|${h}`;
        if (!cache.current || cache.current.key !== key) {
          let ni = Math.max(40, Math.round(ax.width / 4));
          let nj = Math.max(30, Math.round(ax.height / 4));
          if (ni % 2 === 1) ni++; // even node counts keep x = 0 and y = 0 between nodes
          if (nj % 2 === 1) nj++;
          const gx = (i: number) => ax.x0 + ((i + 0.5) / ni) * (ax.x1 - ax.x0);
          const gy = (j: number) => ax.y0 + ((j + 0.5) / nj) * (ax.y1 - ax.y0);
          const phi = new Float64Array(ni * nj);
          const psi = new Float64Array(ni * nj);
          const valid = new Uint8Array(ni * nj);
          const speeds: number[] = [];
          const sample: number[] = [];
          for (let j = 0; j < nj; j++)
            for (let i = 0; i < ni; i++) {
              const X = gx(i);
              const Y = gy(j);
              const v = F.w(X, Y, p);
              const id = j * ni + i;
              phi[id] = v[0];
              psi[id] = v[1];
              valid[id] = F.solid(X, Y, p) ? 0 : 1;
              if (valid[id]) {
                sample.push(v[1]);
                if (F.dw) {
                  const d = F.dw(X, Y, p);
                  speeds.push(Math.hypot(d[0], d[1]));
                }
              }
            }
          sample.sort((a, b) => a - b);
          speeds.sort((a, b) => a - b);
          const q = (arr: number[], f: number) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(f * arr.length))] : 1);
          const step = F.step(p) ?? niceStep(Math.max(1e-6, q(sample, 0.95) - q(sample, 0.05)) / 16);
          const [perPhi, perPsi] = F.period(p);
          const pos = (i: number, j: number): C => [ax.X(gx(i)), ax.Y(gy(j))];
          // Corner flows: the positive real axis is a wall; never contour across it.
          const cellOk = fi === 0 ? (i: number, j: number) => !(gy(j) < 0 && gy(j + 1) > 0 && gx(i + 1) > 0) : undefined;
          const opts = { step, maxSpan: 3 * step, valid, cellOk };
          cache.current = {
            key,
            phi: contour(phi, ni, nj, pos, { ...opts, period: perPhi }),
            psi: contour(psi, ni, nj, pos, { ...opts, period: perPsi }),
            step,
            speed: Math.max(0.2, q(speeds, 0.5)),
          };
        }
        const K = cache.current;

        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();

        // Solid regions
        const X0 = ax.X(0);
        const Y0 = ax.Y(0);
        const R = Math.hypot(ax.width, ax.height) * 2;
        ctx.fillStyle = "rgba(242,241,238,.07)";
        if (fi === 0) {
          const end = Math.PI / p.n;
          if (end < TAU - 1e-6) {
            ctx.beginPath();
            ctx.moveTo(X0, Y0);
            ctx.arc(X0, Y0, R, -end, -TAU, true);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = INK.fg2;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(X0 + R, Y0);
          ctx.lineTo(X0, Y0);
          ctx.lineTo(X0 + R * Math.cos(end), Y0 - R * Math.sin(end));
          ctx.stroke();
          ctx.lineWidth = 1;
        } else if (fi === 4) {
          const r = ax.X(1) - X0;
          ctx.beginPath();
          ctx.arc(X0, Y0, r, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = INK.fg2;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.lineWidth = 1;
        }

        strokeSegments(ctx, K.phi, "rgba(157,182,212,.7)", 1);
        strokeSegments(ctx, K.psi, "rgba(242,241,238,.62)", 1);
        if (F.dividing) strokeSegments(ctx, K.psi, INK.accent, 1.8, (k) => F.dividing!(k, p, K.step));

        // Tracers moving with the velocity u − iv = dw/dz
        if (F.dw) {
          const T = tracers.current;
          const tkey = `${fi}|${w}|${h}`;
          const spawn = (): Tracer => ({ x: ax.x0 + Math.random() * (ax.x1 - ax.x0), y: ax.y0 + Math.random() * (ax.y1 - ax.y0), age: 0, life: 2 + Math.random() * 3 });
          if (T.key !== tkey) {
            T.key = tkey;
            T.list = Array.from({ length: 160 }, () => {
              const s = spawn();
              s.age = Math.random() * s.life;
              return s;
            });
          }
          const scale = 0.9 / K.speed;
          ctx.fillStyle = INK.fg;
          for (let n = 0; n < T.list.length; n++) {
            let s = T.list[n];
            let ok = true;
            if (dt > 0) {
              const d1 = F.dw(s.x, s.y, p);
              const hstep = dt * scale;
              const mx = s.x + 0.5 * hstep * d1[0];
              const my = s.y - 0.5 * hstep * d1[1];
              const d2 = F.dw(mx, my, p);
              const sp = Math.hypot(d2[0], d2[1]);
              if (!(sp * hstep < 0.25)) ok = false;
              s.x += hstep * d2[0];
              s.y -= hstep * d2[1];
              s.age += dt;
            }
            if (!ok || s.age > s.life || !(s.x > ax.x0 && s.x < ax.x1 && s.y > ax.y0 && s.y < ax.y1) || F.solid(s.x, s.y, p)) {
              s = T.list[n] = spawn();
              if (F.solid(s.x, s.y, p)) s.age = s.life; // try again next frame
            }
            ctx.globalAlpha = 0.85 * Math.max(0, Math.min(1, s.age / 0.4, (s.life - s.age) / 0.4));
            ctx.beginPath();
            ctx.arc(ax.X(s.x), ax.Y(s.y), 1.6, 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // Singular points and stagnation points
        if (fi >= 1 && fi <= 3) {
          ctx.fillStyle = INK.fg;
          ctx.beginPath();
          ctx.arc(X0, Y0, 3, 0, TAU);
          ctx.fill();
        }
        for (const s of F.stagnation(p)) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(ax.X(s[0]), ax.Y(s[1]), 5, 0, TAU);
          ctx.stroke();
          ctx.lineWidth = 1;
        }

        // Probe: a small cross along the local φ and ψ gradients
        const PX = ax.X(x);
        const PY = ax.Y(y);
        const g1: C = [phix, phiy];
        const g2: C = [psix, psiy];
        for (const [g, col] of [[g1, INK.cool], [g2, INK.fg]] as const) {
          const n = Math.hypot(g[0], g[1]);
          if (!(n > 0) || !Number.isFinite(n)) continue;
          // contour direction is perpendicular to the gradient
          const tx = -g[1] / n;
          const ty = g[0] / n;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(PX - 14 * tx, PY + 14 * ty);
          ctx.lineTo(PX + 14 * tx, PY - 14 * ty);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(PX, PY, 3.5, 0, TAU);
        ctx.fill();
        ctx.restore();

        label(ctx, "— ψ = const (streamlines)", ax.left + 8, ax.top + 12, INK.fg2);
        label(ctx, "— φ = const (equipotentials)", ax.left + 8, ax.top + 26, INK.cool);
        if (F.stagnation(p).length) label(ctx, "○ stagnation point", ax.left + 8, ax.top + 40, INK.accent);
        label(ctx, "drag to move the probe", ax.left + ax.width - 6, ax.top + ax.height - 8, INK.fg3, "right");
      }}
    />
  );
}
