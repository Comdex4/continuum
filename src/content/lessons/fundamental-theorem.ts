import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "ftc-evaluate",
    conceptId: "fundamental-theorem",
    kind: "standard",
    difficulty: 2,
    context: "evaluating with an antiderivative",
    generate(rng) {
      const c = rng.pick([2, 3, 4, 6]);
      const n = rng.pick([1, 2, 3]);
      const a = rng.pick([1, 2]);
      const b = a + rng.pick([1, 2]);
      const F = (x: number) => (c * x ** (n + 1)) / (n + 1);
      const ans = F(b) - F(a);
      return {
        prompt: md`Evaluate $\displaystyle\int_{${a}}^{${b}} ${c}x^{${n}}\,dx$.`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: ans, relTol: 0.0005 },
        hints: [md`An antiderivative of $x^n$ is $x^{n+1}/(n+1)$.`, md`$F(x) = \dfrac{${c}}{${n + 1}}x^{${n + 1}}$; compute $F(${b}) - F(${a})$.`],
        solution: [md`$F(x) = \dfrac{${c}}{${n + 1}}x^{${n + 1}}$.`, md`$F(${b}) - F(${a}) = ${fmt(F(b), 5)} - ${fmt(F(a), 5)} = ${fmt(ans, 5)}$.`],
        misconceptions: [
          { value: F(b), errorType: "algebraic" as const, message: "Subtract the antiderivative at the lower limit: F(b) − F(a)." },
          { value: c * n * (b ** (n - 1) - a ** (n - 1)), errorType: "conceptual" as const, message: "You differentiated instead of integrating: raise the power by one and divide by the new power." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "ftc-standard",
    conceptId: "fundamental-theorem",
    kind: "standard",
    difficulty: 2,
    context: "trig and exponential antiderivatives",
    generate(rng) {
      const v = rng.pick([
        { tex: md`\int_0^{\pi} \sin x\,dx`, ans: 2, wrong: -2, et: "sign" as const, msg: "An antiderivative of sin x is −cos x: [−cos x] from 0 to π = 1 − (−1) = 2.", F: md`-\cos x`, work: md`-\cos\pi + \cos 0 = 1 + 1 = 2` },
        { tex: md`\int_0^{\pi/2} \cos x\,dx`, ans: 1, wrong: -1, et: "sign" as const, msg: "An antiderivative of cos x is +sin x.", F: md`\sin x`, work: md`\sin(\pi/2) - \sin 0 = 1` },
        { tex: md`\int_0^{1} e^{x}\,dx`, ans: Math.E - 1, wrong: Math.E, et: "algebraic" as const, msg: "e⁰ = 1, not 0: subtract it.", F: md`e^x`, work: md`e^1 - e^0 = e - 1 \approx 1.718` },
        { tex: md`\int_1^{e^2} \frac{1}{x}\,dx`, ans: 2, wrong: Math.exp(2) - 1, et: "conceptual" as const, msg: "That is ∫ 1 dx, the interval's length. The antiderivative of 1/x is ln x (the power rule fails for n = −1).", F: md`\ln x`, work: md`\ln e^2 - \ln 1 = 2` },
      ]);
      return {
        prompt: md`Evaluate $\displaystyle${v.tex}$.`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: v.ans, relTol: 0.001 },
        hints: [md`Find a function whose derivative is the integrand.`, md`Antiderivative: $${v.F}$.`],
        solution: [md`$${v.work}$.`],
        misconceptions: [{ value: v.wrong, errorType: v.et, message: v.msg }],
      };
    },
  },
  {
    id: "ftc-derivative",
    conceptId: "fundamental-theorem",
    kind: "standard",
    difficulty: 3,
    context: "differentiating an integral",
    generate(rng) {
      const v = rng.pick([
        { tex: md`\int_1^{x} \sqrt{1 + t^3}\,dt`, ans: "sqrt(1 + x^3)", wrong: "3*x^2/(2*sqrt(1 + x^3))", msg: "FTC part 1: just substitute the upper limit into the integrand; don't differentiate the integrand.", sol: md`\sqrt{1 + x^3}` },
        { tex: md`\int_0^{x^2} \cos t\,dt`, ans: "2*x*cos(x^2)", wrong: "cos(x^2)", msg: "The upper limit is x², so the chain rule multiplies by its derivative 2x.", sol: md`\cos(x^2)\cdot 2x` },
        { tex: md`\int_0^{x^3} e^{-t^2}\,dt`, ans: "3*x^2*exp(-x^6)", wrong: "exp(-x^6)", msg: "Chain rule: multiply by the derivative of the upper limit, 3x².", sol: md`e^{-x^6}\cdot 3x^2` },
      ]);
      return {
        prompt: md`Find $\dfrac{d}{dx}\displaystyle${v.tex}$.`,
        answerLabel: "derivative =",
        answer: { type: "expression", expr: v.ans, variables: ["x"], domain: { x: [0.2, 1.2] } },
        hints: [md`FTC part 1: $\dfrac{d}{dx}\int_a^{x} g(t)\,dt = g(x)$.`, md`If the upper limit is $u(x)$, the result is $g(u(x))\,u'(x)$.`],
        solution: [md`$${v.sol}$.`],
        misconceptions: [{ value: v.wrong, errorType: "conceptual", message: v.msg }],
      };
    },
  },
  {
    id: "ftc-concept",
    conceptId: "fundamental-theorem",
    kind: "conceptual",
    difficulty: 2,
    context: "what the theorem says",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`If $A(x) = \int_0^x f(t)\,dt$, then $A'(x)$ equals:`,
          options: ["f(x)", "f′(x)", "A(x)/x", "f(x) − f(0)"],
          fb: ["Right: the area grows at a rate equal to the height of the curve at its edge.", "No derivative of f is involved.", "That's the average value of f on [0, x].", "That would be ∫₀ˣ f′(t) dt."],
        },
        {
          prompt: md`Why can any antiderivative $F$ be used in $\int_a^b f = F(b) - F(a)$?`,
          options: ["Antiderivatives differ by a constant, which cancels in the subtraction", "Because the integral is always positive", "Only the simplest antiderivative works", "Because F(a) is always zero"],
          fb: ["Right: (F + C)(b) − (F + C)(a) = F(b) − F(a).", "Integrals can be negative.", "Any one works: the constant cancels.", "F(a) is generally not zero."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think of the area accumulating as its right edge moves."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ftc-tank",
    conceptId: "fundamental-theorem",
    kind: "transfer",
    difficulty: 3,
    context: "volume from a varying inflow",
    alsoExercises: ["rate-of-change"],
    generate(rng) {
      const V0 = rng.pick([100, 200, 500]);
      const a = rng.pick([10, 20, 30]);
      const b = rng.pick([2, 4, 6]);
      const T = rng.pick([5, 10, 15]);
      const V = V0 + a * T + (b * T * T) / 2;
      return {
        prompt: md`A tank holds ${V0} L. Water flows in at $Q(t) = ${a} + ${b}t$ L/min. How much water is in the tank after ${T} minutes?`,
        answerLabel: "volume =",
        answer: { type: "numeric", value: V, unit: "L", relTol: 0.002 },
        hints: [md`$V(T) = V_0 + \int_0^{T} Q(t)\,dt$: the integral of a rate is the total change.`, md`$\int_0^T (${a} + ${b}t)\,dt = ${a}T + \tfrac{${b}}{2}T^2$.`],
        solution: [md`$\int_0^{${T}} Q\,dt = ${a}\times${T} + \tfrac{${b}}{2}\times${T}^2 = ${a * T + (b * T * T) / 2}$ L.`, md`$V = ${V0} + ${a * T + (b * T * T) / 2} = ${V}$ L.`],
        misconceptions: [
          { value: V0 + (a + b * T) * T, errorType: "conceptual", message: "The inflow rate isn't constant: integrate Q(t), don't multiply the final rate by the time." },
          { value: a * T + (b * T * T) / 2, errorType: "assumption", message: "Add the initial volume: the integral gives only the change." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "fundamental-theorem",
  minutes: 30,
  objective: "Use the Fundamental Theorem of Calculus to evaluate integrals with antiderivatives and to differentiate accumulation functions.",
  stages: [
    {
      kind: "motivation",
      title: "Two ideas that turn out to be one",
      body: md`The [[derivative|derivative]] answers "how fast is it changing?" The [[definite-integral|definite integral]] answers "how much has accumulated?" They were developed separately and look nothing alike: one is a limit of slopes, the other a limit of sums.

The Fundamental Theorem of Calculus says they are inverse operations. That's why you can compute $\int_0^2 x^2\,dx$ exactly without summing a single strip: find a function whose derivative is $x^2$, and subtract.`,
    },
    {
      kind: "intuition",
      title: "Area grows at the rate of the height",
      body: md`Let $A(x)$ be the area under $f$ from $a$ to $x$. Nudge $x$ forward by a sliver $h$: the area grows by a thin strip of width $h$ and height about $f(x)$. So
$$\frac{A(x + h) - A(x)}{h} \approx f(x),$$
and as $h\to0$, $A'(x) = f(x)$. The accumulated area is an antiderivative of the height.

Any two antiderivatives differ by a constant, so if $F' = f$ then $A(x) = F(x) - F(a)$, and setting $x = b$ gives the whole integral.`,
      question: {
        type: "choice",
        prompt: md`$A(x) = \int_0^x f(t)\,dt$ is increasing exactly where:`,
        options: ["f(x) > 0", "f′(x) > 0", "f(x) is increasing", "A(x) > 0"],
        explanation: "A′ = f, so A rises where f is positive, whether f itself is rising or falling.",
      },
    },
    {
      kind: "formal",
      title: "The theorem",
      body: md`Let $f$ be continuous on $[a, b]$.

**Part 1.** $A(x) = \displaystyle\int_a^x f(t)\,dt$ is differentiable and $A'(x) = f(x)$. With a variable upper limit $u(x)$, the chain rule gives $\dfrac{d}{dx}\int_a^{u(x)} f(t)\,dt = f(u(x))\,u'(x)$.

**Part 2.** If $F' = f$, then
$$\int_a^b f(x)\,dx = F(b) - F(a) = \big[F(x)\big]_a^b.$$

**Basic antiderivatives** (add $+C$ for the indefinite integral $\int f\,dx$):

| $f$ | $\int f\,dx$ |
|---|---|
| $x^n$, $n\ne-1$ | $\dfrac{x^{n+1}}{n+1}$ |
| $1/x$ | $\ln|x|$ |
| $e^{kx}$ | $e^{kx}/k$ |
| $\sin x$ | $-\cos x$ |
| $\cos x$ | $\sin x$ |

**Net change theorem**: $\int_a^b F'(x)\,dx = F(b) - F(a)$. Integrating a rate gives the total change.`,
    },
    {
      kind: "visualize",
      title: "The slope of the area",
      simId: "riemann",
      params: { mode: 1, fn: 1, a: 0, b: 1.5, n: 10, rule: 2 },
      intro: md`The blue curve is $A(x) = \int_0^x \sin t\,dt$, the area accumulated so far. The dashed line is tangent to $A$ at $x = b$. Drag $b$ along the axis.`,
      prediction: {
        type: "choice",
        prompt: md`Where on $[0, 3]$ is $A(x) = \int_0^x \sin t\,dt$ at its maximum?`,
        options: ["Near x = π ≈ 3.14, where sin x returns to zero", "At x = π/2, where sin x is largest", "At x = 0", "It keeps growing at the same rate"],
        explanation: "A keeps rising as long as sin x > 0, which is all the way to π. Where f is largest, A is rising fastest: that's the steepest point, not the highest.",
      },
      explore: md`Check the readouts: the tangent's slope always matches $f(b)$. Try $4 - x^2$: $A$ peaks at $x = 2$, where the integrand crosses zero, then falls as negative area accumulates. With $2x\cos(x^2)$, $A(x) = \sin(x^2)$: a preview of substitution.`,
    },
    {
      kind: "worked",
      title: "Worked example: distance from velocity",
      problem: md`A drone climbs with vertical velocity $v(t) = 6t - t^2$ m/s for $0\le t\le 6$ s. How high does it get, and what is its average climb rate?`,
      steps: [
        { label: "Antiderivative", body: md`$F(t) = 3t^2 - t^3/3$.` },
        { label: "Evaluate", body: md`$h = F(6) - F(0) = 108 - 72 = 36$ m.` },
        { label: "Average", body: md`$\bar v = 36/6 = 6$ m/s, while the peak speed is $v(3) = 9$ m/s.` },
      ],
      takeaway: "Integrating a rate gives the net change: no strips, just an antiderivative evaluated at the ends.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ftc-evaluate" },
    { kind: "independent", title: "On your own", templateIds: ["ftc-standard", "ftc-concept", "ftc-derivative"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State both parts of the Fundamental Theorem of Calculus and explain why the accumulated area's derivative is the integrand.",
      keyIdeas: ["d/dx ∫ₐˣ f(t) dt = f(x)", "∫ₐᵇ f = F(b) − F(a) for any antiderivative F", "Adding a sliver h adds area ≈ f(x)·h", "Constant of integration cancels", "Chain rule for a variable upper limit"],
      modelAnswer: md`Part 1: the accumulation function $A(x) = \int_a^x f(t)\,dt$ has derivative $f(x)$, because nudging the upper limit by $h$ adds a strip of area about $f(x)h$. Part 2: if $F$ is any antiderivative of $f$, then $\int_a^b f = F(b) - F(a)$; the constant of integration cancels in the subtraction. With an upper limit $u(x)$, the chain rule adds a factor $u'(x)$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[integration-techniques]] (substitution and by parts) run the chain and product rules backwards to find antiderivatives.
- Separating variables in [[first-order-odes]] is integrating both sides.
- When no antiderivative exists in closed form, as for $e^{-x^2}$, engineers fall back on [[numerical-odes|numerical integration]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ftc-evaluate", "ftc-derivative", "ftc-tank"], count: 3, pass: 2 / 3 },
  ],
};
