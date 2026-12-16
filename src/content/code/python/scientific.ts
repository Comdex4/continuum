import type { CodeExercise, CodeLesson, Forbid } from "../types";
import { md } from "../md";

/**
 * Scientific Python: NumPy, Matplotlib and SciPy for engineering work, from
 * arrays to the finite-difference and iterative solvers behind CFD, with a
 * MATLAB phrasebook.
 *
 * The packages load in the browser sandbox the first time code imports them
 * (src/lib/code/packages.ts). As in the other courses, every exercise,
 * reference solution and lesson example runs in CI
 * (tests/unit/code-content.test.ts).
 *
 * A picture can't be compared, so plotting exercises ship a small `check`
 * function in their starter that reports what the figure contains (labels,
 * scales, the plotted data); learners leave it as it is.
 */

const NO_LOOPS: Forbid = { pattern: "\\b(for|while)\\b", message: "Use whole-array NumPy operations here: no for or while (comprehensions included)." };

/** Exact solution of u_t = u_xx on [0, 1] from sin(pi x) with zero ends. */
const heatExact = (nx: number, t: number) => Array.from({ length: nx }, (_, i) => (i === 0 || i === nx - 1 ? 0 : Math.exp(-(Math.PI ** 2) * t) * Math.sin((Math.PI * i) / (nx - 1))));

/** Natural frequencies of n masses m joined by n + 1 springs k between walls. */
const chainFrequencies = (n: number, k: number, m: number) => Array.from({ length: n }, (_, j) => 2 * Math.sqrt(k / m) * Math.sin(((j + 1) * Math.PI) / (2 * (n + 1))));

/** Time for a body dropped from rest to fall a height h with drag v' = g - c v². */
const fallTime = (h: number, c: number, g = 9.81) => Math.acosh(Math.exp(c * h)) / Math.sqrt(g * c);

const grid = (n: number, f: (i: number, j: number) => number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => f(i, j)));

