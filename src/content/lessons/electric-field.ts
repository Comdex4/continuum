import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const KE = 8.99e9;
const E_CHARGE = 1.602e-19;
const M_E = 9.109e-31;

export const templates: ProblemTemplate[] = [
  {
    id: "ef-coulomb",
    conceptId: "electric-field",
    kind: "standard",
    difficulty: 1,
    context: "Coulomb's law",
    generate(rng) {
      const q1 = rng.pick([2, 3, 5, 8]);
      const q2 = rng.pick([1, 4, 6]);
      const rcm = rng.pick([5, 10, 20, 30]);
      const r = rcm / 100;
      const ans = (KE * q1 * 1e-6 * q2 * 1e-6) / (r * r);
      return {
        prompt: md`Two small spheres carry charges of ${q1} µC and ${q2} µC and sit ${rcm} cm apart. What is the magnitude of the electric force between them? Take $k = 8.99\times10^9$ N·m²/C².`,
        answerLabel: "F =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.003 },
        hints: [md`$F = k\dfrac{|q_1q_2|}{r^2}$.`, md`Convert µC to C ($10^{-6}$) and cm to m.`],
        solution: [md`$F = 8.99\times10^9\times${q1}\times10^{-6}\times${q2}\times10^{-6}/${fmt(r, 2)}^2 = ${fmt(ans, 4)}$ N.`],
        misconceptions: [
          { value: (KE * q1 * 1e-6 * q2 * 1e-6) / r, errorType: "algebraic" as const, message: "Coulomb's law is an inverse-square law: divide by r²." },
          { value: (KE * q1 * 1e-6 * q2 * 1e-6) / (rcm * rcm), errorType: "unit" as const, message: "Put the separation in metres." },
        ],
      };
    },
  },
  {
    id: "ef-point",
    conceptId: "electric-field",
    kind: "standard",
    difficulty: 1,
    context: "field of a point charge",
    generate(rng) {
      const q = rng.pick([2, 5, 12, 40]);
      const r = rng.pick([0.05, 0.1, 0.25, 0.5]);
      const ans = (KE * q * 1e-9) / (r * r);
      return {
        prompt: md`What is the electric field strength ${fmt(r * 100, 2)} cm from a point charge of ${q} nC?`,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "N/C", relTol: 0.003 },
        hints: [md`$E = kq/r^2$.`, md`1 nC $= 10^{-9}$ C.`],
        solution: [md`$E = 8.99\times10^9\times${q}\times10^{-9}/${r}^2 = ${fmt(ans, 4)}$ N/C (equivalently V/m).`],
        misconceptions: [
          { value: (KE * q * 1e-9) / r, errorType: "conceptual" as const, message: "kq/r is the potential. The field falls off as 1/r²." },
          { value: (KE * q * 1e-6) / (r * r), errorType: "unit" as const, message: "Nano is 10⁻⁹, not 10⁻⁶." },
        ],
      };
    },
  },
  {
    id: "ef-superpose",
    conceptId: "electric-field",
    kind: "standard",
    difficulty: 3,
    context: "superposition at a midpoint",
    generate(rng) {
      const q1 = rng.pick([4, 6, 9]);
      const q2 = rng.pick([1, 2, 3]);
      const d = rng.pick([0.1, 0.2, 0.4]);
      const half = d / 2;
      const ans = (KE * (q1 - q2) * 1e-9) / (half * half);
      return {
        prompt: md`Two positive charges, ${q1} nC and ${q2} nC, are ${fmt(d * 100, 2)} cm apart. What is the magnitude of the electric field exactly halfway between them?`,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "N/C", relTol: 0.003 },
        hints: [md`Each field points away from its own positive charge.`, md`At the midpoint they point in opposite directions, so subtract magnitudes.`],
        solution: [md`Each is $${fmt(half, 3)}$ m away. $E_1 = ${fmt((KE * q1 * 1e-9) / (half * half), 4)}$ N/C, $E_2 = ${fmt((KE * q2 * 1e-9) / (half * half), 4)}$ N/C, opposite in direction.`, md`Net $E = ${fmt(ans, 4)}$ N/C, pointing away from the ${q1} nC charge.`],
        misconceptions: [
          { value: (KE * (q1 + q2) * 1e-9) / (half * half), errorType: "sign" as const, message: "Fields are vectors. At the midpoint between like charges they point in opposite directions and partly cancel." },
          { value: (KE * (q1 - q2) * 1e-9) / (d * d), errorType: "assumption" as const, message: "Each charge is only d/2 from the midpoint." },
        ],
      };
    },
  },
  {
    id: "ef-electron",
    conceptId: "electric-field",
    kind: "standard",
    difficulty: 2,
    context: "electron in a uniform field",
    generate(rng) {
      const E = rng.pick([500, 2000, 1e4, 5e4]);
      const ans = (E_CHARGE * E) / M_E;
      return {
        prompt: md`An electron ($e = 1.602\times10^{-19}$ C, $m_e = 9.109\times10^{-31}$ kg) is in a uniform field of ${fmt(E, 2)} N/C. What is the magnitude of its acceleration?`,
        answerLabel: "a =",
        answer: { type: "numeric", value: ans, unit: "m/s^2", relTol: 0.003 },
        hints: [md`$F = eE$, then $a = F/m_e$.`],
        solution: [md`$a = eE/m_e = 1.602\times10^{-19}\times${fmt(E, 2)}/9.109\times10^{-31} = ${fmt(ans, 4)}$ m/s².`, "Gravity (9.81 m/s²) is utterly negligible by comparison."],
        misconceptions: [
          { value: E_CHARGE * E, errorType: "conceptual" as const, message: "That's the force in newtons. Divide by the electron mass for acceleration." },
          { value: (E_CHARGE * E) / 1.673e-27, errorType: "conceptual" as const, message: "That's a proton's mass. The electron is about 1836 times lighter." },
        ],
      };
    },
  },
  {
    id: "ef-concept",
    conceptId: "electric-field",
    kind: "conceptual",
    difficulty: 2,
    context: "field-line reasoning",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "What does the electric field inside a hollow, charged metal sphere look like (in static conditions)?",
          options: ["It is zero everywhere inside", "Strongest at the centre", "Uniform and pointing outward", "Equal to the field just outside"],
          fb: ["Right. Charges on a conductor rearrange until the field inside the metal vanishes, and a closed conducting shell shields its interior: a Faraday cage.", "The shell's charges cancel everywhere inside.", "The interior is shielded.", "Outside it looks like a point charge; inside it is zero."],
        },
        {
          prompt: "Where field lines are packed closely together, the field is:",
          options: ["Stronger", "Weaker", "Zero", "Pointing toward the lines"],
          fb: ["Right. Line density is proportional to field strength.", "It's the reverse: sparse lines mean a weak field.", "Lines exist only where the field is non-zero.", "The field points along the lines, not across them."],
        },
        {
          prompt: "A small positive test charge is released from rest in a non-uniform field. Does it follow the field line through its starting point?",
          options: ["Not in general: its acceleration is along the line, but its velocity builds up and can curve away", "Yes, always", "No, it moves perpendicular to the lines", "Only if the field is strong"],
          fb: ["Right. Field lines give the direction of force, not of motion. Only for straight lines does it stay on one.", "A curving line would need a perpendicular force to keep the charge on it.", "Force, and so acceleration, is along the line.", "Strength doesn't change the geometry of the path."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["The field is the force per unit positive charge, a vector at every point."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ef-inkjet",
    conceptId: "electric-field",
    kind: "transfer",
    difficulty: 3,
    context: "deflecting a charged droplet",
    alsoExercises: ["kinematics"],
    generate(rng) {
      const q = rng.pick([1, 2, 3]) * 1e-13;
      const m = rng.pick([1, 1.5, 2]) * 1e-10;
      const E = rng.pick([8e5, 1.2e6, 1.5e6]);
      const v = rng.pick([15, 20, 25]);
      const L = rng.pick([0.01, 0.015]);
      const t = L / v;
      const ans = 0.5 * ((q * E) / m) * t * t * 1000;
      return {
        prompt: md`In a continuous inkjet printer, a droplet of mass $${fmt(m, 2)}$ kg carrying charge $${fmt(q, 2)}$ C enters deflection plates at ${v} m/s. Between the ${fmt(L * 100, 2)} cm long plates the field is $${fmt(E, 2)}$ N/C, perpendicular to its motion. How far sideways is it deflected by the time it leaves the plates, in millimetres? Ignore gravity and drag.`,
        answerLabel: "y =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.003 },
        hints: [md`Time between the plates $t = L/v$.`, md`Sideways acceleration $a = qE/m$, so $y = \tfrac12at^2$, like a projectile.`],
        solution: [md`$t = ${fmt(L, 2)}/${v} = ${fmt(t, 3)}$ s, $a = qE/m = ${fmt((q * E) / m, 4)}$ m/s².`, md`$y = \tfrac12\times${fmt((q * E) / m, 4)}\times(${fmt(t, 3)})^2 = ${fmt(ans, 4)}$ mm.`],
        misconceptions: [
          { value: ((q * E) / m) * t * t * 1000, errorType: "algebraic" as const, message: "Constant acceleration from rest sideways gives y = ½at²." },
          { value: (q * E * t * t * 1000) / 2, errorType: "conceptual" as const, message: "Divide the force qE by the droplet's mass to get its acceleration." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "electric-field",
  minutes: 40,
  objective: "Calculate forces between charges with Coulomb's law, find electric fields by superposition, and predict how charged particles move in uniform fields.",
  stages: [
    {
      kind: "motivation",
      title: "The force behind almost everything",
      body: md`Apart from gravity, nearly every force you meet day to day is electrical at heart: friction, tension, the stiffness of a solid, the viscosity of a fluid, chemical bonds. In engineering the electric force is used directly in inkjet printers, electrostatic precipitators scrubbing smoke from chimneys, spray painting, particle accelerators and the touchscreen under your finger.

The key idea that makes it tractable is the **field**: instead of asking what charge A does to charge B, ask what condition A creates in the space around it.`,
    },
    {
      kind: "intuition",
      title: "Charges, forces and a field everywhere",
      body: md`Like charges repel, opposite charges attract, and the force weakens with the square of the distance, the same inverse-square shape as gravity but about $10^{36}$ times stronger between two protons.

A charge fills the space around it with an **electric field** $\mathbf E$: the force a small positive test charge would feel, per coulomb. Once you know $\mathbf E$, the force on any charge $q$ placed there is just $q\mathbf E$. Fields from several charges simply add as vectors (**superposition**).

Draw field lines along the direction of $\mathbf E$: they start on positive charges, end on negative ones, and crowd together where the field is strong.`,
      question: {
        type: "choice",
        prompt: "You double the distance between two charges. The force between them becomes:",
        options: ["A quarter as large", "Half as large", "Twice as large", "Unchanged"],
        explanation: "F ∝ 1/r², so doubling r divides F by 4.",
      },
    },
    {
      kind: "formal",
      title: "Coulomb's law and the field",
      body: md`**Coulomb's law** for point charges a distance $r$ apart:
$$\mathbf F_{12} = k\frac{q_1q_2}{r^2}\hat{\mathbf r}_{12},\qquad k = \frac{1}{4\pi\varepsilon_0} = 8.99\times10^9\ \text{N·m²/C²}.$$

**Electric field** (N/C, equivalently V/m): $\mathbf E = \mathbf F/q_{\text{test}}$. For a point charge,
$$\mathbf E = k\frac{q}{r^2}\hat{\mathbf r}.$$

**Superposition:** $\mathbf E = \sum_i k q_i\hat{\mathbf r}_i/r_i^2$, added as [[vectors-basics|vectors]]. For continuous charge, integrate.

**Gauss's law** packages the inverse-square law with the [[divergence-theorem]]: the flux of $\mathbf E$ out of any closed surface equals the enclosed charge over $\varepsilon_0$, or $\nabla\cdot\mathbf E = \rho/\varepsilon_0$. It gives quick results for symmetric cases, such as the uniform field $E = \sigma/\varepsilon_0$ between parallel plates carrying surface charge $\pm\sigma$.

**Motion:** a charge in a field feels $\mathbf F = q\mathbf E$, so in a uniform field it accelerates uniformly like a [[kinematics|projectile]].

The elementary charge is $e = 1.602\times10^{-19}$ C; $1\ \mu\text{C} = 10^{-6}$ C, $1$ nC $= 10^{-9}$ C.`,
    },
    {
      kind: "visualize",
      title: "Field of two charges",
      simId: "charges",
      params: { q1: 1, q2: -1, sep: 4 },
      intro: md`Arrows show the direction of $\mathbf E$ on a grid, brightness its strength. The shading shows the potential: warm for positive, cool for negative. Move the probe readout by changing the charges.`,
      prediction: {
        type: "choice",
        prompt: "For two equal positive charges, where is the field exactly zero?",
        options: ["At the midpoint between them", "Nowhere", "Far away only", "At each charge"],
        explanation: "At the midpoint the two fields are equal and opposite. Far away the field tends to zero but never reaches it.",
      },
      explore: md`Make both charges positive and find the null point. Then make one charge three times the other: the null point slides toward the smaller charge. For opposite charges (a dipole) there is no null point between them.`,
    },
    {
      kind: "worked",
      title: "Worked example: an electrostatic precipitator",
      problem: md`Smoke particles each carrying 30 elementary charges enter a precipitator where $E = 2\times10^5$ N/C. Air drag balances the electric force when the particle drifts sideways at $w = qE/(3\pi\mu d)$ (Stokes drag). For $d = 1$ µm and air viscosity $\mu = 1.8\times10^{-5}$ Pa·s, find the drift speed.`,
      steps: [
        { label: "Charge and force", body: md`$q = 30\times1.602\times10^{-19} = 4.81\times10^{-18}$ C; $F = qE = 9.61\times10^{-13}$ N.` },
        { label: "Balance with drag", body: md`$w = F/(3\pi\mu d) = 9.61\times10^{-13}/(3\pi\times1.8\times10^{-5}\times10^{-6}) = 5.7$ mm/s.` },
        { label: "Interpret", body: md`Slow, but across a plate gap of a few centimetres the particle reaches the collector in seconds, long before the gas leaves the duct.` },
      ],
      takeaway: "Field gives force; once you have the force, it's ordinary mechanics.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ef-coulomb" },
    { kind: "independent", title: "On your own", templateIds: ["ef-point", "ef-superpose", "ef-electron", "ef-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain Coulomb's law, what an electric field is, and how you would find the field produced by several charges.",
      keyIdeas: ["F = kq₁q₂/r², inverse square; like repel, unlike attract", "E = F/q, force per unit positive test charge", "Point charge: E = kq/r² radially", "Superposition: add fields as vectors", "F = qE on any charge placed there"],
      modelAnswer: md`Two point charges exert a force $kq_1q_2/r^2$ along the line joining them: repulsive for like charges and attractive for unlike. The electric field at a point is the force a small positive test charge would feel there, per unit charge, so a point charge produces $E = kq/r^2$ pointing radially away (or toward, if negative). For several charges I compute each field as a vector and add them. A charge $q$ placed in the field then feels $\mathbf F = q\mathbf E$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Fields have potentials: [[electric-potential]] turns vector fields into a scalar landscape, like pressure in a fluid.
- Gauss's law is the [[divergence]] of $\mathbf E$; the same mathematics as mass conservation in a flow.
- Moving charges also feel magnetic forces: see [[magnetism-induction]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ef-point", "ef-superpose", "ef-inkjet"], count: 3, pass: 2 / 3 },
  ],
};
