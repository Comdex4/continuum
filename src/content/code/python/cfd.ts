import type { CodeExercise, CodeLesson, Forbid } from "../types";
import { md } from "../md";

/**
 * CFD in Python: small flow solvers written with NumPy and SciPy and checked
 * the way real CFD codes are checked, following on from the diffusion and
 * Laplace solvers at the end of Scientific Python.
 *
 * Every number quoted in a lesson comes from running the code shown, and
 * every exercise, reference solution and lesson example runs in CI
 * (tests/unit/code-content.test.ts), each well inside the sandbox's time
 * limit. As in Scientific Python, plotting exercises ship a small `check`
 * function that reports what the figure contains.
 *
 * The lid-driven cavity is compared with a reference computed by the same
 * staggered-grid solver on a 128 × 128 grid (and on 64 × 64 to estimate that
 * reference's own error), not with published tables.
 */

const NO_LOOPS: Forbid = { pattern: "\\b(for|while)\\b", message: "Use whole-array NumPy operations here: no for or while (comprehensions included)." };

/** |G| for first-order upwind with Courant number C at phase angle theta = kΔx. */
const upwindGain = (C: number, theta: number) => Math.hypot(1 - C + C * Math.cos(theta), C * Math.sin(theta));

/**
 * Exact discrete solution of steady c·φ' = ν·φ'' on [0, 1] with φ(0) = 0 and
 * φ(1) = 1 on nx points: φ_i = (ρ^i − 1)/(ρ^N − 1), where ρ is the non-trivial
 * root of the scheme's recurrence. pe = cL/ν; the cell Péclet number must not be 2 for central.
 */
const steadyDiscrete = (nx: number, pe: number, scheme: "central" | "upwind") => {
  const n = nx - 1;
  const p = pe / n;
  const rho = scheme === "central" ? (1 + p / 2) / (1 - p / 2) : 1 + p;
  return Array.from({ length: nx }, (_, i) => (rho ** i - 1) / (rho ** n - 1));
};

/** Exact viscous Burgers' shock from 1 to 0, starting at x = 0.5, on nx points of [0, 2] at time t. */
const burgersExact = (nx: number, nu: number, t: number) => Array.from({ length: nx }, (_, i) => 0.5 - 0.5 * Math.tanh(((2 * i) / (nx - 1) - 0.5 - 0.5 * t) / (4 * nu)));

// ---------------------------------------------------------------------------
// Linear convection and upwinding
// ---------------------------------------------------------------------------

