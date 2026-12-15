import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "di-riemann",
    conceptId: "definite-integral",
    kind: "standard",
    difficulty: 2,
    context: "computing a Riemann sum",
    generate(rng) {
      const b = rng.pick([2, 4]);
      const n = 4;
      const rule = rng.pick(["left", "right", "midpoint"] as const);
      const dx = b / n;
      let s = 0;
      for (let i = 0; i < n; i++) {
        const x = rule === "left" ? i * dx : rule === "right" ? (i + 1) * dx : (i + 0.5) * dx;
        s += x * x * dx;
      }
      const exact = (b * b * b) / 3;
      const pts = Array.from({ length: n }, (_, i) => (rule === "left" ? i * dx : rule === "right" ? (i + 1) * dx : (i + 0.5) * dx));
      return {
        prompt: md`Approximate $\displaystyle\int_0^{${b}} x^2\,dx$ with a **${rule}** Riemann sum using $n = ${n}$ equal strips.`,
        answerLabel: "sum =",
        answer: { type: "numeric", value: s, relTol: 0.001 },
        hints: [md`$\Delta x = ${b}/${n} = ${fmt(dx, 3)}$.`, md`Sample points (${rule}): $x = ${pts.map((x) => fmt(x, 3)).join(", ")}$.`, md`Sum $= \Delta x\,\sum f(x_i)$.`],
        solution: [md`$\Delta x = ${fmt(dx, 3)}$; heights $${pts.map((x) => fmt(x * x, 4)).join(", ")}$.`, md`Sum $= ${fmt(dx, 3)}\times${fmt(s / dx, 5)} = ${fmt(s, 5)}$.`, md`(Exact: $${b}^3/3 = ${fmt(exact, 5)}$. ${rule === "left" ? "Left sums underestimate an increasing function." : rule === "right" ? "Right sums overestimate an increasing function." : "The midpoint rule is far more accurate than left or right."})`],
        misconceptions: [{ value: exact, errorType: "strategy" as const, message: "That's the exact integral: the question asks for the n = 4 approximation." }].filter((m) => Math.abs(m.value - s) > 1e-6 * exact),
      };
    },
  },
  {
    id: "di-signed",
    conceptId: "definite-integral",
    kind: "standard",
    difficulty: 2,
    context: "signed area by geometry",
    generate(rng) {
      const k = rng.pick([1, 2, 3]);
      const b = k + rng.pick([1, 2, 3]);
      const signed = k * b - (b * b) / 2;
      const unsigned = (k * k) / 2 + ((b - k) * (b - k)) / 2;
      return {
        prompt: md`Evaluate $\displaystyle\int_0^{${b}} (${k} - x)\,dx$ using geometry (areas of triangles).`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: signed, absTol: 1e-6 },
        hints: [md`The line crosses zero at $x = ${k}$.`, "Area above the axis counts positive, below counts negative."],
        solution: [md`Above the axis: triangle from 0 to ${k}, area $\tfrac12\cdot${k}\cdot${k} = ${fmt((k * k) / 2, 3)}$.`, md`Below: triangle from ${k} to ${b}, area $\tfrac12\cdot${b - k}\cdot${b - k} = ${fmt(((b - k) * (b - k)) / 2, 3)}$, counted negative.`, md`Integral $= ${fmt((k * k) / 2, 3)} - ${fmt(((b - k) * (b - k)) / 2, 3)} = ${fmt(signed, 3)}$.`],
        misconceptions: [{ value: unsigned, errorType: "sign", message: "Area below the x-axis counts as negative in a definite integral." }],
      };
    },
  },
  {
    id: "di-properties",
    conceptId: "definite-integral",
    kind: "standard",
    difficulty: 2,
    context: "linearity and additivity",
    generate(rng) {
      const A = rng.int(2, 9);
      const B = rng.int(1, 6);
      const m = rng.pick([2, 3]);
      const c = rng.pick([1, 2]);
      const ans = m * (A + B) + c * 5;
      return {
        prompt: md`Given $\int_0^2 f(x)\,dx = ${A}$ and $\int_2^5 f(x)\,dx = ${B}$, find $\displaystyle\int_0^5 \big(${m}f(x) + ${c}\big)\,dx$.`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`Integrals over adjacent intervals add: $\int_0^5 = \int_0^2 + \int_2^5$.`, md`$\int (mf + c) = m\int f + \int c$, and $\int_0^5 ${c}\,dx = ${c}\times5$.`],
        solution: [md`$\int_0^5 f = ${A} + ${B} = ${A + B}$.`, md`$${m}\times${A + B} + ${c}\times5 = ${ans}$.`],
        misconceptions: [
          { value: m * (A + B) + c, errorType: "conceptual", message: `The constant is integrated too: ∫₀⁵ ${c} dx = ${c} × (length 5).` },
          { value: m * (A + B), errorType: "conceptual", message: "Don't drop the constant term: it contributes its value times the interval length." },
        ],
      };
    },
  },
  {
    id: "di-concept",
    conceptId: "definite-integral",
    kind: "conceptual",
    difficulty: 2,
    context: "meaning of the integral",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`If $v(t)$ is a car's velocity in m/s, then $\int_0^{60} v(t)\,dt$ is:`,
          options: ["Its displacement in metres over the first minute", "Its average velocity", "Its acceleration at t = 60 s", "Its velocity at t = 60 s"],
          fb: ["Right: summing v·Δt over the minute adds up the small displacements.", "Average velocity is that integral divided by 60 s.", "Acceleration is a derivative, not an integral.", "That's a single value of v, not an accumulation."],
          et: [undefined, "conceptual", "conceptual", "conceptual"],
        },
        {
          prompt: "As the number of strips n in a Riemann sum grows, the sum:",
          options: ["Approaches the definite integral (for a continuous f)", "Grows without bound because there are more strips", "Shrinks to zero because each strip gets thinner", "Stays the same"],
          fb: ["Right: more, thinner strips: the total converges to the integral.", "More strips, but each is thinner: n·Δx stays equal to b − a.", "The strips get thinner, but there are proportionally more of them.", "It changes, converging as n grows."],
          et: [undefined, "conceptual", "conceptual", "conceptual"],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: v.et as ("conceptual" | undefined)[] },
        hints: ["An integral adds up (rate) × (small interval) over the whole interval."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "di-distance",
    conceptId: "definite-integral",
    kind: "transfer",
    difficulty: 3,
    context: "distance from logged speeds",
    alsoExercises: ["kinematics"],
    generate(rng) {
      const base = rng.pick([[0, 6, 14, 20, 24], [0, 4, 10, 18, 22], [2, 8, 12, 15, 16]]);
      const dt = rng.pick([5, 10]);
      const trap = dt * (base[0] / 2 + base[1] + base[2] + base[3] + base[4] / 2);
      const left = dt * (base[0] + base[1] + base[2] + base[3]);
      return {
        prompt: md`A test car's speed is logged every ${dt} s:

| $t$ (s) | ${[0, 1, 2, 3, 4].map((i) => i * dt).join(" | ")} |
|---|---|---|---|---|---|
| $v$ (m/s) | ${base.join(" | ")} |

Estimate the distance travelled over the ${4 * dt} s using the **trapezoidal rule**.`,
        answerLabel: "distance =",
        answer: { type: "numeric", value: trap, unit: "m", relTol: 0.005 },
        hints: ["Distance = ∫ v dt. Between readings, approximate v by a straight line.", md`Each interval contributes $\tfrac12(v_i + v_{i+1})\,\Delta t$.`],
        solution: [md`$d \approx ${dt}\left(\tfrac{${base[0]}}{2} + ${base[1]} + ${base[2]} + ${base[3]} + \tfrac{${base[4]}}{2}\right) = ${fmt(trap, 4)}$ m.`],
        misconceptions: [{ value: left, errorType: "strategy" as const, message: "That's a left Riemann sum: the trapezoidal rule averages the two ends of each interval." }].filter((m) => Math.abs(m.value - trap) > 1e-6),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "definite-integral",
  minutes: 30,
  objective: "Define the definite integral as a limit of Riemann sums, interpret it as signed area or accumulated change, and estimate it numerically.",
  stages: [
    {
      kind: "motivation",
      title: "Adding up something that keeps changing",
      body: md`If you drive at a steady 20 m/s for 10 s, you cover $20\times10 = 200$ m. But what if your speed changes every instant? Or a dam's water pressure grows with depth, so every strip of the wall feels a different force? Or a wing's lift varies along its span?

"Rate × amount" only works when the rate is constant. The **definite integral** handles rates that vary: chop the interval into pieces small enough that the rate is nearly constant on each, multiply, and add. Total distance, total force, total mass, total flow: all integrals.`,
    },
    {
      kind: "intuition",
      title: "Strips under a curve",
      body: md`Picture $f(x)$ as a curve. Split $[a, b]$ into $n$ strips of width $\Delta x$. On each strip, pretend $f$ is constant, so the strip's contribution is height × width: a rectangle. The total of the rectangles is a **Riemann sum**.

Thinner strips follow the curve better. In the limit of infinitely many, infinitely thin strips, the sum becomes the exact **area under the curve**, with area below the axis counting as negative.

The integral sign $\int$ is an elongated S, for "sum", and $dx$ is the infinitely thin descendant of $\Delta x$.`,
      question: {
        type: "choice",
        prompt: md`A left Riemann sum for an *increasing* function will:`,
        options: ["Underestimate the integral", "Overestimate it", "Be exact", "Be negative"],
        explanation: "Each rectangle's height is taken at the strip's left end, the lowest point of an increasing function on that strip, so every rectangle sits below the curve.",
      },
    },
    {
      kind: "formal",
      title: "Definition and properties",
      body: md`With $\Delta x = (b-a)/n$ and a sample point $x_i^*$ in each strip,
$$\int_a^b f(x)\,dx = \lim_{n\to\infty}\sum_{i=1}^{n} f(x_i^*)\,\Delta x.$$
For continuous $f$ the limit exists and doesn't depend on which sample points you choose.

**Properties**
- Linearity: $\int_a^b (\alpha f + \beta g) = \alpha\int_a^b f + \beta\int_a^b g$.
- Additivity: $\int_a^b f + \int_b^c f = \int_a^c f$.
- Reversing limits flips sign: $\int_b^a f = -\int_a^b f$; and $\int_a^a f = 0$.
- Constant: $\int_a^b c\,dx = c(b - a)$.
- Average value: $\bar f = \dfrac{1}{b-a}\int_a^b f\,dx$.

**Numerical rules** (error for smooth $f$): left/right sums $\sim\Delta x$; midpoint and trapezoid $\sim\Delta x^2$. Halving the strip width cuts the midpoint error by about 4.`,
    },
    {
      kind: "visualize",
      title: "Shrink the strips",
      simId: "riemann",
      params: { mode: 0, fn: 0, rule: 0, n: 4, a: 0, b: 2 },
      intro: md`Strips approximate $\int_0^2 x^2\,dx = 8/3$. Change the rule and the number of strips and watch the error readout.`,
      prediction: {
        type: "choice",
        prompt: "Going from n = 4 to n = 8 left-endpoint strips, the error will roughly:",
        options: ["Halve", "Quarter", "Stay the same", "Double"],
        explanation: "Left and right sums are first-order: error ∝ Δx. Midpoint and trapezoid are second-order and would quarter.",
      },
      explore: md`Try the same doubling with Midpoint: the error drops by about 4 each time. Switch to $4 - x^2$ and set $b = 3$: strips below the axis turn red and subtract. Then set $b < a$ and see the integral change sign.`,
    },
    {
      kind: "worked",
      title: "Worked example: average temperature",
      problem: md`Over a day the temperature is modelled as $T(t) = 15 - 5\cos(\pi t/12)$ °C, $t$ in hours. Using the trapezoidal rule with readings every 6 hours, estimate the average temperature over 24 h.`,
      steps: [
        { label: "Readings", body: md`$T(0) = 10$, $T(6) = 15$, $T(12) = 20$, $T(18) = 15$, $T(24) = 10$.` },
        { label: "Trapezoid", body: md`$\int_0^{24}T\,dt \approx 6\left(\tfrac{10}{2} + 15 + 20 + 15 + \tfrac{10}{2}\right) = 6\times60 = 360$ °C·h.` },
        { label: "Average", body: md`$\bar T = 360/24 = 15$ °C. (Exact: the cosine averages to zero over a full period, so 15 °C exactly.)` },
      ],
      takeaway: "An integral is a total; divide by the interval's length for the average. Coarse sampling can still be accurate when errors cancel by symmetry.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "di-riemann" },
    { kind: "independent", title: "On your own", templateIds: ["di-signed", "di-properties", "di-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is a definite integral, how is it defined, and what does it measure when the integrand is a rate?",
      keyIdeas: ["Limit of Riemann sums Σ f(xᵢ)Δx as Δx → 0", "Signed area: below the axis counts negative", "Integral of a rate = total change (e.g. ∫v dt = displacement)", "Linearity, additivity, reversing limits flips sign", "Midpoint/trapezoid errors shrink like Δx²"],
      modelAnswer: md`The definite integral $\int_a^b f\,dx$ is the limit of Riemann sums $\sum f(x_i)\Delta x$ as the strips get infinitely thin. Geometrically it's the signed area between the curve and the axis, with area below the axis counted as negative. When $f$ is a rate, the integral is the total change: integrating velocity gives displacement. Integrals are linear and add over adjacent intervals. Numerically, the midpoint and trapezoid rules have errors that shrink like $\Delta x^2$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[fundamental-theorem|Fundamental Theorem of Calculus]] turns the limit into a subtraction: $F(b) - F(a)$.
- [[hydrostatic-pressure|Hydrostatic forces]] on dams and gates are integrals of pressure over area, and [[multiple-integrals]] extend the idea to regions.
- [[work-energy|Work]] is $\int F\,dx$; the [[finite-volume|finite-volume method]] method in CFD is built on integrating conservation laws over each cell.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["di-riemann", "di-signed", "di-distance"], count: 3, pass: 2 / 3 },
  ],
};
