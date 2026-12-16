"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { gaussianNoise, seeded } from "./signals-dsp";

/**
 * Cross-correlation delay finder: two noisy sensors see the same source, one
 * delayed. The peak of the normalised cross-correlation estimates the delay.
 */

const FS = 1000;
const MAXLAG = 150;
const COMPONENTS = 300;
const SEP = 0.1;
const SOURCES = ["Broadband", "Narrowband", "Pure tone"];
const SPECS: ParamSpec[] = [
  { key: "source", label: "Source signal", min: 0, max: 2, step: 1, options: SOURCES.map((l, i) => ({ value: i, label: l })) },
  { key: "D", label: "True delay D", min: -80, max: 80, step: 0.1, unit: "ms" },
  { key: "r", label: "Noise ÷ signal (RMS) r", min: 0, max: 5, step: 0.1 },
  { key: "N", label: "Record length N", min: 256, max: 4096, step: 1, options: [256, 1024, 4096].map((v) => ({ value: v, label: `${v}` })) },
];

/** Component frequencies, phases and the common amplitude for unit RMS. */
function components(source: number) {
  const rand = seeded(90210 + source);
  const J = source === 2 ? 1 : COMPONENTS;
  const f: number[] = [];
  const ph: number[] = [];
  for (let j = 0; j < J; j++) {
    f.push(source === 0 ? 2 + 248 * rand() : source === 1 ? 38 + 4 * rand() : 40);
    ph.push(2 * Math.PI * rand());
  }
  return { f, ph, a: Math.sqrt(2 / J) };
}

/** Samples of the source delayed by d seconds, by rotating each component's phasor (exact for any d). */
function render(c: ReturnType<typeof components>, n: number, d: number): Float64Array {
  const out = new Float64Array(n);
  for (let j = 0; j < c.f.length; j++) {
    const step = (2 * Math.PI * c.f[j]) / FS;
    const cs = Math.cos(step);
    const sn = Math.sin(step);
    let re = Math.cos(c.ph[j] - 2 * Math.PI * c.f[j] * d);
    let im = Math.sin(c.ph[j] - 2 * Math.PI * c.f[j] * d);
    for (let i = 0; i < n; i++) {
      out[i] += c.a * re;
      const r2 = re * cs - im * sn;
      im = re * sn + im * cs;
      re = r2;
    }
  }
  return out;
}

