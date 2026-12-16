/**
 * Numerical-analysis kernels shared by the Batch S instruments: root-finding
 * iterations, polynomial and spline interpolation, gradient-based
 * minimisation, and three-grid convergence studies. Pure functions, no DOM.
 */

// ---------------------------------------------------------------------------
// Root finding
// ---------------------------------------------------------------------------

export interface RootProblem {
  label: string;
  f: (x: number) => number;
  df: (x: number) => number;
  /** The root the methods are aimed at (for error readouts). */
  root: number;
  /** Plot window. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  note: string;
}

export const ROOT_PROBLEMS: RootProblem[] = [
  {
    label: "x³ − 2x − 5",
    f: (x) => x ** 3 - 2 * x - 5,
    df: (x) => 3 * x * x - 2,
    root: 2.0945514815423265,
    x0: -1, x1: 4, y0: -12, y1: 30,
    note: "Newton's own example (1669): a simple root, so Newton converges quadratically once close.",
  },
  {
    label: "cos x − x",
    f: (x) => Math.cos(x) - x,
    df: (x) => -Math.sin(x) - 1,
    root: 0.7390851332151607,
    x0: -1, x1: 3, y0: -4, y1: 2,
    note: "A transcendental equation with no closed-form root.",
  },
  {
    label: "(x − 1)² (double root)",
    f: (x) => (x - 1) ** 2,
    df: (x) => 2 * (x - 1),
    root: 1,
    x0: -1, x1: 3, y0: -1, y1: 4,
    note: "A double root: no sign change, so bisection cannot start, and Newton only halves the error each step.",
  },
  {
    label: "arctan x",
    f: (x) => Math.atan(x),
    df: (x) => 1 / (1 + x * x),
    root: 0,
    x0: -6, x1: 6, y0: -1.8, y1: 1.8,
    note: "Newton overshoots and diverges if it starts with |x₀| above about 1.3917.",
  },
  {
    label: "x³ − 2x + 2",
    f: (x) => x ** 3 - 2 * x + 2,
    df: (x) => 3 * x * x - 2,
    root: -1.7692923542386314,
    x0: -3, x1: 2.5, y0: -8, y1: 10,
    note: "From x₀ = 0 Newton cycles 0 → 1 → 0 for ever; the real root is near −1.769.",
  },
];

export type RootMethod = 0 | 1 | 2;
export const ROOT_METHOD_NAMES = ["Bisection", "Newton–Raphson", "Secant"];

export interface RootRun {
  /** Iterates x₀, x₁, … (for bisection, the successive midpoints). */
  xs: number[];
  /** Bisection brackets [a, b] before each midpoint. */
  brackets: [number, number][];
  /** Why the run stopped early, if it did. */
  stop?: string;
}

/**
 * Run `steps` iterations of a method. Bisection uses [a, b] as the bracket,
 * Newton starts from a, the secant method from the pair (a, b).
 */
export function runRoot(pb: RootProblem, method: RootMethod, a: number, b: number, steps: number): RootRun {
  const xs: number[] = [];
  const brackets: [number, number][] = [];
  if (method === 0) {
    let lo = Math.min(a, b);
    let hi = Math.max(a, b);
    let flo = pb.f(lo);
    if (flo * pb.f(hi) > 0) return { xs, brackets, stop: "f(a) and f(b) have the same sign: no bracket, bisection cannot start." };
    for (let k = 0; k < steps; k++) {
      brackets.push([lo, hi]);
      const m = 0.5 * (lo + hi);
      xs.push(m);
      const fm = pb.f(m);
      if (fm === 0) return { xs, brackets, stop: "Landed exactly on the root." };
      if (flo * fm < 0) hi = m;
      else {
        lo = m;
        flo = fm;
      }
    }
    return { xs, brackets };
  }
  if (method === 1) {
    let x = a;
    xs.push(x);
    for (let k = 0; k < steps; k++) {
      const d = pb.df(x);
      if (d === 0 || !Number.isFinite(d)) return { xs, brackets, stop: "f′(x) = 0: the tangent is horizontal and Newton's step is undefined." };
      x = x - pb.f(x) / d;
      if (!Number.isFinite(x) || Math.abs(x) > 1e6) return { xs, brackets, stop: "The iterates ran off to infinity: divergence." };
      xs.push(x);
      if (pb.f(x) === 0) break;
    }
    return { xs, brackets };
  }
  let xPrev = a;
  let x = b;
  xs.push(xPrev, x);
  for (let k = 0; k < steps; k++) {
    const fx = pb.f(x);
    const fp = pb.f(xPrev);
    if (fx === fp) return { xs, brackets, stop: fx === 0 ? undefined : "f(x₀) = f(x₁): the secant line is horizontal." };
    const xn = x - (fx * (x - xPrev)) / (fx - fp);
    if (!Number.isFinite(xn) || Math.abs(xn) > 1e6) return { xs, brackets, stop: "The iterates ran off to infinity: divergence." };
    xPrev = x;
    x = xn;
    xs.push(x);
    if (pb.f(x) === 0) break;
  }
  return { xs, brackets };
}

