"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { CYLINDER_REGIMES, cylinderRegime, cylinderStrouhal } from "./expfluids";

/**
 * Vortex-shedding explorer: Reynolds number and wake regime of a smooth
 * circular cylinder, the Strouhal number from an empirical St–Re curve, the
 * shedding frequency, and its relation to a structural natural frequency.
 * The animated street is a schematic.
 */

const NU = [1.5e-5, 1.0e-6];
const LOCK_BAND = 0.15;

const len = (m: number) => (m < 1 ? `${sig(m * 1000, 3)} mm` : `${sig(m, 3)} m`);

const SPECS: ParamSpec[] = [
  { key: "logU", label: "Flow speed U", min: -2, max: 2, step: 0.01, format: (v) => `${sig(10 ** v, 3)} m/s` },
  { key: "logD", label: "Cylinder diameter D", min: -4, max: 1, step: 0.01, format: (v) => len(10 ** v) },
  {
    key: "fluid",
    label: "Fluid",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "Air" },
      { value: 1, label: "Water" },
    ],
  },
  { key: "logFn", label: "Structure's natural frequency fₙ", min: -1, max: 3, step: 0.01, format: (v) => `${sig(10 ** v, 3)} Hz` },
];

const SHORT = ["steady", "laminar", "transition", "subcritical", "critical", "transcrit."];

/** Deterministic jitter in [−1, 1] for vortex k. */
const jitter = (k: number) => {
  const s = Math.sin(k * 12.9898 + 78.233) * 43758.5453;
  return 2 * (s - Math.floor(s)) - 1;
};

/** Flow speed at which f_s = St(Re)·U/D equals f (fixed-point iteration), or NaN if shedding is not regular there. */
function speedFor(f: number, D: number, nu: number): number {
  let U = (f * D) / 0.2;
  for (let i = 0; i < 40; i++) {
    const st = cylinderStrouhal((U * D) / nu);
    if (!st || st.st === null) return NaN;
    const next = (f * D) / st.st;
    if (Math.abs(next - U) < 1e-9 * U) return next;
    U = next;
  }
  return U;
}

