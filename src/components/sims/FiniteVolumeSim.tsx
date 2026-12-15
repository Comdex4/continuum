"use client";

import { useRef } from "react";
import { SimFrame, useParams, useTick, axes, drawGrid, label, INK, f3, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Finite-volume solution of u_t + a u_x = 0 (a = 1) on a periodic domain.
 * Cell averages are updated from face fluxes, F_{i+½} = a[u_i + ½(1 − C) φ(r_i)(u_{i+1} − u_i)],
 * so whatever leaves one cell enters its neighbour: total mass is conserved
 * to round-off for every scheme. The limiter φ(r) chooses the scheme.
 */

const SCHEMES = ["Upwind (φ = 0)", "Lax–Wendroff (φ = 1)", "Minmod limiter", "Van Leer limiter", "Superbee limiter"];

const SPECS: ParamSpec[] = [
  { key: "scheme", label: "Face flux / limiter", min: 0, max: SCHEMES.length - 1, step: 1, options: SCHEMES.map((s, i) => ({ value: i, label: s })) },
  { key: "N", label: "Cells N", min: 20, max: 200, step: 10, format: (v) => `N = ${v}` },
  { key: "C", label: "Courant number C = aΔt/Δx", min: 0.1, max: 1.2, step: 0.05, format: (v) => v.toFixed(2) },
];

export function limiter(scheme: number, r: number) {
  switch (scheme) {
    case 0:
      return 0;
    case 1:
      return 1;
    case 2:
      return Math.max(0, Math.min(1, r));
    case 3:
      return (r + Math.abs(r)) / (1 + Math.abs(r));
    default:
      return Math.max(0, Math.min(2 * r, 1), Math.min(r, 2));
  }
}

/** Initial condition: a square pulse and a smooth cosine bump, as exact cell averages. */
export function initial(x: number) {
  const xx = ((x % 1) + 1) % 1;
  if (xx >= 0.1 && xx < 0.35) return 1;
  if (xx >= 0.55 && xx < 0.85) return 0.5 - 0.5 * Math.cos((2 * Math.PI * (xx - 0.55)) / 0.3);
  return 0;
}

export function fvStep(u: Float64Array, C: number, scheme: number) {
  const N = u.length;
  const F = new Float64Array(N); // F[i] = flux at face i+½ (divided by a)
  for (let i = 0; i < N; i++) {
    const um = u[(i - 1 + N) % N];
    const up = u[(i + 1) % N];
    const d = up - u[i];
    const r = Math.abs(d) < 1e-14 ? 0 : (u[i] - um) / d;
    F[i] = u[i] + 0.5 * (1 - C) * limiter(scheme, r) * d;
  }
  const out = new Float64Array(N);
  for (let i = 0; i < N; i++) out[i] = u[i] - C * (F[i] - F[(i - 1 + N) % N]);
  return out;
}

export default function FiniteVolumeSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { scheme: 0, N: 60, C: 0.5 });
  useTick(300);
  const N = Math.round(p.N);
  const dx = 1 / N;
  const dt = p.C * dx;
  const key = `${p.scheme}|${N}|${p.C}`;
  const st = useRef<{ key: string; u: Float64Array; t: number; acc: number; blown: number; m0: number }>({ key: "", u: new Float64Array(0), t: 0, acc: 0, blown: 0, m0: 0 });
  const reset = () => {
    const u = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let q = 0; q < 20; q++) s += initial((i + (q + 0.5) / 20) * dx);
      u[i] = s / 20;
    }
    st.current = { key, u, t: 0, acc: 0, blown: 0, m0: u.reduce((a, b) => a + b, 0) * dx };
  };
  if (st.current.key !== key) reset();
  const s = st.current;
  let mass = 0;
  let mn = Infinity;
  let mx = -Infinity;
  let l1 = 0;
  for (let i = 0; i < N; i++) {
    mass += s.u[i] * dx;
    mn = Math.min(mn, s.u[i]);
    mx = Math.max(mx, s.u[i]);
    let ex = 0;
    for (let q = 0; q < 8; q++) ex += initial((i + (q + 0.5) / 8) * dx - s.t);
    l1 += Math.abs(s.u[i] - ex / 8) * dx;
  }
  const blown = s.blown > 0;

  return (
    <SimFrame
      title={`Finite volumes: ${SCHEMES[p.scheme]}`}
      model="numerical"
      height={340}
      assumptions={[
        "Linear advection u_t + u_x = 0 on a periodic domain [0, 1): the exact solution just translates, returning to its start after each revolution (t = 1, 2, …).",
        "Bars are cell averages; the white line is the exact solution. Every scheme updates cells from face fluxes, so total mass is conserved exactly (up to round-off).",
        "Upwind is monotone but diffusive; Lax–Wendroff is second-order but oscillates at jumps; TVD limiters blend the two to stay sharp without new extrema.",
        "Explicit time stepping is stable only for C ≤ 1.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Time (revolutions)", value: f3(s.t, 2) },
        { label: "Total mass ∑uᵢΔx (start → now)", value: blown ? "—" : `${f3(s.m0, 6)} → ${f3(mass, 6)}`, accent: true },
        { label: "Min / max (exact: 0 / 1)", value: blown ? "blew up" : `${sig(mn, 3)} / ${sig(mx, 3)}${mn < -1e-3 || mx > 1.001 ? ": new extrema (oscillations)" : ""}` },
        { label: "L1 error vs exact", value: blown ? "—" : sig(l1, 3) },
      ]}
      draw={(ctx, w, h, _t, frameDt) => {
        if (frameDt > 0) {
          if (s.blown > 0) {
            s.blown += frameDt;
            if (s.blown > 2.5) reset();
          } else {
            s.acc += frameDt * 0.2;
            let steps = 0;
            while (s.acc >= dt && steps < 2000) {
              s.u = fvStep(s.u, p.C, p.scheme);
              s.t += dt;
              s.acc -= dt;
              steps++;
            }
            if (s.u.some((v) => !Number.isFinite(v) || Math.abs(v) > 20)) s.blown = 0.001;
            else if (s.t > 5) reset();
          }
        }
        const cur = st.current;
        const A = axes(w, h, 0, 1, -0.4, 1.4);
        drawGrid(ctx, A, { xLabel: "x", yLabel: "u (cell averages)" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(A.left, A.top, A.width, A.height);
        ctx.clip();
        const bw = A.width / N;
        for (let i = 0; i < N; i++) {
          const v = Math.max(-2, Math.min(3, cur.u[i]));
          const y0 = A.Y(0);
          const y1 = A.Y(v);
          ctx.fillStyle = v < -1e-3 || v > 1.001 ? "rgba(220,143,128,.55)" : "rgba(232,180,126,.45)";
          ctx.fillRect(A.X(i * dx) + (bw > 4 ? 1 : 0), Math.min(y0, y1), Math.max(1, bw - (bw > 4 ? 2 : 0)), Math.abs(y1 - y0));
        }
        // exact
        ctx.strokeStyle = INK.fg;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let k = 0; k <= 800; k++) {
          const x = k / 800;
          const y = A.Y(initial(x - cur.t));
          if (k) ctx.lineTo(A.X(x), y);
          else ctx.moveTo(A.X(x), y);
        }
        ctx.stroke();
        ctx.restore();
        label(ctx, "— exact", A.left + 8, A.top + 28, INK.fg);
        label(ctx, "▮ cell averages (red: outside [0, 1])", A.left + 8, A.top + 42, INK.accent);
        if (cur.blown > 0) label(ctx, "C > 1: SOLUTION BLEW UP, restarting", A.left + A.width / 2, A.top + A.height / 2, INK.bad, "center");
      }}
    />
  );
}
