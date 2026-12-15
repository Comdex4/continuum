import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "div-compute",
    conceptId: "divergence",
    kind: "standard",
    difficulty: 2,
    context: "computing a divergence",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([2, -1, 4]);
      const c = rng.pick([1, -2, 3]);
      const d = rng.pick([-1, 2, -3]);
      const x = rng.pick([1, 2, -1]);
      const y = rng.pick([1, 2, 3]);
      const ans = 2 * a * x + c * x + d;
      return {
        prompt: md`$\mathbf u = \big(${a}x^2 + ${b}y,\; ${c}xy + (${d})y\big)$. Find $\nabla\cdot\mathbf u$ at $(${x}, ${y})$.`,
        answerLabel: "∇·u =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`$\nabla\cdot\mathbf u = \dfrac{\partial u}{\partial x} + \dfrac{\partial v}{\partial y}$: each component differentiated in ITS OWN direction.`, md`$\partial u/\partial x = ${2 * a}x$ and $\partial v/\partial y = ${c}x + (${d})$.`],
        solution: [md`$\nabla\cdot\mathbf u = ${2 * a}x + ${c}x + (${d})$; at $x = ${x}$: $${ans}$.`],
        misconceptions: [
          { value: 2 * a * x, errorType: "conceptual" as const, message: "Add ∂v/∂y as well: divergence sums contributions from every direction." },
          { value: 2 * a * x + c * y, errorType: "algebraic" as const, message: "∂/∂y of cxy is cx, not cy." },
        ].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "div-free",
    conceptId: "divergence",
    kind: "standard",
    difficulty: 2,
    context: "making a field divergence-free",
    generate(rng) {
      const a = rng.pick([1, 2, 3, -2]);
      const b = rng.pick([1, -1, 4, 2]);
      const k = -(a + b);
      return {
        prompt: md`For what value of $k$ is $\mathbf u = (${a}x,\; ${b}y,\; kz)$ divergence-free?`,
        answerLabel: "k =",
        answer: { type: "numeric", value: k, absTol: 1e-9 },
        hints: [md`$\nabla\cdot\mathbf u = ${a} + (${b}) + k$.`],
        solution: [md`$${a} + (${b}) + k = 0\Rightarrow k = ${k}$: the fluid squeezed in one direction must spread out in another.`],
        misconceptions: [{ value: a + b, errorType: "sign", message: "Solve a + b + k = 0: k = −(a + b)." }],
      };
    },
  },
  {
    id: "div-box",
    conceptId: "divergence",
    kind: "standard",
    difficulty: 2,
    context: "outflow from a small volume",
    generate(rng) {
      const div = rng.pick([0.5, 2, -3, 4]);
      const L = rng.pick([0.01, 0.02, 0.05]);
      const flux = div * L ** 3;
      return {
        prompt: md`At a point in a gas flow, $\nabla\cdot\mathbf u = ${div}$ s⁻¹. Estimate the net volume outflow rate from a tiny cube of side ${L} m centred there.`,
        answerLabel: "outflow =",
        answer: { type: "numeric", value: flux, unit: "m^3/s", relTol: 0.003 },
        hints: [md`Divergence is outflow per unit volume: outflow $\approx(\nabla\cdot\mathbf u)\,V$.`],
        solution: [md`$V = ${L}^3 = ${fmt(L ** 3, 3)}$ m³; outflow $= ${div}\times${fmt(L ** 3, 3)} = ${fmt(flux, 3)}$ m³/s${div < 0 ? " (negative: net inflow, the gas is being compressed)" : ""}.`],
        misconceptions: [{ value: div * L * L, errorType: "conceptual", message: "Divergence is per unit VOLUME: multiply by L³, not the face area L²." }],
      };
    },
  },
  {
    id: "div-concept",
    conceptId: "divergence",
    kind: "conceptual",
    difficulty: 2,
    context: "interpreting divergence",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`The flow $\mathbf u = (x, -y)$ (stagnation flow) has $\nabla\cdot\mathbf u$:`,
          options: ["= 0: fluid is squeezed in y exactly as fast as it stretches in x", "> 0, because it spreads out in x", "< 0, because it converges in y", "Undefined at the origin"],
          fb: ["Right: ∂u/∂x + ∂v/∂y = 1 − 1 = 0. Areas of fluid patches are preserved even as they deform.", "Only half the story: it also converges in y.", "Only half the story: it also spreads in x.", "The field is smooth everywhere."],
        },
        {
          prompt: "Air in a sealed, slowly heated room expands. Its velocity field has:",
          options: ["Positive divergence", "Negative divergence", "Zero divergence", "Zero curl and therefore zero divergence"],
          fb: ["Right: each parcel's volume grows, so there's net outflow from every small region.", "That would be compression.", "Zero divergence means volume-preserving (incompressible).", "Curl and divergence are independent."],
        },
        {
          prompt: "A field can have arrows that clearly spread apart and still have zero divergence when:",
          options: ["The arrows get shorter as they spread, so the outflow per unit area drops to compensate", "Never: spreading always means positive divergence", "The field is uniform", "The arrows are all the same length"],
          fb: ["Right: a point source's field is like this: 1/r decay in 2D exactly balances the growing circumference.", "See the point source: arrows spread but ∇·u = 0 away from the origin.", "Uniform arrows don't spread.", "Equal-length spreading arrows do have positive divergence."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Divergence = net outflow from a tiny box, per unit volume."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "div-density",
    conceptId: "divergence",
    kind: "transfer",
    difficulty: 3,
    context: "density change of a compressed parcel",
    alsoExercises: ["fluid-density-pressure"],
    generate(rng) {
      const rho = rng.pick([1.2, 0.9, 2.5]);
      const div = rng.pick([-50, -20, 30, 80]);
      const rate = -rho * div;
      return {
        prompt: md`Following a fluid parcel, density changes as $\dfrac{D\rho}{Dt} = -\rho\,\nabla\cdot\mathbf u$. In the intake of a jet engine, air with $\rho = ${rho}$ kg/m³ flows through a region where $\nabla\cdot\mathbf u = ${div}$ s⁻¹. At what rate is the parcel's density changing?`,
        answerLabel: "Dρ/Dt =",
        answer: { type: "numeric", value: rate, unit: "kg/m^3/s", relTol: 0.003 },
        hints: ["Negative divergence = compression = density rising."],
        solution: [md`$D\rho/Dt = -${rho}\times(${div}) = ${fmt(rate, 4)}$ kg/(m³·s): the parcel is being ${rate > 0 ? "compressed" : "expanded"}.`],
        misconceptions: [{ value: -rate, errorType: "sign", message: "Outflow (positive divergence) thins the parcel: Dρ/Dt = −ρ∇·u." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "divergence",
  minutes: 30,
  objective: "Compute the divergence of a vector field and interpret it as net outflow per unit volume, including the incompressibility condition ∇·u = 0.",
  stages: [
    {
      kind: "motivation",
      title: "Is fluid piling up or draining away?",
      body: md`Pick any small region of a flow. Fluid enters through some faces and leaves through others. If more leaves than enters, the region is a **source**: fluid is being created there, or the fluid is expanding. If more enters, it's a **sink**, or the fluid is being compressed.

The **divergence** measures that imbalance at a point. For water, which barely compresses, the divergence of the velocity must be zero everywhere: that single equation, $\nabla\cdot\mathbf u = 0$, is half of incompressible fluid dynamics.`,
    },
    {
      kind: "intuition",
      title: "Count what leaves a tiny box",
      body: md`Put a tiny box of sides $\Delta x$, $\Delta y$ at a point. Through the right face, flow leaves at $u(x + \Delta x)\,\Delta y$; through the left face it enters at $u(x)\,\Delta y$. The net from those two faces is $\dfrac{\partial u}{\partial x}\Delta x\Delta y$. Do the same for the top and bottom faces, divide by the box's area, and you get
$$\nabla\cdot\mathbf u = \frac{\partial u}{\partial x} + \frac{\partial v}{\partial y}\;(+\,\frac{\partial w}{\partial z}).$$
So the divergence only cares how each component changes *in its own direction*: $u$ along $x$, $v$ along $y$. A flow can stretch fluid in one direction and squeeze it in another with zero net effect.`,
      question: {
        type: "choice",
        prompt: md`$\mathbf u = (3x, 0)$. A small square of fluid in this flow:`,
        options: ["Grows in area at rate 3 per unit area", "Keeps its area", "Shrinks", "Rotates"],
        explanation: "∇·u = 3 > 0: it stretches in x with nothing squeezing in y.",
      },
    },
    {
      kind: "formal",
      title: "Definition and properties",
      body: md`With the operator $\nabla = \left(\dfrac{\partial}{\partial x}, \dfrac{\partial}{\partial y}, \dfrac{\partial}{\partial z}\right)$,
$$\nabla\cdot\mathbf F = \frac{\partial F_x}{\partial x} + \frac{\partial F_y}{\partial y} + \frac{\partial F_z}{\partial z},$$
a scalar field. Its meaning is a limit:
$$\nabla\cdot\mathbf F = \lim_{V\to0}\frac{1}{V}\oint_{\partial V}\mathbf F\cdot\mathbf n\,dA,$$
net outflow per unit volume, which is the [[divergence-theorem|divergence theorem]] in miniature.

**Properties**: linear; $\nabla\cdot(\phi\mathbf F) = \phi\nabla\cdot\mathbf F + \mathbf F\cdot\nabla\phi$; $\nabla\cdot(\nabla\times\mathbf F) = 0$.

**In fluids**
- $\nabla\cdot\mathbf u$ is the rate of change of a fluid parcel's volume, per unit volume.
- Incompressible flow: $\nabla\cdot\mathbf u = 0$.
- Following a parcel, $D\rho/Dt = -\rho\,\nabla\cdot\mathbf u$.`,
    },
    {
      kind: "visualize",
      title: "Measure outflow with a box",
      simId: "vector-field",
      params: { field: 1, overlay: 1, bx: 0.5, by: 0.3, bs: 1, particles: 0 },
      intro: md`The expansion field $\mathbf u = \tfrac12(x, y)$, coloured by divergence (amber = outflow). The green control box reports its net outflow $\oint\mathbf u\cdot\mathbf n\,ds$ and that outflow divided by its area.`,
      prediction: {
        type: "choice",
        prompt: "Switch to Point source and move the box so it no longer contains the origin. Its net outflow will be:",
        options: ["Zero: what flows in one side flows out the other", "4, the source strength", "Negative", "Larger the closer the box is to the origin"],
        explanation: "Away from the origin the point source has ∇·u = 0, so any box that excludes the source has zero net outflow. Only boxes enclosing the origin collect the full strength 4.",
      },
      explore: md`Shrink the box: outflow per area approaches the divergence at its centre in every field. Try Stagnation: arrows clearly squeeze in and spread out, yet the divergence is zero everywhere. Turn on tracer particles in the Swirling drain and watch them crowd together: negative divergence.`,
    },
    {
      kind: "worked",
      title: "Worked example: is this flow incompressible?",
      problem: md`Is $\mathbf u = (x^2 - y^2,\; -2xy)$ a possible incompressible flow?`,
      steps: [
        { label: "Differentiate", body: md`$\partial u/\partial x = 2x$, $\partial v/\partial y = -2x$.` },
        { label: "Sum", body: md`$\nabla\cdot\mathbf u = 2x - 2x = 0$ everywhere.` },
        { label: "Conclusion", body: md`Yes. (It's the flow into a 60° corner; it's also curl-free, so it's a potential flow.)` },
      ],
      takeaway: "Divergence only needs each component's derivative in its own direction: two derivatives and a sum.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "div-compute" },
    { kind: "independent", title: "On your own", templateIds: ["div-free", "div-concept", "div-box"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What does the divergence of a velocity field measure, how do you compute it, and what does ∇·u = 0 mean?",
      keyIdeas: ["∇·u = ∂u/∂x + ∂v/∂y + ∂w/∂z", "Net outflow per unit volume from a tiny box", "Rate of volume change of a fluid parcel", "Each component differentiated in its own direction", "∇·u = 0: incompressible, volume-preserving"],
      modelAnswer: md`The divergence $\nabla\cdot\mathbf u = \partial u/\partial x + \partial v/\partial y + \partial w/\partial z$ measures net outflow per unit volume from an infinitesimal box, which is the rate at which a fluid parcel's volume grows, per unit volume. Positive means expansion or a source; negative means compression or a sink. $\nabla\cdot\mathbf u = 0$ means every parcel keeps its volume: the flow is incompressible, even if parcels stretch in one direction and squeeze in another.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[divergence-theorem|divergence theorem]] turns this local outflow into total outflow through any closed surface.
- [[continuity-differential|Continuity in differential form]], $\partial\rho/\partial t + \nabla\cdot(\rho\mathbf u) = 0$, is divergence applied to mass flux.
- In incompressible CFD, [[pressure-velocity-coupling|projection methods]] correct the velocity until $\nabla\cdot\mathbf u = 0$ in every cell.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["div-compute", "div-free", "div-density"], count: 3, pass: 2 / 3 },
  ],
};
