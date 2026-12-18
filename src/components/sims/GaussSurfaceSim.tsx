"use client";

import { SimFrame, useParams, axes, drawGrid, label, arrow, diverge, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Gauss's-law explorer. A static charge distribution (point charge, uniformly
 * charged ball, infinite line charge seen end-on, infinite sheet seen edge-on)
 * and a movable Gaussian surface (sphere, coaxial cylinder or pillbox). The
 * flux is a numerical surface integral of E·n computed from the exact field,
 * independently of Gauss's law, so the two can be compared.
 */

const EPS0 = 8.8541878188e-12;
const K = 1 / (4 * Math.PI * EPS0);
const BALL_R = 2; // cm
const CYL_LEN = 5; // cm, Gaussian cylinder length
const PILL_R = 1.5; // cm, pillbox face radius
const VIEW_X = 6; // cm, half-width of the cross-section
const VIEW_Y = 4.5; // cm, half-height

const DISTS = ["Point charge", "Charged ball (R = 2 cm)", "Line charge (end-on)", "Charged sheet (edge-on)"];

const SPECS: ParamSpec[] = [
  { key: "dist", label: "Charge distribution", min: 0, max: 3, step: 1, options: DISTS.map((l, i) => ({ value: i, label: l })) },
  { key: "q", label: "Charge Q, λ or σ", min: -20, max: 20, step: 1, format: (v) => `${v}` },
  { key: "size", label: "Surface radius (pillbox half-height)", min: 0.3, max: 4.5, step: 0.1, unit: "cm" },
  { key: "cx", label: "Surface centre x", min: -4.5, max: 4.5, step: 0.1, unit: "cm" },
  { key: "cy", label: "Surface centre y", min: -3.5, max: 3.5, step: 0.1, unit: "cm" },
];

/** Field (N/C) at (x, y) in cm, in the cross-section plane. */
function field(dist: number, q: number, x: number, y: number): [number, number] {
  if (dist === 3) return [0, (Math.sign(y) * q * 1e-9) / (2 * EPS0)];
  const r = Math.max(Math.hypot(x, y), 1e-6) / 100;
  let E: number;
  if (dist === 0) E = (K * q * 1e-9) / (r * r);
  else if (dist === 1) E = r < BALL_R / 100 ? (K * q * 1e-9 * r) / (BALL_R / 100) ** 3 : (K * q * 1e-9) / (r * r);
  else E = (q * 1e-9) / (2 * Math.PI * EPS0 * r);
  const rc = r * 100;
  return [(E * x) / rc, (E * y) / rc];
}

/** Volume of the intersection of spheres of radii R and s whose centres are d apart. */
function lensVolume(R: number, s: number, d: number) {
  if (d >= R + s) return 0;
  if (d <= Math.abs(R - s)) return (4 / 3) * Math.PI * Math.min(R, s) ** 3;
  return (Math.PI * (R + s - d) ** 2 * (d * d + 2 * d * s - 3 * s * s + 2 * d * R + 6 * s * R - 3 * R * R)) / (12 * d);
}

interface Gauss {
  qEnc: number; // C
  flux: number; // N m²/C, numerical
  area: number; // m²
  singular: boolean;
  enMin: number;
  enMax: number;
  unit: string;
}

