"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Fourier transform pairs with their closed-form spectra, X(f) = ∫x(t)e^(−i2πft)dt.
 * Every shape has the same "duration" T = area ÷ peak height, so their
 * spectra can be compared fairly.
 */

const SHAPES = ["Rectangle", "Gaussian", "Tone burst", "Decay e^(−t/T)"];
const SPECS: ParamSpec[] = [
  { key: "shape", label: "Pulse", min: 0, max: 3, step: 1, options: SHAPES.map((l, i) => ({ value: i, label: l })) },
  { key: "T", label: "Duration T (area ÷ peak)", min: 0.02, max: 0.4, step: 0.01, unit: "s" },
  { key: "f0", label: "Carrier f₀ (tone burst only)", min: 5, max: 60, step: 1, unit: "Hz" },
  { key: "t0", label: "Time shift t₀", min: -0.4, max: 0.4, step: 0.01, unit: "s" },
];

const sinc = (u: number) => (Math.abs(u) < 1e-9 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));

/** x(t) for the chosen shape, centred (or starting) at t0. */
export function pulse(shape: number, T: number, f0: number, t0: number, t: number): number {
  const s = t - t0;
  if (shape === 0) return Math.abs(s) < T / 2 ? 1 : Math.abs(s) === T / 2 ? 0.5 : 0;
  if (shape === 1) return Math.exp(-Math.PI * (s / T) ** 2);
  if (shape === 2) return Math.exp(-Math.PI * (s / T) ** 2) * Math.cos(2 * Math.PI * f0 * s);
  return s < 0 ? 0 : Math.exp(-s / T);
}

/** X(f) at t0 = 0 as [re, im]. The shift multiplies it by e^(−i2πft0). */
export function spectrum(shape: number, T: number, f0: number, f: number): [number, number] {
  if (shape === 0) return [T * sinc(f * T), 0];
  if (shape === 1) return [T * Math.exp(-Math.PI * (f * T) ** 2), 0];
  if (shape === 2) return [(T / 2) * (Math.exp(-Math.PI * ((f - f0) * T) ** 2) + Math.exp(-Math.PI * ((f + f0) * T) ** 2)), 0];
  // T/(1 + i2πfT)
  const d = 1 + (2 * Math.PI * f * T) ** 2;
  return [T / d, (-2 * Math.PI * f * T * T) / d];
}

/** Full width of the spectrum's main lobe at half power (|X|² = ½ max), in units of 1/T. */
const HALF_POWER = [0.8859, 0.6643, 0.6643, 1 / Math.PI];

/** Peak and half-power width of the tone burst's positive-frequency lobe, found numerically (the lobes merge when f₀T is small). */
function burstLobe(T: number, f0: number) {
  const mag = (f: number) => Math.hypot(...spectrum(2, T, f0, f));
  const df = 0.002 / T;
  let fpk = 0;
  let pk = mag(0);
  for (let f = df; f <= f0 + 4 / T; f += df) {
    const m = mag(f);
    if (m > pk) {
      pk = m;
      fpk = f;
    }
  }
  const target = pk / Math.SQRT2;
  let hi = fpk;
  while (mag(hi) > target) hi += df;
  let lo = fpk;
  while (lo > -f0 - 4 / T && mag(lo) > target) lo -= df;
  return { peak: pk, width: hi - lo };
}

export default function FourierPairsSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { shape: 0, T: 0.1, f0: 30, t0: 0 });
  const shape = Math.round(p.shape);
  const { T, f0, t0 } = p;
  const lobe = shape === 2 ? burstLobe(T, f0) : null;
  const peak = lobe ? lobe.peak : T;
  const bw = lobe ? lobe.width : HALF_POWER[shape] / T;
  const rms =
    shape === 1 ? "1/4π ≈ 0.080: the smallest possible" : shape === 2 ? "≈ 1/4π about ±f₀ (when f₀T ≫ 1)" : "∞: the jump makes |X|² decay only as 1/f²";

  return (
    <SimFrame
      title="Fourier transform pairs"
      model="exact"
      height={400}
      assumptions={[
        "Convention: X(f) = ∫ x(t) e^(−i2πft) dt, with f in Hz.",
        "Shapes, all with area ÷ peak = T: rectangle of width T ↔ T·sinc(fT); Gaussian e^(−π(t/T)²) ↔ T·e^(−π(fT)²); tone burst (Gaussian × cos 2πf₀t) ↔ two Gaussians at ±f₀; one-sided decay e^(−t/T) ↔ T/(1 + i2πfT).",
        "The spectrum is drawn normalised to its own peak; the peak value |X|max is in the readouts (for the first, second and fourth shapes it equals the pulse's area, T).",
        "A time shift t₀ multiplies X(f) by e^(−i2πft₀): the magnitude is unchanged, the real part oscillates in f.",
        "Half-power width: full width of the main lobe where |X|² is half its peak. RMS widths use |x|² and |X|² as weights; their product is at least 1/4π.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Duration T", value: `${sig(T, 3)} s` },
        { label: "Half-power bandwidth", value: `${sig(bw, 3)} Hz${shape === 2 ? " (positive-f lobe)" : ""}`, accent: true },
        { label: "T × bandwidth", value: lobe ? `${sig(bw * T, 3)} (→ 0.664 when f₀T ≫ 1)` : `${sig(bw * T, 3)} (same at every T)` },
        { label: "First null of the spectrum", value: shape === 0 ? `${sig(1 / T, 3)} Hz = 1/T` : "none" },
        { label: "RMS duration × RMS bandwidth", value: rms },
        { label: "Phase slope from the shift", value: `${sig(-360 * t0, 3)}° per Hz` },
      ]}
      draw={(ctx, w, h) => {
        const half = h * 0.46;
        const tx = axes(w, half, -1, 1, shape === 2 ? -1.15 : -0.15, 1.15, { l: 44, r: 16, t: 14, b: 24 });
        drawGrid(ctx, tx, { xLabel: "t (s)", yLabel: "x(t)" });
        plotFn(ctx, tx, (t) => pulse(shape, T, f0, t0, t), INK.fg, 1.6);
        label(ctx, `duration T = ${sig(T, 3)} s`, tx.left + tx.width - 4, tx.top + 12, INK.fg2, "right");

        const fmax = 100;
        const fx = axes(w, h, -fmax, fmax, -1.15, 1.15, { l: 44, r: 16, t: half + 18, b: 26 });
        drawGrid(ctx, fx, { xLabel: "f (Hz)", yLabel: "X(f) / |X|max" });
        const shifted = (f: number) => {
          const [re, im] = spectrum(shape, T, f0, f);
          const c = Math.cos(2 * Math.PI * f * t0);
          const s = -Math.sin(2 * Math.PI * f * t0);
          return [re * c - im * s, re * s + im * c];
        };
        if (t0 !== 0 || shape === 3) plotFn(ctx, fx, (f) => shifted(f)[0] / peak, INK.cool, 1, [3, 3]);
        plotFn(ctx, fx, (f) => Math.hypot(...spectrum(shape, T, f0, f)) / peak, INK.accent, 1.8);
        label(ctx, "|X(f)|", fx.left + fx.width - 4, fx.top + 12, INK.accent, "right");
        if (t0 !== 0 || shape === 3) label(ctx, "Re X(f) (dashed)", fx.left + fx.width - 4, fx.top + 26, INK.cool, "right");
        label(ctx, `|X|max = ${sig(peak, 3)} s`, fx.left + 6, fx.top + 12, INK.fg3);
      }}
    />
  );
}
