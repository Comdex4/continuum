"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "mode", label: "Outer flow", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Flat plate (zero pressure gradient)" }, { value: 1, label: "Decelerating: U = U₀(1 − x/a)" }] },
  { key: "U", label: "Free-stream speed U₀", min: 0.5, max: 40, step: 0.5, format: (v) => `${v} m/s` },
  { key: "fluid", label: "Fluid", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Air (ν = 15 mm²/s)" }, { value: 1, label: "Water (ν = 1 mm²/s)" }] },
  { key: "L", label: "Plate length L", min: 0.1, max: 3, step: 0.05, format: (v) => `${v.toFixed(2)} m` },
  { key: "a", label: "Deceleration length a", min: 1, max: 12, step: 0.5, format: (v) => `${v} L` },
];

const NUS = [1.5e-5, 1.0e-6];
const RE_TR = 5e5;

// --- Blasius: f''' + ½ f f'' = 0, f(0) = f'(0) = 0, f''(0) = 0.332057 ---
const BL: { eta: number[]; fp: number[] } = (() => {
  const eta: number[] = [];
  const fp: number[] = [];
  let y = [0, 0, 0.332057];
  const h = 0.01;
  const rhs = (s: number[]) => [s[1], s[2], -0.5 * s[0] * s[2]];
  for (let i = 0; i <= 1000; i++) {
    eta.push(i * h);
    fp.push(y[1]);
    const k1 = rhs(y);
    const k2 = rhs(y.map((v, j) => v + (h / 2) * k1[j]));
    const k3 = rhs(y.map((v, j) => v + (h / 2) * k2[j]));
    const k4 = rhs(y.map((v, j) => v + h * k3[j]));
    y = y.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return { eta, fp };
})();

/** Blasius u/U at similarity variable η = y√(U/νx). */
export function blasius(eta: number): number {
  if (eta <= 0) return 0;
  const i = Math.min(Math.floor(eta / 0.01), BL.eta.length - 2);
  const t = eta / 0.01 - i;
  return Math.min(1, BL.fp[i] * (1 - t) + BL.fp[i + 1] * t);
}

/** Thwaites for Howarth's flow U = U₀(1 − ξ): λ(ξ) and separation at λ = −0.09. */
export const thwaitesLambda = (xi: number) => -0.075 * ((1 - xi) ** -6 - 1);
export const HOWARTH_SEP = 1 - 2.2 ** (-1 / 6);

function thwaitesH(lam: number): number {
  return lam >= 0 ? 2.61 - 3.75 * lam + 5.24 * lam * lam : 2.088 + 0.0731 / (lam + 0.14);
}
function thwaitesL(lam: number): number {
  return lam >= 0 ? 0.22 + 1.57 * lam - 1.8 * lam * lam : 0.22 + 1.402 * lam + (0.018 * lam) / (lam + 0.107);
}

// Pohlhausen quartic profile family, used to draw profile shapes for a given λ.
const pohl = (eta: number, Lam: number) => (eta >= 1 ? 1 : 2 * eta - 2 * eta ** 3 + eta ** 4 + (Lam / 6) * eta * (1 - eta) ** 3);
const thetaOverDelta = (Lam: number) => 37 / 315 - Lam / 945 - (Lam * Lam) / 9072;
function lambdaToPohl(lam: number): number {
  let lo = -12;
  let hi = 12;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (mid * thetaOverDelta(mid) ** 2 < lam) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export default function BoundaryLayerSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mode: 0, U: 5, fluid: 0, L: 1, a: 4 });
  const nu = NUS[p.fluid];
  const ReL = (p.U * p.L) / nu;
  const xtr = (RE_TR * nu) / p.U;
  const A = p.a * p.L;
  const xSep = HOWARTH_SEP * A;

  // Thickness (m) at x for drawing, and a profile function u/U(y/δ).
  const station = (x: number): { delta: number; prof: (s: number) => number; turbulent: boolean } => {
    if (p.mode === 0) {
      const Rex = Math.max((p.U * x) / nu, 1);
      if (x > xtr) {
        const d = 0.37 * x * Rex ** -0.2;
        return { delta: d, prof: (s) => Math.min(1, Math.max(0, s) ** (1 / 7)), turbulent: true };
      }
      const d = (5 * x) / Math.sqrt(Rex);
      return { delta: d, prof: (s) => blasius(s * 5), turbulent: false };
    }
    const xi = Math.min(x / A, HOWARTH_SEP);
    const th2 = ((0.45 * nu * A) / (6 * p.U)) * ((1 - xi) ** -6 - 1);
    const lam = thwaitesLambda(xi);
    const Lam = lambdaToPohl(lam);
    const d = Math.sqrt(Math.max(th2, 0)) / thetaOverDelta(Lam);
    return { delta: d, prof: (s) => pohl(Math.max(0, s), Lam), turbulent: false };
  };

  let readouts;
  if (p.mode === 0) {
    const end = station(p.L);
    const Rex = ReL;
    const Cf = p.L > xtr ? 0.0592 * Rex ** -0.2 : 0.664 / Math.sqrt(Rex);
    readouts = [
      { label: "Re_L = U₀L/ν", value: sig(ReL, 3), accent: true },
      { label: "Transition (Re_x = 5×10⁵)", value: xtr < p.L ? `at x = ${sig(xtr, 3)} m` : "laminar to the trailing edge" },
      { label: "δ at trailing edge", value: `${sig(end.delta * 1000, 3)} mm (${end.turbulent ? "turbulent" : "laminar, Blasius"})` },
      { label: "δ / L", value: sig(end.delta / p.L, 3) },
      { label: "Local skin friction C_f(L)", value: sig(Cf, 3) },
    ];
  } else {
    const xEnd = Math.min(p.L, xSep);
    const xi = xEnd / A;
    const lam = thwaitesLambda(xi);
    const th = Math.sqrt(((0.45 * nu * A) / (6 * p.U)) * ((1 - xi) ** -6 - 1));
    const Ue = p.U * (1 - xi);
    const Cf = (2 * thwaitesL(lam)) / ((Ue * th) / nu);
    readouts = [
      { label: "Separation (Thwaites, λ = −0.09)", value: xSep < p.L ? `x = ${sig(xSep, 3)} m (= ${sig(HOWARTH_SEP, 3)} a)` : `beyond plate (x = ${sig(xSep, 3)} m)`, accent: true },
      { label: "Outer speed drop at separation", value: `${sig(100 * HOWARTH_SEP, 3)}% (U = ${sig(p.U * (1 - HOWARTH_SEP), 3)} m/s)` },
      { label: xSep < p.L ? "Just before separation" : "At trailing edge", value: `λ = ${sig(lam, 3)}, H = δ*/θ = ${sig(thwaitesH(lam), 3)}` },
      { label: "Local skin friction C_f", value: lam <= -0.0899 ? "≈ 0 (separating)" : sig(Cf, 3) },
      { label: "Re_L", value: `${sig(ReL, 3)}${ReL > RE_TR ? " (would likely be turbulent: laminar model shown)" : ""}` },
    ];
  }

  return (
    <SimFrame
      title="Boundary layer on a plate"
      model={p.mode === 0 ? "numerical" : "exact"}
      height={380}
      assumptions={
        p.mode === 0
          ? ["Laminar part: Blasius similarity solution (solved numerically), δ₉₉ = 5x/√Re_x.", "Transition is placed at Re_x = 5×10⁵ (smooth plate, quiet free stream). Turbulent part: δ = 0.37x/Re_x^0.2 with the 1/7-power profile, measured from the leading edge.", "Thickness is drawn with a large vertical exaggeration (shown on the plot)."]
          : ["Laminar boundary layer under Howarth's linearly decelerating outer flow U = U₀(1 − x/a).", "Thwaites' integral method: θ² = (0.45ν/U⁶)∫U⁵dx, separation at λ = (θ²/ν)dU/dx = −0.09. (The exact separation point for this flow is ξ = 0.120.)", "Profile shapes are drawn from Pohlhausen's quartic family matched to λ, so they are approximate near separation. The model does not apply past separation."]
      }
      specs={p.mode === 0 ? SPECS.filter((s) => s.key !== "a") : SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      draw={(ctx, w, h) => {
        const x0 = 50;
        const x1 = w - 30;
        const yPlate = h - 50;
        const X = (x: number) => x0 + (x / p.L) * (x1 - x0);
        const xMaxDraw = p.mode === 1 ? Math.min(p.L, xSep) : p.L;
        // Vertical exaggeration from the largest thickness drawn.
        let dMax = 0;
        for (let i = 1; i <= 100; i++) dMax = Math.max(dMax, station((i / 100) * xMaxDraw).delta);
        const pxPerM = (0.6 * (yPlate - 40)) / Math.max(dMax, 1e-9);
        const exag = pxPerM / ((x1 - x0) / p.L);
        // Outer flow arrows
        for (let k = 0; k < 4; k++) {
          const yy = 40 + k * 18;
          const xs = 12;
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(xs, yy);
          ctx.lineTo(xs + 26, yy);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(xs + 26, yy);
          ctx.lineTo(xs + 21, yy - 3);
          ctx.lineTo(xs + 21, yy + 3);
          ctx.closePath();
          ctx.fillStyle = INK.fg3;
          ctx.fill();
        }
        label(ctx, `U₀ = ${p.U} m/s`, 12, 28, INK.fg2);
        // Plate
        ctx.fillStyle = "rgba(255,255,255,.12)";
        ctx.fillRect(x0, yPlate, x1 - x0, 6);
        // δ(x) curve and shaded layer
        ctx.beginPath();
        ctx.moveTo(X(0), yPlate);
        const N = 200;
        for (let i = 1; i <= N; i++) {
          const x = (i / N) * xMaxDraw;
          ctx.lineTo(X(x), yPlate - station(x).delta * pxPerM);
        }
        ctx.lineTo(X(xMaxDraw), yPlate);
        ctx.closePath();
        ctx.fillStyle = "rgba(232,180,126,.08)";
        ctx.fill();
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        for (let i = 1; i <= N; i++) {
          const x = (i / N) * xMaxDraw;
          const yy = yPlate - station(x).delta * pxPerM;
          if (i === 1) ctx.moveTo(X(x), yy);
          else ctx.lineTo(X(x), yy);
        }
        ctx.stroke();
        label(ctx, "δ(x)", X(xMaxDraw) - 4, yPlate - station(xMaxDraw).delta * pxPerM - 8, INK.accent, "right");
        // Transition marker
        if (p.mode === 0 && xtr < p.L) {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(X(xtr), yPlate);
          ctx.lineTo(X(xtr), 30);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "transition", X(xtr) + 4, 40, INK.fg2);
        }
        // Separation
        if (p.mode === 1 && xSep < p.L) {
          ctx.strokeStyle = INK.bad;
          ctx.setLineDash([4, 3]);
          const ds = Math.min(station(xSep).delta * pxPerM, (0.6 * (yPlate - 40)) / 2.4);
          ctx.beginPath();
          ctx.moveTo(X(xSep), yPlate);
          ctx.bezierCurveTo(X(xSep) + 40, yPlate - ds * 1.6, X(xSep) + 160, yPlate - ds * 2.2, X(Math.min(p.L, xSep * 3)), yPlate - ds * 2.4);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "separation", X(xSep) + 4, yPlate + 22, INK.bad);
          label(ctx, "reversed flow (beyond the model)", X(xSep) + 40, yPlate - ds * 0.6, INK.bad);
        }
        // Velocity profiles at stations
        const fr = p.mode === 1 && xSep < p.L ? [0.25, 0.55, 0.85, 0.999].map((f) => f * xSep) : [0.12, 0.37, 0.62, 0.87].map((f) => f * p.L);
        fr.forEach((x) => {
          const st = station(x);
          const dpx = st.delta * pxPerM;
          const bx = X(x);
          const width = Math.min(70, (x1 - x0) / 6);
          ctx.strokeStyle = INK.line2;
          ctx.beginPath();
          ctx.moveTo(bx, yPlate);
          ctx.lineTo(bx, yPlate - dpx * 1.25);
          ctx.stroke();
          ctx.strokeStyle = st.turbulent ? INK.good : INK.cool;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i <= 60; i++) {
            const s = (i / 60) * 1.25;
            const uu = st.prof(s);
            const px = bx + uu * width;
            const py = yPlate - s * dpx;
            if (i) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
          }
          ctx.stroke();
          ctx.lineWidth = 1;
        });
        label(ctx, `vertical scale exaggerated ×${sig(exag, 2)}`, x1, 18, INK.fg3, "right");
        label(ctx, p.mode === 0 ? "blue: laminar (Blasius) · green: turbulent (1/7 power)" : "profiles from Pohlhausen's family matched to Thwaites' λ", x1, 32, INK.fg3, "right");
      }}
    />
  );
}
