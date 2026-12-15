import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "vf-speed",
    conceptId: "velocity-field",
    kind: "standard",
    difficulty: 1,
    context: "speed from a velocity field",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([2, 1, 4]);
      const x = rng.pick([1, 2, 3]);
      const y = rng.pick([1, 2, -1]);
      const u = a * x;
      const v = -b * y + 1;
      const ans = Math.hypot(u, v);
      return {
        prompt: md`A 2D flow has $\mathbf u = (${a}x,\; 1 - ${b}y)$ m/s with $x, y$ in metres. What is the flow speed at $(${x}, ${y})$?`,
        answerLabel: "|u| =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.002 },
        hints: ["Evaluate each component at the point, then take the magnitude."],
        solution: [md`$u = ${u}$, $v = ${v}$, so $|\mathbf u| = \sqrt{${u}^2 + (${v})^2} = ${fmt(ans, 4)}$ m/s.`],
        misconceptions: [
          { value: Math.abs(u + v), errorType: "conceptual" as const, message: "Speed is the magnitude √(u² + v²), not the sum of components." },
          { value: Math.abs(u) + Math.abs(v), errorType: "conceptual" as const, message: "Combine perpendicular components with Pythagoras." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "vf-streamline",
    conceptId: "velocity-field",
    kind: "standard",
    difficulty: 2,
    context: "streamline slope",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([1, 2, 4]);
      const x = rng.pick([1, 2, 3]);
      const y = rng.pick([1, 2, 3]);
      const u = a * x;
      const v = -b * y;
      const ans = v / u;
      return {
        prompt: md`For the flow $\mathbf u = (${a}x,\; -${b}y)$, what is the slope $dy/dx$ of the streamline passing through $(${x}, ${y})$?`,
        answerLabel: "dy/dx =",
        answer: { type: "numeric", value: ans, relTol: 0.002, absTol: 1e-9 },
        hints: ["A streamline is everywhere tangent to the velocity.", md`$\dfrac{dy}{dx} = \dfrac{v}{u}$.`],
        solution: [md`$\dfrac{dy}{dx} = \dfrac{-${b}(${y})}{${a}(${x})} = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: u / v, errorType: "algebraic" as const, message: "Slope is rise over run: v/u, not u/v." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "vf-stagnation",
    conceptId: "velocity-field",
    kind: "standard",
    difficulty: 2,
    context: "finding a stagnation point",
    generate(rng) {
      const U = rng.pick([2, 3, 5]);
      const a = rng.pick([0.5, 1, 2]);
      const ans = -U / a;
      return {
        prompt: md`A uniform stream meets an obstacle, giving (along the axis $y = 0$) the velocity $u(x) = ${U} + ${a}x$ m/s, $v = 0$. Where is the stagnation point?`,
        answerLabel: "x =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.002 },
        hints: ["A stagnation point is where the velocity is zero."],
        solution: [md`$${U} + ${a}x = 0\Rightarrow x = -${U}/${a} = ${fmt(ans, 4)}$ m.`, "At a stagnation point the pressure reaches its maximum along a streamline (Bernoulli)."],
        misconceptions: [{ value: U / a, errorType: "sign", message: "Solve U + ax = 0: x = −U/a." }],
      };
    },
  },
  {
    id: "vf-concept",
    conceptId: "velocity-field",
    kind: "conceptual",
    difficulty: 2,
    context: "streamlines, pathlines and steady flow",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In a STEADY flow, streamlines, pathlines and streaklines:",
          options: ["Coincide", "Are always perpendicular", "Are unrelated", "Coincide only at stagnation points"],
          fb: ["Right: if the field never changes, a particle follows the streamline it starts on, and dye released at a point traces the same curve.", "Streamlines and pathlines are both tangent to the velocity.", "In steady flow they are identical.", "They coincide everywhere."],
        },
        {
          prompt: "The Eulerian description of a flow:",
          options: ["Gives the velocity at each fixed point in space as a function of time", "Follows individual particles as they move", "Only applies to steady flow", "Ignores pressure"],
          fb: ["Right: u(x, y, z, t) is a field. Following particles is the Lagrangian view.", "That's the Lagrangian description.", "Eulerian fields can depend on time.", "Pressure is also an Eulerian field p(x, t)."],
        },
        {
          prompt: "Two streamlines in a 2D incompressible flow get closer together downstream. The speed between them:",
          options: ["Increases", "Decreases", "Stays the same", "Must be zero"],
          fb: ["Right: the same volume flow passes between them, through a narrower gap.", "Narrower gap, same flow rate: faster.", "The flow rate is fixed, the width shrinks, so speed changes.", "Nothing forces the flow to stop."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what is tangent to what, and whether the field changes in time."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "vf-pipe",
    conceptId: "velocity-field",
    kind: "transfer",
    difficulty: 2,
    context: "velocity profile in a pipe",
    alsoExercises: ["viscosity"],
    generate(rng) {
      const Umax = rng.pick([0.4, 1.2, 2]);
      const frac = rng.pick([0.5, 0.25, 0.75]);
      const ans = Umax * (1 - frac * frac);
      return {
        prompt: md`Slow (laminar) flow in a round pipe has the velocity field $u(r) = U_{\max}\big(1 - r^2/R^2\big)$ along the axis, with $U_{\max} = ${Umax}$ m/s. What is the velocity at $r = ${frac}R$?`,
        answerLabel: "u =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.002 },
        hints: [md`Substitute $r/R = ${frac}$.`],
        solution: [md`$u = ${Umax}(1 - ${frac}^2) = ${Umax}\times${fmt(1 - frac * frac, 4)} = ${fmt(ans, 4)}$ m/s.`, "The no-slip wall forces u = 0 at r = R; viscosity smooths the profile into a parabola."],
        misconceptions: [{ value: Umax * (1 - frac), errorType: "algebraic", message: "Square the radius ratio: 1 − (r/R)²." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "velocity-field",
  minutes: 25,
  objective: "Describe a flow as a velocity field, compute speed and streamline direction, locate stagnation points, and distinguish streamlines from pathlines.",
  stages: [
    {
      kind: "motivation",
      title: "A flow is a field",
      body: md`You can't describe a river by tracking a single drop. Instead, fluid mechanics describes a flow by its **velocity field**: an arrow attached to every point in space, possibly changing in time.

Wind maps, CFD output, the flow over a wing, blood in an artery: every one of them is a field $\mathbf u(x, y, z, t)$. Learning to read one, and to see the structure in it, is the first step of fluid kinematics.`,
    },
    {
      kind: "intuition",
      title: "Stand still, or ride along",
      body: md`There are two ways to watch a flow.

The **Eulerian** view is like standing on a bridge with a speed gun: you measure the velocity at fixed points. The result is a field $\mathbf u(\mathbf x, t)$.

The **Lagrangian** view is like dropping a cork in the river and following it. The result is a path $\mathbf x_p(t)$.

They connect through $d\mathbf x_p/dt = \mathbf u(\mathbf x_p, t)$: a particle always moves with the local field velocity. Curves drawn tangent to the field at one instant are **streamlines**; the curve a particle actually traces is its **pathline**. If the field doesn't change in time, they are the same.`,
      question: {
        type: "choice",
        prompt: "Can two streamlines cross (away from a point where u = 0)?",
        options: ["No: the velocity at a point has only one direction", "Yes, often", "Only in 3D", "Only in unsteady flow"],
        explanation: "Crossing would mean two different velocity directions at the same point. Only at stagnation points, where u = 0 and direction is undefined, can streamlines meet.",
      },
    },
    {
      kind: "formal",
      title: "Definitions",
      body: md`**Velocity field:** $\mathbf u(\mathbf x, t) = (u, v, w)$. Speed $|\mathbf u| = \sqrt{u^2 + v^2 + w^2}$. The flow is **steady** if $\partial\mathbf u/\partial t = 0$.

**Streamlines** solve $\dfrac{dx}{u} = \dfrac{dy}{v} = \dfrac{dz}{w}$ at a fixed time; in 2D, $\dfrac{dy}{dx} = \dfrac vu$.

**Pathlines** solve $\dfrac{d\mathbf x_p}{dt} = \mathbf u(\mathbf x_p, t)$.

**Streaklines** connect all particles that passed through one fixed point (dye injection).

**Stagnation points:** $\mathbf u = 0$.

| Example | Field | Streamlines |
|---|---|---|
| Uniform | $(U, 0)$ | horizontal lines |
| Stagnation | $(ax, -ay)$ | hyperbolas $xy = $ const |
| Solid rotation | $\Omega(-y, x)$ | circles |
| Source | $\dfrac{m}{2\pi r}\hat{\mathbf r}$ | radial lines |`,
    },
    {
      kind: "visualize",
      title: "Watch particles ride a field",
      simId: "vector-field",
      params: { field: 6, overlay: 0, bx: 0.6, by: 0.4, bs: 0.6, particles: 1 },
      intro: md`Stagnation-point flow $\mathbf u = 0.6(x, -y)$, the flow you'd find where a jet hits a wall. Arrows show the field; tracer particles show pathlines.`,
      prediction: {
        type: "choice",
        prompt: "A particle starts just above the x-axis, close to x = 0. What does it do?",
        options: ["Drifts down toward the axis slowly, then speeds off along it", "Stays where it is", "Moves straight up", "Circles the origin"],
        explanation: "Near the origin the speed is tiny, so it lingers; v = −0.6y pulls it toward the axis while u = 0.6x grows exponentially as it moves out.",
      },
      explore: md`Switch to Solid rotation and then the Free vortex: both have circular streamlines, but compare how the speed varies with radius. Then try the Swirling drain, where streamlines spiral.`,
    },
    {
      kind: "worked",
      title: "Worked example: streamlines of a stagnation flow",
      problem: md`Find the streamlines of $\mathbf u = (ax, -ay)$ and the one through $(1, 2)$.`,
      steps: [
        { label: "Equation", body: md`$\dfrac{dy}{dx} = \dfrac{-ay}{ax} = -\dfrac yx$.` },
        { label: "Separate", body: md`$\dfrac{dy}{y} = -\dfrac{dx}{x}\Rightarrow\ln|y| = -\ln|x| + C\Rightarrow xy = c$.` },
        { label: "Through (1, 2)", body: md`$c = 2$: the hyperbola $xy = 2$.` },
        { label: "Check speed", body: md`At $(1, 2)$: $|\mathbf u| = a\sqrt{1 + 4} = a\sqrt5$. Along the hyperbola, speed grows as the particle moves away from the corner.` },
      ],
      takeaway: "Streamlines come from dy/dx = v/u; solving that ODE gives the flow's shape.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "vf-streamline" },
    { kind: "independent", title: "On your own", templateIds: ["vf-speed", "vf-stagnation", "vf-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is a velocity field, and how do streamlines, pathlines and stagnation points relate to it?",
      keyIdeas: ["u(x, t) assigns a velocity to every point (Eulerian)", "Lagrangian follows particles: dx_p/dt = u", "Streamlines tangent to u at an instant: dy/dx = v/u", "Steady flow: streamlines = pathlines = streaklines", "Stagnation point: u = 0"],
      modelAnswer: md`A velocity field $\mathbf u(\mathbf x, t)$ gives the fluid velocity at every point and time: the Eulerian description. Particles move along it ($d\mathbf x_p/dt = \mathbf u$), tracing pathlines. Streamlines are curves tangent to the field at one instant, found from $dy/dx = v/u$; they can't cross except where $\mathbf u = 0$, a stagnation point. In steady flow, streamlines, pathlines and streaklines are the same curves.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[material-derivative|material derivative]] uses the velocity field to compute a particle's acceleration.
- [[divergence|Divergence]] and [[curl|curl]] of the field measure expansion and rotation.
- [[poiseuille-flow|Pipe flow]] gives the parabolic profile in the transfer problem.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["vf-speed", "vf-streamline", "vf-pipe"], count: 3, pass: 2 / 3 },
  ],
};
