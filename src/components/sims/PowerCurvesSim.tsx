"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Power required and available in level flight with a parabolic drag polar
 * C_D = C_D0 + kC_L², k = 1/(πeAR): P_R = ½ρV³SC_D0 + 2kW²/(ρVS).
 * Propeller: P_A = η·P_shaft; jet: P_A = T·V. Both scale with the density
 * ratio σ. Sailplane: sink rate = P_R/W. ISA standard atmosphere.
 */

interface Craft {
  name: string;
  W: number; // N, at 100% load
  S: number;
  AR: number;
  e: number;
  CD0: number;
  CLmax: number;
  kind: "prop" | "jet" | "glider";
  P?: number; // shaft power at sea level, W
  eta?: number;
  T?: number; // thrust at sea level, N
  vmax: number; // plot range, m/s
}

const CRAFT: Craft[] = [
  { name: "Light aircraft (propeller)", W: 11000, S: 16, AR: 7.5, e: 0.8, CD0: 0.028, CLmax: 1.6, kind: "prop", P: 120e3, eta: 0.8, vmax: 90 },
  { name: "Business jet", W: 80000, S: 30, AR: 8, e: 0.8, CD0: 0.02, CLmax: 1.4, kind: "jet", T: 30000, vmax: 320 },
  { name: "Sailplane", W: 3924, S: 10.5, AR: 22, e: 0.9, CD0: 0.01, CLmax: 1.4, kind: "glider", vmax: 60 },
];

