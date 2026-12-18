"use client";

import { SimFrame, useParams, axes, label, arrow, INK, sig, type Axes, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Series RLC circuit driven by a sinusoidal source in steady state: phasor
 * diagram (V_R, V_L, V_C adding to the supply) and the frequency response of
 * the current's amplitude and phase. Exact phasor algebra, Z = R + j(ωL − 1/ωC).
 */

const TWO_PI = 2 * Math.PI;
const DEG = 180 / Math.PI;

const SPECS: ParamSpec[] = [
  { key: "R", label: "Resistance R", min: 1, max: 200, step: 1, unit: "Ω" },
  { key: "L", label: "Inductance L", min: 1, max: 200, step: 1, unit: "mH" },
  { key: "C", label: "Capacitance C", min: 0.1, max: 20, step: 0.1, unit: "μF" },
  { key: "f", label: "Drive frequency f", min: 10, max: 20000, step: 1, unit: "Hz" },
  { key: "V", label: "Supply voltage (rms)", min: 1, max: 20, step: 0.5, unit: "V" },
];

export function seriesRlc(R: number, L: number, C: number, f: number, V: number) {
  const w = TWO_PI * f;
  const XL = w * L;
  const XC = 1 / (w * C);
  const Z = Math.hypot(R, XL - XC);
  const I = V / Z;
  return { XL, XC, Z, I, phi: Math.atan2(XL - XC, R), VR: I * R, VL: I * XL, VC: I * XC, P: I * I * R, pf: R / Z };
}

/** Log-frequency axes: x in log10(f). */
function logGrid(ctx: CanvasRenderingContext2D, A: Axes, yTicks: number[], yFmt: (v: number) => string, yLabel: string, xLabel?: string) {
  ctx.save();
  ctx.font = INK.mono;
  ctx.lineWidth = 1;
  ctx.strokeStyle = INK.line;
  ctx.fillStyle = INK.fg3;
  ctx.beginPath();
  for (let k = Math.floor(A.x0); k <= Math.ceil(A.x1); k++) {
    for (const m of [1, 2, 5]) {
      const x = k + Math.log10(m);
      if (x < A.x0 || x > A.x1) continue;
      ctx.moveTo(Math.round(A.X(x)) + 0.5, A.top);
      ctx.lineTo(Math.round(A.X(x)) + 0.5, A.top + A.height);
    }
  }
  for (const y of yTicks) {
    ctx.moveTo(A.left, Math.round(A.Y(y)) + 0.5);
    ctx.lineTo(A.left + A.width, Math.round(A.Y(y)) + 0.5);
  }
  ctx.stroke();
  ctx.strokeStyle = INK.line2;
  ctx.strokeRect(A.left, A.top, A.width, A.height);
  ctx.textAlign = "center";
  if (xLabel !== undefined) {
    for (let k = Math.floor(A.x0); k <= Math.ceil(A.x1); k++) {
      for (const m of [1, 2, 5]) {
        const x = k + Math.log10(m);
        if (x < A.x0 || x > A.x1) continue;
        const f = m * 10 ** k;
        ctx.fillText(f >= 1000 ? `${sig(f / 1000, 2)}k` : `${sig(f, 2)}`, A.X(x), A.top + A.height + 13);
      }
    }
    ctx.textAlign = "right";
    ctx.fillText(xLabel, A.left + A.width, A.top + A.height + 25);
  }
  ctx.textAlign = "right";
  for (const y of yTicks) ctx.fillText(yFmt(y), A.left - 5, A.Y(y) + 3);
  ctx.textAlign = "left";
  ctx.fillText(yLabel, A.left + 4, A.top + 10);
  ctx.restore();
}

export default function RlcPhasorSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { R: 10, L: 50, C: 2, f: 400, V: 5 });
  const L = p.L * 1e-3;
  const C = p.C * 1e-6;
  const s = seriesRlc(p.R, L, C, p.f, p.V);
  const f0 = 1 / (TWO_PI * Math.sqrt(L * C));
  const Q = Math.sqrt(L / C) / p.R;
  const bw = p.R / (TWO_PI * L);
  const I0 = p.V / p.R;
  const phiDeg = s.phi * DEG;
  const fA = (v: number) => (v >= 1000 ? `${sig(v / 1000, 4)} kHz` : `${sig(v, 4)} Hz`);

  return (
    <SimFrame
      title="RLC resonance explorer"
      model="exact"
      height={400}
      assumptions={[
        "Ideal series R, L and C driven by a sinusoidal source in steady state: the switch-on transient has decayed (a few times 2L/R).",
        "Phasors are rms values. The diagram rotates at a slow display rate, not at the drive frequency; only relative angles and lengths matter.",
        "Positive φ means the supply voltage leads the current (inductive); negative means it lags (capacitive).",
        "The shaded half-power band runs from (√(1 + 1/4Q²) − 1/2Q)·f0 to (√(1 + 1/4Q²) + 1/2Q)·f0: its width is exactly Δf = f0/Q = R/(2πL), and it is centred on f0 = 1/(2π√LC) on the log axis (geometrically, not arithmetically).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "X_L, X_C", value: `${sig(s.XL, 4)} Ω, ${sig(s.XC, 4)} Ω` },
        { label: "|Z|, φ", value: `${sig(s.Z, 4)} Ω, ${sig(phiDeg, 3)}° (${Math.abs(phiDeg) < 0.5 ? "resonant" : phiDeg > 0 ? "voltage leads" : "voltage lags"})` },
        { label: "I_rms", value: `${sig(s.I * 1000, 4)} mA`, accent: true },
        { label: "V_R, V_L, V_C (rms)", value: `${sig(s.VR, 3)} V, ${sig(s.VL, 3)} V, ${sig(s.VC, 3)} V` },
        { label: "Average power, power factor", value: `${sig(s.P, 3)} W, ${sig(s.pf, 3)}` },
        { label: "f0, Q, bandwidth", value: `${fA(f0)}, ${sig(Q, 3)}, ${fA(bw)}` },
      ]}
      draw={(ctx, w, h, t) => {
        // Phasor diagram.
        const pw = Math.min(w * 0.42, h);
        const cx = pw / 2 + 6;
        const cy = h / 2;
        const ext = Math.max(Math.hypot(s.VR, Math.max(s.VL, s.VC)), p.V, 1e-9);
        const sc = (pw / 2 - 26) / ext;
        const th = 0.6 * t; // display rotation, rad
        const rot = (mag: number, ang: number): [number, number] => [mag * Math.cos(th + ang) * sc, -mag * Math.sin(th + ang) * sc];
        ctx.save();
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.arc(cx, cy, p.V * sc, 0, TWO_PI);
        ctx.stroke();
        ctx.restore();
        const [rx, ry] = rot(s.VR, 0);
        const [lx, ly] = rot(s.VL, Math.PI / 2);
        const [kx, ky] = rot(s.VC, -Math.PI / 2);
        arrow(ctx, cx, cy, cx + rx, cy + ry, INK.fg2, 6);
        arrow(ctx, cx + rx, cy + ry, cx + rx + lx, cy + ry + ly, INK.good, 6);
        arrow(ctx, cx + rx + lx, cy + ry + ly, cx + rx + lx + kx, cy + ry + ly + ky, INK.cool, 6);
        ctx.save();
        ctx.lineWidth = 2;
        arrow(ctx, cx, cy, cx + rx + lx + kx, cy + ry + ly + ky, INK.accent, 8);
        ctx.restore();
        // Current phasor, on its own scale, along V_R.
        const iLen = pw / 2 - 30;
        arrow(ctx, cx, cy, cx + Math.cos(th) * iLen * 0.45, cy - Math.sin(th) * iLen * 0.45, INK.fg, 5);
        label(ctx, "I", cx + Math.cos(th) * iLen * 0.5, cy - Math.sin(th) * iLen * 0.5, INK.fg);
        label(ctx, "V_R", cx + rx / 2 + 4, cy + ry / 2 - 4, INK.fg2);
        label(ctx, "V_L", cx + rx + lx / 2 + 4, cy + ry + ly / 2, INK.good);
        label(ctx, "V_C", cx + rx + lx + kx / 2 + 4, cy + ry + ly + ky / 2, INK.cool);
        label(ctx, "V supply", cx + (rx + lx + kx) + 6, cy + (ry + ly + ky) + 12, INK.accent);
        label(ctx, "phasors (rms), rotating together", 8, 14, INK.fg3);
        // Frequency response.
        const gx = pw + 20;
        if (w - gx < 150) return;
        const x0 = Math.log10(f0) - 1;
        const x1 = Math.log10(f0) + 1;
        const gh = (h - 30) / 2;
        const Ai = axes(w - gx, gh + 8, x0, x1, 0, 1.08 * I0 * 1000, { l: 52, r: 12, t: 14, b: 6 });
        const Ap = axes(w - gx, gh + 8, x0, x1, -95, 95, { l: 52, r: 12, t: 10, b: 30 });
        ctx.save();
        ctx.translate(gx, 0);
        const iTicks = [0, 0.25, 0.5, 0.75, 1].map((v) => v * I0 * 1000);
        logGrid(ctx, Ai, iTicks, (v) => sig(v, 2), "I_rms (mA)");
        // Half-power band.
        const lo = f0 * (Math.sqrt(1 + 1 / (4 * Q * Q)) - 1 / (2 * Q));
        const hi = f0 * (Math.sqrt(1 + 1 / (4 * Q * Q)) + 1 / (2 * Q));
        const bl = Math.max(x0, Math.log10(lo));
        const bh = Math.min(x1, Math.log10(hi));
        ctx.fillStyle = "rgba(232,180,126,.08)";
        ctx.fillRect(Ai.X(bl), Ai.top, Ai.X(bh) - Ai.X(bl), Ai.height);
        ctx.fillRect(Ap.X(bl), gh + 8 + Ap.top, Ap.X(bh) - Ap.X(bl), Ap.height);
        const n = 300;
        ctx.strokeStyle = INK.fg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n;
          const r = seriesRlc(p.R, L, C, 10 ** x, p.V);
          if (i === 0) ctx.moveTo(Ai.X(x), Ai.Y(r.I * 1000));
          else ctx.lineTo(Ai.X(x), Ai.Y(r.I * 1000));
        }
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(Ai.X(x0), Ai.Y((I0 * 1000) / Math.SQRT2));
        ctx.lineTo(Ai.X(x1), Ai.Y((I0 * 1000) / Math.SQRT2));
        ctx.stroke();
        ctx.restore();
        label(ctx, "I₀/√2", Ai.left + Ai.width - 4, Ai.Y((I0 * 1000) / Math.SQRT2) - 3, INK.fg3, "right");
        ctx.translate(0, gh + 8);
        logGrid(ctx, Ap, [-90, -45, 0, 45, 90], (v) => `${v}°`, "φ (V leads I)", "drive frequency (Hz)");
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n;
          const r = seriesRlc(p.R, L, C, 10 ** x, p.V);
          if (i === 0) ctx.moveTo(Ap.X(x), Ap.Y(r.phi * DEG));
          else ctx.lineTo(Ap.X(x), Ap.Y(r.phi * DEG));
        }
        ctx.stroke();
        ctx.restore();
        // Drive-frequency marker.
        const xf = Math.log10(p.f);
        ctx.save();
        ctx.translate(gx, 0);
        if (xf >= x0 && xf <= x1) {
          ctx.strokeStyle = INK.accent;
          ctx.beginPath();
          ctx.moveTo(Ai.X(xf), Ai.top);
          ctx.lineTo(Ai.X(xf), gh + 8 + Ap.top + Ap.height);
          ctx.stroke();
          ctx.fillStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(Ai.X(xf), Ai.Y(s.I * 1000), 4, 0, TWO_PI);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(Ap.X(xf), gh + 8 + Ap.Y(phiDeg), 4, 0, TWO_PI);
          ctx.fill();
        } else {
          label(ctx, xf < x0 ? "◀ drive f below this range" : "drive f above this range ▶", xf < x0 ? Ai.left + 4 : Ai.left + Ai.width - 4, Ai.top + 24, INK.accent, xf < x0 ? "left" : "right");
        }
        ctx.restore();
      }}
    />
  );
}
