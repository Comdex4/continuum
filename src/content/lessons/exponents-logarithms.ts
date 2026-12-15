import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "exp-log-eval",
    conceptId: "exponents-logarithms",
    kind: "standard",
    difficulty: 1,
    context: "evaluating a logarithm",
    generate(rng) {
      const b = rng.pick([2, 3, 5, 10]);
      const n = rng.pick(b === 10 ? [2, 3, 4, 6, -2, -3] : [3, 4, 5, -2, -3]);
      const x = b ** n;
      const shown = x >= 1 ? String(x) : n < 0 && b === 10 ? fmt(x, 3) : `\\tfrac{1}{${b ** -n}}`;
      return {
        prompt: md`Evaluate $\log_{${b}}\!\left(${shown}\right)$.`,
        answerLabel: md`\log_{${b}} =`,
        answer: { type: "numeric", value: n, absTol: 1e-6 },
        hints: [md`$\log_{${b}} x$ asks: "${b} to what power gives $x$?"`, md`Write $${shown}$ as a power of ${b}.`],
        solution: [md`$${shown} = ${b}^{${n}}$, so $\log_{${b}}(${shown}) = ${n}$.`],
        misconceptions: [{ value: x / b, errorType: "conceptual", message: `A logarithm is an exponent, not a quotient: find the power of ${b}, don't divide by ${b}.` }],
      };
    },
  },
  {
    id: "exp-laws",
    conceptId: "exponents-logarithms",
    kind: "standard",
    difficulty: 2,
    context: "laws of exponents",
    generate(rng) {
      const b = rng.pick([2, 3, 10]);
      const p = rng.int(2, 6);
      const q = rng.int(2, 5);
      const r = rng.int(1, 4);
      const n = p + q - r;
      return {
        prompt: md`Write $\dfrac{${b}^{${p}}\cdot ${b}^{${q}}}{${b}^{${r}}}$ as a single power $${b}^{n}$. What is $n$?`,
        answerLabel: "n =",
        answer: { type: "numeric", value: n, absTol: 1e-9 },
        hints: ["Multiplying powers of the same base adds exponents; dividing subtracts them."],
        solution: [md`$${b}^{${p}}\cdot${b}^{${q}} = ${b}^{${p + q}}$.`, md`$${b}^{${p + q}}/${b}^{${r}} = ${b}^{${n}}$, so $n = ${n}$.`],
        misconceptions: [
          { value: (p * q) / r, errorType: "algebraic" as const, message: "When multiplying powers with the same base, ADD the exponents (multiply only for a power of a power)." },
          { value: p + q + r, errorType: "sign" as const, message: "Dividing by a power subtracts its exponent." },
        ].filter((m) => Math.abs(m.value - n) > 1e-9),
      };
    },
  },
  {
    id: "exp-solve",
    conceptId: "exponents-logarithms",
    kind: "standard",
    difficulty: 2,
    context: "solving for an exponent",
    generate(rng) {
      const k = rng.pick([0.2, 0.5, 1.5, 2, 3]);
      const c = rng.pick([5, 8, 20, 50, 100]);
      const x = Math.log(c) / k;
      return {
        prompt: md`Solve $e^{${k}x} = ${c}$ for $x$.`,
        answerLabel: "x =",
        answer: { type: "numeric", value: x, relTol: 0.005 },
        hints: ["Take the natural log of both sides: ln undoes e^(…).", md`$\ln(e^{${k}x}) = ${k}x$.`],
        solution: [md`$${k}x = \ln ${c} = ${fmt(Math.log(c), 4)}$.`, md`$x = ${fmt(Math.log(c), 4)}/${k} = ${fmt(x, 4)}$.`],
        misconceptions: [
          { value: Math.log(c / k), errorType: "algebraic", message: "Take the log first, THEN divide by k: x = (ln c)/k, not ln(c/k)." },
          { value: Math.log10(c) / k, errorType: "algebraic", message: "e^(…) is undone by the NATURAL log ln, not log₁₀." },
        ],
      };
    },
  },
  {
    id: "exp-concept",
    conceptId: "exponents-logarithms",
    kind: "conceptual",
    difficulty: 2,
    context: "log identities",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`Which identity is true for all positive $a$ and $b$?`,
          options: [md`$\log(ab) = \log a + \log b$`, md`$\log(a + b) = \log a + \log b$`, md`$\log(ab) = \log a \cdot \log b$`, md`$\log(a/b) = \log a / \log b$`],
          fb: ["Right: multiplying numbers adds their exponents, so logs turn products into sums.", "There is no simple rule for the log of a sum.", "Logs turn products into SUMS, not products.", "log(a/b) = log a − log b."],
        },
        {
          prompt: md`$x^{-2}$ equals:`,
          options: [md`$\dfrac{1}{x^2}$`, md`$-x^2$`, md`$\sqrt{x}$`, md`$-2x$`],
          fb: ["Right: a negative exponent means a reciprocal.", "A negative exponent doesn't make the result negative.", "Roots are fractional exponents: √x = x^(1/2).", "That's the derivative's form, not the power."],
        },
        {
          prompt: md`A quantity doubles every 5 minutes. After 30 minutes it has grown by a factor of:`,
          options: ["64", "12", "6", "32"],
          fb: ["Right: 30/5 = 6 doublings, and 2⁶ = 64.", "Doubling is multiplication, not addition: it's 2⁶, not 2 × 6.", "That counts the doublings, not the growth they cause.", "That's 5 doublings; 30 minutes holds 6."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "algebraic", "arithmetic"] },
        hints: ["Think of logs as exponents: b^m · b^n = b^(m+n)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "exp-atmosphere",
    conceptId: "exponents-logarithms",
    kind: "transfer",
    difficulty: 3,
    context: "air pressure decays with altitude",
    alsoExercises: ["hydrostatic-pressure"],
    generate(rng) {
      const H = 8.4;
      const f = rng.pick([0.5, 0.3, 0.25, 0.1, 0.7]);
      const h = -H * Math.log(f);
      return {
        prompt: md`In an isothermal atmosphere, pressure falls exponentially with altitude: $p = p_0\,e^{-h/H}$ with scale height $H = ${H}$ km. At what altitude is the pressure ${Math.round(f * 100)}% of its sea-level value?`,
        answerLabel: "h =",
        answer: { type: "numeric", value: h, unit: "km", relTol: 0.01 },
        hints: [md`Set $p/p_0 = ${f}$ and take natural logs: $\ln ${f} = -h/H$.`, md`$h = -H\ln(${f}) = H\ln(1/${f})$.`],
        solution: [
          md`$e^{-h/H} = ${f}\Rightarrow -h/H = \ln ${f} = ${fmt(Math.log(f), 4)}$.`,
          md`$h = ${H}\times${fmt(-Math.log(f), 4)} = ${fmt(h, 3)}$ km.`,
          "Each extra 8.4 km divides the pressure by another factor of e ≈ 2.72: that's what exponential decay means.",
        ],
        misconceptions: [
          { value: H * (1 - f), errorType: "conceptual", message: "Pressure doesn't fall linearly with height; solve the exponential with a logarithm." },
          { value: H * Math.log10(1 / f), errorType: "algebraic", message: "Undo e^(…) with the natural log ln, not log₁₀." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "exponents-logarithms",
  minutes: 22,
  objective: "Use the laws of exponents, and use logarithms to solve for an unknown in an exponent.",
  stages: [
    {
      kind: "motivation",
      title: "Things that multiply",
      body: md`Bacteria double every 20 minutes. Air pressure halves for roughly every 5.8 km you climb. A sound 10 times more intense sounds only "one step" louder. Each of these grows or shrinks by a **factor** per step, not by a fixed amount.

Exponents describe repeated multiplication. **Logarithms** answer the reverse question: *how many* multiplications got us here? With them you can solve "when will the culture reach a million?" with one line.`,
    },
    {
      kind: "intuition",
      title: "Counting multiplications",
      body: md`$2^5 = 2\cdot2\cdot2\cdot2\cdot2 = 32$: five factors of two. The logarithm counts them back: $\log_2 32 = 5$.

Because exponents count factors, multiplying numbers **adds** their counts:
$$2^3\cdot 2^4 = (2\cdot2\cdot2)(2\cdot2\cdot2\cdot2) = 2^{7}.$$

That's the whole secret of logs: they turn multiplication into addition. A slide rule, the decibel scale and the Richter scale all exploit it.

Negative and fractional exponents follow the same logic: $2^{-1} = 1/2$ (undo one doubling) and $2^{1/2} = \sqrt2$ (half a doubling, twice gives 2).`,
      question: {
        type: "choice",
        prompt: md`$\log_{10}(1000) - \log_{10}(10)$ equals:`,
        options: ["2", "990", "100", "3"],
        explanation: "1000 = 10³ and 10 = 10¹, so the difference is 3 − 1 = 2. (Equivalently log₁₀(1000/10) = log₁₀ 100 = 2.)",
      },
    },
    {
      kind: "formal",
      title: "Laws and definitions",
      body: md`**Exponent laws** (base $b > 0$):
$$b^m b^n = b^{m+n},\qquad \frac{b^m}{b^n} = b^{m-n},\qquad (b^m)^n = b^{mn},\qquad b^0 = 1,\qquad b^{-n} = \frac{1}{b^n}.$$

**Logarithm** is the inverse: $\log_b x = y \iff b^y = x$, defined for $x > 0$. So
$$\log_b(xy) = \log_b x + \log_b y,\qquad \log_b\frac{x}{y} = \log_b x - \log_b y,\qquad \log_b(x^n) = n\log_b x.$$

**The natural base** $e \approx 2.718$ is special in calculus because $e^x$ is its own derivative ([[differentiation-rules]]). Its log is $\ln x = \log_e x$. Any base converts: $\log_b x = \ln x / \ln b$.

**Solving** $a\,e^{kx} = c$: divide by $a$, take $\ln$ of both sides, divide by $k$: $x = \dfrac{1}{k}\ln\dfrac{c}{a}$.

Exponential growth $N = N_0 e^{kt}$ has a **doubling time** $t_2 = \ln 2 / k$; decay $e^{-kt}$ has a half-life with the same formula.`,
    },
    {
      kind: "visualize",
      title: "Exponentials and logs are mirror images",
      simId: "function",
      params: { fn: 4, a: 1, b: 1, h: 0, k: 0, c: 4, inverse: 1 },
      intro: md`The white curve is $y = 2^x$; the blue curve is its reflection in the line $y = x$, which is $y = \log_2 x$. Reflection swaps inputs and outputs, exactly what an inverse does.`,
      prediction: {
        type: "choice",
        prompt: md`$2^x$ passes through $(0, 1)$. Where does the reflected curve $\log_2 x$ cross the x-axis?`,
        options: ["At x = 1", "At x = 0", "At x = 2", "It never crosses"],
        explanation: "Reflection swaps the coordinates: (0, 1) becomes (1, 0). Indeed log₂ 1 = 0 because 2⁰ = 1.",
      },
      explore: md`Notice the log curve only exists for $x > 0$: no power of 2 is zero or negative. Move the target line to $y = 4$ and read off $x = 2$: you have just computed $\log_2 4$. Switch the base function to $\ln x$ and turn the inverse on: you get $e^x$ back.`,
    },
    {
      kind: "worked",
      title: "Worked example: a growing culture",
      problem: md`A culture of $N_0 = 500$ cells grows as $N = N_0\,2^{t/20}$ ($t$ in minutes). When does it reach one million cells?`,
      steps: [
        { label: "Isolate the power", body: md`$2^{t/20} = 10^6/500 = 2000$.` },
        { label: "Take logs", body: md`$\dfrac{t}{20}\ln 2 = \ln 2000$, so $\dfrac{t}{20} = \dfrac{\ln 2000}{\ln 2} = \dfrac{7.601}{0.6931} = 10.97$.` },
        { label: "Solve", body: md`$t = 20\times10.97 \approx 219$ minutes: just under 11 doublings, since $2^{11} = 2048$.` },
      ],
      takeaway: "Exponential growth needs logarithmic time: a 2000-fold increase takes only about 11 doublings.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "exp-log-eval" },
    { kind: "independent", title: "On your own", templateIds: ["exp-laws", "exp-concept", "exp-solve"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is a logarithm, what are its main properties, and how do you use it to solve an exponential equation?",
      keyIdeas: [
        "log_b x is the exponent y with b^y = x",
        "Logs turn products into sums and powers into multiples",
        "ln is the log to base e, the inverse of e^x",
        "Solve exponential equations by isolating the power and taking logs",
        "Defined only for positive x",
      ],
      modelAnswer: md`A logarithm is an exponent: $\log_b x$ is the power you raise $b$ to in order to get $x$, so it undoes $b^x$. Because exponents add when you multiply, $\log(xy) = \log x + \log y$ and $\log x^n = n\log x$. The natural log $\ln$ is the inverse of $e^x$. To solve $a e^{kx} = c$, isolate the exponential, take $\ln$ of both sides and solve the resulting linear equation. Logs only accept positive inputs.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- **Calculus:** $e^x$ is the function that equals its own rate of change, which is why it solves [[first-order-odes|first-order ODEs]] like radioactive decay and Newtonian cooling.
- **Units:** decibels, pH and orders of magnitude are logarithmic scales; [[units-dimensions|dimensional analysis]] reasons in powers of units.
- **Atmosphere:** an isothermal atmosphere has $p = p_0 e^{-h/H}$, which you can derive from [[hydrostatic-pressure]] plus the [[ideal-gas|ideal gas law]] law.
- **Numerics:** log–log plots turn power laws into straight lines; that's how CFD engineers read convergence rates off a graph ([[cfd-workflow]]).`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["exp-laws", "exp-solve", "exp-atmosphere"], count: 3, pass: 2 / 3 },
  ],
};
