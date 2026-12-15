"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * A source of EMF ℰ with internal resistance r driving a load R:
 * I = ℰ/(r + R), P_load = I²R, efficiency R/(r + R). Maximum power at R = r.
 */

const SPECS: ParamSpec[] = [
  { key: "emf", label: "EMF ℰ (V)", min: 1, max: 24, step: 0.5 },
  { key: "r", label: "Internal resistance r (Ω)", min: 0.1, max: 5, step: 0.1 },
  { key: "R", label: "Load resistance R (Ω)", min: 0.1, max: 20, step: 0.1 },
];

export default function CircuitSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { emf: 12, r: 1, R: 4 });
  const I = p.emf / (p.r + p.R);
  const Vt = I * p.R;
  const P = I * I * p.R;
  const Pmax = (p.emf * p.emf) / (4 * p.r);

  return (
    <SimFrame
      title="Source, internal resistance and load"
      model="exact"
      height={340}
      assumptions={[
        "Ideal EMF in series with a constant internal resistance; ohmic load; connecting wires have no resistance.",
        "Efficiency is the fraction of the source's power that reaches the load.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Current I = ℰ/(r + R)", value: `${sig(I, 3)} A`, accent: true },
        { label: "Terminal voltage", value: `${sig(Vt, 3)} V` },
        { label: "Power to load", value: `${sig(P, 3)} W (max ${sig(Pmax, 3)} W at R = r)` },
        { label: "Efficiency R/(r + R)", value: `${sig((p.R / (p.r + p.R)) * 100, 3)} %` },
      ]}
      draw={(ctx, w, h) => {
        // Schematic on the left.
        const sw = Math.min(220, w * 0.36);
        const x0 = 30;
        const x1 = sw - 10;
        const y0 = 50;
        const y1 = h - 60;
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
        ctx.fillStyle = "#000";
        // Battery on the left edge.
        const by = (y0 + y1) / 2;
        ctx.fillRect(x0 - 6, by - 16, 12, 32);
        ctx.strokeStyle = INK.fg;
        ctx.beginPath();
        ctx.moveTo(x0 - 12, by - 8);
        ctx.lineTo(x0 + 12, by - 8);
        ctx.moveTo(x0 - 6, by + 2);
        ctx.lineTo(x0 + 6, by + 2);
        ctx.stroke();
        label(ctx, `ℰ = ${sig(p.emf, 3)} V`, x0 + 16, by - 4, INK.fg2);
        // Internal resistor on top, load on the right.
        const zig = (ax: number, ay: number, bx: number, by2: number, col: string) => {
          ctx.strokeStyle = col;
          ctx.fillStyle = "#000";
          const n = 6;
          const horiz = ay === by2;
          if (horiz) ctx.fillRect(ax, ay - 8, bx - ax, 16);
          else ctx.fillRect(ax - 8, ay, 16, by2 - ay);
          ctx.beginPath();
          for (let i = 0; i <= n; i++) {
            const t = i / n;
            const off = i === 0 || i === n ? 0 : i % 2 ? 6 : -6;
            const px = horiz ? ax + (bx - ax) * t : ax + off;
            const py = horiz ? ay + off : ay + (by2 - ay) * t;
            if (i) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
          }
          ctx.stroke();
        };
        const mx = (x0 + x1) / 2;
        zig(mx - 22, y0, mx + 22, y0, INK.fg3);
        label(ctx, `r = ${sig(p.r, 2)} Ω`, mx, y0 - 14, INK.fg3, "center");
        zig(x1, by - 26, x1, by + 26, INK.accent);
        label(ctx, `R = ${sig(p.R, 3)} Ω`, x1 - 12, by + 44, INK.accent, "right");
        label(ctx, `I = ${sig(I, 3)} A →`, mx, y1 + 18, INK.fg2, "center");
        ctx.lineWidth = 1;
        // Power curve on the right.
        const left = sw + 20;
        const ax = axes(w - left, h, 0, 20, 0, Pmax * 1.15, { l: 44, r: 14, t: 16, b: 30 });
        ctx.save();
        ctx.translate(left, 0);
        drawGrid(ctx, ax, { xLabel: "R (Ω)", yLabel: "P_load (W)" });
        plotFn(ctx, ax, (R) => (p.emf / (p.r + R)) ** 2 * R, INK.accent, 1.6);
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.beginPath();
        ctx.moveTo(ax.X(p.r), ax.Y(0));
        ctx.lineTo(ax.X(p.r), ax.Y(Pmax));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, "R = r", ax.X(p.r) + 4, ax.Y(Pmax) - 6, INK.fg3);
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(ax.X(p.R), ax.Y(P), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }}
    />
  );
}