export default function XcorrDelaySim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { source: 0, D: 12, r: 1, N: 1024 });
  const source = Math.round(p.source);
  const N = Math.round(p.N);
  const { D, r } = p;

  const comp = useMemo(() => components(source), [source]);
  const clean1 = useMemo(() => render(comp, N, 0), [comp, N]);
  const clean2 = useMemo(() => render(comp, N, D / 1000), [comp, N, D]);
  const res = useMemo(() => {
    const n1 = gaussianNoise(N, 31337);
    const n2 = gaussianNoise(N, 27183);
    const x = clean1.map((v, i) => v + r * n1[i]);
    const y = clean2.map((v, i) => v + r * n2[i]);
    const mean = (v: Float64Array) => v.reduce((s, q) => s + q, 0) / v.length;
    const mx = mean(x);
    const my = mean(y);
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < N; i++) {
      sx += (x[i] - mx) ** 2;
      sy += (y[i] - my) ** 2;
    }
    const norm = Math.sqrt(sx * sy);
    const rho = new Float64Array(2 * MAXLAG + 1);
    for (let m = -MAXLAG; m <= MAXLAG; m++) {
      let s = 0;
      for (let i = Math.max(0, -m); i < Math.min(N, N - m); i++) s += (x[i] - mx) * (y[i + m] - my);
      rho[m + MAXLAG] = s / norm;
    }
    let ipk = 0;
    for (let i = 1; i < rho.length; i++) if (rho[i] > rho[ipk]) ipk = i;
    let frac = 0;
    if (ipk > 0 && ipk < rho.length - 1) {
      const a = rho[ipk - 1];
      const b = rho[ipk];
      const c = rho[ipk + 1];
      const den = a - 2 * b + c;
      if (den < 0) frac = (a - c) / (2 * den);
    }
    let i2 = -1;
    for (let i = 1; i < rho.length - 1; i++) {
      if (Math.abs(i - ipk) <= 5 || rho[i] < rho[i - 1] || rho[i] < rho[i + 1]) continue;
      if (i2 < 0 || rho[i] > rho[i2]) i2 = i;
    }
    return { x, y, rho, ipk, frac, i2 };
  }, [clean1, clean2, r, N]);

  const lagPk = res.ipk - MAXLAG;
  const est = lagPk + res.frac;
  const second = res.i2 >= 0 ? { lag: res.i2 - MAXLAG, rho: res.rho[res.i2] } : null;

  return (
    <SimFrame
      title="Cross-correlation delay finder"
      model="numerical"
      height={420}
      assumptions={[
        "Source: a sum of cosines with random phases and equal amplitudes, from a fixed seed: broadband (300 components, 2–250 Hz), narrowband (300 components, 38–42 Hz) or one 40 Hz tone, scaled to unit RMS.",
        "Sensor 2 sees exactly the same signal delayed by D (any fraction of a sample). Each sensor adds its own independent white Gaussian noise with RMS r times the signal's.",
        "f_s = 1000 Hz, so one lag step is 1 ms. ρ(τ) = Σ(x_n − x̄)(y_(n+m) − ȳ)/(N·σ_x·σ_y), the normalised (biased) estimate, over ±150 ms. With noise on both sensors the peak is about 1/(1 + r²).",
        "Sub-sample estimate: a parabola through the highest sample of ρ and its two neighbours.",
        "The speed readout assumes the pattern travels unchanged between sensors 0.10 m apart (Taylor's frozen-turbulence idea, behind correlation flowmeters). PIV applies the same peak-finding to pairs of image windows in 2D.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "True delay D", value: `${sig(D, 3)} ms` },
        { label: "Estimated delay", value: `${lagPk} ms → ${sig(est, 4)} ms (parabolic fit)`, accent: true },
        { label: "Peak ρ", value: `${sig(res.rho[res.ipk], 3)} (expect ≈ ${sig(1 / (1 + r * r), 2)})` },
        { label: "Next-highest peak", value: second ? `ρ = ${sig(second.rho, 3)} at ${second.lag} ms` : "none" },
        { label: "Speed if sensors are 0.10 m apart", value: est > 0.5 ? `${sig(SEP / (est / 1000), 3)} m/s` : "needs a positive delay" },
      ]}
      draw={(ctx, w, h) => {
        const split = h * 0.4;
        const show = Math.min(N, 250);
        const span = 3 + 3 * r;
        const tx = axes(w, split, 0, show / FS, -span, span, { l: 44, r: 16, t: 14, b: 24 });
        drawGrid(ctx, tx, { xLabel: "t (s)", yLabel: "sensor signals" });
        const trace = (v: Float64Array, color: string, offset: number) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i < show; i++) {
            const X = tx.X(i / FS);
            const Y = tx.Y(Math.max(-span, Math.min(span, v[i] + offset)));
            if (i) ctx.lineTo(X, Y);
            else ctx.moveTo(X, Y);
          }
          ctx.stroke();
          ctx.restore();
        };
        trace(res.x, INK.cool, span / 2);
        trace(res.y, INK.accent, -span / 2);
        label(ctx, "sensor 1", tx.left + tx.width - 4, tx.top + 12, INK.cool, "right");
        label(ctx, "sensor 2 (delayed by D)", tx.left + tx.width - 4, tx.top + tx.height - 6, INK.accent, "right");

        const cx = axes(w, h, -MAXLAG, MAXLAG, -1.05, 1.05, { l: 44, r: 16, t: split + 16, b: 26 });
        drawGrid(ctx, cx, { xLabel: "lag τ (ms)", yLabel: "ρ(τ)" });
        ctx.save();
        ctx.strokeStyle = INK.good;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx.X(D), cx.top);
        ctx.lineTo(cx.X(D), cx.top + cx.height);
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < res.rho.length; i++) {
          const X = cx.X(i - MAXLAG);
          const Y = cx.Y(res.rho[i]);
          if (i) ctx.lineTo(X, Y);
          else ctx.moveTo(X, Y);
        }
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(cx.X(est), cx.Y(res.rho[res.ipk]), 4, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "true delay", cx.X(D) + 4, cx.top + 12, INK.good);
        label(ctx, `peak at ${sig(est, 4)} ms`, cx.X(est) + 6, cx.Y(res.rho[res.ipk]) + 14, INK.fg);
      }}
    />
  );
}