/** Observed order from three successive errors: p ≈ ln(e₂/e₁)/ln(e₁/e₀). */
export function observedOrder(e0: number, e1: number, e2: number): number {
  if (!(e0 > 0 && e1 > 0 && e2 > 0) || e0 === e1) return NaN;
  return Math.log(e2 / e1) / Math.log(e1 / e0);
}

// ---------------------------------------------------------------------------
// Interpolation on [−1, 1]
// ---------------------------------------------------------------------------

export interface InterpTarget {
  label: string;
  f: (x: number) => number;
  y0: number;
  y1: number;
}

export const INTERP_TARGETS: InterpTarget[] = [
  { label: "Runge 1/(1 + 25x²)", f: (x) => 1 / (1 + 25 * x * x), y0: -0.6, y1: 1.4 },
  { label: "sin(πx)", f: (x) => Math.sin(Math.PI * x), y0: -1.6, y1: 1.6 },
  { label: "eˣ", f: (x) => Math.exp(x), y0: -0.2, y1: 3.2 },
  { label: "|x|", f: (x) => Math.abs(x), y0: -0.5, y1: 1.5 },
  { label: "step (tanh 20x)", f: (x) => Math.tanh(20 * x), y0: -1.8, y1: 1.8 },
];

/** n equispaced nodes on [−1, 1], including both ends (n ≥ 2). */
export function equispacedNodes(n: number): number[] {
  return Array.from({ length: n }, (_, k) => -1 + (2 * k) / (n - 1));
}

/** n Chebyshev points (zeros of T_n) on [−1, 1], in increasing order. */
export function chebyshevNodes(n: number): number[] {
  return Array.from({ length: n }, (_, k) => -Math.cos(((2 * k + 1) * Math.PI) / (2 * n)));
}

/** Barycentric weights for polynomial interpolation through the nodes xs. */
export function baryWeights(xs: number[]): number[] {
  return xs.map((xj, j) => {
    let w = 1;
    for (let k = 0; k < xs.length; k++) if (k !== j) w *= xj - xs[k];
    return 1 / w;
  });
}

/** Evaluate the interpolating polynomial (barycentric form, second kind). */
export function baryEval(xs: number[], ys: number[], w: number[], x: number): number {
  let num = 0;
  let den = 0;
  for (let j = 0; j < xs.length; j++) {
    const d = x - xs[j];
    if (d === 0) return ys[j];
    const t = w[j] / d;
    num += t * ys[j];
    den += t;
  }
  return num / den;
}

/** Piecewise-linear interpolation through sorted nodes; constant outside. */
export function linearEval(xs: number[], ys: number[], x: number): number {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0;
  while (i < n - 2 && x > xs[i + 1]) i++;
  const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
  return ys[i] + t * (ys[i + 1] - ys[i]);
}

/**
 * Second derivatives M of the natural cubic spline (M₀ = M_{n−1} = 0) through
 * sorted nodes, from the tridiagonal system solved by the Thomas algorithm.
 */
