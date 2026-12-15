"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Longitudinal static and short-period stability of a conventional aircraft.
 * Static: Cm = Cm0 + Cmα α + Cmδ δe with Cmα = −a_w (x_np − x_cg), x in
 * fractions of the mean aerodynamic chord. Dynamic: the short-period mode
 * as a damped oscillator α″ + 2ζω α′ + ω² α = 0, ω² = −K Cmα. Illustrative
 * coefficients for a light aircraft; the structure, not the numbers, is the point.
 */

const AW = 5.0; // wing lift-curve slope, 1/rad
const AT_RATIO = 0.8; // a_t / a_w
const DEPS = 0.4; // downwash gradient dε/dα
const CM0 = 0.06;
const CMDE = -1.2; // per rad of elevator
const K = 18; // s⁻² per unit (−Cmα)
const DEG = Math.PI / 180;

export function neutralPoint(VH: number) {
  return 0.25 + VH * AT_RATIO * (1 - DEPS);
}

const SPECS: ParamSpec[] = [
  { key: "xcg", label: "Centre of gravity x_cg (fraction of chord)", min: 0.05, max: 0.75, step: 0.01, format: (v) => `${(v * 100).toFixed(0)}% MAC` },
  { key: "VH", label: "Tail volume coefficient V_H", min: 0.2, max: 0.9, step: 0.01, format: (v) => v.toFixed(2) },
  { key: "de", label: "Elevator deflection δe (trailing edge down +)", min: -10, max: 10, step: 0.5, format: (v) => `${v.toFixed(1)}°` },
  { key: "kick", label: "Gust: initial pitch disturbance", min: 0, max: 8, step: 0.5, format: (v) => `${v.toFixed(1)}°` },
];

