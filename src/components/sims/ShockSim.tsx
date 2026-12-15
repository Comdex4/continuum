"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { normalShock, obliqueShock, maxDeflection, thetaFromBeta } from "./gas";

/**
 * Normal and oblique shock relations for air (γ = 1.4). In wedge mode the
 * flow is turned by the wedge half-angle θ; the weak-shock solution of the
 * θ–β–M relation gives the shock angle β. Beyond θ_max the shock detaches.
 */

const SPECS: ParamSpec[] = [
  { key: "mode", label: "Configuration", min: 0, max: 1, step: 1, options: [{ value: 0, label: "Normal shock" }, { value: 1, label: "Wedge (oblique shock)" }] },
  { key: "M1", label: "Upstream Mach number M₁", min: 1.05, max: 5, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "theta", label: "Wedge half-angle θ", min: 1, max: 40, step: 0.5, format: (v) => `${v.toFixed(1)}°` },
];

const DEG = Math.PI / 180;

export default function ShockSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { mode: 1, M1: 2, theta: 10 });
  const normal = p.mode === 0;
  const th = p.theta * DEG;
  const mx = useMemo(() => maxDeflection(p.M1), [p.M1]);
  const ob = useMemo(() => (normal ? null : obliqueShock(p.M1, th)), [normal, p.M1, th]);
  const ns = normalShock(p.M1);
  const detached = !normal && !ob;
  const r = normal ? { beta: Math.PI / 2, M2: ns.M2, p: ns.p, rho: ns.rho, T: ns.T, p0: ns.p0 } : ob;
  const curves = useMemo(() => {
    return [1.5, 2, 3, 5, p.M1].map((M) => {
      const mu = Math.asin(1 / M);
      const pts: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const b = mu + ((Math.PI / 2 - mu) * i) / 200;
        pts.push([thetaFromBeta(M, b) / DEG, b / DEG]);
      }
      return { M, pts };
    });
  }, [p.M1]);

  return (
    <SimFrame
      title={normal ? "Normal shock" : "Oblique shock on a wedge"}
      model="exact"
      height={380}
      assumptions={[
        "Steady, inviscid, adiabatic flow of a perfect gas with γ = 1.4; the shock is treated as a discontinuity (it is really a few mean free paths thick).",
        "Jump conditions from conservation of mass, momentum and energy across the shock (Rankine–Hugoniot).",
        "For the wedge, the weak-shock solution is shown: the one observed on sharp wedges and ramps.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: normal ? "Shock angle" : "Shock angle β", value: detached ? "detached (bow shock)" : `${sig((r!.beta) / DEG, 3)}°`, accent: true },
        { label: "Downstream Mach M₂", value: detached ? "subsonic behind the bow shock near the nose" : sig(r!.M2, 3) },
        { label: "p₂/p₁, ρ₂/ρ₁, T₂/T₁", value: detached ? "—" : `${sig(r!.p, 3)}, ${sig(r!.rho, 3)}, ${sig(r!.T, 3)}` },
        { label: "Stagnation pressure kept p₀₂/p₀₁", value: detached ? "—" : sig(r!.p0, 4) },
        { label: "Max deflection θ_max at this M₁", value: `${sig(mx.theta / DEG, 3)}°` },
      ]}
      draw={(ctx, w, h) => {
        const split = Math.round(w * 0.55);
        // --- Flow picture ---
        const x0 = 30;
        const x1 = split - 10;
        const yb = h - 40;
        const yt = 20;
        const xs = x0 + (x1 - x0) * 0.4; // shock foot / wedge tip
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(x0, yt, x1 - x0, yb - yt);
        if (normal) {
          for (let k = 1; k <= 7; k++) {
            const y = yt + ((yb - yt) * k) / 8;
            ctx.strokeStyle = INK.cool;
            ctx.beginPath();
            ctx.moveTo(x0, y);
            ctx.lineTo(x1, y);
            ctx.stroke();
            // spacing of arrows shows speed
            const n1 = 6;
            const n2 = Math.max(1, Math.round(6 * ns.rho ** -1 * 1));
            for (let a = 0; a < n1; a++) label(ctx, "›", x0 + 6 + (a * (xs - x0 - 10)) / n1, y + 4, INK.cool);
            for (let a = 0; a < n2; a++) label(ctx, "›", xs + 8 + (a * (x1 - xs - 14)) / Math.max(n2, 1), y + 4, INK.cool);
          }
          ctx.strokeStyle = INK.bad;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(xs, yt);
          ctx.lineTo(xs, yb);
          ctx.stroke();
          ctx.lineWidth = 1;
          label(ctx, `M₁ = ${p.M1.toFixed(2)}`, x0 + 8, yt + 14, INK.fg);
          label(ctx, `M₂ = ${sig(ns.M2, 3)}`, xs + 8, yt + 14, INK.fg);
          label(ctx, `p ×${sig(ns.p, 3)}`, xs + 8, yt + 28, INK.fg2);
        } else {
          // wedge surface from (xs, yb) rising at θ
          const S = (x: number) => yb - (x - xs) * Math.tan(th);
          ctx.fillStyle = "rgba(242,241,238,.12)";
          ctx.beginPath();
          ctx.moveTo(xs, yb);
          ctx.lineTo(x1, S(x1));
          ctx.lineTo(x1, yb);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = INK.fg;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x0, yb);
          ctx.lineTo(xs, yb);
          ctx.lineTo(x1, S(x1));
          ctx.stroke();
          ctx.lineWidth = 1;
          if (ob) {
            const tb = Math.tan(ob.beta);
            const shockY = (x: number) => yb - (x - xs) * tb;
            // streamlines: horizontal until the shock, then parallel to the wedge
            for (let k = 1; k <= 7; k++) {
              const y = yb - ((yb - yt) * k) / 8;
              const xHit = xs + (yb - y) / tb;
              ctx.strokeStyle = INK.cool;
              ctx.beginPath();
              ctx.moveTo(x0, y);
              ctx.lineTo(Math.min(xHit, x1), y);
              if (xHit < x1) ctx.lineTo(x1, y - (x1 - xHit) * Math.tan(th));
              ctx.stroke();
            }
            ctx.strokeStyle = INK.bad;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(xs, yb);
            const xe = Math.min(x1, xs + (yb - yt) / tb);
            ctx.lineTo(xe, shockY(xe));
            ctx.stroke();
            ctx.lineWidth = 1;
            label(ctx, `β = ${sig(ob.beta / DEG, 3)}°`, xe - 4, Math.max(yt + 14, shockY(xe) + 14), INK.bad, "right");
            label(ctx, `θ = ${p.theta}°`, x1 - 8, yb - 6, INK.fg2, "right");
            label(ctx, `M₁ = ${p.M1.toFixed(2)}`, x0 + 8, yt + 14, INK.fg);
            label(ctx, `M₂ = ${sig(ob.M2, 3)}`, x1 - 8, yb - 30 - (x1 - xs) * Math.tan(th) * 0.5, INK.fg, "right");
          } else {
            // detached bow shock (sketch)
            ctx.strokeStyle = INK.bad;
            ctx.lineWidth = 3;
            ctx.beginPath();
            const sx = xs - 26;
            ctx.moveTo(sx, yb);
            ctx.quadraticCurveTo(sx + 10, yt + (yb - yt) * 0.5, x1 - 20, yt);
            ctx.stroke();
            ctx.lineWidth = 1;
            for (let k = 1; k <= 7; k++) {
              const y = yb - ((yb - yt) * k) / 8;
              ctx.strokeStyle = INK.cool;
              ctx.beginPath();
              ctx.moveTo(x0, y);
              ctx.lineTo(sx - 4 + (k * (x1 - 20 - sx)) / 9, y);
              ctx.stroke();
            }
            label(ctx, `θ = ${p.theta}° > θ_max = ${sig(mx.theta / DEG, 3)}°`, x0 + 8, yt + 14, INK.bad);
            label(ctx, "shock DETACHES: curved bow shock (sketch)", x0 + 8, yt + 28, INK.bad);
          }
        }
        // --- θ–β–M diagram ---
        ctx.save();
        ctx.translate(split, 0);
        const A = axes(w - split, h, 0, 46, 0, 90, { l: 44, r: 14, t: 16, b: 30 });
        drawGrid(ctx, A, { xLabel: "deflection θ (°)", yLabel: "shock angle β (°)" });
        ctx.save();
        ctx.beginPath();
        ctx.rect(A.left, A.top, A.width, A.height);
        ctx.clip();
        curves.forEach((c, i) => {
          const isCur = i === curves.length - 1;
          ctx.strokeStyle = isCur ? INK.accent : INK.fg3;
          ctx.lineWidth = isCur ? 2 : 1;
          ctx.beginPath();
          c.pts.forEach(([t, b], k) => (k ? ctx.lineTo(A.X(t), A.Y(b)) : ctx.moveTo(A.X(t), A.Y(b))));
          ctx.stroke();
          if (!isCur) {
            const top = c.pts.reduce((a, q) => (q[0] > a[0] ? q : a));
            label(ctx, `M=${c.M}`, A.X(top[0]) + 3, A.Y(top[1]) + 3, INK.fg3);
          }
        });
        ctx.lineWidth = 1;
        ctx.restore();
        if (!normal) {
          const bm = ob ? ob.beta / DEG : 90;
          ctx.fillStyle = ob ? INK.fg : INK.bad;
          ctx.beginPath();
          ctx.arc(A.X(Math.min(p.theta, 46)), A.Y(bm), 5, 0, Math.PI * 2);
          ctx.fill();
        }
        label(ctx, `— M₁ = ${p.M1.toFixed(2)}`, A.left + A.width - 8, A.top + A.height - 26, INK.accent, "right");
        label(ctx, "weak branch: lower β", A.left + A.width - 8, A.top + A.height - 12, INK.fg3, "right");
        ctx.restore();
      }}
    />
  );
}
