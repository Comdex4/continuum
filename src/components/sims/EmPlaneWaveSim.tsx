"use client";

import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Monochromatic plane wave in vacuum travelling along +z:
 * E = (E0x cos(kz − ωt), E0y cos(kz − ωt + δ), 0), B = ẑ × E / c,
 * S = E × B / μ0. Polarisation from the amplitude split and phase δ;
 * an ideal analyser at angle α passes ⟨(E·â)²⟩ / ⟨|E|²⟩.
 */

const EPS0 = 8.8541878188e-12;
const C = 299792458;
const RAD = Math.PI / 180;

const SPECS: ParamSpec[] = [
  { key: "E", label: "Field amplitude √(E0x² + E0y²)", min: 10, max: 2000, step: 10, unit: "V/m" },
  { key: "ratio", label: "Amplitude split ψ (0 = all x, 90 = all y)", min: 0, max: 90, step: 1, unit: "°" },
  { key: "delta", label: "Phase δ of y relative to x", min: -180, max: 180, step: 5, unit: "°" },
  { key: "analyser", label: "Analyser axis α (from x toward y)", min: 0, max: 180, step: 1, unit: "°" },
];

export function polarisationOf(a: number, b: number, deltaDeg: number) {
  const s = Math.sin(deltaDeg * RAD);
  const c = Math.cos(deltaDeg * RAD);
  const tot = a * a + b * b;
  if (tot === 0) return "none";
  if (Math.min(a, b) / Math.sqrt(tot) < 0.02 || Math.abs(s) < 0.02) {
    const ang = Math.atan2(b * Math.sign(c || 1), a) / RAD;
    return `linear, at ${sig(ang, 3)}° from x`;
  }
  const sense = s > 0 ? "anticlockwise as the receiver sees it (IEEE right-handed; left-circular in the classical optics convention)" : "clockwise as the receiver sees it (IEEE left-handed; right-circular in the classical optics convention)";
  if (Math.abs(a - b) / Math.sqrt(tot) < 0.02 && Math.abs(c) < 0.02) return `circular, ${sense}`;
  return `elliptical, ${sense}`;
}

