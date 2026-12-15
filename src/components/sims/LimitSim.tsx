"use client";

import { SimFrame, useParams, axes, drawGrid, plotFn, label, INK, f3, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Limits: approach a point from both sides and watch the outputs.
 * Each case says what happens at the point itself, separately from the limit.
 */

const CASES = [
  {
    name: "(x²−1)/(x−1)",
    a: 1,
    f: (x: number) => (Math.abs(x - 1) < 1e-12 ? NaN : (x * x - 1) / (x - 1)),
    at: "undefined (0/0)",
    limit: "2",
    view: [-1, 3, -0.5, 4] as const,
    hole: 2,
  },
  {
    name: "sin x / x",
    a: 0,
    f: (x: number) => (Math.abs(x) < 1e-12 ? NaN : Math.sin(x) / x),
    at: "undefined (0/0)",
    limit: "1",
    view: [-8, 8, -0.4, 1.3] as const,
    hole: 1,
  },
  {
    name: "step",
    a: 0,
    f: (x: number) => (x < 0 ? 0 : 1),
    at: "1",
    limit: "does not exist (left 0, right 1)",
    view: [-2, 2, -0.5, 1.5] as const,
    hole: NaN,
  },
  {
    name: "1/x²",
    a: 0,
    f: (x: number) => (Math.abs(x) < 1e-12 ? NaN : 1 / (x * x)),
    at: "undefined",
    limit: "∞ (grows without bound)",
    view: [-2, 2, -1, 25] as const,
    hole: NaN,
  },
  {
    name: "(1+x)^(1/x)",
    a: 0,
    f: (x: number) => (Math.abs(x) < 1e-12 || x <= -1 ? NaN : (1 + x) ** (1 / x)),
    at: "undefined",
    limit: "e ≈ 2.71828",
    view: [-0.9, 3, 0, 4.5] as const,
    hole: Math.E,
  },
];

const SPECS: ParamSpec[] = [
  { key: "c", label: "Function", min: 0, max: CASES.length - 1, step: 1, options: CASES.map((c, i) => ({ value: i, label: c.name })) },
  { key: "logd", label: "Distance from the point", min: -4, max: 0, step: 0.05, format: (v) => `δ = ${(10 ** v).toPrecision(2)}` },
];

export default function LimitSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { c: 0, logd: -0.3 });
  const C = CASES[p.c] ?? CASES[0];
  const d = 10 ** p.logd;
  const left = C.f(C.a - d);
  const right = C.f(C.a + d);

  return (
    <SimFrame
      title="Approaching a limit"
      model="exact"
      assumptions={[
        "Values are computed exactly in double precision at x = a − δ and x = a + δ.",
        "An open circle marks a point where the function is undefined or where its value differs from the limit.",
        "Very small δ can show rounding error in cases like (x²−1)/(x−1); the limit itself is exact.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: `f(a − δ), from the left`, value: f3(left, 6) },
        { label: `f(a + δ), from the right`, value: f3(right, 6) },
        { label: "Limit as x → a", value: C.limit, accent: true },
        { label: "Value f(a) itself", value: C.at },
      ]}
      extra={
        <button
          className="btn btn-sm w-full"
          onClick={() => {
            const start = p.logd;
            const t0 = performance.now();
            const step = () => {
              const k = Math.min(1, (performance.now() - t0) / 2400);
              set("logd", +(start + (-4 - start) * k).toFixed(2));
              if (k < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          }}
        >
          Approach: δ → 0
        </button>
      }
      draw={(ctx, w, h) => {
        const [x0, x1, y0, y1] = C.view;
        const ax = axes(w, h, x0, x1, y0, y1);
        drawGrid(ctx, ax, { xLabel: "x", yLabel: "f(x)" });
        plotFn(ctx, ax, C.f, INK.fg, 1.6);
        // Approach markers
        ctx.strokeStyle = INK.line2;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(ax.X(C.a), ax.top);
        ctx.lineTo(ax.X(C.a), ax.top + ax.height);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const [x, y, col] of [
          [C.a - d, left, INK.cool],
          [C.a + d, right, INK.accent],
        ] as const) {
          if (!Number.isFinite(y) || y > y1 || y < y0) continue;
          ctx.beginPath();
          ctx.arc(ax.X(x), ax.Y(y), 4.5, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = col;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(ax.X(x), ax.Y(y));
          ctx.lineTo(ax.left, ax.Y(y));
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (Number.isFinite(C.hole)) {
          ctx.beginPath();
          ctx.arc(ax.X(C.a), ax.Y(C.hole), 5, 0, Math.PI * 2);
          ctx.fillStyle = "#000";
          ctx.fill();
          ctx.strokeStyle = INK.fg;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        if (p.c === 2) {
          // Step: open at (0, 0), closed at (0, 1)
          ctx.beginPath();
          ctx.arc(ax.X(0), ax.Y(0), 5, 0, Math.PI * 2);
          ctx.fillStyle = "#000";
          ctx.fill();
          ctx.strokeStyle = INK.fg;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ax.X(0), ax.Y(1), 5, 0, Math.PI * 2);
          ctx.fillStyle = INK.fg;
          ctx.fill();
        }
        label(ctx, `a = ${C.a}`, ax.X(C.a) + 6, ax.top + 12, INK.fg3);
        label(ctx, "● from the left", ax.left + 40, ax.top + 14, INK.cool);
        label(ctx, "● from the right", ax.left + 40, ax.top + 28, INK.accent);
      }}
    />
  );
}
