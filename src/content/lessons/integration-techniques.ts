import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "it-sub-power",
    conceptId: "integration-techniques",
    kind: "standard",
    difficulty: 2,
    context: "substitution with a power",
    generate(rng) {
      const n = rng.pick([2, 3, 4]);
      const ans = (2 ** (n + 1) - 1) / (n + 1);
      return {
        prompt: md`Evaluate $\displaystyle\int_0^{1} 2x\,(x^2 + 1)^{${n}}\,dx$.`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: ans, relTol: 0.0005 },
        hints: [md`Let $u = x^2 + 1$, so $du = 2x\,dx$.`, md`Change the limits too: $x = 0 \Rightarrow u = 1$; $x = 1 \Rightarrow u = 2$.`],
        solution: [md`$\displaystyle\int_1^{2} u^{${n}}\,du = \left[\frac{u^{${n + 1}}}{${n + 1}}\right]_1^2 = \frac{2^{${n + 1}} - 1}{${n + 1}} = ${fmt(ans, 5)}$.`],
        misconceptions: [
          { value: 2 ** (n + 1) / (n + 1), errorType: "algebraic", message: "With u-limits 1 to 2, subtract the value at u = 1, which isn't zero." },
          { value: (2 ** (n + 1) - 1) / (n + 1) / 2, errorType: "algebraic", message: "du = 2x dx already absorbs the 2x: there's no extra ½." },
        ],
      };
    },
  },
  {
    id: "it-sub-exp",
    conceptId: "integration-techniques",
    kind: "standard",
    difficulty: 2,
    context: "substitution with an exponential",
    generate(rng) {
      const a = rng.pick([1, 1.5, 2]);
      const ans = (Math.exp(a * a) - 1) / 2;
      return {
        prompt: md`Evaluate $\displaystyle\int_0^{${a}} x\,e^{x^2}\,dx$.`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`Let $u = x^2$: $du = 2x\,dx$, so $x\,dx = \tfrac12du$.`, md`New limits: $u$ from 0 to $${fmt(a * a, 3)}$.`],
        solution: [md`$\tfrac12\int_0^{${fmt(a * a, 3)}} e^u\,du = \tfrac12\left(e^{${fmt(a * a, 3)}} - 1\right) = ${fmt(ans, 5)}$.`],
        misconceptions: [{ value: Math.exp(a * a) - 1, errorType: "algebraic", message: "x dx = ½ du: keep the factor ½." }],
      };
    },
  },
  {
    id: "it-parts",
    conceptId: "integration-techniques",
    kind: "standard",
    difficulty: 3,
    context: "integration by parts",
    generate(rng) {
      const k = rng.pick([1, 2, 3]);
      const e = Math.exp(k);
      const ans = e / k - e / (k * k) + 1 / (k * k);
      return {
        prompt: md`Evaluate $\displaystyle\int_0^{1} x\,e^{${k === 1 ? "" : k}x}\,dx$.`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`By parts: $\int u\,dv = uv - \int v\,du$, with $u = x$ (it gets simpler when differentiated).`, md`$dv = e^{${k}x}dx \Rightarrow v = e^{${k}x}/${k}$.`],
        solution: [
          md`$\int_0^1 x e^{${k}x}dx = \left[\dfrac{x e^{${k}x}}{${k}}\right]_0^1 - \dfrac{1}{${k}}\int_0^1 e^{${k}x}dx$.`,
          md`$= \dfrac{e^{${k}}}{${k}} - \dfrac{e^{${k}} - 1}{${k * k}} = ${fmt(ans, 5)}$.`,
        ],
        misconceptions: [{ value: e / k, errorType: "algebraic", message: "That's only the uv term: subtract ∫ v du as well." }],
      };
    },
  },
  {
    id: "it-choose",
    conceptId: "integration-techniques",
    kind: "conceptual",
    difficulty: 2,
    context: "choosing a technique",
    generate(rng) {
      const v = rng.pick([
        { tex: md`\int x\cos x\,dx`, i: 1, why: "A product of unrelated factors where differentiating x simplifies it: by parts with u = x." },
        { tex: md`\int \cos x\,e^{\sin x}\,dx`, i: 0, why: "cos x is the derivative of the inner function sin x: substitute u = sin x." },
        { tex: md`\int (3x^2 + 2x)\,dx`, i: 2, why: "A sum of powers: integrate term by term with the power rule." },
        { tex: md`\int x^2\ln x\,dx`, i: 1, why: "By parts with u = ln x, whose derivative 1/x is simpler." },
        { tex: md`\int \frac{2x}{x^2 + 1}\,dx`, i: 0, why: "The numerator is the derivative of the denominator: u = x² + 1 gives ln(x² + 1)." },
      ]);
      const names = ["Substitution", "Integration by parts", "Power rule, term by term", "Partial fractions"];
      const order = [v.i, ...[0, 1, 2, 3].filter((k) => k !== v.i)];
      return {
        prompt: md`Which technique is the natural first choice for $\displaystyle${v.tex}$?`,
        answer: {
          type: "choice",
          options: order.map((k) => names[k]),
          correctIndex: 0,
          optionFeedback: [v.why, ...order.slice(1).map(() => "Possible in principle, but not the natural route here. " + v.why)],
          optionErrorTypes: [undefined, "strategy", "strategy", "strategy"],
        },
        hints: ["Look for an inner function whose derivative also appears (substitution), or a product where one factor simplifies when differentiated (parts)."],
        solution: [v.why],
      };
    },
  },
  {
    id: "it-work",
    conceptId: "integration-techniques",
    kind: "transfer",
    difficulty: 3,
    context: "work done by a fading force",
    alsoExercises: ["work-energy"],
    generate(rng) {
      const F0 = rng.pick([100, 200, 500]);
      const L = rng.pick([0.5, 1, 2]);
      const D = rng.pick([1, 2, 3]);
      const W = F0 * L * L * (1 - Math.exp(-D / L) * (1 + D / L));
      return {
        prompt: md`A cable tensioner pulls with force $F(x) = ${F0}\,x\,e^{-x/${L}}$ N, where $x$ is the displacement in metres. How much work does it do over the first ${D} m?`,
        answerLabel: "W =",
        answer: { type: "numeric", value: W, unit: "J", relTol: 0.005 },
        hints: [md`$W = \int_0^{${D}} F(x)\,dx$. Integrate by parts with $u = x$, $dv = e^{-x/L}dx$.`, md`$\int x e^{-x/L}dx = -Lxe^{-x/L} - L^2 e^{-x/L}$.`],
        solution: [
          md`$\int_0^{D} x e^{-x/L}dx = L^2\left[1 - e^{-D/L}(1 + D/L)\right]$.`,
          md`$W = ${F0}\times${L}^2\times\left[1 - e^{-${fmt(D / L, 3)}}(1 + ${fmt(D / L, 3)})\right] = ${fmt(W, 4)}$ J.`,
        ],
        misconceptions: [{ value: F0 * L * L * (1 - Math.exp(-D / L)), errorType: "algebraic", message: "Don't drop the uv boundary term −Lx e^(−x/L): it gives the (1 + D/L) factor." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "integration-techniques",
  minutes: 45,
  objective: "Find antiderivatives by substitution and by parts, and choose which technique fits an integrand.",
  stages: [
    {
      kind: "motivation",
      title: "Running the rules backwards",
      body: md`Differentiation is mechanical: the [[differentiation-rules|differentiation rules]] handle any formula. Integration isn't. There is no product rule for integrals, and some innocent-looking functions such as $e^{-x^2}$ have no elementary antiderivative at all.

What we do have are two techniques that undo the two big differentiation rules. **Substitution** undoes the chain rule; **integration by parts** undoes the product rule. Together with a table of basic integrals, they handle most integrals you'll meet in mechanics, thermodynamics and fluid flow.`,
    },
    {
      kind: "intuition",
      title: "Spotting the pattern",
      body: md`**Substitution.** The chain rule says $\dfrac{d}{dx}\sin(x^2) = \cos(x^2)\cdot 2x$. So if you're asked for $\int 2x\cos(x^2)\,dx$, notice the inner function $x^2$ *and its derivative* $2x$ both appear. Rename $u = x^2$, $du = 2x\,dx$, and the integral becomes $\int\cos u\,du$.

**By parts.** The product rule $(uv)' = u'v + uv'$ rearranges to $\int u\,dv = uv - \int v\,du$. It trades one integral for another: useful when $u$ gets simpler when differentiated (like $x$, or $\ln x$) and $dv$ is easy to integrate (like $e^x$ or $\sin x$).`,
      question: {
        type: "choice",
        prompt: md`For $\int x^3\cos(x^4)\,dx$, the right substitution is:`,
        options: ["u = x⁴", "u = x³", "u = cos x", "u = cos(x⁴)"],
        explanation: "du = 4x³ dx, and x³ dx is right there in the integrand: it becomes ¼∫cos u du.",
      },
    },
    {
      kind: "formal",
      title: "The two techniques",
      body: md`**Substitution.** If $u = g(x)$, then
$$\int f(g(x))\,g'(x)\,dx = \int f(u)\,du, \qquad \int_a^b f(g(x))\,g'(x)\,dx = \int_{g(a)}^{g(b)} f(u)\,du.$$
For definite integrals, change the limits to $u$-values (or substitute back before evaluating, but not both).

**Integration by parts.**
$$\int u\,dv = uv - \int v\,du, \qquad \int_a^b u\,dv = \big[uv\big]_a^b - \int_a^b v\,du.$$
A good choice of $u$, in rough order of preference: logarithms, inverse trig, algebraic (powers of $x$), trig, exponentials ("LIATE").

**Other tools** you'll meet: partial fractions for rational functions, trigonometric identities such as $\sin^2x = \tfrac12(1 - \cos 2x)$, and numerical integration when nothing else works.`,
    },
    {
      kind: "visualize",
      title: "A substitution you can see",
      simId: "riemann",
      params: { mode: 1, fn: 4, a: 0, b: 1.5, n: 10, rule: 2 },
      intro: md`The integrand is $2x\cos(x^2)$. Substituting $u = x^2$ predicts that the accumulated area is $A(x) = \sin(x^2)$: the blue curve.`,
      prediction: {
        type: "choice",
        prompt: md`By substitution, $\int_0^{b} 2x\cos(x^2)\,dx = \sin(b^2)$. At which $b$ in $[0, 3]$ does the accumulated area first return to zero?`,
        options: ["b = √π ≈ 1.77", "b = π ≈ 3.14", "b = π/2 ≈ 1.57", "It never returns to zero"],
        explanation: "sin(b²) = 0 when b² = π. The positive area before √(π/2) is cancelled by the negative lobe after it.",
      },
      explore: md`Drag $b$ to about 1.8 and check that "A(b)" is nearly zero. Switch to Riemann sum mode: with few strips this oscillating integrand is badly approximated near $x = 3$, which is why exact antiderivatives are worth finding.`,
    },
    {
      kind: "worked",
      title: "Worked example: by parts",
      problem: md`Evaluate $\int_0^{\pi} x\sin x\,dx$.`,
      steps: [
        { label: "Choose", body: md`$u = x$ (simplifies), $dv = \sin x\,dx$, so $du = dx$, $v = -\cos x$.` },
        { label: "Apply", body: md`$\int_0^\pi x\sin x\,dx = \big[-x\cos x\big]_0^\pi + \int_0^\pi\cos x\,dx$.` },
        { label: "Evaluate", body: md`$[-x\cos x]_0^\pi = -\pi\cos\pi - 0 = \pi$, and $\int_0^\pi \cos x\,dx = [\sin x]_0^\pi = 0$. Total: $\pi$.` },
      ],
      takeaway: "Pick u to get simpler when differentiated; check the leftover integral is easier than the original.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "it-sub-power" },
    { kind: "independent", title: "On your own", templateIds: ["it-choose", "it-sub-exp", "it-parts"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe substitution and integration by parts: which differentiation rule each undoes, and how to tell which to use.",
      keyIdeas: ["Substitution undoes the chain rule: look for g(x) and g′(x)", "Change the limits for a definite integral", "By parts undoes the product rule: ∫u dv = uv − ∫v du", "Choose u that simplifies when differentiated (LIATE)", "Not every integral has an elementary antiderivative"],
      modelAnswer: md`Substitution reverses the chain rule: when an inner function $g(x)$ and its derivative $g'(x)$ both appear, set $u = g(x)$ and integrate in $u$, changing the limits for a definite integral. Integration by parts reverses the product rule: $\int u\,dv = uv - \int v\,du$, choosing $u$ to get simpler when differentiated (logs, powers of $x$) and $dv$ easy to integrate. Some integrals, like $\int e^{-x^2}dx$, have no elementary antiderivative and must be done numerically.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Solving [[first-order-odes]] by separation of variables or integrating factors needs both techniques.
- [[multiple-integrals]] reduce to these single integrals, one variable at a time.
- [[work-energy|Work]] and energy integrals with varying forces, and the [[boundary-layer|boundary layer]] momentum integral, are evaluated this way.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["it-sub-exp", "it-parts", "it-work"], count: 3, pass: 2 / 3 },
  ],
};
