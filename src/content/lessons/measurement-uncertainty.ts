import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { mean, sd } from "@/components/sims/stats";

const md = String.raw;
const pct = (v: number) => +(v * 100).toFixed(6);

export const templates: ProblemTemplate[] = [
  {
    id: "mu-sum",
    conceptId: "measurement-uncertainty",
    kind: "standard",
    difficulty: 1,
    context: "uncertainty of a sum",
    generate(rng) {
      const a = rng.pick([120, 245, 310]);
      const b = rng.pick([58, 75, 132]);
      const sa = rng.pick([0.3, 0.5, 1]);
      const sb = rng.pick([0.4, 0.5, 1.2]);
      const ans = Math.hypot(sa, sb);
      return {
        prompt: md`A test section's length is found by adding two measured segments: $a = ${a} \pm ${sa}$ mm and $b = ${b} \pm ${sb}$ mm, with independent errors. What is the uncertainty in $a + b$?`,
        answerLabel: "σ =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.005 },
        hints: ["For independent errors, the variances add.", md`$\sigma_{a+b} = \sqrt{\sigma_a^2 + \sigma_b^2}$.`],
        solution: [md`$\sigma = \sqrt{${sa}^2 + ${sb}^2} = ${fmt(ans, 3)}$ mm, so $a + b = ${a + b} \pm ${fmt(ans, 2)}$ mm.`],
        misconceptions: [{ value: sa + sb, errorType: "assumption" as const, message: "Adding uncertainties directly assumes both errors are at their worst in the same direction. Independent errors add in quadrature." }],
      };
    },
  },
  {
    id: "mu-density",
    conceptId: "measurement-uncertainty",
    kind: "standard",
    difficulty: 2,
    context: "uncertainty of a quotient",
    generate(rng) {
      const rho = rng.pick([1000, 2700, 7850]);
      const V = rng.pick([1e-4, 2.5e-4, 5e-4]);
      const rm = rng.pick([0.002, 0.005, 0.01]);
      const rV = rng.pick([0.01, 0.02, 0.03]);
      const m = rho * V;
      const ans = rho * Math.hypot(rm, rV);
      return {
        prompt: md`A sample's mass is $${fmt(m, 4)} \pm ${fmt(rm * m, 3)}$ kg and its volume is $${fmt(V, 3)} \pm ${fmt(rV * V, 3)}$ m³. Its density is $\rho = m/V = ${rho}$ kg/m³. What is the uncertainty in $\rho$?`,
        answerLabel: "σ_ρ =",
        answer: { type: "numeric", value: ans, unit: "kg/m^3", relTol: 0.01 },
        hints: ["For a product or quotient, relative uncertainties add in quadrature.", md`$\dfrac{\sigma_\rho}{\rho} = \sqrt{\left(\dfrac{\sigma_m}{m}\right)^2 + \left(\dfrac{\sigma_V}{V}\right)^2}$.`],
        solution: [md`Relative: mass ${pct(rm)} %, volume ${pct(rV)} %.`, md`$\sigma_\rho/\rho = \sqrt{${pct(rm)}^2 + ${pct(rV)}^2}\,\% = ${fmt(Math.hypot(rm, rV) * 100, 3)}\,\%$, so $\sigma_\rho = ${fmt(ans, 3)}$ kg/m³.`],
        misconceptions: [
          { value: rho * (rm + rV), errorType: "assumption" as const, message: "Adding relative uncertainties linearly is a worst case. For independent errors add them in quadrature." },
          { value: rm * m + rV * V, errorType: "conceptual" as const, message: "Absolute uncertainties in different units can't be added. Work with relative uncertainties for m/V." },
        ].filter((x) => Math.abs(x.value - ans) / ans > 0.02),
      };
    },
  },
  {
    id: "mu-power",
    conceptId: "measurement-uncertainty",
    kind: "standard",
    difficulty: 2,
    context: "uncertainty of a power",
    generate(rng) {
      const d = rng.pick([10, 20, 25, 40]);
      const s = rng.pick([0.05, 0.1, 0.2]);
      const ans = (3 * s * 100) / d;
      return {
        prompt: md`A ball bearing's diameter is measured as $${d} \pm ${s}$ mm. Its volume is $V = \pi d^3/6$. What is the relative uncertainty in $V$?`,
        answerLabel: "σ_V/V (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`For $q = x^n$: $\sigma_q/q = |n|\,\sigma_x/x$.`],
        solution: [md`$\sigma_d/d = ${s}/${d} = ${fmt((s * 100) / d, 3)}\,\%$.`, md`$\sigma_V/V = 3\times${fmt((s * 100) / d, 3)}\,\% = ${fmt(ans, 3)}\,\%$. Cubing triples the relative uncertainty; the constant $\pi/6$ adds none.`],
        misconceptions: [
          { value: (s * 100) / d, errorType: "algebraic" as const, message: "The power multiplies the relative uncertainty: V ∝ d³ gives 3× the relative error." },
          { value: (Math.sqrt(3) * s * 100) / d, errorType: "conceptual" as const, message: "The three factors of d are the same measurement, so their errors are perfectly correlated: they add linearly (×3), not in quadrature (×√3)." },
        ],
      };
    },
  },
  {
    id: "mu-mean",
    conceptId: "measurement-uncertainty",
    kind: "standard",
    difficulty: 2,
    context: "standard error from repeated readings",
    generate(rng) {
      const base = rng.pick([2.006, 1.418, 2.837]);
      const off = rng.pick([
        [0.03, -0.02, 0.01, -0.04, 0.02],
        [-0.05, 0.01, 0.04, -0.01, 0.02],
        [0.02, 0.06, -0.03, -0.02, -0.01],
      ]);
      const xs = off.map((o) => +(base + o).toFixed(3));
      const s = sd(xs);
      const ans = s / Math.sqrt(xs.length);
      const sPop = Math.sqrt(xs.reduce((a, x) => a + (x - mean(xs)) ** 2, 0) / xs.length);
      return {
        prompt: md`Five timings of a pendulum's period (s): ${xs.join(", ")}. What is the standard error of their mean (the random uncertainty of the average)?`,
        answerLabel: "σ_mean =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`Sample SD: $s = \sqrt{\sum(x_i - \bar x)^2/(n-1)}$.`, md`Standard error $= s/\sqrt n$.`],
        solution: [md`$\bar x = ${fmt(mean(xs), 5)}$ s, $s = ${fmt(s, 3)}$ s.`, md`$\sigma_{\bar x} = ${fmt(s, 3)}/\sqrt5 = ${fmt(ans, 3)}$ s. Report $${fmt(mean(xs), 4)} \pm ${fmt(ans, 1)}$ s.`],
        misconceptions: [
          { value: s, errorType: "conceptual" as const, message: "That's the scatter of single readings. The mean of five is less uncertain by √5." },
          { value: sPop / Math.sqrt(xs.length), errorType: "conceptual" as const, message: "With a sample, divide by n − 1 when estimating the SD (one degree of freedom is used up by the mean)." },
        ],
      };
    },
  },
  {
    id: "mu-concept",
    conceptId: "measurement-uncertainty",
    kind: "conceptual",
    difficulty: 2,
    context: "random and systematic error, reporting",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A thermocouple reads 1.5 K too high every time. Will averaging 100 readings reduce this error?",
          options: ["No: averaging only reduces random error; a systematic offset needs calibration", "Yes, by a factor of 10", "Yes, by a factor of 100", "Only if the readings are normally distributed"],
          fb: ["Right. The mean of biased readings is just as biased.", "The √n reduction applies to random scatter, not a constant offset.", "No averaging removes a constant bias.", "The distribution of the scatter doesn't matter; the bias stays."],
        },
        {
          prompt: "A calculation gives g = 9.81372 m/s² with uncertainty 0.04217 m/s². How should it be reported?",
          options: ["9.81 ± 0.04 m/s²", "9.81372 ± 0.04217 m/s²", "9.8 ± 0.04217 m/s²", "10 ± 0.04 m/s²"],
          fb: ["Right: round the uncertainty to one or two significant figures, then the value to the same decimal place.", "Digits far below the uncertainty are noise and mislead the reader.", "The value and the uncertainty should be rounded to the same decimal place.", "That throws away real information: the uncertainty allows two decimals."],
        },
        {
          prompt: "q = x·y with 1 % uncertainty in x and 10 % in y. To improve q, which measurement should you work on?",
          options: ["y: in quadrature the larger term dominates (√(1² + 10²) ≈ 10.05 %)", "x, because it is easier", "Both equally", "Neither; the uncertainties cancel"],
          fb: ["Right. Halving x's error changes q's uncertainty by almost nothing; halving y's nearly halves it.", "Ease aside, x contributes almost nothing to the total.", "Squares make the largest contribution dominate.", "Independent errors don't cancel."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Separate random scatter from systematic offset, and remember uncertainties add in quadrature."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "mu-pendulum",
    conceptId: "measurement-uncertainty",
    kind: "transfer",
    difficulty: 3,
    context: "propagating through g = 4π²L/T²",
    alsoExercises: ["partial-derivative"],
    generate(rng) {
      const L = rng.pick([0.5, 0.8, 1.2]);
      const sL = rng.pick([0.002, 0.005]);
      const T = +(2 * Math.PI * Math.sqrt(L / 9.81)).toFixed(3);
      const sT = rng.pick([0.005, 0.01, 0.02]);
      const g = (4 * Math.PI ** 2 * L) / (T * T);
      const ans = g * Math.hypot(sL / L, (2 * sT) / T);
      return {
        prompt: md`A pendulum of length $L = ${L} \pm ${sL}$ m has measured period $T = ${T} \pm ${sT}$ s. Using $g = 4\pi^2L/T^2$, find the uncertainty in $g$.`,
        answerLabel: "σ_g =",
        answer: { type: "numeric", value: ans, unit: "m/s^2", relTol: 0.01 },
        hints: [md`$\left(\dfrac{\sigma_g}{g}\right)^2 = \left(\dfrac{\partial g}{\partial L}\dfrac{\sigma_L}{g}\right)^2 + \left(\dfrac{\partial g}{\partial T}\dfrac{\sigma_T}{g}\right)^2$.`, md`For a product of powers that becomes $\sqrt{(\sigma_L/L)^2 + (2\sigma_T/T)^2}$: the $T^{-2}$ doubles $T$'s relative error.`],
        solution: [
          md`$g = 4\pi^2(${L})/${T}^2 = ${fmt(g, 4)}$ m/s².`,
          md`$\sigma_L/L = ${fmt((sL / L) * 100, 3)}\,\%$, $2\sigma_T/T = ${fmt(((2 * sT) / T) * 100, 3)}\,\%$.`,
          md`$\sigma_g = ${fmt(g, 4)}\times\sqrt{(${fmt(sL / L, 3)})^2 + (${fmt((2 * sT) / T, 3)})^2} = ${fmt(ans, 3)}$ m/s².`,
        ],
        misconceptions: [
          { value: g * Math.hypot(sL / L, sT / T), errorType: "algebraic" as const, message: "g ∝ T⁻², so T's relative uncertainty counts twice: ∂g/∂T = −2g/T." },
          { value: g * (sL / L + (2 * sT) / T), errorType: "assumption" as const, message: "Linear addition is a worst-case bound. L and T are measured independently: add in quadrature." },
        ].filter((x) => Math.abs(x.value - ans) / ans > 0.02),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "measurement-uncertainty",
  minutes: 45,
  objective: "Report a measurement with its uncertainty, distinguish random from systematic error, and propagate uncertainties through a formula with partial derivatives.",
  stages: [
    {
      kind: "motivation",
      title: "A number without an uncertainty is half an answer",
      body: md`Your CFD predicts a drag coefficient of 0.312; the wind tunnel says 0.298. Do they agree? You can't tell without knowing how uncertain each number is. If the experiment is $0.298 \pm 0.020$, the simulation is comfortably consistent; if it is $0.298 \pm 0.002$, something in the simulation is off.

Every research project that compares theory, simulation and experiment runs on this question. This lesson gives you the machinery: estimating uncertainty from repeated readings, and carrying it through any formula.`,
    },
    {
      kind: "intuition",
      title: "Small wiggles, linear response",
      body: md`If $q = f(x)$ and $x$ wobbles by a small $\delta x$, then $q$ wobbles by about $f'(x)\,\delta x$: the derivative is the exchange rate between input error and output error.

With several inputs, each contributes $\dfrac{\partial f}{\partial x_i}\delta x_i$. If the errors are independent, they don't all push the same way at once, so their *variances* add, just as for sums of [[random-variables|independent random variables]]. The result is the quadrature rule: square, add, square-root.

Two consequences matter in practice. Powers multiply relative errors ($T^2$ doubles $T$'s relative error), and in quadrature the largest contribution dominates, so effort spent on the already-precise measurement is wasted.`,
      question: {
        type: "choice",
        prompt: "Area A = L² with L measured to 2 %. What is the relative uncertainty in A?",
        options: ["4 %", "2 %", "2.8 %", "1 %"],
        explanation: "Power rule: |n| × 2 % = 4 %. (2.8 % = √2 × 2 % would be right only for two *independent* measurements multiplied.)",
      },
    },
    {
      kind: "formal",
      title: "Propagation of uncertainty",
      body: md`For $q = f(x_1, \dots, x_n)$ with independent uncertainties $\sigma_i$ (first-order, small errors):
$$\sigma_q = \sqrt{\sum_i\left(\frac{\partial f}{\partial x_i}\right)^2\sigma_i^2}.$$
Special cases:

| Form | Rule |
|---|---|
| $q = x \pm y$ | $\sigma_q = \sqrt{\sigma_x^2 + \sigma_y^2}$ (absolute) |
| $q = xy$ or $x/y$ | $\dfrac{\sigma_q}{|q|} = \sqrt{\left(\dfrac{\sigma_x}{x}\right)^2 + \left(\dfrac{\sigma_y}{y}\right)^2}$ (relative) |
| $q = x^n$ | $\dfrac{\sigma_q}{|q|} = |n|\dfrac{\sigma_x}{|x|}$ |
| $q = c\,x^a y^b$ | $\dfrac{\sigma_q}{|q|} = \sqrt{a^2\left(\dfrac{\sigma_x}{x}\right)^2 + b^2\left(\dfrac{\sigma_y}{y}\right)^2}$ |

From $n$ repeated readings: best estimate $\bar x$, sample SD $s = \sqrt{\sum(x_i-\bar x)^2/(n-1)}$, standard error $s/\sqrt n$.

**Random** errors scatter both ways and shrink with averaging. **Systematic** errors (a miscalibrated gauge, a heat leak) shift every reading the same way and do not; they must be estimated separately and combined in quadrature with the random part.

**Reporting:** round the uncertainty to 1–2 significant figures and the value to the same decimal place: $g = 9.81 \pm 0.04$ m/s².`,
    },
    {
      kind: "visualize",
      title: "Two ways to propagate",
      simId: "error-propagation",
      params: { L: 1, sL: 5, sT: 0.02, N: 1 },
      intro: md`The histogram repeats the calculation of $g$ thousands of times with randomly perturbed $L$ and $T$ (Monte Carlo). The amber curve is the quadrature formula's prediction.`,
      prediction: {
        type: "choice",
        prompt: "With L = 1.000 ± 0.005 m and T ≈ 2.01 ± 0.02 s, which input dominates the uncertainty in g?",
        options: ["Timing, by about 4×", "Length", "They contribute equally", "Neither: g has no uncertainty"],
        explanation: "Length: 0.5 %. Timing: 2 × 0.02/2.01 ≈ 2 %. In quadrature the total is ≈ 2.06 %: timing dominates.",
      },
      explore: md`Increase "periods timed together" to 10: the timing contribution falls tenfold and length becomes the limit. Then shrink $L$ to 0.2 m: a short pendulum makes the same 5 mm far more damaging. The Monte Carlo and the formula agree while errors are small; push both uncertainties up and watch the histogram skew.`,
    },
    {
      kind: "worked",
      title: "Worked example: a Reynolds number with error bars",
      problem: md`Water ($\nu = 1.00\times10^{-6}$ m²/s, ±1 %) flows at $V = 0.250 \pm 0.005$ m/s in a pipe of diameter $D = 25.0 \pm 0.2$ mm. Find $Re = VD/\nu$ with its uncertainty.`,
      steps: [
        { label: "Value", body: md`$Re = 0.250\times0.025/1.00\times10^{-6} = 6250$.` },
        { label: "Relative uncertainties", body: md`$V$: 2.0 %; $D$: 0.8 %; $\nu$: 1.0 %.` },
        { label: "Combine", body: md`$\sigma_{Re}/Re = \sqrt{2.0^2 + 0.8^2 + 1.0^2}\,\% = 2.4\,\%$, so $Re = 6250 \pm 150$. The velocity measurement dominates.` },
      ],
      takeaway: "Convert to relative uncertainties for products and quotients, combine in quadrature, and see which term dominates.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "mu-sum" },
    { kind: "independent", title: "On your own", templateIds: ["mu-density", "mu-power", "mu-mean", "mu-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How do you propagate independent uncertainties through a formula, what are the shortcut rules for sums, products and powers, and how do random and systematic errors differ?",
      keyIdeas: ["σ_q² = Σ (∂f/∂xᵢ)² σᵢ²", "Sums: absolute uncertainties in quadrature", "Products/quotients: relative uncertainties in quadrature", "Powers multiply the relative uncertainty by |n|", "Averaging reduces random error as 1/√n, not systematic error"],
      modelAnswer: md`To first order, an input error $\sigma_i$ changes $q$ by $(\partial f/\partial x_i)\sigma_i$; for independent inputs the variances add, so $\sigma_q^2 = \sum(\partial f/\partial x_i)^2\sigma_i^2$. For sums, absolute uncertainties add in quadrature; for products and quotients, relative uncertainties do; a power $x^n$ multiplies the relative uncertainty by $|n|$. Random errors scatter both ways and their effect on a mean shrinks like $1/\sqrt n$; systematic errors shift every reading together and are untouched by averaging.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[least-squares|Least-squares fitting]] turns a cloud of uncertain points into parameters with uncertainties of their own.
- In a CFD study, numerical uncertainty from [[cfd-workflow|grid convergence]] is combined with experimental uncertainty to judge validation.
- [[reynolds-number|Reynolds numbers]] and [[lift-drag-coefficients|force coefficients]] from experiments always carry propagated uncertainty: check it before claiming agreement.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["mu-density", "mu-power", "mu-pendulum"], count: 3, pass: 2 / 3 },
  ],
};
