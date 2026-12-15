"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, diverge, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Elementary potential flows superposed on a uniform stream U = 10 m/s:
 * a source (Rankine half-body), a doublet (circular cylinder of radius
 * a = 1 m), a doublet plus a clockwise vortex (spinning cylinder), and a
 * source–sink pair (Rankine oval). Velocities are analytic; streamlines are
 * traced by integrating them, so no branch cuts are involved.
 */

const U = 10;
const A = 1;
const BOX = { x: 4.2, y: 3 };
const RHO = 1.225;

const SPECS: ParamSpec[] = [
  {
    key: "flow",
    label: "Flow",
    min: 0,
    max: 3,
    step: 1,
    options: [
      { value: 0, label: "Source in stream" },
      { value: 1, label: "Cylinder" },
      { value: 2, label: "Spinning cylinder" },
      { value: 3, label: "Source and sink" },
    ],
  },
  { key: "m", label: "Source strength m = Q/(2πU) (m)", min: 0.1, max: 0.6, step: 0.02 },
  { key: "g", label: "Spin Γ/(4πUa)", min: 0, max: 1.4, step: 0.02 },
];

type Vel = { u: number; v: number };

/** Velocity (m/s) at (x, y) for the chosen flow. */
export function potentialVelocity(flow: number, m: number, g: number, x: number, y: number): Vel {
  let u = U;
  let v = 0;
  const r2 = Math.max(x * x + y * y, 1e-9);
  if (flow === 0) {
    const k = (m * U) / r2; // Q/(2π r²) with Q = 2πUm
    u += k * x;
    v += k * y;
  } else if (flow === 1 || flow === 2) {
    // Doublet for a cylinder: u = U a²(y² − x²)/r⁴, v = −2U a² xy/r⁴
    const r4 = r2 * r2;
    u += (U * A * A * (y * y - x * x)) / r4;
    v += (-2 * U * A * A * x * y) / r4;
    if (flow === 2) {
      // Clockwise vortex of circulation Γ = 4πUa g: u = Γy/(2πr²), v = −Γx/(2πr²)
      const G = 4 * Math.PI * U * A * g;
      u += (G * y) / (2 * Math.PI * r2);
      v += (-G * x) / (2 * Math.PI * r2);
    }
  } else {
    for (const [xs, sgn] of [[-1, 1], [1, -1]] as const) {
      const dx = x - xs;
      const d2 = Math.max(dx * dx + y * y, 1e-9);
      const k = (sgn * m * U) / d2;
      u += k * dx;
      v += k * y;
    }
  }
  return { u, v };
}

/** Half-thickness of the Rankine oval (b = 1): solves h = m(π − 2 atan h). */
export function ovalHalfThickness(m: number) {
  let h = m;
  for (let i = 0; i < 200; i++) h = m * (Math.PI - 2 * Math.atan(h));
  return h;
}

function trace(flow: number, m: number, g: number, x0: number, y0: number, box: { x: number; y: number }, steps = 1400, ds = 0.02) {
  const pts: [number, number][] = [[x0, y0]];
  let x = x0;
  let y = y0;
  for (let i = 0; i < steps; i++) {
    const a = potentialVelocity(flow, m, g, x, y);
    const sa = Math.hypot(a.u, a.v);
    if (sa < 1e-3) break;
    const xm = x + (0.5 * ds * a.u) / sa;
    const ym = y + (0.5 * ds * a.v) / sa;
    const b = potentialVelocity(flow, m, g, xm, ym);
    const sb = Math.hypot(b.u, b.v);
    if (sb < 1e-3) break;
    x += (ds * b.u) / sb;
    y += (ds * b.v) / sb;
    if (Math.abs(x) > box.x || Math.abs(y) > box.y) break;
    if ((flow === 1 || flow === 2) && x * x + y * y < A * A * 0.98) break;
    if (flow === 3 && (x - 1) ** 2 + y * y < 0.003) break;
    pts.push([x, y]);
  }
  return pts;
}

