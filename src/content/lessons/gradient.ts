import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "grad-magnitude",
    conceptId: "gradient",
    kind: "standard",
    difficulty: 2,
    context: "steepest rate of increase",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const x = rng.pick([1, 2, -1]);
      const y = rng.pick([1, 2, 3]);
      const fx = 2 * x * y;
      const fy = x * x + 3 * a * y * y;
      const m = Math.hypot(fx, fy);
      return {
        prompt: md`For $f(x, y) = x^2y + ${a === 1 ? "" : a}y^3$, what is the maximum rate of increase of $f$ at $(${x}, ${y})$?`,
        answerLabel: "max rate =",
        answer: { type: "numeric", value: m, relTol: 0.001 },
        hints: [md`$\nabla f = (2xy,\; x^2 + ${3 * a}y^2)$.`, md`The maximum rate is $|\nabla f|$.`],
        solution: [md`$\nabla f(${x}, ${y}) = (${fx}, ${fy})$.`, md`$|\nabla f| = \sqrt{${fx}^2 + ${fy}^2} = ${fmt(m, 4)}$.`],
        misconceptions: [{ value: Math.abs(fx) + Math.abs(fy), errorType: "algebraic", message: "A vector's length is √(a² + b²), not |a| + |b|." }],
      };
    },
  },
  {
    id: "grad-directional",
    conceptId: "gradient",
    kind: "standard",
    difficulty: 3,
    context: "directional derivative",
    generate(rng) {
      const gx = rng.pick([2, 4, -3, 6]);
      const gy = rng.pick([1, 3, 5, -2]);
      const d = rng.pick([[3, 4], [4, 3], [-3, 4], [5, 12]] as const);
      const L = Math.hypot(d[0], d[1]);
      const ans = (gx * d[0] + gy * d[1]) / L;
      return {
        prompt: md`At a point, $\nabla f = (${gx}, ${gy})$. What is the rate of change of $f$ in the direction of the vector $(${d[0]}, ${d[1]})$?`,
        answerLabel: "D_u f =",
        answer: { type: "numeric", value: ans, relTol: 0.001, absTol: 1e-9 },
        hints: [md`First make the direction a unit vector: divide by its length $${L}$.`, md`$D_{\mathbf u}f = \nabla f\cdot\mathbf u$.`],
        solution: [md`$\mathbf u = (${d[0]}, ${d[1]})/${L}$.`, md`$D_{\mathbf u}f = \dfrac{${gx}\times${d[0]} + ${gy}\times${d[1]}}{${L}} = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: gx * d[0] + gy * d[1], errorType: "conceptual" as const, message: "The direction must be a unit vector: divide by its length first." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "grad-compute",
    conceptId: "gradient",
    kind: "standard",
    difficulty: 2,
    context: "a gradient component",
    generate(rng) {
      const k = rng.pick([2, 3]);
      const x = rng.pick([0, 1, 2]);
      const y = rng.pick([0, 1, -1]);
      const comp = rng.pick(["x", "y"] as const);
      // f = e^{kx} sin y + x y^2
      const fx = k * Math.exp(k * x) * Math.sin(y) + y * y;
      const fy = Math.exp(k * x) * Math.cos(y) + 2 * x * y;
      const ans = comp === "x" ? fx : fy;
      const other = comp === "x" ? fy : fx;
      return {
        prompt: md`$f(x, y) = e^{${k}x}\sin y + xy^2$. Find the ${comp}-component of $\nabla f$ at $(${x}, ${y})$ (angles in radians).`,
        answerLabel: md`\partial f/\partial ${comp} =`,
        answer: { type: "numeric", value: ans, relTol: 0.001, absTol: 1e-9 },
        hints: [md`$\nabla f = (\partial f/\partial x,\ \partial f/\partial y)$.`, comp === "x" ? md`$\partial f/\partial x = ${k}e^{${k}x}\sin y + y^2$.` : md`$\partial f/\partial y = e^{${k}x}\cos y + 2xy$.`],
        solution: [comp === "x" ? md`$\partial f/\partial x = ${k}e^{${k * x}}\sin(${y}) + (${y})^2 = ${fmt(ans, 5)}$.` : md`$\partial f/\partial y = e^{${k * x}}\cos(${y}) + 2(${x})(${y}) = ${fmt(ans, 5)}$.`],
        misconceptions: [{ value: other, errorType: "conceptual" as const, message: `That's the other component: differentiate with respect to ${comp}.` }].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "grad-concept",
    conceptId: "gradient",
    kind: "conceptual",
    difficulty: 2,
    context: "geometry of the gradient",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "At a point on a contour map, the gradient vector is:",
          options: ["Perpendicular to the contour through that point", "Tangent to the contour", "Always pointing toward the origin", "Zero everywhere on a contour"],
          fb: ["Right: along the contour f doesn't change, so ∇f·(tangent) = 0.", "Moving along a contour gives zero change: the gradient is the opposite case.", "It points uphill, wherever that is.", "It's only zero at flat points: peaks, pits and saddles."],
        },
        {
          prompt: "In which direction does f decrease fastest?",
          options: ["−∇f", "∇f", "Perpendicular to ∇f", "Along the x-axis"],
          fb: ["Right: D_u f = |∇f| cos θ is most negative at θ = 180°. This is gradient descent.", "That's the fastest increase.", "Perpendicular gives zero rate of change.", "Only by coincidence."],
        },
        {
          prompt: md`Fluid is pushed by a pressure field $p(x, y)$. The pressure force per unit volume points:`,
          options: ["Along −∇p, from high to low pressure", "Along +∇p, toward high pressure", "Along the isobars", "Straight down, always"],
          fb: ["Right: the net pressure force on a small parcel is −∇p per unit volume.", "Pressure pushes away from high pressure.", "Along isobars the pressure doesn't change, so there's no push.", "That's gravity, a separate force."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "sign", "conceptual", "conceptual"] },
        hints: [md`$D_{\mathbf u}f = \nabla f\cdot\mathbf u = |\nabla f|\cos\theta$.`],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "grad-pressure",
    conceptId: "gradient",
    kind: "transfer",
    difficulty: 3,
    context: "acceleration from a pressure gradient",
    alsoExercises: ["fluid-density-pressure", "newtons-laws"],
    generate(rng) {
      const a = rng.pick([30, 60, 120, 240]);
      const b = rng.pick([40, 80, 90, 160]);
      const rho = rng.pick([1.2, 1000]);
      const acc = Math.hypot(a, b) / rho;
      return {
        prompt: md`In a horizontal flow, the pressure field is $p(x, y) = p_0 - ${a}x + ${b}y$ Pa ($x, y$ in metres). Ignoring viscosity, what acceleration does the pressure force give a parcel of ${rho === 1000 ? "water" : "air"} ($\rho = ${rho}$ kg/m³)?`,
        answerLabel: "|a| =",
        answer: { type: "numeric", value: acc, unit: "m/s^2", relTol: 0.005 },
        hints: [md`Force per unit volume $= -\nabla p$; Newton's law per unit volume: $\rho\,\mathbf a = -\nabla p$.`, md`$\nabla p = (-${a}, ${b})$ Pa/m.`],
        solution: [md`$|\nabla p| = \sqrt{${a}^2 + ${b}^2} = ${fmt(Math.hypot(a, b), 4)}$ Pa/m.`, md`$|\mathbf a| = |\nabla p|/\rho = ${fmt(acc, 4)}$ m/s², directed along $-\nabla p = (${a}, -${b})$.`],
        misconceptions: [
          { value: (a + b) / rho, errorType: "algebraic" as const, message: "Combine components with Pythagoras: |∇p| = √(a² + b²)." },
          { value: Math.hypot(a, b), errorType: "conceptual" as const, message: "That's the force per unit volume: divide by density to get acceleration." },
        ].filter((m) => Math.abs(m.value - acc) > 1e-9),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "gradient",
  minutes: 30,
  objective: "Compute the gradient, use it to find directional derivatives and the direction of steepest change, and interpret it in physical fields.",
  stages: [
    {
      kind: "motivation",
      title: "Which way is uphill?",
      body: md`Stand on a hillside. In one direction the ground rises steeply; turn 90° and you're walking along the slope, level; turn around and you're going downhill. A single number like a [[partial-derivative|partial derivative]] only tells you the slope in one chosen direction.

The **gradient** packages all directions into one vector: it points straight uphill, and its length is the steepness. It's how weather maps predict wind (air is pushed down the pressure gradient), how heat flows (down the temperature gradient), and how machine learning trains models (step down the gradient of the error).`,
    },
    {
      kind: "intuition",
      title: "One vector, every direction",
      body: md`Collect the two partial derivatives into a vector:
$$\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right).$$
To get the slope in any direction $\mathbf u$ (a unit vector), project the gradient onto it with a [[dot-product|dot product]]:
$$D_{\mathbf u}f = \nabla f\cdot\mathbf u = |\nabla f|\cos\theta.$$
This is largest when $\theta = 0$: the gradient's own direction is steepest uphill, with slope $|\nabla f|$. At $\theta = 90°$ the slope is zero, so moving perpendicular to the gradient keeps you on a contour. That's why the gradient is always perpendicular to contour lines.`,
      question: {
        type: "choice",
        prompt: md`If $|\nabla f| = 5$ at a point, the slope in a direction 60° away from $\nabla f$ is:`,
        options: ["2.5", "5", "4.33", "0"],
        explanation: "|∇f| cos 60° = 5 × 0.5 = 2.5.",
      },
    },
    {
      kind: "formal",
      title: "Definitions and properties",
      body: md`For $f(x, y, z)$:
$$\nabla f = \frac{\partial f}{\partial x}\mathbf i + \frac{\partial f}{\partial y}\mathbf j + \frac{\partial f}{\partial z}\mathbf k.$$

- **Directional derivative**: $D_{\mathbf u}f = \nabla f\cdot\mathbf u$, for unit $\mathbf u$.
- **Steepest ascent** is along $\nabla f$, at rate $|\nabla f|$; steepest descent along $-\nabla f$.
- $\nabla f$ is **perpendicular to level curves** (level surfaces in 3D).
- $\nabla f = \mathbf 0$ at **critical points**: maxima, minima and saddles.
- **Linear approximation**: $f(\mathbf x + \Delta\mathbf x) \approx f(\mathbf x) + \nabla f\cdot\Delta\mathbf x$.

**Physics**: pressure force per unit volume $= -\nabla p$; Fourier's law of heat conduction $\mathbf q = -k\nabla T$; gravitational field $\mathbf g = -\nabla\Phi$.`,
    },
    {
      kind: "visualize",
      title: "Turning the direction",
      simId: "gradient",
      params: { fn: 2, x: 0.8, y: 0.6, theta: 0, field: 0, path: 0 },
      intro: md`Left: the contour map of a hill, with $\nabla f$ (white) and a direction $\mathbf u$ (green) at the point. Right: the slope $\nabla f\cdot\mathbf u$ as $\mathbf u$ turns through 360°.`,
      prediction: {
        type: "choice",
        prompt: "As u turns all the way around, the slope along u will trace out:",
        options: ["A cosine wave peaking when u lines up with ∇f", "A straight line", "A constant", "A wave peaking when u is perpendicular to ∇f"],
        explanation: "∇f·u = |∇f| cos θ: maximum |∇f| at θ = 0, zero at ±90°, minimum −|∇f| pointing straight downhill.",
      },
      explore: md`Turn $\theta$ until the green dot sits on the peak and check that $\mathbf u$ lines up with $\nabla f$. Show the gradient field: every arrow crosses the contours at right angles. Show steepest paths: the amber path climbs to the summit, the blue one runs downhill. On the Saddle, put the point at the origin: the gradient vanishes there.`,
    },
    {
      kind: "worked",
      title: "Worked example: heat flow",
      problem: md`The temperature in a plate is $T(x, y) = 100 - 2x^2 - y^2$ °C ($x, y$ in cm). At $(1, 2)$, in which direction does heat flow, and what is the temperature's rate of change toward $(4, 6)$?`,
      steps: [
        { label: "Gradient", body: md`$\nabla T = (-4x, -2y) = (-4, -4)$ °C/cm at $(1, 2)$.` },
        { label: "Heat flow", body: md`Heat flows down the gradient, along $-\nabla T = (4, 4)$: diagonally away from the hot centre.` },
        { label: "Directional rate", body: md`Toward $(4, 6)$: $\mathbf d = (3, 4)$, $\mathbf u = (0.6, 0.8)$. $D_{\mathbf u}T = (-4)(0.6) + (-4)(0.8) = -5.6$ °C/cm: it gets cooler that way.` },
      ],
      takeaway: "Compute the gradient once; then any directional rate is a single dot product with a unit vector.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "grad-directional" },
    { kind: "independent", title: "On your own", templateIds: ["grad-compute", "grad-concept", "grad-magnitude"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is the gradient, how does it give directional derivatives, and why is it perpendicular to contours?",
      keyIdeas: ["∇f = vector of partial derivatives", "D_u f = ∇f · u with u a unit vector", "Points in the direction of steepest ascent; |∇f| is that slope", "Perpendicular to contours because f doesn't change along them", "Physical: force −∇p, heat flux −k∇T"],
      modelAnswer: md`The gradient $\nabla f$ is the vector of partial derivatives. The rate of change in any unit direction $\mathbf u$ is the dot product $\nabla f\cdot\mathbf u = |\nabla f|\cos\theta$, which is largest along $\nabla f$ itself: the gradient points uphill and its length is the steepest slope. Along a contour $f$ doesn't change, so the gradient's component along the contour is zero, which makes it perpendicular. In physics, fluids are pushed along $-\nabla p$ and heat flows along $-\nabla T$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The pressure term $-\nabla p$ is one of the forces in the [[euler-equations|Euler equations]] and [[navier-stokes]] equations.
- [[divergence]] and [[curl]] use the same $\nabla$ operator on vector fields; the [[laplacian|laplacian]] is the divergence of the gradient.
- Pressure–velocity coupling in CFD, the [[pressure-velocity-coupling|projection method]], adjusts velocities with $-\nabla p$ until the flow is divergence-free.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["grad-magnitude", "grad-directional", "grad-pressure"], count: 3, pass: 2 / 3 },
  ],
};
