/**
 * Marching squares on a structured (possibly curvilinear) grid of ni × nj nodes.
 * Contours are drawn at levels offset + k·step. Values stored row by row: vals[j·ni + i].
 *
 * - period: the field is multivalued with this period (a logarithm's branch cut);
 *   each cell's corner values are unwrapped to the first corner before contouring.
 *   Only levels invariant under the period (period a multiple of step) stay consistent.
 * - maxSpan: cells whose values span more than this are skipped (lines crowd near singularities).
 * - valid: optional node mask; a cell is drawn only if all four nodes are valid.
 * - cellOk: optional per-cell test, e.g. to skip cells straddling a wall.
 */
export interface ContourOptions {
  step: number;
  offset?: number;
  period?: number;
  maxSpan?: number;
  valid?: Uint8Array;
  cellOk?: (i: number, j: number) => boolean;
}

export interface ContourSet {
  /** Segment endpoints x0, y0, x1, y1 in the coordinates returned by pos. */
  segs: number[];
  /** Level index k of each segment. */
  level: number[];
}

export function contour(vals: Float64Array, ni: number, nj: number, pos: (i: number, j: number) => [number, number], o: ContourOptions): ContourSet {
  const { step, offset = 0, period = 0, maxSpan = Infinity, valid, cellOk } = o;
  const segs: number[] = [];
  const level: number[] = [];
  const v = [0, 0, 0, 0];
  const pts: number[] = [];
  for (let j = 0; j < nj - 1; j++)
    for (let i = 0; i < ni - 1; i++) {
      const ids = [j * ni + i, j * ni + i + 1, (j + 1) * ni + i + 1, (j + 1) * ni + i];
      if (valid && (!valid[ids[0]] || !valid[ids[1]] || !valid[ids[2]] || !valid[ids[3]])) continue;
      if (cellOk && !cellOk(i, j)) continue;
      let finite = true;
      for (let c = 0; c < 4; c++) {
        v[c] = vals[ids[c]];
        if (!Number.isFinite(v[c])) finite = false;
        else if (period > 0 && c > 0) v[c] += period * Math.round((v[0] - v[c]) / period);
      }
      if (!finite) continue;
      const lo = Math.min(v[0], v[1], v[2], v[3]);
      const hi = Math.max(v[0], v[1], v[2], v[3]);
      if (hi - lo > maxSpan) continue;
      const k0 = Math.ceil((lo - offset) / step);
      const k1 = Math.floor((hi - offset) / step);
      if (k1 < k0) continue;
      const P = [pos(i, j), pos(i + 1, j), pos(i + 1, j + 1), pos(i, j + 1)];
      for (let k = k0; k <= k1; k++) {
        const L = offset + k * step;
        pts.length = 0;
        for (let e = 0; e < 4; e++) {
          const a = v[e];
          const b = v[(e + 1) % 4];
          if (a < L !== b < L) {
            const t = (L - a) / (b - a);
            const A = P[e];
            const B = P[(e + 1) % 4];
            pts.push(A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1]));
          }
        }
        if (pts.length >= 4) {
          segs.push(pts[0], pts[1], pts[2], pts[3]);
          level.push(k);
        }
        if (pts.length === 8) {
          segs.push(pts[4], pts[5], pts[6], pts[7]);
          level.push(k);
        }
      }
    }
  return { segs, level };
}

/** Stroke all segments of a contour set, optionally only those whose level passes a filter. */
export function strokeSegments(ctx: CanvasRenderingContext2D, set: ContourSet, color: string, width = 1, keep?: (k: number) => boolean) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  const s = set.segs;
  for (let n = 0; n < set.level.length; n++) {
    if (keep && !keep(set.level[n])) continue;
    ctx.moveTo(s[4 * n], s[4 * n + 1]);
    ctx.lineTo(s[4 * n + 2], s[4 * n + 3]);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
}

/** A "nice" step (1, 2 or 5 × 10ⁿ) close to the given value. */
export function niceStep(raw: number) {
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag;
}
