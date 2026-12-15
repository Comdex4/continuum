"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "H", label: "Reservoir level above outlet", min: 1, max: 30, step: 0.5, format: (v) => `${v} m` },
  { key: "L", label: "Pipe length L", min: 5, max: 200, step: 5, format: (v) => `${v} m` },
  { key: "D", label: "Pipe diameter D", min: 10, max: 150, step: 5, format: (v) => `${v} mm` },
  { key: "rough", label: "Pipe wall", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Smooth (plastic)" }, { value: 1, label: "Commercial steel" }, { value: 2, label: "Old cast iron" }] },
  { key: "pump", label: "Pump head h_p", min: 0, max: 40, step: 1, format: (v) => (v ? `${v} m` : "none") },
];

const G = 9.81;
const NU = 1.0e-6;
const EPS = [0.0015e-3, 0.045e-3, 0.5e-3];
const K_ENTRY = 0.5;

/** Darcy friction factor: laminar 64/Re, else Haaland's explicit fit to Colebrook. */
export function frictionFactor(Re: number, relRough: number): number {
  if (Re < 2300) return 64 / Math.max(Re, 1e-9);
  const t = -1.8 * Math.log10(6.9 / Re + (relRough / 3.7) ** 1.11);
  return 1 / (t * t);
}

/** Solve H + hp = V²/2g (1 + K + fL/D) for V by fixed-point iteration on f. */
export function solvePipe(H: number, hp: number, L: number, D: number, eps: number) {
  let f = 0.02;
  let V = 0;
  for (let i = 0; i < 60; i++) {
    V = Math.sqrt((2 * G * (H + hp)) / (1 + K_ENTRY + (f * L) / D));
    const fn = frictionFactor((V * D) / NU, eps / D);
    if (Math.abs(fn - f) < 1e-10) break;
    f = 0.5 * f + 0.5 * fn;
  }
  const Re = (V * D) / NU;
  const hv = (V * V) / (2 * G);
  return { V, f, Re, hv, hf: (f * L * hv) / D, hEntry: K_ENTRY * hv, Q: (V * Math.PI * D * D) / 4 };
}

export default function PipeEnergySim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { H: 10, L: 50, D: 50, rough: 1, pump: 0 });
  const D = p.D / 1000;
  const r = solvePipe(p.H, p.pump, p.L, D, EPS[p.rough]);

  return (
    <SimFrame
      title="Energy and hydraulic grade lines"
      model="exact"
      height={360}
      assumptions={[
        "Steady incompressible water flow (ν = 1.0 mm²/s) from a large reservoir through a horizontal pipe to a free jet.",
        "Head loss: entrance K = 0.5 plus Darcy–Weisbach friction f(L/D)V²/2g, with f from 64/Re (laminar) or Haaland's formula (turbulent).",
        "The pump, if any, sits at mid-length and adds head h_p. Heights on the diagram are to scale; the pipe is drawn thick for clarity.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Velocity V", value: `${sig(r.V, 3)} m/s`, accent: true },
        { label: "Flow rate Q", value: `${sig(r.Q * 1000, 3)} L/s` },
        { label: "Reynolds number", value: `${sig(r.Re, 3)} (${r.Re < 2300 ? "laminar" : "turbulent"})` },
        { label: "Friction factor f", value: sig(r.f, 3) },
        { label: "Head budget", value: `${p.H + p.pump} m = ${sig(r.hv, 3)} (V²/2g) + ${sig(r.hEntry, 3)} (entry) + ${sig(r.hf, 3)} (friction)` },
      ]}
      draw={(ctx, w, h) => {
        const top = 30;
        const bottom = h - 40;
        const maxHead = (Math.max(p.H, p.H + p.pump - r.hEntry - r.hf / 2) + 1) * 1.08;
        const Y = (z: number) => bottom - (z / maxHead) * (bottom - top);
        const x0 = 110;
        const x1 = w - 40;
        const X = (s: number) => x0 + (s / p.L) * (x1 - x0);
        // Reservoir
        ctx.fillStyle = "rgba(157,182,212,.18)";
        ctx.fillRect(20, Y(p.H), x0 - 20, Y(0) - Y(p.H) + 12);
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(20, Y(p.H), x0 - 20, Y(0) - Y(p.H) + 12);
        label(ctx, "reservoir", 26, Y(p.H) - 6, INK.fg3);
        // Datum and pipe
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(20, Y(0));
        ctx.lineTo(w - 10, Y(0));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "datum z = 0 (pipe centreline)", x1 - 4, Y(0) + 24, INK.fg3, "right");
        ctx.fillStyle = "rgba(255,255,255,.08)";
        ctx.fillRect(x0, Y(0) - 6, x1 - x0, 12);
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(x0, Y(0) - 6, x1 - x0, 12);
        if (p.pump > 0) {
          ctx.beginPath();
          ctx.arc(X(p.L / 2), Y(0), 10, 0, Math.PI * 2);
          ctx.fillStyle = "#0b0d10";
          ctx.fill();
          ctx.strokeStyle = INK.good;
          ctx.stroke();
          label(ctx, "pump", X(p.L / 2), Y(0) + 26, INK.good, "center");
        }
        // Grade lines. EGL = total head; HGL = EGL − V²/2g.
        const egl = (s: number) => {
          const afterEntry = p.H - r.hEntry;
          const fr = (r.hf * s) / p.L;
          return afterEntry - fr + (p.pump > 0 && s >= p.L / 2 ? p.pump : 0);
        };
        const line = (off: number, col: string, name: string) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x0 - 30, Y(p.H));
          ctx.lineTo(x0, Y(egl(0) - off));
          const steps = 80;
          for (let i = 1; i <= steps; i++) {
            const s = (i / steps) * p.L;
            if (p.pump > 0 && Math.abs(s - p.L / 2) < p.L / steps / 2 + 1e-9) {
              ctx.lineTo(X(p.L / 2), Y(egl(p.L / 2 - 1e-9) - off));
              ctx.lineTo(X(p.L / 2), Y(egl(p.L / 2) - off));
            }
            ctx.lineTo(X(s), Y(egl(s) - off));
          }
          ctx.stroke();
          ctx.lineWidth = 1;
          label(ctx, name, x0 + 40, Y(egl(p.L * 0.08) - off) + (off ? 16 : -8), col);
        };
        line(0, INK.accent, "EGL");
        line(r.hv, INK.cool, "HGL");
        // Velocity head marker at the outlet
        const xo = x1 - 14;
        ctx.strokeStyle = INK.fg2;
        ctx.beginPath();
        ctx.moveTo(xo, Y(egl(p.L)));
        ctx.lineTo(xo, Y(egl(p.L) - r.hv));
        ctx.stroke();
        label(ctx, `V²/2g = ${sig(r.hv, 3)} m`, xo - 6, Y(egl(p.L)) - 10, INK.fg2, "right");
        // Free jet
        ctx.strokeStyle = "rgba(157,182,212,.5)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x1, Y(0));
        ctx.quadraticCurveTo(x1 + 20, Y(0), x1 + 30, Y(0) + 30);
        ctx.stroke();
        ctx.lineWidth = 1;
        label(ctx, "EGL = p/ρg + V²/2g + z · HGL = p/ρg + z", 12, 18, INK.fg3);
      }}
    />
  );
}
