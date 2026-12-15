import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "cd-incompressible",
    conceptId: "continuity-differential",
    kind: "standard",
    difficulty: 2,
    context: "checking incompressibility",
    generate(rng) {
      const a = rng.pick([2, 3, 4]);
      const b = rng.pick([1, 2, 5]);
      const c = rng.pick([1, 3]);
      // u = a x² + b y, v = -2a x y + c x  → div = 2ax − 2ax = 0. Ask for v's coefficient.
      const ans = -2 * a;
      return {
        prompt: md`A 2D incompressible flow has $u = ${a}x^2 + ${b}y$ and $v = Kxy + ${c}x$. Find $K$.`,
        answerLabel: "K =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`Incompressible: $\partial u/\partial x + \partial v/\partial y = 0$.`, md`$\partial u/\partial x = ${2 * a}x$; $\partial v/\partial y = Kx$.`],
        solution: [md`$${2 * a}x + Kx = 0$ for all $x$, so $K = ${ans}$.`],
        misconceptions: [
          { value: 2 * a, errorType: "sign" as const, message: "The two terms must cancel: K = −2a." },
          { value: -a, errorType: "algebraic" as const, message: "∂(ax²)/∂x = 2ax." },
        ],
      };
    },
  },
  {
    id: "cd-3d",
    conceptId: "continuity-differential",
    kind: "standard",
    difficulty: 2,
    context: "the missing velocity component",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([1, 2, -1]);
      const z = rng.pick([1, 2, 0.5]);
      const ans = -(a + b) * z;
      return {
        prompt: md`An incompressible flow has $u = ${a}x$ and $v = ${b === -1 ? "-" : b}y$ (s⁻¹). If $w = 0$ on the plane $z = 0$, what is $w$ at $z = ${z}$ m?`,
        answerLabel: "w =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.002, absTol: 1e-9 },
        hints: [md`$\partial w/\partial z = -(\partial u/\partial x + \partial v/\partial y) = -(${a} + (${b}))$.`, "Integrate from z = 0."],
        solution: [md`$w = -(${a + b})z = ${fmt(ans, 4)}$ m/s.`],
        misconceptions: [
          { value: (a + b) * z, errorType: "sign" as const, message: "∂w/∂z must CANCEL the other terms: w = −(a + b)z." },
          { value: -(a + b), errorType: "conceptual" as const, message: "That's ∂w/∂z. Integrate to get w at the given z." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "cd-density-rate",
    conceptId: "continuity-differential",
    kind: "standard",
    difficulty: 3,
    context: "density change from mass-flux gradient",
    generate(rng) {
      const dx = rng.pick([0.1, 0.2, 0.5]);
      const m1 = rng.pick([120, 150, 200]);
      const dm = rng.pick([-6, -3, 4, 8]);
      const m2 = m1 + dm;
      const ans = -dm / (2 * dx);
      return {
        prompt: md`In a 1D compressible flow, the mass flux $\rho u$ is ${m1} kg/(m²·s) at $x = -${dx}$ m and ${m2} kg/(m²·s) at $x = +${dx}$ m. Estimate $\partial\rho/\partial t$ at $x = 0$.`,
        answerLabel: "∂ρ/∂t =",
        answer: { type: "numeric", value: ans, unit: "kg/m^3/s", relTol: 0.005 },
        hints: [md`$\dfrac{\partial\rho}{\partial t} = -\dfrac{\partial(\rho u)}{\partial x}$.`, "Use a central difference over the distance 2Δx."],
        solution: [md`$\dfrac{\partial(\rho u)}{\partial x}\approx\dfrac{${m2} - ${m1}}{${2 * dx}} = ${fmt(dm / (2 * dx), 4)}$, so $\partial\rho/\partial t = ${fmt(ans, 4)}$ kg/(m³·s).`, dm > 0 ? "More mass leaves than enters, so density falls." : "More mass enters than leaves, so density rises."],
        misconceptions: [
          { value: dm / (2 * dx), errorType: "sign" as const, message: "Net outflow (flux increasing with x) makes density DECREASE: note the minus sign." },
          { value: -dm / dx, errorType: "algebraic" as const, message: "The two points are 2Δx apart." },
        ],
      };
    },
  },
  {
    id: "cd-concept",
    conceptId: "continuity-differential",
    kind: "conceptual",
    difficulty: 2,
    context: "forms of the continuity equation",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "For an incompressible flow, the continuity equation reduces to:",
          options: ["∇·u = 0", "∂ρ/∂t = 0 only", "u = constant", "∇×u = 0"],
          fb: ["Right: with ρ constant, ∂ρ/∂t and ρ factor out, leaving the velocity field divergence-free.", "That holds, but it says nothing about the velocity field.", "Velocity can vary; only its divergence must vanish.", "That's irrotationality, a separate condition."],
        },
        {
          prompt: md`$\partial\rho/\partial t + \nabla\cdot(\rho\mathbf u) = 0$ states that:`,
          options: ["Mass is neither created nor destroyed at any point", "Momentum is conserved", "Energy is conserved", "The flow is steady"],
          fb: ["Right: local density changes only by net mass flux in or out.", "That's the momentum equation.", "That's the energy equation.", "It includes ∂ρ/∂t, so it covers unsteady flow too."],
        },
        {
          prompt: md`The equivalent form $\dfrac{D\rho}{Dt} = -\rho\nabla\cdot\mathbf u$ says a fluid particle's density rises when:`,
          options: ["The flow converges around it (∇·u < 0)", "It moves faster", "The flow diverges (∇·u > 0)", "It rotates"],
          fb: ["Right: converging flow squeezes the particle into a smaller volume.", "Speed alone doesn't change density.", "Diverging flow stretches the particle: density falls.", "Rotation alone doesn't change volume."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Continuity is conservation of mass at a point."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cd-piston",
    conceptId: "continuity-differential",
    kind: "transfer",
    difficulty: 3,
    context: "gas compressed by a piston",
    alsoExercises: ["ideal-gas", "fluid-density-pressure"],
    generate(rng) {
      const L = rng.pick([0.1, 0.2, 0.3]);
      const V = rng.pick([2, 5, 10]);
      const rho = rng.pick([1.2, 1.5, 2]);
      const ans = (rho * V) / L;
      return {
        prompt: md`A piston moves at $V = ${V}$ m/s into a closed cylinder, compressing the gas in it. At this instant the gas column is $L = ${L}$ m long with uniform density $\rho = ${rho}$ kg/m³, and the gas velocity varies linearly from $V$ at the piston to 0 at the closed end. Use the continuity equation to find $\partial\rho/\partial t$.`,
        answerLabel: "∂ρ/∂t =",
        answer: { type: "numeric", value: ans, unit: "kg/m^3/s", relTol: 0.005 },
        hints: [md`Take $x$ from the piston toward the closed end: $u = V(1 - x/L)$, so $\partial u/\partial x = -V/L$.`, md`With uniform $\rho$: $\partial\rho/\partial t = -\rho\,\partial u/\partial x$.`],
        solution: [md`$\partial\rho/\partial t = -\rho(-V/L) = ${rho}\times${V}/${L} = ${fmt(ans, 4)}$ kg/(m³·s).`, md`Check: the gas mass $\rho AL$ is fixed while $L$ shrinks at rate $V$, so $\dot\rho/\rho = V/L$. ✓`],
        misconceptions: [
          { value: -ans, errorType: "sign" as const, message: "The gas is being compressed: density increases." },
          { value: V / L, errorType: "conceptual" as const, message: "Multiply by ρ: ∂ρ/∂t = −ρ ∂u/∂x." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "continuity-differential",
  minutes: 30,
  objective: "Derive and apply the differential continuity equation, including its incompressible form ∇·u = 0.",
  stages: [
    {
      kind: "motivation",
      title: "Mass conservation, point by point",
      body: md`The [[continuity-equation|integral continuity equation]] ($A_1V_1 = A_2V_2$ in a pipe) balances mass across a whole control volume. A CFD code needs something sharper: a statement that holds at **every point** of the flow, so it can be enforced in each of millions of tiny cells.

That's the differential continuity equation. In its incompressible form, $\nabla\cdot\mathbf u = 0$, it is the constraint that makes incompressible CFD so distinctive, and it's the reason a pressure equation has to be solved at all.`,
    },
    {
      kind: "intuition",
      title: "A tiny box that can't make mass",
      body: md`Picture a tiny box fixed in space. The only way the mass inside can change is for more to flow in than out. The net outflow per unit volume is $\nabla\cdot(\rho\mathbf u)$, the [[divergence|divergence]] of the mass flux. So
$$\frac{\partial\rho}{\partial t} = -\nabla\cdot(\rho\mathbf u).$$
If density can't change (water, or air at low speed), the left side is zero and $\rho$ factors out: whatever volume flows in must flow out, so $\nabla\cdot\mathbf u = 0$. Squeeze the flow in one direction and it must spread in another.`,
      question: {
        type: "choice",
        prompt: "An incompressible 2D flow has ∂u/∂x = 3 at a point. What must ∂v/∂y be there?",
        options: ["−3", "3", "0", "Anything"],
        explanation: "∂u/∂x + ∂v/∂y = 0, so ∂v/∂y = −3: stretching in x is balanced by squeezing in y.",
      },
    },
    {
      kind: "formal",
      title: "Forms of the equation",
      body: md`**Conservative form:**
$$\frac{\partial\rho}{\partial t} + \nabla\cdot(\rho\mathbf u) = 0.$$
**Non-conservative form** (expand the divergence, use the [[material-derivative|material derivative]]):
$$\frac{D\rho}{Dt} + \rho\,\nabla\cdot\mathbf u = 0.$$
**Incompressible** ($D\rho/Dt = 0$):
$$\nabla\cdot\mathbf u = \frac{\partial u}{\partial x} + \frac{\partial v}{\partial y} + \frac{\partial w}{\partial z} = 0.$$
**Steady compressible:** $\nabla\cdot(\rho\mathbf u) = 0$.

**Derivation sketch:** for a fixed control volume, $\dfrac{d}{dt}\iiint\rho\,dV = -\oiint\rho\mathbf u\cdot\hat{\mathbf n}\,dA$. The [[divergence-theorem|divergence theorem]] turns the right side into $-\iiint\nabla\cdot(\rho\mathbf u)\,dV$; since this holds for every volume, the integrands must match.

The conservative form is the one finite-volume codes discretise, because it guarantees exact mass conservation between cells.`,
    },
    {
      kind: "visualize",
      title: "Divergence-free versus not",
      simId: "vector-field",
      params: { field: 6, overlay: 1, bx: 0.5, by: 0.5, bs: 0.8, particles: 1 },
      intro: md`Stagnation flow $0.6(x, -y)$ is incompressible: fluid squeezed vertically spreads horizontally. The colour overlay shows $\nabla\cdot\mathbf u$; the box readout gives net outflow.`,
      prediction: {
        type: "choice",
        prompt: "Drag the box anywhere. What is its net outflow?",
        options: ["Zero, wherever the box is", "Positive on the right, negative on the left", "Largest near the origin", "It depends on box size"],
        explanation: "∇·u = 0.6 − 0.6 = 0 everywhere, so by the divergence theorem every box has zero net outflow.",
      },
      explore: md`Switch to Expansion: now every box has positive outflow proportional to its area. In a real fluid that would require the density to be falling everywhere, $\partial\rho/\partial t = -\rho\nabla\cdot\mathbf u$.`,
    },
    {
      kind: "worked",
      title: "Worked example: completing a velocity field",
      problem: md`An incompressible 2D flow has $u = x^2 - y^2$. Find $v$, given $v = 0$ on $y = 0$.`,
      steps: [
        { label: "Continuity", body: md`$\dfrac{\partial v}{\partial y} = -\dfrac{\partial u}{\partial x} = -2x$.` },
        { label: "Integrate in y", body: md`$v = -2xy + f(x)$.` },
        { label: "Boundary condition", body: md`$v(x, 0) = f(x) = 0$, so $v = -2xy$.` },
        { label: "Check", body: md`$\partial u/\partial x + \partial v/\partial y = 2x - 2x = 0$. ✓ This is the flow in a 90° corner.` },
      ],
      takeaway: "Continuity links the velocity components: knowing some of them, plus a boundary condition, determines the rest.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cd-incompressible" },
    { kind: "independent", title: "On your own", templateIds: ["cd-3d", "cd-density-rate", "cd-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Write the differential continuity equation in its general and incompressible forms, and explain where it comes from.",
      keyIdeas: ["∂ρ/∂t + ∇·(ρu) = 0", "Net mass outflow from a point lowers its density", "From the integral form + divergence theorem", "Incompressible: ∇·u = 0", "Dρ/Dt = −ρ∇·u: converging flow compresses"],
      modelAnswer: md`Mass conservation at a point is $\partial\rho/\partial t + \nabla\cdot(\rho\mathbf u) = 0$: density at a point changes only through net mass flux in or out. It comes from the control-volume balance plus the divergence theorem. Equivalently $D\rho/Dt = -\rho\nabla\cdot\mathbf u$, so converging flow compresses a particle. For incompressible flow, density is constant along particles and the equation reduces to $\nabla\cdot\mathbf u = 0$: a constraint on the velocity field rather than an equation for density.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[pressure-velocity-coupling|Pressure–velocity coupling]] exists because $\nabla\cdot\mathbf u = 0$ has no time derivative: pressure must adjust to enforce it.
- [[finite-volume|Finite-volume]] codes discretise the conservative form so that mass is conserved exactly.
- In [[compressible-flow|compressible flow]], the full form with $\partial\rho/\partial t$ comes back into play.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cd-3d", "cd-density-rate", "cd-piston"], count: 3, pass: 2 / 3 },
  ],
};
