import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "bl-thickness",
    conceptId: "boundary-layer",
    kind: "standard",
    difficulty: 2,
    context: "laminar boundary-layer thickness",
    generate(rng) {
      const U = rng.pick([2, 5, 10]);
      const x = rng.pick([0.1, 0.3, 0.5]);
      const nu = rng.pick([1.5e-5, 1e-6]);
      const Rex = (U * x) / nu;
      const ans = ((5 * x) / Math.sqrt(Rex)) * 1000;
      return {
        prompt: md`${nu === 1e-6 ? "Water" : "Air"} ($\nu = ${fmt(nu, 2)}$ m²/s) flows at ${U} m/s along a smooth flat plate. Assuming the boundary layer is laminar, how thick is it ${x} m from the leading edge, in mm?`,
        answerLabel: "δ (mm) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Blasius: $\delta_{99}\approx\dfrac{5x}{\sqrt{Re_x}}$, $Re_x = Ux/\nu$.`],
        solution: [md`$Re_x = ${fmt(Rex, 4)}$; $\delta = 5(${x})/\sqrt{${fmt(Rex, 4)}} = ${fmt(ans / 1000, 3)}$ m $= ${fmt(ans, 3)}$ mm.`, Rex > 5e5 ? "Note: Re_x exceeds 5×10⁵, so in practice the layer may already be turbulent here." : "Re_x is below 5×10⁵, so a laminar layer is plausible."],
        misconceptions: [
          { value: ((5 * x) / Rex) * 1000, errorType: "algebraic" as const, message: "Divide by the SQUARE ROOT of Re_x." },
          { value: (5 * x * Math.sqrt(Rex)) * 1000, errorType: "algebraic" as const, message: "δ/x falls as Re_x grows: divide, don't multiply." },
        ],
      };
    },
  },
  {
    id: "bl-scaling",
    conceptId: "boundary-layer",
    kind: "standard",
    difficulty: 2,
    context: "how δ scales",
    generate(rng) {
      const v = rng.pick([
        { what: "the distance from the leading edge is quadrupled", ans: 2, wrong: 4 },
        { what: "the free-stream speed is quadrupled", ans: 0.5, wrong: 0.25 },
        { what: "the kinematic viscosity is multiplied by 9", ans: 3, wrong: 9 },
      ]);
      return {
        prompt: md`For a laminar boundary layer, $\delta\propto\sqrt{\nu x/U}$. By what factor does $\delta$ change if ${v.what}?`,
        answerLabel: "Factor =",
        answer: { type: "numeric", value: v.ans, relTol: 0.005 },
        hints: ["Take the square root of the change in νx/U."],
        solution: [md`Factor $= ${v.ans}$.`],
        misconceptions: [{ value: v.wrong, errorType: "conceptual" as const, message: "δ depends on the SQUARE ROOT of νx/U." }],
      };
    },
  },
  {
    id: "bl-drag",
    conceptId: "boundary-layer",
    kind: "standard",
    difficulty: 3,
    context: "skin-friction drag on a plate",
    generate(rng) {
      const U = rng.pick([1, 2, 3]);
      const L = rng.pick([0.5, 1]);
      const b = rng.pick([0.5, 1]);
      const nu = 1.5e-5;
      const rho = 1.2;
      const ReL = (U * L) / nu;
      const CD = 1.328 / Math.sqrt(ReL);
      const ans = 0.5 * rho * U * U * b * L * CD;
      return {
        prompt: md`Air ($\rho = 1.2$ kg/m³, $\nu = 1.5\times10^{-5}$ m²/s) flows at ${U} m/s along one side of a flat plate ${L} m long and ${b} m wide. With a laminar boundary layer throughout, the average skin-friction coefficient is $C_D = 1.328/\sqrt{Re_L}$. Find the drag force.`,
        answerLabel: "D =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.01 },
        hints: [md`$D = \tfrac12\rho U^2(bL)C_D$.`],
        solution: [md`$Re_L = ${fmt(ReL, 4)}$, $C_D = ${fmt(CD, 4)}$, $D = \tfrac12(1.2)(${U})^2(${b * L})(${fmt(CD, 4)}) = ${fmt(ans, 4)}$ N.`],
        misconceptions: [{ value: 0.5 * rho * U * U * b * L * (0.664 / Math.sqrt(ReL)), errorType: "conceptual" as const, message: "0.664/√Re_x is the LOCAL coefficient at the trailing edge; the average over the plate is twice that." }],
      };
    },
  },
  {
    id: "bl-concept",
    conceptId: "boundary-layer",
    kind: "conceptual",
    difficulty: 2,
    context: "boundary-layer ideas",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Inside a thin boundary layer, the pressure across the layer (from wall to edge) is:",
          options: ["Essentially constant, equal to the outer-flow pressure", "Zero", "Much higher at the wall", "Much lower at the wall"],
          fb: ["Right: ∂p/∂y ≈ 0 across a thin layer, so the outer inviscid flow imposes its pressure on the wall. That's why pressure distributions from potential flow are so useful.", "Pressure doesn't vanish.", "Only with strong curvature.", "Only with strong curvature."],
        },
        {
          prompt: "Why does a turbulent boundary layer have higher skin friction than a laminar one?",
          options: ["Turbulent mixing brings fast fluid close to the wall, steepening the velocity gradient there", "Turbulent fluid is more viscous", "It's thinner", "Pressure is higher"],
          fb: ["Right: the fuller profile has a steeper du/dy at the wall, even though the layer is thicker.", "The fluid's viscosity doesn't change; turbulent transport is an effective viscosity.", "It's actually thicker.", "Pressure across the layer is unchanged."],
        },
        {
          prompt: "Prandtl's key insight (1904) was that at high Reynolds number:",
          options: ["Viscosity matters only in a thin layer near the wall; outside, the flow is effectively inviscid", "Viscosity can be ignored everywhere", "The flow is always turbulent", "Pressure drag is zero"],
          fb: ["Right: this resolved d'Alembert's paradox and made aerodynamics computable.", "Not at the wall, where no-slip must hold.", "Boundary layers start laminar.", "Separation creates pressure drag."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Thin layer, no-slip at the wall, outer flow sets the pressure."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "bl-wing",
    conceptId: "boundary-layer",
    kind: "transfer",
    difficulty: 2,
    context: "where transition happens on a wing",
    alsoExercises: ["reynolds-number"],
    generate(rng) {
      const V = rng.pick([50, 70, 230]);
      const nu = V > 200 ? 3.9e-5 : 1.5e-5;
      const ans = ((5e5 * nu) / V) * 100;
      return {
        prompt: md`An aircraft flies at ${V} m/s where $\nu = ${fmt(nu, 2)}$ m²/s. Using flat-plate transition at $Re_x = 5\times10^5$, how far back from the leading edge, in cm, would the boundary layer turn turbulent?`,
        answerLabel: "x_tr (cm) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$x_{tr} = Re_{tr}\,\nu/V$.`],
        solution: [md`$x_{tr} = \dfrac{5\times10^5\times${fmt(nu, 2)}}{${V}} = ${fmt(ans / 100, 3)}$ m $= ${fmt(ans, 3)}$ cm.`, "On a wing with a chord of several metres, most of the boundary layer is turbulent. Laminar-flow aerofoils delay transition with favourable pressure gradients."],
        misconceptions: [{ value: (5e5 * nu) / V, errorType: "unit" as const, message: "Convert metres to centimetres." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "boundary-layer",
  minutes: 35,
  objective: "Explain why viscous effects concentrate in a thin boundary layer, estimate its thickness and skin friction, and recognise transition.",
  stages: [
    {
      kind: "motivation",
      title: "The thin layer that decides drag",
      body: md`At the Reynolds numbers of aircraft and cars, viscosity is tiny compared with inertia, yet it is responsible for skin-friction drag, flow separation, stall and heat transfer. Ludwig Prandtl's 1904 insight was that all these effects live in a very thin layer next to the surface. Outside it the flow is effectively inviscid and [[euler-equations|Euler's equations]] work; inside it, viscosity rules.`,
    },
    {
      kind: "intuition",
      title: "Diffusion versus being swept away",
      body: md`The wall stops the fluid touching it (no slip). That slowness diffuses outward through viscosity, just like heat from a hot wall: in time $t$ it reaches a distance $\sim\sqrt{\nu t}$.

But the fluid is moving downstream at speed $U$. By the time it has travelled a distance $x$ along the plate, the time available is $t = x/U$. So the affected layer is only
$$\delta\sim\sqrt{\nu x/U} = \frac{x}{\sqrt{Re_x}}.$$
At $Re_x = 10^6$ that's a thousandth of the distance travelled: a very thin layer. The layer thickens downstream (∝ √x), and at large enough $Re_x$ it becomes unstable and turns turbulent, thickening faster.`,
      question: {
        type: "choice",
        prompt: "A laminar boundary layer is 2 mm thick 0.25 m from the leading edge. How thick is it at 1 m?",
        options: ["4 mm", "8 mm", "2 mm", "16 mm"],
        explanation: "δ ∝ √x: four times the distance gives twice the thickness.",
      },
    },
    {
      kind: "formal",
      title: "Flat-plate results",
      body: md`**Boundary-layer equations** (2D, steady, thin layer): $\partial p/\partial y\approx0$ and
$$u\frac{\partial u}{\partial x} + v\frac{\partial u}{\partial y} = U\frac{dU}{dx} + \nu\frac{\partial^2u}{\partial y^2}.$$
For a flat plate ($dU/dx = 0$) Blasius' similarity solution gives:

| Quantity | Laminar (Blasius) | Turbulent (empirical) |
|---|---|---|
| Thickness $\delta_{99}$ | $5.0\,x/\sqrt{Re_x}$ | $0.37\,x/Re_x^{1/5}$ |
| Displacement thickness $\delta^*$ | $1.72\,x/\sqrt{Re_x}$ | $\approx\delta/8$ |
| Local skin friction $C_f$ | $0.664/\sqrt{Re_x}$ | $0.0592/Re_x^{1/5}$ |
| Plate average $C_D$ | $1.328/\sqrt{Re_L}$ | $0.074/Re_L^{1/5}$ |

**Transition** on a smooth flat plate typically occurs near $Re_x\approx5\times10^5$, earlier with roughness or free-stream turbulence.

**Displacement thickness** $\delta^* = \int_0^\infty(1 - u/U)\,dy$ is how far the outer flow is pushed away by the slow fluid near the wall.`,
    },
    {
      kind: "visualize",
      title: "A boundary layer growing along a plate",
      simId: "boundary-layer",
      params: { mode: 0, U: 5, fluid: 0, L: 1 },
      intro: md`Air at 5 m/s over a 1 m plate. The orange curve is $\delta(x)$, hugely exaggerated vertically; the blue curves are Blasius velocity profiles, all the same shape when scaled by $\delta$.`,
      prediction: {
        type: "choice",
        prompt: "Increase the speed to 15 m/s. What happens?",
        options: ["The layer thins and transition appears partway along the plate", "The layer thickens", "Nothing changes", "The whole plate becomes turbulent immediately"],
        explanation: "δ ∝ 1/√U thins the laminar part, but Re_L = 10⁶ now passes 5×10⁵ at x ≈ 0.5 m, where the layer becomes turbulent and thickens faster.",
      },
      explore: md`Switch to water. With $\nu$ 15 times smaller, transition moves much closer to the leading edge at the same speed. Compare the blue (laminar) and green (turbulent) profile shapes.`,
    },
    {
      kind: "worked",
      title: "Worked example: drag on a sailboat keel",
      problem: md`A keel is modelled as a flat plate 1.2 m long (chord) and 1.5 m deep, moving at 3 m/s through sea water ($\nu = 1.2\times10^{-6}$ m²/s, $\rho = 1025$ kg/m³). Estimate its skin-friction drag (both sides), assuming turbulent flow from the leading edge.`,
      steps: [
        { label: "Reynolds number", body: md`$Re_L = 3(1.2)/1.2\times10^{-6} = 3\times10^6$: well past transition.` },
        { label: "Coefficient", body: md`$C_D = 0.074/(3\times10^6)^{0.2} = 0.074/19.7 = 0.00375$.` },
        { label: "Drag", body: md`Wetted area $2(1.2)(1.5) = 3.6$ m². $D = \tfrac12(1025)(9)(3.6)(0.00375) = 62$ N.` },
        { label: "Compare", body: md`A fully laminar layer would give $C_D = 1.328/\sqrt{3\times10^6} = 0.00077$, about 5× less. That's the prize laminar-flow designs chase.` },
      ],
      takeaway: "Skin friction depends strongly on whether the boundary layer is laminar or turbulent.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "bl-thickness" },
    { kind: "independent", title: "On your own", templateIds: ["bl-scaling", "bl-drag", "bl-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Why is the boundary layer thin, how does it grow, and what changes when it becomes turbulent?",
      keyIdeas: ["Viscous diffusion √(νt) vs convection time x/U", "δ ~ x/√Re_x (laminar: 5x/√Re_x)", "Pressure imposed by outer flow (∂p/∂y ≈ 0)", "Transition near Re_x ≈ 5×10⁵", "Turbulent: thicker, fuller profile, higher skin friction"],
      modelAnswer: md`The wall's no-slip condition is felt only as far as viscosity can diffuse momentum, about $\sqrt{\nu t}$, while the flow sweeps past in time $x/U$, so $\delta\sim x/\sqrt{Re_x}$: very thin at high Reynolds number. For a laminar flat plate $\delta\approx5x/\sqrt{Re_x}$, growing as $\sqrt x$. Pressure is constant across the layer and set by the outer flow. Around $Re_x\approx5\times10^5$ the layer becomes turbulent: it grows faster, has a fuller profile, and much higher skin friction.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- An adverse pressure gradient can make the layer [[flow-separation|separate]].
- [[turbulence-intro|Turbulent boundary layers]] need [[rans-modeling|turbulence models]] in CFD.
- CFD meshes must resolve the layer with fine cells near the wall (see the [[cfd-workflow|CFD workflow]]).`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["bl-thickness", "bl-drag", "bl-wing"], count: 3, pass: 2 / 3 },
  ],
};
