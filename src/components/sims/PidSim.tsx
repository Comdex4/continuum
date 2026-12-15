"use client";

import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * A PID controller closing the loop around one of three plants. The plant
 * and controller are integrated together with small explicit steps; the
 * derivative acts on the measurement (no kick when the setpoint jumps).
 */

const SPECS: ParamSpec[] = [
  {
    key: "plant",
    label: "Plant",
    min: 0,
    max: 2,
    step: 1,
    options: [
      { value: 0, label: "First order, τ = 2 s" },
      { value: 1, label: "Lightly damped, ζ = 0.2" },
      { value: 2, label: "First order + 0.5 s delay" },
    ],
  },
  { key: "kp", label: "Proportional gain Kp", min: 0, max: 20, step: 0.1 },
  { key: "ki", label: "Integral gain Ki (1/s)", min: 0, max: 5, step: 0.05 },
  { key: "kd", label: "Derivative gain Kd (s)", min: 0, max: 3, step: 0.05 },
  {
    key: "dist",
    label: "Load disturbance at t = 12 s",
    min: 0,
    max: 1,
    step: 1,
    options: [
      { value: 0, label: "Off" },
      { value: 1, label: "On" },
    ],
  },
];

export const PID_T_END = 24;

export function simulatePid(plant: number, kp: number, ki: number, kd: number, dist: boolean, dt = 0.002) {
  const n = Math.round(PID_T_END / dt);
  const out: { t: number; r: number; y: number; u: number }[] = [];
  const delaySteps = plant === 2 ? Math.round(0.5 / dt) : 0;
  const ubuf: number[] = new Array(delaySteps + 1).fill(0);
  let y = 0;
  let yd = 0; // dy/dt for the second-order plant
  let integ = 0;
  let yPrev = 0;
  let diverged = false;
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    const r = t >= 1 ? 1 : 0;
    const e = r - y;
    const dydt = i ? (y - yPrev) / dt : 0;
    const u = kp * e + ki * integ - kd * dydt;
    integ += e * dt;
    yPrev = y;
    const d = dist && t >= 12 ? -0.5 : 0;
    if (i % 5 === 0) out.push({ t, r, y, u });
    ubuf.push(u + d);
    const uin = ubuf.shift() as number;
    if (plant === 1) {
      const w = 1.5;
      const z = 0.2;
      const ydd = w * w * (uin - y) - 2 * z * w * yd;
      yd += ydd * dt;
      y += yd * dt;
    } else {
      y += ((uin - y) / 2) * dt;
    }
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) {
      diverged = true;
      break;
    }
  }
  return { out, diverged };
}

export function pidMetrics(out: { t: number; y: number; u: number }[]) {
  const seg = out.filter((s) => s.t >= 1 && s.t < 12);
  const peak = Math.max(...seg.map((s) => s.y));
  let settle = NaN;
  for (let i = seg.length - 1; i >= 0; i--) {
    if (Math.abs(seg[i].y - 1) > 0.05) {
      settle = i === seg.length - 1 ? NaN : seg[i + 1].t - 1;
      break;
    }
    if (i === 0) settle = 0;
  }
  const end = seg[seg.length - 1];
  return { overshoot: Math.max(0, peak - 1), settle, errorAt12: 1 - end.y, uMax: Math.max(...out.map((s) => Math.abs(s.u))) };
}

