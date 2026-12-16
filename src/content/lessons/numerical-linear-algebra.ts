import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { keepDistinct, paren } from "./na-helpers";

const md = String.raw;

const mat3 = (A: number[][]) => md`\begin{pmatrix} ${A.map((r) => r.map((v) => fmt(v, 4)).join(" & ")).join(md` \\ `)} \end{pmatrix}`;
const vec = (v: number[]) => md`\begin{pmatrix} ${v.map((x) => fmt(x, 4)).join(md` \\ `)} \end{pmatrix}`;

export const templates: ProblemTemplate[] = [
  {
    id: "na-nla-lu",
    conceptId: "numerical-linear-algebra",
    kind: "standard",
    difficulty: 2,
    context: "the last pivot of an LU factorisation",
    generate(rng) {
      const l21 = rng.pick([-2, -1, 1, 2, 3]);
      const l31 = rng.pick([-1, 1, 2]);
      const l32 = rng.pick([-2, -1, 1, 2]);
      const U = [
        [rng.pick([1, 2, 4]), rng.int(-3, 3), rng.int(-3, 3)],
        [0, rng.pick([1, 2, 3, -2]), rng.int(-3, 3)],
        [0, 0, rng.pick([1, 2, 3, 5, -1, -3])],
      ];
      const L = [[1, 0, 0], [l21, 1, 0], [l31, l32, 1]];
      const A = L.map((row) => [0, 1, 2].map((j) => row.reduce((s, v, k) => s + v * U[k][j], 0)));
      // Elimination exactly as it would be done by hand.
      const m21 = A[1][0] / A[0][0];
      const m31 = A[2][0] / A[0][0];
      const s22 = A[1][1] - m21 * A[0][1];
      const s23 = A[1][2] - m21 * A[0][2];
      const s32 = A[2][1] - m31 * A[0][1];
      const s33 = A[2][2] - m31 * A[0][2];
      const m32 = s32 / s22;
      const u33 = s33 - m32 * s23;
      const det = A[0][0] * s22 * u33;
      return {
        prompt: md`Gaussian elimination without row exchanges is applied to $A = ${mat3(A)}$, producing $A = LU$. What is the last pivot $u_{33}$?`,
        answerLabel: "u₃₃ =",
        answer: { type: "numeric", value: u33, relTol: 0.001, absTol: 0.001 },
        hints: [md`Step 1: subtract $\ell_{21} = a_{21}/a_{11}$ times row 1 from row 2, and $\ell_{31} = a_{31}/a_{11}$ times row 1 from row 3.`, md`Step 2: in the remaining $2\times2$ block, subtract $\ell_{32}$ times the new row 2 from the new row 3. What is left in the corner is $u_{33}$.`],
        solution: [
          md`$\ell_{21} = ${fmt(m21, 4)}$, $\ell_{31} = ${fmt(m31, 4)}$. The trailing block becomes $\begin{pmatrix} ${fmt(s22, 4)} & ${fmt(s23, 4)} \\ ${fmt(s32, 4)} & ${fmt(s33, 4)} \end{pmatrix}$.`,
          md`$\ell_{32} = ${fmt(s32, 4)}/${paren(fmt(s22, 4))} = ${fmt(m32, 4)}$, so $u_{33} = ${fmt(s33, 4)} - ${paren(fmt(m32, 4))}\times${paren(fmt(s23, 4))} = ${fmt(u33, 4)}$.`,
          md`Check: $\det A = u_{11}u_{22}u_{33} = ${fmt(A[0][0], 3)}\times${paren(fmt(s22, 4))}\times${paren(fmt(u33, 4))} = ${fmt(det, 4)}$. The multipliers $\ell_{ij}$ fill $L$; keeping $L$ and $U$ lets you solve for any new right-hand side in $O(n^2)$ operations.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: A[2][2], errorType: "conceptual", message: "The corner entry changes during elimination: subtract the multiples of rows 1 and 2 first." },
            { value: det, errorType: "conceptual", message: "That is det A, the product of all three pivots. u₃₃ is the last pivot alone." },
            { value: s33 + m32 * s23, errorType: "sign", message: "Elimination subtracts ℓ₃₂ times the pivot row." },
          ],
          u33,
          0.02,
        ).filter((m) => Math.abs((m.value as number) - u33) > 0.01),
      };
    },
  },
  {
    id: "na-nla-cond",
    conceptId: "numerical-linear-algebra",
    kind: "standard",
    difficulty: 2,
    context: "condition number of a symmetric matrix",
    generate(rng) {
      let a = rng.int(2, 10);
      const c = rng.int(2, 10);
      const b = rng.int(1, 3);
      if (a * c <= b * b + 1) a += 3;
      const mid = (a + c) / 2;
      const rad = Math.sqrt(((a - c) / 2) ** 2 + b * b);
      const lmax = mid + rad;
      const lmin = mid - rad;
      const ans = lmax / lmin;
      return {
        prompt: md`Find the 2-norm condition number $\kappa_2$ of the symmetric positive-definite matrix $\begin{pmatrix} ${a} & ${b} \\ ${b} & ${c} \end{pmatrix}$.`,
        answerLabel: "κ₂ =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`For a symmetric positive-definite matrix, $\kappa_2 = \lambda_{\max}/\lambda_{\min}$.`, md`The eigenvalues of $\begin{pmatrix} a & b \\ b & c\end{pmatrix}$ are $\tfrac{a+c}{2} \pm \sqrt{\left(\tfrac{a-c}{2}\right)^2 + b^2}$.`],
        solution: [md`$\lambda = ${fmt(mid, 4)} \pm ${fmt(rad, 4)}$, i.e. $${fmt(lmax, 4)}$ and $${fmt(lmin, 4)}$.`, md`$\kappa_2 = ${fmt(lmax, 4)}/${fmt(lmin, 4)} = ${fmt(ans, 4)}$. Relative errors in $b$ can be amplified by up to this factor in $x$.`],
        misconceptions: keepDistinct(
          [
            { value: Math.max(a, c) / Math.min(a, c), errorType: "assumption", message: "The ratio of the diagonal entries ignores the off-diagonal coupling; use the eigenvalues." },
            { value: lmax, errorType: "conceptual", message: "κ is a ratio: the largest eigenvalue divided by the smallest." },
          ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-nla-error-amp",
    conceptId: "numerical-linear-algebra",
    kind: "standard",
    difficulty: 2,
    context: "error amplification by the condition number",
    generate(rng) {
      const kappa = rng.pick([2e3, 5e4, 1e6, 3e7, 2e9]);
      const delta = rng.pick([1e-4, 1e-6, 5e-7, 1e-8]);
      const ans = kappa * delta;
      return {
        prompt: md`A matrix has condition number $\kappa = ${fmt(kappa, 2)}$. The right-hand side $b$ is known with relative error $${fmt(delta, 2)}$ (and $A$ exactly). What is the worst-case relative error in the solution $x$?`,
        answerLabel: "‖δx‖/‖x‖ ≤",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$\dfrac{\|\delta x\|}{\|x\|} \le \kappa(A)\,\dfrac{\|\delta b\|}{\|b\|}$.`],
        solution: [
          md`$${fmt(kappa, 2)}\times${fmt(delta, 2)} = ${fmt(ans, 2)}$.`,
          ans >= 1 ? "The bound exceeds 1: in the worst case not one digit of x can be trusted. Better data, a reformulation or regularisation is needed, not a better solver." : md`So about $${fmt(-Math.log10(ans), 2)}$ correct digits survive in the worst case: roughly $\log_{10}\kappa = ${fmt(Math.log10(kappa), 2)}$ digits are lost from the data's precision.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: delta, errorType: "conceptual", message: "The relative error in b is amplified by up to κ in x." },
            { value: delta / kappa, errorType: "algebraic", message: "Multiply by κ: a large condition number makes errors larger, not smaller." },
          ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-nla-jacobi",
    conceptId: "numerical-linear-algebra",
    kind: "standard",
    difficulty: 2,
    context: "one Jacobi or Gauss–Seidel sweep",
    generate(rng) {
      const A = [
        [rng.pick([5, 6, 8]), rng.int(-2, 2), rng.int(-2, 2)],
        [rng.int(-2, 2), rng.pick([5, 6, 8]), rng.int(-2, 2)],
        [rng.pick([-2, -1, 1, 2]), rng.pick([-2, -1, 1, 2]), rng.pick([5, 6, 8, 10])],
      ];
      const b = [rng.int(-6, 12), rng.int(-6, 12), rng.int(-6, 12)];
      const gs = rng.pick([true, false]);
      const x0 = [1, 1, 1];
      const xj = [0, 1, 2].map((i) => (b[i] - A[i].reduce((s, a, j) => (j === i ? s : s + a * x0[j]), 0)) / A[i][i]);
      const xg = [...x0];
      for (let i = 0; i < 3; i++) xg[i] = (b[i] - A[i].reduce((s, a, j) => (j === i ? s : s + a * xg[j]), 0)) / A[i][i];
      const ans = gs ? xg[2] : xj[2];
      const other = gs ? xj[2] : xg[2];
      const name = gs ? "Gauss–Seidel" : "Jacobi";
      return {
        prompt: md`Solve $Ax = b$ with $A = ${mat3(A)}$, $b = ${vec(b)}$ iteratively, starting from $x^{(0)} = (1, 1, 1)$. After one ${name} sweep (updating $x_1$, then $x_2$, then $x_3$), what is $x_3$?`,
        answerLabel: "x₃⁽¹⁾ =",
        answer: { type: "numeric", value: ans, relTol: 0.002, absTol: 0.001 },
        hints: [
          md`Each equation is solved for its own diagonal unknown: $x_i = \big(b_i - \sum_{j\ne i}a_{ij}x_j\big)/a_{ii}$.`,
          gs ? md`Gauss–Seidel uses the newest values at once: $x_1^{(1)}$ and $x_2^{(1)}$ go into the formula for $x_3$.` : md`Jacobi uses only the old values $x^{(0)}$ on the right-hand side.`,
        ],
        solution: gs
          ? [md`$x_1 = ${fmt(xg[0], 5)}$, then $x_2 = ${fmt(xg[1], 5)}$ (using the new $x_1$).`, md`$x_3 = \big(${b[2]} - ${paren(String(A[2][0]))}\times${paren(fmt(xg[0], 5))} - ${paren(String(A[2][1]))}\times${paren(fmt(xg[1], 5))}\big)/${A[2][2]} = ${fmt(xg[2], 5)}$.`]
          : [md`$x_3 = \big(${b[2]} - ${paren(String(A[2][0]))}\times1 - ${paren(String(A[2][1]))}\times1\big)/${A[2][2]} = ${fmt(xj[2], 5)}$, using only $x^{(0)}$.`, "Every row is strictly diagonally dominant, so repeated sweeps converge to the solution."],
        misconceptions: keepDistinct(
          [{ value: other, errorType: "conceptual", message: gs ? "That is the Jacobi value. Gauss–Seidel feeds the updated x₁ and x₂ straight into the x₃ equation." : "That is the Gauss–Seidel value. Jacobi uses only the previous iterate on the right-hand side." }],
          ans,
          0.02,
        ).filter((m) => Math.abs((m.value as number) - ans) > 0.01),
      };
    },
  },
  {
    id: "na-nla-spectral",
    conceptId: "numerical-linear-algebra",
    kind: "standard",
    difficulty: 3,
    context: "spectral radius of a stationary iteration",
    generate(rng) {
      const a = rng.int(3, 8);
      const d = rng.int(3, 8);
      const b = rng.pick([-2, -1, 1, 2]);
      const c = rng.pick([-2, -1, 1, 2]);
      const q = Math.abs((b * c) / (a * d));
      const gs = rng.pick([true, false]);
      const ans = gs ? q : Math.sqrt(q);
      return {
        prompt: md`For $A = \begin{pmatrix} ${a} & ${b} \\ ${c} & ${d} \end{pmatrix}$, find the spectral radius of the ${gs ? "Gauss–Seidel" : "Jacobi"} iteration matrix, which sets how fast the error shrinks per iteration.`,
        answerLabel: "ρ =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [
          md`Jacobi: $T_J = -D^{-1}(L + U) = \begin{pmatrix} 0 & -b/a \\ -c/d & 0 \end{pmatrix}$, eigenvalues $\pm\sqrt{bc/(ad)}$.`,
          md`Gauss–Seidel: $T_{GS} = -(D + L)^{-1}U$ has eigenvalues $0$ and $bc/(ad)$.`,
        ],
        solution: [
          md`$\dfrac{bc}{ad} = \dfrac{${b}\times${paren(String(c))}}{${a}\times${d}} = ${fmt((b * c) / (a * d), 4)}$.`,
          gs
            ? md`$\rho_{GS} = |bc/(ad)| = ${fmt(q, 4)}$: the square of Jacobi's $${fmt(Math.sqrt(q), 4)}$, so one Gauss–Seidel sweep is worth two Jacobi sweeps here.`
            : md`$\rho_J = \sqrt{|bc/(ad)|} = ${fmt(Math.sqrt(q), 4)}$. The error falls by about this factor per sweep; Gauss–Seidel's would be its square, $${fmt(q, 4)}$.`,
        ],
        misconceptions: keepDistinct([{ value: gs ? Math.sqrt(q) : q, errorType: "conceptual", message: gs ? "That is Jacobi's spectral radius. For a 2 × 2 (and any consistently ordered) matrix, ρ_GS = ρ_J²." : "That is Gauss–Seidel's spectral radius, ρ_J². Jacobi's eigenvalues are ±√(bc/ad)." }], ans),
      };
    },
  },
  {
    id: "na-nla-sor",
    conceptId: "numerical-linear-algebra",
    kind: "standard",
    difficulty: 3,
    context: "optimal over-relaxation",
    generate(rng) {
      const rj = rng.pick([0.9, 0.95, 0.99, 0.995, 0.999]);
      const w = 2 / (1 + Math.sqrt(1 - rj * rj));
      const rsor = w - 1;
      const rgs = rj * rj;
      const speed = Math.log(rsor) / Math.log(rgs);
      return {
        prompt: md`For a Poisson problem the Jacobi iteration has spectral radius $\rho_J = ${rj}$. The matrix is consistently ordered, so Young's theory applies. What relaxation factor $\omega$ makes SOR converge fastest?`,
        answerLabel: "ω_opt =",
        answer: { type: "numeric", value: w, relTol: 0.002 },
        hints: [md`$\omega_{\text{opt}} = \dfrac{2}{1 + \sqrt{1 - \rho_J^2}}$, and then $\rho_{\text{SOR}} = \omega_{\text{opt}} - 1$.`],
        solution: [
          md`$\sqrt{1 - ${rj}^2} = ${fmt(Math.sqrt(1 - rj * rj), 4)}$, so $\omega_{\text{opt}} = 2/${fmt(1 + Math.sqrt(1 - rj * rj), 5)} = ${fmt(w, 5)}$.`,
          md`Then $\rho_{\text{SOR}} = ${fmt(rsor, 4)}$ against $\rho_{GS} = \rho_J^2 = ${fmt(rgs, 5)}$: SOR needs about ${fmt(speed, 3)} times fewer iterations for the same error reduction ($\ln\rho_{\text{SOR}}/\ln\rho_{GS}$).`,
        ],
        misconceptions: keepDistinct(
          [
            { value: 1, errorType: "conceptual", message: "ω = 1 is plain Gauss–Seidel. Over-relaxation (ω > 1) is what speeds up these slowly converging problems." },
            { value: 2 / (2 - rj * rj), errorType: "algebraic", message: "Take the square root: ω = 2/(1 + √(1 − ρ_J²))." },
          ],
          w,
          0.005,
        ),
      };
    },
  },
  {
    id: "na-nla-sparse",
    conceptId: "numerical-linear-algebra",
    kind: "standard",
    difficulty: 2,
    context: "why dense methods fail on grids",
    generate(rng) {
      const N = rng.pick([100, 200, 300, 500, 1000]);
      const n = N * N;
      const storage = rng.pick([true, false]);
      if (storage) {
        const ans = (8 * n * n) / 1e9;
        return {
          prompt: md`A Poisson equation on a ${N} × ${N} grid gives a linear system with one unknown per grid point. How much memory would the matrix need if stored as a dense array of 8-byte numbers? Give gigabytes ($10^9$ bytes).`,
          answerLabel: "memory =",
          answer: { type: "numeric", value: ans, unit: "GB", relTol: 0.01 },
          hints: [md`There are $n = ${N}^2$ unknowns, so the matrix is $n \times n$.`],
          solution: [md`$n = ${fmt(n, 3)}$; $n^2 = ${fmt(n * n, 3)}$ entries $\times$ 8 B $= ${fmt(ans, 3)}$ GB.`, md`Only about 5 entries per row are non-zero (the five-point stencil), so a sparse format needs roughly $5n\times12$ B $= ${fmt((60 * n) / 1e9, 3)}$ GB, including a 4-byte index per entry.`],
          misconceptions: keepDistinct(
            [
              { value: (8 * n) / 1e9, errorType: "conceptual", message: "That is one vector of n numbers. The matrix has n × n entries." },
              { value: (8 * N * N * N) / 1e9, errorType: "algebraic", message: "The matrix is n × n with n = N² unknowns, so it has N⁴ entries." },
            ],
            ans,
          ),
        };
      }
      const flops = (2 / 3) * n ** 3;
      const ans = flops / 1e11 / 3600;
      return {
        prompt: md`A Poisson equation on a ${N} × ${N} grid gives a linear system with one unknown per grid point. Dense Gaussian elimination costs about $\tfrac23 n^3$ floating-point operations. At $10^{11}$ operations per second, how many hours would it take?`,
        answerLabel: "time =",
        answer: { type: "numeric", value: ans, unit: "h", relTol: 0.01 },
        hints: [md`$n = ${N}^2$ unknowns.`, md`Time $= \tfrac23 n^3 / 10^{11}$ s; divide by 3600 for hours.`],
        solution: [md`$n = ${fmt(n, 3)}$, so $\tfrac23 n^3 = ${fmt(flops, 3)}$ operations, $${fmt(flops / 1e11, 3)}$ s $= ${fmt(ans, 3)}$ h.`, "Sparse direct solvers, multigrid and Krylov methods exploit the five-non-zeros-per-row structure and solve the same system in seconds."],
        misconceptions: keepDistinct([{ value: ((2 / 3) * n * n) / 1e11 / 3600, errorType: "algebraic", message: "Elimination costs about (2/3)n³ operations, not n²." }], ans),
      };
    },
  },
  {
    id: "na-nla-concept",
    conceptId: "numerical-linear-algebra",
    kind: "conceptual",
    difficulty: 2,
    context: "stability, conditioning and iteration",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why does Gaussian elimination use partial pivoting (swapping the row with the largest entry in the column into the pivot position)?",
          options: ["Small pivots give huge multipliers that magnify round-off; pivoting keeps every multiplier at most 1 in size", "It reduces the number of operations", "It makes the matrix symmetric", "It is needed only when the matrix is singular"],
          fb: ["Right. Without it, even a well-conditioned 2 × 2 system with a tiny pivot can be solved completely wrongly.", "The operation count is the same; pivoting only adds comparisons.", "Row swaps do not make a matrix symmetric.", "A singular matrix has no unique solution to find; pivoting is for accuracy in non-singular ones."],
        },
        {
          prompt: "A computed solution x̂ has a residual b − Ax̂ of 10⁻¹⁵ relative to b. Is x̂ accurate?",
          options: ["Only if A is well conditioned: the relative error can be up to κ(A) times the relative residual", "Yes, a small residual always means a small error", "No, a small residual means the solver failed", "Only if A is diagonal"],
          fb: ["Right. Backward-stable solvers give tiny residuals; the forward error still depends on κ.", "Not for ill-conditioned systems: many quite different x give almost the same Ax.", "A small residual is what a good solver delivers.", "Conditioning, not diagonality, decides it."],
        },
        {
          prompt: "You must solve Ax = b for 500 different right-hand sides with the same A. What is the efficient approach?",
          options: ["Factor A = LU once (≈ ⅔n³ operations), then do two triangular solves (≈ 2n² each) per right-hand side", "Run Gaussian elimination 500 times", "Compute A⁻¹ and multiply it by each b, because inverses are more accurate", "Use Cramer's rule"],
          fb: ["Right. The factorisation is the expensive part; reuse it.", "That repeats the n³ work 500 times.", "Forming A⁻¹ costs more and is usually less accurate than using the factors.", "Cramer's rule costs far more than elimination for n > 3."],
        },
        {
          prompt: "Jacobi iteration converges for a 1-D Poisson problem, but the number of iterations grows like N² as the grid is refined. Why?",
          options: ["Its spectral radius is cos(πh) ≈ 1 − π²h²/2, so the error reduction per sweep tends to nothing as h → 0", "Round-off grows with N", "The matrix becomes singular on fine grids", "Jacobi diverges on fine grids"],
          fb: ["Right. Smooth error modes are damped very slowly, which is what multigrid and conjugate-gradient methods fix.", "Round-off is not the limit here.", "The discrete Laplacian stays non-singular.", "It converges, just ever more slowly."],
        },
        {
          prompt: "Solving a least-squares problem through the normal equations AᵀAx = Aᵀb can lose accuracy because:",
          options: ["κ(AᵀA) = κ(A)², so the condition number is squared", "AᵀA is never invertible", "The normal equations have a different solution", "AᵀA is not symmetric"],
          fb: ["Right. QR factorisation avoids forming AᵀA and works with κ(A) itself.", "It is invertible when A has full column rank.", "Same solution in exact arithmetic; the issue is round-off.", "AᵀA is symmetric (and positive semidefinite)."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Separate the problem's sensitivity (conditioning) from the algorithm's behaviour (stability, cost, convergence)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "na-nla-poisson-jacobi",
    conceptId: "numerical-linear-algebra",
    kind: "transfer",
    difficulty: 4,
    context: "iteration counts for a discretised Poisson equation",
    alsoExercises: ["finite-differences", "eigenvalues"],
    generate(rng) {
      const N = rng.pick([15, 20, 31, 50, 63, 100]);
      const digits = rng.pick([4, 6, 8]);
      const h = 1 / (N + 1);
      const rho = Math.cos(Math.PI * h);
      const ans = (digits * Math.LN10) / -Math.log(rho);
      return {
        prompt: md`The equation $-u'' = f$ on $[0, 1]$ with $u(0) = u(1) = 0$ is discretised with the central difference $(-u_{i-1} + 2u_i - u_{i+1})/h^2$ at ${N} interior points ($h = 1/${N + 1}$). The Jacobi iteration matrix for this system has eigenvalues $\cos(k\pi h)$, $k = 1, \dots, ${N}$. About how many Jacobi iterations are needed to reduce the error by a factor of $10^{${digits}}$?`,
        answerLabel: "iterations ≈",
        answer: { type: "numeric", value: ans, relTol: 0.03 },
        hints: [md`The slowest mode decays by $\rho_J = \cos(\pi h)$ per sweep, so $k$ sweeps reduce it by $\rho_J^{\,k}$.`, md`Solve $\rho_J^{\,k} = 10^{-${digits}}$: $k = ${digits}\ln 10/(-\ln\rho_J)$.`],
        solution: [
          md`$\rho_J = \cos(\pi/${N + 1}) = ${fmt(rho, 6)}$, so $-\ln\rho_J = ${fmt(-Math.log(rho), 4)}$ (close to $\pi^2h^2/2 = ${fmt((Math.PI * Math.PI * h * h) / 2, 4)}$).`,
          md`$k = ${digits}\times2.303/${fmt(-Math.log(rho), 4)} \approx ${fmt(ans, 3)}$ iterations, growing like $1/h^2$: doubling the resolution quadruples the count. Gauss–Seidel halves it ($\rho_{GS} = \rho_J^2$); optimal SOR, conjugate gradients and multigrid do far better.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: ans / 2, errorType: "assumption", message: "That is the Gauss–Seidel count (ρ_GS = ρ_J²). Jacobi's spectral radius is cos(πh) itself." },
            { value: (digits * Math.LN10) / (Math.PI * h), errorType: "conceptual", message: "The spectral radius is 1 − O(h²), not 1 − O(h): −ln cos(πh) ≈ π²h²/2." },
          ],
          ans,
        ),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "numerical-linear-algebra",
  minutes: 55,
  objective: "Solve linear systems on a computer reliably: factor with LU and pivoting, predict lost accuracy from the condition number, and choose and analyse Jacobi, Gauss–Seidel and SOR iterations for large sparse systems.",
  stages: [
    {
      kind: "motivation",
      title: "Where simulations spend their time",
      body: md`Every implicit time step, every pressure correction in an incompressible flow solver, every finite-element stiffness solve and every least-squares fit ends in $Ax = b$. On a modest 3-D mesh $n$ is in the millions, so the textbook question "is there a solution?" gives way to three practical ones. Will the computed answer be accurate, given that every number carries round-off? How long will it take: is $n^3$ work affordable? And if not, can an iteration get there by repeatedly improving a guess? The answers decide whether a simulation finishes overnight or never.`,
    },
    {
      kind: "intuition",
      title: "Nearly parallel lines",
      body: md`A $2\times2$ system is two lines; the solution is where they cross. If they cross at a healthy angle, nudging one line moves the crossing a little. If they are nearly parallel, the same nudge slides the crossing a long way along them.

Take $x + y = 2$ and $x + 1.0001y = 2.0001$, solved by $(1, 1)$. Change the second right-hand side to $2.0002$, a change of $0.005\,\%$: the solution jumps to $(0, 2)$. The matrix amplified a relative change of $3.5\times10^{-5}$ in $b$ into a relative change of 1 in $x$, a factor of about $28\,000$. Its *condition number* is about $40\,000$, the worst case of that factor. No algorithm can fix this: the problem itself is sensitive. What an algorithm can do is avoid adding sensitivity of its own.`,
      question: {
        type: "choice",
        prompt: "Data are stored to about 16 significant digits. A system has condition number 10¹². Roughly how many digits of its solution can you rely on?",
        options: ["About 4", "About 16", "About 12", "None"],
        explanation: "Up to log₁₀κ = 12 digits can be lost, leaving about 16 − 12 = 4.",
      },
    },
    {
      kind: "formal",
      title: "Factorisation, conditioning and iteration",
      body: md`**LU factorisation.** Gaussian elimination ([[linear-systems]]) records its multipliers $\ell_{ij}$ in a unit lower-triangular $L$ and leaves an upper-triangular $U$, so $A = LU$. Then $Ax = b$ is solved by $Ly = b$ (forward substitution) and $Ux = y$ (back substitution).

| Step | Cost (dense $n\times n$) |
|---|---|
| Factorise $A = LU$ | $\approx \tfrac23 n^3$ operations |
| Each solve with $L$ and $U$ | $\approx 2n^2$ |
| Tridiagonal (Thomas algorithm) | $\approx 8n$ |

**Pivoting.** A small pivot makes large multipliers that magnify round-off. *Partial pivoting* swaps the row with the largest $|a_{ik}|$ into the pivot position, giving $PA = LU$ with every $|\ell_{ij}| \le 1$. With it, elimination is backward stable in practice: the computed $\hat x$ exactly solves a system very close to the given one.

**Condition number.** $\kappa(A) = \|A\|\,\|A^{-1}\|$ (in the 2-norm, $\sigma_{\max}/\sigma_{\min}$; for symmetric positive-definite $A$, $\lambda_{\max}/\lambda_{\min}$). It bounds error amplification:
$$\frac{\|\delta x\|}{\|x\|} \le \kappa(A)\,\frac{\|\delta b\|}{\|b\|}, \qquad \frac{\|x - \hat x\|}{\|x\|} \le \kappa(A)\,\frac{\|b - A\hat x\|}{\|b\|}.$$
Rule of thumb: you lose about $\log_{10}\kappa$ digits. A small residual means a small error only if $\kappa$ is modest.

**Stationary iterations.** Split $A = D + L + U$ (diagonal, strictly lower, strictly upper).
- Jacobi: $x^{(k+1)} = D^{-1}\big(b - (L + U)x^{(k)}\big)$.
- Gauss–Seidel: $(D + L)x^{(k+1)} = b - Ux^{(k)}$, i.e. use each new value at once.
- SOR: take the Gauss–Seidel value and over-relax, $x_i \leftarrow (1-\omega)x_i + \omega\,x_i^{GS}$, $0 < \omega < 2$.

Each has the form $e^{(k+1)} = Te^{(k)}$ for the error, so it converges for every start if and only if the spectral radius $\rho(T) < 1$ ([[eigenvalues]]), and the error shrinks by about $\rho$ per sweep. Strict diagonal dominance guarantees convergence of Jacobi and Gauss–Seidel; symmetric positive definiteness guarantees it for Gauss–Seidel and for SOR with $0 < \omega < 2$. For the consistently ordered matrices of model Poisson problems, $\rho_{GS} = \rho_J^2$ and the best SOR factor is
$$\omega_{\text{opt}} = \frac{2}{1 + \sqrt{1 - \rho_J^2}}, \qquad \rho_{\text{SOR}} = \omega_{\text{opt}} - 1.$$

**Sparsity.** A finite-difference Laplacian on an $N\times N$ grid has $n = N^2$ unknowns but only about 5 non-zeros per row. Storing it densely needs $8n^2$ bytes; elimination on it fills in the band, and iterations exploit the sparsity directly. For it, $\rho_J = \cos(\pi h) \approx 1 - \pi^2h^2/2$, so plain Jacobi needs $O(1/h^2)$ sweeps: the reason for multigrid and Krylov methods such as conjugate gradients.`,
    },
    {
      kind: "visualize",
      title: "Two lines, an uncertain right-hand side, and an iteration",
      simId: "linear-system-conditioning",
      params: { a11: 4, a12: 1, a21: 1, a22: 3, db: 2, method: 1, omega: 1.1, iters: 10 },
      intro: md`The rows $4x + y = 5$ and $x + 3y = 4$ cross at $(1, 1)$. The shaded patch shows every solution you could get if $b$ were uncertain by 2 %. $\kappa_2 = 1.94$, so the patch is small. The amber path is Jacobi from $(0, 0)$: its spectral radius is $\sqrt{1/12} = 0.289$, so each sweep cuts the error by more than a factor of three.`,
      prediction: {
        type: "choice",
        prompt: "Change the matrix to rows (1, 1) and (1, 1.1), nearly parallel lines. With the same 2 % uncertainty in b, how large can the relative error in x become?",
        options: ["About 84 %: κ₂ is about 42, and the patch stretches far along the lines", "Still about 2 %", "About 4 %", "Infinite: the matrix is singular"],
        explanation: "κ₂ ≈ 42, and the corners of the patch reach x = 0.14 and x = 1.86: an amplification of 42, essentially the bound. The determinant is 0.1, not zero.",
      },
      explore: md`Set $a_{11} = a_{12} = a_{21} = 1$ and $a_{22} = 1.1$. The patch becomes a long sliver and the worst amplification matches $\kappa_2$. Jacobi now crawls ($\rho_J = 0.953$): watch the zigzag. Try Gauss–Seidel ($\rho = 0.909$) and SOR with $\omega$ around 1.5. Then make the matrix not diagonally dominant, for example rows $(1, 3)$ and $(2, 1)$: $\rho_J = \sqrt6 > 1$ and the iterations spiral away from a perfectly well-conditioned system. Conditioning is a property of the problem; convergence of an iteration is a property of the method.`,
    },
    {
      kind: "worked",
      title: "Worked example: a tiny pivot",
      problem: md`Solve $\begin{pmatrix} \varepsilon & 1 \\ 1 & 1 \end{pmatrix}\begin{pmatrix} x_1 \\ x_2 \end{pmatrix} = \begin{pmatrix} 1 \\ 2 \end{pmatrix}$ with $\varepsilon = 10^{-20}$ in double precision (about 16 digits), first without and then with pivoting. The exact solution is $x_1 = 1/(1-\varepsilon) \approx 1$, $x_2 = (1 - 2\varepsilon)/(1-\varepsilon) \approx 1$, and $\kappa(A) \approx 2.6$: a perfectly well-conditioned problem.`,
      steps: [
        { label: "No pivoting", body: md`Multiplier $\ell_{21} = 1/\varepsilon = 10^{20}$. Then $u_{22} = 1 - 10^{20}$, which rounds to $-10^{20}$, and the new right-hand side $2 - 10^{20}$ rounds to $-10^{20}$.` },
        { label: "Back substitution", body: md`$x_2 = (-10^{20})/(-10^{20}) = 1$, then $x_1 = (1 - x_2)/\varepsilon = 0/10^{-20} = 0$. Completely wrong: the information in the "1" and "2" was rounded away.` },
        { label: "With partial pivoting", body: md`Swap rows so the pivot is 1: $\ell_{21} = \varepsilon$, $u_{22} = 1 - \varepsilon \to 1$, right-hand side $1 - 2\varepsilon \to 1$. So $x_2 = 1$ and $x_1 = 2 - x_2 = 1$. Correct to full precision.` },
        { label: "Diagnosis", body: md`The problem was well conditioned; the *algorithm* was unstable. A multiplier of $10^{20}$ swamped the other entries. Pivoting keeps $|\ell| \le 1$.` },
      ],
      takeaway: "Ill-conditioning belongs to the problem; instability belongs to the algorithm. Pivoting fixes the second, never the first.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "na-nla-lu" },
    { kind: "independent", title: "On your own", templateIds: ["na-nla-cond", "na-nla-error-amp", "na-nla-jacobi", "na-nla-spectral", "na-nla-sor", "na-nla-sparse", "na-nla-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a linear system is solved on a computer: LU factorisation and its cost, why pivoting is needed, what the condition number tells you, and how and when Jacobi, Gauss–Seidel and SOR converge.",
      keyIdeas: [
        "A = LU from elimination; ⅔n³ to factor, 2n² per solve; reuse for many b",
        "Partial pivoting keeps multipliers ≤ 1 for stability",
        "κ = ‖A‖‖A⁻¹‖; relative error ≤ κ × relative data error; lose log₁₀κ digits",
        "Small residual ≠ small error when κ is large",
        "Jacobi, Gauss–Seidel, SOR converge iff ρ(T) < 1; error falls like ρᵏ",
        "Diagonal dominance or SPD guarantees convergence; ρ_GS = ρ_J² and ω_opt for model problems",
        "Sparse grid matrices: ρ_J = cos πh, O(1/h²) sweeps, hence multigrid and CG",
      ],
      modelAnswer: md`Gaussian elimination factors $A = LU$ in about $\tfrac23n^3$ operations, after which each right-hand side costs two triangular solves of about $n^2$ operations each, so the factors are reused rather than recomputed or replaced by an inverse. Small pivots create large multipliers that amplify round-off, so partial pivoting swaps the largest entry of each column into the pivot position; the result is backward stable. The condition number $\kappa = \|A\|\|A^{-1}\|$ measures the problem's own sensitivity: relative errors in the data can grow by up to $\kappa$ in the solution, so about $\log_{10}\kappa$ digits are lost, and a tiny residual guarantees a small error only when $\kappa$ is modest. For large sparse systems, stationary iterations split $A$ into diagonal and off-diagonal parts: Jacobi uses only old values, Gauss–Seidel uses new values immediately, and SOR over-relaxes. Each converges for every start exactly when the spectral radius of its iteration matrix is below 1, with the error falling by roughly $\rho$ per sweep; diagonal dominance or symmetric positive definiteness guarantees convergence. For model Poisson problems $\rho_{GS} = \rho_J^2$, the best SOR factor is $2/(1+\sqrt{1-\rho_J^2})$, and $\rho_J = \cos\pi h$ makes plain iterations need $O(1/h^2)$ sweeps, which is why multigrid and conjugate gradients are used.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The pressure Poisson equation in [[pressure-velocity-coupling|incompressible solvers]] is a huge sparse system solved every time step, usually by multigrid or preconditioned conjugate gradients, with Jacobi or Gauss–Seidel as the smoother.
- Implicit schemes that escape the [[stability-cfl|CFL limit]] trade a cheap explicit update for a linear solve per step; the tridiagonal Thomas algorithm makes 1-D implicit diffusion as cheap as an explicit step.
- In [[least-squares]] fitting, the normal equations square the condition number; QR factorisation avoids that.
- Newton's method in several variables ([[root-finding]], [[numerical-optimization]]) solves a Jacobian or Hessian system at every step.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["na-nla-lu", "na-nla-error-amp", "na-nla-spectral", "na-nla-poisson-jacobi"], count: 3, pass: 2 / 3 },
  ],
};
