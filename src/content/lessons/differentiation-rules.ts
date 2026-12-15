import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "dr-chain",
    conceptId: "differentiation-rules",
    kind: "standard",
    difficulty: 2,
    context: "chain rule",
    generate(rng) {
      const k = rng.pick([2, 3, 4, 5]);
      const b = rng.pick([1, 2, 3]);
      const v = rng.pick([
        { tex: md`\sin(${k}x^2)`, d: `${2 * k}*x*cos(${k}*x^2)`, dtex: md`${2 * k}x\cos(${k}x^2)`, wrong: `cos(${k}*x^2)`, inner: md`${k}x^2`, innerD: md`${2 * k}x` },
        { tex: md`e^{${k}x}`, d: `${k}*exp(${k}*x)`, dtex: md`${k}e^{${k}x}`, wrong: `exp(${k}*x)`, inner: md`${k}x`, innerD: `${k}` },
        { tex: md`(${b}x + 1)^{${k}}`, d: `${k * b}*(${b}*x + 1)^${k - 1}`, dtex: md`${k * b}(${b}x + 1)^{${k - 1}}`, wrong: b === 1 ? `${k}*(x+1)^${k}` : `${k}*(${b}*x + 1)^${k - 1}`, inner: md`${b}x + 1`, innerD: `${b}` },
        { tex: md`\ln(x^2 + ${k})`, d: `2*x/(x^2 + ${k})`, dtex: md`\dfrac{2x}{x^2 + ${k}}`, wrong: `1/(x^2 + ${k})`, inner: md`x^2 + ${k}`, innerD: "2x" },
      ]);
      return {
        prompt: md`Differentiate $f(x) = ${v.tex}$. Type $f'(x)$ using \`x\` (you can write \`exp()\`, \`ln()\`, \`sin()\`, \`cos()\`).`,
        answerLabel: "f'(x) =",
        answer: { type: "expression", expr: v.d, variables: ["x"], domain: { x: [0.2, 1.5] } },
        hints: [md`Chain rule: derivative of the outer function at the inner, times the derivative of the inner.`, md`Inner: $u = ${v.inner}$, with $u' = ${v.innerD}$.`],
        solution: [md`Outer derivative evaluated at $u$, times $u' = ${v.innerD}$:`, md`$f'(x) = ${v.dtex}$.`],
        misconceptions: [{ value: v.wrong, errorType: "algebraic", message: "You differentiated the outer function but forgot to multiply by the derivative of the inside." }],
      };
    },
  },
  {
    id: "dr-product",
    conceptId: "differentiation-rules",
    kind: "standard",
    difficulty: 2,
    context: "product rule",
    generate(rng) {
      const n = rng.pick([2, 3]);
      const v = rng.pick([
        { tex: md`x^{${n}}\sin x`, d: `${n}*x^${n - 1}*sin(x) + x^${n}*cos(x)`, wrong: `${n}*x^${n - 1}*cos(x)`, dtex: md`${n}x^{${n - 1}}\sin x + x^{${n}}\cos x` },
        { tex: md`x^{${n}}e^{x}`, d: `${n}*x^${n - 1}*exp(x) + x^${n}*exp(x)`, wrong: `${n}*x^${n - 1}*exp(x)`, dtex: md`(${n}x^{${n - 1}} + x^{${n}})e^{x}` },
        { tex: md`x\ln x`, d: `ln(x) + 1`, wrong: `1/x`, dtex: md`\ln x + 1` },
      ]);
      return {
        prompt: md`Differentiate $f(x) = ${v.tex}$.`,
        answerLabel: "f'(x) =",
        answer: { type: "expression", expr: v.d, variables: ["x"], domain: { x: [0.3, 2.5] } },
        hints: [md`Product rule: $(uv)' = u'v + uv'$.`, "Differentiate each factor in turn while keeping the other."],
        solution: [md`$f'(x) = ${v.dtex}$.`],
        misconceptions: [{ value: v.wrong, errorType: "algebraic", message: "The derivative of a product is NOT the product of derivatives: use u′v + uv′." }],
      };
    },
  },
  {
    id: "dr-quotient",
    conceptId: "differentiation-rules",
    kind: "standard",
    difficulty: 3,
    context: "quotient rule",
    generate(rng) {
      const a = rng.pick([1, 2, 3, 4]);
      return {
        prompt: md`Differentiate $f(x) = \dfrac{x}{x + ${a}}$.`,
        answerLabel: "f'(x) =",
        answer: { type: "expression", expr: `${a}/(x + ${a})^2`, variables: ["x"], domain: { x: [0.2, 3] } },
        hints: [md`Quotient rule: $\left(\dfrac uv\right)' = \dfrac{u'v - uv'}{v^2}$.`, md`$u = x$, $v = x + ${a}$, so $u' = v' = 1$.`],
        solution: [md`$f'(x) = \dfrac{1\cdot(x + ${a}) - x\cdot1}{(x + ${a})^2} = \dfrac{${a}}{(x + ${a})^2}$.`],
        misconceptions: [{ value: `-${a}/(x + ${a})^2`, errorType: "sign", message: "The numerator is u′v − uv′, in that order." }],
      };
    },
  },
  {
    id: "dr-at-point",
    conceptId: "differentiation-rules",
    kind: "standard",
    difficulty: 2,
    context: "slope of a composite at a point",
    generate(rng) {
      const b = rng.pick([2, 3]);
      const n = rng.pick([2, 3, 4]);
      const x0 = rng.pick([0, 1, 2]);
      const val = n * b * (b * x0 + 1) ** (n - 1);
      return {
        prompt: md`Find $f'(${x0})$ for $f(x) = (${b}x + 1)^{${n}}$.`,
        answerLabel: md`f'(${x0}) =`,
        answer: { type: "numeric", value: val, relTol: 0.001 },
        hints: [md`$f'(x) = ${n}(${b}x + 1)^{${n - 1}}\cdot${b}$.`],
        solution: [md`$f'(x) = ${n * b}(${b}x + 1)^{${n - 1}}$.`, md`$f'(${x0}) = ${n * b}\times${b * x0 + 1}^{${n - 1}} = ${val}$.`],
        misconceptions: [{ value: n * (b * x0 + 1) ** (n - 1), errorType: "algebraic", message: `Chain rule: multiply by the inner derivative, ${b}.` }],
      };
    },
  },
  {
    id: "dr-oscillation",
    conceptId: "differentiation-rules",
    kind: "transfer",
    difficulty: 3,
    context: "velocity of an oscillating mass",
    alsoExercises: ["kinematics", "trigonometry"],
    generate(rng) {
      const A = rng.pick([0.02, 0.05, 0.1, 0.2]);
      const w = rng.pick([2, 4, 5, 10]);
      const t = rng.pick([0.1, 0.2, 0.3, 0.5]);
      const v = -A * w * Math.sin(w * t);
      return {
        prompt: md`A mass on a spring moves as $x(t) = ${A}\cos(${w}t)$ metres ($t$ in seconds, angles in radians). What is its velocity at $t = ${t}$ s?`,
        answerLabel: "v =",
        answer: { type: "numeric", value: v, unit: "m/s", relTol: 0.01, absTol: 1e-6 },
        hints: [md`$v = dx/dt$. Use the chain rule on $\cos(${w}t)$.`, md`$\dfrac{d}{dt}\cos(\omega t) = -\omega\sin(\omega t)$.`],
        solution: [md`$v(t) = -${A}\times${w}\sin(${w}t) = ${fmt(-A * w, 3)}\sin(${w}t)$.`, md`At $t = ${t}$: $${w}t = ${fmt(w * t, 3)}$ rad, $v = ${fmt(-A * w, 3)}\times${fmt(Math.sin(w * t), 4)} = ${fmt(v, 3)}$ m/s.`],
        misconceptions: [
          { value: -A * Math.sin(w * t), errorType: "algebraic", message: `Chain rule: the inner function ${w}t contributes a factor ${w}.` },
          { value: A * w * Math.sin(w * t), errorType: "sign", message: "The derivative of cos is −sin." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "differentiation-rules",
  minutes: 35,
  objective: "Differentiate powers, exponentials, logs and trig functions, and combine them with the product, quotient and chain rules.",
  stages: [
    {
      kind: "motivation",
      title: "From limits to a toolkit",
      body: md`The definition of the [[derivative|derivative]] as a limit works, but computing $\lim_{h\to0}\frac{\sin((x+h)^2) - \sin(x^2)}{h}$ from scratch every time would be miserable.

Instead, we derive a handful of **basic derivatives** once, then three **combination rules** that build the derivative of any formula from its pieces, the way a formula is built from pieces. With them, differentiation becomes mechanical, which frees your attention for what the derivative *means*.`,
    },
    {
      kind: "intuition",
      title: "Why the rules look the way they do",
      body: md`**Product rule.** Think of a rectangle with sides $u$ and $v$, area $uv$. Nudge $x$: the width grows by $\Delta u$, the height by $\Delta v$. The new area adds a strip $\Delta u\cdot v$ and a strip $u\cdot\Delta v$ (plus a tiny corner $\Delta u\Delta v$ that vanishes in the limit). So $(uv)' = u'v + uv'$, not $u'v'$.

**Chain rule.** If $y$ changes 3 times as fast as $u$, and $u$ changes 2 times as fast as $x$, then $y$ changes $3\times2 = 6$ times as fast as $x$. Rates multiply along a chain:
$$\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx}.$$

**$e^x$** is the special function whose slope everywhere equals its height. That's what makes $e$ the natural base.`,
      question: {
        type: "choice",
        prompt: md`If $y = u^3$ and $u = 2x$, then $dy/dx$ at a point where $u = 1$ is:`,
        options: ["6", "3", "2", "1.5"],
        explanation: "dy/du = 3u² = 3 and du/dx = 2, so dy/dx = 3 × 2 = 6.",
      },
    },
    {
      kind: "formal",
      title: "The rules",
      body: md`**Basic derivatives**

| $f(x)$ | $f'(x)$ |
|---|---|
| $x^n$ | $nx^{n-1}$ (any real $n$) |
| $e^x$ | $e^x$ |
| $\ln x$ | $1/x$ |
| $\sin x$ | $\cos x$ |
| $\cos x$ | $-\sin x$ |

(Trig rules need radians.)

**Combination rules**
- Linearity: $(au + bv)' = au' + bv'$.
- Product: $(uv)' = u'v + uv'$.
- Quotient: $\left(\dfrac uv\right)' = \dfrac{u'v - uv'}{v^2}$.
- Chain: $\dfrac{d}{dx}f(g(x)) = f'(g(x))\,g'(x)$.

Useful consequences: $\dfrac{d}{dx}e^{kx} = ke^{kx}$, $\dfrac{d}{dx}\sin(\omega t) = \omega\cos(\omega t)$, $\dfrac{d}{dx}\ln g(x) = \dfrac{g'(x)}{g(x)}$.`,
    },
    {
      kind: "visualize",
      title: "Check a rule against the picture",
      simId: "tangent",
      params: { fn: 4, x: 1, h: 0.5 },
      intro: md`This is $f(x) = \sin(x^2)$. The chain rule predicts $f'(x) = 2x\cos(x^2)$. The readout "Tangent slope" uses that formula; the secant slope is measured from the curve.`,
      prediction: {
        type: "choice",
        prompt: md`Using the chain rule, what is the slope of $\sin(x^2)$ at $x = 1$?`,
        options: ["2 cos 1 ≈ 1.081", "cos 1 ≈ 0.540", "2 sin 1 ≈ 1.683", "cos 2 ≈ −0.416"],
        explanation: "f′(x) = cos(x²)·2x; at x = 1 that's 2 cos 1 ≈ 1.081. Shrink h and the secant slope agrees.",
      },
      explore: md`Shrink $h$ and watch the secant slope converge on $1.081$. Switch to $x\sin x$ and check the product rule: $f'(x) = \sin x + x\cos x$. Then try $x/(1 + x^2)$, whose slope changes sign where the quotient rule's numerator $1 - x^2$ does.`,
    },
    {
      kind: "worked",
      title: "Worked example: all three rules at once",
      problem: md`Differentiate $f(x) = x^2e^{-3x}$, and find where its graph is flat.`,
      steps: [
        { label: "Product rule", body: md`$u = x^2$, $v = e^{-3x}$. $u' = 2x$; by the chain rule $v' = -3e^{-3x}$.` },
        { label: "Combine", body: md`$f'(x) = 2xe^{-3x} + x^2(-3e^{-3x}) = xe^{-3x}(2 - 3x)$.` },
        { label: "Flat points", body: md`$e^{-3x}$ is never zero, so $f'(x) = 0$ at $x = 0$ and $x = 2/3$.` },
      ],
      takeaway: "Factor the result: it makes the sign of the derivative, and so where the function rises and falls, easy to read.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "dr-chain" },
    { kind: "independent", title: "On your own", templateIds: ["dr-product", "dr-at-point", "dr-quotient"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the product, quotient and chain rules and the derivatives of eˣ, ln x, sin x and cos x. Why isn't the derivative of a product the product of derivatives?",
      keyIdeas: ["(uv)′ = u′v + uv′", "(u/v)′ = (u′v − uv′)/v²", "Chain: f′(g(x))·g′(x), rates multiply", "eˣ → eˣ, ln x → 1/x, sin → cos, cos → −sin", "Product: both factors change, giving two strips of area"],
      modelAnswer: md`The derivatives of $e^x$, $\ln x$, $\sin x$ and $\cos x$ are $e^x$, $1/x$, $\cos x$ and $-\sin x$. Products follow $(uv)' = u'v + uv'$, because when both factors change, the area $uv$ gains a strip from each change. Quotients follow $(u'v - uv')/v^2$. For a composite $f(g(x))$, rates multiply along the chain, giving $f'(g(x))\,g'(x)$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[linear-approximation]] uses $f'(a)$ to build the best straight-line approximation, and higher derivatives build Taylor series.
- [[first-order-odes|Differential equations]] such as $dy/dt = -ky$ are solved by recognising derivatives like that of $e^{-kt}$.
- [[partial-derivative|Partial derivatives]] apply the same rules while holding other variables fixed.
- The [[fundamental-theorem|Fundamental Theorem of Calculus]] runs these rules backwards to integrate.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["dr-chain", "dr-product", "dr-oscillation"], count: 3, pass: 2 / 3 },
  ],
};
