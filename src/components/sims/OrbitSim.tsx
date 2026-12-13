"use client";

import { useRef } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "v", label: "Speed at periapsis (× circular)", min: 0.5, max: 1.6, step: 0.01, format: (v) => `${v.toFixed(2)} v_c` },
  { key: "alt", label: "Periapsis altitude", min: 200, max: 2000, step: 50, format: (v) => `${v} km` },
];

const RE = 6371; // km
const MU = 398600; // km³/s²

export default function OrbitSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { v: 1.1, alt: 400 });
  const st = useRef<{ x: number; y: number; vx: number; vy: number; trail: [number, number][]; key: string } | null>(null);
  const r0 = RE + p.alt;
  const vc = Math.sqrt(MU / r0);
  const v0 = p.v * vc;
  const energy = (v0 * v0) / 2 - MU / r0;
  const h = r0 * v0;
  const e = Math.sqrt(Math.max(0, 1 + (2 * energy * h * h) / (MU * MU)));
  const aAx = energy < 0 ? -MU / (2 * energy) : Infinity;
  const period = energy < 0 ? 2 * Math.PI * Math.sqrt(aAx ** 3 / MU) : Infinity;
  const apo = energy < 0 ? aAx * (1 + e) - RE : Infinity;

  return (
    <SimFrame
      title="Two-body orbit"
      model="numerical"
      height={380}
      assumptions={["Point-mass Earth, μ = 398 600 km³/s²; no drag, no other bodies.", "Integrated with a symplectic leapfrog scheme; the dashed conic is the analytic Kepler solution.", "Time is accelerated for display."]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Circular speed here", value: `${sig(vc, 4)} km/s` },
        { label: "Eccentricity", value: sig(e, 3), accent: true },
        { label: "Orbit", value: e < 0.01 ? "Circular" : e < 1 ? "Ellipse" : e < 1.0001 ? "Parabola (escape)" : "Hyperbola (escape)" },
        { label: "Apoapsis altitude", value: Number.isFinite(apo) ? `${sig(apo, 4)} km` : "∞" },
        { label: "Period", value: Number.isFinite(period) ? `${sig(period / 60, 4)} min` : "—" },
      ]}
      draw={(ctx, w, hh, _t, dt) => {
        const key = `${p.v}|${p.alt}`;
        if (!st.current || st.current.key !== key) st.current = { x: r0, y: 0, vx: 0, vy: v0, trail: [], key };
        const s = st.current;
        const viewR = energy < 0 ? Math.min(aAx * (1 + e), 6 * r0) * 1.15 : 4 * r0;
        const scale = Math.min(w, hh) / 2 / viewR;
        const cx = w / 2 + (energy < 0 ? (aAx * e * scale) / 2 : 0);
        const cy = hh / 2;
        // Earth
        ctx.beginPath();
        ctx.arc(cx, cy, RE * scale, 0, Math.PI * 2);
        ctx.fillStyle = "#0b0d10";
        ctx.fill();
        ctx.strokeStyle = INK.fg3;
        ctx.stroke();
        // Analytic conic r(θ) = p / (1 + e cos θ)
        const semi = (h * h) / MU;
        ctx.strokeStyle = "rgba(232,180,126,.45)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= 720; i++) {
          const th = -Math.PI + (i / 720) * 2 * Math.PI;
          const den = 1 + e * Math.cos(th);
          if (den <= 0.02) {
            pen = false;
            continue;
          }
          const r = semi / den;
          if (r > viewR * 3) {
            pen = false;
            continue;
          }
          const x = cx + r * Math.cos(th) * scale;
          const y = cy - r * Math.sin(th) * scale;
          if (pen) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          pen = true;
        }
        ctx.stroke();
        ctx.setLineDash([]);
        // Integrate (leapfrog), accelerated time
        const T = Math.min(dt, 0.05) * (Number.isFinite(period) ? period / 8 : 900);
        const n = 200;
        const hstep = T / n;
        for (let k = 0; k < n; k++) {
          let r3 = Math.hypot(s.x, s.y) ** 3;
          s.vx -= (MU * s.x / r3) * hstep * 0.5;
          s.vy -= (MU * s.y / r3) * hstep * 0.5;
          s.x += s.vx * hstep;
          s.y += s.vy * hstep;
          r3 = Math.hypot(s.x, s.y) ** 3;
          s.vx -= (MU * s.x / r3) * hstep * 0.5;
          s.vy -= (MU * s.y / r3) * hstep * 0.5;
        }
        s.trail.push([s.x, s.y]);
        if (s.trail.length > 600) s.trail.shift();
        if (Math.hypot(s.x, s.y) > viewR * 4) st.current = null;
        ctx.strokeStyle = "rgba(242,241,238,.5)";
        ctx.beginPath();
        s.trail.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x * scale, cy - y * scale) : ctx.moveTo(cx + x * scale, cy - y * scale)));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + s.x * scale, cy - s.y * scale, 3, 0, Math.PI * 2);
        ctx.fillStyle = INK.fg;
        ctx.fill();
        label(ctx, `|v| = ${sig(Math.hypot(s.vx, s.vy), 3)} km/s`, cx + s.x * scale + 8, cy - s.y * scale - 6, INK.fg2);
        label(ctx, "- - Kepler conic", 12, 18, INK.accent);
      }}
    />
  );
}
