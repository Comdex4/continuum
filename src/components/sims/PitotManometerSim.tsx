"use client";

import { SimFrame, useParams, axes, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { pitotDeltaP } from "./expfluids";

/**
 * A pitot-static probe in sea-level air read on a liquid manometer. The true
 * p₀ − p is the isentropic stagnation pressure rise, so the error of the
 * incompressible formula and the manometer's resolution limit can be
 * compared across the whole speed range.
 */

const R = 287.05;
const P_STATIC = 101325;
const T_STATIC = 288.15;
const RHO = P_STATIC / (R * T_STATIC);
const A_SOUND = Math.sqrt(1.4 * R * T_STATIC);
const G = 9.81;
/** Usable scale length of the manometer tube (mm). */
const TUBE = 400;

const LIQUIDS = [
  { name: "water", rho: 998 },
  { name: "oil", rho: 800 },
  { name: "mercury", rho: 13546 },
];

const SPECS: ParamSpec[] = [
  { key: "V", label: "Airspeed V (m/s)", min: 1, max: 300, step: 1 },
  {
    key: "liquid",
    label: "Manometer liquid",
    min: 0,
    max: 2,
    step: 1,
    options: [
      { value: 0, label: "Water" },
      { value: 1, label: "Oil" },
      { value: 2, label: "Mercury" },
    ],
  },
  { key: "theta", label: "Tube angle θ from horizontal (deg)", min: 5, max: 90, step: 1 },
  { key: "res", label: "Reading resolution (mm)", min: 0.1, max: 2, step: 0.1 },
];

const deltaP = (V: number) => pitotDeltaP(V / A_SOUND, P_STATIC);
/** Error of V = √(2Δp/ρ), in per cent. */
const incompressibleError = (V: number) => (Math.sqrt((2 * deltaP(V)) / RHO) / V - 1) * 100;

export default function PitotManometerSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { V: 20, liquid: 0, theta: 90, res: 0.5 });
  const liq = LIQUIDS[Math.round(p.liquid)] ?? LIQUIDS[0];
  const sinT = Math.sin((p.theta * Math.PI) / 180);
  /** Scale reading (mm along the tube) for a speed. */
  const reading = (V: number) => (deltaP(V) / ((liq.rho - RHO) * G * sinT)) * 1000;
  /** Relative uncertainty in V (per cent) from the reading resolution: ½ u_L/L. */
  const resolutionError = (V: number) => (50 * p.res) / reading(V);
  const dp = deltaP(p.V);
  const M = p.V / A_SOUND;
  const L = reading(p.V);
  const off = L > TUBE;
  const errInc = incompressibleError(p.V);
  const uV = resolutionError(p.V);

  return (
    <SimFrame
      title="Pitot-static probe and manometer"
      model="exact"
      height={430}
      assumptions={[
        "Static conditions are sea-level standard air: p = 101 325 Pa, T = 288.15 K, ρ = 1.225 kg/m³, speed of sound 340 m/s.",
        "The true p₀ − p is the isentropic stagnation pressure rise for γ = 1.4 (subsonic). The probe is ideal: aligned, in steady uniform flow, with no viscous or turbulence effects.",
        "Manometer: Δp = (ρ_m − ρ_air) g L sin θ, with a reservoir large enough that its level does not move, and a 400 mm scale. Liquids: water 998, oil 800, mercury 13 546 kg/m³.",
        "Reading uncertainty: the stated resolution in L, propagated as u_V/V = ½ u_L/L. Uncertainties in angle, density and temperature are not included.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "p₀ − p (Mach number)", value: `${sig(dp, 4)} Pa (M = ${sig(M, 2)})` },
        { label: "Reading along the tube", value: off ? `off scale (${sig(L, 3)} mm > ${TUBE} mm)` : `${sig(L, 3)} ± ${p.res.toFixed(1)} mm`, accent: true },
        { label: "V from √(2Δp/ρ)", value: `${sig(Math.sqrt((2 * dp) / RHO), 4)} m/s (${errInc >= 0.005 ? "+" + sig(errInc, 2) : "<0.01"} %)` },
        { label: "Uncertainty in V from reading", value: `±${sig(uV, 2)} %` },
      ]}
      draw={(ctx, w, h, t) => {
        const top = h * 0.47;
        // --- Flow and probe ---
        const yc = top * 0.58;
        const xNose = w * 0.14;
        const xBack = w * 0.38;
        const r = 5;
        ctx.save();
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([6, 10]);
        ctx.lineDashOffset = -((t * Math.min(60, 8 + p.V)) % 16);
        for (const dy of [-34, -18, 18, 34]) {
          ctx.beginPath();
          ctx.moveTo(10, yc + dy);
          ctx.lineTo(xBack + 30, yc + dy);
          ctx.stroke();
        }
        ctx.restore();
        arrow(ctx, 12, yc, xNose - 12, yc, INK.fg2);
        label(ctx, `V = ${p.V} m/s`, 12, yc - 44, INK.fg2);
        ctx.save();
        ctx.fillStyle = "rgba(242,241,238,.85)";
        ctx.beginPath();
        ctx.arc(xNose + r, yc, r, Math.PI / 2, (3 * Math.PI) / 2);
        ctx.lineTo(xBack, yc - r);
        ctx.lineTo(xBack, yc + r);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(xBack - 2 * r, 12, 2 * r, yc - 12);
        ctx.fillStyle = INK.bad;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(xNose + 8 * r, yc + s * r, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        label(ctx, "p₀ at the nose", xNose - 6, yc + 22, INK.accent);
        label(ctx, "p at the side holes", xNose + 8 * r - 10, yc + 36, INK.bad);

        // --- Inclined manometer ---
        const th = (p.theta * Math.PI) / 180;
        const x0 = w * 0.56;
        const yb = top - 14;
        const resW = 34;
        const tubeX = x0 + resW;
        const maxLen = Math.min((w - 20 - tubeX) / Math.max(Math.cos(th), 1e-6), (yb - 16) / Math.sin(th));
        const frac = Math.max(0, Math.min(1, L / TUBE));
        const ex = tubeX + maxLen * Math.cos(th);
        const ey = yb - 6 - maxLen * Math.sin(th);
        // pressure lines from the probe
        ctx.save();
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(xBack - r, 12);
        ctx.lineTo(x0 + resW / 2, 12);
        ctx.lineTo(x0 + resW / 2, yb - 26);
        ctx.stroke();
        ctx.strokeStyle = INK.bad;
        ctx.beginPath();
        ctx.moveTo(xBack - r, 20);
        ctx.lineTo(Math.min(ex, w - 12), 20);
        ctx.lineTo(Math.min(ex, w - 12), Math.max(ey, 22));
        ctx.stroke();
        // reservoir and tube
        ctx.strokeStyle = INK.fg3;
        ctx.strokeRect(x0, yb - 26, resW, 26);
        ctx.fillStyle = "rgba(157,182,212,.55)";
        ctx.fillRect(x0 + 1, yb - 16, resW - 2, 15);
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(tubeX, yb - 6);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = off ? INK.bad : INK.cool;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tubeX, yb - 6);
        ctx.lineTo(tubeX + maxLen * frac * Math.cos(th), yb - 6 - maxLen * frac * Math.sin(th));
        ctx.stroke();
        ctx.restore();
        // scale ticks every 50 mm
        ctx.save();
        ctx.strokeStyle = INK.fg3;
        for (let mm = 0; mm <= TUBE; mm += 50) {
          const f = mm / TUBE;
          const px = tubeX + maxLen * f * Math.cos(th);
          const py = yb - 6 - maxLen * f * Math.sin(th);
          const nx = Math.sin(th) * 6;
          const ny = Math.cos(th) * 6;
          ctx.beginPath();
          ctx.moveTo(px - nx, py - ny);
          ctx.lineTo(px + nx, py + ny);
          ctx.stroke();
        }
        ctx.restore();
        label(ctx, `${liq.name}, θ = ${p.theta}°`, x0, yb + 12, INK.fg3);
        label(ctx, off ? "off scale" : `L = ${sig(L, 3)} mm`, Math.min(w - 70, tubeX + maxLen * frac * Math.cos(th) + 10), Math.max(30, yb - 10 - maxLen * frac * Math.sin(th)), off ? INK.bad : INK.cool);

        // --- Error budget against speed (log–log) ---
        const lx0 = 0;
        const lx1 = Math.log10(300);
        const ax = axes(w, h, lx0, lx1, -2, 2, { l: 48, r: 16, t: top + 22, b: 30 });
        ctx.save();
        ctx.font = INK.mono;
        ctx.lineWidth = 1;
        for (const v of [1, 3, 10, 30, 100, 300]) {
          const x = ax.X(Math.log10(v));
          ctx.strokeStyle = INK.line;
          ctx.beginPath();
          ctx.moveTo(x, ax.top);
          ctx.lineTo(x, ax.top + ax.height);
          ctx.stroke();
          ctx.fillStyle = INK.fg3;
          ctx.textAlign = "center";
          ctx.fillText(String(v), x, ax.top + ax.height + 14);
        }
        for (let k = -2; k <= 2; k++) {
          const y = ax.Y(k);
          ctx.strokeStyle = INK.line;
          ctx.beginPath();
          ctx.moveTo(ax.left, y);
          ctx.lineTo(ax.left + ax.width, y);
          ctx.stroke();
          ctx.fillStyle = INK.fg3;
          ctx.textAlign = "right";
          ctx.fillText(`${10 ** k}%`, ax.left - 6, y + 3);
        }
        ctx.restore();
        label(ctx, "airspeed V (m/s)", ax.left + ax.width, h - 4, INK.fg3, "right");
        // off-scale band
        ctx.save();
        ctx.fillStyle = "rgba(220,143,128,.10)";
        const n = 240;
        for (let i = 0; i < n; i++) {
          const lv = lx0 + ((lx1 - lx0) * (i + 0.5)) / n;
          if (reading(10 ** lv) > TUBE) ctx.fillRect(ax.X(lx0 + ((lx1 - lx0) * i) / n), ax.top, ax.width / n + 0.5, ax.height);
        }
        ctx.restore();
        const curve = (f: (V: number) => number, color: string) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          let pen = false;
          for (let i = 0; i <= n; i++) {
            const lv = lx0 + ((lx1 - lx0) * i) / n;
            const e = f(10 ** lv);
            if (!(e > 0)) {
              pen = false;
              continue;
            }
            const ly = Math.max(-2.2, Math.min(2.2, Math.log10(e)));
            if (pen) ctx.lineTo(ax.X(lv), ax.Y(ly));
            else ctx.moveTo(ax.X(lv), ax.Y(ly));
            pen = true;
          }
          ctx.stroke();
          ctx.restore();
        };
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        curve(incompressibleError, INK.accent);
        curve(resolutionError, INK.cool);
        const xv = ax.X(Math.log10(p.V));
        ctx.strokeStyle = INK.fg2;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(xv, ax.top);
        ctx.lineTo(xv, ax.top + ax.height);
        ctx.stroke();
        ctx.restore();
        label(ctx, "error of √(2Δp/ρ) (compressibility)", ax.left + 6, ax.top + 12, INK.accent);
        label(ctx, "uncertainty from reading resolution", ax.left + 6, ax.top + 26, INK.cool);
        if (reading(300) > TUBE) label(ctx, "shaded: column off the scale", ax.left + ax.width - 4, ax.top + 12, INK.bad, "right");
      }}
    />
  );
}
