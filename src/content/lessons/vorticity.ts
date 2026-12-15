import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "vort-shear",
    conceptId: "vorticity",
    kind: "standard",
    difficulty: 1,
    context: "vorticity of a shear flow",
    generate(rng) {
      const U = rng.pick([1, 2, 5]);
      const h = rng.pick([0.01, 0.002, 0.05]);
      const ans = -U / h;
      return {
        prompt: md`In Couette flow $u = Uy/h$, $v = 0$, with $U = ${U}$ m/s and $h = ${h}$ m. What is the vorticity $\omega_z = \partial v/\partial x - \partial u/\partial y$?`,
        answerLabel: "ω_z =",
        answer: { type: "numeric", value: ans, unit: "s^-1", relTol: 0.005 },
        hints: [md`$\partial v/\partial x = 0$; $\partial u/\partial y = U/h$.`],
        solution: [md`$\omega_z = 0 - ${U}/${h} = ${fmt(ans, 4)}$ s⁻¹.`, "A straight-line flow can still be rotational: a small paddle wheel in it would spin (clockwise here)."],
        misconceptions: [{ value: -ans, errorType: "sign" as const, message: "ω_z = ∂v/∂x − ∂u/∂y: the second term enters with a minus sign." }, { value: 0, errorType: "conceptual" as const, message: "Straight streamlines don't mean zero vorticity: shear makes fluid elements rotate." }],
      };
    },
  },
  {
    id: "vort-rankine",
    conceptId: "vorticity",
    kind: "standard",
    difficulty: 2,
    context: "circulation of a Rankine vortex",
    generate(rng) {
      const Om = rng.pick([2, 5, 10]);
      const a = rng.pick([0.1, 0.2, 0.5]);
      const r = rng.pick([1, 2]);
      const ans = 2 * Math.PI * Om * a * a;
      return {
        prompt: md`A Rankine vortex has a core of radius $a = ${a}$ m rotating as a solid body at $\Omega = ${Om}$ rad/s, and irrotational flow outside. What is the circulation around a circle of radius ${r} m (outside the core)?`,
        answerLabel: "Γ =",
        answer: { type: "numeric", value: ans, unit: "m^2/s", relTol: 0.005 },
        hints: ["By Stokes' theorem, Γ = ∫∫ω dA, and ω is nonzero only in the core.", md`Core vorticity $\omega = 2\Omega$, area $\pi a^2$.`],
        solution: [md`$\Gamma = 2\Omega\cdot\pi a^2 = 2(${Om})\pi(${a})^2 = ${fmt(ans, 4)}$ m²/s, the same for every circle outside the core.`],
        misconceptions: [
          { value: 2 * Math.PI * Om * r * r, errorType: "conceptual" as const, message: "Outside the core the flow is irrotational; only the core's vorticity counts." },
          { value: Math.PI * Om * a * a, errorType: "algebraic" as const, message: "Solid-body rotation has ω = 2Ω." },
        ],
      };
    },
  },
  {
    id: "vort-field",
    conceptId: "vorticity",
    kind: "standard",
    difficulty: 2,
    context: "vorticity of a 2D field",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([1, 2, -1]);
      const x = rng.pick([1, 2]);
      const y = rng.pick([1, 3]);
      // u = a y², v = b x²  → ω = 2bx − 2ay
      const ans = 2 * b * x - 2 * a * y;
      return {
        prompt: md`Find $\omega_z$ at $(${x}, ${y})$ for $\mathbf u = (${a}y^2,\; ${b === -1 ? "-" : b}x^2)$.`,
        answerLabel: "ω_z =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`$\omega_z = \partial v/\partial x - \partial u/\partial y = ${2 * b}x - ${2 * a}y$.`],
        solution: [md`$\omega_z = ${2 * b}(${x}) - ${2 * a}(${y}) = ${ans}$.`],
        misconceptions: [{ value: 2 * a * y - 2 * b * x, errorType: "sign" as const, message: "It's ∂v/∂x − ∂u/∂y, not the reverse." }].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "vort-concept",
    conceptId: "vorticity",
    kind: "conceptual",
    difficulty: 2,
    context: "how vorticity behaves",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In a uniform stream approaching a body, the flow is irrotational. Where does the vorticity in the wake come from?",
          options: ["It is generated at the body's surface by the no-slip condition and diffuses out", "From the free stream", "From pressure alone", "From gravity"],
          fb: ["Right: walls are the source of vorticity in incompressible flow of a uniform-density fluid. Kelvin's theorem says inviscid flow can't create it.", "The free stream has none.", "In a uniform-density fluid, pressure gradients can't create vorticity (they have no curl).", "Uniform gravity is curl-free."],
        },
        {
          prompt: "A figure skater pulls in their arms and spins faster. The fluid analogue is:",
          options: ["Vortex stretching: a stretched vortex tube narrows and spins faster", "Vorticity diffusion", "Boundary-layer separation", "Buoyancy"],
          fb: ["Right: (ω·∇)u stretches vortex tubes and amplifies vorticity, which drives the turbulent energy cascade and the intensity of tornadoes and bathtub drains.", "Diffusion spreads and weakens vorticity.", "Separation sheds vorticity but isn't the analogue.", "Buoyancy is a body force."],
        },
        {
          prompt: "A free vortex (u_θ = Γ/2πr) has vorticity:",
          options: ["Zero everywhere except at the centre", "Uniform everywhere", "Largest far from the centre", "Equal to Γ everywhere"],
          fb: ["Right: elements travel in circles without spinning. All the circulation is concentrated at r = 0.", "That's solid-body rotation.", "It decays to zero there.", "Γ is circulation, an integral; vorticity is its local density."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Dω/Dt = (ω·∇)u + ν∇²ω: stretching and tilting, plus diffusion."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "vort-wingtip",
    conceptId: "vorticity",
    kind: "transfer",
    difficulty: 3,
    context: "strength of wing-tip vortices",
    alsoExercises: ["airfoil-lift"],
    generate(rng) {
      const W = rng.pick([7e5, 2.5e6, 3.5e6]); // N
      const rho = rng.pick([0.38, 1.225]);
      const V = rng.pick([70, 230]);
      const b = rng.pick([35, 60, 65]);
      const b0 = (Math.PI / 4) * b;
      const ans = W / (rho * V * b0);
      return {
        prompt: md`In level flight, lift equals weight. Kutta–Joukowski for the whole wing gives $L = \rho V\Gamma b_0$, where for an elliptical lift distribution the trailing vortices are spaced $b_0 = \tfrac{\pi}{4}b$ apart. Estimate the circulation of each wing-tip vortex for an aircraft of weight $${fmt(W, 3)}$ N, span ${b} m, flying at ${V} m/s in air of density ${rho} kg/m³.`,
        answerLabel: "Γ =",
        answer: { type: "numeric", value: ans, unit: "m^2/s", relTol: 0.01 },
        hints: [md`$\Gamma = \dfrac{W}{\rho Vb_0}$.`],
        solution: [md`$b_0 = ${fmt(b0, 4)}$ m; $\Gamma = \dfrac{${fmt(W, 3)}}{${rho}\times${V}\times${fmt(b0, 4)}} = ${fmt(ans, 4)}$ m²/s.`, "Heavy, slow aircraft (e.g. on approach) shed the strongest vortices, which is why air traffic control separates following aircraft."],
        misconceptions: [{ value: W / (rho * V * b), errorType: "conceptual", message: "Use the vortex spacing b₀ = (π/4)b, not the span." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "vorticity",
  minutes: 35,
  objective: "Compute vorticity, relate it to circulation, and explain how vorticity is generated, stretched, convected and diffused.",
  stages: [
    {
      kind: "motivation",
      title: "The skeleton of a flow",
      body: md`Wing-tip vortices that can flip a small aircraft, the swirl down a drain, smoke rings, hurricanes, the eddies of turbulence: all are concentrations of **vorticity**. Many fluid dynamicists think of vorticity as the skeleton of a flow: find where it is and how it moves, and the velocity follows.`,
    },
    {
      kind: "intuition",
      title: "Local spin, born at walls",
      body: md`Vorticity $\boldsymbol\omega = \nabla\times\mathbf u$ is the [[curl|curl]] of velocity: twice the angular velocity of a tiny fluid element. Drop a tiny paddle wheel in the flow; if it spins, there's vorticity there.

A flow can move in circles without vorticity (the free vortex outside a drain), and in straight lines with plenty of it (shear near a wall).

Where does vorticity come from? In a uniform-density fluid, pressure and gravity can't spin a fluid element. The source is the wall: no-slip creates sharp shear, which is vorticity, and viscosity diffuses it outward into the boundary layer. Once in the flow, vorticity is carried along, **stretched** (spinning faster, like a skater pulling in their arms) and slowly **diffused**.`,
      question: {
        type: "choice",
        prompt: "Fluid swirls round a drain with speed ∝ 1/r. A tiny floating matchstick carried round it will:",
        options: ["Keep pointing in the same direction as it goes round", "Rotate once per orbit", "Spin rapidly", "Stop"],
        explanation: "A free vortex is irrotational away from the centre: elements orbit without spinning about their own axis.",
      },
    },
    {
      kind: "formal",
      title: "Definitions and the vorticity equation",
      body: md`$$\boldsymbol\omega = \nabla\times\mathbf u;\qquad\text{in 2D}\quad\omega_z = \frac{\partial v}{\partial x} - \frac{\partial u}{\partial y}.$$
**Circulation** around a closed curve $C$, by Stokes' theorem:
$$\Gamma = \oint_C\mathbf u\cdot d\mathbf l = \iint_S\boldsymbol\omega\cdot\hat{\mathbf n}\,dA.$$
**Vorticity equation** (curl of incompressible Navier–Stokes, uniform density):
$$\frac{D\boldsymbol\omega}{Dt} = \underbrace{(\boldsymbol\omega\cdot\nabla)\mathbf u}_{\text{stretching and tilting}} + \underbrace{\nu\nabla^2\boldsymbol\omega}_{\text{diffusion}}.$$
Pressure has dropped out. In 2D the stretching term vanishes.

**Kelvin's theorem:** in inviscid, uniform-density flow with conservative body forces, the circulation around a material loop is constant. A flow that starts irrotational stays irrotational, except where viscosity acts (boundary layers, wakes).

| Vortex | $u_\theta(r)$ | $\omega$ |
|---|---|---|
| Solid body | $\Omega r$ | $2\Omega$ |
| Free (irrotational) | $\Gamma/2\pi r$ | 0 (except $r = 0$) |
| Rankine | solid inside $a$, free outside | $2\Omega$ in core, 0 outside |`,
    },
    {
      kind: "visualize",
      title: "Paddle wheels in a vortex",
      simId: "vector-field",
      params: { field: 4, overlay: 2, bx: 0.8, by: 0.3, bs: 0.6, particles: 1 },
      intro: md`A free vortex coloured by vorticity. The readout gives the circulation around the movable box.`,
      prediction: {
        type: "choice",
        prompt: "Move the box so that it encloses the centre. The circulation:",
        options: ["Jumps to Γ, whatever the box size", "Stays at zero", "Grows with box area", "Becomes negative"],
        explanation: "All the vorticity sits at the centre. Any loop around it has circulation Γ; any loop that misses it has zero.",
      },
      explore: md`Compare with Solid rotation: now the circulation grows in proportion to the box area, because vorticity is spread uniformly. Then try the Shear field: straight streamlines, nonzero vorticity everywhere.`,
    },
    {
      kind: "worked",
      title: "Worked example: diffusion of a vortex",
      problem: md`A line vortex of circulation $\Gamma$ is released at $t = 0$ in a viscous fluid. Its vorticity spreads as the Lamb–Oseen vortex, $\omega = \dfrac{\Gamma}{4\pi\nu t}e^{-r^2/4\nu t}$. Estimate the core radius after 10 s in air ($\nu = 1.5\times10^{-5}$ m²/s) and in water ($10^{-6}$).`,
      steps: [
        { label: "Core size", body: md`The core radius grows like $r_c\approx\sqrt{4\nu t}$ (diffusion length).` },
        { label: "Air", body: md`$\sqrt{4(1.5\times10^{-5})(10)} = 0.024$ m.` },
        { label: "Water", body: md`$\sqrt{4(10^{-6})(10)} = 0.006$ m.` },
        { label: "Check", body: md`Total circulation $\iint\omega\,dA = \Gamma$ at all times: diffusion spreads vorticity but conserves it.` },
      ],
      takeaway: "Viscous diffusion of vorticity is slow (√t), which is why vortices can persist for minutes.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "vort-shear" },
    { kind: "independent", title: "On your own", templateIds: ["vort-rankine", "vort-field", "vort-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is vorticity, how does it relate to circulation, and where does it come from and go?",
      keyIdeas: ["ω = ∇×u, twice local angular velocity", "Γ = ∮u·dl = ∬ω·n dA", "Generated at walls by no-slip", "Dω/Dt = (ω·∇)u + ν∇²ω: stretching + diffusion", "Kelvin: inviscid flow conserves circulation"],
      modelAnswer: md`Vorticity is the curl of velocity, twice the local rotation rate of a fluid element. Its flux through a surface equals the circulation around the boundary (Stokes). In a uniform-density fluid, vorticity is created at solid walls by the no-slip condition and then convected with the flow, stretched and tilted by velocity gradients (which intensifies it), and diffused by viscosity. In inviscid flow, Kelvin's theorem keeps circulation constant, so irrotational regions stay irrotational.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[boundary-layer|Boundary layers]] are thin sheets of wall-generated vorticity.
- [[turbulence-intro|Turbulence]] is a tangle of stretched vortex tubes.
- [[airfoil-lift|Lift]] comes with bound circulation, and its ends trail as wing-tip vortices.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["vort-shear", "vort-rankine", "vort-wingtip"], count: 3, pass: 2 / 3 },
  ],
};
