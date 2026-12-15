import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "pde-classify",
    conceptId: "pde-intro",
    kind: "conceptual",
    difficulty: 2,
    context: "classifying a PDE",
    generate(rng) {
      const v = rng.pick([
        { eq: md`\dfrac{\partial T}{\partial t} = \alpha\dfrac{\partial^2T}{\partial x^2}`, i: 1, name: "heat conduction" },
        { eq: md`\dfrac{\partial^2u}{\partial t^2} = c^2\dfrac{\partial^2u}{\partial x^2}`, i: 2, name: "a vibrating string" },
        { eq: md`\dfrac{\partial^2\phi}{\partial x^2} + \dfrac{\partial^2\phi}{\partial y^2} = 0`, i: 0, name: "steady potential flow" },
        { eq: md`\nabla^2p = f(x, y)`, i: 0, name: "the pressure equation in incompressible CFD" },
      ]);
      const names = ["Elliptic", "Parabolic", "Hyperbolic", "Not a PDE"];
      const why = [
        "Elliptic: an equilibrium (steady) problem; every point depends on the whole boundary at once.",
        "Parabolic: diffusion; disturbances spread and smooth out over time.",
        "Hyperbolic: waves; information travels at finite speed along characteristics.",
        "",
      ];
      const order = [v.i, ...[0, 1, 2, 3].filter((k) => k !== v.i)];
      return {
        prompt: md`How is this equation for ${v.name} classified? $$${v.eq}$$`,
        answer: { type: "choice", options: order.map((k) => names[k]), correctIndex: 0, optionFeedback: order.map((k) => (k === v.i ? `Right. ${why[k]}` : k === 3 ? "It involves partial derivatives in two variables: it's a PDE." : `Not quite. ${why[v.i]}`)), optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`Write the second-order terms as $Au_{xx} + Bu_{xy} + Cu_{yy}$ (with $t$ as one variable) and check the sign of $B^2 - 4AC$.`],
        solution: [why[v.i]],
      };
    },
  },
  {
    id: "pde-discriminant",
    conceptId: "pde-intro",
    kind: "standard",
    difficulty: 2,
    context: "the discriminant B² − 4AC",
    generate(rng) {
      const A = rng.pick([1, 2, 3]);
      const B = rng.pick([0, 2, 4, 6]);
      const C = rng.pick([-1, 1, 2, 3]);
      const disc = B * B - 4 * A * C;
      return {
        prompt: md`For $${A}u_{xx} + ${B}u_{xy} + ${C === -1 ? "-" : C === 1 ? "" : C}u_{yy} = 0$, compute the discriminant $B^2 - 4AC$. (Its sign classifies the equation: negative elliptic, zero parabolic, positive hyperbolic.)`,
        answerLabel: "B² − 4AC =",
        answer: { type: "numeric", value: disc, absTol: 1e-9 },
        hints: [md`$A = ${A}$, $B = ${B}$, $C = ${C}$.`],
        solution: [md`$${B}^2 - 4(${A})(${C}) = ${disc}$: ${disc < 0 ? "elliptic" : disc === 0 ? "parabolic" : "hyperbolic"}.`],
        misconceptions: [{ value: B * B - A * C, errorType: "algebraic" as const, message: "The discriminant is B² − 4AC: don't forget the 4." }].filter((m) => m.value !== disc),
      };
    },
  },
  {
    id: "pde-verify",
    conceptId: "pde-intro",
    kind: "standard",
    difficulty: 3,
    context: "checking a solution",
    generate(rng) {
      const D = rng.pick([0.1, 0.5, 2]);
      const k = rng.pick([1, 2, 3, 4]);
      const rate = D * k * k;
      return {
        prompt: md`$u(x, t) = e^{-\lambda t}\sin(${k}x)$ solves the diffusion equation $u_t = ${D}\,u_{xx}$ for one value of $\lambda$. Find it.`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: rate, relTol: 0.001 },
        hints: [md`$u_t = -\lambda u$ and $u_{xx} = -${k * k}u$.`, md`Substitute and match: $-\lambda u = ${D}\times(-${k * k})u$.`],
        solution: [md`$-\lambda = -${D}\times${k * k}$, so $\lambda = ${fmt(rate, 4)}$.`, "Higher wavenumbers (wigglier profiles) decay faster: diffusion smooths."],
        misconceptions: [{ value: D * k, errorType: "algebraic" as const, message: "Differentiating sin(kx) twice brings out k², not k." }].filter((m) => Math.abs(m.value - rate) > 1e-9),
      };
    },
  },
  {
    id: "pde-conditions",
    conceptId: "pde-intro",
    kind: "conceptual",
    difficulty: 2,
    context: "initial and boundary conditions",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "To predict the temperature in a rod using the heat equation, you need:",
          options: ["An initial temperature profile and a condition at each end of the rod", "Only the initial temperature at one point", "Only the boundary temperatures", "Nothing: the equation determines it"],
          fb: ["Right: one initial condition (first order in t) and two boundary conditions (second order in x) make it well posed.", "You need the whole initial profile, not one point.", "Without an initial state, the transient is undetermined.", "A PDE has infinitely many solutions until conditions pick one."],
        },
        {
          prompt: "Steady-state (elliptic) problems such as ∇²φ = 0 need:",
          options: ["Boundary conditions all around the domain, and no initial condition", "An initial condition only", "Conditions at one boundary only", "Two initial conditions"],
          fb: ["Right: there's no time, and every point depends on the whole boundary.", "There's no time variable to start from.", "The solution feels every part of the boundary.", "That's for hyperbolic problems in time."],
        },
        {
          prompt: "A PDE differs from an ODE because:",
          options: ["The unknown depends on more than one independent variable", "It has derivatives of higher order", "It is always nonlinear", "It has no exact solutions"],
          fb: ["Right: e.g. u(x, t) varies in space and time, so its equation involves partial derivatives.", "ODEs can be high order too.", "The heat equation is linear.", "Many PDEs have exact solutions, e.g. by separation of variables."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Count derivatives: one condition per order in time, and conditions on each boundary for the space derivatives."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "pde-wave-speed",
    conceptId: "pde-intro",
    kind: "transfer",
    difficulty: 2,
    context: "wave speed on a cable",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const T = rng.pick([100, 400, 900, 1600]);
      const mu = rng.pick([0.01, 0.04, 0.1, 0.25]);
      const c = Math.sqrt(T / mu);
      return {
        prompt: md`Small transverse vibrations of a taut cable obey the wave equation $\dfrac{\partial^2y}{\partial t^2} = \dfrac{T}{\mu}\dfrac{\partial^2y}{\partial x^2}$, so waves travel at $c = \sqrt{T/\mu}$. For tension ${T} N and mass per length ${mu} kg/m, how fast does a pulse travel along the cable?`,
        answerLabel: "c =",
        answer: { type: "numeric", value: c, unit: "m/s", relTol: 0.003 },
        hints: [md`Compare with $y_{tt} = c^2y_{xx}$: $c^2 = T/\mu$.`],
        solution: [md`$c = \sqrt{${T}/${mu}} = ${fmt(c, 4)}$ m/s.`],
        misconceptions: [{ value: T / mu, errorType: "algebraic", message: "The coefficient is c², so take the square root." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "pde-intro",
  minutes: 35,
  objective: "Recognise partial differential equations, classify second-order PDEs as elliptic, parabolic or hyperbolic, and know what conditions each needs.",
  stages: [
    {
      kind: "motivation",
      title: "Fields that change in space and time",
      body: md`An ODE tracks one quantity through time: the position of a mass, the temperature of a cup. But the temperature along a heated rod varies from point to point *and* changes over time. So does the velocity in a pipe, the pressure around a wing, the displacement of a vibrating string.

The laws for these fields relate rates of change in several directions at once: they are **partial differential equations**. Fluid dynamics is written entirely in PDEs, and CFD is, at heart, the art of solving them numerically.`,
    },
    {
      kind: "intuition",
      title: "Three personalities",
      body: md`Almost every PDE in physics behaves like one of three model equations:

- **Diffusion** (parabolic), $u_t = Du_{xx}$: heat spreads out, sharp features blur, and the system forgets its initial details. Information spreads instantly but weakly.
- **Waves and transport** (hyperbolic), $u_{tt} = c^2u_{xx}$ or $u_t + cu_x = 0$: shapes travel at finite speed and keep their sharpness. A disturbance here can't be felt over there until the wave arrives.
- **Equilibrium** (elliptic), $u_{xx} + u_{yy} = 0$: no time at all. A stretched membrane or a steady temperature field, where every point depends on the entire boundary at once.

The personality tells you what conditions the problem needs and which numerical methods will work.`,
      question: {
        type: "choice",
        prompt: "A sound pulse from a door slam reaches you a fraction of a second later. Which type of equation describes it?",
        options: ["Hyperbolic", "Parabolic", "Elliptic", "None: sound isn't a field"],
        explanation: "Sound is a wave travelling at a finite speed: the hallmark of hyperbolic equations.",
      },
    },
    {
      kind: "formal",
      title: "Definitions and classification",
      body: md`A PDE relates an unknown function of several variables, e.g. $u(x, t)$, to its partial derivatives. Its **order** is that of the highest derivative; it is **linear** if $u$ and its derivatives appear only to the first power.

For a second-order linear PDE in two variables,
$$Au_{xx} + Bu_{xy} + Cu_{yy} + (\text{lower-order terms}) = 0,$$
the discriminant classifies it:

| $B^2 - 4AC$ | Type | Model | Needs |
|---|---|---|---|
| $< 0$ | elliptic | Laplace $u_{xx} + u_{yy} = 0$ | boundary conditions all round |
| $= 0$ | parabolic | heat $u_t = Du_{xx}$ | initial condition + boundary conditions |
| $> 0$ | hyperbolic | wave $u_{tt} = c^2u_{xx}$ | initial $u$ and $u_t$ + boundary conditions |

**Boundary conditions**: Dirichlet fixes $u$ on the boundary; Neumann fixes the normal derivative $\partial u/\partial n$ (e.g. an insulated wall); periodic wraps the domain around.

A problem is **well posed** if a solution exists, is unique, and depends continuously on the data. Get the conditions wrong and it isn't.

The Navier–Stokes equations mix all three types: unsteady viscous terms are parabolic, convection is hyperbolic, and the incompressible pressure equation is elliptic.`,
    },
    {
      kind: "visualize",
      title: "Two personalities side by side",
      simId: "pde1d",
      params: { eq: 0, ic: 0, scheme: 0, N: 80, r: 0.4 },
      intro: md`A square pulse of heat on a periodic rod, solved numerically (amber) and exactly (white dashed). Watch how diffusion acts on sharp edges.`,
      prediction: {
        type: "choice",
        prompt: "Switch the equation to Advection, leaving the square pulse. How will its evolution differ from diffusion?",
        options: ["The pulse moves along at constant speed without spreading (exactly), instead of staying put and blurring", "It blurs faster", "Nothing changes", "It grows taller"],
        explanation: "Advection is hyperbolic: the exact solution just translates. (The numerical scheme adds some smearing of its own: a later lesson's topic.)",
      },
      explore: md`Compare the Gaussian under both equations. Then try Advection–diffusion: the pulse travels *and* spreads, as smoke does in a breeze. Note the readout "Total ∫u dx": every equation here conserves it.`,
    },
    {
      kind: "worked",
      title: "Worked example: separation of variables",
      problem: md`Find solutions of $u_t = Du_{xx}$ on $0\le x\le L$ with $u(0, t) = u(L, t) = 0$.`,
      steps: [
        { label: "Separate", body: md`Try $u = X(x)T(t)$: $XT' = DX''T$, so $\dfrac{T'}{DT} = \dfrac{X''}{X} = -k^2$, a constant.` },
        { label: "Space part", body: md`$X'' = -k^2X$ with $X(0) = X(L) = 0$ gives $X = \sin(n\pi x/L)$, $k = n\pi/L$.` },
        { label: "Time part", body: md`$T' = -Dk^2T \Rightarrow T = e^{-D(n\pi/L)^2t}$. So $u = \sum_n b_n\sin\dfrac{n\pi x}{L}e^{-D(n\pi/L)^2t}$, with $b_n$ from the initial profile (a Fourier series). Mode $n$ decays $n^2$ times faster than mode 1.` },
      ],
      takeaway: "Linear PDEs with simple geometry split into ODEs; the boundary conditions pick the allowed shapes, and each shape evolves independently.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "pde-discriminant" },
    { kind: "independent", title: "On your own", templateIds: ["pde-classify", "pde-verify", "pde-conditions"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is a PDE, how are second-order PDEs classified, and what kind of conditions does each type need?",
      keyIdeas: ["Unknown depends on several variables (e.g. x and t)", "B² − 4AC: < 0 elliptic, = 0 parabolic, > 0 hyperbolic", "Elliptic: steady, boundary data all round", "Parabolic: diffusion, initial + boundary data", "Hyperbolic: waves at finite speed, initial u and uₜ"],
      modelAnswer: md`A PDE relates a function of several variables, like $u(x, t)$, to its partial derivatives. Second-order linear PDEs are classified by $B^2 - 4AC$: negative is elliptic (steady equilibrium, like Laplace's equation, needing boundary conditions all round), zero is parabolic (diffusion, needing an initial profile plus boundary conditions), positive is hyperbolic (waves with finite speed, needing initial values of $u$ and $u_t$ plus boundary conditions).`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[diffusion-equation]] and the [[advection-equation]] are the two building blocks of every transport equation in fluid dynamics.
- [[finite-differences]] and the [[finite-volume|finite-volume method]] turn PDEs into large algebraic systems.
- [[navier-stokes|The Navier–Stokes equations]] combine advection, diffusion and an elliptic pressure constraint.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["pde-classify", "pde-verify", "pde-wave-speed"], count: 3, pass: 2 / 3 },
  ],
};
