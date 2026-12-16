"use client";

import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { HC_EV_NM, HYDROGEN_RYDBERG_EV, SERIES_NAMES, band, hydrogenLevelEV, hydrogenLineNm, spectralCss } from "./optics";

/**
 * Hydrogen's Bohr levels E_n = −R_H/n² (reduced-mass Rydberg energy) and the
 * vacuum wavelengths of the lines that end on a chosen lower level.
 */

const SPECS: ParamSpec[] = [
  {
    key: "lower",
    label: "Lower level n₁ (series)",
    min: 1,
    max: 3,
    step: 1,
    options: [1, 2, 3].map((v) => ({ value: v, label: `${v} ${SERIES_NAMES[v]}` })),
  },
  { key: "upper", label: "Upper level n₂", min: 2, max: 10, step: 1 },
];

const NMAX = 8;
const LMIN = 80;
const LMAX = 2200;

export default function HydrogenSpectrumSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { lower: 2, upper: 3 });
  const lo = Math.round(p.lower);
  const hi = Math.max(lo + 1, Math.round(p.upper));
  const lam = hydrogenLineNm(hi, lo);
  const dE = hydrogenLevelEV(hi) - hydrogenLevelEV(lo);
  const limit = (HC_EV_NM * lo * lo) / HYDROGEN_RYDBERG_EV;

  return (
    <SimFrame
      title="Hydrogen spectral series"
      model="exact"
      height={380}
      assumptions={[
        "Bohr levels E_n = −13.598 eV/n²: the Rydberg energy 13.606 eV corrected for the proton's finite mass (reduced mass). Spin, fine structure and the Lamb shift, all below 0.01 nm here, are ignored.",
        "Wavelengths are in vacuum; in air they are about 0.03% shorter (H-alpha: 656.47 nm in vacuum, 656.28 nm in air).",
        "The level diagram is drawn to scale in energy; the spectrum strip uses a logarithmic wavelength axis so the three series fit together. Line colours are approximate, and lines outside 380–750 nm are invisible to the eye.",
        `If the upper level is not above the lower one, the next level up is used. Levels above n = ${NMAX} are not drawn.`,
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `Line ${hi} → ${lo}`, value: `λ = ${sig(lam, 5)} nm (${band(lam)})`, accent: true },
        { label: "Photon energy", value: `${sig(dE, 4)} eV` },
        { label: "Series", value: `${SERIES_NAMES[lo]} (ends on n = ${lo})` },
        { label: "Series limit (n₂ → ∞)", value: `${sig(limit, 4)} nm` },
        { label: `Ionisation energy from n = ${lo}`, value: `${sig(HYDROGEN_RYDBERG_EV / (lo * lo), 4)} eV` },
      ]}
      draw={(ctx, w, h) => {
        // Level diagram on the left.
        const dw = Math.min(260, w * 0.4);
        const top = 18;
        const bot = h - 30;
        const Y = (e: number) => top + ((0 - e) / HYDROGEN_RYDBERG_EV) * (bot - top);
        for (let n = 1; n <= NMAX; n++) {
          const y = Y(hydrogenLevelEV(n));
          ctx.strokeStyle = n === lo || n === hi ? INK.fg : INK.line2;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(56, y);
          ctx.lineTo(dw - 10, y);
          ctx.stroke();
          if (n <= 4 || n === NMAX) label(ctx, `n=${n}  ${sig(hydrogenLevelEV(n), 3)} eV`, 52, y + 3, INK.fg3, "right");
        }
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(56, Y(0));
        ctx.lineTo(dw - 10, Y(0));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "0 (ionised)", 52, Y(0) + 3, INK.fg3, "right");
        const span = dw - 80;
        for (let n = lo + 1; n <= NMAX; n++) {
          const x = 66 + ((n - lo - 1) / Math.max(1, NMAX - lo - 1)) * span;
          const l = hydrogenLineNm(n, lo);
          arrow(ctx, x, Y(hydrogenLevelEV(n)), x, Y(hydrogenLevelEV(lo)), n === hi ? spectralCss(l) : INK.fg3, n === hi ? 7 : 4);
        }
        // Spectrum strip on the right.
        const sx0 = dw + 30;
        const sx1 = w - 16;
        const sy0 = top + 40;
        const sy1 = bot - 40;
        const X = (nm: number) => sx0 + (Math.log(nm / LMIN) / Math.log(LMAX / LMIN)) * (sx1 - sx0);
        ctx.fillStyle = "rgba(255,255,255,0.03)";
        ctx.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
        ctx.fillStyle = "rgba(255,255,255,0.06)";
        ctx.fillRect(X(380), sy0, X(750) - X(380), sy1 - sy0);
        label(ctx, "visible", (X(380) + X(750)) / 2, sy0 - 6, INK.fg3, "center");
        for (const s of [1, 2, 3]) {
          for (let n = s + 1; n <= 40; n++) {
            const l = hydrogenLineNm(n, s);
            const cur = s === lo && n === hi;
            ctx.strokeStyle = s === lo ? spectralCss(l, cur ? 1 : 0.85) : "rgba(242,241,238,0.18)";
            ctx.lineWidth = cur ? 3 : 1;
            ctx.beginPath();
            ctx.moveTo(X(l), sy0);
            ctx.lineTo(X(l), sy1);
            ctx.stroke();
          }
          const lim = (HC_EV_NM * s * s) / HYDROGEN_RYDBERG_EV;
          label(ctx, SERIES_NAMES[s], (X(lim) + X(hydrogenLineNm(s + 1, s))) / 2, sy1 + 14, s === lo ? INK.fg2 : INK.fg3, "center");
        }
        for (const t of [100, 200, 500, 1000, 2000]) {
          label(ctx, `${t}`, X(t), sy1 + 28, INK.fg3, "center");
          ctx.strokeStyle = INK.line2;
          ctx.beginPath();
          ctx.moveTo(X(t), sy1);
          ctx.lineTo(X(t), sy1 + 4);
          ctx.stroke();
        }
        label(ctx, "wavelength (nm, log scale)", sx1, sy1 + 40 > h - 2 ? h - 2 : sy1 + 40, INK.fg3, "right");
        label(ctx, `${hi} → ${lo}: ${sig(lam, 4)} nm`, Math.min(X(lam) + 6, sx1 - 100), sy0 + 14, INK.fg, "left");
      }}
    />
  );
}