export default function PitchStabilitySim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { xcg: 0.25, VH: 0.5, de: 0, kick: 4 });
  const xnp = neutralPoint(p.VH);
  const SM = xnp - p.xcg;
  const Cma = -AW * SM;
  const Cm0 = CM0 + CMDE * p.de * DEG;
  const trim = Cma < 0 ? -Cm0 / Cma : NaN; // rad
  const w2 = -K * Cma;
  const damp = 2.2 * p.VH + 0.4; // 2ζω, s⁻¹ (tail pitch damping)
  const resp = useMemo(() => {
    // RK4 on α″ = −damp α′ − w2 α from α = kick, α′ = 0, 0–10 s
    const dt = 0.01;
    let a = p.kick * DEG;
    let v = 0;
    const out: number[] = [a];
    const f = (a1: number, v1: number) => [v1, -damp * v1 - w2 * a1];
    for (let i = 0; i < 1000; i++) {
      const k1 = f(a, v);
      const k2 = f(a + (dt / 2) * k1[0], v + (dt / 2) * k1[1]);
      const k3 = f(a + (dt / 2) * k2[0], v + (dt / 2) * k2[1]);
      const k4 = f(a + dt * k3[0], v + dt * k3[1]);
      a += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      v += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      out.push(Math.max(-1, Math.min(1, a)));
    }
    return out;
  }, [p.kick, damp, w2]);
  const omegaD = w2 - (damp * damp) / 4;
  const period = omegaD > 0 ? (2 * Math.PI) / Math.sqrt(omegaD) : NaN;
  const zeta = w2 > 0 ? damp / (2 * Math.sqrt(w2)) : NaN;
  const status = SM > 0.005 ? "statically stable" : SM < -0.005 ? "statically UNSTABLE" : "neutrally stable";

  return (
    <SimFrame
      title="Pitch stability: centre of gravity vs neutral point"
      model="illustrative"
      height={420}
      assumptions={[
        "Linear aerodynamics: wing lift slope 5.0 /rad, tail-to-wing lift slope ratio 0.8, downwash gradient dε/dα = 0.4; aerodynamic centre of the wing at 25% chord.",
        "Neutral point x_np = 0.25 + V_H (a_t/a_w)(1 − dε/dα); static margin = x_np − x_cg.",
        "Short-period motion modelled as a damped oscillator with stiffness proportional to −Cm_α and damping that grows with tail size. Constants are representative of a light aircraft, not a specific type.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Neutral point x_np", value: `${sig(xnp * 100, 3)}% MAC` },
        { label: "Static margin (x_np − x_cg)", value: `${sig(SM * 100, 3)}% MAC: ${status}`, accent: true },
        { label: "Cm_α (per rad)", value: sig(Cma, 3) },
        { label: "Trim angle of attack", value: Number.isFinite(trim) ? (Math.abs(trim) < 0.35 ? `${sig(trim / DEG, 3)}° (C_L ≈ ${sig(AW * trim, 3)})` : "outside the linear range") : "no stable trim" },
        { label: "Short period", value: w2 <= 0 ? "divergent: pitch runs away" : Number.isFinite(period) ? `${sig(period, 3)} s, damping ratio ζ = ${sig(zeta, 2)}` : `overdamped (ζ = ${sig(zeta, 2)})` },
      ]}
      draw={(ctx, w, h, t) => {
        const split = Math.round(w * 0.56);
        const topH = Math.round(h * 0.5);
        // --- Aircraft side view, pitched by the disturbance response ---
        const tt = t % 10;
        const idx = Math.min(resp.length - 1, Math.round(tt / 0.01));
        const ang = resp[idx];
        const cx = split / 2;
        const cy = topH / 2 + 6;
        const s = split * 0.42;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.strokeStyle = INK.fg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-s * 0.55, 0);
        ctx.lineTo(s, 0);
        ctx.stroke();
        // wing (chord bar from x = −0.25c to 0.75c relative to its quarter-chord at the origin)
        const c = s * 0.32;
        const xw = -c * 0.25;
        ctx.fillStyle = "rgba(242,241,238,.25)";
        ctx.fillRect(xw - c * 0.25, -3, c, 6);
        // tail
        ctx.fillRect(s * 0.78, -2, c * 0.45, 4);
        ctx.beginPath();
        ctx.moveTo(s * 0.85, 0);
        ctx.lineTo(s, -s * 0.22);
        ctx.lineTo(s, 0);
        ctx.closePath();
        ctx.fill();
        // CG and NP markers along the chord
        const X = (frac: number) => xw - c * 0.25 + frac * c;
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(X(p.xcg), 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK.cool;
        ctx.beginPath();
        ctx.moveTo(X(xnp), -9);
        ctx.lineTo(X(xnp) - 6, -18);
        ctx.lineTo(X(xnp) + 6, -18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.lineWidth = 1;
        label(ctx, "● CG", 14, 20, INK.accent);
        label(ctx, "▼ neutral point", 14, 34, INK.cool);
        label(ctx, `disturbance now: ${sig(ang / DEG, 2)}°`, split - 10, 20, INK.fg2, "right");
        label(ctx, "relative wind →", 14, topH - 6, INK.fg3);

        // --- Response α(t) ---
        ctx.save();
        ctx.translate(0, topH);
        const lim = Math.max(2, p.kick * 1.4);
        const R = axes(split, h - topH, 0, 10, -lim, lim, { l: 44, r: 10, t: 10, b: 28 });
        drawGrid(ctx, R, { xLabel: "t (s)", yLabel: "pitch disturbance (°)" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(R.left, R.top, R.width, R.height);
        ctx.clip();
        ctx.strokeStyle = w2 <= 0 ? INK.bad : INK.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        resp.forEach((a, i) => (i ? ctx.lineTo(R.X(i * 0.01), R.Y(a / DEG)) : ctx.moveTo(R.X(0), R.Y(a / DEG))));
        ctx.stroke();
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(R.X(tt), R.top);
        ctx.lineTo(R.X(tt), R.top + R.height);
        ctx.stroke();
        ctx.restore();
        ctx.restore();

        // --- Cm vs α ---
        ctx.save();
        ctx.translate(split, 0);
        const B = axes(w - split, h, -6, 16, -0.6, 0.6, { l: 46, r: 14, t: 16, b: 30 });
        drawGrid(ctx, B, { xLabel: "α (°)", yLabel: "pitching moment C_m" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(B.left, B.top, B.width, B.height);
        ctx.clip();
        plotFn(ctx, B, (aDeg) => Cm0 + Cma * aDeg * DEG, SM > 0 ? INK.good : INK.bad, 2);
        ctx.restore();
        if (Number.isFinite(trim) && Math.abs(trim / DEG) < 16) {
          ctx.fillStyle = INK.fg;
          ctx.beginPath();
          ctx.arc(B.X(trim / DEG), B.Y(0), 5, 0, Math.PI * 2);
          ctx.fill();
          label(ctx, "trim", B.X(trim / DEG) + 7, B.Y(0) - 7, INK.fg);
        }
        label(ctx, SM > 0 ? "slope < 0: nose-down moment when α rises" : "slope ≥ 0: disturbance is reinforced", B.left + 6, B.top + 26, SM > 0 ? INK.good : INK.bad);
        ctx.restore();
      }}
    />
  );
}
