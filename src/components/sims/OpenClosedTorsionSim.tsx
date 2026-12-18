"use client";

import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Thin-walled torsion. Closed cells: Bredt–Batho, q = T/2A, dθ/dz = (T/4A²G)∮ds/t; two cells share the torque so
 * that both twist at the same rate. Open sections (the same walls with one slit): Saint-Venant thin strips,
 * J = Σst³/3, τ = Tt/J. Linear elastic, cross-sections keep their shape, warping free.
 */

const MATERIALS = [
  { name: "Aluminium 2024-T3", G: 28, tauY: 200 },
  { name: "Titanium Ti-6Al-4V", G: 44, tauY: 510 },
  { name: "Structural steel", G: 80, tauY: 145 },
];

const SPECS: ParamSpec[] = [
  { key: "shape", label: "Section", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Thin circular tube" }, { value: 1, label: "Rectangular box" }, { value: 2, label: "Two-cell box" }] },
  { key: "size", label: "Radius (tube) or width (box)", min: 10, max: 800, step: 5, unit: "mm", format: (v) => `${v} mm` },
  { key: "h", label: "Box depth h", min: 40, max: 300, step: 5, unit: "mm", format: (v) => `${v} mm` },
  { key: "t", label: "Wall / skin thickness t", min: 0.5, max: 6, step: 0.1, unit: "mm", format: (v) => `${v.toFixed(1)} mm` },
  { key: "tw", label: "Spar web thickness (boxes)", min: 0.5, max: 8, step: 0.1, unit: "mm", format: (v) => `${v.toFixed(1)} mm` },
  { key: "T", label: "Torque T", min: 1, max: 50000, step: 1, unit: "N·m", format: (v) => `${v} N·m` },
  { key: "split", label: "Middle web position (two-cell)", min: 0.15, max: 0.85, step: 0.01, format: (v) => `${Math.round(v * 100)}% of width` },
  { key: "mat", label: "Material", min: 0, max: 2, step: 1, options: MATERIALS.map((m, i) => ({ value: i, label: `${m.name}, G = ${m.G} GPa` })) },
];

/** Closed and open (slit) torsion of the chosen section; lengths in mm, T in N·mm, G in MPa. */
export function torsionCompare(shape: number, size: number, h: number, t: number, tw: number, T: number, split: number) {
  if (shape === 0) {
    const R = size;
    const A = Math.PI * R * R;
    const oint = (2 * Math.PI * R) / t;
    return { A, oint, Jc: (4 * A * A) / oint, tauC: T / (2 * A * t), Jo: (2 * Math.PI * R * t ** 3) / 3, tmax: t, q1: T / (2 * A), q2: 0 };
  }
  const tmax = Math.max(t, tw);
  if (shape === 1) {
    const A = size * h;
    const oint = (2 * size) / t + (2 * h) / tw;
    const q = T / (2 * A);
    return { A, oint, Jc: (4 * A * A) / oint, tauC: q / Math.min(t, tw), Jo: (2 * size * t ** 3 + 2 * h * tw ** 3) / 3, tmax, q1: q, q2: 0 };
  }
  const w1 = split * size;
  const w2 = size - w1;
  const A1 = w1 * h;
  const A2 = w2 * h;
  const d12 = h / tw;
  const d1 = (2 * w1) / t + 2 * d12;
  const d2 = (2 * w2) / t + 2 * d12;
  const r = (d1 / A1 + d12 / A2) / (d2 / A2 + d12 / A1);
  const q1 = T / (2 * (A1 + r * A2));
  const q2 = r * q1;
  const thetaG = (q1 * d1 - q2 * d12) / (2 * A1);
  const tauC = Math.max(q1 / Math.min(t, tw), q2 / Math.min(t, tw), Math.abs(q1 - q2) / tw);
  return { A: A1 + A2, oint: NaN, Jc: T / thetaG, tauC, Jo: (2 * size * t ** 3 + 3 * h * tw ** 3) / 3, tmax, q1, q2, w1, w2 };
}

export default function OpenClosedTorsionSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { shape: 0, size: 50, h: 150, t: 1, tw: 2, T: 20, split: 0.4, mat: 0 });
  const shape = Math.round(p.shape);
  const m = MATERIALS[p.mat] ?? MATERIALS[0];
  const G = m.G * 1000;
  const T = p.T * 1000;
  const r = torsionCompare(shape, p.size, p.h, p.t, p.tw, T, p.split);
  const toDegPerM = (rad: number) => (rad * 1000 * 180) / Math.PI;
  const rateC = T / (G * r.Jc);
  const rateO = T / (G * r.Jo);
  const tauO = (T * r.tmax) / r.Jo;
  const ratio = r.Jc / r.Jo;
  const cellShare = shape === 2 ? (2 * (r.w1 ?? 0) * p.h * r.q1) / T : 1;
  const singleJ = shape === 2 ? (4 * (p.size * p.h) ** 2) / ((2 * p.size) / p.t + (2 * p.h) / p.tw) : r.Jc;

  return (
    <SimFrame
      title="Torsion: closed cells against open sections"
      model="exact"
      height={400}
      assumptions={[
        "Thin walls (t much less than the section size), linear elastic and isotropic; the cross-section keeps its shape (ribs or frames) and is free to warp.",
        "Closed cells: Bredt–Batho, q = T/2A with A the area inside the wall centreline, dθ/dz = (T/4A²G)∮ds/t.",
        "Two cells: circulating flows q₁, q₂ with q₁ − q₂ in the middle web, found from T = 2A₁q₁ + 2A₂q₂ and equal twist rates.",
        "Open section: the same walls with a slit, as Saint-Venant thin strips: J = Σst³/3, τ = Tt/J. Twist beyond a few degrees per metre or stress beyond yield means the small-strain elastic model no longer applies.",
        "Shear moduli are typical values; shear yield strengths are typical (about 0.58 × tensile yield), for comparison only.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        ...(shape === 2
          ? [
              { label: "Cell shear flows q₁ (front), q₂ (rear)", value: `${sig(r.q1, 4)}, ${sig(r.q2, 4)} N/mm` },
              { label: "Middle web flow q₁ − q₂", value: `${sig(r.q1 - r.q2, 3)} N/mm` },
              { label: "Torque carried by the front cell", value: `${sig(100 * cellShare, 3)}% (its share of the enclosed area: ${sig(100 * p.split, 3)}%)` },
              { label: "J two-cell vs ignoring the middle web", value: `${sig(r.Jc, 4)} vs ${sig(singleJ, 4)} mm⁴` },
            ]
          : [{ label: "Closed: shear flow q = T/2A", value: `${sig(r.q1, 4)} N/mm (A = ${sig(r.A, 4)} mm²)` }]),
        { label: "Closed: largest τ, twist rate", value: `${sig(r.tauC, 4)} MPa, ${sig(toDegPerM(rateC), 4)} °/m${r.tauC > m.tauY ? " (beyond shear yield!)" : ""}`, accent: true },
        { label: "Open (slit): largest τ, twist rate", value: `${sig(tauO, 4)} MPa${tauO > m.tauY ? " (beyond yield!)" : ""}, ${sig(toDegPerM(rateO), 4)} °/m` },
        { label: "Torsion constants J closed / J open", value: `${sig(r.Jc, 4)} / ${sig(r.Jo, 4)} mm⁴ = ${sig(ratio, 4)}${shape === 0 ? ` (3R²/t² = ${sig(3 * (p.size / p.t) ** 2, 4)})` : ""}` },
      ]}
      draw={(ctx, w, hh, time) => {
        const phase = (time * 0.6) % 1;
        const drawFlowArrowsAlong = (pts: [number, number][], color: string, n: number) => {
          // Small arrows spaced along a polyline, animated in the direction of the flow.
          const segs = pts.slice(1).map((q, i) => ({ a: pts[i], b: q, L: Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]) }));
          const total = segs.reduce((s, g) => s + g.L, 0);
          for (let k = 0; k < n; k++) {
            let d = ((k + phase) / n) * total;
            for (const g of segs) {
              if (d <= g.L) {
                const f = d / g.L;
                const x = g.a[0] + (g.b[0] - g.a[0]) * f;
                const y = g.a[1] + (g.b[1] - g.a[1]) * f;
                const ux = (g.b[0] - g.a[0]) / g.L;
                const uy = (g.b[1] - g.a[1]) / g.L;
                arrow(ctx, x - ux * 6, y - uy * 6, x + ux * 6, y + uy * 6, color, 5);
                break;
              }
              d -= g.L;
            }
          }
        };
        const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];

        if (shape === 2) {
          const W = w * 0.8;
          const H = Math.min(hh * 0.55, (W * p.h) / p.size);
          const x0 = (w - W) / 2;
          const y0 = (hh - H) / 2 - 10;
          const xm = x0 + W * p.split;
          ctx.strokeStyle = INK.fg;
          ctx.lineWidth = 2;
          ctx.strokeRect(x0, y0, W, H);
          ctx.beginPath();
          ctx.moveTo(xm, y0);
          ctx.lineTo(xm, y0 + H);
          ctx.stroke();
          ctx.lineWidth = 1;
          const qm = Math.max(r.q1, r.q2, 1e-12);
          drawFlowArrowsAlong(rect(x0 + 8, y0 + 8, xm - 8, y0 + H - 8), INK.cool, Math.max(3, Math.round(10 * (r.q1 / qm))));
          drawFlowArrowsAlong(rect(xm + 8, y0 + 8, x0 + W - 8, y0 + H - 8), INK.accent, Math.max(3, Math.round(14 * (r.q2 / qm))));
          label(ctx, `q₁ = ${sig(r.q1, 3)} N/mm`, x0 + 6, y0 - 8, INK.cool);
          label(ctx, `q₂ = ${sig(r.q2, 3)} N/mm`, x0 + W - 6, y0 - 8, INK.accent, "right");
          label(ctx, `middle web: q₁ − q₂ = ${sig(r.q1 - r.q2, 3)} N/mm`, xm, y0 + H + 18, INK.fg2, "center");
          // Torque share bar.
          const by = hh - 22;
          ctx.fillStyle = "rgba(157,182,212,.5)";
          ctx.fillRect(x0, by, W * cellShare, 8);
          ctx.fillStyle = "rgba(232,180,126,.5)";
          ctx.fillRect(x0 + W * cellShare, by, W * (1 - cellShare), 8);
          label(ctx, `torque share: front ${sig(100 * cellShare, 3)}%, rear ${sig(100 * (1 - cellShare), 3)}%`, x0, by - 4, INK.fg3);
          return;
        }

        // ── Left: closed section with circulating flow. Right: the same walls slit open.
        const cy = hh * 0.45;
        const cxs = [w * 0.25, w * 0.72];
        const half = Math.min(w * 0.18, hh * 0.3);
        for (const [i, cx] of cxs.entries()) {
          const open = i === 1;
          ctx.strokeStyle = INK.fg;
          ctx.lineWidth = 2;
          if (shape === 0) {
            const gap = open ? 0.12 : 0;
            ctx.beginPath();
            ctx.arc(cx, cy, half, gap, Math.PI * 2 - gap);
            ctx.stroke();
            ctx.lineWidth = 1;
            if (!open) {
              const pts: [number, number][] = Array.from({ length: 49 }, (_, k) => [cx + (half - 9) * Math.cos(-(k / 48) * Math.PI * 2), cy + (half - 9) * Math.sin(-(k / 48) * Math.PI * 2)]);
              drawFlowArrowsAlong(pts, INK.cool, 12);
            } else {
              // Opposite flows near the outer and inner faces, turning at the slit.
              const outer: [number, number][] = Array.from({ length: 41 }, (_, k) => {
                const a = gap + 0.05 + (k / 40) * (Math.PI * 2 - 2 * gap - 0.1);
                return [cx + (half + 7) * Math.cos(a), cy + (half + 7) * Math.sin(a)];
              });
              const inner: [number, number][] = outer.map(([x, y]): [number, number] => [cx + ((x - cx) * (half - 7)) / (half + 7), cy + ((y - cy) * (half - 7)) / (half + 7)]).reverse();
              drawFlowArrowsAlong(outer, INK.bad, 10);
              drawFlowArrowsAlong(inner, INK.bad, 10);
            }
          } else {
            const bw = 2 * half;
            const bh = Math.max(16, (bw * p.h) / p.size);
            const top = cy - Math.min(bh, 2 * half) / 2;
            const H = Math.min(bh, 2 * half);
            if (!open) {
              ctx.strokeRect(cx - half, top, bw, H);
              ctx.lineWidth = 1;
              drawFlowArrowsAlong(rect(cx - half + 7, top + 7, cx + half - 7, top + H - 7), INK.cool, 12);
            } else {
              ctx.beginPath();
              ctx.moveTo(cx - 6, top);
              ctx.lineTo(cx - half, top);
              ctx.lineTo(cx - half, top + H);
              ctx.lineTo(cx + half, top + H);
              ctx.lineTo(cx + half, top);
              ctx.lineTo(cx + 6, top);
              ctx.stroke();
              ctx.lineWidth = 1;
              drawFlowArrowsAlong([[cx - 10, top - 6], [cx - half - 6, top - 6], [cx - half - 6, top + H + 6], [cx + half + 6, top + H + 6], [cx + half + 6, top - 6], [cx + 10, top - 6]], INK.bad, 10);
              drawFlowArrowsAlong([[cx + 10, top + 6], [cx + half - 6, top + 6], [cx + half - 6, top + H - 6], [cx - half + 6, top + H - 6], [cx - half + 6, top + 6], [cx - 10, top + 6]], INK.bad, 10);
            }
          }
          label(ctx, open ? "slit: stress circulates within each wall" : "closed: q circulates round the cell", cx, cy + half + 30, open ? INK.bad : INK.cool, "center");
          label(ctx, open ? `τ = ${sig(tauO, 3)} MPa` : `τ = ${sig(r.tauC, 3)} MPa`, cx, cy + half + 44, INK.fg2, "center");
        }
        // Twist-rate comparison on a log scale.
        const bx = 20;
        const bwid = w - 40;
        const by = hh - 18;
        const lo = Math.log10(Math.max(toDegPerM(rateC), 1e-6)) - 0.5;
        const hi = Math.log10(Math.max(toDegPerM(rateO), 1e-6)) + 0.5;
        const pos = (v: number) => bx + ((Math.log10(Math.max(v, 1e-6)) - lo) / Math.max(hi - lo, 1e-9)) * bwid;
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bwid, by);
        ctx.stroke();
        for (const [v, c, s] of [[toDegPerM(rateC), INK.cool, "closed"], [toDegPerM(rateO), INK.bad, "open"]] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(pos(v), by, 4, 0, Math.PI * 2);
          ctx.fill();
          label(ctx, `${s} ${sig(v, 3)} °/m`, pos(v), by - 8, c, s === "open" ? "right" : "left");
        }
        label(ctx, "twist rate (log scale)", w / 2, by + 13, INK.fg3, "center");
      }}
    />
  );
}
