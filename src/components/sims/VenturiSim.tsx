"use client";

import { useRef } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const RHO = 1000;
const G = 9.81;
const P1 = 110; // inlet absolute pressure, kPa
const PATM = 101.325;
const PVAP = 2.34; // water at 20 °C, kPa
const D1 = 0.05; // inlet diameter, m

const SPECS: ParamSpec[] = [
  { key: "ratio", label: "Throat area A₂/A₁", min: 0.15, max: 1, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "speed", label: "Inlet speed v₁", min: 0.2, max: 4, step: 0.05, unit: "m/s", format: (v) => `${v.toFixed(2)} m/s` },
  { key: "showPressure", label: "Pressure gauges", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Off" }, { value: 1, label: "On" }] },
];

/** Area profile along the pipe (x in 0..1), as a fraction of the inlet area. */
function areaAt(x: number, ratio: number) {
  const s = (a: number, b: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const into = s(0.28, 0.45, x);
  const out = s(0.55, 0.8, x);
  return 1 - (1 - ratio) * (into - out);
}

interface Tracer {
  x: number;
  s: number;
}

export default function VenturiSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { ratio: 0.5, speed: 1.2, showPressure: 0 });
  const tracers = useRef<Tracer[] | null>(null);
  const A1 = (Math.PI * D1 * D1) / 4;
  const v1 = p.speed;
  const v2 = v1 / p.ratio;
  const Q = A1 * v1;
  const p2 = P1 + (0.5 * RHO * (v1 * v1 - v2 * v2)) / 1000;
  const cavitating = p2 < PVAP;
  const showP = p.showPressure === 1;

  return (
    <SimFrame
      title={showP ? "Venturi meter: continuity + Bernoulli" : "Flow through a contraction"}
      model="exact"
      height={showP ? 400 : 320}
      assumptions={[
        "Steady, incompressible, one-dimensional flow: velocity is uniform across each section.",
        "Water, ρ = 1000 kg/m³; inlet diameter 50 mm.",
        ...(showP ? ["Inviscid along the centreline (no losses), so Bernoulli holds.", "Inlet absolute pressure 110 kPa; cavitation flagged below the vapour pressure, 2.34 kPa."] : []),
        "Tracers move at the local mean speed v(x) = Q / A(x); in a real pipe the profile is not uniform.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Flow rate Q", value: `${sig(Q * 1000, 3)} L/s` },
        { label: "v₁ (inlet)", value: `${sig(v1, 3)} m/s` },
        { label: "v₂ (throat)", value: `${sig(v2, 3)} m/s`, accent: true },
        { label: "A₁v₁ = A₂v₂", value: `${sig(A1 * v1 * 1e3, 3)} = ${sig(A1 * p.ratio * v2 * 1e3, 3)} L/s` },
        ...(showP
          ? [
              { label: "p₁ − p₂", value: `${sig(P1 - p2, 3)} kPa`, accent: true },
              { label: "Throat pressure", value: cavitating ? "Cavitation" : `${sig(p2, 3)} kPa abs` },
            ]
          : []),
      ]}
      draw={(ctx, w, h, _t, dt) => {
        const L = w - 40;
        const x0 = 20;
        const cy = showP ? h * 0.68 : h * 0.5;
        const R1 = Math.min(46, h * 0.16);
        const X = (x: number) => x0 + x * L;
        const rad = (x: number) => R1 * Math.sqrt(areaAt(x, p.ratio));
        // Pipe walls
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1.2;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= 200; i++) {
            const x = i / 200;
            const y = cy + sgn * rad(x);
            if (i === 0) ctx.moveTo(X(x), y);
            else ctx.lineTo(X(x), y);
          }
          ctx.stroke();
        }
        // Pressure shading
        if (showP) {
          for (let i = 0; i < 160; i++) {
            const x = i / 160;
            const v = v1 / areaAt(x, p.ratio);
            const px = P1 + (0.5 * RHO * (v1 * v1 - v * v)) / 1000;
            const k = Math.max(0, Math.min(1, (px - Math.min(p2, P1) ) / (P1 - Math.min(p2, P1) + 1e-9)));
            ctx.fillStyle = `rgba(232,180,126,${0.04 + 0.14 * k})`;
            const r = rad(x);
            ctx.fillRect(X(x), cy - r, L / 160 + 0.5, 2 * r);
          }
        }
        // Tracers
        if (!tracers.current) {
          tracers.current = Array.from({ length: 140 }, () => ({ x: Math.random(), s: Math.random() * 2 - 1 }));
        }
        const pxPerM = L / 1.2; // pipe drawn as 1.2 m long
        for (const tr of tracers.current) {
          const v = v1 / areaAt(tr.x, p.ratio);
          tr.x += (v * dt * pxPerM * 0.25) / L;
          if (tr.x > 1) {
            tr.x -= 1;
            tr.s = Math.random() * 2 - 1;
          }
          const r = rad(tr.x) * 0.9;
          ctx.fillStyle = cavitating && Math.abs(tr.x - 0.5) < 0.06 ? INK.fg : INK.cool;
          ctx.fillRect(X(tr.x) - 1, cy + tr.s * r - 1, 2.2, 2.2);
        }
        if (cavitating) {
          for (let k = 0; k < 14; k++) {
            const bx = 0.46 + Math.random() * 0.12;
            ctx.beginPath();
            ctx.arc(X(bx), cy + (Math.random() * 2 - 1) * rad(bx) * 0.8, 1 + Math.random() * 2.5, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(255,255,255,.7)";
            ctx.stroke();
          }
          label(ctx, "CAVITATION: p < vapour pressure", X(0.5), cy + R1 + 22, INK.bad, "center");
        }
        // Section markers
        for (const [x, name] of [
          [0.12, "1"],
          [0.5, "2"],
        ] as const) {
          ctx.strokeStyle = INK.line2;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(X(x), cy - rad(x) - 4);
          ctx.lineTo(X(x), cy + rad(x) + 4);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, `§${name}`, X(x), cy + R1 + 12, INK.fg3, "center");
        }
        if (!showP) return;
        // Piezometer columns: height ∝ gauge pressure head
        const head = (pk: number) => ((pk - PATM) * 1000) / (RHO * G);
        const H1 = head(P1);
        const totalHead = H1 + (v1 * v1) / (2 * G);
        const scale = (cy - 40) / Math.max(totalHead, 0.5);
        const cols: [number, number][] = [
          [0.12, P1],
          [0.5, p2],
          [0.88, P1],
        ];
        for (const [x, pk] of cols) {
          const hh = head(Math.max(pk, PVAP));
          const top = cy - Math.max(0, hh) * scale; // heads measured from the centreline
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(X(x) - 4, cy - rad(x));
          ctx.lineTo(X(x) - 4, cy - totalHead * scale - 14);
          ctx.moveTo(X(x) + 4, cy - rad(x));
          ctx.lineTo(X(x) + 4, cy - totalHead * scale - 14);
          ctx.stroke();
          if (top < cy - rad(x)) {
            ctx.fillStyle = "rgba(157,182,212,.55)";
            ctx.fillRect(X(x) - 3.5, top, 7, cy - rad(x) - top);
          } else {
            label(ctx, "below atm", X(x), cy - rad(x) - 6, INK.bad, "center");
          }
          label(ctx, `${sig(pk, 3)} kPa`, X(x) + 9, Math.min(top, cy - rad(x) - 8) + 3, INK.fg2);
        }
        // Energy line (total head) — constant if Bernoulli holds
        const ey = cy - totalHead * scale;
        ctx.strokeStyle = INK.accent;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(X(0.02), ey);
        ctx.lineTo(X(0.98), ey);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "energy line  p/ρg + v²/2g", X(0.02), ey - 6, INK.accent);
      }}
    />
  );
}
