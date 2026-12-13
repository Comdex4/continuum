"use client";

import { useRef } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "V", label: "Mean speed V", min: 0.005, max: 0.5, step: 0.005, format: (v) => `${v.toFixed(3)} m/s` },
  { key: "D", label: "Diameter D", min: 5, max: 50, step: 1, format: (v) => `${v} mm` },
  {
    key: "nu",
    label: "Fluid (ν, mm²/s)",
    min: 1,
    max: 100,
    step: 1,
    options: [
      { value: 1, label: "Water 1.0" },
      { value: 15, label: "Air 15" },
      { value: 100, label: "Oil 100" },
    ],
  },
];

interface Dye {
  x: Float32Array;
  y: Float32Array;
  phase: Float32Array;
  n: number;
  head: number;
}

const MAX = 2400;

export default function ReynoldsSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { V: 0.05, D: 20, nu: 1 });
  const dye = useRef<Dye | null>(null);
  const Re = (p.V * 1000 * p.D) / p.nu;
  const regime = Re < 2300 ? "Laminar" : Re < 4000 ? "Transitional" : "Turbulent";
  // 0 = laminar, 1 = fully turbulent
  const turb = Re < 2300 ? 0 : Re < 4000 ? (Re - 2300) / 1700 : 1;
  const n = 6 + Math.log10(Math.max(Re, 4000) / 4000) * 2; // power-law exponent
  // Profiles normalised by the mean speed V: laminar u/V = 2(1 − r²); turbulent 1/n power law.
  const turbPeak = ((n + 1) * (2 * n + 1)) / (2 * n * n);
  const uOverV = (r: number) => (1 - turb) * 2 * (1 - r * r) + turb * turbPeak * Math.pow(Math.max(0, 1 - Math.abs(r)), 1 / n);
  const profile = (r: number) => uOverV(r) / 2; // fraction of the laminar centreline speed

  return (
    <SimFrame
      title="Reynolds' experiment"
      model="illustrative"
      height={330}
      assumptions={[
        "Re = VD/ν is computed exactly; regime thresholds (2300, 4000) are typical for smooth pipes and vary with disturbance level.",
        "Laminar velocity profile: exact Hagen–Poiseuille parabola.",
        "Turbulent profile: empirical 1/n power law.",
        "Dye mixing is a stochastic visual model, not a solution of the Navier–Stokes equations.",
      ]}
      specs={SPECS}
      params={p}
      onParam={(k, v) => {
        set(k, v);
      }}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Reynolds number", value: sig(Re, 3), accent: true },
        { label: "Regime", value: regime },
        { label: "Inertia : viscosity", value: `${sig(Re, 2)} : 1` },
        { label: "Darcy friction f", value: Re < 2300 ? sig(64 / Re, 3) : sig(0.316 / Math.pow(Re, 0.25), 3) },
      ]}
      draw={(ctx, w, h, t, dt) => {
        if (!dye.current) dye.current = { x: new Float32Array(MAX), y: new Float32Array(MAX), phase: new Float32Array(MAX), n: 0, head: 0 };
        const d = dye.current;
        const profW = Math.min(150, w * 0.22);
        const left = 20;
        const right = w - profW - 30;
        const cy = h / 2;
        const R = Math.min(70, h * 0.3);
        // Pipe
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(left, cy - R);
        ctx.lineTo(right, cy - R);
        ctx.moveTo(left, cy + R);
        ctx.lineTo(right, cy + R);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.025)";
        ctx.fillRect(left, cy - R, right - left, 2 * R);
        // Injector needle
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(left + 20, cy - R - 10);
        ctx.lineTo(left + 20, cy);
        ctx.lineTo(left + 30, cy);
        ctx.stroke();
        // Emit dye
        const speedPx = 260; // px/s at centreline, regardless of V (time is rescaled)
        const emit = Math.ceil(dt * 260);
        for (let k = 0; k < emit; k++) {
          const i = d.head;
          d.x[i] = left + 30;
          d.y[i] = 0;
          d.phase[i] = t;
          d.head = (d.head + 1) % MAX;
          d.n = Math.min(MAX, d.n + 1);
        }
        const amp = turb > 0 ? 0.04 + 0.5 * turb : 0;
        for (let i = 0; i < d.n; i++) {
          const r = d.y[i];
          d.x[i] += profile(r) * speedPx * dt;
          if (turb > 0) {
            const age = (d.x[i] - left - 30) / (right - left);
            // Wavy instability (transitional) grows downstream; random mixing (turbulent).
            const wave = Math.sin(d.x[i] * 0.05 - t * 6 + d.phase[i] * 0.5) * amp * Math.min(1, age * 3) * (1 - turb) * 0.6;
            const kick = (Math.random() - 0.5) * turb * 3.2 * dt * Math.min(1, age * 4 + 0.2) * (1 + Math.log10(Math.max(1, Re / 4000)));
            d.y[i] = Math.max(-0.98, Math.min(0.98, r + kick + wave * dt * 8));
          }
          if (d.x[i] > right) continue;
          ctx.fillStyle = `rgba(232,180,126,${turb > 0.5 ? 0.35 : 0.7})`;
          ctx.fillRect(d.x[i], cy + d.y[i] * R - 0.8, 1.6, 1.6);
        }
        label(ctx, "dye", left + 20, cy - R - 14);
        // Profile panel
        const px = right + 30;
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(px, cy - R);
        ctx.lineTo(px, cy + R);
        ctx.stroke();
        ctx.strokeStyle = INK.fg;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const r = -1 + (2 * i) / 60;
          const x = px + profile(r) * (profW - 10);
          if (i === 0) ctx.moveTo(x, cy + r * R);
          else ctx.lineTo(x, cy + r * R);
        }
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.2)";
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const r = -1 + (2 * i) / 60;
          const x = px + (1 - r * r) * (profW - 10);
          if (i === 0) ctx.moveTo(x, cy + r * R);
          else ctx.lineTo(x, cy + r * R);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "velocity profile", px, cy - R - 10);
        label(ctx, "- - laminar", px, cy + R + 16, INK.fg3);
      }}
    />
  );
}
