import type { Lesson, ProblemTemplate } from "../types";
import { fmt, fmtPlain } from "@/lib/practice/rng";

const md = String.raw;
const G = 9.81;

export const templates: ProblemTemplate[] = [
  {
    id: "nl-fma",
    conceptId: "newtons-laws",
    kind: "standard",
    difficulty: 1,
    context: "net force and acceleration",
    generate(rng) {
      const m = rng.pick([2, 5, 1200]);
      const F = m > 100 ? rng.pick([3000, 4800]) : rng.pick([20, 30, 50]);
      const f = m > 100 ? rng.pick([600, 1200]) : rng.pick([5, 8, 10]);
      const ans = (F - f) / m;
      return {
        prompt: md`A ${m} kg ${m > 100 ? "car" : "box"} is pushed with ${F} N while friction opposes it with ${f} N. What is its acceleration?`,
        answerLabel: "a =",
        answer: { type: "numeric", value: ans, unit: "m/s^2", relTol: 0.005 },
        hints: ["Use the NET force: F_net = ma."],
        solution: [md`$a = \dfrac{${F} - ${f}}{${m}} = ${fmt(ans, 4)}$ m/s².`],
        misconceptions: [{ value: F / m, errorType: "conceptual" as const, message: "Subtract the friction: only the net force accelerates the body." }],
      };
    },
  },
  {
    id: "nl-incline",
    conceptId: "newtons-laws",
    kind: "standard",
    difficulty: 2,
    context: "sliding down a slope",
    generate(rng) {
      const ang = rng.pick([30, 35, 40]);
      const mu = rng.pick([0.1, 0.2, 0.3]);
      const th = (ang * Math.PI) / 180;
      const ans = G * (Math.sin(th) - mu * Math.cos(th));
      return {
        prompt: md`A block slides down a ${ang}° slope with kinetic friction coefficient $\mu_k = ${mu}$. What is its acceleration down the slope?`,
        answerLabel: "a =",
        answer: { type: "numeric", value: ans, unit: "m/s^2", relTol: 0.005 },
        hints: [md`Along the slope: $mg\sin\theta - \mu_kN = ma$.`, md`Perpendicular: $N = mg\cos\theta$. The mass cancels.`],
        solution: [md`$a = g(\sin${ang}° - ${mu}\cos${ang}°) = 9.81(${fmt(Math.sin(th), 4)} - ${fmt(mu * Math.cos(th), 4)}) = ${fmt(ans, 4)}$ m/s².`],
        misconceptions: [
          { value: G * (Math.sin(th) - mu * Math.sin(th)), errorType: "conceptual" as const, message: "The normal force is mg cos θ, not mg sin θ." },
          { value: G * (Math.cos(th) - mu * Math.sin(th)), errorType: "conceptual" as const, message: "The component of gravity along the slope is mg sin θ." },
          { value: G * Math.sin(th), errorType: "conceptual" as const, message: "Include friction." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "nl-elevator",
    conceptId: "newtons-laws",
    kind: "standard",
    difficulty: 2,
    context: "apparent weight in a lift",
    generate(rng) {
      const m = rng.pick([60, 70, 80]);
      const a = rng.pick([1.5, 2, -1.5, -2]);
      const ans = m * (G + a);
      return {
        prompt: md`A ${m} kg person stands on bathroom scales in a lift that is accelerating ${a > 0 ? "upward" : "downward"} at ${Math.abs(a)} m/s². What force do the scales read?`,
        answerLabel: "N =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.005 },
        hints: [md`Take up as positive: $N - mg = ma$.`],
        solution: [md`$N = m(g + a) = ${m}(9.81 ${a > 0 ? "+" : "-"} ${Math.abs(a)}) = ${fmt(ans, 4)}$ N.`, a > 0 ? "They feel heavier: the floor must push harder to accelerate them upward." : "They feel lighter: the floor pushes less than their weight."],
        misconceptions: [
          { value: m * G, errorType: "conceptual" as const, message: "The scales read the normal force, which changes when the lift accelerates." },
          { value: m * (G - a), errorType: "sign" as const, message: "Upward acceleration needs N > mg." },
        ].filter((x) => Math.abs(x.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "nl-concept",
    conceptId: "newtons-laws",
    kind: "conceptual",
    difficulty: 1,
    context: "the three laws",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A horse pulls a cart. By Newton's third law the cart pulls back on the horse equally. So how do they move?",
          options: ["The horse pushes backward on the ground; the ground's forward push on the horse exceeds the cart's pull", "They can't move", "The horse's force is slightly larger", "Third-law pairs act on the same body and cancel"],
          fb: ["Right: third-law pairs act on DIFFERENT bodies. Whether the horse accelerates depends on all forces acting on the horse.", "They can, because the pair acts on different objects.", "Third-law forces are exactly equal.", "Third-law pairs always act on different bodies, so they never cancel each other."],
        },
        {
          prompt: "A spacecraft coasts with its engines off, far from any planet. What happens to its velocity?",
          options: ["It stays constant", "It slowly decreases", "It decreases to zero", "It increases"],
          fb: ["Right: the first law. With no net force, there's no acceleration.", "Nothing is slowing it down.", "Motion doesn't need a force to continue.", "Nothing is pushing it."],
        },
        {
          prompt: "A car moves at constant speed in a straight line on a level road. The net force on it is:",
          options: ["Zero: the engine's drive force balances drag and rolling resistance", "Forward, equal to the engine force", "Backward", "Equal to its weight"],
          fb: ["Right: constant velocity means zero acceleration, so zero net force.", "The engine force is balanced by resistances.", "A backward net force would slow it.", "Weight is balanced by the road's normal force."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Draw a free-body diagram for ONE object."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "nl-thrust",
    conceptId: "newtons-laws",
    kind: "transfer",
    difficulty: 2,
    context: "rocket liftoff",
    alsoExercises: ["kinematics"],
    generate(rng) {
      const m = rng.pick([5e5, 1.2e6, 2.8e6]);
      const twr = rng.pick([1.2, 1.3, 1.5]);
      const T = twr * m * G;
      const ans = T / m - G;
      return {
        prompt: md`A rocket of mass $${fmt(m, 3)}$ kg lifts off with thrust ${fmtPlain(T / 1e6, 4)} MN. What is its initial upward acceleration?`,
        answerLabel: "a =",
        answer: { type: "numeric", value: ans, unit: "m/s^2", relTol: 0.01 },
        hints: [md`$T - mg = ma$.`],
        solution: [md`$a = T/m - g = ${fmt(T / m, 4)} - 9.81 = ${fmt(ans, 3)}$ m/s². A thrust-to-weight ratio of ${twr} leaves only ${fmt((twr - 1) * 100, 2)}% of g as acceleration at liftoff; it grows as propellant burns off.`],
        misconceptions: [{ value: T / m, errorType: "conceptual", message: "Weight acts too: subtract g." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "newtons-laws",
  minutes: 30,
  objective: "Apply Newton's three laws with free-body diagrams, including weight, normal, friction and applied forces.",
  stages: [
    {
      kind: "motivation",
      title: "From description to cause",
      body: md`[[kinematics|Kinematics]] describes motion; Newton's laws explain it. Three short statements, published in 1687, are enough to predict the motion of a cricket ball, a car on a hill, a rocket and, as you'll see in fluid dynamics, every parcel of air flowing over a wing. The [[navier-stokes|Navier–Stokes equations]] are simply $\mathbf F = m\mathbf a$ for a fluid.`,
    },
    {
      kind: "intuition",
      title: "Forces change motion; they don't sustain it",
      body: md`Everyday experience suggests that things stop unless you keep pushing. Newton saw that this is because of friction. Without it, a moving object would keep moving forever: the **first law**.

What a force does is *change* the velocity. The bigger the force and the smaller the mass, the faster the change: the **second law**, $\mathbf F_{\text{net}} = m\mathbf a$.

And forces come in pairs: if you push on a wall, it pushes back on you just as hard. These two forces act on *different* objects, which is why they don't cancel: the **third law**.

The working method is the free-body diagram: isolate one object, draw every force on it, add them as vectors, and set the sum to $m\mathbf a$.`,
      question: {
        type: "choice",
        prompt: "A book rests on a table. The reaction to the Earth's gravitational pull on the book is:",
        options: ["The book's gravitational pull on the Earth", "The table's normal force on the book", "The book's push on the table", "Friction"],
        explanation: "Third-law pairs are the same type of force between the same two bodies. The normal force balances the weight, but that's the first law applied to one body, not a third-law pair.",
      },
    },
    {
      kind: "formal",
      title: "The laws and common forces",
      body: md`1. **Inertia:** if $\sum\mathbf F = 0$, velocity is constant.
2. **Second law:** $\sum\mathbf F = m\mathbf a$ (more generally $\sum\mathbf F = d\mathbf p/dt$).
3. **Action–reaction:** $\mathbf F_{AB} = -\mathbf F_{BA}$.

| Force | Magnitude | Direction |
|---|---|---|
| Weight | $mg$ | down |
| Normal | whatever prevents penetration | perpendicular to surface |
| Static friction | up to $\mu_sN$ | opposes impending slip |
| Kinetic friction | $\mu_kN$ | opposes sliding |
| Tension | same along a light rope | along the rope |

**On an incline** at angle $\theta$, resolve along and perpendicular to the slope: $N = mg\cos\theta$, gravity along the slope is $mg\sin\theta$. A block stays put if $\tan\theta\le\mu_s$.`,
    },
    {
      kind: "visualize",
      title: "A block on a slope",
      simId: "incline",
      params: { angle: 15, m: 5, F: 0, mus: 0.3, muk: 0.2 },
      intro: md`Forces are drawn to scale. At 15° the block is held by static friction: the friction arrow exactly cancels gravity's pull along the slope.`,
      prediction: {
        type: "choice",
        prompt: "With μs = 0.3, at roughly what angle will the block start to slide?",
        options: ["About 17°", "About 30°", "About 45°", "It never will"],
        explanation: "Sliding starts when tan θ = μs: θ = arctan 0.3 ≈ 16.7°. The mass cancels out.",
      },
      explore: md`Increase the angle past the threshold, then try to hold the block still with the applied force. Can you make it slide *up* the slope? How much force does that need compared with stopping it sliding down?`,
    },
    {
      kind: "worked",
      title: "Worked example: two blocks and a pulley",
      problem: md`A 4 kg block on a frictionless table is tied by a light rope over a pulley to a hanging 1 kg block. Find the acceleration and the rope tension.`,
      steps: [
        { label: "Free-body diagrams", body: md`Table block: $T = 4a$. Hanging block (down positive): $1\cdot g - T = 1\cdot a$.` },
        { label: "Add", body: md`$g = 5a\Rightarrow a = 9.81/5 = 1.96$ m/s².` },
        { label: "Tension", body: md`$T = 4a = 7.85$ N, less than the hanging block's weight 9.81 N, as it must be for that block to accelerate down.` },
      ],
      takeaway: "One free-body diagram per object; connect them through shared quantities (same rope tension, same acceleration).",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "nl-incline" },
    { kind: "independent", title: "On your own", templateIds: ["nl-fma", "nl-elevator", "nl-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State Newton's three laws and describe how you'd solve a problem with a free-body diagram.",
      keyIdeas: ["No net force ⇒ constant velocity", "ΣF = ma (or dp/dt)", "Pairs: equal, opposite, on different bodies", "Isolate one body, draw all forces", "Resolve along convenient axes (e.g. along the slope)"],
      modelAnswer: md`First, a body with no net force keeps a constant velocity. Second, the net force equals mass times acceleration (rate of change of momentum). Third, forces come in equal and opposite pairs acting on different bodies. To solve a problem I isolate one object, draw every force on it, choose convenient axes (along and perpendicular to a slope), resolve the forces, and set the sum in each direction to $ma$ in that direction.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[momentum|Momentum]] rewrites the second law as $\mathbf F = d\mathbf p/dt$, which handles rockets and collisions.
- [[work-energy|Work and energy]] integrate the second law along a path.
- The [[navier-stokes|Navier–Stokes equations]] are Newton's second law for a fluid element.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["nl-fma", "nl-incline", "nl-thrust"], count: 3, pass: 2 / 3 },
  ],
};
