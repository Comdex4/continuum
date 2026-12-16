import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "pn-linspace",
    conceptId: "python-numerics",
    kind: "standard",
    difficulty: 1,
    context: "grid spacing from np.linspace",
    generate(rng) {
      const L = rng.pick([1, 2, 5, 10]);
      const n = rng.pick([11, 21, 51, 101]);
      const ans = L / (n - 1);
      return {
        prompt: md`A grid is created with \`x = np.linspace(0, ${L}, ${n})\`. What is the spacing \`x[1] - x[0]\`?`,
        answerLabel: "Δx =",
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`\`linspace(a, b, n)\` returns $n$ points *including both ends*, so there are $n - 1$ gaps.`],
        solution: [md`$\Delta x = ${L}/(${n} - 1) = ${fmt(ans, 4)}$.`, "Off-by-one errors in grid set-up are among the most common bugs in numerical codes."],
        misconceptions: [{ value: L / n, errorType: "conceptual" as const, message: "n points make n − 1 intervals: divide by n − 1." }],
      };
    },
  },
  {
    id: "pn-memory",
    conceptId: "python-numerics",
    kind: "standard",
    difficulty: 2,
    context: "memory of a float64 array",
    generate(rng) {
      const n = rng.pick([1000, 2000, 5000, 10000]);
      const ans = (8 * n * n) / 1e6;
      return {
        prompt: md`\`A = np.zeros((${n}, ${n}))\` creates a dense matrix of float64 values. How much memory does it occupy, in megabytes (1 MB = 10⁶ bytes)?`,
        answerLabel: "Memory (MB) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: ["A float64 takes 64 bits = 8 bytes."],
        solution: [md`$${fmt(n * n, 3)}$ entries × 8 bytes $= ${fmt(ans, 4)}$ MB.`, "Memory grows as n²: this is why CFD codes store only the non-zero entries of their sparse matrices."],
        misconceptions: [
          { value: (64 * n * n) / 1e6, errorType: "unit" as const, message: "64 is the number of BITS; a float64 is 8 bytes." },
          { value: (4 * n * n) / 1e6, errorType: "conceptual" as const, message: "4 bytes is float32; NumPy defaults to float64." },
        ],
      };
    },
  },
  {
    id: "pn-cancellation",
    conceptId: "python-numerics",
    kind: "estimation",
    difficulty: 3,
    context: "catastrophic cancellation",
    generate(rng) {
      const e = rng.pick([6, 8, 10, 12]);
      const ans = Math.log10(2.2e-16 / 10 ** -e);
      return {
        prompt: md`In float64 ($\varepsilon\approx2.2\times10^{-16}$), you compute \`d = (1.0 + 1e-${e}) - 1.0\`. Each stored number can be off by a relative error of about $\varepsilon$. Estimate the relative error in \`d\`, as a power of ten: give $\log_{10}$ of it.`,
        answerLabel: "log₁₀(relative error) ≈",
        answer: { type: "numeric", value: ans, absTol: 0.6 },
        hints: [md`The absolute error is about $\varepsilon\times1$; divide it by the size of the result, $10^{-${e}}$.`],
        solution: [md`Relative error $\approx\varepsilon/10^{-${e}} = 2.2\times10^{${-16 + e}}$, so $\log_{10}\approx${fmt(ans, 2)}$.`, `Subtracting nearly equal numbers keeps the absolute error but shrinks the result, so about ${e} of the 16 significant digits are lost.`],
        misconceptions: [{ value: -16, errorType: "conceptual" as const, message: "The absolute error stays at ~ε, but the result is tiny, so the RELATIVE error is much larger than ε." }],
      };
    },
  },
  {
    id: "pn-concept",
    conceptId: "python-numerics",
    kind: "conceptual",
    difficulty: 2,
    context: "NumPy behaviour",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why is `y = 2*x + 1` on a NumPy array much faster than a Python `for` loop over the elements?",
          options: ["The loop runs in compiled C over a contiguous block of memory, avoiding per-element interpreter overhead", "NumPy uses lower precision", "Python loops are always parallel", "NumPy skips some elements"],
          fb: ["Right: vectorised operations are often 10–100× faster than an interpreted loop.", "NumPy defaults to float64, the same precision as Python floats.", "Plain Python loops run one step at a time.", "Every element is computed."],
        },
        {
          prompt: "`0.1 + 0.2 == 0.3` evaluates to False in Python. What's the right way to compare floats?",
          options: ["Check that the difference is within a tolerance, e.g. `np.isclose(a, b)`", "Convert both to strings", "Use `is` instead of `==`", "Round both to integers"],
          fb: ["Right: 0.1, 0.2 and 0.3 have no exact binary representation, so compare with a relative and absolute tolerance.", "String formatting hides the problem, it doesn't solve it.", "`is` checks object identity, not value.", "That throws away all the information."],
        },
        {
          prompt: "After `b = a[2:5]` on a NumPy array, you set `b[0] = 99`. What happens to `a`?",
          options: ["`a[2]` becomes 99, because slices are views onto the same memory", "Nothing: b is a copy", "An error is raised", "All of a becomes 99"],
          fb: ["Right: basic slicing returns a view. Use `.copy()` when you need an independent array.", "Python list slices copy; NumPy slices don't.", "It's allowed.", "Only the shared element changes."],
        },
        {
          prompt: "A float64 carries about how many significant decimal digits?",
          options: ["About 15–16", "About 7", "About 32", "Unlimited"],
          fb: ["Right: ε = 2⁻⁵² ≈ 2.2×10⁻¹⁶.", "That's float32.", "That's beyond double precision.", "Floats have fixed precision; Python's int is the type with unlimited size."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about how NumPy stores arrays: contiguous memory of fixed-precision numbers."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "pn-trapz",
    conceptId: "python-numerics",
    kind: "transfer",
    difficulty: 3,
    context: "vectorised trapezoidal rule",
    alsoExercises: ["definite-integral"],
    generate(rng) {
      const n = rng.pick([3, 5, 11, 21]);
      const h = 1 / (n - 1);
      const ans = 1 / 3 + (h * h) / 6;
      return {
        prompt: md`This code integrates $x^2$ on $[0, 1]$:
\`\`\`python
x = np.linspace(0, 1, ${n})
y = x**2
I = np.sum((y[1:] + y[:-1]) / 2 * np.diff(x))
\`\`\`
What value does it print? (The trapezoidal rule on $x^2$ with spacing $h$ gives exactly $1/3 + h^2/6$.)`,
        answerLabel: "I =",
        answer: { type: "numeric", value: ans, relTol: 1e-4 },
        hints: [md`$h = 1/(${n} - 1)$.`],
        solution: [md`$h = ${fmt(h, 4)}$, $I = 1/3 + h^2/6 = ${fmt(ans, 6)}$.`, "The slices y[1:] and y[:-1] pair each point with its neighbour without a loop: the standard NumPy idiom for differences and averages between grid points."],
        misconceptions: [{ value: 1 / 3, errorType: "conceptual" as const, message: "That's the exact integral; the trapezoidal rule overestimates a convex function." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "python-numerics",
  minutes: 45,
  objective: "Use NumPy arrays, slicing and vectorised arithmetic to write numerical code, and understand what floating-point numbers can and can't represent.",
  stages: [
    {
      kind: "motivation",
      title: "From formulas to numbers",
      body: md`Every numerical method in this course (finite differences, Runge–Kutta, finite volumes) is ultimately arithmetic on long lists of numbers. Python with **NumPy** is the most common way scientists and engineers write that arithmetic: readable like the math, and fast because the heavy lifting runs in compiled code. Two habits make the difference between code that works and code that quietly lies: thinking in whole arrays, and respecting floating-point limits.`,
    },
    {
      kind: "intuition",
      title: "Arrays are grids; slices are neighbours",
      body: md`A NumPy array is a block of numbers of one type (usually float64) laid out in memory. Arithmetic applies to every element at once:
\`\`\`python
import numpy as np
x = np.linspace(0, 1, 101)   # 101 grid points, spacing 0.01
u = np.sin(2*np.pi*x)        # a function sampled on the grid
\`\`\`
Shifted slices give each point's neighbours with no loop: \`u[2:]\` is "the point to the right" and \`u[:-2]\` "the point to the left" of every interior point \`u[1:-1]\`. So a centred difference is one line:
\`\`\`python
dudx = (u[2:] - u[:-2]) / (2*(x[1] - x[0]))
\`\`\`
Each float64 is stored with 53 binary digits: about 16 decimal digits. That's plenty, *unless* you subtract two nearly equal numbers and most of those digits cancel.`,
      question: {
        type: "choice",
        prompt: "If u has 101 elements, how many elements does u[2:] - u[:-2] have?",
        options: ["99", "101", "100", "2"],
        explanation: "Each slice drops two elements, leaving the 99 interior points.",
      },
    },
    {
      kind: "formal",
      title: "The essentials",
      body: md`| Task | NumPy |
|---|---|
| Grid of $n$ points on $[a,b]$ | \`np.linspace(a, b, n)\`, spacing $(b-a)/(n-1)$ |
| Elementwise maths | \`np.sin(x)\`, \`x**2\`, \`a*x + b\` |
| Neighbour differences | \`np.diff(u)\` or \`u[1:] - u[:-1]\` |
| Matrix–vector product | \`A @ x\` |
| Solve $A\mathbf x = \mathbf b$ | \`np.linalg.solve(A, b)\` |
| Compare floats | \`np.isclose(a, b)\`, \`np.allclose\` |

**Broadcasting.** Arrays of different shapes combine when trailing dimensions match or are 1: a \`(3, 4)\` array plus a \`(4,)\` array adds the vector to each row.

**Views vs copies.** Basic slices are *views*: writing into them changes the original. Use \`.copy()\` when updating a solution in place (e.g. \`u_new = u.copy()\`).

**Floating point.** A float64 is $\pm m\times2^e$ with a 53-bit mantissa. The **machine epsilon** $\varepsilon = 2^{-52}\approx2.2\times10^{-16}$ bounds the relative rounding error of each operation. Consequences:
- $0.1 + 0.2 \ne 0.3$ exactly: compare with tolerances.
- Subtracting nearly equal numbers (**cancellation**) amplifies relative error by $|a|/|a - b|$.
- Very large and very small values overflow to \`inf\` or underflow to 0.`,
    },
    {
      kind: "visualize",
      title: "Precision limits in action",
      simId: "finite-difference",
      params: { fn: 0, x0: 1, logh: -4, scheme: 0, prec: 1 },
      intro: md`This instrument computes a derivative as $(f(x+h) - f(x))/h$ in single precision (float32, about 7 digits). The lower plot shows the error for every $h$; each point really was computed.`,
      prediction: {
        type: "choice",
        prompt: "Switch the arithmetic to float64 (NumPy's default). What happens to the best achievable error?",
        options: ["It improves by many orders of magnitude, from about 10⁻⁴ to about 10⁻⁸", "Nothing changes", "It gets worse", "It becomes exactly zero"],
        explanation: "With ε about 10⁹ times smaller, round-off only takes over at a much smaller h. The truncation line is the same; the round-off line drops.",
      },
      explore: md`Drag $h$ below $10^{-8}$ in float64 and watch the estimate degrade: the two function values agree in almost every digit, so their difference is mostly rounding noise.`,
    },
    {
      kind: "worked",
      title: "Worked example: a vectorised heat-equation step",
      problem: md`Write one explicit time step of $u_t = D u_{xx}$ on a grid \`u\` with spacing \`dx\`, step \`dt\`, and fixed end values.`,
      steps: [
        { label: "The update formula", body: md`$u_i^{n+1} = u_i^n + \dfrac{D\Delta t}{\Delta x^2}\left(u_{i+1}^n - 2u_i^n + u_{i-1}^n\right)$ for interior points.` },
        { label: "Vectorise with slices", body: md`\`\`\`python
s = D*dt/dx**2
u_new = u.copy()
u_new[1:-1] = u[1:-1] + s*(u[2:] - 2*u[1:-1] + u[:-2])
\`\`\`` },
        { label: "Why the copy matters", body: md`Writing straight into \`u\` would be fine here (the right-hand side is evaluated first), but in a loop-based version updating in place would mix new and old values. \`u.copy()\` keeps the ends fixed too.` },
        { label: "Check", body: md`For $N = 10^6$ points this line runs in milliseconds; the equivalent Python loop takes about a second.` },
      ],
      takeaway: "Write the stencil once with shifted slices instead of looping over indices.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "pn-linspace" },
    { kind: "independent", title: "On your own", templateIds: ["pn-memory", "pn-cancellation", "pn-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How do you write a finite-difference stencil in NumPy without loops, and what are the main pitfalls of floating-point arithmetic?",
      keyIdeas: ["Arrays hold one dtype, usually float64", "Shifted slices (u[2:], u[:-2]) give neighbours", "Slices are views; copy when needed", "Machine epsilon ≈ 2.2×10⁻¹⁶", "Cancellation and tolerance-based comparison"],
      modelAnswer: md`NumPy arrays store numbers of one type contiguously, and arithmetic acts on all elements at once in compiled code. A stencil uses shifted slices: \`u[2:] - u[:-2]\` gives the difference between each interior point's neighbours. Slices are views, so copy arrays you update. Float64 has a relative precision of about $2.2\times10^{-16}$: compare floats with tolerances, and beware subtracting nearly equal numbers, which loses significant digits.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[finite-differences|Finite differences]] are slices of arrays divided by the spacing.
- [[numerical-odes|Time-stepping methods]] are loops over time steps whose inner work is vectorised.
- [[linear-systems|Linear systems]] from discretised PDEs are solved with \`np.linalg.solve\` or sparse solvers.
- To write and run this code yourself, the [[sci-numpy-arrays|Scientific Python]] course in the coding workspace runs NumPy, Matplotlib and SciPy in your browser and builds up to finite-difference heat and Laplace solvers.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["pn-linspace", "pn-memory", "pn-trapz"], count: 3, pass: 2 / 3 },
  ],
};
