"use client";

import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

const SPECS: ParamSpec[] = [
  { key: "V", label: "Jet speed V", min: 2, max: 30, step: 0.5, format: (v) => `${v} m/s` },
  { key: "d", label: "Jet diameter", min: 1, max: 6, step: 0.1, format: (v) => `${v.toFixed(1)} cm` },
  { key: "theta", label: "Turning angle θ", min: 0, max: 180, step: 5, format: (v) => (v === 90 ? "90° (flat plate)" : v === 180 ? "180° (Pelton bucket)" : `${v}°`) },
  { key: "u", label: "Vane speed u (fraction of V)", min: 0, max: 0.9, step: 0.05, format: (v) => `${v.toFixed(2)} V` },
];

const RHO = 1000;

/** Force on a vane moving at u, turning a jet of speed V, area A, by angle θ (degrees). */
export function vaneForce(V: number, A: number, thetaDeg: number, u: number) {
  const th = (thetaDeg * Math.PI) / 180;
  const vr = V - u;
  const mdot = RHO * A * vr; // mass flow reaching the moving vane
  const Fx = mdot * vr * (1 - Math.cos(th));
  const Fy = mdot * vr * Math.sin(th);
  return { mdot, Fx, Fy, power: Fx * u };
}

export default function JetSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { V: 15, d: 3, theta: 90, u: 0 });
  const A = Math.PI * (p.d / 200) ** 2;
  const u = p.u * p.V;
  const f = vaneForce(p.V, A, p.theta, u);
  const th = (p.theta * Math.PI) / 180;

  return (
    <SimFrame
      title="Jet striking a vane"
      model="exact"
      height={360}
      assumptions={[
        "Steady, incompressible water jet (ρ = 1000 kg/m³) at atmospheric pressure all round, so pressure forces on the control volume cancel.",
        "Frictionless vane: the jet's speed relative to the vane is unchanged; gravity is neglected.",
        "Forces are those the fluid exerts on the vane (equal and opposite to the vane's force on the fluid).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Mass flow onto vane ṁ", value: `${sig(f.mdot, 3)} kg/s` },
        { label: "Force Fx (along jet)", value: `${sig(f.Fx, 4)} N`, accent: true },
        { label: "Force Fy (sideways)", value: `${sig(f.Fy, 4)} N` },
        { label: "Power to vane Fx·u", value: `${sig(f.power, 3)} W` },
        { label: "Fx / (ρAV²)", value: sig(f.Fx / (RHO * A * p.V * p.V), 3) },
      ]}
      draw={(ctx, w, h, t) => {
        const cy = h / 2 + 30;
        const vx = w * 0.58; // vane turning point
        const jw = 4 + p.d * 3; // jet width (px)
        // Nozzle
        ctx.fillStyle = "rgba(255,255,255,.08)";
        ctx.fillRect(20, cy - jw / 2 - 10, 60, jw + 20);
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(20, cy - jw / 2 - 10, 60, jw + 20);
        // Incoming jet
        ctx.fillStyle = "rgba(157,182,212,.35)";
        ctx.fillRect(80, cy - jw / 2, vx - 80 - 30, jw);
        // Vane: an arc turning the flow from +x to direction θ (measured from +x, turning upward)
        const R = 30;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        // Arc centre above the incoming jet's end
        const ax0 = vx - 30;
        const acy = cy - R;
        ctx.arc(ax0, acy, R + jw / 2, Math.PI / 2, Math.PI / 2 - th, true);
        ctx.stroke();
        ctx.lineWidth = 1;
        // Jet along the vane
        ctx.strokeStyle = "rgba(157,182,212,.35)";
        ctx.lineWidth = jw;
        ctx.beginPath();
        ctx.arc(ax0, acy, R, Math.PI / 2, Math.PI / 2 - th, true);
        ctx.stroke();
        // Outgoing jet: direction (cos θ, sin θ) upward on screen
        const ex = ax0 + R * Math.sin(th);
        const ey = acy + R * Math.cos(th);
        const ox = Math.cos(th);
        const oy = -Math.sin(th);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + ox * 160, ey + oy * 160);
        ctx.stroke();
        ctx.lineWidth = 1;
        // Moving droplets to show flow direction (in the vane frame, relative speed)
        const vr = p.V - u;
        const phase = (t * vr * 6) % 24;
        ctx.fillStyle = INK.fg2;
        for (let s = phase; s < vx - 110; s += 24) ctx.fillRect(80 + s, cy - 1, 3, 2);
        for (let s = phase; s < 160; s += 24) ctx.fillRect(ex + ox * s, ey + oy * s - 1, 3, 2);
        // Control volume
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = INK.fg3;
        ctx.strokeRect(vx - 120, cy - 150, 220, 200);
        ctx.setLineDash([]);
        label(ctx, "control volume", vx - 116, cy - 156, INK.fg3);
        // Velocity labels
        arrow(ctx, 100, cy + jw / 2 + 18, 150, cy + jw / 2 + 18, INK.cool, 5);
        label(ctx, `V − u = ${sig(vr, 3)} m/s in`, 100, cy + jw / 2 + 34, INK.cool);
        label(ctx, `out at θ = ${p.theta}°`, ex + ox * 100 + 8, ey + oy * 100, INK.cool);
        // Force on vane (scale to 120 px for the maximum possible, 2ρAV²)
        const Fmax = 2 * RHO * A * p.V * p.V;
        const k = 110 / Fmax;
        const fx = ax0 + 6;
        const fy = acy;
        arrow(ctx, fx, fy, fx + f.Fx * k, fy, INK.accent, 6);
        arrow(ctx, fx, fy, fx, fy + f.Fy * k, INK.accent, 6);
        label(ctx, "Fx", fx + f.Fx * k + 6, fy + 4, INK.accent);
        if (f.Fy > 1e-6) label(ctx, "Fy", fx + 6, fy + f.Fy * k + 12, INK.accent);
        if (u > 0) {
          arrow(ctx, vx + 40, cy + 70, vx + 40 + 40, cy + 70, INK.good, 5);
          label(ctx, `vane moves at u = ${sig(u, 3)} m/s`, vx + 40, cy + 86, INK.good);
        }
        label(ctx, "F = ṁ (V_out − V_in) on the fluid; the vane feels the opposite", 12, 18, INK.fg3);
      }}
    />
  );
}
