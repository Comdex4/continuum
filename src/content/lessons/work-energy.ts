import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const G = 9.81;

export const templates: ProblemTemplate[] = [
  {
    id: "we-work",
    conceptId: "work-energy",
    kind: "standard",
    difficulty: 1,
    context: "work done by a force at an angle",
    generate(rng) {
      const F = rng.pick([50, 80, 120]);
      const d = rng.pick([5, 10, 20]);
      const ang = rng.pick([30, 45, 60]);
      const ans = F * d * Math.cos((ang * Math.PI) / 180);
      return {
        prompt: md`A sled is pulled ${d} m along level snow by a rope at ${ang}° above the horizontal with tension ${F} N. How much work does the rope do?`,
        answerLabel: "W =",
        answer: { type: "numeric", value: ans, unit: "J", relTol: 0.005 },
        hints: [md`$W = \mathbf F\cdot\mathbf d = Fd\cos\theta$.`],
        solution: [md`$W = ${F}(${d})\cos${ang}° = ${fmt(ans, 4)}$ J. Only the component along the motion does work.`],
        misconceptions: [
          { value: F * d, errorType: "conceptual" as const, message: "Only the force component along the displacement does work." },
          { value: F * d * Math.sin((ang * Math.PI) / 180), errorType: "algebraic" as const, message: "The component along the ground is F cos θ." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "we-drop",
    conceptId: "work-energy",
    kind: "standard",
    difficulty: 1,
    context: "speed from energy conservation",
    generate(rng) {
      const h = rng.pick([5, 10, 20, 45]);
      const u = rng.pick([0, 0, 3]);
      const ans = Math.sqrt(u * u + 2 * G * h);
      return {
        prompt: md`A roller-coaster car passes the top of a ${h} m drop at ${u} m/s. Ignoring friction, how fast is it moving at the bottom?`,
        answerLabel: "v =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: [md`$\tfrac12mu^2 + mgh = \tfrac12mv^2$: the mass cancels.`],
        solution: [md`$v = \sqrt{u^2 + 2gh} = \sqrt{${u * u} + 2(9.81)(${h})} = ${fmt(ans, 4)}$ m/s.`, "The shape of the track doesn't matter, only the height drop."],
        misconceptions: [
          { value: u + Math.sqrt(2 * G * h), errorType: "algebraic" as const, message: "Add the energies (squares), not the speeds." },
          { value: Math.sqrt(G * h), errorType: "algebraic" as const, message: "½v² = gh gives v = √(2gh)." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "we-friction",
    conceptId: "work-energy",
    kind: "standard",
    difficulty: 2,
    context: "work–energy theorem with friction",
    generate(rng) {
      const m = rng.pick([2, 5, 10]);
      const v = rng.pick([4, 6, 8]);
      const mu = rng.pick([0.2, 0.3, 0.5]);
      const ans = (v * v) / (2 * mu * G);
      return {
        prompt: md`A ${m} kg box slides across a floor at ${v} m/s and comes to rest under kinetic friction $\mu_k = ${mu}$. How far does it slide?`,
        answerLabel: "d =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.005 },
        hints: ["Work–energy theorem: work done by friction = change in kinetic energy.", md`$-\mu_kmg\,d = 0 - \tfrac12mv^2$.`],
        solution: [md`$d = \dfrac{v^2}{2\mu_kg} = \dfrac{${v}^2}{2(${mu})(9.81)} = ${fmt(ans, 4)}$ m. The mass cancels.`],
        misconceptions: [{ value: (v * v) / (mu * G), errorType: "algebraic" as const, message: "KE is ½mv²: don't lose the ½." }],
      };
    },
  },
  {
    id: "we-concept",
    conceptId: "work-energy",
    kind: "conceptual",
    difficulty: 2,
    context: "work and energy ideas",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A satellite moves in a circular orbit. How much work does gravity do on it per orbit?",
          options: ["Zero: the force is always perpendicular to the velocity", "mg times the circumference", "Negative, which slows it down", "Positive, which keeps it moving"],
          fb: ["Right: F·v = 0 at every instant, so the speed and kinetic energy never change.", "Work counts only the force component along the motion, which is zero here.", "Its speed is constant, so no net work is done.", "Nothing is needed to keep it moving; there's no drag in orbit."],
        },
        {
          prompt: "Two balls are thrown from the same cliff at the same speed, one straight up and one horizontally. Ignoring air resistance, at the ground:",
          options: ["They have the same speed", "The upward one is faster", "The horizontal one is faster", "It depends on their masses"],
          fb: ["Right: same starting KE and same height drop, so the same final KE.", "It comes back down past the cliff top at its launch speed, and then falls the same height.", "Energy doesn't care about direction.", "Mass cancels."],
        },
        {
          prompt: "In mechanics, power is best defined as:",
          options: ["The rate of doing work, P = F·v", "The total work done", "Force times distance", "Energy per unit mass"],
          fb: ["Right: measured in watts (J/s).", "That's work itself.", "That's work.", "That's specific energy."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["W = ∫F·dr counts only the component along the motion; KE + PE is conserved without friction."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "we-power",
    conceptId: "work-energy",
    kind: "transfer",
    difficulty: 2,
    context: "power to overcome drag",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const rho = 1.2;
      const Cd = rng.pick([0.3, 0.35]);
      const A = rng.pick([2.2, 2.5]);
      const v = rng.pick([25, 30, 35]);
      const D = 0.5 * rho * Cd * A * v * v;
      const ans = D * v;
      return {
        prompt: md`A car has drag coefficient $C_D = ${Cd}$ and frontal area $A = ${A}$ m². Air drag is $D = \tfrac12\rho C_DAv^2$ with $\rho = 1.2$ kg/m³. What power must the engine deliver just to overcome drag at ${v} m/s?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.005 },
        hints: [md`$P = Dv$.`],
        solution: [md`$D = \tfrac12(1.2)(${Cd})(${A})(${v})^2 = ${fmt(D, 4)}$ N; $P = Dv = ${fmt(ans, 4)}$ W $\approx ${fmt(ans / 1000, 3)}$ kW.`, "Because P ∝ v³, driving 20% faster needs about 73% more drag power."],
        misconceptions: [{ value: D, errorType: "conceptual", message: "That's the drag FORCE. Power is force × speed." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "work-energy",
  minutes: 30,
  objective: "Compute work as F·d, apply the work–energy theorem and conservation of mechanical energy, and relate power to force and speed.",
  stages: [
    {
      kind: "motivation",
      title: "Skip the details of the path",
      body: md`How fast is a roller coaster at the bottom of a drop? Solving $F = ma$ along every twist of the track would be painful. Energy gives the answer in one line, because it only cares about where you start and where you end.

Energy is also the universal currency of engineering: fuel burned in an engine, power to push a car through air, heat carried by a coolant. The same bookkeeping, extended to heat, becomes [[first-law-thermo|the first law of thermodynamics]].`,
    },
    {
      kind: "intuition",
      title: "Work is energy transferred by a force",
      body: md`Push a box along the floor and you transfer energy to it. How much? The force times the distance moved *in the direction of the force*. A force perpendicular to the motion (like the normal force, or gravity on a satellite in a circular orbit) transfers nothing.

Add up the work of every force and you get the change in kinetic energy: the **work–energy theorem**, which is $F = ma$ integrated along the path.

Some forces, like gravity and springs, give back the energy you put in. Their work can be stored as **potential energy**. If only such forces act, kinetic plus potential energy stays constant. Friction and drag don't give energy back; they turn it into heat.`,
      question: {
        type: "choice",
        prompt: "You carry a heavy bag at constant height and constant speed across a room. How much work do you do on the bag (in the physics sense)?",
        options: ["Zero", "mg × distance", "Positive but small", "Negative"],
        explanation: "Your force on the bag is upward; its motion is horizontal. F·d = 0. (Your muscles still burn energy, but that's internal.)",
      },
    },
    {
      kind: "formal",
      title: "Definitions and theorems",
      body: md`**Work:** $W = \int\mathbf F\cdot d\mathbf r$; for a constant force, $W = Fd\cos\theta$.

**Kinetic energy:** $K = \tfrac12mv^2$. **Work–energy theorem:** $W_{\text{net}} = \Delta K$.

**Potential energy** (conservative forces): gravity near Earth $U = mgh$; spring $U = \tfrac12kx^2$; and $\mathbf F = -\nabla U$.

**Mechanical energy:** if only conservative forces do work, $K + U = $ constant. With friction or drag,
$$K_1 + U_1 = K_2 + U_2 + E_{\text{dissipated}}.$$

**Power:** $P = \dfrac{dW}{dt} = \mathbf F\cdot\mathbf v$, in watts.`,
    },
    {
      kind: "visualize",
      title: "Energy bars in flight",
      simId: "projectile",
      params: { v0: 20, angle: 60, h0: 10, drag: 0, vectors: 2 },
      intro: md`The bars show kinetic, potential and dissipated energy per kilogram. In vacuum, KE and PE trade back and forth while their total stays at the full bar height, $E_0$.`,
      prediction: {
        type: "choice",
        prompt: "Now add air drag. What happens to the total height of the KE + PE bars during the flight?",
        options: ["It shrinks steadily as the red drag bar grows", "It stays the same", "It grows", "It drops only at impact"],
        explanation: "Drag always opposes motion, so it does negative work the whole time, converting mechanical energy into heat in the air.",
      },
      explore: md`Compare the impact speed with and without drag. In vacuum it is exactly $\sqrt{v_0^2 + 2gh_0}$ whatever the angle. Check that against the readout.`,
    },
    {
      kind: "worked",
      title: "Worked example: a loop-the-loop",
      problem: md`A frictionless track has a vertical loop of radius $R$. From what minimum height $h$ must a cart start (from rest) to stay on the track at the top of the loop?`,
      steps: [
        { label: "Condition at the top", body: md`To stay on the track, gravity alone must at least provide the centripetal force: $mg\le mv^2/R$, so $v_{\text{top}}^2\ge gR$.` },
        { label: "Energy", body: md`$mgh = mg(2R) + \tfrac12mv_{\text{top}}^2$.` },
        { label: "Solve", body: md`$gh = 2gR + \tfrac12gR\Rightarrow h = 2.5R$.` },
      ],
      takeaway: "Energy gives speed from height; Newton's second law gives the force condition. Combine them.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "we-drop" },
    { kind: "independent", title: "On your own", templateIds: ["we-work", "we-friction", "we-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Define work, state the work–energy theorem, and say when mechanical energy is conserved.",
      keyIdeas: ["W = ∫F·dr = Fd cos θ", "W_net = ΔKE", "Conservative forces store PE: mgh, ½kx²", "KE + PE constant if only conservative forces do work", "Power P = F·v"],
      modelAnswer: md`Work is the energy transferred by a force: $\int\mathbf F\cdot d\mathbf r$, so only the component along the motion counts. The net work on a body equals its change in kinetic energy. Conservative forces like gravity and springs store work as potential energy ($mgh$, $\tfrac12kx^2$), so if only they do work, KE + PE stays constant. Friction and drag dissipate energy as heat. Power is the rate of doing work, $P = \mathbf F\cdot\mathbf v$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[bernoulli|Bernoulli's equation]] is energy conservation per unit volume along a streamline.
- [[first-law-thermo|The first law]] adds heat to the energy books.
- [[orbital-mechanics|Orbital energy]] decides whether a spacecraft stays bound or escapes.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["we-drop", "we-friction", "we-power"], count: 3, pass: 2 / 3 },
  ],
};
