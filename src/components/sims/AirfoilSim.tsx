"use client";

import { useMemo, useRef } from "react";
import { SimFrame, useParams, label, INK, sig, diverge, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Inviscid potential flow around a Joukowski airfoil, with circulation set by
 * the Kutta condition. Everything here is an exact solution of the ideal-flow
 * equations: the circle-plane flow is a uniform stream + doublet + vortex,
 * mapped conformally by z = ζ + 1/ζ.
 */

type C = [number, number];
const add = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
const sub = (a: C, b: C): C => [a[0] - b[0], a[1] - b[1]];
const mul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a: C, b: C): C => {
  const d = b[0] * b[0] + b[1] * b[1] || 1e-12;
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
const abs = (a: C) => Math.hypot(a[0], a[1]);
const conj = (a: C): C => [a[0], -a[1]];
const expi = (t: number): C => [Math.cos(t), Math.sin(t)];
const sqrtC = (a: C): C => {
  const r = Math.sqrt(abs(a));
  const t = Math.atan2(a[1], a[0]) / 2;
  return [r * Math.cos(t), r * Math.sin(t)];
};

const SPECS: ParamSpec[] = [
  { key: "alpha", label: "Angle of attack α", min: -6, max: 18, step: 0.25, format: (v) => `${v.toFixed(2)}°` },
  { key: "camber", label: "Camber (h/c)", min: 0, max: 0.08, step: 0.005, format: (v) => `${(v * 100).toFixed(1)}%` },
  { key: "thickness", label: "Thickness (t/c)", min: 0.04, max: 0.2, step: 0.005, format: (v) => `${(v * 100).toFixed(1)}%` },
];

function setup(alphaDeg: number, camber: number, thickness: number) {
  const eps = thickness / 1.3;
  const m = 2 * camber;
  const mu: C = [-eps, m];
  const a = abs(sub([1, 0], mu));
  const beta = Math.atan2(m, 1 + eps);
  const alpha = (alphaDeg * Math.PI) / 180;
  const V = 1;
  const Gamma = 4 * Math.PI * a * V * Math.sin(alpha + beta);
  const eNeg = expi(-alpha);
  const ePos = expi(alpha);
  const a2 = a * a;
  /** dF/dζ in the circle plane. */
  const W = (zeta: C): C => {
    const d = sub(zeta, mu);
    const dd = mul(d, d);
    const term1: C = [V * eNeg[0], V * eNeg[1]];
    const term2 = div([V * a2 * ePos[0], V * a2 * ePos[1]], dd);
    const term3 = div([0, Gamma / (2 * Math.PI)], d);
    return add(sub(term1, term2), term3);
  };
  const J = (zeta: C): C => sub([1, 0], div([1, 0], mul(zeta, zeta)));
  const toZ = (zeta: C): C => add(zeta, div([1, 0], zeta));
  /** Inverse map, choosing the root outside the circle. Returns null inside the airfoil. */
  const toZeta = (z: C): C | null => {
    const s = sqrtC(sub(mul(z, z), [4, 0]));
    const r1: C = [(z[0] + s[0]) / 2, (z[1] + s[1]) / 2];
    const r2: C = [(z[0] - s[0]) / 2, (z[1] - s[1]) / 2];
    const o1 = abs(sub(r1, mu)) >= a * 0.999;
    const o2 = abs(sub(r2, mu)) >= a * 0.999;
    if (o1 && o2) return abs(r1) > abs(r2) ? r1 : r2;
    if (o1) return r1;
    if (o2) return r2;
    return null;
  };
  /** Physical complex velocity w = u − iv. */
  const w = (zeta: C): C => div(W(zeta), J(zeta));
  // Surface
  const surface: { z: C; cp: number; theta: number }[] = [];
  const thetaTE = -beta;
  for (let i = 0; i <= 360; i++) {
    const th = thetaTE + (i / 360) * Math.PI * 2;
    const zeta = add(mu, [a * Math.cos(th), a * Math.sin(th)]);
    const z = toZ(zeta);
    let cp = 1 - (abs(w(zeta)) / V) ** 2;
    if (i === 0 || i === 360 || !Number.isFinite(cp)) cp = NaN; // trailing edge: finite by Kutta, skip the 0/0
    surface.push({ z, cp, theta: th });
  }
  const te: C = [2, 0];
  let le = te;
  for (const s of surface) if (abs(sub(s.z, te)) > abs(sub(le, te))) le = s.z;
  const chord = abs(sub(le, te));
  const CL = (2 * Gamma) / (V * chord);
  return { mu, a, beta, alpha, Gamma, W, J, w, toZ, toZeta, surface, chord, CL, le, te };
}

export default function AirfoilSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { alpha: 5, camber: 0.04, thickness: 0.12 });
  const model = useMemo(() => setup(p.alpha, p.camber, p.thickness), [p.alpha, p.camber, p.thickness]);
  const fieldCache = useRef<{ key: string; img: HTMLCanvasElement; w: number; h: number } | null>(null);
  const particles = useRef<C[] | null>(null);

  // Streamlines, integrated in the circle plane (streamlines are preserved by conformal maps).
  const streamlines = useMemo(() => {
    const lines: C[][] = [];
    const rot = expi(model.alpha);
    for (let k = -14; k <= 14; k++) {
      const y = k * 0.17;
      const z0 = mul([-4.5, y], rot);
      let zeta = model.toZeta(z0);
      if (!zeta) continue;
      const pts: C[] = [];
      for (let s = 0; s < 900; s++) {
        const z = model.toZ(zeta);
        pts.push(z);
        if (z[0] * Math.cos(model.alpha) + z[1] * Math.sin(model.alpha) > 5) break;
        const v = conj(model.W(zeta));
        const n = abs(v) || 1;
        const h = 0.02;
        const mid = add(zeta, [(v[0] / n) * h * 0.5, (v[1] / n) * h * 0.5]);
        const v2 = conj(model.W(mid));
        const n2 = abs(v2) || 1;
        const next = add(zeta, [(v2[0] / n2) * h, (v2[1] / n2) * h]);
        if (abs(sub(next, model.mu)) < model.a * 1.001) break; // the stagnation streamline splits here
        zeta = next;
      }
      lines.push(pts);
    }
    return lines;
  }, [model]);

  const alphaL0 = (-model.beta * 180) / Math.PI;
  const thin = 2 * Math.PI * (p.alpha * Math.PI / 180);

  return (
    <SimFrame
      title="Joukowski airfoil · potential flow"
      model="exact"
      height={420}
      assumptions={[
        "Inviscid, incompressible, irrotational flow (ideal flow) in two dimensions.",
        "Circulation fixed by the Kutta condition: flow leaves the sharp trailing edge smoothly.",
        "No boundary layer, so no viscous drag and no stall: real airfoils stall near 12–16°.",
        "C_L = 2Γ/(Vc) from the Kutta–Joukowski theorem, L′ = ρVΓ.",
        "Thickness and camber are approximate for the Joukowski family (t/c ≈ 1.3ε, h/c ≈ m/2).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Lift coefficient C_L", value: sig(model.CL, 3), accent: true },
        { label: "Thin-airfoil 2πα", value: sig(thin, 3) },
        { label: "Zero-lift angle α_L0", value: `${alphaL0.toFixed(2)}°` },
        { label: "Lift at 50 m/s, c = 1.5 m", value: `${sig(0.5 * 1.225 * 50 * 50 * 1.5 * model.CL / 1000, 3)} kN/m` },
        { label: "Status", value: p.alpha > 14 ? "Real wing: stalled" : p.alpha > 11 ? "Near stall (real wing)" : "Attached (ideal)" },
      ]}
      draw={(ctx, w, h, _t, dt) => {
        const plotH = Math.round(h * 0.68);
        const scale = Math.min(w / 6.2, plotH / 3.2);
        const cx = w / 2 + 0.1 * scale;
        const cy = plotH / 2 + 4;
        // Display rotates the frame so the freestream is horizontal and the airfoil pitches up.
        const rot = expi(-model.alpha);
        const toScreen = (z: C): [number, number] => {
          const r = mul(z, rot);
          return [cx + r[0] * scale, cy - r[1] * scale];
        };
        const fromScreen = (sx: number, sy: number): C => mul([(sx - cx) / scale, -(sy - cy) / scale], expi(model.alpha));

        // Pressure field shading (cached per parameter set and size).
        const key = `${p.alpha}|${p.camber}|${p.thickness}|${w}|${h}`;
        if (!fieldCache.current || fieldCache.current.key !== key) {
          const off = document.createElement("canvas");
          const gw = 160;
          const gh = Math.round((gw * plotH) / w);
          off.width = gw;
          off.height = gh;
          const octx = off.getContext("2d")!;
          const img = octx.createImageData(gw, gh);
          for (let j = 0; j < gh; j++)
            for (let i = 0; i < gw; i++) {
              const z = fromScreen(((i + 0.5) / gw) * w, ((j + 0.5) / gh) * plotH);
              const zeta = model.toZeta(z);
              const idx = (j * gw + i) * 4;
              if (!zeta) {
                img.data[idx + 3] = 0;
                continue;
              }
              const cp = 1 - abs(model.w(zeta)) ** 2;
              const col = diverge(Math.max(-1, Math.min(1, -cp * 0.6)), 1).match(/\d+/g)!.map(Number);
              img.data[idx] = col[0];
              img.data[idx + 1] = col[1];
              img.data[idx + 2] = col[2];
              img.data[idx + 3] = 110;
            }
          octx.putImageData(img, 0, 0);
          fieldCache.current = { key, img: off, w, h };
        }
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(fieldCache.current.img, 0, 0, w, plotH);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, plotH);
        ctx.clip();
        // Streamlines
        ctx.strokeStyle = "rgba(255,255,255,.22)";
        ctx.lineWidth = 1;
        for (const line of streamlines) {
          ctx.beginPath();
          line.forEach((z, i) => {
            const [x, y] = toScreen(z);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
        }

        // Particles advected by the exact velocity field.
        if (!particles.current) particles.current = [];
        const P = particles.current;
        while (P.length < 220) {
          const y = (Math.random() * 2 - 1) * 1.6;
          const x = -3.2 + Math.random() * (P.length < 200 && P.length > 0 ? 6.4 : 0.2);
          const z = fromScreen(cx + x * scale, cy - y * scale);
          const zeta = model.toZeta(z);
          if (zeta) P.push(zeta);
        }
        ctx.fillStyle = "rgba(157,182,212,.85)";
        for (let i = 0; i < P.length; i++) {
          let zeta = P[i];
          for (let k = 0; k < 2; k++) {
            const step = (zz: C) => {
              const v = conj(model.w(zz)); // dz/dt
              return div(v, model.J(zz)); // dζ/dt
            };
            const k1 = step(zeta);
            const mid = add(zeta, [k1[0] * dt * 0.35 * 0.5, k1[1] * dt * 0.35 * 0.5]);
            const k2 = step(mid);
            const nz: C = add(zeta, [k2[0] * dt * 0.35, k2[1] * dt * 0.35]);
            if (!Number.isFinite(nz[0]) || abs(k2) > 50) break;
            zeta = nz;
          }
          const [sx, sy] = toScreen(model.toZ(zeta));
          if (sx > w + 10 || sx < -20 || sy < -20 || sy > plotH + 20 || abs(sub(zeta, model.mu)) < model.a * 1.002) {
            const y = (Math.random() * 2 - 1) * 1.6;
            const z = fromScreen(cx - 3.1 * scale, cy - y * scale);
            P[i] = model.toZeta(z) ?? P[i];
            continue;
          }
          P[i] = zeta;
          ctx.fillRect(sx - 1, sy - 1, 2, 2);
        }

        // Airfoil body, edge coloured by Cp
        ctx.beginPath();
        model.surface.forEach((s, i) => {
          const [x, y] = toScreen(s.z);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = "#050506";
        ctx.fill();
        ctx.lineWidth = 2;
        for (let i = 1; i < model.surface.length; i++) {
          const s0 = model.surface[i - 1];
          const s1 = model.surface[i];
          if (!Number.isFinite(s1.cp)) continue;
          ctx.strokeStyle = diverge(Math.max(-1, Math.min(1, -s1.cp * 0.5)), 1);
          const [x0, y0] = toScreen(s0.z);
          const [x1, y1] = toScreen(s1.z);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        ctx.lineWidth = 1;
        ctx.restore();
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.moveTo(0, plotH + 0.5);
        ctx.lineTo(w, plotH + 0.5);
        ctx.stroke();
        label(ctx, "freestream →", 12, 18, INK.fg3);
        label(ctx, `α = ${p.alpha.toFixed(1)}°`, 12, 32, INK.fg2);
        label(ctx, "amber: suction (low p) · blue: high p", w - 12, 18, INK.fg3, "right");

        // Cp distribution panel
        const top = plotH + 10;
        const ph = h - top - 22;
        const left = 52;
        const pw = w - left - 20;
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.lineTo(left, top + ph);
        ctx.lineTo(left + pw, top + ph);
        ctx.stroke();
        const cpMin = -Math.max(2, ...model.surface.map((s) => (Number.isFinite(s.cp) ? -s.cp : 0)).map((v) => Math.min(v, 8)));
        const Y = (cp: number) => top + ((Math.max(cp, cpMin) - cpMin) / (1 - cpMin)) * ph; // −Cp up
        const chordDir = sub(model.te, model.le);
        const cl = abs(chordDir);
        const X = (z: C) => left + (((z[0] - model.le[0]) * chordDir[0] + (z[1] - model.le[1]) * chordDir[1]) / (cl * cl)) * pw;
        ctx.strokeStyle = "rgba(255,255,255,.12)";
        ctx.beginPath();
        ctx.moveTo(left, Y(0));
        ctx.lineTo(left + pw, Y(0));
        ctx.stroke();
        // Walking the circle counter-clockwise from the trailing edge covers the upper surface first.
        const leIndex = model.surface.findIndex((s) => s.z === model.le);
        for (const [upper, color] of [
          [true, INK.accent],
          [false, INK.cool],
        ] as const) {
          ctx.strokeStyle = color;
          ctx.beginPath();
          let pen = false;
          for (let i = 0; i < model.surface.length; i++) {
            const s = model.surface[i];
            if (!Number.isFinite(s.cp) || i <= leIndex !== upper) {
              pen = false;
              continue;
            }
            const x = X(s.z);
            const y = Y(s.cp);
            if (pen) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
            pen = true;
          }
          ctx.stroke();
        }
        label(ctx, "−Cp", 14, top + ph / 2);
        label(ctx, `${(-cpMin).toFixed(1)}`, left - 6, top + 8, INK.fg3, "right");
        label(ctx, "0", left - 6, Y(0) + 3, INK.fg3, "right");
        label(ctx, "1", left - 6, top + ph + 3, INK.fg3, "right");
        label(ctx, "upper", left + pw - 100, top + 10, INK.accent);
        label(ctx, "lower", left + pw - 50, top + 10, INK.cool);
        label(ctx, "x/c →", left + pw, top + ph + 14, INK.fg3, "right");
      }}
    />
  );
}
