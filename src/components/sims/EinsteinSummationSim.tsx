"use client";

import { SimFrame, useParams, INK, type SimProps, type ParamSpec } from "./SimFrame";

/**
 * The summation convention unrolled: pick an index expression and the values of
 * its free indices; every term of the implied sum is written out with the numbers
 * of a fixed example and accumulated one by one.
 */

const SUB = ["₀", "₁", "₂", "₃"];
const a = [2, -1, 3];
const b = [1, 4, -2];
const x = [1, -2, 2];
const A = [
  [2, -1, 0],
  [1, 3, -2],
  [4, 0, 1],
];
const B = [
  [1, 2, 0],
  [0, -1, 3],
  [2, 1, 1],
];
/** Levi-Civita symbol for indices 1..3. */
const eps = (i: number, j: number, k: number) => ((i - j) * (j - k) * (k - i)) / 2;
const col = (v: number[]) => v.map((e) => [e]);
const n = (v: number) => (v < 0 ? `(−${-v})` : `${v}`);
const s = (v: number) => (v < 0 ? `−${-v}` : `${v}`);

interface Grid {
  title: string;
  values: number[][];
  hiRow?: number;
  hiCol?: number;
}

interface Term {
  label: string;
  symbols: string;
  numbers: string;
  value: number;
  /** Cells used: [grid index, row, column] (0-based). */
  cells: [number, number, number][];
}

interface Expr {
  name: string;
  free: string[];
  dummy: string;
  grids: (I: number, K: number) => Grid[];
  terms: (I: number, K: number) => Term[];
  meaning: (I: number, K: number) => string;
  check: (I: number, K: number) => number;
}

const R = [1, 2, 3];

const EXPRS: Expr[] = [
  {
    name: "aᵢbᵢ",
    free: [],
    dummy: "i",
    grids: () => [{ title: "a", values: col(a) }, { title: "b", values: col(b) }],
    terms: () =>
      R.map((i) => ({
        label: `i = ${i}`,
        symbols: `a${SUB[i]}b${SUB[i]}`,
        numbers: `${n(a[i - 1])} × ${n(b[i - 1])}`,
        value: a[i - 1] * b[i - 1],
        cells: [[0, i - 1, 0], [1, i - 1, 0]],
      })),
    meaning: () => "a · b",
    check: () => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  },
  {
    name: "Aᵢⱼxⱼ",
    free: ["i"],
    dummy: "j",
    grids: (I) => [{ title: "A", values: A, hiRow: I - 1 }, { title: "x", values: col(x) }],
    terms: (I) =>
      R.map((j) => ({
        label: `j = ${j}`,
        symbols: `A${SUB[I]}${SUB[j]}x${SUB[j]}`,
        numbers: `${n(A[I - 1][j - 1])} × ${n(x[j - 1])}`,
        value: A[I - 1][j - 1] * x[j - 1],
        cells: [[0, I - 1, j - 1], [1, j - 1, 0]],
      })),
    meaning: (I) => `(Ax)${SUB[I]}, row ${I} of A dotted with x`,
    check: (I) => A[I - 1].reduce((acc, v, j) => acc + v * x[j], 0),
  },
  {
    name: "Aᵢᵢ",
    free: [],
    dummy: "i",
    grids: () => [{ title: "A", values: A }],
    terms: () =>
      R.map((i) => ({
        label: `i = ${i}`,
        symbols: `A${SUB[i]}${SUB[i]}`,
        numbers: n(A[i - 1][i - 1]),
        value: A[i - 1][i - 1],
        cells: [[0, i - 1, i - 1]],
      })),
    meaning: () => "tr A, the sum of the diagonal",
    check: () => A[0][0] + A[1][1] + A[2][2],
  },
  {
    name: "δᵢⱼaⱼ",
    free: ["i"],
    dummy: "j",
    grids: (I) => [{ title: "δ", values: R.map((r) => R.map((c) => (r === c ? 1 : 0))), hiRow: I - 1 }, { title: "a", values: col(a) }],
    terms: (I) =>
      R.map((j) => ({
        label: `j = ${j}`,
        symbols: `δ${SUB[I]}${SUB[j]}a${SUB[j]}`,
        numbers: `${I === j ? 1 : 0} × ${n(a[j - 1])}`,
        value: (I === j ? 1 : 0) * a[j - 1],
        cells: [[0, I - 1, j - 1], [1, j - 1, 0]],
      })),
    meaning: (I) => `a${SUB[I]}: δ swaps j for ${I}`,
    check: (I) => a[I - 1],
  },
  {
    name: "εᵢⱼₖaⱼbₖ",
    free: ["i"],
    dummy: "j, k",
    grids: (I) => [{ title: `ε${SUB[I]}ⱼₖ (j ↓, k →)`, values: R.map((j) => R.map((k) => eps(I, j, k))) }, { title: "a", values: col(a) }, { title: "b", values: col(b) }],
    terms: (I) =>
      R.flatMap((j) =>
        R.map((k) => {
          const e = eps(I, j, k);
          return {
            label: `j = ${j}, k = ${k}`,
            symbols: `ε${SUB[I]}${SUB[j]}${SUB[k]}a${SUB[j]}b${SUB[k]}`,
            numbers: e === 0 ? "0 × …" : `${n(e)} × ${n(a[j - 1])} × ${n(b[k - 1])}`,
            value: e * a[j - 1] * b[k - 1],
            cells: [[0, j - 1, k - 1], [1, j - 1, 0], [2, k - 1, 0]],
          };
        }),
      ),
    meaning: (I) => {
      const [j, k] = I === 1 ? [2, 3] : I === 2 ? [3, 1] : [1, 2];
      return `(a × b)${SUB[I]} = a${SUB[j]}b${SUB[k]} − a${SUB[k]}b${SUB[j]}`;
    },
    check: (I) => {
      const [j, k] = I === 1 ? [2, 3] : I === 2 ? [3, 1] : [1, 2];
      return a[j - 1] * b[k - 1] - a[k - 1] * b[j - 1];
    },
  },
  {
    name: "AᵢⱼBⱼₖ",
    free: ["i", "k"],
    dummy: "j",
    grids: (I, K) => [{ title: "A", values: A, hiRow: I - 1 }, { title: "B", values: B, hiCol: K - 1 }],
    terms: (I, K) =>
      R.map((j) => ({
        label: `j = ${j}`,
        symbols: `A${SUB[I]}${SUB[j]}B${SUB[j]}${SUB[K]}`,
        numbers: `${n(A[I - 1][j - 1])} × ${n(B[j - 1][K - 1])}`,
        value: A[I - 1][j - 1] * B[j - 1][K - 1],
        cells: [[0, I - 1, j - 1], [1, j - 1, K - 1]],
      })),
    meaning: (I, K) => `(AB)${SUB[I]}${SUB[K]}, row ${I} of A dotted with column ${K} of B`,
    check: (I, K) => A[I - 1].reduce((acc, v, j) => acc + v * B[j][K - 1], 0),
  },
];

