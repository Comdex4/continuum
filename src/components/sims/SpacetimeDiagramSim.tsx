"use client";

import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { M_ELECTRON, M_MUON, M_PROTON, lorentzGamma, restEnergyMeV } from "./optics";

/**
 * Minkowski diagram of frame S (ct up, x across, equal units) with the axes
 * and clock ticks of a frame S′ moving at β, plus a calculator for a particle
 * moving at that speed.
 */

const PARTICLES = [
  { name: "electron", m: M_ELECTRON },
  { name: "muon", m: M_MUON },
  { name: "proton", m: M_PROTON },
];

const SPECS: ParamSpec[] = [
  { key: "beta", label: "Speed of S′, β = v/c", min: -0.95, max: 0.95, step: 0.01 },
  {
    key: "particle",
    label: "Particle for the energy readouts",
    min: 0,
    max: 2,
    step: 1,
    options: PARTICLES.map((q, i) => ({ value: i, label: q.name })),
  },
];

const CT_MAX = 5;
const X_MAX = 5;

function mev(v: number) {
  return v >= 1000 ? `${sig(v / 1000, 4)} GeV` : v >= 1 ? `${sig(v, 4)} MeV` : `${sig(v * 1000, 4)} keV`;
}

export default function SpacetimeDiagramSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { beta: 0.6, particle: 0 });
  const b = p.beta;
  const ab = Math.abs(b);
  const g = lorentzGamma(b);
  const q = PARTICLES[Math.round(p.particle)] ?? PARTICLES[0];
  const mc2 = restEnergyMeV(q.m);
  const K = (g - 1) * mc2;
  const pc = g * ab * mc2;
  const kClassical = 0.5 * ab * ab * mc2;

  return (
    <SimFrame
      title="Spacetime diagram and relativity calculator"
      model="exact"
      height={400}
      assumptions={[
        "Special relativity in one space dimension: inertial frames, with S′ moving at constant velocity v = βc along x and the origins coinciding at t = t′ = 0.",
        "Axes use equal units (x in the same units as ct, for example light-seconds and seconds), so light travels at 45°.",
        "The grey hyperbolas are (ct)² − x² = 1, 2, 3, 4: each crosses the moving clock's world line where its proper time is 1, 2, 3, 4 units. The moving clock's dot advances at a fixed rate of S time.",
        "Particle readouts use K = (γ − 1)mc² and pc = γβmc² with CODATA 2022 masses; the classical ½mv² is shown for comparison.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Lorentz factor γ", value: sig(g, 5), accent: true },
        { label: "One tick of the moving clock lasts", value: `${sig(g, 4)} units of S time` },
        { label: "A 1 m rod moving at this speed", value: `${sig(1 / g, 4)} m long` },
        { label: `Kinetic energy of a ${q.name}`, value: `${mev(K)} (classical ½mv²: ${mev(kClassical)})` },
        { label: "Momentum pc · total energy E", value: `${mev(pc)} · ${mev(g * mc2)}` },
      ]}
      draw={(ctx, w, h, t) => {
        const padL = 34;
        const padB = 26;
        const padT = 14;
        const scale = Math.min((w - padL - 16) / (2 * X_MAX), (h - padB - padT) / CT_MAX);
        const ox = padL + (w - padL - 16) / 2;
        const oy = h - padB;
        const X = (x: number) => ox + x * scale;
        const Y = (ct: number) => oy - ct * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(X(-X_MAX), Y(CT_MAX), 2 * X_MAX * scale, CT_MAX * scale);
        ctx.clip();
        // S grid.
        ctx.strokeStyle = INK.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = -X_MAX; i <= X_MAX; i++) {
          ctx.moveTo(X(i), Y(0));
          ctx.lineTo(X(i), Y(CT_MAX));
        }
        for (let j = 0; j <= CT_MAX; j++) {
          ctx.moveTo(X(-X_MAX), Y(j));
          ctx.lineTo(X(X_MAX), Y(j));
        }
        ctx.stroke();
        // Calibration hyperbolas (ct)² − x² = τ².
        ctx.strokeStyle = INK.fg3;
        for (let tau = 1; tau <= 4; tau++) {
          ctx.beginPath();
          for (let k = 0; k <= 120; k++) {
            const x = -X_MAX + (2 * X_MAX * k) / 120;
            const ct = Math.sqrt(tau * tau + x * x);
            if (k === 0) ctx.moveTo(X(x), Y(ct));
            else ctx.lineTo(X(x), Y(ct));
          }
          ctx.stroke();
        }
        // Light lines.
        ctx.strokeStyle = INK.accent;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        ctx.lineTo(X(CT_MAX), Y(CT_MAX));
        ctx.moveTo(X(0), Y(0));
        ctx.lineTo(X(-CT_MAX), Y(CT_MAX));
        ctx.stroke();
        ctx.setLineDash([]);
        // S′ axes: ct′ along x = β ct, x′ along ct = β x.
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        ctx.lineTo(X(b * CT_MAX), Y(CT_MAX));
        ctx.moveTo(X(-X_MAX), Y(-b * X_MAX));
        ctx.lineTo(X(X_MAX), Y(b * X_MAX));
        ctx.stroke();
        // Moving clock's ticks and a line of simultaneity in S′ through τ = 2.
        for (let tau = 1; tau <= 4; tau++) {
          const ct = g * tau;
          if (ct > CT_MAX) break;
          ctx.fillStyle = INK.cool;
          ctx.beginPath();
          ctx.arc(X(b * ct), Y(ct), 3.5, 0, 2 * Math.PI);
          ctx.fill();
          label(ctx, `τ=${tau}`, X(b * ct) + (b >= 0 ? 7 : -7), Y(ct) + 3, INK.cool, b >= 0 ? "left" : "right");
        }
        if (2 * g <= CT_MAX) {
          const c0 = 2 * g;
          const x0 = b * c0;
          ctx.strokeStyle = INK.cool;
          ctx.globalAlpha = 0.6;
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(X(-X_MAX), Y(c0 + b * (-X_MAX - x0)));
          ctx.lineTo(X(X_MAX), Y(c0 + b * (X_MAX - x0)));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
        }
        // Animated clocks: S clock at x = 0 and the moving clock, at the same S time.
        const ctNow = (t * 0.6) % CT_MAX;
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(X(0), Y(ctNow), 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.arc(X(b * ctNow), Y(ctNow), 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
        // Labels.
        label(ctx, "ct", X(0) + 4, Y(CT_MAX) + 10, INK.fg2);
        label(ctx, "x", X(X_MAX) - 8, Y(0) - 4, INK.fg2);
        label(ctx, "ct′", X(b * (CT_MAX - 0.3)) + (b >= 0 ? -6 : 6), Y(CT_MAX - 0.3), INK.cool, b >= 0 ? "right" : "left");
        label(ctx, "x′", X(X_MAX) - 4, Y(b * X_MAX) - 6, INK.cool, "right");
        label(ctx, "light", X(Math.min(CT_MAX, X_MAX) - 0.4) - 4, Y(Math.min(CT_MAX, X_MAX) - 0.4), INK.accent, "right");
        for (let i = -X_MAX; i <= X_MAX; i++) label(ctx, String(i), X(i), oy + 14, INK.fg3, "center");
        for (let j = 1; j <= CT_MAX; j++) label(ctx, String(j), X(-X_MAX) - 6, Y(j) + 3, INK.fg3, "right");
        label(ctx, `S clock t = ${ctNow.toFixed(2)}   moving clock τ = ${(ctNow / g).toFixed(2)}`, X(-X_MAX) + 6, Y(CT_MAX) + 12, INK.fg2);
        label(ctx, "dashed: events simultaneous in S′ with τ = 2", X(-X_MAX) + 6, Y(CT_MAX) + 26, INK.fg3);
      }}
    />
  );
}
