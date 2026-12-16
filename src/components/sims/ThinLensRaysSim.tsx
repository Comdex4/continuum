"use client";

import { SimFrame, useParams, axes, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { thinLens } from "./optics";

/**
 * Ray diagram for a thin lens in the paraxial model. Each ray leaving the
 * object's tip is refracted at the lens plane by the thin-lens rule
 * slope_out = slope_in − y/f, which reproduces 1/d_o + 1/d_i = 1/f.
 */

const SPECS: ParamSpec[] = [
  {
    key: "kind",
    label: "Lens",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "Converging" },
      { value: 1, label: "Diverging" },
    ],
  },
  { key: "f", label: "Focal length |f|", min: 4, max: 25, step: 0.5, unit: "cm" },
  { key: "dO", label: "Object distance d_o", min: 2, max: 60, step: 0.5, unit: "cm" },
  { key: "hO", label: "Object height h_o", min: 0.5, max: 4, step: 0.5, unit: "cm" },
];

const XR = 66;

export default function ThinLensRaysSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { kind: 0, f: 10, dO: 30, hO: 2 });
  const f = p.kind === 1 ? -p.f : p.f;
  const atFocus = Math.abs(p.dO - f) < 1e-9;
  const { dI, m } = atFocus ? { dI: Infinity, m: Infinity } : thinLens(f, p.dO);
  const hI = m * p.hO;
  const real = dI > 0 && Number.isFinite(dI);
  const nature = atFocus
    ? "No image: rays leave parallel (image at infinity)"
    : `${real ? "Real" : "Virtual"}, ${m < 0 ? "inverted" : "upright"}, ${Math.abs(m) > 1.0005 ? "magnified" : Math.abs(m) < 0.9995 ? "diminished" : "same size"}`;

  return (
    <SimFrame
      title="Thin-lens ray diagram"
      model="exact"
      height={380}
      assumptions={[
        "Thin lens in the paraxial approximation: 1/d_o + 1/d_i = 1/f and m = −d_i/d_o, with the real-is-positive sign convention (f < 0 for a diverging lens).",
        "Rays are refracted once, at the lens plane; lens thickness, aberrations and the variation of n with wavelength are ignored.",
        "The vertical scale is stretched relative to the horizontal so that objects are visible. Straight lines and their crossings are unaffected, so image positions are drawn correctly.",
        "Solid lines are real rays; dashed lines are backward extensions that locate virtual images. Images beyond the drawn region are reported in the readouts only.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Image distance d_i", value: atFocus ? "∞" : `${sig(dI, 4)} cm`, accent: true },
        { label: "Magnification m", value: atFocus ? "—" : sig(m, 3) },
        { label: "Image height h_i", value: atFocus ? "—" : `${sig(hI, 3)} cm` },
        { label: "Image", value: nature },
        { label: "Lens power 1/f", value: `${sig(100 / f, 3)} dioptres` },
      ]}
      draw={(ctx, w, h) => {
        const yr = Math.max(3.2 * p.hO, 4);
        const a = axes(w, h, -XR, XR, -yr, yr, { l: 14, r: 14, t: 14, b: 22 });
        ctx.save();
        ctx.beginPath();
        ctx.rect(a.left, a.top, a.width, a.height);
        ctx.clip();
        // Optical axis and focal points.
        ctx.strokeStyle = INK.line2;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.left, a.Y(0));
        ctx.lineTo(a.left + a.width, a.Y(0));
        ctx.stroke();
        for (const [x, t] of [[-p.f, "F"], [p.f, "F"], [-2 * p.f, "2F"], [2 * p.f, "2F"]] as const) {
          if (Math.abs(x) > XR) continue;
          ctx.fillStyle = t.startsWith("2") ? INK.fg3 : INK.fg2;
          ctx.beginPath();
          ctx.arc(a.X(x), a.Y(0), t.startsWith("2") ? 2 : 3, 0, 2 * Math.PI);
          ctx.fill();
          label(ctx, t, a.X(x), a.Y(0) + 14, INK.fg3, "center");
        }
        // Lens.
        const lensTop = a.Y(yr * 0.92);
        const lensBot = a.Y(-yr * 0.92);
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.X(0), lensTop);
        ctx.lineTo(a.X(0), lensBot);
        ctx.stroke();
        const tip = p.kind === 1 ? -7 : 7;
        for (const [y, s] of [[lensTop, -1], [lensBot, 1]] as const) {
          ctx.beginPath();
          ctx.moveTo(a.X(0) - 6, y + s * tip);
          ctx.lineTo(a.X(0), y);
          ctx.lineTo(a.X(0) + 6, y + s * tip);
          ctx.stroke();
        }
        // Rays from the object's tip: parallel, central and focal.
        const xo = -p.dO;
        const heights = [p.hO, 0];
        if (!atFocus) heights.push((p.hO * f) / (f - p.dO));
        const colors = [INK.accent, INK.good, INK.bad];
        heights.forEach((y0, i) => {
          if (!Number.isFinite(y0) || Math.abs(y0) > yr * 0.92) return;
          const sIn = (y0 - p.hO) / p.dO;
          const sOut = sIn - y0 / f;
          ctx.strokeStyle = colors[i];
          ctx.lineWidth = 1.4;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(a.X(xo), a.Y(p.hO));
          ctx.lineTo(a.X(0), a.Y(y0));
          ctx.lineTo(a.X(XR), a.Y(y0 + sOut * XR));
          ctx.stroke();
          if (!real && !atFocus) {
            // Backward extension to the virtual image.
            const xb = Math.max(-XR, dI * 1.15 - 2);
            ctx.setLineDash([4, 4]);
            ctx.globalAlpha = 0.7;
            ctx.beginPath();
            ctx.moveTo(a.X(0), a.Y(y0));
            ctx.lineTo(a.X(xb), a.Y(y0 + sOut * xb));
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.setLineDash([]);
          }
        });
        // Object and image arrows.
        arrow(ctx, a.X(xo), a.Y(0), a.X(xo), a.Y(p.hO), INK.fg, 7);
        label(ctx, "object", a.X(xo), a.Y(0) + 14, INK.fg2, "center");
        if (!atFocus && Math.abs(dI) <= XR) {
          if (real) arrow(ctx, a.X(dI), a.Y(0), a.X(dI), a.Y(hI), INK.fg, 7);
          else {
            ctx.setLineDash([3, 3]);
            arrow(ctx, a.X(dI), a.Y(0), a.X(dI), a.Y(hI), INK.fg2, 7);
            ctx.setLineDash([]);
          }
          label(ctx, real ? "real image" : "virtual image", a.X(dI), a.Y(0) + (hI > 0 ? 14 : -6), INK.fg2, "center");
        }
        ctx.restore();
        if (atFocus || Math.abs(dI) > XR) label(ctx, atFocus ? "object at F: image at infinity" : `image at d_i = ${sig(dI, 3)} cm, off the drawing`, a.left + 6, a.top + 12, INK.fg2);
        label(ctx, "parallel ray", a.left + a.width - 6, a.top + a.height - 30, INK.accent, "right");
        label(ctx, "central ray", a.left + a.width - 6, a.top + a.height - 18, INK.good, "right");
        label(ctx, "focal ray", a.left + a.width - 6, a.top + a.height - 6, INK.bad, "right");
      }}
    />
  );
}
