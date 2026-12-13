"use client";

import { useRef } from "react";
import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "U", label: "Plate speed U", min: 0, max: 3, step: 0.05, format: (v) => `${v.toFixed(2)} m/s` },
  { key: "h", label: "Gap h", min: 0.2, max: 5, step: 0.05, format: (v) => `${v.toFixed(2)} mm` },
  {
    key: "mu",
    label: "Fluid (viscosity, mPa·s)",
    min: 0.018,
    max: 1410,
    step: 0.001,
    options: [
      { value: 0.018, label: "Air 0.018" },
      { value: 1, label: "Water 1.0" },
      { value: 84, label: "Olive oil 84" },
      { value: 1410, label: "Glycerin 1410" },
    ],
  },
  { key: "P", label: "Pressure gradient (dimensionless P)", min: -3, max: 3, step: 0.1, format: (v) => v.toFixed(1) },
];

export default function CouetteSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { U: 1, h: 1, mu: 1, P: 0 });
  const clock = useRef(0);
  const mu = p.mu / 1000; // Pa·s
  const h = p.h / 1000; // m
  const u = (eta: number) => eta + p.P * eta * (1 - eta); // u/U
  const tauTop = (mu * p.U * (1 - p.P)) / h;
  const tauBottom = (mu * p.U * (1 + p.P)) / h;

  return (
    <SimFrame
      title="Viscous shear between plates"
      model="exact"
      height={340}
      assumptions={[
        "Steady, laminar, fully developed flow between infinite parallel plates.",
        "Newtonian fluid: τ = μ du/dy.",
        "No slip at both plates (fluid matches each wall's speed).",
        "Profile u/U = y/h + P·(y/h)(1 − y/h), with P = −(h²/2μU)·dp/dx. P = 0 is pure Couette flow.",
      ]}
      specs={SPECS}
      params={p}
      onParam={(k, v) => {
        set(k, v);
        clock.current = 0;
      }}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Shear rate at top", value: `${sig((p.U * (1 - p.P)) / h, 3)} 1/s` },
        { label: "Shear stress on top plate", value: `${sig(tauTop, 3)} Pa`, accent: true },
        { label: "Force on 1 m² plate", value: `${sig(Math.abs(tauTop), 3)} N` },
        { label: "Wall stress at bottom", value: `${sig(tauBottom, 3)} Pa` },
      ]}
      draw={(ctx, w, hh, _t, dt) => {
        clock.current += dt;
        if (clock.current > 7) clock.current = 0;
        const top = 40;
        const bot = hh - 40;
        const H = bot - top;
        const left = 40;
        const right = w - 20;
        // Plates
        ctx.fillStyle = "rgba(255,255,255,.08)";
        ctx.fillRect(left, bot, right - left, 8);
        ctx.fillRect(left, top - 8, right - left, 8);
        ctx.strokeStyle = INK.fg2;
        ctx.strokeRect(left, bot, right - left, 8);
        ctx.strokeRect(left, top - 8, right - left, 8);
        label(ctx, "fixed plate", left + 4, bot + 22);
        label(ctx, `moving plate  U = ${p.U.toFixed(2)} m/s →`, left + 4, top - 14, INK.accent);
        // Hatch on the top plate to show motion
        const off = (clock.current * p.U * 40) % 20;
        ctx.strokeStyle = "rgba(232,180,126,.35)";
        ctx.beginPath();
        for (let x = left - 20 + off; x < right; x += 20) {
          ctx.moveTo(Math.max(left, x), top - 8);
          ctx.lineTo(Math.max(left, x + 6), top);
        }
        ctx.stroke();
        // Velocity profile arrows
        const maxU = Math.max(1, ...Array.from({ length: 21 }, (_, i) => u(i / 20)));
        const scaleX = 110 / maxU;
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(left + 10, top);
        ctx.lineTo(left + 10, bot);
        ctx.stroke();
        for (let i = 1; i < 12; i++) {
          const eta = i / 12;
          const y = bot - eta * H;
          arrow(ctx, left + 10, y, left + 10 + u(eta) * (p.U > 0 ? scaleX : 0), y, INK.fg2, 4);
        }
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const eta = i / 40;
          const x = left + 10 + u(eta) * (p.U > 0 ? scaleX : 0);
          const y = bot - eta * H;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        // Dye lines: material lines advected by the profile
        const dyeStart = left + 170;
        const spacing = Math.max(60, (right - dyeStart) / 4);
        for (let k = 0; k < 4; k++) {
          const x0 = dyeStart + k * spacing;
          ctx.strokeStyle = "rgba(157,182,212,.85)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const eta = i / 40;
            const x = x0 + u(eta) * p.U * clock.current * 18;
            const y = bot - eta * H;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        label(ctx, "dye lines (start vertical)", dyeStart, bot - H - 18 + 30, INK.fg3);
        label(ctx, `h = ${p.h.toFixed(2)} mm`, right - 4, top + 16, INK.fg3, "right");
      }}
    />
  );
}
