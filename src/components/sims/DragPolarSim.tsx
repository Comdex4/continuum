"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Finite-wing lift and the parabolic drag polar.
 * C_L = a(α − α_L0) with a = 2π·AR/(AR + 2) up to C_L,max (a simple stall
 * model rounds the peak and drops lift beyond it); C_D = C_D0 + C_L²/(π e AR)
 * below stall, plus a separation drag rise after it.
 */

const SPECS: ParamSpec[] = [
  { key: "alpha", label: "Angle of attack α", min: -4, max: 20, step: 0.25, format: (v) => `${v.toFixed(2)}°` },
  { key: "AR", label: "Aspect ratio AR = b²/S", min: 3, max: 30, step: 0.5, format: (v) => v.toFixed(1) },
  { key: "e", label: "Span efficiency e", min: 0.6, max: 1, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "CD0", label: "Zero-lift drag C_D0", min: 0.008, max: 0.06, step: 0.001, format: (v) => v.toFixed(3) },
];

const AL0 = -2; // zero-lift angle, degrees (cambered section)
const CLMAX = 1.45;
const DEG = Math.PI / 180;

export function liftSlope(AR: number) {
  return (2 * Math.PI * AR) / (AR + 2);
}

export function polar(alphaDeg: number, AR: number, e: number, CD0: number) {
  const a = liftSlope(AR);
  const lin = a * (alphaDeg - AL0) * DEG;
  const W = 3; // degrees over which the lift curve rounds into stall
  const aS = AL0 + CLMAX / (a * DEG) - W / 2; // start of rounding
  const aStall = aS + W; // C_L = C_L,max here, with zero slope
  let CL: number;
  let sep = 0;
  if (alphaDeg <= aS) CL = lin;
  else if (alphaDeg <= aStall) {
    CL = a * DEG * (alphaDeg - AL0 - (alphaDeg - aS) ** 2 / (2 * W));
  } else {
    const d = alphaDeg - aStall;
    CL = CLMAX - 0.45 * (1 - Math.exp(-d / 2.5));
    sep = 0.02 * d + 0.002 * d * d;
  }
  const CD = CD0 + (CL * CL) / (Math.PI * e * AR) + sep;
  return { CL, CD, stalled: alphaDeg > aStall, aStall };
}

export default function DragPolarSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { alpha: 4, AR: 8, e: 0.85, CD0: 0.025 });
  const cur = polar(p.alpha, p.AR, p.e, p.CD0);
  const k = 1 / (Math.PI * p.e * p.AR);
  const LDmax = 0.5 / Math.sqrt(p.CD0 * k);
  const CLopt = Math.sqrt(p.CD0 / k);
  const induced = cur.CL * cur.CL * k;

  return (
    <SimFrame
      title="Finite wing: lift curve and drag polar"
      model="illustrative"
      height={380}
      assumptions={[
        "Lift slope of a finite wing a = 2π·AR/(AR + 2) (a common approximation of lifting-line theory), zero-lift angle −2° (cambered section).",
        "Parabolic drag polar C_D = C_D0 + C_L²/(πeAR): parasite drag plus lift-induced drag. Valid below stall at low Mach number.",
        "Stall is modelled schematically (C_L,max = 1.45, then lift loss and a drag rise); real stall depends on the section, Reynolds number and planform.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "C_L, C_D", value: `${sig(cur.CL, 3)}, ${sig(cur.CD, 3)}${cur.stalled ? " (stalled)" : ""}` },
        { label: "Lift-to-drag ratio L/D", value: sig(cur.CL / cur.CD, 3), accent: true },
        { label: "Induced share of drag", value: cur.stalled ? "— (separated)" : `${sig((100 * induced) / cur.CD, 3)}%` },
        { label: "(L/D)_max = ½√(πeAR/C_D0)", value: `${sig(LDmax, 3)} at C_L = ${sig(CLopt, 3)}` },
        { label: "Lift slope a", value: `${sig(liftSlope(p.AR), 3)} /rad (2D: 6.28)` },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.48);
        // --- Lift curve ---
        const A = axes(split, h, -4, 20, -0.4, 1.8, { l: 44, r: 10, t: 16, b: 30 });
        drawGrid(ctx, A, { xLabel: "α (°)", yLabel: "C_L" });
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(A.X(-4), A.Y(2 * Math.PI * (-4 - AL0) * DEG));
        ctx.lineTo(A.X(20), A.Y(2 * Math.PI * (20 - AL0) * DEG));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(A.left, A.top, A.width, A.height);
        ctx.clip();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 240; i++) {
          const al = -4 + (24 * i) / 240;
          const q = polar(al, p.AR, p.e, p.CD0);
          if (i) ctx.lineTo(A.X(al), A.Y(q.CL));
          else ctx.moveTo(A.X(al), A.Y(q.CL));
        }
        ctx.stroke();
        ctx.restore();
        ctx.lineWidth = 1;
        ctx.fillStyle = cur.stalled ? INK.bad : INK.fg;
        ctx.beginPath();
        ctx.arc(A.X(p.alpha), A.Y(cur.CL), 5, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, "- - 2D thin airfoil, 2π", A.left + 8, A.top + 26, INK.fg3);
        label(ctx, `— this wing, AR = ${p.AR}`, A.left + 8, A.top + 40, INK.accent);

        // --- Drag polar ---
        ctx.save();
        ctx.translate(split, 0);
        const B = axes(w - split, h, 0, 0.2, -0.4, 1.8, { l: 44, r: 14, t: 16, b: 30 });
        drawGrid(ctx, B, { xLabel: "C_D", yLabel: "C_L" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(B.left, B.top, B.width, B.height);
        ctx.clip();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 240; i++) {
          const al = -4 + (24 * i) / 240;
          const q = polar(al, p.AR, p.e, p.CD0);
          if (i) ctx.lineTo(B.X(q.CD), B.Y(q.CL));
          else ctx.moveTo(B.X(q.CD), B.Y(q.CL));
        }
        ctx.stroke();
        // tangent from the origin: best L/D
        ctx.strokeStyle = INK.good;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(B.X(0), B.Y(0));
        ctx.lineTo(B.X(0.2), B.Y(0.2 * LDmax));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        ctx.fillStyle = cur.stalled ? INK.bad : INK.fg;
        ctx.beginPath();
        ctx.arc(B.X(Math.min(cur.CD, 0.2)), B.Y(cur.CL), 5, 0, Math.PI * 2);
        ctx.fill();
        label(ctx, `- - tangent from origin: (L/D)max ≈ ${sig(LDmax, 3)}`, B.left + 8, B.top + 26, INK.good);
        ctx.restore();
      }}
    />
  );
}
