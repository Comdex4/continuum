"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Adding a fan to the same core. The core's fuel flow and thermal efficiency
 * are fixed, so it delivers a fixed jet power ½(V_j² − V₀²) per kg/s of core
 * air. With bypass ratio B that power is shared by (1 + B) times the air,
 * all leaving at one speed V_e (the best split when nothing is lost in the
 * transfer). Thrust per unit core flow is (1 + B)(V_e − V₀), propulsive
 * efficiency 2/(1 + V_e/V₀), TSFC = fuel flow / thrust.
 */

const QR = 43e6; // J/kg, jet fuel

const SPECS: ParamSpec[] = [
  { key: "V0", label: "Flight speed V₀", min: 0, max: 300, step: 5, format: (v) => `${v.toFixed(0)} m/s` },
  { key: "Vj", label: "Turbojet jet speed V_j (B = 0)", min: 400, max: 1100, step: 10, format: (v) => `${v.toFixed(0)} m/s` },
  { key: "B", label: "Bypass ratio B", min: 0, max: 15, step: 0.5, format: (v) => v.toFixed(1) },
  { key: "eta", label: "Core thermal efficiency η_th", min: 0.25, max: 0.55, step: 0.01, format: (v) => v.toFixed(2) },
];

export function fanEngine(V0: number, Vj: number, B: number, eta: number) {
  const P = 0.5 * (Vj * Vj - V0 * V0); // W per kg/s of core air
  const Ve = Math.sqrt(V0 * V0 + (2 * P) / (1 + B));
  const F = (1 + B) * (Ve - V0); // N per kg/s of core air
  const fuel = P / (eta * QR); // kg of fuel per kg of core air
  const etaP = (2 * V0) / (Ve + V0);
  return { Ve, F, etaP, etaO: etaP * eta, tsfc: (fuel / F) * 1e6 }; // tsfc in g/(kN·s)
}

