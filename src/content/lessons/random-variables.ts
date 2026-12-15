import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { binomialPmf, choose } from "@/components/sims/stats";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "rv-expect",
    conceptId: "random-variables",
    kind: "standard",
    difficulty: 1,
    context: "expected value from a table",
    generate(rng) {
      const xs = rng.pick([
        [0, 10, 50],
        [1, 2, 6],
        [-5, 0, 20],
        [2, 4, 10],
      ]);
      const ps = rng.pick([
        [0.5, 0.3, 0.2],
        [0.6, 0.3, 0.1],
        [0.2, 0.5, 0.3],
        [0.7, 0.2, 0.1],
      ]);
      const ans = xs.reduce((s, x, i) => s + x * ps[i], 0);
      const plain = (xs[0] + xs[1] + xs[2]) / 3;
      return {
        prompt: md`A random variable $X$ takes the values ${xs.join(", ")} with probabilities ${ps.join(", ")} respectively. Find $E[X]$.`,
        answerLabel: "E[X] =",
        answer: { type: "numeric", value: ans, absTol: 1e-6, relTol: 1e-6 },
        hints: [md`$E[X] = \sum_i x_i\,p_i$: a probability-weighted average.`],
        solution: [md`$E[X] = ${xs.map((x, i) => `${x}(${ps[i]})`).join(" + ")} = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: plain, errorType: "conceptual" as const, message: "That's the plain average of the values. Weight each value by its probability." }].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "rv-sd",
    conceptId: "random-variables",
    kind: "standard",
    difficulty: 2,
    context: "standard deviation of a discrete variable",
    generate(rng) {
      const v = rng.pick([
        { xs: [0, 1], ps: [0.5, 0.5] },
        { xs: [0, 2, 4], ps: [0.25, 0.5, 0.25] },
        { xs: [1, 3, 5], ps: [0.2, 0.6, 0.2] },
        { xs: [0, 10], ps: [0.8, 0.2] },
        { xs: [-1, 0, 1], ps: [0.3, 0.4, 0.3] },
      ]);
      const m = v.xs.reduce((s, x, i) => s + x * v.ps[i], 0);
      const m2 = v.xs.reduce((s, x, i) => s + x * x * v.ps[i], 0);
      const varX = m2 - m * m;
      const ans = Math.sqrt(varX);
      return {
        prompt: md`$X$ takes the values ${v.xs.join(", ")} with probabilities ${v.ps.join(", ")}. Find the standard deviation of $X$.`,
        answerLabel: "σ =",
        answer: { type: "numeric", value: ans, relTol: 0.002 },
        hints: [md`$\operatorname{Var}(X) = E[X^2] - (E[X])^2$.`, md`$\sigma = \sqrt{\operatorname{Var}(X)}$.`],
        solution: [md`$E[X] = ${fmt(m, 4)}$, $E[X^2] = ${fmt(m2, 4)}$.`, md`$\operatorname{Var} = ${fmt(m2, 4)} - ${fmt(m, 4)}^2 = ${fmt(varX, 4)}$, so $\sigma = ${fmt(ans, 4)}$.`],
        misconceptions: [
          { value: varX, errorType: "conceptual" as const, message: "That's the variance. The standard deviation is its square root, in the same units as X." },
          { value: Math.sqrt(m2), errorType: "algebraic" as const, message: "You need E[X²] minus the square of the mean before taking the root." },
        ].filter((x) => Math.abs(x.value - ans) / ans > 0.003),
      };
    },
  },
  {
    id: "rv-binomial",
    conceptId: "random-variables",
    kind: "standard",
    difficulty: 2,
    context: "exactly k successes",
    generate(rng) {
      const n = rng.pick([5, 6, 8, 10]);
      const p = rng.pick([0.1, 0.2, 0.3, 0.5]);
      const k = rng.int(1, 3);
      const ans = binomialPmf(n, p, k);
      return {
        prompt: md`Each of ${n} independent wind gusts exceeds a design load with probability ${p}. What is the probability that exactly ${k} of them do?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, relTol: 0.003 },
        hints: [md`Binomial: $P(K = k) = \binom{n}{k} p^k (1-p)^{n-k}$.`, md`$\binom{${n}}{${k}} = ${choose(n, k)}$.`],
        solution: [md`$P = \binom{${n}}{${k}}(${p})^{${k}}(${fmt(1 - p, 2)})^{${n - k}} = ${choose(n, k)}\times${fmt(p ** k, 4)}\times${fmt((1 - p) ** (n - k), 4)} = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: p ** k * (1 - p) ** (n - k), errorType: "conceptual" as const, message: `That's one particular ordering. There are C(${n},${k}) = ${choose(n, k)} orderings with exactly ${k} successes.` }].filter((m) => Math.abs(m.value - ans) / ans > 0.003),
      };
    },
  },
  {
    id: "rv-binom-sd",
    conceptId: "random-variables",
    kind: "standard",
    difficulty: 2,
    context: "spread of a binomial count",
    generate(rng) {
      const n = rng.pick([100, 200, 400, 1000]);
      const p = rng.pick([0.02, 0.05, 0.1, 0.25]);
      const ans = Math.sqrt(n * p * (1 - p));
      return {
        prompt: md`A batch of ${n} parts has each part defective independently with probability ${p}. What is the standard deviation of the number of defective parts?`,
        answerLabel: "σ =",
        answer: { type: "numeric", value: ans, relTol: 0.003 },
        hints: [md`For a binomial count, $\operatorname{Var} = np(1-p)$.`],
        solution: [md`$\sigma = \sqrt{${n}\times${p}\times${fmt(1 - p, 3)}} = ${fmt(ans, 4)}$, around a mean of $np = ${fmt(n * p, 4)}$.`],
        misconceptions: [
          { value: n * p * (1 - p), errorType: "conceptual" as const, message: "That's the variance; take the square root." },
          { value: Math.sqrt(n * p), errorType: "algebraic" as const, message: "Var = np(1 − p): you dropped the (1 − p)." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.004),
      };
    },
  },
  {
    id: "rv-concept",
    conceptId: "random-variables",
    kind: "conceptual",
    difficulty: 2,
    context: "rules for means and variances",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "X has standard deviation 3. What is the standard deviation of Y = 2X + 7?",
          options: ["6", "13", "12", "36"],
          fb: ["Right: Var(aX + b) = a²Var(X), so SD(Y) = |a|·SD(X) = 6. Adding a constant shifts without spreading.", "The +7 shifts the distribution; it doesn't widen it.", "Var(Y) = 4·9 = 36, and SD(Y) = 6; 12 mixes the two.", "36 is the variance of Y."],
        },
        {
          prompt: "X and Y are independent, each with standard deviation 4. What is the standard deviation of X + Y?",
          options: ["4√2 ≈ 5.66", "8", "4", "16"],
          fb: ["Right: for independent variables variances add: 16 + 16 = 32, SD = √32.", "Standard deviations don't add; variances do (for independent variables).", "Adding a second random quantity adds spread.", "That's a variance, not an SD of X + Y."],
        },
        {
          prompt: "Is E[X²] equal to (E[X])²?",
          options: ["No: E[X²] − (E[X])² is the variance, which is zero only if X never varies", "Yes, always", "Only for symmetric distributions", "Only if X is positive"],
          fb: ["Right. The gap between them is exactly Var(X) ≥ 0.", "Try X = ±1 with equal chance: E[X²] = 1 but E[X]² = 0.", "Symmetry doesn't help: the ±1 example is symmetric.", "Positivity doesn't make the variance vanish."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Means are linear; variances scale with the square and add for independent parts."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "rv-stack",
    conceptId: "random-variables",
    kind: "transfer",
    difficulty: 3,
    context: "tolerance stack-up",
    generate(rng) {
      const n = rng.pick([4, 9, 16, 25]);
      const s = rng.pick([0.02, 0.05, 0.1]);
      const m = rng.pick([2, 5, 10]);
      const ans = s * Math.sqrt(n);
      return {
        prompt: md`An assembly stacks ${n} spacers. Each spacer's thickness has mean ${m} mm and standard deviation ${s} mm, independently of the others. What is the standard deviation of the total stack height?`,
        answerLabel: "σ =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.003 },
        hints: ["The total is a sum of independent random variables.", "Variances add; standard deviations don't."],
        solution: [md`$\operatorname{Var}(\text{total}) = ${n}\times${s}^2 = ${fmt(n * s * s, 4)}$ mm², so $\sigma = ${s}\sqrt{${n}} = ${fmt(ans, 4)}$ mm.`, md`The mean height is $${n}\times${m} = ${n * m}$ mm. The spread grows like $\sqrt n$, not $n$: random errors partly cancel.`],
        misconceptions: [
          { value: n * s, errorType: "conceptual" as const, message: "Adding SDs assumes every spacer errs in the same direction (worst case). For independent errors, add variances." },
          { value: n * s * s, errorType: "conceptual" as const, message: "That's the variance of the total (in mm²); take the square root." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "random-variables",
  minutes: 40,
  objective: "Compute the expected value, variance and standard deviation of a random variable, use the binomial distribution, and combine independent variables.",
  stages: [
    {
      kind: "motivation",
      title: "Numbers that come out of chance",
      body: md`A gust load, the number of defective parts in a batch, the reading on a noisy sensor: each is a number you can't predict exactly but whose behaviour over many repetitions is very predictable.

A **random variable** is such a number. Two summaries describe most of what you need: where it centres (the **expected value**) and how widely it scatters (the **standard deviation**). Engineering margins, error bars and quality control are all built from these two numbers.`,
    },
    {
      kind: "intuition",
      title: "Long-run averages",
      body: md`The expected value is what the average settles to if you repeat the experiment many times. Roll a die 6000 times and the average roll is very close to 3.5, even though you never roll a 3.5.

The variance measures the typical squared distance from that mean, and its square root, the standard deviation, is a typical distance, in the same units as the variable.

Two rules carry a lot of weight. Means always add: $E[X + Y] = E[X] + E[Y]$. For **independent** variables, *variances* add, so the standard deviation of a sum grows only like the square root of the number of terms, because random errors partly cancel.`,
      question: {
        type: "choice",
        prompt: "You roll a fair die 600 times. Roughly how many sixes do you expect?",
        options: ["100", "60", "6", "600/36 ≈ 17"],
        explanation: "E[count] = np = 600 × 1/6 = 100.",
      },
    },
    {
      kind: "formal",
      title: "Definitions",
      body: md`For a discrete random variable $X$ with $P(X = x_i) = p_i$ (and $\sum p_i = 1$):
$$E[X] = \mu = \sum_i x_i p_i,\qquad \operatorname{Var}(X) = E[(X-\mu)^2] = E[X^2] - \mu^2,\qquad \sigma = \sqrt{\operatorname{Var}(X)}.$$
For a continuous variable with density $f(x)$, sums become integrals: $E[X] = \int x f(x)\,dx$.

| Rule | |
|---|---|
| Linearity | $E[aX + b] = aE[X] + b$, $\ E[X + Y] = E[X] + E[Y]$ |
| Scaling | $\operatorname{Var}(aX + b) = a^2\operatorname{Var}(X)$ |
| Independent sum | $\operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y)$ |

**Binomial distribution**: $K$ successes in $n$ independent trials with success probability $p$:
$$P(K = k) = \binom nk p^k(1-p)^{n-k},\qquad E[K] = np,\qquad \operatorname{Var}(K) = np(1-p).$$`,
    },
    {
      kind: "visualize",
      title: "Shape of a binomial",
      simId: "binomial",
      params: { n: 10, p: 0.5, normal: 0 },
      intro: md`Bars show $P(K = k)$. The shaded band is one standard deviation either side of the mean.`,
      prediction: {
        type: "choice",
        prompt: "Going from n = 10 to n = 40 trials (p = 0.5), the standard deviation of the number of successes:",
        options: ["Doubles", "Quadruples", "Stays the same", "Halves"],
        explanation: "σ = √(np(1−p)) grows like √n: four times the trials gives twice the spread (but half the relative spread).",
      },
      explore: md`Set $n = 40$ and turn on the normal approximation: the bars hug the curve. Now drop $p$ to 0.03: the distribution is lopsided and the normal curve fits badly, a warning sign for rare events.`,
    },
    {
      kind: "worked",
      title: "Worked example: expected cost of failures",
      problem: md`A satellite carries 3 independent reaction wheels, each failing during the mission with probability 0.1. How many failures do you expect, and what is the probability that at least 2 fail?`,
      steps: [
        { label: "Mean", body: md`$K \sim \text{Binomial}(3, 0.1)$, so $E[K] = 3\times0.1 = 0.3$.` },
        { label: "Two or three", body: md`$P(K = 2) = 3(0.1)^2(0.9) = 0.027$; $P(K = 3) = 0.001$.` },
        { label: "Answer", body: md`$P(K\ge2) = 0.028$: about a 3 % chance of losing the redundancy, which is the number a mission designer actually cares about.` },
      ],
      takeaway: "The expected value summarises the long run; the distribution answers the risk questions.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "rv-expect" },
    { kind: "independent", title: "On your own", templateIds: ["rv-sd", "rv-binomial", "rv-binom-sd", "rv-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Define expected value, variance and standard deviation, give the binomial mean and variance, and explain why the spread of a sum of independent errors grows like √n.",
      keyIdeas: ["E[X] = Σ x p, a probability-weighted average", "Var = E[X²] − E[X]²; SD is its square root", "Binomial: mean np, variance np(1−p)", "Independent variances add, SDs don't", "SD of a sum of n equal independent terms = σ√n"],
      modelAnswer: md`The expected value $E[X] = \sum x_i p_i$ is the long-run average. The variance $E[X^2] - E[X]^2$ measures squared spread, and the standard deviation is its square root, in the units of $X$. A binomial count of successes in $n$ trials has mean $np$ and variance $np(1-p)$. For independent variables variances add, so $n$ independent errors each of SD $\sigma$ give a total of SD $\sigma\sqrt n$, not $n\sigma$: some errors cancel others.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Averages of many random variables become [[normal-distribution|normally distributed]], whatever the original shape.
- Variance addition is the core of [[measurement-uncertainty|error propagation]].
- In turbulence, the velocity at a point is a random variable: [[rans-modeling|RANS models]] predict its mean, and the Reynolds stresses are its variances and covariances.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["rv-sd", "rv-binomial", "rv-stack"], count: 3, pass: 2 / 3 },
  ],
};
