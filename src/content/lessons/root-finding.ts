import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { keepDistinct, sigRound } from "./na-helpers";

const md = String.raw;

/** Steps of bisection until a bracket of width L is no wider than tol. */
function bisectionSteps(L: number, tol: number): number {
  let n = 0;
  while (L / 2 ** n > tol) n++;
  return n;
}

/** Colebrook friction factor by fixed-point iteration on x = 1/√f. */
function colebrook(Re: number, rel: number): { f: number; xs: number[] } {
  let x = 1 / Math.sqrt(0.02);
  const xs = [x];
  for (let k = 0; k < 60; k++) {
    const nx = -2 * Math.log10(rel / 3.7 + (2.51 * x) / Re);
    xs.push(nx);
    if (Math.abs(nx - x) < 1e-13) {
      x = nx;
      break;
    }
    x = nx;
  }
  return { f: 1 / (x * x), xs };
}

interface Fn1 {
  tex: string;
  f: (x: number) => number;
  df: (x: number) => number;
}

function pickFn(rng: { pick<T>(a: readonly T[]): T }) {
  const c = rng.pick([2, 3, 5, 7, 10]);
  return rng.pick<{ fn: Fn1; x0: number; x1: number }>([
    { fn: { tex: md`x^2 - ${c}`, f: (x) => x * x - c, df: (x) => 2 * x }, x0: Math.round(Math.sqrt(c)) + 1, x1: Math.round(Math.sqrt(c)) },
    { fn: { tex: md`x^3 - ${c}`, f: (x) => x ** 3 - c, df: (x) => 3 * x * x }, x0: 2, x1: 1.5 },
    { fn: { tex: md`e^x - ${c}`, f: (x) => Math.exp(x) - c, df: (x) => Math.exp(x) }, x0: 2, x1: 1.5 },
    { fn: { tex: md`\cos x - x`, f: (x) => Math.cos(x) - x, df: (x) => -Math.sin(x) - 1 }, x0: 1, x1: 0.5 },
    { fn: { tex: md`x^3 - 2x - 5`, f: (x) => x ** 3 - 2 * x - 5, df: (x) => 3 * x * x - 2 }, x0: 3, x1: 2 },
  ]);
}

