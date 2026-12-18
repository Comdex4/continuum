"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { popeModel } from "./turbulence-models";
import { drawLogGrid, logAxes, strokePath, vmark } from "./turbulence-plot";

/**
 * How the cost of DNS, LES and RANS grows with Reynolds number: an explicit
 * order-of-magnitude model for a turbulent region of size 4L, plus the
 * published grid-count exponents for wall-bounded flows.
 */

const FRACS = [0.7, 0.8, 0.9, 0.95];
const SPECS: ParamSpec[] = [
  { key: "logRe", label: "Reynolds number Re_L = k²/(εν)", min: 2, max: 8, step: 0.1, format: (v) => `10^${v.toFixed(1)}` },
  { key: "frac", label: "LES resolves this share of k", min: 0, max: 3, step: 1, options: FRACS.map((f, i) => ({ value: i, label: `${f * 100}%` })) },
];

const BOX = 4; // domain side in units of L
const RUN = 50; // simulated time in units of k/ε
const STEPS_PER = 6 * Math.sqrt(2 / 3); // Δt = Δx/(6u′), u′ = (2k/3)^(1/2)
const RANS_COST = 40 ** 3 * 2000;

function dnsCost(ReL: number) {
  const LoE = ReL ** 0.75;
  const nx = BOX * LoE / 2;
  const steps = RUN * STEPS_PER * (LoE / 2);
  return { nx, N: nx ** 3, steps, cost: nx ** 3 * steps };
}

function lesCost(DeltaOverL: number, ReL: number) {
  const LoE = ReL ** 0.75;
  const d = Math.max(DeltaOverL, 2 / LoE); // LES cannot be finer than DNS
  const nx = BOX / d;
  const steps = (RUN * STEPS_PER) / d;
  return { nx, N: nx ** 3, steps, cost: nx ** 3 * steps, isDns: DeltaOverL <= 2 / LoE };
}

