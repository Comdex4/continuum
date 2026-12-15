"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, ramp, type SimProps, type ParamSpec } from "./SimFrame";
import { solveNozzle, GAMMA } from "./gas";

/**
 * Quasi-1D isentropic flow through a converging–diverging nozzle with a
 * normal shock where the back pressure requires one. Air, γ = 1.4.
 */

const SPECS: ParamSpec[] = [
  { key: "Ae", label: "Exit area / throat area", min: 1.2, max: 4, step: 0.05, format: (v) => `Aₑ/A* = ${v.toFixed(2)}` },
  { key: "pb", label: "Back pressure p_b / p₀", min: 0, max: 1, step: 0.005, format: (v) => v.toFixed(3) },
];

const XT = 0.3;
const AIN = 2.5;

export function nozzleArea(x: number, Ae: number) {
  if (x <= XT) return 1 + (AIN - 1) * ((XT - x) / XT) ** 2;
  return 1 + (Ae - 1) * Math.sin((Math.PI / 2) * ((x - XT) / (1 - XT))) ** 2;
}

const REGIME_TEXT: Record<string, string> = {
  subsonic: "Subsonic throughout (a venturi)",
  "shock-in-nozzle": "Choked, normal shock inside the nozzle",
  overexpanded: "Choked, over-expanded: oblique shocks outside",
  design: "Choked, design condition: exit pressure = back pressure",
  underexpanded: "Choked, under-expanded: expansion fans outside",
};

export default function NozzleSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { Ae: 2, pb: 0.9 });
  const sol = useMemo(() => solveNozzle(p.Ae, p.pb), [p.Ae, p.pb]);
  const prof = useMemo(() => {
    const pts: { x: number; A: number; M: number; pr: number }[] = [];
    for (let i = 0; i <= 400; i++) {
      const x = i / 400;
      const A = nozzleArea(x, p.Ae);
      const s = sol.at(A, x <= XT);
      pts.push({ x, A, M: s.M, pr: s.p });
    }
    return pts;
  }, [sol, p.Ae]);
  const exit = prof[prof.length - 1];
  let xShock = NaN;
  if (sol.regime === "shock-in-nozzle") {
    for (const q of prof) if (q.x > XT && q.A >= sol.shockA) {
      xShock = q.x;
      break;
    }
  }
  // Choked mass flow fraction: ṁ/ṁ* = A*/A_t (subsonic case) or 1.
  // ṁ ∝ p₀A·f(M) at the throat; choked flow has M = 1 there.
  const fM = (M: number) => M * (1 + ((GAMMA - 1) / 2) * M * M) ** (-(GAMMA + 1) / (2 * (GAMMA - 1)));
  const mdot = sol.regime === "subsonic" ? fM(sol.at(1, true).M) / fM(1) : 1;

  return (
    <SimFrame
      title="Converging–diverging nozzle"
      model="exact"
      height={460}
      assumptions={[
        "Quasi-one-dimensional, steady, adiabatic flow of air (γ = 1.4) from a reservoir at stagnation pressure p₀.",
        "Isentropic everywhere except across a normal shock, where stagnation pressure drops by the Rankine–Hugoniot ratio.",
        "Flow outside the nozzle (oblique shocks, expansion fans) is described, not computed.",
        "Throat at 30% of the length; the inlet area is 2.5× the throat.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Regime", value: REGIME_TEXT[sol.regime], accent: true },
        { label: "Exit Mach number", value: sig(exit.M, 3) },
        { label: "Exit pressure p_e / p₀", value: sig(exit.pr, 3) },
        { label: "Mass flow / choked mass flow", value: sig(mdot, 3) },
        { label: "Critical back pressures", value: `choking ${sig(sol.p1, 3)}, shock at exit ${sig(sol.p2, 3)}, design ${sig(sol.p3, 3)}` },
      ]}
      draw={(ctx, w, h) => {
        const panel = (h - 20) / 3;
        // --- Nozzle shape coloured by Mach ---
        const L = 50;
        const R = w - 20;
        const mid = 10 + panel / 2;
        const maxR = Math.sqrt(Math.max(AIN, p.Ae));
        const rad = (A: number) => (Math.sqrt(A) / maxR) * (panel / 2 - 6);
        const X = (x: number) => L + x * (R - L);
        for (let i = 0; i < prof.length - 1; i++) {
          const q = prof[i];
          const r = rad(q.A);
          ctx.fillStyle = ramp(Math.min(1, q.M / 3), 0.9);
          ctx.fillRect(X(q.x), mid - r, X(prof[i + 1].x) - X(q.x) + 0.6, 2 * r);
        }
        ctx.strokeStyle = INK.fg;
        ctx.lineWidth = 2;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          prof.forEach((q, i) => (i ? ctx.lineTo(X(q.x), mid + s * rad(q.A)) : ctx.moveTo(X(q.x), mid + s * rad(q.A))));
          ctx.stroke();
        }
        ctx.lineWidth = 1;
        if (Number.isFinite(xShock)) {
          const r = rad(nozzleArea(xShock, p.Ae));
          ctx.strokeStyle = INK.bad;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(X(xShock), mid - r);
          ctx.lineTo(X(xShock), mid + r);
          ctx.stroke();
          ctx.lineWidth = 1;
          label(ctx, "normal shock", X(xShock) + 6, mid - r - 4, INK.bad);
        }
        label(ctx, "throat", X(XT), 10 + panel - 2, INK.fg3, "center");
        label(ctx, "colour: Mach 0 → 3", L, 10 + panel - 2, INK.fg3);

        // --- Pressure ---
        ctx.save();
        ctx.translate(0, panel + 4);
        const P = axes(w, panel, 0, 1, 0, 1.05, { l: 50, r: 20, t: 8, b: 18 });
        drawGrid(ctx, P, { yLabel: "p / p₀" });
        ctx.strokeStyle = INK.cool;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(P.X(0.85), P.Y(p.pb));
        ctx.lineTo(P.X(1), P.Y(p.pb));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "back pressure", P.X(1) - 4, P.Y(p.pb) - 5, INK.cool, "right");
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        prof.forEach((q, i) => (i ? ctx.lineTo(P.X(q.x), P.Y(q.pr)) : ctx.moveTo(P.X(q.x), P.Y(q.pr))));
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.restore();

        // --- Mach ---
        ctx.save();
        ctx.translate(0, 2 * panel + 8);
        const mMax = Math.max(1.5, Math.ceil(Math.max(...prof.map((q) => q.M)) * 2) / 2);
        const M = axes(w, panel, 0, 1, 0, mMax, { l: 50, r: 20, t: 8, b: 22 });
        drawGrid(ctx, M, { yLabel: "Mach", xLabel: "position along nozzle" });
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(M.left, M.Y(1));
        ctx.lineTo(M.left + M.width, M.Y(1));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = INK.good;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        prof.forEach((q, i) => (i ? ctx.lineTo(M.X(q.x), M.Y(q.M)) : ctx.moveTo(M.X(q.x), M.Y(q.M))));
        ctx.stroke();
        ctx.lineWidth = 1;
        label(ctx, "M = 1", M.left + 4, M.Y(1) - 4, INK.fg3);
        ctx.restore();
      }}
    />
  );
}
