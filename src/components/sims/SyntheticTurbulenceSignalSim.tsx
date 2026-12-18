"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { fft, hann } from "./signals-dsp";
import { SYN_PER_TI, syntheticSignal } from "./turbulence-models";
import { drawLogGrid, logAxes, strokePath, vmark } from "./turbulence-plot";

/**
 * A synthetic velocity record with a stated spectrum, and the statistics,
 * autocorrelation and spectrum estimated from the first T of it, so that
 * convergence with record length, and the effects of a finite probe, slow
 * sampling and electronic noise, can be seen against known true values.
 */

const U = 10;
const SPECS: ParamSpec[] = [
  { key: "logT", label: "Record length T", min: 0, max: 10, step: 0.5, format: (v) => `${sig(2 ** v, 3)} T_I` },
  { key: "view", label: "Show", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Convergence" }, { value: 1, label: "Autocorrelation" }, { value: 2, label: "Spectrum" }] },
  { key: "probe", label: "Probe length ℓ/L", min: 0, max: 3, step: 1, options: [0, 0.05, 0.2, 0.5].map((v, i) => ({ value: i, label: v === 0 ? "point" : `${v}` })) },
  { key: "fs", label: "Sampling", min: 0, max: 2, step: 1, options: [{ value: 0, label: "64/T_I" }, { value: 1, label: "16/T_I, no filter" }, { value: 2, label: "16/T_I, anti-alias" }] },
  { key: "noise", label: "Electronic noise (rms, × u′)", min: 0, max: 2, step: 1, options: [0, 0.03, 0.1].map((v, i) => ({ value: i, label: v === 0 ? "none" : `${v}` })) },
  { key: "seed", label: "Realisation", min: 1, max: 5, step: 1 },
];
const PROBES = [0, 0.05, 0.2, 0.5];
const NOISES = [0, 0.03, 0.1];

function welch(x: Float64Array, n: number, segLen: number, dt: number) {
  let L = segLen;
  while (L > n) L >>= 1;
  const K = Math.max(1, Math.floor(n / L));
  const w = hann(L);
  let sw2 = 0;
  for (let i = 0; i < L; i++) sw2 += w[i] * w[i];
  const acc = new Float64Array(L / 2 + 1);
  const re = new Float64Array(L);
  const im = new Float64Array(L);
  for (let s = 0; s < K; s++) {
    let m = 0;
    for (let i = 0; i < L; i++) m += x[s * L + i];
    m /= L;
    for (let i = 0; i < L; i++) {
      re[i] = (x[s * L + i] - m) * w[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let k = 0; k <= L / 2; k++) acc[k] += re[k] * re[k] + im[k] * im[k];
  }
  const P = new Float64Array(L / 2 + 1);
  for (let k = 0; k <= L / 2; k++) P[k] = ((k === 0 || k === L / 2 ? 1 : 2) * acc[k] * dt) / K / sw2;
  return { P, df: 1 / (L * dt), K, L };
}

export default function SyntheticTurbulenceSignalSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { logT: 5, view: 0, probe: 0, fs: 0, noise: 0, seed: 1 });
  const probe = PROBES[Math.round(p.probe)] ?? 0;
  const noise = NOISES[Math.round(p.noise)] ?? 0;
  const fsMode = Math.round(p.fs);
  const M = fsMode === 0 ? 1 : 4;
  const sigl = useMemo(() => syntheticSignal({ probe, M, antiAlias: fsMode === 2, noise, seed: Math.round(p.seed) }), [probe, M, fsMode, noise, p.seed]);
  const T = 2 ** p.logT;
  const est = useMemo(() => {
    const { x, dt } = sigl;
    const n = Math.max(4, Math.min(x.length, Math.round(T / dt)));
    let s1 = 0;
    for (let i = 0; i < n; i++) s1 += x[i];
    const mean = s1 / n;
    let m2 = 0;
    let m3 = 0;
    let m4 = 0;
    for (let i = 0; i < n; i++) {
      const d = x[i] - mean;
      const d2 = d * d;
      m2 += d2;
      m3 += d2 * d;
      m4 += d2 * d2;
    }
    m2 /= n;
    m3 /= n;
    m4 /= n;
    // Running mean and rms at log-spaced lengths.
    const run: { t: number; mean: number; rms: number }[] = [];
    let c1 = 0;
    let c2 = 0;
    let next = 2;
    for (let i = 0; i < n; i++) {
      c1 += x[i];
      c2 += x[i] * x[i];
      if (i + 1 >= next || i === n - 1) {
        const mm = c1 / (i + 1);
        run.push({ t: (i + 1) * dt, mean: mm, rms: Math.sqrt(Math.max(0, c2 / (i + 1) - mm * mm)) });
        next = Math.ceil(next * 1.04 + 1);
      }
    }
    // Autocorrelation (biased estimator) up to 5 T_I or half the record.
    const maxLag = Math.min(Math.round(5 / dt), Math.floor(n / 2));
    const rho = new Float64Array(maxLag + 1);
    for (let m = 0; m <= maxLag; m++) {
      let s = 0;
      for (let i = 0; i + m < n; i++) s += (x[i] - mean) * (x[i + m] - mean);
      rho[m] = s / n / m2;
    }
    let TIest = 0;
    let zero = -1;
    for (let m = 1; m <= maxLag; m++) {
      if (rho[m] <= 0) {
        zero = m;
        break;
      }
      TIest += 0.5 * (rho[m] + rho[m - 1]) * dt;
    }
    const spec = welch(x, n, (32 * SYN_PER_TI) / M, dt);
    return { n, mean, rms: Math.sqrt(m2), S: m3 / m2 ** 1.5, F: m4 / (m2 * m2), run, rho, TIest, zero, spec };
  }, [sigl, T, M]);

  const [I1, I2, I3, I4] = sigl.rhoIntegrals;
  const seMean = Math.sqrt((2 * I1) / T);
  const seRms = Math.sqrt(I2 / T);
  const seS = Math.sqrt((12 * I3) / T);
  const seF = Math.sqrt((48 * I4) / T);
  const view = Math.round(p.view);
  const fNyq = 1 / (2 * sigl.dt);

  return (
    <SimFrame
      title="Synthetic turbulent signal"
      model="numerical"
      height={440}
      assumptions={[
        "Synthetic, not measured: Gaussian white noise shaped in the frequency domain to a von Kármán spectrum, S(f) = 4u′²T₀ (1 + 70.8 (fT₀)²)^(−5/6), with a Gaussian dissipation cut-off near 15/T₀. T₀ is set so the integral time scale is T_I = 1. Flat below about 1/(8T_I), f^(−5/3) above.",
        "Shown as u = U + u′x with U = 10 m/s and u′ = 1 m/s (Tu = 10 %). Time is in units of T_I; by Taylor's hypothesis the integral length is L = U T_I.",
        "Being Gaussian, the true skewness is 0 and flatness 3. Real velocity signals are close to that; their derivatives are not (skewness about −0.4 to −0.5, flatness above 3).",
        "Expected scatter (1σ) for record length T from ρ(τ): mean u′(2I₁/T)^(1/2), rms u′(I₂/T)^(1/2), skewness (12I₃/T)^(1/2), flatness (48I₄/T)^(1/2), with Iₙ = ∫ρⁿdτ; I₁ = T_I.",
        "Probe: a box average of duration ℓ/U (Taylor's hypothesis applied to a streamwise length ℓ). A real wire spans the flow, and its attenuation is smaller and needs the 3-D spectrum. Anti-alias filter: ideal, cutting at the new Nyquist frequency. Noise: white, added after sampling.",
        "Statistics are of the first T of one 2048 T_I realisation; the spectrum is Welch-averaged over Hann-windowed segments of up to 32 T_I.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Samples, independent samples T/(2T_I)", value: `${est.n}, ≈ ${sig(T / 2, 3)}` },
        { label: "Mean Ū (true 10 m/s)", value: `${(U + est.mean).toFixed(3)} m/s ± ${sig(seMean, 2)}`, accent: true },
        { label: "u′ (true 1 m/s in the flow)", value: `${est.rms.toFixed(3)} m/s ± ${sig(seRms, 2)}` },
        { label: "Skewness (true 0)", value: `${est.S.toFixed(3)} ± ${sig(seS, 2)}` },
        { label: "Flatness (true 3)", value: `${est.F.toFixed(3)} ± ${sig(seF, 2)}` },
        { label: "T_I from ρ to first zero (true 1)", value: est.zero > 0 ? `${est.TIest.toFixed(3)} T_I` : `no zero within ${sig(((est.rho.length - 1) * sigl.dt), 2)} T_I` },
        { label: "Spectrum: segments × resolution", value: `${est.spec.K} × ${sig(est.spec.df, 2)}/T_I` },
      ]}
      draw={(ctx, w, h) => {
        const { x, dt } = sigl;
        // Strip: the first few T_I of the record.
        const stripH = Math.min(96, h * 0.24);
        const span = Math.min(T, 8);
        const s = logAxes(w, stripH, 0, span, U - 3.5, U + 3.5, { l: 44, r: 16, t: 10, b: 18 });
        drawLogGrid(ctx, s, { xLog: false, yLog: false });
        const pts: [number, number][] = [];
        const nS = Math.min(est.n, Math.round(span / dt));
        for (let i = 0; i < nS; i++) pts.push([i * dt, U + x[i]]);
        strokePath(ctx, s, pts, INK.cool, 1);
        label(ctx, "u (m/s)  ·  first " + sig(span, 2) + " T_I of the record", s.left + 4, s.top + 10, INK.fg2);
        const top = stripH + 16;
        if (view === 0) {
          const lt0 = Math.log10(Math.max(dt * 2, 0.05));
          const lt1 = Math.max(lt0 + 0.5, Math.log10(T));
          const a = logAxes(w, h, lt0, lt1, -0.8, 0.8, { l: 44, r: 16, t: top, b: 28 });
          drawLogGrid(ctx, a, { xLabel: "averaging time t/T_I (log)", yLabel: "running error", yLog: false });
          const env: [number, number][] = [];
          const envR: [number, number][] = [];
          for (let i = 0; i <= 100; i++) {
            const lt = lt0 + ((lt1 - lt0) * i) / 100;
            env.push([lt, 2 * Math.sqrt((2 * I1) / 10 ** lt)]);
            envR.push([lt, 2 * Math.sqrt(I2 / 10 ** lt)]);
          }
          strokePath(ctx, a, env, INK.fg3, 1, [4, 4]);
          strokePath(ctx, a, env.map(([u, v]) => [u, -v] as [number, number]), INK.fg3, 1, [4, 4]);
          strokePath(ctx, a, envR, INK.good, 1, [2, 4]);
          strokePath(ctx, a, envR.map(([u, v]) => [u, -v] as [number, number]), INK.good, 1, [2, 4]);
          strokePath(ctx, a, est.run.map((r) => [Math.log10(r.t), r.mean] as [number, number]), INK.accent, 1.8);
          strokePath(ctx, a, est.run.map((r) => [Math.log10(r.t), r.rms - 1] as [number, number]), INK.good, 1.8);
          label(ctx, "— (Ū_t − U)/u′: running mean", a.left + 6, a.top + 24, INK.accent);
          label(ctx, "— (u′_t − u′)/u′: running rms", a.left + 6, a.top + 36, INK.good);
          label(ctx, "dashed: ±2σ expected scatter", a.left + 6, a.top + 48, INK.fg3);
        } else if (view === 1) {
          const lagMax = (est.rho.length - 1) * dt;
          const a = logAxes(w, h, 0, Math.max(lagMax, 0.1), -0.3, 1.05, { l: 44, r: 16, t: top, b: 28 });
          drawLogGrid(ctx, a, { xLabel: "lag τ/T_I", yLabel: "ρ(τ)", xLog: false, yLog: false });
          // Area to the first zero = T_I estimate.
          const zEnd = est.zero > 0 ? est.zero : est.rho.length - 1;
          ctx.save();
          ctx.fillStyle = "rgba(232,180,126,.12)";
          ctx.beginPath();
          ctx.moveTo(a.X(0), a.Y(0));
          for (let m = 0; m <= zEnd; m++) ctx.lineTo(a.X(m * dt), a.Y(Math.max(0, est.rho[m])));
          ctx.lineTo(a.X(zEnd * dt), a.Y(0));
          ctx.fill();
          ctx.restore();
          const tr: [number, number][] = [];
          for (let i = 0; i <= 200; i++) tr.push([(lagMax * i) / 200, sigl.trueRho((lagMax * i) / 200)]);
          strokePath(ctx, a, tr, INK.fg2, 1, [5, 4]);
          strokePath(ctx, a, Array.from(est.rho, (r, m) => [m * dt, r] as [number, number]), INK.accent, 1.8);
          label(ctx, "— measured ρ̂(τ); shaded area to its first zero ≈ T_I", a.left + a.width - 6, a.top + 24, INK.accent, "right");
          label(ctx, "- - true ρ(τ) of the flow", a.left + a.width - 6, a.top + 36, INK.fg2, "right");
        } else {
          const { P, df } = est.spec;
          const lf0 = Math.log10(df);
          const lf1 = Math.log10(32);
          const a = logAxes(w, h, lf0, lf1, -7, 1.5, { l: 44, r: 16, t: top, b: 28 });
          drawLogGrid(ctx, a, { xLabel: "f T_I (log)", yLabel: "S(f)/(u′²T_I)" });
          const tr: [number, number][] = [];
          for (let i = 0; i <= 200; i++) {
            const lf = lf0 + ((lf1 - lf0) * i) / 200;
            tr.push([lf, Math.log10(sigl.trueSpectrum(10 ** lf))]);
          }
          strokePath(ctx, a, tr, INK.fg2, 1, [5, 4]);
          const ref: [number, number][] = [[Math.log10(0.5), Math.log10(sigl.trueSpectrum(1)) + 1 + (5 / 3) * Math.log10(2)], [Math.log10(10), Math.log10(sigl.trueSpectrum(1)) + 1 - (5 / 3)]];
          strokePath(ctx, a, ref, INK.fg3, 1, [2, 3]);
          label(ctx, "slope −5/3", a.X(Math.log10(3)), a.Y(Math.log10(sigl.trueSpectrum(1)) + 1 - (5 / 3) * Math.log10(3)) - 6, INK.fg3);
          const pts2: [number, number][] = [];
          for (let k = 1; k < P.length; k++) pts2.push([Math.log10(k * df), Math.log10(Math.max(P[k], 1e-12))]);
          strokePath(ctx, a, pts2, INK.accent, 1.5);
          if (noise > 0) {
            const floor = Math.log10(2 * noise * noise * dt);
            strokePath(ctx, a, [[lf0, floor], [lf1, floor]], INK.good, 1, [5, 4]);
            label(ctx, "noise floor 2σ²Δt", a.left + 6, a.Y(floor) - 5, INK.good);
          }
          vmark(ctx, a, Math.log10(fNyq), INK.bad, "Nyquist", 0);
          if (probe > 0) vmark(ctx, a, Math.log10(1 / probe), INK.cool, "f = U/ℓ", 1);
          label(ctx, "— measured (Welch)   - - true flow spectrum", a.left + 6, a.top + a.height - 8, INK.fg2);
        }
      }}
    />
  );
}