const convectionExercises: CodeExercise[] = [
  {
    id: "cfdpy-conv-predict",
    conceptId: "cfdpy-linear-convection",
    type: "predict",
    title: "One upwind step",
    difficulty: 2,
    prompt: md`´np.roll(u, 1)´ shifts every value one place to the right, wrapping the last value round to the front, so its entry i is u[i − 1]. Predict the output.`,
    code: md`
import numpy as np

u = np.array([0.0, 0.0, 1.0, 1.0, 0.0])
print(np.roll(u, 1).tolist())
u = u - 0.5 * (u - np.roll(u, 1))
print(u.tolist())
print(u.sum())`,
    output: md`
[0.0, 0.0, 0.0, 1.0, 1.0]
[0.0, 0.0, 0.5, 1.0, 0.5]
2.0`,
    hints: ["Each new value is u[i] − 0.5·(u[i] − u[i−1]): the average of a point and its left neighbour.", "Point 2: 1 − 0.5·(1 − 0) = 0.5. Point 4: 0 − 0.5·(0 − 1) = 0.5.", "On a periodic grid the upwind step only moves material around, so the sum is unchanged."],
  },
  {
    id: "cfdpy-conv-step",
    conceptId: "cfdpy-linear-convection",
    type: "function",
    title: "The upwind step",
    difficulty: 2,
    prompt: md`Write ´upwind_step(u, C)´ for the linear convection equation with a positive wave speed on a periodic grid: every point becomes u[i] − C·(u[i] − u[i−1]), where C = cΔt/Δx is the Courant number and the point before the first is the last. Return a new array, and use ´np.roll´ instead of a loop.`,
    signature: { name: "upwind_step", params: [{ name: "u", type: "float[]" }, { name: "C", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def upwind_step(u, C):
    u = np.asarray(u, dtype=float)
    pass` },
    tests: [
      { args: [[0, 0, 1, 1, 0], 0.5], expected: [0, 0, 0.5, 1, 0.5] },
      { args: [[1, 2, 3], 1], expected: [3, 1, 2], note: "C = 1 shifts by exactly one cell" },
      { args: [[4, 0, 0, 0], 0.25], expected: [3, 1, 0, 0] },
      { args: [[0, 0, 0, 2], 0.5], expected: [1, 0, 0, 1], hidden: true, note: "the last value wraps round to the front" },
      { args: [[2, 2, 2], 0.7], expected: [2, 2, 2], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def upwind_step(u, C):
    u = np.asarray(u, dtype=float)
    return u - C * (u - np.roll(u, 1))` },
    hints: ["np.roll(u, 1)[i] is u[i − 1], and np.roll(u, 1)[0] is u[−1], which is exactly the periodic wrap.", "return u - C * (u - np.roll(u, 1))"],
  },
  {
    id: "cfdpy-conv-gain",
    conceptId: "cfdpy-linear-convection",
    type: "function",
    title: "The amplification factor",
    difficulty: 3,
    prompt: md`Put a single Fourier mode e^(i·k·x) through one upwind step and it comes back multiplied by G = 1 − C·(1 − e^(−iθ)), where θ = kΔx is the phase change from one grid point to the next. Write ´upwind_gain(C, theta)´ that returns |G|, the factor by which the mode's amplitude changes each step. Python's complex numbers (´1j´) or NumPy's ´np.exp´ and ´abs´ will do it.`,
    signature: { name: "upwind_gain", params: [{ name: "C", type: "float" }, { name: "theta", type: "float" }], returns: "float" },
    starter: { python: md`
import numpy as np


def upwind_gain(C, theta):
    pass` },
    tests: [
      { args: [0.5, Math.PI], expected: 0, note: "C = ½ wipes out the sawtooth in one step" },
      { args: [1, 1.3], expected: 1, note: "C = 1 is an exact shift" },
      { args: [1.5, Math.PI], expected: 2, note: "past the CFL limit the sawtooth doubles every step" },
      { args: [0.25, Math.PI / 2], expected: upwindGain(0.25, Math.PI / 2) },
      { args: [0.8, 0.1], expected: upwindGain(0.8, 0.1), hidden: true },
      { args: [1.1, 2.5], expected: upwindGain(1.1, 2.5), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def upwind_gain(C, theta):
    G = 1 - C * (1 - np.exp(-1j * theta))
    return float(abs(G))` },
    hints: ["e^(−iθ) is np.exp(-1j * theta) (or cmath.exp).", "abs of a complex number is its modulus; wrap it in float() to return a plain number."],
    explanation: md`Working out |G|² gives 1 − 2C(1 − C)(1 − cos θ). For 0 ≤ C ≤ 1 the second term is never negative, so no mode grows: that is the CFL condition. For C > 1 the term turns negative and the shortest waves (θ near π) grow fastest, which is why an unstable run fills with a sawtooth.`,
  },
  {
    id: "cfdpy-conv-plot",
    conceptId: "cfdpy-linear-convection",
    type: "function",
    title: "Plot the smearing",
    difficulty: 2,
    prompt: md`´plot_pulse(nx, C)´ marches a square pulse once round a periodic domain 1 m long, so the exact answer is the starting pulse. Finish the figure: plot the exact pulse as a black dashed line labelled "exact", then the upwind result labelled "upwind" (both against x), label the x axis "x (m)" and the y axis "u", and add a legend. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "nx", type: "int" }, { name: "C", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np
import matplotlib.pyplot as plt


def plot_pulse(nx, C):
    x = np.arange(nx) / nx
    exact = np.where((x >= 0.1) & (x < 0.3), 1.0, 0.0)
    u = exact.copy()
    for _ in range(round(nx / C)):          # one trip round the domain
        u = u - C * (u - np.roll(u, 1))
    fig, ax = plt.subplots()
    # Two labelled lines, axis labels and a legend
    return ax


def check(nx, C):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = plot_pulse(nx, C)
    lines = ax.get_lines()
    return {
        "labels": [line.get_label() for line in lines],
        "styles": [line.get_linestyle() for line in lines],
        "axes": [ax.get_xlabel(), ax.get_ylabel()],
        "legend": ax.get_legend() is not None,
        "peaks": [round(float(np.max(line.get_ydata())), 6) for line in lines],
    }` },
    tests: [
      { args: [100, 0.5], expected: { labels: ["exact", "upwind"], styles: ["--", "-"], axes: ["x (m)", "u"], legend: true, peaks: [1, 0.841835] } },
      { args: [200, 0.8], expected: { labels: ["exact", "upwind"], styles: ["--", "-"], axes: ["x (m)", "u"], legend: true, peaks: [1, 0.99851] }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import numpy as np
import matplotlib.pyplot as plt


def plot_pulse(nx, C):
    x = np.arange(nx) / nx
    exact = np.where((x >= 0.1) & (x < 0.3), 1.0, 0.0)
    u = exact.copy()
    for _ in range(round(nx / C)):          # one trip round the domain
        u = u - C * (u - np.roll(u, 1))
    fig, ax = plt.subplots()
    ax.plot(x, exact, "k--", label="exact")
    ax.plot(x, u, label="upwind")
    ax.set_xlabel("x (m)")
    ax.set_ylabel("u")
    ax.legend()
    return ax


def check(nx, C):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = plot_pulse(nx, C)
    lines = ax.get_lines()
    return {
        "labels": [line.get_label() for line in lines],
        "styles": [line.get_linestyle() for line in lines],
        "axes": [ax.get_xlabel(), ax.get_ylabel()],
        "legend": ax.get_legend() is not None,
        "peaks": [round(float(np.max(line.get_ydata())), 6) for line in lines],
    }` },
    hints: ["ax.plot(x, exact, \"k--\", label=\"exact\") draws a black dashed line.", "Plot the exact pulse first and the upwind one second, then call ax.legend()."],
    explanation: md`After one trip round the domain the 100-point pulse at C = 0.5 peaks at 0.84 instead of 1, while 200 points at C = 0.8 keep it at 0.999: numerical diffusion, cΔx(1 − C)/2, shrinks with both a finer grid and a Courant number closer to 1.`,
  },
  {
    id: "cfdpy-conv-signed",
    conceptId: "cfdpy-linear-convection",
    type: "function",
    fix: true,
    title: "Fix: the wind changes direction",
    difficulty: 3,
    prompt: md`´upwind_step_signed(u, c, dt, dx)´ should take one upwind step on a periodic grid for a wave speed c of either sign, always differencing towards the side the wave comes from. It works for c > 0 but blows up for c < 0. Fix it. (For c < 0 the update is u[i] − C·(u[i+1] − u[i]) with C = cΔt/Δx, which is negative.)`,
    signature: { name: "upwind_step_signed", params: [{ name: "u", type: "float[]" }, { name: "c", type: "float" }, { name: "dt", type: "float" }, { name: "dx", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def upwind_step_signed(u, c, dt, dx):
    u = np.asarray(u, dtype=float)
    C = c * dt / dx
    return u - C * (u - np.roll(u, 1))` },
    tests: [
      { args: [[0, 0, 1, 1, 0], 1, 0.5, 1], expected: [0, 0, 0.5, 1, 0.5] },
      { args: [[0, 0, 1, 1, 0], -1, 0.5, 1], expected: [0, 0.5, 1, 0.5, 0], note: "c < 0: the pulse moves left" },
      { args: [[1, 2, 3], -2, 0.5, 1], expected: [2, 3, 1], note: "C = −1 shifts left by exactly one cell" },
      { args: [[3, 0, 0, 0], -0.5, 0.1, 0.1], expected: [1.5, 0, 0, 1.5], hidden: true },
      { args: [[1, 4, 2, 0], 0.2, 1, 1], expected: [0.8, 3.4, 2.4, 0.4], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def upwind_step_signed(u, c, dt, dx):
    u = np.asarray(u, dtype=float)
    C = c * dt / dx
    if c >= 0:
        return u - C * (u - np.roll(u, 1))
    return u - C * (np.roll(u, -1) - u)` },
    hints: ["With c < 0 information arrives from the right, so the difference must use u[i+1], which is np.roll(u, -1).", "Branch on the sign of c: the backward difference for c ≥ 0, the forward one, np.roll(u, -1) - u, for c < 0."],
    explanation: md`The buggy version differences away from the incoming wave when c < 0, which is the downwind scheme: its amplification factor exceeds 1 for every Courant number. Real codes pick the upwind side face by face from the local velocity, often written compactly as max(c, 0)·(u[i] − u[i−1]) + min(c, 0)·(u[i+1] − u[i]).`,
  },
  {
    id: "cfdpy-conv-sine",
    conceptId: "cfdpy-linear-convection",
    type: "function",
    title: "Measure the numerical diffusion",
    difficulty: 3,
    prompt: md`Write ´sine_amplitude(nx, C)´: on the periodic grid x = i/nx (i = 0 … nx − 1) start from u = sin(2πx), take round(nx / C) upwind steps (exactly one trip round the domain for c = 1), and return the largest |u|. The exact answer is 1; the shortfall is numerical diffusion.`,
    signature: { name: "sine_amplitude", params: [{ name: "nx", type: "int" }, { name: "C", type: "float" }], returns: "float" },
    starter: { python: md`
import numpy as np


def sine_amplitude(nx, C):
    x = np.arange(nx) / nx
    pass` },
    tests: [
      { args: [100, 0.5], expected: 0.9060033429700745 },
      { args: [50, 0.5], expected: 0.819142412227396, note: "half the points: much more damping" },
      { args: [100, 0.25], expected: 0.862386826956048 },
      { args: [40, 1], expected: 1, hidden: true, note: "C = 1 is exact" },
      { args: [200, 0.8], expected: 0.9804543899951949, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-7 },
    solutions: { python: md`
import numpy as np


def sine_amplitude(nx, C):
    x = np.arange(nx) / nx
    u = np.sin(2 * np.pi * x)
    for _ in range(round(nx / C)):
        u = u - C * (u - np.roll(u, 1))
    return float(np.abs(u).max())` },
    hints: ["Start from u = np.sin(2 * np.pi * x) and repeat the upwind update round(nx / C) times.", "return float(np.abs(u).max())"],
    explanation: md`The modified-equation estimate, an extra diffusion ν = cΔx(1 − C)/2, predicts the amplitude e^(−ν k² t) with k = 2π and t = 1: 0.9060 for 100 points at C = 0.5, matching the run to four figures. Halving the points doubles ν, so the error of a first-order scheme falls only in proportion to Δx.`,
  },
];

const convectionLesson: CodeLesson = {
  conceptId: "cfdpy-linear-convection",
  language: "python",
  minutes: 45,
  objective: "March the linear convection equation with the first-order upwind scheme, explain its CFL limit and why downwind and centred explicit steps fail, and measure the numerical diffusion it adds.",
  stages: [
    {
      kind: "read",
      title: "Upwind differencing",
      body: md`
The linear convection equation $u_t + c\,u_x = 0$ just carries a profile along at speed $c$ without changing its shape: $u(x, t) = u_0(x - ct)$. It is the convective part of every flow equation stripped to its simplest form, so a scheme that can't move a pulse cleanly here won't do better in a real flow.

For $c > 0$ information comes from the left. The **upwind** scheme uses a forward difference in time and a backward difference in space, towards the side the wave comes from:

$$u_i^{n+1} = u_i^n - C\left(u_i^n - u_{i-1}^n\right), \qquad C = \frac{c\,\Delta t}{\Delta x}.$$

$C$ is the **Courant number**: the fraction of a cell the wave crosses in one step. On a periodic domain ´np.roll(u, 1)´ supplies every left neighbour at once, wrapping the last value round to the front:

´´´python
import numpy as np
import matplotlib.pyplot as plt

c, nx = 1.0, 100                        # wave speed (m/s); grid points on a periodic domain 1 m long
x = np.linspace(0, 1, nx, endpoint=False)
dx = x[1] - x[0]
C = 0.5                                 # the Courant number c·Δt/Δx
dt = C * dx / c
u0 = np.where((x >= 0.1) & (x < 0.3), 1.0, 0.0)   # a square pulse
u = u0.copy()
steps = round(0.5 / (c * dt))           # long enough to travel half the domain
for _ in range(steps):
    u = u - C * (u - np.roll(u, 1))     # np.roll(u, 1)[i] is u[i - 1], wrapping round the ends
exact = np.roll(u0, round(0.5 / dx))    # the exact solution is the same pulse, moved 0.5 m

fig, ax = plt.subplots()
ax.plot(x, exact, "k--", label="exact")
ax.plot(x, u, label=f"upwind, C = {C}")
ax.set_xlabel("x (m)")
ax.set_ylabel("u")
ax.legend()
print(f"{steps} steps; peak {u.max():.3f} (exact 1); total {u.sum() * dx:.4f} (exact {u0.sum() * dx:.4f})")
print(f"smallest value {u.min():.3f}: no undershoot")
´´´

The pulse arrives in the right place and the total is conserved exactly, but its corners are rounded and its peak has dropped to 0.954. Each new value is a weighted average, $(1 - C)\,u_i + C\,u_{i-1}$, with both weights positive when $0 \le C \le 1$, so the scheme can never create a new maximum or minimum. That is its strength, and the averaging is also what smears the pulse.`,
    },
    { kind: "predict", title: "Predict", exerciseId: "cfdpy-conv-predict" },
    { kind: "exercise", title: "One step", exerciseId: "cfdpy-conv-step" },
    {
      kind: "read",
      title: "Which side, and how far",
      body: md`
Change one thing at a time and watch the largest value after 100 steps of the same pulse. **Downwind** differences towards the side the wave is heading; **centred** uses both neighbours, which looks more accurate on paper:

´´´python
import numpy as np

nx = 100
x = np.linspace(0, 1, nx, endpoint=False)
u0 = np.where((x >= 0.1) & (x < 0.3), 1.0, 0.0)

def march(update, C, steps=100):
    u = u0.copy()
    for _ in range(steps):
        u = update(u, C)
    return np.abs(u).max()

upwind = lambda u, C: u - C * (u - np.roll(u, 1))           # uses the point the wave comes from
downwind = lambda u, C: u - C * (np.roll(u, -1) - u)        # uses the point it is heading to
centred = lambda u, C: u - 0.5 * C * (np.roll(u, -1) - np.roll(u, 1))

print(f"upwind,   C = 0.5: {march(upwind, 0.5):.3g}")
print(f"upwind,   C = 1.0: {march(upwind, 1.0):.3g}")
print(f"upwind,   C = 1.1: {march(upwind, 1.1):.3g}")
print(f"downwind, C = 0.5: {march(downwind, 0.5):.3g}")
print(f"centred,  C = 0.5: {march(centred, 0.5):.3g}")
´´´

Only upwind with $C \le 1$ survives. The **CFL condition** $C \le 1$ says the numerical stencil must contain the point the true solution comes from: in one step the wave moves $c\Delta t$, and the scheme only looks one cell, $\Delta x$, upstream. At $C = 1$ the update is $u_i^{n+1} = u_{i-1}^n$, an exact shift.

The von Neumann test makes this precise. Put the mode $e^{\mathrm{i}kx}$ through one step and it returns multiplied by the **amplification factor**

$$G = 1 - C\left(1 - e^{-\mathrm{i}\theta}\right), \qquad \theta = k\,\Delta x,$$

and the scheme is stable when $|G| \le 1$ for every $\theta$ from 0 to $\pi$. Downwind and centred differences give $|G| > 1$ for every $C > 0$, so with a forward-Euler time step they always blow up, however small $\Delta t$ is.`,
    },
    { kind: "exercise", title: "The amplification factor", exerciseId: "cfdpy-conv-gain" },
    {
      kind: "read",
      title: "Numerical diffusion",
      body: md`
A Taylor expansion of the upwind update shows which equation it really solves. To leading order it is not $u_t + c u_x = 0$ but the **modified equation**

$$u_t + c\,u_x = \nu_{\text{num}}\,u_{xx}, \qquad \nu_{\text{num}} = \frac{c\,\Delta x}{2}\,(1 - C).$$

The truncation error acts as a diffusion coefficient. A sine wave of wavenumber $k$ should then decay like $e^{-\nu_{\text{num}} k^2 t}$, and it does:

´´´python
import numpy as np

nx, c = 100, 1.0
x = np.linspace(0, 1, nx, endpoint=False)
dx = x[1] - x[0]
k = 2 * np.pi                            # one wavelength across the domain
for C in (0.2, 0.5, 0.8, 1.0):
    dt = C * dx / c
    u = np.sin(k * x)
    steps = round(1.0 / (c * dt))        # one full period: the exact wave is back where it started
    for _ in range(steps):
        u = u - C * (u - np.roll(u, 1))
    nu_num = c * dx * (1 - C) / 2
    print(f"C = {C}: amplitude {np.abs(u).max():.4f}, predicted exp(-ν k² t) = {np.exp(-nu_num * k**2 * 1.0):.4f}")
´´´

Three lessons follow. Numerical diffusion is largest for small Courant numbers, so taking tiny time steps "to be safe" makes an upwind result *worse*. It shrinks only in proportion to $\Delta x$, because the scheme is first-order. And it hits short waves hardest (it grows with $k^2$), which is why sharp fronts, shear layers and vortices are the first features a coarse upwind simulation loses. In a real flow $\nu_{\text{num}}$ competes with the physical viscosity, and if it is bigger the simulation is effectively at a lower Reynolds number than the one you set.`,
    },
    { kind: "exercise", title: "Plot the smearing", exerciseId: "cfdpy-conv-plot" },
    {
      kind: "recall",
      title: "Explain it back",
      prompt: md`Why does the upwind scheme difference towards the side the wave comes from, what limits its time step, and what does it do to a sharp pulse?`,
      keyIdeas: ["The stencil must contain the point the information comes from; downwind and centred forward-Euler steps are unstable for every C", "Stable for Courant number C = cΔt/Δx ≤ 1 (the CFL condition); C = 1 is an exact shift", "Each value is a positive-weight average, so no overshoots, but it adds numerical diffusion cΔx(1 − C)/2 that smears sharp features"],
      modelAnswer: md`For c > 0 the solution at a point comes from upstream, so upwind uses the backward difference u_i − u_{i−1}; differencing downwind or centrally with a forward-Euler step gives an amplification factor above 1 for every Courant number. Upwind is stable while C = cΔt/Δx ≤ 1, the CFL condition, because then the numerical stencil contains the departure point; at C = 1 it is an exact shift. Each new value is a positive-weight average of two old ones, so the scheme never overshoots, but its leading truncation error behaves like a diffusion coefficient cΔx(1 − C)/2, which lowers and widens a sharp pulse, most at small C and coarse grids, and falls only linearly with Δx.`,
    },
    { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["cfdpy-conv-signed", "cfdpy-conv-sine"], pass: 1 },
  ],
};

// ---------------------------------------------------------------------------
// Convection–diffusion and the cell Péclet number
// ---------------------------------------------------------------------------

const convectionDiffusionExercises: CodeExercise[] = [
  {
    id: "cfdpy-cd-predict",
    conceptId: "cfdpy-convection-diffusion",
    type: "predict",
    title: "Cell Péclet numbers",
    difficulty: 1,
    prompt: md`The cell Péclet number P = cΔx/ν compares convection with diffusion across one cell. Predict the output.`,
    code: md`
c, nu = 2.0, 0.01
for nx in (11, 41, 101, 201):
    dx = 1 / (nx - 1)
    P = c * dx / nu
    print(nx, round(P, 2), "wiggles" if P > 2 else "no wiggles")`,
    output: md`
11 20.0 wiggles
41 5.0 wiggles
101 2.0 no wiggles
201 1.0 no wiggles`,
    hints: ["With 11 points Δx = 0.1, so P = 2 × 0.1 / 0.01 = 20.", "Each grid has about four (then two) times as many cells as the one before, so P falls in the same proportion.", "Exactly 2 is not more than 2."],
  },
  {
    id: "cfdpy-cd-central",
    conceptId: "cfdpy-convection-diffusion",
    type: "function",
    title: "Central differencing",
    difficulty: 3,
    prompt: md`Solve steady convection–diffusion c·φ′ = ν·φ″ on 0 ≤ x ≤ 1 with φ(0) = 0 and φ(1) = 1, on ´nx´ evenly spaced points, using central differences for both terms. Multiplied through by Δx²/ν, the equation at interior point i is (−1 − P/2)·φ[i−1] + 2·φ[i] + (−1 + P/2)·φ[i+1] = 0, with P = pe·Δx. Write ´steady_central(nx, pe)´ that builds this tridiagonal system for the nx − 2 interior unknowns (the known φ = 1 at the right end moves to the right-hand side), solves it with ´np.linalg.solve´, and returns φ at all nx points.`,
    signature: { name: "steady_central", params: [{ name: "nx", type: "int" }, { name: "pe", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def steady_central(nx, pe):
    dx = 1 / (nx - 1)
    P = pe * dx                 # the cell Péclet number cΔx/ν (pe = cL/ν with L = 1)
    m = nx - 2                  # interior unknowns
    pass` },
    tests: [
      { args: [5, 4], expected: steadyDiscrete(5, 4, "central"), note: "P = 1" },
      { args: [11, 5], expected: steadyDiscrete(11, 5, "central"), note: "P = 0.5" },
      { args: [21, 50], expected: steadyDiscrete(21, 50, "central"), note: "P = 2.5: wiggles" },
      { args: [6, 20], expected: steadyDiscrete(6, 20, "central"), hidden: true, note: "P = 4" },
      { args: [3, 1], expected: steadyDiscrete(3, 1, "central"), hidden: true, note: "one unknown" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def steady_central(nx, pe):
    dx = 1 / (nx - 1)
    P = pe * dx                 # the cell Péclet number cΔx/ν (pe = cL/ν with L = 1)
    m = nx - 2                  # interior unknowns
    west, east = -1 - P / 2, -1 + P / 2
    A = np.diag(np.full(m, 2.0)) + np.diag(np.full(m - 1, east), 1) + np.diag(np.full(m - 1, west), -1)
    b = np.zeros(m)
    b[-1] = -east * 1.0         # φ = 1 at x = 1, moved to the right-hand side
    phi = np.zeros(nx)
    phi[-1] = 1.0
    phi[1:-1] = np.linalg.solve(A, b)
    return phi` },
    hints: ["np.diag(v, 1) puts v on the diagonal above the main one, and np.diag(v, -1) on the one below.", "The last interior equation contains (−1 + P/2)·φ[nx−1] with φ[nx−1] = 1; move it across: b[-1] = 1 - P/2.", "Solve for the interior with np.linalg.solve(A, b), then put the two end values round it."],
    explanation: md`The discrete solution can be written down exactly: φ_i = (ρ^i − 1)/(ρ^N − 1) with ρ = (1 + P/2)/(1 − P/2). Once P > 2, ρ is negative, so successive values alternate in sign: the wiggles are a property of the scheme, not of round-off or of the linear solver.`,
  },
  {
    id: "cfdpy-cd-upwind",
    conceptId: "cfdpy-convection-diffusion",
    type: "function",
    title: "Upwind differencing",
    difficulty: 3,
    prompt: md`Now difference the convection term upwind, c·(φ[i] − φ[i−1])/Δx for c > 0, and keep central differences for diffusion. Multiplied by Δx²/ν, interior equation i becomes (−1 − P)·φ[i−1] + (2 + P)·φ[i] − φ[i+1] = 0. Write ´steady_upwind(nx, pe)´ for the same problem as before (φ(0) = 0, φ(1) = 1), returning φ at all nx points.`,
    signature: { name: "steady_upwind", params: [{ name: "nx", type: "int" }, { name: "pe", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def steady_upwind(nx, pe):
    dx = 1 / (nx - 1)
    P = pe * dx                 # the cell Péclet number cΔx/ν (pe = cL/ν with L = 1)
    m = nx - 2                  # interior unknowns
    pass` },
    tests: [
      { args: [5, 4], expected: steadyDiscrete(5, 4, "upwind") },
      { args: [21, 50], expected: steadyDiscrete(21, 50, "upwind"), note: "P = 2.5: still no wiggles" },
      { args: [11, 100], expected: steadyDiscrete(11, 100, "upwind"), note: "P = 10" },
      { args: [6, 20], expected: steadyDiscrete(6, 20, "upwind"), hidden: true },
      { args: [3, 1], expected: steadyDiscrete(3, 1, "upwind"), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def steady_upwind(nx, pe):
    dx = 1 / (nx - 1)
    P = pe * dx                 # the cell Péclet number cΔx/ν (pe = cL/ν with L = 1)
    m = nx - 2                  # interior unknowns
    A = np.diag(np.full(m, 2.0 + P)) + np.diag(np.full(m - 1, -1.0), 1) + np.diag(np.full(m - 1, -1.0 - P), -1)
    b = np.zeros(m)
    b[-1] = 1.0                 # −(−1)·φ(1) on the right-hand side
    phi = np.zeros(nx)
    phi[-1] = 1.0
    phi[1:-1] = np.linalg.solve(A, b)
    return phi` },
    hints: ["Main diagonal 2 + P, the diagonal above −1, the diagonal below −1 − P.", "The right end contributes −1 × φ(1) to the last equation, so b[-1] = 1."],
    explanation: md`Every off-diagonal coefficient is now negative whatever P is, which is the condition for a monotone solution: here φ_i = ((1 + P)^i − 1)/((1 + P)^N − 1), which can only increase. The price is accuracy: the upwind difference adds a numerical diffusion cΔx/2, so this solution is close to the exact one for a smaller Péclet number, pe/(1 + P/2).`,
  },
  {
    id: "cfdpy-cd-dt",
    conceptId: "cfdpy-convection-diffusion",
    type: "function",
    title: "The time-step limit",
    difficulty: 2,
    prompt: md`An explicit step with upwind convection and central diffusion is stable when C + 2r ≤ 1, where C = cΔt/Δx and r = νΔt/Δx². Write ´stable_dt(c, nu, dx)´ that returns the largest stable Δt (c ≥ 0, and c and ν not both zero).`,
    signature: { name: "stable_dt", params: [{ name: "c", type: "float" }, { name: "nu", type: "float" }, { name: "dx", type: "float" }], returns: "float" },
    starter: { python: md`
def stable_dt(c, nu, dx):
    pass` },
    tests: [
      { args: [1, 0.001, 0.005], expected: 1 / 280 },
      { args: [2, 0, 0.1], expected: 0.05, note: "no diffusion: the CFL limit C ≤ 1" },
      { args: [0, 1, 0.1], expected: 0.005, note: "no convection: r ≤ ½" },
      { args: [0.5, 0.01, 0.02], expected: 1 / 75, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
def stable_dt(c, nu, dx):
    return 1 / (c / dx + 2 * nu / dx**2)` },
    hints: ["C + 2r = Δt·(c/Δx + 2ν/Δx²).", "Set that equal to 1 and solve for Δt."],
  },
  {
    id: "cfdpy-cd-step",
    conceptId: "cfdpy-convection-diffusion",
    type: "function",
    title: "Convection and diffusion in one step",
    difficulty: 3,
    prompt: md`Write ´adv_diff_step(u, C, r)´: one explicit step of u_t + c·u_x = ν·u_xx on a periodic grid with upwind convection (c > 0) and central diffusion, every point becoming u[i] + r·(u[i+1] − 2u[i] + u[i−1]) − C·(u[i] − u[i−1]), all from the old values. Return a new array and use ´np.roll´, not loops.`,
    signature: { name: "adv_diff_step", params: [{ name: "u", type: "float[]" }, { name: "C", type: "float" }, { name: "r", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def adv_diff_step(u, C, r):
    u = np.asarray(u, dtype=float)
    pass` },
    tests: [
      { args: [[0, 0, 4, 0, 0], 0.5, 0], expected: [0, 0, 2, 2, 0], note: "convection only" },
      { args: [[0, 0, 4, 0, 0], 0, 0.25], expected: [0, 1, 2, 1, 0], note: "diffusion only" },
      { args: [[0, 0, 4, 0, 0], 0.5, 0.25], expected: [0, 1, 0, 3, 0] },
      { args: [[2, 0, 0, 0], 0.25, 0.125], expected: [1, 0.75, 0, 0.25], hidden: true, note: "wraps round" },
      { args: [[3, 3, 3], 0.4, 0.3], expected: [3, 3, 3], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def adv_diff_step(u, C, r):
    u = np.asarray(u, dtype=float)
    right, left = np.roll(u, -1), np.roll(u, 1)
    return u + r * (right - 2 * u + left) - C * (u - left)` },
    hints: ["np.roll(u, -1)[i] is u[i+1] and np.roll(u, 1)[i] is u[i−1].", "Write the formula once with those two arrays; the whole right-hand side uses old values."],
  },
  {
    id: "cfdpy-cd-grid",
    conceptId: "cfdpy-convection-diffusion",
    type: "function",
    title: "The coarsest wiggle-free grid",
    difficulty: 3,
    prompt: md`Write ´smallest_grid(pe)´ that returns the smallest number of points nx (starting from 3) for which the central-difference solution of the steady problem, φ(0) = 0 and φ(1) = 1 at Péclet number ´pe´, has no wiggles: its values never decrease from one point to the next (´np.all(np.diff(phi) >= 0)´). Write the solver inside your function or as a helper; it is the one from "Central differencing".`,
    signature: { name: "smallest_grid", params: [{ name: "pe", type: "float" }], returns: "int" },
    starter: { python: md`
import numpy as np


def smallest_grid(pe):
    pass` },
    tests: [
      { args: [49], expected: 26 },
      { args: [15], expected: 9 },
      { args: [5], expected: 4 },
      { args: [101], expected: 52, hidden: true },
      { args: [3], expected: 3, hidden: true },
    ],
    solutions: { python: md`
import numpy as np


def steady_central(nx, pe):
    dx = 1 / (nx - 1)
    P = pe * dx
    m = nx - 2
    west, east = -1 - P / 2, -1 + P / 2
    A = np.diag(np.full(m, 2.0)) + np.diag(np.full(m - 1, east), 1) + np.diag(np.full(m - 1, west), -1)
    b = np.zeros(m)
    b[-1] = -east
    phi = np.zeros(nx)
    phi[-1] = 1.0
    phi[1:-1] = np.linalg.solve(A, b)
    return phi


def smallest_grid(pe):
    nx = 3
    while not np.all(np.diff(steady_central(nx, pe)) >= 0):
        nx += 1
    return nx` },
    hints: ["Start at nx = 3 and keep adding a point while the solution has a decrease somewhere.", "np.diff(phi) holds the differences between neighbours; a wiggle-free solution has none below zero.", "Check your answer: the wiggles stop once the cell Péclet number pe/(nx − 1) is at most 2."],
    explanation: md`The search lands exactly where the theory says: the first grid with pe/(nx − 1) ≤ 2. At Pe = 101 that is 52 points for a problem whose only feature is a boundary layer of thickness about L/Pe, so central differencing of a high-Péclet flow needs either a fine grid or local refinement where the gradients are.`,
  },
];

const convectionDiffusionLesson: CodeLesson = {
  conceptId: "cfdpy-convection-diffusion",
  language: "python",
  minutes: 50,
  objective: "Discretise steady convection–diffusion with central and upwind differences, predict the wiggles of central differencing from the cell Péclet number, weigh them against upwind's numerical diffusion, and choose a stable explicit time step for both terms.",
  stages: [
    {
      kind: "read",
      title: "A boundary layer on a grid",
      body: md`
Add diffusion to convection and the steady 1-D problem $c\,\varphi' = \nu\,\varphi''$ on $0 \le x \le L$, with $\varphi(0) = 0$ and $\varphi(L) = 1$, has the exact solution

$$\varphi(x) = \frac{e^{\mathrm{Pe}\,x/L} - 1}{e^{\mathrm{Pe}} - 1}, \qquad \mathrm{Pe} = \frac{cL}{\nu}.$$

At high Péclet number convection sweeps $\varphi$ downstream and it stays near 0 until a thin **boundary layer**, about $L/\mathrm{Pe}$ thick, at the outlet. Central differences for both terms, multiplied through by $\Delta x^2/\nu$, give one equation per interior point:

$$\left(-1 - \tfrac{P}{2}\right)\varphi_{i-1} + 2\,\varphi_i + \left(-1 + \tfrac{P}{2}\right)\varphi_{i+1} = 0, \qquad P = \frac{c\,\Delta x}{\nu},$$

where $P$ is the **cell Péclet number**. The equations form a tridiagonal system:

´´´python
import numpy as np
import matplotlib.pyplot as plt

def steady(nx, pe, scheme="central"):
    """Solve c φ' = ν φ'' on [0, 1] with φ(0) = 0, φ(1) = 1; pe = cL/ν."""
    dx = 1 / (nx - 1)
    P = pe * dx                                  # the cell Péclet number cΔx/ν
    if scheme == "central":
        west, east = -1 - P / 2, -1 + P / 2      # coefficients of φ[i-1] and φ[i+1]
    else:
        west, east = -1 - P, -1.0
    m = nx - 2                                   # interior unknowns
    A = np.diag(np.full(m, -(west + east))) + np.diag(np.full(m - 1, east), 1) + np.diag(np.full(m - 1, west), -1)
    b = np.zeros(m)
    b[-1] = -east * 1.0                          # the known φ = 1 at x = 1 moves to the right-hand side
    phi = np.zeros(nx)
    phi[-1] = 1.0
    phi[1:-1] = np.linalg.solve(A, b)
    return phi

pe = 50
fig, ax = plt.subplots()
xf = np.linspace(0, 1, 400)
ax.plot(xf, np.expm1(pe * xf) / np.expm1(pe), "k--", label="exact")
for nx in (21, 41):
    x = np.linspace(0, 1, nx)
    phi = steady(nx, pe)
    ax.plot(x, phi, "o-", label=f"central, {nx} points, P = {pe / (nx - 1):.2f}")
    print(f"{nx} points: cell Péclet {pe / (nx - 1):.2f}, smallest φ {phi.min():.3f}, φ at the last interior point {phi[-2]:.3f}")
ax.set_xlabel("x / L")
ax.set_ylabel("φ")
ax.legend()
´´´

With 21 points the solution zigzags and dips to −0.111, although the exact $\varphi$ is never negative. With 41 points it is smooth. The difference is $P$: once $P > 2$ the coefficient of $\varphi_{i+1}$ turns positive, so a larger downstream value now pushes $\varphi_i$ *down*, and the solution oscillates from point to point.`,
    },
    { kind: "predict", title: "Predict", exerciseId: "cfdpy-cd-predict" },
    { kind: "exercise", title: "Central differencing", exerciseId: "cfdpy-cd-central" },
    {
      kind: "read",
      title: "Upwind: no wiggles, but diffusion",
      body: md`
Differencing the convection term upwind, $c(\varphi_i - \varphi_{i-1})/\Delta x$, makes every neighbour coefficient negative for any $P$, so the solution can never overshoot. It pays with the numerical diffusion you met in the last lesson, here $c\,\Delta x/2$. Compare the largest error of each scheme as the grid is refined, at $\mathrm{Pe} = 50$:

´´´python
import numpy as np

def steady(nx, pe, scheme):
    dx = 1 / (nx - 1)
    P = pe * dx
    west, east = (-1 - P / 2, -1 + P / 2) if scheme == "central" else (-1 - P, -1.0)
    m = nx - 2
    A = np.diag(np.full(m, -(west + east))) + np.diag(np.full(m - 1, east), 1) + np.diag(np.full(m - 1, west), -1)
    b = np.zeros(m)
    b[-1] = -east
    return np.concatenate([[0.0], np.linalg.solve(A, b), [1.0]])

pe = 50
print(" nx    P   central error   upwind error")
for nx in (11, 21, 41, 81, 161):
    x = np.linspace(0, 1, nx)
    exact = np.expm1(pe * x) / np.expm1(pe)
    ec = np.abs(steady(nx, pe, "central") - exact).max()
    eu = np.abs(steady(nx, pe, "upwind") - exact).max()
    print(f"{nx:4d} {pe / (nx - 1):5.2f} {ec:12.4f} {eu:14.4f}")
´´´

On the coarsest grid upwind is the better answer: smooth, if too thick. Once $P < 2$ central differencing wins and keeps winning, its error falling about four times per halving of $\Delta x$ against less than two for upwind on these grids. That trade-off is why practical codes use **hybrid** schemes (central where $P \le 2$, upwind elsewhere) or higher-order upwind-biased schemes with limiters, and why a mesh is refined where the gradients are steep: it is the local $P$ that matters, not the global Pe.`,
    },
    { kind: "exercise", title: "Upwind differencing", exerciseId: "cfdpy-cd-upwind" },
    {
      kind: "read",
      title: "Marching in time",
      body: md`
For an unsteady problem, add the two explicit updates you already know. With upwind convection and central diffusion, each new value is

$$u_i^{n+1} = u_i^n + r\left(u_{i+1}^n - 2u_i^n + u_{i-1}^n\right) - C\left(u_i^n - u_{i-1}^n\right), \qquad C = \frac{c\,\Delta t}{\Delta x},\ r = \frac{\nu\,\Delta t}{\Delta x^2},$$

and the weights on the three old values stay positive, which keeps the step stable, while $C + 2r \le 1$. A Gaussian pulse that convects and spreads has an exact solution: its width grows as $\sigma^2 = \sigma_0^2 + 2\nu t$, so its peak falls to $\sigma_0/\sigma$. The run below checks the computed peak against that formula, first with the physical viscosity alone, then adding upwind's numerical viscosity:

´´´python
import numpy as np

c, nu, nx = 1.0, 0.001, 200                  # m/s, m²/s, points on a periodic domain 1 m long
x = np.arange(nx) / nx
dx = 1 / nx
dt = 0.9 / (c / dx + 2 * nu / dx**2)         # C + 2r = 0.9
s0 = 0.03                                    # initial width (standard deviation), m
u = np.exp(-((x - 0.3) ** 2) / (2 * s0**2))
t_end = 0.5
steps = round(t_end / dt)
dt = t_end / steps                           # land exactly on t_end
C, r = c * dt / dx, nu * dt / dx**2
for _ in range(steps):
    u = u + r * (np.roll(u, -1) - 2 * u + np.roll(u, 1)) - C * (u - np.roll(u, 1))

nu_num = c * dx * (1 - C) / 2
peak = lambda nu_total: s0 / np.sqrt(s0**2 + 2 * nu_total * t_end)   # exact peak of a spreading Gaussian
print(f"C = {C:.3f}, r = {r:.3f}, {steps} steps")
print(f"computed peak:                     {u.max():.4f}")
print(f"exact, physical viscosity only:    {peak(nu):.4f}")
print(f"exact, physical + numerical ν:     {peak(nu + nu_num):.4f}   (ν_num = {nu_num:.2e} m²/s)")
´´´

The computed peak, 0.567, is far below the physical answer, 0.688, and almost exactly what a fluid with viscosity $\nu + \nu_{\text{num}}$ would give: on this grid the numerical viscosity is nearly as large as the real one. A solver can be stable, conservative and wrong. With central differences for convection instead, the explicit (FTCS) scheme is stable only while $C^2 \le 2r \le 1$, so it needs some physical diffusion to survive at all; that limit, $\Delta t \le 2\nu/c^2$, comes back in the cavity solver.`,
    },
    { kind: "exercise", title: "The time-step limit", exerciseId: "cfdpy-cd-dt" },
    {
      kind: "recall",
      title: "Explain it back",
      prompt: md`What is the cell Péclet number, what goes wrong with central differencing when it is large, and what does upwind differencing trade to avoid it?`,
      keyIdeas: ["P = cΔx/ν compares convection with diffusion across one cell", "For P > 2 the downstream coefficient of central differencing changes sign and the solution oscillates point to point (wiggles, overshoots)", "Upwind is monotone for any P but only first-order: it adds numerical diffusion cΔx/2, so it smears; refining where gradients are steep fixes both"],
      modelAnswer: md`The cell Péclet number P = cΔx/ν measures how strongly convection dominates diffusion over one grid cell. Central differencing is second-order, but for P > 2 the coefficient of the downstream neighbour turns positive, the discrete solution's growth factor becomes negative, and the result zigzags with overshoots that the exact solution never has. Upwind differencing keeps every neighbour coefficient negative, so it is monotone for any P, but it is first-order and adds a numerical diffusion of about cΔx/2, which thickens boundary layers and lowers peaks. The cure for both is resolution where the gradients are: once the local P is below 2, central differencing converges much faster.`,
    },
    { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["cfdpy-cd-step", "cfdpy-cd-grid"], pass: 1 },
  ],
};

// ---------------------------------------------------------------------------
// Burgers' equation
// ---------------------------------------------------------------------------

const burgersExercises: CodeExercise[] = [
  {
    id: "cfdpy-burg-predict",
    conceptId: "cfdpy-burgers",
    type: "predict",
    title: "One flux step",
    difficulty: 2,
    prompt: md`This is one conservative upwind step of inviscid Burgers' equation on a periodic grid, with the flux F = u²/2. Predict the output.`,
    code: md`
import numpy as np

u = np.array([1.0, 1.0, 2.0, 2.0, 1.0])
F = 0.5 * u**2
u = u - 0.25 * (F - np.roll(F, 1))
print(F.tolist())
print(u.tolist())
print(u.sum())`,
    output: md`
[0.5, 0.5, 2.0, 2.0, 0.5]
[1.0, 1.0, 1.625, 2.0, 1.375]
7.0`,
    hints: ["F is u²/2 point by point. np.roll(F, 1)[i] is F[i−1], and F[−1] wraps round to the front.", "Point 2: 2 − 0.25·(2 − 0.5) = 1.625. Point 4: 1 − 0.25·(0.5 − 2) = 1.375.", "The flux differences add up to zero round a periodic grid, so the sum stays 7."],
  },
  {
    id: "cfdpy-burg-step",
    conceptId: "cfdpy-burgers",
    type: "function",
    title: "The conservative step",
    difficulty: 2,
    prompt: md`Write ´burgers_step(u, dt_dx)´: one conservative upwind step of u_t + (u²/2)_x = 0 on a periodic grid where every u ≥ 0, each point becoming u[i] − (Δt/Δx)·(F[i] − F[i−1]) with F = u²/2 (the argument ´dt_dx´ is Δt/Δx). Return a new array; no loops.`,
    signature: { name: "burgers_step", params: [{ name: "u", type: "float[]" }, { name: "dt_dx", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def burgers_step(u, dt_dx):
    u = np.asarray(u, dtype=float)
    pass` },
    tests: [
      { args: [[1, 1, 2, 2, 1], 0.25], expected: [1, 1, 1.625, 2, 1.375] },
      { args: [[0, 2, 0], 0.5], expected: [0, 1, 1] },
      { args: [[3, 1, 1, 1], 0.1], expected: [2.6, 1.4, 1, 1], note: "the last point's flux enters the first" },
      { args: [[1.5, 0.5], 0.4], expected: [1.1, 0.9], hidden: true },
      { args: [[0.7, 0.7, 0.7], 0.9], expected: [0.7, 0.7, 0.7], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def burgers_step(u, dt_dx):
    u = np.asarray(u, dtype=float)
    F = 0.5 * u**2
    return u - dt_dx * (F - np.roll(F, 1))` },
    hints: ["Compute the flux array first: F = 0.5 * u**2.", "np.roll(F, 1)[i] is F[i−1]: return u - dt_dx * (F - np.roll(F, 1))."],
  },
  {
    id: "cfdpy-burg-break",
    conceptId: "cfdpy-burgers",
    type: "function",
    title: "When does it break?",
    difficulty: 2,
    prompt: md`In inviscid Burgers' flow a smooth profile u₀(x) first develops a vertical front at t_b = −1 / min(du₀/dx), set by its steepest falling slope. Write ´breaking_time(x, u0)´ for a profile given at the points ´x´ (increasing, not necessarily evenly spaced): estimate each slope as the difference between neighbouring values divided by the difference in x, and return t_b. Every test profile falls somewhere.`,
    signature: { name: "breaking_time", params: [{ name: "x", type: "float[]" }, { name: "u0", type: "float[]" }], returns: "float" },
    starter: { python: md`
import numpy as np


def breaking_time(x, u0):
    pass` },
    tests: [
      { args: [[0, 1, 2, 3], [1, 3, 2, 0]], expected: 0.5 },
      { args: [[0, 0.5, 1], [2, 1, 0.5]], expected: 0.5 },
      { args: [[0, 1, 1.5, 3], [0, 1, 0.5, -1]], expected: 1, note: "uneven spacing: the steepest slope is −1 over 0.5 and over 1.5" },
      { args: [[0, 0.1, 0.2, 0.3], [5, 5, 4.9, 5.1]], expected: 1, hidden: true },
      { args: [[-2, 0, 2], [1, 1.5, 0]], expected: 4 / 3, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def breaking_time(x, u0):
    slope = np.diff(u0) / np.diff(x)
    return float(-1 / slope.min())` },
    hints: ["np.diff(u0) / np.diff(x) gives every slope between neighbouring points.", "The steepest fall is the most negative slope, slope.min(); t_b = −1 / that."],
    explanation: md`Along each characteristic u is constant and x moves at speed u, so two characteristics starting dx apart close up at the rate −du₀; they cross first where the profile falls fastest. For 1 + 0.5·sin(2πx) the steepest slope is −π, so t_b = 1/π ≈ 0.318.`,
  },
  {
    id: "cfdpy-burg-viscous",
    conceptId: "cfdpy-burgers",
    type: "function",
    title: "Check against the exact viscous shock",
    difficulty: 4,
    prompt: md`Viscous Burgers' equation u_t + (u²/2)_x = ν·u_xx has an exact travelling shock: u = 0.5 − 0.5·tanh((x − 0.5 − 0.5t) / (4ν)), stepping from 1 to 0 and moving right at 0.5. Write ´viscous_burgers(nx, nu, t_end)´ on 0 ≤ x ≤ 2 with ´nx´ points: start from the exact solution at t = 0, hold both end values fixed, and take n = ceil(t_end / min(0.4Δx²/ν, 0.4ν)) explicit steps of Δt = t_end/n using central differences for both terms: u[i] += Δt·(ν·(u[i+1] − 2u[i] + u[i−1])/Δx² − (F[i+1] − F[i−1])/(2Δx)), F = u²/2. Return u at all points. The tests compare with the exact solution at t_end to within 0.02.`,
    signature: { name: "viscous_burgers", params: [{ name: "nx", type: "int" }, { name: "nu", type: "float" }, { name: "t_end", type: "float" }], returns: "float[]" },
    starter: { python: md`
import math
import numpy as np


def viscous_burgers(nx, nu, t_end):
    x = np.linspace(0, 2, nx)
    dx = x[1] - x[0]
    u = 0.5 - 0.5 * np.tanh((x - 0.5) / (4 * nu))
    return u` },
    tests: [
      { args: [101, 0.02, 1], expected: burgersExact(101, 0.02, 1) },
      { args: [81, 0.05, 1], expected: burgersExact(81, 0.05, 1) },
      { args: [201, 0.02, 0.5], expected: burgersExact(201, 0.02, 0.5), hidden: true },
    ],
    compare: { mode: "float", tol: 0.02 },
    solutions: { python: md`
import math
import numpy as np


def viscous_burgers(nx, nu, t_end):
    x = np.linspace(0, 2, nx)
    dx = x[1] - x[0]
    u = 0.5 - 0.5 * np.tanh((x - 0.5) / (4 * nu))
    n = math.ceil(t_end / min(0.4 * dx**2 / nu, 0.4 * nu))
    dt = t_end / n
    for _ in range(n):
        F = 0.5 * u**2
        u[1:-1] = u[1:-1] + dt * (nu * (u[2:] - 2 * u[1:-1] + u[:-2]) / dx**2 - (F[2:] - F[:-2]) / (2 * dx))
    return u` },
    hints: ["Work out n and Δt first, exactly as the prompt says, then loop n times.", "Update only u[1:-1]; u[2:] and u[:-2] are the right and left neighbours, F[2:] and F[:-2] their fluxes.", "Recompute F = 0.5 * u**2 at the start of every step."],
    explanation: md`The time step obeys both explicit limits from the convection–diffusion lesson, r ≤ ½ and C² ≤ 2r for central convection (with |u| ≤ 1), and the cell Péclet number uΔx/ν is at most 1 in every test, so central differencing doesn't wiggle. With 101 points the largest error is about 0.011, and doubling the points cuts it roughly fourfold. With upwind convection instead, a 51-point grid misses by about 0.1 against 0.025 for central differences: there the numerical viscosity is comparable with ν.`,
  },
  {
    id: "cfdpy-burg-fix",
    conceptId: "cfdpy-burgers",
    type: "function",
    fix: true,
    title: "Fix: the shock is too slow",
    difficulty: 3,
    prompt: md`´shock_position(nx, t_end)´ solves inviscid Burgers' equation on 0 ≤ x ≤ 4 with u = 2 left of x = 0.5 and u = 1 to the right, then reports where u crosses 1.5. The exact shock moves at (2 + 1)/2 = 1.5, so it should be at 0.5 + 1.5·t_end, but this version lags behind, and refining the grid doesn't help. Find the cause and fix it; the tests allow 1 %.`,
    signature: { name: "shock_position", params: [{ name: "nx", type: "int" }, { name: "t_end", type: "float" }], returns: "float" },
    starter: { python: md`
import numpy as np


def shock_position(nx, t_end):
    x = np.linspace(0, 4, nx)
    dx = x[1] - x[0]
    u = np.where(x < 0.5, 2.0, 1.0)
    dt = 0.5 * dx / 2.0                       # Courant number at most 0.5
    steps = round(t_end / dt)
    dt = t_end / steps
    for _ in range(steps):
        u[1:] = u[1:] - dt / dx * u[1:] * (u[1:] - u[:-1])
    i = np.argmax(u < 1.5)                    # the first point past the middle of the jump
    return float(x[i - 1] + (x[i] - x[i - 1]) * (u[i - 1] - 1.5) / (u[i - 1] - u[i]))` },
    tests: [
      { args: [201, 2], expected: 3.5 },
      { args: [401, 1], expected: 2 },
      { args: [101, 1.5], expected: 2.75, hidden: true },
    ],
    compare: { mode: "float", tol: 0.01 },
    solutions: { python: md`
import numpy as np


def shock_position(nx, t_end):
    x = np.linspace(0, 4, nx)
    dx = x[1] - x[0]
    u = np.where(x < 0.5, 2.0, 1.0)
    dt = 0.5 * dx / 2.0                       # Courant number at most 0.5
    steps = round(t_end / dt)
    dt = t_end / steps
    for _ in range(steps):
        F = 0.5 * u**2
        u[1:] = u[1:] - dt / dx * (F[1:] - F[:-1])
    i = np.argmax(u < 1.5)                    # the first point past the middle of the jump
    return float(x[i - 1] + (x[i] - x[i - 1]) * (u[i - 1] - 1.5) / (u[i - 1] - u[i]))` },
    hints: ["The update differences u·u_x directly. For smooth flow that is the same equation as (u²/2)_x, but across a jump it is not.", "Difference the flux instead: F = 0.5 * u**2, then u[1:] - dt / dx * (F[1:] - F[:-1])."],
    explanation: md`A shock's speed comes from conservation across it, the Rankine–Hugoniot condition s = [F]/[u] = (u_L + u_R)/2. A flux-difference scheme conserves u exactly, so whatever it does inside the smeared jump, the jump has to move at that speed. The non-conservative update has no such constraint: here it runs at about 1.4 instead of 1.5 on every grid tried, a converged, wrong answer. The same rule holds for the Euler and Navier–Stokes equations, which is why CFD codes are written in conservation (finite-volume) form.`,
  },
  {
    id: "cfdpy-burg-rusanov",
    conceptId: "cfdpy-burgers",
    type: "function",
    kind: "transfer",
    title: "A flux for either direction",
    difficulty: 4,
    prompt: md`The conservative upwind step assumes u ≥ 0. The Rusanov (local Lax–Friedrichs) flux works for either sign: at the face between points i and i+1 it is f = ½(F[i] + F[i+1]) − ½·a·(u[i+1] − u[i]), with F = u²/2 and a = max(|u[i]|, |u[i+1]|). Write ´rusanov_step(u, dt_dx)´ on a periodic grid: compute f at every face (the face after the last point joins it to the first), then u[i] − (Δt/Δx)·(f[i] − f[i−1]). No loops.`,
    signature: { name: "rusanov_step", params: [{ name: "u", type: "float[]" }, { name: "dt_dx", type: "float" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def rusanov_step(u, dt_dx):
    u = np.asarray(u, dtype=float)
    pass` },
    tests: [
      { args: [[1, 1, 2, 2, 1], 0.25], expected: [1, 1.0625, 1.5625, 1.9375, 1.4375] },
      { args: [[-1, -1, -2, -2, -1], 0.25], expected: [-1, -1.4375, -1.9375, -1.5625, -1.0625], note: "the mirror image moves left" },
      { args: [[2, 0, -1, 0], 0.2], expected: [1.2, 0.45, -0.8, 0.15] },
      { args: [[0.5, 0.5, 0.5], 0.3], expected: [0.5, 0.5, 0.5], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def rusanov_step(u, dt_dx):
    u = np.asarray(u, dtype=float)
    F = 0.5 * u**2
    u_right, F_right = np.roll(u, -1), np.roll(F, -1)
    a = np.maximum(np.abs(u), np.abs(u_right))
    f = 0.5 * (F + F_right) - 0.5 * a * (u_right - u)     # f[i] is at the face between i and i + 1
    return u - dt_dx * (f - np.roll(f, 1))` },
    hints: ["np.roll(u, -1) and np.roll(F, -1) give the values on the right of every face.", "a = np.maximum(np.abs(u), np.abs(np.roll(u, -1))), element by element.", "f[i] is the flux out through the right face of cell i and np.roll(f, 1)[i] the flux in through its left face."],
    explanation: md`The averaged flux on its own would be centred and unstable; the second term adds just enough dissipation, scaled by the local wave speed a, to make it stable. Where all the speeds are positive it reduces to something close to upwind, and it treats a left-moving flow as the mirror image of a right-moving one, as the first two tests show. This is the simplest of the approximate Riemann-solver fluxes used in compressible-flow codes.`,
  },
];

const burgersLesson: CodeLesson = {
  conceptId: "cfdpy-burgers",
  language: "python",
  minutes: 50,
  objective: "Watch nonlinear convection steepen a wave into a shock, predict when it breaks, use conservative flux differencing to get the shock speed right, and verify a viscous Burgers' solver against its exact travelling-wave solution.",
  stages: [
    {
      kind: "read",
      title: "Waves that steepen",
      body: md`
Replace the constant wave speed $c$ by the velocity itself and you have **Burgers' equation**,

$$u_t + u\,u_x = \nu\,u_{xx},$$

the momentum equation of a 1-D flow with no pressure gradient. It is the simplest equation with the nonlinear convection term $u\,u_x$ of the Navier–Stokes equations. With $\nu = 0$ each value of $u$ still travels unchanged, but at its own speed $u$, so fast parts of a profile catch up with slow parts ahead of them. The exact solution satisfies $u(x, t) = u_0(\xi)$ with $x = \xi + u_0(\xi)\,t$, which can be solved for the starting point $\xi$ by fixed-point iteration until the characteristics cross:

´´´python
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 1, 401)
u0 = lambda xi: 1 + 0.5 * np.sin(2 * np.pi * xi)
t_break = 1 / (0.5 * 2 * np.pi)          # −1 / (the most negative slope of u0)

fig, ax = plt.subplots()
for t in (0.0, 0.15, 0.3):
    xi = x.copy()
    for _ in range(300):                  # solve x = ξ + u0(ξ)·t for the starting point ξ
        xi = x - u0(xi) * t
    u = u0(xi)
    slope = np.diff(u) / np.diff(x)
    ax.plot(x, u, label=f"t = {t}")
    print(f"t = {t:4.2f}: steepest slope {slope.min():7.2f}")
print(f"breaking time 1/π = {t_break:.4f}")
ax.set_xlabel("x")
ax.set_ylabel("u")
ax.legend()
´´´

The falling part of the wave gets steeper and steeper, and at $t_b = -1/\min u_0'$ it would turn vertical. Beyond that the formula gives three values of $u$ at one $x$, which is impossible for a velocity; physically a **shock** forms, a jump whose thickness is set by viscosity.`,
    },
    { kind: "predict", title: "Predict", exerciseId: "cfdpy-burg-predict" },
    {
      kind: "read",
      title: "Conservative differencing",
      body: md`
Write the convection term as the derivative of a flux, $u\,u_x = (u^2/2)_x$, and difference that flux. For $u \ge 0$ the upwind version is

$$u_i^{n+1} = u_i^n - \frac{\Delta t}{\Delta x}\left(F_i - F_{i-1}\right), \qquad F = \tfrac12 u^2,$$

and summed over a periodic grid the flux differences cancel, so $\sum u_i$ is conserved exactly, step after step. The time step must respect the CFL condition with the *largest* velocity, since that is the fastest signal:

´´´python
import numpy as np
import matplotlib.pyplot as plt

nx = 200
x = np.arange(nx) / nx                    # periodic, 1 m long
dx = 1 / nx
u = 1 + 0.5 * np.sin(2 * np.pi * x)
dt = 0.5 * dx / u.max()                   # Courant number at most 0.5
fig, ax = plt.subplots()
t = 0.0
for t_plot in (0.0, 0.2, 0.4, 0.8):
    while t < t_plot - 1e-12:
        F = 0.5 * u**2                    # the flux of u in u_t + (u²/2)_x = 0
        u = u - dt / dx * (F - np.roll(F, 1))
        t += dt
    jump = np.abs(np.diff(u)).max()
    ax.plot(x, u, label=f"t = {t_plot}")
    print(f"t = {t_plot}: largest jump between neighbours {jump:.3f}, total {u.sum() * dx:.6f}")
ax.set_xlabel("x (m)")
ax.set_ylabel("u (m/s)")
ax.legend()
´´´

Before $t_b = 1/\pi \approx 0.32$ the profile steepens smoothly; after it, the change between neighbours stops growing because the front has become a jump spread over two or three cells, held there by the scheme's numerical diffusion. The shock keeps travelling, and the total stays exactly 1.`,
    },
    { kind: "exercise", title: "The conservative step", exerciseId: "cfdpy-burg-step" },
    { kind: "exercise", title: "When does it break?", exerciseId: "cfdpy-burg-break" },
    {
      kind: "read",
      title: "Why the form matters",
      body: md`
For smooth solutions $u\,u_x$ and $(u^2/2)_x$ are the same thing, so why insist on the flux? Run both forms on a jump from $u = 2$ to $u = 1$. Conservation across the shock (the Rankine–Hugoniot condition) says it moves at $s = (u_L + u_R)/2 = 1.5$:

´´´python
import numpy as np

def shock(nx, t_end, conservative):
    x = np.linspace(0, 4, nx)
    dx = x[1] - x[0]
    u = np.where(x < 0.5, 2.0, 1.0)
    dt = 0.5 * dx / 2.0
    steps = round(t_end / dt)
    dt = t_end / steps
    for _ in range(steps):
        if conservative:
            F = 0.5 * u**2
            u[1:] = u[1:] - dt / dx * (F[1:] - F[:-1])
        else:
            u[1:] = u[1:] - dt / dx * u[1:] * (u[1:] - u[:-1])
    i = np.argmax(u < 1.5)               # interpolate where u crosses 1.5
    return x[i - 1] + (x[i] - x[i - 1]) * (u[i - 1] - 1.5) / (u[i - 1] - u[i])

print("exact position at t = 2:", 0.5 + 1.5 * 2)
for nx in (101, 201, 401, 801):
    print(f"{nx:4d} points: conservative {shock(nx, 2.0, True):.3f}, non-conservative {shock(nx, 2.0, False):.3f}")
´´´

The conservative scheme converges to 3.5. The non-conservative one stays near 3.3 as the grid is refined: it is stable and consistent with the PDE wherever the solution is smooth, and it still converges to the wrong shock. (Lax and Wendroff showed that a convergent scheme in conservation form can only converge to a solution that satisfies the conservation law across its jumps.)`,
    },
    {
      kind: "read",
      title: "Viscous Burgers': an exact solution to test against",
      body: md`
With viscosity the jump becomes a smooth front of finite thickness, and for a step from $u_L$ to $u_R$ there is an exact solution that moves without changing shape:

$$u = s - \frac{\Delta}{2}\tanh\!\left(\frac{\Delta\,(x - x_0 - s t)}{4\nu}\right), \qquad s = \frac{u_L + u_R}{2},\quad \Delta = u_L - u_R.$$

The front is about $8\nu/\Delta$ thick, so a grid must put several points across it, and the cell Péclet number $u\,\Delta x/\nu$ must stay below 2 if central differences are used for convection. A known exact solution of the full nonlinear equation is the best possible test of a solver: run it, compare, refine the grid, compare again. The next exercise does the first step and the grid-convergence lesson does the rest.`,
    },
    { kind: "exercise", title: "Check against the exact viscous shock", exerciseId: "cfdpy-burg-viscous" },
    {
      kind: "recall",
      title: "Explain it back",
      prompt: md`Why does Burgers' equation form shocks, how do you predict when, and why must a shock-capturing scheme be written in conservation form?`,
      keyIdeas: ["Each value travels at its own speed u, so faster fluid behind overtakes slower fluid ahead and the profile steepens", "Characteristics first cross at t_b = −1 / min(du₀/dx); viscosity then sets the thickness of the shock", "Differencing the flux F = u²/2 conserves u, which fixes the shock speed (u_L + u_R)/2; the non-conservative form converges to the wrong speed"],
      modelAnswer: md`In Burgers' equation each value of u is carried at speed u itself, so wherever u falls with x the faster fluid behind catches up with the slower fluid ahead and the profile steepens. Characteristics first cross where the initial profile falls fastest, at t_b = −1/min(du₀/dx); without viscosity a discontinuity forms, and with viscosity a front of thickness about 8ν/Δu. The shock speed is set by conservation across the jump, s = (u_L + u_R)/2, so a scheme must difference the flux u²/2: then the total of u is conserved exactly and the captured shock moves at the right speed. Differencing u·u_x directly is consistent for smooth flow but converges to a shock moving at the wrong speed, however fine the grid.`,
    },
    { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["cfdpy-burg-fix", "cfdpy-burg-rusanov"], pass: 1 },
  ],
};

// ---------------------------------------------------------------------------
// A grid-convergence study
// ---------------------------------------------------------------------------

const orderFromThree = (fc: number, fm: number, ff: number, r: number) => Math.log((fc - fm) / (fm - ff)) / Math.log(r);
const richardson = (fm: number, ff: number, r: number, p: number) => ff + (ff - fm) / (r ** p - 1);
const gciStudy = (fc: number, fm: number, ff: number, r: number) => {
  const p = orderFromThree(fc, fm, ff, r);
  return [p, richardson(fm, ff, r, p), (1.25 * Math.abs((fm - ff) / ff)) / (r ** p - 1)];
};
/** Largest error of the steady Pe = 10 convection–diffusion solution on N cells. */
const steadyError = (scheme: "central" | "upwind", n: number) => Math.max(...steadyDiscrete(n + 1, 10, scheme).map((v, i) => Math.abs(v - Math.expm1((10 * i) / n) / Math.expm1(10))));



const gridConvergenceExercises: CodeExercise[] = [
  {
    id: "cfdpy-gc-predict",
    conceptId: "cfdpy-grid-convergence",
    type: "predict",
    title: "Orders from errors",
    difficulty: 2,
    prompt: md`Each grid halves the spacing of the one before. Predict the output.`,
    code: md`
import numpy as np

h = np.array([0.1, 0.05, 0.025])
err = np.array([0.08, 0.02, 0.005])
p = np.log(err[:-1] / err[1:]) / np.log(h[:-1] / h[1:])
print(p)
print(err[-1] / 2**p[-1])`,
    output: md`
[2. 2.]
0.00125`,
    hints: ["Each error is a quarter of the one before, and each h is half: log 4 / log 2 = 2.", "The last line predicts the error on the next grid, h = 0.0125: a quarter of 0.005."],
  },
  {
    id: "cfdpy-gc-orders",
    conceptId: "cfdpy-grid-convergence",
    type: "function",
    title: "Observed orders",
    difficulty: 2,
    prompt: md`Write ´observed_orders(h, err)´: given grid spacings h (decreasing) and the errors measured on those grids, return the observed order between every pair of neighbouring grids, p = log(err[k]/err[k+1]) / log(h[k]/h[k+1]), as a list one shorter than h. The refinement ratio need not be 2.`,
    signature: { name: "observed_orders", params: [{ name: "h", type: "float[]" }, { name: "err", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def observed_orders(h, err):
    pass` },
    tests: [
      { args: [[0.1, 0.05, 0.025], [0.08, 0.02, 0.005]], expected: [2, 2] },
      { args: [[1, 0.5], [0.3, 0.15]], expected: [1] },
      { args: [[0.3, 0.1], [0.9, 0.1]], expected: [2], note: "refinement ratio 3" },
      { args: [[0.2, 0.1, 0.05, 0.025], [0.016, 0.004, 0.002, 0.0005]], expected: [2, 1, 2], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def observed_orders(h, err):
    h = np.asarray(h, dtype=float)
    err = np.asarray(err, dtype=float)
    p = np.log(err[:-1] / err[1:]) / np.log(h[:-1] / h[1:])
    return p.tolist()` },
    hints: ["err[:-1] / err[1:] divides every error by the next one; do the same for h.", "Turn the result into a list with .tolist()."],
  },
  {
    id: "cfdpy-gc-three",
    conceptId: "cfdpy-grid-convergence",
    type: "function",
    title: "The order without an exact solution",
    difficulty: 3,
    prompt: md`With no exact solution, three grids with a constant refinement ratio r still give the order, from the changes between them: p = ln((f_coarse − f_medium) / (f_medium − f_fine)) / ln r. Write ´order_from_three(f_coarse, f_medium, f_fine, r)´. (Every test converges monotonically, so the ratio is positive.)`,
    signature: { name: "order_from_three", params: [{ name: "f_coarse", type: "float" }, { name: "f_medium", type: "float" }, { name: "f_fine", type: "float" }, { name: "r", type: "float" }], returns: "float" },
    starter: { python: md`
import math


def order_from_three(f_coarse, f_medium, f_fine, r):
    pass` },
    tests: [
      { args: [0.4, 0.36, 0.35, 2], expected: 2 },
      { args: [1, 0.5, 0.25, 2], expected: 1 },
      { args: [0.359977, 0.365923, 0.367371, 2], expected: orderFromThree(0.359977, 0.365923, 0.367371, 2), note: "increasing values work the same way" },
      { args: [2, 1.1, 1.01, 3], expected: orderFromThree(2, 1.1, 1.01, 3), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import math


def order_from_three(f_coarse, f_medium, f_fine, r):
    return math.log((f_coarse - f_medium) / (f_medium - f_fine)) / math.log(r)` },
    hints: ["If f = f_exact + C·hᵖ, each change between grids is r^p times smaller than the one before.", "math.log((f_coarse - f_medium) / (f_medium - f_fine)) / math.log(r)"],
  },
  {
    id: "cfdpy-gc-richardson",
    conceptId: "cfdpy-grid-convergence",
    type: "function",
    title: "Richardson extrapolation",
    difficulty: 2,
    prompt: md`If the error behaves like C·hᵖ, the results on a medium and a fine grid (ratio r) can be combined to cancel it: f_exact ≈ f_fine + (f_fine − f_medium) / (rᵖ − 1). Write ´richardson(f_medium, f_fine, r, p)´.`,
    signature: { name: "richardson", params: [{ name: "f_medium", type: "float" }, { name: "f_fine", type: "float" }, { name: "r", type: "float" }, { name: "p", type: "float" }], returns: "float" },
    starter: { python: md`
def richardson(f_medium, f_fine, r, p):
    pass` },
    tests: [
      { args: [0.36, 0.35, 2, 2], expected: richardson(0.36, 0.35, 2, 2) },
      { args: [0.5, 0.25, 2, 1], expected: 0, note: "first order: the change on the next grid repeats, halved, for ever" },
      { args: [0.365923, 0.367371, 2, 2], expected: richardson(0.365923, 0.367371, 2, 2) },
      { args: [1.1, 1.01, 3, 2.0959032742893844], expected: richardson(1.1, 1.01, 3, 2.0959032742893844), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
def richardson(f_medium, f_fine, r, p):
    return f_fine + (f_fine - f_medium) / (r**p - 1)` },
    hints: ["Write f_medium = f + C(rh)ᵖ and f_fine = f + Chᵖ and eliminate C.", "return f_fine + (f_fine - f_medium) / (r**p - 1)"],
  },
  {
    id: "cfdpy-gc-plot",
    conceptId: "cfdpy-grid-convergence",
    type: "function",
    title: "The log–log plot",
    difficulty: 2,
    prompt: md`´plot_convergence(h, e_central, e_upwind)´ plots the two schemes' errors against Δx on linear axes, where the small errors are invisible. Make both axes logarithmic (´ax.loglog´ in place of ´ax.plot´ does it), keep the labels "central" and "upwind", label the x axis "Δx" and the y axis "largest error", and add a legend. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "h", type: "float[]" }, { name: "e_central", type: "float[]" }, { name: "e_upwind", type: "float[]" }], returns: "any" },
    starter: { python: md`
import matplotlib.pyplot as plt


def plot_convergence(h, e_central, e_upwind):
    fig, ax = plt.subplots()
    ax.plot(h, e_central, "o-", label="central")
    ax.plot(h, e_upwind, "s-", label="upwind")
    return ax


def check(h, e_central, e_upwind):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = plot_convergence(h, e_central, e_upwind)
    return {
        "scales": [ax.get_xscale(), ax.get_yscale()],
        "labels": [line.get_label() for line in ax.get_lines()],
        "axes": [ax.get_xlabel(), ax.get_ylabel()],
        "legend": ax.get_legend() is not None,
        "data": [[float(v) for v in line.get_ydata()] for line in ax.get_lines()],
    }` },
    tests: [
      { args: [[0.1, 0.05, 0.025], [0.0345, 0.0079, 0.0019], [0.132, 0.076, 0.042]], expected: { scales: ["log", "log"], labels: ["central", "upwind"], axes: ["Δx", "largest error"], legend: true, data: [[0.0345, 0.0079, 0.0019], [0.132, 0.076, 0.042]] } },
      { args: [[0.2, 0.1], [1, 0.25], [1, 0.5]], expected: { scales: ["log", "log"], labels: ["central", "upwind"], axes: ["Δx", "largest error"], legend: true, data: [[1, 0.25], [1, 0.5]] }, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import matplotlib.pyplot as plt


def plot_convergence(h, e_central, e_upwind):
    fig, ax = plt.subplots()
    ax.loglog(h, e_central, "o-", label="central")
    ax.loglog(h, e_upwind, "s-", label="upwind")
    ax.set_xlabel("Δx")
    ax.set_ylabel("largest error")
    ax.legend()
    return ax


def check(h, e_central, e_upwind):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = plot_convergence(h, e_central, e_upwind)
    return {
        "scales": [ax.get_xscale(), ax.get_yscale()],
        "labels": [line.get_label() for line in ax.get_lines()],
        "axes": [ax.get_xlabel(), ax.get_ylabel()],
        "legend": ax.get_legend() is not None,
        "data": [[float(v) for v in line.get_ydata()] for line in ax.get_lines()],
    }` },
    hints: ["ax.loglog takes the same arguments as ax.plot and sets both scales to \"log\".", "Then ax.set_xlabel(\"Δx\"), ax.set_ylabel(\"largest error\") and ax.legend()."],
  },
  {
    id: "cfdpy-gc-study",
    conceptId: "cfdpy-grid-convergence",
    type: "function",
    title: "Run the study",
    difficulty: 4,
    prompt: md`Write ´convergence_errors(scheme, Ns)´: for each number of cells N in ´Ns´, solve steady convection–diffusion c·φ′ = ν·φ″ on 0 ≤ x ≤ 1 with φ(0) = 0, φ(1) = 1 and Pe = cL/ν = 10 on N + 1 points, with ´scheme´ either "central" or "upwind" (the systems from the convection–diffusion lesson, with P = 10/N), and return the largest |φ − φ_exact| over the points for each N, where φ_exact = (e^(10x) − 1)/(e^10 − 1).`,
    signature: { name: "convergence_errors", params: [{ name: "scheme", type: "str" }, { name: "Ns", type: "int[]" }], returns: "float[]" },
    starter: { python: md`
import numpy as np


def convergence_errors(scheme, Ns):
    pass` },
    tests: [
      { args: ["central", [10, 20, 40]], expected: [10, 20, 40].map((n) => steadyError("central", n)) },
      { args: ["upwind", [10, 20, 40]], expected: [10, 20, 40].map((n) => steadyError("upwind", n)) },
      { args: ["central", [16, 32, 64, 128]], expected: [16, 32, 64, 128].map((n) => steadyError("central", n)), hidden: true },
      { args: ["upwind", [5, 80]], expected: [5, 80].map((n) => steadyError("upwind", n)), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-7 },
    solutions: { python: md`
import numpy as np


def solve(N, pe, scheme):
    P = pe / N
    if scheme == "central":
        west, east = -1 - P / 2, -1 + P / 2
    else:
        west, east = -1 - P, -1.0
    m = N - 1
    A = np.diag(np.full(m, -(west + east))) + np.diag(np.full(m - 1, east), 1) + np.diag(np.full(m - 1, west), -1)
    b = np.zeros(m)
    b[-1] = -east
    return np.concatenate([[0.0], np.linalg.solve(A, b), [1.0]])


def convergence_errors(scheme, Ns):
    errors = []
    for N in Ns:
        x = np.linspace(0, 1, N + 1)
        exact = np.expm1(10 * x) / np.expm1(10)
        errors.append(float(np.abs(solve(N, 10, scheme) - exact).max()))
    return errors` },
    hints: ["Central: neighbour coefficients −1 − P/2 (west) and −1 + P/2 (east), diagonal 2. Upwind: −1 − P and −1, diagonal 2 + P.", "Only the last equation has a known value on its right-hand side: b[-1] = −east × 1.", "np.expm1(10 * x) / np.expm1(10) is the exact solution, accurate even where it is tiny."],
    explanation: md`Feed the results to ´observed_orders´ and the central errors give orders 2.13, 2.03, 2.01, 2.00 from 10 to 160 cells, while upwind gives 0.78, 0.88, 0.93, 0.96: each tends to its formal order as the grid enters the asymptotic range. A study that stops on coarse grids can understate an order or, worse, overstate one.`,
  },
  {
    id: "cfdpy-gc-gci",
    conceptId: "cfdpy-grid-convergence",
    type: "function",
    title: "Report with an uncertainty",
    difficulty: 3,
    prompt: md`Combine the pieces. Write ´gci_study(f_coarse, f_medium, f_fine, r)´ that returns a list [p, f_extrapolated, gci]: the observed order from the three grids, the Richardson-extrapolated value using that order, and the fine-grid convergence index GCI = 1.25·|(f_medium − f_fine)/f_fine| / (rᵖ − 1), as a fraction (not a percentage).`,
    signature: { name: "gci_study", params: [{ name: "f_coarse", type: "float" }, { name: "f_medium", type: "float" }, { name: "f_fine", type: "float" }, { name: "r", type: "float" }], returns: "float[]" },
    starter: { python: md`
import math


def gci_study(f_coarse, f_medium, f_fine, r):
    pass` },
    tests: [
      { args: [0.4, 0.36, 0.35, 2], expected: gciStudy(0.4, 0.36, 0.35, 2) },
      { args: [0.359977, 0.365923, 0.367371, 2], expected: gciStudy(0.359977, 0.365923, 0.367371, 2) },
      { args: [0.444277, 0.409522, 0.389695, 2], expected: gciStudy(0.444277, 0.409522, 0.389695, 2), hidden: true },
      { args: [-0.18, -0.205, -0.2105, 1.5], expected: gciStudy(-0.18, -0.205, -0.2105, 1.5), hidden: true, note: "negative values: the GCI uses magnitudes" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import math


def gci_study(f_coarse, f_medium, f_fine, r):
    p = math.log((f_coarse - f_medium) / (f_medium - f_fine)) / math.log(r)
    f_ext = f_fine + (f_fine - f_medium) / (r**p - 1)
    gci = 1.25 * abs((f_medium - f_fine) / f_fine) / (r**p - 1)
    return [p, f_ext, gci]` },
    hints: ["Compute p first; the other two both need r**p - 1.", "The GCI is the relative change between the two finest grids, scaled by 1.25 / (rᵖ − 1)."],
    explanation: md`The 1.25 is a safety factor for three-grid studies whose observed order has been checked (Roache recommends 3 when only two grids are used). The GCI is not a guaranteed bound; it is a calibrated estimate of how far the fine-grid value could be from the grid-converged one.`,
  },
];

const gridConvergenceLesson: CodeLesson = {
  conceptId: "cfdpy-grid-convergence",
  language: "python",
  minutes: 50,
  objective: "Verify a solver on a problem with an exact solution by measuring its observed order of accuracy on refined grids, estimate the order and the grid-converged answer from three grids with Richardson extrapolation, and report a grid convergence index.",
  stages: [
    {
      kind: "read",
      title: "Does the error fall as it should?",
      body: md`
A solver that produces a plausible picture has not been shown to be right. **Verification** asks a narrower question with a sharp answer: does the code solve its equations correctly? On a problem with an exact solution, measure the error on systematically refined grids. If the discretisation error behaves like $E \approx C\,h^p$, two grids with spacings $h_1 > h_2$ give the **observed order**

$$p = \frac{\ln(E_1 / E_2)}{\ln(h_1 / h_2)},$$

which should approach the scheme's formal order. Here that is done for the steady convection–diffusion problem of the last lesson at $\mathrm{Pe} = 10$:

´´´python
import numpy as np

def steady(N, pe, scheme):
    """c φ' = ν φ'' on [0, 1], φ(0) = 0, φ(1) = 1, on N cells (N + 1 points)."""
    P = pe / N
    west, east = (-1 - P / 2, -1 + P / 2) if scheme == "central" else (-1 - P, -1.0)
    m = N - 1
    A = np.diag(np.full(m, -(west + east))) + np.diag(np.full(m - 1, east), 1) + np.diag(np.full(m - 1, west), -1)
    b = np.zeros(m)
    b[-1] = -east
    return np.concatenate([[0.0], np.linalg.solve(A, b), [1.0]])

pe = 10
exact = lambda x: np.expm1(pe * x) / np.expm1(pe)
Ns = [10, 20, 40, 80, 160]
for scheme in ("central", "upwind"):
    err = np.array([np.abs(steady(N, pe, scheme) - exact(np.linspace(0, 1, N + 1))).max() for N in Ns])
    p = np.log2(err[:-1] / err[1:])
    print(f"{scheme:8s} errors", np.array2string(err, precision=5), " orders", np.round(p, 3))
´´´

Central differencing heads for 2 and upwind for 1, each from the side that the coarsest grids suggest. Only once successive orders agree is the grid in the **asymptotic range**, where $C h^p$ describes the error and the extrapolations below can be trusted. An order that comes out wrong is the most sensitive bug detector there is: a single mistaken boundary coefficient would drag a second-order scheme down to first order without changing the picture much.`,
    },
    { kind: "predict", title: "Predict", exerciseId: "cfdpy-gc-predict" },
    { kind: "exercise", title: "Observed orders", exerciseId: "cfdpy-gc-orders" },
    {
      kind: "read",
      title: "Three grids and no exact solution",
      body: md`
For a real flow there is no exact solution, but three grids refined by a constant ratio $r$ still pin down the order. Writing $f_1, f_2, f_3$ for a result on the fine, medium and coarse grids,

$$p = \frac{\ln\left[(f_3 - f_2)/(f_2 - f_1)\right]}{\ln r}, \qquad f_{\text{ext}} = f_1 + \frac{f_1 - f_2}{r^p - 1},$$

where the second formula is **Richardson extrapolation**: it cancels the leading error term to estimate the grid-converged value. Roache's **grid convergence index** turns the fine-grid change into an error band, $\mathrm{GCI} = 1.25\,|(f_2 - f_1)/f_1|\,/\,(r^p - 1)$. Try them on the value of $\varphi$ at $x = 0.9$, pretending not to know the exact 0.367851:

´´´python
import numpy as np

def steady(N, pe, scheme):
    P = pe / N
    west, east = (-1 - P / 2, -1 + P / 2) if scheme == "central" else (-1 - P, -1.0)
    m = N - 1
    A = np.diag(np.full(m, -(west + east))) + np.diag(np.full(m - 1, east), 1) + np.diag(np.full(m - 1, west), -1)
    b = np.zeros(m)
    b[-1] = -east
    return np.concatenate([[0.0], np.linalg.solve(A, b), [1.0]])

pe, r = 10, 2
for scheme in ("central", "upwind"):
    f3, f2, f1 = (steady(N, pe, scheme)[int(0.9 * N)] for N in (20, 40, 80))   # φ at x = 0.9: coarse, medium, fine
    p = np.log((f3 - f2) / (f2 - f1)) / np.log(r)
    f_ext = f1 + (f1 - f2) / (r**p - 1)
    gci = 1.25 * abs((f2 - f1) / f1) / (r**p - 1)
    print(f"{scheme}: φ(0.9) = {f3:.6f}, {f2:.6f}, {f1:.6f}; observed order {p:.3f}")
    print(f"   extrapolated {f_ext:.6f}, GCI {100 * gci:.2f} %")
print(f"exact φ(0.9) = {np.expm1(9) / np.expm1(10):.6f}")
´´´

For the central scheme the order comes out at 2.04, the extrapolated value is within 0.00002 of the exact one, and the 0.16 % GCI comfortably covers the fine grid's real error of 0.13 %. Upwind's order is only 0.81 on these grids, so its extrapolation is poorer (0.3634), but its 8.5 % GCI still covers the fine grid's real error of 5.9 %. That is the GCI's job: an honest error band, wide when the evidence is weak.`,
    },
    { kind: "exercise", title: "The order from three grids", exerciseId: "cfdpy-gc-three" },
    { kind: "exercise", title: "Richardson extrapolation", exerciseId: "cfdpy-gc-richardson" },
    {
      kind: "read",
      title: "Show it on a log–log plot",
      body: md`
On logarithmic axes $E = C h^p$ is a straight line of slope $p$, so a convergence plot shows at a glance whether the order is right and where the asymptotic range begins. Draw reference slopes next to the data rather than asking readers to judge them by eye:

´´´python
import numpy as np
import matplotlib.pyplot as plt

h = 1 / np.array([10, 20, 40, 80, 160])
e_central = np.array([0.03453, 0.00787, 0.00193, 0.00048, 0.00012])   # from the first example
e_upwind = np.array([0.13166, 0.07643, 0.04167, 0.02184, 0.0112])

fig, ax = plt.subplots()
ax.loglog(h, e_central, "o-", label="central")
ax.loglog(h, e_upwind, "s-", label="upwind")
ax.loglog(h, 3 * h**2, "k:", label="slope 2")
ax.loglog(h, 1.2 * h, "k--", label="slope 1")
ax.set_xlabel("Δx")
ax.set_ylabel("largest error")
ax.legend()
print("fitted slopes:", np.round(np.polyfit(np.log(h), np.log(e_central), 1)[0], 2), np.round(np.polyfit(np.log(h), np.log(e_upwind), 1)[0], 2))
´´´

A least-squares slope over all the grids, as printed, mixes in the coarse pre-asymptotic points; the pairwise orders from the finest grids are the better estimate.`,
    },
    { kind: "exercise", title: "The log–log plot", exerciseId: "cfdpy-gc-plot" },
    {
      kind: "recall",
      title: "Explain it back",
      prompt: md`How do you show that a solver converges at its design order, and how do you estimate the grid-converged answer and its uncertainty when there is no exact solution?`,
      keyIdeas: ["Measure errors against an exact solution on grids refined by a constant ratio; p = ln(E₁/E₂)/ln(h₁/h₂) should approach the formal order", "Three grids give p from the ratio of successive changes, without an exact solution", "Richardson extrapolation f₁ + (f₁ − f₂)/(rᵖ − 1) estimates the converged value; the GCI (safety factor 1.25) turns the change into an error band; all need the asymptotic range"],
      modelAnswer: md`Solve a problem with a known exact solution on several grids refined by a constant ratio and compute the observed order p = ln(E₁/E₂)/ln(h₁/h₂) between neighbouring grids; it should settle at the scheme's formal order, and a mismatch points to a bug or a lower-order boundary treatment. Without an exact solution, three grids give p from the ratio of the successive changes, ln[(f₃ − f₂)/(f₂ − f₁)]/ln r. Richardson extrapolation, f₁ + (f₁ − f₂)/(rᵖ − 1), then estimates the grid-converged value, and the grid convergence index, 1.25·|(f₂ − f₁)/f₁|/(rᵖ − 1), gives an error band for the fine-grid result. All of this assumes the grids are in the asymptotic range, which is checked by the observed orders agreeing.`,
    },
    { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["cfdpy-gc-study", "cfdpy-gc-gci"], pass: 1 },
  ],
};

// ---------------------------------------------------------------------------
// The pressure Poisson equation and projection
// ---------------------------------------------------------------------------

/** A 2π-periodic n × n test field: Taylor–Green vortices plus a uniform 0.3 in x, with and without the gradient of cos(2x)·sin(y). */
const fftCase = (n: number) => {
  const pts = Array.from({ length: n }, (_, i) => (2 * Math.PI * i) / n);
  const field = (f: (x: number, y: number) => number) => pts.map((y) => pts.map((x) => f(x, y)));
  return {
    uStar: field((x, y) => Math.sin(x) * Math.cos(y) + 0.3 - 2 * Math.sin(2 * x) * Math.sin(y)),
    vStar: field((x, y) => -Math.cos(x) * Math.sin(y) + Math.cos(2 * x) * Math.cos(y)),
    u: field((x, y) => Math.sin(x) * Math.cos(y) + 0.3),
    v: field((x, y) => -Math.cos(x) * Math.sin(y)),
  };
};

/**
 * A staggered-grid test field on n × n cells of the unit square: the discrete curl of a stream
 * function that vanishes on the walls (divergence-free, zero normal flow) plus the discrete
 * gradient of a cell-centred potential (zero on the wall faces). Projection must return the curl part.
 */
const macCase = (n: number) => {
  const h = 1 / n;
  const psi = (j: number, i: number) => (i === 0 || j === 0 || i === n || j === n ? 0 : Math.sin((Math.PI * i) / n) * Math.sin((Math.PI * j) / n) * (1 + i / n));
  const phi = (j: number, i: number) => Math.cos(i) + 0.1 * j * j;
  const range = (m: number) => Array.from({ length: m }, (_, k) => k);
  const u = range(n).map((j) => range(n + 1).map((i) => (psi(j + 1, i) - psi(j, i)) / h));
  const v = range(n + 1).map((j) => range(n).map((i) => -(psi(j, i + 1) - psi(j, i)) / h));
  const gu = range(n).map((j) => range(n + 1).map((i) => (i === 0 || i === n ? 0 : (phi(j, i) - phi(j, i - 1)) / h)));
  const gv = range(n + 1).map((j) => range(n).map((i) => (j === 0 || j === n ? 0 : (phi(j, i) - phi(j - 1, i)) / h)));
  return { h, uStar: u.map((row, j) => row.map((x, i) => x + gu[j][i])), vStar: v.map((row, j) => row.map((x, i) => x + gv[j][i])), u, v };
};

/** The Neumann 5-point Laplacian on n × n cells (index j·n + i) as a dense matrix. */
const neumannLaplacian = (n: number, h: number) =>
  Array.from({ length: n * n }, (_, row) => {
    const j = Math.floor(row / n);
    const i = row % n;
    const out = new Array(n * n).fill(0);
    for (const [dj, di] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const jj = j + dj;
      const ii = i + di;
      if (jj < 0 || jj >= n || ii < 0 || ii >= n) continue;
      out[jj * n + ii] = 1 / (h * h);
      out[row] -= 1 / (h * h);
    }
    return out;
  });

const [FFT8, MAC3, MAC4, MAC5] = [fftCase(8), macCase(3), macCase(4), macCase(5)];
const FFT6 = fftCase(6);

const pressureExercises: CodeExercise[] = [
  {
    id: "cfdpy-pp-predict",
    conceptId: "cfdpy-pressure-poisson",
    type: "predict",
    title: "np.gradient on a grid",
    difficulty: 2,
    prompt: md`´np.gradient´ uses central differences inside the array and one-sided differences at its two ends. With ´meshgrid´, axis 1 runs along x and axis 0 along y. Predict the output.`,
    code: md`
import numpy as np

x = np.array([0.0, 1.0, 2.0, 3.0])
print(np.gradient(x**2, x).tolist())
X, Y = np.meshgrid(x, 10 * x)          # rows follow y, columns follow x
print(np.gradient(X + Y, x, axis=1)[0].tolist())
print(np.gradient(X + Y, 10 * x, axis=0)[:, 0].tolist())`,
    output: md`
[1.0, 2.0, 4.0, 5.0]
[1.0, 1.0, 1.0, 1.0]
[1.0, 1.0, 1.0, 1.0]`,
    hints: ["Inside: (4 − 0)/2 = 2 and (9 − 1)/2 = 4. At the ends: 1 − 0 = 1 and 9 − 4 = 5.", "X + Y grows by 1 per unit of x along a row, and by 1 per unit of y down a column (y = 10x, with spacing 10)."],
  },
  {
    id: "cfdpy-pp-div",
    conceptId: "cfdpy-pressure-poisson",
    type: "function",
    title: "The divergence on a grid",
    difficulty: 2,
    prompt: md`Write ´divergence(u, v, h)´ for velocity components stored on the same square grid with spacing h, rows following y and columns following x. Return ∂u/∂x + ∂v/∂y at the interior points only, using central differences: (u[j, i+1] − u[j, i−1])/(2h) + (v[j+1, i] − v[j−1, i])/(2h). The result has two fewer rows and columns than the input. No loops.`,
    signature: { name: "divergence", params: [{ name: "u", type: "any" }, { name: "v", type: "any" }, { name: "h", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def divergence(u, v, h):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    pass` },
    tests: [
      { args: [[[0, 1, 2], [0, 1, 2], [0, 1, 2]], [[0, 0, 0], [0, 0, 0], [0, 0, 0]], 1], expected: [[1]], note: "u = x" },
      { args: [[[0, 1, 2], [0, 1, 2], [0, 1, 2]], [[0, 0, 0], [-1, -1, -1], [-2, -2, -2]], 1], expected: [[0]], note: "u = x, v = −y" },
      { args: [[[0, 0, 0, 0], [0, 1, 4, 9], [0, 2, 8, 18]], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 0.5], expected: [[4, 8]] },
      { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[9, 8, 7], [6, 5, 4], [3, 2, 1]], 0.1], expected: [[-20]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def divergence(u, v, h):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    dudx = (u[1:-1, 2:] - u[1:-1, :-2]) / (2 * h)
    dvdy = (v[2:, 1:-1] - v[:-2, 1:-1]) / (2 * h)
    return dudx + dvdy` },
    hints: ["Columns are x: the right and left neighbours of the interior block are u[1:-1, 2:] and u[1:-1, :-2].", "Rows are y: the neighbours above and below are v[2:, 1:-1] and v[:-2, 1:-1]."],
  },
  {
    id: "cfdpy-pp-fft",
    conceptId: "cfdpy-pressure-poisson",
    type: "function",
    title: "Project in Fourier space",
    difficulty: 4,
    prompt: md`On a 2π-periodic n × n grid (rows y, columns x, both at 2πk/n), write ´project_fft(u, v)´ that removes the gradient part of the velocity and returns [u_new, v_new] as nested lists. Transform both components with ´np.fft.fft2´; with integer wavenumbers kx (along columns) and ky (along rows) from ´np.fft.fftfreq(n, d=1/n)´, the divergence is i(kx·û + ky·v̂); solve ∇²φ = ∇·u by dividing by −(kx² + ky²) (leaving the k = 0 mode alone); subtract ∇φ, which is (i·kx·φ̂, i·ky·φ̂); and transform back, keeping the real part.`,
    signature: { name: "project_fft", params: [{ name: "u", type: "any" }, { name: "v", type: "any" }], returns: "any" },
    starter: { python: md`
import numpy as np


def project_fft(u, v):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    n = u.shape[0]
    k = np.fft.fftfreq(n, d=1 / n)
    KX, KY = np.meshgrid(k, k)
    pass` },
    tests: [
      { args: [FFT8.uStar, FFT8.vStar], expected: [FFT8.u, FFT8.v], note: "Taylor–Green + uniform stream + ∇(cos 2x · sin y), 8 × 8" },
      { args: [FFT8.u, FFT8.v], expected: [FFT8.u, FFT8.v], note: "already divergence-free: unchanged" },
      { args: [FFT6.uStar, FFT6.vStar], expected: [FFT6.u, FFT6.v], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def project_fft(u, v):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    n = u.shape[0]
    k = np.fft.fftfreq(n, d=1 / n)
    KX, KY = np.meshgrid(k, k)
    K2 = KX**2 + KY**2
    K2[0, 0] = 1.0                       # the mean flow has no gradient part
    uh, vh = np.fft.fft2(u), np.fft.fft2(v)
    phi_h = -1j * (KX * uh + KY * vh) / K2
    uh = uh - 1j * KX * phi_h
    vh = vh - 1j * KY * phi_h
    return [np.fft.ifft2(uh).real.tolist(), np.fft.ifft2(vh).real.tolist()]` },
    hints: ["After meshgrid, KX varies along columns (x) and KY along rows (y), matching the layout of u and v.", "Set K2[0, 0] = 1 before dividing; the k = 0 mode has zero divergence anyway, so φ̂ there comes out 0.", "φ̂ = −i(kx·û + ky·v̂)/k²; then û − i·kx·φ̂ and v̂ − i·ky·φ̂; return the .real parts of ifft2 as lists."],
    explanation: md`In Fourier space the projection is exact algebra: it removes from each mode the component of (û, v̂) along k, which is the part with divergence, and keeps the component perpendicular to it. This is the Helmholtz decomposition, and it is how spectral codes for periodic turbulence enforce incompressibility. Projection also never adds energy: it is an orthogonal projection, so the kinetic energy can only fall.`,
  },
  {
    id: "cfdpy-pp-macdiv",
    conceptId: "cfdpy-pressure-poisson",
    type: "function",
    title: "Divergence on a staggered grid",
    difficulty: 2,
    prompt: md`On a staggered (MAC) grid of ny × nx cells with spacing h, u lives on the vertical faces, an array of shape (ny, nx + 1), and v on the horizontal faces, shape (ny + 1, nx). Write ´mac_divergence(u, v, h)´ that returns the divergence of every cell, shape (ny, nx): (right-face u − left-face u + top-face v − bottom-face v) / h. No loops.`,
    signature: { name: "mac_divergence", params: [{ name: "u", type: "any" }, { name: "v", type: "any" }, { name: "h", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def mac_divergence(u, v, h):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    pass` },
    tests: [
      { args: [[[0, 1, 0]], [[0, 0], [0, 0]], 1], expected: [[1, -1]], note: "one row of two cells; flow from the left cell into the right one" },
      { args: [[[0, 0], [0, 0]], [[0], [2], [0]], 0.5], expected: [[4], [-4]] },
      { args: [[[0, 1, 1], [0, 1, 1]], [[0, 0], [0, -1], [0, 0]], 1], expected: [[1, -1], [1, 1]] },
      { args: [[[0, 0, 0], [0, 0, 0]], [[0, 0], [0, 0], [0, 0]], 0.1], expected: [[0, 0], [0, 0]], hidden: true },
      { args: [[[1, 2, 3, 4]], [[1, 1, 1], [0, 0, 0]], 2], expected: [[0, 0, 0]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def mac_divergence(u, v, h):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    return (u[:, 1:] - u[:, :-1] + v[1:, :] - v[:-1, :]) / h` },
    hints: ["Cell (j, i) has u[j, i] on its left face and u[j, i + 1] on its right: u[:, 1:] - u[:, :-1] for every cell at once.", "Likewise v[j, i] is its bottom face and v[j + 1, i] its top: v[1:, :] - v[:-1, :]."],
  },
  {
    id: "cfdpy-pp-laplacian",
    conceptId: "cfdpy-pressure-poisson",
    type: "function",
    title: "The pressure matrix",
    difficulty: 3,
    prompt: md`Write ´neumann_laplacian(n, h)´ that returns the five-point Laplacian on n × n cells, numbered k = j·n + i (j the row, i the column), with zero normal gradient at every wall, as a dense list of lists. Row k has 1/h² for each neighbouring cell that exists and −(number of neighbours)/h² on the diagonal, so a corner cell has −2/h², an edge cell −3/h² and an interior cell −4/h². Building it with ´scipy.sparse´ (´diags´ and ´kron´) and calling ´.toarray()´ at the end is the way to go, but any correct construction passes.`,
    signature: { name: "neumann_laplacian", params: [{ name: "n", type: "int" }, { name: "h", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np
import scipy.sparse as sp


def neumann_laplacian(n, h):
    pass` },
    tests: [
      { args: [2, 1], expected: neumannLaplacian(2, 1) },
      { args: [3, 0.5], expected: neumannLaplacian(3, 0.5) },
      { args: [1, 1], expected: [[0]], hidden: true, note: "one cell has no neighbours" },
      { args: [4, 0.25], expected: neumannLaplacian(4, 0.25), hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np
import scipy.sparse as sp


def neumann_laplacian(n, h):
    d = np.full(n, -2.0)
    d[0] += 1.0                          # the end cells of a row or column have one neighbour fewer
    d[-1] += 1.0
    D = sp.diags([np.ones(n - 1), d, np.ones(n - 1)], [-1, 0, 1], shape=(n, n))
    I = sp.identity(n)
    A = (sp.kron(I, D) + sp.kron(D, I)) / h**2
    return A.toarray().tolist()` },
    hints: ["In 1-D the matrix is tridiagonal with 1 off the diagonal and −2 on it, except −1 at the two ends (one neighbour fewer).", "sp.kron(I, D) applies D along every row of cells (the x direction) and sp.kron(D, I) along every column (y).", "For n = 1 the single cell is both ends of its row, so its diagonal is 0. (Careful: d[[0, -1]] += 1 adds only once when both indices are the same element.)"],
    explanation: md`Every row sums to zero, so a constant pressure is in the null space: the matrix is singular, as it must be, since only pressure differences matter in incompressible flow. A solution exists only when the right-hand side also sums to zero, which a divergence on a closed box does automatically. Fixing the value in one cell (replacing its row by the identity) makes the system solvable without changing the gradient.`,
  },
  {
    id: "cfdpy-pp-correct",
    conceptId: "cfdpy-pressure-poisson",
    type: "function",
    fix: true,
    title: "Fix: the correction makes it worse",
    difficulty: 2,
    prompt: md`´correct(u, v, p, dt, rho, h)´ applies the projection's velocity correction on a staggered grid: every interior face gets u − (Δt/ρ)·∂p/∂n, the pressure difference across the face divided by h, and the wall faces are left alone. The divergence grows instead of vanishing. Fix it.`,
    signature: { name: "correct", params: [{ name: "u", type: "any" }, { name: "v", type: "any" }, { name: "p", type: "any" }, { name: "dt", type: "float" }, { name: "rho", type: "float" }, { name: "h", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def correct(u, v, p, dt, rho, h):
    u = np.array(u, dtype=float)
    v = np.array(v, dtype=float)
    p = np.asarray(p, dtype=float)
    u[:, 1:-1] += dt / rho * (p[:, 1:] - p[:, :-1]) / h
    v[1:-1, :] += dt / rho * (p[1:, :] - p[:-1, :]) / h
    return [u.tolist(), v.tolist()]` },
    tests: [
      { args: [[[0, 0, 0], [0, 0, 0]], [[0, 0], [0, 0], [0, 0]], [[0, 1], [0, 1]], 0.1, 1, 0.5], expected: [[[0, -0.2, 0], [0, -0.2, 0]], [[0, 0], [0, 0], [0, 0]]], note: "higher pressure on the right pushes the flow left" },
      { args: [[[0, 1, 0], [0, 1, 0]], [[0, 0], [0.5, 0.5], [0, 0]], [[0, 0], [2, 2]], 0.05, 2, 0.25], expected: [[[0, 1, 0], [0, 1, 0]], [[0, 0], [0.3, 0.3], [0, 0]]] },
      { args: [[[0, 2, 0]], [[0, 0], [0, 0]], [[3, 1]], 1, 1, 1], expected: [[[0, 4, 0]], [[0, 0], [0, 0]]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def correct(u, v, p, dt, rho, h):
    u = np.array(u, dtype=float)
    v = np.array(v, dtype=float)
    p = np.asarray(p, dtype=float)
    u[:, 1:-1] -= dt / rho * (p[:, 1:] - p[:, :-1]) / h
    v[1:-1, :] -= dt / rho * (p[1:, :] - p[:-1, :]) / h
    return [u.tolist(), v.tolist()]` },
    hints: ["Fluid accelerates from high pressure towards low: the momentum equation has −∇p/ρ.", "Both updates should subtract the pressure gradient, not add it."],
    explanation: md`With the wrong sign the correction doubles the divergent part instead of cancelling it: since the pressure was solved from ∇²p = (ρ/Δt)∇·u*, adding (Δt/ρ)∇p leaves a divergence of 2∇·u*. A projection step is easy to check, so check it: compute the divergence after every correction while developing a solver.`,
  },
  {
    id: "cfdpy-pp-project",
    conceptId: "cfdpy-pressure-poisson",
    type: "function",
    title: "Project on a staggered grid",
    difficulty: 5,
    prompt: md`Put the pieces together. Write ´project_mac(u, v, h)´ for a closed box of n × n cells: u (shape (n, n + 1)) and v (shape (n + 1, n)) have zero normal velocity on the walls. Compute the divergence of every cell, solve the Neumann Poisson problem ∇²φ = ∇·u with the value fixed to 0 in cell 0 (replace that row of the matrix by the identity and that entry of the right-hand side by 0), subtract (φ_right − φ_left)/h from every interior u face and (φ_top − φ_bottom)/h from every interior v face, and return [u, v] as lists. A sparse solve (´scipy.sparse.linalg.spsolve´) or ´np.linalg.solve´ on the dense matrix both work at these sizes.`,
    signature: { name: "project_mac", params: [{ name: "u", type: "any" }, { name: "v", type: "any" }, { name: "h", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import spsolve


def project_mac(u, v, h):
    u = np.array(u, dtype=float)
    v = np.array(v, dtype=float)
    n = u.shape[0]
    pass` },
    tests: [
      { args: [MAC3.uStar, MAC3.vStar, MAC3.h], expected: [MAC3.u, MAC3.v], note: "3 × 3 cells" },
      { args: [MAC4.u, MAC4.v, MAC4.h], expected: [MAC4.u, MAC4.v], note: "already divergence-free: unchanged" },
      { args: [MAC4.uStar, MAC4.vStar, MAC4.h], expected: [MAC4.u, MAC4.v], hidden: true },
      { args: [MAC5.uStar, MAC5.vStar, MAC5.h], expected: [MAC5.u, MAC5.v], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-8 },
    solutions: { python: md`
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import spsolve


def project_mac(u, v, h):
    u = np.array(u, dtype=float)
    v = np.array(v, dtype=float)
    n = u.shape[0]
    d = np.full(n, -2.0)
    d[0] += 1.0
    d[-1] += 1.0
    D = sp.diags([np.ones(n - 1), d, np.ones(n - 1)], [-1, 0, 1], shape=(n, n))
    I = sp.identity(n)
    A = ((sp.kron(I, D) + sp.kron(D, I)) / h**2).tolil()
    A[0, :] = 0.0
    A[0, 0] = 1.0
    b = ((u[:, 1:] - u[:, :-1] + v[1:, :] - v[:-1, :]) / h).ravel()
    b[0] = 0.0
    phi = spsolve(A.tocsr(), b).reshape(n, n)
    u[:, 1:-1] -= (phi[:, 1:] - phi[:, :-1]) / h
    v[1:-1, :] -= (phi[1:, :] - phi[:-1, :]) / h
    return [u.tolist(), v.tolist()]` },
    hints: ["The divergence is the one from \"Divergence on a staggered grid\", flattened with .ravel() so that cell (j, i) is entry j·n + i.", "Build the matrix as in \"The pressure matrix\", convert it with .tolil() so rows can be changed, pin row 0, then .tocsr() for the solve.", "Reshape φ to (n, n) before taking differences: φ[:, 1:] - φ[:, :-1] across the interior u faces, φ[1:, :] - φ[:-1, :] across the interior v faces."],
    explanation: md`Each test field is built as the discrete curl of a stream function plus the discrete gradient of a potential, so the exact answer is the curl part, recovered here to round-off. On the staggered grid the divergence of the gradient is exactly the compact Laplacian you solved with, which is why the corrected field's divergence is zero to round-off rather than merely small. On a grid where u, v and p share the same points, the same steps leave a residual divergence or let a checkerboard pressure creep in; that is the problem the staggered grid was invented to avoid.`,
  },
];

const pressureLesson: CodeLesson = {
  conceptId: "cfdpy-pressure-poisson",
  language: "python",
  minutes: 55,
  objective: "Explain how the pressure keeps an incompressible velocity field divergence-free, compute divergences on collocated and staggered grids, project a field with a Fourier-space Poisson solve, and build and solve the Neumann pressure Poisson system for a closed box.",
  stages: [
    {
      kind: "read",
      title: "Pressure as a constraint",
      body: md`
The incompressible Navier–Stokes equations are

$$\frac{\partial \mathbf u}{\partial t} + (\mathbf u\cdot\nabla)\mathbf u = -\frac{1}{\rho}\nabla p + \nu\nabla^2\mathbf u, \qquad \nabla\cdot\mathbf u = 0.$$

There is no equation that marches $p$ forward in time. Pressure is whatever it has to be, everywhere at once, to keep the velocity divergence-free. **Projection** (Chorin's fractional-step method) turns that into an algorithm. Each time step:

1. advance the velocity without the pressure, $\mathbf u^* = \mathbf u^n + \Delta t\left[-(\mathbf u\cdot\nabla)\mathbf u + \nu\nabla^2\mathbf u\right]^n$;
2. solve the **pressure Poisson equation** $\nabla^2 p = \dfrac{\rho}{\Delta t}\,\nabla\cdot\mathbf u^*$;
3. correct, $\mathbf u^{n+1} = \mathbf u^* - \dfrac{\Delta t}{\rho}\nabla p$.

Take the divergence of step 3 and substitute step 2: $\nabla\cdot\mathbf u^{n+1} = 0$. Everything hangs on measuring divergence on a grid. Here it is for the Taylor–Green vortex field, which is divergence-free, and for the same field with one sign changed:

´´´python
import numpy as np

n = 64
x = np.linspace(0, 2 * np.pi, n, endpoint=False)
h = x[1] - x[0]
X, Y = np.meshgrid(x, x)                     # rows follow y, columns follow x

def divergence(u, v):
    """Central differences on a periodic grid: ∂u/∂x along columns (axis 1), ∂v/∂y along rows (axis 0)."""
    return (np.roll(u, -1, axis=1) - np.roll(u, 1, axis=1)) / (2 * h) + (np.roll(v, -1, axis=0) - np.roll(v, 1, axis=0)) / (2 * h)

u_tg, v_tg = np.sin(X) * np.cos(Y), -np.cos(X) * np.sin(Y)       # Taylor–Green vortices
u_src, v_src = np.sin(X) * np.cos(Y), np.cos(X) * np.sin(Y)      # one sign changed
print(f"Taylor–Green: largest |∇·u| = {np.abs(divergence(u_tg, v_tg)).max():.1e}")
print(f"sign flipped: largest |∇·u| = {np.abs(divergence(u_src, v_src)).max():.3f} (exact 2)")
´´´

The pressure gradient is the only force that can remove that divergence, and it does so without touching the vorticity, since the curl of a gradient is zero.`,
    },
    { kind: "predict", title: "Predict", exerciseId: "cfdpy-pp-predict" },
    { kind: "exercise", title: "The divergence on a grid", exerciseId: "cfdpy-pp-div" },
    {
      kind: "read",
      title: "Projection in a periodic box",
      body: md`
On a periodic domain the Poisson equation is easiest in Fourier space: a derivative $\partial/\partial x$ becomes multiplication by $\mathrm{i}k_x$, so $\nabla^2\varphi = \nabla\cdot\mathbf u^*$ becomes $-k^2\hat\varphi = \mathrm{i}(k_x\hat u + k_y\hat v)$, one division per mode. (Here $\varphi$ stands for $p\,\Delta t/\rho$.) The run below hides a gradient inside a divergence-free field plus a uniform stream and asks the projection to find it:

´´´python
import numpy as np

n = 32
x = np.linspace(0, 2 * np.pi, n, endpoint=False)
X, Y = np.meshgrid(x, x)
k = np.fft.fftfreq(n, d=1 / n)                # integer wavenumbers 0, 1, …, −1
KX, KY = np.meshgrid(k, k)
K2 = KX**2 + KY**2
K2[0, 0] = 1.0                                # the mean has no pressure; avoid dividing by zero

def project(u, v):
    uh, vh = np.fft.fft2(u), np.fft.fft2(v)
    div_h = 1j * (KX * uh + KY * vh)          # the divergence, in Fourier space
    phi_h = -div_h / K2                       # solve ∇²φ = ∇·u: each mode is divided by −k²
    uh -= 1j * KX * phi_h                     # subtract ∇φ
    vh -= 1j * KY * phi_h
    return np.fft.ifft2(uh).real, np.fft.ifft2(vh).real

def spectral_div(u, v):
    return np.fft.ifft2(1j * (KX * np.fft.fft2(u) + KY * np.fft.fft2(v))).real

u_keep, v_keep = np.sin(X) * np.cos(Y), -np.cos(X) * np.sin(Y)                 # divergence-free
gx, gy = -2 * np.sin(2 * X) * np.sin(Y), np.cos(2 * X) * np.cos(Y)              # ∇ of cos(2x)·sin(y)
u_star, v_star = u_keep + gx + 0.3, v_keep + gy                                 # plus a uniform stream

u_new, v_new = project(u_star, v_star)
print(f"divergence before {np.abs(spectral_div(u_star, v_star)).max():.3f}, after {np.abs(spectral_div(u_new, v_new)).max():.1e}")
print(f"difference from the divergence-free part: {max(np.abs(u_new - u_keep - 0.3).max(), np.abs(v_new - v_keep).max()):.1e}")
ke = lambda a, b: 0.5 * np.mean(a**2 + b**2)
print(f"kinetic energy before {ke(u_star, v_star):.4f}, after {ke(u_new, v_new):.4f}")
´´´

The divergence-free part comes back to round-off and the kinetic energy drops: projection removes the divergent part of the flow and never adds anything.`,
    },
    { kind: "exercise", title: "Project in Fourier space", exerciseId: "cfdpy-pp-fft" },
    {
      kind: "read",
      title: "Walls and the staggered grid",
      body: md`
A cavity has walls, not periodic boundaries, and there the arrangement of the unknowns matters. If $u$, $v$ and $p$ all sit at the same points, the central-difference gradient of a pressure that alternates $+1, -1$ from point to point is zero: a **checkerboard** pressure is invisible to the velocity, and the divergence of the gradient is a wide stencil that differs from the compact Laplacian you can solve. The **staggered (MAC) grid** of Harlow and Welch fixes both. Pressure sits at cell centres, $u$ on the vertical faces and $v$ on the horizontal faces of an $n \times n$ grid:

* the divergence of a cell is its net outflow, $(u_{\text{right}} - u_{\text{left}} + v_{\text{top}} - v_{\text{bottom}})/h$;
* the pressure gradient on a face is the difference of the two cells either side, divided by $h$;
* together they make exactly the compact five-point Laplacian.

At a wall the normal velocity is known (zero), so it is never corrected. In the Laplacian that cell simply has one neighbour fewer: the wall condition on pressure, $\partial p/\partial n = 0$, comes out automatically. Every row of the matrix then sums to zero, so $p$ is only defined up to a constant; fix it in one cell.

´´´python
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import spsolve

n = 16                                        # cells in each direction on the unit square
h = 1 / n

def laplacian_neumann(n, h):
    """5-point Laplacian on n × n cells (index j·n + i) with zero normal gradient at every wall."""
    d = np.full(n, -2.0)
    d[[0, -1]] = -1.0                         # a wall cell has one neighbour fewer in that direction
    D = sp.diags([np.ones(n - 1), d, np.ones(n - 1)], [-1, 0, 1])
    I = sp.identity(n)
    return (sp.kron(I, D) + sp.kron(D, I)) / h**2

def mac_divergence(u, v, h):
    return (u[:, 1:] - u[:, :-1] + v[1:, :] - v[:-1, :]) / h

rng = np.random.default_rng(1)
u = rng.normal(size=(n, n + 1))               # u on the vertical faces: n rows, n + 1 columns
v = rng.normal(size=(n + 1, n))               # v on the horizontal faces
u[:, [0, -1]] = 0.0                           # no flow through the walls
v[[0, -1], :] = 0.0

A = laplacian_neumann(n, h).tolil()
A[0, :] = 0.0
A[0, 0] = 1.0                                 # pin φ = 0 in one cell: φ is only defined up to a constant
b = mac_divergence(u, v, h).ravel()
print(f"sum of the divergence (it must be zero for a solution to exist): {b.sum() * h * h:.1e}")
b[0] = 0.0
phi = spsolve(A.tocsr(), b).reshape(n, n)
u[:, 1:-1] -= (phi[:, 1:] - phi[:, :-1]) / h  # subtract ∇φ on the interior faces only
v[1:-1, :] -= (phi[1:, :] - phi[:-1, :]) / h
print(f"largest |∇·u| after projection: {np.abs(mac_divergence(u, v, h)).max():.1e}")
´´´

Even a field of random numbers comes out divergence-free to round-off. The Poisson solve is the expensive part of every incompressible solver, so production codes use multigrid or preconditioned conjugate gradients; at the sizes in this course a sparse direct solve is fine, and for a fixed grid the matrix can be factorised once and reused every step.`,
    },
    { kind: "exercise", title: "Divergence on a staggered grid", exerciseId: "cfdpy-pp-macdiv" },
    { kind: "exercise", title: "The pressure matrix", exerciseId: "cfdpy-pp-laplacian" },
    {
      kind: "recall",
      title: "Explain it back",
      prompt: md`What role does pressure play in incompressible flow, how does a projection step use it, and why do solvers for flow in a box use a staggered grid?`,
      keyIdeas: ["Pressure has no evolution equation; it is whatever keeps ∇·u = 0", "Projection: advance without pressure to u*, solve ∇²p = (ρ/Δt)∇·u*, subtract (Δt/ρ)∇p, which leaves ∇·u = 0 and the vorticity untouched", "On a staggered grid the divergence of the pressure gradient is the compact Laplacian, so the projection is exact and checkerboard pressures can't hide; wall faces give ∂p/∂n = 0 and p is fixed up to a constant"],
      modelAnswer: md`In incompressible flow the pressure isn't a thermodynamic variable with its own equation: it is the field that keeps the velocity divergence-free. A projection step first advances the velocity with convection and diffusion only, giving u*, then solves the Poisson equation ∇²p = (ρ/Δt)∇·u* and subtracts (Δt/ρ)∇p, so the new velocity has zero divergence while its vorticity is unchanged, because the curl of a gradient vanishes. With walls, storing pressure at cell centres and the velocity components on the faces makes the discrete divergence of the discrete gradient exactly the compact five-point Laplacian, so the corrected field is divergence-free to round-off and a checkerboard pressure can't go unnoticed. The known normal velocity at walls gives the Neumann condition ∂p/∂n = 0 automatically, and the pressure is fixed up to a constant by pinning one cell.`,
    },
    { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["cfdpy-pp-project", "cfdpy-pp-correct"], pass: 1 },
  ],
};

// ---------------------------------------------------------------------------
// Lid-driven cavity flow
// ---------------------------------------------------------------------------

/**
 * u/U on the vertical centreline x = 0.5 at y = 0.1, 0.2, …, 0.9 for Re = 100, from this course's
 * staggered-grid solver run to t = 20 on 128 × 128 and 64 × 64 cells (interpolated linearly between
 * cell centres). The two differ by at most 0.0021, so for a second-order scheme the 128 × 128 values
 * are within about 0.001 of the grid-converged answer.
 */
const CAVITY_REF_128 = [-0.06341, -0.116, -0.16639, -0.20553, -0.20875, -0.15416, -0.0442, 0.11444, 0.40774];

const CAVITY_SOLVER = md`
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import factorized


def cavity(n, re=100.0, t_end=15.0, U=1.0):
    """Lid-driven cavity on n × n cells of the unit square. Returns u (n, n + 1), v (n + 1, n) and the last rate of change."""
    h, nu = 1.0 / n, U * 1.0 / re
    dt = min(0.2 * h * h / nu, 0.01)
    steps = round(t_end / dt)
    u = np.zeros((n, n + 1))                       # u on the vertical faces
    v = np.zeros((n + 1, n))                       # v on the horizontal faces
    d = np.full(n, -2.0)
    d[0] = d[-1] = -1.0
    D = sp.diags([np.ones(n - 1), d, np.ones(n - 1)], [-1, 0, 1])
    A = ((sp.kron(sp.identity(n), D) + sp.kron(D, sp.identity(n))) / h**2).tolil()
    A[0, :] = 0.0
    A[0, 0] = 1.0                                  # pin the pressure in one cell
    solve = factorized(A.tocsc())                  # factorise once, reuse every step
    for _ in range(steps):
        # 1. ghost values: u = 0 on the bottom, u = U on the lid, v = 0 on the side walls
        ug = np.vstack([-u[0], u, 2 * U - u[-1]])
        vg = np.column_stack([-v[:, 0], v, -v[:, -1]])
        # 2. momentum without pressure, on the interior faces (central differences)
        uc = u[:, 1:-1]
        lap_u = (ug[1:-1, 2:] + ug[1:-1, :-2] + ug[2:, 1:-1] + ug[:-2, 1:-1] - 4 * uc) / h**2
        v_at_u = 0.25 * (v[:-1, :-1] + v[:-1, 1:] + v[1:, :-1] + v[1:, 1:])
        conv_u = uc * (ug[1:-1, 2:] - ug[1:-1, :-2]) / (2 * h) + v_at_u * (ug[2:, 1:-1] - ug[:-2, 1:-1]) / (2 * h)
        vc = v[1:-1, :]
        lap_v = (vg[1:-1, 2:] + vg[1:-1, :-2] + vg[2:, 1:-1] + vg[:-2, 1:-1] - 4 * vc) / h**2
        u_at_v = 0.25 * (u[:-1, :-1] + u[:-1, 1:] + u[1:, :-1] + u[1:, 1:])
        conv_v = u_at_v * (vg[1:-1, 2:] - vg[1:-1, :-2]) / (2 * h) + vc * (vg[2:, 1:-1] - vg[:-2, 1:-1]) / (2 * h)
        us, vs = u.copy(), v.copy()
        us[:, 1:-1] = uc + dt * (nu * lap_u - conv_u)
        vs[1:-1, :] = vc + dt * (nu * lap_v - conv_v)
        # 3. projection: solve for φ = Δt·p/ρ and subtract its gradient
        b = ((us[:, 1:] - us[:, :-1] + vs[1:, :] - vs[:-1, :]) / h).ravel()
        b[0] = 0.0
        phi = solve(b).reshape(n, n)
        us[:, 1:-1] -= (phi[:, 1:] - phi[:, :-1]) / h
        vs[1:-1, :] -= (phi[1:, :] - phi[:-1, :]) / h
        change = max(np.abs(us - u).max(), np.abs(vs - v).max()) / dt
        u, v = us, vs
    return u, v, change
`;

/** Replace an exact piece of a template, failing loudly if it isn't there. */
function swap(code: string, from: string, to: string): string {
  if (!code.includes(from)) throw new Error(`cfd.ts: "${from}" not found`);
  return code.replace(from, to);
}

const STATIONS = md`


def centreline_u(n):
    """u on the vertical centreline x = 0.5, interpolated to y = 0.1, 0.2, …, 0.9."""
    u, v, change = cavity(n)
    y_cells = (np.arange(n) + 0.5) / n             # u on the centreline sits at the cell-centre heights
    return np.interp(np.arange(1, 10) / 10, y_cells, u[:, n // 2]).tolist()`;

const BOTTOM_DRIVEN = swap(
  swap(CAVITY_SOLVER, "# 1. ghost values: u = 0 on the bottom, u = U on the lid, v = 0 on the side walls", "# 1. ghost values: u = U on the moving bottom, u = 0 on the top, v = 0 on the side walls"),
  "ug = np.vstack([-u[0], u, 2 * U - u[-1]])",
  "ug = np.vstack([2 * U - u[0], u, -u[-1]])",
);

const CENTRELINE_PLOT_CHECK = md`


def check(y, u, y_ref, u_ref):
    """Used by the tests: what the plot contains. Leave it as it is."""
    ax = plot_profile(y, u, y_ref, u_ref)
    lines = ax.get_lines()
    return {
        "labels": [line.get_label() for line in lines],
        "axes": [ax.get_xlabel(), ax.get_ylabel()],
        "legend": ax.get_legend() is not None,
        "x": [[float(a) for a in line.get_xdata()] for line in lines],
        "y": [[float(a) for a in line.get_ydata()] for line in lines],
        "markers": [line.get_marker() for line in lines],
    }`;

const cavityExercises: CodeExercise[] = [
  {
    id: "cfdpy-cav-predict",
    conceptId: "cfdpy-cavity",
    type: "predict",
    title: "Ghost values",
    difficulty: 2,
    prompt: md`The top row of u values sits half a cell below the lid. A ghost row half a cell above it is chosen so that the two average to the lid speed U. Predict the output.`,
    code: md`
import numpy as np

u = np.array([[0.0, 0.1, 0.2, 0.0],
              [0.0, 0.4, 0.6, 0.0]])       # two rows of u faces, bottom row first
U = 1.0
ug = np.vstack([-u[0], u, 2 * U - u[-1]])
print(ug.shape)
print(ug[-1].tolist())
print(((ug[-1] + ug[-2]) / 2).tolist())
print(((ug[0] + ug[1]) / 2).tolist())`,
    output: md`
(4, 4)
[2.0, 1.6, 1.4, 2.0]
[1.0, 1.0, 1.0, 1.0]
[0.0, 0.0, 0.0, 0.0]`,
    hints: ["One ghost row below and one above: 2 + 2 rows of 4.", "The top ghost row is 2 − [0, 0.4, 0.6, 0]; averaged with the row beneath it, every entry is exactly 1.", "The bottom ghost row is the negative of the first row, so the average at the bottom wall is 0."],
  },
  {
    id: "cfdpy-cav-ghost",
    conceptId: "cfdpy-cavity",
    type: "function",
    title: "Pad with ghost cells",
    difficulty: 2,
    prompt: md`Write ´pad(u, v, U)´ for a cavity of n × n cells: u has shape (n, n + 1) and v shape (n + 1, n). Return [ug, vg] as lists, where ug adds a ghost row below u (the negative of its first row, for the still bottom wall) and one above (2U minus its last row, for the lid moving at U), and vg adds a ghost column left of v and one right of it (each the negative of the neighbouring column, for the still side walls).`,
    signature: { name: "pad", params: [{ name: "u", type: "any" }, { name: "v", type: "any" }, { name: "U", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def pad(u, v, U):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    pass` },
    tests: [
      { args: [[[0, 0.5, 0]], [[0], [0]], 1], expected: [[[0, -0.5, 0], [0, 0.5, 0], [2, 1.5, 2]], [[0, 0, 0], [0, 0, 0]]] },
      { args: [[[0, 0.1, 0], [0, 0.3, 0]], [[0, 0], [0.2, -0.2], [0, 0]], 2], expected: [[[0, -0.1, 0], [0, 0.1, 0], [0, 0.3, 0], [4, 3.7, 4]], [[0, 0, 0, 0], [-0.2, 0.2, -0.2, 0.2], [0, 0, 0, 0]]] },
      { args: [[[0, 1, 0], [0, 2, 0]], [[0, 0], [1, 3], [0, 0]], 0], expected: [[[0, -1, 0], [0, 1, 0], [0, 2, 0], [0, -2, 0]], [[0, 0, 0, 0], [-1, 1, 3, -3], [0, 0, 0, 0]]], hidden: true, note: "a still lid" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np


def pad(u, v, U):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    ug = np.vstack([-u[0], u, 2 * U - u[-1]])
    vg = np.column_stack([-v[:, 0], v, -v[:, -1]])
    return [ug.tolist(), vg.tolist()]` },
    hints: ["np.vstack([row_below, u, row_above]) stacks rows; u[0] is the first row and u[-1] the last.", "np.column_stack([col_left, v, col_right]) adds columns; v[:, 0] and v[:, -1] are the first and last columns.", "Convert both with .tolist() and return them in a list."],
  },
  {
    id: "cfdpy-cav-vorticity",
    conceptId: "cfdpy-cavity",
    type: "function",
    title: "Vorticity at the corners",
    difficulty: 3,
    prompt: md`On the staggered grid the vorticity ω = ∂v/∂x − ∂u/∂y falls naturally on the cell corners: at an interior corner, ∂v/∂x is the difference of the two v values to its right and left and ∂u/∂y the difference of the two u values above and below it, each divided by h. Write ´vorticity(u, v, h)´ for n × n cells (u shape (n, n + 1), v shape (n + 1, n)) that returns ω at the (n − 1) × (n − 1) interior corners, rows following y. No loops.`,
    signature: { name: "vorticity", params: [{ name: "u", type: "any" }, { name: "v", type: "any" }, { name: "h", type: "float" }], returns: "any" },
    starter: { python: md`
import numpy as np


def vorticity(u, v, h):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    pass` },
    tests: [
      { args: [[[0.25, 0.25, 0.25], [-0.25, -0.25, -0.25]], [[-0.25, 0.25], [-0.25, 0.25], [-0.25, 0.25]], 0.5], expected: [[2]], note: "solid-body rotation with angular velocity 1: ω = 2" },
      { args: [[[0, 0, 0, 0], [0, 1, 2, 0], [0, 0, 0, 0]], [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], 1 / 3], expected: [[-3, -6], [3, 6]] },
      { args: [[[0, 0, 0], [0, 0, 0]], [[0, 0], [1, 3], [0, 0]], 0.5], expected: [[4]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    forbid: [NO_LOOPS],
    solutions: { python: md`
import numpy as np


def vorticity(u, v, h):
    u = np.asarray(u, dtype=float)
    v = np.asarray(v, dtype=float)
    dvdx = (v[1:-1, 1:] - v[1:-1, :-1]) / h
    dudy = (u[1:, 1:-1] - u[:-1, 1:-1]) / h
    return dvdx - dudy` },
    hints: ["The interior corners are the interior rows of v (v[1:-1]) and the interior columns of u (u[:, 1:-1]).", "Across a corner in x: v[1:-1, 1:] - v[1:-1, :-1]. Across it in y: u[1:, 1:-1] - u[:-1, 1:-1]."],
    explanation: md`Vorticity is the natural quantity to look at in a cavity: the lid generates it in a thin layer and convection and diffusion carry it inwards. Its derivatives also feed vortex-identification criteria such as Q, which compares the rotation rate with the strain rate of the velocity-gradient tensor.`,
  },
  {
    id: "cfdpy-cav-stations",
    conceptId: "cfdpy-cavity",
    type: "function",
    title: "Centreline velocities",
    difficulty: 3,
    prompt: md`The starter contains the cavity solver from the lesson. Complete ´centreline_u(n)´: run the solver on n × n cells, take u on the vertical centreline x = 0.5 (face column n // 2, at the cell-centre heights y = (j + ½)/n), and return it interpolated linearly with ´np.interp´ to y = 0.1, 0.2, …, 0.9, as a list. The tests compare with the 128 × 128 reference to within 0.02.`,
    signature: { name: "centreline_u", params: [{ name: "n", type: "int" }], returns: "float[]" },
    starter: {
      python:
        CAVITY_SOLVER +
        md`


def centreline_u(n):
    """u on the vertical centreline x = 0.5, interpolated to y = 0.1, 0.2, …, 0.9."""
    u, v, change = cavity(n)
    pass`,
    },
    tests: [
      { args: [32], expected: CAVITY_REF_128, note: "32 × 32 cells" },
      { args: [40], expected: CAVITY_REF_128, hidden: true },
    ],
    compare: { mode: "float", tol: 0.02 },
    solutions: { python: CAVITY_SOLVER + STATIONS },
    hints: ["With n even, the face column n // 2 is exactly at x = 0.5: u[:, n // 2].", "The heights of those values are (np.arange(n) + 0.5) / n.", "np.interp(np.arange(1, 10) / 10, heights, values) interpolates; finish with .tolist()."],
    explanation: md`On 32 × 32 cells the largest difference from the reference is about 0.008, and on 40 × 40 about 0.005, shrinking roughly as h², as a second-order scheme should. The tolerance of 0.02 leaves room for that discretisation error and none for a real mistake: getting the lid's ghost value wrong costs 0.06.`,
  },
  {
    id: "cfdpy-cav-plot",
    conceptId: "cfdpy-cavity",
    type: "function",
    title: "Plot the profile the usual way",
    difficulty: 2,
    prompt: md`Centreline profiles in a cavity are drawn with u across and y up, so the curve looks like the flow. ´plot_profile(y, u, y_ref, u_ref)´ has them the wrong way round. Plot u against y with u on the horizontal axis, labelled "32 × 32", then the reference as circles only (´"o"´) labelled "reference"; label the x axis "u / U" and the y axis "y / L", and add a legend. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "y", type: "float[]" }, { name: "u", type: "float[]" }, { name: "y_ref", type: "float[]" }, { name: "u_ref", type: "float[]" }], returns: "any" },
    starter: {
      python:
        md`
import matplotlib.pyplot as plt


def plot_profile(y, u, y_ref, u_ref):
    fig, ax = plt.subplots()
    ax.plot(y, u, label="32 × 32")
    ax.plot(y_ref, u_ref, label="reference")
    ax.set_xlabel("y / L")
    ax.set_ylabel("u / U")
    return ax` + CENTRELINE_PLOT_CHECK,
    },
    tests: [
      {
        args: [[0.25, 0.5, 0.75], [-0.15, -0.2, 0.05], [0.1, 0.5, 0.9], [-0.06, -0.21, 0.41]],
        expected: { labels: ["32 × 32", "reference"], axes: ["u / U", "y / L"], legend: true, x: [[-0.15, -0.2, 0.05], [-0.06, -0.21, 0.41]], y: [[0.25, 0.5, 0.75], [0.1, 0.5, 0.9]], markers: ["None", "o"] },
      },
      {
        args: [[0, 1], [0, 1], [0.5], [-0.2]],
        expected: { labels: ["32 × 32", "reference"], axes: ["u / U", "y / L"], legend: true, x: [[0, 1], [-0.2]], y: [[0, 1], [0.5]], markers: ["None", "o"] },
        hidden: true,
      },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: {
      python:
        md`
import matplotlib.pyplot as plt


def plot_profile(y, u, y_ref, u_ref):
    fig, ax = plt.subplots()
    ax.plot(u, y, label="32 × 32")
    ax.plot(u_ref, y_ref, "o", label="reference")
    ax.set_xlabel("u / U")
    ax.set_ylabel("y / L")
    ax.legend()
    return ax` + CENTRELINE_PLOT_CHECK,
    },
    hints: ["ax.plot(a, b) puts a on the horizontal axis: pass u first, then y.", "The format string \"o\" draws circles with no joining line.", "Swap the two axis labels and finish with ax.legend()."],
  },
  {
    id: "cfdpy-cav-fix",
    conceptId: "cfdpy-cavity",
    type: "function",
    fix: true,
    title: "Fix: the lid is too slow",
    difficulty: 4,
    prompt: md`This version of the solver runs, stays divergence-free and reaches a steady state, but its centreline velocities are too small, by up to about 0.06, on every grid. One line is wrong. Find it and fix it so that ´centreline_u(n)´ matches the 128 × 128 reference to within 0.02.`,
    signature: { name: "centreline_u", params: [{ name: "n", type: "int" }], returns: "float[]" },
    starter: { python: swap(CAVITY_SOLVER, "ug = np.vstack([-u[0], u, 2 * U - u[-1]])", "ug = np.vstack([-u[0], u, np.full(n + 1, U)])") + STATIONS },
    tests: [
      { args: [32], expected: CAVITY_REF_128 },
      { args: [40], expected: CAVITY_REF_128, hidden: true },
    ],
    compare: { mode: "float", tol: 0.02 },
    solutions: { python: CAVITY_SOLVER + STATIONS },
    hints: ["Velocities too small everywhere means the flow is driven too weakly: look at how the lid speed enters.", "The ghost row above the top row of u is set to U, so the velocity on the lid itself, the average of the ghost and the top row, is (U + u_top)/2, not U.", "It should be 2 * U - u[-1]."],
    explanation: md`The wall lies half-way between the last row of u values and the ghost row, so it is their average, not the ghost value, that must equal the wall velocity. Setting the ghost to U puts the effective lid speed somewhere between u_top and U, and the whole flow is driven too gently. Boundary conditions are the most common source of a solver that is stable, converged and wrong, which is why comparing with a trusted reference matters.`,
  },
  {
    id: "cfdpy-cav-bottom",
    conceptId: "cfdpy-cavity",
    type: "function",
    kind: "transfer",
    title: "Drive it from the bottom",
    difficulty: 4,
    prompt: md`Change the solver in the starter so that the bottom wall slides to the right at U while the top wall is still, everything else as before, and complete ´centreline_u(n)´ as in "Centreline velocities". You can work out what the answer should be from symmetry: this flow is the lid-driven one turned upside down. The tests compare with that mirrored reference to within 0.02.`,
    signature: { name: "centreline_u", params: [{ name: "n", type: "int" }], returns: "float[]" },
    starter: {
      python:
        CAVITY_SOLVER +
        md`


def centreline_u(n):
    """u on the vertical centreline x = 0.5, interpolated to y = 0.1, 0.2, …, 0.9."""
    u, v, change = cavity(n)
    y_cells = (np.arange(n) + 0.5) / n
    return np.interp(np.arange(1, 10) / 10, y_cells, u[:, n // 2]).tolist()`,
    },
    tests: [
      { args: [32], expected: [...CAVITY_REF_128].reverse() },
      { args: [40], expected: [...CAVITY_REF_128].reverse(), hidden: true },
    ],
    compare: { mode: "float", tol: 0.02 },
    solutions: { python: BOTTOM_DRIVEN + STATIONS },
    hints: ["Only the ghost rows of u change: the wall velocity is the average of the ghost row and the row next to it.", "The bottom ghost row becomes 2 * U - u[0] and the top one -u[-1].", "Turning the flow upside down maps u at height y to u at height 1 − y, so the stations come out in reverse order."],
    explanation: md`Reflecting the cavity top to bottom swaps the moving wall and keeps its direction, so u(x, y) becomes u(x, 1 − y) and v changes sign. A solver that reproduces a symmetry of the problem exactly, as this one does to within its discretisation error, has passed a cheap but useful check that needs no reference data at all.`,
  },
];

const cavityLesson: CodeLesson = {
  conceptId: "cfdpy-cavity",
  language: "python",
  minutes: 60,
  objective: "Assemble a staggered-grid projection solver for the lid-driven cavity at Re = 100, set the moving-wall condition with ghost cells, march to a steady state, and judge the coarse-grid result against a fine-grid reference with a tolerance justified by grid convergence.",
  stages: [
    {
      kind: "read",
      title: "The problem and its boundaries",
      body: md`
A square box full of fluid, three walls still and the lid sliding along at speed $U$: the **lid-driven cavity** is the standard first test for an incompressible Navier–Stokes solver, because its geometry is trivial and its flow is not. At $\mathrm{Re} = UL/\nu = 100$ it settles to a steady primary vortex, slightly off centre towards the downstream top corner, with small counter-rotating eddies in the bottom corners.

On the staggered grid of the last lesson the normal velocities sit exactly on the walls and are simply zero. The **tangential** velocities do not: the top row of $u$ values lies half a cell below the lid. A row of **ghost cells** half a cell above the lid fixes that. Choose the ghost value so that the average across the wall equals the wall's velocity:

$$\tfrac12\left(u_{\text{ghost}} + u_{\text{top}}\right) = U \quad\Longrightarrow\quad u_{\text{ghost}} = 2U - u_{\text{top}},$$

and likewise $u_{\text{ghost}} = -u$ below the still bottom wall and $v_{\text{ghost}} = -v$ beyond the still side walls. With the ghosts in place the ordinary interior stencils work right up to the boundary.

´´´python
import numpy as np

n, U = 4, 1.0
rng = np.random.default_rng(0)
u = rng.uniform(-0.3, 0.3, size=(n, n + 1))
u[:, [0, -1]] = 0.0                             # no flow through the side walls
ug = np.vstack([-u[0], u, 2 * U - u[-1]])       # ghost rows below and above
print("velocity on the lid:   ", ((ug[-1] + ug[-2]) / 2)[1:-1])
print("velocity on the bottom:", ((ug[0] + ug[1]) / 2)[1:-1])
´´´`,
    },
    { kind: "predict", title: "Predict", exerciseId: "cfdpy-cav-predict" },
    { kind: "exercise", title: "Pad with ghost cells", exerciseId: "cfdpy-cav-ghost" },
    {
      kind: "read",
      title: "The whole solver",
      body: md`
Everything is now in place. Each time step pads the velocities with ghosts, advances both components without pressure using central differences for convection and diffusion, then projects. The time step respects both explicit limits from the convection–diffusion lesson, $\Delta t \le h^2/(4\nu)$ for 2-D diffusion and $\Delta t \le 2\nu/U^2$ for central convection, with a margin. The pressure matrix never changes, so it is factorised once with ´factorized´ and each step costs only a pair of triangular solves.

´´´python
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import factorized
import matplotlib.pyplot as plt


def cavity(n, re=100.0, t_end=15.0, U=1.0):
    """Lid-driven cavity on n × n cells of the unit square. Returns u (n, n + 1), v (n + 1, n) and the last rate of change."""
    h, nu = 1.0 / n, U * 1.0 / re
    dt = min(0.2 * h * h / nu, 0.01)
    steps = round(t_end / dt)
    u = np.zeros((n, n + 1))                       # u on the vertical faces
    v = np.zeros((n + 1, n))                       # v on the horizontal faces
    d = np.full(n, -2.0)
    d[0] = d[-1] = -1.0
    D = sp.diags([np.ones(n - 1), d, np.ones(n - 1)], [-1, 0, 1])
    A = ((sp.kron(sp.identity(n), D) + sp.kron(D, sp.identity(n))) / h**2).tolil()
    A[0, :] = 0.0
    A[0, 0] = 1.0                                  # pin the pressure in one cell
    solve = factorized(A.tocsc())                  # factorise once, reuse every step
    for _ in range(steps):
        # 1. ghost values: u = 0 on the bottom, u = U on the lid, v = 0 on the side walls
        ug = np.vstack([-u[0], u, 2 * U - u[-1]])
        vg = np.column_stack([-v[:, 0], v, -v[:, -1]])
        # 2. momentum without pressure, on the interior faces (central differences)
        uc = u[:, 1:-1]
        lap_u = (ug[1:-1, 2:] + ug[1:-1, :-2] + ug[2:, 1:-1] + ug[:-2, 1:-1] - 4 * uc) / h**2
        v_at_u = 0.25 * (v[:-1, :-1] + v[:-1, 1:] + v[1:, :-1] + v[1:, 1:])
        conv_u = uc * (ug[1:-1, 2:] - ug[1:-1, :-2]) / (2 * h) + v_at_u * (ug[2:, 1:-1] - ug[:-2, 1:-1]) / (2 * h)
        vc = v[1:-1, :]
        lap_v = (vg[1:-1, 2:] + vg[1:-1, :-2] + vg[2:, 1:-1] + vg[:-2, 1:-1] - 4 * vc) / h**2
        u_at_v = 0.25 * (u[:-1, :-1] + u[:-1, 1:] + u[1:, :-1] + u[1:, 1:])
        conv_v = u_at_v * (vg[1:-1, 2:] - vg[1:-1, :-2]) / (2 * h) + vc * (vg[2:, 1:-1] - vg[:-2, 1:-1]) / (2 * h)
        us, vs = u.copy(), v.copy()
        us[:, 1:-1] = uc + dt * (nu * lap_u - conv_u)
        vs[1:-1, :] = vc + dt * (nu * lap_v - conv_v)
        # 3. projection: solve for φ = Δt·p/ρ and subtract its gradient
        b = ((us[:, 1:] - us[:, :-1] + vs[1:, :] - vs[:-1, :]) / h).ravel()
        b[0] = 0.0
        phi = solve(b).reshape(n, n)
        us[:, 1:-1] -= (phi[:, 1:] - phi[:, :-1]) / h
        vs[1:-1, :] -= (phi[1:, :] - phi[:-1, :]) / h
        change = max(np.abs(us - u).max(), np.abs(vs - v).max()) / dt
        u, v = us, vs
    return u, v, change


n = 32
u, v, change = cavity(n)
div = (u[:, 1:] - u[:, :-1] + v[1:, :] - v[:-1, :]) * n
print(f"rate of change at t = 15: {change:.1e} (steady); largest |∇·u|: {np.abs(div).max():.0e}")

psi = np.vstack([np.zeros(n + 1), np.cumsum(u, axis=0) / n])   # stream function at the cell corners, ψ = 0 on the walls
j, i = np.unravel_index(psi.argmin(), psi.shape)
print(f"primary vortex: ψ = {psi.min():.4f} at the corner nearest (x, y) = ({i / n:.3f}, {j / n:.3f})")
xn = np.linspace(0, 1, n + 1)
fig, ax = plt.subplots(figsize=(5, 5))
ax.contour(xn, xn, psi, levels=np.linspace(psi.min(), 0, 12), colors="k", linewidths=0.8)
ax.set_aspect("equal")
ax.set_xlabel("x / L")
ax.set_ylabel("y / L")
ax.set_title("Streamlines, Re = 100, 32 × 32 cells")
´´´

Starting from rest, the flow is steady by $t = 15$ (in units of $L/U$): the velocities are changing by less than $10^{-4}$ per unit time. The divergence is zero to round-off in every cell, as the projection guarantees. The stream function, accumulated from $u$ up each column of corners, comes back to zero at the lid, which is mass conservation again, and its minimum marks the centre of the primary vortex.`,
    },
    { kind: "exercise", title: "Vorticity at the corners", exerciseId: "cfdpy-cav-vorticity" },
    {
      kind: "read",
      title: "Is it right?",
      body: md`
A picture of a plausible vortex is not a validation. Compare a number that others can reproduce: the velocity profiles along the two centrelines. Published benchmarks exist (Ghia, Ghia and Shin's 1982 tables are the classic one), but here the reference is computed with this same solver on much finer grids, 64 × 64 and 128 × 128 cells, which take a few seconds and about a minute respectively, too long for the browser, so their values are pasted in:

´´´python
import numpy as np

y = np.arange(1, 10) / 10
ref_128 = np.array([-0.06341, -0.11600, -0.16639, -0.20553, -0.20875, -0.15416, -0.04420, 0.11444, 0.40774])
ref_64 = np.array([-0.06299, -0.11517, -0.16512, -0.20406, -0.20753, -0.15392, -0.04475, 0.11330, 0.40566])
u_32 = np.array([-0.0611, -0.1116, -0.1599, -0.1978, -0.2025, -0.1525, -0.0473, 0.1079, 0.3997])   # from the run above

d_32, d_64 = np.abs(u_32 - ref_128).max(), np.abs(ref_64 - ref_128).max()
print(f"32 × 32 against 128 × 128: largest difference {d_32:.4f}")
print(f"64 × 64 against 128 × 128: largest difference {d_64:.4f}")
print(f"estimated error of the 128 × 128 reference (second order): {d_64 / 3:.4f}")

# Richardson extrapolation of the minimum u on the centreline (parabola through the three lowest points of each grid)
u_min_64, u_min_128 = -0.212301, -0.213611
print(f"minimum u: 64 × 64 {u_min_64}, 128 × 128 {u_min_128}, extrapolated {u_min_128 + (u_min_128 - u_min_64) / 3:.4f}")
´´´

The reasoning behind the tolerance used in the exercises is the grid-convergence argument of the earlier lesson. Halving $h$ from 64 to 128 changed the profile by at most 0.0021, so for a second-order scheme the 128 × 128 values are within about 0.0007 of the grid-converged answer: an accurate reference. The 32 × 32 solution differs from it by 0.008, which is the coarse grid's own discretisation error. A tolerance of 0.02 is about 2.5 times that error and nearly 30 times the reference's uncertainty, so a correct coarse solver passes, while a wrong boundary condition (0.06 off) fails.

Two caveats keep this honest. Agreement with a reference computed by the same method checks convergence and the code's consistency, not modelling errors common to both; that is what independent benchmarks are for. And Re = 100 is gentle: at Re = 1000 and above the corner eddies grow, the boundary layers thin, and a 32 × 32 grid with central differences is no longer enough.`,
    },
    { kind: "exercise", title: "Centreline velocities", exerciseId: "cfdpy-cav-stations" },
    { kind: "exercise", title: "Plot the profile the usual way", exerciseId: "cfdpy-cav-plot" },
    {
      kind: "recall",
      title: "Explain it back",
      prompt: md`Walk through one time step of the cavity solver, say how the moving lid enters it, and explain how you would convince someone that its result at Re = 100 is right.`,
      keyIdeas: ["Ghost rows and columns set the tangential wall velocities: u_ghost = 2U − u_top makes the average on the lid equal U; normal velocities on the walls are zero", "Each step: explicit momentum without pressure (central differences, Δt within the diffusion and convection limits), then a Neumann pressure Poisson solve (factorised once) and a gradient correction", "March to a steady state and check the divergence; compare centreline velocities with a finer-grid or published reference, with a tolerance set by the observed grid convergence"],
      modelAnswer: md`Each step pads the face velocities with ghost cells, so that the average across each wall is the wall's velocity: zero on the still walls and U on the lid, which needs u_ghost = 2U − u_top. It then advances u and v with the convection and diffusion terms only, using central differences and a time step inside both the diffusion and central-convection limits, computes the divergence of that provisional field in every cell, solves the Neumann pressure Poisson equation with the matrix factorised once, and subtracts the pressure gradient from the interior faces, leaving a divergence-free field. Marching from rest until the rate of change is negligible gives the steady flow. To argue it is right: confirm the divergence is zero to round-off, run finer grids and check that the differences shrink at second order, and compare the centreline velocity profiles with a fine-grid or published reference using a tolerance justified by that grid convergence.`,
    },
    { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["cfdpy-cav-fix", "cfdpy-cav-bottom"], pass: 1 },
  ],
};

export const exercises: CodeExercise[] = [...convectionExercises, ...convectionDiffusionExercises, ...burgersExercises, ...gridConvergenceExercises, ...pressureExercises, ...cavityExercises];

export const lessons: CodeLesson[] = [convectionLesson, convectionDiffusionLesson, burgersLesson, gridConvergenceLesson, pressureLesson, cavityLesson];
