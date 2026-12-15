"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "logRe", label: "Reynolds number (log₁₀ Re_L)", min: 2, max: 6, step: 0.1, format: (v) => `Re_L = 10^${v.toFixed(1)} ≈ ${sig(10 ** v, 2)}` },
  { key: "I", label: "Turbulence intensity u′/U", min: 0.01, max: 0.3, step: 0.01, format: (v) => `${(v * 100).toFixed(0)}%` },
  { key: "win", label: "Averaging window T (large-eddy times)", min: 0.05, max: 10, step: 0.05, format: (v) => `${v.toFixed(2)} L/U` },
  { key: "view", label: "Show", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Signal + spectrum" }, { value: 1, label: "Signal only" }] },
];

const NM = 300;

/** Synthetic velocity signal with a model spectrum E(k) ∝ k^(−5/3) between the integral scale and the Kolmogorov cutoff. */
function buildModes(logRe: number, seed = 7) {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const kEta = 10 ** (0.75 * logRe); // L/η ~ Re^(3/4); wavenumbers in units of 1/L
  const k0 = 0.5;
  const kMax = Math.min(kEta * 3, 3e4);
  const ks: number[] = [];
  const amp: number[] = [];
  const ph: number[] = [];
  let total = 0;
  for (let i = 0; i < NM; i++) {
    const k = k0 * (kMax / k0) ** (i / (NM - 1));
    const kNext = k0 * (kMax / k0) ** ((i + 1) / (NM - 1));
    const dk = kNext - k;
    // von Kármán-like energy-containing range, inertial −5/3, exponential dissipation cutoff
    const E = (k ** 4 / (1 + k * k) ** (17 / 6)) * Math.exp(-1.5 * (k / kEta) ** 1.3);
    const e = E * dk;
    total += e;
    ks.push(k);
    amp.push(e);
    ph.push(rand() * 2 * Math.PI);
  }
  // Normalise so Σ a²/2 = 1 (unit variance); scaled by u′ later.
  const a = amp.map((e) => Math.sqrt((2 * e) / total));
  const spec = ks.map((k) => (k ** 4 / (1 + k * k) ** (17 / 6)) * Math.exp(-1.5 * (k / kEta) ** 1.3));
  return { ks, a, ph, kEta, spec };
}