export default function VortexSheddingSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { logU: 0.9031, logD: -2, fluid: 0, logFn: 2 });
  const U = 10 ** p.logU;
  const D = 10 ** p.logD;
  const fn = 10 ** p.logFn;
  const nu = NU[p.fluid] ?? NU[0];
  const Re = (U * D) / nu;
  const ri = cylinderRegime(Re);
  const regime = CYLINDER_REGIMES[ri];
  const st = cylinderStrouhal(Re);
  const fs = st && st.st !== null ? (st.st * U) / D : NaN;
  const ratio = fs / fn;
  const cross = Number.isFinite(fs) && Math.abs(ratio - 1) <= LOCK_BAND;
  const inline = Number.isFinite(fs) && !cross && Math.abs(2 * ratio - 1) <= LOCK_BAND;
  const Ulock = speedFor(fn, D, nu);
  const Ur = U / (fn * D);

  const stText = !st ? "no shedding (steady wake)" : st.st === null ? `no single value (${st.lo}–${st.hi} reported)` : st.hi - st.lo > 1e-9 ? `${st.st.toFixed(3)} (scatter ${st.lo.toFixed(2)}–${st.hi.toFixed(2)})` : st.st.toFixed(3);
  const fsText = Number.isFinite(fs)
    ? `${sig(fs, 3)} Hz · period ${1 / fs >= 1 ? `${sig(1 / fs, 3)} s` : `${sig(1000 / fs, 3)} ms`}`
    : !st
      ? "none: the wake is steady"
      : `irregular; ${sig((0.2 * U) / D, 2)}–${sig((0.5 * U) / D, 2)} Hz if St = 0.2–0.5`;

  return (
    <SimFrame
      title="Vortex shedding from a circular cylinder"
      model="illustrative"
      height={450}
      assumptions={[
        "Smooth circular cylinder in a uniform, low-turbulence stream, long enough for end effects not to matter, with no wall or blockage effects. ν = 1.5×10⁻⁵ m²/s for air and 1.0×10⁻⁶ m²/s for water (about 20 °C).",
        "St(Re) is an empirical approximation: Roshko's St = 0.212(1 − 21.2/Re) for 47 < Re < 150, a blend across the wake transition, 0.20 ± 0.01 for 300 < Re < 2×10⁵, no single value (0.2–0.5 reported) in the critical and supercritical range, about 0.27 above 3.5×10⁶. Regime boundaries are approximate and move with turbulence and roughness.",
        "The street is a schematic: vortices drawn moving at 0.85U with von Kármán's spacing ratio h/a = 0.281, slowed to one shedding cycle every 1.4 s. The cylinder's motion is only a cue, not a computed response.",
        `Lock-in flags are a display threshold: f_s within ${LOCK_BAND * 100}% of fₙ (cross-flow) or 2f_s within ${LOCK_BAND * 100}% of fₙ (in-line). The real lock-in range depends on the structure's mass and damping.`,
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Reynolds number UD/ν", value: `${sig(Re, 3)} · ${regime.name}` },
        { label: "Strouhal number", value: stText },
        { label: "Shedding frequency f_s", value: fsText, accent: true },
        { label: "f_s ÷ fₙ", value: Number.isFinite(fs) ? `${sig(ratio, 3)}${cross ? " · near cross-flow lock-in" : inline ? " · near in-line resonance (2f_s ≈ fₙ)" : ""}` : "—" },
        { label: "Reduced velocity U/(fₙD)", value: sig(Ur, 3) },
        { label: "Cross-flow lock-in speed for this fₙ", value: Number.isFinite(Ulock) ? `${sig(Ulock, 3)} m/s (Re ${sig((Ulock * D) / nu, 2)})` : "none: no regular shedding where f_s would equal fₙ" },
      ]}
      draw={(ctx, w, h, t) => {
        const sh = Math.round(h * 0.42);
        const R = Math.max(8, Math.min(16, sh * 0.1));
        const cy0 = sh / 2 + 4;
        const cx0 = 46;
        const fd = 0.7; // displayed shedding cycles per second
        const phase = 2 * Math.PI * fd * t;
        const cx = cx0 + (inline ? 0.12 * R * Math.sin(2 * phase) : 0);
        const cy = cy0 + (cross ? 0.3 * R * Math.sin(phase) : 0);

        // Free-stream lines drifting downstream.
        ctx.save();
        ctx.strokeStyle = INK.line;
        ctx.setLineDash([10, 14]);
        ctx.lineDashOffset = -((t * 40) % 24);
        for (const yy of [0.12, 0.88]) {
          ctx.beginPath();
          ctx.moveTo(8, sh * yy);
          ctx.lineTo(w - 8, sh * yy);
          ctx.stroke();
        }
        ctx.restore();

        const st0 = st && st.st !== null ? st.st : null;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, sh);
        ctx.clip();
        const swirl = (x: number, y: number, r: number, cw: boolean, color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.4;
          const a0 = (cw ? 1 : -1) * phase * 1.5;
          for (const s of [1, 0.55]) {
            ctx.beginPath();
            ctx.arc(x, y, r * s, a0, a0 + 1.5 * Math.PI, !cw);
            ctx.stroke();
          }
        };
        if (!st) {
          if (Re > 5) {
            const len2 = R * Math.min(3, 0.6 + Re / 30);
            swirl(cx + R + len2 * 0.5, cy - R * 0.45, R * 0.45, true, INK.cool);
            swirl(cx + R + len2 * 0.5, cy + R * 0.45, R * 0.45, false, INK.accent);
            label(ctx, "steady pair of eddies: no shedding", cx + R + len2 + 18, cy + 4, INK.fg2);
          } else {
            label(ctx, "attached flow: no separation", cx + 2 * R + 14, cy + 4, INK.fg2);
          }
        } else if (st0 === null) {
          for (let k = 0; k < 26; k++) {
            const age = (t * 0.9 + k * 0.37) % 9;
            const x = cx + R + age * ((w - cx) / 9);
            const y = cy + jitter(k * 7 + Math.floor((t * 0.9 + k * 0.37) / 9)) * R * 0.6;
            swirl(x, y, 3 + 3 * Math.abs(jitter(k)), jitter(k + 3) > 0, jitter(k + 3) > 0 ? INK.cool : INK.accent);
          }
          label(ctx, "drag crisis: narrow wake, no regular street", w - 8, sh - 10, INK.fg2, "right");
        } else {
          const a = (0.85 * 2 * R) / st0;
          const hh = 0.281 * a;
          const v = a * fd;
          const x0 = cx + R * 1.6;
          const kMax = Math.floor(2 * fd * t);
          const kMin = Math.floor(2 * fd * (t - (w - x0) / v)) - 1;
          const jit = ri === 1 ? 0 : 0.06;
          for (let k = Math.max(kMin, -50); k <= kMax; k++) {
            const tk = k / (2 * fd);
            const age = t - tk;
            if (age < 0) continue;
            const top = k % 2 === 0;
            const x = x0 + v * age;
            const y = cy + (top ? -hh / 2 : hh / 2) + jit * a * jitter(k);
            const grow = Math.min(1, 0.35 + age * fd * 1.3);
            swirl(x, y, Math.min(0.22 * a, hh * 0.45) * grow, top, top ? INK.cool : INK.accent);
          }
          label(ctx, `a ≈ ${sig(0.85 / st0, 2)}D between vortices in a row`, w - 8, sh - 10, INK.fg3, "right");
        }
        ctx.restore();

        ctx.fillStyle = "rgba(242,241,238,.85)";
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, 2 * Math.PI);
        ctx.fill();
        if (cross || inline) label(ctx, cross ? "lock-in risk: cross-flow" : "lock-in risk: in-line", 8, 14, INK.bad);
        label(ctx, "schematic, slowed", 8, sh - 10, INK.fg3);

        // Strouhal–Reynolds map.
        const ax = axes(w, h, 1, 7.5, 0, 0.55, { l: 46, r: 14, t: sh + 26, b: 30 });
        drawGrid(ctx, ax, { xLabel: "log₁₀ Re", yLabel: "St" });
        CYLINDER_REGIMES.forEach((r, i) => {
          const xa = ax.X(Math.max(1, Math.log10(Math.max(r.lo, 10))));
          const xb = ax.X(Math.min(7.5, Number.isFinite(r.hi) ? Math.log10(r.hi) : 7.5));
          ctx.fillStyle = i === ri ? "rgba(232,180,126,.10)" : i % 2 ? "rgba(255,255,255,.035)" : "rgba(255,255,255,0)";
          ctx.fillRect(xa, ax.top, xb - xa, ax.height);
          label(ctx, SHORT[i], (xa + xb) / 2, ax.top + (i % 2 ? 22 : 11), i === ri ? INK.accent : INK.fg3, "center");
        });
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        ctx.fillStyle = "rgba(157,182,212,.14)";
        ctx.fillRect(ax.X(Math.log10(2e5)), ax.Y(0.5), ax.X(Math.log10(3.5e6)) - ax.X(Math.log10(2e5)), ax.Y(0.2) - ax.Y(0.5));
        ctx.fillRect(ax.X(Math.log10(3.5e6)), ax.Y(0.3), ax.X(7.5) - ax.X(Math.log10(3.5e6)), ax.Y(0.25) - ax.Y(0.3));
        ctx.fillRect(ax.X(Math.log10(300)), ax.Y(0.21), ax.X(Math.log10(2e5)) - ax.X(Math.log10(300)), ax.Y(0.19) - ax.Y(0.21));
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= 400; i++) {
          const lr = Math.log10(47) + ((7.5 - Math.log10(47)) * i) / 400;
          const e = cylinderStrouhal(10 ** lr);
          if (!e || e.st === null) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(ax.X(lr), ax.Y(e.st));
          else ctx.moveTo(ax.X(lr), ax.Y(e.st));
          pen = true;
        }
        ctx.stroke();
        const lr = Math.log10(Re);
        if (lr >= 1 && lr <= 7.5) {
          if (st0 !== null) {
            ctx.fillStyle = INK.accent;
            ctx.beginPath();
            ctx.arc(ax.X(lr), ax.Y(st0), 4.5, 0, 2 * Math.PI);
            ctx.fill();
          } else {
            ctx.strokeStyle = INK.accent;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(ax.X(lr), ax.top);
            ctx.lineTo(ax.X(lr), ax.top + ax.height);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        ctx.restore();
        if (lr < 1 || lr > 7.5) label(ctx, `Re = ${sig(Re, 2)} is off this chart`, ax.left + ax.width - 4, ax.top + ax.height - 6, INK.accent, "right");
      }}
    />
  );
}
