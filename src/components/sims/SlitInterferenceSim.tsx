"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { slitIntensity, fringesInEnvelope, spectralCss, spectralRgb, band } from "./optics";

/**
 * Fraunhofer pattern of N identical slits (width a, centre spacing d) on a
 * screen at distance L: I = sinc²(a sinθ/λ) · [sin(Nφ/2)/(N sin(φ/2))]²,
 * evaluated at the exact angle of each screen point and averaged over each
 * pixel, as a detector would.
 */

const SPECS: ParamSpec[] = [
  { key: "lam", label: "Wavelength λ", min: 380, max: 750, step: 1, unit: "nm" },
  {
    key: "N",
    label: "Number of slits N",
    min: 1,
    max: 10,
    step: 1,
    options: [1, 2, 3, 5, 10].map((v) => ({ value: v, label: String(v) })),
  },
  { key: "d", label: "Slit spacing d", min: 20, max: 400, step: 5, unit: "μm" },
  { key: "a", label: "Slit width a", min: 2, max: 100, step: 1, unit: "μm" },
  { key: "L", label: "Screen distance L", min: 0.5, max: 3, step: 0.1, unit: "m" },
];

export default function SlitInterferenceSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { lam: 633, N: 2, d: 200, a: 50, L: 1.5 });
  const N = Math.round(p.N);
  const lam = p.lam * 1e-9;
  const a = Math.min(p.a, N > 1 ? p.d : p.a) * 1e-6;
  const d = p.d * 1e-6;
  const overlap = N > 1 && p.a > p.d;
  const s1 = Math.min(lam / a, 0.999);
  const yEnv = p.L * Math.tan(Math.asin(s1)); // m, first envelope zero
  const yFr = (lam * p.L) / d; // m, small-angle fringe spacing
  const Y = N > 1 ? Math.min(2.5 * yEnv, 14 * yFr) : 2.5 * yEnv;
  const ratio = d / a;
  const missing = N > 1 && Math.abs(ratio - Math.round(ratio)) < 1e-6 ? `orders ±${Math.round(ratio)}, ±${2 * Math.round(ratio)}, … missing` : "none";

  return (
    <SimFrame
      title="Double-slit and diffraction pattern"
      model="exact"
      height={380}
      assumptions={[
        "Fraunhofer (far-field) diffraction: plane, monochromatic, fully coherent light at normal incidence, and a screen far beyond d²/λ.",
        "Identical, uniformly lit slits that are long compared with their width; the slit width is capped at the spacing when they would overlap.",
        "Intensity is normalised to 1 at the centre and averaged across each pixel column, so fringes finer than a pixel blur to their mean, as they would on a real detector.",
        "Angles are exact (sin θ = y/√(y² + L²)); the fringe-spacing readout uses the small-angle form λL/d. The displayed colour is an approximation; wavelengths beyond about 700 nm and below 420 nm look dim to the eye.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Fringe spacing λL/d", value: N > 1 ? `${sig(yFr * 1e3, 3)} mm` : "— (one slit)", accent: true },
        { label: "First diffraction zero", value: lam < a ? `y = ${sig(yEnv * 1e3, 3)} mm (θ = ${sig((Math.asin(s1) * 180) / Math.PI, 3)}°)` : "none: λ ≥ a, light spreads over the whole half-plane" },
        { label: "Bright fringes in central envelope", value: N > 1 ? `${fringesInEnvelope(d, a)}` : "—" },
        { label: "Missing orders", value: missing },
        { label: "Light", value: `${Math.round(p.lam)} nm, ${band(p.lam)}${overlap ? " · a capped at d" : ""}` },
      ]}
      draw={(ctx, w, h) => {
        const stripH = 44;
        const A = axes(w, h, -Y * 1e3, Y * 1e3, 0, 1.08, { l: 40, r: 14, t: stripH + 22, b: 30 });
        const cols = Math.max(2, Math.round(A.width));
        const I = new Float64Array(cols);
        const sub = 8;
        for (let i = 0; i < cols; i++) {
          let s = 0;
          for (let k = 0; k < sub; k++) {
            const y = (-Y + (2 * Y * (i + (k + 0.5) / sub)) / cols);
            s += slitIntensity(y / Math.hypot(y, p.L), lam, d, a, N);
          }
          I[i] = s / sub;
        }
        // Screen appearance.
        const [r, g, b] = spectralRgb(p.lam);
        for (let i = 0; i < cols; i++) {
          const v = Math.pow(I[i], 0.6);
          ctx.fillStyle = `rgba(${r},${g},${b},${v.toFixed(3)})`;
          ctx.fillRect(A.left + i, 12, 1.2, stripH);
        }
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(A.left, 12, A.width, stripH);
        label(ctx, "screen", A.left, 9, INK.fg3);
        drawGrid(ctx, A, { xLabel: "position on screen y (mm)", yLabel: "I / I₀" });
        // Envelope.
        if (N > 1) {
          ctx.save();
          ctx.strokeStyle = INK.fg3;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          for (let i = 0; i < cols; i++) {
            const y = -Y + (2 * Y * (i + 0.5)) / cols;
            const e = slitIntensity(y / Math.hypot(y, p.L), lam, d, a, 1);
            if (i === 0) ctx.moveTo(A.left + i, A.Y(e));
            else ctx.lineTo(A.left + i, A.Y(e));
          }
          ctx.stroke();
          ctx.restore();
        }
        // Intensity.
        ctx.save();
        ctx.strokeStyle = spectralCss(p.lam);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < cols; i++) {
          if (i === 0) ctx.moveTo(A.left + i, A.Y(I[i]));
          else ctx.lineTo(A.left + i, A.Y(I[i]));
        }
        ctx.stroke();
        ctx.restore();
        if (N > 1 && 2 * Y / yFr > cols / 3) label(ctx, "fringes finer than the pixels: showing their average", A.left + A.width, A.top + 10, INK.fg3, "right");
      }}
    />
  );
}
