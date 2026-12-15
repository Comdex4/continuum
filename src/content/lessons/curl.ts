import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "curl-compute",
    conceptId: "curl",
    kind: "standard",
    difficulty: 2,
    context: "computing the vorticity of a 2D field",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([2, -1, 3]);
      const c = rng.pick([1, -2, 4]);
      const x = rng.pick([1, 2, -1]);
      const y = rng.pick([1, -1, 2]);
      // u = a y² + c x,  v = b x² y
      const dvdx = 2 * b * x * y;
      const dudy = 2 * a * y;
      const ans = dvdx - dudy;
      return {
        prompt: md`$\mathbf u = \big(${a}y^2 + ${c}x,\; ${b}x^2y\big)$. Find the vorticity $\omega = \dfrac{\partial v}{\partial x} - \dfrac{\partial u}{\partial y}$ at $(${x}, ${y})$.`,
        answerLabel: "ω =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: [md`$\partial v/\partial x = ${2 * b}xy$; $\partial u/\partial y = ${2 * a}y$.`],
        solution: [md`$\omega = ${2 * b}(${x})(${y}) - ${2 * a}(${y}) = ${dvdx} - (${dudy}) = ${ans}$.`],
        misconceptions: [
          { value: -ans, errorType: "sign" as const, message: "The z-component of curl is ∂v/∂x − ∂u/∂y, in that order (anticlockwise positive)." },
          { value: dvdx + dudy, errorType: "sign" as const, message: "Subtract ∂u/∂y; don't add it." },
        ].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "curl-solid",
    conceptId: "curl",
    kind: "standard",
    difficulty: 2,
    context: "vorticity of solid-body rotation",
    generate(rng) {
      const rpm = rng.pick([30, 60, 120, 300]);
      const Om = (rpm * 2 * Math.PI) / 60;
      return {
        prompt: md`A cylinder of liquid spins as a solid body at ${rpm} rpm, so $\mathbf u = \Omega(-y, x)$. What is its vorticity, in s⁻¹?`,
        answerLabel: "ω =",
        answer: { type: "numeric", value: 2 * Om, unit: "s^-1", relTol: 0.003 },
        hints: [md`Convert: $\Omega = ${rpm}\times2\pi/60$ rad/s.`, md`$\omega = \partial v/\partial x - \partial u/\partial y = \Omega - (-\Omega)$.`],
        solution: [md`$\Omega = ${fmt(Om, 4)}$ rad/s, so $\omega = 2\Omega = ${fmt(2 * Om, 4)}$ s⁻¹.`, "Vorticity is twice the local angular velocity of fluid elements."],
        misconceptions: [
          { value: Om, errorType: "conceptual", message: "Vorticity is TWICE the angular velocity: ω = 2Ω." },
          { value: 2 * rpm, errorType: "unit", message: "Convert rpm to rad/s first (× 2π/60)." },
        ],
      };
    },
  },
  {
    id: "curl-circulation",
    conceptId: "curl",
    kind: "standard",
    difficulty: 2,
    context: "circulation around a small loop",
    generate(rng) {
      const w = rng.pick([0.5, 2, 4, 10]);
      const r = rng.pick([0.01, 0.05, 0.1]);
      const G = w * Math.PI * r * r;
      return {
        prompt: md`In a region where the vorticity is $\omega = ${w}$ s⁻¹ (nearly uniform), what is the circulation $\Gamma = \oint\mathbf u\cdot d\mathbf l$ around a circle of radius ${r} m?`,
        answerLabel: "Γ =",
        answer: { type: "numeric", value: G, unit: "m^2/s", relTol: 0.003 },
        hints: [md`Curl is circulation per unit area: $\Gamma\approx\omega\times\text{area}$.`],
        solution: [md`$\Gamma = ${w}\times\pi(${r})^2 = ${fmt(G, 4)}$ m²/s.`],
        misconceptions: [{ value: w * 2 * Math.PI * r, errorType: "conceptual", message: "Multiply by the enclosed AREA πr², not the circumference." }],
      };
    },
  },
  {
    id: "curl-concept",
    conceptId: "curl",
    kind: "conceptual",
    difficulty: 2,
    context: "interpreting curl",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`The shear flow $\mathbf u = (y, 0)$ has straight, parallel streamlines. Its vorticity is:`,
          options: ["Nonzero (−1): a small paddle wheel would spin", "Zero, because nothing moves in circles", "Positive", "Undefined"],
          fb: ["Right: the top of a paddle wheel is pushed faster than the bottom, so it spins clockwise: ω = −∂u/∂y = −1.", "Rotation of fluid elements, not curved paths, is what curl measures.", "Faster flow above pushes the wheel clockwise: negative.", "The field is smooth."],
        },
        {
          prompt: md`The free vortex $\mathbf u = \dfrac{\Gamma}{2\pi r}\hat{\boldsymbol\theta}$ moves fluid in circles. Away from the centre its vorticity is:`,
          options: ["Zero: elements go round the circle without spinning about themselves", "Constant, equal to Γ", "Largest far from the centre", "Negative"],
          fb: ["Right: the speed falls off as 1/r exactly fast enough that the shear cancels the turning. All the vorticity is at the core.", "Γ is the circulation of any loop around the core, not the local vorticity.", "Speed and vorticity both fall off.", "It's zero, not negative."],
        },
        {
          prompt: md`For any smooth scalar field $\phi$, $\nabla\times(\nabla\phi)$ is:`,
          options: ["Zero", "Equal to ∇²φ", "Equal to ∇φ", "Nonzero in general"],
          fb: ["Right: mixed partial derivatives are equal, so the terms cancel. Gradient fields are irrotational.", "∇²φ is the divergence of the gradient.", "Different operation.", "It's always zero for smooth φ."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Imagine a tiny paddle wheel carried by the flow: does it spin?"],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "curl-tornado",
    conceptId: "curl",
    kind: "transfer",
    difficulty: 3,
    context: "vorticity in a tornado core",
    alsoExercises: ["velocity-field"],
    generate(rng) {
      const V = rng.pick([40, 60, 90]);
      const Rc = rng.pick([50, 100, 200]);
      const w = (2 * V) / Rc;
      return {
        prompt: md`A tornado is modelled as a Rankine vortex: inside the core radius $R = ${Rc}$ m the air rotates as a solid body, reaching ${V} m/s at the core edge. What is the vorticity inside the core?`,
        answerLabel: "ω =",
        answer: { type: "numeric", value: w, unit: "s^-1", relTol: 0.003 },
        hints: [md`Solid-body rotation: $v_\theta = \Omega r$, so $\Omega = V/R$.`, md`Vorticity $= 2\Omega$.`],
        solution: [md`$\Omega = ${V}/${Rc} = ${fmt(V / Rc, 3)}$ rad/s, $\omega = 2\Omega = ${fmt(w, 3)}$ s⁻¹.`, "Outside the core the flow is a free vortex with zero vorticity: all the spin is concentrated in the core."],
        misconceptions: [{ value: V / Rc, errorType: "conceptual", message: "That's the angular velocity Ω; vorticity is 2Ω." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "curl",
  minutes: 30,
  objective: "Compute the curl of a vector field, interpret it as local rotation (vorticity) and circulation per unit area, and tell rotation of elements from curved paths.",
  stages: [
    {
      kind: "motivation",
      title: "Does the fluid spin?",
      body: md`Drop a tiny paddle wheel into a river. Near the bank, where the water is slower on one side of the wheel than the other, it spins. In the middle of a wide, uniform stream it just drifts. Around a bathtub drain the water swirls, but, surprisingly, a wheel carried round away from the centre barely spins at all.

The **curl** of a velocity field measures that local spin. In fluid dynamics it's called **vorticity**, and it's the key to understanding wakes, boundary layers, wing-tip vortices and turbulence.`,
    },
    {
      kind: "intuition",
      title: "Circulation around a tiny loop",
      body: md`Walk anticlockwise around a tiny square and add up the velocity component along your path: that's the **circulation**. On the right edge, going up, you collect $v$; on the left edge, going down, you collect $-v$. Their sum is about $\dfrac{\partial v}{\partial x}\Delta x\Delta y$. The top and bottom edges contribute $-\dfrac{\partial u}{\partial y}\Delta x\Delta y$. Divide by the area:
$$\omega = \frac{\partial v}{\partial x} - \frac{\partial u}{\partial y}.$$
This is twice the average angular velocity of the fluid element. Note what matters: how velocity varies *across* the flow. A shear flow with straight streamlines has vorticity; a free vortex with circular streamlines can have none.`,
      question: {
        type: "choice",
        prompt: md`In solid-body rotation $\mathbf u = \Omega(-y, x)$, the vorticity is:`,
        options: ["2Ω", "Ω", "0", "Ω/2"],
        explanation: "∂v/∂x = Ω and ∂u/∂y = −Ω, so ω = Ω − (−Ω) = 2Ω.",
      },
    },
    {
      kind: "formal",
      title: "Definition and properties",
      body: md`$$\nabla\times\mathbf F = \begin{vmatrix}\mathbf i & \mathbf j & \mathbf k\\ \partial_x & \partial_y & \partial_z\\ F_x & F_y & F_z\end{vmatrix} = \left(\frac{\partial F_z}{\partial y} - \frac{\partial F_y}{\partial z},\ \frac{\partial F_x}{\partial z} - \frac{\partial F_z}{\partial x},\ \frac{\partial F_y}{\partial x} - \frac{\partial F_x}{\partial y}\right).$$
For a planar flow only the $z$-component survives: $\omega = \partial v/\partial x - \partial u/\partial y$.

As a limit, the component normal to a small surface is circulation per unit area:
$$(\nabla\times\mathbf F)\cdot\mathbf n = \lim_{A\to0}\frac{1}{A}\oint\mathbf F\cdot d\mathbf l\qquad(\text{Stokes' theorem in miniature}).$$

**Properties**: $\nabla\times(\nabla\phi) = \mathbf 0$ (gradients are irrotational); $\nabla\cdot(\nabla\times\mathbf F) = 0$.

**Fluids**: vorticity $\boldsymbol\omega = \nabla\times\mathbf u$; flow with $\boldsymbol\omega = \mathbf 0$ is **irrotational** and can be written $\mathbf u = \nabla\phi$ (potential flow).`,
    },
    {
      kind: "visualize",
      title: "Paddle wheels everywhere",
      simId: "vector-field",
      params: { field: 3, overlay: 2, bx: 0.6, by: 0.4, bs: 0.8, particles: 0 },
      intro: md`Solid-body rotation, coloured by curl (amber = anticlockwise spin). The control box reports the circulation around its edge and circulation per area.`,
      prediction: {
        type: "choice",
        prompt: "Switch to Free vortex. A box that does NOT contain the origin will have circulation:",
        options: ["Zero", "Γ = 3", "Negative", "Larger nearer the centre"],
        explanation: "Away from the core the free vortex has zero vorticity, so the circulation around any loop that excludes the origin is zero. Loops that enclose the origin all give Γ = 3.",
      },
      explore: md`Try Shear: the colour shows uniform negative vorticity even though the streamlines are straight. Shrink the box anywhere and compare circulation/area with the curl at its centre. In the Swirling drain, both divergence and curl are nonzero: switch the colouring to see each.`,
    },
    {
      kind: "worked",
      title: "Worked example: a boundary layer's vorticity",
      problem: md`Near a wall, flow is approximately $u = U\sin\left(\dfrac{\pi y}{2\delta}\right)$, $v = 0$ for $0\le y\le\delta$. Where is the vorticity largest?`,
      steps: [
        { label: "Curl", body: md`$\omega = -\dfrac{\partial u}{\partial y} = -\dfrac{\pi U}{2\delta}\cos\left(\dfrac{\pi y}{2\delta}\right)$.` },
        { label: "At the wall", body: md`$y = 0$: $|\omega| = \pi U/(2\delta)$, the maximum.` },
        { label: "Edge", body: md`$y = \delta$: $\omega = 0$. The outer flow is irrotational; vorticity is born at the wall and lives in the thin boundary layer.` },
      ],
      takeaway: "Vorticity is created at solid walls by the no-slip condition; outside boundary layers and wakes, flow is often irrotational.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "curl-compute" },
    { kind: "independent", title: "On your own", templateIds: ["curl-solid", "curl-circulation", "curl-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What does the curl of a velocity field measure, how do you compute it in 2D, and why can a flow in circles be irrotational?",
      keyIdeas: ["ω = ∂v/∂x − ∂u/∂y (2D)", "Circulation per unit area around a tiny loop", "Twice the local angular velocity of fluid elements", "Shear flow has vorticity; free vortex has none away from the core", "Curl of a gradient is zero: potential flows are irrotational"],
      modelAnswer: md`Curl measures the local rotation of a field: its component normal to a surface is the circulation per unit area around a tiny loop, equal to twice the angular velocity of a fluid element. In 2D, $\omega = \partial v/\partial x - \partial u/\partial y$. It depends on how velocity varies across the flow, not on whether paths curve: a shear flow with straight streamlines has vorticity, while a free vortex's speed falls off as $1/r$ in just the way that makes elements circulate without spinning, so it's irrotational away from the core.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[vorticity]] dynamics explains wakes, wing-tip vortices and how lift is linked to circulation (the Kutta–Joukowski theorem in [[airfoil-lift]]).
- Irrotational flow allows the potential-flow model used for airfoils: $\mathbf u = \nabla\phi$ with $\nabla^2\phi = 0$ (the [[laplacian]]).
- The [[boundary-layer]] is the thin region where wall-generated vorticity lives.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["curl-compute", "curl-circulation", "curl-tornado"], count: 3, pass: 2 / 3 },
  ],
};