export function analyse(dist: number, q: number, s: number, cx: number, cy: number): Gauss {
  const d = Math.hypot(cx, cy); // cm
  const n = 2000;
  let flux = 0;
  let enMin = Infinity;
  let enMax = -Infinity;
  if (dist === 3) {
    const A = Math.PI * (PILL_R / 100) ** 2;
    const top = field(3, q, cx, cy + s)[1];
    const bot = -field(3, q, cx, cy - s)[1];
    flux = A * (top + bot);
    const straddles = cy - s < 0 && cy + s > 0;
    return {
      qEnc: straddles ? q * 1e-9 * A : 0,
      flux,
      area: 2 * A + 2 * Math.PI * (PILL_R / 100) * (2 * s / 100),
      singular: Math.abs(cy - s) < 1e-9 || Math.abs(cy + s) < 1e-9,
      enMin: Math.min(top, bot, 0),
      enMax: Math.max(top, bot, 0),
      unit: "nC/m²",
    };
  }
  // E·n on the surface at polar angle θ from the axis pointing from the surface centre to the charge:
  // E·n = E(ρ)(s − d cos θ)/ρ, with ρ the distance from the charge's centre (or axis).
  const sm = s / 100;
  const dm = d / 100;
  const Emag = (rho: number) => {
    if (dist === 0) return (K * q * 1e-9) / (rho * rho);
    if (dist === 1) return rho < BALL_R / 100 ? (K * q * 1e-9 * rho) / (BALL_R / 100) ** 3 : (K * q * 1e-9) / (rho * rho);
    return (q * 1e-9) / (2 * Math.PI * EPS0 * rho);
  };
  const span = dist === 2 ? 2 * Math.PI : Math.PI;
  for (let i = 0; i < n; i++) {
    const th = ((i + 0.5) / n) * span;
    const rho = Math.max(Math.sqrt(sm * sm + dm * dm - 2 * sm * dm * Math.cos(th)), 1e-9);
    const en = (Emag(rho) * (sm - dm * Math.cos(th))) / rho;
    enMin = Math.min(enMin, en);
    enMax = Math.max(enMax, en);
    flux += dist === 2 ? en * sm * (CYL_LEN / 100) * (span / n) : en * 2 * Math.PI * sm * sm * Math.sin(th) * (span / n);
  }
  let qEnc: number;
  if (dist === 0) qEnc = d < s ? q * 1e-9 : 0;
  else if (dist === 1) qEnc = (q * 1e-9 * lensVolume(BALL_R, s, d)) / ((4 / 3) * Math.PI * BALL_R ** 3);
  else qEnc = d < s ? q * 1e-9 * (CYL_LEN / 100) : 0;
  return {
    qEnc,
    flux,
    area: dist === 2 ? 2 * Math.PI * sm * (CYL_LEN / 100) + 2 * Math.PI * sm * sm : 4 * Math.PI * sm * sm,
    singular: dist !== 1 && Math.abs(d - s) < 0.06,
    enMin,
    enMax,
    unit: dist === 2 ? "nC/m" : "nC",
  };
}

