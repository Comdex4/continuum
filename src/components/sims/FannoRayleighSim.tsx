"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { normalShock } from "./gas";
import {
  bisect, fannoFLD, fannoT, fannoP, fannoP0, machFromFanno,
  rayT, rayP, rayP0, rayT0, machFromRayleighT0, entropyCp,
} from "./gasdyn";

/**
 * Constant-area duct flow of air (γ = 1.4) with wall friction (Fanno: adiabatic)
 * or heat transfer (Rayleigh: frictionless, heat added uniformly along the
 * duct). States are plotted on the T–s diagram against the sonic reference
 * state, and the Mach number is traced along the duct, including choking.
 */

const SPECS: ParamSpec[] = [
  { key: "mode", label: "Process", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Friction (Fanno)" }, { value: 1, label: "Heating (Rayleigh)" }] },
  { key: "M1", label: "Inlet Mach number M₁ (as supplied)", min: 0.1, max: 3, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "fld", label: "Duct friction parameter fL/D (Fanno)", min: 0, max: 8, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "heat", label: "Stagnation-temperature ratio T₀₂/T₀₁ (Rayleigh)", min: 0.6, max: 3, step: 0.01, format: (v) => v.toFixed(2) },
];

type Regime = "flowing" | "choked-inlet" | "shock" | "shock-expelled" | "too-cold";

interface Duct {
  regime: Regime;
  /** Inlet Mach number actually reached (lower than supplied if the duct chokes subsonically). */
  Min: number;
  xs: number[];
  Ms: number[];
  /** Shock position x/L, if any. */
  xShock: number;
  Mx: number;
  My: number;
}

const N = 160;

export function fannoDuct(M1: number, fld: number): Duct {
  const sup = M1 > 1;
  const fl1 = fannoFLD(M1);
  const xs = Array.from({ length: N + 1 }, (_, i) => i / N);
  if (fld <= fl1) {
    return { regime: "flowing", Min: M1, xs, Ms: xs.map((x) => machFromFanno(fl1 - fld * x, sup)), xShock: NaN, Mx: NaN, My: NaN };
  }
  if (!sup) {
    const Min = machFromFanno(fld, false);
    return { regime: "choked-inlet", Min, xs, Ms: xs.map((x) => machFromFanno(fld * (1 - x), false)), xShock: NaN, Mx: NaN, My: NaN };
  }
  // Supersonic inlet, duct too long: a normal shock in the duct if it fits.
  const My0 = normalShock(M1).M2;
  if (fld >= fannoFLD(My0)) {
    const Min = machFromFanno(fld, false);
    return { regime: "shock-expelled", Min, xs, Ms: xs.map((x) => machFromFanno(fld * (1 - x), false)), xShock: NaN, Mx: NaN, My: NaN };
  }
  const xMax = fl1 / fld; // where the supersonic branch alone would reach M = 1
  const g = (x: number) => {
    const Mx = machFromFanno(fl1 - fld * x, true);
    return fannoFLD(normalShock(Mx).M2) - fld * (1 - x);
  };
  const xShock = bisect(g, 0, xMax * (1 - 1e-9));
  const Mx = machFromFanno(fl1 - fld * xShock, true);
  const My = normalShock(Mx).M2;
  const Ms = xs.map((x) => (x < xShock ? machFromFanno(fl1 - fld * x, true) : machFromFanno(fld * (1 - x), false)));
  return { regime: "shock", Min: M1, xs, Ms, xShock, Mx, My };
}

export function rayleighDuct(M1: number, ratio: number): Duct {
  const sup = M1 > 1;
  const r1 = rayT0(M1);
  const xs = Array.from({ length: N + 1 }, (_, i) => i / N);
  const lim = (1.4 * 1.4 - 1) / (1.4 * 1.4);
  if (r1 * ratio <= 1) {
    if (sup && r1 * ratio <= lim) return { regime: "too-cold", Min: M1, xs, Ms: xs.map(() => NaN), xShock: NaN, Mx: NaN, My: NaN };
    return { regime: "flowing", Min: M1, xs, Ms: xs.map((x) => machFromRayleighT0(r1 * (1 + (ratio - 1) * x), sup)), xShock: NaN, Mx: NaN, My: NaN };
  }
  // Thermal choking: the inlet becomes (or stays) subsonic at the Mach number whose T₀/T₀* is 1/ratio.
  const rin = 1 / ratio;
  const Min = machFromRayleighT0(rin, false);
  return { regime: sup ? "shock-expelled" : "choked-inlet", Min, xs, Ms: xs.map((x) => machFromRayleighT0(rin * (1 + (ratio - 1) * x), false)), xShock: NaN, Mx: NaN, My: NaN };
}

/** T/T* and (s − s*)/c_p along each line, M from 0.08 to 4. */
const LINES = (() => {
  const fan: [number, number][] = [];
  const ray: [number, number][] = [];
  for (let i = 0; i <= 300; i++) {
    const M = 0.08 * Math.pow(4 / 0.08, i / 300);
    fan.push([entropyCp(fannoT(M), fannoP(M)), fannoT(M)]);
    ray.push([entropyCp(rayT(M), rayP(M)), rayT(M)]);
  }
  return { fan, ray };
})();

const REGIME_TEXT: Record<Regime, string> = {
  flowing: "Not choked: the duct passes the supplied flow",
  "choked-inlet": "Choked: sonic at the exit, inlet Mach number and mass flow reduced",
  shock: "Supersonic inlet, duct too long: normal shock in the duct",
  "shock-expelled": "Shock pushed upstream out of the duct: subsonic duct, choked at the exit",
  "too-cold": "Cooling this much would need an infinite Mach number: not attainable",
};

export default function FannoRayleighSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mode: 0, M1: 0.3, fld: 3, heat: 1.5 });
  const fanno = p.mode === 0;
  const M1 = Math.abs(p.M1 - 1) < 0.005 ? 0.995 : p.M1;
  const duct = useMemo(() => (fanno ? fannoDuct(M1, p.fld) : rayleighDuct(M1, p.heat)), [fanno, M1, p.fld, p.heat]);
  const Mout = duct.Ms[duct.Ms.length - 1];
  const Mi = duct.Min;
  const T = fanno ? fannoT : rayT;
  const P = fanno ? fannoP : rayP;
  const P0 = fanno ? fannoP0 : rayP0;
  const ok = duct.regime !== "too-cold";
  const ds = ok ? entropyCp(T(Mout), P(Mout)) - entropyCp(T(Mi), P(Mi)) : NaN;
  const budget = fanno ? `fL*/D at the inlet = ${sig(fannoFLD(M1), 3)}` : `T₀*/T₀₁ at the inlet = ${sig(1 / rayT0(M1), 3)}`;

  return (
    <SimFrame
      title={fanno ? "Fanno flow: friction in a constant-area duct" : "Rayleigh flow: heating in a constant-area duct"}
      model="exact"
      height={420}
      assumptions={[
        "Steady one-dimensional flow of air as a perfect gas, γ = 1.4, in a duct of constant area.",
        "Fanno: adiabatic, wall friction with a constant Darcy friction factor f. Rayleigh: frictionless, heat added (or removed) uniformly along the duct; the gas stays air and no mass is added.",
        "Ratios are to the sonic (*) state of the flow in the duct. When the duct chokes subsonically, the upstream supply (a reservoir and nozzle) is assumed to adjust by passing less mass.",
        "A normal shock is a discontinuity that conserves mass, momentum and energy, so it joins two points of the same Fanno line (and of the same Rayleigh line).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Regime", value: REGIME_TEXT[duct.regime], accent: true },
        { label: "Choking budget", value: budget },
        { label: "Inlet → exit Mach", value: ok ? `${sig(Mi, 3)} → ${sig(Mout, 3)}${Number.isFinite(duct.xShock) ? ` (shock at x/L = ${sig(duct.xShock, 3)}, M ${sig(duct.Mx, 3)} → ${sig(duct.My, 3)})` : ""}` : "—" },
        { label: "p₂/p₁, T₂/T₁, p₀₂/p₀₁", value: ok ? `${sig(P(Mout) / P(Mi), 3)}, ${sig(T(Mout) / T(Mi), 3)}, ${sig(P0(Mout) / P0(Mi), 3)}` : "—" },
        { label: "Entropy change Δs/c_p", value: ok ? sig(ds, 3) : "—" },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.5);
        // ---------- T–s diagram ----------
        const pathS = ok ? duct.Ms.filter(Number.isFinite).map((M) => entropyCp(T(M), P(M))) : [];
        const sLo = Math.min(-1.6, ...pathS.map((v) => v - 0.15));
        const A = axes(split, h, sLo, 0.15, 0, 1.25, { l: 46, r: 12, t: 14, b: 30 });
        drawGrid(ctx, A, { xLabel: "(s − s*)/c_p", yLabel: "T/T*" });
        const line = (pts: [number, number][], color: string, width: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          let pen = false;
          for (const [s, t] of pts) {
            if (s < A.x0 || t > A.y1) {
              pen = false;
              continue;
            }
            if (pen) ctx.lineTo(A.X(s), A.Y(t));
            else ctx.moveTo(A.X(s), A.Y(t));
            pen = true;
          }
          ctx.stroke();
          ctx.lineWidth = 1;
        };
        line(LINES.fan, fanno ? INK.fg2 : INK.fg3, fanno ? 1.6 : 1);
        line(LINES.ray, fanno ? INK.fg3 : INK.fg2, fanno ? 1 : 1.6);
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(A.X(0), A.Y(1), 3, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "M = 1", A.X(0) - 4, A.Y(1) - 8, INK.fg2, "right");
        label(ctx, "Fanno", A.X(entropyCp(fannoT(0.15), fannoP(0.15))), A.Y(fannoT(0.15)) + 14, INK.fg2);
        label(ctx, "Rayleigh", A.X(entropyCp(rayT(0.3), rayP(0.3))) + 6, A.Y(rayT(0.3)), INK.fg2);
        label(ctx, "subsonic branch above M = 1 point (Fanno), supersonic below", A.left + 6, A.top + 8, INK.fg3);
        if (ok) {
          // path along the duct
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 3;
          ctx.beginPath();
          let pen = false;
          duct.Ms.forEach((M, i) => {
            const s = entropyCp(T(M), P(M));
            const t = T(M);
            const sh = Number.isFinite(duct.xShock) && i > 0 && duct.xs[i - 1] < duct.xShock && duct.xs[i] >= duct.xShock;
            if (sh) {
              ctx.stroke();
              ctx.strokeStyle = INK.bad;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(A.X(entropyCp(T(duct.Mx), P(duct.Mx))), A.Y(T(duct.Mx)));
              ctx.lineTo(A.X(entropyCp(T(duct.My), P(duct.My))), A.Y(T(duct.My)));
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.strokeStyle = INK.accent;
              ctx.beginPath();
              pen = false;
            }
            if (pen) ctx.lineTo(A.X(s), A.Y(t));
            else ctx.moveTo(A.X(s), A.Y(t));
            pen = true;
          });
          ctx.stroke();
          ctx.lineWidth = 1;
          const dot = (M: number, color: string, txt: string) => {
            const x = A.X(entropyCp(T(M), P(M)));
            const y = A.Y(T(M));
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, 2 * Math.PI);
            ctx.fill();
            label(ctx, txt, x + 6, y + 4, color);
          };
          dot(Mi, INK.good, "inlet");
          dot(Mout, INK.accent, "exit");
        }

        // ---------- Mach along the duct ----------
        ctx.save();
        ctx.translate(split, 0);
        const finite = duct.Ms.filter(Number.isFinite);
        const mTop = Math.max(1.2, Math.ceil(Math.max(M1, ...finite) * 2) / 2 + 0.2);
        const B = axes(w - split, h, 0, 1, 0, mTop, { l: 40, r: 14, t: 14, b: 30 });
        drawGrid(ctx, B, { xLabel: "x / L", yLabel: "Mach" });
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(B.left, B.Y(1));
        ctx.lineTo(B.left + B.width, B.Y(1));
        ctx.stroke();
        ctx.setLineDash([]);
        if (ok) {
          ctx.strokeStyle = INK.good;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          let pen = false;
          duct.xs.forEach((x, i) => {
            const M = duct.Ms[i];
            const jump = Number.isFinite(duct.xShock) && i > 0 && duct.xs[i - 1] < duct.xShock && x >= duct.xShock;
            if (jump) {
              ctx.lineTo(B.X(duct.xShock), B.Y(duct.Mx));
              ctx.stroke();
              ctx.strokeStyle = INK.bad;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(B.X(duct.xShock), B.Y(duct.Mx));
              ctx.lineTo(B.X(duct.xShock), B.Y(duct.My));
              ctx.stroke();
              ctx.strokeStyle = INK.good;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(B.X(duct.xShock), B.Y(duct.My));
              pen = true;
            }
            if (pen) ctx.lineTo(B.X(x), B.Y(M));
            else ctx.moveTo(B.X(x), B.Y(M));
            pen = true;
          });
          ctx.stroke();
          ctx.lineWidth = 1;
          if (Mi !== M1) label(ctx, `supplied M₁ = ${M1.toFixed(2)}; duct accepts only ${sig(Mi, 3)}`, B.left + 6, B.top + 10, INK.bad);
        } else label(ctx, "not attainable", B.left + 10, B.top + 20, INK.bad);
        label(ctx, "M = 1", B.left + 4, B.Y(1) - 4, INK.fg3);
        ctx.restore();
      }}
    />
  );
}