export default function EmPlaneWaveSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { E: 1000, ratio: 45, delta: 0, analyser: 0 });
  const a = p.E * Math.cos(p.ratio * RAD);
  const b = p.E * Math.sin(p.ratio * RAD);
  const d = p.delta * RAD;
  const al = p.analyser * RAD;
  const I = 0.5 * C * EPS0 * (a * a + b * b);
  const T = (a * a * Math.cos(al) ** 2 + b * b * Math.sin(al) ** 2 + 2 * a * b * Math.sin(al) * Math.cos(al) * Math.cos(d)) / Math.max(a * a + b * b, 1e-30);
  const pol = polarisationOf(a, b, p.delta);

  return (
    <SimFrame
      title="Electromagnetic plane wave"
      model="exact"
      height={400}
      assumptions={[
        "A monochromatic plane wave in vacuum travelling along +z, far from its source. E, B and k form a right-handed set with |B| = |E|/c.",
        "B arrows are drawn multiplied by c so they can be compared with E; in tesla they are 3 × 10⁸ times smaller. S arrows show the instantaneous Poynting vector, scaled to its peak.",
        "The wave is drawn over two wavelengths and animated at a slow display rate; real light oscillates about 5 × 10¹⁴ times a second.",
        "The analyser is an ideal polariser passing the time average of (E·â)². Handedness names differ between fields: the readout gives the rotation as seen by someone the wave is approaching, and both naming conventions.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "E0x, E0y", value: `${sig(a, 3)} V/m, ${sig(b, 3)} V/m` },
        { label: "B amplitude (= E/c)", value: `${sig((p.E / C) * 1e6, 3)} μT` },
        { label: "Intensity ⟨S⟩ = ½cε0E0²", value: `${sig(I, 4)} W/m²`, accent: true },
        { label: "Radiation pressure (absorbed, reflected)", value: `${sig((I / C) * 1e6, 3)} μPa, ${sig(((2 * I) / C) * 1e6, 3)} μPa` },
        { label: "Polarisation", value: pol },
        { label: "Through the analyser", value: `${sig(T * 100, 3)}% → ${sig(T * I, 4)} W/m²` },
      ]}
      draw={(ctx, w, h, t) => {
        const wt = 1.4 * t;
        const pw = w * 0.62;
        // Oblique projection: z to the right, x up, y toward the viewer (down-left).
        const z0 = 30;
        const z1 = pw - 20;
        const amp = Math.min(h * 0.28, 110);
        const oy = h * 0.46;
        const yv: [number, number] = [-0.5, 0.32];
        const P = (x: number, y: number, z: number): [number, number] => [z0 + z * (z1 - z0) + y * yv[0] * amp, oy - x * amp + y * yv[1] * amp];
        const ax = (x: number, y: number, z: number, color: string, txt: string) => {
          const [sx, sy] = P(0, 0, 0);
          const [ex, ey] = P(x, y, z);
          arrow(ctx, sx, sy, ex, ey, color, 5);
          label(ctx, txt, ex + 4, ey + 3, color);
        };
        ax(0, 0, 1.03, INK.fg3, "z (travel)");
        ax(0.9, 0, 0, INK.fg3, "x");
        ax(0, 0.9, 0, INK.fg3, "y");
        const n = 36;
        const tipE: [number, number][] = [];
        const tipB: [number, number][] = [];
        for (let i = 0; i <= n; i++) {
          const z = i / n;
          const ph = 2 * Math.PI * 2 * z - wt; // two wavelengths
          const ex = (a / p.E) * Math.cos(ph);
          const ey = (b / p.E) * Math.cos(ph + d);
          const bx = -ey; // c·B = ẑ × E
          const by = ex;
          const [bx0, by0] = P(0, 0, z);
          const [eX, eY] = P(ex, ey, z);
          const [bX, bY] = P(bx, by, z);
          tipE.push([eX, eY]);
          tipB.push([bX, bY]);
          if (i % 2 === 0) {
            ctx.save();
            ctx.globalAlpha = 0.85;
            arrow(ctx, bx0, by0, eX, eY, INK.accent, 4);
            arrow(ctx, bx0, by0, bX, bY, INK.cool, 4);
            ctx.restore();
            // Poynting vector, always along +z, ∝ |E|².
            const s = ex * ex + ey * ey;
            if (s > 0.01) {
              const [sx, sy] = P(-1.35, 0, z);
              arrow(ctx, sx, sy, sx + s * 22, sy, INK.fg, 4);
            }
          }
        }
        for (const [tips, col] of [[tipE, INK.accent], [tipB, INK.cool]] as const) {
          ctx.save();
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          tips.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.stroke();
          ctx.restore();
        }
        const [lx, ly] = P(-1.35, 0, 0);
        label(ctx, "S = E×B/μ0 (always along +z)", lx, ly + 16, INK.fg2);
        label(ctx, "E", tipE[0][0] - 12, tipE[0][1], INK.accent);
        label(ctx, "cB", tipB[0][0] - 16, tipB[0][1], INK.cool);
        // Right: the tip of E at z = 0, seen by the receiver (z toward the viewer: x up, y to the left).
        const cx = pw + (w - pw) / 2;
        const cy = h * 0.46;
        const R = Math.min((w - pw) / 2 - 18, h * 0.32);
        if (R < 30) return;
        ctx.save();
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.moveTo(cx - R, cy);
        ctx.lineTo(cx + R, cy);
        ctx.moveTo(cx, cy - R);
        ctx.lineTo(cx, cy + R);
        ctx.stroke();
        // Screen mapping for this view: x up, y left.
        const S = (ex: number, ey: number): [number, number] => [cx - ey * R, cy - ex * R];
        ctx.strokeStyle = INK.accent;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const ph = (2 * Math.PI * i) / 120;
          const [sx, sy] = S((a / p.E) * Math.cos(ph), (b / p.E) * Math.cos(ph + d));
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
        const [nx, ny] = S((a / p.E) * Math.cos(-wt), (b / p.E) * Math.cos(-wt + d));
        arrow(ctx, cx, cy, nx, ny, INK.accent, 6);
        // Analyser axis.
        const [a1x, a1y] = S(Math.cos(al) * 1.12, Math.sin(al) * 1.12);
        const [a2x, a2y] = S(-Math.cos(al) * 1.12, -Math.sin(al) * 1.12);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = INK.good;
        ctx.beginPath();
        ctx.moveTo(a1x, a1y);
        ctx.lineTo(a2x, a2y);
        ctx.stroke();
        ctx.restore();
        label(ctx, "x", cx + 4, cy - R - 4, INK.fg3);
        label(ctx, "y", cx - R - 4, cy - 4, INK.fg3, "right");
        label(ctx, "E at one point, seen by the receiver", cx, cy + R + 16, INK.fg3, "center");
        label(ctx, `analyser passes ${sig(T * 100, 3)}%`, cx, cy + R + 30, INK.good, "center");
      }}
    />
  );
}
