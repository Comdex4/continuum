import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "mom-inelastic",
    conceptId: "momentum",
    kind: "standard",
    difficulty: 1,
    context: "objects that stick together",
    generate(rng) {
      const m1 = rng.pick([1000, 1500, 2000]);
      const v1 = rng.pick([10, 15, 20]);
      const m2 = rng.pick([800, 1200, 3000]);
      const v2 = rng.pick([0, 5]);
      const ans = (m1 * v1 + m2 * v2) / (m1 + m2);
      return {
        prompt: md`A ${m1} kg car moving at ${v1} m/s runs into the back of a ${m2} kg car moving at ${v2} m/s in the same direction. They lock together. What is their common speed just after the collision?`,
        answerLabel: "v =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: ["Momentum is conserved in the collision (external forces are small during the brief impact).", md`$m_1v_1 + m_2v_2 = (m_1 + m_2)v$.`],
        solution: [md`$v = \dfrac{${m1}(${v1}) + ${m2}(${v2})}{${m1 + m2}} = ${fmt(ans, 4)}$ m/s.`],
        misconceptions: [
          { value: (v1 + v2) / 2, errorType: "conceptual" as const, message: "Weight each velocity by its mass." },
          { value: Math.sqrt((m1 * v1 * v1 + m2 * v2 * v2) / (m1 + m2)), errorType: "conceptual" as const, message: "Kinetic energy is NOT conserved when objects stick. Use momentum." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "mom-impulse",
    conceptId: "momentum",
    kind: "standard",
    difficulty: 2,
    context: "impulse and average force",
    generate(rng) {
      const m = rng.pick([0.145, 0.43, 0.057]);
      const vin = rng.pick([30, 20, 40]);
      const vout = rng.pick([35, 25, 30]);
      const dt = rng.pick([0.001, 0.005, 0.01]);
      const ans = (m * (vin + vout)) / dt;
      const ball = m === 0.145 ? "baseball" : m === 0.43 ? "football" : "tennis ball";
      return {
        prompt: md`A ${m} kg ${ball} arrives at ${vin} m/s and leaves in the opposite direction at ${vout} m/s. Contact lasts ${+(dt * 1000).toFixed(6)} ms. What is the average force on the ball?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.005 },
        hints: ["Impulse = change in momentum = F_avg Δt.", "The velocity reverses: the change is v_out − (−v_in)."],
        solution: [md`$\Delta p = ${m}(${vout} + ${vin}) = ${fmt(m * (vin + vout), 4)}$ kg·m/s; $F = \Delta p/\Delta t = ${fmt(ans, 4)}$ N.`],
        misconceptions: [{ value: (m * Math.abs(vout - vin)) / dt, errorType: "sign" as const, message: "The ball reverses direction: Δv = v_out + v_in." }].filter((x) => Math.abs(x.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "mom-elastic",
    conceptId: "momentum",
    kind: "standard",
    difficulty: 3,
    context: "elastic collision",
    generate(rng) {
      const m1 = rng.pick([1, 2, 3]);
      const m2 = rng.pick([2, 4, 5]);
      const u = rng.pick([4, 6]);
      const ans = (2 * m1 * u) / (m1 + m2);
      return {
        prompt: md`A ${m1} kg cart moving at ${u} m/s collides elastically with a stationary ${m2} kg cart. What is the second cart's speed afterward?`,
        answerLabel: "v₂′ =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: ["Elastic: both momentum and kinetic energy are conserved.", md`For a target at rest: $v_2' = \dfrac{2m_1}{m_1 + m_2}u$.`],
        solution: [md`$v_2' = \dfrac{2(${m1})(${u})}{${m1 + m2}} = ${fmt(ans, 4)}$ m/s; the first cart leaves at $\dfrac{m_1 - m_2}{m_1 + m_2}u = ${fmt(((m1 - m2) * u) / (m1 + m2), 3)}$ m/s.`],
        misconceptions: [{ value: (m1 * u) / (m1 + m2), errorType: "conceptual" as const, message: "That's the stick-together speed. An elastic collision sends the target off faster." }],
      };
    },
  },
  {
    id: "mom-concept",
    conceptId: "momentum",
    kind: "conceptual",
    difficulty: 2,
    context: "conservation of momentum",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In a perfectly inelastic collision on a frictionless track:",
          options: ["Momentum is conserved but kinetic energy is not", "Both are conserved", "Neither is conserved", "Kinetic energy is conserved but momentum is not"],
          fb: ["Right: the lost kinetic energy goes into deformation, heat and sound.", "That's an elastic collision.", "Momentum is conserved whenever external forces are negligible.", "Momentum is the one that's always conserved without external forces."],
        },
        {
          prompt: "Why do airbags reduce injuries?",
          options: ["They lengthen the stopping time, so the same momentum change needs a smaller force", "They reduce the momentum change", "They increase the occupant's mass", "They reverse the occupant's velocity"],
          fb: ["Right: F_avg = Δp/Δt. The occupant must stop either way; a longer Δt means a smaller force.", "The occupant still goes from full speed to zero.", "Mass is unchanged.", "They bring the occupant to rest; they don't bounce them back."],
        },
        {
          prompt: "A gun recoils when fired because:",
          options: ["Total momentum stays zero: the bullet's forward momentum is matched by the gun's backward momentum", "The bullet pushes air back onto the gun", "Energy is conserved", "The gun is heavier than the bullet"],
          fb: ["Right: before firing p = 0, so afterwards m_b v_b + m_g v_g = 0.", "Air plays a minor role.", "Energy is created from chemical energy; momentum conservation explains the recoil.", "Being heavier explains why the recoil speed is small, not why it happens."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Momentum is conserved unless an external force acts; kinetic energy only if nothing is deformed."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "mom-jet",
    conceptId: "momentum",
    kind: "transfer",
    difficulty: 3,
    context: "thrust from a jet",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const mdot = rng.pick([50, 100, 150]);
      const vin = rng.pick([150, 200, 250]);
      const vout = rng.pick([400, 500, 600]);
      const ans = mdot * (vout - vin);
      return {
        prompt: md`A jet engine ingests air at ${mdot} kg/s. Air enters at the flight speed ${vin} m/s and leaves at ${vout} m/s (ignore the fuel mass and pressure differences). What thrust does it produce?`,
        answerLabel: "Thrust =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.005 },
        hints: [md`Force = rate of change of momentum: $F = \dot m(v_{\text{out}} - v_{\text{in}})$.`],
        solution: [md`$F = ${mdot}(${vout} - ${vin}) = ${fmt(ans, 4)}$ N $\approx ${fmt(ans / 1000, 3)}$ kN.`, "The same idea, applied to a control volume, becomes the momentum equation of fluid mechanics."],
        misconceptions: [{ value: mdot * vout, errorType: "conceptual", message: "The incoming air already had momentum: thrust depends on the velocity CHANGE." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "momentum",
  minutes: 30,
  objective: "Use momentum and impulse to analyse collisions, explosions and steady streams, and know when kinetic energy is or isn't conserved.",
  stages: [
    {
      kind: "motivation",
      title: "When forces are too messy to know",
      body: md`During a car crash the forces between the cars change wildly in a few milliseconds. You'll never know them in detail. Yet you can predict exactly how fast the wreckage moves afterward, because the total **momentum** is the same before and after.

Momentum is also how jet engines, rockets and propellers produce thrust: they push a stream of air or exhaust backward, and the reaction pushes them forward.`,
    },
    {
      kind: "intuition",
      title: "Momentum is the quantity forces change",
      body: md`Newton actually wrote his second law as $\mathbf F = d\mathbf p/dt$, with momentum $\mathbf p = m\mathbf v$. A force applied for a time gives an **impulse** $\mathbf J = \int\mathbf F\,dt = \Delta\mathbf p$.

When two bodies collide, they push on each other with equal and opposite forces (third law) for the same time, so they receive equal and opposite impulses. Whatever momentum one gains, the other loses. So the total is unchanged, provided no outside force acts.

Kinetic energy is different: some can turn into heat, sound and crumpled metal. Only in a perfectly **elastic** collision does it survive intact.`,
      question: {
        type: "choice",
        prompt: "A 2 kg cart at 3 m/s hits a stationary 1 kg cart and they stick. What's their speed?",
        options: ["2 m/s", "3 m/s", "1.5 m/s", "1 m/s"],
        explanation: "Momentum 2 × 3 = 6 kg·m/s is shared by 3 kg: 2 m/s. The KE drops from 9 J to 6 J.",
      },
    },
    {
      kind: "formal",
      title: "Momentum, impulse and collisions",
      body: md`$$\mathbf p = m\mathbf v,\qquad \sum\mathbf F_{\text{ext}} = \frac{d\mathbf P_{\text{total}}}{dt},\qquad \mathbf J = \int\mathbf F\,dt = \Delta\mathbf p.$$
If $\sum\mathbf F_{\text{ext}} = 0$, total momentum is conserved. The **centre of mass** then moves at constant velocity $\mathbf v_{cm} = \mathbf P/M$.

**1D collisions** with coefficient of restitution $e = \dfrac{\text{separation speed}}{\text{approach speed}}$:
$$v_1' = \frac{m_1v_1 + m_2v_2 + m_2e(v_2 - v_1)}{m_1 + m_2},\qquad v_2' = \frac{m_1v_1 + m_2v_2 + m_1e(v_1 - v_2)}{m_1 + m_2}.$$
$e = 1$ is elastic (KE conserved); $e = 0$ is perfectly inelastic (they stick).

**Steady streams:** a flow with mass rate $\dot m$ whose velocity changes from $\mathbf v_{\text{in}}$ to $\mathbf v_{\text{out}}$ needs a force $\mathbf F = \dot m(\mathbf v_{\text{out}} - \mathbf v_{\text{in}})$.`,
    },
    {
      kind: "visualize",
      title: "Collide two carts",
      simId: "collision",
      params: { m1: 2, v1: 3, m2: 1, v2: -1, e: 1 },
      intro: md`The bars show each cart's momentum; their total length (with sign) never changes. The triangle marks the centre of mass.`,
      prediction: {
        type: "choice",
        prompt: "Set e = 0 so the carts stick. What does the centre of mass do at the moment of impact?",
        options: ["Nothing: it keeps the same constant velocity", "It stops", "It speeds up", "It jumps backward"],
        explanation: "Internal forces can't change the total momentum, so v_cm = P/M is the same before and after, whatever e is.",
      },
      explore: md`Make the masses equal with $e = 1$ and the second cart at rest: the first cart stops dead and the second takes all the velocity (Newton's cradle). Then make $m_2$ much heavier: the light cart bounces back almost at its original speed.`,
    },
    {
      kind: "worked",
      title: "Worked example: an explosion",
      problem: md`A 6 kg shell moving at 20 m/s east explodes into two pieces. A 2 kg piece flies off at 50 m/s east. What is the velocity of the 4 kg piece?`,
      steps: [
        { label: "Before", body: md`$P = 6\times20 = 120$ kg·m/s east.` },
        { label: "After", body: md`$2(50) + 4v = 120\Rightarrow v = 5$ m/s east.` },
        { label: "Energy check", body: md`KE before $= 1200$ J; after $= 2500 + 50 = 2550$ J. The explosion *added* 1350 J of chemical energy, but momentum was conserved throughout.` },
      ],
      takeaway: "Momentum is conserved in collisions and explosions alike; kinetic energy can go either up or down.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "mom-inelastic" },
    { kind: "independent", title: "On your own", templateIds: ["mom-impulse", "mom-elastic", "mom-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "When is momentum conserved, how does impulse relate to force, and what distinguishes elastic from inelastic collisions?",
      keyIdeas: ["p = mv; F = dp/dt", "Impulse J = ∫F dt = Δp", "Conserved when no net external force", "Elastic: KE also conserved; inelastic: KE lost", "Streams: F = ṁ(v_out − v_in)"],
      modelAnswer: md`Momentum $\mathbf p = m\mathbf v$ changes at the rate of the net external force. A force acting over a time gives an impulse equal to the momentum change, so stretching out the time reduces the force. With no net external force, total momentum is conserved because internal forces come in equal and opposite pairs. In an elastic collision kinetic energy is also conserved; in an inelastic one some becomes heat and deformation. For a steady stream, the force is $\dot m(\mathbf v_{\text{out}} - \mathbf v_{\text{in}})$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[momentum-control-volume|control-volume momentum equation]] generalises the jet-thrust formula to any flow.
- [[newtons-laws|Newton's second law]] in its general form is $\mathbf F = d\mathbf p/dt$.
- [[orbital-mechanics|Orbital manoeuvres]] are impulses that change a spacecraft's momentum.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["mom-inelastic", "mom-impulse", "mom-jet"], count: 3, pass: 2 / 3 },
  ],
};
