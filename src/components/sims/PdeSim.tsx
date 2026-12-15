"use client";

import { useRef } from "react";
import { SimFrame, useParams, useTick, axes, drawGrid, plotFn, label, INK, f3, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * 1D diffusion, advection and advection–diffusion on a periodic domain [0, 1),
 * solved with explicit finite differences and compared with the exact
 * solution. The time step is set by the chosen stability number: σ = DΔt/Δx²
 * for diffusion, the Courant number C = cΔt/Δx for advection.
 */

const D_COEF = 0.001;
const C_SPEED = 0.25;
const EQS = ["Diffusion", "Advection", "Advection–diffusion"];
const SCHEMES = ["Upwind", "Central (FTCS)", "Lax–Wendroff"];
const ICS = ["Square pulse", "Gaussian", "Sine wave"];

const SPECS: ParamSpec[] = [
  { key: "eq", label: "Equation", min: 0, max: 2, step: 1, options: EQS.map((e, i) => ({ value: i, label: e })) },
  { key: "ic", label: "Initial condition", min: 0, max: 2, step: 1, options: ICS.map((e, i) => ({ value: i, label: e })) },
  { key: "scheme", label: "Advection scheme", min: 0, max: 2, step: 1, options: SCHEMES.map((e, i) => ({ value: i, label: e })) },
  { key: "N", label: "Grid cells N", min: 20, max: 200, step: 10, format: (v) => `N = ${v}` },
  { key: "r", label: "Stability number (σ or C)", min: 0.05, max: 1.3, step: 0.05, format: (v) => v.toFixed(2) },
];

// erf, Abramowitz & Stegun 7.1.26 (|error| < 1.5e-7)
function erf(x: number) {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

/** Exact periodic solution: the initial profile shifted by ct and diffused for time t. */
export function exactProfile(ic: number, x: number, t: number, c: number, D: number) {
  const xs = x - c * t;
  const Dt = D * t;
  if (ic === 2) return 0.5 + 0.5 * Math.sin(4 * Math.PI * xs) * Math.exp(-D * 16 * Math.PI * Math.PI * t);
  let s = 0;
  for (let n = -2; n <= 2; n++) {
    const z = xs + n;
    if (ic === 0) {
      if (Dt < 1e-12) s += z >= 0.2 && z < 0.4 ? 1 : 0;
      else {
        const w = Math.sqrt(4 * Dt);
        s += 0.5 * (erf((z - 0.2) / w) - erf((z - 0.4) / w));
      }
    } else {
      const s2 = 0.05 * 0.05 + 2 * Dt;
      s += (0.05 / Math.sqrt(s2)) * Math.exp(-((z - 0.3) ** 2) / (2 * s2));
    }
  }
  return s;
}

export function stepPde(u: Float64Array, C: number, sigma: number, scheme: number): Float64Array {
  const N = u.length;
  const v = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const um = u[(i - 1 + N) % N];
    const up = u[(i + 1) % N];
    const ui = u[i];
    let du = sigma * (up - 2 * ui + um);
    if (C !== 0) {
      if (scheme === 0) du -= C * (ui - um);
      else if (scheme === 1) du -= (C / 2) * (up - um);
      else du += -(C / 2) * (up - um) + ((C * C) / 2) * (up - 2 * ui + um);
    }
    v[i] = ui + du;
  }
  return v;
}

export default function PdeSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { eq: 1, ic: 0, scheme: 0, N: 60, r: 0.8 });
  useTick(250);
  const N = Math.round(p.N);
  const dx = 1 / N;
  const c = p.eq === 0 ? 0 : C_SPEED;
  const D = p.eq === 1 ? 0 : D_COEF;
  const dt = p.eq === 0 ? (p.r * dx * dx) / D_COEF : (p.r * dx) / C_SPEED;
  const C = (c * dt) / dx;
  const sigma = (D * dt) / (dx * dx);
  const rate = p.eq === 0 ? 2 : 0.25; // simulated seconds per real second
  const tMax = p.eq === 0 ? 40 : 8;

  const key = `${p.eq}|${p.ic}|${p.scheme}|${N}|${p.r}`;
  const st = useRef<{ key: string; u: Float64Array; t: number; blown: number; acc: number }>({ key: "", u: new Float64Array(0), t: 0, blown: 0, acc: 0 });
  const reset = () => {
    const u = new Float64Array(N);
    // Cell averages of the initial profile (5-point average per cell).
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let q = 0; q < 5; q++) s += exactProfile(p.ic, (i + (q + 0.5) / 5) * dx, 0, 0, 0);
      u[i] = s / 5;
    }
    st.current = { key, u, t: 0, blown: 0, acc: 0 };
  };
  if (st.current.key !== key) reset();

  let err = 0;
  let mass = 0;
  for (let i = 0; i < N; i++) {
    err = Math.max(err, Math.abs(st.current.u[i] - exactProfile(p.ic, (i + 0.5) * dx, st.current.t, c, D)));
    mass += st.current.u[i] * dx;
  }
  const blown = st.current.blown > 0;

  const verdict = (() => {
    if (p.eq === 0) return sigma <= 0.5 ? "stable (σ ≤ ½)" : "unstable: σ > ½";
    if (p.scheme === 1 && p.eq === 1) return "unstable for any C";
    if (p.eq === 1) return C <= 1 ? "stable (C ≤ 1)" : "unstable: C > 1";
    if (p.scheme === 0) return C + 2 * sigma <= 1 ? "stable (C + 2σ ≤ 1)" : "unstable: C + 2σ > 1";
    return C * C + 2 * sigma <= 1 && C <= 1 ? "stable" : "likely unstable";
  })();

  return (
    <SimFrame
      title={`${EQS[p.eq]}${p.eq === 0 ? ", explicit FTCS" : `, ${SCHEMES[p.scheme]}`}`}
      model="numerical"
      assumptions={[
        `Periodic domain 0 ≤ x < 1; D = ${D_COEF}, c = ${C_SPEED}.`,
        "Explicit time stepping: Δt is set from the stability number, σ = DΔt/Δx² (diffusion) or C = cΔt/Δx (advection).",
        "The white curve is the exact solution; amber is the numerical one, drawn as cell values.",
        "Upwind adds numerical diffusion; Lax–Wendroff adds wiggles (dispersion) near sharp fronts.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Time t", value: `${f3(st.current.t, 2)} s` },
        { label: p.eq === 0 ? "σ = DΔt/Δx²" : p.eq === 1 ? "Courant number C" : "C, σ", value: p.eq === 0 ? f3(sigma, 3) : p.eq === 1 ? f3(C, 3) : `${f3(C, 2)}, ${f3(sigma, 3)}`, accent: true },
        { label: "Stability", value: blown ? "blew up" : verdict },
        { label: "Max error vs exact", value: blown ? "—" : sig(err, 3) },
        { label: "Total ∫u dx (conserved)", value: blown ? "—" : f3(mass, 4) },
      ]}
      draw={(ctx, w, h, _t, frameDt) => {
        const s = st.current;
        if (frameDt > 0) {
          if (s.blown > 0) {
            s.blown += frameDt;
            if (s.blown > 2.5) reset();
          } else {
            s.acc += frameDt * rate;
            let steps = 0;
            while (s.acc >= dt && steps < 4000) {
              s.u = stepPde(s.u, C, sigma, p.scheme);
              s.t += dt;
              s.acc -= dt;
              steps++;
            }
            if (steps >= 4000) s.acc = 0;
            if (s.u.some((v) => !Number.isFinite(v) || Math.abs(v) > 50)) s.blown = 0.001;
            else if (s.t > tMax) reset();
          }
        }
        const ax = axes(w, h, 0, 1, -0.5, 1.5);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "u" });
        plotFn(ctx, ax, (x) => exactProfile(p.ic, x, s.t, c, D), INK.fg, 1.6, [5, 4]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const X = ax.X((i + 0.5) * dx);
          const Y = ax.Y(Math.max(-3, Math.min(3, s.u[i])));
          if (i) ctx.lineTo(X, Y);
          else ctx.moveTo(X, Y);
        }
        ctx.stroke();
        if (N <= 80) {
          ctx.fillStyle = INK.accent;
          for (let i = 0; i < N; i++) {
            ctx.beginPath();
            ctx.arc(ax.X((i + 0.5) * dx), ax.Y(Math.max(-3, Math.min(3, s.u[i]))), 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
        ctx.lineWidth = 1;
        label(ctx, "-- exact", ax.left + 40, ax.top + 14, INK.fg);
        label(ctx, `— numerical, N = ${N}`, ax.left + 40, ax.top + 28, INK.accent);
        if (s.blown > 0) label(ctx, "SOLUTION BLEW UP: restarting", ax.left + ax.width / 2, ax.top + ax.height / 2, INK.bad, "center");
      }}
    />
  );
}
