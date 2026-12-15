import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "ns-couette",
    conceptId: "navier-stokes",
    kind: "standard",
    difficulty: 2,
    context: "shear stress in Couette flow",
    generate(rng) {
      const mu = rng.pick([0.001, 0.08, 0.5]);
      const U = rng.pick([0.5, 1, 2]);
      const h = rng.pick([0.5, 1, 2]); // mm
      const ans = (mu * U) / (h / 1000);
      return {
        prompt: md`A plate slides at ${U} m/s over a ${h} mm film of fluid with viscosity $\mu = ${mu}$ Pa·s resting on a fixed plate. Navier–Stokes gives a linear velocity profile. What shear stress does the fluid exert on the moving plate?`,
        answerLabel: "τ =",
        answer: { type: "numeric", value: ans, unit: "Pa", relTol: 0.005 },
        hints: [md`With no pressure gradient, $\mu\,d^2u/dy^2 = 0$ ⇒ $u = Uy/h$.`, md`$\tau = \mu\,du/dy = \mu U/h$.`],
        solution: [md`$\tau = ${mu}\times${U}/${h / 1000} = ${fmt(ans, 4)}$ Pa.`],
        misconceptions: [{ value: mu * U * h, errorType: "algebraic" as const, message: "Divide by the gap: τ = μU/h." }, { value: (mu * U) / h, errorType: "unit" as const, message: "Convert mm to m." }],
      };
    },
  },
  {
    id: "ns-terms",
    conceptId: "navier-stokes",
    kind: "standard",
    difficulty: 2,
    context: "relative size of terms",
    generate(rng) {
      const U = rng.pick([0.01, 1, 30]);
      const L = rng.pick([0.001, 0.1, 2]);
      const nu = rng.pick([1e-6, 1.5e-5]);
      const ans = (U * L) / nu;
      return {
        prompt: md`For a flow with speed $U = ${U}$ m/s, length scale $L = ${L}$ m and kinematic viscosity $\nu = ${fmt(nu, 2)}$ m²/s, estimate the ratio of the convective term $|(\mathbf u\cdot\nabla)\mathbf u|\sim U^2/L$ to the viscous term $|\nu\nabla^2\mathbf u|\sim\nu U/L^2$.`,
        answerLabel: "Ratio =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: ["Divide the two estimates."],
        solution: [md`$\dfrac{U^2/L}{\nu U/L^2} = \dfrac{UL}{\nu} = Re = ${fmt(ans, 3)}$.`, ans > 1000 ? "Inertia dominates: viscosity matters only in thin boundary layers." : ans < 1 ? "Viscosity dominates: creeping (Stokes) flow." : "Both matter."],
        misconceptions: [{ value: nu / (U * L), errorType: "algebraic" as const, message: "That's the inverse: convective over viscous is UL/ν." }],
      };
    },
  },
  {
    id: "ns-gravity-film",
    conceptId: "navier-stokes",
    kind: "standard",
    difficulty: 3,
    context: "film flowing down a wall",
    generate(rng) {
      const h = rng.pick([0.5, 1, 2]); // mm
      const nu = rng.pick([1e-6, 1e-4]);
      const ans = (9.81 * (h / 1000) ** 2) / (2 * nu);
      return {
        prompt: md`A liquid film of thickness ${h} mm ($\nu = ${fmt(nu, 2)}$ m²/s) flows steadily down a vertical wall under gravity. Navier–Stokes gives $u(y) = \dfrac{g}{\nu}\left(hy - \tfrac12y^2\right)$, with $y$ measured from the wall. What is the speed at the free surface?`,
        answerLabel: "u_s =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: ["Evaluate at y = h, in metres."],
        solution: [md`$u_s = \dfrac{g h^2}{2\nu} = \dfrac{9.81\times(${h / 1000})^2}{2\times${fmt(nu, 2)}} = ${fmt(ans, 4)}$ m/s.`],
        misconceptions: [{ value: (9.81 * (h / 1000) ** 2) / nu, errorType: "algebraic" as const, message: "At y = h: hy − ½y² = ½h²." }],
      };
    },
  },
  {
    id: "ns-concept",
    conceptId: "navier-stokes",
    kind: "conceptual",
    difficulty: 2,
    context: "structure of the equations",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "What makes the Navier–Stokes equations so hard to solve in general?",
          options: ["The nonlinear convective term (u·∇)u", "The pressure term", "Gravity", "The time derivative"],
          fb: ["Right: velocity multiplies its own gradient, coupling all scales and allowing turbulence.", "Pressure is linear in the equations (though it must be found to enforce ∇·u = 0).", "Gravity is a constant body force.", "Linear diffusion problems also have time derivatives and are easy."],
        },
        {
          prompt: "In incompressible Navier–Stokes, the role of pressure is to:",
          options: ["Enforce ∇·u = 0 at every instant", "Store heat", "Set the viscosity", "Provide the boundary conditions"],
          fb: ["Right: there's no separate equation for p; it adjusts instantly so the velocity stays divergence-free.", "That's temperature's role.", "Viscosity is a fluid property.", "Boundary conditions come from walls and inlets."],
        },
        {
          prompt: "The no-slip condition means that at a solid wall:",
          options: ["The fluid velocity equals the wall's velocity", "The fluid can slide freely", "The pressure is zero", "The shear stress is zero"],
          fb: ["Right: this is what creates boundary layers and skin-friction drag.", "That's the inviscid (Euler) condition.", "Pressure at a wall is generally nonzero.", "Wall shear is usually at its largest there."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["ρ Du/Dt = −∇p + μ∇²u + ρg, ∇·u = 0, no-slip at walls."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ns-bearing",
    conceptId: "navier-stokes",
    kind: "transfer",
    difficulty: 3,
    context: "torque in a journal bearing",
    alsoExercises: ["viscosity"],
    generate(rng) {
      const mu = rng.pick([0.03, 0.06, 0.1]);
      const R = rng.pick([0.02, 0.05]);
      const Lb = rng.pick([0.05, 0.1]);
      const c = rng.pick([0.05, 0.1]); // mm
      const rpm = rng.pick([1500, 3000]);
      const omega = (rpm * 2 * Math.PI) / 60;
      const tau = (mu * omega * R) / (c / 1000);
      const ans = tau * 2 * Math.PI * R * Lb * R;
      return {
        prompt: md`A shaft of radius ${+(R * 1000).toFixed(6)} mm spins at ${rpm} rpm in a bearing ${+(Lb * 1000).toFixed(6)} mm long with radial clearance ${c} mm filled with oil ($\mu = ${mu}$ Pa·s). Treating the thin film as Couette flow, what torque does the oil resist with?`,
        answerLabel: "T =",
        answer: { type: "numeric", value: ans, unit: "N*m", relTol: 0.01 },
        hints: [md`Surface speed $U = \omega R$; $\tau = \mu U/c$.`, md`Torque $= \tau\times(2\pi RL)\times R$.`],
        solution: [md`$\omega = ${fmt(omega, 4)}$ rad/s; $\tau = ${mu}\times${fmt(omega * R, 4)}/(${fmt(c / 1000, 2)}) = ${fmt(tau, 4)}$ Pa; $T = \tau\,2\pi R^2L = ${fmt(ans, 4)}$ N·m.`],
        misconceptions: [{ value: tau * 2 * Math.PI * R * Lb, errorType: "conceptual", message: "That's the force. Multiply by the radius for torque." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "navier-stokes",
  minutes: 40,
  objective: "Understand each term of the incompressible Navier–Stokes equations, the no-slip condition, and solve simple exact cases.",
  stages: [
    {
      kind: "motivation",
      title: "The equations of fluid motion",
      body: md`Blood in arteries, air over a wing, ocean currents, a cup of coffee being stirred: as far as anyone knows, every one of these obeys the Navier–Stokes equations. Whether smooth solutions always exist in 3D is still one of the Clay Mathematics Institute's million-dollar problems.

Every CFD code you'll meet solves some form of these equations. This lesson is about understanding them term by term.`,
    },
    {
      kind: "intuition",
      title: "Euler plus friction",
      body: md`Start from [[euler-equations|Euler's equations]]: a parcel accelerates because of pressure differences and gravity. Now add viscous friction with its neighbours.

[[viscosity|Viscosity]] transmits shear: a fast layer drags a slow one along. The net viscous force on a parcel depends on how its velocity differs from the average of its surroundings, which is exactly what the [[laplacian|Laplacian]] measures. So viscosity adds $\mu\nabla^2\mathbf u$: momentum **diffuses** just like heat does, with diffusivity $\nu = \mu/\rho$.

Viscosity also changes the boundary condition: fluid sticks to walls (**no slip**). That's the seed of boundary layers, skin friction and much of drag.`,
      question: {
        type: "choice",
        prompt: "In the viscous term ν∇²u, the kinematic viscosity ν plays the same role as:",
        options: ["The diffusivity D in the diffusion equation", "The density", "The pressure", "The speed of sound"],
        explanation: "∂u/∂t = ν∇²u is the diffusion equation: momentum spreads by viscosity the way heat spreads by conduction.",
      },
    },
    {
      kind: "formal",
      title: "Incompressible Navier–Stokes",
      body: md`$$\underbrace{\rho\left(\frac{\partial\mathbf u}{\partial t} + (\mathbf u\cdot\nabla)\mathbf u\right)}_{\text{mass × acceleration}} = \underbrace{-\nabla p}_{\text{pressure}} + \underbrace{\mu\nabla^2\mathbf u}_{\text{viscous}} + \underbrace{\rho\mathbf g}_{\text{body}},\qquad\nabla\cdot\mathbf u = 0.$$
Four equations (three momentum + continuity) for four unknowns $(u, v, w, p)$.

**Boundary conditions:** no slip and no penetration at walls ($\mathbf u = \mathbf u_{\text{wall}}$); specified velocity or pressure at inlets and outlets.

**Non-dimensional form** with $\mathbf u^* = \mathbf u/U$, $\mathbf x^* = \mathbf x/L$, $p^* = p/\rho U^2$:
$$\frac{D\mathbf u^*}{Dt^*} = -\nabla^*p^* + \frac{1}{Re}\nabla^{*2}\mathbf u^*,\qquad Re = \frac{UL}{\nu}.$$
So the [[reynolds-number|Reynolds number]] is the only parameter: flows with the same geometry and $Re$ are similar.

**Exact solutions** exist when the convective term vanishes, e.g. parallel flows $\mathbf u = (u(y), 0, 0)$:
$$0 = -\frac{dp}{dx} + \mu\frac{d^2u}{dy^2}.$$`,
    },
    {
      kind: "visualize",
      title: "An exact solution: Couette–Poiseuille flow",
      simId: "couette",
      params: { U: 1, h: 1, mu: 1, P: 0 },
      intro: md`Between a fixed lower plate and a moving upper plate, Navier–Stokes reduces to $\mu u'' = dp/dx$. With no pressure gradient the profile is linear (Couette flow).`,
      prediction: {
        type: "choice",
        prompt: "Add a favourable pressure gradient (P > 0). The profile becomes:",
        options: ["A straight line plus a parabola bulging forward", "Still linear but steeper", "Uniform", "Reversed near the moving plate"],
        explanation: "u'' = (1/μ)dp/dx is constant, so the solution adds a parabola to the linear Couette profile.",
      },
      explore: md`Make P negative enough (adverse gradient) to reverse the flow near the fixed wall: wall shear goes negative. That's the essence of [[flow-separation|separation]].`,
    },
    {
      kind: "worked",
      title: "Worked example: deriving plane Poiseuille flow",
      problem: md`Fluid flows between fixed plates at $y = \pm h$ driven by a constant pressure gradient $dp/dx = -G$. Find $u(y)$ and the maximum speed.`,
      steps: [
        { label: "Simplify", body: md`Steady, fully developed: $v = 0$, $u = u(y)$, so $(\mathbf u\cdot\nabla)u = u\,\partial u/\partial x = 0$.` },
        { label: "Equation", body: md`$\mu\,u'' = dp/dx = -G$.` },
        { label: "Integrate", body: md`$u = -\dfrac{G}{2\mu}y^2 + c_1y + c_2$.` },
        { label: "Boundary conditions", body: md`$u(\pm h) = 0$ ⇒ $c_1 = 0$, $c_2 = Gh^2/2\mu$. So $u = \dfrac{G}{2\mu}(h^2 - y^2)$, $u_{\max} = \dfrac{Gh^2}{2\mu}$.` },
      ],
      takeaway: "Assume a simple flow form, let terms vanish, integrate, and apply no-slip.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ns-couette" },
    { kind: "independent", title: "On your own", templateIds: ["ns-terms", "ns-gravity-film", "ns-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Write the incompressible Navier–Stokes equations, explain each term, and explain the role of Re and no-slip.",
      keyIdeas: ["ρ(∂u/∂t + u·∇u) = −∇p + μ∇²u + ρg", "∇·u = 0; pressure enforces it", "Viscous term = momentum diffusion", "No-slip at walls", "Non-dimensional: 1/Re in front of the viscous term"],
      modelAnswer: md`They are Newton's second law for a viscous fluid: density times acceleration (local plus nonlinear convective) equals the pressure gradient force plus the viscous force $\mu\nabla^2\mathbf u$ plus gravity, together with $\nabla\cdot\mathbf u = 0$. The viscous term diffuses momentum; pressure has no equation of its own but adjusts to keep the flow divergence-free. At walls the fluid sticks (no slip). In non-dimensional form the only parameter is $Re$, which sets the ratio of inertial to viscous effects.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[poiseuille-flow|Poiseuille flow]] is the classic exact solution for pipes.
- At high $Re$, viscosity matters only in [[boundary-layer|boundary layers]].
- Numerically, [[pressure-velocity-coupling|pressure–velocity coupling]] is how CFD enforces $\nabla\cdot\mathbf u = 0$.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ns-couette", "ns-gravity-film", "ns-bearing"], count: 3, pass: 2 / 3 },
  ],
};
