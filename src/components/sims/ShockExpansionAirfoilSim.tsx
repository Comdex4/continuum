"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, diverge, type SimProps, type ParamSpec } from "./SimFrame";
import { DEG, diamondAerofoil, ackeret, type FaceState } from "./gasdyn";

/**
 * Shock–expansion theory for a flat plate or symmetric diamond aerofoil in a
 * supersonic stream of air (γ = 1.4). Each straight face gets a uniform
 * pressure from an attached weak oblique shock or a Prandtl–Meyer fan at its
 * leading corner; integrating the four face pressures gives c_l and c_d,
 * compared with Ackeret's linearised theory.
 */

const SPECS: ParamSpec[] = [
  { key: "M", label: "Free-stream Mach number M∞", min: 1.3, max: 5, step: 0.05, format: (v) => v.toFixed(2) },
  { key: "alpha", label: "Angle of attack α", min: -10, max: 15, step: 0.5, format: (v) => `${v.toFixed(1)}°` },
  { key: "tc", label: "Thickness t/c (0 = plate)", min: 0, max: 0.15, step: 0.005, format: (v) => v.toFixed(3) },
];

const ALPHAS = Array.from({ length: 51 }, (_, i) => -10 + i * 0.5);

export default function ShockExpansionAirfoilSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { M: 2, alpha: 5, tc: 0 });
  const res = useMemo(() => diamondAerofoil(p.M, p.alpha * DEG, p.tc), [p.M, p.alpha, p.tc]);
  const lin = ackeret(p.M, p.alpha * DEG, p.tc);
  const sweep = useMemo(
    () =>
      ALPHAS.map((a) => {
        const r = diamondAerofoil(p.M, a * DEG, p.tc);
        const k = ackeret(p.M, a * DEG, p.tc);
        return { a, cl: r ? r.cl : NaN, cd: r ? r.cd : NaN, clLin: k.cl, cdLin: k.cd };
      }),
    [p.M, p.tc],
  );
  const faceText = (f: FaceState) => `${sig(f.p, 3)} (M ${sig(f.M, 3)})`;

  return (
    <SimFrame
      title="Shock–expansion aerofoil"
      model="exact"
      height={470}
      assumptions={[
        "Steady, inviscid, two-dimensional flow of a perfect gas, γ = 1.4. No boundary layers, so no skin friction: the drag shown is wave drag only.",
        "Every face turns the flow through an attached weak oblique shock or an isentropic Prandtl–Meyer fan at its leading corner, so each straight face carries a uniform pressure. This is exact for the surface pressures while the shocks stay attached.",
        "Waves reflected from the interaction of shocks and fans, and the trailing-edge waves, affect only the flow behind the aerofoil and are not drawn.",
        "Ackeret's theory linearises the same flow: c_l = 4α/√(M² − 1), c_d = 4(α² + (t/c)²)/√(M² − 1).",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={
        res
          ? [
              { label: "c_l: shock–expansion / Ackeret", value: `${sig(res.cl, 4)} / ${sig(lin.cl, 4)}`, accent: true },
              { label: "c_d (wave): shock–expansion / Ackeret", value: `${sig(res.cd, 3)} / ${sig(lin.cd, 3)}` },
              { label: "Lift-to-drag ratio", value: Math.abs(res.cd) > 1e-9 ? sig(res.cl / res.cd, 3) : "—" },
              { label: "p/p∞ upper: front, rear", value: `${faceText(res.uf)}, ${faceText(res.ur)}` },
              { label: "p/p∞ lower: front, rear", value: `${faceText(res.lf)}, ${faceText(res.lr)}` },
            ]
          : [
              { label: "Leading-edge shock", value: "detached: a face turns the flow by more than θ_max", accent: true },
              { label: "Ackeret estimate (not valid here)", value: `c_l ${sig(lin.cl, 3)}, c_d ${sig(lin.cd, 3)}` },
            ]
      }
      draw={(ctx, w, h) => {
        const topH = Math.round(h * 0.56);
        // ---------------- Aerofoil and waves ----------------
        const chordPx = Math.min(w * 0.42, 340);
        const x0 = w * 0.3;
        const y0 = topH * 0.52;
        const a = p.alpha * DEG;
        const half = p.tc / 2;
        // Body point (x along chord, y up) → canvas, with the nose pitched up by α.
        const P = (x: number, y: number) => {
          const fx = x * Math.cos(a) + y * Math.sin(a);
          const fy = -x * Math.sin(a) + y * Math.cos(a);
          return [x0 + fx * chordPx, y0 - fy * chordPx] as const;
        };
        const LE = P(0, 0);
        const TE = P(1, 0);
        const US = P(0.5, half);
        const LS = P(0.5, -half);
        // Keep the waves inside the flow field, clear of the charts and caption below.
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, topH - 18);
        ctx.clip();
        // free-stream arrows
        for (let k = 0; k < 4; k++) {
          const yy = 22 + k * ((topH - 44) / 3);
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(10, yy);
          ctx.lineTo(42, yy);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(42, yy);
          ctx.lineTo(37, yy - 3);
          ctx.lineTo(37, yy + 3);
          ctx.closePath();
          ctx.fillStyle = INK.fg3;
          ctx.fill();
        }
        label(ctx, `M∞ = ${p.M.toFixed(2)}`, 10, 14, INK.fg2);
        if (!res) {
          ctx.fillStyle = "rgba(242,241,238,.25)";
          ctx.beginPath();
          ctx.moveTo(LE[0], LE[1]);
          ctx.lineTo(US[0], US[1]);
          ctx.lineTo(TE[0], TE[1]);
          ctx.lineTo(LS[0], LS[1]);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = INK.bad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(LE[0] - 4, LE[1], 34, Math.PI / 2, (3 * Math.PI) / 2);
          ctx.stroke();
          ctx.lineWidth = 1;
          ctx.restore();
          label(ctx, "detached bow shock: shock–expansion theory does not apply", x0 - 60, topH - 10, INK.bad);
        } else {
          const len = Math.min(w, topH) * 0.9;
          const ray = (from: readonly [number, number], ang: number, color: string, width = 1) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(from[0], from[1]);
            ctx.lineTo(from[0] + len * Math.cos(ang), from[1] - len * Math.sin(ang));
            ctx.stroke();
            ctx.lineWidth = 1;
          };
          // side = +1 upper, −1 lower. flowBefore/After are flow directions (rad, + up).
          const wave = (from: readonly [number, number], side: number, f: FaceState, Mbefore: number, flowBefore: number, flowAfter: number) => {
            if (f.wave === "shock") ray(from, flowBefore + side * f.beta, INK.bad, 2);
            else if (f.wave === "fan") {
              const m1 = Math.asin(1 / Mbefore);
              const m2 = Number.isFinite(f.M) ? Math.asin(1 / f.M) : 0;
              const first = flowBefore + side * m1;
              const last = flowAfter + side * m2;
              for (let k = 0; k <= 5; k++) ray(from, first + ((last - first) * k) / 5, "rgba(157,182,212,.55)");
            }
          };
          const e = res.eps;
          wave(LE, 1, res.uf, p.M, 0, e - a);
          wave(LE, -1, res.lf, p.M, 0, -(e + a));
          if (p.tc > 0) {
            wave(US, 1, res.ur, res.uf.M, e - a, -e - a);
            wave(LS, -1, res.lr, res.lf.M, -(e + a), e - a);
          }
          // faces coloured by pressure
          const face = (A: readonly [number, number], B: readonly [number, number], f: FaceState) => {
            ctx.strokeStyle = diverge(Math.max(-1, Math.min(1, (f.p - 1) / 0.8)));
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(A[0], A[1]);
            ctx.lineTo(B[0], B[1]);
            ctx.stroke();
          };
          ctx.lineCap = "round";
          face(LE, US, res.uf);
          face(US, TE, res.ur);
          face(LE, LS, res.lf);
          face(LS, TE, res.lr);
          ctx.lineCap = "butt";
          ctx.lineWidth = 1;
          ctx.strokeStyle = INK.fg;
          ctx.beginPath();
          ctx.moveTo(LE[0], LE[1]);
          ctx.lineTo(US[0], US[1]);
          ctx.lineTo(TE[0], TE[1]);
          ctx.lineTo(LS[0], LS[1]);
          ctx.closePath();
          ctx.stroke();
          const mid = (A: readonly [number, number], B: readonly [number, number]) => [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] as const;
          const m1 = mid(LE, US);
          const m2 = mid(US, TE);
          const m3 = mid(LE, LS);
          const m4 = mid(LS, TE);
          label(ctx, sig(res.uf.p, 3), m1[0], m1[1] - 10, INK.fg2, "center");
          if (p.tc > 0) label(ctx, sig(res.ur.p, 3), m2[0], m2[1] - 10, INK.fg2, "center");
          label(ctx, sig(res.lf.p, 3), m3[0], m3[1] + 18, INK.fg2, "center");
          if (p.tc > 0) label(ctx, sig(res.lr.p, 3), m4[0], m4[1] + 18, INK.fg2, "center");
          ctx.restore();
          label(ctx, "face colour and labels: p/p∞ (amber above, blue below free stream)   red: shock   blue rays: expansion fan", 10, topH - 6, INK.fg3);
        }

        // ---------------- c_l and c_d against α ----------------
        ctx.save();
        ctx.translate(0, topH);
        const ph = h - topH;
        const halfW = w / 2;
        const clVals = sweep.flatMap((s) => [s.cl, s.clLin]).filter(Number.isFinite);
        const clMax = Math.max(0.05, ...clVals.map(Math.abs)) * 1.1;
        const A1 = axes(halfW, ph, -10, 15, -clMax, clMax, { l: 46, r: 10, t: 26, b: 28 });
        drawGrid(ctx, A1, { xLabel: "α (deg)", yLabel: "c_l" });
        const cdVals = sweep.flatMap((s) => [s.cd, s.cdLin]).filter(Number.isFinite);
        const cdMax = Math.max(0.01, ...cdVals) * 1.1;
        const A2 = axes(halfW, ph, -10, 15, 0, cdMax, { l: 46, r: 10, t: 26, b: 28 });
        const curve = (Ax: typeof A1, key: "cl" | "clLin" | "cd" | "cdLin", color: string, dash: number[]) => {
          ctx.strokeStyle = color;
          ctx.setLineDash(dash);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          let pen = false;
          for (const s of sweep) {
            const v = s[key];
            if (!Number.isFinite(v)) {
              pen = false;
              continue;
            }
            const X = Ax.X(s.a);
            const Y = Ax.Y(v);
            if (pen) ctx.lineTo(X, Y);
            else ctx.moveTo(X, Y);
            pen = true;
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineWidth = 1;
        };
        curve(A1, "clLin", INK.fg3, [5, 4]);
        curve(A1, "cl", INK.accent, []);
        if (res) {
          ctx.fillStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(A1.X(p.alpha), A1.Y(res.cl), 4, 0, 2 * Math.PI);
          ctx.fill();
        }
        label(ctx, "solid: shock–expansion   dashed: Ackeret", A1.left + A1.width, A1.top - 10, INK.fg3, "right");
        ctx.translate(halfW, 0);
        drawGrid(ctx, A2, { xLabel: "α (deg)", yLabel: "c_d (wave)" });
        curve(A2, "cdLin", INK.fg3, [5, 4]);
        curve(A2, "cd", INK.cool, []);
        if (res) {
          ctx.fillStyle = INK.cool;
          ctx.beginPath();
          ctx.arc(A2.X(p.alpha), A2.Y(res.cd), 4, 0, 2 * Math.PI);
          ctx.fill();
        }
        label(ctx, "gaps: shock detached", A2.left + A2.width, A2.top - 10, INK.fg3, "right");
        ctx.restore();
      }}
    />
  );
}
