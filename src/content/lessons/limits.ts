import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "lim-factor",
    conceptId: "limits",
    kind: "standard",
    difficulty: 2,
    context: "removable 0/0 by factoring",
    generate(rng) {
      const r = rng.pick([1, 2, 3, -1, -2, 4]);
      let s = rng.pick([-3, -1, 2, 5, 0, 1]);
      if (s === r) s += 2;
      // (x − r)(x − s) / (x − r) → r − s
      const b = -(r + s);
      const c = r * s;
      const L = r - s;
      const num = `x^2 ${b < 0 ? "-" : "+"} ${Math.abs(b)}x ${c < 0 ? "-" : "+"} ${Math.abs(c)}`.replace(" + 0x", "").replace(" - 0x", "").replace(/ [+-] 0$/, "").replace(" 1x", " x");
      return {
        prompt: md`Evaluate $\displaystyle\lim_{x\to ${r}} \frac{${num}}{x ${r < 0 ? "+" : "-"} ${Math.abs(r)}}$.`,
        answerLabel: "limit =",
        answer: { type: "numeric", value: L, absTol: 1e-6 },
        hints: [md`Substituting $x = ${r}$ gives $0/0$, which tells you nothing yet. Factor the numerator.`, md`The numerator has $(x ${r < 0 ? "+" : "-"} ${Math.abs(r)})$ as a factor.`],
        solution: [
          md`$${num} = (x ${r < 0 ? "+" : "-"} ${Math.abs(r)})(x ${s < 0 ? "+" : "-"} ${Math.abs(s)})$.`,
          md`For $x \ne ${r}$ the fraction equals $x ${s < 0 ? "+" : "-"} ${Math.abs(s)}$, which approaches $${r} - (${s}) = ${L}$.`,
        ],
        misconceptions: L !== 0 ? [{ value: 0, errorType: "conceptual", message: "0/0 isn't 0, it's undetermined: simplify first, then let x approach the point." }] : [],
      };
    },
  },
  {
    id: "lim-infinity",
    conceptId: "limits",
    kind: "standard",
    difficulty: 2,
    context: "rational function at infinity",
    generate(rng) {
      const a = rng.pick([2, 3, 5, 6, -4]);
      const d = rng.pick([1, 2, 4, 3]);
      const b = rng.pick([1, -7, 5]);
      const c = rng.pick([4, 9, -3]);
      const e = rng.pick([2, 5, 1]);
      const L = a / d;
      return {
        prompt: md`Find $\displaystyle\lim_{x\to\infty} \frac{${a}x^2 ${b < 0 ? "-" : "+"} ${Math.abs(b)}x ${c < 0 ? "-" : "+"} ${Math.abs(c)}}{${d === 1 ? "" : d}x^2 + ${e}}$.`,
        answerLabel: "limit =",
        answer: { type: "numeric", value: L, relTol: 0.001 },
        hints: ["For huge x, only the highest power in the top and the bottom matters.", md`Divide top and bottom by $x^2$: the other terms go to zero.`],
        solution: [md`Dividing by $x^2$: $\dfrac{${a} + ${b}/x + ${c}/x^2}{${d} + ${e}/x^2} \to \dfrac{${a}}{${d}} = ${fmt(L, 4)}$.`],
        misconceptions: [{ value: c / e, errorType: "conceptual" as const, message: "That's the value at x = 0. As x → ∞ the leading terms dominate." }].filter((m) => Math.abs(m.value - L) > 1e-6),
      };
    },
  },
  {
    id: "lim-sin",
    conceptId: "limits",
    kind: "standard",
    difficulty: 3,
    context: "sin(kx)/x near zero",
    generate(rng) {
      const k = rng.pick([2, 3, 5, 0.5, 4]);
      const m = rng.pick([1, 2]);
      const L = k / m;
      return {
        prompt: md`Using $\displaystyle\lim_{u\to0}\frac{\sin u}{u} = 1$, evaluate $\displaystyle\lim_{x\to0}\frac{\sin(${k}x)}{${m === 1 ? "" : m}x}$.`,
        answerLabel: "limit =",
        answer: { type: "numeric", value: L, relTol: 0.001 },
        hints: [md`Let $u = ${k}x$; then $x = u/${k}$.`, md`$\dfrac{\sin(${k}x)}{${m === 1 ? "" : m}x} = \dfrac{${k}}{${m}}\cdot\dfrac{\sin u}{u}$.`],
        solution: [md`Rewrite as $\dfrac{${k}}{${m}}\cdot\dfrac{\sin(${k}x)}{${k}x}$; the second factor $\to 1$, so the limit is $${fmt(L, 4)}$.`, md`Near zero, $\sin(${k}x) \approx ${k}x$: the small-angle approximation.`],
        misconceptions: [{ value: 1 / m, errorType: "conceptual" as const, message: "sin(kx) ≈ kx near zero, not x: the k stays." }].filter((x) => Math.abs(x.value - L) > 1e-9),
      };
    },
  },
  {
    id: "lim-concept",
    conceptId: "limits",
    kind: "conceptual",
    difficulty: 2,
    context: "what a limit does and doesn't say",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`If $\lim_{x\to2} f(x) = 5$, what can you say about $f(2)$?`,
          options: ["Nothing: f(2) could be 5, something else, or undefined", "f(2) = 5", "f(2) is undefined", "f(2) is close to 5 but not equal"],
          fb: ["Right: the limit only depends on values NEAR 2, never at 2.", "Only if f is continuous at 2.", "It may or may not be defined.", "f(2) is a single number; it either equals 5 or it doesn't."],
        },
        {
          prompt: "The limit of a function at a point exists exactly when:",
          options: ["The left and right limits both exist and are equal", "The function is defined there", "The function is defined on both sides", "The graph has no gaps anywhere"],
          fb: ["Right: both one-sided approaches must agree on one value.", "Being defined at the point is irrelevant to the limit.", "Values can be defined but jump.", "Gaps elsewhere don't matter."],
        },
        {
          prompt: md`$f(x) = 1/x^2$ as $x \to 0$:`,
          options: ["Grows without bound; no finite limit", "Approaches 0", "Approaches 1", "Has different left and right limits"],
          fb: ["Right: 1/x² → ∞ from both sides. We write lim = ∞ but it's not a number.", "As x shrinks, 1/x² grows.", "Try x = 0.01: 1/x² = 10 000.", "x² is positive on both sides, so both sides blow up the same way."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A limit describes where outputs head as inputs close in, not the output at the point."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "lim-velocity",
    conceptId: "limits",
    kind: "transfer",
    difficulty: 3,
    context: "instantaneous velocity as a limit",
    alsoExercises: ["derivative", "kinematics"],
    generate(rng) {
      const g2 = 4.9;
      const t0 = rng.pick([1, 1.5, 2.5, 3]);
      const v = 2 * g2 * t0;
      return {
        prompt: md`A stone falls $s(t) = 4.9t^2$ metres in $t$ seconds. Its average velocity over $[${t0},\ ${t0} + h]$ is $\dfrac{s(${t0} + h) - s(${t0})}{h}$. What does this approach as $h \to 0$?`,
        answerLabel: "v =",
        answer: { type: "numeric", value: v, unit: "m/s", relTol: 0.005 },
        hints: [md`Expand: $4.9(${t0} + h)^2 - 4.9(${t0})^2 = 4.9(${2 * t0}h + h^2)$.`, md`Divide by $h$: $4.9(${2 * t0} + h)$, then let $h \to 0$.`],
        solution: [md`$\dfrac{4.9(${2 * t0}h + h^2)}{h} = 4.9(${2 * t0} + h) \to 4.9\times${2 * t0} = ${fmt(v, 4)}$ m/s.`, "That limit is the instantaneous velocity, the derivative s′(t)."],
        misconceptions: [
          { value: 4.9 * t0 * t0, errorType: "conceptual", message: "That's the distance fallen, not the velocity." },
          { value: 4.9 * t0, errorType: "algebraic", message: "Expanding (t + h)² gives 2t·h, so the limit is 2·4.9·t." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "limits",
  minutes: 22,
  objective: "Evaluate limits by simplifying, by comparing leading terms, and by checking both sides.",
  stages: [
    {
      kind: "motivation",
      title: "Infinitely close, precisely",
      body: md`To find a speed at one instant, you'd divide distance by time, but over an instant both are zero, and $0/0$ is meaningless. For two thousand years this blocked mathematics.

The way out is to ask a different question: **as** the time interval shrinks, what value does the average speed **head towards**? That target is a *limit*. Every derivative and every integral in calculus is a limit in disguise.`,
    },
    {
      kind: "intuition",
      title: "Closing in from both sides",
      body: md`Take $f(x) = \dfrac{x^2 - 1}{x - 1}$. At $x = 1$ it's $0/0$, undefined. But try nearby values:

| $x$ | 0.9 | 0.99 | 0.999 | 1.001 | 1.01 | 1.1 |
|---|---|---|---|---|---|---|
| $f(x)$ | 1.9 | 1.99 | 1.999 | 2.001 | 2.01 | 2.1 |

From both sides the outputs close in on 2. So $\lim_{x\to1} f(x) = 2$, even though $f(1)$ doesn't exist. (Factoring shows why: $f(x) = x + 1$ everywhere except at the hole.)

A limit fails to exist if the two sides head to different values (a jump), or if the outputs blow up.`,
      question: {
        type: "choice",
        prompt: md`$g(x) = 3$ for $x \ne 0$, and $g(0) = 7$. What is $\lim_{x\to0} g(x)$?`,
        options: ["3", "7", "It doesn't exist", "5"],
        explanation: "Near 0 (but not at 0) every value is 3. The value AT the point is irrelevant to the limit.",
      },
    },
    {
      kind: "formal",
      title: "Definition and techniques",
      body: md`$\lim_{x\to a} f(x) = L$ means $f(x)$ can be made as close to $L$ as you like by taking $x$ close enough to $a$ (but not equal to $a$). Formally: for every $\varepsilon > 0$ there is a $\delta > 0$ with $|f(x) - L| < \varepsilon$ whenever $0 < |x - a| < \delta$.

**One-sided** limits $x\to a^-$ and $x \to a^+$ approach from the left or right; the limit exists iff both exist and agree.

**Continuity:** $f$ is continuous at $a$ when $\lim_{x\to a} f(x) = f(a)$. Then you may just substitute.

**Techniques for $0/0$:**
1. Factor and cancel the common factor.
2. Rationalise roots: multiply by the conjugate.
3. Use standard limits: $\displaystyle\lim_{x\to0}\frac{\sin x}{x} = 1$, $\displaystyle\lim_{x\to0}(1+x)^{1/x} = e$.

**At infinity**, for a ratio of polynomials only the leading terms matter: divide top and bottom by the highest power.`,
    },
    {
      kind: "visualize",
      title: "Approach from both sides",
      simId: "limit",
      params: { c: 0, logd: -0.3 },
      intro: md`Blue and amber dots sit at $a - \delta$ and $a + \delta$. Shrink $\delta$ (or press "Approach") and watch their outputs. The open circle marks the hole where the function itself is undefined.`,
      prediction: {
        type: "choice",
        prompt: "Switch to the step function, which jumps from 0 to 1 at x = 0. As δ → 0, the two readouts will:",
        options: ["Stay apart: left stays 0, right stays 1", "Meet at 0.5", "Both approach 1", "Both approach 0"],
        explanation: "Each side approaches its own value. Different one-sided limits mean the two-sided limit does not exist.",
      },
      explore: md`Try $\sin x / x$: both sides approach 1 even though the formula breaks at 0. Try $(1 + x)^{1/x}$: you're watching $e = 2.71828\ldots$ appear. At $\delta = 10^{-4}$ with $(x^2-1)/(x-1)$, look at the last digits: floating-point rounding is a real hazard in computing limits numerically.`,
    },
    {
      kind: "worked",
      title: "Worked example: rationalising",
      problem: md`Find $\displaystyle\lim_{x\to0}\frac{\sqrt{x + 9} - 3}{x}$.`,
      steps: [
        { label: "Spot 0/0", body: md`At $x = 0$: $(\sqrt9 - 3)/0 = 0/0$.` },
        { label: "Multiply by the conjugate", body: md`$\dfrac{\sqrt{x+9} - 3}{x}\cdot\dfrac{\sqrt{x+9} + 3}{\sqrt{x+9} + 3} = \dfrac{(x + 9) - 9}{x(\sqrt{x+9} + 3)} = \dfrac{1}{\sqrt{x + 9} + 3}$.` },
        { label: "Now substitute", body: md`The simplified form is continuous at 0: the limit is $\dfrac{1}{3 + 3} = \dfrac16$.` },
      ],
      takeaway: "That limit is the derivative of √x at x = 9, which is 1/(2·3). Limits like this are what derivatives are made of.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "lim-factor" },
    { kind: "independent", title: "On your own", templateIds: ["lim-concept", "lim-infinity", "lim-sin"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What does lim x→a f(x) = L mean, when does a limit fail to exist, and how do you handle 0/0?",
      keyIdeas: ["Outputs approach L as x approaches a (not at a)", "f(a) itself doesn't matter", "Left and right limits must agree", "Jumps and blow-ups mean no finite limit", "0/0: factor, rationalise or use standard limits"],
      modelAnswer: md`$\lim_{x\to a} f(x) = L$ means $f(x)$ gets arbitrarily close to $L$ as $x$ gets close to $a$, without ever using the value at $a$ itself. The limit exists only if the left and right approaches give the same value; a jump or an unbounded blow-up means there is no finite limit. A $0/0$ form is undetermined, so you simplify first, by factoring and cancelling, multiplying by a conjugate, or using standard limits such as $\sin x/x \to 1$, then substitute.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[derivative|derivative]] is a limit of difference quotients.
- The [[definite-integral|definite integral]] is a limit of Riemann sums.
- Taylor series ([[linear-approximation]]) are limits of polynomials.
- In CFD, a numerical scheme is *consistent* if its discrete equations approach the PDE in the limit $\Delta x, \Delta t \to 0$ ([[finite-differences]]).`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["lim-factor", "lim-infinity", "lim-velocity"], count: 3, pass: 2 / 3 },
  ],
};
