"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Staging and Δv. n identical stages (same exhaust velocity c = I_sp·g₀ and
 * structural coefficient ε = m_s/(m_s + m_p)) share the required Δv equally,
 * which is the optimum for identical stages. From the Tsiolkovsky equation,
 * each stage's payload fraction is (e^(−Δv/nc) − ε)/(1 − ε), and the
 * overall payload fraction is its n-th power.
 */

const G0 = 9.80665;

const SPECS: ParamSpec[] = [
  { key: "stages", label: "Number of stages n", min: 1, max: 5, step: 1, options: [1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) })) },
  { key: "isp", label: "Specific impulse I_sp", min: 200, max: 470, step: 1, format: (v) => `${v.toFixed(0)} s` },
  { key: "eps", label: "Structural coefficient ε = m_s/(m_s + m_p)", min: 0.04, max: 0.2, step: 0.005, format: (v) => v.toFixed(3) },
  { key: "dv", label: "Required Δv (including losses)", min: 1, max: 13, step: 0.1, format: (v) => `${v.toFixed(1)} km/s` },
];

/** Payload fraction m_pl/m₀ for n identical stages, or NaN if impossible. */
export function payloadFraction(n: number, dvKm: number, cKm: number, eps: number) {
  const ps = (Math.exp(-dvKm / (n * cKm)) - eps) / (1 - eps);
  return ps > 0 ? Math.pow(ps, n) : NaN;
}

const STAGE_INK = ["#e8b47e", "#d9a066", "#c98d52", "#b97a40", "#a8692f"];

export default function RocketStagingSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { stages: 2, isp: 340, eps: 0.08, dv: 9.4 });
  const n = Math.round(p.stages);
  const c = (p.isp * G0) / 1000; // km/s
  const limit = c * Math.log(1 / p.eps);
  const pay = payloadFraction(n, p.dv, c, p.eps);
  const ok = Number.isFinite(pay);
  const R = Math.exp(p.dv / (n * c)); // mass ratio per stage
  const ps = ok ? Math.pow(pay, 1 / n) : NaN;

  // Mass breakdown, bottom stage first, as fractions of lift-off mass.
  const segs: { kind: "prop" | "struct" | "pay"; stage: number; frac: number }[] = [];
  if (ok) {
    const above: number[] = [];
    let m = pay;
    for (let i = n; i >= 1; i--) {
      above[i] = m;
      m = m / ps;
    }
    for (let i = 1; i <= n; i++) {
      const stageMass = above[i] / ps - above[i];
      segs.push({ kind: "prop", stage: i, frac: stageMass * (1 - p.eps) });
      segs.push({ kind: "struct", stage: i, frac: stageMass * p.eps });
    }
    segs.push({ kind: "pay", stage: 0, frac: pay });
  }

  return (
    <SimFrame
      title="Staging and Δv"
      model="exact"
      height={360}
      assumptions={[
        "Tsiolkovsky's equation for each stage: Δv = c ln(m₀/m_f), with c = I_sp·g₀ the same for every stage.",
        "Identical stages with the same structural coefficient ε, sharing the Δv equally (the optimum for identical stages). Structure is taken as a fixed fraction of each stage's propellant-plus-structure mass.",
        "Gravity, drag and steering losses are not modelled: include them in the required Δv (about 9.3–9.5 km/s in total for low Earth orbit).",
        "Real launchers use different engines and propellants in each stage and split the Δv unequally; this calculator shows the trend, not a design.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Exhaust velocity c = I_sp·g₀", value: `${sig(c, 3)} km/s` },
        { label: "Single-stage limit c ln(1/ε)", value: `${sig(limit, 3)} km/s` },
        { label: "Δv and mass ratio per stage", value: `${sig(p.dv / n, 3)} km/s, m₀/m_f = ${sig(R, 3)}` },
        { label: "Payload fraction m_pl/m₀", value: ok ? `${sig(100 * pay, 3)}%` : "none: impossible", accent: true },
        { label: "Lift-off mass per tonne of payload", value: ok ? `${sig(1 / pay, 3)} t` : "—" },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.42);
        // --- Mass breakdown bar ---
        const top = 26;
        const bottom = h - 34;
        const barX = 40;
        const barW = Math.min(70, split * 0.3);
        label(ctx, "Lift-off mass", barX - 10, 14, INK.fg2);
        if (!ok) {
          ctx.strokeStyle = INK.bad;
          ctx.strokeRect(barX, top, barW, bottom - top);
          label(ctx, "No payload reaches", barX + barW + 12, (top + bottom) / 2 - 8, INK.bad);
          label(ctx, `${sig(p.dv, 3)} km/s: each stage`, barX + barW + 12, (top + bottom) / 2 + 6, INK.bad);
          label(ctx, `would need ${sig(p.dv / n, 3)} > ${sig(limit, 3)}`, barX + barW + 12, (top + bottom) / 2 + 20, INK.bad);
        } else {
          let y = bottom;
          const H = bottom - top;
          for (const s of segs) {
            const hh = Math.max(s.frac * H, s.kind === "pay" ? 2 : 0);
            ctx.fillStyle = s.kind === "pay" ? INK.good : s.kind === "struct" ? "rgba(242,241,238,.45)" : STAGE_INK[(s.stage - 1) % STAGE_INK.length];
            ctx.fillRect(barX, y - hh, barW, hh);
            y -= hh;
          }
          // stage labels
          y = bottom;
          for (let i = 1; i <= n; i++) {
            const prop = segs.find((s) => s.kind === "prop" && s.stage === i)!.frac;
            const str = segs.find((s) => s.kind === "struct" && s.stage === i)!.frac;
            const hh = (prop + str) * H;
            if (hh > 14) label(ctx, `stage ${i}: ${sig(100 * prop, 3)}% prop, ${sig(100 * str, 2)}% struct`, barX + barW + 10, y - hh / 2 + 3, INK.fg2);
            y -= hh;
          }
          label(ctx, `payload ${sig(100 * pay, 3)}%`, barX + barW + 10, Math.max(top + 10, y - 2), INK.good);
        }
        label(ctx, "■ propellant  ■ structure  ■ payload", barX - 10, h - 12, INK.fg3);

        // --- Payload fraction against number of stages ---
        ctx.save();
        ctx.translate(split, 0);
        const fr = [1, 2, 3, 4, 5, 6].map((k) => payloadFraction(k, p.dv, c, p.eps));
        const ymax = Math.max(0.02, ...fr.filter(Number.isFinite).map((v) => v * 100)) * 1.2;
        const A = axes(w - split, h, 0.4, 6.6, 0, ymax, { l: 44, r: 14, t: 18, b: 30 });
        drawGrid(ctx, A, { xLabel: "stages n", yLabel: "payload %" });
        fr.forEach((v, i) => {
          const k = i + 1;
          const x = A.X(k);
          if (!Number.isFinite(v)) {
            label(ctx, "✕", x, A.Y(0) - 6, INK.bad, "center");
            return;
          }
          ctx.fillStyle = k === n ? INK.accent : INK.cool;
          const y0 = A.Y(0);
          const y1 = A.Y(v * 100);
          ctx.fillRect(x - 9, y1, 18, y0 - y1);
          label(ctx, `${sig(v * 100, 2)}`, x, y1 - 5, k === n ? INK.accent : INK.fg2, "center");
        });
        label(ctx, `✕ = impossible: Δv/n > c ln(1/ε) = ${sig(limit, 3)} km/s`, A.left + 6, A.top + 10, INK.fg3);
        ctx.restore();
      }}
    />
  );
}