const SPECS: ParamSpec[] = [
  { key: "expr", label: "Expression", min: 0, max: EXPRS.length - 1, step: 1, options: EXPRS.map((e, i) => ({ value: i, label: e.name })) },
  { key: "i", label: "Free index i", min: 1, max: 3, step: 1, format: (v) => `i = ${v}` },
  { key: "k", label: "Free index k", min: 1, max: 3, step: 1, format: (v) => `k = ${v}` },
];

const font = (px: number) => `${px}px "JetBrains Mono Variable", ui-monospace, monospace`;
const STEP = 1.1; // seconds per term

export default function EinsteinSummationSim({ params, locked, compact }: SimProps) {
  const [p, set] = useParams(SPECS, params, { expr: 4, i: 1, k: 1 });
  const E = EXPRS[Math.max(0, Math.min(EXPRS.length - 1, Math.round(p.expr)))];
  const I = Math.max(1, Math.min(3, Math.round(p.i)));
  const K = Math.max(1, Math.min(3, Math.round(p.k)));
  const grids = E.grids(I, K);
  const terms = E.terms(I, K);
  const total = terms.reduce((acc, t) => acc + t.value, 0);
  const nonzero = terms.filter((t) => t.value !== 0).length;
  const freeText = E.free.length === 0 ? "none: the result is a scalar" : E.free.map((f) => `${f} = ${f === "i" ? I : K}`).join(", ");

  return (
    <SimFrame
      title={`Summation convention: ${E.name}`}
      model="exact"
      assumptions={[
        "A repeated (dummy) index is summed from 1 to 3; an index that appears once (free) is fixed by the controls and labels the component being computed.",
        "Fixed example data: a = (2, −1, 3), b = (1, 4, −2), x = (1, −2, 2), A = [[2, −1, 0], [1, 3, −2], [4, 0, 1]], B = [[1, 2, 0], [0, −1, 3], [2, 1, 1]].",
        "ε_ijk is +1 for (1, 2, 3) and its cyclic shifts, −1 for the other orders, and 0 when any index repeats.",
      ]}
      specs={SPECS.filter((sp) => sp.key === "expr" || E.free.includes(sp.key))}
      params={p}
      onParam={set}
      locked={locked}
      compact={compact}
      readouts={[
        { label: "Free indices", value: freeText },
        { label: "Summed indices", value: E.dummy },
        { label: "Terms, nonzero", value: `${terms.length}, ${nonzero}` },
        { label: "Result", value: s(total), accent: true },
        { label: "Same as", value: `${E.meaning(I, K)} = ${s(E.check(I, K))}` },
      ]}
      draw={(ctx, w, _h, t) => {
        const fs = w < 480 ? 10 : 12;
        const cycle = terms.length + 3;
        const stepIdx = Math.floor(t / STEP) % cycle;
        const cur = Math.min(stepIdx, terms.length); // == terms.length: finished
        const pad = 16;

        // Header
        ctx.font = font(fs + 6);
        ctx.fillStyle = INK.fg;
        ctx.textAlign = "left";
        ctx.fillText(E.name, pad, 30);
        const wName = ctx.measureText(E.name).width;
        ctx.font = font(fs);
        ctx.fillStyle = INK.accent;
        ctx.fillText(E.free.length ? `free: ${freeText}` : "free: none", pad + wName + 18, 22);
        ctx.fillStyle = INK.cool;
        ctx.fillText(`summed over: ${E.dummy} = 1, 2, 3`, pad + wName + 18, 37);

        // Operand grids
        const cw = fs * 2.6;
        const ch = fs * 2;
        const gap = fs * 3;
        const widths = grids.map((g) => g.values[0].length * cw);
        const totalW = widths.reduce((acc, v) => acc + v, 0) + gap * (grids.length - 1);
        let gx = Math.max(pad + 14, (w - totalW) / 2);
        const gy = 70;
        const current = cur < terms.length ? terms[cur] : null;
        grids.forEach((g, gi) => {
          ctx.font = font(fs);
          ctx.fillStyle = INK.fg2;
          ctx.textAlign = "left";
          ctx.fillText(g.title, gx, gy - 8);
          g.values.forEach((row, r) =>
            row.forEach((v, c) => {
              const X = gx + c * cw;
              const Y = gy + r * ch;
              const used = current?.cells.some(([gg, rr, cc]) => gg === gi && rr === r && cc === c);
              if (g.hiRow === r || g.hiCol === c) {
                ctx.fillStyle = "rgba(232,180,126,.1)";
                ctx.fillRect(X, Y, cw, ch);
              }
              if (used) {
                ctx.fillStyle = "rgba(232,180,126,.42)";
                ctx.fillRect(X, Y, cw, ch);
              }
              ctx.strokeStyle = used ? INK.accent : INK.line2;
              ctx.strokeRect(X + 0.5, Y + 0.5, cw - 1, ch - 1);
              ctx.fillStyle = used ? INK.fg : v === 0 ? INK.fg3 : INK.fg2;
              ctx.textAlign = "center";
              ctx.fillText(s(v), X + cw / 2, Y + ch / 2 + fs * 0.35);
            }),
          );
          // index labels
          ctx.fillStyle = INK.fg3;
          ctx.font = font(fs - 2);
          g.values.forEach((_, r) => {
            ctx.textAlign = "right";
            ctx.fillText(`${r + 1}`, gx - 4, gy + r * ch + ch / 2 + 3);
          });
          gx += widths[gi] + gap;
        });

        // Term-by-term expansion
        const top = gy + 3 * ch + 28;
        const lh = fs + 6;
        let run = 0;
        ctx.textAlign = "left";
        terms.forEach((term, k) => {
          const Y = top + k * lh;
          const done = k < cur;
          const isCur = k === cur;
          if (done || isCur) run += term.value;
          ctx.font = font(fs);
          ctx.fillStyle = isCur ? INK.accent : done ? (term.value === 0 ? INK.fg3 : INK.fg) : "rgba(242,241,238,.22)";
          ctx.fillText(`${term.label}:`, pad, Y);
          ctx.fillText(`${term.symbols} = ${term.numbers} = ${s(term.value)}`, pad + fs * 9.5, Y);
          if (isCur || (done && k === terms.length - 1)) {
            ctx.textAlign = "right";
            ctx.fillText(`running sum ${s(run)}`, w - pad, Y);
            ctx.textAlign = "left";
          }
        });
        const Y = top + terms.length * lh + 8;
        ctx.strokeStyle = INK.line2;
        ctx.beginPath();
        ctx.moveTo(pad, Y - lh + 4);
        ctx.lineTo(w - pad, Y - lh + 4);
        ctx.stroke();
        ctx.font = font(fs + 1);
        ctx.fillStyle = cur === terms.length ? INK.accent : INK.fg3;
        ctx.fillText(`${E.name} = ${cur === terms.length ? s(total) : "…"}`, pad, Y + 4);
        if (cur === terms.length) {
          ctx.textAlign = "right";
          ctx.fillStyle = INK.fg2;
          ctx.fillText(`${nonzero} of ${terms.length} terms nonzero`, w - pad, Y + 4);
        }
        ctx.textAlign = "left";
      }}
    />
  );
}
