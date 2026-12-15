import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const OILS = [
  { name: "SAE 30 motor oil at 40 °C", mu: 0.1 },
  { name: "SAE 10W oil at 20 °C", mu: 0.065 },
  { name: "glycerin at 20 °C", mu: 1.49 },
  { name: "light machine oil", mu: 0.03 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "visc-shear",
    conceptId: "viscosity",
    kind: "standard",
    difficulty: 2,
    context: "sliding plate on oil film",
    generate(rng) {
      const oil = rng.pick(OILS);
      const U = rng.pick([0.2, 0.5, 1, 2]);
      const hmm = rng.pick([0.5, 1, 2, 3]);
      const tau = (oil.mu * U) / (hmm / 1000);
      return {
        prompt: md`A flat plate slides at $${U}$ m/s over a stationary surface, separated by a $${hmm}$ mm film of ${oil.name} ($\mu = ${oil.mu}$ Pa·s). Assuming a linear velocity profile in the film, what shear stress acts on the plate?`,
        answerLabel: md`\tau =`,
        answer: { type: "numeric", value: tau, unit: "Pa", relTol: 0.01 },
        hints: [
          md`Newtonian fluid: $\tau = \mu\,\dfrac{du}{dy}$.`,
          md`No-slip: fluid speed is $0$ at the fixed wall and $U$ at the plate, so with a linear profile $\dfrac{du}{dy} = U/h$.`,
        ],
        solution: [
          md`$\dfrac{du}{dy} = \dfrac{${U}}{${hmm / 1000}} = ${fmt(U / (hmm / 1000), 4)}\ \text{s}^{-1}$.`,
          md`$\tau = \mu\,du/dy = ${oil.mu}\times${fmt(U / (hmm / 1000), 4)} = ${fmt(tau, 3)}$ Pa.`,
        ],
        misconceptions: [
          { value: oil.mu * U / hmm, errorType: "unit", message: "Convert the film thickness to metres before dividing." },
          { value: oil.mu * U, errorType: "conceptual", message: "Shear stress depends on the velocity GRADIENT, U/h, not the speed alone." },
        ],
      };
    },
  },
  {
    id: "visc-force",
    conceptId: "viscosity",
    kind: "standard",
    difficulty: 3,
    context: "force to drag a block",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const oil = rng.pick(OILS);
      const side = rng.pick([0.1, 0.2, 0.3, 0.5]);
      const U = rng.pick([0.1, 0.25, 0.5]);
      const hmm = rng.pick([0.2, 0.5, 1]);
      const F = (oil.mu * U * side * side) / (hmm / 1000);
      return {
        prompt: md`A square block, $${side}$ m on a side, is pulled at a constant $${U}$ m/s across a table lubricated by a $${hmm}$ mm layer of ${oil.name} ($\mu = ${oil.mu}$ Pa·s). What horizontal force is needed?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: F, unit: "N", relTol: 0.01 },
        hints: [
          "Constant velocity means the pull balances the viscous drag (Newton's first law).",
          md`Viscous force = shear stress × contact area: $F = \tau A = \mu\,\dfrac{U}{h}\,A$.`,
        ],
        solution: [
          md`$\tau = \mu U/h = ${oil.mu}\times ${U}/${hmm / 1000} = ${fmt((oil.mu * U) / (hmm / 1000), 4)}$ Pa.`,
          md`$F = \tau A = ${fmt((oil.mu * U) / (hmm / 1000), 4)}\times ${fmt(side * side, 3)} = ${fmt(F, 3)}$ N.`,
        ],
        misconceptions: [
          { value: (oil.mu * U * side) / (hmm / 1000), errorType: "algebraic", message: "Use the contact AREA (side²), not the side length." },
          { value: (oil.mu * U * side * side) / hmm, errorType: "unit", message: "Convert the film thickness from mm to m." },
        ],
      };
    },
  },
  {
    id: "visc-wall-gradient",
    conceptId: "viscosity",
    kind: "transfer",
    difficulty: 4,
    context: "wall shear from a velocity profile",
    alsoExercises: ["derivative"],
    generate(rng) {
      const U = rng.pick([5, 10, 15, 20]);
      const dmm = rng.pick([2, 4, 5, 8]);
      const mu = 1.81e-5;
      const delta = dmm / 1000;
      // u(y) = U (2 y/δ − y²/δ²) ⇒ du/dy at 0 = 2U/δ
      const tau = (mu * 2 * U) / delta;
      return {
        prompt: md`Near a flat plate in an airflow, the velocity profile inside the boundary layer is approximated by
$$u(y) = U\left(\frac{2y}{\delta} - \frac{y^2}{\delta^2}\right),\qquad 0 \le y \le \delta,$$
with free-stream speed $U = ${U}$ m/s and boundary-layer thickness $\delta = ${dmm}$ mm. Air has $\mu = 1.81\times10^{-5}$ Pa·s. What is the shear stress on the wall?`,
        answerLabel: md`\tau_w =`,
        answer: { type: "numeric", value: tau, unit: "Pa", relTol: 0.015 },
        hints: [
          md`The wall shear stress is $\tau_w = \mu\left.\dfrac{du}{dy}\right|_{y=0}$.`,
          md`Differentiate: $\dfrac{du}{dy} = U\left(\dfrac{2}{\delta} - \dfrac{2y}{\delta^2}\right)$. Evaluate at $y = 0$.`,
        ],
        solution: [
          md`$\left.\dfrac{du}{dy}\right|_0 = \dfrac{2U}{\delta} = \dfrac{2\times ${U}}{${delta}} = ${fmt((2 * U) / delta, 4)}\ \text{s}^{-1}$.`,
          md`$\tau_w = ${fmt(mu, 3)}\times ${fmt((2 * U) / delta, 4)} = ${fmt(tau, 3)}$ Pa.`,
          "This wall stress, summed over a wing's surface, is skin-friction drag.",
        ],
        misconceptions: [
          { value: (mu * U) / delta, errorType: "prerequisite", message: "That's U/δ, a linear-profile estimate. Differentiate the given profile: the slope at the wall is 2U/δ." },
          { value: 0, errorType: "conceptual", message: "The velocity is zero at the wall, but its GRADIENT isn't; shear depends on du/dy." },
        ],
      };
    },
  },
  {
    id: "visc-concept",
    conceptId: "viscosity",
    kind: "conceptual",
    difficulty: 2,
    context: "viscosity behaviour",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Heating honey makes it pour more easily. Heating air makes its viscosity:",
          options: ["Increase", "Decrease, like honey", "Stay exactly the same", "Drop to zero"],
          fb: [
            "Right: in gases, viscosity comes from molecules carrying momentum between layers, and hotter molecules move faster and carry more.",
            "Liquids and gases behave oppositely. In liquids, heat loosens intermolecular attraction; in gases, it increases molecular momentum transport.",
            "Gas viscosity rises roughly as √T.",
            "Only superfluids have zero viscosity.",
          ],
        },
        {
          prompt: "A river flows past a bridge pier. What is the water's velocity right at the pier's surface?",
          options: ["Zero relative to the pier: the no-slip condition", "The same as the river's average speed", "Slightly faster than average", "It depends on the river's depth"],
          fb: [
            "Right: real fluids stick to solid surfaces. That's why boundary layers form.",
            "Fluid in contact with a surface moves with that surface.",
            "At the surface itself the relative speed is zero.",
            "No-slip holds regardless of depth.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what physically carries momentum from one fluid layer to the next."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "visc-kinematic",
    conceptId: "viscosity",
    kind: "standard",
    difficulty: 1,
    context: "kinematic viscosity",
    generate(rng) {
      const f = rng.pick([
        { name: "water at 20 °C", mu: 1.0e-3, rho: 998 },
        { name: "air at 20 °C", mu: 1.81e-5, rho: 1.204 },
        { name: "engine oil", mu: 0.1, rho: 880 },
      ]);
      const nu = f.mu / f.rho;
      return {
        prompt: md`For ${f.name}, $\mu = ${fmt(f.mu, 3)}$ Pa·s and $\rho = ${f.rho}$ kg/m³. What is its kinematic viscosity $\nu$?`,
        answerLabel: md`\nu =`,
        answer: { type: "numeric", value: nu, unit: "m^2/s", relTol: 0.01 },
        hints: [md`Kinematic viscosity is $\nu = \mu/\rho$, in m²/s.`],
        solution: [md`$\nu = ${fmt(f.mu, 3)}/${f.rho} = ${fmt(nu, 3)}$ m²/s.`],
        misconceptions: [{ value: f.mu * f.rho, errorType: "algebraic", message: "ν = μ/ρ: divide by density." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "viscosity",
  minutes: 8,
  objective: "Use Newton's law of viscosity τ = μ du/dy and the no-slip condition.",
  stages: [
    {
      kind: "motivation",
      title: "Why honey and water pour differently",
      body: md`Tip a jar of honey and a glass of water. Both are liquids, both have similar densities, and gravity pulls them equally. Yet water splashes out while honey crawls.

The difference is **internal friction**: how strongly one layer of fluid drags on its neighbour. Without it there would be no drag on cars, no boundary layers, no turbulence, and no need for the Navier–Stokes equations.`,
    },
    {
      kind: "intuition",
      title: "Layers sliding past each other",
      body: md`Imagine fluid between two plates: the bottom fixed, the top dragged sideways at speed $U$.

1. Fluid touching each plate **sticks to it**: the **no-slip condition**. So the fluid speed goes from $0$ at the bottom to $U$ at the top.
2. In between, each thin layer moves a bit faster than the one below and drags it forward, while being held back itself.
3. To keep the top plate moving you must keep pushing. That required force per area is the **shear stress**.

A thicker gap means a gentler change of speed with height, so less stress. A faster plate, or a "thicker" fluid, means more.`,
      question: {
        type: "choice",
        prompt: "If you halve the gap between the plates (same plate speed, same fluid), the force needed to drag the plate:",
        options: ["Doubles", "Halves", "Stays the same", "Quadruples"],
        explanation: "The velocity gradient U/h doubles, so the shear stress doubles.",
      },
    },
    {
      kind: "formal",
      title: "Newton's law of viscosity",
      body: md`For a **Newtonian fluid** (water, air, oils), shear stress is proportional to the rate of shearing, the velocity [[derivative|gradient]]:

$$\tau = \mu\,\frac{du}{dy}$$

- $\mu$: **dynamic viscosity**, Pa·s. Water ≈ $1.0\times10^{-3}$, air ≈ $1.8\times10^{-5}$, honey ≈ $10$.
- $\nu = \mu/\rho$: **kinematic viscosity**, m²/s. It measures how fast momentum *diffuses* through the fluid, like a diffusion coefficient.

For the two-plate case (**Couette flow**) the profile is linear: $u = Uy/h$, so $\tau = \mu U/h$ everywhere in the gap.

Non-Newtonian fluids (ketchup, blood, cornflour slurry) have stress that isn't proportional to $du/dy$; we set them aside.

**Temperature:** liquids get *less* viscous when hot; gases get *more* viscous.`,
    },
    {
      kind: "visualize",
      title: "Shear between plates",
      simId: "couette",
      params: { U: 1, h: 1, mu: 1 },
      intro: md`Fluid between a fixed bottom plate and a moving top plate. Dye lines start vertical; the arrows show the velocity profile.`,
      prediction: {
        type: "choice",
        prompt: "Start the top plate moving. A vertical dye line in the fluid will become:",
        options: ["A straight line that tilts more and more", "A curve bulging forward in the middle", "It stays vertical and moves with the plate", "It breaks into pieces"],
        explanation: "With a linear velocity profile, each height moves at a speed proportional to its height, so the line stays straight but shears.",
      },
      explore: md`Change the gap and the viscosity and watch the **shear stress** and **plate force** readouts. Which change *doesn't* alter the velocity profile but does change the force? (Viscosity: the profile depends only on geometry.)`,
    },
    {
      kind: "worked",
      title: "Worked example: a journal bearing",
      problem: md`A shaft of radius 25 mm spins at 3000 rpm in a bearing with a 0.1 mm oil gap ($\mu = 0.05$ Pa·s). Estimate the shear stress in the oil.`,
      steps: [
        { label: "Surface speed", body: md`$\omega = 3000\times2\pi/60 = 314$ rad/s, so $U = \omega r = 314\times0.025 = 7.85$ m/s.` },
        { label: "Thin gap ≈ flat plates", body: md`The gap (0.1 mm) is tiny compared with the radius, so treat it as Couette flow: $du/dy \approx U/h = 7.85/10^{-4} = 78\,500$ s⁻¹.` },
        { label: "Stress", body: md`$\tau = \mu U/h = 0.05\times78\,500 \approx 3.9$ kPa. Multiply by the bearing area and radius to get the friction torque.` },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "visc-shear" },
    { kind: "independent", title: "On your own", templateIds: ["visc-kinematic", "visc-concept", "visc-force"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is viscosity, what is the no-slip condition, and how is shear stress related to the velocity profile?",
      keyIdeas: [
        "Viscosity = internal friction / resistance to shearing",
        "No-slip: fluid at a wall moves with the wall",
        "τ = μ du/dy (Newtonian fluid)",
        "Kinematic viscosity ν = μ/ρ describes momentum diffusion",
      ],
      modelAnswer: md`Viscosity is a fluid's resistance to shearing: neighbouring layers moving at different speeds drag on each other. Real fluids stick to solid surfaces (no-slip), so speed varies with distance from walls. For a Newtonian fluid the shear stress is proportional to the velocity gradient, $\tau = \mu\,du/dy$. The kinematic viscosity $\nu = \mu/\rho$ measures how quickly momentum diffuses.`,
    },
    {
      kind: "application",
      title: "Why it matters next",
      body: md`Viscosity is weak in absolute terms (air's $\mu$ is tiny), yet it governs:

- **Skin-friction drag** on aircraft, ships and pipes,
- The thin [[boundary-layer|boundary layers]] where velocity rises from zero at the wall,
- Whether a flow stays smooth or becomes turbulent, decided by comparing inertia with viscosity in the [[reynolds-number|Reynolds number]].

In the [[navier-stokes|Navier–Stokes equations]], viscosity appears as the term $\mu\nabla^2\mathbf{u}$: momentum diffusing through the fluid.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["visc-shear", "visc-force", "visc-wall-gradient"], count: 3, pass: 2 / 3 },
  ],
};
