import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "dot-compute",
    conceptId: "dot-product",
    kind: "standard",
    difficulty: 1,
    context: "dot product from components",
    generate(rng) {
      const a = [rng.pick([1, 2, 3, -2]), rng.pick([-1, 4, 2, 5]), rng.pick([3, -2, 1, 2])];
      const b = [rng.pick([2, -3, 4, 1]), rng.pick([1, 2, -1, 3]), rng.pick([-2, 5, 2, 4])];
      const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const noZ = a[0] * b[0] + a[1] * b[1];
      return {
        prompt: md`Compute $\mathbf a\cdot\mathbf b$ for $\mathbf a = (${a.join(",\\ ")})$ and $\mathbf b = (${b.join(",\\ ")})$.`,
        answerLabel: md`\mathbf a\cdot\mathbf b =`,
        answer: { type: "numeric", value: d, absTol: 1e-9 },
        hints: ["Multiply matching components, then add the three products. The answer is a single number."],
        solution: [md`$(${a[0]})(${b[0]}) + (${a[1]})(${b[1]}) + (${a[2]})(${b[2]}) = ${a[0] * b[0]} + ${a[1] * b[1]} + ${a[2] * b[2]} = ${d}$.`],
        misconceptions: noZ !== d ? [{ value: noZ, errorType: "arithmetic", message: "Include all three components, including z." }] : [],
      };
    },
  },
  {
    id: "dot-angle",
    conceptId: "dot-product",
    kind: "standard",
    difficulty: 2,
    context: "angle between two vectors",
    generate(rng) {
      const a = [rng.pick([1, 2, 3]), rng.pick([0, 1, 2]), rng.pick([2, -1, 1])];
      const b = [rng.pick([2, -1, 0]), rng.pick([3, 1, 2]), rng.pick([1, 2, -2])];
      const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const la = Math.hypot(...a);
      const lb = Math.hypot(...b);
      const ang = (Math.acos(d / (la * lb)) * 180) / Math.PI;
      return {
        prompt: md`Find the angle between $\mathbf a = (${a.join(",\\ ")})$ and $\mathbf b = (${b.join(",\\ ")})$, in degrees.`,
        answerLabel: md`\theta =`,
        answer: { type: "numeric", value: ang, unit: "deg", relTol: 0.005, absTol: 0.1 },
        hints: [md`$\cos\theta = \dfrac{\mathbf a\cdot\mathbf b}{|\mathbf a|\,|\mathbf b|}$.`, md`$\mathbf a\cdot\mathbf b = ${d}$, $|\mathbf a| = ${fmt(la, 4)}$, $|\mathbf b| = ${fmt(lb, 4)}$.`],
        solution: [md`$\cos\theta = ${d}/(${fmt(la, 4)}\times${fmt(lb, 4)}) = ${fmt(d / (la * lb), 4)}$.`, md`$\theta = ${fmt(ang, 4)}^\circ$.`],
        misconceptions: Math.abs(ang - 90) > 1 ? [{ value: (Math.acos(Math.max(-1, Math.min(1, d / (la * la)))) * 180) / Math.PI, errorType: "arithmetic" as const, message: "Divide by |a||b|, the product of BOTH lengths." }].filter((m) => Number.isFinite(m.value) && Math.abs(m.value - ang) > 0.5) : [],
      };
    },
  },
  {
    id: "dot-perpendicular",
    conceptId: "dot-product",
    kind: "standard",
    difficulty: 2,
    context: "making two vectors perpendicular",
    generate(rng) {
      const a = [rng.pick([2, 3, 4, -2]), rng.pick([1, -1, 5, 3])];
      const b0 = rng.pick([1, 2, -3, 5]);
      // a·(b0, k) = 0  ⇒  k = −a0 b0 / a1
      const k = (-a[0] * b0) / a[1];
      return {
        prompt: md`For what value of $k$ is $(${a[0]},\ ${a[1]})$ perpendicular to $(${b0},\ k)$?`,
        answerLabel: "k =",
        answer: { type: "numeric", value: k, absTol: 1e-6, relTol: 0.001 },
        hints: ["Perpendicular vectors have dot product zero.", md`$${a[0]}\cdot${b0} + ${a[1]}k = 0$.`],
        solution: [md`$${a[0] * b0} + ${a[1]}k = 0 \Rightarrow k = ${fmt(k, 4)}$.`],
        misconceptions: [{ value: (a[0] * b0) / a[1], errorType: "sign", message: "Move the constant to the other side: its sign flips." }],
      };
    },
  },
  {
    id: "dot-concept",
    conceptId: "dot-product",
    kind: "conceptual",
    difficulty: 2,
    context: "meaning of the sign",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`If $\mathbf a\cdot\mathbf b < 0$, the angle between $\mathbf a$ and $\mathbf b$ is:`,
          options: ["Between 90° and 180°", "Less than 90°", "Exactly 90°", "It depends on their lengths"],
          fb: ["Right: cos θ < 0 means θ is obtuse; the vectors point more against each other than with.", "An acute angle gives a POSITIVE dot product.", "Perpendicular vectors give zero.", "Lengths are positive, so the sign comes from cos θ alone."],
        },
        {
          prompt: "A box slides along the floor while you push straight down on it. The work done by your push is:",
          options: ["Zero", "Positive", "Negative", "Equal to your force times the distance"],
          fb: ["Right: force and displacement are perpendicular, so F · d = 0.", "Only the force component along the motion does work.", "Negative work needs a component opposing the motion.", "That ignores the angle: W = F d cos 90° = 0."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`$\mathbf a\cdot\mathbf b = |\mathbf a||\mathbf b|\cos\theta$.`],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "dot-work",
    conceptId: "dot-product",
    kind: "transfer",
    difficulty: 3,
    context: "work done by an angled force",
    alsoExercises: ["work-energy"],
    generate(rng) {
      const F = rng.pick([50, 80, 120, 200]);
      const d = rng.pick([5, 10, 12, 20]);
      const deg = rng.pick([20, 30, 40, 55, 60]);
      const W = F * d * Math.cos((deg * Math.PI) / 180);
      return {
        prompt: md`A rope pulls a sled $${d}$ m across flat snow with a tension of $${F}$ N at $${deg}^\circ$ above the horizontal. How much work does the rope do?`,
        answerLabel: "W =",
        answer: { type: "numeric", value: W, unit: "J", relTol: 0.01 },
        hints: [md`Work is $W = \mathbf F\cdot\mathbf d = |\mathbf F||\mathbf d|\cos\theta$.`],
        solution: [md`$W = ${F}\times${d}\times\cos${deg}^\circ = ${F * d}\times${fmt(Math.cos((deg * Math.PI) / 180), 4)} = ${fmt(W, 4)}$ J.`, "Only the horizontal part of the pull moves the sled forward; the vertical part does no work."],
        misconceptions: [
          { value: F * d, errorType: "conceptual", message: "Only the component of the force along the motion does work: multiply by cos θ." },
          { value: F * d * Math.sin((deg * Math.PI) / 180), errorType: "conceptual", message: "sin θ gives the vertical component, which does no work here." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "dot-product",
  minutes: 18,
  objective: "Compute dot products and use them for angles, projections, perpendicularity and work.",
  stages: [
    {
      kind: "motivation",
      title: "How much is pointing my way?",
      body: md`You push a lawnmower along its handle, angled down into the ground. Only part of your push drives it forward; the rest presses it into the grass. How much?

A wind blows across a runway at an angle: how much of it is a headwind? Water flows past a tilted surface: how much flows *through* it?

All of these ask how much of one vector points along another. The **dot product** answers with a single number.`,
    },
    {
      kind: "intuition",
      title: "Shadow length times length",
      body: md`Shine a light perpendicular to $\mathbf a$ and look at the shadow $\mathbf b$ casts on $\mathbf a$'s line. That shadow, the **projection**, has length $|\mathbf b|\cos\theta$. The dot product multiplies it by $|\mathbf a|$:
$$\mathbf a\cdot\mathbf b = |\mathbf a|\,|\mathbf b|\cos\theta.$$

- Pointing the same way: largest, $|\mathbf a||\mathbf b|$.
- Perpendicular: zero, since there's no shadow.
- Opposed: negative.

The surprise is that this geometric number is trivial to compute from components: multiply matching components and add.`,
      question: {
        type: "choice",
        prompt: md`$(1, 0)\cdot(0, 1)$ equals:`,
        options: ["0", "1", "(0, 0)", "√2"],
        explanation: "1·0 + 0·1 = 0: the x- and y-axes are perpendicular. The result is a scalar, not a vector.",
      },
    },
    {
      kind: "formal",
      title: "Two formulas, one quantity",
      body: md`$$\mathbf a\cdot\mathbf b = a_xb_x + a_yb_y + a_zb_z = |\mathbf a|\,|\mathbf b|\cos\theta.$$

Consequences:
- **Angle:** $\cos\theta = \dfrac{\mathbf a\cdot\mathbf b}{|\mathbf a||\mathbf b|}$.
- **Perpendicular** (orthogonal) $\iff \mathbf a\cdot\mathbf b = 0$.
- **Length:** $\mathbf a\cdot\mathbf a = |\mathbf a|^2$.
- **Projection** of $\mathbf b$ onto the direction $\mathbf{\hat a}$: the scalar $\mathbf b\cdot\mathbf{\hat a}$; the vector $(\mathbf b\cdot\mathbf{\hat a})\,\mathbf{\hat a}$.
- **Work:** $W = \mathbf F\cdot\mathbf d$. **Power:** $P = \mathbf F\cdot\mathbf v$.
- **Flux** through a small surface with unit normal $\mathbf n$: $\mathbf u\cdot\mathbf n\,A$, the volume flow rate through it.

Algebra: commutative ($\mathbf a\cdot\mathbf b = \mathbf b\cdot\mathbf a$) and distributive ($\mathbf a\cdot(\mathbf b + \mathbf c) = \mathbf a\cdot\mathbf b + \mathbf a\cdot\mathbf c$).`,
    },
    {
      kind: "visualize",
      title: "Projection",
      simId: "vectors",
      params: { mode: 1, ax: 4, ay: 0, bx: 2, by: 3 },
      intro: md`The thick amber segment is the projection of $\mathbf b$ onto $\mathbf a$'s line. The readouts compute $\mathbf a\cdot\mathbf b$ both ways: from components and from $|\mathbf a||\mathbf b|\cos\theta$.`,
      prediction: {
        type: "choice",
        prompt: md`Drag $\mathbf b$'s tip straight up (increase its y-component) while $\mathbf a$ stays along the x-axis. The dot product:`,
        options: ["Stays the same", "Grows", "Shrinks", "Becomes negative"],
        explanation: "a = (4, 0) only sees b's x-component: a·b = 4·bₓ. Moving b vertically changes its length and angle, but not its shadow on a.",
      },
      explore: md`Find a position where $\mathbf a\cdot\mathbf b = 0$ that isn't along an axis. Then rotate $\mathbf b$ past $90^\circ$ and watch the projection flip to the other side as the dot product turns negative.`,
    },
    {
      kind: "worked",
      title: "Worked example: flow through a tilted vent",
      problem: md`Air moves with velocity $\mathbf u = (3, 0, 1)$ m/s. A 0.5 m² vent has unit normal $\mathbf n = (0.6, 0, 0.8)$. What volume of air passes through it per second?`,
      steps: [
        { label: "Normal component", body: md`$\mathbf u\cdot\mathbf n = 3(0.6) + 0 + 1(0.8) = 2.6$ m/s.` },
        { label: "Flow rate", body: md`$Q = (\mathbf u\cdot\mathbf n)A = 2.6\times0.5 = 1.3$ m³/s.` },
        { label: "Interpretation", body: "Only the velocity component perpendicular to the vent carries air through it; flow sliding along the surface passes none." },
      ],
      takeaway: "This flux formula, u·n dA, is the building block of every control-volume calculation and of the divergence theorem.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "dot-compute" },
    { kind: "independent", title: "On your own", templateIds: ["dot-perpendicular", "dot-concept", "dot-angle"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Give both formulas for the dot product and three things it's used for.",
      keyIdeas: ["a·b = aₓbₓ + a_yb_y + a_zb_z", "a·b = |a||b| cos θ", "Zero means perpendicular", "Projection of one vector on another", "Work W = F·d and flux u·n"],
      modelAnswer: md`The dot product multiplies matching components and adds them: $a_xb_x + a_yb_y + a_zb_z$. Geometrically it equals $|\mathbf a||\mathbf b|\cos\theta$, so it measures how much the vectors point the same way: positive when aligned, zero when perpendicular, negative when opposed. It gives the angle between vectors, the projection of one onto another, the work $\mathbf F\cdot\mathbf d$ done by a force, and the flux $\mathbf u\cdot\mathbf n\,A$ through a surface.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[work-energy|Work]] is $\mathbf F\cdot d\mathbf s$ summed along a path.
- The rate of change of a field in a direction is the dot product of its [[gradient]] with that direction.
- Mass flux $\rho\,\mathbf u\cdot\mathbf n$ across a surface is the core of the [[continuity-equation|continuity equation]] and the [[divergence-theorem|divergence theorem]].
- In the [[material-derivative|material derivative]], $(\mathbf u\cdot\nabla)$ measures how fast a property changes as fluid carries you along.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["dot-angle", "dot-perpendicular", "dot-work"], count: 3, pass: 2 / 3 },
  ],
};
