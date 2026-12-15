"use client";

import { useRef } from "react";
import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const FLUIDS = [
  { name: "Fresh water", rho: 1000 },
  { name: "Sea water", rho: 1025 },
  { name: "Oil", rho: 850 },
  { name: "Mercury", rho: 13600 },
];

const SPECS: ParamSpec[] = [
  { key: "rhob", label: "Body density", min: 100, max: 3000, step: 10, format: (v) => `${v} kg/m³` },
  { key: "fluid", label: "Fluid", min: 0, max: FLUIDS.length - 1, step: 1, options: FLUIDS.map((f, i) => ({ value: i, label: `${f.name} (${f.rho})` })) },
  { key: "side", label: "Cube side", min: 0.1, max: 0.4, step: 0.01, format: (v) => `${(v * 100).toFixed(0)} cm` },
  { key: "held", label: "Body", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Released" }, { value: 1, label: "Held fully under" }] },
];

const G = 9.81;
const DEPTH = 1; // tank depth (m)

export default function BuoyancySim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { rhob: 600, fluid: 0, side: 0.2, held: 0 });
  const rf = FLUIDS[p.fluid].rho;
  const a = p.side;
  const V = a ** 3;
  const W = p.rhob * V * G;
  const Bfull = rf * V * G;
  const floats = p.rhob < rf;
  const frac = Math.min(1, p.rhob / rf);
  const st = useRef({ y: 0, v: 0, key: "" });
  const yHeld = a + 0.1;
  const s = st.current;
  const Beq = p.held ? Bfull : floats ? W : Bfull;

  return (
    <SimFrame
      title="Buoyancy"
      model="numerical"
      height={380}
      assumptions={[
        "Archimedes: buoyant force = weight of displaced fluid, ρ_f g V_sub. Hydrostatic pressure p = ρ_f g h on the faces.",
        "The bob toward equilibrium uses a damped Newton's-law model; the equilibrium values are exact.",
        "Cube stays upright; surface tension and fluid-level change are ignored.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Weight", value: `${sig(W, 4)} N` },
        { label: "Buoyant force at equilibrium", value: `${sig(Beq, 4)} N`, accent: true },
        { label: "Max buoyancy (fully under)", value: `${sig(Bfull, 4)} N` },
        { label: "At equilibrium", value: p.held ? `Net force ${sig(Bfull - W, 4)} N (${Bfull > W ? "up" : "down"})` : floats ? `Floats, ${sig(frac * 100, 3)}% submerged` : `Sinks, apparent weight ${sig(W - Bfull, 4)} N` },
        { label: "Δp bottom − top (fully under)", value: `${sig(rf * G * a, 4)} Pa` },
      ]}
      draw={(ctx, w, h, _t, dt) => {
        const key = `${p.rhob}|${p.fluid}|${p.side}|${p.held}`;
        if (s.key !== key) Object.assign(s, { y: p.held ? yHeld : 0.02, v: 0, key });
        // Dynamics: y = depth of the bottom face below the surface (m), down positive.
        if (p.held) {
          s.y = yHeld;
          s.v = 0;
        } else if (dt > 0) {
          const m = p.rhob * V;
          const sub2 = Math.min(Math.max(s.y, 0), a);
          const steps = 20;
          const hstep = Math.min(dt, 0.05) / steps;
          for (let k = 0; k < steps; k++) {
            const Bk = rf * a * a * Math.min(Math.max(s.y, 0), a) * G;
            const c = 2.5 * Math.sqrt(rf * a * a * G * m) * (sub2 > 0 ? 1 : 0.1);
            const acc = (W - Bk - c * s.v) / m;
            s.v += acc * hstep;
            s.y += s.v * hstep;
            if (s.y > DEPTH) {
              s.y = DEPTH;
              s.v = 0;
            }
          }
        }
        // Tank
        const top = 50;
        const scale = (h - top - 20) / (DEPTH + 0.2);
        const surf = top + 0.2 * scale;
        const floor = surf + DEPTH * scale;
        const tx0 = w * 0.2;
        const tx1 = w * 0.8;
        ctx.fillStyle = p.fluid === 3 ? "rgba(200,200,210,.14)" : p.fluid === 2 ? "rgba(232,180,126,.10)" : "rgba(157,182,212,.12)";
        ctx.fillRect(tx0, surf, tx1 - tx0, floor - surf);
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(tx0, top);
        ctx.lineTo(tx0, floor);
        ctx.lineTo(tx1, floor);
        ctx.lineTo(tx1, top);
        ctx.stroke();
        ctx.strokeStyle = INK.cool;
        ctx.beginPath();
        ctx.moveTo(tx0, surf);
        ctx.lineTo(tx1, surf);
        ctx.stroke();
        // Cube
        const cx = (tx0 + tx1) / 2;
        const bottomY = surf + s.y * scale;
        const sidePx = a * scale;
        ctx.fillStyle = "rgba(232,180,126,.22)";
        ctx.fillRect(cx - sidePx / 2, bottomY - sidePx, sidePx, sidePx);
        ctx.strokeStyle = INK.accent;
        ctx.strokeRect(cx - sidePx / 2, bottomY - sidePx, sidePx, sidePx);
        // Displaced volume outline
        const subNow = Math.min(Math.max(s.y, 0), a);
        if (subNow > 0) {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = INK.cool;
          ctx.strokeRect(cx - sidePx / 2 + 3, bottomY - subNow * scale, sidePx - 6, subNow * scale - 2);
          ctx.setLineDash([]);
        }
        // Forces (scale: larger of W and Bfull = 80 px)
        const fk = 80 / Math.max(W, Bfull);
        const Bnow = rf * a * a * subNow * G;
        arrow(ctx, cx - 14, bottomY - sidePx / 2, cx - 14, bottomY - sidePx / 2 + W * fk, INK.fg, 6);
        label(ctx, "W", cx - 30, bottomY - sidePx / 2 + W * fk, INK.fg);
        if (Bnow > 0) {
          arrow(ctx, cx + 14, bottomY - sidePx / 2, cx + 14, bottomY - sidePx / 2 - Bnow * fk, INK.cool, 6);
          label(ctx, "B", cx + 20, bottomY - sidePx / 2 - Bnow * fk, INK.cool);
        }
        if (p.held) {
          const net = Bfull - W;
          label(ctx, `hand holds ${sig(Math.abs(net), 3)} N ${net > 0 ? "down" : "up"}`, cx + sidePx / 2 + 10, bottomY - sidePx / 2, INK.good);
        }
        // Pressure on bottom face
        if (subNow > 0) label(ctx, `bottom face: p = ρ_f g h = ${sig(rf * G * subNow, 3)} Pa (gauge)`, tx0 + 8, floor - 8, INK.fg2);
        label(ctx, `${FLUIDS[p.fluid].name}, ρ_f = ${rf} kg/m³ · body ρ = ${p.rhob} kg/m³`, 12, 18, INK.fg3);
      }}
    />
  );
}
