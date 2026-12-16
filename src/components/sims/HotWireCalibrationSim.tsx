"use client";

import { useMemo } from "react";
import { SimFrame, useParams, axes, drawGrid, label, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";
import { fitKing, fitKingFree, fitPoly, kingSpeed, polySpeed } from "./expfluids";
import { gauss, mulberry } from "./stats";

/**
 * Calibrating a hot wire: synthetic calibration points from a probe that
 * obeys King's law with n = 0.45, plus voltage noise, fitted three ways.
 * The fit is then used to measure a speed inside or outside the calibrated
 * range.
 */

const A0 = 1.45;
const B0 = 0.8;
const N0 = 0.45;
const trueE = (U: number) => Math.sqrt(A0 + B0 * U ** N0);
const U_TOP = 42;

const SPECS: ParamSpec[] = [
  {
    key: "fit",
    label: "Fit",
    min: 0,
    max: 2,
    step: 1,
    options: [
      { value: 0, label: "King n = 0.5" },
      { value: 1, label: "King, n fitted" },
      { value: 2, label: "Polynomial" },
    ],
  },
  { key: "umax", label: "Calibration range up to (m/s)", min: 5, max: 40, step: 1 },
  { key: "noise", label: "Voltage noise (mV rms)", min: 0, max: 20, step: 1 },
  { key: "Um", label: "Measure at speed (m/s)", min: 0.5, max: 40, step: 0.5 },
  { key: "seed", label: "Noise sample", min: 1, max: 10, step: 1 },
];

export default function HotWireCalibrationSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { fit: 0, umax: 20, noise: 2, Um: 10, seed: 1 });
  const mode = Math.round(p.fit);
  const cal = useMemo(() => {
    const u = mulberry(p.seed * 7919);
    const U: number[] = [];
    const E: number[] = [];
    for (let i = 0; i < 10; i++) {
      const Ui = p.umax ** (i / 9);
      U.push(Ui);
      E.push(trueE(Ui) + (p.noise / 1000) * gauss(u));
    }
    return { U, E };
  }, [p.seed, p.umax, p.noise]);
  const model = useMemo(() => {
    if (mode === 2) {
      const f = fitPoly(cal.E, cal.U, 4);
      return { speed: (E: number) => polySpeed(f, E), text: "U = 4th-order polynomial in E" };
    }
    const f = mode === 1 ? fitKingFree(cal.U, cal.E) : fitKing(cal.U, cal.E, 0.5);
    return { speed: (E: number) => kingSpeed(f, E), text: `E² = ${f.A.toFixed(3)} + ${f.B.toFixed(3)}·U^${f.n.toFixed(3)}` };
  }, [cal, mode]);
  const res = cal.U.map((Ui, i) => (model.speed(cal.E[i]) / Ui - 1) * 100);
  const rmsRes = Math.sqrt(res.reduce((s, r) => s + (Number.isFinite(r) ? r * r : 0), 0) / res.length);
  const Em = trueE(p.Um);
  const Uinf = model.speed(Em);
  const err = (Uinf / p.Um - 1) * 100;
  const extrap = p.Um > p.umax || p.Um < 1;
  const dEdU = (N0 * B0 * p.Um ** (N0 - 1)) / (2 * Em);

  return (
    <SimFrame
      title="Hot-wire calibration and King's law"
      model="numerical"
      height={420}
      assumptions={[
        "Synthetic calibration: a probe that follows E² = 1.45 + 0.80·U^0.45 exactly (E in V, U in m/s), plus independent Gaussian voltage noise of the set size. Not measured data.",
        "Ten calibration speeds, evenly spaced in log U from 1 m/s to the top of the range; the reference speeds (from a pitot-static probe) are taken as exact.",
        "King fits: least squares for A and B in E² = A + B·Uⁿ, with n fixed at 0.5 or chosen to minimise the residuals. Polynomial: least squares for U as a 4th-order polynomial in E.",
        "The measurement is a steady, noise-free reading from the same probe at constant air temperature.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Fitted calibration", value: model.text },
        { label: "Residuals in U (rms)", value: `${sig(rmsRes, 2)} %` },
        { label: "Probe voltage at measured speed", value: `${Em.toFixed(3)} V` },
        { label: "Inferred speed", value: Number.isFinite(Uinf) ? `${sig(Uinf, 4)} m/s (${err >= 0 ? "+" : ""}${sig(err, 2)} %)${extrap ? " · extrapolated" : ""}` : "below the fit's zero-flow voltage", accent: true },
        { label: "Sensitivity dE/dU", value: `${sig(dEdU * 1000, 3)} mV per m/s` },
      ]}
      draw={(ctx, w, h) => {
        const split = h * 0.66;
        const ax = axes(w, h, 0, U_TOP, 1.15, 2.45, { l: 48, r: 16, t: 16, b: h - split + 18 });
        drawGrid(ctx, ax, { xLabel: "U (m/s)", yLabel: "E (V)" });
        ctx.save();
        ctx.fillStyle = "rgba(163,203,176,.07)";
        ctx.fillRect(ax.X(1), ax.top, ax.X(p.umax) - ax.X(1), ax.height);
        ctx.restore();
        label(ctx, "calibrated range", ax.X(1) + 4, ax.top + ax.height - 6, INK.good);
        ctx.save();
        ctx.beginPath();
        ctx.rect(ax.left, ax.top, ax.width, ax.height);
        ctx.clip();
        // true law (synthetic probe)
        ctx.strokeStyle = INK.fg3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const U = (U_TOP * i) / 200;
          if (i) ctx.lineTo(ax.X(U), ax.Y(trueE(U)));
          else ctx.moveTo(ax.X(U), ax.Y(trueE(U)));
        }
        ctx.stroke();
        ctx.setLineDash([]);
        // fitted curve, drawn as U(E)
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= 300; i++) {
          const E = 1.15 + (1.3 * i) / 300;
          const U = model.speed(E);
          if (!Number.isFinite(U) || U < -5 || U > U_TOP + 5) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(ax.X(U), ax.Y(E));
          else ctx.moveTo(ax.X(U), ax.Y(E));
          pen = true;
        }
        ctx.stroke();
        ctx.lineWidth = 1;
        // measurement
        ctx.strokeStyle = INK.cool;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(ax.X(p.Um), ax.top + ax.height);
        ctx.lineTo(ax.X(p.Um), ax.Y(Em));
        if (Number.isFinite(Uinf)) ctx.lineTo(ax.X(Uinf), ax.Y(Em));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        for (let i = 0; i < cal.U.length; i++) {
          ctx.fillStyle = INK.fg;
          ctx.beginPath();
          ctx.arc(ax.X(cal.U[i]), ax.Y(cal.E[i]), 3, 0, Math.PI * 2);
          ctx.fill();
        }
        if (Number.isFinite(Uinf) && Uinf > 0 && Uinf < U_TOP) {
          ctx.fillStyle = INK.cool;
          ctx.beginPath();
          ctx.arc(ax.X(Uinf), ax.Y(Em), 4, 0, Math.PI * 2);
          ctx.fill();
        }
        label(ctx, "fit", ax.left + 8, ax.top + 12, INK.accent);
        label(ctx, "true law (synthetic probe)", ax.left + 8, ax.top + 26, INK.fg3);
        label(ctx, "calibration points", ax.left + 8, ax.top + 40, INK.fg);
        // residuals
        const rx = axes(w, h, 0, U_TOP, -8, 8, { l: 48, r: 16, t: split + 8, b: 28 });
        drawGrid(ctx, rx, { xLabel: "U (m/s)", yLabel: "residual in U (%)" });
        for (let i = 0; i < cal.U.length; i++) {
          const r = Math.max(-8, Math.min(8, res[i]));
          if (!Number.isFinite(r)) continue;
          ctx.fillStyle = Math.abs(res[i]) > 8 ? INK.bad : INK.accent;
          ctx.beginPath();
          ctx.arc(rx.X(cal.U[i]), rx.Y(r), 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        if (Number.isFinite(err)) {
          ctx.fillStyle = INK.cool;
          ctx.beginPath();
          ctx.arc(rx.X(p.Um), rx.Y(Math.max(-8, Math.min(8, err))), 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }}
    />
  );
}
