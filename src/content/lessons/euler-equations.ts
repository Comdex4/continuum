import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const G = 9.81;

export const templates: ProblemTemplate[] = [
  {
    id: "eu-gradient",
    conceptId: "euler-equations",
    kind: "standard",
    difficulty: 2,
    context: "pressure gradient that accelerates a flow",
    generate(rng) {
      const rho = rng.pick([1000, 1.2]);
      const u = rng.pick([2, 5, 10]);
      const dudx = rng.pick([1, 2, 4]);
      const ans = -rho * u * dudx;
      return {
        prompt: md`In steady, horizontal, inviscid flow of ${rho === 1000 ? "water" : "air"} ($\rho = ${rho}$ kg/m³), the velocity at a point is $u = ${u}$ m/s and increases along the flow at $\partial u/\partial x = ${dudx}$ s⁻¹. What is $\partial p/\partial x$ there?`,
        answerLabel: "∂p/∂x =",
        answer: { type: "numeric", value: ans, unit: "Pa/m", relTol: 0.005 },
        hints: [md`Euler in x (steady, 1D, no gravity): $\rho u\dfrac{\partial u}{\partial x} = -\dfrac{\partial p}{\partial x}$.`],
        solution: [md`$\dfrac{\partial p}{\partial x} = -\rho u\dfrac{\partial u}{\partial x} = -${rho}\times${u}\times${dudx} = ${fmt(ans, 4)}$ Pa/m.`, "Pressure must fall in the direction the fluid speeds up: the pressure difference provides the push."],
        misconceptions: [
          { value: -ans, errorType: "sign" as const, message: "Fluid accelerates toward LOWER pressure: ∂p/∂x is negative here." },
          { value: -rho * dudx, errorType: "conceptual" as const, message: "Acceleration is u ∂u/∂x: include the local speed." },
        ],
      };
    },
  },
  {
    id: "eu-curvature",
    conceptId: "euler-equations",
    kind: "standard",
    difficulty: 3,
    context: "pressure across curved streamlines",
    generate(rng) {
      const rho = rng.pick([1.2, 1000]);
      const V = rng.pick([10, 20, 3]);
      const R = rng.pick([0.5, 1, 2]);
      const ans = (rho * V * V) / R;
      return {
        prompt: md`A ${rho === 1000 ? "water" : "air"} stream ($\rho = ${rho}$ kg/m³) follows a curved path of radius ${R} m at ${V} m/s. What is the pressure gradient across the streamlines, $\partial p/\partial r$ (positive means pressure rises away from the centre of curvature)?`,
        answerLabel: "∂p/∂r =",
        answer: { type: "numeric", value: ans, unit: "Pa/m", relTol: 0.005 },
        hints: [md`Normal-direction Euler: $\dfrac{\partial p}{\partial r} = \dfrac{\rho V^2}{R}$ (neglecting gravity).`],
        solution: [md`$\partial p/\partial r = ${rho}\times${V}^2/${R} = ${fmt(ans, 4)}$ Pa/m.`, "Pressure is lower on the inside of a bend. That's why streamlines curve around the low pressure on top of a wing."],
        misconceptions: [
          { value: -ans, errorType: "sign" as const, message: "Pressure must push the fluid INWARD, so it increases outward." },
          { value: (rho * V) / R, errorType: "algebraic" as const, message: "Centripetal acceleration is V²/R." },
        ],
      };
    },
  },
  {
    id: "eu-bernoulli",
    conceptId: "euler-equations",
    kind: "standard",
    difficulty: 2,
    context: "integrating Euler along a streamline",
    generate(rng) {
      const p1 = rng.pick([200, 150, 300]);
      const V1 = rng.pick([2, 3]);
      const V2 = rng.pick([6, 8, 10]);
      const dz = rng.pick([0, 2, -3]);
      const ans = p1 - (0.5 * 1000 * (V2 * V2 - V1 * V1)) / 1000 - (1000 * G * dz) / 1000;
      return {
        prompt: md`Water flows steadily and frictionlessly along a streamline from point 1 ($p_1 = ${p1}$ kPa, $V_1 = ${V1}$ m/s) to point 2 ($V_2 = ${V2}$ m/s), which is ${dz === 0 ? "at the same height" : dz > 0 ? `${dz} m higher` : `${-dz} m lower`}. Find $p_2$.`,
        answerLabel: "p₂ =",
        answer: { type: "numeric", value: ans, unit: "kPa", relTol: 0.005 },
        hints: [md`Integrating Euler along a streamline gives Bernoulli: $p + \tfrac12\rho V^2 + \rho gz$ is constant.`],
        solution: [md`$p_2 = ${p1} - \tfrac12(1000)(${V2}^2 - ${V1}^2)/1000 - 1000(9.81)(${dz})/1000 = ${fmt(ans, 4)}$ kPa.`],
        misconceptions: [
          { value: p1 + (0.5 * 1000 * (V2 * V2 - V1 * V1)) / 1000 - (1000 * G * dz) / 1000, errorType: "sign" as const, message: "Faster flow means LOWER pressure." },
          { value: p1 - (0.5 * 1000 * (V2 * V2 - V1 * V1)) / 1000 + (1000 * G * dz) / 1000, errorType: "sign" as const, message: "Climbing costs pressure: subtract ρgΔz." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "eu-concept",
    conceptId: "euler-equations",
    kind: "conceptual",
    difficulty: 2,
    context: "what Euler's equations include",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Euler's equations are Navier–Stokes with:",
          options: ["Viscosity set to zero", "Pressure set to zero", "Density set to zero", "The convective term removed"],
          fb: ["Right: ρ Du/Dt = −∇p + ρg. They can't satisfy no-slip at walls.", "Pressure is the main driving force.", "Density multiplies the acceleration.", "The convective acceleration is still there; it's what makes them nonlinear."],
        },
        {
          prompt: "Euler's equations predict zero drag on a smooth body in steady flow (d'Alembert's paradox). Why is this wrong in reality?",
          options: ["Viscosity creates a boundary layer that separates, so pressure doesn't recover behind the body", "Real fluids are compressible", "Gravity acts on the fluid", "The body accelerates the fluid"],
          fb: ["Right: in a thin layer near the wall viscosity can never be neglected (Prandtl, 1904).", "Even incompressible water exerts drag.", "Gravity gives buoyancy, not drag.", "Potential flow already accelerates fluid around the body."],
        },
        {
          prompt: "Across curved streamlines, pressure is:",
          options: ["Higher on the outside of the curve", "Higher on the inside", "Uniform", "Zero"],
          fb: ["Right: the pressure difference supplies the centripetal force, ∂p/∂n = ρV²/R.", "The fluid must be pushed toward the centre of curvature.", "A uniform pressure couldn't bend the path.", "Absolute pressure is never zero in a liquid that isn't cavitating."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["ρ Du/Dt = −∇p + ρg: acceleration is driven by pressure gradients and gravity."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "eu-tank",
    conceptId: "euler-equations",
    kind: "transfer",
    difficulty: 3,
    context: "accelerating tank of liquid",
    alsoExercises: ["hydrostatic-pressure"],
    generate(rng) {
      const a = rng.pick([2, 3, 4.9]);
      const ans = (Math.atan(a / G) * 180) / Math.PI;
      return {
        prompt: md`An open tank of water on a truck accelerates forward at ${a} m/s². Once the water moves as a rigid body, at what angle to the horizontal does its free surface tilt?`,
        answerLabel: "Angle =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.005 },
        hints: [md`Euler with $D\mathbf u/Dt = (a, 0)$: $\partial p/\partial x = -\rho a$, $\partial p/\partial z = -\rho g$.`, "The free surface is a line of constant p: slope dz/dx = −a/g."],
        solution: [md`$\tan\theta = a/g = ${a}/9.81$, so $\theta = ${fmt(ans, 4)}$°, sloping down toward the front.`],
        misconceptions: [{ value: (Math.atan(G / a) * 180) / Math.PI, errorType: "algebraic", message: "tan θ = a/g (horizontal over vertical acceleration)." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "euler-equations",
  minutes: 35,
  objective: "Write Euler's equations for inviscid flow, interpret them along and across streamlines, and derive Bernoulli's equation from them.",
  stages: [
    {
      kind: "motivation",
      title: "F = ma for a frictionless fluid",
      body: md`Leonhard Euler wrote down the equations of fluid motion in 1757, a century before viscosity was added. They are still the workhorse for high-speed aerodynamics, where viscosity matters only in thin layers near surfaces, and they contain [[bernoulli|Bernoulli's equation]], wave propagation and [[shock-waves|shock waves]] as special cases.`,
    },
    {
      kind: "intuition",
      title: "Pressure differences push, gravity pulls",
      body: md`Take a small fluid parcel. With no viscosity, only two things can accelerate it: the pressure being higher on one side than the other, and gravity. The parcel's acceleration is the [[material-derivative|material derivative]] of velocity:
$$\rho\frac{D\mathbf u}{Dt} = -\nabla p + \rho\mathbf g.$$

Along a streamline, this says fluid speeds up where pressure falls. Integrate it and you get Bernoulli.

Across a streamline, it says that to bend a flow you need a pressure difference: higher pressure on the outside of the curve. That's how the flow around a wing produces low pressure on top.`,
      question: {
        type: "choice",
        prompt: "In a horizontal pipe flow that is speeding up in the x-direction, the pressure:",
        options: ["Decreases along x", "Increases along x", "Is constant", "Depends only on height"],
        explanation: "ρu ∂u/∂x = −∂p/∂x: positive acceleration needs a negative pressure gradient.",
      },
    },
    {
      kind: "formal",
      title: "The equations",
      body: md`**Euler's momentum equation** (inviscid):
$$\rho\left(\frac{\partial\mathbf u}{\partial t} + (\mathbf u\cdot\nabla)\mathbf u\right) = -\nabla p + \rho\mathbf g,$$
together with [[continuity-differential|continuity]] (and, for compressible flow, an energy equation and $p = \rho RT$).

**Streamline coordinates** (steady): along the streamline $s$ and normal $n$ toward the centre of curvature,
$$\rho V\frac{\partial V}{\partial s} = -\frac{\partial p}{\partial s} - \rho g\frac{\partial z}{\partial s},\qquad \rho\frac{V^2}{R} = -\frac{\partial p}{\partial n} - \rho g\frac{\partial z}{\partial n}.$$

**Bernoulli** follows by integrating the first along a streamline (steady, incompressible):
$$p + \tfrac12\rho V^2 + \rho gz = \text{constant}.$$
If the flow is also irrotational, the constant is the same everywhere.

**Boundary condition:** only *no penetration* ($\mathbf u\cdot\hat{\mathbf n} = 0$); fluid may slip along walls.`,
    },
    {
      kind: "visualize",
      title: "Pressure falls where the flow accelerates",
      simId: "venturi",
      params: { ratio: 0.5, speed: 1.5, showPressure: 1 },
      intro: md`In the contraction, continuity forces the speed up, and Euler says that takes a falling pressure. The piezometer tubes show it.`,
      prediction: {
        type: "choice",
        prompt: "Halve the throat area again. The pressure drop between inlet and throat will:",
        options: ["Grow by much more than a factor of two", "Double", "Stay the same", "Shrink"],
        explanation: "Δp = ½ρ(V₂² − V₁²) with V₂ ∝ 1/A₂: halving A₂ roughly quadruples V₂², so the drop grows about four-fold.",
      },
      explore: md`Watch for the cavitation warning when the throat pressure falls toward the vapour pressure: the inviscid model's prediction of very low pressure has real consequences.`,
    },
    {
      kind: "worked",
      title: "Worked example: pressure in a bend",
      problem: md`Air at 1.2 kg/m³ flows at 30 m/s round a duct bend whose centreline radius is 0.5 m. The duct is 0.2 m wide. Estimate the pressure difference between outer and inner walls.`,
      steps: [
        { label: "Normal equation", body: md`$\partial p/\partial r = \rho V^2/r$.` },
        { label: "Approximate", body: md`With $V\approx30$ m/s and $r\approx0.5$ m: $\partial p/\partial r\approx1.2\times900/0.5 = 2160$ Pa/m.` },
        { label: "Across the duct", body: md`$\Delta p\approx2160\times0.2\approx430$ Pa, higher at the outer wall.` },
        { label: "Use", body: md`Bend flowmeters measure exactly this difference; it also drives the secondary swirl in real bends.` },
      ],
      takeaway: "Curved streamlines always mean a pressure gradient across them.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "eu-gradient" },
    { kind: "independent", title: "On your own", templateIds: ["eu-curvature", "eu-bernoulli", "eu-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Write Euler's equations, explain each term, and describe what they say along and across streamlines.",
      keyIdeas: ["ρ Du/Dt = −∇p + ρg", "Navier–Stokes without viscosity", "Along a streamline: speed-up ⇔ pressure drop → Bernoulli", "Across: ∂p/∂n = ρV²/R, higher pressure outside a bend", "Only no-penetration BC; can't predict drag (d'Alembert)"],
      modelAnswer: md`Euler's equations are Newton's second law for an inviscid fluid: $\rho\,D\mathbf u/Dt = -\nabla p + \rho\mathbf g$, with the material derivative giving the parcel's acceleration. Along a streamline, fluid accelerates toward lower pressure, and integrating gives Bernoulli's equation. Across streamlines, curvature needs a pressure gradient $\rho V^2/R$, higher on the outside of the bend. With no viscosity they allow slip at walls and, for steady flow round a body, predict zero drag.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Adding viscosity gives the [[navier-stokes|Navier–Stokes equations]].
- [[compressible-flow|Compressible flow]] solvers for aircraft often solve the Euler equations away from walls.
- [[airfoil-lift|Lift]] arises from the pressure field set up by streamline curvature.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["eu-gradient", "eu-bernoulli", "eu-tank"], count: 3, pass: 2 / 3 },
  ],
};
