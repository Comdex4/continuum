"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { HC_EV_NM, H_PLANCK, E_CHARGE, M_ELECTRON, M_MUON, M_PROTON, band, boxLevelEV } from "./optics";

/**
 * Infinite square well: levels E_n = n²h²/(8mL²), eigenfunctions
 * ψ_n = √(2/L) sin(nπx/L), and the equal superposition of levels n and n + 1,
 * whose density oscillates at (E_{n+1} − E_n)/h.
 */

const PARTICLES = [
  { name: "electron", m: M_ELECTRON },
  { name: "muon", m: M_MUON },
  { name: "proton", m: M_PROTON },
];

const SPECS: ParamSpec[] = [
  { key: "L", label: "Box width L", min: 0.2, max: 3, step: 0.05, unit: "nm" },
  { key: "n", label: "Level n", min: 1, max: 8, step: 1 },
  {
    key: "particle",
    label: "Particle",
    min: 0,
    max: 2,
    step: 1,
    options: PARTICLES.map((q, i) => ({ value: i, label: q.name })),
  },
  {
    key: "sup",
    label: "State",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "Level n" },
      { value: 1, label: "Mix n and n+1" },
    ],
  },
  {
    key: "show",
    label: "Plot on the ladder",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "ψ" },
      { value: 1, label: "|ψ|²" },
    ],
  },
];

/** Displayed oscillation period of a superposition, in seconds of animation time. */
const SHOW_PERIOD = 2.5;

function evStr(v: number) {
  return v >= 1e6 ? `${sig(v / 1e6, 4)} MeV` : v >= 1e3 ? `${sig(v / 1e3, 4)} keV` : v >= 1 ? `${sig(v, 4)} eV` : `${sig(v * 1e3, 4)} meV`;
}

function timeStr(s: number) {
  return s >= 1e-12 ? `${sig(s * 1e15, 3)} fs` : s >= 1e-15 ? `${sig(s * 1e18, 3)} as` : `${sig(s, 3)} s`;
}

export default function ParticleInBoxSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { L: 1, n: 1, particle: 0, sup: 0, show: 1 });
  const n = Math.round(p.n);
  const q = PARTICLES[Math.round(p.particle)] ?? PARTICLES[0];
  const L = p.L * 1e-9;
  const E = (k: number) => boxLevelEV(k, L, q.m);
  const dE = E(n + 1) - E(n);
  const lam = HC_EV_NM / dE;
  const period = H_PLANCK / (dE * E_CHARGE);
  const sup = p.sup === 1;

  return (
    <SimFrame
      title="Particle in a box"
      model="exact"
      height={380}
      assumptions={[
        "One-dimensional infinite square well: V = 0 for 0 < x < L and infinite outside, so ψ vanishes at the walls.",
        "Non-relativistic Schrödinger equation: E_n = n²h²/(8mL²), ψ_n = √(2/L) sin(nπx/L). Masses are CODATA 2022 values.",
        "The mixed state is (ψ_n e^(−iE_n t/ħ) + ψ_(n+1) e^(−iE_(n+1) t/ħ))/√2. Its density oscillates with period h/(E_(n+1) − E_n), far too fast to see, so the animation is slowed to one period every 2.5 s.",
        "Wavefunctions on the ladder are drawn at an arbitrary vertical scale on their own rung; the right-hand panel shows the probability density in units of 1/L, with the classical uniform density 1/L dashed.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `E_${n}`, value: evStr(E(n)), accent: true },
        { label: "Ground state E₁ (zero-point)", value: evStr(E(1)) },
        { label: `Photon for ${n + 1} → ${n}`, value: `${evStr(dE)} · λ = ${lam >= 1e4 ? `${sig(lam / 1e3, 3)} μm` : `${sig(lam, 4)} nm`} (${band(lam)})` },
        { label: "Mixed-state oscillation period h/ΔE", value: timeStr(period) },
      ]}
      draw={(ctx, w, h, t) => {
        const split = compact ? w : w * 0.45;
        const top = 18;
        const bot = h - 26;
        // Left: energy ladder.
        const nTop = Math.max(5, n + 2);
        const Emax = E(nTop) * 1.06;
        const bx0 = 40;
        const bx1 = split - 16;
        const Yl = (e: number) => bot - (e / Emax) * (bot - top);
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx0, top);
        ctx.lineTo(bx0, bot);
        ctx.lineTo(bx1, bot);
        ctx.lineTo(bx1, top);
        ctx.stroke();
        const amp = Math.min(26, ((bot - top) / nTop) * 0.9);
        for (let k = 1; k <= nTop; k++) {
          const y = Yl(E(k));
          const on = k === n || (sup && k === n + 1);
          ctx.strokeStyle = on ? INK.accent : INK.line2;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bx0, y);
          ctx.lineTo(bx1, y);
          ctx.stroke();
          label(ctx, `n=${k}`, bx0 - 4, y + 3, on ? INK.accent : INK.fg3, "right");
          if (!on) continue;
          ctx.strokeStyle = INK.cool;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i <= 160; i++) {
            const u = i / 160;
            const s = Math.sin(k * Math.PI * u);
            const v = p.show === 1 ? s * s : s;
            const X = bx0 + u * (bx1 - bx0);
            if (i === 0) ctx.moveTo(X, y - v * amp);
            else ctx.lineTo(X, y - v * amp);
          }
          ctx.stroke();
        }
        label(ctx, `E (up to ${evStr(Emax)})`, bx0 + 4, top + 10, INK.fg3);
        label(ctx, "x = 0", bx0, bot + 14, INK.fg3, "center");
        label(ctx, "x = L", bx1, bot + 14, INK.fg3, "center");
        if (compact) return;
        // Right: probability density across the box.
        const rx0 = split + 30;
        const rx1 = w - 14;
        const dMax = 4.2;
        const Yr = (v: number) => bot - (v / dMax) * (bot - top);
        const phase = (2 * Math.PI * t) / SHOW_PERIOD;
        const dens = (u: number) => {
          const a = Math.sin(n * Math.PI * u);
          if (!sup) return 2 * a * a;
          const b = Math.sin((n + 1) * Math.PI * u);
          return a * a + b * b + 2 * a * b * Math.cos(phase);
        };
        ctx.strokeStyle = INK.line2;
        ctx.lineWidth = 1;
        ctx.strokeRect(rx0, top, rx1 - rx0, bot - top);
        for (const v of [1, 2, 3, 4]) label(ctx, String(v), rx0 - 4, Yr(v) + 3, INK.fg3, "right");
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(rx0, Yr(1));
        ctx.lineTo(rx1, Yr(1));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(232,180,126,0.18)";
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(rx0, Yr(0));
        let left = 0;
        const N = 240;
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const v = dens(u);
          if (u < 0.5) left += v / N;
          ctx.lineTo(rx0 + u * (rx1 - rx0), Yr(v));
        }
        ctx.lineTo(rx1, Yr(0));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        label(ctx, "|ψ|² × L across the box", rx0 + 4, top + 12, INK.fg2);
        label(ctx, `P(left half) = ${left.toFixed(3)}${sup ? "  (oscillating)" : ""}`, rx0 + 4, top + 26, INK.fg2);
        label(ctx, "classical 1/L", rx1 - 4, Yr(1) - 4, INK.fg3, "right");
      }}
    />
  );
}