export function naturalSplineM(xs: number[], ys: number[]): number[] {
  const n = xs.length;
  const M = new Array<number>(n).fill(0);
  if (n < 3) return M;
  const m = n - 2;
  const a = new Array<number>(m).fill(0);
  const b = new Array<number>(m).fill(0);
  const c = new Array<number>(m).fill(0);
  const d = new Array<number>(m).fill(0);
  for (let i = 1; i <= m; i++) {
    const h0 = xs[i] - xs[i - 1];
    const h1 = xs[i + 1] - xs[i];
    a[i - 1] = h0;
    b[i - 1] = 2 * (h0 + h1);
    c[i - 1] = h1;
    d[i - 1] = 6 * ((ys[i + 1] - ys[i]) / h1 - (ys[i] - ys[i - 1]) / h0);
  }
  for (let i = 1; i < m; i++) {
    const w = a[i] / b[i - 1];
    b[i] -= w * c[i - 1];
    d[i] -= w * d[i - 1];
  }
  M[m] = d[m - 1] / b[m - 1];
  for (let i = m - 2; i >= 0; i--) M[i + 1] = (d[i] - c[i] * M[i + 2]) / b[i];
  return M;
}

export function splineEval(xs: number[], ys: number[], M: number[], x: number): number {
  const n = xs.length;
  let i = 0;
  while (i < n - 2 && x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const A = xs[i + 1] - x;
  const B = x - xs[i];
  return (M[i] * A ** 3 + M[i + 1] * B ** 3) / (6 * h) + (ys[i] / h - (M[i] * h) / 6) * A + (ys[i + 1] / h - (M[i + 1] * h) / 6) * B;
}

/** Nodal polynomial |w(x)| = |∏(x − xᵢ)|, the node-dependent factor of the interpolation error. */
export function nodalPoly(xs: number[], x: number): number {
  let p = 1;
  for (const xi of xs) p *= x - xi;
  return Math.abs(p);
}

// ---------------------------------------------------------------------------
// Minimisation in two variables
// ---------------------------------------------------------------------------

export interface Objective {
  label: string;
  f: (x: number, y: number) => number;
  grad: (x: number, y: number) => [number, number];
  /** Hessian [fxx, fxy, fyy]. */
  hess: (x: number, y: number) => [number, number, number];
  min: [number, number];
  fmin: number;
  box: [number, number, number, number];
  start: [number, number];
}

export function objectives(kappa: number): Objective[] {
  return [
    {
      label: `Quadratic bowl, κ = ${kappa}`,
      f: (x, y) => 0.5 * (x * x + kappa * y * y),
      grad: (x, y) => [x, kappa * y],
      hess: () => [1, 0, kappa],
      min: [0, 0],
      fmin: 0,
      box: [-3, 3, -2, 2],
      start: [-2.5, 1.5],
    },
    {
      label: "Rosenbrock (1 − x)² + 100(y − x²)²",
      f: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
      grad: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)],
      hess: (x, y) => [2 - 400 * (y - x * x) + 800 * x * x, -400 * x, 200],
      min: [1, 1],
      fmin: 0,
      box: [-2, 2, -1, 3],
      start: [-1.2, 1],
    },
    {
      label: "Double well (x² − 1)² + y²",
      f: (x, y) => (x * x - 1) ** 2 + y * y,
      grad: (x, y) => [4 * x * (x * x - 1), 2 * y],
      hess: (x) => [12 * x * x - 4, 0, 2],
      min: [1, 0],
      fmin: 0,
      box: [-2, 2, -1.5, 1.5],
      start: [0.3, 1.2],
    },
  ];
}

export const OPT_METHOD_NAMES = ["Gradient descent, fixed step α", "Gradient descent, backtracking line search", "Newton's method"];

export interface OptRun {
  path: [number, number][];
  stop?: string;
}

/** Iterate a minimisation method from a start point. */
export function runOpt(ob: Objective, method: number, alpha: number, start: [number, number], steps: number): OptRun {
  const path: [number, number][] = [start];
  let [x, y] = start;
  for (let k = 0; k < steps; k++) {
    const [gx, gy] = ob.grad(x, y);
    if (Math.hypot(gx, gy) < 1e-12) return { path, stop: "Gradient is zero: a stationary point." };
    let nx: number;
    let ny: number;
    if (method === 0) {
      nx = x - alpha * gx;
      ny = y - alpha * gy;
    } else if (method === 1) {
      // Armijo backtracking from a unit step: halve until f drops by at least 10⁻⁴·t·|∇f|².
      const f0 = ob.f(x, y);
      const g2 = gx * gx + gy * gy;
      let t = 1;
      while (ob.f(x - t * gx, y - t * gy) > f0 - 1e-4 * t * g2 && t > 1e-12) t *= 0.5;
      nx = x - t * gx;
      ny = y - t * gy;
    } else {
      const [a, b, c] = ob.hess(x, y);
      const det = a * c - b * b;
      if (Math.abs(det) < 1e-14) return { path, stop: "The Hessian is singular: Newton's step is undefined." };
      nx = x - (c * gx - b * gy) / det;
      ny = y - (-b * gx + a * gy) / det;
    }
    if (!Number.isFinite(nx) || !Number.isFinite(ny) || Math.hypot(nx, ny) > 1e6) return { path, stop: "The iterates blew up: the step is too large for this curvature." };
    x = nx;
    y = ny;
    path.push([x, y]);
  }
  return { path };
}

