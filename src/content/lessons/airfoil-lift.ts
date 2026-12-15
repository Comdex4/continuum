import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "lift-equation",
    conceptId: "airfoil-lift",
    kind: "standard",
    difficulty: 2,
    context: "lift from the lift equation",
    generate(rng) {
      const plane = rng.pick([
        { name: "light aircraft", S: 16, V: [45, 55, 60], CL: [0.4, 0.5, 0.6] },
        { name: "glider", S: 11, V: [25, 30, 35], CL: [0.6, 0.8, 1.0] },
        { name: "small drone", S: 0.3, V: [12, 15, 18], CL: [0.5, 0.7] },
      ]);
      const V = rng.pick(plane.V);
      const CL = rng.pick(plane.CL);
      const rho = 1.225;
      const L = 0.5 * rho * V * V * plane.S * CL;
      return {
        prompt: md`A ${plane.name} with wing area $S = ${plane.S}$ m² flies at $${V}$ m/s at sea level ($\rho = 1.225$ kg/m³) with lift coefficient $C_L = ${CL}$. How much lift does the wing produce?`,
        answerLabel: "L =",
        answer: { type: "numeric", value: L, unit: "N", relTol: 0.01 },
        hints: [md`$L = \tfrac12\rho V^2 S C_L$: dynamic pressure × area × lift coefficient.`],
        solution: [
          md`Dynamic pressure $q = \tfrac12\rho V^2 = ${fmt(0.5 * rho * V * V, 4)}$ Pa.`,
          md`$L = qSC_L = ${fmt(0.5 * rho * V * V, 4)}\times${plane.S}\times${CL} = ${fmt(L, 3)}$ N, supporting about ${fmt(L / 9.81, 3)} kg.`,
        ],
        misconceptions: [
          { value: rho * V * V * plane.S * CL, errorType: "algebraic", message: "Dynamic pressure is ½ρV²: missing the ½." },
          { value: 0.5 * rho * V * plane.S * CL, errorType: "algebraic", message: "Lift scales with V², not V." },
        ],
      };
    },
  },
  {
    id: "lift-speed",
    conceptId: "airfoil-lift",
    kind: "standard",
    difficulty: 3,
    context: "minimum flying speed",
    alsoExercises: ["algebraic-manipulation"],
    generate(rng) {
      const m = rng.pick([700, 900, 1100, 1200]);
      const S = rng.pick([14, 16, 18]);
      const CLmax = rng.pick([1.4, 1.5, 1.6]);
      const rho = 1.225;
      const V = Math.sqrt((2 * m * 9.81) / (rho * S * CLmax));
      return {
        prompt: md`A $${m}$ kg aircraft has wing area $${S}$ m² and maximum lift coefficient $C_{L,max} = ${CLmax}$. What is its stall speed at sea level ($\rho = 1.225$ kg/m³, $g = 9.81$ m/s²) in level flight?`,
        answerLabel: md`V_s =`,
        answer: { type: "numeric", value: V, unit: "m/s", relTol: 0.01 },
        hints: [
          "In level flight, lift equals weight: $\\tfrac12\\rho V^2 S C_L = mg$.",
          md`The slowest possible speed uses the largest lift coefficient: $V_s = \sqrt{\dfrac{2mg}{\rho S C_{L,max}}}$.`,
        ],
        solution: [md`$V_s = \sqrt{\dfrac{2\times${m}\times9.81}{1.225\times${S}\times${CLmax}}} = ${fmt(V, 3)}$ m/s $\approx ${fmt(V * 1.944, 3)}$ knots.`],
        misconceptions: [
          { value: Math.sqrt((2 * m) / (rho * S * CLmax)), errorType: "conceptual", message: "Lift must balance WEIGHT (mg), not mass." },
          { value: Math.sqrt((m * 9.81) / (rho * S * CLmax)), errorType: "algebraic", message: "Keep the 2 from ½ρV² when solving for V." },
        ],
      };
    },
  },
  {
    id: "lift-thin-airfoil",
    conceptId: "airfoil-lift",
    kind: "standard",
    difficulty: 3,
    context: "thin airfoil lift slope",
    alsoExercises: ["trigonometry"],
    generate(rng) {
      const deg = rng.pick([2, 3, 4, 5, 6]);
      const CL = 2 * Math.PI * (deg * Math.PI / 180);
      return {
        prompt: md`Thin-airfoil theory predicts that a symmetric airfoil at a small angle of attack $\alpha$ has $C_L \approx 2\pi\alpha$, with $\alpha$ in radians. What lift coefficient does it predict at $\alpha = ${deg}°$?`,
        answerLabel: md`C_L \approx`,
        answer: { type: "numeric", value: CL, relTol: 0.015 },
        hints: [md`Convert degrees to radians: $\alpha = ${deg}\times\pi/180$.`],
        solution: [md`$\alpha = ${fmt((deg * Math.PI) / 180, 4)}$ rad, so $C_L = 2\pi\times${fmt((deg * Math.PI) / 180, 4)} = ${fmt(CL, 3)}$.`, "About 0.11 per degree, close to wind-tunnel measurements until stall near 12–16°."],
        misconceptions: [{ value: 2 * Math.PI * deg, errorType: "unit", message: "The formula needs α in radians (multiply degrees by π/180)." }],
      };
    },
  },
  {
    id: "lift-altitude",
    conceptId: "airfoil-lift",
    kind: "transfer",
    difficulty: 4,
    context: "take-off at a high-altitude airport",
    alsoExercises: ["ideal-gas", "bernoulli"],
    generate(rng) {
      const V0 = rng.pick([60, 70, 75, 80]);
      const T = rng.pick([288, 300, 308]);
      const pk = rng.pick([80, 75, 70]);
      const rho = (pk * 1000) / (287 * T);
      const V = V0 * Math.sqrt(1.225 / rho);
      return {
        prompt: md`An airliner lifts off at $${V0}$ m/s (true airspeed) at a sea-level airport where $\rho = 1.225$ kg/m³. At a high-altitude airport the air pressure is $${pk}$ kPa and the temperature is $${T}$ K. Using the ideal gas law ($R = 287$ J/(kg·K)), at what true airspeed must it lift off with the same weight and lift coefficient?`,
        answerLabel: "V =",
        answer: { type: "numeric", value: V, unit: "m/s", relTol: 0.015 },
        hints: [
          md`Find the density: $\rho = p/(RT)$.`,
          md`Same lift, weight and $C_L$ means $\rho V^2$ must be the same: $V_2 = V_1\sqrt{\rho_1/\rho_2}$.`,
        ],
        solution: [
          md`$\rho = ${+(pk * 1000).toFixed(6)}/(287\times${T}) = ${fmt(rho, 3)}$ kg/m³.`,
          md`$V = ${V0}\sqrt{1.225/${fmt(rho, 3)}} = ${fmt(V, 3)}$ m/s. That needs a longer runway, which is why hot, high airports have long runways and weight restrictions.`,
        ],
        misconceptions: [
          { value: V0 * (1.225 / rho), errorType: "algebraic", message: "Lift goes as ρV², so V scales with the SQUARE ROOT of the density ratio." },
          { value: V0 * Math.sqrt(rho / 1.225), errorType: "conceptual", message: "Thinner air needs a HIGHER speed for the same lift. Your ratio is inverted." },
        ],
      };
    },
  },
  {
    id: "lift-concept",
    conceptId: "airfoil-lift",
    kind: "conceptual",
    difficulty: 2,
    context: "physics of lift",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Which explanation of lift is correct?",
          options: [
            "The wing turns the airflow downward; the pressure difference that curves the flow is lower above the wing and higher below",
            "Air over the longer top surface must reach the trailing edge at the same time as air underneath, so it goes faster",
            "Air molecules bounce off the underside like hail, and nothing happens on top",
            "The wing's curved shape creates a vacuum above it",
          ],
          fb: [
            "Right: turning the flow needs a pressure difference across the curved streamlines, and by Newton's third law the wing is pushed up as it pushes air down.",
            "Equal transit time is a myth: air over the top actually arrives first. The top surface often contributes the majority of lift, but not for this reason.",
            "Most lift comes from suction on the upper surface; a pure 'bouncing' model badly underpredicts lift.",
            "The pressure above is lower than ambient, but nowhere near a vacuum: typically a few percent lower.",
          ],
        },
        {
          prompt: "Increasing angle of attack beyond about 15° on a typical wing causes lift to drop sharply. Why?",
          options: [
            "The boundary layer separates from the upper surface (stall), destroying the low-pressure region",
            "The air becomes compressible",
            "The wing stops deflecting any air",
            "Bernoulli's equation stops applying to air",
          ],
          fb: [
            "Right: the adverse pressure gradient on the upper surface becomes too strong, the boundary layer separates, and a turbulent wake replaces the smooth suction.",
            "Compressibility depends on Mach number, not angle of attack.",
            "A stalled wing still deflects air, just inefficiently and with large drag.",
            "Bernoulli still holds outside the boundary layer; what changes is the flow pattern itself.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what's needed to make a flow follow a curved path."],
        solution: [v.fb[0]],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "airfoil-lift",
  minutes: 10,
  objective: "Explain lift correctly, and use L = ½ρV²SC_L with C_L ≈ 2πα.",
  stages: [
    {
      kind: "motivation",
      title: "Holding up 400 tonnes",
      body: md`A loaded Boeing 747 weighs about 400 tonnes, around 4 million newtons, and at cruise its wings hold it up with air that's a third as dense as at sea level.

There's a famous, wrong explanation of how. By the end of this lesson you'll know the real one, be able to compute lift, and explore it in an instrument that solves the flow around a wing.`,
      question: {
        type: "choice",
        prompt: "To hold the aircraft up, the wing must push air in which direction overall?",
        options: ["Downward", "Upward", "Backward only", "It doesn't need to push air at all"],
        explanation: "Newton's third law: if air pushes the wing up, the wing pushes air down. Every lifting wing leaves a downwash behind it.",
      },
    },
    {
      kind: "intuition",
      title: "Curving the flow",
      body: md`An airfoil at a small angle meets the oncoming air and **turns** it, so that it leaves the trailing edge heading slightly downward.

Making a fluid follow a curved path takes a force toward the centre of the curve, and in a fluid that force comes from a **pressure difference**. Air curving over the top of the wing needs lower pressure near the surface than farther out. Air under the wing is slowed and pushed, so its pressure rises a little.

Low pressure on top + higher pressure below = a net upward force. The faster flow over the top, which [[bernoulli|Bernoulli]] links to lower pressure, is part of the *same* picture, not a separate cause. And by [[newtons-laws|Newton's third law]], the downward-turned air is the reaction.`,
    },
    {
      kind: "formal",
      title: "The lift equation",
      body: md`Lift scales with the **dynamic pressure** $q = \tfrac12\rho V^2$ and the wing area $S$. Everything else (shape, angle of attack, Reynolds number) is packed into the dimensionless **lift coefficient**:

$$L = \tfrac12\rho V^2\,S\,C_L$$

For a thin airfoil at small angle of attack $\alpha$ (in **radians**), potential-flow theory gives

$$C_L \approx 2\pi(\alpha - \alpha_0)$$

where $\alpha_0$ is the zero-lift angle ($0$ for a symmetric airfoil, negative for a cambered one). The lift per unit span is also $L' = \rho V\Gamma$ (the **Kutta–Joukowski theorem**), where $\Gamma$ is the circulation around the airfoil; the **Kutta condition**, that flow leaves the sharp trailing edge smoothly, fixes $\Gamma$.

**Limits:** beyond roughly 12–16° the [[flow-separation|boundary layer separates]] and the wing **stalls**. Viscous effects also reduce the slope slightly below $2\pi$.`,
      question: {
        type: "choice",
        prompt: "Doubling an aircraft's airspeed at the same angle of attack and altitude multiplies its lift by:",
        options: ["4", "2", "√2", "8"],
        explanation: "$L \\propto V^2$. That's why landing (slow) needs flaps and a high angle of attack to raise $C_L$.",
      },
    },
    {
      kind: "visualize",
      title: "Flow around an airfoil",
      simId: "airfoil",
      params: { alpha: 5, camber: 0.04, thickness: 0.12 },
      intro: md`This instrument computes **inviscid potential flow** around a Joukowski airfoil with the Kutta condition: an exact solution of the ideal-flow equations. Streamlines and the surface pressure coefficient $C_p$ are computed, not drawn by hand. It cannot show stall, because stall is a viscous effect.`,
      prediction: {
        type: "choice",
        prompt: "Increase the angle of attack from 5° to 10°. The suction peak near the leading edge on the upper surface will:",
        options: ["Become much stronger", "Disappear", "Move to the lower surface", "Stay the same"],
        explanation: "Higher α means more circulation, more turning, and much lower pressure near the upper leading edge.",
      },
      explore: md`Watch the $C_p$ plot: the upper surface (suction) does most of the work. Set $\alpha$ to the zero-lift angle with camber present: lift vanishes at a *negative* angle. Compare the computed $C_L$ with $2\pi\alpha$. Push $\alpha$ past 15° and remember: a real wing would have stalled; this ideal model will not.`,
    },
    {
      kind: "worked",
      title: "Worked example: cruise lift coefficient",
      problem: md`A 1000 kg light aircraft (wing area 16 m²) cruises at 55 m/s at 2000 m, where $\rho = 1.007$ kg/m³. What lift coefficient does it need, and what angle of attack does thin-airfoil theory suggest for a symmetric wing?`,
      steps: [
        { label: "Lift = weight", body: md`$L = mg = 9810$ N.` },
        { label: "Dynamic pressure", body: md`$q = \tfrac12\rho V^2 = 0.5\times1.007\times55^2 = 1523$ Pa.` },
        { label: "Lift coefficient", body: md`$C_L = L/(qS) = 9810/(1523\times16) = 0.40$.` },
        { label: "Angle of attack", body: md`$\alpha = C_L/2\pi = 0.064$ rad $\approx 3.7°$, a gentle cruise attitude. Real 3D wings need a bit more (finite span reduces the lift slope).` },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "lift-equation" },
    { kind: "independent", title: "On your own", templateIds: ["lift-thin-airfoil", "lift-concept", "lift-speed"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a wing generates lift without using the equal-transit-time argument. Then state the lift equation and how lift depends on speed and angle of attack.",
      keyIdeas: [
        "The wing turns the flow downward; curved flow requires a pressure difference",
        "Lower pressure above, higher below → net upward force (Newton's third law: air pushed down)",
        "L = ½ρV²SC_L; lift ∝ V²",
        "C_L ≈ 2πα (radians) until stall from flow separation",
      ],
      modelAnswer: md`A wing at an angle turns the oncoming air downward. Bending a flow along curved paths requires a pressure difference, so the pressure above the wing drops and below it rises slightly; the net pressure force is lift, and the air is pushed down in reaction. Lift is $L = \tfrac12\rho V^2SC_L$, so it grows with the square of speed; for small angles $C_L \approx 2\pi\alpha$ (radians) until the boundary layer separates and the wing stalls.`,
    },
    {
      kind: "application",
      title: "From here to engineering",
      body: md`Real aircraft design builds on this core:

- **Drag** comes with lift: skin friction from the [[boundary-layer|boundary layer]], pressure drag from separation, and *induced drag* from the wingtip vortices that finite wings shed. See [[lift-drag-coefficients]].
- At high speed, air's density changes and [[compressible-flow|compressibility]] alters the pressure distribution; near Mach 1, [[shock-waves]] form on the upper surface.
- Whether the aircraft returns to steady flight after a gust is [[aircraft-stability]].

And to compute lift on a real 3D wing with viscosity and turbulence, engineers solve the [[navier-stokes|Navier–Stokes equations]] numerically: [[cfd-workflow|CFD]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["lift-equation", "lift-speed", "lift-altitude"], count: 3, pass: 2 / 3 },
  ],
};
