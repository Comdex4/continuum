import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { poly } from "./derivative";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "fn-evaluate",
    conceptId: "functions-graphs",
    kind: "standard",
    difficulty: 1,
    context: "evaluating a function",
    generate(rng) {
      const a = rng.pick([1, 2, -1, 3, 0.5]);
      const b = rng.int(-5, 5);
      const c = rng.int(-6, 6);
      let x0 = rng.int(-4, 4);
      if (x0 === 0 || x0 === 1) x0 = -2;
      const val = a * x0 * x0 + b * x0 + c;
      return {
        prompt: md`Let $f(x) = ${poly([[a, 2], [b, 1], [c, 0]])}$. Find $f(${x0})$.`,
        answerLabel: md`f(${x0}) =`,
        answer: { type: "numeric", value: val, absTol: 1e-6 },
        hints: [md`Replace every $x$ with $(${x0})$, keeping the brackets.`, md`$(${x0})^2 = ${x0 * x0}$: squaring a negative gives a positive.`],
        solution: [md`$f(${x0}) = ${fmt(a, 4)}(${x0})^2 + (${b})(${x0}) + (${c}) = ${fmt(a * x0 * x0, 4)} + (${b * x0}) + (${c}) = ${fmt(val, 4)}$.`],
        misconceptions: x0 < 0 ? [{ value: -a * x0 * x0 + b * x0 + c, errorType: "sign", message: `(${x0})² is positive: square the whole negative number.` }] : [],
      };
    },
  },
  {
    id: "fn-inverse",
    conceptId: "functions-graphs",
    kind: "standard",
    difficulty: 2,
    context: "inverse of a linear function",
    generate(rng) {
      const a = rng.pick([2, 3, 4, 5, -2, 0.5]);
      const b = rng.pick([-7, -3, 1, 4, 6, 9]);
      return {
        prompt: md`Find the inverse function of $f(x) = ${fmt(a, 4)}x ${b < 0 ? "-" : "+"} ${Math.abs(b)}$. Write $f^{-1}(x)$ in terms of \`x\`.`,
        answerLabel: md`f^{-1}(x) =`,
        answer: { type: "expression", expr: `(x - (${b}))/(${a})`, variables: ["x"], domain: { x: [-5, 5] } },
        hints: [md`Write $y = ${fmt(a, 4)}x ${b < 0 ? "-" : "+"} ${Math.abs(b)}$ and solve for $x$.`, "Then swap the names: the inverse takes the output back to the input."],
        solution: [md`$y = ${fmt(a, 4)}x ${b < 0 ? "-" : "+"} ${Math.abs(b)} \Rightarrow x = \dfrac{y ${b < 0 ? "+" : "-"} ${Math.abs(b)}}{${fmt(a, 4)}}$.`, md`So $f^{-1}(x) = \dfrac{x ${b < 0 ? "+" : "-"} ${Math.abs(b)}}{${fmt(a, 4)}}$.`],
        misconceptions: [
          { value: `1/(${a}*x + ${b})`, errorType: "conceptual", message: "f⁻¹ means the inverse FUNCTION (undo f), not the reciprocal 1/f." },
          { value: `(x + (${b}))/(${a})`, errorType: "sign", message: "Undo the added constant by subtracting it." },
        ],
      };
    },
  },
  {
    id: "fn-transform",
    conceptId: "functions-graphs",
    kind: "conceptual",
    difficulty: 2,
    context: "transformations of graphs",
    generate(rng) {
      const h = rng.pick([2, 3, 4]);
      const k = rng.pick([1, 2, 5]);
      const v = rng.pick([
        {
          prompt: md`The graph of $y = (x - ${h})^2 + ${k}$ is the graph of $y = x^2$ moved:`,
          options: [`${h} right and ${k} up`, `${h} left and ${k} up`, `${h} right and ${k} down`, `${k} right and ${h} up`],
          fb: [`Right: the vertex moves from (0, 0) to (${h}, ${k}).`, `x − ${h} = 0 when x = ${h}, so the vertex moves RIGHT.`, `Adding ${k} outside raises every output.`, "Inside the bracket shifts horizontally; outside shifts vertically."],
        },
        {
          prompt: md`How is $y = 2\sin x$ related to $y = \sin x$?`,
          options: ["Stretched vertically by 2 (twice as tall)", "Squeezed horizontally by 2", "Shifted up by 2", "Shifted right by 2"],
          fb: ["Right: every output is doubled.", "That would be sin(2x).", "That would be sin x + 2.", "That would be sin(x − 2)."],
        },
        {
          prompt: md`Which of these is NOT a function of $x$?`,
          options: [md`$x^2 + y^2 = 1$`, md`$y = x^2$`, md`$y = \sqrt{x}$`, md`$y = |x|$`],
          fb: ["Right: for x = 0 the circle has two y values, ±1; it fails the vertical-line test.", "Each x gives one y (even though two x's share a y).", "√x means the positive root: one output.", "One output for each input."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "sign", "conceptual", "conceptual"] },
        hints: ["Changes inside f( ) act on x, backwards; changes outside act on y, as written."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fn-domain",
    conceptId: "functions-graphs",
    kind: "standard",
    difficulty: 2,
    context: "smallest allowed input",
    generate(rng) {
      const a = rng.pick([2, 3, 4, -1, 5]);
      const m = rng.pick([1, 2, 3]);
      const x = a / m;
      return {
        prompt: md`The function $f(x) = \sqrt{${m === 1 ? "" : m}x ${a < 0 ? "+" : "-"} ${Math.abs(a)}}$ is only defined (as a real number) for $x \ge x_{\min}$. What is $x_{\min}$?`,
        answerLabel: md`x_{\min} =`,
        answer: { type: "numeric", value: x, absTol: 1e-6, relTol: 0.001 },
        hints: ["A square root needs a non-negative argument.", md`Solve $${m === 1 ? "" : m}x ${a < 0 ? "+" : "-"} ${Math.abs(a)} \ge 0$.`],
        solution: [md`$${m === 1 ? "" : m}x ${a < 0 ? "+" : "-"} ${Math.abs(a)} \ge 0 \Rightarrow x \ge ${fmt(x, 4)}$.`],
        misconceptions: [{ value: -a / m, errorType: "sign", message: "Move the constant across and its sign changes." }],
      };
    },
  },
  {
    id: "fn-gauge-slope",
    conceptId: "functions-graphs",
    kind: "transfer",
    difficulty: 3,
    context: "reading a physical relationship from a graph",
    alsoExercises: ["hydrostatic-pressure"],
    generate(rng) {
      const rho = rng.pick([800, 1000, 1025, 1260, 13600]);
      const h1 = rng.pick([1, 2]);
      const h2 = h1 + rng.pick([2, 3, 4]);
      const g = 9.81;
      const p1 = rho * g * h1;
      const p2 = rho * g * h2;
      return {
        prompt: md`Gauge pressure in a tank of liquid is plotted against depth: it's a straight line through the origin, passing through $(${h1}\ \text{m},\ ${fmt(p1 / 1000, 4)}\ \text{kPa})$ and $(${h2}\ \text{m},\ ${fmt(p2 / 1000, 4)}\ \text{kPa})$. Since $p = \rho g h$, the slope is $\rho g$. What is the liquid's density?`,
        answerLabel: md`\rho =`,
        answer: { type: "numeric", value: rho, unit: "kg/m^3", relTol: 0.01 },
        hints: [md`Slope $= \Delta p/\Delta h$; convert kPa to Pa.`, md`Then $\rho = \text{slope}/g$.`],
        solution: [
          md`Slope $= \dfrac{${fmt(p2, 5)} - ${fmt(p1, 5)}}{${h2} - ${h1}} = ${fmt((p2 - p1) / (h2 - h1), 4)}$ Pa/m.`,
          md`$\rho = ${fmt((p2 - p1) / (h2 - h1), 4)}/9.81 = ${fmt(rho, 4)}$ kg/m³.`,
        ],
        misconceptions: [
          { value: rho / 1000, errorType: "unit", message: "The graph is in kPa: convert to Pa before dividing by g." },
          { value: (p2 - p1) / (h2 - h1), errorType: "conceptual", message: "That's the slope ρg. Divide by g to get the density." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "functions-graphs",
  minutes: 22,
  objective: "Read, evaluate, transform and invert functions, and connect a formula to its graph.",
  stages: [
    {
      kind: "motivation",
      title: "Relationships you can see",
      body: md`Pressure depends on depth. Drag depends on speed. Temperature depends on position and time. Physics is full of quantities that depend on other quantities, and the mathematical word for "depends on" is **function**.

A formula tells you one value at a time; a graph shows the whole relationship at once: where it rises, where it falls, where it's steepest, where it crosses a target. Most of calculus is about reading graphs precisely.`,
    },
    {
      kind: "intuition",
      title: "A machine with one output",
      body: md`A function is a machine: feed it an input $x$, get exactly **one** output $f(x)$. The set of allowed inputs is its **domain** (you can't feed $\sqrt{x}$ a negative number) and the outputs it can produce form its **range**.

Its graph is every point $(x, f(x))$. "One output per input" means any vertical line hits the graph at most once.

Change the formula and the graph moves predictably:
- $f(x) + k$ lifts it by $k$.
- $f(x - h)$ slides it **right** by $h$ (you need a bigger $x$ to get the same input).
- $a\,f(x)$ stretches it vertically; $f(bx)$ squeezes it horizontally.`,
      question: {
        type: "choice",
        prompt: md`If $f(x) = x^2$, the graph of $f(x + 3)$ is:`,
        options: ["Shifted 3 to the left", "Shifted 3 to the right", "Shifted 3 up", "Three times as tall"],
        explanation: "f(x + 3) reaches its minimum when x + 3 = 0, i.e. at x = −3: the graph moves left.",
      },
    },
    {
      kind: "formal",
      title: "Vocabulary",
      body: md`A **function** $f: x \mapsto f(x)$ assigns one output to each input in its **domain**.

**Transformations** of $y = f(x)$:
$$y = a\,f\big(b(x - h)\big) + k$$
shifts right by $h$ and up by $k$, stretches vertically by $a$ (flips if $a < 0$), and squeezes horizontally by $b$.

**Composition**: $(f\circ g)(x) = f(g(x))$, apply $g$ then $f$.

**Inverse**: $f^{-1}$ undoes $f$: $f^{-1}(f(x)) = x$. To find it, write $y = f(x)$, solve for $x$, then rename. Its graph is the reflection of $f$'s graph in $y = x$. Only functions that never repeat an output (one-to-one) have inverses; otherwise restrict the domain, as $\sqrt{x}$ does for $x^2$.

**Solving $f(x) = c$** graphically means finding where the graph meets the horizontal line $y = c$.

Note: $f^{-1}(x)$ is the inverse function, not $1/f(x)$.`,
    },
    {
      kind: "visualize",
      title: "Move a parabola",
      simId: "function",
      params: { fn: 1, a: 1, b: 1, h: 0, k: 0, c: 4, inverse: 0 },
      intro: md`The dotted curve is the base $y = x^2$; the white curve is $y = a\,f(b(x-h)) + k$. The amber line is $y = c$; its crossings are the solutions.`,
      prediction: {
        type: "choice",
        prompt: md`Set $h = 2$. Where will the lowest point (vertex) of the parabola be?`,
        options: ["At x = 2", "At x = −2", "At x = 0, but 2 higher", "At x = 4"],
        explanation: "y = (x − 2)² is smallest when x − 2 = 0, so the vertex moves to x = 2: subtracting inside moves the graph right.",
      },
      explore: md`Now raise $k$ above $c$: the solutions disappear because the parabola no longer reaches the line. Make $a$ negative and see the parabola flip. Switch on the inverse for $x^2$: the reflection fails the vertical-line test, which is why $\sqrt{x}$ takes only the upper half.`,
    },
    {
      kind: "worked",
      title: "Worked example: Celsius and Fahrenheit",
      problem: md`$F(C) = \tfrac95 C + 32$ converts Celsius to Fahrenheit. Find the inverse and use it to convert 98.6 °F.`,
      steps: [
        { label: "Solve for C", body: md`$F = \tfrac95C + 32 \Rightarrow F - 32 = \tfrac95C \Rightarrow C = \tfrac59(F - 32)$.` },
        { label: "Evaluate", body: md`$C(98.6) = \tfrac59(66.6) = 37.0$ °C.` },
        { label: "Interpret the graph", body: md`$F(C)$ is a line with slope $9/5$: every 1 °C step is 1.8 °F. The inverse has slope $5/9$, the reciprocal, because reflection in $y = x$ swaps rise and run.` },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fn-evaluate" },
    { kind: "independent", title: "On your own", templateIds: ["fn-transform", "fn-domain", "fn-inverse"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What makes something a function, how do transformations move a graph, and what is an inverse function?",
      keyIdeas: [
        "Exactly one output per input; domain is the allowed inputs",
        "f(x) + k shifts up; f(x − h) shifts right; a·f stretches vertically",
        "Inverse undoes f; graph reflected in y = x",
        "Needs one-to-one (horizontal-line test) to be invertible",
        "f⁻¹ is not 1/f",
      ],
      modelAnswer: md`A function gives exactly one output for each input in its domain, so its graph passes the vertical-line test. Adding $k$ outside shifts the graph up; replacing $x$ by $x - h$ shifts it right; multiplying by $a$ stretches it vertically and $f(bx)$ squeezes it horizontally. The inverse function undoes $f$, found by solving $y = f(x)$ for $x$; its graph is the reflection in $y = x$, and it exists only if $f$ never repeats an output. $f^{-1}$ is not the reciprocal.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The next step is measuring how fast a function changes: [[rate-of-change]], then the [[derivative|derivative]].
- [[multivariable-functions|Functions of several variables]], like pressure $p(x, y, z, t)$, are the language of fluid fields.
- [[exponents-logarithms|Exponentials and logarithms]] are a famous inverse pair.
- A [[velocity-field|velocity field]] is a function from points in space to velocity vectors.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fn-evaluate", "fn-inverse", "fn-gauge-slope"], count: 3, pass: 2 / 3 },
  ],
};