export default function TurbulenceCostSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { logRe: 4, frac: 1 });
  const phi = FRACS[Math.round(p.frac)] ?? 0.8;
  const ReL = 10 ** p.logRe;
  const model = useMemo(() => popeModel(10 ** p.logRe), [p.logRe]);
  const xc = model.xForEnergy(phi);
  const DeltaOverL = Math.PI / (xc * model.LoverEta);
  const dns = dnsCost(ReL);
  const les = lesCost(DeltaOverL, ReL);
  const dissRes = model.dissipationBelow(xc);
  // LES curve across Re for the chosen share (coarser model, once per share).
  const lesCurve = useMemo(() => {
    const out: [number, number][] = [];
    for (let lr = 2; lr <= 8.001; lr += 0.5) {
      const m = popeModel(10 ** lr, 240);
      const d = Math.PI / (m.xForEnergy(phi) * m.LoverEta);
      out.push([lr, Math.log10(lesCost(d, 10 ** lr).cost)]);
    }
    return out;
  }, [phi]);

  return (
    <SimFrame
      title="Cost of DNS, LES and RANS"
      model="illustrative"
      height={460}
      assumptions={[
        "Order-of-magnitude model, not a benchmark: the exponents are robust, the constants are choices. A turbulent region of side 4L (L = k^(3/2)/ε) is simulated for 50 large-eddy times k/ε, long enough for converged statistics.",
        "DNS: grid spacing Δx = 2η (κ_max η ≈ 1.5, as a spectral code needs), so N = (2 Re_L^(3/4))³ points. Time step Δt = Δx/(6u′) (a CFL limit with peak velocities about 3u′), so the step count grows like Re_L^(3/4) and the cost like Re_L³.",
        "LES: grid spacing equal to the filter width Δ = π/κ_c, where κ_c is the cut-off below which the chosen share of k lies in Pope's model spectrum at this Re. Same domain, run time and CFL rule. When Δ would be finer than 2η the LES is a DNS.",
        `RANS: steady mean-flow equations on a grid set by the geometry, taken as 40³ cells and 2000 iterations (${sig(RANS_COST, 2)} cell-updates), independent of Re.`,
        "Lower panel: published grid-point exponents for a flat-plate boundary layer (Choi & Moin, Phys. Fluids 24, 011702, 2012): DNS ∝ Re_x^(37/14), wall-resolved LES ∝ Re_x^(13/7), wall-modelled LES ∝ Re_x. Curves are normalised to 1 at Re_x = 10⁶, so only their growth is shown.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "L/η = Re_L^(3/4)", value: sig(model.LoverEta, 3) },
        { label: "DNS grid, steps", value: `${sig(dns.nx, 3)}³ = ${sig(dns.N, 2)}, ${sig(dns.steps, 2)}` },
        { label: "DNS cost (point-updates)", value: sig(dns.cost, 2), accent: true },
        { label: "LES filter Δ", value: `${sig(DeltaOverL, 3)} L = ${sig(DeltaOverL * model.LoverEta, 3)} η${les.isDns ? " (finer than 2η: a DNS)" : ""}` },
        { label: "LES grid, cost", value: `${sig(les.nx, 3)}³, ${sig(les.cost, 2)}` },
        { label: "LES resolves", value: `${sig(phi * 100, 2)} % of k, ${sig(dissRes * 100, 2)} % of ε` },
        { label: "DNS / LES / RANS cost", value: `${sig(dns.cost / RANS_COST, 2)} : ${sig(les.cost / RANS_COST, 2)} : 1` },
      ]}
      draw={(ctx, w, h) => {
        const topH = h * 0.58;
        const a = logAxes(w, topH, 2, 8, 4, 28, { l: 44, r: 16, t: 14, b: 28 });
        drawLogGrid(ctx, a, { xLabel: "Re_L (log)", yLabel: "point-updates (log)" });
        const dnsPts: [number, number][] = [];
        for (let i = 0; i <= 60; i++) {
          const lr = 2 + i / 10;
          dnsPts.push([lr, Math.log10(dnsCost(10 ** lr).cost)]);
        }
        strokePath(ctx, a, dnsPts, INK.bad, 2);
        strokePath(ctx, a, lesCurve, INK.accent, 2);
        strokePath(ctx, a, [[2, Math.log10(RANS_COST)], [8, Math.log10(RANS_COST)]], INK.good, 2);
        vmark(ctx, a, p.logRe, INK.fg2, undefined, 0, [2, 3]);
        const dot = (y: number, c: string) => {
          ctx.save();
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(a.X(p.logRe), a.Y(y), 3.5, 0, 2 * Math.PI);
          ctx.fill();
          ctx.restore();
        };
        dot(Math.log10(dns.cost), INK.bad);
        dot(Math.log10(les.cost), INK.accent);
        dot(Math.log10(RANS_COST), INK.good);
        label(ctx, "— DNS ∝ Re³", a.left + 6, a.top + 24, INK.bad);
        label(ctx, `— LES (${phi * 100}% of k resolved)`, a.left + 6, a.top + 36, INK.accent);
        label(ctx, "— RANS (assumed fixed grid)", a.left + 6, a.top + 48, INK.good);
        // Wall-bounded growth.
        const b = logAxes(w, h, 5, 9, -1, 11, { l: 44, r: 16, t: topH + 18, b: 28 });
        drawLogGrid(ctx, b, { xLabel: "Re_x (log)", yLabel: "grid points ÷ value at Re_x = 10⁶" });
        const line = (e: number): [number, number][] => [[5, e * (5 - 6)], [9, e * (9 - 6)]];
        strokePath(ctx, b, line(37 / 14), INK.bad, 1.8);
        strokePath(ctx, b, line(13 / 7), INK.accent, 1.8);
        strokePath(ctx, b, line(1), INK.cool, 1.8);
        strokePath(ctx, b, line(0), INK.good, 1.8, [5, 4]);
        label(ctx, "DNS ∝ Re^(37/14)", b.X(8.2), b.Y((37 / 14) * 2.2) - 6, INK.bad, "right");
        label(ctx, "wall-resolved LES ∝ Re^(13/7)", b.X(8.95), b.Y((13 / 7) * 2.95) + 14, INK.accent, "right");
        label(ctx, "wall-modelled LES ∝ Re", b.X(8.95), b.Y(2.95) + 14, INK.cool, "right");
        label(ctx, "RANS + wall functions: roughly flat", b.X(8.95), b.Y(0) + 14, INK.good, "right");
      }}
    />
  );
}
