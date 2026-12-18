"use client";

import { useMemo } from "react";
import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Magnetic fields of steady currents: a long straight wire (end-on), a single
 * circular loop and a finite solenoid (both cut through their axis). Loop and
 * solenoid fields are exact Biot–Savart results for circular loops, written
 * with complete elliptic integrals; field lines are contours of the flux
 * function ψ = ρA_φ, along which B is tangent.
 */

const MU0 = 1.25663706127e-6;
const SOURCES = ["Long straight wire", "Single loop", "Solenoid"];

const SPECS: ParamSpec[] = [
  { key: "src", label: "Current geometry", min: 0, max: 2, step: 1, options: SOURCES.map((l, i) => ({ value: i, label: l })) },
  { key: "I", label: "Current I", min: 0.5, max: 10, step: 0.5, unit: "A" },
  { key: "rad", label: "Loop / solenoid radius", min: 1, max: 5, step: 0.5, unit: "cm" },
  { key: "len", label: "Solenoid length", min: 2, max: 40, step: 1, unit: "cm" },
  { key: "turns", label: "Solenoid turns N", min: 100, max: 1200, step: 100, options: [100, 300, 600, 1200].map((v) => ({ value: v, label: String(v) })) },
  { key: "probeX", label: "Probe position (horizontal)", min: -30, max: 30, step: 0.1, unit: "cm" },
  { key: "probeY", label: "Probe position (vertical)", min: -15, max: 15, step: 0.1, unit: "cm" },
];

/** Complete elliptic integrals K(m), E(m) with m = k², by the arithmetic–geometric mean. */
export function ellipKE(m: number): [number, number] {
  let a = 1;
  let b = Math.sqrt(1 - m);
  let c = Math.sqrt(m);
  let sum = 0.5 * c * c;
  let pow = 0.5;
  for (let i = 0; i < 30 && Math.abs(c) > 1e-15; i++) {
    const an = (a + b) / 2;
    c = (a - b) / 2;
    b = Math.sqrt(a * b);
    a = an;
    pow *= 2;
    sum += pow * c * c;
  }
  const K = Math.PI / (2 * a);
  return [K, K * (1 - sum)];
}

/** Field (Bz, Bρ) in T of one loop, radius a (m), current I, at axial z and radius ρ (m). */
export function loopB(a: number, I: number, z: number, rho: number): [number, number] {
  const D2 = (a + rho) ** 2 + z * z;
  const d2 = Math.max((a - rho) ** 2 + z * z, 1e-14);
  const m = Math.min((4 * a * rho) / D2, 1 - 1e-12);
  const [K, E] = ellipKE(m);
  const pre = (MU0 * I) / (2 * Math.PI * Math.sqrt(D2));
  const Bz = pre * (K + ((a * a - rho * rho - z * z) / d2) * E);
  const Br = rho < 1e-12 ? 0 : ((pre * z) / rho) * (-K + ((a * a + rho * rho + z * z) / d2) * E);
  return [Bz, Br];
}

/** Flux function ψ = ρA_φ of one unit-current loop (any consistent units). */
export function loopPsi(a: number, z: number, rho: number): number {
  const D2 = (a + rho) ** 2 + z * z;
  const m = Math.min((4 * a * rho) / D2, 1 - 1e-12);
  const k = Math.sqrt(m);
  if (m < 1e-6) return (Math.PI * rho * k * k * k * Math.sqrt(a / Math.max(rho, 1e-300))) / 32;
  const [K, E] = ellipKE(m);
  return (rho * Math.sqrt(a / rho) * ((1 - m / 2) * K - E)) / k;
}

function loopPositions(src: number, len: number, turns: number): number[] {
  if (src === 1) return [0];
  const n = Math.min(turns, 60);
  return Array.from({ length: n }, (_, i) => -len / 2 + (len * (i + 0.5)) / n);
}

