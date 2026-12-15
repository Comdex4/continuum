"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";

/**
 * Reusable simulation frame: a DPR-aware canvas with a render loop, parameter
 * controls, live readouts, stated assumptions and an honest model badge.
 */

export type ModelKind = "exact" | "numerical" | "illustrative";

export const MODEL_LABEL: Record<ModelKind, string> = {
  exact: "Analytic model",
  numerical: "Numerical model",
  illustrative: "Illustrative",
};

export const MODEL_NOTE: Record<ModelKind, string> = {
  exact: "Computed from the closed-form solution of the stated model.",
  numerical: "Computed by numerical integration of the stated model.",
  illustrative: "Qualitative picture; numbers shown are exact, the visual is schematic.",
};

export interface ParamSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  /** Discrete labelled options instead of a slider. */
  options?: { value: number; label: string }[];
  format?: (v: number) => string;
}

export interface Readout {
  label: string;
  value: string;
  accent?: boolean;
}

export type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number) => void;

export interface SimProps {
  params?: Record<string, number>;
  /** Hide controls until a prediction is committed (lesson use). */
  locked?: boolean;
  compact?: boolean;
}

export function useParams(specs: ParamSpec[], initial?: Record<string, number>, defaults: Record<string, number> = {}) {
  const [p, setP] = useState<Record<string, number>>(() => {
    const base: Record<string, number> = {};
    for (const s of specs) base[s.key] = defaults[s.key] ?? s.min;
    return { ...base, ...initial };
  });
  return [p, (k: string, v: number) => setP((o) => ({ ...o, [k]: v })), setP] as const;
}

