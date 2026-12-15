import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const G = 9.81;

export const templates: ProblemTemplate[] = [
  {
    id: "kin-suvat",
    conceptId: "kinematics",
    kind: "standard",
    difficulty: 1,
    context: "constant-acceleration motion",
    generate(rng) {
      const v = rng.pick([
        () => {
          const u = rng.pick([0, 5, 10]);
          const a = rng.pick([2, 3, 4]);
          const t = rng.pick([4, 5, 6]);
          const ans = u * t + 0.5 * a * t * t;
          return {
            prompt: md`A car starts at ${u} m/s and accelerates uniformly at ${a} m/s² for ${t} s. How far does it travel?`,
            ans,
            unit: "m",
            hints: [md`$s = ut + \tfrac12at^2$.`],
            solution: [md`$s = ${u}(${t}) + \tfrac12(${a})(${t})^2 = ${fmt(ans, 4)}$ m.`],
            mis: [{ value: u * t + a * t * t, errorType: "algebraic" as const, message: "The acceleration term is ½at², not at²." }, { value: (u + a * t) * t, errorType: "conceptual" as const, message: "Speed isn't constant at the final value: use the average speed, or s = ut + ½at²." }],
          };
        },
        () => {
          const u = rng.pick([20, 25, 30]);
          const a = rng.pick([4, 5, 6]);
          const ans = (u * u) / (2 * a);
          return {
            prompt: md`A car travelling at ${u} m/s brakes with constant deceleration ${a} m/s². What is its stopping distance?`,
            ans,
            unit: "m",
            hints: [md`$v^2 = u^2 + 2as$ with $v = 0$ and $a = -${a}$.`],
            solution: [md`$s = \dfrac{u^2}{2a} = \dfrac{${u}^2}{2\times${a}} = ${fmt(ans, 4)}$ m.`, "Stopping distance grows with the SQUARE of speed."],
            mis: [{ value: (u * u) / a, errorType: "algebraic" as const, message: "Don't forget the 2 in v² = u² + 2as." }, { value: u / a, errorType: "conceptual" as const, message: "u/a is the stopping TIME, not the distance." }],
          };
        },
      ])();
      return {
        prompt: v.prompt,
        answerLabel: "Distance =",
        answer: { type: "numeric", value: v.ans, unit: v.unit, relTol: 0.005 },
        hints: v.hints,
        solution: v.solution,
        misconceptions: v.mis.filter((m) => Math.abs(m.value - v.ans) > 1e-9),
      };
    },
  },
  {
    id: "kin-range",
    conceptId: "kinematics",
    kind: "standard",
    difficulty: 2,
    context: "projectile range",
    generate(rng) {
      const v0 = rng.pick([10, 15, 20, 25]);
      const ang = rng.pick([30, 45, 60, 20]);
      const th = (ang * Math.PI) / 180;
      const ans = (v0 * v0 * Math.sin(2 * th)) / G;
      return {
        prompt: md`A ball is launched from level ground at ${v0} m/s, ${ang}° above the horizontal. Ignoring air resistance, how far away does it land? (g = 9.81 m/s²)`,
        answerLabel: "Range =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.005 },
        hints: ["Split the velocity into components; the horizontal one stays constant.", md`Flight time $T = 2v_0\sin\theta/g$; range $= v_0\cos\theta\cdot T = v_0^2\sin2\theta/g$.`],
        solution: [md`$R = \dfrac{${v0}^2\sin${2 * ang}°}{9.81} = ${fmt(ans, 4)}$ m.`],
        misconceptions: [
          { value: (v0 * v0 * Math.sin(th)) / G, errorType: "algebraic" as const, message: "The range uses sin 2θ, from 2 sin θ cos θ." },
          { value: (v0 * v0) / G, errorType: "conceptual" as const, message: "v₀²/g is the maximum range, reached only at 45°." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "kin-cliff",
    conceptId: "kinematics",
    kind: "standard",
    difficulty: 2,
    context: "horizontal launch from a height",
    generate(rng) {
      const h = rng.pick([5, 20, 45, 80]);
      const u = rng.pick([3, 6, 10]);
      const t = Math.sqrt((2 * h) / G);
      const ans = u * t;
      return {
        prompt: md`A stone is thrown horizontally at ${u} m/s from the top of a ${h} m cliff. How far from the base of the cliff does it land?`,
        answerLabel: "Distance =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.005 },
        hints: ["Vertical and horizontal motions are independent.", md`Fall time from $h = \tfrac12gt^2$.`],
        solution: [md`$t = \sqrt{2h/g} = \sqrt{2(${h})/9.81} = ${fmt(t, 4)}$ s; $x = ut = ${fmt(ans, 4)}$ m.`],
        misconceptions: [{ value: u * Math.sqrt(h / G), errorType: "algebraic" as const, message: "h = ½gt² gives t = √(2h/g)." }],
      };
    },
  },
  {
    id: "kin-concept",
    conceptId: "kinematics",
    kind: "conceptual",
    difficulty: 1,
    context: "velocity and acceleration",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "At the top of its flight, a projectile (no air resistance) has:",
          options: ["Zero vertical velocity but acceleration g downward", "Zero velocity and zero acceleration", "Zero acceleration", "Maximum speed"],
          fb: ["Right: gravity never switches off, and the horizontal velocity is unchanged.", "The horizontal velocity is still there, and gravity still acts.", "Acceleration is g throughout the flight.", "Speed is smallest at the top."],
        },
        {
          prompt: "A ball dropped and a ball thrown horizontally from the same height at the same moment:",
          options: ["Hit the ground at the same time", "The dropped one lands first", "The thrown one lands first", "It depends on the throwing speed"],
          fb: ["Right: vertical motion is independent of horizontal motion.", "Both start with zero vertical velocity and the same g.", "Horizontal speed doesn't change the fall.", "Horizontal speed affects only where it lands."],
        },
        {
          prompt: "The slope of a velocity–time graph is:",
          options: ["Acceleration", "Displacement", "Speed", "Jerk"],
          fb: ["Right: a = dv/dt. The AREA under it is the displacement.", "Displacement is the area under v–t.", "Speed is |v|, read directly off the graph.", "Jerk is the slope of the acceleration graph."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["v = dx/dt and a = dv/dt; horizontal and vertical motions separate."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "kin-runway",
    conceptId: "kinematics",
    kind: "transfer",
    difficulty: 2,
    context: "takeoff run of an aircraft",
    alsoExercises: ["rate-of-change"],
    generate(rng) {
      const vto = rng.pick([60, 70, 80]);
      const a = rng.pick([2, 2.5, 3]);
      const ans = (vto * vto) / (2 * a);
      return {
        prompt: md`An airliner needs ${vto} m/s to lift off. Its engines give a roughly constant acceleration of ${a} m/s² along the runway. What minimum runway length does it need (from rest)?`,
        answerLabel: "Length =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.005 },
        hints: [md`$v^2 = 2as$ from rest.`],
        solution: [md`$s = \dfrac{v^2}{2a} = \dfrac{${vto}^2}{2\times${a}} = ${fmt(ans, 4)}$ m, about ${fmt(ans / 1000, 2)} km (real runways add a safety margin for an aborted takeoff).`],
        misconceptions: [{ value: (vto * vto) / a, errorType: "algebraic", message: "v² = 2as: divide by 2a." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "kinematics",
  minutes: 30,
  objective: "Describe motion with displacement, velocity and acceleration; use the constant-acceleration equations; analyse projectile motion by splitting it into components.",
  stages: [
    {
      kind: "motivation",
      title: "Describing motion before explaining it",
      body: md`Before Newton could explain *why* things move, Galileo had to describe *how* they move. That description, kinematics, is still the first step in every mechanics problem: a car braking, a ball in flight, an aircraft rolling down a runway, a satellite in orbit.

Its tools are three linked quantities, position, velocity and acceleration, and one powerful trick: split 2D motion into independent horizontal and vertical parts.`,
    },
    {
      kind: "intuition",
      title: "Each is the rate of change of the last",
      body: md`Velocity is how fast position changes; acceleration is how fast velocity changes:
$$v = \frac{dx}{dt},\qquad a = \frac{dv}{dt}.$$
Going the other way, displacement is the area under the velocity graph, and velocity change is the area under the acceleration graph.

When acceleration is constant, the velocity graph is a straight line, so the area under it is a trapezoid. Everything else follows.

For projectiles: gravity pulls straight down, so the **horizontal velocity never changes** while the vertical velocity changes at $g$. Two simple 1D problems, sharing only the time.`,
      question: {
        type: "choice",
        prompt: "A car's velocity rises steadily from 0 to 20 m/s in 10 s. How far does it go?",
        options: ["100 m", "200 m", "20 m", "400 m"],
        explanation: "The area under the v–t line is a triangle: ½ × 10 × 20 = 100 m. Equivalently, average speed 10 m/s × 10 s.",
      },
    },
    {
      kind: "formal",
      title: "The constant-acceleration equations",
      body: md`With initial velocity $u$, constant acceleration $a$, time $t$, displacement $s$ and final velocity $v$:

| Equation | Missing |
|---|---|
| $v = u + at$ | $s$ |
| $s = ut + \tfrac12at^2$ | $v$ |
| $v^2 = u^2 + 2as$ | $t$ |
| $s = \tfrac12(u + v)t$ | $a$ |

**Projectiles** (no air resistance, launch speed $v_0$ at angle $\theta$):
$$x = v_0\cos\theta\,t,\qquad y = h_0 + v_0\sin\theta\,t - \tfrac12gt^2.$$
From level ground: time of flight $T = \dfrac{2v_0\sin\theta}{g}$, maximum height $H = \dfrac{v_0^2\sin^2\theta}{2g}$, range $R = \dfrac{v_0^2\sin2\theta}{g}$, which is largest at 45°.

In vectors: $\mathbf r(t) = \mathbf r_0 + \mathbf v_0t + \tfrac12\mathbf at^2$.`,
    },
    {
      kind: "visualize",
      title: "Launch a projectile",
      simId: "projectile",
      params: { v0: 20, angle: 45, h0: 0, drag: 0, vectors: 1 },
      intro: md`Watch the velocity components: the blue horizontal arrow never changes; the green vertical one shrinks, flips, and grows.`,
      prediction: {
        type: "choice",
        prompt: "Keeping the speed fixed, which other angle gives the same range as 30°?",
        options: ["60°", "45°", "15°", "None"],
        explanation: "sin 2θ is the same for θ and 90° − θ: sin 60° = sin 120°. The high shot spends longer in the air but moves more slowly sideways.",
      },
      explore: md`Turn on air drag. The path is no longer symmetric, it comes down more steeply than it went up, and the best angle drops below 45°.`,
    },
    {
      kind: "worked",
      title: "Worked example: a kick over a bar",
      problem: md`A ball is kicked at 18 m/s, 40° above horizontal. It must clear a 3 m bar 25 m away. Does it?`,
      steps: [
        { label: "Components", body: md`$v_x = 18\cos40° = 13.79$ m/s; $v_y = 18\sin40° = 11.57$ m/s.` },
        { label: "Time to the bar", body: md`$t = 25/13.79 = 1.813$ s (horizontal motion is uniform).` },
        { label: "Height then", body: md`$y = 11.57(1.813) - \tfrac12(9.81)(1.813)^2 = 20.98 - 16.12 = 4.86$ m.` },
        { label: "Answer", body: md`4.86 m > 3 m: it clears by about 1.9 m.` },
      ],
      takeaway: "Use the horizontal motion to find the time, then the vertical motion to find the height at that time.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "kin-range" },
    { kind: "independent", title: "On your own", templateIds: ["kin-suvat", "kin-cliff", "kin-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How are position, velocity and acceleration related, and how do you solve a projectile problem?",
      keyIdeas: ["v = dx/dt, a = dv/dt", "Areas under graphs give the reverse", "Constant-a equations: v = u + at, s = ut + ½at², v² = u² + 2as", "Projectile: constant horizontal velocity, vertical acceleration −g", "Time links the two directions"],
      modelAnswer: md`Velocity is the rate of change of position and acceleration the rate of change of velocity; areas under the graphs go the other way. With constant acceleration, $v = u + at$, $s = ut + \tfrac12at^2$ and $v^2 = u^2 + 2as$. A projectile without drag has constant horizontal velocity and vertical acceleration $-g$, so I split the launch velocity into components, solve one direction for the time, and use that time in the other direction.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[newtons-laws|Newton's laws]] explain where accelerations come from.
- [[orbital-mechanics|Orbits]] are projectiles that fall around the Earth instead of into it.
- In a fluid, following a particle's acceleration requires the [[material-derivative|material derivative]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["kin-suvat", "kin-range", "kin-runway"], count: 3, pass: 2 / 3 },
  ],
};
