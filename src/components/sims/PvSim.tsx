"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const PROCESSES = ["Isobaric (p const)", "Isochoric (V const)", "Isothermal (T const)", "Adiabatic (Q = 0)"];

const SPECS: ParamSpec[] = [
  { key: "process", label: "Process", min: 0, max: 3, step: 1, options: PROCESSES.map((l, i) => ({ value: i, label: l })) },
  { key: "gas", label: "Gas", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Monatomic (γ = 5/3)" }, { value: 1, label: "Diatomic, e.g. air (γ = 1.4)" }] },
  { key: "n", label: "Amount n", min: 0.1, max: 2, step: 0.05, format: (v) => `${v.toFixed(2)} mol` },
  { key: "T1", label: "Initial temperature T₁", min: 200, max: 600, step: 5, format: (v) => `${v} K` },
  { key: "V1", label: "Initial volume V₁", min: 2, max: 30, step: 0.5, format: (v) => `${v} L` },
  { key: "r", label: "Final / initial (V, or p if isochoric)", min: 0.25, max: 4, step: 0.05, format: (v) => `× ${v.toFixed(2)}` },
];

export const R_GAS = 8.314;

export interface ProcessResult {
  p1: number;
  p2: number;
  V2: number;
  T2: number;
  W: number;
  Q: number;
  dU: number;
  path: (s: number) => [number, number];
}

/** Ideal-gas process from state 1 (SI units: Pa, m³, K). W is work done BY the gas. */
export function gasProcess(process: number, gamma: number, n: number, T1: number, V1: number, r: number): ProcessResult {
  const cv = R_GAS / (gamma - 1);
  const p1 = (n * R_GAS * T1) / V1;
  let V2 = V1;
  let p2 = p1;
  let W = 0;
  let path: (s: number) => [number, number];
  if (process === 0) {
    V2 = r * V1;
    W = p1 * (V2 - V1);
    path = (s) => [V1 + s * (V2 - V1), p1];
  } else if (process === 1) {
    p2 = r * p1;
    path = (s) => [V1, p1 + s * (p2 - p1)];
  } else if (process === 2) {
    V2 = r * V1;
    p2 = p1 / r;
    W = n * R_GAS * T1 * Math.log(r);
    path = (s) => {
      const V = V1 + s * (V2 - V1);
      return [V, (p1 * V1) / V];
    };
  } else {
    V2 = r * V1;
    p2 = p1 * r ** -gamma;
    W = (p1 * V1 - p2 * V2) / (gamma - 1);
    path = (s) => {
      const V = V1 + s * (V2 - V1);
      return [V, p1 * (V1 / V) ** gamma];
    };
  }
  const T2 = (p2 * V2) / (n * R_GAS);
  const dU = n * cv * (T2 - T1);
  return { p1, p2, V2, T2, W, Q: dU + W, dU, path };
}

export default function PvSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { process: 0, gas: 1, n: 1, T1: 300, V1: 10, r: 2 });
  const gamma = p.gas === 0 ? 5 / 3 : 1.4;
  const V1 = p.V1 / 1000;
  const res = gasProcess(p.process, gamma, p.n, p.T1, V1, p.r);

  const Vmax = Math.max(V1, res.V2) * 1.3 * 1000;
  const pmax = (Math.max(res.p1, res.p2) * 1.3) / 1000;

  return (
    <SimFrame
      title="Ideal gas p–V diagram"
      model="exact"
      height={380}
      assumptions={[
        "Ideal gas pV = nRT, R = 8.314 J/(mol·K); constant heat capacities cv = R/(γ − 1).",
        "Quasi-static (reversible) processes: the gas passes through equilibrium states.",
        "Sign convention: Q is heat added TO the gas, W is work done BY the gas, so ΔU = Q − W.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "State 1", value: `${sig(res.p1 / 1000, 4)} kPa, ${sig(p.V1, 3)} L, ${sig(p.T1, 4)} K` },
        { label: "State 2", value: `${sig(res.p2 / 1000, 4)} kPa, ${sig(res.V2 * 1000, 3)} L, ${sig(res.T2, 4)} K` },
        { label: "Work by gas W", value: `${sig(res.W, 4)} J`, accent: true },
        { label: "Heat in Q", value: `${sig(res.Q, 4)} J` },
        { label: "ΔU = Q − W", value: `${sig(res.dU, 4)} J` },
      ]}
      draw={(ctx, w, h, t) => {
        const ax = axes(w, h, 0, Vmax, 0, pmax, { l: 52, r: 16, t: 16, b: 30 });
        drawGrid(ctx, ax, { xLabel: "V (L)", yLabel: "p (kPa)" });
        // Isotherms through T1 and T2
        const iso = (T: number, col: string) => {
          ctx.strokeStyle = col;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          let pen = false;
          for (let i = 1; i <= 200; i++) {
            const V = (i / 200) * Vmax;
            const pk = (p.n * R_GAS * T) / (V / 1000) / 1000;
            if (pk > pmax * 1.2) {
              pen = false;
              continue;
            }
            if (pen) ctx.lineTo(ax.X(V), ax.Y(pk));
            else ctx.moveTo(ax.X(V), ax.Y(pk));
            pen = true;
          }
          ctx.stroke();
          ctx.setLineDash([]);
        };
        iso(p.T1, INK.fg3);
        if (Math.abs(res.T2 - p.T1) > 0.5) iso(res.T2, "rgba(157,182,212,.45)");
        // Shaded work area under the path
        ctx.beginPath();
        ctx.moveTo(ax.X(p.V1), ax.Y(0));
        for (let i = 0; i <= 100; i++) {
          const [V, pr] = res.path(i / 100);
          ctx.lineTo(ax.X(V * 1000), ax.Y(pr / 1000));
        }
        ctx.lineTo(ax.X(res.V2 * 1000), ax.Y(0));
        ctx.closePath();
        ctx.fillStyle = res.W >= 0 ? "rgba(232,180,126,.16)" : "rgba(220,143,128,.16)";
        ctx.fill();
        // Path
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const [V, pr] = res.path(i / 100);
          if (i) ctx.lineTo(ax.X(V * 1000), ax.Y(pr / 1000));
          else ctx.moveTo(ax.X(V * 1000), ax.Y(pr / 1000));
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        // Moving state point
        const s = 0.5 - 0.5 * Math.cos((t * Math.PI) / 2.5);
        const [Vs, ps] = res.path(s);
        ctx.beginPath();
        ctx.arc(ax.X(Vs * 1000), ax.Y(ps / 1000), 5, 0, Math.PI * 2);
        ctx.fillStyle = INK.fg;
        ctx.fill();
        const Ts = (ps * Vs) / (p.n * R_GAS);
        label(ctx, `T = ${Ts.toFixed(0)} K`, ax.X(Vs * 1000) + 9, ax.Y(ps / 1000) + 18, INK.fg2);
        const [Va, pa] = res.path(0);
        const [Vb, pb] = res.path(1);
        label(ctx, "1", ax.X(Va * 1000) - 12, ax.Y(pa / 1000) - 6, INK.fg);
        label(ctx, "2", ax.X(Vb * 1000) + 6, ax.Y(pb / 1000) - 6, INK.fg);
        label(ctx, `shaded area = W = ${sig(res.W, 4)} J`, ax.left + ax.width - 4, ax.top + 14, INK.accent, "right");
        label(ctx, "- - isotherms through T₁, T₂", ax.left + ax.width - 4, ax.top + 28, INK.fg3, "right");
      }}
    />
  );
}
