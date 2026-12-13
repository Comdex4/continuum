"use client";

import { SimFrame, useParams, label, arrow, INK, sig, ramp, type SimProps, type ParamSpec } from "./SimFrame";

const G = 9.81;
const PATM = 101.325; // kPa
const DEPTH = 1.0; // liquid depth, m

const SPECS: ParamSpec[] = [
  { key: "shape", label: "Container", min: 0, max: 2, step: 1, options: [{ value: 0, label: "Straight" }, { value: 1, label: "Funnel" }, { value: 2, label: "Bottle" }] },
  {
    key: "rho",
    label: "Liquid",
    min: 800,
    max: 13600,
    step: 1,
    options: [
      { value: 800, label: "Oil 800" },
      { value: 1000, label: "Water 1000" },
      { value: 1260, label: "Glycerin 1260" },
      { value: 13600, label: "Mercury 13600" },
    ],
  },
  { key: "depth", label: "Probe depth", min: 0, max: DEPTH, step: 0.01, format: (v) => `${v.toFixed(2)} m` },
];

/** Half-width of the container (fraction of max) as a function of height above the bottom (0..1). */
function halfWidth(shape: number, z: number): number {
  if (shape === 1) return 0.3 + 0.7 * z; // funnel: wide at the top
  if (shape === 2) return z < 0.55 ? 1 : z < 0.7 ? 1 - ((z - 0.55) / 0.15) * 0.78 : 0.22; // bottle
  return 0.55;
}

export default function TankSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { shape: 0, rho: 1000, depth: 0.5 });
  const gauge = (p.rho * G * p.depth) / 1000; // kPa
  const bottom = (p.rho * G * DEPTH) / 1000;

  const geom = (w: number, h: number) => {
    const tankH = h - 60;
    const maxHalf = Math.min(160, (w - 220) / 2);
    const cx = 30 + maxHalf + 10;
    const by = h - 30;
    return { tankH, maxHalf, cx, by, top: by - tankH };
  };

  return (
    <SimFrame
      title="Hydrostatic pressure"
      model="exact"
      height={360}
      assumptions={[
        "Fluid at rest, incompressible, constant density.",
        "Uniform gravity, g = 9.81 m/s².",
        "Open to the atmosphere at the free surface (p = 101.325 kPa).",
        "Pressure acts normal to every surface, with magnitude depending only on depth.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Gauge pressure at probe", value: `${sig(gauge, 3)} kPa`, accent: true },
        { label: "Absolute pressure", value: `${sig(gauge + PATM, 4)} kPa` },
        { label: "Bottom (any shape)", value: `${sig(bottom, 3)} kPa` },
        { label: "Head", value: `${sig(gauge * 1000 / (1000 * G), 3)} m of water` },
      ]}
      onPointer={(_x, py, w, h, kind) => {
        if (kind === "up") return;
        const g = geom(w, h);
        const z = (py - g.top) / g.tankH;
        set("depth", +Math.max(0, Math.min(1, z)).toFixed(2) * DEPTH);
      }}
      draw={(ctx, w, h, t) => {
        const g = geom(w, h);
        const N = 80;
        // Liquid, coloured by pressure (darker = shallower)
        for (let i = 0; i < N; i++) {
          const z0 = 1 - i / N;
          const hw = halfWidth(p.shape, z0) * g.maxHalf;
          const y = g.top + (i / N) * g.tankH;
          ctx.fillStyle = ramp((i / N) * (0.25 + 0.75 * Math.min(1, p.rho / 13600) ** 0.3), 0.85);
          ctx.fillRect(g.cx - hw, y, hw * 2, g.tankH / N + 0.6);
        }
        // Walls
        ctx.strokeStyle = INK.fg2;
        ctx.lineWidth = 1.2;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= N; i++) {
            const z = i / N;
            const x = g.cx + side * halfWidth(p.shape, z) * g.maxHalf;
            const y = g.by - z * g.tankH;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(g.cx - halfWidth(p.shape, 0) * g.maxHalf, g.by);
        ctx.lineTo(g.cx + halfWidth(p.shape, 0) * g.maxHalf, g.by);
        ctx.stroke();
        // Surface shimmer
        ctx.strokeStyle = "rgba(255,255,255,.5)";
        ctx.beginPath();
        const sw = halfWidth(p.shape, 1) * g.maxHalf;
        for (let x = -sw; x <= sw; x += 4) {
          const y = g.top + Math.sin(x * 0.08 + t * 2) * 0.8;
          if (x === -sw) ctx.moveTo(g.cx + x, y);
          else ctx.lineTo(g.cx + x, y);
        }
        ctx.stroke();
        // Pressure arrows normal to the walls
        for (let k = 1; k <= 6; k++) {
          const z = 1 - k / 7;
          const depthFrac = k / 7;
          const len = 4 + depthFrac * 22;
          for (const side of [-1, 1]) {
            const z1 = Math.min(1, z + 0.01);
            const x0 = g.cx + side * halfWidth(p.shape, z) * g.maxHalf;
            const x1 = g.cx + side * halfWidth(p.shape, z1) * g.maxHalf;
            const y0 = g.by - z * g.tankH;
            const y1 = g.by - z1 * g.tankH;
            const tx = x1 - x0;
            const ty = y1 - y0;
            const L = Math.hypot(tx, ty) || 1;
            let nx = -ty / L;
            let ny = tx / L;
            if (nx * side < 0) {
              nx = -nx;
              ny = -ny;
            }
            // Fluid pushes on the wall: arrows point from the liquid into the wall, normal to it.
            arrow(ctx, x0 - nx * (len + 2), y0 - ny * (len + 2), x0 - nx * 2, y0 - ny * 2, "rgba(232,180,126,.6)", 4);
          }
        }
        // Probe
        const py = g.top + (p.depth / DEPTH) * g.tankH;
        ctx.strokeStyle = INK.fg;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(g.cx, g.top - 16);
        ctx.lineTo(g.cx, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(g.cx, py, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#000";
        ctx.fill();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        label(ctx, `h = ${p.depth.toFixed(2)} m`, g.cx + 10, py + 4, INK.fg);
        label(ctx, "drag to move the probe", g.cx - g.maxHalf, g.top - 22);

        // p–h plot
        const px0 = g.cx + g.maxHalf + 40;
        const pw = w - px0 - 20;
        if (pw > 80) {
          const pmax = (13600 * G * DEPTH) / 1000;
          const scaleMax = Math.max(bottom * 1.2, 12);
          const X = (kpa: number) => px0 + (kpa / Math.min(pmax, scaleMax)) * pw;
          const Y = (d: number) => g.top + (d / DEPTH) * g.tankH;
          ctx.strokeStyle = INK.line2;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px0, g.top);
          ctx.lineTo(px0, g.by);
          ctx.lineTo(px0 + pw, g.by);
          ctx.stroke();
          ctx.strokeStyle = INK.accent;
          ctx.beginPath();
          ctx.moveTo(X(0), Y(0));
          ctx.lineTo(X(bottom), Y(DEPTH));
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(X(gauge), Y(p.depth), 3, 0, Math.PI * 2);
          ctx.fillStyle = INK.fg;
          ctx.fill();
          label(ctx, "gauge p (kPa) →", px0 + pw, g.by + 16, INK.fg3, "right");
          label(ctx, "depth ↓", px0 + 4, g.top + 10);
          label(ctx, sig(bottom, 3), X(bottom) + 4, Y(DEPTH) - 4, INK.fg2);
        }
      }}
    />
  );
}
