import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { poly } from "./derivative";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "roc-average",
    conceptId: "rate-of-change",
    kind: "standard",
    difficulty: 1,
    context: "average rate of a quadratic",
    generate(rng) {
      const a = rng.pick([1, 2, -1, 0.5, 3]);
      const b = rng.int(-4, 4);
      const c = rng.int(-3, 5);
      const x1 = rng.int(-3, 2);
      const x2 = x1 + rng.pick([2, 3, 4]);
      const f = (x: number) => a * x * x + b * x + c;
      const rate = (f(x2) - f(x1)) / (x2 - x1);
      const df = f(x2) - f(x1);
      const dx = x2 - x1;
      const mis: { value: number; errorType: "conceptual" | "algebraic"; message: string }[] = [];
      if (df !== 0) {
        mis.push({ value: df, errorType: "conceptual", message: "That's the total change in f. Divide by the change in x to get a RATE." });
        if (Math.abs(Math.abs(df) - dx) > 0.1) mis.push({ value: dx / df, errorType: "algebraic", message: "Upside down: rate = Δf/Δx (rise over run)." });
      }
      return {
        prompt: md`Find the average rate of change of $f(x) = ${poly([[a, 2], [b, 1], [c, 0]])}$ between $x = ${x1}$ and $x = ${x2}$.`,
        answerLabel: md`\dfrac{\Delta f}{\Delta x} =`,
        answer: { type: "numeric", value: rate, absTol: 1e-6, relTol: 0.001 },
        hints: [md`Average rate $= \dfrac{f(${x2}) - f(${x1})}{${x2} - (${x1})}$.`, md`$f(${x1}) = ${fmt(f(x1), 4)}$ and $f(${x2}) = ${fmt(f(x2), 4)}$.`],
        solution: [md`$f(${x2}) - f(${x1}) = ${fmt(f(x2), 4)} - (${fmt(f(x1), 4)}) = ${fmt(f(x2) - f(x1), 4)}$.`, md`Divide by $\Delta x = ${x2 - x1}$: average rate $= ${fmt(rate, 4)}$.`],
        misconceptions: mis,
      };
    },
  },
  {
    id: "roc-table",
    conceptId: "rate-of-change",
    kind: "standard",
    difficulty: 2,
    context: "average speed from a position table",
    alsoExercises: ["kinematics"],
    generate(rng) {
      const t1 = rng.pick([2, 4, 5]);
      const t2 = t1 + rng.pick([3, 5, 10]);
      const s1 = rng.pick([12, 30, 45, 80]);
      const v = rng.pick([1.5, 2.5, 4, 6, 8]);
      const s2 = s1 + v * (t2 - t1);
      return {
        prompt: md`A rover's odometer reads $${s1}$ m at $t = ${t1}$ s and $${fmt(s2, 4)}$ m at $t = ${t2}$ s. What was its average speed over that interval?`,
        answerLabel: md`\bar v =`,
        answer: { type: "numeric", value: v, unit: "m/s", relTol: 0.01 },
        hints: [md`Average speed $= \Delta s/\Delta t$.`],
        solution: [md`$\Delta s = ${fmt(s2, 4)} - ${s1} = ${fmt(s2 - s1, 4)}$ m, $\Delta t = ${t2 - t1}$ s.`, md`$\bar v = ${fmt(s2 - s1, 4)}/${t2 - t1} = ${fmt(v, 3)}$ m/s.`],
        misconceptions: [{ value: s2 / t2, errorType: "conceptual", message: "Use the CHANGES over the interval, not the final reading divided by the final time." }],
      };
    },
  },
  {
    id: "roc-shrinking",
    conceptId: "rate-of-change",
    kind: "standard",
    difficulty: 2,
    context: "secant slopes over shrinking intervals",
    alsoExercises: ["derivative"],
    generate(rng) {
      const x0 = rng.pick([1, 2, 3, -1]);
      const h = rng.pick([0.1, 0.01, 0.5]);
      const rate = ((x0 + h) ** 2 - x0 * x0) / h;
      return {
        prompt: md`For $f(x) = x^2$, compute the average rate of change between $x = ${x0}$ and $x = ${fmt(x0 + h, 4)}$.`,
        answerLabel: "rate =",
        answer: { type: "numeric", value: rate, relTol: 0.001 },
        hints: [md`$\dfrac{f(${fmt(x0 + h, 4)}) - f(${x0})}{${h}}$.`, md`Algebra shortcut: $\dfrac{(x+h)^2 - x^2}{h} = 2x + h$.`],
        solution: [md`$\dfrac{(${fmt(x0 + h, 4)})^2 - (${x0})^2}{${h}} = \dfrac{${fmt((x0 + h) ** 2, 6)} - ${x0 * x0}}{${h}} = ${fmt(rate, 5)}$.`, md`As the interval shrinks this approaches $2\times${x0} = ${2 * x0}$, the slope of the tangent: that limit is the [[derivative|derivative]].`],
        misconceptions: [{ value: (x0 + h) ** 2 - x0 * x0, errorType: "conceptual", message: "Divide the change in f by the width of the interval." }],
      };
    },
  },
  {
    id: "roc-concept",
    conceptId: "rate-of-change",
    kind: "conceptual",
    difficulty: 2,
    context: "what an average rate hides",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A car leaves home and returns 30 minutes later, back where it started. Its average velocity over the trip was:",
          options: ["Zero", "Its average speed", "Its top speed", "Impossible to say"],
          fb: ["Right: net displacement is zero, so Δs/Δt = 0, even though the car was moving.", "Average SPEED counts distance travelled; average VELOCITY uses net displacement.", "An average says nothing about the maximum.", "Displacement and time are known, so it can be computed."],
        },
        {
          prompt: "On a graph of f, the average rate of change between two points is:",
          options: ["The slope of the straight line joining them", "The height difference between them", "The area under the curve between them", "The steepest slope between them"],
          fb: ["Right: rise over run of the secant line.", "That's Δf, not Δf/Δx.", "Area is accumulation (integration), not rate.", "The average can be much less than the steepest slope."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["An average rate uses only the two endpoints."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "roc-tank",
    conceptId: "rate-of-change",
    kind: "transfer",
    difficulty: 3,
    context: "draining tank",
    alsoExercises: ["continuity-equation"],
    generate(rng) {
      const h1 = rng.pick([2.4, 1.8, 3.0]);
      const h2 = rng.pick([0.6, 0.9, 1.2]);
      const minutes = rng.pick([10, 15, 20, 30]);
      const A = rng.pick([0.5, 1.2, 2]);
      const Q = (A * (h1 - h2)) / (minutes * 60);
      return {
        prompt: md`A tank with a flat base of area $${A}$ m² drains from a water depth of $${h1}$ m to $${h2}$ m in $${minutes}$ minutes. What is the average volume flow rate out of the tank, in m³/s?`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: Q, unit: "m^3/s", relTol: 0.01 },
        hints: [md`Volume change $= A\,\Delta h$; divide by the time in seconds.`],
        solution: [md`$\Delta V = ${A}\times(${h1} - ${h2}) = ${fmt(A * (h1 - h2), 3)}$ m³.`, md`$Q = ${fmt(A * (h1 - h2), 3)}/(${minutes}\times60) = ${fmt(Q, 3)}$ m³/s.`, "The level falls fastest at the start, when the pressure at the outlet is highest; the average hides that."],
        misconceptions: [
          { value: (A * (h1 - h2)) / minutes, errorType: "unit", message: "Convert minutes to seconds for m³/s." },
          { value: (h1 - h2) / (minutes * 60), errorType: "conceptual", message: "That's the rate the LEVEL falls (m/s). Multiply by the area to get a volume rate." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "rate-of-change",
  minutes: 14,
  objective: "Compute an average rate of change and interpret it as the slope of a secant line.",
  stages: [
    {
      kind: "motivation",
      title: "How fast, on average?",
      body: md`A train covers 300 km in 2 hours. You'd say it went 150 km/h, even though it sat in stations and sped between them. That single number, the **average rate of change**, is how we summarize change over an interval.

It's also the stepping stone to one of the great ideas of mathematics. Shrink the interval, and the average rate becomes the *instantaneous* rate: the [[derivative|derivative]].`,
    },
    {
      kind: "intuition",
      title: "Rise over run",
      body: md`Pick two points on a graph and join them with a straight line (a **secant**). Its slope, rise over run, is the average rate of change between them:

- If $f$ is distance and $x$ is time, it's average velocity.
- If $f$ is water volume and $x$ is time, it's average flow rate.
- If $f$ is temperature and $x$ is position, it's an average temperature gradient.

The average only looks at the endpoints. Whatever wiggles in between, it gives the constant rate that would get you from the first point to the second.`,
      question: {
        type: "choice",
        prompt: "Water depth in a reservoir goes from 12 m to 9 m over 6 days. The average rate of change of depth is:",
        options: ["−0.5 m/day", "+0.5 m/day", "−3 m/day", "−2 m/day"],
        explanation: "Δh/Δt = (9 − 12)/6 = −0.5 m/day. The sign says the depth is falling.",
      },
    },
    {
      kind: "formal",
      title: "Definition",
      body: md`The **average rate of change** of $f$ on $[a, b]$ is
$$\frac{\Delta f}{\Delta x} = \frac{f(b) - f(a)}{b - a},$$
the slope of the secant line through $(a, f(a))$ and $(b, f(b))$. Its units are (units of $f$) per (unit of $x$).

Writing the interval as $[x, x + h]$:
$$\frac{f(x + h) - f(x)}{h}.$$
This **difference quotient** is the key formula of the next lesson: as $h \to 0$, it becomes the derivative $f'(x)$.

For a straight line the average rate is the same over every interval (it's the slope). For a curve it depends on where and how wide the interval is.`,
    },
    {
      kind: "visualize",
      title: "Secant lines",
      simId: "tangent",
      params: { fn: 0, x: 1, h: 1.5 },
      intro: md`The blue secant joins $P$ at $x = 1$ to $Q$ at $x = 1 + h$ on $f(x) = x^2$. The readout "Secant slope" is the average rate of change over $[1, 1+h]$.`,
      prediction: {
        type: "choice",
        prompt: md`With $h = 1.5$, what is the average rate of change of $x^2$ from $x = 1$ to $x = 2.5$?`,
        options: ["3.5", "5.25", "2", "6.25"],
        explanation: "(2.5² − 1²)/1.5 = (6.25 − 1)/1.5 = 3.5. Notice 3.5 = 2·1 + 1.5: the formula 2x + h.",
      },
      explore: md`Now shrink $h$ towards zero and watch the secant swing onto the dashed tangent line. The secant slope approaches 2: the instantaneous rate at $x = 1$. Try a negative $h$: you get the same limit from the other side.`,
    },
    {
      kind: "worked",
      title: "Worked example: a falling level",
      problem: md`A tank's depth is $h(t) = 4 - 0.6t + 0.02t^2$ metres ($t$ in minutes). Find the average rate of change of depth over the first 10 minutes and over minutes 10–15.`,
      steps: [
        { label: "First 10 minutes", body: md`$h(0) = 4$ m and $h(10) = 4 - 6 + 2 = 0$ m. Average rate $= (0 - 4)/10 = -0.4$ m/min: the level falls 0.4 m per minute on average.` },
        { label: "Check the model", body: md`At $t = 10$ the tank is empty, so the model only applies for $0 \le t \le 10$. Asking about minutes 10–15 extrapolates beyond where the formula means anything: the depth would "rise" again.` },
        { label: "Lesson", body: "An average rate needs a sensible interval: always check the domain on which a formula describes reality." },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "roc-average" },
    { kind: "independent", title: "On your own", templateIds: ["roc-table", "roc-concept", "roc-shrinking"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is an average rate of change, how do you compute it, and how does it relate to the derivative?",
      keyIdeas: [
        "Δf/Δx = (f(b) − f(a))/(b − a)",
        "Slope of the secant line between two points",
        "Units: units of f per unit of x",
        "Only depends on endpoints",
        "As the interval shrinks it approaches the instantaneous rate (derivative)",
      ],
      modelAnswer: md`The average rate of change of $f$ over $[a, b]$ is $(f(b) - f(a))/(b - a)$: the slope of the secant line joining the two points on the graph, with units of $f$ per unit of $x$. It only depends on the endpoints, not what happens in between. Writing the interval as $[x, x+h]$ and letting $h \to 0$ turns it into the instantaneous rate of change, the derivative.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Let the interval shrink to zero and you get the [[derivative|derivative]], the instantaneous rate.
- [[kinematics|Velocity]] is the rate of change of position; acceleration the rate of change of velocity.
- [[finite-differences|Finite differences]] in CFD are average rates over tiny grid spacings, used as stand-ins for derivatives.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["roc-average", "roc-table", "roc-tank"], count: 3, pass: 2 / 3 },
  ],
};
