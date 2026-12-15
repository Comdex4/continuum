import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const mat = (m: number[][]) => md`\begin{pmatrix} ${m.map((r) => r.join(" & ")).join(md` \\ `)} \end{pmatrix}`;

export const templates: ProblemTemplate[] = [
  {
    id: "mat-apply",
    conceptId: "matrices",
    kind: "standard",
    difficulty: 1,
    context: "matrix times vector",
    generate(rng) {
      const A = [[rng.int(-3, 4), rng.int(-3, 4)], [rng.int(-3, 4), rng.int(-3, 4)]];
      const v = [rng.int(-3, 3), rng.int(1, 4)];
      const row = rng.pick([0, 1]);
      const ans = A[row][0] * v[0] + A[row][1] * v[1];
      const wrong = A[0][row] * v[0] + A[1][row] * v[1];
      return {
        prompt: md`$A = ${mat(A)}$, $\mathbf v = ${mat([[v[0]], [v[1]]])}$. What is the ${row === 0 ? "first" : "second"} component of $A\mathbf v$?`,
        answerLabel: "component =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`Each component of $A\mathbf v$ is a row of $A$ dotted with $\mathbf v$.`, md`Row ${row + 1}: $(${A[row][0]}, ${A[row][1]})\cdot(${v[0]}, ${v[1]})$.`],
        solution: [md`$${A[row][0]}\times${v[0]} + ${A[row][1]}\times${v[1]} = ${ans}$.`],
        misconceptions: [{ value: wrong, errorType: "conceptual" as const, message: "Use the ROW of A, not the column, when computing a component." }].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "mat-det",
    conceptId: "matrices",
    kind: "standard",
    difficulty: 1,
    context: "2×2 determinant",
    generate(rng) {
      const a = rng.int(-4, 5);
      const b = rng.pick([-3, -2, -1, 1, 2, 3]);
      const c = rng.pick([-2, -1, 1, 2, 4]);
      const d = rng.int(-4, 5);
      const det = a * d - b * c;
      return {
        prompt: md`Find $\det ${mat([[a, b], [c, d]])}$.`,
        answerLabel: "det =",
        answer: { type: "numeric", value: det, absTol: 1e-9 },
        hints: [md`$\det\begin{pmatrix}a & b\\ c & d\end{pmatrix} = ad - bc$.`],
        solution: [md`$(${a})(${d}) - (${b})(${c}) = ${det}$.`, `It's the factor by which A scales areas${det < 0 ? "; the negative sign means A also flips orientation" : ""}.`],
        misconceptions: [{ value: a * d + b * c, errorType: "sign", message: "It's ad MINUS bc." }],
      };
    },
  },
  {
    id: "mat-product",
    conceptId: "matrices",
    kind: "standard",
    difficulty: 2,
    context: "matrix multiplication",
    generate(rng) {
      const A = [[rng.int(1, 4), rng.int(-2, 3)], [rng.int(-2, 3), rng.int(1, 4)]];
      const B = [[rng.int(-2, 3), rng.int(1, 4)], [rng.int(1, 4), rng.int(-2, 3)]];
      const [i, j] = rng.pick([[0, 0], [0, 1], [1, 0], [1, 1]] as const);
      const AB = A[i][0] * B[0][j] + A[i][1] * B[1][j];
      const BA = B[i][0] * A[0][j] + B[i][1] * A[1][j];
      return {
        prompt: md`$A = ${mat(A)}$, $B = ${mat(B)}$. Find the entry in row ${i + 1}, column ${j + 1} of $AB$.`,
        answerLabel: md`(AB)_{${i + 1}${j + 1}} =`,
        answer: { type: "numeric", value: AB, absTol: 1e-9 },
        hints: [md`$(AB)_{ij}$ = row $i$ of $A$ · column $j$ of $B$.`],
        solution: [md`$(${A[i][0]}, ${A[i][1]})\cdot(${B[0][j]}, ${B[1][j]}) = ${AB}$.`],
        misconceptions: [{ value: BA, errorType: "conceptual" as const, message: "That's the entry of BA: order matters, AB ≠ BA in general." }].filter((m) => m.value !== AB),
      };
    },
  },
  {
    id: "mat-concept",
    conceptId: "matrices",
    kind: "conceptual",
    difficulty: 2,
    context: "matrices as transformations",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "The columns of a 2×2 matrix A are:",
          options: ["Where A sends the basis vectors i and j", "The eigenvalues of A", "The solutions of Ax = 0", "Always perpendicular"],
          fb: ["Right: A·(1, 0) is the first column and A·(0, 1) the second; the rest follows by linearity.", "Eigenvalues are numbers, not columns.", "Those form the null space.", "Only for special matrices such as rotations."],
        },
        {
          prompt: "If det A = 0, the transformation A:",
          options: ["Squashes the plane onto a line (or a point) and can't be undone", "Is a rotation", "Doubles all areas", "Leaves every vector unchanged"],
          fb: ["Right: zero area scale means a dimension is lost, so A has no inverse.", "Rotations have det = 1.", "That would be det = ±2.", "That's the identity, with det = 1."],
        },
        {
          prompt: "Applying B first and then A corresponds to the matrix:",
          options: ["AB", "BA", "A + B", "Either AB or BA: they're always equal"],
          fb: ["Right: (AB)x = A(Bx): the rightmost matrix acts first.", "BA applies A first.", "Addition doesn't compose transformations.", "Matrix products generally don't commute."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think of A as a machine that moves every point of the plane."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "mat-rotation",
    conceptId: "matrices",
    kind: "transfer",
    difficulty: 3,
    context: "rotating a velocity into ground axes",
    alsoExercises: ["trigonometry", "vectors-basics"],
    generate(rng) {
      const u = rng.pick([40, 60, 80]);
      const w = rng.pick([5, 10, -5]);
      const deg = rng.pick([20, 30, 45, 60]);
      const t = (deg * Math.PI) / 180;
      const X = u * Math.cos(t) - w * Math.sin(t);
      return {
        prompt: md`A drone's velocity in its own body axes is $(u, w) = (${u}, ${w})$ m/s. The body axes are rotated ${deg}° anticlockwise from the ground axes. Using the rotation matrix $R(\theta) = \begin{pmatrix}\cos\theta & -\sin\theta\\ \sin\theta & \cos\theta\end{pmatrix}$, find the ground-axis x-component of velocity.`,
        answerLabel: "vₓ =",
        answer: { type: "numeric", value: X, unit: "m/s", relTol: 0.003 },
        hints: [md`Ground velocity $= R(${deg}°)\,(u, w)^T$.`, md`First row: $u\cos\theta - w\sin\theta$.`],
        solution: [md`$v_x = ${u}\cos${deg}° - (${w})\sin${deg}° = ${fmt(u * Math.cos(t), 4)} - ${fmt(w * Math.sin(t), 4)} = ${fmt(X, 4)}$ m/s.`],
        misconceptions: [{ value: u * Math.cos(t) + w * Math.sin(t), errorType: "sign", message: "That rotates the wrong way: the first row of R(θ) is (cos θ, −sin θ)." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "matrices",
  minutes: 35,
  objective: "Read a matrix as a linear transformation, multiply matrices and vectors, and interpret the determinant.",
  stages: [
    {
      kind: "motivation",
      title: "Many numbers acting together",
      body: md`A wind tunnel balance measures six forces and moments, but each sensor responds to several of them at once. Converting an aircraft's velocity from body axes to ground axes mixes components. A CFD solver with a million cells relates every cell's pressure to its neighbours'.

All of these are **linear maps**: outputs that are weighted sums of inputs. A **matrix** stores the weights in a grid, and matrix multiplication is the bookkeeping. Once you see a matrix as a transformation of space, rotations, stretches, shears and projections all become one idea.`,
    },
    {
      kind: "intuition",
      title: "Watch where the basis vectors go",
      body: md`Any vector in the plane is a combination of $\mathbf i = (1, 0)$ and $\mathbf j = (0, 1)$: $(x, y) = x\mathbf i + y\mathbf j$. A linear transformation keeps grid lines straight, parallel and evenly spaced, so it is completely determined by where it sends $\mathbf i$ and $\mathbf j$. Write those two images as the **columns** of a matrix, and you've captured the whole map:
$$A = \begin{pmatrix} | & | \\ A\mathbf i & A\mathbf j \\ | & | \end{pmatrix},\qquad A\begin{pmatrix}x\\y\end{pmatrix} = x\,A\mathbf i + y\,A\mathbf j.$$
The unit square becomes a parallelogram, and its area is the **determinant**: how much the map scales areas.`,
      question: {
        type: "choice",
        prompt: md`Which matrix rotates the plane by 90° anticlockwise?`,
        options: ["[[0, −1], [1, 0]]", "[[0, 1], [−1, 0]]", "[[−1, 0], [0, −1]]", "[[1, 0], [0, −1]]"],
        explanation: "i = (1, 0) goes to (0, 1) and j = (0, 1) goes to (−1, 0); those images are the columns.",
      },
    },
    {
      kind: "formal",
      title: "Operations",
      body: md`An $m\times n$ matrix maps $\mathbb R^n\to\mathbb R^m$. For $A = (a_{ij})$:

- **Matrix–vector**: $(A\mathbf x)_i = \sum_j a_{ij}x_j$: row $i$ dotted with $\mathbf x$.
- **Matrix–matrix**: $(AB)_{ij} = \sum_k a_{ik}b_{kj}$. $AB$ means "apply $B$, then $A$". In general $AB\ne BA$.
- **Identity** $I$: ones on the diagonal; $AI = IA = A$.
- **Transpose** $A^T$: rows become columns. $(AB)^T = B^TA^T$.
- **Determinant** (2×2): $\det\begin{pmatrix}a&b\\c&d\end{pmatrix} = ad - bc$. $\det(AB) = \det A\det B$.
- **Inverse**: $A^{-1}A = I$ exists iff $\det A\ne0$. For 2×2, $A^{-1} = \dfrac{1}{ad - bc}\begin{pmatrix}d & -b\\ -c & a\end{pmatrix}$.

**Useful maps**: rotation $R(\theta) = \begin{pmatrix}\cos\theta & -\sin\theta\\ \sin\theta & \cos\theta\end{pmatrix}$ (det 1); scaling $\mathrm{diag}(s_x, s_y)$; shear $\begin{pmatrix}1 & k\\0 & 1\end{pmatrix}$ (det 1).`,
    },
    {
      kind: "visualize",
      title: "Bend the plane",
      simId: "matrix",
      params: { mode: 0, a: 2, b: 1, c: 0, d: 1 },
      intro: md`The blue grid is the image of the ordinary grid under $A$. Amber and green arrows are $A\mathbf i$ and $A\mathbf j$: the columns. The shaded parallelogram is the image of the unit square.`,
      prediction: {
        type: "choice",
        prompt: "Set the matrix to [[1, 2], [1, 2]] (a = 1, b = 2, c = 1, d = 2). What happens to the plane?",
        options: ["It collapses onto a line and the area becomes 0", "It rotates by 45°", "It doubles in size", "Nothing: it's the identity"],
        explanation: "The two columns (1, 1) and (2, 2) point the same way, so every vector lands on that line: det = 1·2 − 2·1 = 0.",
      },
      explore: md`Make a shear (a = 1, b = 1, c = 0, d = 1): squares lean over but keep their area. Make the determinant negative (swap the columns): the parallelogram turns red because orientation flips. Try a = d = 0, b = −1, c = 1: a 90° rotation, with the area unchanged.`,
    },
    {
      kind: "worked",
      title: "Worked example: composing transformations",
      problem: md`Rotate by 90° anticlockwise, then stretch $x$ by 3. Find the single matrix and apply it to $(1, 2)$.`,
      steps: [
        { label: "Matrices", body: md`Rotation $R = \begin{pmatrix}0 & -1\\1 & 0\end{pmatrix}$, stretch $S = \begin{pmatrix}3 & 0\\0 & 1\end{pmatrix}$.` },
        { label: "Compose", body: md`Rotation first, so the product is $SR = \begin{pmatrix}0 & -3\\1 & 0\end{pmatrix}$.` },
        { label: "Apply", body: md`$SR\begin{pmatrix}1\\2\end{pmatrix} = \begin{pmatrix}-6\\1\end{pmatrix}$. Check: rotating gives $(-2, 1)$; stretching $x$ gives $(-6, 1)$. ✓ $\det(SR) = 3$: areas triple.` },
      ],
      takeaway: "Write composed maps right to left: the first transformation applied is the rightmost factor.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "mat-apply" },
    { kind: "independent", title: "On your own", templateIds: ["mat-det", "mat-product", "mat-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What does a matrix represent geometrically, how do you multiply matrices, and what does the determinant tell you?",
      keyIdeas: ["Columns are the images of the basis vectors", "Ax: rows dotted with x", "AB = apply B then A; AB ≠ BA", "det = area scale factor; negative = flip", "det = 0 ⟺ no inverse (collapses a dimension)"],
      modelAnswer: md`A matrix represents a linear transformation; its columns are where the basis vectors land. Multiplying $A\mathbf x$ dots each row with $\mathbf x$, and the product $AB$ represents doing $B$ first, then $A$, so order matters. The determinant is the factor by which areas (or volumes) scale, negative if orientation flips; when it's zero the map collapses a dimension and has no inverse.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[linear-systems]]: solving $A\mathbf x = \mathbf b$ is undoing a transformation.
- [[eigenvalues]] are the directions a matrix only stretches.
- Discretising a PDE such as the [[diffusion-equation]] turns it into a large sparse matrix acting on the vector of grid values.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["mat-det", "mat-product", "mat-rotation"], count: 3, pass: 2 / 3 },
  ],
};
