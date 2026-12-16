"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * The phugoid as a point mass flying at constant angle of attack (fixed C_L
 * and C_D) with constant thrust equal to the trim drag:
 *   dV/dt = g[(1 − (V/V₀)²)/(L/D) − sin γ],  dγ/dt = (g/V)[(V/V₀)² − cos γ],
 *   dh/dt = V sin γ,  dx/dt = V cos γ.
 * Integrated with RK4 and compared with Lanchester's linearisation:
 * ω = √2·g/V₀, ζ = 1/(√2·L/D).
 */

const g = 9.81;

const SPECS: ParamSpec[] = [
  { key: "V0", label: "Trim speed V₀", min: 15, max: 250, step: 5, format: (v) => `${v.toFixed(0)} m/s` },
  { key: "LD", label: "Lift-to-drag ratio L/D", min: 4, max: 40, step: 1, format: (v) => v.toFixed(0) },
  { key: "dv", label: "Initial speed disturbance", min: -25, max: 25, step: 1, format: (v) => `${v > 0 ? "+" : ""}${v.toFixed(0)}%` },
];

export function simulatePhugoid(V0: number, E: number, dv: number, periods = 4) {
  const T = (Math.SQRT2 * Math.PI * V0) / g;
  const tEnd = periods * T;
  const steps = 1600;
  const dt = tEnd / steps;
  const f = (s: number[]) => {
    const [V, gm] = s;
    const r = (V / V0) ** 2;
    return [g * ((1 - r) / E - Math.sin(gm)), (g / V) * (r - Math.cos(gm)), V * Math.sin(gm), V * Math.cos(gm)];
  };
  let s = [V0 * (1 + dv), 0, 0, 0];
  const out = { t: [0], V: [s[0]], h: [0], x: [0] };
  for (let i = 1; i <= steps; i++) {
    const k1 = f(s);
    const k2 = f(s.map((v, j) => v + (dt / 2) * k1[j]));
    const k3 = f(s.map((v, j) => v + (dt / 2) * k2[j]));
    const k4 = f(s.map((v, j) => v + dt * k3[j]));
    s = s.map((v, j) => v + (dt / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    if (!(s[0] > 0.2 * V0) || !s.every(Number.isFinite)) break;
    out.t.push(i * dt);
    out.V.push(s[0]);
    out.h.push(s[2]);
    out.x.push(s[3]);
  }
  // Peaks of the speed for the measured period and damping.
  const peaks: { t: number; u: number }[] = [];
  for (let i = 1; i < out.V.length - 1; i++) {
    if (out.V[i] > out.V[i - 1] && out.V[i] >= out.V[i + 1] && out.V[i] > V0) {
      // parabolic refinement of the peak
      const y0 = out.V[i - 1], y1 = out.V[i], y2 = out.V[i + 1];
      const den = y0 - 2 * y1 + y2;
      const d = den !== 0 ? (0.5 * (y0 - y2)) / den : 0;
      peaks.push({ t: out.t[i] + d * dt, u: y1 - 0.25 * (y0 - y2) * d - V0 });
    }
  }
  let period = NaN;
  let zeta = NaN;
  if (peaks.length >= 2) {
    period = peaks[1].t - peaks[0].t;
    const dl = Math.log(peaks[0].u / peaks[1].u);
    zeta = dl / Math.sqrt(4 * Math.PI * Math.PI + dl * dl);
  }
  return { ...out, T, tEnd, period, zeta };
}

export default function PhugoidSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { V0: 50, LD: 10, dv: 10 });
  const sim = useMemo(() => simulatePhugoid(p.V0, p.LD, p.dv / 100), [p.V0, p.LD, p.dv]);
  const wn = (Math.SQRT2 * g) / p.V0;
  const zL = 1 / (Math.SQRT2 * p.LD);
  const wd = wn * Math.sqrt(1 - zL * zL);
  const u0 = (p.V0 * p.dv) / 100;
  const lin = (t: number) => u0 * Math.exp(-zL * wn * t) * (Math.cos(wd * t) - ((zL * wn) / wd) * Math.sin(wd * t));
  const hMin = Math.min(...sim.h);
  const hMax = Math.max(...sim.h);
  const tHalf = (Math.LN2 * p.LD * p.V0) / g;
  const moving = p.dv !== 0;

  return (
    <SimFrame
      title="Phugoid: trading height for speed"
      model="numerical"
      height={380}
      assumptions={[
        "Point-mass longitudinal motion at constant angle of attack: the short-period mode has settled, so C_L and C_D stay at their trim values.",
        "Thrust constant and equal to the trim drag (a jet at fixed throttle); constant air density over the height swing; no wind.",
        "Nonlinear equations integrated with fourth-order Runge–Kutta. The dashed curve is Lanchester's linear model with drag: ω = √2·g/V₀, ζ = 1/(√2·L/D), the exact linearisation of the same equations.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Period: Lanchester / simulated", value: `${sig((2 * Math.PI) / wd, 3)} / ${moving && Number.isFinite(sim.period) ? sig(sim.period, 3) : "—"} s`, accent: true },
        { label: "Damping ratio: 1/(√2·L/D) / simulated", value: `${sig(zL, 3)} / ${moving && Number.isFinite(sim.zeta) ? sig(sim.zeta, 3) : "—"}` },
        { label: "Time to half amplitude ln2·(L/D)V₀/g", value: `${sig(tHalf, 3)} s` },
        { label: "Height swing (peak to peak)", value: `${sig(hMax - hMin, 3)} m` },
      ]}
      draw={(ctx, w, h, t) => {
        const split = Math.round(w * 0.5);
        // --- Flight path ---
        const xEnd = sim.x[sim.x.length - 1] || 1;
        const hPad = Math.max(5, (hMax - hMin) * 0.15);
        const A = axes(split, h, 0, xEnd / 1000, hMin - hPad, hMax + hPad, { l: 48, r: 12, t: 16, b: 30 });
        drawGrid(ctx, A, { xLabel: "distance (km)", yLabel: "height change (m)" });
        ctx.save();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        sim.x.forEach((x, i) => (i ? ctx.lineTo(A.X(x / 1000), A.Y(sim.h[i])) : ctx.moveTo(A.X(x / 1000), A.Y(sim.h[i]))));
        ctx.stroke();
        ctx.restore();
        // aircraft marker, replaying the flight with one period every 5 s
        const tt = ((t * sim.T) / 5) % sim.t[sim.t.length - 1];
        const idx = Math.min(sim.t.length - 1, Math.max(0, Math.round((tt / sim.tEnd) * 1600)));
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(A.X(sim.x[idx] / 1000), A.Y(sim.h[idx]), 4, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, "vertical scale exaggerated", A.left + 6, A.top + 10, INK.fg3);

        // --- Speed history against Lanchester ---
        ctx.save();
        ctx.translate(split, 0);
        const vMin = Math.min(...sim.V, p.V0 - Math.abs(u0)) - 1;
        const vMax = Math.max(...sim.V, p.V0 + Math.abs(u0)) + 1;
        const B = axes(w - split, h, 0, sim.tEnd, vMin, vMax, { l: 44, r: 14, t: 16, b: 30 });
        drawGrid(ctx, B, { xLabel: "time (s)", yLabel: "speed (m/s)" });
        plotFn(ctx, B, (s) => p.V0 + Math.abs(u0) * Math.exp(-zL * wn * s), INK.fg3, 1, [2, 4]);
        plotFn(ctx, B, (s) => p.V0 - Math.abs(u0) * Math.exp(-zL * wn * s), INK.fg3, 1, [2, 4]);
        plotFn(ctx, B, (s) => p.V0 + lin(s), INK.cool, 1.5, [6, 4]);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        sim.t.forEach((s, i) => (i ? ctx.lineTo(B.X(s), B.Y(sim.V[i])) : ctx.moveTo(B.X(s), B.Y(sim.V[i]))));
        ctx.stroke();
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(B.X(sim.t[idx]), B.Y(sim.V[idx]), 4, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, "— simulation   - - Lanchester (linear)", B.left + 6, B.top + 10, INK.fg2);
        ctx.restore();
      }}
    />
  );
}
