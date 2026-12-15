import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "ls-solve2",
    conceptId: "linear-systems",
    kind: "standard",
    difficulty: 2,
    context: "a 2×2 system",
    generate(rng) {
      const x = rng.int(-3, 4);
      const y = rng.pick([-2, -1, 1, 2, 3, 5]);
      const a = rng.int(1, 4);
      const b = rng.pick([-2, -1, 1, 2, 3]);
      const c = rng.pick([-1, 1, 2, 3]);
      let d = rng.int(1, 5);
      if (a * d - b * c === 0) d += 1;
      const e = a * x + b * y;
      const f = c * x + d * y;
      const ask = rng.pick(["x", "y"] as const);
      const ans = ask === "x" ? x : y;
      const t = (k: number, v: string, first: boolean) => (k === 0 ? "" : `${first ? (k < 0 ? "-" : "") : k < 0 ? " - " : " + "}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`);
      return {
        prompt: md`Solve the system and give $${ask}$:
$$\begin{aligned} ${t(a, "x", true)}${t(b, "y", false)} &= ${e} \\ ${t(c, "x", true)}${t(d, "y", false)} &= ${f} \end{aligned}$$`,
        answerLabel: `${ask} =`,
        answer: { type: "numeric", value: ans, absTol: 1e-6 },
        hints: ["Eliminate one variable: multiply the equations so one coefficient matches, then subtract.", md`Or use Cramer's rule: $\det = ${a}\cdot${d} - (${b})(${c}) = ${a * d - b * c}$.`],
        solution: [md`$x = \dfrac{${e}\cdot${d} - (${b})(${f})}{${a * d - b * c}} = ${x}$, $\;y = \dfrac{${a}\cdot${f} - (${c})(${e})}{${a * d - b * c}} = ${y}$.`, md`Check: $${a}(${x}) + ${b}(${y}) = ${e}$ ✓.`],
        misconceptions: [{ value: ask === "x" ? y : x, errorType: "conceptual" as const, message: `That's the value of ${ask === "x" ? "y" : "x"}.` }].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "ls-singular",
    conceptId: "linear-systems",
    kind: "standard",
    difficulty: 2,
    context: "when there is no unique solution",
    generate(rng) {
      const a = rng.pick([2, 3, 4]);
      const c = rng.pick([1, 2, 3]);
      const d = rng.pick([2, 4, 6, 9]);
      const k = (a * d) / c;
      return {
        prompt: md`For what value of $k$ does the system $${a}x + ky = 1,\; ${c}x + ${d}y = 5$ fail to have a unique solution?`,
        answerLabel: "k =",
        answer: { type: "numeric", value: k, relTol: 0.0005 },
        hints: [md`No unique solution $\iff \det\begin{pmatrix}${a} & k\\ ${c} & ${d}\end{pmatrix} = 0$.`],
        solution: [md`$${a}\cdot${d} - k\cdot${c} = 0 \Rightarrow k = ${fmt(k, 4)}$.`, "Then the two lines are parallel: no solution here, since the right-hand sides don't match up."],
        misconceptions: [{ value: -k, errorType: "sign", message: "det = ad − kc = 0 gives k = ad/c, positive here." }],
      };
    },
  },
  {
    id: "ls-backsub",
    conceptId: "linear-systems",
    kind: "standard",
    difficulty: 2,
    context: "back substitution",
    generate(rng) {
      const z = rng.int(1, 4);
      const y = rng.int(-2, 4);
      const x = rng.int(-3, 4);
      const p = rng.pick([1, 2, 3]);
      const q = rng.pick([-1, 1, 2]);
      const r = rng.pick([1, 2, -2]);
      const b1 = x + p * y + q * z;
      const b2 = y + r * z;
      return {
        prompt: md`After elimination a system is upper triangular. Solve for $x$:
$$\begin{aligned} x + ${p}y + ${q}z &= ${b1} \\ y + ${r}z &= ${b2} \\ z &= ${z}\end{aligned}$$`,
        answerLabel: "x =",
        answer: { type: "numeric", value: x, absTol: 1e-9 },
        hints: ["Work from the bottom up: z first, then y, then x."],
        solution: [md`$z = ${z}$; $y = ${b2} - ${r}(${z}) = ${y}$; $x = ${b1} - ${p}(${y}) - ${q}(${z}) = ${x}$.`],
        misconceptions: [{ value: b1 - p * b2 - q * z, errorType: "strategy" as const, message: "Solve for y first (y = b₂ − r·z) before substituting it into the first equation." }].filter((m) => m.value !== x),
      };
    },
  },
  {
    id: "ls-concept",
    conceptId: "linear-systems",
    kind: "conceptual",
    difficulty: 2,
    context: "solution counts and cost",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A system of 2 linear equations in 2 unknowns can have:",
          options: ["Exactly 0, 1 or infinitely many solutions", "Exactly 2 solutions", "Any finite number of solutions", "Always exactly 1 solution"],
          fb: ["Right: two lines cross once, are parallel, or coincide.", "Two distinct straight lines can't meet twice.", "Lines meet in 0, 1 or infinitely many points.", "Parallel or identical lines break uniqueness."],
        },
        {
          prompt: "Gaussian elimination on a dense n × n system takes about how many operations?",
          options: ["~n³", "~n", "~n²", "~2ⁿ"],
          fb: ["Right: about (2/3)n³: doubling n makes it 8× slower, which is why CFD solvers exploit sparsity and iterate.", "Even reading the matrix takes n² steps.", "Elimination does a row operation on each of ~n² entries for each of n pivots.", "It's polynomial, not exponential."],
        },
        {
          prompt: "Why do CFD codes usually solve Ax = b iteratively rather than by direct elimination?",
          options: ["A is huge but sparse, and elimination fills in the zeros", "Elimination gives wrong answers", "Iterative methods are exact", "A has no inverse"],
          fb: ["Right: each cell couples only to its neighbours, so A is mostly zeros. Iterative methods keep it that way and use far less memory.", "Elimination is exact up to rounding; it's the cost that hurts.", "Iterative methods converge to the answer; they stop at a tolerance.", "A well-posed discretisation is invertible."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Picture each equation as a line (2D) or plane (3D)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ls-cables",
    conceptId: "linear-systems",
    kind: "transfer",
    difficulty: 3,
    context: "tensions in two cables",
    alsoExercises: ["newtons-laws", "trigonometry"],
    generate(rng) {
      const W = rng.pick([200, 500, 800, 1200]);
      const al = rng.pick([30, 40, 45]);
      const be = rng.pick([50, 60, 70]);
      const a = (al * Math.PI) / 180;
      const b = (be * Math.PI) / 180;
      const T1 = (W * Math.cos(b)) / Math.sin(a + b);
      const T2 = (W * Math.cos(a)) / Math.sin(a + b);
      return {
        prompt: md`A ${W} N sign hangs from two cables. Cable 1 pulls up and to the left at ${al}° above horizontal; cable 2 pulls up and to the right at ${be}° above horizontal. Set up the two equilibrium equations and find the tension in cable 1.`,
        answerLabel: "T₁ =",
        answer: { type: "numeric", value: T1, unit: "N", relTol: 0.005 },
        hints: [md`Horizontal: $T_1\cos${al}° = T_2\cos${be}°$. Vertical: $T_1\sin${al}° + T_2\sin${be}° = ${W}$.`, "Write it as a 2×2 system in T₁ and T₂ and eliminate T₂."],
        solution: [md`From the first equation $T_2 = T_1\cos${al}°/\cos${be}°$.`, md`Substituting: $T_1 = \dfrac{${W}\cos${be}°}{\sin(${al}° + ${be}°)} = ${fmt(T1, 4)}$ N (and $T_2 = ${fmt(T2, 4)}$ N).`],
        misconceptions: [{ value: W / (2 * Math.sin(a)), errorType: "assumption" as const, message: "The cables don't share the load equally: solve both equilibrium equations together." }].filter((m) => Math.abs(m.value - T1) > 0.01 * T1),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "linear-systems",
  minutes: 40,
  objective: "Solve Ax = b by elimination, recognise when a system has no unique solution, and understand why large systems are solved iteratively.",
  stages: [
    {
      kind: "motivation",
      title: "The inner loop of engineering software",
      body: md`Every finite-element stress analysis, every circuit simulator and every implicit CFD solver spends most of its time doing one thing: solving a system of linear equations $A\mathbf x = \mathbf b$, sometimes with millions of unknowns, over and over.

You've solved two equations in two unknowns before. This lesson connects that to the [[matrices|matrix]] picture, shows the general algorithm (elimination), and explains what can go wrong: no solution, infinitely many, or a problem so large that elimination is impractical.`,
    },
    {
      kind: "intuition",
      title: "Lines, planes, and undoing a map",
      body: md`**Row picture.** Each equation in two unknowns is a line. Solving the system means finding where the lines cross: once (unique solution), never (parallel lines), or everywhere (the same line). In 3D each equation is a plane.

**Column picture.** $A\mathbf x = \mathbf b$ asks: what combination of $A$'s columns makes $\mathbf b$? Equivalently: which input does the transformation $A$ send to $\mathbf b$? If $A$ squashes the plane flat ($\det A = 0$), some outputs are unreachable and others come from many inputs. That's exactly when the lines are parallel.

**Elimination** subtracts multiples of one equation from others to knock out variables, leaving a triangular system you solve from the bottom up.`,
      question: {
        type: "choice",
        prompt: md`The lines $x + 2y = 3$ and $2x + 4y = 7$:`,
        options: ["Are parallel: no solution", "Cross at one point", "Are the same line", "Are perpendicular"],
        explanation: "The second left-hand side is twice the first, but 7 ≠ 2 × 3: same slope, different intercepts. det = 1·4 − 2·2 = 0.",
      },
    },
    {
      kind: "formal",
      title: "Elimination and solvability",
      body: md`For a square system $A\mathbf x = \mathbf b$:
- If $\det A\ne0$, there is exactly one solution, $\mathbf x = A^{-1}\mathbf b$.
- If $\det A = 0$, there are no solutions or infinitely many, depending on $\mathbf b$.

**Gaussian elimination.** Use row operations (swap rows, scale a row, add a multiple of one row to another) on the augmented matrix $[A\,|\,\mathbf b]$ to reach upper-triangular form, then **back-substitute**. Cost: about $\tfrac23n^3$ operations. Swapping in the largest available pivot (partial pivoting) keeps rounding errors under control.

**Cramer's rule** (2×2): $x = \dfrac{\det A_x}{\det A}$, $y = \dfrac{\det A_y}{\det A}$, where $A_x$ replaces the first column by $\mathbf b$. Neat by hand, hopeless for large $n$.

**Large sparse systems.** Discretised PDEs give matrices with a handful of nonzeros per row. Iterative methods (Jacobi, Gauss–Seidel, conjugate gradients, multigrid) start from a guess and improve it, using only matrix–vector products.`,
    },
    {
      kind: "visualize",
      title: "Crossing lines",
      simId: "matrix",
      params: { mode: 2, a: 1, b: 1, c: 1, d: -1, e: 3, f: 1 },
      intro: md`Each row of $A\mathbf x = \mathbf b$ is drawn as a line. Their crossing point is the solution.`,
      prediction: {
        type: "choice",
        prompt: "Change d until the second row is a multiple of the first (d = 1, so both rows read x + y). What happens?",
        options: ["The lines become parallel and the solution disappears", "The solution moves to infinity smoothly but always exists", "The lines become perpendicular", "Nothing changes"],
        explanation: "With rows (1, 1) and (1, 1) the determinant is 0. Unless b₁ = b₂ the lines are parallel and never meet.",
      },
      explore: md`Watch the solution as $d$ approaches 1: it races off to infinity. Nearly-parallel lines mean a nearly-singular, *ill-conditioned* system, where tiny changes in $\mathbf b$ move the answer a lot. Now set $b_2 = b_1$ with $d = 1$: the lines coincide, giving infinitely many solutions.`,
    },
    {
      kind: "worked",
      title: "Worked example: elimination on a 3×3",
      problem: md`Solve $x + y + z = 6$, $2x + 3y + z = 11$, $x - y + 2z = 5$.`,
      steps: [
        { label: "Eliminate x", body: md`$R_2 - 2R_1$: $y - z = -1$. $\;R_3 - R_1$: $-2y + z = -1$.` },
        { label: "Eliminate y", body: md`$R_3 + 2R_2$: $-z = -3$, so $z = 3$.` },
        { label: "Back-substitute", body: md`$y = -1 + z = 2$; $x = 6 - y - z = 1$. Check in equation 3: $1 - 2 + 6 = 5$ ✓.` },
      ],
      takeaway: "Elimination reduces the system to a triangle; back-substitution finishes it from the bottom up. Always check in an original equation.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ls-solve2" },
    { kind: "independent", title: "On your own", templateIds: ["ls-backsub", "ls-singular", "ls-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How does Gaussian elimination work, when does Ax = b fail to have a unique solution, and why are big systems solved iteratively?",
      keyIdeas: ["Row operations to upper-triangular form, then back-substitute", "Unique solution iff det A ≠ 0", "det = 0: parallel (none) or coincident (infinitely many)", "Elimination costs ~n³", "Sparse systems from PDEs: iterative methods"],
      modelAnswer: md`Gaussian elimination uses row operations to turn $[A\,|\,\mathbf b]$ into an upper-triangular system, then solves it by back-substitution. There's a unique solution exactly when $\det A\ne0$; when $\det A = 0$ the equations are dependent, giving no solution (parallel) or infinitely many (coincident). Elimination costs about $n^3$ operations and fills in zeros, so the huge sparse systems from discretised PDEs are solved iteratively instead.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[eigenvalues]] decide whether iterative solvers converge and how fast.
- Implicit time stepping for the [[diffusion-equation]] solves a tridiagonal system each step.
- [[pressure-velocity-coupling]] in incompressible CFD requires solving a pressure equation (a large sparse linear system) every time step.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ls-solve2", "ls-singular", "ls-cables"], count: 3, pass: 2 / 3 },
  ],
};
