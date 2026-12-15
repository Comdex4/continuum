import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const RHO = 1000;

export const templates: ProblemTemplate[] = [
  {
    id: "mcv-plate",
    conceptId: "momentum-control-volume",
    kind: "standard",
    difficulty: 2,
    context: "jet on a flat plate",
    generate(rng) {
      const V = rng.pick([10, 15, 20]);
      const d = rng.pick([2, 3, 5]);
      const A = Math.PI * (d / 200) ** 2;
      const ans = RHO * A * V * V;
      return {
        prompt: md`A water jet of diameter ${d} cm and speed ${V} m/s strikes a fixed flat plate perpendicular to it and spreads out sideways. What force does it exert on the plate?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.01 },
        hints: [md`$F = \dot m(V_{\text{in}} - V_{\text{out},x})$ with $\dot m = \rho AV$ and $V_{\text{out},x} = 0$.`],
        solution: [md`$A = \pi(${d / 200})^2 = ${fmt(A, 4)}$ m²; $\dot m = ${fmt(RHO * A * V, 4)}$ kg/s; $F = \dot mV = \rho AV^2 = ${fmt(ans, 4)}$ N.`],
        misconceptions: [
          { value: RHO * A * V, errorType: "conceptual" as const, message: "That's the mass flow rate. Force = ṁ × velocity change." },
          { value: 0.5 * RHO * A * V * V, errorType: "conceptual" as const, message: "That's the dynamic pressure times area. The momentum balance gives ρAV²." },
          { value: RHO * Math.PI * (d / 100) ** 2 * V * V, errorType: "algebraic" as const, message: "Use the radius, d/2, in πr²." },
        ],
      };
    },
  },
  {
    id: "mcv-vane",
    conceptId: "momentum-control-volume",
    kind: "standard",
    difficulty: 3,
    context: "jet turned by a vane",
    generate(rng) {
      const mdot = rng.pick([5, 10, 20]);
      const V = rng.pick([10, 20, 30]);
      const th = rng.pick([60, 120, 150, 180]);
      const ans = mdot * V * (1 - Math.cos((th * Math.PI) / 180));
      return {
        prompt: md`A jet carrying ${mdot} kg/s at ${V} m/s is turned through ${th}° by a fixed, frictionless vane. What is the force on the vane in the original jet direction?`,
        answerLabel: "F_x =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.005 },
        hints: [md`Speed is unchanged on a frictionless vane; only direction changes.`, md`$F_x = \dot m V(1 - \cos\theta)$.`],
        solution: [md`$F_x = ${mdot}\times${V}(1 - \cos${th}°) = ${fmt(ans, 4)}$ N.`, th === 180 ? "Turning the jet right round gives twice the flat-plate force: the principle of the Pelton wheel." : "The more the jet is turned back, the larger the force."],
        misconceptions: [
          { value: mdot * V * Math.cos((th * Math.PI) / 180), errorType: "conceptual" as const, message: "Use the CHANGE in x-velocity: V − V cos θ." },
          { value: mdot * V, errorType: "conceptual" as const, message: "That's the flat-plate (90°) result; the turning angle matters." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "mcv-nozzle",
    conceptId: "momentum-control-volume",
    kind: "standard",
    difficulty: 3,
    context: "force on a nozzle",
    generate(rng) {
      const D1 = rng.pick([0.1, 0.08]);
      const D2 = rng.pick([0.03, 0.04]);
      const Q = rng.pick([0.01, 0.02]);
      const A1 = (Math.PI * D1 * D1) / 4;
      const A2 = (Math.PI * D2 * D2) / 4;
      const V1 = Q / A1;
      const V2 = Q / A2;
      const p1 = 0.5 * RHO * (V2 * V2 - V1 * V1); // gauge, exit at atmospheric
      const ans = p1 * A1 - RHO * Q * (V2 - V1);
      return {
        prompt: md`Water flows at ${+(Q * 1000).toFixed(6)} L/s through a horizontal nozzle from a ${+(D1 * 100).toFixed(6)} cm pipe to a ${+(D2 * 100).toFixed(6)} cm free jet. The inlet gauge pressure is $p_1 = ${fmt(p1 / 1000, 4)}$ kPa (from Bernoulli). What force must the bolts at the flange supply to hold the nozzle on? (Give the magnitude.)`,
        answerLabel: "F =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.01 },
        hints: ["Control volume around the water in the nozzle. Forces in x: p₁A₁ (gauge) minus the force from the nozzle wall.", md`$p_1A_1 - F_{\text{nozzle on water}} = \dot m(V_2 - V_1)$.`],
        solution: [md`$V_1 = ${fmt(V1, 4)}$, $V_2 = ${fmt(V2, 4)}$ m/s. $p_1A_1 = ${fmt(p1 * A1, 4)}$ N, $\dot m(V_2 - V_1) = ${fmt(RHO * Q * (V2 - V1), 4)}$ N, so $F = ${fmt(ans, 4)}$ N. The water pushes the nozzle forward; the bolts must hold it back.`],
        misconceptions: [
          { value: p1 * A1, errorType: "conceptual" as const, message: "Include the momentum change of the water." },
          { value: RHO * Q * (V2 - V1), errorType: "conceptual" as const, message: "Include the pressure force at the inlet." },
        ],
      };
    },
  },
  {
    id: "mcv-concept",
    conceptId: "momentum-control-volume",
    kind: "conceptual",
    difficulty: 2,
    context: "the momentum equation for a control volume",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why is a control-volume analysis so useful for forces on nozzles, bends and engines?",
          options: ["You only need the flow at the inlets and outlets, not the details inside", "It makes the flow inviscid", "It ignores pressure forces", "It works only for steady flow with no forces"],
          fb: ["Right: the messy interior is summarised by what crosses the boundary.", "Viscosity can be present inside; its effect shows up in the boundary values.", "Pressure forces on the boundary are included.", "It's exactly how we compute forces."],
        },
        {
          prompt: "A water jet hits a cart's vane, and the cart moves away at speed u. The force on the vane depends on:",
          options: ["The relative speed V − u, squared", "V² only", "u² only", "V − u, not squared"],
          fb: ["Right: both the mass flow reaching the vane and the velocity change are proportional to V − u.", "The vane is running away, so less water reaches it, more slowly.", "The jet speed matters most.", "Mass flow and velocity change each bring a factor of V − u."],
        },
        {
          prompt: "In the steady momentum equation ΣF = Σṁ V_out − Σṁ V_in, the velocities are:",
          options: ["Vectors: direction matters", "Speeds only", "Always perpendicular", "Measured relative to the ground only"],
          fb: ["Right: write it once for each component.", "A 180° turn changes momentum even with the same speed.", "No such restriction.", "For a moving control volume use velocities relative to it."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Net force = momentum flux out − momentum flux in, as vectors."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "mcv-rocket",
    conceptId: "momentum-control-volume",
    kind: "transfer",
    difficulty: 3,
    context: "rocket thrust with pressure term",
    alsoExercises: ["momentum"],
    generate(rng) {
      const mdot = rng.pick([250, 1000, 2500]);
      const Ve = rng.pick([2500, 3000, 3500]);
      const Ae = rng.pick([0.8, 1.2, 4]);
      const pe = rng.pick([70, 90, 120]); // kPa
      const pa = 101.3;
      const ans = mdot * Ve + (pe - pa) * 1000 * Ae;
      return {
        prompt: md`A rocket engine expels ${mdot} kg/s of exhaust at ${Ve} m/s relative to the nozzle. The exit area is ${Ae} m² and the exit pressure is ${pe} kPa, with ambient pressure 101.3 kPa. What is the thrust?`,
        answerLabel: "Thrust =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.005 },
        hints: [md`$F = \dot mV_e + (p_e - p_a)A_e$.`],
        solution: [md`Momentum thrust $${fmt(mdot * Ve, 4)}$ N; pressure thrust $(${pe} - 101.3)\times1000\times${Ae} = ${fmt((pe - pa) * 1000 * Ae, 4)}$ N; total $${fmt(ans, 4)}$ N.`, pe < pa ? "The nozzle is over-expanded at this altitude: the pressure term reduces thrust." : "Under-expanded: the extra exit pressure adds a little thrust."],
        misconceptions: [{ value: mdot * Ve, errorType: "conceptual", message: "Include the pressure thrust (p_e − p_a)A_e." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "momentum-control-volume",
  minutes: 35,
  objective: "Apply the control-volume momentum equation to find forces from jets, vanes, nozzles and engines.",
  stages: [
    {
      kind: "motivation",
      title: "Forces without solving the flow",
      body: md`How hard must the bolts hold a fire-hose nozzle? What thrust does a jet engine produce? What load does a pipe bend put on its supports? You could try to solve the full flow inside, but there's a much faster route: draw a box around the region and count the momentum going in and out. This is the [[momentum|momentum principle]] applied to a flowing fluid.`,
    },
    {
      kind: "intuition",
      title: "Momentum flows through the walls",
      body: md`A steady jet carries momentum across any surface it crosses: every second, $\dot m$ kilograms pass, each with velocity $\mathbf V$, so the **momentum flux** is $\dot m\mathbf V$.

Draw a control volume (CV). In steady flow, the momentum inside doesn't change, so if more momentum leaves than enters, something must be pushing the fluid: the walls, the pressure on the boundary, or gravity.

$$\sum\mathbf F_{\text{on fluid}} = \sum_{\text{out}}\dot m\mathbf V - \sum_{\text{in}}\dot m\mathbf V.$$

Then use Newton's third law: the fluid pushes back on the walls with the opposite force.`,
      question: {
        type: "choice",
        prompt: "A jet is turned right round (180°) by a frictionless bucket. Compared with hitting a flat plate, the force is:",
        options: ["Twice as large", "The same", "Half as large", "Zero"],
        explanation: "Flat plate: x-velocity goes from V to 0, change V. Bucket: from V to −V, change 2V. Same mass flow, double the force.",
      },
    },
    {
      kind: "formal",
      title: "The momentum equation",
      body: md`For a fixed control volume:
$$\sum\mathbf F = \frac{d}{dt}\iiint_{CV}\rho\mathbf V\,dV + \oiint_{CS}\rho\mathbf V(\mathbf V\cdot\hat{\mathbf n})\,dA.$$
For steady flow with uniform inlets and outlets:
$$\sum\mathbf F = \sum_{\text{out}}\dot m\mathbf V - \sum_{\text{in}}\dot m\mathbf V,$$
where $\sum\mathbf F$ includes **pressure forces** on the control surface ($-p\hat{\mathbf n}A$, gauge pressure is fine if atmospheric acts all round), **wall forces**, and **body forces** (weight).

**Recipe:** choose the CV to cut through where you know the flow; use continuity for velocities and Bernoulli or data for pressures; write the equation for each component; then flip the sign for the force on the solid.

**Moving CV** (vane at speed $u$): use velocities relative to the CV, so $\dot m = \rho A(V - u)$.`,
    },
    {
      kind: "visualize",
      title: "Turn a jet",
      simId: "jet",
      params: { V: 15, d: 3, theta: 90, u: 0 },
      intro: md`A water jet hits a vane inside a dashed control volume. The arrows show the force the fluid exerts on the vane.`,
      prediction: {
        type: "choice",
        prompt: "Change θ from 90° to 180°. What happens to Fx?",
        options: ["It doubles", "It stays the same", "It falls to zero", "It quadruples"],
        explanation: "Fx = ṁV(1 − cos θ): 1 at 90°, 2 at 180°.",
      },
      explore: md`Let the vane move away from the jet. Force falls as $(V - u)^2$, while power $F_xu$ rises then falls. Find the speed that maximises power for a single moving vane (it's $u = V/3$).`,
    },
    {
      kind: "worked",
      title: "Worked example: a pipe bend",
      problem: md`Water flows at 0.05 m³/s through a horizontal 90° bend of diameter 0.15 m. Gauge pressure is 150 kPa at both ends (losses neglected). Find the force on the bend.`,
      steps: [
        { label: "Velocity", body: md`$A = 0.01767$ m², $V = 2.83$ m/s, $\dot m = 50$ kg/s.` },
        { label: "x-direction (inflow)", body: md`$p_1A - F_x = 0 - \dot mV\Rightarrow F_x = p_1A + \dot mV = 2651 + 141 = 2792$ N (wall on fluid, against the flow).` },
        { label: "y-direction (outflow)", body: md`$F_y - p_2A = \dot mV - 0\Rightarrow F_y = 2792$ N.` },
        { label: "On the bend", body: md`The fluid pushes the bend with $\sqrt{2}\times2792\approx3950$ N, outward at 45°. Notice the pressure terms dominate: that's why bends need thrust blocks.` },
      ],
      takeaway: "Include pressure forces at the cuts; they're often bigger than the momentum terms.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "mcv-plate" },
    { kind: "independent", title: "On your own", templateIds: ["mcv-vane", "mcv-nozzle", "mcv-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the steady control-volume momentum equation and describe how you'd use it to find a force on a device.",
      keyIdeas: ["ΣF = Σṁ V_out − Σṁ V_in (vectors)", "ΣF includes pressure, wall and body forces", "Choose the CV where the flow is known", "Component by component", "Force on device = minus force on fluid"],
      modelAnswer: md`In steady flow, the net force on the fluid in a control volume equals the momentum flux out minus the momentum flux in, $\sum\mathbf F = \sum\dot m\mathbf V_{\text{out}} - \sum\dot m\mathbf V_{\text{in}}$, as vectors. The net force includes pressure on the cuts, the force from walls, and weight. I draw the CV through places where I know velocity and pressure, use continuity and Bernoulli to fill in values, write the equation for each component, solve for the wall force on the fluid, and reverse its sign to get the force on the device.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[euler-equations|Euler's equations]] are this balance shrunk to a point.
- Drag can be measured from the momentum deficit in a [[flow-separation|wake]].
- [[airfoil-lift|Lift]] equals the downward momentum given to the air.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["mcv-plate", "mcv-vane", "mcv-rocket"], count: 3, pass: 2 / 3 },
  ],
};
