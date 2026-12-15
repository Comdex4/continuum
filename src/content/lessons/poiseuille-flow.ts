import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "pois-flowrate",
    conceptId: "poiseuille-flow",
    kind: "standard",
    difficulty: 2,
    context: "Hagen–Poiseuille flow rate",
    generate(rng) {
      const D = rng.pick([1, 2, 4]); // mm
      const L = rng.pick([0.1, 0.5, 1]);
      const dp = rng.pick([1000, 5000, 20000]);
      const mu = rng.pick([0.001, 0.0035, 0.05]);
      const R = D / 2000;
      const Q = (Math.PI * R ** 4 * dp) / (8 * mu * L);
      const ans = Q * 1e6 * 60; // mL/min
      return {
        prompt: md`A fluid with $\mu = ${mu}$ Pa·s flows steadily through a ${D} mm diameter tube ${L} m long under a pressure difference of ${dp.toLocaleString("en-US")} Pa. Assuming laminar flow, what is the flow rate in mL/min?`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$Q = \dfrac{\pi R^4\Delta p}{8\mu L}$ with $R$ in metres.`, "1 m³ = 10⁶ mL."],
        solution: [md`$R = ${R}$ m; $Q = \dfrac{\pi(${R})^4(${dp})}{8(${mu})(${L})} = ${fmt(Q, 4)}$ m³/s $= ${fmt(ans, 4)}$ mL/min.`],
        misconceptions: [
          { value: ((Math.PI * (D / 1000) ** 4 * dp) / (8 * mu * L)) * 6e7, errorType: "algebraic" as const, message: "Use the RADIUS (D/2) in R⁴: using D overestimates by 16×." },
          { value: ((Math.PI * R ** 2 * dp) / (8 * mu * L)) * 6e7, errorType: "algebraic" as const, message: "Flow rate scales with R⁴, not R²." },
        ],
      };
    },
  },
  {
    id: "pois-r4",
    conceptId: "poiseuille-flow",
    kind: "standard",
    difficulty: 1,
    context: "sensitivity to radius",
    generate(rng) {
      const f = rng.pick([0.9, 0.8, 0.5, 1.2]);
      const ans = f ** 4;
      return {
        prompt: md`In laminar pipe flow at fixed pressure drop, the radius is multiplied by ${f}. By what factor does the flow rate change?`,
        answerLabel: "Factor =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$Q\propto R^4$.`],
        solution: [md`$${f}^4 = ${fmt(ans, 4)}$.`, f < 1 ? "A small narrowing of a blood vessel cuts flow dramatically, which is why arterial plaques matter so much." : "A small widening increases flow a lot."],
        misconceptions: [
          { value: f * f, errorType: "conceptual" as const, message: "Q scales with R⁴: R² from area times R² from the velocity." },
          { value: f, errorType: "conceptual" as const, message: "Q ∝ R⁴." },
        ],
      };
    },
  },
  {
    id: "pois-shear",
    conceptId: "poiseuille-flow",
    kind: "standard",
    difficulty: 3,
    context: "wall shear stress and friction factor",
    generate(rng) {
      const Re = rng.pick([200, 800, 1500]);
      const ans = 64 / Re;
      return {
        prompt: md`For fully developed laminar pipe flow at $Re = ${Re}$, what is the Darcy friction factor $f$?`,
        answerLabel: "f =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`From Poiseuille's solution, $f = 64/Re$.`],
        solution: [md`$f = 64/${Re} = ${fmt(ans, 4)}$.`],
        misconceptions: [
          { value: 16 / Re, errorType: "conceptual" as const, message: "16/Re is the Fanning friction factor (¼ of Darcy)." },
          { value: 0.316 / Re ** 0.25, errorType: "conceptual" as const, message: "Blasius' formula is for turbulent flow." },
        ],
      };
    },
  },
  {
    id: "pois-concept",
    conceptId: "poiseuille-flow",
    kind: "conceptual",
    difficulty: 2,
    context: "features of Poiseuille flow",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In laminar pipe flow, the average velocity is:",
          options: ["Half the centreline velocity", "Equal to the centreline velocity", "Two-thirds of the centreline velocity", "Zero"],
          fb: ["Right: averaging the parabola u_max(1 − r²/R²) over the circular area gives u_max/2.", "Only plug flow has uniform velocity.", "2/3 is the result for flow between parallel plates.", "Only at the wall."],
        },
        {
          prompt: "Poiseuille's solution is an EXACT solution of Navier–Stokes because:",
          options: ["The convective term (u·∇)u is identically zero for this flow", "Viscosity is neglected", "The flow is turbulent", "Pressure is constant"],
          fb: ["Right: u depends only on r and points along x, so u ∂u/∂x = 0 and the equation becomes linear.", "Viscosity is essential to it.", "It's laminar.", "A pressure gradient drives it."],
        },
        {
          prompt: "Above about Re = 2300, real pipe flow:",
          options: ["Usually becomes turbulent and Poiseuille's solution no longer describes it", "Follows Poiseuille more closely", "Stops", "Becomes inviscid"],
          fb: ["Right: the exact solution still exists mathematically but is unstable to disturbances in practice.", "The laminar solution becomes unstable.", "Flow continues.", "Viscosity still matters near the wall."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["u(r) = u_max(1 − r²/R²); Q = πR⁴Δp/(8μL)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "pois-iv",
    conceptId: "poiseuille-flow",
    kind: "transfer",
    difficulty: 3,
    context: "pressure to drive an IV drip",
    alsoExercises: ["hydrostatic-pressure"],
    generate(rng) {
      const Qml = rng.pick([1, 2, 5]); // mL/min
      const D = rng.pick([0.5, 0.6]); // mm needle
      const L = rng.pick([0.03, 0.04]);
      const mu = 0.001;
      const Q = Qml / 6e7;
      const R = D / 2000;
      const dp = (8 * mu * L * Q) / (Math.PI * R ** 4);
      const ans = dp / (1000 * 9.81);
      return {
        prompt: md`An IV bag must deliver ${Qml} mL/min of a water-like solution ($\mu = 0.001$ Pa·s) through a needle ${D} mm in diameter and ${+(L * 100).toFixed(6)} cm long, which dominates the resistance. How high above the needle must the fluid surface be (ignoring vein pressure)?`,
        answerLabel: "h =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.01 },
        hints: ["Find Δp from Hagen–Poiseuille, then h = Δp/(ρg)."],
        solution: [md`$\Delta p = \dfrac{8\mu LQ}{\pi R^4} = ${fmt(dp, 4)}$ Pa; $h = \Delta p/(\rho g) = ${fmt(ans, 4)}$ m.`, "In practice the vein's pressure (≈ 1 kPa) must also be overcome, so bags hang about a metre up."],
        misconceptions: [{ value: dp, errorType: "conceptual", message: "That's the pressure in Pa; convert to a height with h = Δp/(ρg)." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "poiseuille-flow",
  minutes: 30,
  objective: "Derive and apply the Hagen–Poiseuille solution for laminar pipe flow: parabolic profile, R⁴ law and f = 64/Re.",
  stages: [
    {
      kind: "motivation",
      title: "Blood, oil and the fourth power",
      body: md`Jean Poiseuille, a physician, wanted to know how blood flows through narrow vessels. His experiments in the 1840s found that flow rate scales with the fourth power of the tube's radius. Narrow an artery by 20% and flow drops by 60%.

The same law governs oil in lubrication lines, microfluidic chips, and the laminar friction factor on every Moody chart. It is one of the few flows where the full [[navier-stokes|Navier–Stokes equations]] can be solved exactly.`,
    },
    {
      kind: "intuition",
      title: "Pressure pushes, the walls hold back",
      body: md`In a long straight pipe the flow settles into a profile that doesn't change along the pipe. Every cylindrical slug of fluid is in balance: the pressure difference across its ends pushes it forward, and the shear stress on its curved surface holds it back.

For a slug of radius $r$: pressure force $\propto r^2$, shear area $\propto r$. So shear stress grows linearly with $r$, from zero on the axis to a maximum at the wall. Shear is $\mu\,du/dr$, so the velocity is a **parabola**: fastest on the axis, zero at the wall.

The $R^4$: the average velocity scales with $R^2$ (wider pipe, less wall drag per unit of fluid), and the area also scales with $R^2$.`,
      question: {
        type: "choice",
        prompt: "Where is the shear stress largest in laminar pipe flow?",
        options: ["At the wall", "On the centreline", "Halfway out", "It's uniform"],
        explanation: "τ ∝ r: zero on the axis, maximum at r = R. That's also where du/dr is steepest.",
      },
    },
    {
      kind: "formal",
      title: "The Hagen–Poiseuille solution",
      body: md`Fully developed, steady, laminar flow in a pipe of radius $R$ with pressure gradient $-dp/dx = \Delta p/L$:
$$u(r) = \frac{\Delta p}{4\mu L}\left(R^2 - r^2\right) = u_{\max}\left(1 - \frac{r^2}{R^2}\right).$$

| Quantity | Result |
|---|---|
| Flow rate | $Q = \dfrac{\pi R^4\Delta p}{8\mu L}$ |
| Mean velocity | $\bar V = u_{\max}/2$ |
| Wall shear | $\tau_w = \dfrac{R\,\Delta p}{2L} = \dfrac{8\mu\bar V}{D}$ |
| Darcy friction factor | $f = \dfrac{64}{Re}$ |

Valid for $Re = \bar VD/\nu\lesssim 2300$ and beyond the **entrance length** $L_e\approx0.06\,Re\,D$.

It comes from Navier–Stokes in cylindrical coordinates: $\dfrac{\mu}{r}\dfrac{d}{dr}\left(r\dfrac{du}{dr}\right) = \dfrac{dp}{dx}$, with $u(R) = 0$ and $u$ finite at $r = 0$.`,
    },
    {
      kind: "visualize",
      title: "Laminar pipe flow in Reynolds' experiment",
      simId: "reynolds",
      params: { V: 0.05, D: 20, nu: 1 },
      intro: md`At low speed the dye stays in a thin straight line and the velocity profile is Poiseuille's parabola. The readout shows $f = 64/Re$.`,
      prediction: {
        type: "choice",
        prompt: "Raise the speed until Re passes about 4000. What happens to the velocity profile?",
        options: ["It becomes much flatter in the core with steep gradients near the wall", "It stays parabolic", "It becomes more pointed", "It reverses"],
        explanation: "Turbulent mixing evens out the core velocity; the friction factor jumps above the laminar 64/Re line.",
      },
      explore: md`Compare the friction factor just below and just above transition. At the same Re, which regime costs more pumping power?`,
    },
    {
      kind: "worked",
      title: "Worked example: oil in a lubrication line",
      problem: md`Oil ($\mu = 0.1$ Pa·s, $\rho = 900$ kg/m³) flows at 2 L/min through a 4 mm tube 2 m long. Find the pressure drop and check that the flow is laminar.`,
      steps: [
        { label: "Flow rate", body: md`$Q = 2/60\,000 = 3.33\times10^{-5}$ m³/s; $R = 0.002$ m.` },
        { label: "Pressure drop", body: md`$\Delta p = \dfrac{8\mu LQ}{\pi R^4} = \dfrac{8(0.1)(2)(3.33\times10^{-5})}{\pi(1.6\times10^{-11})} = 1.06\times10^6$ Pa ≈ 10.6 bar.` },
        { label: "Check Re", body: md`$\bar V = Q/\pi R^2 = 2.65$ m/s; $Re = 900(2.65)(0.004)/0.1 = 95$. Laminar ✓.` },
      ],
      takeaway: "Viscous fluids in small tubes need large pressures, and the R⁴ law makes tube size critical.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "pois-flowrate" },
    { kind: "independent", title: "On your own", templateIds: ["pois-r4", "pois-shear", "pois-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe Poiseuille flow: the force balance, the profile, the flow-rate law and when it applies.",
      keyIdeas: ["Pressure force on a slug balances wall shear", "τ ∝ r ⇒ parabolic u(r)", "Q = πR⁴Δp/(8μL)", "V̄ = u_max/2; f = 64/Re", "Laminar (Re < 2300), fully developed"],
      modelAnswer: md`In fully developed laminar pipe flow, the pressure force on any cylindrical slug balances the viscous shear on its surface, so shear grows linearly with radius and the velocity profile is a parabola, $u = u_{\max}(1 - r^2/R^2)$, with mean velocity half the maximum. The flow rate is $Q = \pi R^4\Delta p/(8\mu L)$, very sensitive to radius, and the friction factor is $64/Re$. It's an exact Navier–Stokes solution, valid below about $Re = 2300$ and away from the entrance.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The laminar line on the Moody chart used in the [[energy-equation|energy equation]].
- At higher $Re$ the flow becomes [[turbulence-intro|turbulent]] and friction rises sharply.
- Validating a CFD code often starts by reproducing Poiseuille flow (see the [[cfd-workflow|CFD workflow]]).`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["pois-flowrate", "pois-r4", "pois-iv"], count: 3, pass: 2 / 3 },
  ],
};