function viewOf(src: number, rad: number, len: number) {
  if (src === 0) return { Zv: 6, Rv: 3.6 };
  const Zv = src === 1 ? 4 * rad : Math.max(len / 2 + 2 * rad, 3 * rad) * 1.25;
  return { Zv, Rv: Zv * 0.6 };
}

/** Field-line segments (cm) as contours of ψ, which depend only on geometry. */
export function fieldLines(src: number, rad: number, len: number, turns: number): number[][] {
  if (src === 0) return [];
  const { Zv, Rv } = viewOf(src, rad, len);
  const zs = loopPositions(src, len, turns);
  const nz = 170;
  const ny = 104;
  const psi = new Float64Array((nz + 1) * (ny + 1));
  const half = new Map<number, number>();
  const at = (z: number, rho: number) => zs.reduce((s, zi) => s + loopPsi(rad, z - zi, rho), 0);
  for (let j = 0; j <= ny; j++) {
    const y = -Rv + (2 * Rv * (j + 0.5)) / (ny + 1);
    const key = Math.round(Math.abs(y) * 1e6);
    for (let i = 0; i <= nz; i++) {
      const z = -Zv + (2 * Zv * i) / nz;
      const hk = key * 1000 + i;
      let v = half.get(hk);
      if (v === undefined) {
        v = at(z, Math.abs(y));
        half.set(hk, v);
      }
      psi[j * (nz + 1) + i] = v;
    }
  }
  const ref = at(0, 0.9 * rad);
  const n = 8;
  const levels = Array.from({ length: Math.round(1.75 * n) }, (_, j) => (ref * (j + 1)) / n);
  const segs: number[][] = [];
  const X = (i: number) => -Zv + (2 * Zv * i) / nz;
  const Y = (j: number) => -Rv + (2 * Rv * (j + 0.5)) / (ny + 1);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nz; i++) {
      const v00 = psi[j * (nz + 1) + i];
      const v10 = psi[j * (nz + 1) + i + 1];
      const v01 = psi[(j + 1) * (nz + 1) + i];
      const v11 = psi[(j + 1) * (nz + 1) + i + 1];
      for (const L of levels) {
        const pts: number[] = [];
        const edge = (va: number, vb: number, xa: number, ya: number, xb: number, yb: number) => {
          if ((va - L) * (vb - L) < 0) {
            const t = (L - va) / (vb - va);
            pts.push(xa + t * (xb - xa), ya + t * (yb - ya));
          }
        };
        edge(v00, v10, X(i), Y(j), X(i + 1), Y(j));
        edge(v10, v11, X(i + 1), Y(j), X(i + 1), Y(j + 1));
        edge(v11, v01, X(i + 1), Y(j + 1), X(i), Y(j + 1));
        edge(v01, v00, X(i), Y(j + 1), X(i), Y(j));
        if (pts.length >= 4) segs.push(pts.slice(0, 4));
        if (pts.length === 8) segs.push(pts.slice(4, 8));
      }
    }
  }
  return segs;
}

