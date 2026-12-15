import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const rad = (d: number) => (d * Math.PI) / 180;

export const templates: ProblemTemplate[] = [
  {
    id: "vec-magnitude",
    conceptId: "vectors-basics",
    kind: "standard",
    difficulty: 1,
    context: "length of a vector",
    generate(rng) {
      const x = rng.pick([3, -3, 5, 6, -8, 2, 1.5]);
      const y = rng.pick([4, -4, 12, 8, -6, 7, 2]);
      const z = rng.pick([0, 0, 2, -1]);
      const m = Math.hypot(x, y, z);
      const vec = z === 0 ? `(${x},\\ ${y})` : `(${x},\\ ${y},\\ ${z})`;
      return {
        prompt: md`Find the magnitude of $\mathbf v = ${vec}$.`,
        answerLabel: md`|\mathbf v| =`,
        answer: { type: "numeric", value: m, relTol: 0.005 },
        hints: [md`Pythagoras: $|\mathbf v| = \sqrt{v_x^2 + v_y^2${z === 0 ? "" : " + v_z^2"}}$.`, "Squares are never negative, whatever the component's sign."],
        solution: [md`$|\mathbf v| = \sqrt{${x * x} + ${y * y}${z === 0 ? "" : ` + ${z * z}`}} = \sqrt{${x * x + y * y + z * z}} = ${fmt(m, 4)}$.`],
        misconceptions: [{ value: Math.abs(x) + Math.abs(y) + Math.abs(z), errorType: "conceptual", message: "Components are perpendicular: combine them with Pythagoras, not by adding." }],
      };
    },
  },
  {
    id: "vec-resultant",
    conceptId: "vectors-basics",
    kind: "standard",
    difficulty: 2,
    context: "adding two displacements",
    generate(rng) {
      const a = [rng.pick([3, 4, 5, -2]), rng.pick([1, 2, -3, 6])];
      const b = [rng.pick([-1, 2, 6, 7]), rng.pick([4, 5, -2, 3])];
      const s = [a[0] + b[0], a[1] + b[1]];
      const m = Math.hypot(s[0], s[1]);
      return {
        prompt: md`A drone flies the displacement $\mathbf a = (${a[0]},\ ${a[1]})$ km and then $\mathbf b = (${b[0]},\ ${b[1]})$ km. How far is it from where it started?`,
        answerLabel: md`|\mathbf a + \mathbf b| =`,
        answer: { type: "numeric", value: m, unit: "km", relTol: 0.005 },
        hints: ["Add the vectors component by component, then take the magnitude of the result."],
        solution: [md`$\mathbf a + \mathbf b = (${a[0]} + ${b[0]},\ ${a[1]} + ${b[1]}) = (${s[0]},\ ${s[1]})$.`, md`$|\mathbf a + \mathbf b| = \sqrt{${s[0] ** 2} + ${s[1] ** 2}} = ${fmt(m, 4)}$ km.`],
        misconceptions: [{ value: Math.hypot(a[0], a[1]) + Math.hypot(b[0], b[1]), errorType: "conceptual", message: "That's the distance FLOWN. The distance from the start is the magnitude of the vector sum, which is shorter unless both legs point the same way." }],
      };
    },
  },
  {
    id: "vec-components",
    conceptId: "vectors-basics",
    kind: "standard",
    difficulty: 2,
    context: "components from magnitude and direction",
    alsoExercises: ["trigonometry"],
    generate(rng) {
      const V = rng.pick([10, 15, 20, 25, 40]);
      const deg = rng.pick([20, 30, 35, 50, 60, 75]);
      const which = rng.pick(["east", "north"] as const);
      const v = which === "east" ? V * Math.cos(rad(deg)) : V * Math.sin(rad(deg));
      const other = which === "east" ? V * Math.sin(rad(deg)) : V * Math.cos(rad(deg));
      return {
        prompt: md`Wind blows at $${V}$ m/s towards a direction $${deg}^\circ$ north of east. What is its **${which}ward** component?`,
        answerLabel: md`v_{${which === "east" ? "E" : "N"}} =`,
        answer: { type: "numeric", value: v, unit: "m/s", relTol: 0.01 },
        hints: [md`Measured from east, the east component is $V\cos\theta$ and the north component is $V\sin\theta$.`],
        solution: [md`$v_{${which === "east" ? "E" : "N"}} = ${V}\,${which === "east" ? "\\cos" : "\\sin"}${deg}^\circ = ${fmt(v, 4)}$ m/s.`],
        misconceptions: [{ value: other, errorType: "conceptual", message: "sin and cos are swapped: the angle is measured from east, so east pairs with cos." }],
      };
    },
  },
  {
    id: "vec-concept",
    conceptId: "vectors-basics",
    kind: "conceptual",
    difficulty: 1,
    context: "vector vs scalar",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Which of these is a vector quantity?",
          options: ["Velocity", "Temperature", "Mass", "Speed"],
          fb: ["Right: velocity has a size and a direction.", "Temperature has no direction.", "Mass has no direction.", "Speed is the magnitude of velocity only."],
        },
        {
          prompt: md`Two forces of 3 N and 4 N act on the same object. The size of their sum could be:`,
          options: ["Anything from 1 N to 7 N", "Exactly 7 N", "Exactly 5 N", "Exactly 1 N"],
          fb: ["Right: 7 N if aligned, 1 N if opposed, 5 N if perpendicular, and anything in between.", "Only if both point the same way.", "Only if they're perpendicular.", "Only if they point in opposite directions."],
        },
        {
          prompt: md`$-2\mathbf v$ is a vector that is:`,
          options: [md`Twice as long as $\mathbf v$, pointing the opposite way`, md`Half as long as $\mathbf v$`, md`Twice as long, same direction`, "Perpendicular to v"],
          fb: ["Right: the factor 2 scales the length, the minus sign reverses it.", "The factor is 2, not ½.", "The minus sign flips the direction.", "Scaling never rotates a vector except by 180°."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A vector has both size and direction; adding vectors accounts for both."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "vec-river",
    conceptId: "vectors-basics",
    kind: "transfer",
    difficulty: 3,
    context: "boat crossing a current",
    alsoExercises: ["kinematics"],
    generate(rng) {
      const vb = rng.pick([2, 3, 4, 5]);
      const vr = rng.pick([1, 1.5, 2, 2.5]);
      const ask = rng.pick(["speed", "angle"] as const);
      const speed = Math.hypot(vb, vr);
      const ang = (Math.atan(vr / vb) * 180) / Math.PI;
      return {
        prompt: md`A boat heads straight across a river at $${vb}$ m/s relative to the water. The river flows downstream at $${vr}$ m/s. ${ask === "speed" ? "What is the boat's speed relative to the bank?" : "By what angle (in degrees) is its actual path swept downstream from straight across?"}`,
        answerLabel: ask === "speed" ? "v =" : md`\theta =`,
        answer: ask === "speed" ? { type: "numeric", value: speed, unit: "m/s", relTol: 0.005 } : { type: "numeric", value: ang, unit: "deg", relTol: 0.01 },
        hints: ["Velocity relative to the bank = boat's velocity through the water + water's velocity: add them as vectors.", "The two velocities are perpendicular."],
        solution: [
          md`Across: $${vb}$ m/s; downstream: $${vr}$ m/s.`,
          ask === "speed" ? md`$v = \sqrt{${vb}^2 + ${vr}^2} = ${fmt(speed, 4)}$ m/s.` : md`$\tan\theta = ${vr}/${vb}$, so $\theta = ${fmt(ang, 3)}^\circ$.`,
        ],
        misconceptions: ask === "speed" ? [{ value: vb + vr, errorType: "conceptual", message: "Perpendicular velocities add by Pythagoras, not arithmetic." }] : [{ value: 90 - ang, errorType: "conceptual", message: "That's the angle from the downstream direction. Measure from straight across: tan θ = downstream/across." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "vectors-basics",
  minutes: 22,
  objective: "Represent quantities with magnitude and direction as components, and add, scale and measure them.",
  stages: [
    {
      kind: "motivation",
      title: "Direction matters",
      body: md`Walk 3 km east, then 4 km north. You've walked 7 km, but you're only 5 km from where you started. A plane flying at 250 km/h into a 50 km/h headwind covers ground at 200 km/h; with a crosswind it drifts sideways.

Velocities, forces, displacements, pressure gradients: all have a **size and a direction**. You can't add them like ordinary numbers. Vectors are the bookkeeping that gets it right, and they are the language every fluid equation is written in.`,
    },
    {
      kind: "intuition",
      title: "Arrows and recipes",
      body: md`Picture a vector as an arrow: its length is the **magnitude**, the way it points is the **direction**. Where you draw it doesn't matter, only its length and direction.

To **add** vectors, place them tip to tail: the sum runs from the first tail to the last tip. That's exactly "walk this, then walk that".

Arrows are hard to compute with, so we break each one into a **recipe of components**: "3 east, 4 north" is $(3, 4)$. Now addition is easy, component by component:
$$(3, 4) + (1, -2) = (4, 2).$$
The magnitude comes from Pythagoras: $|(3, 4)| = \sqrt{9 + 16} = 5$.`,
      question: {
        type: "choice",
        prompt: md`$(2, -1) + (-5, 3)$ equals:`,
        options: ["(−3, 2)", "(7, −4)", "(−3, −4)", "(−10, −3)"],
        explanation: "Add matching components: 2 + (−5) = −3 and −1 + 3 = 2.",
      },
    },
    {
      kind: "formal",
      title: "Components, magnitude, direction",
      body: md`In components, $\mathbf a = (a_x, a_y, a_z) = a_x\mathbf{\hat i} + a_y\mathbf{\hat j} + a_z\mathbf{\hat k}$, where $\mathbf{\hat i}, \mathbf{\hat j}, \mathbf{\hat k}$ are unit vectors along the axes.

| Operation | Rule |
|---|---|
| Sum | $\mathbf a + \mathbf b = (a_x + b_x,\ a_y + b_y,\ a_z + b_z)$ |
| Scaling | $k\mathbf a = (ka_x, ka_y, ka_z)$; $k < 0$ reverses the direction |
| Magnitude | $|\mathbf a| = \sqrt{a_x^2 + a_y^2 + a_z^2}$ |
| Unit vector | $\mathbf{\hat a} = \mathbf a / |\mathbf a|$ |

From a magnitude $A$ and angle $\theta$ measured from the x-axis (in the plane), the components are $a_x = A\cos\theta$, $a_y = A\sin\theta$; back again, $A = \sqrt{a_x^2 + a_y^2}$ and $\tan\theta = a_y/a_x$ ([[trigonometry]]).

The **triangle inequality** $|\mathbf a + \mathbf b| \le |\mathbf a| + |\mathbf b|$ holds, with equality only when they point the same way.`,
    },
    {
      kind: "visualize",
      title: "Tip to tail",
      simId: "vectors",
      params: { mode: 0, ax: 3, ay: 1, bx: 1, by: 2.5 },
      intro: md`Drag the tips of $\mathbf a$ (white) and $\mathbf b$ (blue). The dashed arrows show the two ways of going tip to tail; both reach the same point, so $\mathbf a + \mathbf b = \mathbf b + \mathbf a$.`,
      prediction: {
        type: "choice",
        prompt: md`Make $\mathbf b$ point exactly opposite to $\mathbf a$ with the same length. The sum $\mathbf a + \mathbf b$ will be:`,
        options: ["The zero vector", "Twice as long as a", "Perpendicular to a", "The same as a"],
        explanation: "b = −a cancels a completely: a + (−a) = 0. Forces in equilibrium do exactly this.",
      },
      explore: md`Compare the readouts $|\mathbf a + \mathbf b|$ and $|\mathbf a| + |\mathbf b|$. When are they equal? When is $|\mathbf a + \mathbf b|$ smallest? Make the vectors perpendicular and check Pythagoras.`,
    },
    {
      kind: "worked",
      title: "Worked example: a plane in a crosswind",
      problem: md`An aircraft points due north at 70 m/s airspeed. A wind blows towards the east at 20 m/s. Find its velocity over the ground.`,
      steps: [
        { label: "Components", body: md`Air-relative: $(0, 70)$ m/s. Wind: $(20, 0)$ m/s.` },
        { label: "Add", body: md`Ground velocity $= (20, 70)$ m/s.` },
        { label: "Magnitude and direction", body: md`Speed $= \sqrt{20^2 + 70^2} = 72.8$ m/s; drift angle $\tan^{-1}(20/70) = 15.9^\circ$ east of north.` },
      ],
      takeaway: "To fly due north, the pilot must point slightly west so that the wind's push is cancelled: a vector subtraction.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "vec-magnitude" },
    { kind: "independent", title: "On your own", templateIds: ["vec-components", "vec-concept", "vec-resultant"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is a vector, how do you add vectors, and how do you get its magnitude and components?",
      keyIdeas: [
        "Magnitude and direction; position doesn't matter",
        "Add tip to tail, or component by component",
        "Magnitude by Pythagoras",
        "Components A cos θ and A sin θ",
        "Scaling by a negative reverses direction",
      ],
      modelAnswer: md`A vector has a magnitude and a direction, drawn as an arrow that can be moved without changing it. Vectors add tip to tail, which in components means adding matching components. The magnitude is $\sqrt{a_x^2 + a_y^2 + a_z^2}$ by Pythagoras, and a vector of size $A$ at angle $\theta$ to the x-axis has components $A\cos\theta$ and $A\sin\theta$. Multiplying by a number scales the length, and a negative number also reverses the direction.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Two ways to multiply vectors: the [[dot-product|dot product]] (how aligned they are) and the [[cross-product|cross product]] (rotation and area).
- [[kinematics]] and [[newtons-laws]] are vector laws: position, velocity, force.
- A [[velocity-field|velocity field]] assigns a vector to every point in a flow.
- The [[gradient|gradient]] of pressure is a vector pointing the way pressure rises fastest; fluid is pushed the opposite way.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["vec-resultant", "vec-components", "vec-river"], count: 3, pass: 2 / 3 },
  ],
};
