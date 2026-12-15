import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "mv-evaluate",
    conceptId: "multivariable-functions",
    kind: "standard",
    difficulty: 1,
    context: "evaluating f(x, y)",
    generate(rng) {
      const k = rng.pick([2, 3, 5]);
      const x = rng.pick([-2, -1, 1, 2, 3]);
      const y = rng.pick([-1, 2, 3, 4]);
      const f = (a: number, b: number) => a * a * b - k * b;
      const ans = f(x, y);
      return {
        prompt: md`Evaluate $f(x, y) = x^2y - ${k}y$ at $(x, y) = (${x}, ${y})$.`,
        answerLabel: "f =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`Substitute $x = ${x}$ and $y = ${y}$ everywhere.`],
        solution: [md`$f = (${x})^2(${y}) - ${k}(${y}) = ${x * x * y} - ${k * y} = ${ans}$.`],
        misconceptions: [{ value: f(y, x), errorType: "conceptual" as const, message: "The order matters: (x, y) = (" + x + ", " + y + ") means x is the first number." }].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "mv-level",
    conceptId: "multivariable-functions",
    kind: "standard",
    difficulty: 2,
    context: "level curves",
    generate(rng) {
      const c = rng.pick([4, 9, 2, 5, 16]);
      const r = Math.sqrt(c);
      return {
        prompt: md`The level curve $f(x, y) = ${c}$ of $f(x, y) = x^2 + y^2$ is a circle. What is its radius?`,
        answerLabel: "radius =",
        answer: { type: "numeric", value: r, relTol: 0.001 },
        hints: [md`A circle of radius $r$ centred at the origin is $x^2 + y^2 = r^2$.`],
        solution: [md`$x^2 + y^2 = ${c} = r^2$, so $r = \sqrt{${c}} = ${fmt(r, 4)}$.`],
        misconceptions: [{ value: c, errorType: "algebraic", message: "The level value equals r², not r: take the square root." }],
      };
    },
  },
  {
    id: "mv-contours",
    conceptId: "multivariable-functions",
    kind: "conceptual",
    difficulty: 2,
    context: "reading a contour map",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "On a contour map with equally spaced levels, where contour lines are packed close together the function is:",
          options: ["Changing rapidly with position (steep)", "Nearly constant (flat)", "At a maximum", "Undefined"],
          fb: ["Right: the same change in value happens over a short distance.", "Flat regions have widely spaced contours.", "A maximum sits inside the innermost closed contour, where lines are often sparse.", "Contours are drawn where f is defined."],
        },
        {
          prompt: "Two different contour lines of the same function f(x, y) can never:",
          options: ["Cross each other", "Be parallel", "Be circles", "Be close together"],
          fb: ["Right: at a crossing point f would have two different values at once.", "Parallel contours are common: think of a plane.", "x² + y² has circular contours.", "Close contours just mean a steep region."],
        },
        {
          prompt: md`The natural domain of $f(x, y) = \sqrt{1 - x^2 - y^2}$ is:`,
          options: ["The closed unit disk x² + y² ≤ 1", "All of the plane", "The unit circle only", "The square |x| ≤ 1, |y| ≤ 1"],
          fb: ["Right: the expression under the square root must be non-negative.", "Outside the disk the square root is of a negative number.", "The interior points are allowed too.", "Corners like (1, 1) give √(−1)."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A contour line joins points where f has the same value."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "mv-gas",
    conceptId: "multivariable-functions",
    kind: "transfer",
    difficulty: 2,
    context: "pressure as a function of density and temperature",
    alsoExercises: ["ideal-gas"],
    generate(rng) {
      const rho = rng.pick([0.9, 1.0, 1.2, 1.4]);
      const Tc = rng.pick([-20, 0, 15, 30]);
      const T = Tc + 273.15;
      const p = (rho * 287 * T) / 1000;
      return {
        prompt: md`For air, pressure depends on two variables: $p(\rho, T) = \rho R T$ with $R = 287$ J/(kg·K). Find $p$ in kPa when $\rho = ${rho}$ kg/m³ and the temperature is ${Tc} °C.`,
        answerLabel: "p =",
        answer: { type: "numeric", value: p, unit: "kPa", relTol: 0.003 },
        hints: ["Temperature must be absolute: T = °C + 273.15.", md`$p = ${rho}\times287\times T$ Pa; divide by 1000 for kPa.`],
        solution: [md`$T = ${fmt(T, 5)}$ K.`, md`$p = ${rho}\times287\times${fmt(T, 5)} = ${fmt(p * 1000, 5)}$ Pa $= ${fmt(p, 4)}$ kPa.`],
        misconceptions: [{ value: (rho * 287 * Tc) / 1000, errorType: "unit" as const, message: "Use absolute temperature in kelvin, not °C." }].filter((m) => Math.abs(m.value - p) > 1e-6),
      };
    },
  },
  {
    id: "mv-change",
    conceptId: "multivariable-functions",
    kind: "standard",
    difficulty: 2,
    context: "holding one variable fixed",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const x0 = rng.pick([1, 2]);
      const y0 = rng.pick([1, 2, 3]);
      const dy = rng.pick([1, 2]);
      const f = (x: number, y: number) => a * x * y * y + x;
      const ans = f(x0, y0 + dy) - f(x0, y0);
      return {
        prompt: md`$f(x, y) = ${a === 1 ? "" : a}xy^2 + x$. Holding $x = ${x0}$ fixed, by how much does $f$ change when $y$ goes from ${y0} to ${y0 + dy}?`,
        answerLabel: "change =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`Compute $f(${x0}, ${y0 + dy}) - f(${x0}, ${y0})$.`],
        solution: [md`$f(${x0}, ${y0 + dy}) = ${f(x0, y0 + dy)}$, $f(${x0}, ${y0}) = ${f(x0, y0)}$; change $= ${ans}$.`, "Fixing one variable turns f into an ordinary one-variable function: this is the idea behind partial derivatives."],
        misconceptions: [{ value: f(x0, y0 + dy), errorType: "conceptual", message: "That's the new value: subtract the old one to get the change." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "multivariable-functions",
  minutes: 20,
  objective: "Describe functions of two or more variables, read their surfaces and contour maps, and find level curves and domains.",
  stages: [
    {
      kind: "motivation",
      title: "Most physical quantities depend on more than one thing",
      body: md`The pressure in a room depends on where you stand and when: $p(x, y, z, t)$. The lift on a wing depends on airspeed, angle of attack and air density. The temperature on a weather map depends on latitude and longitude.

Calculus of one variable can't describe these directly. The first step is to picture them: a function of two variables is a **surface** over a plane, and a **contour map** flattens that surface onto paper, the way a hiking map shows a mountain.`,
    },
    {
      kind: "intuition",
      title: "Surfaces and contour maps",
      body: md`Think of $f(x, y)$ as the height of a landscape above the point $(x, y)$.

A **contour** (or level curve) joins all points at the same height, $f(x, y) = c$. Draw contours at equally spaced heights, and their spacing tells you about steepness: crowded lines mean a steep slope, sparse lines a gentle one. Closed rings around a point mark a peak or a pit. Lines that cross in an X-pattern mark a saddle, like a mountain pass.

On weather maps contours of pressure are called *isobars*; in fluid flow, contours of the stream function are *streamlines*.`,
      question: {
        type: "choice",
        prompt: md`The contours of $f(x, y) = 2x + y$ are:`,
        options: ["Parallel straight lines", "Concentric circles", "Hyperbolas", "Points"],
        explanation: "2x + y = c is the line y = c − 2x: every level gives a line of slope −2, so they're parallel.",
      },
    },
    {
      kind: "formal",
      title: "Definitions",
      body: md`A function of two variables assigns a number to each point of a set $D\subseteq\mathbb R^2$, its **domain**: $f: D\to\mathbb R$, $(x, y)\mapsto f(x, y)$.

- **Graph**: the surface $z = f(x, y)$ in 3D.
- **Level curve** at height $c$: $\{(x, y) : f(x, y) = c\}$. For three variables, $f(x, y, z) = c$ is a **level surface**.
- **Domain**: the points where the formula makes sense. Watch for square roots of negatives, division by zero and logs of non-positive numbers.
- **Slices**: fixing $y = y_0$ gives a one-variable function $x\mapsto f(x, y_0)$, a cut through the surface. Its slope is the [[partial-derivative|partial derivative]] $\partial f/\partial x$.

**Fields** in physics are functions of position: a *scalar field* such as temperature $T(x, y, z)$ gives a number at each point; a *vector field* such as velocity $\mathbf v(x, y, z)$ gives a vector.`,
    },
    {
      kind: "visualize",
      title: "Contours and slices",
      simId: "slice",
      params: { fn: 1, x: 0.6, y: -0.4 },
      intro: md`The left panel is a contour map of $f = x^2 - y^2$, coloured by height (amber high, blue low). The right panels are slices through the point: along $x$ (amber) and along $y$ (blue).`,
      prediction: {
        type: "choice",
        prompt: md`At the origin of the saddle $x^2 - y^2$, the slice along $x$ and the slice along $y$ will be:`,
        options: ["An upward parabola and a downward parabola", "Both upward parabolas", "Both straight lines", "Both downward parabolas"],
        explanation: "Along y = 0, f = x² opens up; along x = 0, f = −y² opens down. That mixed shape is what makes a saddle.",
      },
      explore: md`Move the point to the origin and compare the two slices. Switch to the Bowl: contours become circles, and both slices open upward. On the Pressure field, find where contours are tightest: that's where pressure changes fastest and a fluid would be pushed hardest.`,
    },
    {
      kind: "worked",
      title: "Worked example: domain and level curves",
      problem: md`For $f(x, y) = \ln(y - x^2)$, find the domain and describe the level curve $f = 0$.`,
      steps: [
        { label: "Domain", body: md`The log needs a positive argument: $y - x^2 > 0$, i.e. the region strictly above the parabola $y = x^2$.` },
        { label: "Level curve", body: md`$\ln(y - x^2) = 0 \iff y - x^2 = 1 \iff y = x^2 + 1$: the parabola shifted up by 1.` },
        { label: "All levels", body: md`$f = c$ gives $y = x^2 + e^c$: a family of parabolas stacked above the boundary, getting closer together as $c$ decreases.` },
      ],
      takeaway: "Set f equal to a constant and solve: each level curve is an ordinary curve in the plane.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "mv-level" },
    { kind: "independent", title: "On your own", templateIds: ["mv-evaluate", "mv-contours", "mv-change"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is a function of two variables, how do contour maps represent it, and what can you read from the spacing of contours?",
      keyIdeas: ["f(x, y) assigns a value to each point of a domain", "Graph is a surface z = f(x, y)", "Level curve: f(x, y) = c", "Close contours = steep; sparse = flat", "Contours never cross; fixing one variable gives a slice"],
      modelAnswer: md`A function of two variables gives a number $f(x, y)$ for each point of its domain, and its graph is a surface. A contour map shows the level curves $f(x, y) = c$ at equally spaced values; crowded contours mean the function changes quickly, sparse ones mean it's nearly flat, and contours never cross. Fixing one variable gives a slice: an ordinary function of the other variable.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[partial-derivative|Partial derivatives]] are slopes of slices; the [[gradient|gradient]] combines them into the direction of steepest ascent.
- The [[velocity-field|velocity field]] of a flow is a vector field; pressure and density are scalar fields.
- [[multiple-integrals]] add up a field over a region: total mass from density, total force from pressure.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["mv-level", "mv-contours", "mv-gas"], count: 3, pass: 2 / 3 },
  ],
};