// ---------------------------------------------------------------------------
// Grid-convergence studies on problems with known answers
// ---------------------------------------------------------------------------

export interface ConvProblem {
  label: string;
  /** Formal order of accuracy of the method on smooth data. */
  formal: number;
  exact: number;
  /** Length of the domain, so that h = length/N. */
  length: number;
  /** The computed quantity with N cells or steps. */
  run: (N: number) => number;
  note: string;
}

function trapezoid(f: (x: number) => number, a: number, b: number, N: number) {
  const h = (b - a) / N;
  let s = 0.5 * (f(a) + f(b));
  for (let i = 1; i < N; i++) s += f(a + i * h);
  return s * h;
}

function simpson(f: (x: number) => number, a: number, b: number, N: number) {
  const n = N % 2 === 0 ? N : N + 1;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

export const CONV_PROBLEMS: ConvProblem[] = [
  { label: "Trapezoid rule, ∫₀^π sin x dx", formal: 2, exact: 2, length: Math.PI, run: (N) => trapezoid(Math.sin, 0, Math.PI, N), note: "Smooth integrand: second order." },
  { label: "Simpson's rule, ∫₀¹ eˣ dx", formal: 4, exact: Math.E - 1, length: 1, run: (N) => simpson(Math.exp, 0, 1, N), note: "Fourth order; on very fine grids round-off eventually wins." },
  {
    label: "Forward Euler, y′ = −y, y(1)",
    formal: 1,
    exact: Math.exp(-1),
    length: 1,
    run: (N) => Math.pow(1 - 1 / N, N),
    note: "First order in the step size.",
  },
  {
    label: "Midpoint RK2, y′ = −y, y(1)",
    formal: 2,
    exact: Math.exp(-1),
    length: 1,
    run: (N) => {
      const h = 1 / N;
      return Math.pow(1 - h + (h * h) / 2, N);
    },
    note: "Second order.",
  },
  { label: "Trapezoid rule, ∫₀¹ √x dx", formal: 2, exact: 2 / 3, length: 1, run: (N) => trapezoid(Math.sqrt, 0, 1, N), note: "√x has an infinite slope at 0, so the observed order is 1.5, not 2." },
];

export interface ThreeGrid {
  /** f₁ fine, f₂ medium, f₃ coarse. */
  f1: number;
  f2: number;
  f3: number;
  /** Convergence ratio R = ε₂₁/ε₃₂ (0 < R < 1 monotone, −1 < R < 0 oscillatory, |R| > 1 divergent). */
  R: number;
  p: number;
  ext: number;
  /** Fine-grid GCI as a fraction, with safety factor 1.25. */
  gci21: number;
  gci32: number;
  /** Asymptotic-range check GCI₃₂/(rᵖ·GCI₂₁), ≈ 1 in the asymptotic range. */
  asym: number;
}

/** The Roache/Celik three-grid procedure for a constant refinement ratio r. */
export function threeGrid(f1: number, f2: number, f3: number, r: number, Fs = 1.25): ThreeGrid {
  const e21 = f2 - f1;
  const e32 = f3 - f2;
  const R = e21 / e32;
  const p = Math.log(Math.abs(e32 / e21)) / Math.log(r);
  const rp = Math.pow(r, p);
  const ext = f1 + (f1 - f2) / (rp - 1);
  const gci21 = (Fs * Math.abs(e21 / f1)) / (rp - 1);
  const gci32 = (Fs * Math.abs(e32 / f2)) / (rp - 1);
  return { f1, f2, f3, R, p, ext, gci21, gci32, asym: gci32 / (rp * gci21) };
}
