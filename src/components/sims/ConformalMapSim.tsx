"use client";

import { useMemo, useRef } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { contour, strokeSegments, type ContourSet } from "./contour";

/**
 * The Joukowski map z = ζ + 1/ζ (c = 1). Left: the ζ-plane with a circle through the
 * critical point ζ = 1; right: its image, an airfoil with a sharp trailing edge.
 * Grid view shows angle preservation; streamline view carries ideal flow past the
 * circle (with circulation) over to the airfoil.
 */

type C = [number, number];

const add = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
const sub = (a: C, b: C): C => [a[0] - b[0], a[1] - b[1]];
const mul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const scl = (a: C, k: number): C => [a[0] * k, a[1] * k];
const inv = (a: C): C => {
  const d = a[0] * a[0] + a[1] * a[1];
  return [a[0] / d, -a[1] / d];
};
const expi = (t: number): C => [Math.cos(t), Math.sin(t)];
const cabs = (a: C) => Math.hypot(a[0], a[1]);
const csqrt = (a: C): C => {
  const r = cabs(a);
  const re = Math.sqrt((r + a[0]) / 2);
  const im = Math.sqrt(Math.max(0, (r - a[0]) / 2));
  return [re, a[1] < 0 ? -im : im];
};
/** Joukowski map. */
const J = (z: C): C => add(z, inv(z));
/** dz/dζ. */
const dJ = (z: C): C => sub([1, 0], inv(mul(z, z)));
const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;