export const templates: ProblemTemplate[] = [
  {
    id: "na-root-bisect-count",
    conceptId: "root-finding",
    kind: "standard",
    difficulty: 1,
    context: "how many bisection steps",
    generate(rng) {
      const { a, b } = rng.pick([{ a: 0, b: 1 }, { a: 1, b: 2 }, { a: 2, b: 4 }, { a: -3, b: 2 }, { a: 0, b: 10 }]);
      const tol = rng.pick([1e-3, 1e-4, 5e-5, 1e-6, 1e-8]);
      const L = b - a;
      const n = bisectionSteps(L, tol);
      const tolTex = fmt(tol, 2);
      return {
        prompt: md`A continuous function changes sign between $a = ${a}$ and $b = ${b}$. Bisection halves the bracket at every step. How many steps are needed before the bracket is no wider than $${tolTex}$?`,
        answerLabel: "steps n =",
        answer: { type: "numeric", value: n, absTol: 0 },
        hints: [md`After $n$ steps the bracket is $(b - a)/2^n$ wide.`, md`Solve $(b-a)/2^n \le ${tolTex}$: $n \ge \log_2\!\big((b-a)/${tolTex}\big)$, then round up.`],
        solution: [
          md`$\log_2(${L}/${tolTex}) = \ln(${fmt(L / tol, 4)})/\ln 2 = ${fmt(Math.log2(L / tol), 4)}$.`,
          md`Round up: $n = ${n}$ (width $${fmt(L / 2 ** n, 3)}$). Bisection gains one binary digit per step, about one decimal digit every 3.3 steps, whatever the function.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: Math.ceil(Math.log10(L / tol)), errorType: "conceptual", message: "Each step halves the bracket, so the logarithm is base 2, not base 10." },
            { value: Math.ceil(Math.log(L / tol)), errorType: "conceptual", message: "Each step halves the bracket, so the logarithm is base 2, not the natural logarithm." },
          ],
          n,
        ),
      };
    },
  },
  {
    id: "na-root-newton-step",
    conceptId: "root-finding",
    kind: "standard",
    difficulty: 2,
    context: "one Newton–Raphson step",
    generate(rng) {
      const { fn, x0 } = pickFn(rng);
      const f0 = fn.f(x0);
      const d0 = fn.df(x0);
      const x1 = x0 - f0 / d0;
      return {
        prompt: md`Take one Newton–Raphson step for $f(x) = ${fn.tex}$ from $x_0 = ${x0}$. What is $x_1$?`,
        answerLabel: "x₁ =",
        answer: { type: "numeric", value: x1, relTol: 0.001 },
        hints: [md`$x_1 = x_0 - f(x_0)/f'(x_0)$: follow the tangent at $x_0$ down to the axis.`, md`Here $f(x_0) = ${fmt(f0, 5)}$.`],
        solution: [md`$f(x_0) = ${fmt(f0, 6)}$ and $f'(x_0) = ${fmt(d0, 6)}$.`, md`$x_1 = ${x0} - \dfrac{${fmt(f0, 6)}}{${fmt(d0, 6)}} = ${fmt(x1, 6)}$.`],
        misconceptions: keepDistinct(
          [
            { value: x0 + f0 / d0, errorType: "sign", message: "Newton subtracts f/f′: the step moves towards where the tangent crosses zero." },
            { value: x0 - d0 / f0, errorType: "algebraic", message: "The step is f(x₀)/f′(x₀), not f′(x₀)/f(x₀)." },
          ],
          x1,
        ),
      };
    },
  },
  {
    id: "na-root-secant-step",
    conceptId: "root-finding",
    kind: "standard",
    difficulty: 2,
    context: "one secant step",
    generate(rng) {
      const { fn, x0, x1 } = pickFn(rng);
      const f0 = fn.f(x0);
      const f1 = fn.f(x1);
      const x2 = x1 - (f1 * (x1 - x0)) / (f1 - f0);
      return {
        prompt: md`Take one secant step for $f(x) = ${fn.tex}$ from $x_0 = ${x0}$ and $x_1 = ${x1}$. What is $x_2$?`,
        answerLabel: "x₂ =",
        answer: { type: "numeric", value: x2, relTol: 0.001 },
        hints: [md`Draw the straight line through $(x_0, f(x_0))$ and $(x_1, f(x_1))$ and find where it crosses zero.`, md`$x_2 = x_1 - f(x_1)\,\dfrac{x_1 - x_0}{f(x_1) - f(x_0)}$.`],
        solution: [
          md`$f(x_0) = ${fmt(f0, 6)}$, $f(x_1) = ${fmt(f1, 6)}$, so the secant slope is $${fmt((f1 - f0) / (x1 - x0), 6)}$.`,
          md`$x_2 = ${x1} - \dfrac{${fmt(f1, 6)}}{${fmt((f1 - f0) / (x1 - x0), 6)}} = ${fmt(x2, 6)}$. It is Newton's step with the derivative replaced by this slope, so no derivative is needed.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: x1 + (f1 * (x1 - x0)) / (f1 - f0), errorType: "sign", message: "Subtract the correction: the new point is where the secant line crosses zero." },
            { value: 0.5 * (x0 + x1), errorType: "conceptual", message: "That is a bisection midpoint. The secant method follows the line through the two points." },
          ],
          x2,
        ),
      };
    },
  },
  {
    id: "na-root-order",
    conceptId: "root-finding",
    kind: "standard",
    difficulty: 3,
    context: "estimating the order of convergence",
    generate(rng) {
      const { p, C, name } = rng.pick([
        { p: 1, C: rng.pick([0.3, 0.5, 0.7]), name: "a linearly convergent method such as bisection or Newton at a double root" },
        { p: 1.618, C: rng.pick([0.4, 0.8, 1.5]), name: "the secant method, whose order is the golden ratio 1.618" },
        { p: 2, C: rng.pick([0.3, 0.6, 2]), name: "Newton's method at a simple root" },
        { p: 3, C: rng.pick([0.5, 1, 4]), name: "a third-order method such as Halley's" },
      ]);
      const e0 = rng.pick([0.1, 0.05, 0.08]);
      const e1 = sigRound(C * e0 ** p, 3);
      const e2 = sigRound(C * e1 ** p, 3);
      const est = Math.log(e2 / e1) / Math.log(e1 / e0);
      return {
        prompt: md`Three successive errors of an iteration are $e_0 = ${fmt(e0, 3)}$, $e_1 = ${fmt(e1, 3)}$ and $e_2 = ${fmt(e2, 3)}$. Estimate the order of convergence $p$, assuming $e_{k+1} \approx C e_k^{\,p}$.`,
        answerLabel: "p ≈",
        answer: { type: "numeric", value: est, relTol: 0.03 },
        hints: [md`Divide $e_2 \approx Ce_1^p$ by $e_1 \approx Ce_0^p$ to eliminate $C$.`, md`$p \approx \dfrac{\ln(e_2/e_1)}{\ln(e_1/e_0)}$.`],
        solution: [md`$p \approx \dfrac{\ln(${fmt(e2, 3)}/${fmt(e1, 3)})}{\ln(${fmt(e1, 3)}/${fmt(e0, 3)})} = \dfrac{${fmt(Math.log(e2 / e1), 4)}}{${fmt(Math.log(e1 / e0), 4)}} = ${fmt(est, 3)}$.`, md`That is consistent with ${name}.`],
        misconceptions: keepDistinct([{ value: e2 / e1, errorType: "conceptual", message: "e₂/e₁ is the error ratio per step. The order compares how that ratio changes: take logarithms of two successive ratios." }], est, 0.06),
      };
    },
  },
  {
    id: "na-root-newton-error",
    conceptId: "root-finding",
    kind: "standard",
    difficulty: 3,
    context: "predicting Newton's error",
    generate(rng) {
      const c = rng.pick([2, 3, 5, 10, 20]);
      const e0 = rng.pick([0.2, 0.1, 0.05]);
      const r = Math.sqrt(c);
      const M = 1 / (2 * r);
      const e1 = M * e0 * e0;
      const e2 = M * e1 * e1;
      return {
        prompt: md`Newton's method is used on $f(x) = x^2 - ${c}$, whose root is $\sqrt{${c}}$. Near a simple root its error obeys $e_{k+1} \approx M e_k^2$ with $M = \left|\dfrac{f''(r)}{2f'(r)}\right|$. If the starting error is $e_0 = ${e0}$, estimate the error after two steps with this model.`,
        answerLabel: "e₂ ≈",
        answer: { type: "numeric", value: e2, relTol: 0.02 },
        hints: [md`Here $f' = 2x$ and $f'' = 2$, so $M = 1/(2\sqrt{${c}})$.`, md`Apply the model twice: $e_1 = Me_0^2$, then $e_2 = Me_1^2$.`],
        solution: [md`$M = 1/(2\sqrt{${c}}) = ${fmt(M, 4)}$.`, md`$e_1 = ${fmt(M, 4)}\times${e0}^2 = ${fmt(e1, 3)}$, and $e_2 = ${fmt(M, 4)}\times(${fmt(e1, 3)})^2 = ${fmt(e2, 3)}$.`, "The number of correct digits roughly doubles each step: that is quadratic convergence."],
        misconceptions: keepDistinct(
          [
            { value: e1, errorType: "conceptual", message: "That is the error after one step. Apply the model again to the new error." },
            { value: e0 / 4, errorType: "conceptual", message: "Halving each step is linear convergence (bisection). Newton squares the error." },
            { value: M * M * e0 * e0, errorType: "algebraic", message: "e₂ = M·e₁² = M·(M·e₀²)² = M³e₀⁴." },
          ],
          e2,
        ),
      };
    },
  },
  {
    id: "na-root-concept",
    conceptId: "root-finding",
    kind: "conceptual",
    difficulty: 2,
    context: "failure modes and choices",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Newton's method is applied to f(x) = (x − 1)², which touches zero at x = 1 without crossing. What happens?",
          options: ["It converges, but only linearly: the error halves each step", "It converges quadratically, as usual", "It cannot start because f has no sign change", "It diverges"],
          fb: ["Right. At a root of multiplicity m, Newton's error shrinks by (m − 1)/m per step; here ½. Bisection is the method that cannot start.", "Quadratic convergence needs a simple root, where f′(r) ≠ 0.", "That is bisection's limitation, not Newton's.", "From any start it moves halfway to 1 each step."],
        },
        {
          prompt: "Why do robust library routines such as Brent's method (scipy.optimize.brentq) combine bisection with secant-type steps?",
          options: ["Bisection guarantees convergence inside a bracket; the fast steps are used only when they stay in it", "Bisection is faster than the secant method", "The secant method needs a derivative", "Combining them gives fourth-order convergence"],
          fb: ["Right: safety from the bracket, speed from interpolation.", "Bisection is linear; secant steps are of order 1.618.", "The secant method needs no derivative; that is its point.", "The speed is superlinear, not fourth order."],
        },
        {
          prompt: "An iteration stops when |f(x)| < 10⁻¹⁰. Why can the error in x still be large?",
          options: ["If f is very flat near the root, a tiny residual allows a large error |x − r| ≈ |f(x)/f′(r)|", "A small residual always means a small error", "Floating-point numbers cannot store 10⁻¹⁰", "Because the root is irrational"],
          fb: ["Right. Check the step size |xₖ₊₁ − xₖ| as well as the residual.", "Only when |f′| is not small: the error is about the residual divided by the slope.", "Doubles go down to about 10⁻³⁰⁸.", "Irrational roots are approximated to full precision routinely."],
        },
        {
          prompt: "Newton's method on x³ − 2x + 2 starting from x₀ = 0 gives 0, 1, 0, 1, … Why?",
          options: ["Each tangent lands exactly on the starting point of the other: the iteration is trapped in a 2-cycle", "Round-off error", "The function has no real root", "Newton's method only works for quadratics"],
          fb: ["Right. Newton's convergence is only local; a different start (or a safeguard) is needed. The real root is near −1.769.", "The cycle is exact, not a round-off effect.", "It has one real root, near −1.769.", "It works for any smooth function, near a simple root."],
        },
        {
          prompt: "Each secant step needs one new value of f; each Newton step needs f and f′. If f′ costs as much as f, which is usually faster per unit of work?",
          options: ["The secant method: order 1.618 per evaluation beats Newton's √2 ≈ 1.41 per evaluation", "Newton, because quadratic beats 1.618", "They are always equal", "Bisection"],
          fb: ["Right. That is why the secant method is popular when derivatives are expensive.", "Per step, yes; per function evaluation, Newton's effective order is 2^(1/2).", "Their costs and orders differ.", "Bisection is the slowest of the three."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what each method assumes: a sign change, a non-zero slope, or a start close enough to the root."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "na-root-colebrook",
    conceptId: "root-finding",
    kind: "transfer",
    difficulty: 4,
    context: "pipe friction factor from the Colebrook equation",
    alsoExercises: ["reynolds-number"],
    generate(rng) {
      const Re = rng.pick([2e4, 5e4, 1e5, 3e5, 1e6]);
      const rel = rng.pick([0, 1e-4, 5e-4, 1e-3, 5e-3]);
      const { f, xs } = colebrook(Re, rel);
      const smooth = colebrook(Re, 0).f;
      const xr = 1 / Math.sqrt(f);
      const rate = ((2 / Math.LN10) * (2.51 / Re)) / (rel / 3.7 + (2.51 * xr) / Re);
      const shown = xs.slice(0, 4).map((x) => fmt(x, 5)).join(", ");
      return {
        prompt: md`Turbulent pipe flow at $Re = ${fmt(Re, 3)}$ with relative roughness $\varepsilon/D = ${rel === 0 ? "0" : fmt(rel, 2)}$. The Darcy friction factor $f$ satisfies the Colebrook equation $$\frac{1}{\sqrt f} = -2\log_{10}\!\left(\frac{\varepsilon/D}{3.7} + \frac{2.51}{Re\sqrt f}\right),$$ which cannot be solved for $f$ algebraically. Solve it numerically and give $f$.`,
        answerLabel: "f =",
        answer: { type: "numeric", value: f, relTol: 0.01 },
        hints: [
          md`Let $x = 1/\sqrt f$. Then $x = -2\log_{10}\!\big(\varepsilon/(3.7D) + 2.51x/Re\big)$: iterate this from a guess such as $f = 0.02$ ($x \approx 7.07$).`,
          md`The right-hand side changes slowly with $x$, so this fixed-point iteration converges in a few steps. Newton on $g(x) = x + 2\log_{10}(\dots)$ works too.`,
        ],
        solution: [
          md`Starting from $x_0 = 1/\sqrt{0.02}$, the iterates are $${shown}, \dots$, converging to $x = ${fmt(1 / Math.sqrt(f), 6)}$.`,
          md`$f = 1/x^2 = ${fmt(f, 4)}$.`,
          md`The fixed-point iteration converges linearly, at a rate equal to the slope of the right-hand side, $|g'(x)| = \dfrac{2}{\ln 10}\,\dfrac{2.51/Re}{\varepsilon/(3.7D) + 2.51x/Re} = ${fmt(rate, 2)}$ here, so each step gains about ${fmt(-Math.log10(rate), 2)} digits.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: 64 / Re, errorType: "conceptual", message: "f = 64/Re is the laminar (Poiseuille) result; at this Reynolds number the flow is turbulent." },
            { value: smooth, errorType: "assumption", message: "That is the smooth-pipe value: keep the roughness term ε/(3.7D)." },
            { value: Math.sqrt(f), errorType: "algebraic", message: "The iteration variable is x = 1/√f; convert back with f = 1/x²." },
          ],
          f,
        ),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "root-finding",
  minutes: 45,
  objective: "Solve f(x) = 0 with bisection, Newton–Raphson and the secant method, predict how fast each converges, and recognise and avoid the ways each one fails.",
  stages: [
    {
      kind: "motivation",
      title: "Equations with no formula for the answer",
      body: md`Most equations that come out of engineering cannot be rearranged for the unknown. The friction factor in a turbulent pipe hides inside a logarithm (the Colebrook equation). The Mach number that gives a nozzle its area ratio, the shock angle on a wedge, the wavelength of a water wave of given period, the steady temperature of a radiating plate: each is a root of some $f(x) = 0$ that has to be found numerically. Every implicit time step of a stiff ODE solver and every iteration of a nonlinear CFD solver does the same thing, often millions of times. So it matters which method you use, how many steps it needs, and what it does when things go wrong.`,
    },
    {
      kind: "intuition",
      title: "Trap it, or slide down the tangent",
      body: md`**Bisection** traps the root. If $f$ is continuous and $f(a)$ and $f(b)$ have opposite signs, there is a root between them. Evaluate the midpoint, keep the half where the sign still changes, repeat. The bracket halves every step, so it cannot fail, but it gains only one binary digit per step.

**Newton–Raphson** uses the slope. Replace the curve by its tangent at the current guess ([[linear-approximation]]) and jump to where the tangent crosses zero. Close to a simple root the tangent is an excellent model, and the number of correct digits roughly doubles each step. Far from the root the tangent can point anywhere.

**The secant method** is Newton without derivatives: draw the line through the last two points instead of the tangent.`,
      question: {
        type: "choice",
        prompt: "Bisection starts from a bracket of width 1. Roughly how many steps does it need to get the bracket below 10⁻⁶?",
        options: ["About 20", "About 6", "About 60", "About a million"],
        explanation: "Each step halves the width: 2²⁰ ≈ 1.05 × 10⁶, so 20 steps take it to 9.5 × 10⁻⁷. One decimal digit costs about 3.3 steps.",
      },
    },
    {
      kind: "formal",
      title: "Three methods and their orders",
      body: md`**Order of convergence.** With error $e_k = |x_k - r|$, a method has order $p$ if $e_{k+1} \approx C\,e_k^{\,p}$ for large $k$. Order 1 (with $C < 1$) is *linear*: a fixed number of digits per step. Order 2 is *quadratic*: the digits double. From three successive errors,
$$p \approx \frac{\ln(e_{k+1}/e_k)}{\ln(e_k/e_{k-1})}.$$

**Bisection.** After $n$ steps the bracket is $(b-a)/2^n$ wide, so reaching width $\tau$ needs $n = \lceil \log_2((b-a)/\tau)\rceil$ steps. Linear, rate $\tfrac12$, guaranteed, but it needs a sign change.

**Newton–Raphson.**
$$x_{k+1} = x_k - \frac{f(x_k)}{f'(x_k)}.$$
Expanding $f(r) = 0$ about $x_k$ with Taylor's theorem gives $e_{k+1} = \dfrac{f''(\xi)}{2f'(x_k)}\,e_k^2$, so near a simple root ($f'(r) \neq 0$)
$$e_{k+1} \approx M e_k^2, \qquad M = \left|\frac{f''(r)}{2f'(r)}\right|.$$

**Secant method.**
$$x_{k+1} = x_k - f(x_k)\,\frac{x_k - x_{k-1}}{f(x_k) - f(x_{k-1})}.$$
Its order is the golden ratio $\tfrac{1+\sqrt5}{2} \approx 1.618$. It needs one new $f$ per step against Newton's $f$ and $f'$, so per function evaluation it is often the faster of the two.

**How they fail.**

| Situation | What happens |
|---|---|
| Root of multiplicity $m$ (e.g. $(x-1)^2$) | Newton is only linear, rate $(m-1)/m$; bisection has no sign change to start from |
| $f'(x_k) \approx 0$ | Newton's step is huge or undefined |
| Start too far away | Newton can overshoot and diverge (arctan x for $\lvert x_0\rvert > 1.39$) or cycle (x³ − 2x + 2 from 0) |
| Flat function | A tiny residual $\lvert f\rvert$ allows a large error $\approx \lvert f/f'\rvert$ |

**Stopping.** Stop on both the step size $|x_{k+1} - x_k|$ and the residual $|f(x_k)|$, with a cap on the number of iterations. Library solvers such as Brent's method keep a bracket for safety and take secant or inverse-quadratic steps for speed.`,
    },
    {
      kind: "visualize",
      title: "Watching the iterations",
      simId: "root-finding-iteration",
      params: { fn: 0, method: 1, a: 2, b: 3, steps: 4 },
      intro: md`Newton's method on $x^3 - 2x - 5 = 0$, Newton's own example, starting from $x_0 = 2$. Each blue tangent runs from the current point on the curve down to the axis, giving the next iterate. The lower panel shows the error on a log scale: 0.0946, 0.00545, 1.7 × 10⁻⁵, 1.6 × 10⁻¹⁰. The drop gets steeper every step.`,
      prediction: {
        type: "choice",
        prompt: "Now Newton's method is applied to the double root of (x − 1)², starting from x₀ = 3. How will the error behave?",
        options: ["It halves every step: linear convergence", "It squares every step, as before", "Newton cannot start without a sign change", "It diverges"],
        explanation: "For (x − 1)², x − f/f′ = x − (x − 1)/2, so the distance to 1 halves each step: 3, 2, 1.5, 1.25, … At a double root the tangent always lands halfway.",
      },
      explore: md`Choose the double root and Newton with $a = 3$: the log-error falls along a straight line (linear convergence), and the observed order settles at 1. Try bisection on it: there is no sign change, so it refuses to start. Go back to $x^3 - 2x - 5$ and compare bisection on $[2, 3]$ (a straight line again, slope $\log_{10}\tfrac12$ per step on average) with the secant method from 2 and 3 (order near 1.6). Then try arctan with Newton from $a = 1.3$ and from $a = 1.5$: a small change in the start separates convergence from divergence. Finally choose $x^3 - 2x + 2$ with Newton from $a = 0$ and watch the 2-cycle.`,
    },
    {
      kind: "worked",
      title: "Worked example: Newton against bisection",
      problem: md`Solve $x^3 - 2x - 5 = 0$ to ten decimal places, with Newton's method from $x_0 = 2$, and compare the cost with bisection on $[2, 3]$.`,
      steps: [
        { label: "Set up", body: md`$f(x) = x^3 - 2x - 5$, $f'(x) = 3x^2 - 2$. $f(2) = -1 < 0$ and $f(3) = 16 > 0$, so a root lies in $[2, 3]$.` },
        { label: "First step", body: md`$x_1 = 2 - \dfrac{-1}{10} = 2.1$.` },
        { label: "Second step", body: md`$f(2.1) = 9.261 - 4.2 - 5 = 0.061$ and $f'(2.1) = 11.23$, so $x_2 = 2.1 - 0.061/11.23 = 2.0945681$.` },
        { label: "Keep going", body: md`$x_3 = 2.094551481698$, $x_4 = 2.094551481542$. The errors are $5.4\times10^{-3}$, $1.7\times10^{-5}$, $1.6\times10^{-10}$, then zero to double precision.` },
        { label: "Check the order", body: md`$e_{k+1}/e_k^2$ is $0.561$, then $0.563$, matching $M = f''(r)/(2f'(r)) = 6r/(2(3r^2-2)) = 0.563$ at $r = 2.09455$. Quadratic convergence, as predicted.` },
        { label: "Bisection's cost", body: md`To shrink $[2, 3]$ below $10^{-10}$ bisection needs $\lceil\log_2 10^{10}\rceil = 34$ steps, against Newton's 4 (plus 4 derivative evaluations).` },
      ],
      takeaway: "Newton is spectacular near a simple root and needs a reasonable start; bisection is slow but cannot fail inside a bracket. Good software uses both.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "na-root-bisect-count" },
    { kind: "independent", title: "On your own", templateIds: ["na-root-newton-step", "na-root-secant-step", "na-root-order", "na-root-newton-error", "na-root-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe bisection, Newton–Raphson and the secant method: how each step works, how fast each converges and why, and the situations in which each one fails.",
      keyIdeas: [
        "Bisection: sign change, halve the bracket, n = log₂((b − a)/tol), linear, guaranteed",
        "Newton: x − f/f′ from the tangent; e_{k+1} ≈ M e_k² near a simple root",
        "Secant: slope through the last two points; order 1.618; no derivative",
        "Order p from ln(e_{k+1}/e_k)/ln(e_k/e_{k−1})",
        "Failures: multiple roots (linear), f′ ≈ 0, overshoot, cycles, flat functions",
        "Stop on step size and residual; hybrids such as Brent combine safety and speed",
      ],
      modelAnswer: md`Bisection keeps an interval on which $f$ changes sign and halves it each step, so after $n$ steps it is $(b-a)/2^n$ wide: guaranteed but linear, about 3.3 steps per decimal digit, and it cannot start without a sign change. Newton–Raphson replaces $f$ by its tangent and jumps to the tangent's zero, $x_{k+1} = x_k - f/f'$; Taylor's theorem shows the error is squared each step near a simple root, $e_{k+1} \approx |f''/2f'|\,e_k^2$, so digits double. It needs the derivative and a good start: at a multiple root it is only linear, where $f' \approx 0$ it takes wild steps, and from a poor start it can overshoot, diverge or cycle. The secant method replaces $f'$ by the slope through the last two iterates, converging with order 1.618 using one function value per step. The order can be measured from three successive errors as $\ln(e_{k+1}/e_k)/\ln(e_k/e_{k-1})$. In practice one stops when both the step and the residual are small, and uses safeguarded hybrids such as Brent's method.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Inverting the area–Mach relation of [[compressible-flow]], or the θ–β–M relation of oblique [[shock-waves]], is a root-finding problem with two roots: the subsonic and supersonic branches need different brackets.
- Implicit methods for stiff equations in [[numerical-odes]] solve a nonlinear equation at every step, usually by a few Newton iterations started from the previous value.
- Minimising a smooth function means finding a root of its gradient: [[numerical-optimization]] uses Newton's method in exactly that form.
- In several dimensions Newton's step becomes a linear system $J\,\delta = -F$ with the Jacobian $J$, which is why fast [[numerical-linear-algebra]] sits inside every nonlinear solver.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["na-root-newton-step", "na-root-order", "na-root-colebrook"], count: 3, pass: 2 / 3 },
  ],
};
