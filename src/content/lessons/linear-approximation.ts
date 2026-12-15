import type { ErrorType, Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));

export const templates: ProblemTemplate[] = [
  {
    id: "la-sqrt",
    conceptId: "linear-approximation",
    kind: "standard",
    difficulty: 2,
    context: "estimating a square root",
    generate(rng) {
      const a = rng.pick([4, 5, 6, 9, 10]);
      const d = rng.pick([1, 2, 3, -2, -1]);
      const est = a + d / (2 * a);
      return {
        prompt: md`Use the linear approximation of $\sqrt x$ at $x = ${a * a}$ to estimate $\sqrt{${a * a + d}}$.`,
        answerLabel: "≈",
        answer: { type: "numeric", value: est, relTol: 0.0002 },
        hints: [md`$L(x) = f(a) + f'(a)(x - a)$ with $f(x) = \sqrt x$, $f'(x) = \dfrac{1}{2\sqrt x}$.`, md`$f(${a * a}) = ${a}$ and $f'(${a * a}) = \dfrac{1}{${2 * a}}$.`],
        solution: [md`$\sqrt{${a * a + d}} \approx ${a} + \dfrac{1}{${2 * a}}(${d}) = ${fmt(est, 6)}$.`, md`The true value is $${fmt(Math.sqrt(a * a + d), 6)}$: the error is tiny because ${Math.abs(d)} is small compared with ${a * a}.`],
        misconceptions: [{ value: a + d / a, errorType: "algebraic", message: "The derivative of √x is 1/(2√x): don't forget the ½." }],
      };
    },
  },
  {
    id: "la-tangent-line",
    conceptId: "linear-approximation",
    kind: "standard",
    difficulty: 2,
    context: "equation of the linearisation",
    generate(rng) {
      const a = rng.pick([1, 2, -1, 3]);
      const v = rng.pick([
        { tex: "x^3", f: (x: number) => x ** 3, d: (x: number) => 3 * x * x },
        { tex: "x^2 + 2x", f: (x: number) => x * x + 2 * x, d: (x: number) => 2 * x + 2 },
        { tex: "1/x", f: (x: number) => 1 / x, d: (x: number) => -1 / (x * x) },
      ]);
      const fa = v.f(a);
      const m = v.d(a);
      return {
        prompt: md`Find the linearisation $L(x)$ of $f(x) = ${v.tex}$ at $x = ${a}$. Type it in terms of \`x\`.`,
        answerLabel: "L(x) =",
        answer: { type: "expression", expr: `${fa} + (${m})*(x - (${a}))`, variables: ["x"], domain: { x: [-2, 2] } },
        hints: [md`$L(x) = f(a) + f'(a)(x - a)$.`, md`$f(${a}) = ${fmt(fa, 4)}$, $f'(${a}) = ${fmt(m, 4)}$.`],
        solution: [md`$L(x) = ${fmt(fa, 4)} + (${fmt(m, 4)})(x - (${a}))$.`],
        misconceptions: [{ value: `(${m})*x`, errorType: "conceptual", message: "A tangent line must pass through the point (a, f(a)): include f(a) and use (x − a)." }],
      };
    },
  },
  {
    id: "la-taylor-coef",
    conceptId: "linear-approximation",
    kind: "standard",
    difficulty: 3,
    context: "Maclaurin coefficient",
    generate(rng) {
      const c = rng.pick([2, 3, -2, 0.5]);
      const k = rng.pick([2, 3, 4]);
      const coef = c ** k / fact(k);
      return {
        prompt: md`In the Taylor series of $e^{${c}x}$ about $x = 0$, what is the coefficient of $x^{${k}}$?`,
        answerLabel: "coefficient =",
        answer: { type: "numeric", value: coef, relTol: 0.001 },
        hints: [md`$e^u = 1 + u + \dfrac{u^2}{2!} + \dfrac{u^3}{3!} + \cdots$; substitute $u = ${c}x$.`, md`The $x^{${k}}$ term is $\dfrac{(${c}x)^{${k}}}{${k}!}$.`],
        solution: [md`$\dfrac{(${c})^{${k}}}{${k}!} = \dfrac{${fmt(c ** k, 4)}}{${fact(k)}} = ${fmt(coef, 4)}$.`],
        misconceptions: [{ value: c ** k, errorType: "algebraic", message: `Divide by ${k}! = ${fact(k)}: each Taylor term is f⁽ᵏ⁾(0)/k! · xᵏ.` }],
      };
    },
  },
  {
    id: "la-concept",
    conceptId: "linear-approximation",
    kind: "conceptual",
    difficulty: 2,
    context: "when approximations are good",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "The linear approximation of a smooth function is most accurate:",
          options: ["Close to the point where it's taken", "Far from that point", "Equally everywhere", "Only at points where f = 0"],
          et: [undefined, "conceptual", "conceptual", "conceptual"],
          fb: ["Right: the error grows roughly with (x − a)², so it's tiny nearby.", "The tangent line peels away from a curving graph as you move off.", "Curvature makes the error depend on distance.", "The point can be anywhere."],
        },
        {
          prompt: md`The small-angle approximation $\sin\theta \approx \theta$ is:`,
          options: ["The linearisation of sin at 0 (θ in radians)", "Exact for angles under 10°", "Valid in degrees too", "The quadratic Taylor term"],
          et: [undefined, "conceptual", "unit", "conceptual"],
          fb: ["Right: sin 0 = 0 and cos 0 = 1, so L(θ) = θ, in radians.", "It's an approximation at any non-zero angle, just a good one.", "In degrees sin 5° ≈ 0.087, not 5.", "The next nonzero term is −θ³/6."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: v.et as (ErrorType | undefined)[] },
        hints: ["A tangent line matches the value and slope at one point only."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "la-gravity",
    conceptId: "linear-approximation",
    kind: "transfer",
    difficulty: 3,
    context: "gravity at altitude",
    alsoExercises: ["orbital-mechanics"],
    generate(rng) {
      const h = rng.pick([10, 35, 100, 400]);
      const R = 6371;
      const pct = ((2 * h) / R) * 100;
      return {
        prompt: md`Gravity at height $h$ above the Earth is $g(h) = g_0\left(\dfrac{R}{R + h}\right)^2 = g_0(1 + h/R)^{-2}$, with $R = 6371$ km. Using $(1 + u)^n \approx 1 + nu$ for small $u$, by what percentage is gravity lower at $h = ${h}$ km?`,
        answerLabel: "decrease (%) =",
        answer: { type: "numeric", value: pct, relTol: 0.01 },
        hints: [md`With $u = h/R$ and $n = -2$: $g \approx g_0(1 - 2h/R)$.`, md`Fractional decrease $\approx 2h/R$.`],
        solution: [md`$2h/R = 2\times${h}/6371 = ${fmt((2 * h) / R, 4)}$, i.e. about $${fmt(pct, 3)}\%$.`, md`Exact: $${fmt((1 - (R / (R + h)) ** 2) * 100, 4)}\%$. Even at the ISS's 400 km, astronauts feel about 88% of surface gravity: they float because they're falling, not because gravity is gone.`],
        misconceptions: [{ value: (h / R) * 100, errorType: "algebraic", message: "The exponent n = −2 brings a factor of 2: decrease ≈ 2h/R." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "linear-approximation",
  minutes: 30,
  objective: "Approximate a function near a point by its tangent line, and improve it with Taylor polynomials.",
  stages: [
    {
      kind: "motivation",
      title: "Every curve is straight up close",
      body: md`Zoom far enough into the graph of any smooth function and it looks like a straight line. That's not just a curiosity: it's the reason a pendulum's period is nearly independent of its swing, why $\sin\theta \approx \theta$ for small angles, and how a calculator evaluates $\sin$ at all.

It is also the foundation of numerical simulation. Every finite-difference formula in a CFD code is derived by pretending, carefully, that a function is a polynomial over a tiny distance.`,
    },
    {
      kind: "intuition",
      title: "Matching value, slope, curvature…",
      body: md`Near $x = a$, the best straight line through the graph has the same **value** $f(a)$ and the same **slope** $f'(a)$:
$$L(x) = f(a) + f'(a)(x - a).$$

It's good nearby and drifts off as the graph curves. To do better, also match the **curvature** (the second derivative) with a parabola, then the rate of change of curvature, and so on. Each extra matched derivative adds a term:
$$f(x) \approx f(a) + f'(a)(x-a) + \frac{f''(a)}{2!}(x-a)^2 + \frac{f'''(a)}{3!}(x-a)^3 + \cdots$$
The factorials appear because differentiating $(x - a)^k$ $k$ times gives $k!$.`,
      question: {
        type: "choice",
        prompt: md`The linear approximation of $e^x$ at $x = 0$ is:`,
        options: ["1 + x", "x", "e·x", "1"],
        explanation: "f(0) = 1 and f′(0) = e⁰ = 1, so L(x) = 1 + 1·(x − 0) = 1 + x.",
      },
    },
    {
      kind: "formal",
      title: "Linearisation and Taylor's theorem",
      body: md`**Linearisation** at $a$: $L(x) = f(a) + f'(a)(x - a)$. In differential form, $\Delta f \approx f'(a)\,\Delta x$.

**Taylor polynomial** of degree $n$:
$$T_n(x) = \sum_{k=0}^n \frac{f^{(k)}(a)}{k!}(x - a)^k.$$
The error is roughly the first omitted term, of order $(x - a)^{n+1}$: halving the distance cuts the error of a linear approximation by about 4.

**Standard series about 0** (Maclaurin):
$$e^x = 1 + x + \frac{x^2}{2!} + \frac{x^3}{3!} + \cdots,\qquad \sin x = x - \frac{x^3}{3!} + \frac{x^5}{5!} - \cdots,\qquad \cos x = 1 - \frac{x^2}{2!} + \frac{x^4}{4!} - \cdots$$
$$\frac{1}{1-x} = 1 + x + x^2 + \cdots\ (|x| < 1),\qquad (1 + x)^n \approx 1 + nx\ \text{ for small } x.$$

Some series converge only within a **radius of convergence**: $1/(1-x)$ and $\ln(1+x)$ fail beyond $|x| = 1$, however many terms you add.`,
    },
    {
      kind: "visualize",
      title: "Adding terms",
      simId: "taylor",
      params: { fn: 0, n: 1, a: 0, x: 0.5 },
      intro: md`The white curve is $\sin x$; amber is its Taylor polynomial of degree $n$ about $a$. The red bar is the error at the chosen $x$.`,
      prediction: {
        type: "choice",
        prompt: md`With $n = 1$ the approximation is the line $y = x$. If you increase the degree to $n = 3$, the polynomial will:`,
        options: ["Follow sin x much further from 0", "Only improve exactly at x = 0", "Get worse away from 0", "Be identical, since sin has no x² term"],
        explanation: "T₃ = x − x³/6 bends the line down like the sine wave, so it stays close over a much wider range.",
      },
      explore: md`Keep adding terms up to $n = 12$ and watch the approximation wrap around more of the wave. Switch to $1/(1-x)$: past $x = 1$ adding terms makes things *worse*, because the series' radius of convergence is 1. Move the centre $a$ to see that Taylor polynomials can be built around any point.`,
    },
    {
      kind: "worked",
      title: "Worked example: how good is sin θ ≈ θ?",
      problem: md`Estimate the relative error of $\sin\theta \approx \theta$ at $\theta = 10^\circ$.`,
      steps: [
        { label: "Radians", body: md`$10^\circ = 0.17453$ rad.` },
        { label: "Next term", body: md`$\sin\theta = \theta - \theta^3/6 + \ldots$, so the error is about $\theta^3/6 = 0.000886$.` },
        { label: "Relative error", body: md`$0.000886/0.17453 \approx 0.51\%$, i.e. $\theta^2/6$. At $20^\circ$ it's 2%; that's why pendulum clocks use small swings.` },
      ],
      takeaway: "The first neglected Taylor term is a reliable estimate of the error, and its power tells you how fast the error shrinks.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "la-sqrt" },
    { kind: "independent", title: "On your own", templateIds: ["la-concept", "la-tangent-line", "la-taylor-coef"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is the linearisation of a function, how do Taylor polynomials improve it, and how big is the error?",
      keyIdeas: ["L(x) = f(a) + f′(a)(x − a): the tangent line", "Taylor terms match higher derivatives: f⁽ᵏ⁾(a)(x − a)ᵏ/k!", "Error ~ first omitted term, grows with distance from a", "Some series only converge within a radius", "Small-angle and (1 + x)ⁿ ≈ 1 + nx are linearisations"],
      modelAnswer: md`The linearisation is the tangent line $L(x) = f(a) + f'(a)(x - a)$, which matches the function's value and slope at $a$ and is accurate nearby. A Taylor polynomial adds terms $f^{(k)}(a)(x-a)^k/k!$ that also match higher derivatives, so it follows the curve further. The error is about the size of the first omitted term, so it grows with distance from $a$, and some series, like $1/(1-x)$, only converge within a radius. Approximations such as $\sin\theta\approx\theta$ and $(1+x)^n \approx 1 + nx$ are linearisations.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[finite-differences]] come straight from Taylor series: subtracting expansions at neighbouring grid points gives derivative formulas and their errors.
- Linearising nonlinear equations near equilibrium gives [[second-order-odes|oscillator]] equations, the basis of [[aircraft-stability]] analysis.
- [[compressible-flow]] at low Mach number is the first term of an expansion in $M^2$: that's why density changes can be ignored below about Mach 0.3.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["la-sqrt", "la-taylor-coef", "la-gravity"], count: 3, pass: 2 / 3 },
  ],
};
