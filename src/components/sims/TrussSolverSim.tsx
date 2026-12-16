"use client";

import { SimFrame, useParams, label, arrow, INK, sig, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * Planar pin-jointed trusses solved by the method of joints: two equilibrium equations per
 * joint, assembled into one linear system for every member force and support reaction and
 * solved by Gaussian elimination. Tension positive.
 */

const SPECS: ParamSpec[] = [
  {
    key: "kind",
    label: "Truss",
    min: 0,
    max: 4,
    step: 1,
    options: [
      { value: 0, label: "Pratt bridge" },
      { value: 1, label: "Howe bridge" },
      { value: 2, label: "Warren bridge" },
      { value: 3, label: "Pratt roof" },
      { value: 4, label: "Wall bracket" },
    ],
  },
  { key: "height", label: "Truss height h", min: 1, max: 6, step: 0.5, unit: "m", format: (v) => `${v} m` },
  { key: "P", label: "Load per loaded joint P", min: 0, max: 100, step: 5, unit: "kN", format: (v) => `${v} kN` },
  { key: "all", label: "Loading", min: 0, max: 1, step: 1, options: [{ value: 0, label: "One joint" }, { value: 1, label: "Every loadable joint" }] },
  { key: "pos", label: "Loaded joint (one-joint case)", min: 0, max: 1, step: 0.05, format: (v) => `${Math.round(v * 100)}% along` },
];

export type MemberRole = "bottom chord" | "top chord" | "vertical" | "diagonal" | "end post" | "rafter";

export interface Truss {
  nodes: [number, number][];
  members: { a: number; b: number; role: MemberRole }[];
  /** Pin: x and y reactions; roller: y reaction only. */
  supports: { node: number; pin: boolean }[];
  /** Joints that can carry the applied load, left to right. */
  loadable: number[];
}

const PANEL = 2; // m

/** The preset trusses: bridges and the roof span 12 m (six or four panels); the bracket projects 6 m. */
export function buildTruss(kind: number, h: number): Truss {
  const nodes: [number, number][] = [];
  const members: Truss["members"] = [];
  const add = (a: number, b: number, role: MemberRole) => members.push({ a, b, role });
  if (kind === 0 || kind === 1) {
    const n = 6;
    for (let i = 0; i <= n; i++) nodes.push([i * PANEL, 0]); // B0..B6 → 0..6
    for (let i = 1; i < n; i++) nodes.push([i * PANEL, h]); // T1..T5 → 7..11
    const T = (i: number) => n + i;
    for (let i = 0; i < n; i++) add(i, i + 1, "bottom chord");
    for (let i = 1; i < n - 1; i++) add(T(i), T(i + 1), "top chord");
    add(0, T(1), "end post");
    add(n, T(n - 1), "end post");
    for (let i = 1; i < n; i++) add(i, T(i), "vertical");
    for (let i = 1; i < n - 1; i++) {
      const leftHalf = i < n / 2;
      // Pratt: diagonals slope down toward midspan (tension). Howe: the mirror image (compression).
      if (kind === 0) add(leftHalf ? T(i) : T(i + 1), leftHalf ? i + 1 : i, "diagonal");
      else add(leftHalf ? i : i + 1, leftHalf ? T(i + 1) : T(i), "diagonal");
    }
    return { nodes, members, supports: [{ node: 0, pin: true }, { node: n, pin: false }], loadable: [1, 2, 3, 4, 5] };
  }
  if (kind === 2) {
    const n = 6;
    for (let i = 0; i <= n; i++) nodes.push([i * PANEL, 0]); // 0..6
    for (let i = 0; i < n; i++) nodes.push([(i + 0.5) * PANEL, h]); // 7..12
    const T = (i: number) => n + 1 + i;
    for (let i = 0; i < n; i++) add(i, i + 1, "bottom chord");
    for (let i = 0; i < n - 1; i++) add(T(i), T(i + 1), "top chord");
    for (let i = 0; i < n; i++) {
      add(i, T(i), "diagonal");
      add(T(i), i + 1, "diagonal");
    }
    return { nodes, members, supports: [{ node: 0, pin: true }, { node: n, pin: false }], loadable: [1, 2, 3, 4, 5] };
  }
  if (kind === 3) {
    const a = 3;
    for (let i = 0; i <= 4; i++) nodes.push([i * a, 0]); // 0..4
    nodes.push([a, h / 2], [2 * a, h], [3 * a, h / 2]); // 5, 6 (apex), 7
    for (let i = 0; i < 4; i++) add(i, i + 1, "bottom chord");
    add(0, 5, "rafter");
    add(5, 6, "rafter");
    add(6, 7, "rafter");
    add(7, 4, "rafter");
    add(1, 5, "vertical");
    add(2, 6, "vertical");
    add(3, 7, "vertical");
    add(5, 2, "diagonal");
    add(7, 2, "diagonal");
    return { nodes, members, supports: [{ node: 0, pin: true }, { node: 4, pin: false }], loadable: [5, 6, 7] };
  }
  // Wall bracket: three panels projecting from two pins on a wall.
  for (let i = 0; i <= 3; i++) nodes.push([i * PANEL, 0]); // 0..3 bottom
  nodes.push([0, h], [PANEL, h], [2 * PANEL, h]); // 4..6 top
  for (let i = 0; i < 3; i++) add(i, i + 1, "bottom chord");
  add(4, 5, "top chord");
  add(5, 6, "top chord");
  add(1, 5, "vertical");
  add(2, 6, "vertical");
  add(4, 1, "diagonal");
  add(5, 2, "diagonal");
  add(6, 3, "diagonal");
  return { nodes, members, supports: [{ node: 0, pin: true }, { node: 4, pin: true }], loadable: [1, 2, 3] };
}

export interface TrussSolution {
  ok: boolean;
  /** Member forces, tension positive (kN). */
  forces: number[];
  /** Reaction components in support order: pin → [x, y], roller → [y]. */
  reactions: number[];
  m: number;
  r: number;
  j: number;
}

/** Method of joints as one linear system; loads are [node, Fx, Fy] in kN. */
export function solveTruss(t: Truss, loads: [number, number, number][]): TrussSolution {
  const j = t.nodes.length;
  const m = t.members.length;
  const r = t.supports.reduce((s, q) => s + (q.pin ? 2 : 1), 0);
  const nEq = 2 * j;
  const nUn = m + r;
  if (nEq !== nUn) return { ok: false, forces: [], reactions: [], m, r, j };
  const A = Array.from({ length: nEq }, () => new Float64Array(nUn + 1));
  t.members.forEach(({ a, b }, k) => {
    const [xa, ya] = t.nodes[a];
    const [xb, yb] = t.nodes[b];
    const L = Math.hypot(xb - xa, yb - ya);
    const ux = (xb - xa) / L;
    const uy = (yb - ya) / L;
    // A tension member pulls each end joint toward the other end.
    A[2 * a][k] += ux;
    A[2 * a + 1][k] += uy;
    A[2 * b][k] -= ux;
    A[2 * b + 1][k] -= uy;
  });
  let col = m;
  for (const s of t.supports) {
    if (s.pin) A[2 * s.node][col++] = 1;
    A[2 * s.node + 1][col++] = 1;
  }
  for (const [node, fx, fy] of loads) {
    A[2 * node][nUn] -= fx;
    A[2 * node + 1][nUn] -= fy;
  }
  // Gaussian elimination with partial pivoting.
  for (let c = 0; c < nUn; c++) {
    let piv = c;
    for (let i = c + 1; i < nEq; i++) if (Math.abs(A[i][c]) > Math.abs(A[piv][c])) piv = i;
    if (Math.abs(A[piv][c]) < 1e-10) return { ok: false, forces: [], reactions: [], m, r, j };
    [A[c], A[piv]] = [A[piv], A[c]];
    for (let i = 0; i < nEq; i++) {
      if (i === c) continue;
      const f = A[i][c] / A[c][c];
      if (f === 0) continue;
      for (let k = c; k <= nUn; k++) A[i][k] -= f * A[c][k];
    }
  }
  const x = Array.from({ length: nUn }, (_, i) => A[i][nUn] / A[i][i]);
  return { ok: true, forces: x.slice(0, m), reactions: x.slice(m), m, r, j };
}

export default function TrussSolverSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { kind: 0, height: 3, P: 20, all: 1, pos: 0.5 });
  const t = buildTruss(p.kind, p.height);
  const pick = t.loadable[Math.round(p.pos * (t.loadable.length - 1))];
  const loaded = p.all === 1 ? t.loadable : [pick];
  const loads: [number, number, number][] = loaded.map((n) => [n, 0, -p.P]);
  const sol = solveTruss(t, loads);
  const tol = 1e-6 * Math.max(p.P, 1);
  let iT = -1;
  let iC = -1;
  let zeros = 0;
  sol.forces.forEach((f, i) => {
    if (Math.abs(f) < tol) zeros++;
    if (f > tol && (iT < 0 || f > sol.forces[iT])) iT = i;
    if (f < -tol && (iC < 0 || f < sol.forces[iC])) iC = i;
  });
  const reactionText = (() => {
    if (!sol.ok) return "—";
    let k = 0;
    const parts: string[] = [];
    t.supports.forEach((s, i) => {
      const name = String.fromCharCode(65 + i);
      if (s.pin) {
        const rx = sol.reactions[k++];
        const ry = sol.reactions[k++];
        parts.push(`${name}: ${sig(Math.abs(rx) < tol ? 0 : rx, 3)}, ${sig(Math.abs(ry) < tol ? 0 : ry, 3)}`);
      } else parts.push(`${name}: ${sig(sol.reactions[k++], 3)}`);
    });
    return `${parts.join("; ")} kN (x, y)`;
  })();
  const xs = t.nodes.map((q) => q[0]);
  const ys = t.nodes.map((q) => q[1]);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMax = Math.max(...ys);

  return (
    <SimFrame
      title="Truss solver: method of joints"
      model="exact"
      height={400}
      assumptions={[
        "Pin-jointed, planar and statically determinate: each member is a two-force member carrying only tension or compression.",
        "Loads are applied only at joints; member self-weight is neglected.",
        "Every joint gives ΣFx = 0 and ΣFy = 0; the 2j equations are solved together for the m member forces and r reactions (m + r = 2j).",
        "Members are rigid for geometry: the forces are found on the undeformed shape (small deflections).",
        "Blue = tension, red = compression, dashed grey = zero-force member; line width is proportional to the force.",
      ]}
      specs={SPECS}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Members m, reactions r, joints j", value: `${sol.m} + ${sol.r} = ${sol.m + sol.r}, 2j = ${2 * sol.j}${sol.ok ? " (determinate)" : ""}` },
        { label: "Largest tension", value: iT >= 0 ? `${sig(sol.forces[iT], 4)} kN (${t.members[iT].role})` : "none", accent: true },
        { label: "Largest compression", value: iC >= 0 ? `${sig(-sol.forces[iC], 4)} kN (${t.members[iC].role})` : "none", accent: true },
        { label: "Zero-force members", value: sol.ok ? `${zeros}` : "—" },
        { label: "Reactions", value: reactionText },
      ]}
      draw={(ctx, w, h) => {
        const pad = 56;
        const sx = (w - 2 * pad) / (xMax - xMin);
        const sy = (h - 2 * pad - 20) / Math.max(yMax, 1);
        const s = Math.min(sx, sy * 1.6, 90);
        const ox = w / 2 - ((xMin + xMax) / 2) * s;
        const oy = h / 2 + (yMax / 2) * s + 10;
        const X = (x: number) => ox + x * s;
        const Y = (y: number) => oy - y * s;
        if (!sol.ok) {
          label(ctx, "Singular system: this truss is not stable as supported.", 16, 20, INK.bad);
          return;
        }
        const fMax = Math.max(...sol.forces.map(Math.abs), 1e-9);
        t.members.forEach(({ a, b }, i) => {
          const f = sol.forces[i];
          const [xa, ya] = t.nodes[a];
          const [xb, yb] = t.nodes[b];
          ctx.save();
          if (Math.abs(f) < tol) {
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = INK.fg3;
            ctx.lineWidth = 1;
          } else {
            ctx.strokeStyle = f > 0 ? INK.cool : INK.bad;
            ctx.lineWidth = 1 + (5 * Math.abs(f)) / fMax;
          }
          ctx.beginPath();
          ctx.moveTo(X(xa), Y(ya));
          ctx.lineTo(X(xb), Y(yb));
          ctx.stroke();
          ctx.restore();
          const mx = (X(xa) + X(xb)) / 2;
          const my = (Y(ya) + Y(yb)) / 2;
          const txt = Math.abs(f) < tol ? "0" : `${sig(Math.abs(f), 3)}${f > 0 ? "T" : "C"}`;
          ctx.save();
          ctx.font = INK.mono;
          const tw = ctx.measureText(txt).width;
          ctx.fillStyle = "rgba(14,14,14,.82)";
          ctx.fillRect(mx - tw / 2 - 2, my - 8, tw + 4, 12);
          ctx.restore();
          label(ctx, txt, mx, my + 1, Math.abs(f) < tol ? INK.fg3 : f > 0 ? INK.cool : INK.bad, "center");
        });
        for (const [x, y] of t.nodes) {
          ctx.fillStyle = INK.fg;
          ctx.beginPath();
          ctx.arc(X(x), Y(y), 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Supports
        t.supports.forEach(({ node, pin }) => {
          const [x, y] = t.nodes[node];
          ctx.strokeStyle = INK.line2;
          if (p.kind === 4) {
            ctx.beginPath();
            ctx.moveTo(X(x) - 4, Y(y) - 10);
            ctx.lineTo(X(x) - 4, Y(y) + 10);
            for (let k = -10; k < 10; k += 5) {
              ctx.moveTo(X(x) - 4, Y(y) + k);
              ctx.lineTo(X(x) - 9, Y(y) + k + 5);
            }
            ctx.stroke();
            return;
          }
          ctx.beginPath();
          ctx.moveTo(X(x), Y(y) + 3);
          ctx.lineTo(X(x) - 7, Y(y) + 14);
          ctx.lineTo(X(x) + 7, Y(y) + 14);
          ctx.closePath();
          ctx.stroke();
          if (!pin) {
            ctx.beginPath();
            ctx.moveTo(X(x) - 9, Y(y) + 18);
            ctx.lineTo(X(x) + 9, Y(y) + 18);
            ctx.stroke();
          }
        });
        // Loads
        for (const [n, , fy] of loads) {
          if (fy === 0) continue;
          const [x, y] = t.nodes[n];
          arrow(ctx, X(x), Y(y) + 6, X(x), Y(y) + 34, INK.fg, 6);
          label(ctx, `${p.P}`, X(x) + 4, Y(y) + 34, INK.fg2);
        }
        label(ctx, "Member forces in kN · T tension (blue) · C compression (red) · loads point down", 12, 16, INK.fg3);
      }}
    />
  );
}