const SPECS: ParamSpec[] = [
  { key: "view", label: "Show", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Grid and probe" }, { value: 1, label: "Streamlines" }] },
  { key: "eps", label: "Thickness shift ε", min: 0, max: 0.25, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "m", label: "Camber shift m", min: 0, max: 0.2, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "alpha", label: "Angle of attack α", min: -5, max: 15, step: 0.5, unit: "°", format: (v) => `${v.toFixed(1)}°` },
  { key: "kutta", label: "Circulation Γ/Γ_Kutta", min: 0, max: 1.5, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "px", label: "Probe Re ζ", min: -2, max: 2, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "py", label: "Probe Im ζ", min: -2, max: 2, step: 0.01, format: (v) => v.toFixed(2) },
];

/** Chord, thickness and camber of the mapped circle, measured in the chord-line frame. */
function measure(mu: C, a: number, beta: number) {
  const N = 1440;
  const pts: C[] = [];
  for (let k = 0; k <= N; k++) pts.push(J(add(mu, scl(expi(-beta + (TAU * k) / N), a))));
  const te = pts[0];
  let iLE = 0;
  let chord = 0;
  pts.forEach((p, k) => {
    const d = cabs(sub(p, te));
    if (d > chord) {
      chord = d;
      iLE = k;
    }
  });
  const le = pts[iLE];
  const u = scl(sub(te, le), 1 / chord); // unit vector LE → TE
  const frame = (p: C): C => {
    const d = sub(p, le);
    return [d[0] * u[0] + d[1] * u[1], d[1] * u[0] - d[0] * u[1]]; // (s, n): n > 0 on the upper side
  };
  const upper = pts.slice(0, iLE + 1).map(frame).reverse(); // LE → TE
  const lower = pts.slice(iLE).map(frame); // LE → TE
  const at = (branch: C[], s: number) => {
    for (let k = 1; k < branch.length; k++) {
      const [s0, n0] = branch[k - 1];
      const [s1, n1] = branch[k];
      if ((s0 - s) * (s1 - s) <= 0 && s1 !== s0) return n0 + ((s - s0) / (s1 - s0)) * (n1 - n0);
    }
    return NaN;
  };
  let thick = 0;
  let camber = 0;
  for (let k = 1; k < 200; k++) {
    const s = (chord * k) / 200;
    const nu = at(upper, s);
    const nl = at(lower, s);
    if (!Number.isFinite(nu) || !Number.isFinite(nl)) continue;
    thick = Math.max(thick, nu - nl);
    if (Math.abs((nu + nl) / 2) > Math.abs(camber)) camber = (nu + nl) / 2;
  }
  return { chord, tc: thick / chord, camber: camber / chord, outline: pts };
}

interface Layout {
  cx: number;
  cy: number;
  s: number;
  left: number;
  width: number;
}

function layout(w: number, h: number) {
  const gap = 14;
  const pw = (w - gap) / 2;
  const ph = h - 22;
  const zeta: Layout = { cx: pw / 2, cy: 18 + ph / 2, s: Math.min(pw / 4.2, ph / 4.2), left: 0, width: pw };
  const zp: Layout = { cx: pw + gap + pw / 2, cy: 18 + ph / 2, s: Math.min(pw / 6.6, ph / 4.6), left: pw + gap, width: pw };
  return { zeta, zp, h };
}

const toPx = (L: Layout, p: C): C => [L.cx + p[0] * L.s, L.cy - p[1] * L.s];
const fromPx = (L: Layout, x: number, y: number): C => [(x - L.cx) / L.s, (L.cy - y) / L.s];

interface Tracer {
  z: C; // position in the ζ-plane
  age: number;
  life: number;
}

export default function ConformalMapSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { view: 0, eps: 0.1, m: 0, alpha: 5, kutta: 1, px: -0.6, py: 1.2 });
  const streams = p.view === 1;
  const mu: C = [-p.eps, p.m];
  const a = Math.hypot(1 + p.eps, p.m);
  const beta = Math.atan2(p.m, 1 + p.eps);
  const al = p.alpha * DEG;
  const gammaK = 4 * Math.PI * a * Math.sin(al + beta); // V = 1
  const gamma = p.kutta * gammaK;
  const shape = useMemo(() => measure([-p.eps, p.m], Math.hypot(1 + p.eps, p.m), Math.atan2(p.m, 1 + p.eps)), [p.eps, p.m]);
  const cache = useRef<{ key: string; zeta: ContourSet; z: ContourSet } | null>(null);
  const tracers = useRef<{ key: string; list: Tracer[] }>({ key: "", list: [] });
  const drag = useRef(false);

  // Probe and the local behaviour of the map there
  const zp: C = [p.px, p.py];
  const fp = dJ(zp);
  const d = 1e-6;
  const f0 = J(zp);
  const e1 = sub(J(add(zp, [d, 0])), f0);
  const e2 = sub(J(add(zp, [0, d])), f0);
  const imgAngle = Math.abs(Math.atan2(e1[0] * e2[1] - e1[1] * e2[0], e1[0] * e2[0] + e1[1] * e2[1])) / DEG;
  const critical = cabs(fp) < 1e-9;

  // Rear stagnation point on the circle: sin(θ − α) = −Γ/(4πaV)
  const sArg = -gamma / (4 * Math.PI * a);
  const thRear = Math.abs(sArg) <= 1 ? al + Math.asin(sArg) : NaN;
  const thFront = Math.abs(sArg) <= 1 ? al + Math.PI - Math.asin(sArg) : NaN;
  const kuttaMet = Math.abs(p.kutta - 1) < 1e-9 || Math.abs(gammaK) < 1e-12;
  const rearVsTE = Math.atan2(Math.sin(thRear + beta), Math.cos(thRear + beta)); // > 0: above the edge on the circle

  const shapeText = `${sig(shape.chord, 3)}, ${(shape.tc * 100).toFixed(1)}%, ${(Math.round(shape.camber * 1000) / 10 + 0).toFixed(1)}%`;
  const readouts = streams
    ? [
        { label: "Γ_Kutta = 4πaV sin(α + β)", value: sig(gammaK, 3) },
        { label: "Circulation Γ", value: sig(gamma, 3) },
        { label: "Lift coefficient 2Γ/(V·chord)", value: sig((2 * gamma) / shape.chord, 3), accent: true },
        {
          label: "Trailing edge",
          value: kuttaMet ? "smooth flow-off (Kutta condition)" : `infinite speed; rear stagnation point on the ${rearVsTE > 0 ? "upper" : "lower"} surface`,
        },
        { label: "Chord, thickness, camber", value: shapeText },
      ]
    : [
        { label: "Probe ζ", value: `${sig(zp[0], 3)} ${zp[1] < 0 ? "−" : "+"} ${sig(Math.abs(zp[1]), 3)}i` },
        { label: "|f′(ζ)| (local scale)", value: sig(cabs(fp), 3) },
        { label: "arg f′(ζ) (local turn)", value: critical ? "undefined" : `${(Math.atan2(fp[1], fp[0]) / DEG).toFixed(1)}°` },
        { label: "Image of the right angle", value: `${imgAngle.toFixed(1)}°${critical ? " (critical point: f′ = 0)" : ""}`, accent: true },
        { label: "Chord, thickness, camber", value: shapeText },
        { label: "Circle centre μ, radius a", value: `${sig(mu[0], 3)} + ${sig(mu[1], 3)}i, ${a.toFixed(3)}` },
      ];

  const visible = SPECS.filter((s) => (streams ? s.key !== "px" && s.key !== "py" : s.key !== "alpha" && s.key !== "kutta"));

  return (
    <SimFrame
      title={streams ? "Joukowski airfoil: streamlines" : "Joukowski map z = ζ + 1/ζ"}
      model="exact"
      assumptions={[
        "Joukowski map z = ζ + 1/ζ with mapping constant c = 1, so lengths are in units of c and the chord is about 4. The circle has centre μ = −ε + im and passes through the critical point ζ = 1, whose image is the sharp trailing edge.",
        "Streamlines: ideal flow past the circle, w = V(ζ′e^{−iα} + a²e^{iα}/ζ′) + (iΓ/2π) ln ζ′ with ζ′ = ζ − μ and V = 1, carried to the z-plane by the map. Γ is clockwise-positive.",
        "Lift from Kutta–Joukowski, L′ = ρVΓ, so C_L = 2Γ/(V·chord). Ideal flow has no viscosity, hence no drag and no stall; real airfoils fall short of this lift by roughly 10% before stall.",
        "Chord, thickness and camber are measured on the mapped shape, from the trailing edge to the farthest point of the nose and perpendicular to that line.",
      ]}
      specs={visible}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      height={360}
      onPointer={(x, y, w, h, kind) => {
        if (kind === "up") {
          drag.current = false;
          return;
        }
        if (streams) return;
        if (kind === "down") drag.current = true;
        if (!drag.current) return;
        const L = layout(w, h);
        let q: C;
        if (x < L.zp.left) q = fromPx(L.zeta, x, y);
        else {
          // Pick the preimage outside the circle.
          const z = fromPx(L.zp, x, y);
          const r = csqrt(sub(mul(z, z), [4, 0]));
          const c1 = scl(add(z, r), 0.5);
          const c2 = scl(sub(z, r), 0.5);
          q = cabs(sub(c1, mu)) >= cabs(sub(c2, mu)) ? c1 : c2;
        }
        set("px", Math.round(Math.max(-2, Math.min(2, q[0])) * 100) / 100);
        set("py", Math.round(Math.max(-2, Math.min(2, q[1])) * 100) / 100);
      }}
      draw={(ctx, w, h, _t, dt) => {
        const L = layout(w, h);
        const panels = [L.zeta, L.zp];
        const line = (P: Layout, pts: C[], color: string, width = 1, map = false) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          pts.forEach((q, k) => {
            const [X, Y] = toPx(P, map ? J(q) : q);
            if (k) ctx.lineTo(X, Y);
            else ctx.moveTo(X, Y);
          });
          ctx.stroke();
          ctx.lineWidth = 1;
        };

        // Panel frames and axes
        for (const P of panels) {
          ctx.strokeStyle = INK.line;
          ctx.strokeRect(P.left + 0.5, 18.5, P.width - 1, h - 19);
          ctx.strokeStyle = INK.line2;
          ctx.beginPath();
          ctx.moveTo(P.left, P.cy);
          ctx.lineTo(P.left + P.width, P.cy);
          ctx.moveTo(P.cx, 18);
          ctx.lineTo(P.cx, h);
          ctx.stroke();
        }
        label(ctx, "ζ-plane (circle)", L.zeta.left + 4, 11, INK.fg2);
        label(ctx, "z-plane: z = ζ + 1/ζ", L.zp.left + 4, 11, INK.fg2);

        const circle: C[] = shape.outline.map((_, k) => add(mu, scl(expi(-beta + (TAU * k) / (shape.outline.length - 1)), a)));
        for (const P of panels) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(P.left + 1, 19, P.width - 2, h - 20);
          ctx.clip();
          const onZ = P === L.zp;

          if (!streams) {
            // Polar grid about the circle's centre, outside the circle, and its image
            for (const r of [1.2, 1.45, 1.75, 2.1, 2.6, 3.3]) {
              const ring: C[] = [];
              for (let k = 0; k <= 240; k++) ring.push(add(mu, scl(expi((TAU * k) / 240), a * r)));
              line(P, ring, "rgba(242,241,238,.4)", 1, onZ);
            }
            for (let k = 0; k < 24; k++) {
              const ray: C[] = [];
              for (let j = 0; j <= 80; j++) ray.push(add(mu, scl(expi(-beta + (TAU * k) / 24), a * (1 + (3.6 * j) / 80))));
              line(P, ray, "rgba(157,182,212,.55)", 1, onZ);
            }
          } else {
            const key = `${p.eps}|${p.m}|${p.alpha}|${p.kutta}`;
            if (!cache.current || cache.current.key !== key) {
              const ni = 361;
              const nj = 120;
              const R = 5;
              const rr = (j: number) => a * (R / a) ** (j / (nj - 1));
              const th = (i: number) => (TAU * i) / (ni - 1);
              const vals = new Float64Array(ni * nj);
              for (let j = 0; j < nj; j++)
                for (let i = 0; i < ni; i++) {
                  const r = rr(j);
                  vals[j * ni + i] = (r - (a * a) / r) * Math.sin(th(i) - al) + (gamma / TAU) * Math.log(r);
                }
              const pos = (i: number, j: number): C => add(mu, scl(expi(th(i)), rr(j)));
              const set0 = contour(vals, ni, nj, pos, { step: 0.2, offset: (gamma / TAU) * Math.log(a) });
              const mapped: number[] = [];
              for (let k = 0; k < set0.segs.length; k += 2) {
                const zz = J([set0.segs[k], set0.segs[k + 1]]);
                mapped.push(zz[0], zz[1]);
              }
              cache.current = { key, zeta: set0, z: { segs: mapped, level: set0.level } };
            }
            const S = onZ ? cache.current.z : cache.current.zeta;
            const px: number[] = new Array(S.segs.length);
            for (let k = 0; k < S.segs.length; k += 2) {
              const [X, Y] = toPx(P, [S.segs[k], S.segs[k + 1]]);
              px[k] = X;
              px[k + 1] = Y;
            }
            const set1 = { segs: px, level: S.level };
            strokeSegments(ctx, set1, "rgba(242,241,238,.5)", 1, (k) => k !== 0);
            strokeSegments(ctx, set1, INK.accent, 1.6, (k) => k === 0);
          }

          // Body
          ctx.fillStyle = "rgba(242,241,238,.1)";
          ctx.beginPath();
          circle.forEach((q, k) => {
            const [X, Y] = toPx(P, onZ ? J(q) : q);
            if (k) ctx.lineTo(X, Y);
            else ctx.moveTo(X, Y);
          });
          ctx.closePath();
          ctx.fill();
          line(P, circle, INK.fg, 2, onZ);

          // Critical points ζ = ±1 and their images z = ±2
          for (const c of [1, -1]) {
            const [X, Y] = toPx(P, onZ ? [2 * c, 0] : [c, 0]);
            ctx.strokeStyle = INK.bad;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(X - 4, Y - 4);
            ctx.lineTo(X + 4, Y + 4);
            ctx.moveTo(X - 4, Y + 4);
            ctx.lineTo(X + 4, Y - 4);
            ctx.stroke();
            ctx.lineWidth = 1;
          }

          if (streams) {
            // Stagnation points
            for (const t of [thRear, thFront]) {
              if (!Number.isFinite(t)) continue;
              const q = add(mu, scl(expi(t), a));
              const [X, Y] = toPx(P, onZ ? J(q) : q);
              ctx.strokeStyle = INK.accent;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(X, Y, 4.5, 0, TAU);
              ctx.stroke();
              ctx.lineWidth = 1;
            }
          } else {
            // Probe: a right-angled cross and its image
            const arm = 0.18;
            const h1: C[] = [];
            const h2: C[] = [];
            for (let k = 0; k <= 30; k++) {
              const s = -arm + (2 * arm * k) / 30;
              h1.push(add(zp, [s, 0]));
              h2.push(add(zp, [0, s]));
            }
            line(P, h1, INK.accent, 2, onZ);
            line(P, h2, INK.good, 2, onZ);
            const [X, Y] = toPx(P, onZ ? J(zp) : zp);
            ctx.fillStyle = INK.fg;
            ctx.beginPath();
            ctx.arc(X, Y, 3, 0, TAU);
            ctx.fill();
          }
          ctx.restore();
        }

        if (streams) {
          // Tracers: integrated in the ζ-plane at the z-plane speed, drawn in the z-plane
          const P = L.zp;
          const T = tracers.current;
          const tkey = `${w}|${h}|${p.eps}|${p.m}`;
          const view = { x: (P.width / 2 - 2) / P.s, y: (h / 2 - 12) / P.s };
          const spawn = (): Tracer => {
            const z: C = [(Math.random() * 2 - 1) * view.x, (Math.random() * 2 - 1) * view.y];
            const r = csqrt(sub(mul(z, z), [4, 0]));
            const c1 = scl(add(z, r), 0.5);
            const c2 = scl(sub(z, r), 0.5);
            const q = cabs(sub(c1, mu)) >= cabs(sub(c2, mu)) ? c1 : c2;
            const ok = cabs(sub(q, mu)) > a * 1.002;
            return { z: q, age: ok ? 0 : 1, life: ok ? 2.5 + Math.random() * 3 : 0 };
          };
          if (T.key !== tkey) {
            T.key = tkey;
            T.list = Array.from({ length: 170 }, () => {
              const s = spawn();
              s.age = Math.random() * s.life;
              return s;
            });
          }
          const vel = (q: C): C => {
            // dζ/dt = conj(dw/dζ) / |dz/dζ|²
            const zq = sub(q, mu);
            const iz = inv(zq);
            const W = add(add(expi(-al), scl(mul(expi(al), mul(iz, iz)), -a * a)), scl(mul([0, 1], iz), gamma / TAU));
            const fpq = dJ(q);
            const m2 = fpq[0] * fpq[0] + fpq[1] * fpq[1];
            return [W[0] / m2, -W[1] / m2];
          };
          ctx.save();
          ctx.beginPath();
          ctx.rect(P.left + 1, 19, P.width - 2, h - 20);
          ctx.clip();
          ctx.fillStyle = INK.fg;
          for (let n = 0; n < T.list.length; n++) {
            const s = T.list[n];
            let ok = s.age < s.life;
            if (ok && dt > 0) {
              const k = dt * 1.2;
              const v1 = vel(s.z);
              const mid = add(s.z, scl(v1, k / 2));
              const v2 = vel(mid);
              const next = add(s.z, scl(v2, k));
              const jump = cabs(sub(J(next), J(s.z)));
              if (!(jump < 0.25) || cabs(sub(next, mu)) < a) ok = false;
              else s.z = next;
              s.age += dt;
            }
            const zz = J(s.z);
            if (!ok || Math.abs(zz[0]) > view.x || Math.abs(zz[1]) > view.y) {
              T.list[n] = spawn();
              continue;
            }
            const [X, Y] = toPx(P, zz);
            ctx.globalAlpha = 0.85 * Math.max(0, Math.min(1, s.age / 0.4, (s.life - s.age) / 0.4));
            ctx.beginPath();
            ctx.arc(X, Y, 1.6, 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.restore();
        }

        if (!streams) label(ctx, "drag the probe in either plane", w - 6, h - 6, INK.fg3, "right");
      }}
    />
  );
}