export default function PidSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { plant: 0, kp: 2, ki: 0, kd: 0, dist: 0 });
  const plant = Math.round(p.plant);
  const { out, diverged } = simulatePid(plant, p.kp, p.ki, p.kd, p.dist >= 0.5);
  const unstable = diverged || Math.abs(out[out.length - 1].y) > 5;
  const m = pidMetrics(out);
  const final = out[out.length - 1];

  return (
    <SimFrame
      title="PID control: setpoint step response"
      model="numerical"
      height={460}
      assumptions={[
        "Setpoint steps from 0 to 1 at t = 1 s. Plant gains are 1, so with no control action the output would match the input.",
        "u = Kp·e + Ki·∫e dt − Kd·dy/dt: the derivative acts on the measurement, so a setpoint jump gives no derivative kick.",
        "No actuator limits, sensor noise or integrator windup protection; plant and controller are integrated with Δt = 2 ms.",
        "The optional disturbance subtracts 0.5 from the plant input from t = 12 s, like a sudden extra load.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Overshoot", value: unstable ? "unstable" : `${sig(m.overshoot * 100, 3)} %`, accent: true },
        { label: "5 % settling time", value: unstable ? "never" : Math.abs(m.errorAt12) > 0.05 ? "never: offset remains" : Number.isFinite(m.settle) ? `${sig(m.settle, 3)} s` : "> 11 s" },
        { label: "Error just before t = 12 s", value: unstable ? "—" : sig(m.errorAt12, 3) },
        { label: p.dist >= 0.5 ? "Error at the end (with load)" : "Peak control effort |u|", value: unstable ? "—" : p.dist >= 0.5 ? sig(1 - final.y, 3) : sig(m.uMax, 3) },
      ]}
      draw={(ctx, w, h) => {
        const hTop = Math.round(h * 0.64);
        const ys = out.map((s) => s.y);
        const yMax = Math.min(2.5, Math.max(1.4, ...ys) + 0.1);
        const yMin = Math.max(-1, Math.min(-0.1, ...ys) - 0.05);
        const ax = axes(w, hTop, 0, PID_T_END, yMin, yMax, { l: 44, r: 16, t: 16, b: 22 });
        drawGrid(ctx, ax, { yLabel: "output y" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        ctx.fillStyle = "rgba(163,203,176,.08)";
        ctx.fillRect(ax.X(1), ax.Y(1.05), ax.width, ax.Y(0.95) - ax.Y(1.05));
        const line = (key: "r" | "y", col: string, lw: number, a: typeof ax, clampMax: number, clampMin: number) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.beginPath();
          out.forEach((s, i) => {
            const v = Math.max(clampMin - 1, Math.min(clampMax + 1, s[key]));
            if (i) ctx.lineTo(a.X(s.t), a.Y(v));
            else ctx.moveTo(a.X(s.t), a.Y(v));
          });
          ctx.stroke();
        };
        line("r", INK.fg3, 1, ax, yMax, yMin);
        line("y", unstable ? INK.bad : INK.accent, 1.8, ax, yMax, yMin);
        ctx.restore();
        ctx.lineWidth = 1;
        label(ctx, "setpoint", ax.X(PID_T_END) - 4, ax.Y(1) - 6, INK.fg3, "right");
        if (p.dist >= 0.5) {
          ctx.strokeStyle = INK.bad;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(ax.X(12), ax.top);
          ctx.lineTo(ax.X(12), ax.top + ax.height);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, "load added", ax.X(12) + 4, ax.top + 12, INK.bad);
        }

        const us = out.map((s) => s.u);
        const uAbs = Math.min(60, Math.max(1.5, ...us.map(Math.abs)));
        const bx = axes(w, h - hTop, 0, PID_T_END, -uAbs, uAbs, { l: 44, r: 16, t: 6, b: 28 });
        ctx.save();
        ctx.translate(0, hTop);
        drawGrid(ctx, bx, { xLabel: "t (s)", yLabel: "u" });
        ctx.beginPath();
        ctx.rect(bx.left, bx.top, bx.width, bx.height);
        ctx.clip();
        ctx.strokeStyle = INK.cool;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        out.forEach((s, i) => {
          const v = Math.max(-uAbs - 1, Math.min(uAbs + 1, s.u));
          if (i) ctx.lineTo(bx.X(s.t), bx.Y(v));
          else ctx.moveTo(bx.X(s.t), bx.Y(v));
        });
        ctx.stroke();
        ctx.restore();
        ctx.lineWidth = 1;
        label(ctx, "control effort u", w - 20, hTop + 16, INK.cool, "right");
      }}
    />
  );
}
