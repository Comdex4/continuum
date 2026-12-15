import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "cross-2d",
    conceptId: "cross-product",
    kind: "standard",
    difficulty: 1,
    context: "z-component of a planar cross product",
    generate(rng) {
      const ax = rng.pick([2, 3, 4, -1, 5]);
      const ay = rng.pick([1, -2, 3, 2]);
      const bx = rng.pick([-1, 2, 1, 3]);
      const by = rng.pick([4, 2, -3, 5]);
      const z = ax * by - ay * bx;
      const mis = [{ value: ax * by + ay * bx, errorType: "sign" as const, message: "It's a DIFFERENCE: aₓb_y − a_ybₓ." }].filter((m) => Math.abs(m.value - z) > 1e-9 && Math.abs(m.value + z) > 1e-9);
      return {
        prompt: md`$\mathbf a = (${ax},\ ${ay},\ 0)$ and $\mathbf b = (${bx},\ ${by},\ 0)$ lie in the xy-plane. Find the z-component of $\mathbf a\times\mathbf b$.`,
        answerLabel: md`(\mathbf a\times\mathbf b)_z =`,
        answer: { type: "numeric", value: z, absTol: 1e-9 },
        hints: [md`$(\mathbf a\times\mathbf b)_z = a_xb_y - a_yb_x$.`],
        solution: [md`$(${ax})(${by}) - (${ay})(${bx}) = ${ax * by} - (${ay * bx}) = ${z}$.`, z > 0 ? "Positive: the cross product points out of the plane (towards you), so b is anticlockwise from a." : z < 0 ? "Negative: it points into the plane, so b is clockwise from a." : "Zero: the vectors are parallel."],
        misconceptions: mis,
      };
    },
  },
  {
    id: "cross-3d",
    conceptId: "cross-product",
    kind: "standard",
    difficulty: 2,
    context: "one component of a 3D cross product",
    generate(rng) {
      const a = [rng.pick([1, 2, 3]), rng.pick([-1, 2, 4]), rng.pick([3, 1, -2])];
      const b = [rng.pick([2, -1, 0]), rng.pick([1, 3, -2]), rng.pick([2, 4, 1])];
      const comp = rng.pick(["x", "y"] as const);
      const val = comp === "x" ? a[1] * b[2] - a[2] * b[1] : a[2] * b[0] - a[0] * b[2];
      const wrong = comp === "x" ? a[2] * b[1] - a[1] * b[2] : a[0] * b[2] - a[2] * b[0];
      return {
        prompt: md`Find the ${comp}-component of $\mathbf a\times\mathbf b$ for $\mathbf a = (${a.join(",\\ ")})$, $\mathbf b = (${b.join(",\\ ")})$.`,
        answerLabel: md`(\mathbf a\times\mathbf b)_${comp} =`,
        answer: { type: "numeric", value: val, absTol: 1e-9 },
        hints: [md`$\mathbf a\times\mathbf b = (a_yb_z - a_zb_y,\ a_zb_x - a_xb_z,\ a_xb_y - a_yb_x)$: each component uses the OTHER two indices, cycling x→y→z.`],
        solution: [comp === "x" ? md`$a_yb_z - a_zb_y = (${a[1]})(${b[2]}) - (${a[2]})(${b[1]}) = ${val}$.` : md`$a_zb_x - a_xb_z = (${a[2]})(${b[0]}) - (${a[0]})(${b[2]}) = ${val}$.`],
        misconceptions: val !== 0 ? [{ value: wrong, errorType: "sign", message: "The order matters: follow the cyclic pattern (y z, z x, x y). Swapping gives the negative." }] : [],
      };
    },
  },
  {
    id: "cross-triangle",
    conceptId: "cross-product",
    kind: "standard",
    difficulty: 2,
    context: "area of a triangle",
    generate(rng) {
      const P = [rng.int(-2, 2), rng.int(-2, 2)];
      const u = [rng.pick([3, 4, 5]), rng.pick([0, 1, -1])];
      const v = [rng.pick([1, -1, 2]), rng.pick([3, 4, 2])];
      const Q = [P[0] + u[0], P[1] + u[1]];
      const R = [P[0] + v[0], P[1] + v[1]];
      const area = Math.abs(u[0] * v[1] - u[1] * v[0]) / 2;
      return {
        prompt: md`Find the area of the triangle with vertices $P(${P.join(",\\ ")})$, $Q(${Q.join(",\\ ")})$ and $R(${R.join(",\\ ")})$.`,
        answerLabel: "Area =",
        answer: { type: "numeric", value: area, relTol: 0.001 },
        hints: [md`Edges from $P$: $\vec{PQ} = (${u.join(",\\ ")})$, $\vec{PR} = (${v.join(",\\ ")})$.`, md`The parallelogram they span has area $|\vec{PQ}\times\vec{PR}|$; the triangle is half of it.`],
        solution: [md`$(\vec{PQ}\times\vec{PR})_z = (${u[0]})(${v[1]}) - (${u[1]})(${v[0]}) = ${u[0] * v[1] - u[1] * v[0]}$.`, md`Area $= \tfrac12|${u[0] * v[1] - u[1] * v[0]}| = ${fmt(area, 4)}$.`],
        misconceptions: [{ value: 2 * area, errorType: "conceptual", message: "|a × b| is the PARALLELOGRAM's area; a triangle is half." }],
      };
    },
  },
  {
    id: "cross-concept",
    conceptId: "cross-product",
    kind: "conceptual",
    difficulty: 2,
    context: "properties of the cross product",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`$\mathbf b\times\mathbf a$ equals:`,
          options: [md`$-(\mathbf a\times\mathbf b)$`, md`$\mathbf a\times\mathbf b$`, md`$\mathbf a\cdot\mathbf b$`, md`$\mathbf 0$`],
          fb: ["Right: reversing the order reverses the direction (right-hand rule).", "The cross product is anticommutative, unlike the dot product.", "The dot product is a scalar; the cross product a vector.", "Only if a and b are parallel."],
        },
        {
          prompt: md`If $\mathbf a\times\mathbf b = \mathbf 0$ (and neither is zero), then:`,
          options: ["a and b are parallel or opposite", "a and b are perpendicular", "a and b have equal length", "a · b = 0 too"],
          fb: ["Right: |a × b| = |a||b| sin θ is zero only when θ = 0° or 180°.", "Perpendicular vectors give the LARGEST cross product.", "Lengths can be anything.", "Parallel vectors have the largest |a · b|."],
        },
        {
          prompt: md`$\mathbf{\hat i}\times\mathbf{\hat j}$ equals:`,
          options: [md`$\mathbf{\hat k}$`, md`$-\mathbf{\hat k}$`, "0", "1"],
          fb: ["Right: x × y = z in a right-handed system.", "That's ĵ × î.", "They're perpendicular, so the product has full size.", "The cross product is a vector."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`$|\mathbf a\times\mathbf b| = |\mathbf a||\mathbf b|\sin\theta$, direction by the right-hand rule.`],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cross-torque",
    conceptId: "cross-product",
    kind: "transfer",
    difficulty: 3,
    context: "torque from a wrench",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const r = rng.pick([0.2, 0.25, 0.3, 0.4]);
      const F = rng.pick([40, 60, 80, 120]);
      const deg = rng.pick([30, 45, 60, 70, 90]);
      const tau = r * F * Math.sin((deg * Math.PI) / 180);
      return {
        prompt: md`You pull on a wrench $${r}$ m from the bolt with a $${F}$ N force at $${deg}^\circ$ to the handle. What is the magnitude of the torque $\boldsymbol\tau = \mathbf r\times\mathbf F$ on the bolt?`,
        answerLabel: md`|\tau| =`,
        answer: { type: "numeric", value: tau, unit: "N*m", relTol: 0.01 },
        hints: [md`$|\mathbf r\times\mathbf F| = rF\sin\theta$, with $\theta$ the angle between the handle and the force.`],
        solution: [md`$\tau = ${r}\times${F}\times\sin${deg}^\circ = ${fmt(tau, 4)}$ N·m.`, "Pulling at 90° to the handle gives the most torque; pulling along it gives none."],
        misconceptions: deg === 90 ? [] : [{ value: r * F * Math.cos((deg * Math.PI) / 180), errorType: "conceptual", message: "Torque uses the force component PERPENDICULAR to the handle: sin θ, not cos θ." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "cross-product",
  minutes: 18,
  objective: "Compute cross products and use them for perpendicular directions, areas and torques.",
  stages: [
    {
      kind: "motivation",
      title: "Turning, not pushing",
      body: md`Push a door near its hinge and it barely moves; push at the handle and it swings. Push along the door's surface towards the hinge and nothing happens at all. What makes something **turn** depends on the force, where it's applied, and the angle between them.

The **cross product** captures turning. It takes two vectors and produces a third, perpendicular to both, whose size is the area they span. Torque, angular momentum, the lift on a spinning ball, and the vorticity of a flow are all cross products.`,
    },
    {
      kind: "intuition",
      title: "Area and a perpendicular arrow",
      body: md`Two vectors $\mathbf a$ and $\mathbf b$ from the same point span a parallelogram. Its area is $|\mathbf a||\mathbf b|\sin\theta$: biggest when they're perpendicular, zero when they're parallel.

The cross product $\mathbf a\times\mathbf b$ is an arrow **perpendicular** to that parallelogram whose length is its area. Which of the two perpendicular directions? Curl the fingers of your right hand from $\mathbf a$ towards $\mathbf b$: your thumb points along $\mathbf a\times\mathbf b$.

Swap the order and you curl the other way: $\mathbf b\times\mathbf a = -\,\mathbf a\times\mathbf b$.`,
      question: {
        type: "choice",
        prompt: md`For two vectors in the floor plane, $\mathbf a\times\mathbf b$ points:`,
        options: ["Straight up or straight down", "Along the floor, between a and b", "Along a", "Along a + b"],
        explanation: "It's perpendicular to both, so perpendicular to the floor; the right-hand rule picks up or down.",
      },
    },
    {
      kind: "formal",
      title: "Definition",
      body: md`$$\mathbf a\times\mathbf b = \big(a_yb_z - a_zb_y,\ \ a_zb_x - a_xb_z,\ \ a_xb_y - a_yb_x\big),\qquad |\mathbf a\times\mathbf b| = |\mathbf a||\mathbf b|\sin\theta.$$

A memory aid is the determinant
$$\mathbf a\times\mathbf b = \begin{vmatrix}\mathbf{\hat i} & \mathbf{\hat j} & \mathbf{\hat k}\\ a_x & a_y & a_z\\ b_x & b_y & b_z\end{vmatrix}.$$

Properties:
- Perpendicular to both: $(\mathbf a\times\mathbf b)\cdot\mathbf a = 0$.
- Anticommutative: $\mathbf b\times\mathbf a = -\mathbf a\times\mathbf b$; and $\mathbf a\times\mathbf a = \mathbf 0$.
- $\mathbf{\hat i}\times\mathbf{\hat j} = \mathbf{\hat k}$, $\mathbf{\hat j}\times\mathbf{\hat k} = \mathbf{\hat i}$, $\mathbf{\hat k}\times\mathbf{\hat i} = \mathbf{\hat j}$.

For vectors in the xy-plane only the z-component survives: $a_xb_y - a_yb_x$. Its sign says whether $\mathbf b$ is anticlockwise (+) or clockwise (−) from $\mathbf a$.

**Torque** about a point: $\boldsymbol\tau = \mathbf r\times\mathbf F$, with $\mathbf r$ from the pivot to where the force acts.`,
    },
    {
      kind: "visualize",
      title: "Parallelogram area",
      simId: "vectors",
      params: { mode: 2, ax: 3, ay: 0, bx: 1, by: 2 },
      intro: md`The shaded parallelogram is spanned by $\mathbf a$ and $\mathbf b$. The symbol in its centre shows the direction of $\mathbf a\times\mathbf b$: ⊙ out of the screen, ⊗ into it.`,
      prediction: {
        type: "choice",
        prompt: md`Slide $\mathbf b$'s tip horizontally (change only its x-component). The parallelogram's area:`,
        options: ["Stays the same", "Grows", "Shrinks", "Becomes zero"],
        explanation: "With a along the x-axis, the area is base |a| times height b_y. Sliding b sideways shears the parallelogram but keeps its height.",
      },
      explore: md`Swing $\mathbf b$ across $\mathbf a$'s line: the symbol flips from ⊙ to ⊗ as $\mathbf b$ goes from anticlockwise to clockwise of $\mathbf a$. Line them up to make the area vanish.`,
    },
    {
      kind: "worked",
      title: "Worked example: a normal vector",
      problem: md`Find a vector perpendicular to both $\mathbf a = (1, 2, 0)$ and $\mathbf b = (0, 1, 3)$.`,
      steps: [
        { label: "Components", body: md`$x: a_yb_z - a_zb_y = 2\cdot3 - 0\cdot1 = 6$. $y: a_zb_x - a_xb_z = 0 - 1\cdot3 = -3$. $z: a_xb_y - a_yb_x = 1 - 0 = 1$.` },
        { label: "Result", body: md`$\mathbf a\times\mathbf b = (6, -3, 1)$.` },
        { label: "Check", body: md`$(6,-3,1)\cdot(1,2,0) = 6 - 6 = 0$ ✓ and $(6,-3,1)\cdot(0,1,3) = -3 + 3 = 0$ ✓.` },
      ],
      takeaway: "Always check perpendicularity with dot products: it catches sign slips instantly.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cross-2d" },
    { kind: "independent", title: "On your own", templateIds: ["cross-concept", "cross-triangle", "cross-3d"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What does the cross product produce, how is its direction and size determined, and where is it used?",
      keyIdeas: ["A vector perpendicular to both inputs", "Magnitude |a||b| sin θ = parallelogram area", "Right-hand rule for direction", "b × a = −a × b; parallel vectors give zero", "Torque τ = r × F"],
      modelAnswer: md`The cross product of two vectors is a third vector perpendicular to both. Its length is $|\mathbf a||\mathbf b|\sin\theta$, the area of the parallelogram they span, so parallel vectors give zero. Its direction comes from the right-hand rule, and reversing the order reverses it. It describes turning: torque is $\mathbf r\times\mathbf F$, and in fluids the curl of velocity (vorticity) is built from the same component pattern.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[curl|curl]] of a velocity field, $\nabla\times\mathbf u$, uses the cross-product pattern with derivatives; in fluids it's the [[vorticity|vorticity]].
- [[aircraft-stability]] depends on moments (torques) of lift and weight about the centre of gravity.
- Angular momentum $\mathbf r\times m\mathbf v$ is conserved in [[orbital-mechanics|orbits]], which is why planets sweep equal areas in equal times.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cross-2d", "cross-triangle", "cross-torque"], count: 3, pass: 2 / 3 },
  ],
};