export default function PotentialSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { flow: 1, m: 0.4, g: 0.3 });
  const flow = Math.round(p.flow);
  const box = BOX;

  const lines = useMemo(() => {
    const outer: [number, number][][] = [];
    const inner: [number, number][][] = [];
    for (let k = -14; k <= 14; k++) {
      const y0 = (k / 14) * box.y * 0.98 + 1e-4;
      outer.push(trace(flow, p.m, p.g, -box.x + 0.01, y0, box));
    }
    if (flow === 0 || flow === 3) {
      const xs = flow === 0 ? 0 : -1;
      for (let k = 0; k < 12; k++) {
        const th = ((k + 0.5) / 12) * 2 * Math.PI;
        inner.push(trace(flow, p.m, p.g, xs + 0.03 * Math.cos(th), 0.03 * Math.sin(th), box));
      }
    }
    if (flow === 2 && p.g > 1) {
      // Closed streamlines that circle the cylinder below the detached stagnation point.
      const ys = -(p.g + Math.sqrt(p.g * p.g - 1));
      for (let k = 1; k <= 3; k++) inner.push(trace(flow, p.m, p.g, 0, -A - ((ys + A) * -k) / 4, box, 900));
    }
    return { outer, inner };
  }, [flow, p.m, p.g, box]);

  // Readouts per flow.
  let readouts: { label: string; value: string; accent?: boolean }[] = [];
  if (flow === 0) {
    // Minimum surface pressure along the dividing streamline from the stagnation point.
    const body = trace(flow, p.m, p.g, -p.m + 1e-3, 1e-3, box, 3000, 0.005);
    let cpMin = 1;
    for (const [x, y] of body) {
      const w = potentialVelocity(flow, p.m, p.g, x, y);
      cpMin = Math.min(cpMin, 1 - (w.u * w.u + w.v * w.v) / (U * U));
    }
    readouts = [
      { label: "Stagnation point", value: `x = −${sig(p.m, 3)} m`, accent: true },
      { label: "Body width far downstream Q/U = 2πm", value: `${sig(2 * Math.PI * p.m, 3)} m` },
      { label: "Lowest surface C_p", value: sig(cpMin, 3) },
      { label: "Source output Q", value: `${sig(2 * Math.PI * U * p.m, 3)} m²/s` },
    ];
  } else if (flow === 1 || flow === 2) {
    const g = flow === 2 ? p.g : 0;
    const G = 4 * Math.PI * U * A * g;
    const stag = g <= 1 ? (g === 0 ? "front and back, on the axis" : `${sig((Math.asin(g) * 180) / Math.PI, 3)}° below the axis, front and back`) : `merged, off the body at y = −${sig(g + Math.sqrt(g * g - 1), 3)} m`;
    readouts = [
      { label: "Lift per metre ρUΓ", value: `${sig(RHO * U * G, 3)} N/m`, accent: true },
      { label: "Lift coefficient Γ/(Ua) = 4π·spin", value: sig(4 * Math.PI * g, 3) },
      { label: "Stagnation points", value: stag },
      { label: "C_p at the top of the cylinder", value: sig(1 - (2 + 2 * g) ** 2, 3) },
    ];
  } else {
    const L = Math.sqrt(1 + 2 * p.m);
    const h = ovalHalfThickness(p.m);
    readouts = [
      { label: "Oval length", value: `${sig(2 * L, 3)} m`, accent: true },
      { label: "Oval thickness", value: `${sig(2 * h, 3)} m` },
      { label: "Fineness ratio", value: sig(L / h, 3) },
      { label: "Drag (d'Alembert)", value: "0 N" },
    ];
  }

  return (
    <SimFrame
      title="Potential flow: superposing simple flows"
      model="exact"
      height={460}
      assumptions={[
        "Steady, inviscid, incompressible, irrotational flow: velocity = ∇φ with ∇²φ = 0, so solutions can be added.",
        "Uniform stream U = 10 m/s from the left, air density 1.225 kg/m³; cylinder radius a = 1 m; the source and sink of the oval sit at x = ∓1 m.",
        "Shading is the pressure coefficient C_p = 1 − (V/U)² from Bernoulli (warm = high, cool = low).",
        "No viscosity means no boundary layer, no separation and no drag: real bluff bodies differ sharply on their downstream side.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={readouts}
      draw={(ctx, w, h) => {
        const scale = w / (2 * box.x);
        const X = (x: number) => w / 2 + x * scale;
        const Y = (y: number) => h / 2 - y * scale;
        const cell = 8;
        for (let py = 0; py < h; py += cell) {
          for (let px = 0; px < w; px += cell) {
            let x = (px + cell / 2 - w / 2) / scale;
            let y = (h / 2 - py - cell / 2) / scale;
            const r = Math.hypot(x, y);
            if ((flow === 1 || flow === 2) && r < A * 1.001) {
              // Cells straddling the surface take the surface value; the body is drawn on top.
              x = (x / Math.max(r, 1e-6)) * A * 1.001;
              y = (y / Math.max(r, 1e-6)) * A * 1.001;
            }
            const vel = potentialVelocity(flow, p.m, p.g, x, y);
            const cp = 1 - (vel.u * vel.u + vel.v * vel.v) / (U * U);
            ctx.fillStyle = diverge(Math.max(-1, Math.min(1, cp >= 0 ? cp : cp / 3)), 0.7);
            ctx.fillRect(px, py, cell, cell);
          }
        }
        const stroke = (pts: [number, number][], col: string, lw = 1.2) => {
          if (pts.length < 2) return;
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
          ctx.stroke();
        };
        for (const l of lines.outer) stroke(l, "rgba(242,241,238,.7)");
        for (const l of lines.inner) stroke(l, INK.accent, 1);
        ctx.lineWidth = 1;
        if (flow === 1 || flow === 2) {
          ctx.fillStyle = "#1b1a18";
          ctx.strokeStyle = INK.fg;
          ctx.beginPath();
          ctx.arc(X(0), Y(0), A * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (flow === 2 && p.g > 0) {
            ctx.strokeStyle = INK.accent;
            ctx.beginPath();
            ctx.arc(X(0), Y(0), A * scale * 0.55, -2.4, 0.6);
            ctx.stroke();
            label(ctx, "spin ↻", X(0), Y(0) + 4, INK.accent, "center");
            const lift = RHO * U * 4 * Math.PI * U * A * p.g;
            label(ctx, `lift ${sig(lift, 3)} N/m ↑`, X(0), Y(A) - 10, INK.good, "center");
          }
          if (flow === 2 ? p.g <= 1 : true) {
            const g = flow === 2 ? p.g : 0;
            for (const th of [-Math.asin(g), Math.PI + Math.asin(g)]) {
              ctx.fillStyle = INK.bad;
              ctx.beginPath();
              ctx.arc(X(A * Math.cos(th)), Y(A * Math.sin(th)), 4, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            const ys = -(p.g + Math.sqrt(p.g * p.g - 1));
            ctx.fillStyle = INK.bad;
            ctx.beginPath();
            ctx.arc(X(0), Y(ys), 4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const stag = flow === 0 ? [-p.m] : [-Math.sqrt(1 + 2 * p.m), Math.sqrt(1 + 2 * p.m)];
          for (const sx of stag) {
            ctx.fillStyle = INK.bad;
            ctx.beginPath();
            ctx.arc(X(sx), Y(0), 4, 0, Math.PI * 2);
            ctx.fill();
          }
          for (const [sx, txt] of (flow === 0 ? [[0, "source"]] : [[-1, "source"], [1, "sink"]]) as [number, string][]) {
            ctx.fillStyle = INK.accent;
            ctx.beginPath();
            ctx.arc(X(sx), Y(0), 3, 0, Math.PI * 2);
            ctx.fill();
            label(ctx, txt, X(sx), Y(0) + 16, INK.accent, "center");
          }
        }
        label(ctx, "U = 10 m/s →", 10, 16, INK.fg2);
        label(ctx, "● stagnation point", w - 10, 16, INK.bad, "right");
      }}
    />
  );
}