const SPECS: ParamSpec[] = [
  { key: "craft", label: "Aircraft", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Light prop" }, { value: 1, label: "Bizjet" }, { value: 2, label: "Sailplane" }] },
  { key: "alt", label: "Altitude", min: 0, max: 12, step: 0.5, format: (v) => `${v.toFixed(1)} km` },
  { key: "load", label: "Weight (% of maximum)", min: 60, max: 100, step: 1, format: (v) => `${v.toFixed(0)}%` },
];

/** ISA density, kg/m³, for altitude in km (troposphere and lower stratosphere). */
export function isaDensity(hKm: number) {
  const h = hKm * 1000;
  if (h <= 11000) return 1.225 * Math.pow((288.15 - 0.0065 * h) / 288.15, 4.2559);
  const rho11 = 1.225 * Math.pow(216.65 / 288.15, 4.2559);
  return rho11 * Math.exp((-9.80665 * (h - 11000)) / (287.05 * 216.65));
}

export default function PowerCurvesSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { craft: 0, alt: 0, load: 100 });
  const a = CRAFT[Math.round(p.craft)] ?? CRAFT[0];
  const rho = isaDensity(p.alt);
  const sigma = rho / 1.225;
  const W = (a.W * p.load) / 100;
  const k = 1 / (Math.PI * a.e * a.AR);
  const PR = (V: number) => 0.5 * rho * V * V * V * a.S * a.CD0 + (2 * k * W * W) / (rho * V * a.S);
  const PA = (V: number) => (a.kind === "prop" ? a.eta! * a.P! * sigma : a.kind === "jet" ? a.T! * sigma * V : 0);
  const Vs = Math.sqrt((2 * W) / (rho * a.S * a.CLmax));
  const Vmd = Math.sqrt((2 * W) / (rho * a.S)) * Math.pow(k / a.CD0, 0.25);
  const Vmp = Vmd * Math.pow(3, -0.25);
  const Vbr = Vmd * Math.pow(3, 0.25);
  const LDmax = 0.5 / Math.sqrt(k * a.CD0);
  const vTop = a.vmax * Math.max(1, Math.sqrt(1 / sigma));

  // Best climb and top speed by search over the flyable range.
  let best = -Infinity;
  let vBest = NaN;
  let vMax = NaN;
  for (let i = 0; i <= 2000; i++) {
    const V = Vs + ((vTop * 1.5 - Vs) * i) / 2000;
    const rc = (PA(V) - PR(V)) / W;
    if (rc > best) {
      best = rc;
      vBest = V;
    }
    if (a.kind !== "glider" && rc >= 0) vMax = V;
  }
  const flyable = a.kind === "glider" || best > 0;
  const sinkMin = PR(Math.max(Vmp, Vs)) / W;

  const readouts =
    a.kind === "glider"
      ? [
          { label: "Stall speed", value: `${sig(Vs, 3)} m/s` },
          { label: "Minimum sink (at V_mp)", value: `${sig(sinkMin, 3)} m/s at ${sig(Math.max(Vmp, Vs), 3)} m/s`, accent: true },
          { label: "Best glide (L/D)max", value: `${sig(LDmax, 3)} at ${sig(Vmd, 3)} m/s` },
          { label: "Glide from 1000 m, still air", value: `${sig(LDmax, 3)} km` },
          { label: "Density ratio σ", value: sig(sigma, 3) },
        ]
      : [
          { label: "Stall speed", value: `${sig(Vs, 3)} m/s` },
          { label: "V_mp, V_md, 1.32·V_md", value: `${sig(Vmp, 3)}, ${sig(Vmd, 3)}, ${sig(Vbr, 3)} m/s` },
          { label: "(L/D)max", value: sig(LDmax, 3) },
          { label: "Best rate of climb", value: flyable ? `${sig(best, 3)} m/s at ${sig(vBest, 3)} m/s` : "none: above the ceiling", accent: true },
          { label: "Top speed (P_A = P_R)", value: flyable && Number.isFinite(vMax) && vMax < vTop * 1.49 ? `${sig(vMax, 3)} m/s` : "—" },
        ];

  return (
    <SimFrame
      title={a.kind === "glider" ? "Sailplane sink-rate polar" : "Power required and available"}
      model="exact"
      height={380}
      assumptions={[
        "Level, unaccelerated flight with a parabolic drag polar C_D = C_D0 + C_L²/(πeAR); no compressibility, no flap or propeller-slipstream effects. Speeds are true airspeeds.",
        "Representative values for each type, not data for a particular aircraft: light aircraft 11 kN, 16 m², AR 7.5, C_D0 0.028, 120 kW at η = 0.8; business jet 80 kN, 30 m², AR 8, C_D0 0.02, 30 kN of thrust; sailplane 3.9 kN, 10.5 m², AR 22, C_D0 0.010.",
        "Shaft power and thrust taken proportional to air density (a simple lapse model); propeller efficiency held constant, which overstates it at low speed.",
        "ISA standard atmosphere. Curves start at the stall speed set by C_L,max.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      draw={(ctx, w, h) => {
        if (a.kind === "glider") {
          const smax = Math.max(3, PR(a.vmax) / W) * 1.05;
          const A = axes(w, h, 0, a.vmax, -smax, 0.3, { l: 48, r: 16, t: 16, b: 30 });
          drawGrid(ctx, A, { xLabel: "airspeed V (m/s)", yLabel: "vertical speed (m/s)" });
          plotFn(ctx, A, (V) => (V >= Vs ? -PR(V) / W : NaN), INK.accent, 2);
          // tangent from the origin: best glide
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = INK.good;
          ctx.beginPath();
          ctx.moveTo(A.X(0), A.Y(0));
          ctx.lineTo(A.X(a.vmax), A.Y(-a.vmax / LDmax));
          ctx.stroke();
          ctx.restore();
          const dot = (V: number, color: string, text: string) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(A.X(V), A.Y(-PR(V) / W), 4, 0, Math.PI * 2);
            ctx.fill();
            label(ctx, text, A.X(V) + 6, A.Y(-PR(V) / W) + 14, color);
          };
          dot(Math.max(Vmp, Vs), INK.cool, "min sink");
          dot(Vmd, INK.good, "best glide");
          label(ctx, "- - tangent from the origin: flattest glide, slope 1/(L/D)max", A.left + 8, A.top + 12, INK.good);
          return;
        }
        const scale = 1000; // kW
        const pmax = Math.max(PA(vTop), PR(Vs), PR(vTop * 0.8)) / scale;
        const A = axes(w, h, 0, vTop, 0, Math.max(pmax * 1.1, 1), { l: 48, r: 16, t: 16, b: 30 });
        drawGrid(ctx, A, { xLabel: "true airspeed V (m/s)", yLabel: "power (kW)" });
        plotFn(ctx, A, (V) => (V >= Vs ? PR(V) / scale : NaN), INK.accent, 2);
        plotFn(ctx, A, (V) => (V >= Vs ? PA(V) / scale : NaN), INK.cool, 2);
        // stall boundary
        ctx.save();
        ctx.strokeStyle = INK.bad;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(A.X(Vs), A.top);
        ctx.lineTo(A.X(Vs), A.top + A.height);
        ctx.stroke();
        ctx.restore();
        label(ctx, "stall", A.X(Vs) + 4, A.top + A.height - 6, INK.bad);
        const mark = (V: number, color: string, text: string, dy: number) => {
          if (V < Vs || V > vTop) return;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(A.X(V), A.Y(PR(V) / scale), 4, 0, Math.PI * 2);
          ctx.fill();
          label(ctx, text, A.X(V), A.Y(PR(V) / scale) + dy, color, "center");
        };
        mark(Vmp, INK.fg, "min power", 16);
        mark(Vmd, INK.good, "min drag", -10);
        mark(Vbr, INK.fg2, "1.32·V_md", 16);
        if (flyable && Number.isFinite(vBest)) {
          ctx.save();
          ctx.strokeStyle = INK.good;
          ctx.beginPath();
          ctx.moveTo(A.X(vBest), A.Y(PR(vBest) / scale));
          ctx.lineTo(A.X(vBest), A.Y(PA(vBest) / scale));
          ctx.stroke();
          ctx.restore();
          label(ctx, "excess power → climb", A.X(vBest) + 6, (A.Y(PR(vBest) / scale) + A.Y(PA(vBest) / scale)) / 2, INK.good);
        }
        label(ctx, `— power required   — power available (${a.kind === "prop" ? "propeller, ≈ constant" : "jet, T·V"})`, A.left + 8, A.top + 12, INK.fg2);
      }}
    />
  );
}