export default function PropulsiveEfficiencySim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { V0: 250, Vj: 900, B: 0, eta: 0.45 });
  const cur = fanEngine(p.V0, p.Vj, p.B, p.eta);
  const jet = fanEngine(p.V0, p.Vj, 0, p.eta);
  const tsfcMax = Math.max(jet.tsfc, 1) * 1.15;

  return (
    <SimFrame
      title="Propulsive efficiency and bypass ratio"
      model="exact"
      height={380}
      assumptions={[
        "Ideal momentum and energy balance: nozzles fully expanded, fuel mass and pressure thrust neglected.",
        "The core's fuel flow and thermal efficiency are held fixed, so its jet power ½ṁ_c(V_j² − V₀²) is fixed; the fan shares it with the bypass air without loss, and both streams leave at the same speed.",
        "Real fans and turbines lose roughly 10% in the transfer, so the gains level off sooner; nacelle weight and drag (not modelled) set the practical bypass ratio.",
        "Fuel heating value 43 MJ/kg. TSFC in g/(kN·s); 28.3 g/(kN·s) = 1 lb/(lbf·h).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Jet speed V_e", value: `${sig(cur.Ve, 3)} m/s` },
        { label: "Thrust per kg/s of core air", value: `${sig(cur.F, 4)} N (×${sig(cur.F / jet.F, 3)} turbojet)` },
        { label: "Propulsive efficiency η_p", value: sig(cur.etaP, 3), accent: true },
        { label: "Overall efficiency η_o = η_th·η_p", value: sig(cur.etaO, 3) },
        { label: "TSFC", value: `${sig(cur.tsfc, 3)} g/(kN·s) = ${sig(cur.tsfc / 28.325, 3)} lb/(lbf·h)` },
      ]}
      draw={(ctx, w, h, t) => {
        const split = Math.round(w * 0.48);
        // --- Engine sketch ---
        const cy = h / 2;
        const frac = p.B / (1 + p.B);
        const R = h * 0.36; // outer radius of the flow
        const rc = R * Math.sqrt(1 / (1 + p.B)); // core radius with area ∝ mass flow (same speed)
        const x0 = 24;
        const x1 = split - 70;
        ctx.strokeStyle = INK.fg3;
        ctx.lineWidth = 1;
        ctx.strokeRect(x0 + 30, cy - R, x1 - x0 - 30, 2 * R);
        ctx.fillStyle = "rgba(232,180,126,.18)";
        ctx.fillRect(x0 + 30, cy - rc, x1 - x0 - 30, 2 * rc);
        if (p.B > 0) {
          ctx.fillStyle = "rgba(157,182,212,.14)";
          ctx.fillRect(x0 + 30, cy - R, x1 - x0 - 30, R - rc);
          ctx.fillRect(x0 + 30, cy + rc, x1 - x0 - 30, R - rc);
        }
        label(ctx, "core", x0 + 38, cy + 3, INK.accent);
        if (p.B > 0) label(ctx, `bypass ×${sig(p.B, 3)}`, x0 + 38, cy - R + 12, INK.cool);
        // moving dashes: speed proportional to the stream speed
        const scale = (split - x1 - 10) / 1100;
        const dash = (y: number, v: number, color: string) => {
          const len = Math.max(4, v * scale);
          arrow(ctx, x1 + 4, y, x1 + 4 + len, y, color, 5);
          const ph = ((t * v * 0.15) % 20) / 20;
          ctx.fillStyle = color;
          for (let k = 0; k < 3; k++) {
            const xx = x1 + 4 + ((ph + k / 3) % 1) * len;
            ctx.fillRect(xx, y - 1, 2, 2);
          }
        };
        dash(cy, cur.Ve, INK.accent);
        if (p.B > 0) {
          dash(cy - (R + rc) / 2, cur.Ve, INK.cool);
          dash(cy + (R + rc) / 2, cur.Ve, INK.cool);
        }
        if (p.V0 > 0) arrow(ctx, x0 - 16, cy, x0 - 16 + Math.max(4, p.V0 * scale), cy, INK.fg2, 5);
        label(ctx, `V₀ = ${p.V0} m/s`, x0 - 16, cy + R + 18, INK.fg2);
        label(ctx, `V_e = ${sig(cur.Ve, 3)} m/s`, x1 - 10, cy + R + 18, INK.accent);
        label(ctx, `bypass share of the air: ${sig(100 * frac, 3)}%`, x0 - 16, 16, INK.fg3);

        // --- η_p and TSFC against bypass ratio ---
        ctx.save();
        ctx.translate(split, 0);
        const half = Math.round(h / 2);
        const A = axes(w - split, half, 0, 15, 0, 1, { l: 44, r: 14, t: 16, b: 24 });
        drawGrid(ctx, A, { xLabel: "B", yLabel: "η_p" });
        plotFn(ctx, A, (b) => fanEngine(p.V0, p.Vj, b, p.eta).etaP, INK.accent, 2);
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(A.X(p.B), A.Y(cur.etaP), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(0, half);
        const Bx = axes(w - split, h - half, 0, 15, 0, tsfcMax, { l: 44, r: 14, t: 12, b: 30 });
        drawGrid(ctx, Bx, { xLabel: "bypass ratio B", yLabel: "TSFC g/(kN·s)" });
        plotFn(ctx, Bx, (b) => fanEngine(p.V0, p.Vj, b, p.eta).tsfc, INK.cool, 2);
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(Bx.X(p.B), Bx.Y(cur.tsfc), 4, 0, Math.PI * 2);
        ctx.fill();
        if (p.V0 > 0) label(ctx, `limit as B → ∞: V₀/(η_th Q_R) = ${sig((p.V0 / (p.eta * QR)) * 1e6, 3)}`, Bx.left + 6, Bx.top + 12, INK.fg3);
        ctx.restore();
      }}
    />
  );
}
