import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { normalCdf } from "@/components/sims/stats";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "nd-z",
    conceptId: "normal-distribution",
    kind: "standard",
    difficulty: 1,
    context: "z-scores",
    generate(rng) {
      const mu = rng.pick([20, 50, 100, 300]);
      const s = rng.pick([2, 4, 5, 8]);
      const z = rng.pick([-2.5, -1.5, -0.75, 0.5, 1.25, 2, 3]);
      const x = mu + z * s;
      return {
        prompt: md`Readings from a load cell are normally distributed with mean ${mu} N and standard deviation ${s} N. What is the z-score of a reading of ${fmt(x, 4)} N?`,
        answerLabel: "z =",
        answer: { type: "numeric", value: z, absTol: 0.005 },
        hints: [md`$z = (x - \mu)/\sigma$: how many standard deviations from the mean.`],
        solution: [md`$z = (${fmt(x, 4)} - ${mu})/${s} = ${z}$.`],
        misconceptions: [
          { value: -z, errorType: "sign" as const, message: "Subtract the mean from the reading, not the other way round: readings above the mean have positive z." },
          { value: (x - mu) / (s * s), errorType: "algebraic" as const, message: "Divide by the standard deviation, not the variance." },
        ].filter((m) => Math.abs(m.value - z) > 0.01),
      };
    },
  },
  {
    id: "nd-prob",
    conceptId: "normal-distribution",
    kind: "standard",
    difficulty: 2,
    context: "probability below a value",
    generate(rng) {
      const { mu, s } = rng.pick([
        { mu: 9.81, s: 0.04 },
        { mu: 250, s: 6 },
        { mu: 1.2, s: 0.05 },
        { mu: 72, s: 3 },
      ]);
      const z = rng.pick([-1.5, -1, -0.5, 0.5, 1, 1.5, 2]);
      const x = mu + z * s;
      const ans = normalCdf(z) * 100;
      return {
        prompt: md`A quantity is normally distributed with mean ${mu} and standard deviation ${s}. What percentage of values fall below ${fmt(x, 5)}?`,
        answerLabel: "P (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.005, absTol: 0.2 },
        hints: ["Convert to a z-score first.", md`$z = ${z}$; then use $\Phi(z)$ (a table, or 68–95–99.7 for whole numbers).`],
        solution: [md`$z = (${fmt(x, 5)} - ${mu})/${s} = ${z}$.`, md`$P(X < x) = \Phi(${z}) = ${fmt(ans, 4)}\,\%$.`],
        misconceptions: [{ value: 100 - ans, errorType: "conceptual" as const, message: "That's the area above the value. Below a point with z < 0 is less than half; above z > 0 is more than half." }],
      };
    },
  },
  {
    id: "nd-se",
    conceptId: "normal-distribution",
    kind: "standard",
    difficulty: 2,
    context: "standard error of a mean",
    generate(rng) {
      const s = rng.pick([0.4, 1.2, 2.5, 6]);
      const n = rng.pick([4, 9, 16, 25, 36, 100]);
      const ans = s / Math.sqrt(n);
      return {
        prompt: md`${n} repeated measurements of a pressure drop scatter with standard deviation ${s} Pa. What is the standard error (the standard deviation) of their mean?`,
        answerLabel: "σ_mean =",
        answer: { type: "numeric", value: ans, unit: "Pa", relTol: 0.003 },
        hints: [md`$\sigma_{\bar x} = \sigma/\sqrt n$.`],
        solution: [md`$\sigma_{\bar x} = ${s}/\sqrt{${n}} = ${fmt(ans, 4)}$ Pa. Averaging ${n} readings narrows the uncertainty by $\sqrt{${n}} = ${Math.sqrt(n)}$.`],
        misconceptions: [
          { value: s / n, errorType: "algebraic" as const, message: "The spread of a mean shrinks like 1/√n, not 1/n (variances add)." },
          { value: s, errorType: "conceptual" as const, message: "That's the scatter of single readings. The mean of many readings is much less uncertain." },
        ],
      };
    },
  },
  {
    id: "nd-n-needed",
    conceptId: "normal-distribution",
    kind: "standard",
    difficulty: 3,
    context: "how many repeats are needed",
    generate(rng) {
      const s = rng.pick([0.3, 0.5, 0.8, 1.2]);
      const e = rng.pick([0.1, 0.15, 0.2]);
      const ans = Math.ceil((s / e) ** 2 - 1e-9);
      return {
        prompt: md`Single readings of a flow rate scatter with standard deviation ${s} L/min. How many readings must you average for the standard error of the mean to be at most ${e} L/min?`,
        answerLabel: "n =",
        answer: { type: "numeric", value: ans, absTol: 0.5 },
        hints: [md`Solve $\sigma/\sqrt n \le ${e}$ for $n$.`, "Round up to a whole number of readings."],
        solution: [md`$\sqrt n \ge ${s}/${e} = ${fmt(s / e, 4)}$, so $n \ge ${fmt((s / e) ** 2, 4)}$, i.e. $n = ${ans}$.`, "Halving the uncertainty costs four times the measurements."],
        misconceptions: [{ value: Math.ceil(s / e - 1e-9), errorType: "algebraic" as const, message: "√n must be at least σ/target, so n is the square of that." }].filter((m) => Math.abs(m.value - ans) > 0.5),
      };
    },
  },
  {
    id: "nd-concept",
    conceptId: "normal-distribution",
    kind: "conceptual",
    difficulty: 2,
    context: "what the normal distribution and the CLT say",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Wait times at a service desk are strongly right-skewed. What does the central limit theorem say about the average of 50 wait times?",
          options: ["Its distribution is close to normal, centred on the true mean, with SD σ/√50", "Each wait time becomes normally distributed", "The average is skewed just like the data", "The average equals the median"],
          fb: ["Right. The CLT is about averages (and sums) of many independent values, whatever their distribution.", "The individual data keep their skewed distribution; only averages become normal.", "Averaging washes out the skew as n grows.", "The CLT says nothing about the median."],
        },
        {
          prompt: "For a normal distribution, roughly what share of values lie within two standard deviations of the mean?",
          options: ["95 %", "68 %", "99.7 %", "50 %"],
          fb: ["Right: 68 % within 1σ, 95 % within 2σ, 99.7 % within 3σ.", "68 % is within one standard deviation.", "99.7 % is within three.", "50 % lies on each side of the mean."],
        },
        {
          prompt: "You quadruple the number of measurements you average. The standard error of the mean:",
          options: ["Halves", "Quarters", "Stays the same", "Doubles"],
          fb: ["Right: σ/√n with n × 4 divides it by √4 = 2.", "It scales with 1/√n, not 1/n.", "More data always narrows the mean's uncertainty (for random errors).", "More data can't make the mean less certain."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Distinguish the spread of single values from the spread of their average."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "nd-tolerance",
    conceptId: "normal-distribution",
    kind: "transfer",
    difficulty: 3,
    context: "out-of-tolerance parts",
    alsoExercises: ["random-variables"],
    generate(rng) {
      const s = rng.pick([0.004, 0.005, 0.01]);
      const k = rng.pick([1.5, 2, 2.5, 3]);
      const t = +(k * s).toFixed(6);
      const ans = 2 * (1 - normalCdf(k)) * 100;
      return {
        prompt: md`Machined shaft diameters are normally distributed around the nominal value with standard deviation ${s} mm. The drawing allows ±${t} mm. What percentage of shafts are out of tolerance (on either side)?`,
        answerLabel: "Rejected (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`The tolerance is $${t}/${s} = ${k}$ standard deviations.`, md`Out of tolerance: $P(|Z| > ${k}) = 2(1 - \Phi(${k}))$.`],
        solution: [md`$k = ${k}$, $\Phi(${k}) = ${fmt(normalCdf(k), 5)}$.`, md`Rejected $= 2(1 - ${fmt(normalCdf(k), 5)}) = ${fmt(ans, 3)}\,\%$. Each extra standard deviation of margin cuts rejects dramatically: this is the logic behind "six sigma".`],
        misconceptions: [
          { value: ans / 2, errorType: "conceptual" as const, message: "That's one side only. Shafts can be too large or too small." },
          { value: 100 - ans, errorType: "conceptual" as const, message: "That's the share within tolerance." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "normal-distribution",
  minutes: 45,
  objective: "Use the normal distribution with z-scores, explain the central limit theorem, and compute the standard error σ/√n of a mean.",
  stages: [
    {
      kind: "motivation",
      title: "Why the bell curve is everywhere",
      body: md`Measure the same length twenty times and the readings scatter in a bell shape. So do the heights of people, the errors in a manufactured part, the noise in a pressure transducer, the average of many dice.

This isn't a coincidence. Whenever a quantity is the sum of many small independent effects, its distribution approaches the **normal** (Gaussian) curve. That fact, the **central limit theorem**, is why error bars work, why averaging reduces noise, and how you decide how many measurements a study needs.`,
    },
    {
      kind: "intuition",
      title: "Averages are tamer than data",
      body: md`A single draw from a lopsided population can be anywhere. But the average of 30 draws has highs cancelling lows, so it sits near the true mean, and its distribution is symmetric and bell-shaped even when the population isn't.

How near? The variance of a sum of $n$ independent values is $n\sigma^2$, so the variance of their average is $\sigma^2/n$. The average's standard deviation, the **standard error**, is $\sigma/\sqrt n$. Four times the data buys half the uncertainty.`,
      question: {
        type: "choice",
        prompt: "Readings scatter with SD 2 units. What is the standard error of the mean of 16 readings?",
        options: ["0.5", "0.125", "2", "8"],
        explanation: "σ/√n = 2/√16 = 0.5.",
      },
    },
    {
      kind: "formal",
      title: "The normal distribution",
      body: md`A normal random variable $X \sim N(\mu, \sigma^2)$ has density
$$f(x) = \frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right).$$
Every normal reduces to the standard normal $Z \sim N(0,1)$ by the **z-score** $z = (x - \mu)/\sigma$, so
$$P(X < x) = \Phi(z) = \int_{-\infty}^{z}\frac{e^{-t^2/2}}{\sqrt{2\pi}}\,dt,$$
which has no elementary antiderivative and is tabulated. Landmarks: $P(|Z|<1)\approx68\,\%$, $P(|Z|<2)\approx95\,\%$, $P(|Z|<3)\approx99.7\,\%$; $\Phi(1) = 0.841$, $\Phi(1.5) = 0.933$, $\Phi(2) = 0.977$.

**Central limit theorem.** If $X_1,\dots,X_n$ are independent with mean $\mu$ and finite SD $\sigma$, then for large $n$
$$\bar X = \frac1n\sum X_i \ \approx\ N\!\left(\mu,\ \frac{\sigma^2}{n}\right).$$
A 95 % confidence interval for a mean is approximately $\bar x \pm 2\sigma/\sqrt n$ (use the sample SD for $\sigma$; for small $n$ the $t$-distribution widens it).`,
    },
    {
      kind: "visualize",
      title: "Watch averages become normal",
      simId: "clt",
      params: { pop: 1, n: 1, speed: 200 },
      intro: md`Each sample is the average of $n$ draws from the chosen population. The histogram fills in as samples accumulate; the amber curve is the CLT's prediction.`,
      prediction: {
        type: "choice",
        prompt: "For the exponential population (σ = 1), averaging n = 25 values instead of 1 makes the spread of the averages:",
        options: ["1/5 as wide", "1/25 as wide", "The same", "1/√5 as wide"],
        explanation: "σ/√n = 1/√25 = 1/5. And the shape becomes nearly symmetric even though single values are skewed.",
      },
      explore: md`With $n = 1$ the exponential histogram is badly skewed. Step $n$ up to 2, 5, 10 and watch the skew vanish. Try the biased coin: with $n = 1$ only 0 and 1 occur, yet by $n = 30$ the averages trace a bell.`,
    },
    {
      kind: "worked",
      title: "Worked example: is the new nozzle better?",
      problem: md`Thrust from a nozzle varies run to run with SD 12 N. Ten runs of a new design average 1513 N; the old design's long-run mean is 1500 N. Is the improvement convincing?`,
      steps: [
        { label: "Standard error", body: md`$\sigma_{\bar x} = 12/\sqrt{10} = 3.79$ N.` },
        { label: "How far off", body: md`$z = (1513 - 1500)/3.79 = 3.4$ standard errors above the old mean.` },
        { label: "Judgement", body: md`If the new design were no better, an average this high would occur with probability about $1 - \Phi(3.4) \approx 0.03\,\%$. The improvement is very unlikely to be luck. (Ten runs with SD 12 would *not* resolve a 3 N improvement: $z$ would be only 0.8.)` },
      ],
      takeaway: "Judge a difference against the standard error of the mean, not the scatter of single runs.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "nd-z" },
    { kind: "independent", title: "On your own", templateIds: ["nd-prob", "nd-se", "nd-n-needed", "nd-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the central limit theorem, explain the standard error σ/√n, and describe how to find a probability for a normal variable.",
      keyIdeas: ["Averages of many independent values are approximately normal", "Mean μ, standard error σ/√n", "Applies whatever the population's shape (finite variance)", "z = (x − μ)/σ, then Φ(z)", "68–95–99.7 rule"],
      modelAnswer: md`The central limit theorem says that the average of $n$ independent values from any population with finite variance is approximately normal with mean $\mu$ and standard deviation $\sigma/\sqrt n$, the standard error. Individual values keep their own distribution; it's the averages that become normal. To find a probability for $X \sim N(\mu, \sigma^2)$, convert to $z = (x - \mu)/\sigma$ and read $\Phi(z)$; roughly 68, 95 and 99.7 % of values lie within 1, 2 and 3 standard deviations.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Error bars and propagated uncertainties in experiments: [[measurement-uncertainty]].
- Uncertainty of fitted parameters, and confidence in a trend: [[least-squares|least-squares fitting]].
- In CFD, averaging a turbulent signal over time converges like $1/\sqrt{\text{independent samples}}$; correlation between samples is why long runs are needed for [[turbulence-intro|turbulent statistics]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["nd-prob", "nd-n-needed", "nd-tolerance"], count: 3, pass: 2 / 3 },
  ],
};
