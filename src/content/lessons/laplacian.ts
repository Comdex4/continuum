import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "lap-compute",
    conceptId: "laplacian",
    kind: "standard",
    difficulty: 2,
    context: "computing a Laplacian",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([1, -1, 2]);
      const c = rng.pick([4, -3, 5]);
      const x = rng.pick([1, 2, -1]);
      const y = rng.pick([1, 2, -2]);
      // f = a x² y + b y³ + c x
      const fxx = 2 * a * y;
      const fyy = 6 * b * y;
      const ans = fxx + fyy;
      const coef = (k: number) => (k === 1 ? "+ " : k === -1 ? "- " : k < 0 ? `- ${-k}` : `+ ${k}`);
      return {
        prompt: md`Find $\nabla^2f$ at $(${x}, ${y})$ for $f(x, y) = ${a === 1 ? "" : a}x^2y ${coef(b)}y^3 ${c < 0 ? `- ${-c}` : `+ ${c}`}x$.`,
        answerLabel: "∇²f =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`$\nabla^2f = f_{xx} + f_{yy}$.`, md`$f_{xx} = ${2 * a}y$, $f_{yy} = ${6 * b}y$.`],
        solution: [md`$\nabla^2f = ${2 * a}(${y}) + ${6 * b}(${y}) = ${ans}$.`],
        misconceptions: [
          { value: fxx, errorType: "conceptual" as const, message: "Add the second derivative in y too." },
          { value: 2 * a * x + 6 * b * y, errorType: "algebraic" as const, message: "Differentiate x²y twice in x: 2y, not 2x." },
        ].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "lap-stencil",
    conceptId: "laplacian",
    kind: "standard",
    difficulty: 2,
    context: "the five-point stencil",
    generate(rng) {
      const c = rng.pick([10, 20, 15]);
      const nb = [rng.int(8, 25), rng.int(8, 25), rng.int(8, 25), rng.int(8, 25)];
      const h = rng.pick([0.1, 0.5, 1]);
      const ans = (nb.reduce((s, v) => s + v, 0) - 4 * c) / (h * h);
      return {
        prompt: md`On a square grid with spacing $h = ${h}$, a node has value ${c} and its four neighbours have values ${nb.join(", ")}. Estimate $\nabla^2u$ there with the five-point stencil.`,
        answerLabel: "∇²u ≈",
        answer: { type: "numeric", value: ans, relTol: 0.001, absTol: 1e-9 },
        hints: [md`$\nabla^2u\approx\dfrac{u_E + u_W + u_N + u_S - 4u_C}{h^2}$.`],
        solution: [md`$\dfrac{${nb.join(" + ")} - 4\times${c}}{${h}^2} = \dfrac{${nb.reduce((s, v) => s + v, 0) - 4 * c}}{${fmt(h * h, 3)}} = ${fmt(ans, 4)}$.`, ans > 0 ? "Positive: the node is below its neighbours' average, so diffusion would raise it." : ans < 0 ? "Negative: the node is above its neighbours' average, so diffusion would lower it." : "Zero: the node equals its neighbours' average."],
        misconceptions: [{ value: (nb.reduce((s, v) => s + v, 0) - 4 * c) / h, errorType: "algebraic" as const, message: "Divide by h², since it's a second derivative." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "lap-harmonic",
    conceptId: "laplacian",
    kind: "standard",
    difficulty: 3,
    context: "harmonic functions",
    generate(rng) {
      const v = rng.pick([
        { tex: md`x^3 + kxy^2`, k: -3, wrong: 3, work: md`f_{xx} = 6x,\ f_{yy} = 2kx\Rightarrow 6x + 2kx = 0` },
        { tex: md`x^4 + kx^2y^2 + y^4`, k: -6, wrong: 6, work: md`12x^2 + 2ky^2 + 2kx^2 + 12y^2 = 0\Rightarrow k = -6` },
        { tex: md`e^{2x}\cos(ky)`, k: 2, wrong: 4, work: md`4e^{2x}\cos ky - k^2e^{2x}\cos ky = 0\Rightarrow k^2 = 4,\ k = 2\ (\text{taking }k > 0)` },
      ]);
      return {
        prompt: md`Find $k$ so that $f = ${v.tex}$ satisfies Laplace's equation $\nabla^2f = 0$.${v.k > 0 ? " (Take k > 0.)" : ""}`,
        answerLabel: "k =",
        answer: { type: "numeric", value: v.k, absTol: 1e-9 },
        hints: ["Compute f_xx and f_yy and require their sum to vanish for every x and y."],
        solution: [md`$${v.work}$, so $k = ${v.k}$.`],
        misconceptions: [{ value: v.wrong, errorType: "algebraic", message: "Check the sign and the factors from differentiating twice." }],
      };
    },
  },
  {
    id: "lap-concept",
    conceptId: "laplacian",
    kind: "conceptual",
    difficulty: 2,
    context: "meaning of the Laplacian",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`A function with $\nabla^2f = 0$ (harmonic) has the property that its value at any point:`,
          options: ["Equals the average over any circle around that point", "Is a maximum", "Is zero", "Grows exponentially"],
          fb: ["Right: the mean value property. So harmonic functions have no interior maxima or minima.", "Harmonic functions can't have interior maxima at all.", "Only the Laplacian is zero, not the function.", "Harmonic functions are as smooth as possible."],
        },
        {
          prompt: "Steady heat conduction in a plate with no heat sources satisfies:",
          options: ["∇²T = 0", "∇T = 0", "∇·T = 0", "∂T/∂t = 0 only, with no spatial condition"],
          fb: ["Right: the heat equation T_t = α∇²T with T_t = 0 leaves Laplace's equation.", "That would make T uniform, which is only one special case.", "T is a scalar: divergence applies to vector fields.", "Steady means T_t = 0, which then forces ∇²T = 0."],
        },
        {
          prompt: md`$\nabla^2f$ is the same as:`,
          options: ["∇·(∇f), the divergence of the gradient", "∇×(∇f)", "|∇f|²", "∇(∇·f)"],
          fb: ["Right: in Cartesian coordinates f_xx + f_yy + f_zz.", "That's always zero.", "That's the squared length of the gradient, a different quantity.", "∇·f needs f to be a vector."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["∇²f compares f at a point with the average of f nearby."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "lap-heater",
    conceptId: "laplacian",
    kind: "transfer",
    difficulty: 3,
    context: "temperature rise in a heated wall",
    alsoExercises: ["temperature-heat"],
    generate(rng) {
      const q = rng.pick([1e4, 5e4, 2e5]);
      const L = rng.pick([0.02, 0.05, 0.1]);
      const k = rng.pick([1, 15, 50]);
      const dT = (q * L * L) / (8 * k);
      return {
        prompt: md`A slab of thickness $L = ${L}$ m generates heat uniformly at $\dot q = ${q.toLocaleString("en-US")}$ W/m³ and has conductivity $k = ${k}$ W/(m·K). Both faces are held at the same temperature. Steady conduction obeys $\dfrac{d^2T}{dx^2} = -\dfrac{\dot q}{k}$. How much hotter is the centre than the faces?`,
        answerLabel: "ΔT =",
        answer: { type: "numeric", value: dT, unit: "K", relTol: 0.005 },
        hints: [md`Integrate twice: $T = T_s + \dfrac{\dot q}{2k}x(L - x)$ satisfies the equation and both boundary conditions.`, "Evaluate at x = L/2."],
        solution: [md`$\Delta T = \dfrac{\dot q}{2k}\cdot\dfrac L2\cdot\dfrac L2 = \dfrac{\dot qL^2}{8k} = ${fmt(dT, 4)}$ K.`],
        misconceptions: [{ value: (q * L * L) / (2 * k), errorType: "algebraic", message: "The parabola's peak is at x = L/2: ΔT = q̇L²/(8k), not q̇L²/(2k)." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "laplacian",
  minutes: 30,
  objective: "Compute the Laplacian, interpret it as the difference from the neighbourhood average, and recognise Laplace's and Poisson's equations.",
  stages: [
    {
      kind: "motivation",
      title: "The operator behind smoothing",
      body: md`Heat spreading through metal, viscosity slowing a fluid, the shape of a soap film, the electric potential around a charge, the pressure in an incompressible flow: all are governed by the same operator, the **Laplacian** $\nabla^2$.

It appears so often because it answers one simple question: how does the value here compare with the values around it? Nature tends to even out differences, and $\nabla^2$ is the measure of unevenness.`,
    },
    {
      kind: "intuition",
      title: "Here versus the neighbourhood",
      body: md`In 1D, $f''$ measures curvature: positive at the bottom of a dip, where the point lies below its neighbours. In 2D, the five-point stencil makes the meaning explicit:
$$\nabla^2u\approx\frac{(u_E + u_W + u_N + u_S) - 4u_C}{h^2} = \frac{4}{h^2}\Big(\text{average of neighbours} - u_C\Big).$$
So $\nabla^2u > 0$ where $u$ sits below its surroundings, and $\nabla^2u < 0$ at a local bump.

That's why diffusion is $u_t = D\nabla^2u$: points move toward their neighbourhood average. And it's why the **steady** state, $\nabla^2u = 0$, is perfectly "averaged": every value equals the mean of its surroundings, so there can be no peaks or dips inside, only at the boundaries.`,
      question: {
        type: "choice",
        prompt: "A grid node has value 10 and its four neighbours each have value 12. The Laplacian there is:",
        options: ["Positive", "Negative", "Zero", "Undefined"],
        explanation: "The node is below its neighbours' average (12), so ∇²u = (48 − 40)/h² > 0.",
      },
    },
    {
      kind: "formal",
      title: "Definition and the classic equations",
      body: md`$$\nabla^2f = \nabla\cdot\nabla f = \frac{\partial^2f}{\partial x^2} + \frac{\partial^2f}{\partial y^2} + \frac{\partial^2f}{\partial z^2}.$$
Applied to a vector field, it acts componentwise: $\nabla^2\mathbf u = (\nabla^2u, \nabla^2v, \nabla^2w)$.

In polar coordinates (2D): $\nabla^2f = \dfrac{1}{r}\dfrac{\partial}{\partial r}\left(r\dfrac{\partial f}{\partial r}\right) + \dfrac{1}{r^2}\dfrac{\partial^2f}{\partial\theta^2}$.

| Equation | Form | Where |
|---|---|---|
| Laplace | $\nabla^2\phi = 0$ | potential flow, steady conduction, electrostatics |
| Poisson | $\nabla^2p = f$ | pressure in incompressible CFD, heated solids |
| Heat / diffusion | $u_t = D\nabla^2u$ | conduction, mass diffusion |
| Viscous term | $\nu\nabla^2\mathbf u$ | Navier–Stokes momentum diffusion |

**Harmonic functions** ($\nabla^2f = 0$) obey the mean value property and the maximum principle: extremes occur only on the boundary.`,
    },
    {
      kind: "visualize",
      title: "The Laplacian at work: smoothing",
      simId: "pde1d",
      params: { eq: 0, ic: 1, scheme: 0, N: 60, r: 0.3 },
      intro: md`In 1D the Laplacian is just $u_{xx}$. Here $u_t = Du_{xx}$ acts on a Gaussian bump: at the peak $u_{xx} < 0$ so it falls; on the flanks, where the curve bends upward, $u_{xx} > 0$ so they rise.`,
      prediction: {
        type: "choice",
        prompt: "Switch the initial condition to the Sine wave. Compared with the Gaussian, how does its shape evolve?",
        options: ["It keeps the same sine shape and just shrinks in amplitude", "It spreads into a Gaussian", "It moves sideways", "It sharpens"],
        explanation: "A sine is an eigenfunction of the Laplacian: ∇² sin(kx) = −k² sin(kx). So each step only rescales it, by e^(−Dk²t) overall.",
      },
      explore: md`Watch the square pulse: its corners, where the Laplacian is enormous, round off almost instantly, while the broad middle changes slowly. The total ∫u dx stays fixed: the Laplacian only moves material around.`,
    },
    {
      kind: "worked",
      title: "Worked example: a harmonic function",
      problem: md`Check that $\phi = \ln r$ (in 2D, $r = \sqrt{x^2 + y^2}$) is harmonic away from the origin.`,
      steps: [
        { label: "Polar form", body: md`$\phi$ depends only on $r$: $\nabla^2\phi = \dfrac1r\dfrac{d}{dr}\left(r\dfrac{d\phi}{dr}\right)$.` },
        { label: "Compute", body: md`$d\phi/dr = 1/r$, so $r\,d\phi/dr = 1$, and its derivative is 0.` },
        { label: "Meaning", body: md`$\nabla^2\phi = 0$ for $r > 0$. Its gradient $\nabla\phi = \hat{\mathbf r}/r$ is the 2D point source: divergence-free everywhere except the origin, where all the "source" is concentrated.` },
      ],
      takeaway: "For radially symmetric problems use the polar form of the Laplacian; ln r (2D) and 1/r (3D) are the fundamental harmonic functions.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "lap-stencil" },
    { kind: "independent", title: "On your own", templateIds: ["lap-compute", "lap-harmonic", "lap-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is the Laplacian, what does its sign tell you, and in which equations does it appear?",
      keyIdeas: ["∇²f = ∇·∇f = f_xx + f_yy + f_zz", "Proportional to (neighbourhood average − value here)", "Positive in dips, negative at bumps", "Laplace ∇²φ = 0 (steady/potential), Poisson ∇²p = f", "Diffusion uₜ = D∇²u; viscous term ν∇²u"],
      modelAnswer: md`The Laplacian is the divergence of the gradient, $f_{xx} + f_{yy} + f_{zz}$. It's proportional to how much the neighbourhood average exceeds the value at a point: positive in a dip, negative at a bump. It appears in Laplace's equation $\nabla^2\phi = 0$ (steady conduction, potential flow), Poisson's equation (pressure in incompressible CFD), the diffusion equation $u_t = D\nabla^2u$, and the viscous term $\nu\nabla^2\mathbf u$ of Navier–Stokes. Harmonic functions have no interior maxima or minima.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Potential flow around an [[airfoil-lift|airfoil]] solves $\nabla^2\phi = 0$.
- The [[navier-stokes|Navier–Stokes equations]]' viscous term is $\nu\nabla^2\mathbf u$.
- [[pressure-velocity-coupling|Projection methods]] solve a Poisson equation for pressure every time step, usually the most expensive part of an incompressible CFD code.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["lap-compute", "lap-stencil", "lap-heater"], count: 3, pass: 2 / 3 },
  ],
};