export default function TurbulenceSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { logRe: 4, I: 0.1, win: 1, view: 0 });
  const m = useMemo(() => buildModes(p.logRe), [p.logRe]);
  const U = 1;
  const up = p.I * U;
  const Re = 10 ** p.logRe;
  const sample = (t: number) => {
    let v = 0;
    for (let i = 0; i < NM; i++) v += m.a[i] * Math.cos(m.ks[i] * t + m.ph[i]);
    return U + up * v;
  };

  return (
    <SimFrame
      title="Turbulence: signal, averages and spectrum"
      model="illustrative"
      height={400}
      assumptions={[
        "Synthetic signal: a sum of 300 random-phase Fourier modes whose amplitudes follow a model spectrum (k⁴ energy-containing range, k^(−5/3) inertial range, exponential cutoff at the Kolmogorov wavenumber). It is not a solution of Navier–Stokes.",
        "Scales follow Kolmogorov's estimates: L/η ~ Re^(3/4); a DNS needs ~ (L/η)³ = Re^(9/4) grid points.",
        "Time is in units of L/U, read as a frozen pattern swept past a probe (Taylor's hypothesis).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Scale range L/η ≈ Re^(3/4)", value: sig(m.kEta, 3), accent: true },
        { label: "DNS grid points ≈ Re^(9/4)", value: sig(Re ** 2.25, 2) },
        { label: "Mean U, rms u′", value: `1.00, ${sig(up, 2)} (in units of U)` },
        { label: "Turbulent KE k = 3u′²/2", value: `${sig(1.5 * up * up, 3)} U²` },
        { label: "Typical error of a T-average", value: `≈ ±${sig(Math.min(up, up * Math.sqrt(2 / p.win)), 2)} U (u′√(2𝒯/T), 𝒯 ≈ L/U)` },
      ]}
      draw={(ctx, w, h, t) => {
        const sigH = p.view === 0 ? h * 0.5 : h - 30;
        // --- Signal ---
        const span = 12; // L/U shown
        const t0 = t * 0.6;
        const yMid = 20 + (sigH - 20) / 2;
        const amp = (sigH - 40) / 2 / Math.max(4 * up, 0.05);
        const Y = (u: number) => yMid - (u - U) * amp;
        const X0 = 50;
        const X1 = w - 20;
        ctx.strokeStyle = INK.line;
        ctx.strokeRect(X0, 20, X1 - X0, sigH - 20);
        // ±u′ band
        ctx.fillStyle = "rgba(157,182,212,.08)";
        ctx.fillRect(X0, Y(U + up), X1 - X0, Y(U - up) - Y(U + up));
        const n = Math.floor(X1 - X0);
        const dtS = span / n;
        const Tw = p.win;
        const nPre = Math.ceil(Tw / dtS);
        // Sample once on a grid covering [t0 − T, t0 + span]; prefix sums give the running average.
        const tot = n + nPre;
        const vals = new Float64Array(tot);
        const pre = new Float64Array(tot + 1);
        for (let i = 0; i < tot; i++) {
          vals[i] = sample(t0 - nPre * dtS + i * dtS);
          pre[i + 1] = pre[i] + vals[i];
        }
        ctx.strokeStyle = INK.fg2;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const y = Math.max(20, Math.min(sigH, Y(vals[i + nPre])));
          if (i) ctx.lineTo(X0 + i, y);
          else ctx.moveTo(X0 + i, y);
        }
        ctx.stroke();
        // True mean
        ctx.strokeStyle = INK.cool;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(X0, Y(U));
        ctx.lineTo(X1, Y(U));
        ctx.stroke();
        ctx.setLineDash([]);
        // Running average over the window T ending at each point
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const j = i + nPre;
          const avg = (pre[j + 1] - pre[j + 1 - Math.max(nPre, 1)]) / Math.max(nPre, 1);
          const y = Math.max(20, Math.min(sigH, Y(avg)));
          if (i) ctx.lineTo(X0 + i, y);
          else ctx.moveTo(X0 + i, y);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        label(ctx, "u(t)", X0 + 4, 34, INK.fg2);
        label(ctx, "- - true mean Ū", X0 + 50, 34, INK.cool);
        label(ctx, `— average over T = ${Tw.toFixed(2)} L/U`, X0 + 160, 34, INK.accent);
        label(ctx, "shaded: Ū ± u′", X1 - 4, 34, INK.fg3, "right");
        label(ctx, `t (span ${span} L/U)`, X1, sigH + 14, INK.fg3, "right");
        if (p.view !== 0) return;
        // --- Spectrum (log–log) ---
        const top = sigH + 30;
        const bottom = h - 26;
        const lk0 = Math.log10(m.ks[0]);
        const lk1 = Math.log10(m.ks[m.ks.length - 1]);
        const logs = m.spec.map((e) => Math.log10(Math.max(e, 1e-30)));
        const lmax = Math.max(...logs);
        const lmin = lmax - 9;
        const SX = (lk: number) => X0 + ((lk - lk0) / (lk1 - lk0)) * (X1 - X0);
        const SY = (le: number) => top + ((lmax + 0.3 - le) / (lmax + 0.3 - lmin)) * (bottom - top);
        ctx.strokeStyle = INK.line;
        ctx.strokeRect(X0, top, X1 - X0, bottom - top);
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        let started = false;
        m.ks.forEach((k, i) => {
          if (logs[i] < lmin) return;
          const x = SX(Math.log10(k));
          const y = SY(logs[i]);
          if (started) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          started = true;
        });
        ctx.stroke();
        // −5/3 reference through k = 10
        const kr = Math.min(10, m.kEta / 10);
        const ir = m.ks.findIndex((k) => k >= kr);
        if (ir > 0 && m.kEta > 30) {
          const lr = logs[ir] + 0.4;
          ctx.strokeStyle = INK.fg3;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          const kA = kr / 3;
          const kB = Math.min(kr * 30, m.kEta);
          ctx.moveTo(SX(Math.log10(kA)), SY(lr + (5 / 3) * Math.log10(kr / kA)));
          ctx.lineTo(SX(Math.log10(kB)), SY(lr - (5 / 3) * Math.log10(kB / kr)));
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "slope −5/3", SX(Math.log10(kr * 2)), SY(lr - (5 / 3) * Math.log10(2)) - 8, INK.fg2);
        }
        // Kolmogorov cutoff
        const xe = SX(Math.log10(m.kEta));
        ctx.strokeStyle = INK.bad;
        ctx.beginPath();
        ctx.moveTo(xe, top);
        ctx.lineTo(xe, bottom);
        ctx.stroke();
        label(ctx, "1/η (dissipation)", xe - 4, top + 14, INK.bad, "right");
        label(ctx, "E(k), log–log", X0 + 4, top + 14, INK.fg2);
        label(ctx, "wavenumber k (1/L) →", X1, bottom + 16, INK.fg3, "right");
        label(ctx, "large eddies", X0, bottom + 16, INK.fg3);
      }}
    />
  );
}