export default function GaussSurfaceSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { dist: 1, q: 10, size: 3, cx: 0, cy: 0 });
  const dist = Math.round(p.dist);
  const g = analyse(dist, p.q, p.size, p.cx, p.cy);
  const centred = dist === 3 || Math.hypot(p.cx, p.cy) < 1e-6;
  const surfName = ["sphere", "sphere", `cylinder, ${CYL_LEN} cm long`, `pillbox, faces ${PILL_R} cm in radius`][dist];
  const gaussE = g.qEnc / (EPS0 * (dist === 3 ? 2 * Math.PI * (PILL_R / 100) ** 2 : dist === 2 ? 2 * Math.PI * (p.size / 100) * (CYL_LEN / 100) : 4 * Math.PI * (p.size / 100) ** 2));

  const layout = (w: number, h: number) => {
    const pw = Math.min(w * 0.6, ((h - 24) * VIEW_X) / VIEW_Y);
    const scale = pw / (2 * VIEW_X);
    const ph = 2 * VIEW_Y * scale;
    const ox = 12 + pw / 2;
    const oy = 12 + ph / 2;
    return { pw, ph, scale, ox, oy, X: (x: number) => ox + x * scale, Y: (y: number) => oy - y * scale };
  };

  const qUnit = ["nC", "nC", "nC/m", "nC/m²"][dist];
  return (
    <SimFrame
      title="Gauss's-law explorer"
      model="exact"
      height={400}
      assumptions={[
        "Static charges in vacuum. The picture is a cross-section through the charge's centre (or perpendicular to the line, or edge-on to the sheet); the Gaussian surfaces are full 3D surfaces.",
        "The line charge and sheet are infinite; the ball's charge is uniform through its volume.",
        `The flux readout is a numerical integral of E·n over the surface (2000-point midpoint rule, using axial symmetry about the line from the surface's centre to the charge), computed from the field alone, not from Gauss's law. The cylinder's flat ends and the pillbox's curved side carry no flux because E is parallel to them.`,
        "When a point or line charge lies on the surface itself the flux is undefined (half the charge is 'inside'), and the readout says so.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Gaussian surface", value: surfName },
        { label: "Enclosed charge Q_enc", value: `${sig(g.qEnc * 1e9, 3)} nC` },
        { label: "Q_enc / ε0", value: `${sig(g.qEnc / EPS0, 4)} N m²/C` },
        { label: "Flux ∮E·dA (numerical)", value: g.singular ? "undefined: charge on the surface" : `${sig(g.flux, 4)} N m²/C`, accent: true },
        {
          label: "Field on the surface",
          value: centred
            ? dist === 3
              ? `${sig(Math.abs(p.q * 1e-9) / (2 * EPS0), 3)} N/C on each face, 0 through the side`
              : `uniform: ${sig(gaussE, 4)} N/C (Gauss's law gives it)`
            : `not uniform: E·n from ${sig(g.enMin, 3)} to ${sig(g.enMax, 3)} N/C; Gauss's law still fixes the flux but not E`,
        },
        { label: "Charge strength", value: `${p.q} ${qUnit}` },
      ]}
      onPointer={(px, py, w, h, kind) => {
        if (kind === "up") return;
        const L = layout(w, h);
        const x = (px - L.ox) / L.scale;
        const y = (L.oy - py) / L.scale;
        if (Math.abs(x) > VIEW_X || Math.abs(y) > VIEW_Y) return;
        set("cx", Math.round(Math.max(-4.5, Math.min(4.5, x)) * 10) / 10);
        set("cy", Math.round(Math.max(-3.5, Math.min(3.5, y)) * 10) / 10);
      }}
      draw={(ctx, w, h) => {
        const L = layout(w, h);
        const left = L.ox - L.pw / 2;
        const top = L.oy - L.ph / 2;
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(left, top, L.pw, L.ph);
        // Field arrows, length on a log scale so near and far fields both show.
        const ref = dist === 3 ? Math.abs(p.q * 1e-9) / (2 * EPS0) : Math.abs(field(dist, p.q, 3, 0)[0]);
        const stepCm = 0.75;
        for (let x = -VIEW_X + stepCm / 2; x < VIEW_X; x += stepCm) {
          for (let y = -VIEW_Y + stepCm / 2; y < VIEW_Y; y += stepCm) {
            if (dist !== 3 && Math.hypot(x, y) < 0.4) continue;
            const [ex, ey] = field(dist, p.q, x, y);
            const m = Math.hypot(ex, ey);
            if (!(m > 0) || ref === 0) continue;
            const len = Math.max(0.15, Math.min(1, 0.55 + 0.25 * Math.log10(m / ref))) * stepCm * 0.85 * L.scale;
            const ux = ex / m;
            const uy = ey / m;
            const x0 = L.X(x) - (ux * len) / 2;
            const y0 = L.Y(y) + (uy * len) / 2;
            arrow(ctx, x0, y0, x0 + ux * len, y0 - uy * len, "rgba(242,241,238,.28)", 3);
          }
        }
        // Charges.
        const col = p.q >= 0 ? INK.accent : INK.cool;
        ctx.save();
        if (dist === 0 || dist === 2) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(L.X(0), L.Y(0), 5, 0, 2 * Math.PI);
          ctx.fill();
          if (dist === 2) {
            ctx.strokeStyle = col;
            ctx.beginPath();
            ctx.arc(L.X(0), L.Y(0), 8, 0, 2 * Math.PI);
            ctx.stroke();
            label(ctx, "line ⊥ page", L.X(0) + 10, L.Y(0) - 10, INK.fg3);
          }
        } else if (dist === 1) {
          ctx.fillStyle = p.q >= 0 ? "rgba(232,180,126,.22)" : "rgba(157,182,212,.22)";
          ctx.strokeStyle = col;
          ctx.beginPath();
          ctx.arc(L.X(0), L.Y(0), BALL_R * L.scale, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(left, L.Y(0));
          ctx.lineTo(left + L.pw, L.Y(0));
          ctx.stroke();
          label(ctx, "sheet (edge-on)", left + 4, L.Y(0) - 5, INK.fg3);
        }
        ctx.restore();
        // Gaussian surface outline coloured by E·n.
        const scaleEn = Math.max(Math.abs(g.enMin), Math.abs(g.enMax), 1e-30);
        ctx.save();
        ctx.lineWidth = 3;
        if (dist === 3) {
          const segs: [number, number, number, number, number][] = [
            [p.cx - PILL_R, p.cy + p.size, p.cx + PILL_R, p.cy + p.size, field(3, p.q, p.cx, p.cy + p.size)[1]],
            [p.cx - PILL_R, p.cy - p.size, p.cx + PILL_R, p.cy - p.size, -field(3, p.q, p.cx, p.cy - p.size)[1]],
            [p.cx - PILL_R, p.cy - p.size, p.cx - PILL_R, p.cy + p.size, 0],
            [p.cx + PILL_R, p.cy - p.size, p.cx + PILL_R, p.cy + p.size, 0],
          ];
          for (const [x0, y0, x1, y1, en] of segs) {
            ctx.strokeStyle = en === 0 ? INK.fg3 : diverge(en / scaleEn);
            ctx.beginPath();
            ctx.moveTo(L.X(x0), L.Y(y0));
            ctx.lineTo(L.X(x1), L.Y(y1));
            ctx.stroke();
          }
        } else {
          const n = 180;
          for (let i = 0; i < n; i++) {
            const a0 = (i / n) * 2 * Math.PI;
            const a1 = ((i + 1) / n) * 2 * Math.PI;
            const am = (a0 + a1) / 2;
            const sx = p.cx + p.size * Math.cos(am);
            const sy = p.cy + p.size * Math.sin(am);
            const [ex, ey] = field(dist, p.q, sx, sy);
            const en = ex * Math.cos(am) + ey * Math.sin(am);
            ctx.strokeStyle = diverge(en / scaleEn);
            ctx.beginPath();
            ctx.moveTo(L.X(p.cx + p.size * Math.cos(a0)), L.Y(p.cy + p.size * Math.sin(a0)));
            ctx.lineTo(L.X(p.cx + p.size * Math.cos(a1)), L.Y(p.cy + p.size * Math.sin(a1)));
            ctx.stroke();
          }
        }
        ctx.restore();
        ctx.fillStyle = INK.fg2;
        ctx.beginPath();
        ctx.arc(L.X(p.cx), L.Y(p.cy), 2.5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, "drag to move the surface · amber: E·n out, blue: in", left + 4, top + L.ph - 6, INK.fg3);
        // Right: E(r) for this symmetric distribution, with the surface's own value marked.
        const gx = left + L.pw + 18;
        if (w - gx < 120) return;
        const rMax = 5;
        const fieldAtR = (r: number) => (dist === 3 ? Math.abs(p.q * 1e-9) / (2 * EPS0) : Math.hypot(...field(dist, p.q, r, 0)));
        const yTop = Math.max(fieldAtR(dist === 1 ? BALL_R : 0.5), 1);
        const A = axes(w - gx + 44, h, 0, rMax, 0, yTop * 1.1, { l: 44, r: 12, t: 28, b: 32 });
        ctx.save();
        ctx.translate(gx - 44, 0);
        drawGrid(ctx, A, { xLabel: dist === 3 ? "distance from sheet (cm)" : "r from centre/axis (cm)", yLabel: "|E| (N/C)" });
        ctx.strokeStyle = INK.fg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const r = 0.05 + ((rMax - 0.05) * i) / 200;
          const e = Math.min(fieldAtR(r), yTop * 1.1);
          if (i === 0) ctx.moveTo(A.X(r), A.Y(e));
          else ctx.lineTo(A.X(r), A.Y(e));
        }
        ctx.stroke();
        if (centred && dist !== 3) {
          const e = Math.abs(gaussE);
          if (e <= yTop * 1.1) {
            ctx.fillStyle = INK.accent;
            ctx.beginPath();
            ctx.arc(A.X(p.size), A.Y(e), 4, 0, 2 * Math.PI);
            ctx.fill();
          }
          label(ctx, "● E = Q_enc/(ε0·area) on your surface", A.left + 4, A.top - 10, INK.accent);
        } else if (dist === 3) {
          label(ctx, "uniform: σ/(2ε0) on either side", A.left + 4, A.top - 10, INK.fg3);
        } else {
          label(ctx, "off-centre: E varies over the surface", A.left + 4, A.top - 10, INK.fg3);
        }
        ctx.restore();
      }}
    />
  );
}
