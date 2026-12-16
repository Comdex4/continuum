import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { keepDistinct, paren } from "./na-helpers";

const md = String.raw;

/** a·x² + b·xy + c·y² written with tidy signs and unit coefficients. */
function quadTex(a: number, b: number, c: number): string {
  const terms: [number, string][] = [[a, "x^2"], [b, "xy"], [c, "y^2"]];
  let out = "";
  for (const [k, v] of terms) {
    if (k === 0) continue;
    const mag = Math.abs(k) === 1 ? "" : String(Math.abs(k));
    out += out ? (k < 0 ? ` - ${mag}${v}` : ` + ${mag}${v}`) : `${k < 0 ? "-" : ""}${mag}${v}`;
  }
  return out;
}

export const templates: ProblemTemplate[] = [
  {
    id: "na-opt-gd-step",
    conceptId: "numerical-optimization",
    kind: "standard",
    difficulty: 1,
    context: "one gradient-descent step",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([2, 4, 5]);
      const p = rng.pick([2, 4, 6]);
      const x0 = rng.pick([-1, 0, 1, 2]);
      const y0 = rng.pick([-1, 1, 2]);
      const alpha = rng.pick([0.05, 0.1, 0.2]);
      const askX = rng.pick([true, false]);
      const g = askX ? 2 * a * x0 - p : 2 * b * y0;
      const v0 = askX ? x0 : y0;
      const ans = v0 - alpha * g;
      const name = askX ? "x" : "y";
      return {
        prompt: md`Take one gradient-descent step with step size $\alpha = ${alpha}$ on $f(x, y) = ${a === 1 ? "" : a}x^2 + ${b}y^2 - ${p}x$, starting from $(${x0}, ${y0})$. What is the new $${name}$?`,
        answerLabel: `${name}₁ =`,
        answer: { type: "numeric", value: ans, relTol: 0.002, absTol: 0.001 },
        hints: [md`$\nabla f = (2${a === 1 ? "" : md`\cdot${a}`}x - ${p},\; 2\cdot${b}y)$.`, md`$\mathbf x_1 = \mathbf x_0 - \alpha\nabla f(\mathbf x_0)$: step *against* the gradient.`],
        solution: [md`$\partial f/\partial ${name} = ${fmt(g, 4)}$ at the start.`, md`$${name}_1 = ${v0} - ${alpha}\times${paren(fmt(g, 4))} = ${fmt(ans, 4)}$.`],
        misconceptions: keepDistinct(
          [
            { value: v0 + alpha * g, errorType: "sign", message: "Descent moves against the gradient: subtract α∇f." },
            { value: v0 - g, errorType: "conceptual", message: "Multiply the gradient by the step size α before subtracting it." },
          ],
          ans,
          0.02,
        ).filter((m) => Math.abs((m.value as number) - ans) > 0.01),
      };
    },
  },
  {
    id: "na-opt-step-limit",
    conceptId: "numerical-optimization",
    kind: "standard",
    difficulty: 2,
    context: "largest stable step size",
    generate(rng) {
      let a = rng.pick([0.5, 1, 2, 5, 10]);
      const b = rng.pick([1, 3, 20, 50]);
      if (a === b) a = 2 * b;
      const lmax = 2 * Math.max(a, b);
      const ans = 2 / lmax;
      return {
        prompt: md`Gradient descent with a fixed step $\alpha$ is used on $f(x, y) = ${quadTex(a, 0, b)}$. What is the largest step size for which it converges from every starting point?`,
        answerLabel: "α_max =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`On a quadratic, each Hessian eigendirection evolves on its own: $e_{k+1} = (1 - \alpha\lambda)e_k$.`, md`Stability needs $|1 - \alpha\lambda| < 1$ for every eigenvalue $\lambda$ of the Hessian. Here the Hessian is $\mathrm{diag}(${2 * a}, ${2 * b})$.`],
        solution: [md`Hessian eigenvalues $${2 * a}$ and $${2 * b}$, so $\lambda_{\max} = ${lmax}$.`, md`$\alpha < 2/\lambda_{\max} = ${fmt(ans, 4)}$. The stiffest direction sets the limit, while the flattest one ($\lambda = ${2 * Math.min(a, b)}$) then converges slowly.`],
        misconceptions: keepDistinct(
          [
            { value: 2 / (2 * Math.min(a, b)), errorType: "conceptual", message: "The limit comes from the largest curvature: that is the direction that overshoots first." },
            { value: 2 / Math.max(a, b), errorType: "algebraic", message: "The Hessian of a·x² is 2a, so λ_max = 2·max(a, b)." },
          ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-opt-rate",
    conceptId: "numerical-optimization",
    kind: "standard",
    difficulty: 3,
    context: "iterations for an ill-conditioned quadratic",
    generate(rng) {
      const kappa = rng.pick([10, 50, 100, 1000]);
      const digits = rng.pick([3, 6, 9]);
      const q = (kappa - 1) / (kappa + 1);
      const ans = (digits * Math.LN10) / -Math.log(q);
      const slow = (digits * Math.LN10) / -Math.log(1 - 1 / kappa);
      return {
        prompt: md`A quadratic objective has Hessian eigenvalues with ratio $\kappa = \lambda_{\max}/\lambda_{\min} = ${kappa}$. Gradient descent uses the best fixed step, $\alpha = 2/(\lambda_{\min} + \lambda_{\max})$. About how many iterations does it need to reduce the error by a factor of $10^{${digits}}$?`,
        answerLabel: "iterations ≈",
        answer: { type: "numeric", value: ans, relTol: 0.03 },
        hints: [md`With that step, every error component shrinks by at least the factor $\dfrac{\kappa - 1}{\kappa + 1}$ per iteration.`, md`Solve $\left(\dfrac{\kappa-1}{\kappa+1}\right)^k = 10^{-${digits}}$ for $k$.`],
        solution: [md`$q = ${kappa - 1}/${kappa + 1} = ${fmt(q, 5)}$.`, md`$k = ${digits}\ln 10/(-\ln q) = ${fmt(digits * Math.LN10, 4)}/${fmt(-Math.log(q), 4)} \approx ${fmt(ans, 3)}$, roughly $\tfrac{\kappa}{2}\ln 10^{${digits}}$. The count grows in proportion to $\kappa$: that is why rescaling the variables (preconditioning) or using Newton-type methods matters.`],
        misconceptions: keepDistinct(
          [
            { value: slow, errorType: "assumption", message: "That count uses the contraction 1 − 1/κ of the step α = 1/λ_max. The best fixed step gives (κ − 1)/(κ + 1)." },
            { value: 1, errorType: "conceptual", message: "One step is Newton's method on a quadratic; gradient descent needs many." },
          ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-opt-newton-1d",
    conceptId: "numerical-optimization",
    kind: "standard",
    difficulty: 2,
    context: "Newton's method for a minimum",
    generate(rng) {
      const c = rng.pick([2, 3, 5]);
      const v = rng.pick([
        { tex: md`e^x - ${c}x`, f: (x: number) => Math.exp(x) - c * x, d1: (x: number) => Math.exp(x) - c, d2: (x: number) => Math.exp(x), x0: 0, xmin: Math.log(c), minTex: md`\ln ${c}` },
        { tex: md`\tfrac14x^4 - ${c}x`, f: (x: number) => x ** 4 / 4 - c * x, d1: (x: number) => x ** 3 - c, d2: (x: number) => 3 * x * x, x0: 2, xmin: Math.cbrt(c), minTex: md`\sqrt[3]{${c}}` },
        { tex: md`x - ${c}\ln x`, f: (x: number) => x - c * Math.log(x), d1: (x: number) => 1 - c / x, d2: (x: number) => c / (x * x), x0: 1, xmin: c, minTex: `${c}` },
        { tex: md`\cosh x - ${c}x`, f: (x: number) => Math.cosh(x) - c * x, d1: (x: number) => Math.sinh(x) - c, d2: (x: number) => Math.cosh(x), x0: 1, xmin: Math.asinh(c), minTex: md`\sinh^{-1}${c}` },
      ]);
      const g = v.d1(v.x0);
      const H = v.d2(v.x0);
      const ans = v.x0 - g / H;
      return {
        prompt: md`Take one step of Newton's method for minimising $f(x) = ${v.tex}$, starting from $x_0 = ${v.x0}$. What is $x_1$?`,
        answerLabel: "x₁ =",
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`A minimum is a root of $f'$. Apply Newton–Raphson to $f'$: $x_1 = x_0 - f'(x_0)/f''(x_0)$.`, md`$f'(x_0) = ${fmt(g, 4)}$.`],
        solution: [md`$f'(x_0) = ${fmt(g, 5)}$, $f''(x_0) = ${fmt(H, 5)}$ (positive, so the local quadratic model has a minimum).`, md`$x_1 = ${v.x0} - ${paren(fmt(g, 5))}/${fmt(H, 5)} = ${fmt(ans, 5)}$. The true minimiser is $${v.minTex} = ${fmt(v.xmin, 5)}$.`],
        misconceptions: keepDistinct(
          [
            { value: v.x0 - v.f(v.x0) / g, errorType: "conceptual", message: "That applies Newton to f itself, which looks for a zero of f. A minimum is a zero of f′: use f′/f″." },
            { value: v.x0 - g, errorType: "strategy", message: "That is a gradient step with α = 1. Newton divides the slope by the curvature f″." },
          ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-opt-classify",
    conceptId: "numerical-optimization",
    kind: "standard",
    difficulty: 2,
    context: "classifying a stationary point by its Hessian",
    generate(rng) {
      let a = rng.pick([-3, -2, -1, 1, 2, 3]);
      const b = rng.pick([-4, -2, 1, 3, 5]);
      const c = rng.pick([-2, -1, 1, 2, 4]);
      while (4 * a * c - b * b === 0) a += a > 0 ? 1 : -1;
      const det = 4 * a * c - b * b;
      const kind = det < 0 ? 2 : a > 0 ? 0 : 1;
      const labels = ["A minimum (the Hessian is positive definite)", "A maximum (the Hessian is negative definite)", "A saddle point (the Hessian is indefinite)"];
      const options = [labels[kind], ...labels.filter((_, i) => i !== kind), "Cannot be decided from second derivatives"];
      const fb = [
        "Right.",
        ...[0, 1, 2].filter((i) => i !== kind).map((i) => (i === 0 ? "A minimum needs both Hessian eigenvalues positive: det > 0 and f_xx > 0." : i === 1 ? "A maximum needs both eigenvalues negative: det > 0 and f_xx < 0." : "A saddle needs eigenvalues of opposite signs, i.e. det H < 0.")),
        "With det H ≠ 0 the second-derivative test is decisive.",
      ];
      return {
        prompt: md`The origin is a stationary point of $f(x, y) = ${quadTex(a, b, c)}$. What kind?`,
        answer: { type: "choice", options, correctIndex: 0, optionFeedback: fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`The Hessian is $\begin{pmatrix} 2a & b \\ b & 2c\end{pmatrix}$ with constant entries.`, md`Its eigenvalues have the same sign if $\det H > 0$ (then the sign of $f_{xx}$ decides), opposite signs if $\det H < 0$.`],
        solution: [md`$H = \begin{pmatrix} ${2 * a} & ${b} \\ ${b} & ${2 * c} \end{pmatrix}$, $\det H = ${2 * a}\times${paren(String(2 * c))} - ${paren(String(b))}^2 = ${det}$${det > 0 ? md`, and $f_{xx} = ${2 * a}$` : ""}.`, md`${labels[kind]}. ${kind === 0 ? "The function is convex, so this is the global minimum." : kind === 2 ? "Newton's method, which only looks for ∇f = 0, can converge to a point like this; descent methods move away from it." : "Descent methods move away from it; Newton's method can be attracted to it."}`],
      };
    },
  },
  {
    id: "na-opt-lagrange",
    conceptId: "numerical-optimization",
    kind: "standard",
    difficulty: 3,
    context: "a Lagrange multiplier problem",
    generate(rng) {
      const k = rng.pick([1, 2, 3, 4, 9]);
      const c = rng.pick([2, 3, 4, 6, 10]);
      const askF = rng.pick([true, false]);
      const x = (c * k) / (k + 1);
      const y = c / (k + 1);
      const lam = (2 * c * k) / (k + 1);
      const f = (c * c * k) / (k + 1);
      const ans = askF ? f : lam;
      return {
        prompt: md`Minimise $f(x, y) = x^2 + ${k === 1 ? "" : k}y^2$ subject to $x + y = ${c}$. ${askF ? "What is the minimum value of $f$?" : md`What is the Lagrange multiplier $\lambda$ in $\nabla f = \lambda\nabla g$, $g = x + y$?`}`,
        answerLabel: askF ? "f_min =" : "λ =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`At the constrained minimum the contours of $f$ touch the line: $\nabla f = \lambda\nabla g$, i.e. $2x = \lambda$ and $${2 * k}y = \lambda$.`, md`So $x = \lambda/2$, $y = \lambda/${2 * k}$; substitute into $x + y = ${c}$.`],
        solution: [
          md`$\lambda\left(\tfrac12 + \tfrac1{${2 * k}}\right) = ${c}$ gives $\lambda = ${fmt(lam, 5)}$, so $x = ${fmt(x, 5)}$, $y = ${fmt(y, 5)}$.`,
          md`$f_{\min} = ${fmt(x, 5)}^2 + ${k}\times${fmt(y, 5)}^2 = ${fmt(f, 5)}$.`,
          md`Meaning of $\lambda$: $df_{\min}/dc = \lambda$. Raising the constraint level from ${c} to ${c + 0.1} would raise the minimum by about $0.1\lambda = ${fmt(0.1 * lam, 3)}$.`,
        ],
        misconceptions: keepDistinct(
          askF
            ? [
                { value: (c / 2) ** 2 * (1 + k), errorType: "assumption", message: "Splitting x + y equally ignores the weights: the cheaper variable (x) should carry more." },
                { value: lam, errorType: "conceptual", message: "That is λ, the sensitivity of the minimum to the constraint, not the minimum itself." },
              ]
            : [
                { value: lam / 2, errorType: "algebraic", message: "∂f/∂x = 2x, so λ = 2x, not x." },
                { value: f, errorType: "conceptual", message: "That is the minimum value of f; λ is the ratio ∇f/∇g there." },
              ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-opt-concept",
    conceptId: "numerical-optimization",
    kind: "conceptual",
    difficulty: 2,
    context: "convexity, steps and constraints",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why is convexity so valuable in optimisation?",
          options: ["Every local minimum of a convex function is a global minimum, so a descent method cannot get stuck in the wrong valley", "Convex functions have no minimum", "Gradient descent needs no step-size choice on convex functions", "Convex functions are always quadratic"],
          fb: ["Right, and for strictly convex functions the minimiser is unique.", "Strictly convex functions bounded below on a closed domain have a minimum; many have exactly one.", "The step size still has to respect the curvature (α < 2/λ_max for a quadratic).", "Quadratics with positive-definite Hessians are one example; e^x and |x| are others."],
        },
        {
          prompt: "Gradient descent zigzags slowly down a long narrow valley. What is the underlying cause?",
          options: ["The Hessian is ill-conditioned: the step that is stable across the valley is tiny along it", "The gradient is computed inaccurately", "The function is not differentiable", "The step size is too small in every direction"],
          fb: ["Right. Rescaling variables (preconditioning) or using curvature information (Newton, quasi-Newton, conjugate gradients) cures it.", "Even exact gradients zigzag on ill-conditioned problems.", "The Rosenbrock valley is perfectly smooth.", "Across the valley it is already near the stability limit; along it, it is too small."],
        },
        {
          prompt: "Pure Newton's method for minimisation can converge to a saddle point or a maximum. Why?",
          options: ["It only seeks ∇f = 0, and its step points downhill only if the Hessian is positive definite", "Round-off error", "Newton's method always finds the global minimum", "Because it uses a line search"],
          fb: ["Right. Practical codes add a line search or trust region and modify an indefinite Hessian.", "It happens in exact arithmetic too.", "It finds stationary points near its start, of any kind.", "Pure Newton has no line search; adding one is part of the cure."],
        },
        {
          prompt: "At the minimum of f subject to g(x, y) = c, the multiplier is λ = 3. What does that tell you?",
          options: ["Increasing c by a small δ changes the constrained minimum by about 3δ", "The minimum value of f is 3", "The constraint is not active", "The gradient of f is zero there"],
          fb: ["Right: λ = df_min/dc, the 'shadow price' of the constraint.", "λ is a sensitivity, not the value of f.", "A non-zero multiplier means the constraint is pushing back.", "At a constrained minimum ∇f = λ∇g, which is not zero here."],
        },
        {
          prompt: "What does a backtracking (Armijo) line search do?",
          options: ["Starts with a trial step and shrinks it until f decreases by a guaranteed fraction of what the slope predicts", "Finds the exact minimum along the search direction", "Moves back to the previous iterate whenever f increases", "Chooses the step from the Hessian"],
          fb: ["Right. It makes descent methods robust without knowing the curvature in advance.", "Exact line searches are rarely worth their cost; sufficient decrease is enough.", "It shortens the step; it does not undo iterations.", "It uses only function values and the slope."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what the Hessian (curvature) tells each method, and what a constraint does to the condition ∇f = 0."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "na-opt-fit-rate",
    conceptId: "numerical-optimization",
    kind: "transfer",
    difficulty: 4,
    context: "learning rate for fitting a line by gradient descent",
    alsoExercises: ["least-squares", "eigenvalues"],
    generate(rng) {
      const xs = rng.pick([[0, 1, 2, 3, 4], [1, 2, 3, 4, 5, 6], [-2, -1, 0, 1, 2], [10, 20, 30, 40], [0, 0.5, 1, 1.5, 2]]);
      const n = xs.length;
      const sx = xs.reduce((s, v) => s + v, 0);
      const sxx = xs.reduce((s, v) => s + v * v, 0);
      const mid = (n + sxx) / 2;
      const rad = Math.sqrt(((n - sxx) / 2) ** 2 + sx * sx);
      const lmax = 2 * (mid + rad);
      const lmin = 2 * (mid - rad);
      const ans = 2 / lmax;
      return {
        prompt: md`A straight line $y = a + bx$ is fitted to data at $x = ${xs.join(", ")}$ by running gradient descent on the sum of squared residuals $S(a, b) = \sum_i (a + bx_i - y_i)^2$. What is the largest fixed step size (learning rate) for which gradient descent converges, whatever the $y$ values?`,
        answerLabel: "α_max =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [
          md`$S$ is quadratic in $(a, b)$ with constant Hessian $H = 2\begin{pmatrix} n & \sum x_i \\ \sum x_i & \sum x_i^2 \end{pmatrix}$, independent of the $y$ values.`,
          md`Stable iff $\alpha < 2/\lambda_{\max}(H)$.`,
        ],
        solution: [
          md`$n = ${n}$, $\sum x_i = ${fmt(sx, 4)}$, $\sum x_i^2 = ${fmt(sxx, 4)}$, so $H = 2\begin{pmatrix} ${n} & ${fmt(sx, 4)} \\ ${fmt(sx, 4)} & ${fmt(sxx, 4)} \end{pmatrix}$ with eigenvalues $${fmt(lmax, 4)}$ and $${fmt(lmin, 4)}$.`,
          md`$\alpha_{\max} = 2/${fmt(lmax, 4)} = ${fmt(ans, 3)}$.`,
          md`The condition number is $\kappa = ${fmt(lmax / lmin, 3)}$, so even at the best step convergence takes on the order of $\kappa$ iterations. ${Math.abs(sx) > 1e-9 ? "Centring the data (subtracting the mean of x) makes H diagonal and κ much smaller: the [[least-squares]] fit is unchanged, but gradient descent converges far faster." : "Here the x values are already centred, so H is diagonal and well scaled."}`,
        ],
        misconceptions: keepDistinct(
          [
            { value: 2 / lmin, errorType: "conceptual", message: "The limit is set by the largest Hessian eigenvalue, the stiffest direction." },
            { value: 1 / (mid + rad), errorType: "algebraic", message: "Don't forget the factor 2 in the Hessian of a sum of squares." },
          ],
          ans,
        ),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "numerical-optimization",
  minutes: 50,
  objective: "Minimise functions numerically: choose a stable gradient-descent step from the curvature, use Newton's method and know when it misleads, read convexity from the Hessian, and handle equality constraints with Lagrange multipliers.",
  stages: [
    {
      kind: "motivation",
      title: "Finding the bottom of the valley",
      body: md`Fitting a model to data, training a neural network, designing an airfoil for least drag, finding the equilibrium shape of a structure, or the state estimate that best matches measurements: each is the minimisation of some function. Often there are millions of variables and no formula for the answer, only the ability to evaluate the function and its gradient. Numerical optimisation is the art of walking downhill efficiently: how big a step to take, which direction to step in, how to tell a true minimum from a saddle, and how to respect constraints such as a fixed lift or a budget.`,
    },
    {
      kind: "intuition",
      title: "Downhill, but not too far",
      body: md`The [[gradient]] points uphill, so $-\nabla f$ is the direction of steepest descent. Take a small step that way and $f$ decreases. Take too large a step and you overshoot the valley floor and land higher on the other side: in a steep direction the overshoot grows each time and the iteration blows up.

Picture a long, narrow valley. Across it the walls are steep, so the step must be small to stay stable; along it the floor is nearly flat, so a small step makes painfully slow progress. Gradient descent zigzags from wall to wall while creeping along. Newton's method fixes this by using the curvature (the Hessian) to rescale each direction, jumping straight to the bottom of the local quadratic bowl.`,
      question: {
        type: "choice",
        prompt: "Gradient descent on f(x) = 5x² (so f″ = 10) uses a fixed step α = 0.3. What happens?",
        options: ["It diverges: each step multiplies the error by 1 − 0.3 × 10 = −2", "It converges, because every step goes downhill", "It converges in one step", "It stops moving"],
        explanation: "x ← x − α·10x = (1 − 10α)x = −2x. Stability needs α < 2/10 = 0.2.",
      },
    },
    {
      kind: "formal",
      title: "Gradient descent, Newton, convexity and constraints",
      body: md`**Gradient descent.** $\mathbf x_{k+1} = \mathbf x_k - \alpha\nabla f(\mathbf x_k)$. Near a minimum $f \approx f^* + \tfrac12\mathbf e^{\mathsf T}H\mathbf e$, so the error obeys $\mathbf e_{k+1} = (I - \alpha H)\mathbf e_k$. Along each eigenvector of the Hessian $H$ with eigenvalue $\lambda$ ([[eigenvalues]]) the error is multiplied by $1 - \alpha\lambda$ per step. Hence
$$0 < \alpha < \frac{2}{\lambda_{\max}}$$
is required for convergence. The best fixed step $\alpha = 2/(\lambda_{\min} + \lambda_{\max})$ gives contraction $\dfrac{\kappa - 1}{\kappa + 1}$ per step with $\kappa = \lambda_{\max}/\lambda_{\min}$, so about $\tfrac{\kappa}{2}\ln(1/\varepsilon)$ steps reduce the error by $\varepsilon$.

**Line search.** Rather than fix $\alpha$, try a step and shrink it until $f$ falls by a set fraction of what the slope predicts, $f(\mathbf x - t\nabla f) \le f(\mathbf x) - c\,t|\nabla f|^2$ (Armijo backtracking, typically $c = 10^{-4}$).

**Newton's method.** A minimum is a root of $\nabla f$, so apply [[root-finding|Newton–Raphson]] to the gradient:
$$H(\mathbf x_k)\,\mathbf s_k = -\nabla f(\mathbf x_k), \qquad \mathbf x_{k+1} = \mathbf x_k + \mathbf s_k.$$
It minimises a quadratic exactly in one step and converges quadratically near a minimum where $H$ is positive definite. But it only seeks $\nabla f = 0$: where $H$ is not positive definite its step need not go downhill, and it can land on a saddle or a maximum. Practical versions add a line search or trust region; quasi-Newton methods (BFGS) build an approximate $H$ from gradients.

**Convexity.** $f$ is convex if its Hessian is positive semidefinite everywhere. Then every local minimum is global, and if $H$ is positive definite the minimiser is unique. At a stationary point the Hessian eigenvalues classify it:

| Eigenvalues of $H$ | Stationary point |
|---|---|
| all positive | minimum |
| all negative | maximum |
| mixed signs | saddle |

**Equality constraints.** To minimise $f$ subject to $g(\mathbf x) = c$, note that at the optimum you cannot move along the constraint and decrease $f$, so the contours of $f$ touch the constraint surface:
$$\nabla f = \lambda\nabla g, \qquad g(\mathbf x) = c.$$
The multiplier has a meaning: $\lambda = df_{\min}/dc$, the rate at which the optimum changes as the constraint is relaxed. Inequality constraints add the Karush–Kuhn–Tucker conditions ($\lambda \ge 0$, and $\lambda = 0$ for constraints that are not active).`,
    },
    {
      kind: "visualize",
      title: "Paths across a contour map",
      simId: "gradient-descent-contour",
      params: { obj: 0, kappa: 10, method: 0, la: -1, steps: 30, sx: -2.5, sy: 1.5, con: 0 },
      intro: md`Gradient descent with $\alpha = 0.1$ on the stretched bowl $f = \tfrac12(x^2 + 10y^2)$, whose Hessian eigenvalues are 1 and 10. This step happens to be exactly $1/\lambda_{\max}$, so the steep $y$-error is wiped out in one step, but the shallow $x$-error only shrinks by $1 - 0.1 = 0.9$ per step: after 30 steps $x$ is still $-0.106$, and it takes 140 steps to bring $|\nabla f|$ below $10^{-6}$.`,
      prediction: {
        type: "choice",
        prompt: "The step is raised from α = 0.1 to α = 0.25. What will the path do?",
        options: ["Bounce across the valley with growing amplitude and blow up, because 0.25 > 2/10", "Converge about two and a half times faster", "Converge in one step", "Converge, but zigzag a little more"],
        explanation: "In the y-direction the error is multiplied by 1 − 0.25 × 10 = −1.5 each step. Any α above 2/λ_max = 0.2 is unstable, however well it does in x.",
      },
      explore: md`Slide $\alpha$ up and find the edge of stability at 0.2. Close to the best fixed step, $2/11 \approx 0.18$, it needs 76 steps. Switch to backtracking (about 60 steps here) and to Newton (one step: the bowl is exactly quadratic). Raise $\kappa$ to 50 and watch fixed-step descent slow to a crawl. On Rosenbrock's banana-shaped valley, backtracking descent from $(-1.2, 1)$ is still short of $(1, 1)$ after 300 steps, while Newton gets there in 6. On the double well, start Newton at $(0.3, 1.2)$: it converges to the *saddle* at the origin, where the Hessian readout shows mixed signs, while backtracking descent finds the minimum at $(1, 0)$. Finally switch on the constraint $x + y = 1$ on the bowl and check that $\nabla f$ and $\nabla g$ are parallel at the constrained minimum, $\lambda = \kappa/(1+\kappa)$.`,
    },
    {
      kind: "worked",
      title: "Worked example: a bowl, three ways",
      problem: md`Minimise $f(x, y) = (x - 1)^2 + 2(y - 1)^2$: by gradient descent from $(0, 0)$ with $\alpha = 0.25$, by Newton's method, and subject to the constraint $x + y = 1$.`,
      steps: [
        { label: "Gradient and Hessian", body: md`$\nabla f = (2x - 2,\; 4y - 4)$, $H = \mathrm{diag}(2, 4)$. $H$ is positive definite, so $f$ is convex with its only minimum at $(1, 1)$. Stability needs $\alpha < 2/4 = 0.5$.` },
        { label: "Gradient descent", body: md`$\mathbf x_1 = (0, 0) - 0.25\,(-2, -4) = (0.5, 1)$. The $y$-error vanished (factor $1 - 0.25\times4 = 0$); the $x$-error halves each step (factor $1 - 0.25\times2 = 0.5$): $0.5, 0.75, 0.875, \dots$` },
        { label: "Newton", body: md`$\mathbf s = -H^{-1}\nabla f = -(\tfrac{-2}{2}, \tfrac{-4}{4}) = (1, 1)$, so one step lands on $(1, 1)$ exactly, as it must for a quadratic.` },
        { label: "With the constraint", body: md`$\nabla f = \lambda\nabla g$ with $g = x + y$: $2x - 2 = \lambda$, $4y - 4 = \lambda$, so $x = 1 + \lambda/2$, $y = 1 + \lambda/4$. Then $x + y = 1$ gives $\lambda = -4/3$, $x = 1/3$, $y = 2/3$, and $f = 4/9 + 2/9 = 2/3$.` },
        { label: "Read the multiplier", body: md`$\lambda = df_{\min}/dc = -4/3$: relaxing the constraint to $x + y = 1.1$ lowers the minimum by about $0.13$, since it moves the line towards the unconstrained minimum at $(1, 1)$.` },
      ],
      takeaway: "The Hessian sets the stable step, makes Newton exact on quadratics, and certifies convexity; a constraint replaces ∇f = 0 by ∇f = λ∇g.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "na-opt-gd-step" },
    { kind: "independent", title: "On your own", templateIds: ["na-opt-step-limit", "na-opt-rate", "na-opt-newton-1d", "na-opt-classify", "na-opt-lagrange", "na-opt-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain gradient descent and its step-size limit, why it is slow on ill-conditioned problems, how Newton's method differs and when it misleads, what convexity guarantees, and how Lagrange multipliers handle a constraint.",
      keyIdeas: [
        "x ← x − α∇f; error multiplied by 1 − αλ along each Hessian eigenvector",
        "Stable for α < 2/λ_max; contraction (κ − 1)/(κ + 1) at best; iterations ∝ κ",
        "Line search (Armijo) picks steps adaptively",
        "Newton: solve H s = −∇f; exact for quadratics; quadratic convergence near a minimum",
        "Newton can converge to saddles or maxima if H is not positive definite",
        "Convex (H positive semidefinite): local minimum = global minimum",
        "Constraint: ∇f = λ∇g, and λ = df_min/dc",
      ],
      modelAnswer: md`Gradient descent steps against the gradient, $\mathbf x \leftarrow \mathbf x - \alpha\nabla f$. Near a minimum the error is multiplied by $1 - \alpha\lambda$ along each eigenvector of the Hessian, so the step must satisfy $\alpha < 2/\lambda_{\max}$; the flattest direction then shrinks only by about $1 - \lambda_{\min}/\lambda_{\max}$, and with the best fixed step the contraction is $(\kappa-1)/(\kappa+1)$, so the iteration count grows in proportion to the condition number. That is the zigzag down a narrow valley. Line searches choose the step adaptively. Newton's method applies Newton–Raphson to $\nabla f$, solving $H\mathbf s = -\nabla f$; it minimises a quadratic in one step and converges quadratically near a minimum with positive-definite Hessian, but because it only looks for stationary points it can be drawn to saddles or maxima unless safeguarded. If $f$ is convex (Hessian positive semidefinite everywhere), any local minimum is global. For a constraint $g = c$, the minimum occurs where the contours of $f$ touch the constraint, $\nabla f = \lambda\nabla g$, and the multiplier $\lambda$ equals the sensitivity $df_{\min}/dc$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[least-squares|Least-squares fitting]] is the minimisation of a convex quadratic; gradient descent on it is how linear models are trained at scale, and the "learning rate" limit is exactly $2/\lambda_{\max}$.
- Aerodynamic shape optimisation minimises drag subject to lift and thickness constraints, with gradients from adjoint CFD solutions, and Lagrange multipliers price each constraint.
- The steady state of a [[pressure-velocity-coupling|pressure-correction]] solver, or of any implicit [[numerical-linear-algebra|linear solve]] with a symmetric positive-definite matrix, is the minimum of an energy: conjugate gradients is an optimisation method in disguise.
- The Hessian test for minima, maxima and saddles is the same eigenvalue analysis that classifies equilibria of [[ode-systems|ODE systems]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["na-opt-step-limit", "na-opt-newton-1d", "na-opt-lagrange", "na-opt-fit-rate"], count: 3, pass: 2 / 3 },
  ],
};
