import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const SEP = 1 - Math.pow(2.2, -1 / 6); // Howarth/Thwaites separation point, x/a

export const templates: ProblemTemplate[] = [
  {
    id: "sep-howarth",
    conceptId: "flow-separation",
    kind: "standard",
    difficulty: 2,
    context: "where a laminar layer separates",
    generate(rng) {
      const a = rng.pick([0.5, 1, 2, 4]);
      const ans = SEP * a * 100;
      return {
        prompt: md`A laminar boundary layer grows under a linearly decelerating outer flow $U = U_0(1 - x/a)$ with $a = ${a}$ m. Thwaites' method predicts separation at $x \approx 0.123\,a$. How far from the start, in cm, does the layer separate?`,
        answerLabel: "x_sep (cm) =",
        answer: { type: "numeric", value: ans, relTol: 0.02 },
        hints: ["Multiply a by 0.123, then convert to cm."],
        solution: [md`$x_{sep} = 0.123(${a}) = ${fmt(ans / 100, 3)}$ m $= ${fmt(ans, 3)}$ cm.`, "The outer flow has slowed by only about 12% at that point: laminar layers tolerate very little deceleration."],
        misconceptions: [{ value: a * 100, errorType: "conceptual" as const, message: "The layer separates long before the outer flow stops (x = a)." }],
      };
    },
  },
  {
    id: "sep-recovery",
    conceptId: "flow-separation",
    kind: "standard",
    difficulty: 3,
    context: "pressure rise a laminar layer can withstand",
    alsoExercises: ["bernoulli"],
    generate(rng) {
      const U0 = rng.pick([10, 20, 30]);
      const rho = 1.2;
      const r = 1 - SEP;
      const ans = 0.5 * rho * U0 * U0 * (1 - r * r);
      return {
        prompt: md`Air ($\rho = 1.2$ kg/m³) outside a boundary layer decelerates from $U_0 = ${U0}$ m/s. A laminar layer separates once the outer speed has fallen to $0.877\,U_0$. Using Bernoulli in the outer flow, how much has the pressure risen by then?`,
        answerLabel: "Δp =",
        answer: { type: "numeric", value: ans, unit: "Pa", relTol: 0.02 },
        hints: [md`$\Delta p = \tfrac12\rho(U_0^2 - U^2)$ with $U = 0.877\,U_0$.`],
        solution: [md`$\Delta p = \tfrac12(1.2)(${U0})^2(1 - 0.877^2) = ${fmt(ans, 3)}$ Pa.`, md`That's only about 23% of the dynamic pressure $\tfrac12\rho U_0^2$: the slow fluid near the wall can't climb a bigger pressure hill.`],
        misconceptions: [{ value: 0.5 * rho * U0 * U0 * (1 - r), errorType: "algebraic" as const, message: "Pressure depends on speed SQUARED: use U₀² − U²." }],
      };
    },
  },
  {
    id: "sep-drag",
    conceptId: "flow-separation",
    kind: "standard",
    difficulty: 2,
    context: "pressure drag and the drag crisis",
    generate(rng) {
      const d = rng.pick([0.2, 0.3, 0.5]);
      const V = rng.pick([20, 30, 40]);
      const rho = 1.2;
      const A = (Math.PI * d * d) / 4;
      const sub = 0.47;
      const sup = 0.15;
      const ans = 0.5 * rho * V * V * A * sup;
      return {
        prompt: md`A sphere of diameter ${d} m is in air ($\rho = 1.2$ kg/m³) at ${V} m/s. At this Reynolds number the boundary layer is turbulent before it separates, so separation happens far round the back and $C_D \approx 0.15$ (instead of 0.47 with laminar separation). Find the drag force.`,
        answerLabel: "D =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.01 },
        hints: [md`$D = \tfrac12\rho V^2 A C_D$ with frontal area $A = \pi d^2/4$.`],
        solution: [md`$A = ${fmt(A, 3)}$ m², $D = \tfrac12(1.2)(${V})^2(${fmt(A, 3)})(0.15) = ${fmt(ans, 3)}$ N.`],
        misconceptions: [
          { value: 0.5 * rho * V * V * A * sub, errorType: "conceptual" as const, message: "0.47 is the drag coefficient with LAMINAR separation; this layer is turbulent." },
          { value: 0.5 * rho * V * V * Math.PI * d * d * sup, errorType: "algebraic" as const, message: "Use the frontal (projected) area πd²/4, not the surface area." },
        ],
      };
    },
  },
  {
    id: "sep-concept",
    conceptId: "flow-separation",
    kind: "conceptual",
    difficulty: 2,
    context: "why and where flow separates",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why does a boundary layer separate in an adverse pressure gradient (pressure rising downstream)?",
          options: ["The slow fluid near the wall lacks the momentum to climb the pressure rise, stops, and reverses", "Viscosity drops in high pressure", "The outer flow becomes turbulent", "The wall becomes rough"],
          fb: ["Right: at separation ∂u/∂y = 0 at the wall, and downstream the near-wall flow runs backwards.", "Viscosity barely depends on pressure.", "Turbulence actually delays separation.", "Roughness isn't the mechanism."],
        },
        {
          prompt: "Why do golf balls have dimples?",
          options: ["They trip the boundary layer to turbulence, which stays attached longer, shrinking the wake and the pressure drag", "They reduce skin friction", "They make the ball lighter", "They make the flow fully laminar"],
          fb: ["Right: the turbulent layer's extra near-wall momentum lets it resist the adverse gradient on the back of the ball, roughly halving drag.", "Skin friction actually rises a bit; it's the pressure drag that falls.", "Mass isn't the point.", "The opposite: dimples promote turbulence."],
        },
        {
          prompt: "When an aircraft wing stalls at high angle of attack:",
          options: ["The flow separates from most of the upper surface, lift drops and drag rises sharply", "The engine stops", "The air becomes compressible", "Skin friction vanishes and lift increases"],
          fb: ["Right: the adverse pressure gradient behind the suction peak grows with angle of attack until the boundary layer can't stay attached.", "Aerodynamic stall has nothing to do with the engine.", "Stall happens at low speed.", "Lift falls at stall."],
        },
        {
          prompt: "Which flow is LEAST likely to separate?",
          options: ["Flow in a converging nozzle (accelerating)", "Flow in a wide-angle diffuser", "Flow behind a bluff body", "Flow over the upper surface of a wing at high angle of attack"],
          fb: ["Right: an accelerating outer flow means a favourable (falling) pressure gradient, which keeps the boundary layer attached and thin.", "Diffusers decelerate the flow: adverse gradient.", "Bluff bodies separate readily.", "That's how stall begins."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about the slowest fluid, right next to the wall, and whether pressure is rising or falling."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sep-golf",
    conceptId: "flow-separation",
    kind: "transfer",
    difficulty: 2,
    context: "dimples on a golf ball",
    alsoExercises: ["boundary-layer"],
    generate(rng) {
      const V = rng.pick([50, 60, 70]);
      const d = 0.0427;
      const rho = 1.2;
      const A = (Math.PI * d * d) / 4;
      const ans = 0.5 * rho * V * V * A * 0.25;
      return {
        prompt: md`A golf ball (diameter 42.7 mm) leaves the tee at ${V} m/s in air ($\rho = 1.2$ kg/m³). A smooth ball at this speed would have laminar separation and $C_D \approx 0.5$; the dimples trip the boundary layer and bring $C_D$ down to about 0.25. What is the drag force on the dimpled ball?`,
        answerLabel: "D =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.02 },
        hints: [md`$D = \tfrac12\rho V^2(\pi d^2/4)C_D$; remember to convert mm to m.`],
        solution: [md`$A = \pi(0.0427)^2/4 = ${fmt(A, 3)}$ m², $D = \tfrac12(1.2)(${V})^2(${fmt(A, 3)})(0.25) = ${fmt(ans, 3)}$ N.`, "Halving the drag roughly doubles how far the ball carries. A deliberately rougher surface wins because it changes WHERE the flow separates."],
        misconceptions: [{ value: ans * 2, errorType: "conceptual" as const, message: "That's the smooth ball (C_D ≈ 0.5); the dimpled ball has C_D ≈ 0.25." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "flow-separation",
  minutes: 30,
  objective: "Explain how an adverse pressure gradient makes a boundary layer separate, and connect separation to stall, pressure drag and the drag crisis.",
  stages: [
    {
      kind: "motivation",
      title: "When the flow lets go",
      body: md`A wing that suddenly loses lift, a car's turbulent wake, a diffuser that whistles instead of recovering pressure, a golf ball that flies twice as far because it's dimpled: all are about one event. The [[boundary-layer|boundary layer]] stops following the surface and leaves it. Separation is where most aerodynamic drag on bluff bodies comes from, and predicting it is one of the hardest jobs in CFD.`,
    },
    {
      kind: "intuition",
      title: "Climbing a pressure hill with no momentum",
      body: md`Where the outer flow slows down, Bernoulli says pressure rises: an **adverse pressure gradient**. The outer flow has plenty of momentum to push through it. But the fluid deep in the boundary layer is already slowed by friction, and it is pushed by the same pressure rise.

Like a ball rolling up a hill with too little speed, it stops, and then flows backwards. The reversed flow lifts the boundary layer off the wall, leaving a recirculating wake where the pressure stays low. Low pressure behind and high pressure in front means **pressure drag**.

A turbulent boundary layer mixes fast fluid down towards the wall, so its near-wall fluid has more momentum and climbs farther before giving up.`,
      question: {
        type: "choice",
        prompt: "A favourable pressure gradient (pressure falling downstream, as in a nozzle) tends to:",
        options: ["Keep the boundary layer thin and attached", "Cause separation", "Make the flow reverse", "Have no effect"],
        explanation: "Falling pressure pushes the slow near-wall fluid forward, so it never stalls.",
      },
    },
    {
      kind: "formal",
      title: "The separation criterion",
      body: md`At the wall, the boundary-layer momentum equation (with $u = v = 0$) reduces to
$$\mu\left.\frac{\partial^2u}{\partial y^2}\right|_{wall} = \frac{dp}{dx}.$$
So when $dp/dx > 0$ the velocity profile curves the "wrong" way near the wall, gets an inflection point, and the wall shear $\tau_w = \mu\,\partial u/\partial y|_{wall}$ falls. **Separation** is where $\tau_w = 0$; downstream, $\tau_w < 0$ (reversed flow).

**Thwaites' method** estimates laminar separation using the momentum thickness $\theta$:
$$\theta^2 = \frac{0.45\,\nu}{U^6}\int_0^x U^5\,dx,\qquad \lambda = \frac{\theta^2}{\nu}\frac{dU}{dx},$$
with separation when $\lambda\approx-0.09$. For the linearly decelerating flow $U = U_0(1 - x/a)$ (Howarth's problem) this gives
$$x_{sep}\approx0.12\,a,$$
when the outer speed has dropped by only about 12%.

**Consequences:** stall on wings, pressure drag on bluff bodies, and loss of pressure recovery in diffusers. Turbulent layers can survive a pressure rise several times larger; the **drag crisis** on spheres and cylinders ($C_D$ dropping from ~0.47 to ~0.1–0.2 near $Re\approx3\times10^5$) is the layer turning turbulent before it separates.`,
    },
    {
      kind: "visualize",
      title: "Separation under a decelerating flow",
      simId: "boundary-layer",
      params: { mode: 1, U: 5, fluid: 0, L: 1, a: 4 },
      intro: md`The outer flow slows as $U = U_0(1 - x/a)$, with $a = 4$ plate lengths. Watch the velocity profiles develop an inflection point and lose their slope at the wall.`,
      prediction: {
        type: "choice",
        prompt: "If you double the free-stream speed U₀, keeping a the same, where does the laminar layer separate?",
        options: ["At the same place, 0.123a", "Twice as far downstream", "Half as far", "It no longer separates"],
        explanation: "For this outer flow, Thwaites' λ doesn't depend on U₀ or ν at all, so the separation point is purely geometric: x ≈ 0.123a. The layer's thickness changes, but not where it lets go.",
      },
      explore: md`Shorten $a$ (a sharper deceleration) and watch separation move upstream. Compare with the flat-plate mode, where the layer never separates.`,
    },
    {
      kind: "worked",
      title: "Worked example: why diffusers have small angles",
      problem: md`Air enters a conical diffuser at 40 m/s and should leave at 20 m/s. Estimate the ideal pressure rise, and explain why the wall angle is kept to about 7°.`,
      steps: [
        { label: "Ideal pressure rise", body: md`$\Delta p = \tfrac12(1.2)(40^2 - 20^2) = 720$ Pa: 75% of the inlet dynamic pressure.` },
        { label: "Compare with laminar tolerance", body: md`A laminar layer separates after only ~23% recovery. Even turbulent layers will separate if the same pressure rise happens over a short distance.` },
        { label: "Design response", body: md`Spreading the pressure rise along a long, gently flaring diffuser (half-angle ≈ 3.5°, i.e. ~7° included) keeps $dp/dx$ small enough for the turbulent boundary layer to stay attached.` },
        { label: "If it separates", body: md`The core flow jets through without slowing, so much of the 720 Pa is never recovered, and the flow becomes unsteady and noisy.` },
      ],
      takeaway: "Separation depends on how steep the pressure rise is, not just its total size.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sep-howarth" },
    { kind: "independent", title: "On your own", templateIds: ["sep-recovery", "sep-drag", "sep-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What causes boundary-layer separation, how do you recognise it, and why do turbulent layers resist it better?",
      keyIdeas: ["Adverse pressure gradient (dp/dx > 0) decelerates near-wall fluid", "Separation: wall shear τ_w = 0, then reversed flow", "Laminar: separates after small deceleration (≈ 0.12a for Howarth flow)", "Turbulent mixing re-energises near-wall fluid", "Consequences: stall, pressure drag, drag crisis"],
      modelAnswer: md`When the outer flow decelerates, pressure rises downstream. The slow fluid near the wall feels the same pressure rise but has little momentum, so it stops and reverses. Separation is the point where the wall shear stress falls to zero; the layer lifts off and leaves a low-pressure recirculating wake, causing pressure drag or, on a wing, stall. Laminar layers separate after very little deceleration (about 12% for Howarth's linear flow). Turbulent mixing carries momentum down to the wall, so turbulent layers survive much larger pressure rises: that is why dimples and trip strips reduce drag on bluff bodies.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[airfoil-lift|Airfoils]] stall when separation spreads across the upper surface; [[lift-drag-coefficients|lift and drag coefficients]] capture this.
- Predicting separation is a classic weak spot of [[rans-modeling|RANS turbulence models]]; the k–ω SST model was designed with it in mind.
- Shock waves in transonic flow impose strong adverse gradients that can trigger [[shock-waves|shock-induced separation]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sep-howarth", "sep-drag", "sep-golf"], count: 3, pass: 2 / 3 },
  ],
};
