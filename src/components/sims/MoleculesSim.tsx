"use client";

import { useRef } from "react";
import { SimFrame, useParams, useTick, label, INK, f3, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "n", label: "Particles", min: 10, max: 400, step: 10, format: (v) => `${v}` },
  { key: "temperature", label: "Temperature", min: 0.25, max: 4, step: 0.05, format: (v) => `${v.toFixed(2)} T₀` },
  { key: "volume", label: "Box width", min: 0.4, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
];

interface P {
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  n: number;
  T: number;
  impulse: number;
  window: number;
  pressure: number | null;
  flashes: { x: number; y: number; t: number }[];
}

const H = 1;
const BASE_W = 1.6;
const SPEED = 0.55;

function gaussian() {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

export default function MoleculesSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { n: 120, temperature: 1, volume: 1 });
  const st = useRef<P | null>(null);
  useTick(500);
  const W = BASE_W * p.volume;

  // Keep particle state in sync with parameters without resetting the gas.
  const sync = () => {
    let s = st.current;
    const max = 400;
    if (!s) {
      s = { x: new Float64Array(max), y: new Float64Array(max), vx: new Float64Array(max), vy: new Float64Array(max), n: 0, T: p.temperature, impulse: 0, window: 0, pressure: null, flashes: [] };
      st.current = s;
    }
    const sd = SPEED * Math.sqrt(p.temperature);
    if (s.T !== p.temperature) {
      const k = Math.sqrt(p.temperature / s.T);
      for (let i = 0; i < s.n; i++) {
        s.vx[i] *= k;
        s.vy[i] *= k;
      }
      s.T = p.temperature;
      s.impulse = 0;
      s.window = 0;
    }
    while (s.n < p.n) {
      const i = s.n++;
      s.x[i] = Math.random() * W;
      s.y[i] = Math.random() * H;
      s.vx[i] = gaussian() * sd;
      s.vy[i] = gaussian() * sd;
      s.impulse = 0;
      s.window = 0;
    }
    if (s.n > p.n) {
      s.n = p.n;
      s.impulse = 0;
      s.window = 0;
    }
    return s;
  };

  const area = W * H;
  // 2D ideal gas: pA = N m <v²> / 2, with m = 1 and <v²> = 2σ².
  const theory = (p.n * 2 * (SPEED * SPEED * p.temperature)) / (2 * area);
  const NORM = (120 * 2 * SPEED * SPEED) / (2 * BASE_W * H); // default state → 1.00
  const measured = st.current?.pressure;

  return (
    <SimFrame
      title="Kinetic model of gas pressure"
      model="numerical"
      height={340}
      assumptions={[
        "Two-dimensional ideal gas: point particles that do not collide with each other.",
        "Elastic wall collisions; each delivers an impulse 2m|v⊥|.",
        "Pressure = total wall impulse ÷ (perimeter × time), averaged over a sliding window.",
        "Speeds start Maxwell-distributed with ⟨v²⟩ ∝ T. Units are arbitrary, normalised so the default state reads 1.00.",
      ]}
      specs={SPECS}
      params={p}
      onParam={(k, v) => set(k, v)}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Number density", value: f3(p.n / area / (120 / (BASE_W * H)), 2) },
        { label: "Measured pressure", value: measured == null ? "measuring…" : f3(measured / NORM, 2), accent: true },
        { label: "Ideal-gas prediction", value: f3(theory / NORM, 2) },
      ]}
      draw={(ctx, w, h, _t, dt) => {
        const s = sync();
        const scale = Math.min((w - 60) / BASE_W, (h - 40) / H);
        const bw = W * scale;
        const bh = H * scale;
        const ox = 30;
        const oy = (h - bh) / 2;
        // Physics, in substeps.
        const steps = 4;
        const sdt = dt / steps;
        for (let k = 0; k < steps; k++) {
          for (let i = 0; i < s.n; i++) {
            s.x[i] += s.vx[i] * sdt;
            s.y[i] += s.vy[i] * sdt;
            if (s.x[i] < 0) {
              s.x[i] = -s.x[i];
              s.vx[i] = -s.vx[i];
              s.impulse += 2 * Math.abs(s.vx[i]);
            } else if (s.x[i] > W) {
              s.x[i] = 2 * W - s.x[i];
              s.impulse += 2 * Math.abs(s.vx[i]);
              s.vx[i] = -s.vx[i];
              if (s.flashes.length < 40) s.flashes.push({ x: W, y: s.y[i], t: 0.25 });
            }
            if (s.y[i] < 0) {
              s.y[i] = -s.y[i];
              s.vy[i] = -s.vy[i];
              s.impulse += 2 * Math.abs(s.vy[i]);
            } else if (s.y[i] > H) {
              s.y[i] = 2 * H - s.y[i];
              s.vy[i] = -s.vy[i];
              s.impulse += 2 * Math.abs(s.vy[i]);
            }
          }
        }
        s.window += dt;
        if (s.window > 1.2) {
          const pNow = s.impulse / (2 * (W + H) * s.window);
          s.pressure = s.pressure == null ? pNow : s.pressure * 0.6 + pNow * 0.4;
          s.impulse = 0;
          s.window = 0;
        }
        // Box
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1;
        ctx.strokeRect(ox, oy, bw, bh);
        // Piston
        ctx.fillStyle = "rgba(255,255,255,.06)";
        ctx.fillRect(ox + bw, oy, 6, bh);
        ctx.strokeStyle = INK.fg3;
        ctx.strokeRect(ox + bw, oy, 6, bh);
        // Particles
        for (let i = 0; i < s.n; i++) {
          const v2 = s.vx[i] ** 2 + s.vy[i] ** 2;
          const hot = Math.min(1, v2 / (4 * SPEED * SPEED * p.temperature));
          ctx.fillStyle = hot > 0.5 ? INK.accent : INK.fg;
          ctx.globalAlpha = 0.5 + hot * 0.5;
          ctx.fillRect(ox + s.x[i] * scale - 1.2, oy + s.y[i] * scale - 1.2, 2.4, 2.4);
        }
        ctx.globalAlpha = 1;
        // Impact flashes on the piston
        for (const f of s.flashes) {
          f.t -= dt;
          ctx.fillStyle = `rgba(232,180,126,${Math.max(0, f.t * 3)})`;
          ctx.fillRect(ox + bw - 1, oy + f.y * scale - 3, 3, 6);
        }
        s.flashes = s.flashes.filter((f) => f.t > 0);
        label(ctx, "piston", ox + bw + 10, oy + 10);
        label(ctx, `${s.n} particles · fast ones in amber`, ox, oy - 8);
      }}
    />
  );
}