export default function MagnetostaticsFieldSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { src: 2, I: 2, rad: 2, len: 30, turns: 600, probeX: 0, probeY: 0 });
  const src = Math.round(p.src);
  const turns = Math.round(p.turns);
  const lines = useMemo(() => fieldLines(src, p.rad, p.len, turns), [src, p.rad, p.len, turns]);
  const { Zv, Rv } = viewOf(src, p.rad, p.len);
  const px = Math.max(-Zv, Math.min(Zv, p.probeX));
  const py = Math.max(-Rv, Math.min(Rv, p.probeY));

  // Field at the probe (T), horizontal and vertical components in the picture.
  let Bh = 0;
  let Bv = 0;
  let ideal = "";
  let note = "";
  const a = p.rad / 100;
  if (src === 0) {
    const r = Math.hypot(px, py) / 100;
    if (r > 0.002) {
      const B = (MU0 * p.I) / (2 * Math.PI * r);
      Bh = (-B * (py / 100)) / r;
      Bv = (B * (px / 100)) / r;
      ideal = `μ0I/(2πr) = ${sig(B * 1e6, 4)} μT at r = ${sig(r * 100, 3)} cm`;
    } else note = "probe is on the wire";
  } else {
    const zs = loopPositions(src, p.len, turns);
    const Ieach = src === 1 ? p.I : (p.I * turns) / zs.length;
    const rho = Math.abs(py) / 100;
    if (Math.abs(rho - a) < 0.0005 && (src === 1 ? Math.abs(px) < 0.05 : Math.abs(px) <= p.len / 2 + 0.05)) note = "probe is on the winding";
    for (const zi of zs) {
      const [bz, br] = loopB(a, Ieach, (px - zi) / 100, rho);
      Bh += bz;
      Bv += br * Math.sign(py || 1);
    }
    if (src === 1) {
      const z = px / 100;
      ideal = `on-axis formula μ0IR²/2(R²+z²)^3/2 = ${sig(((MU0 * p.I * a * a) / (2 * (a * a + z * z) ** 1.5)) * 1e6, 4)} μT${Math.abs(py) > 0.05 ? " (exact only on the axis)" : ""}`;
    } else {
      const nPerM = turns / (p.len / 100);
      ideal = `ideal μ0nI = ${sig(MU0 * nPerM * p.I * 1000, 4)} mT (n = ${sig(nPerM, 4)} /m)`;
    }
  }
  const Bmag = Math.hypot(Bh, Bv);
  const fmtB = (b: number) => (b >= 1e-3 ? `${sig(b * 1000, 4)} mT` : `${sig(b * 1e6, 4)} μT`);
  const fmtS = (b: number) => `${b < 0 ? "−" : ""}${fmtB(Math.abs(b))}`;

  const layout = (w: number, h: number) => {
    const scale = Math.min((w - 24) / (2 * Zv), (h - 24) / (2 * Rv));
    const ox = w / 2;
    const oy = h / 2;
    return { scale, ox, oy, X: (z: number) => ox + z * scale, Y: (y: number) => oy - y * scale };
  };

  return (
    <SimFrame
      title="Magnetic-field explorer"
      model="exact"
      height={400}
      assumptions={[
        "Steady currents in vacuum (or non-magnetic material); the wire is infinitely long and thin.",
        "Loop and solenoid fields are exact Biot–Savart fields of thin circular loops, using complete elliptic integrals. The solenoid is modelled as up to 60 equally spaced loops sharing N·I amp-turns, which ignores the helical pitch and the leads.",
        "Field lines are contours of the flux function ψ = ρA_φ at equal steps, so neighbouring lines enclose equal flux. In a cross-section through the axis this makes lines crowd near the axis less than the field strength alone would suggest (line spacing ∝ 1/(ρB)).",
        "Current flows out of the page at the top windings (⊙) and into it at the bottom (⊗), so the field inside points to the right. For the wire, current flows out of the page and B circles anticlockwise.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "|B| at the probe", value: note || fmtB(Bmag), accent: true },
        { label: "Components (→, ↑)", value: note ? "—" : `${fmtS(Bh)}, ${fmtS(Bv)}` },
        { label: "Ideal formula", value: ideal || "—" },
        { label: "Probe at", value: `(${sig(px, 3)}, ${sig(py, 3)}) cm` },
        ...(src === 2 ? [{ label: "Length / diameter", value: sig(p.len / (2 * p.rad), 3) }] : []),
      ]}
      onPointer={(sx, sy, w, h, kind) => {
        if (kind === "up") return;
        const L = layout(w, h);
        const z = (sx - L.ox) / L.scale;
        const y = (L.oy - sy) / L.scale;
        if (Math.abs(z) > Zv || Math.abs(y) > Rv) return;
        set("probeX", Math.round(z * 10) / 10);
        set("probeY", Math.round(y * 10) / 10);
      }}
      draw={(ctx, w, h) => {
        const L = layout(w, h);
        ctx.strokeStyle = INK.line2;
        ctx.strokeRect(L.X(-Zv), L.Y(Rv), 2 * Zv * L.scale, 2 * Rv * L.scale);
        ctx.save();
        ctx.strokeStyle = "rgba(157,182,212,.55)";
        ctx.lineWidth = 1;
        if (src === 0) {
          // Equal-flux circles: radii in geometric progression, since B ∝ 1/r.
          for (let r = 0.35; r < Math.hypot(Zv, Rv); r *= 1.45) {
            ctx.beginPath();
            ctx.arc(L.X(0), L.Y(0), r * L.scale, 0, 2 * Math.PI);
            ctx.stroke();
            arrow(ctx, L.X(0.0001) + r * L.scale, L.Y(0) + 3, L.X(0) + r * L.scale, L.Y(0) - 4, "rgba(157,182,212,.8)", 4);
          }
        } else {
          ctx.beginPath();
          for (const s of lines) {
            ctx.moveTo(L.X(s[0]), L.Y(s[1]));
            ctx.lineTo(L.X(s[2]), L.Y(s[3]));
          }
          ctx.stroke();
        }
        ctx.restore();
        // Conductors.
        const dot = (x: number, y: number, out: boolean) => {
          ctx.save();
          ctx.strokeStyle = INK.accent;
          ctx.fillStyle = INK.accent;
          ctx.beginPath();
          ctx.arc(L.X(x), L.Y(y), 4, 0, 2 * Math.PI);
          ctx.stroke();
          if (out) {
            ctx.beginPath();
            ctx.arc(L.X(x), L.Y(y), 1.3, 0, 2 * Math.PI);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.moveTo(L.X(x) - 2.6, L.Y(y) - 2.6);
            ctx.lineTo(L.X(x) + 2.6, L.Y(y) + 2.6);
            ctx.moveTo(L.X(x) + 2.6, L.Y(y) - 2.6);
            ctx.lineTo(L.X(x) - 2.6, L.Y(y) + 2.6);
            ctx.stroke();
          }
          ctx.restore();
        };
        if (src === 0) dot(0, 0, true);
        else {
          const nShow = src === 1 ? 1 : Math.min(turns, Math.max(2, Math.floor((p.len * L.scale) / 10)));
          const zs = src === 1 ? [0] : Array.from({ length: nShow }, (_, i) => -p.len / 2 + (p.len * (i + 0.5)) / nShow);
          for (const z of zs) {
            dot(z, p.rad, true);
            dot(z, -p.rad, false);
          }
          ctx.save();
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = INK.fg3;
          ctx.beginPath();
          ctx.moveTo(L.X(-Zv), L.Y(0));
          ctx.lineTo(L.X(Zv), L.Y(0));
          ctx.stroke();
          ctx.restore();
          label(ctx, "axis", L.X(-Zv) + 4, L.Y(0) - 4, INK.fg3);
        }
        // Amperian circle for the wire.
        if (src === 0 && Math.hypot(px, py) > 0.2) {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = INK.good;
          ctx.beginPath();
          ctx.arc(L.X(0), L.Y(0), Math.hypot(px, py) * L.scale, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
          label(ctx, "Amperian circle: B·2πr = μ0I", L.X(-Zv) + 4, L.Y(Rv) + 14, INK.good);
        }
        // Probe and its field direction.
        ctx.save();
        ctx.fillStyle = INK.fg;
        ctx.beginPath();
        ctx.arc(L.X(px), L.Y(py), 3.5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
        if (Bmag > 0 && !note) arrow(ctx, L.X(px), L.Y(py), L.X(px) + (28 * Bh) / Bmag, L.Y(py) - (28 * Bv) / Bmag, INK.fg, 6);
        label(ctx, "drag the probe · arrow shows B's direction", L.X(-Zv) + 4, L.Y(-Rv) - 6, INK.fg3);
      }}
    />
  );
}