export function SimFrame({
  title,
  model,
  assumptions,
  specs,
  params,
  onParam,
  readouts,
  draw,
  height = 380,
  locked = false,
  compact = false,
  extra,
  onPointer,
}: {
  title: string;
  model: ModelKind;
  assumptions: string[];
  specs: ParamSpec[];
  params: Record<string, number>;
  onParam: (key: string, v: number) => void;
  readouts: Readout[];
  draw: DrawFn;
  height?: number;
  locked?: boolean;
  compact?: boolean;
  extra?: ReactNode;
  onPointer?: (x: number, y: number, w: number, h: number, kind: "down" | "move" | "up") => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [showAssumptions, setShowAssumptions] = useState(false);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = c.getBoundingClientRect();
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (visible) {
        if (!pausedRef.current) t += reduce ? dt * 0.4 : dt;
        const r = c.getBoundingClientRect();
        ctx.clearRect(0, 0, r.width, r.height);
        drawRef.current(ctx, r.width, r.height, t, pausedRef.current ? 0 : dt);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const pointer = (kind: "down" | "move" | "up") => (e: React.PointerEvent) => {
    if (!onPointer || locked) return;
    const r = canvas.current!.getBoundingClientRect();
    if (kind === "down") canvas.current!.setPointerCapture(e.pointerId);
    onPointer(e.clientX - r.left, e.clientY - r.top, r.width, r.height, kind);
  };

  return (
    <div ref={wrap} className="ticks border border-line bg-bg" data-testid="sim">
      <div className="flex items-center gap-3 border-b border-line px-4 py-2">
        <p className="label flex-1 text-fg-2"><Caps text={title} /></p>
        <span className="chip" title={MODEL_NOTE[model]}>
          <span className={clsx("h-1.5 w-1.5 rounded-full", model === "exact" ? "bg-good" : model === "numerical" ? "bg-cool" : "bg-fg-3")} />
          {MODEL_LABEL[model]}
        </span>
        <button className="btn btn-ghost btn-sm" onClick={() => setShowAssumptions((s) => !s)} aria-expanded={showAssumptions}>
          Assumptions
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"}>
          {paused ? "▶" : "❚❚"}
        </button>
      </div>
      {showAssumptions && (
        <div className="fade-up border-b border-line bg-bg-1 px-5 py-3 text-sm text-fg-2">
          <p className="text-fg-3 mb-2 text-xs">{MODEL_NOTE[model]}</p>
          <ul className="space-y-1">
            {assumptions.map((a) => (
              <li key={a} className="flex gap-2">
                <span className="text-fg-4">—</span>
                {a}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className={clsx("grid", compact ? "grid-cols-1" : "md:grid-cols-[1fr_240px]")}>
        <div className="relative">
          <canvas
            ref={canvas}
            className={clsx("block w-full touch-none", onPointer && !locked && "cursor-crosshair")}
            style={{ height }}
            onPointerDown={pointer("down")}
            onPointerMove={pointer("move")}
            onPointerUp={pointer("up")}
            aria-label={`${title} simulation`}
            role="img"
          />
          {locked && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
              <p className="label text-fg-2">Commit a prediction to unlock the controls</p>
            </div>
          )}
        </div>
        <div className={clsx("border-line", compact ? "border-t" : "border-t md:border-t-0 md:border-l")}>
          <div className="grid grid-cols-2 border-b border-line md:grid-cols-1">
            {readouts.map((r) => (
              <div key={r.label} className="border-b border-line px-4 py-2 last:border-b-0 odd:border-r md:odd:border-r-0">
                <p className="label"><Caps text={r.label} /></p>
                <p className={clsx("mono mt-0.5 text-sm tabular-nums", r.accent ? "text-accent" : "text-fg")}>{r.value}</p>
              </div>
            ))}
          </div>
          <fieldset disabled={locked} className="space-y-4 px-4 py-4">
            {specs.map((s) => (
              <Control key={s.key} spec={s} value={params[s.key]} onChange={(v) => onParam(s.key, v)} />
            ))}
            {extra}
          </fieldset>
        </div>
      </div>
    </div>
  );
}

/**
 * Labels are styled in small caps (CSS uppercase), which would corrupt
 * symbols: τ → Τ, ζ → Ζ, ω → Ω, r → R. Plain words stay in the caps style;
 * symbols, units in parentheses and mixed-case tokens keep their case.
 */
const PLAIN_WORD = /^\(?(?:[A-Z]?[a-z]{2,}|[A-Z]{2,}|[A-Z][a-z]+)(?:-[A-Za-z]+)*[):,.;]?$/;

export function Caps({ text }: { text: string }) {
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((t, i) => {
        if (!t || /^\s+$/.test(t)) return t;
        const unitGroup = /^\(.*\)[:,.]?$/.test(t);
        return !unitGroup && PLAIN_WORD.test(t) ? (
          t
        ) : (
          <span key={i} className="normal-case">
            {t}
          </span>
        );
      })}
    </>
  );
}

function Control({ spec, value, onChange }: { spec: ParamSpec; value: number; onChange: (v: number) => void }) {
  if (spec.options) {
    return (
      <div>
        <p className="label mb-1.5"><Caps text={spec.label} /></p>
        <div className="flex flex-wrap gap-1">
          {spec.options.map((o) => (
            <button
              key={o.value}
              onClick={() => onChange(o.value)}
              className={clsx("mono px-2 py-1 text-[10px] tracking-[0.06em] uppercase", value === o.value ? "bg-fg text-black" : "border border-line text-fg-3 hover:text-fg")}
            >
              <Caps text={o.label} />
            </button>
          ))}
        </div>
      </div>
    );
  }
  const shown = spec.format ? spec.format(value) : `${+value.toFixed(4)}${spec.unit ? ` ${spec.unit}` : ""}`;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between">
        <span className="label"><Caps text={spec.label} /></span>
        <span className="mono text-xs text-fg-2 tabular-nums">{shown}</span>
      </span>
      <input
        type="range"
        min={spec.min}
        max={spec.max}
        step={spec.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="sim-range mt-1.5 w-full"
        aria-label={spec.label}
      />
    </label>
  );
}

// ---------------------------------------------------------------------------
// Drawing helpers shared by the simulations
// ---------------------------------------------------------------------------

export const INK = {
  fg: "#f2f1ee",
  fg2: "rgba(242,241,238,.62)",
  fg3: "rgba(242,241,238,.36)",
  line: "rgba(255,255,255,.08)",
  line2: "rgba(255,255,255,.16)",
  accent: "#e8b47e",
  cool: "#9db6d4",
  good: "#a3cbb0",
  bad: "#dc8f80",
  mono: '10px "JetBrains Mono Variable", ui-monospace, monospace',
};

export interface Axes {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  left: number;
  top: number;
  width: number;
  height: number;
  X: (x: number) => number;
  Y: (y: number) => number;
  invX: (px: number) => number;
  invY: (py: number) => number;
}

export function axes(w: number, h: number, x0: number, x1: number, y0: number, y1: number, pad = { l: 44, r: 16, t: 16, b: 30 }): Axes {
  const left = pad.l;
  const top = pad.t;
  const width = w - pad.l - pad.r;
  const height = h - pad.t - pad.b;
  const X = (x: number) => left + ((x - x0) / (x1 - x0)) * width;
  const Y = (y: number) => top + height - ((y - y0) / (y1 - y0)) * height;
  return {
    x0, x1, y0, y1, left, top, width, height, X, Y,
    invX: (px) => x0 + ((px - left) / width) * (x1 - x0),
    invY: (py) => y0 + ((top + height - py) / height) * (y1 - y0),
  };
}

function niceStep(range: number, target = 6) {
  const raw = range / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag;
}

export function drawGrid(ctx: CanvasRenderingContext2D, a: Axes, opts: { xLabel?: string; yLabel?: string } = {}) {
  ctx.save();
  ctx.lineWidth = 1;
  ctx.font = INK.mono;
  ctx.fillStyle = INK.fg3;
  const sx = niceStep(a.x1 - a.x0);
  const sy = niceStep(a.y1 - a.y0);
  ctx.strokeStyle = INK.line;
  ctx.beginPath();
  for (let x = Math.ceil(a.x0 / sx) * sx; x <= a.x1 + 1e-9; x += sx) {
    ctx.moveTo(Math.round(a.X(x)) + 0.5, a.top);
    ctx.lineTo(Math.round(a.X(x)) + 0.5, a.top + a.height);
  }
  for (let y = Math.ceil(a.y0 / sy) * sy; y <= a.y1 + 1e-9; y += sy) {
    ctx.moveTo(a.left, Math.round(a.Y(y)) + 0.5);
    ctx.lineTo(a.left + a.width, Math.round(a.Y(y)) + 0.5);
  }
  ctx.stroke();
  ctx.strokeStyle = INK.line2;
  ctx.beginPath();
  if (a.y0 <= 0 && a.y1 >= 0) {
    ctx.moveTo(a.left, Math.round(a.Y(0)) + 0.5);
    ctx.lineTo(a.left + a.width, Math.round(a.Y(0)) + 0.5);
  }
  if (a.x0 <= 0 && a.x1 >= 0) {
    ctx.moveTo(Math.round(a.X(0)) + 0.5, a.top);
    ctx.lineTo(Math.round(a.X(0)) + 0.5, a.top + a.height);
  }
  ctx.stroke();
  ctx.textAlign = "center";
  for (let x = Math.ceil(a.x0 / sx) * sx; x <= a.x1 + 1e-9; x += sx) ctx.fillText(fmtTick(x), a.X(x), a.top + a.height + 14);
  ctx.textAlign = "right";
  for (let y = Math.ceil(a.y0 / sy) * sy; y <= a.y1 + 1e-9; y += sy) ctx.fillText(fmtTick(y), a.left - 6, a.Y(y) + 3);
  if (opts.xLabel) {
    ctx.textAlign = "right";
    ctx.fillText(opts.xLabel, a.left + a.width, a.top + a.height + 26);
  }
  if (opts.yLabel) {
    ctx.textAlign = "left";
    ctx.fillText(opts.yLabel, a.left + 4, a.top + 10);
  }
  ctx.restore();
}

function fmtTick(v: number) {
  const r = Math.abs(v) < 1e-9 ? 0 : v;
  const a = Math.abs(r);
  if (a >= 1e5 || (a < 0.01 && r !== 0)) return (+r.toPrecision(6)).toExponential();
  return a >= 1000 ? `${Math.round(r)}` : `${+r.toFixed(3)}`;
}

export function plotFn(ctx: CanvasRenderingContext2D, a: Axes, f: (x: number) => number, color = INK.fg, width = 1.5, dash?: number[]) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  let pen = false;
  const n = Math.max(200, Math.round(a.width));
  for (let i = 0; i <= n; i++) {
    const x = a.x0 + ((a.x1 - a.x0) * i) / n;
    const y = f(x);
    if (!Number.isFinite(y) || y < a.y0 - (a.y1 - a.y0) || y > a.y1 + (a.y1 - a.y0)) {
      pen = false;
      continue;
    }
    if (pen) ctx.lineTo(a.X(x), a.Y(y));
    else ctx.moveTo(a.X(x), a.Y(y));
    pen = true;
  }
  ctx.stroke();
  ctx.restore();
}

export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = INK.fg3, align: CanvasTextAlign = "left") {
  ctx.save();
  ctx.font = INK.mono;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color = INK.fg2, head = 5) {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  if (Math.hypot(x1 - x0, y1 - y0) > head) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - head * Math.cos(ang - 0.45), y1 - head * Math.sin(ang - 0.45));
    ctx.lineTo(x1 - head * Math.cos(ang + 0.45), y1 - head * Math.sin(ang + 0.45));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Monochrome-to-amber ramp for scalar fields (0..1). */
export function ramp(v: number, alpha = 1): string {
  const t = Math.max(0, Math.min(1, v));
  const r = Math.round(20 + t * (232 - 20));
  const g = Math.round(22 + t * (180 - 22));
  const b = Math.round(28 + t * (126 - 28));
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Diverging ramp: cool (−1) – black (0) – amber (+1). */
export function diverge(v: number, alpha = 1): string {
  const t = Math.max(-1, Math.min(1, v));
  if (t >= 0) return `rgba(${Math.round(18 + t * 214)},${Math.round(18 + t * 162)},${Math.round(20 + t * 106)},${alpha})`;
  const s = -t;
  return `rgba(${Math.round(18 + s * 139)},${Math.round(18 + s * 164)},${Math.round(20 + s * 192)},${alpha})`;
}

export const f3 = (v: number, d = 3) => (Number.isFinite(v) ? (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(2) : v.toFixed(d)) : "—");
export const sig = (v: number, s = 3) => (Number.isFinite(v) ? (v === 0 ? "0" : Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3 ? v.toExponential(s - 1) : `${+v.toPrecision(s)}`) : "—");

/** Re-render periodically so readouts derived from simulation state stay live. */
export function useTick(ms = 400) {
  const [, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}