export const exercises: CodeExercise[] = [
  // ── NumPy arrays ──────────────────────────────────────────────────────
  {
    id: "sci-arr-predict",
    conceptId: "sci-numpy-arrays",
    type: "predict",
    title: "Shapes and indices",
    difficulty: 1,
    prompt: md`´reshape´ arranges the same numbers into a new shape, row by row. ´.shape´ is a tuple, ´b[i, j]´ is row i and column j (counting from 0), and ´len´ of a 2-D array counts its rows. Predict the output.`,
    code: md`
import numpy as np

a = np.arange(6)
b = a.reshape(2, 3)
print(a.shape, b.shape)
print(b[1, 0], b[0, -1])
print(b.sum(), len(b))`,
    output: md`
(6,) (2, 3)
3 2
15 2`,
    hints: ["np.arange(6) is 0, 1, 2, 3, 4, 5; reshape(2, 3) makes the rows [0, 1, 2] and [3, 4, 5].", "A 1-D shape is written with a trailing comma: (6,)."],
  },
  {
    id: "sci-arr-corners",
    conceptId: "sci-numpy-arrays",
    type: "function",
    title: "Corners of a grid",
    difficulty: 1,
    prompt: md`´grid´ arrives as a list of rows. Convert it with ´np.asarray´ and return its four corner values as a list, ´[top_left, top_right, bottom_left, bottom_right]´, where "top" is the first row. Use negative indices so it works for any size, even a single cell.`,
    signature: { name: "corners", params: [{ name: "grid", type: "any" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def corners(grid):
    g = np.asarray(grid)
    # Index with g[row, column]; -1 is the last one
    pass` },
    tests: [
      { args: [[[1, 2, 3], [4, 5, 6]]], expected: [1, 3, 4, 6] },
      { args: [[[1, 2], [3, 4], [5, 6]]], expected: [1, 2, 5, 6] },
      { args: [[[7]]], expected: [7, 7, 7, 7], note: "a single cell is all four corners" },
      { args: [[[0.5, 1.5, 2.5, 3.5]]], expected: [0.5, 3.5, 0.5, 3.5], hidden: true },
      { args: [[[9], [8], [7]]], expected: [9, 9, 7, 7], hidden: true },
    ],
    solutions: { python: md`
import numpy as np


def corners(grid):
    g = np.asarray(grid)
    return [g[0, 0], g[0, -1], g[-1, 0], g[-1, -1]]` },
    hints: ["g[0, 0] is the first row, first column.", "g[0, -1] is the first row, last column; g[-1, 0] the last row, first column."],
  },
  {
    id: "sci-arr-centres",
    conceptId: "sci-numpy-arrays",
    type: "function",
    title: "Cell centres",
    difficulty: 2,
    prompt: md`A 1-D domain from ´a´ to ´b´ is split into ´n´ equal cells, as in a finite-volume grid. Write ´cell_centres(a, b, n)´ that returns the n cell-centre positions as an array. Build the cell edges with ´np.linspace´, then average neighbouring edges using two slices.`,
    signature: { name: "cell_centres", params: [{ name: "a", type: "float" }, { name: "b", type: "float" }, { name: "n", type: "int" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def cell_centres(a, b, n):
    # n cells have n + 1 edges
    pass` },
    tests: [
      { args: [0, 1, 4], expected: [0.125, 0.375, 0.625, 0.875] },
      { args: [0, 10, 5], expected: [1, 3, 5, 7, 9] },
      { args: [-1, 1, 2], expected: [-0.5, 0.5] },
      { args: [2, 3, 1], expected: [2.5], hidden: true, note: "one cell" },
      { args: [0, 0.3, 3], expected: [0.05, 0.15, 0.25], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def cell_centres(a, b, n):
    edges = np.linspace(a, b, n + 1)
    return (edges[:-1] + edges[1:]) / 2` },
    hints: ["edges = np.linspace(a, b, n + 1)", "edges[:-1] holds the left edge of every cell and edges[1:] the right edge.", "Their average, (edges[:-1] + edges[1:]) / 2, gives every centre at once."],
  },
  {
    id: "sci-arr-fix-view",
    conceptId: "sci-numpy-arrays",
    type: "function",
    fix: true,
    title: "Fix: the original changed",
    difficulty: 2,
    prompt: md`´doubled_interior(values)´ should return two arrays: the interior points (all but the first and last) doubled, and the original values, untouched. The first array is right, but the second has changed too. Run it, work out why, and fix it.`,
    signature: { name: "doubled_interior", params: [{ name: "values", type: "float[]" }], returns: "any" },
    starter: { python: md`
import numpy as np


def doubled_interior(values):
    x = np.asarray(values, dtype=float)
    inner = x[1:-1]
    inner *= 2
    return [inner, x]` },
    tests: [
      { args: [[1, 2, 3, 4]], expected: [[4, 6], [1, 2, 3, 4]] },
      { args: [[5, 5, 5]], expected: [[10], [5, 5, 5]] },
      { args: [[0, -1, 2, -3, 4]], expected: [[-2, 4, -6], [0, -1, 2, -3, 4]], hidden: true },
    ],
    compare: { mode: "float" },
    solutions: { python: md`
import numpy as np


def doubled_interior(values):
    x = np.asarray(values, dtype=float)
    inner = x[1:-1].copy()
    inner *= 2
    return [inner, x]` },
    hints: ["A slice of an array is a view: it shares memory with x.", "inner *= 2 writes into that shared memory, so x changes as well.", "Copy the slice first (x[1:-1].copy()), or build a new array with x[1:-1] * 2."],
    explanation: md`Slicing never copies in NumPy, which is what makes it fast, but it means that writing through a slice changes the original. ´x[1:-1] * 2´ (a new array) or ´.copy()´ breaks the link. MATLAB users meet this often, because in MATLAB every assignment behaves like a copy.`,
  },
  {
    id: "sci-arr-rms",
    conceptId: "sci-numpy-arrays",
    type: "function",
    title: "Root mean square",
    difficulty: 1,
    prompt: md`The root mean square of a signal is the square root of the mean of its squared values; for an alternating current it's the "effective" value. Write ´rms(values)´ with NumPy: square every element, take the mean, take the square root.`,
    signature: { name: "rms", params: [{ name: "values", type: "float[]" }], returns: "float" },
    starter: { python: md`
import numpy as np


def rms(values):
    x = np.asarray(values, dtype=float)
    pass` },
    tests: [
      { args: [[3, 4]], expected: Math.sqrt(12.5) },
      { args: [[1, 1, 1, 1]], expected: 1 },
      { args: [[-2, 2]], expected: 2, note: "signs don't matter" },
      { args: [[0]], expected: 0, hidden: true },
      { args: [[1, 2, 3, 4, 5]], expected: Math.sqrt(11), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def rms(values):
    x = np.asarray(values, dtype=float)
    return np.sqrt(np.mean(x ** 2))` },
    hints: ["x ** 2 squares every element.", "np.sqrt(np.mean(x ** 2))"],
  },
  {
    id: "sci-arr-coarsen",
    conceptId: "sci-numpy-arrays",
    type: "function",
    title: "Coarsen a grid",
    difficulty: 2,
    prompt: md`Multigrid solvers move between a fine grid and a coarser one. Write ´coarsen(grid)´ that keeps every second row and every second column, starting from the first, using a single slice with steps.`,
    signature: { name: "coarsen", params: [{ name: "grid", type: "any" }], returns: "any" },
    starter: { python: md`
import numpy as np


def coarsen(grid):
    g = np.asarray(grid)
    pass` },
    tests: [
      { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [[1, 3], [7, 9]] },
      { args: [[[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]]], expected: [[0, 2], [8, 10]] },
      { args: [[[1, 2, 3, 4, 5]]], expected: [[1, 3, 5]] },
      { args: [[[1], [2], [3], [4], [5]]], expected: [[1], [3], [5]], hidden: true },
    ],
    solutions: { python: md`
import numpy as np


def coarsen(grid):
    g = np.asarray(grid)
    return g[::2, ::2]` },
    hints: ["start:stop:step works on each axis of a 2-D array.", "g[::2, ::2]"],
  },

  // ── Vectorisation and broadcasting ────────────────────────────────────
  {
    id: "sci-vec-predict",
    conceptId: "sci-vectorization",
    type: "predict",
    title: "Which axis?",
    difficulty: 2,
    prompt: md`´axis=0´ collapses the rows (one result per column); ´axis=1´ collapses the columns (one result per row). Multiplying by a 1-D array scales the columns, and ´.tolist()´ prints plain Python lists. Predict the output.`,
    code: md`
import numpy as np

a = np.array([[1, 2, 3],
              [4, 5, 6]])
print(a.sum(axis=0).tolist())
print(a.sum(axis=1).tolist())
print((a * np.array([1, 0, -1])).sum(axis=1).tolist())
print((a > 2).sum())`,
    output: md`
[5, 7, 9]
[6, 15]
[-2, -2]
4`,
    hints: ["axis=0 adds down each column: 1 + 4, 2 + 5, 3 + 6.", "a * [1, 0, -1] multiplies column j by the j-th number, so each row [x, y, z] becomes [x, 0, -z].", "True counts as 1 when you sum a boolean array."],
  },
  {
    id: "sci-vec-drag",
    conceptId: "sci-vectorization",
    type: "function",
    title: "Drag at every speed",
    difficulty: 1,
    prompt: md`The drag force on a body is F = ½·ρ·v²·C_D·A. Write ´drag_force(speeds, rho, cd, area)´ that returns the force at every speed in ´speeds´, as a single array expression with no loops.`,
    signature: { name: "drag_force", params: [{ name: "speeds", type: "float[]" }, { name: "rho", type: "float" }, { name: "cd", type: "float" }, { name: "area", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def drag_force(speeds, rho, cd, area):
    v = np.asarray(speeds, dtype=float)
    pass` },
    tests: [
      { args: [[0, 10, 20], 1.2, 0.3, 2], expected: [0, 36, 144] },
      { args: [[5], 1000, 1, 0.1], expected: [1250], note: "water" },
      { args: [[1, 2, 3], 1.225, 0.5, 1], expected: [0.30625, 1.225, 2.75625], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def drag_force(speeds, rho, cd, area):
    v = np.asarray(speeds, dtype=float)
    return 0.5 * rho * v ** 2 * cd * area` },
    hints: ["Write the formula exactly as on paper, with v as an array.", "0.5 * rho * v ** 2 * cd * area"],
  },
  {
    id: "sci-vec-exceed",
    conceptId: "sci-vectorization",
    type: "function",
    title: "Readings over a limit",
    difficulty: 2,
    prompt: md`Write ´exceedance(values, limit)´ that returns ´[count, mean]´: how many values are strictly above ´limit´, and the mean of just those values (0.0 if there are none). Use a boolean mask, with no loops.`,
    signature: { name: "exceedance", params: [{ name: "values", type: "float[]" }, { name: "limit", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def exceedance(values, limit):
    x = np.asarray(values, dtype=float)
    pass` },
    tests: [
      { args: [[1, 5, 7, 3], 4], expected: [2, 6] },
      { args: [[1, 2], 5], expected: [0, 0], note: "nothing above the limit" },
      { args: [[10, 10, 10], 9], expected: [3, 10] },
      { args: [[4, 4], 4], expected: [0, 0], hidden: true, note: "strictly above" },
      { args: [[-1, -2, 3.5], 0], expected: [1, 3.5], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def exceedance(values, limit):
    x = np.asarray(values, dtype=float)
    above = x[x > limit]
    if above.size == 0:
        return [0, 0.0]
    return [above.size, above.mean()]` },
    hints: ["x > limit is a boolean array; x[x > limit] keeps only the matching values.", "The mean of an empty array is nan (with a warning), so check above.size first."],
  },
  {
    id: "sci-vec-scale",
    conceptId: "sci-vectorization",
    type: "function",
    title: "Scale each column to 0–1",
    difficulty: 3,
    prompt: md`´table´ is a list of rows, and each column is a different measured quantity. Write ´scale_columns(table)´ that rescales every column to run from 0 (its minimum) to 1 (its maximum): (x − min) / (max − min), column by column, using reductions with ´axis=0´ and broadcasting. Every column in the tests has some spread.`,
    signature: { name: "scale_columns", params: [{ name: "table", type: "any" }], returns: "any" },
    starter: { python: md`
import numpy as np


def scale_columns(table):
    t = np.asarray(table, dtype=float)
    pass` },
    tests: [
      { args: [[[0, 10], [5, 20], [10, 30]]], expected: [[0, 0], [0.5, 0.5], [1, 1]] },
      { args: [[[1, 4], [3, 2]]], expected: [[0, 1], [1, 0]] },
      { args: [[[2, 0, 5], [4, 1, 5.5], [3, 0.5, 6]]], expected: [[0, 0, 0], [1, 1, 0.5], [0.5, 0.5, 1]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def scale_columns(table):
    t = np.asarray(table, dtype=float)
    lo = t.min(axis=0)
    hi = t.max(axis=0)
    return (t - lo) / (hi - lo)` },
    hints: ["t.min(axis=0) gives one minimum per column, with shape (columns,).", "A (rows, columns) array minus a (columns,) array subtracts from every row: broadcasting.", "(t - lo) / (hi - lo)"],
  },
  {
    id: "sci-vec-trapezoid",
    conceptId: "sci-vectorization",
    type: "function",
    title: "Trapezoid rule without a loop",
    difficulty: 3,
    prompt: md`The trapezoid rule adds up, over each interval, the average of the two end values times the interval's width; the points ´x´ need not be evenly spaced. Write ´trapezoid(x, y)´ with ´np.diff´ and slices, without loops and without NumPy's own trapezoid function.`,
    signature: { name: "trapezoid", params: [{ name: "x", type: "float[]" }, { name: "y", type: "float[]" }], returns: "float" },
    starter: { python: md`
import numpy as np


def trapezoid(x, y):
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    pass` },
    tests: [
      { args: [[0, 1, 2], [0, 1, 4]], expected: 3 },
      { args: [[0, 0.5, 2], [1, 1, 1]], expected: 2, note: "uneven spacing" },
      { args: [[0, 1], [2, 4]], expected: 3 },
      { args: [[0, 1, 3, 6], [0, 2, 2, 8]], expected: 20, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS, { pattern: "np\\.trap", message: "Build it from np.diff and slices rather than NumPy's own trapezoid function." }],
    solutions: { python: md`
import numpy as np


def trapezoid(x, y):
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    return np.sum(np.diff(x) * (y[:-1] + y[1:]) / 2)` },
    hints: ["np.diff(x) is the width of every interval.", "(y[:-1] + y[1:]) / 2 is the average height on every interval.", "Multiply them and sum."],
  },
  {
    id: "sci-vec-moving-average",
    conceptId: "sci-vectorization",
    type: "function",
    title: "Moving average",
    difficulty: 3,
    prompt: md`Write ´moving_average(values, k)´ that returns the mean of every window of ´k´ consecutive values (n − k + 1 results), without loops. Two good routes: a running total from ´np.cumsum´, where each window's sum is the difference of two totals, or ´np.convolve´ with k equal weights.`,
    signature: { name: "moving_average", params: [{ name: "values", type: "float[]" }, { name: "k", type: "int" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def moving_average(values, k):
    x = np.asarray(values, dtype=float)
    pass` },
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [1.5, 2.5, 3.5, 4.5] },
      { args: [[1, 2, 3, 4, 5], 5], expected: [3] },
      { args: [[4, 8], 1], expected: [4, 8], note: "a window of one" },
      { args: [[2, 4, 6, 8, 10, 12], 3], expected: [4, 6, 8, 10], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def moving_average(values, k):
    x = np.asarray(values, dtype=float)
    c = np.concatenate(([0.0], np.cumsum(x)))
    return (c[k:] - c[:-k]) / k` },
    hints: ["Put a 0 in front of the cumulative sum: then c[i] is the sum of the first i values.", "The window starting at i sums to c[i + k] − c[i], which is c[k:] − c[:-k] for every i at once.", "Alternatively: np.convolve(x, np.ones(k) / k, mode=\"valid\")."],
  },
  {
    id: "sci-vec-pairwise",
    conceptId: "sci-vectorization",
    type: "function",
    title: "All pairwise distances",
    difficulty: 4,
    prompt: md`´points´ is a list of [x, y] pairs. Write ´pairwise_distances(points)´ that returns the n × n matrix whose entry [i][j] is the distance from point i to point j, using broadcasting instead of loops. Viewing the (n, 2) array with shapes (n, 1, 2) and (1, n, 2) makes every pair of points meet.`,
    signature: { name: "pairwise_distances", params: [{ name: "points", type: "any" }], returns: "any" },
    starter: { python: md`
import numpy as np


def pairwise_distances(points):
    p = np.asarray(points, dtype=float)
    pass` },
    tests: [
      { args: [[[0, 0], [3, 4]]], expected: [[0, 5], [5, 0]] },
      { args: [[[0, 0], [1, 0], [0, 1]]], expected: [[0, 1, 1], [1, 0, Math.SQRT2], [1, Math.SQRT2, 0]] },
      { args: [[[1, 1]]], expected: [[0]], hidden: true },
      {
        args: [[[0, 0], [0, 2], [2, 2], [2, 0]]],
        expected: [
          [0, 2, 2 * Math.SQRT2, 2],
          [2, 0, 2, 2 * Math.SQRT2],
          [2 * Math.SQRT2, 2, 0, 2],
          [2, 2 * Math.SQRT2, 2, 0],
        ],
        hidden: true,
      },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def pairwise_distances(points):
    p = np.asarray(points, dtype=float)
    d = p[:, None, :] - p[None, :, :]
    return np.sqrt((d ** 2).sum(axis=-1))` },
    hints: ["p[:, None, :] has shape (n, 1, 2) and p[None, :, :] has shape (1, n, 2).", "Their difference has shape (n, n, 2): the displacement for every pair.", "Square it, sum over the last axis and take the square root."],
  },

  // ── Plotting ──────────────────────────────────────────────────────────
  {
    id: "sci-plot-predict",
    conceptId: "sci-plotting",
    type: "predict",
    title: "What meshgrid makes",
    difficulty: 2,
    prompt: md`´np.meshgrid(x, y)´ returns two 2-D arrays with one row per y value and one column per x value: ´X[i, j]´ is ´x[j]´ and ´Y[i, j]´ is ´y[i]´. Predict the output.`,
    code: md`
import numpy as np

x = np.linspace(0, 3, 4)
y = np.linspace(0, 1, 3)
X, Y = np.meshgrid(x, y)
print(X.shape)
print(X[0].tolist())
print(Y[:, 0].tolist())
print(X[2, 1], Y[2, 1])`,
    output: md`
(3, 4)
[0.0, 1.0, 2.0, 3.0]
[0.0, 0.5, 1.0]
1.0 1.0`,
    hints: ["3 values of y and 4 of x give the shape (3, 4).", "Every row of X is a copy of x, and every column of Y is a copy of y."],
  },
  {
    id: "sci-plot-labels",
    conceptId: "sci-plotting",
    type: "function",
    title: "Label it properly",
    difficulty: 1,
    prompt: md`´plot_speed(t, v)´ draws a line but leaves it unlabelled. Label the x axis "time (s)" and the y axis "speed (m/s)", and give the plot the title "Run 1". The tests call ´check´, which reports what the plot contains; leave it as it is.`,
    signature: { name: "check", params: [{ name: "t", type: "float[]" }, { name: "v", type: "float[]" }], returns: "any" },
    starter: { python: md`
import matplotlib.pyplot as plt


def plot_speed(t, v):
    fig, ax = plt.subplots()
    ax.plot(t, v)
    # Label both axes and add the title
    return ax


def check(t, v):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = plot_speed(t, v)
    lines = ax.get_lines()
    return [ax.get_xlabel(), ax.get_ylabel(), ax.get_title(), len(lines), [float(y) for y in lines[0].get_ydata()]]` },
    tests: [
      { args: [[0, 1, 2], [0, 3, 5]], expected: ["time (s)", "speed (m/s)", "Run 1", 1, [0, 3, 5]] },
      { args: [[0, 0.5], [2, 2]], expected: ["time (s)", "speed (m/s)", "Run 1", 1, [2, 2]], hidden: true },
    ],
    compare: { mode: "float" },
    solutions: { python: md`
import matplotlib.pyplot as plt


def plot_speed(t, v):
    fig, ax = plt.subplots()
    ax.plot(t, v)
    ax.set_xlabel("time (s)")
    ax.set_ylabel("speed (m/s)")
    ax.set_title("Run 1")
    return ax


def check(t, v):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = plot_speed(t, v)
    lines = ax.get_lines()
    return [ax.get_xlabel(), ax.get_ylabel(), ax.get_title(), len(lines), [float(y) for y in lines[0].get_ydata()]]` },
    hints: ["ax.set_xlabel(\"time (s)\") labels the x axis.", "ax.set_ylabel and ax.set_title work the same way."],
  },
  {
    id: "sci-plot-two-series",
    conceptId: "sci-plotting",
    type: "function",
    title: "Two series and a legend",
    difficulty: 2,
    prompt: md`Complete ´compare(x)´: on one set of axes plot sin(x) with the label "sin", then cos(x) with the label "cos", and add a legend. Return the axes. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "x", type: "float[]" }], returns: "any" },
    starter: { python: md`
import numpy as np
import matplotlib.pyplot as plt


def compare(x):
    x = np.asarray(x, dtype=float)
    fig, ax = plt.subplots()
    # Two labelled lines, then a legend
    return ax


def check(x):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = compare(x)
    lines = ax.get_lines()
    return {
        "labels": [line.get_label() for line in lines],
        "legend": ax.get_legend() is not None,
        "y": [[round(float(v), 9) for v in line.get_ydata()] for line in lines],
    }` },
    tests: [
      { args: [[0, 1]], expected: { labels: ["sin", "cos"], legend: true, y: [[0, 0.841470985], [1, 0.540302306]] } },
      { args: [[0, Math.PI / 2, Math.PI]], expected: { labels: ["sin", "cos"], legend: true, y: [[0, 1, 0], [1, 0, -1]] }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-8 },
    solutions: { python: md`
import numpy as np
import matplotlib.pyplot as plt


def compare(x):
    x = np.asarray(x, dtype=float)
    fig, ax = plt.subplots()
    ax.plot(x, np.sin(x), label="sin")
    ax.plot(x, np.cos(x), label="cos")
    ax.legend()
    return ax


def check(x):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = compare(x)
    lines = ax.get_lines()
    return {
        "labels": [line.get_label() for line in lines],
        "legend": ax.get_legend() is not None,
        "y": [[round(float(v), 9) for v in line.get_ydata()] for line in lines],
    }` },
    hints: ["ax.plot(x, np.sin(x), label=\"sin\") draws one labelled line.", "ax.legend() shows the labels; call it after both lines are drawn."],
  },
  {
    id: "sci-plot-order",
    conceptId: "sci-plotting",
    type: "function",
    title: "Read the order of accuracy",
    difficulty: 3,
    prompt: md`In a convergence study the error behaves like C·hᵖ, which is a straight line of slope p on log–log axes. Write ´observed_order(h, err)´ that returns p, the slope of the least-squares line through the points (log h, log err), using ´np.polyfit´ with degree 1.`,
    signature: { name: "observed_order", params: [{ name: "h", type: "float[]" }, { name: "err", type: "float[]" }], returns: "float" },
    starter: { python: md`
import numpy as np


def observed_order(h, err):
    # Fit a straight line to the logarithms
    pass` },
    tests: [
      { args: [[0.1, 0.05, 0.025], [1e-2, 2.5e-3, 6.25e-4]], expected: 2 },
      { args: [[1, 0.5, 0.25, 0.125], [0.3, 0.15, 0.075, 0.0375]], expected: 1 },
      { args: [[0.2, 0.1, 0.05], [3 * 0.2 ** 4, 3 * 0.1 ** 4, 3 * 0.05 ** 4]], expected: 4, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np


def observed_order(h, err):
    slope, intercept = np.polyfit(np.log(h), np.log(err), 1)
    return slope` },
    hints: ["np.log works on whole arrays (and on lists).", "np.polyfit(X, Y, 1) returns [slope, intercept]."],
  },
  {
    id: "sci-plot-field",
    conceptId: "sci-plotting",
    type: "function",
    title: "A field on a grid",
    difficulty: 2,
    prompt: md`A contour plot needs the field's values on a grid. Write ´field_on_grid(nx, ny)´ that evaluates f(x, y) = x + 10y at ´nx´ values of x and ´ny´ values of y, each evenly spaced from −1 to 1. Use ´np.meshgrid´ so that row i belongs to y[i] and column j to x[j], the layout ´contour´ expects. No loops.`,
    signature: { name: "field_on_grid", params: [{ name: "nx", type: "int" }, { name: "ny", type: "int" }], returns: "any" },
    starter: { python: md`
import numpy as np


def field_on_grid(nx, ny):
    x = np.linspace(-1, 1, nx)
    y = np.linspace(-1, 1, ny)
    pass` },
    tests: [
      { args: [3, 2], expected: [[-11, -10, -9], [9, 10, 11]] },
      { args: [2, 3], expected: [[-11, -9], [-1, 1], [9, 11]] },
      { args: [1, 1], expected: [[-11]], hidden: true, note: "linspace with one point gives just the start" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def field_on_grid(nx, ny):
    x = np.linspace(-1, 1, nx)
    y = np.linspace(-1, 1, ny)
    X, Y = np.meshgrid(x, y)
    return X + 10 * Y` },
    hints: ["X, Y = np.meshgrid(x, y) gives two arrays of shape (ny, nx).", "Then the formula works on whole grids: X + 10 * Y."],
  },
  {
    id: "sci-plot-panels",
    conceptId: "sci-plotting",
    type: "function",
    title: "Two panels, one time axis",
    difficulty: 2,
    prompt: md`Complete ´two_panels(t, x, v)´: make a figure with two axes stacked vertically (´plt.subplots(2, 1, sharex=True)´), plot x against t on the top one with the y label "position (m)", and v against t on the bottom one with the y label "velocity (m/s)". Only the bottom axes gets an x label, "time (s)". Return the figure. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "t", type: "float[]" }, { name: "x", type: "float[]" }, { name: "v", type: "float[]" }], returns: "any" },
    starter: { python: md`
import matplotlib.pyplot as plt


def two_panels(t, x, v):
    # Two rows and one column, sharing the time axis
    pass


def check(t, x, v):
    """Used by the tests: what the figure contains. Leave it as it is."""
    fig = two_panels(t, x, v)
    axes = fig.get_axes()
    return [
        len(axes),
        [ax.get_ylabel() for ax in axes],
        [ax.get_xlabel() for ax in axes],
        [[float(y) for y in ax.get_lines()[0].get_ydata()] for ax in axes],
    ]` },
    tests: [
      { args: [[0, 1, 2], [0, 1, 4], [0, 2, 4]], expected: [2, ["position (m)", "velocity (m/s)"], ["", "time (s)"], [[0, 1, 4], [0, 2, 4]]] },
      { args: [[0, 1], [5, 3], [-2, -2]], expected: [2, ["position (m)", "velocity (m/s)"], ["", "time (s)"], [[5, 3], [-2, -2]]], hidden: true },
    ],
    compare: { mode: "float" },
    solutions: { python: md`
import matplotlib.pyplot as plt


def two_panels(t, x, v):
    fig, (top, bottom) = plt.subplots(2, 1, sharex=True)
    top.plot(t, x)
    top.set_ylabel("position (m)")
    bottom.plot(t, v)
    bottom.set_ylabel("velocity (m/s)")
    bottom.set_xlabel("time (s)")
    return fig


def check(t, x, v):
    """Used by the tests: what the figure contains. Leave it as it is."""
    fig = two_panels(t, x, v)
    axes = fig.get_axes()
    return [
        len(axes),
        [ax.get_ylabel() for ax in axes],
        [ax.get_xlabel() for ax in axes],
        [[float(y) for y in ax.get_lines()[0].get_ydata()] for ax in axes],
    ]` },
    hints: ["fig, (top, bottom) = plt.subplots(2, 1, sharex=True) unpacks the two axes.", "Plot on each with top.plot and bottom.plot, then label them; return fig."],
  },
  {
    id: "sci-plot-residuals",
    conceptId: "sci-plotting",
    type: "function",
    title: "A residual history",
    difficulty: 2,
    prompt: md`An iterative solver's residual falls by orders of magnitude, so it's plotted on a logarithmic y axis. Complete ´residual_plot(residuals)´: plot the residuals against the iteration numbers 1, 2, 3, … with ´ax.semilogy´, label the axes "iteration" and "residual", and return the axes. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "residuals", type: "float[]" }], returns: "any" },
    starter: { python: md`
import numpy as np
import matplotlib.pyplot as plt


def residual_plot(residuals):
    fig, ax = plt.subplots()
    # Iterations count from 1
    return ax


def check(residuals):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = residual_plot(residuals)
    line = ax.get_lines()[0]
    return [ax.get_xscale(), ax.get_yscale(), [float(x) for x in line.get_xdata()], ax.get_xlabel(), ax.get_ylabel()]` },
    tests: [
      { args: [[1, 0.1, 0.01]], expected: ["linear", "log", [1, 2, 3], "iteration", "residual"] },
      { args: [[5e-3, 1e-4, 3e-6, 2e-7, 1e-8]], expected: ["linear", "log", [1, 2, 3, 4, 5], "iteration", "residual"], hidden: true },
    ],
    solutions: { python: md`
import numpy as np
import matplotlib.pyplot as plt


def residual_plot(residuals):
    fig, ax = plt.subplots()
    iterations = np.arange(1, len(residuals) + 1)
    ax.semilogy(iterations, residuals)
    ax.set_xlabel("iteration")
    ax.set_ylabel("residual")
    return ax


def check(residuals):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = residual_plot(residuals)
    line = ax.get_lines()[0]
    return [ax.get_xscale(), ax.get_yscale(), [float(x) for x in line.get_xdata()], ax.get_xlabel(), ax.get_ylabel()]` },
    hints: ["np.arange(1, len(residuals) + 1) gives the iteration numbers.", "ax.semilogy(x, y) uses a log scale for y and leaves x linear."],
  },

  // ── From MATLAB to NumPy ──────────────────────────────────────────────
  {
    id: "sci-ml-predict",
    conceptId: "sci-matlab-bridge",
    type: "predict",
    title: "MATLAB eyes, Python rules",
    difficulty: 2,
    prompt: md`Indices start at 0, a slice stops before its end index, ´np.arange(a, b)´ excludes b, and ´^´ in Python is bitwise XOR, not a power. Predict the output.`,
    code: md`
import numpy as np

a = np.array([10, 20, 30, 40, 50])
print(a[1:3].tolist())
print(a[-2:].tolist())
print(np.arange(1, 4).tolist())
print(2 ^ 3, 2 ** 3)`,
    output: md`
[20, 30]
[40, 50]
[1, 2, 3]
1 8`,
    hints: ["a[1:3] is elements 1 and 2: the second and third.", "2 ^ 3 compares the bits 10 and 11; only the last bit differs, which gives 1."],
  },
  {
    id: "sci-ml-second-diff",
    conceptId: "sci-matlab-bridge",
    type: "function",
    title: "Translate a MATLAB loop",
    difficulty: 2,
    prompt: md`This MATLAB function computes the second difference of a sampled function:

´´´text
function d = second_diff(u, h)
  n = length(u);
  d = zeros(1, n - 2);
  for i = 2:n-1
    d(i-1) = (u(i+1) - 2*u(i) + u(i-1)) / h^2;
  end
end
´´´

Write ´second_diff(u, h)´ in NumPy, returning the same values, with slices instead of the loop.`,
    signature: { name: "second_diff", params: [{ name: "u", type: "float[]" }, { name: "h", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def second_diff(u, h):
    u = np.asarray(u, dtype=float)
    pass` },
    tests: [
      { args: [[0, 1, 4, 9, 16], 1], expected: [2, 2, 2] },
      { args: [[1, 1, 1], 0.5], expected: [0] },
      { args: [[0, 0.01, 0.04, 0.09], 0.1], expected: [2, 2], hidden: true },
      { args: [[3, 1, 4, 1, 5], 2], expected: [1.25, -1.5, 1.75], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def second_diff(u, h):
    u = np.asarray(u, dtype=float)
    return (u[2:] - 2 * u[1:-1] + u[:-2]) / h ** 2` },
    hints: ["MATLAB's u(i+1) for i = 2 … n−1 runs from the third element to the last: u[2:] in NumPy.", "u(i) over the same range is u[1:-1], and u(i-1) is u[:-2].", "h^2 in MATLAB is h ** 2 in Python."],
  },
  {
    id: "sci-ml-fix-copy",
    conceptId: "sci-matlab-bridge",
    type: "function",
    fix: true,
    title: "Fix: B = A",
    difficulty: 2,
    prompt: md`This was translated line by line from MATLAB, where ´y = x´ makes a copy. ´clamp_copy(values, lo, hi)´ should return the values clamped to the range [lo, hi] together with the original values, unchanged, but the original comes back clamped too. Fix it.`,
    signature: { name: "clamp_copy", params: [{ name: "values", type: "float[]" }, { name: "lo", type: "float" }, { name: "hi", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def clamp_copy(values, lo, hi):
    x = np.asarray(values, dtype=float)
    y = x
    y[y < lo] = lo
    y[y > hi] = hi
    return [y, x]` },
    tests: [
      { args: [[-1, 0.5, 2], 0, 1], expected: [[0, 0.5, 1], [-1, 0.5, 2]] },
      { args: [[3, -3], -1, 1], expected: [[1, -1], [3, -3]] },
      { args: [[5, 5], 0, 10], expected: [[5, 5], [5, 5]], hidden: true },
    ],
    compare: { mode: "float" },
    solutions: { python: md`
import numpy as np


def clamp_copy(values, lo, hi):
    x = np.asarray(values, dtype=float)
    y = x.copy()
    y[y < lo] = lo
    y[y > hi] = hi
    return [y, x]` },
    hints: ["In NumPy, y = x gives the same array a second name; nothing is copied.", "y = x.copy() makes an independent array. (np.clip(x, lo, hi) also returns a new one.)"],
  },
  {
    id: "sci-ml-find",
    conceptId: "sci-matlab-bridge",
    type: "function",
    title: "find() without the off-by-one",
    difficulty: 2,
    prompt: md`MATLAB's ´find(x > t)´ returns 1-based indices. Write ´find_above(x, t)´ that returns the **0-based** indices of the values strictly greater than t, as NumPy numbers them, using ´np.nonzero´ (or ´np.flatnonzero´). No loops.`,
    signature: { name: "find_above", params: [{ name: "x", type: "float[]" }, { name: "t", type: "float" }], returns: "int[]" },
    starter: { python: md`
import numpy as np


def find_above(x, t):
    x = np.asarray(x, dtype=float)
    pass` },
    tests: [
      { args: [[1, 5, 2, 8], 3], expected: [1, 3] },
      { args: [[0, 0], 1], expected: [], note: "no matches" },
      { args: [[9, 9, 9], 0], expected: [0, 1, 2], hidden: true },
      { args: [[-5, 3, -1, 4, 0], -1], expected: [1, 3, 4], hidden: true },
    ],
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def find_above(x, t):
    x = np.asarray(x, dtype=float)
    return np.nonzero(x > t)[0]` },
    hints: ["np.nonzero(mask) returns a tuple holding one array of indices per dimension.", "For a 1-D array take the first one: np.nonzero(x > t)[0]."],
  },
  {
    id: "sci-ml-sum-dim",
    conceptId: "sci-matlab-bridge",
    type: "function",
    title: "sum(A, dim)",
    difficulty: 2,
    prompt: md`In MATLAB, ´sum(A, 1)´ adds down each column and ´sum(A, 2)´ adds along each row. Write ´matlab_sum(A, dim)´ that returns, as a flat list, what MATLAB's ´sum(A, dim)´ would give for dim 1 or 2. NumPy numbers its axes from 0.`,
    signature: { name: "matlab_sum", params: [{ name: "A", type: "any" }, { name: "dim", type: "int" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def matlab_sum(A, dim):
    A = np.asarray(A, dtype=float)
    pass` },
    tests: [
      { args: [[[1, 2], [3, 4]], 1], expected: [4, 6] },
      { args: [[[1, 2], [3, 4]], 2], expected: [3, 7] },
      { args: [[[1, 2, 3]], 1], expected: [1, 2, 3], hidden: true },
      { args: [[[1, 2, 3]], 2], expected: [6], hidden: true },
    ],
    compare: { mode: "float" },
    solutions: { python: md`
import numpy as np


def matlab_sum(A, dim):
    A = np.asarray(A, dtype=float)
    return A.sum(axis=dim - 1)` },
    hints: ["MATLAB's dimension 1 is NumPy's axis 0.", "A.sum(axis=dim - 1)"],
  },
  {
    id: "sci-ml-fit-line",
    conceptId: "sci-matlab-bridge",
    type: "function",
    title: "Translate a least-squares fit",
    difficulty: 3,
    prompt: md`Translate this MATLAB function, which fits y ≈ c₀ + c₁·t through the normal equations:

´´´text
function c = fit_line(t, y)
  A = [ones(length(t), 1), t(:)];
  c = (A' * A) \ (A' * y(:));
end
´´´

Return ´[c0, c1]´. You'll need ´np.column_stack´ (with ´np.ones_like´), ´.T´ for the transpose, ´@´ for MATLAB's matrix ´*´, and ´np.linalg.solve´ for the backslash.`,
    signature: { name: "fit_line", params: [{ name: "t", type: "float[]" }, { name: "y", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def fit_line(t, y):
    t = np.asarray(t, dtype=float)
    y = np.asarray(y, dtype=float)
    pass` },
    tests: [
      { args: [[0, 1, 2], [1, 3, 5]], expected: [1, 2] },
      { args: [[0, 1, 2, 3], [0, 1, 1, 2]], expected: [0.1, 0.6] },
      { args: [[1, 2, 3], [2, 2, 2]], expected: [2, 0], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def fit_line(t, y):
    t = np.asarray(t, dtype=float)
    y = np.asarray(y, dtype=float)
    A = np.column_stack([np.ones_like(t), t])
    return np.linalg.solve(A.T @ A, A.T @ y)` },
    hints: ["A = np.column_stack([np.ones_like(t), t]) builds the two columns.", "MATLAB's A' * A is A.T @ A in NumPy.", "X \\ Y is np.linalg.solve(X, Y)."],
  },
  {
    id: "sci-ml-predict-2",
    conceptId: "sci-matlab-bridge",
    type: "predict",
    title: "Copies, * and @",
    difficulty: 3,
    prompt: md`Assignment shares an array and ´.copy()´ doesn't; ´*´ multiplies element by element and ´@´ is the matrix product. Predict the output.`,
    code: md`
import numpy as np

A = np.array([[1, 2], [3, 4]])
B = A
C = A.copy()
B[0, 0] = 100
print(A[0, 0], C[0, 0])
print((A * np.eye(2, dtype=int)).tolist())
print((A @ np.eye(2, dtype=int)).tolist())`,
    output: md`
100 1
[[100, 0], [0, 4]]
[[100, 2], [3, 4]]`,
    hints: ["B and A are the same array, so A[0, 0] is now 100; C was copied before the change.", "Multiplying elementwise by the identity keeps only the diagonal; the matrix product with the identity changes nothing."],
  },

  // ── Linear algebra ────────────────────────────────────────────────────
  {
    id: "sci-la-predict",
    conceptId: "sci-linear-algebra",
    type: "predict",
    title: "* or @?",
    difficulty: 2,
    prompt: md`´@´ is the matrix product; ´*´ multiplies matching elements, broadcasting a 1-D array across the rows. Between two 1-D arrays, ´@´ is the dot product. Predict the output.`,
    code: md`
import numpy as np

A = np.array([[2, 0], [0, 3]])
x = np.array([1, 2])
print((A @ x).tolist())
print((A * x).tolist())
print(x @ x)`,
    output: md`
[2, 6]
[[2, 0], [0, 6]]
5`,
    hints: ["A @ x = [2·1 + 0·2, 0·1 + 3·2].", "A * x multiplies column 0 by 1 and column 1 by 2.", "x @ x = 1·1 + 2·2."],
  },
  {
    id: "sci-la-solve",
    conceptId: "sci-linear-algebra",
    type: "function",
    title: "Solve, then check",
    difficulty: 2,
    prompt: md`Write ´solve_checked(A, b)´ that solves Ax = b with ´np.linalg.solve´ and returns ´[x, residual]´, where the residual is the norm of Ax − b (´np.linalg.norm´). Don't form the inverse.`,
    signature: { name: "solve_checked", params: [{ name: "A", type: "any" }, { name: "b", type: "float[]" }], returns: "any" },
    starter: { python: md`
import numpy as np


def solve_checked(A, b):
    A = np.asarray(A, dtype=float)
    b = np.asarray(b, dtype=float)
    pass` },
    tests: [
      { args: [[[2, 1], [1, 3]], [3, 5]], expected: [[0.8, 1.4], 0] },
      { args: [[[4, -1, 0], [-1, 4, -1], [0, -1, 4]], [2, 4, 10]], expected: [[1, 2, 3], 0] },
      { args: [[[5]], [10]], expected: [[2], 0], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [{ pattern: "\\binv\\(", message: "Solve the system directly with np.linalg.solve rather than forming the inverse." }],
    solutions: { python: md`
import numpy as np


def solve_checked(A, b):
    A = np.asarray(A, dtype=float)
    b = np.asarray(b, dtype=float)
    x = np.linalg.solve(A, b)
    return [x, np.linalg.norm(A @ x - b)]` },
    hints: ["x = np.linalg.solve(A, b)", "The residual is np.linalg.norm(A @ x - b): tiny (around 1e-16) when the solve worked."],
  },
  {
    id: "sci-la-tridiag",
    conceptId: "sci-linear-algebra",
    type: "function",
    title: "The second-difference matrix",
    difficulty: 3,
    prompt: md`Write ´second_difference_matrix(n, h)´ that returns the n × n matrix with −2/h² on the main diagonal, 1/h² on the diagonals just above and below it, and zeros elsewhere: the matrix that turns grid values into their second derivative. ´np.diag(v, k)´ puts the vector v on diagonal k (k = 1 is just above the main one).`,
    signature: { name: "second_difference_matrix", params: [{ name: "n", type: "int" }, { name: "h", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def second_difference_matrix(n, h):
    pass` },
    tests: [
      { args: [3, 1], expected: [[-2, 1, 0], [1, -2, 1], [0, 1, -2]] },
      { args: [2, 0.5], expected: [[-8, 4], [4, -8]] },
      { args: [1, 1], expected: [[-2]], hidden: true },
      { args: [4, 2], expected: [[-0.5, 0.25, 0, 0], [0.25, -0.5, 0.25, 0], [0, 0.25, -0.5, 0.25], [0, 0, 0.25, -0.5]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def second_difference_matrix(n, h):
    main = np.full(n, -2.0)
    off = np.ones(n - 1)
    return (np.diag(main) + np.diag(off, 1) + np.diag(off, -1)) / h ** 2` },
    hints: ["np.diag(np.full(n, -2.0)) is the main diagonal on its own.", "np.diag(np.ones(n - 1), 1) and np.diag(np.ones(n - 1), -1) are the neighbours.", "Add the three and divide by h ** 2."],
  },
  {
    id: "sci-la-bvp",
    conceptId: "sci-linear-algebra",
    type: "function",
    title: "A boundary value problem",
    difficulty: 4,
    prompt: md`Solve u″(x) = f on 0 < x < 1 with u(0) = u(1) = 0, for a constant f, using ´n´ interior grid points at x = h, 2h, …, nh, where h = 1/(n + 1). At every interior point the second difference (u[i−1] − 2·u[i] + u[i+1]) / h² must equal f, and the boundary values are zero, so this is a linear system for the n unknowns. Write ´solve_bvp(n, f)´ that returns u at the interior points.`,
    signature: { name: "solve_bvp", params: [{ name: "n", type: "int" }, { name: "f", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def solve_bvp(n, f):
    h = 1.0 / (n + 1)
    pass` },
    tests: [
      { args: [1, -2], expected: [0.25] },
      { args: [3, -2], expected: [0.1875, 0.25, 0.1875] },
      { args: [1, 2], expected: [-0.25] },
      { args: [4, -2], expected: [0.16, 0.24, 0.24, 0.16], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def solve_bvp(n, f):
    h = 1.0 / (n + 1)
    A = (np.diag(np.full(n, -2.0)) + np.diag(np.ones(n - 1), 1) + np.diag(np.ones(n - 1), -1)) / h ** 2
    return np.linalg.solve(A, np.full(n, float(f)))` },
    hints: ["The matrix is the second-difference matrix from the previous exercise, with h = 1/(n + 1).", "Because the boundary values are zero, they add nothing to the right-hand side: every entry of b is f.", "np.linalg.solve(A, np.full(n, float(f)))"],
    explanation: md`For f = −2 the exact solution is u = x(1 − x). The second difference is exact for quadratics, so the grid values match it exactly: 0.1875, 0.25 and 0.1875 at x = ¼, ½ and ¾. This "matrix times grid values" view is how implicit time-stepping and steady-state solvers are built.`,
  },
  {
    id: "sci-la-chain",
    conceptId: "sci-linear-algebra",
    type: "function",
    title: "Natural frequencies of a chain",
    difficulty: 3,
    prompt: md`n equal masses m sit in a line between two walls, joined by n + 1 springs of stiffness k. Their natural frequencies are ω = √λ, where λ runs over the eigenvalues of K/m and K is the n × n matrix with 2k on the diagonal and −k just above and below it. Write ´chain_frequencies(n, k, m)´ returning the n frequencies in increasing order. For a symmetric matrix, ´np.linalg.eigvalsh´ returns real eigenvalues already sorted.`,
    signature: { name: "chain_frequencies", params: [{ name: "n", type: "int" }, { name: "k", type: "float" }, { name: "m", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def chain_frequencies(n, k, m):
    pass` },
    tests: [
      { args: [2, 1, 1], expected: chainFrequencies(2, 1, 1) },
      { args: [1, 4, 1], expected: chainFrequencies(1, 4, 1), note: "one mass between two springs" },
      { args: [3, 1, 1], expected: chainFrequencies(3, 1, 1) },
      { args: [4, 2, 0.5], expected: chainFrequencies(4, 2, 0.5), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def chain_frequencies(n, k, m):
    K = (np.diag(np.full(n, 2.0 * k))
         - np.diag(np.full(n - 1, float(k)), 1)
         - np.diag(np.full(n - 1, float(k)), -1))
    return np.sqrt(np.linalg.eigvalsh(K / m))` },
    hints: ["Build K like the second-difference matrix, with 2k on the diagonal and −k beside it.", "np.sqrt(np.linalg.eigvalsh(K / m))"],
    explanation: md`For this chain the eigenvalues are known exactly, ω_j = 2√(k/m)·sin(jπ / (2(n + 1))), which is how the tests were written. The same tridiagonal matrix describes heat conduction, a vibrating string and the pressure equation in 1-D, which is why its eigenvalues keep appearing in stability limits.`,
  },
  {
    id: "sci-la-quadratic-fit",
    conceptId: "sci-linear-algebra",
    type: "function",
    title: "Fit a quadratic",
    difficulty: 3,
    prompt: md`Write ´fit_quadratic(x, y)´ that returns ´[a, b, c]´ for the least-squares fit y ≈ a + b·x + c·x². Build the design matrix with the columns 1, x and x², and solve with ´np.linalg.lstsq´. (´np.polyfit(x, y, 2)´ works too, but it returns the coefficients highest power first.)`,
    signature: { name: "fit_quadratic", params: [{ name: "x", type: "float[]" }, { name: "y", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def fit_quadratic(x, y):
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    pass` },
    tests: [
      { args: [[0, 1, 2, 3], [1, 6, 17, 34]], expected: [1, 2, 3] },
      { args: [[-1, 0, 1], [2, 1, 2]], expected: [1, 0, 1] },
      { args: [[0, 1, 2, 3], [0, 1, 0, 1]], expected: [0.2, 0.2, 0], hidden: true, note: "no exact fit" },
      { args: [[0, 0.5, 1, 1.5, 2, 2.5], [1.02, 0.71, 0.55, 0.49, 0.62, 0.83]], expected: [1.0185714285714302, -0.7445714285714297, 0.2685714285714288], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-7 },
    solutions: { python: md`
import numpy as np


def fit_quadratic(x, y):
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    A = np.column_stack([np.ones_like(x), x, x ** 2])
    coeffs, residuals, rank, sv = np.linalg.lstsq(A, y, rcond=None)
    return coeffs` },
    hints: ["A = np.column_stack([np.ones_like(x), x, x ** 2])", "np.linalg.lstsq(A, y, rcond=None) returns four things; the coefficients come first."],
  },
  {
    id: "sci-la-safe-solve",
    conceptId: "sci-linear-algebra",
    type: "function",
    title: "Refuse a singular system",
    difficulty: 3,
    prompt: md`A nearly singular system has a huge condition number, and its "solution" is dominated by round-off. Write ´safe_solve(A, b)´ that returns ´None´ when ´np.linalg.cond(A)´ is above 1e12 (or infinite), and otherwise the solution of Ax = b.`,
    signature: { name: "safe_solve", params: [{ name: "A", type: "any" }, { name: "b", type: "float[]" }], returns: "any" },
    starter: { python: md`
import numpy as np


def safe_solve(A, b):
    A = np.asarray(A, dtype=float)
    b = np.asarray(b, dtype=float)
    pass` },
    tests: [
      { args: [[[2, 1], [1, 3]], [3, 5]], expected: [0.8, 1.4] },
      { args: [[[1, 2], [2, 4]], [1, 2]], expected: null, note: "singular" },
      { args: [[[1, 1], [1, 1.0000000000001]], [2, 2]], expected: null, note: "nearly singular" },
      { args: [[[3]], [6]], expected: [2], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def safe_solve(A, b):
    A = np.asarray(A, dtype=float)
    b = np.asarray(b, dtype=float)
    if not np.linalg.cond(A) < 1e12:
        return None
    return np.linalg.solve(A, b)` },
    hints: ["np.linalg.cond(A) is infinite (or enormous) for a singular matrix.", "Check the condition number before solving, and return None when it's too large."],
  },

  // ── ODE solvers ───────────────────────────────────────────────────────
  {
    id: "sci-ode-predict",
    conceptId: "sci-odes",
    type: "predict",
    title: "Two Euler steps",
    difficulty: 2,
    prompt: md`The state is [x, v] for x″ = −x, so its derivative is [v, −x]. Each Euler step adds h times the derivative at the current state. Predict the output.`,
    code: md`
import numpy as np

y = np.array([1.0, 0.0])
h = 0.5
for _ in range(2):
    y = y + h * np.array([y[1], -y[0]])
print(y.tolist())`,
    output: md`[0.75, -1.0]`,
    hints: ["Step 1: the derivative at [1, 0] is [0, −1], so y becomes [1, −0.5].", "Step 2: the derivative at [1, −0.5] is [−0.5, −1]."],
  },
  {
    id: "sci-ode-trajectory",
    conceptId: "sci-odes",
    type: "function",
    title: "Keep the whole trajectory",
    difficulty: 2,
    prompt: md`For the oscillator x″ = −x, with state [x, v] and derivative [v, −x], write ´euler_trajectory(y0, h, n)´ that takes n Euler steps from the state ´y0´ and returns every state, the start included: an array of shape (n + 1, 2). Allocate it first with ´np.zeros´ and fill in one row per step.`,
    signature: { name: "euler_trajectory", params: [{ name: "y0", type: "float[]" }, { name: "h", type: "float" }, { name: "n", type: "int" }], returns: "any" },
    starter: { python: md`
import numpy as np


def euler_trajectory(y0, h, n):
    Y = np.zeros((n + 1, 2))
    Y[0] = y0
    # Fill in Y[1] ... Y[n]
    pass` },
    tests: [
      { args: [[1, 0], 0.5, 2], expected: [[1, 0], [1, -0.5], [0.75, -1]] },
      { args: [[0, 1], 0.1, 3], expected: [[0, 1], [0.1, 1], [0.2, 0.99], [0.299, 0.97]] },
      { args: [[2, -1], 0.25, 2], expected: [[2, -1], [1.75, -1.5], [1.375, -1.9375]], hidden: true },
      { args: [[1, 1], 0.1, 0], expected: [[1, 1]], hidden: true, note: "no steps" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def euler_trajectory(y0, h, n):
    Y = np.zeros((n + 1, 2))
    Y[0] = y0
    for i in range(n):
        x, v = Y[i]
        Y[i + 1] = Y[i] + h * np.array([v, -x])
    return Y` },
    hints: ["Loop i from 0 to n − 1 and compute Y[i + 1] from Y[i].", "x, v = Y[i] unpacks the current state; the derivative is np.array([v, -x]).", "Return Y once it's filled."],
  },
  {
    id: "sci-ode-rk4",
    conceptId: "sci-odes",
    type: "function",
    title: "A Runge–Kutta step",
    difficulty: 3,
    prompt: md`Write ´rk4_step(f, t, y, h)´: one step of the classical fourth-order Runge–Kutta method for y′ = f(t, y), where y is a NumPy array. Work out k1 to k4 as in the lesson and return the new state. It should work for any f; the tests call ´check´, which uses a forced oscillator. Leave ´check´ as it is.`,
    signature: { name: "check", params: [{ name: "t", type: "float" }, { name: "y", type: "float[]" }, { name: "h", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def rk4_step(f, t, y, h):
    # k1, k2, k3 and k4, then their weighted average
    pass


def check(t, y, h):
    """Used by the tests: one step of y' = [y1, -y0 + sin(t)]. Leave it as it is."""
    f = lambda t, y: np.array([y[1], -y[0] + np.sin(t)])
    return rk4_step(f, t, np.array(y, dtype=float), h)` },
    tests: [
      { args: [0, [1, 0], 0.1], expected: [0.995170763897569, -0.09484166336861354] },
      { args: [1, [0.5, -0.2], 0.05], expected: [0.4904419524768294, -0.18202604594307972] },
      { args: [0, [0, 1], 1], expected: [0.993141846201401, 0.9615767283204345], hidden: true },
      { args: [2, [-1, 0.3], 0.5], expected: [-0.633495302857295, 1.109876335876427], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def rk4_step(f, t, y, h):
    k1 = f(t, y)
    k2 = f(t + h / 2, y + h / 2 * k1)
    k3 = f(t + h / 2, y + h / 2 * k2)
    k4 = f(t + h, y + h * k3)
    return y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)


def check(t, y, h):
    """Used by the tests: one step of y' = [y1, -y0 + sin(t)]. Leave it as it is."""
    f = lambda t, y: np.array([y[1], -y[0] + np.sin(t)])
    return rk4_step(f, t, np.array(y, dtype=float), h)` },
    hints: ["k2 and k3 are evaluated at the half step, t + h/2, from y + (h/2)·k1 and y + (h/2)·k2.", "k4 uses the full step: f(t + h, y + h·k3).", "The new state is y + h/6 · (k1 + 2·k2 + 2·k3 + k4)."],
  },
  {
    id: "sci-ode-predict-ivp",
    conceptId: "sci-odes",
    type: "predict",
    title: "What solve_ivp returns",
    difficulty: 2,
    prompt: md`´solve_ivp´ returns an object whose ´t´ holds the output times and whose ´y´ has one **row per state component** and one column per time. Predict the output.`,
    code: md`
import numpy as np
from scipy.integrate import solve_ivp

sol = solve_ivp(lambda t, y: -2 * y, (0, 1), [1.0, 2.0], t_eval=[0, 0.5, 1])
print(sol.y.shape)
print(sol.t.tolist())
print(sol.success)`,
    output: md`
(2, 3)
[0.0, 0.5, 1.0]
True`,
    hints: ["Two state components and three output times.", "t_eval sets exactly which times are reported."],
  },
  {
    id: "sci-ode-fall",
    conceptId: "sci-odes",
    type: "function",
    title: "Time to fall, with drag",
    difficulty: 3,
    prompt: md`A ball is dropped from rest at height ´height´ (m). Measuring the distance fallen, s, downwards, its motion is s′ = v and v′ = g − c·v², with g = 9.81 m/s² and a drag constant c (1/m). Write ´fall_time(height, c)´ that integrates this with ´scipy.integrate.solve_ivp´, using a terminal event when s reaches the height, and returns the time of impact. Pass ´rtol=1e-10, atol=1e-10´: the tests expect six significant figures.`,
    signature: { name: "fall_time", params: [{ name: "height", type: "float" }, { name: "c", type: "float" }], returns: "float" },
    starter: { python: md`
import numpy as np
from scipy.integrate import solve_ivp


def fall_time(height, c):
    g = 9.81
    pass` },
    tests: [
      { args: [100, 0.01], expected: fallTime(100, 0.01) },
      { args: [10, 0.001], expected: fallTime(10, 0.001) },
      { args: [500, 0.004], expected: fallTime(500, 0.004), hidden: true },
      { args: [50, 0.05], expected: fallTime(50, 0.05), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np
from scipy.integrate import solve_ivp


def fall_time(height, c):
    g = 9.81

    def rhs(t, y):
        s, v = y
        return [v, g - c * v * v]

    def landed(t, y):
        return y[0] - height

    landed.terminal = True
    sol = solve_ivp(rhs, (0, 1000), [0.0, 0.0], events=landed, rtol=1e-10, atol=1e-10)
    return sol.t_events[0][0]` },
    hints: ["The event function returns zero at impact: y[0] - height.", "Set landed.terminal = True so the integration stops there, and give a generous time span such as (0, 1000).", "The impact time is sol.t_events[0][0]."],
    explanation: md`This problem has an exact answer, t = arccosh(e^(c·h)) / √(g·c), which is what the tests use. With little drag it tends to the familiar √(2h/g), and for long drops the ball approaches its terminal speed √(g/c).`,
  },
  {
    id: "sci-ode-energy",
    conceptId: "sci-odes",
    type: "function",
    title: "Which method keeps the energy?",
    difficulty: 3,
    prompt: md`For x″ = −x starting at x = 1, v = 0, the energy E = (x² + v²)/2 should stay at 0.5. Write ´energy_after(method, h, n)´ that takes n steps and returns E at the end, for two methods:

- ´"euler"´: x and v both from the old values: x ← x + h·v and v ← v − h·x.
- ´"symplectic"´: v first, then x from the **new** v: v ← v − h·x, then x ← x + h·v.

Then compare what happens to the energy.`,
    signature: { name: "energy_after", params: [{ name: "method", type: "str" }, { name: "h", type: "float" }, { name: "n", type: "int" }], returns: "float" },
    starter: { python: md`
def energy_after(method, h, n):
    x, v = 1.0, 0.0
    pass` },
    tests: [
      { args: ["euler", 0.1, 100], expected: 1.352406914710763 },
      { args: ["symplectic", 0.1, 100], expected: 0.4778146762764204 },
      { args: ["euler", 0.05, 40], expected: 0.5525165050645358, hidden: true },
      { args: ["symplectic", 0.5, 7], expected: 0.41804071702063084, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
def energy_after(method, h, n):
    x, v = 1.0, 0.0
    for _ in range(n):
        if method == "euler":
            x, v = x + h * v, v - h * x
        else:
            v = v - h * x
            x = x + h * v
    return (x * x + v * v) / 2` },
    hints: ["For Euler, update both at once from the old values: x, v = x + h * v, v - h * x.", "For the symplectic version, update v on its own line first, then x with the new v."],
    explanation: md`Explicit Euler multiplies the energy by exactly (1 + h²) every step, so the orbit spirals outward and the energy grows without limit (0.5 → 1.35 here). Symplectic Euler's energy wobbles a little but never drifts, however long you run it. That's why orbital mechanics and molecular dynamics use symplectic integrators: a method's long-run behaviour matters as much as its order.`,
  },
  {
    id: "sci-ode-heun",
    conceptId: "sci-odes",
    type: "function",
    title: "Heun's method",
    difficulty: 3,
    prompt: md`Heun's method (the improved Euler method) predicts with an Euler step and corrects with the average slope: k1 = f(t, y), k2 = f(t + h, y + h·k1), and the new state is y + h·(k1 + k2)/2. Write ´heun_step(f, t, y, h)´. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "t", type: "float" }, { name: "y", type: "float[]" }, { name: "h", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def heun_step(f, t, y, h):
    pass


def check(t, y, h):
    """Used by the tests: one step of y' = [y1, -y0 + sin(t)]. Leave it as it is."""
    f = lambda t, y: np.array([y[1], -y[0] + np.sin(t)])
    return heun_step(f, t, np.array(y, dtype=float), h)` },
    tests: [
      { args: [0, [1, 0], 0.1], expected: [0.995, -0.0950083291676586] },
      { args: [1, [0.5, -0.2], 0.05], expected: [0.4904268387310099, -0.18202764473995217] },
      { args: [0, [0, 1], 1], expected: [1, 0.9207354924039483], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def heun_step(f, t, y, h):
    k1 = f(t, y)
    k2 = f(t + h, y + h * k1)
    return y + h / 2 * (k1 + k2)


def check(t, y, h):
    """Used by the tests: one step of y' = [y1, -y0 + sin(t)]. Leave it as it is."""
    f = lambda t, y: np.array([y[1], -y[0] + np.sin(t)])
    return heun_step(f, t, np.array(y, dtype=float), h)` },
    hints: ["k1 = f(t, y), the slope at the start.", "k2 = f(t + h, y + h * k1), the slope where Euler would land.", "Return y + h / 2 * (k1 + k2)."],
  },

  // ── Finite-difference diffusion ───────────────────────────────────────
  {
    id: "sci-heat-predict",
    conceptId: "sci-heat-equation",
    type: "predict",
    title: "One step of heat flow",
    difficulty: 2,
    prompt: md`The right-hand side is computed in full before anything is assigned, so every interior point is updated from the old values. Predict the output.`,
    code: md`
import numpy as np

u = np.array([0.0, 0.0, 4.0, 0.0, 0.0])
r = 0.25
u[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])
print(u.tolist())
print(u.sum())`,
    output: md`
[0.0, 1.0, 2.0, 1.0, 0.0]
4.0`,
    hints: ["Point 1: 0 + 0.25·(4 − 0 + 0) = 1. Point 2: 4 + 0.25·(0 − 8 + 0) = 2.", "Heat spreads out, but none is lost yet: the total stays 4."],
  },
  {
    id: "sci-heat-step",
    conceptId: "sci-heat-equation",
    type: "function",
    title: "One explicit step",
    difficulty: 2,
    prompt: md`Write ´ftcs_step(u, r)´ that returns the temperatures after one explicit (FTCS) step: every interior point becomes u + r·(right − 2·u + left), and the two end values stay as they are. Update all the interior points at once with slices, and return a new array.`,
    signature: { name: "ftcs_step", params: [{ name: "u", type: "float[]" }, { name: "r", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def ftcs_step(u, r):
    u = np.asarray(u, dtype=float)
    new = u.copy()
    pass` },
    tests: [
      { args: [[0, 0, 1, 0, 0], 0.25], expected: [0, 0.25, 0.5, 0.25, 0] },
      { args: [[1, 1, 1], 0.5], expected: [1, 1, 1], note: "uniform: nothing changes" },
      { args: [[100, 20, 20, 20, 20], 0.4], expected: [100, 52, 20, 20, 20] },
      { args: [[0, 1, 0], 0.5], expected: [0, 0, 0], hidden: true },
      { args: [[5, 3, 8, 1, 9, 2], 0.1], expected: [5, 3.7, 6.8, 2.5, 7.5, 2], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def ftcs_step(u, r):
    u = np.asarray(u, dtype=float)
    new = u.copy()
    new[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])
    return new` },
    hints: ["u[2:] is the right neighbour of every interior point and u[:-2] the left one.", "new[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])", "Return new; its ends are still the old end values."],
  },
  {
    id: "sci-heat-dt",
    conceptId: "sci-heat-equation",
    type: "function",
    title: "The largest stable time step",
    difficulty: 1,
    prompt: md`The explicit scheme is stable only while r = α·Δt/Δx² ≤ ½. Write ´max_stable_dt(alpha, length, nx)´ for a rod of the given length covered by ´nx´ evenly spaced points (ends included), returning the largest stable Δt.`,
    signature: { name: "max_stable_dt", params: [{ name: "alpha", type: "float" }, { name: "length", type: "float" }, { name: "nx", type: "int" }], returns: "float" },
    starter: { python: md`
def max_stable_dt(alpha, length, nx):
    pass` },
    tests: [
      { args: [1e-4, 0.1, 51], expected: 0.02 },
      { args: [1, 1, 11], expected: 0.005 },
      { args: [2.3e-5, 0.5, 101], expected: 0.025 ** 2 / 4.6e-5 / 25, hidden: true },
      { args: [1, 2, 3], expected: 0.5, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
def max_stable_dt(alpha, length, nx):
    dx = length / (nx - 1)
    return dx * dx / (2 * alpha)` },
    hints: ["nx points make nx − 1 gaps: Δx = length / (nx − 1).", "Rearrange α·Δt/Δx² = ½ for Δt."],
  },
  {
    id: "sci-heat-profile",
    conceptId: "sci-heat-equation",
    type: "function",
    title: "March to a given time",
    difficulty: 3,
    prompt: md`On 0 ≤ x ≤ 1 with α = 1 and both ends held at 0, start from u = sin(πx) and march the explicit scheme to the time ´t_end´ on ´nx´ points. Choose the number of steps so that r ≤ 0.4 and the steps land exactly on t_end: n = ceil(t_end / (0.4·Δx²)), then Δt = t_end / n. Return u at all nx points, ends included. The tests compare with the exact solution e^(−π²t)·sin(πx), so you only need to be within half a percent.`,
    signature: { name: "heat_profile", params: [{ name: "nx", type: "int" }, { name: "t_end", type: "float" }], returns: "float[]" },
    starter: { python: md`
import math
import numpy as np


def heat_profile(nx, t_end):
    x = np.linspace(0, 1, nx)
    dx = x[1] - x[0]
    pass` },
    tests: [
      { args: [21, 0.05], expected: heatExact(21, 0.05) },
      { args: [31, 0.1], expected: heatExact(31, 0.1), hidden: true },
    ],
    compare: { mode: "float", tol: 5e-3 },
    solutions: { python: md`
import math
import numpy as np


def heat_profile(nx, t_end):
    x = np.linspace(0, 1, nx)
    dx = x[1] - x[0]
    n = math.ceil(t_end / (0.4 * dx * dx))
    dt = t_end / n
    r = dt / dx ** 2
    u = np.sin(np.pi * x)
    for _ in range(n):
        u[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])
    return u` },
    hints: ["n = math.ceil(t_end / (0.4 * dx * dx)) steps of dt = t_end / n, so r = dt / dx ** 2 is at most 0.4.", "Start from u = np.sin(np.pi * x); the end values are (almost exactly) 0 and stay there.", "Repeat the one-line slice update n times."],
    explanation: md`Comparing with an exact solution is the first step in verifying any solver. Repeat this on finer grids and the error falls by about four times each time Δx halves: the scheme is second-order in space (and, with r fixed, first-order in time, which comes to the same thing).`,
  },
  {
    id: "sci-heat-insulated",
    conceptId: "sci-heat-equation",
    type: "function",
    title: "An insulated end",
    difficulty: 3,
    prompt: md`Now the right end is insulated (no heat flows through it) while the left end stays fixed. With a ghost point mirrored across the boundary, the last value is updated as ´u[-1] + 2 * r * (u[-2] - u[-1])´. Write ´ftcs_insulated_step(u, r)´: the usual update on the interior, the left value unchanged and this rule at the right end, all computed from the old values.`,
    signature: { name: "ftcs_insulated_step", params: [{ name: "u", type: "float[]" }, { name: "r", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def ftcs_insulated_step(u, r):
    u = np.asarray(u, dtype=float)
    new = u.copy()
    pass` },
    tests: [
      { args: [[1, 0, 0], 0.25], expected: [1, 0.25, 0] },
      { args: [[1, 0.5, 0.2], 0.5], expected: [1, 0.6, 0.5] },
      { args: [[0, 1, 1, 1], 0.25], expected: [0, 0.75, 1, 1], hidden: true },
      { args: [[2, 2, 2, 2], 0.4], expected: [2, 2, 2, 2], hidden: true, note: "uniform stays uniform" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def ftcs_insulated_step(u, r):
    u = np.asarray(u, dtype=float)
    new = u.copy()
    new[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])
    new[-1] = u[-1] + 2 * r * (u[-2] - u[-1])
    return new` },
    hints: ["Do the interior exactly as in the explicit step, writing into new.", "Then new[-1] = u[-1] + 2 * r * (u[-2] - u[-1]), reading the old values from u."],
  },
  {
    id: "sci-heat-implicit",
    conceptId: "sci-heat-equation",
    type: "function",
    title: "One implicit step",
    difficulty: 4,
    prompt: md`A backward-Euler (implicit) step finds the new interior values v from (1 + 2r)·v[i] − r·v[i−1] − r·v[i+1] = u[i], with the two end values held fixed (they move to the right-hand side wherever they appear). Write ´btcs_step(u, r)´ returning the whole new array. Build the tridiagonal matrix for the interior unknowns and use ´np.linalg.solve´ (or ´scipy.linalg.solve_banded´).`,
    signature: { name: "btcs_step", params: [{ name: "u", type: "float[]" }, { name: "r", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def btcs_step(u, r):
    u = np.asarray(u, dtype=float)
    m = len(u) - 2          # interior unknowns
    pass` },
    tests: [
      { args: [[0, 0, 1, 0, 0], 1], expected: [0, 1 / 7, 3 / 7, 1 / 7, 0] },
      { args: [[1, 1, 1], 10], expected: [1, 1, 1], note: "already steady" },
      { args: [[1, 0, 0, 0], 0.5], expected: [1, 0.26666666666666666, 0.06666666666666667, 0], hidden: true },
      { args: [[0, 2, 0, 2, 0, 2], 0.25], expected: [0, 1.4146341463414636, 0.48780487804878053, 1.5121951219512195, 0.5853658536585366, 2], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def btcs_step(u, r):
    u = np.asarray(u, dtype=float)
    m = len(u) - 2          # interior unknowns
    A = (np.diag(np.full(m, 1 + 2 * r))
         - np.diag(np.full(m - 1, r), 1)
         - np.diag(np.full(m - 1, r), -1))
    rhs = u[1:-1].copy()
    rhs[0] += r * u[0]
    rhs[-1] += r * u[-1]
    new = u.copy()
    new[1:-1] = np.linalg.solve(A, rhs)
    return new` },
    hints: ["The matrix has 1 + 2r on the diagonal and −r beside it, for the m = len(u) − 2 interior points.", "The right-hand side is u[1:-1], plus r·u[0] in its first entry and r·u[-1] in its last.", "Solve, then put the result back between the unchanged end values."],
  },
  {
    id: "sci-heat-steady",
    conceptId: "sci-heat-equation",
    type: "function",
    title: "How long until it's steady?",
    difficulty: 3,
    prompt: md`A rod of ´nx´ points starts at 0 everywhere except its left end, which is held at 1 (the right end is held at 0). March the explicit scheme with ratio ´r´, and stop after the first step in which the largest absolute change of any value is below ´tol´. Return the number of steps taken.`,
    signature: { name: "steps_to_steady", params: [{ name: "nx", type: "int" }, { name: "r", type: "float" }, { name: "tol", type: "float" }], returns: "int" },
    starter: { python: md`
import numpy as np


def steps_to_steady(nx, r, tol):
    u = np.zeros(nx)
    u[0] = 1.0
    pass` },
    tests: [
      { args: [11, 0.5, 1e-4], expected: 130 },
      { args: [11, 0.25, 1e-4], expected: 205 },
      { args: [21, 0.4, 1e-5], expected: 652, hidden: true },
      { args: [6, 0.5, 1e-3], expected: 27, hidden: true },
    ],
    solutions: { python: md`
import numpy as np


def steps_to_steady(nx, r, tol):
    u = np.zeros(nx)
    u[0] = 1.0
    steps = 0
    while True:
        new = u.copy()
        new[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])
        steps += 1
        change = np.abs(new - u).max()
        u = new
        if change < tol:
            return steps` },
    hints: ["Keep the old array: compute new from u, then the change is np.abs(new - u).max().", "Count the step before testing, so the step that brings the change below tol is included."],
  },

  // ── Laplace and Poisson solvers ───────────────────────────────────────
  {
    id: "sci-lap-predict",
    conceptId: "sci-laplace-solver",
    type: "predict",
    title: "A Jacobi sweep by hand",
    difficulty: 2,
    prompt: md`Each interior value becomes the average of its four neighbours, all taken from the old grid, because the right-hand side is evaluated before anything is written. Predict the output.`,
    code: md`
import numpy as np

u = np.zeros((3, 4))
u[0, :] = 8.0
u[1:-1, 1:-1] = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2])
print(u[1].tolist())`,
    output: md`[0.0, 2.0, 2.0, 0.0]`,
    hints: ["Only row 1, columns 1 and 2, are interior.", "Each of them has one neighbour at 8 (in row 0) and three at 0."],
  },
  {
    id: "sci-lap-sweep",
    conceptId: "sci-laplace-solver",
    type: "function",
    title: "One Jacobi sweep",
    difficulty: 2,
    prompt: md`Write ´jacobi_sweep(u)´ for a 2-D grid given as a list of rows: return a new grid in which every interior value is the average of its four neighbours in the old grid, and the boundary values (the first and last rows and columns) are unchanged. Use slices, no loops.`,
    signature: { name: "jacobi_sweep", params: [{ name: "u", type: "any" }], returns: "any" },
    starter: { python: md`
import numpy as np


def jacobi_sweep(u):
    u = np.asarray(u, dtype=float)
    new = u.copy()
    pass` },
    tests: [
      { args: [[[0, 0, 0], [0, 0, 0], [4, 4, 4]]], expected: [[0, 0, 0], [0, 1, 0], [4, 4, 4]] },
      { args: [[[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [4, 4, 4, 4]]], expected: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 1, 1, 0], [4, 4, 4, 4]] },
      { args: [[[1, 2, 3, 4], [5, 0, 0, 6], [7, 0, 0, 8], [9, 10, 11, 12]]], expected: [[1, 2, 3, 4], [5, 1.75, 2.25, 6], [7, 4.25, 4.75, 8], [9, 10, 11, 12]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def jacobi_sweep(u):
    u = np.asarray(u, dtype=float)
    new = u.copy()
    new[1:-1, 1:-1] = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2])
    return new` },
    hints: ["The interior block is u[1:-1, 1:-1]; shift it by one row or one column to reach each neighbour.", "u[2:, 1:-1], u[:-2, 1:-1], u[1:-1, 2:] and u[1:-1, :-2] all have the interior's shape.", "new[1:-1, 1:-1] = 0.25 * (the sum of the four)"],
  },
  {
    id: "sci-lap-residual",
    conceptId: "sci-laplace-solver",
    type: "function",
    title: "Measure the residual",
    difficulty: 3,
    prompt: md`For Laplace's equation the residual at an interior point is the discrete Laplacian there: (the sum of the four neighbours − 4·u) / h². Write ´max_residual(u, h)´ that returns the largest absolute residual over the interior points, without loops. It is zero only when the grid satisfies the discrete equation exactly.`,
    signature: { name: "max_residual", params: [{ name: "u", type: "any" }, { name: "h", type: "float" }], returns: "float" },
    starter: { python: md`
import numpy as np


def max_residual(u, h):
    u = np.asarray(u, dtype=float)
    pass` },
    tests: [
      { args: [grid(4, (i, j) => i * i - j * j), 1], expected: 0, note: "x² − y² is harmonic" },
      { args: [grid(4, (i, j) => i * i + j * j), 1], expected: 4 },
      { args: [grid(4, (i, j) => i * i + j * j), 0.5], expected: 16 },
      { args: [[[0, 0, 0], [0, 1, 0], [0, 0, 0]], 0.1], expected: 400, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def max_residual(u, h):
    u = np.asarray(u, dtype=float)
    lap = (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2] - 4 * u[1:-1, 1:-1]) / h ** 2
    return np.abs(lap).max()` },
    hints: ["Use the same four neighbour slices as a Jacobi sweep.", "Subtract 4 * u[1:-1, 1:-1], divide by h ** 2, then take np.abs(...).max()."],
  },
  {
    id: "sci-lap-plate",
    conceptId: "sci-laplace-solver",
    type: "function",
    title: "Solve a heated plate",
    difficulty: 3,
    prompt: md`An n × n grid has its top edge (the last row) held at ´top´, its left edge (the first column) at ´left´, and its other two edges at 0. Starting from zeros inside, repeat Jacobi sweeps until the largest change in a sweep is below ´tol´, then return the interior values (rows and columns 1 to n − 2) as a list of rows.`,
    signature: { name: "laplace_plate", params: [{ name: "n", type: "int" }, { name: "top", type: "float" }, { name: "left", type: "float" }, { name: "tol", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def laplace_plate(n, top, left, tol):
    u = np.zeros((n, n))
    u[:, 0] = left
    u[-1, :] = top
    pass` },
    tests: [
      { args: [4, 100, 0, 1e-10], expected: [[12.5, 12.5], [37.5, 37.5]] },
      {
        args: [5, 100, 40, 1e-10],
        expected: [
          [24.285714285714285, 17.32142857142857, 10],
          [39.82142857142857, 35, 22.67857142857143],
          [60, 60.17857142857142, 45.714285714285715],
        ],
      },
      {
        args: [5, 0, 10, 1e-10],
        expected: [
          [4.285714285714286, 1.875, 0.7142857142857142],
          [5.267857142857142, 2.5, 0.9821428571428572],
          [4.2857142857142865, 1.875, 0.7142857142857143],
        ],
        hidden: true,
      },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np


def laplace_plate(n, top, left, tol):
    u = np.zeros((n, n))
    u[:, 0] = left
    u[-1, :] = top
    while True:
        new = u.copy()
        new[1:-1, 1:-1] = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2])
        change = np.abs(new - u).max()
        u = new
        if change < tol:
            return u[1:-1, 1:-1]` },
    hints: ["Loop with while True: make a sweep into new, measure the change against u, then let u = new.", "Stop when the change is below tol and return u[1:-1, 1:-1]."],
  },
  {
    id: "sci-lap-poisson",
    conceptId: "sci-laplace-solver",
    type: "function",
    title: "Poisson with a source",
    difficulty: 4,
    prompt: md`Poisson's equation ∇²u = f adds a source term, and the Jacobi update becomes u = (sum of the four neighbours − h²·f) / 4. On the unit square covered by an n × n grid (so h = 1/(n − 1)), with u = 0 on every edge and a constant f, iterate until the largest change in a sweep is below ´tol´ and return the value at the centre point (n is odd).`,
    signature: { name: "poisson_centre", params: [{ name: "n", type: "int" }, { name: "f", type: "float" }, { name: "tol", type: "float" }], returns: "float" },
    starter: { python: md`
import numpy as np


def poisson_centre(n, f, tol):
    h = 1.0 / (n - 1)
    u = np.zeros((n, n))
    pass` },
    tests: [
      { args: [3, -2, 1e-12], expected: 0.125 },
      { args: [5, -1, 1e-12], expected: 0.0703125 },
      { args: [11, -1, 1e-12], expected: 0.07309843553416114, hidden: true },
      { args: [21, -4, 1e-11], expected: 0.2941068369335608, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np


def poisson_centre(n, f, tol):
    h = 1.0 / (n - 1)
    u = np.zeros((n, n))
    while True:
        new = u.copy()
        new[1:-1, 1:-1] = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2] - h * h * f)
        change = np.abs(new - u).max()
        u = new
        if change < tol:
            return u[n // 2, n // 2]` },
    hints: ["It's the Jacobi sweep with − h * h * f inside the brackets.", "The centre of an odd n × n grid is u[n // 2, n // 2]."],
    explanation: md`In incompressible CFD this is the pressure equation: every time step solves a Poisson problem whose source comes from the velocity field, and it's usually the most expensive part of the step. That's why production codes use multigrid or conjugate-gradient solvers instead of plain Jacobi.`,
  },
  {
    id: "sci-lap-omega",
    conceptId: "sci-laplace-solver",
    type: "function",
    title: "The best relaxation factor",
    difficulty: 2,
    prompt: md`For Laplace's equation on a square n × n grid (h = 1/(n − 1)), successive over-relaxation converges fastest with ω = 2 / (1 + sin(πh)). Write ´optimal_omega(n)´.`,
    signature: { name: "optimal_omega", params: [{ name: "n", type: "int" }], returns: "float" },
    starter: { python: md`
import numpy as np


def optimal_omega(n):
    pass` },
    tests: [
      { args: [3], expected: 1, note: "h = ½" },
      { args: [11], expected: 2 / (1 + Math.sin(Math.PI / 10)) },
      { args: [31], expected: 2 / (1 + Math.sin(Math.PI / 30)), hidden: true },
      { args: [101], expected: 2 / (1 + Math.sin(Math.PI / 100)), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def optimal_omega(n):
    h = 1.0 / (n - 1)
    return 2 / (1 + np.sin(np.pi * h))` },
    hints: ["h = 1.0 / (n - 1)", "2 / (1 + np.sin(np.pi * h))"],
  },
  {
    id: "sci-lap-red-black",
    conceptId: "sci-laplace-solver",
    type: "function",
    title: "A red–black Gauss–Seidel sweep",
    difficulty: 4,
    prompt: md`Colour the grid like a chessboard: the point in row i and column j is red when i + j is even. A red–black Gauss–Seidel sweep first replaces every red interior value with the average of its four neighbours, then does the same for the black interior values, using the red values it has just computed. Write ´red_black_sweep(u)´ with boolean masks and slices (no loops), returning the new grid.`,
    signature: { name: "red_black_sweep", params: [{ name: "u", type: "any" }], returns: "any" },
    starter: { python: md`
import numpy as np


def red_black_sweep(u):
    u = np.array(u, dtype=float)
    i, j = np.indices(u.shape)
    pass` },
    tests: [
      { args: [[[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [4, 4, 4, 4]]], expected: [[0, 0, 0, 0], [0, 0, 0.25, 0], [0, 1.25, 1, 0], [4, 4, 4, 4]] },
      {
        args: [[[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [8, 8, 8, 8, 8]]],
        expected: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0.5, 0, 0.5, 0], [0, 2, 3, 2, 0], [8, 8, 8, 8, 8]],
      },
      { args: [[[1, 2, 3, 4], [5, 0, 0, 6], [7, 0, 0, 8], [9, 10, 11, 12]]], expected: [[1, 2, 3, 4], [5, 1.75, 3.875, 6], [7, 5.875, 4.75, 8], [9, 10, 11, 12]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def red_black_sweep(u):
    u = np.array(u, dtype=float)
    i, j = np.indices(u.shape)
    red = ((i + j) % 2 == 0)[1:-1, 1:-1]
    inner = u[1:-1, 1:-1]          # a view: writing to it updates u
    avg = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2])
    inner[red] = avg[red]
    avg = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2])
    inner[~red] = avg[~red]
    return u` },
    hints: ["red = ((i + j) % 2 == 0)[1:-1, 1:-1] is a mask over the interior block.", "inner = u[1:-1, 1:-1] is a view, so inner[red] = avg[red] updates u in place.", "Recompute the averages after the red update, then assign the black points with ~red."],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "sci-numpy-arrays",
    language: "python",
    minutes: 40,
    objective: "Create NumPy arrays, read their shape and dtype, index and slice them in one and two dimensions, and know when a slice shares memory with the original.",
    stages: [
      {
        kind: "read",
        title: "Arrays: one type, maths on every element",
        body: md`
A Python list can hold anything, so arithmetic on its contents needs a loop. A NumPy **array** holds numbers of a single type (its ´dtype´) in one block of memory, and arithmetic applies to every element at once, in compiled code. Nearly all scientific Python, from SciPy to the data and machine-learning libraries, is built on it.

´´´python
import numpy as np

speeds = np.array([12.0, 15.5, 9.8, 20.1])   # m/s
print(speeds * 3.6)                          # km/h, every element at once
print(speeds.mean(), speeds.max())
print(speeds.dtype, speeds.shape, speeds.size)
´´´

With a list, ´*´ means repetition instead:

´´´python
print([1.0, 2.0] * 3)
´´´

´import numpy as np´ is the universal convention. The first time anything imports NumPy, your browser downloads it (about 3 MB, once); after that it's cached.`,
      },
      {
        kind: "read",
        title: "Making arrays",
        body: md`
´´´python
import numpy as np

print(np.zeros(4))
print(np.ones((2, 3)))           # a shape is a tuple: 2 rows, 3 columns
print(np.arange(0, 10, 2))       # like range(): the stop is excluded
x = np.linspace(0.0, 1.0, 5)     # 5 points, both ends included
print(x)
print(x[1] - x[0])               # the spacing: (1 - 0) / (5 - 1)
´´´

Use ´np.linspace(a, b, n)´ for grids, where you know how many points you want: n points have n − 1 gaps, so the spacing is (b − a)/(n − 1). Use ´np.arange´ for integer steps; with a float step, rounding can make it include or miss the end point.

´reshape´ arranges the same numbers into a new shape, filling it row by row:

´´´python
import numpy as np

a = np.arange(6)
print(a.reshape(2, 3))
print(a.reshape(3, 2).shape)
´´´`,
        question: { type: "choice", prompt: "What is the spacing of `np.linspace(0, 2, 5)`?", options: ["0.5", "0.4", "0.25", "2"], explanation: "5 points make 4 gaps across a length of 2." },
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-arr-predict" },
      {
        kind: "read",
        title: "Indexing, slicing and views",
        body: md`
Index a 2-D array with ´[row, column]´, counting from 0. Negative indices count from the end, and a slice ´start:stop:step´ works on each axis.

´´´python
import numpy as np

grid = np.arange(12).reshape(3, 4)
print(grid)
print(grid[1, 2])        # row 1, column 2
print(grid[:, 0])        # every row, column 0
print(grid[-1])          # the last row
print(grid[1:, 2:])      # a 2 × 2 block
print(grid[::2, ::2])    # every other row and column
´´´

A slice is a **view** of the same memory, not a copy, so writing through it changes the original:

´´´python
import numpy as np

x = np.array([1.0, 2.0, 3.0, 4.0])
inner = x[1:-1]
inner[:] = 0.0
print(x)                 # the original changed

safe = x[1:-1].copy()    # an independent copy
safe[:] = 9.0
print(x)                 # unchanged this time
´´´

Views are why slicing is fast even on huge arrays, and the solvers later in this course rely on them. Reach for ´.copy()´ when you need an independent array.`,
      },
      { kind: "exercise", title: "Indexing", exerciseId: "sci-arr-corners" },
      { kind: "exercise", title: "Slices", exerciseId: "sci-arr-centres" },
      { kind: "exercise", title: "Debugging", exerciseId: "sci-arr-fix-view" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How is a NumPy array different from a Python list, and what is a view?`,
        keyIdeas: ["An array has one dtype and a fixed shape, stored in one block of memory", "Arithmetic and functions apply to every element at once", "A slice is a view that shares memory with the original; .copy() makes an independent array"],
        modelAnswer: md`An array stores numbers of one type with a fixed shape in a single block of memory, so operations like ´x * 3.6´ or ´np.sqrt(x)´ act on every element in compiled code, with no Python loop. Indexing uses ´[row, column]´ from 0, and slicing gives a view: a window onto the same memory, so writing through the slice changes the original. Use ´.copy()´ when you need an independent array.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sci-arr-rms", "sci-arr-coarsen"], pass: 1 },
    ],
  },
  {
    conceptId: "sci-vectorization",
    language: "python",
    minutes: 45,
    objective: "Replace Python loops with whole-array expressions: universal functions, broadcasting, boolean masks, np.where, reductions along an axis, cumsum and diff.",
    stages: [
      {
        kind: "read",
        title: "Write the formula once",
        body: md`
A loop over elements runs one step at a time in the Python interpreter. The same formula applied to whole arrays runs its loop in compiled code, typically 10 to 100 times faster, and reads like the maths on paper:

´´´python
import time
import numpy as np

x = np.linspace(0, 10, 200_000)

t0 = time.perf_counter()
slow = [3 * v**2 + 2 * v + 1 for v in x]
t1 = time.perf_counter()
fast = 3 * x**2 + 2 * x + 1
t2 = time.perf_counter()

print(f"loop: {1000 * (t1 - t0):.1f} ms    array: {1000 * (t2 - t1):.1f} ms")
print(np.allclose(slow, fast))
´´´

NumPy's maths functions (´np.sin´, ´np.exp´, ´np.sqrt´, ´np.abs´, ´np.hypot´ and the rest) work element by element on arrays; the ´math´ module's versions only accept single numbers.`,
      },
      {
        kind: "read",
        title: "Broadcasting and axes",
        body: md`
Arrays of different shapes combine when their shapes are **compatible**: compare the shapes from the right, and each pair of sizes must be equal or one of them must be 1. A size-1 dimension is stretched to match, without copying, and a single number broadcasts against anything.

´´´python
import numpy as np

col = np.array([[0], [10], [20]])   # shape (3, 1)
row = np.array([1, 2, 3, 4])        # shape (4,)
print(col + row)                    # shape (3, 4): every pair

x = np.array([1.0, 2.0, 3.0])
print(x[:, None] * x)               # x[:, None] is x as a column: a multiplication table
´´´

**Reductions** such as ´sum´, ´mean´, ´min´ and ´max´ take an ´axis´. ´axis=0´ collapses the rows, leaving one result per column; ´axis=1´ collapses the columns. Reducing along an axis and broadcasting the result back is a pattern you'll use constantly:

´´´python
import numpy as np

table = np.array([[1.0, 20.0],
                  [3.0, 40.0],
                  [5.0, 60.0]])
means = table.mean(axis=0)           # one mean per column, shape (2,)
print(means)
print(table - means)                 # each column minus its own mean
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-vec-predict" },
      { kind: "exercise", title: "A formula on arrays", exerciseId: "sci-vec-drag" },
      {
        kind: "read",
        title: "Masks, where, diff and cumsum",
        body: md`
A comparison on an array gives a **boolean mask**. Use it to select, count or assign; ´np.where(condition, a, b)´ picks from a or b element by element.

´´´python
import numpy as np

t = np.array([12.0, 35.5, 18.2, 41.0, 29.9])   # temperatures (°C)
hot = t > 30
print(hot)
print(t[hot])                   # only the hot readings
print(hot.sum(), hot.mean())    # how many, and what fraction

print(np.where(t > 40, 40.0, t))   # cap at 40
t[t < 15] = 15.0                   # assign through a mask
print(t)
´´´

Combine conditions with ´&´ (and), ´|´ (or) and ´~´ (not), with brackets around each: ´(t > 15) & (t < 30)´. Python's own ´and´ and ´or´ raise an error on arrays.

Neighbouring elements meet through offset slices, or ´np.diff´; running totals come from ´np.cumsum´:

´´´python
import numpy as np

x = np.array([0.0, 1.0, 4.0, 9.0, 16.0])
print(np.diff(x))            # x[1:] - x[:-1], one element shorter
print(np.cumsum(x))          # running total
´´´`,
      },
      { kind: "exercise", title: "Masks", exerciseId: "sci-vec-exceed" },
      { kind: "exercise", title: "Broadcasting", exerciseId: "sci-vec-scale" },
      { kind: "exercise", title: "Slices instead of loops", exerciseId: "sci-vec-trapezoid" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain broadcasting, and how you would replace a loop that looks at neighbouring elements.`,
        keyIdeas: ["Shapes are compared from the right; sizes must match or be 1", "A size-1 dimension (or a single number) is stretched to match, without copying", "Neighbours are reached with offset slices such as x[1:] and x[:-1], or np.diff"],
        modelAnswer: md`Broadcasting lets arrays of different shapes combine. NumPy compares the shapes from the right; each pair of sizes must be equal or one of them 1, and a size-1 dimension is stretched without copying. So a (3, 4) table minus a (4,) row subtracts the row from every row, and ´x[:, None] * x´ makes a table of all the products. A loop over neighbours becomes offset slices: ´x[1:] - x[:-1]´ (´np.diff´) is every difference at once, and ´(y[:-1] + y[1:]) / 2´ is every interval's average.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sci-vec-moving-average", "sci-vec-pairwise"], pass: 1 },
    ],
  },
  {
    conceptId: "sci-plotting",
    language: "python",
    minutes: 40,
    objective: "Make clear, labelled figures with Matplotlib: line plots with several series, log axes for convergence studies, stacked panels, and contour and arrow plots of 2-D fields.",
    stages: [
      {
        kind: "read",
        title: "A first figure",
        body: md`
Matplotlib's ´pyplot´ module draws figures, and ´import matplotlib.pyplot as plt´ is the convention. Here, every figure your code makes appears under its output when it finishes. (In an ordinary script, ´plt.show()´ opens a window; here it's optional.)

´´´python
import numpy as np
import matplotlib.pyplot as plt

t = np.linspace(0, 2, 400)
x = np.exp(-t) * np.cos(2 * np.pi * 3 * t)

plt.plot(t, x)
plt.xlabel("time (s)")
plt.ylabel("displacement (m)")
plt.title("A damped oscillation")
plt.grid(True)
plt.show()
´´´

Label every axis with its quantity **and its unit**: a figure without units can't be checked, by you or by anyone else. The first plot downloads Matplotlib (about 10 MB, once).`,
      },
      {
        kind: "read",
        title: "Figures, axes and legends",
        body: md`
For anything beyond a quick plot, ask for the figure and its axes with ´plt.subplots()´ and call methods on the axes. Each ´ax.plot´ adds a line; a ´label´ plus ´ax.legend()´ says which line is which, and a format string such as ´"o-"´ (circles joined by lines) or ´"--"´ (dashed) sets the style.

´´´python
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 1, 11)
fig, ax = plt.subplots(figsize=(6, 4))
ax.plot(x, x**2, "o-", label="x²")
ax.plot(x, x**3, "--", label="x³")
ax.set_xlabel("x")
ax.set_ylabel("y")
ax.legend()
´´´

Several panels share a figure with ´plt.subplots(rows, columns)´, which returns an array of axes:

´´´python
import numpy as np
import matplotlib.pyplot as plt

t = np.linspace(0, 10, 300)
fig, (top, bottom) = plt.subplots(2, 1, sharex=True, figsize=(6, 5))
top.plot(t, np.sin(t))
top.set_ylabel("position (m)")
bottom.plot(t, np.cos(t), color="tab:orange")
bottom.set_ylabel("velocity (m/s)")
bottom.set_xlabel("time (s)")
´´´`,
      },
      { kind: "exercise", title: "Labels", exerciseId: "sci-plot-labels" },
      { kind: "exercise", title: "Legends", exerciseId: "sci-plot-two-series" },
      {
        kind: "read",
        title: "Log axes and convergence",
        body: md`
When a quantity spans orders of magnitude, plot it on logarithmic axes. In a convergence study the error usually behaves like $e = C h^p$; taking logs gives $\log e = \log C + p \log h$, a straight line whose slope is the order of accuracy $p$. ´np.polyfit´ on the logarithms measures that slope.

´´´python
import numpy as np
import matplotlib.pyplot as plt

h = np.array([0.1, 0.05, 0.025, 0.0125])
err_first = 0.8 * h            # a first-order method
err_second = 0.5 * h**2        # a second-order method

fig, ax = plt.subplots()
ax.loglog(h, err_first, "o-", label="first order")
ax.loglog(h, err_second, "s-", label="second order")
ax.set_xlabel("step size h")
ax.set_ylabel("error")
ax.legend()

slope, intercept = np.polyfit(np.log(h), np.log(err_second), 1)
print(f"slope: {slope:.2f}")
´´´

´ax.semilogy´ makes only the y axis logarithmic: the usual way to show a solver's residual falling iteration by iteration.`,
      },
      { kind: "exercise", title: "Order from a log–log plot", exerciseId: "sci-plot-order" },
      {
        kind: "read",
        title: "Fields: contours and arrows",
        body: md`
A function of two variables needs values on a grid. ´np.meshgrid(x, y)´ returns arrays ´X´ and ´Y´ of shape (len(y), len(x)), so a formula in X and Y evaluates the whole field at once. ´contour´ draws level lines (here, the streamlines of potential flow past a cylinder) and ´contourf´ fills between them.

´´´python
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(-3, 3, 200)
y = np.linspace(-2, 2, 140)
X, Y = np.meshgrid(x, y)
R2 = X**2 + Y**2
psi = Y * (1 - 1 / R2)               # stream function, cylinder of radius 1
psi[R2 < 1] = np.nan                 # blank out the inside of the cylinder

fig, ax = plt.subplots(figsize=(7, 4))
ax.contour(X, Y, psi, levels=np.linspace(-2, 2, 21), colors="k", linewidths=0.8, linestyles="solid")
ax.add_patch(plt.Circle((0, 0), 1, color="0.8"))
ax.set_aspect("equal")
ax.set_title("Streamlines of flow past a cylinder")
´´´

´quiver´ draws arrows for a vector field:

´´´python
import numpy as np
import matplotlib.pyplot as plt

X, Y = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(-1, 1, 15))
U, V = -Y, X                         # solid-body rotation
fig, ax = plt.subplots(figsize=(4.5, 4.5))
ax.quiver(X, Y, U, V)
ax.set_aspect("equal")
ax.set_title("u = −y, v = x")
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-plot-predict" },
      { kind: "exercise", title: "Grids for contour plots", exerciseId: "sci-plot-field" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What makes a scientific figure trustworthy, and how do you read a method's order of accuracy from a plot?`,
        keyIdeas: ["Every axis labelled with its quantity and unit, with a legend when there are several series", "Log axes for quantities that span orders of magnitude", "On log–log axes, error ∝ hᵖ is a straight line whose slope is the order p"],
        modelAnswer: md`A figure can be checked only if every axis says what it shows and in what unit, and a legend identifies each series. Quantities that span orders of magnitude, such as errors and residuals, belong on log axes. If the error behaves like C·hᵖ, then log e = log C + p·log h, so on log–log axes the points fall on a straight line of slope p: fit it with ´np.polyfit´ on the logs to measure the order.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sci-plot-panels", "sci-plot-residuals"], pass: 1 },
    ],
  },
  {
    conceptId: "sci-matlab-bridge",
    language: "python",
    minutes: 30,
    objective: "Translate MATLAB habits into NumPy: 0-based, end-exclusive indexing, * versus @, transposes, A\\b, find and sum, and why assignment doesn't copy.",
    stages: [
      {
        kind: "read",
        title: "A phrasebook",
        body: md`
NumPy covers what MATLAB is mostly used for in engineering: arrays and linear algebra, plotting through Matplotlib, and integration, optimisation and signal processing through SciPy. It's also free. Most of the translation is mechanical:

| MATLAB | NumPy | Watch out |
|---|---|---|
| ´a(1)´, ´a(end)´ | ´a[0]´, ´a[-1]´ | indices start at 0 |
| ´a(2:4)´ | ´a[1:4]´ | the stop is excluded |
| ´1:n´ | ´np.arange(1, n + 1)´ | |
| ´linspace(0, 1, n)´ | ´np.linspace(0, 1, n)´ | the same |
| ´zeros(n)´ | ´np.zeros((n, n))´ | ´np.zeros(n)´ is a 1-D vector |
| ´A * B´ | ´A @ B´ | the matrix product |
| ´A .* B´, ´A .^ 2´ | ´A * B´, ´A ** 2´ | element by element |
| ´A'´ | ´A.T´ | ´A.conj().T´ for complex |
| ´A \ b´ | ´np.linalg.solve(A, b)´ | |
| ´size(A)´, ´numel(A)´ | ´A.shape´, ´A.size´ | |
| ´find(x > 0)´ | ´np.nonzero(x > 0)[0]´ | 0-based indices |
| ´sum(A)´ | ´A.sum(axis=0)´ | MATLAB sums down columns |
| ´B = A´ | ´B = A.copy()´ | plain assignment shares the array |
| ´hold on; plot(...)´ | ´ax.plot(...)´ twice | |

´´´python
import numpy as np

A = np.array([[2.0, 1.0],
              [1.0, 3.0]])
b = np.array([3.0, 5.0])

print(A * A)                 # element by element, like A.*A
print(A @ A)                 # the matrix product, like A*A
print(A.T)                   # like A'
x = np.linalg.solve(A, b)    # like A\b
print(x, A @ x)
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-ml-predict" },
      {
        kind: "read",
        title: "The bugs MATLAB users meet first",
        body: md`
**Assignment doesn't copy.** In MATLAB ´B = A´ behaves like a copy. In Python it gives the same array a second name:

´´´python
import numpy as np

A = np.zeros(3)
B = A          # B is another name for the same array
B[0] = 7.0
print(A)       # MATLAB would print 0 0 0
´´´

**1-D arrays are neither rows nor columns.** ´v.T´ does nothing to a 1-D array. Use ´v[:, None]´ for a column, ´v @ w´ for a dot product and ´np.outer(v, w)´ for an outer product:

´´´python
import numpy as np

v = np.array([1.0, 2.0, 3.0])
print(v.T.shape, v[:, None].shape)
print(v @ v)
print(np.outer(v, v))
´´´

**^ is not a power.** ´x^2´ is bitwise XOR in Python (and an error for floats); write ´x**2´.

**Loop bounds shift.** MATLAB's ´for i = 2:n-1´ over the interior of an n-point array becomes ´for i in range(1, n - 1)´ in Python, or better, no loop at all: ´u(i+1)´ for every interior i is the slice ´u[2:]´.`,
      },
      { kind: "exercise", title: "Loops to slices", exerciseId: "sci-ml-second-diff" },
      { kind: "exercise", title: "Copies", exerciseId: "sci-ml-fix-copy" },
      { kind: "exercise", title: "find", exerciseId: "sci-ml-find" },
      { kind: "exercise", title: "Axes", exerciseId: "sci-ml-sum-dim" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`A colleague is moving a MATLAB script to Python. Which three translation mistakes would you warn them about first?`,
        keyIdeas: ["Indices start at 0 and slices exclude their stop: MATLAB's a(2:4) is a[1:4]", "* is element by element in NumPy; the matrix product is @ (and ^ is not a power)", "B = A shares the array; use .copy() for an independent one"],
        modelAnswer: md`First, indexing: NumPy counts from 0 and a slice stops before its end, so ´a(2:4)´ becomes ´a[1:4]´ and ´a(end)´ becomes ´a[-1]´. Second, multiplication: ´*´ is element by element (MATLAB's ´.*´) and the matrix product is ´@´; ´^´ is XOR, so powers are ´**´. Third, copies: ´B = A´ makes B another name for the same array, so changing B changes A; use ´A.copy()´.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sci-ml-fit-line", "sci-ml-predict-2"], pass: 1 },
    ],
  },
  {
    conceptId: "sci-linear-algebra",
    language: "python",
    minutes: 45,
    objective: "Build vectors and matrices, multiply with @, solve Ax = b with np.linalg.solve, check residuals and condition numbers, compute eigenvalues, and fit models by least squares.",
    stages: [
      {
        kind: "read",
        title: "Matrices and @",
        body: md`
´´´python
import numpy as np

A = np.array([[4.0, -1.0, 0.0],
              [-1.0, 4.0, -1.0],
              [0.0, -1.0, 4.0]])
x = np.array([1.0, 2.0, 3.0])
print(A @ x)                 # matrix-vector product
print(A.T @ A)               # transpose, then the matrix product
print(np.eye(3))             # the identity
print(np.diag([1.0, 2.0, 3.0]))
´´´

´@´ is the matrix product; ´*´ multiplies element by element. Mixing them up gives a result of the right shape and the wrong values, so check new code on a small example you can work by hand.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-la-predict" },
      {
        kind: "read",
        title: "Solving Ax = b",
        body: md`
´np.linalg.solve´ factorises A (Gaussian elimination with pivoting, an LU decomposition) and solves. Computing the inverse and multiplying, ´np.linalg.inv(A) @ b´, does more work and is less accurate, so avoid it. Then check two things: the **residual** $\|Ax - b\|$, and the **condition number** $\kappa(A)$, which bounds how much relative errors in the data can be amplified. Expect to lose about $\log_{10}\kappa$ significant digits.

´´´python
import numpy as np

A = np.array([[4.0, -1.0, 0.0],
              [-1.0, 4.0, -1.0],
              [0.0, -1.0, 4.0]])
b = np.array([2.0, 4.0, 10.0])
x = np.linalg.solve(A, b)
print(x)
print("residual:", np.linalg.norm(A @ x - b))
print("condition number:", np.linalg.cond(A))

H = 1 / (np.arange(8)[:, None] + np.arange(8) + 1)    # the notoriously ill-conditioned Hilbert matrix
print(f"8 × 8 Hilbert matrix: condition number {np.linalg.cond(H):.1e}")
´´´`,
      },
      { kind: "exercise", title: "Solve and check", exerciseId: "sci-la-solve" },
      {
        kind: "read",
        title: "The matrix behind diffusion",
        body: md`
Discretising $u''$ on a grid gives a tridiagonal matrix: $-2$ on the diagonal and $1$ beside it, divided by $h^2$. ´np.diag(v, k)´ places a vector on the k-th diagonal. All its eigenvalues are negative, which is why diffusion decays, and the most negative one sets the stability limit of explicit time-stepping, as you'll see in the heat-equation lesson.

´´´python
import numpy as np

n = 6
T = np.diag(np.full(n, -2.0)) + np.diag(np.ones(n - 1), 1) + np.diag(np.ones(n - 1), -1)
print(T)
lam = np.linalg.eigvalsh(T)          # symmetric: real eigenvalues, in ascending order
print(np.round(lam, 4))
k = np.arange(1, n + 1)
print(np.round(-2 + 2 * np.cos(k * np.pi / (n + 1)), 4))   # the known formula, in the opposite order
´´´

´eigvalsh´ is for symmetric (Hermitian) matrices. ´np.linalg.eig´ handles any square matrix and also returns the eigenvectors.`,
      },
      { kind: "exercise", title: "Building matrices", exerciseId: "sci-la-tridiag" },
      { kind: "exercise", title: "A boundary value problem", exerciseId: "sci-la-bvp" },
      { kind: "exercise", title: "Eigenvalues", exerciseId: "sci-la-chain" },
      {
        kind: "read",
        title: "Least squares",
        body: md`
With more equations than unknowns there is usually no exact solution, and least squares finds the x that minimises $\|Ax - b\|$. Each column of the design matrix A is one term of the model.

´´´python
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
v = np.linspace(5, 30, 12)                         # speed (m/s)
drag = 0.42 * v**2 + rng.normal(0, 8, v.size)      # noisy measurements (N)

A = np.column_stack([v**2])                        # the model: drag = c·v²
c, residuals, rank, sv = np.linalg.lstsq(A, drag, rcond=None)
print(f"fitted c = {c[0]:.3f} N·s²/m²")

fig, ax = plt.subplots()
ax.plot(v, drag, "o", label="measured")
ax.plot(v, c[0] * v**2, label=f"fit: {c[0]:.3f} v²")
ax.set_xlabel("speed (m/s)")
ax.set_ylabel("drag (N)")
ax.legend()
´´´

´np.polyfit(x, y, degree)´ does the same for polynomials, returning the coefficients highest power first.`,
      },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How should you solve a linear system in NumPy, and how do you know whether to trust the answer?`,
        keyIdeas: ["Use np.linalg.solve (an LU factorisation), not the inverse", "Check the residual, the norm of Ax − b", "The condition number estimates how many digits can be lost; a huge one means the problem itself is sensitive"],
        modelAnswer: md`Call ´np.linalg.solve(A, b)´, which factorises A and solves; forming the inverse is slower and less accurate. Then check the residual ´np.linalg.norm(A @ x - b)´, which should be near round-off, and the condition number ´np.linalg.cond(A)´: about log₁₀κ digits can be lost, so a huge condition number means the answer may be meaningless even when the residual is small.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sci-la-quadratic-fit", "sci-la-safe-solve"], pass: 1 },
    ],
  },
  {
    conceptId: "sci-odes",
    language: "python",
    minutes: 45,
    objective: "Write an ODE system as a state vector, step it with Euler and fourth-order Runge–Kutta, measure a method's order of accuracy, and use SciPy's solve_ivp with tolerances and events.",
    stages: [
      {
        kind: "read",
        title: "State vectors",
        body: md`
Any system of ODEs can be written as $\mathbf{y}' = f(t, \mathbf{y})$ with $\mathbf{y}$ an array. A second-order equation becomes two first-order ones: for $x'' = -\omega^2 x$ take $\mathbf{y} = (x, v)$, so $\mathbf{y}' = (v, -\omega^2 x)$. Euler's method then steps $\mathbf{y}_{n+1} = \mathbf{y}_n + h\,f(t_n, \mathbf{y}_n)$: the same line of code, however many components there are.

´´´python
import numpy as np

def f(t, y, omega=2.0):
    x, v = y
    return np.array([v, -omega**2 * x])

def euler(f, y0, t_end, n):
    h = t_end / n
    y = np.array(y0, dtype=float)
    for i in range(n):
        y = y + h * f(i * h, y)
    return y

for n in (100, 1000, 10000):
    print(n, euler(f, [1.0, 0.0], 1.0, n)[0])
print("exact:", np.cos(2.0))
´´´

The loop over time steps stays (each step needs the one before), but each step is a single vector operation.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-ode-predict" },
      { kind: "exercise", title: "Euler, with history", exerciseId: "sci-ode-trajectory" },
      {
        kind: "read",
        title: "Runge–Kutta and the order of accuracy",
        body: md`
The classical fourth-order Runge–Kutta method samples the slope four times per step:

$$k_1 = f(t, y),\quad k_2 = f\!\left(t + \tfrac{h}{2},\, y + \tfrac{h}{2}k_1\right),\quad k_3 = f\!\left(t + \tfrac{h}{2},\, y + \tfrac{h}{2}k_2\right),\quad k_4 = f(t + h,\, y + h k_3)$$

$$y_{n+1} = y_n + \frac{h}{6}\left(k_1 + 2k_2 + 2k_3 + k_4\right)$$

Its error falls like $h^4$, where Euler's falls like $h$. Measure it: halve the step and watch the error.

´´´python
import numpy as np
import matplotlib.pyplot as plt

def f(t, y):
    return -y

def euler_step(f, t, y, h):
    return y + h * f(t, y)

def rk4_step(f, t, y, h):
    k1 = f(t, y)
    k2 = f(t + h / 2, y + h / 2 * k1)
    k3 = f(t + h / 2, y + h / 2 * k2)
    k4 = f(t + h, y + h * k3)
    return y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)

def error(step, n):
    h, y = 1.0 / n, np.array([1.0])
    for i in range(n):
        y = step(f, i * h, y, h)
    return abs(y[0] - np.exp(-1.0))

ns = np.array([10, 20, 40, 80, 160])
fig, ax = plt.subplots()
for step in (euler_step, rk4_step):
    err = np.array([error(step, n) for n in ns])
    print(step.__name__, "error ratios:", np.round(err[:-1] / err[1:], 1))
    ax.loglog(1 / ns, err, "o-", label=step.__name__)
ax.set_xlabel("step size h")
ax.set_ylabel("error at t = 1")
ax.legend()
´´´

Halving h divides the Euler error by about 2 and the RK4 error by about 16: orders 1 and 4.`,
      },
      { kind: "exercise", title: "RK4", exerciseId: "sci-ode-rk4" },
      {
        kind: "read",
        title: "SciPy's solve_ivp",
        body: md`
For real work, use a library integrator. ´scipy.integrate.solve_ivp´ chooses its own step sizes to keep the estimated error within ´rtol´ (relative) and ´atol´ (absolute), offers implicit methods for stiff problems (´method="BDF"´ or ´"LSODA"´), and can stop at an **event**: a function of the state crossing zero. SciPy downloads the first time it's imported (about 14 MB, once).

´´´python
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp

g, c = 9.81, 0.02            # gravity (m/s²) and quadratic drag per unit mass (1/m)

def rhs(t, s):
    x, y, vx, vy = s
    speed = np.hypot(vx, vy)
    return [vx, vy, -c * speed * vx, -g - c * speed * vy]

def hit_ground(t, s):
    return s[1]               # the height; the event fires when it crosses zero
hit_ground.terminal = True
hit_ground.direction = -1     # only while falling

sol = solve_ivp(rhs, (0, 20), [0, 0, 30, 30], events=hit_ground, rtol=1e-8, max_step=0.05)
t_land = sol.t_events[0][0]
x_land = sol.y_events[0][0][0]
print(f"flight time {t_land:.2f} s, range {x_land:.1f} m (without drag: {2 * 30 * 30 / g:.1f} m)")

plt.plot(sol.y[0], sol.y[1])
plt.xlabel("x (m)")
plt.ylabel("height (m)")
plt.title("A projectile with air drag")
´´´

The result holds ´t´ (the times), ´y´ (one row per component) and, for events, ´t_events´ and ´y_events´.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-ode-predict-ivp" },
      { kind: "exercise", title: "solve_ivp with an event", exerciseId: "sci-ode-fall" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do you turn x″ = −x into something a numerical integrator can step, and how would you show that an integrator has the order of accuracy you expect?`,
        keyIdeas: ["Write the state as a vector (x, v) whose derivative is (v, −x)", "A method of order p has error proportional to hᵖ, so halving h divides it by 2ᵖ", "Plot the error against h on log–log axes (or compare error ratios) to read p"],
        modelAnswer: md`Introduce v = x′, so the state y = (x, v) obeys y′ = (v, −x): a first-order system any integrator can step. To check the order, solve a problem with a known answer at several step sizes. If the method is of order p the error scales like hᵖ, so halving h divides it by about 2ᵖ (2 for Euler, 16 for RK4), and on log–log axes the errors fall on a line of slope p.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sci-ode-energy", "sci-ode-heun"], pass: 1 },
    ],
  },
  {
    conceptId: "sci-heat-equation",
    language: "python",
    minutes: 50,
    objective: "Solve the 1-D diffusion equation with an explicit scheme written in array slices, respect its stability limit, apply fixed and insulated boundaries, and take large stable steps with an implicit scheme.",
    stages: [
      {
        kind: "read",
        title: "From the PDE to one line of NumPy",
        body: md`
The diffusion equation $u_t = \alpha u_{xx}$ describes heat conduction, and the viscous terms of the Navier–Stokes equations have the same form. On a grid with spacing $\Delta x$ and time step $\Delta t$, a forward difference in time and a centred one in space (FTCS) give

$$u_i^{n+1} = u_i^n + r\left(u_{i+1}^n - 2u_i^n + u_{i-1}^n\right), \qquad r = \frac{\alpha\,\Delta t}{\Delta x^2}.$$

With slices, ´u[2:]´ is the right neighbour of every interior point and ´u[:-2]´ the left one, so the whole update is one line:

´´´python
import numpy as np

alpha, length, nx = 1e-4, 0.1, 51       # m²/s (a metal), rod length (m), grid points
x = np.linspace(0, length, nx)
dx = x[1] - x[0]
dt = 0.4 * dx**2 / alpha                # so that r = 0.4
r = alpha * dt / dx**2

u = np.full(nx, 20.0)                   # the rod starts at 20 °C
u[0] = 100.0                            # left end held at 100 °C; the right end stays at 20 °C

for step in range(500):
    u[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])

print(f"r = {r:.2f}, t = {500 * dt:.1f} s, middle of the rod: {u[nx // 2]:.1f} °C")
´´´

The right-hand side is evaluated completely before it's assigned, so every point is updated from the old values, exactly as the formula says. (A Python loop that updated ´u[i]´ in place would use the new left neighbour, which is a different method.)`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-heat-predict" },
      { kind: "exercise", title: "One step", exerciseId: "sci-heat-step" },
      {
        kind: "read",
        title: "The stability limit",
        body: md`
Try larger time steps. The explicit scheme is stable only for $r \le \tfrac12$: the shortest wave the grid can hold, a sawtooth, is multiplied by $1 - 4r$ every step, so for $r > \tfrac12$ it grows, starting from round-off, until it swamps the solution.

´´´python
import numpy as np
import matplotlib.pyplot as plt

def run(r, steps=60, nx=41):
    u = np.zeros(nx)
    u[nx // 2] = 1.0                    # a single hot point
    for _ in range(steps):
        u[1:-1] = u[1:-1] + r * (u[2:] - 2 * u[1:-1] + u[:-2])
    return u

fig, ax = plt.subplots()
for r in (0.25, 0.5, 0.6):
    ax.plot(run(r), label=f"r = {r}")
ax.set_ylim(-0.3, 0.3)
ax.set_xlabel("grid point")
ax.set_ylabel("u")
ax.legend()
print("largest |u| with r = 0.6:", np.abs(run(0.6)).max())
´´´

At exactly $r = \tfrac12$ the factor is $-1$: the sawtooth neither grows nor decays, which is why the $r = 0.5$ curve zigzags. Practical codes stay a little below the limit.

Because $r = \alpha\Delta t/\Delta x^2$, halving $\Delta x$ forces $\Delta t$ down by a factor of 4, so fine grids make explicit diffusion expensive. This is the von Neumann analysis from the stability lesson, seen in code.`,
      },
      { kind: "exercise", title: "The stable step", exerciseId: "sci-heat-dt" },
      { kind: "exercise", title: "Check against the exact solution", exerciseId: "sci-heat-profile" },
      {
        kind: "read",
        title: "Boundaries and implicit steps",
        body: md`
**Fixed values** (Dirichlet conditions): set ´u[0]´ and ´u[-1]´ and leave them alone; the slice update never touches them. **An insulated end** (a Neumann condition, $u_x = 0$): imagine a ghost point beyond the end that mirrors its neighbour, $u_{N+1} = u_{N-1}$. The usual update at the end point then becomes $u_N + 2r\,(u_{N-1} - u_N)$.

**Implicit steps.** Evaluating the second difference at the new time level gives the backward-Euler scheme

$$(1 + 2r)\,u_i^{n+1} - r\,u_{i-1}^{n+1} - r\,u_{i+1}^{n+1} = u_i^n,$$

a tridiagonal system to solve every step, but one that is stable for any $r$. ´scipy.linalg.solve_banded´ solves tridiagonal systems in O(n) time:

´´´python
import numpy as np
from scipy.linalg import solve_banded

nx, r, steps = 51, 20.0, 100               # r is 40 times the explicit limit
u = np.zeros(nx)
u[0] = 1.0                                 # left wall at 1, right wall at 0

m = nx - 2                                 # interior unknowns
bands = np.zeros((3, m))
bands[0, 1:] = -r                          # the diagonal above the main one
bands[1, :] = 1 + 2 * r                    # the main diagonal
bands[2, :-1] = -r                         # the diagonal below
for _ in range(steps):
    rhs = u[1:-1].copy()
    rhs[0] += r * u[0]                     # known wall values move to the right-hand side
    rhs[-1] += r * u[-1]
    u[1:-1] = solve_banded((1, 1), bands, rhs)

steady = 1 - np.linspace(0, 1, nx)         # the steady state is a straight line
print(f"largest difference from the steady state: {np.abs(u - steady).max():.1e}")
´´´

An implicit scheme trades a solve per step for freedom from the stability limit; accuracy, not stability, then decides $\Delta t$. Crank–Nicolson averages the explicit and implicit forms to make the scheme second-order accurate in time.`,
      },
      { kind: "exercise", title: "An insulated end", exerciseId: "sci-heat-insulated" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Why does the explicit heat-equation scheme have a time-step limit, how does the limit scale with the grid, and what do you give up to avoid it?`,
        keyIdeas: ["It is stable only for r = αΔt/Δx² ≤ ½; beyond that the shortest wave grows every step", "Halving Δx forces Δt down by a factor of 4", "An implicit scheme is stable for any r, at the cost of solving a (tridiagonal) system every step"],
        modelAnswer: md`Each explicit step multiplies the shortest grid wave by 1 − 4r, so the scheme is stable only while r = αΔt/Δx² ≤ ½; past that, round-off in that mode grows exponentially. Since Δt ≤ Δx²/(2α), halving Δx cuts the allowed Δt by four, and fine grids need very many steps. An implicit scheme such as backward Euler or Crank–Nicolson is stable for any r, but every step means solving a tridiagonal linear system, and accuracy still limits how large Δt should be.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sci-heat-implicit", "sci-heat-steady"], pass: 1 },
    ],
  },
  {
    conceptId: "sci-laplace-solver",
    language: "python",
    minutes: 50,
    objective: "Solve Laplace's and Poisson's equations on a 2-D grid with vectorised Jacobi iteration, judge convergence with the residual, speed it up with red–black Gauss–Seidel and SOR, and plot the result.",
    stages: [
      {
        kind: "read",
        title: "Every point is the average of its neighbours",
        body: md`
Steady heat conduction, potential flow and the pressure equation of incompressible CFD all lead to Laplace's equation $\nabla^2 u = 0$ or Poisson's equation $\nabla^2 u = f$. With the five-point stencil on a uniform grid,

$$\frac{u_{i+1,j} + u_{i-1,j} + u_{i,j+1} + u_{i,j-1} - 4u_{i,j}}{h^2} = 0 \quad\Longrightarrow\quad u_{i,j} = \tfrac14\left(u_{i+1,j} + u_{i-1,j} + u_{i,j+1} + u_{i,j-1}\right).$$

**Jacobi iteration** applies that average to every interior point, over and over, until nothing changes. In 2-D the neighbours are four offset slices: ´u[2:, 1:-1]´, ´u[:-2, 1:-1]´, ´u[1:-1, 2:]´ and ´u[1:-1, :-2]´ are the next row, the previous row, the next column and the previous column of every point in the interior block ´u[1:-1, 1:-1]´.

´´´python
import numpy as np
import matplotlib.pyplot as plt

n = 41
u = np.zeros((n, n))
u[-1, :] = 100.0                        # top edge (the last row) at 100; the others at 0

for it in range(1, 20001):
    new = u.copy()
    new[1:-1, 1:-1] = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2])
    change = np.abs(new - u).max()
    u = new
    if change < 1e-4:
        break

print(f"{it} sweeps; centre value {u[n // 2, n // 2]:.2f} (the exact discrete value is 25)")
x = np.linspace(0, 1, n)
X, Y = np.meshgrid(x, x)
fig, ax = plt.subplots(figsize=(5.5, 4.5))
filled = ax.contourf(X, Y, u, levels=20, cmap="inferno")
fig.colorbar(filled, label="temperature (°C)")
ax.set_aspect("equal")
ax.set_title("Steady conduction in a square plate")
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sci-lap-predict" },
      { kind: "exercise", title: "One sweep", exerciseId: "sci-lap-sweep" },
      {
        kind: "read",
        title: "When to stop",
        body: md`
A small change between sweeps doesn't mean the answer is close: Jacobi converges slowly, so it also changes slowly. The first example stopped when no value moved by more than 0.0001 in a sweep, yet its centre was still 0.03 short of 25. Each sweep shrinks the error by a factor of only about $\rho \approx 1 - \tfrac{\pi^2 h^2}{2}$, so the remaining error is roughly the latest change divided by $1 - \rho$, and the number of sweeps grows like $n^2$: double the resolution and it takes four times as many. The **residual**, how far the grid is from satisfying the discrete equation, is the honest measure.

´´´python
import numpy as np

def residual(u, h):
    lap = (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2] - 4 * u[1:-1, 1:-1]) / h**2
    return np.abs(lap).max()

n = 21
h = 1 / (n - 1)
u = np.zeros((n, n))
u[-1, :] = 1.0
for sweep in range(1, 1201):
    u[1:-1, 1:-1] = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2])
    if sweep in (1, 10, 100, 300, 1200):
        print(f"sweep {sweep:5d}: residual {residual(u, h):.2e}, centre {u[n // 2, n // 2]:.5f}")
´´´`,
      },
      { kind: "exercise", title: "The residual", exerciseId: "sci-lap-residual" },
      { kind: "exercise", title: "Solve to a tolerance", exerciseId: "sci-lap-plate" },
      {
        kind: "read",
        title: "Faster: Gauss–Seidel and SOR",
        body: md`
**Gauss–Seidel** uses each new value as soon as it's computed, which roughly halves the number of sweeps. A plain loop over the points would be slow in Python, but colouring the grid like a chessboard makes it vectorisable: a red point's neighbours are all black, so all the red points can be updated at once, then all the black ones. **Successive over-relaxation (SOR)** pushes each update further than Gauss–Seidel would, $u \leftarrow u + \omega\,(u_{\text{GS}} - u)$ with $1 < \omega < 2$. With the best $\omega = 2/(1 + \sin \pi h)$, the number of sweeps grows like $n$ instead of $n^2$.

´´´python
import numpy as np

def sweeps(n, method, omega=1.0, tol=1e-6):
    u = np.zeros((n, n))
    u[-1, :] = 1.0
    i, j = np.indices((n, n))
    red = ((i + j) % 2 == 0)[1:-1, 1:-1]
    for k in range(1, 100_001):
        old = u.copy()
        if method == "jacobi":
            u[1:-1, 1:-1] = 0.25 * (old[2:, 1:-1] + old[:-2, 1:-1] + old[1:-1, 2:] + old[1:-1, :-2])
        else:
            inner = u[1:-1, 1:-1]               # a view: writing to it updates u
            for colour in (red, ~red):
                avg = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2])
                inner[colour] += omega * (avg[colour] - inner[colour])
        if np.abs(u - old).max() < tol:
            return k

n = 31
w = 2 / (1 + np.sin(np.pi / (n - 1)))
print("Jacobi:      ", sweeps(n, "jacobi"))
print("Gauss–Seidel:", sweeps(n, "red-black"))
print(f"SOR, ω = {w:.3f}:", sweeps(n, "red-black", omega=w))
´´´

Production CFD codes go further still, with multigrid and conjugate-gradient solvers whose work grows only in proportion to the number of unknowns.`,
      },
      { kind: "exercise", title: "Poisson's equation", exerciseId: "sci-lap-poisson" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How does Jacobi iteration solve Laplace's equation, why is it slow on fine grids, and what do Gauss–Seidel and SOR change?`,
        keyIdeas: ["Each interior value is replaced, again and again, by the average of its four neighbours (the five-point stencil)", "The sweeps needed grow like n²; a small change per sweep is not a small error, so watch the residual", "Gauss–Seidel uses new values at once (red–black ordering vectorises it); SOR over-relaxes with ω between 1 and 2"],
        modelAnswer: md`The five-point stencil says each interior value equals the average of its four neighbours, so Jacobi repeatedly replaces every interior value with that average from the previous sweep until the grid stops changing. Information spreads only one cell per sweep, so the error shrinks by a factor close to 1 each time and the sweeps needed grow like n²; the change per sweep can be tiny while the error is still large, which is why the residual is the better test. Gauss–Seidel uses updated values immediately (red–black ordering lets NumPy do it in two masked updates), and SOR over-relaxes each update by ω between 1 and 2, cutting the sweeps from about n² to about n with the best ω.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sci-lap-omega", "sci-lap-red-black"], pass: 1 },
    ],
  },
];
