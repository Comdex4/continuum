import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const mat = (m: number[][]) => md`\begin{pmatrix} ${m.map((r) => r.join(" & ")).join(md` \\ `)} \end{pmatrix}`;

export const templates: ProblemTemplate[] = [
  {
    id: "eig-symmetric",
    conceptId: "eigenvalues",
    kind: "standard",
    difficulty: 2,
    context: "eigenvalues of a 2×2 matrix",
    generate(rng) {
      const a = rng.int(1, 5);
      const d = rng.int(1, 5);
      const b = rng.pick([1, 2, 3, -2]);
      const tr = a + d;
      const det = a * d - b * b;
      const l1 = (tr + Math.sqrt(tr * tr - 4 * det)) / 2;
      return {
        prompt: md`Find the **larger** eigenvalue of $A = ${mat([[a, b], [b, d]])}$.`,
        answerLabel: "λ_max =",
        answer: { type: "numeric", value: l1, relTol: 0.001 },
        hints: [md`Solve $\det(A - \lambda I) = 0$: $\lambda^2 - (\text{trace})\lambda + \det = 0$.`, md`trace $= ${tr}$, det $= ${det}$.`],
        solution: [md`$\lambda^2 - ${tr}\lambda + ${det} = 0 \Rightarrow \lambda = \dfrac{${tr} \pm\sqrt{${tr * tr - 4 * det}}}{2}$.`, md`$\lambda_{\max} = ${fmt(l1, 4)}$.`],
        misconceptions: [{ value: Math.max(a, d), errorType: "conceptual", message: "The diagonal entries are eigenvalues only when the off-diagonal entries are zero (a triangular or diagonal matrix)." }],
      };
    },
  },
  {
    id: "eig-trace-det",
    conceptId: "eigenvalues",
    kind: "standard",
    difficulty: 2,
    context: "sum and product of eigenvalues",
    generate(rng) {
      const A = [[rng.int(-3, 5), rng.int(-3, 4)], [rng.int(-3, 4), rng.int(-3, 5)]];
      const tr = A[0][0] + A[1][1];
      const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      const ask = rng.pick(["sum", "product"] as const);
      const ans = ask === "sum" ? tr : det;
      return {
        prompt: md`Without solving for them, find the **${ask}** of the eigenvalues of $${mat(A)}$.`,
        answerLabel: `${ask} =`,
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: ["The sum of the eigenvalues is the trace; their product is the determinant."],
        solution: [ask === "sum" ? md`trace $= ${A[0][0]} + ${A[1][1]} = ${tr}$.` : md`det $= (${A[0][0]})(${A[1][1]}) - (${A[0][1]})(${A[1][0]}) = ${det}$.`],
        misconceptions: [{ value: ask === "sum" ? det : tr, errorType: "conceptual" as const, message: ask === "sum" ? "That's the product (the determinant): the sum is the trace." : "That's the sum (the trace): the product is the determinant." }].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "eig-vector",
    conceptId: "eigenvalues",
    kind: "standard",
    difficulty: 3,
    context: "finding an eigenvector",
    generate(rng) {
      const a = rng.int(1, 4);
      const d = a + rng.pick([1, 2, 3, -1, -2]);
      const b = rng.pick([1, 2, 3, -1]);
      const slope = (d - a) / b;
      return {
        prompt: md`$A = ${mat([[a, b], [0, d]])}$ has eigenvalue $\lambda = ${d}$. Its eigenvector is $(1, m)$. Find $m$.`,
        answerLabel: "m =",
        answer: { type: "numeric", value: slope, relTol: 0.001, absTol: 1e-9 },
        hints: [md`Solve $(A - ${d}I)\mathbf v = \mathbf 0$.`, md`First row: $(${a} - ${d})\cdot1 + ${b}m = 0$.`],
        solution: [md`$${a - d} + ${b}m = 0 \Rightarrow m = ${fmt(slope, 4)}$.`, md`Check: $A(1, ${fmt(slope, 3)}) = (${a} + ${b}\cdot${fmt(slope, 3)}, ${d}\cdot${fmt(slope, 3)}) = ${d}\,(1, ${fmt(slope, 3)})$ ✓.`],
        misconceptions: [{ value: -slope, errorType: "sign", message: "From (a − λ) + b·m = 0, m = (λ − a)/b. Watch the sign." }],
      };
    },
  },
  {
    id: "eig-concept",
    conceptId: "eigenvalues",
    kind: "conceptual",
    difficulty: 2,
    context: "what eigenvalues tell you",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`You apply a matrix $A$ to a vector over and over: $\mathbf x_{n+1} = A\mathbf x_n$. If every eigenvalue satisfies $|\lambda| < 1$, then $\mathbf x_n$:`,
          options: ["Shrinks to zero", "Grows without bound", "Stays the same length", "Oscillates forever with fixed amplitude"],
          fb: ["Right: each eigen-component is multiplied by λ every step, so it decays like |λ|ⁿ.", "That needs some |λ| > 1.", "Only if |λ| = 1.", "Needs complex λ with |λ| = 1."],
        },
        {
          prompt: "A real 2×2 matrix with complex eigenvalues:",
          options: ["Rotates every vector, so no real direction is merely stretched", "Is not invertible", "Has eigenvectors along the axes", "Must be the zero matrix"],
          fb: ["Right: e.g. a rotation turns every direction, so there's no real eigenvector.", "Rotations are invertible.", "Complex eigenvalues have complex eigenvectors.", "Rotation matrices are nonzero."],
        },
        {
          prompt: "An eigenvector v of A is a nonzero vector such that:",
          options: ["Av points along the same line as v", "Av = 0", "Av is perpendicular to v", "Av = v + A"],
          fb: ["Right: Av = λv: A only stretches (or flips) it.", "That's the null space (λ = 0 is a special case).", "That's the opposite of an eigenvector.", "That doesn't even type-check."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`Along an eigenvector, $A$ acts like multiplication by the number $\lambda$.`],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "eig-vibration",
    conceptId: "eigenvalues",
    kind: "transfer",
    difficulty: 3,
    context: "natural frequencies of two masses",
    alsoExercises: ["second-order-odes"],
    generate(rng) {
      const m = rng.pick([0.5, 1, 2]);
      const k = rng.pick([200, 500, 800]);
      const w2 = Math.sqrt((3 * k) / m);
      const f2 = w2 / (2 * Math.PI);
      return {
        prompt: md`Two equal masses $m = ${m}$ kg sit in a line between two walls, joined wall–mass–mass–wall by three identical springs $k = ${k}$ N/m. The equations of motion are $m\ddot{\mathbf x} = -K\mathbf x$ with $K = k\begin{pmatrix}2 & -1\\ -1 & 2\end{pmatrix}$. The natural angular frequencies satisfy $\omega^2 = \lambda/m$ for the eigenvalues $\lambda$ of $K$. Find the **higher** natural frequency in hertz.`,
        answerLabel: "f₂ =",
        answer: { type: "numeric", value: f2, unit: "Hz", relTol: 0.005 },
        hints: [md`Eigenvalues of $\begin{pmatrix}2 & -1\\ -1 & 2\end{pmatrix}$ are 1 and 3 (trace 4, det 3).`, md`$\omega_2 = \sqrt{3k/m}$, and $f = \omega/2\pi$.`],
        solution: [md`$\lambda = k$ (masses move together) and $3k$ (masses move opposite).`, md`$\omega_2 = \sqrt{3\times${k}/${m}} = ${fmt(w2, 4)}$ rad/s, $f_2 = ${fmt(f2, 4)}$ Hz.`],
        misconceptions: [
          { value: w2, errorType: "unit", message: "That's ω in rad/s: divide by 2π for hertz." },
          { value: Math.sqrt(k / m) / (2 * Math.PI), errorType: "conceptual", message: "That's the lower mode (λ = k), where the masses move together." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "eigenvalues",
  minutes: 40,
  objective: "Find eigenvalues and eigenvectors of 2×2 matrices and use them to reason about stability, vibration and repeated transformations.",
  stages: [
    {
      kind: "motivation",
      title: "The directions a system prefers",
      body: md`Pluck a guitar string and it vibrates in a set of pure tones. A tall building sways in particular mode shapes. An aircraft disturbed in pitch either settles, oscillates, or diverges. An iterative solver either converges or doesn't.

Each of these is governed by the **eigenvalues and eigenvectors** of a matrix. Eigenvectors are the special directions in which a complicated linear system behaves simply, and eigenvalues say whether motion along them grows, decays or oscillates.`,
    },
    {
      kind: "intuition",
      title: "Vectors that only stretch",
      body: md`Most vectors are knocked off their line by a matrix: $A\mathbf v$ points somewhere new. A few special directions survive: $A$ only stretches (or shrinks, or flips) them. Those are **eigenvectors**, and the stretch factor is the **eigenvalue** $\lambda$:
$$A\mathbf v = \lambda\mathbf v.$$

Why care? Write any vector as a combination of eigenvectors. Then applying $A$ just multiplies each piece by its own $\lambda$, and applying it $n$ times multiplies by $\lambda^n$. A coupled problem splits into independent one-dimensional problems. Pieces with $|\lambda| > 1$ grow; those with $|\lambda| < 1$ die away.`,
      question: {
        type: "choice",
        prompt: md`$A = \begin{pmatrix}3 & 0\\0 & 0.5\end{pmatrix}$. After applying $A$ ten times to $(1, 1)$, the result points almost exactly along:`,
        options: ["The x-axis", "The y-axis", "The line y = x", "Nowhere: it's zero"],
        explanation: "The x-component is multiplied by 3¹⁰ ≈ 59 000 and the y-component by 0.5¹⁰ ≈ 0.001: the dominant eigenvector wins.",
      },
    },
    {
      kind: "formal",
      title: "Finding them",
      body: md`$A\mathbf v = \lambda\mathbf v$ with $\mathbf v\ne\mathbf 0$ means $(A - \lambda I)\mathbf v = \mathbf 0$ has a nonzero solution, which requires
$$\det(A - \lambda I) = 0 \quad\text{(the characteristic equation).}$$
For a 2×2 matrix: $\lambda^2 - (\operatorname{tr}A)\lambda + \det A = 0$, so
$$\lambda = \frac{\operatorname{tr}A \pm\sqrt{(\operatorname{tr}A)^2 - 4\det A}}{2},\qquad \lambda_1 + \lambda_2 = \operatorname{tr}A,\quad \lambda_1\lambda_2 = \det A.$$
Then find each eigenvector by solving $(A - \lambda I)\mathbf v = \mathbf 0$.

**Facts**
- Triangular matrices: eigenvalues are the diagonal entries.
- Real symmetric matrices: real eigenvalues, perpendicular eigenvectors.
- Complex eigenvalues $\alpha\pm i\beta$: rotation combined with scaling by $\sqrt{\alpha^2 + \beta^2}$.
- **Diagonalisation**: $A = V\Lambda V^{-1}$, so $A^n = V\Lambda^nV^{-1}$.

**Stability**: for $\mathbf x_{n+1} = A\mathbf x_n$, decay needs all $|\lambda| < 1$; for $\dot{\mathbf x} = A\mathbf x$, decay needs all $\operatorname{Re}\lambda < 0$.`,
    },
    {
      kind: "visualize",
      title: "Turn v until Av lines up",
      simId: "matrix",
      params: { mode: 1, a: 2, b: 1, c: 1, d: 2, angle: 10 },
      intro: md`The white arrow is a unit vector $\mathbf v$; blue is $A\mathbf v$. The blue ellipse is the image of the unit circle. Turn $\mathbf v$ with the "Test vector" slider.`,
      prediction: {
        type: "choice",
        prompt: md`For $A = \begin{pmatrix}2 & 1\\1 & 2\end{pmatrix}$, at which angle will $A\mathbf v$ line up with $\mathbf v$ and be stretched the most?`,
        options: ["45°, stretched by 3", "0°, stretched by 2", "90°, stretched by 2", "45°, stretched by 1"],
        explanation: "A(1, 1) = (3, 3) = 3(1, 1). The other eigenvector, at 135°, is stretched by 1.",
      },
      explore: md`Find both eigen-directions: $\mathbf v$ and $A\mathbf v$ turn green when they line up, along the dashed eigenvector lines, which are the ellipse's axes. Now make $b = -1$, $c = 1$, $a = d = 0$: a rotation. No angle works, and the readout shows complex eigenvalues.`,
    },
    {
      kind: "worked",
      title: "Worked example: a population model",
      problem: md`Juveniles $j$ and adults $a$ evolve yearly by $\begin{pmatrix}j\\a\end{pmatrix}_{n+1} = \begin{pmatrix}0 & 2\\0.3 & 0.5\end{pmatrix}\begin{pmatrix}j\\a\end{pmatrix}_n$. Does the population grow?`,
      steps: [
        { label: "Characteristic equation", body: md`trace $= 0.5$, det $= -0.6$: $\lambda^2 - 0.5\lambda - 0.6 = 0$.` },
        { label: "Eigenvalues", body: md`$\lambda = \dfrac{0.5\pm\sqrt{0.25 + 2.4}}{2} = \dfrac{0.5\pm1.628}{2}$: $1.064$ and $-0.564$.` },
        { label: "Conclusion", body: md`The dominant eigenvalue is $1.064 > 1$: the population eventually grows about 6.4% per year, in the proportions of that eigenvector, $j : a \approx 1.88 : 1$.` },
      ],
      takeaway: "The largest |λ| sets the long-run growth rate; its eigenvector sets the long-run shape.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "eig-symmetric" },
    { kind: "independent", title: "On your own", templateIds: ["eig-trace-det", "eig-concept", "eig-vector"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What are eigenvalues and eigenvectors, how do you find them for a 2×2 matrix, and how do they determine stability?",
      keyIdeas: ["Av = λv: directions only stretched", "det(A − λI) = 0", "Sum = trace, product = det", "Repeated application: components scale by λⁿ", "Stability: |λ| < 1 (maps) or Re λ < 0 (ODEs); complex λ = rotation"],
      modelAnswer: md`An eigenvector is a nonzero direction that $A$ only stretches: $A\mathbf v = \lambda\mathbf v$, with $\lambda$ the eigenvalue. Find $\lambda$ from $\det(A - \lambda I) = 0$, which for 2×2 is $\lambda^2 - (\text{trace})\lambda + \det = 0$, then solve $(A - \lambda I)\mathbf v = 0$. Writing a vector in eigenvector components decouples the system: repeated application multiplies each component by $\lambda^n$, so it decays if $|\lambda| < 1$; for $\dot{\mathbf x} = A\mathbf x$, decay needs $\operatorname{Re}\lambda < 0$. Complex eigenvalues mean rotation.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The roots of a [[second-order-odes|second-order ODE]]'s characteristic equation are eigenvalues of its first-order system form.
- [[stability-cfl|Von Neumann stability analysis]] checks the amplification factor of each Fourier mode: an eigenvalue of the update matrix.
- [[aircraft-stability]] modes (phugoid, short period, Dutch roll) are eigenvectors of the linearised flight dynamics.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["eig-symmetric", "eig-trace-det", "eig-vibration"], count: 3, pass: 2 / 3 },
  ],
};
