import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "ldc-level",
    conceptId: "lift-drag-coefficients",
    kind: "standard",
    difficulty: 1,
    context: "lift coefficient for level flight",
    generate(rng) {
      const m = rng.pick([1100, 1500, 2400]);
      const V = rng.pick([45, 55, 70]);
      const S = rng.pick([16, 18, 24]);
      const rho = rng.pick([1.225, 1.06]);
      const W = m * 9.81;
      const ans = W / (0.5 * rho * V * V * S);
      return {
        prompt: md`A light aircraft of mass ${m} kg flies level at ${V} m/s where $\rho = ${rho}$ kg/m³. Its wing area is ${S} m². What lift coefficient must the wing produce?`,
        answerLabel: "C_L =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Level flight: $L = W = mg = \tfrac12\rho V^2SC_L$.`],
        solution: [md`$C_L = \dfrac{${fmt(W, 4)}}{\tfrac12(${rho})(${V})^2(${S})} = ${fmt(ans, 3)}$.`],
        misconceptions: [{ value: m / (0.5 * rho * V * V * S), errorType: "unit" as const, message: "Lift balances WEIGHT (mg, in newtons), not mass." }],
      };
    },
  },
  {
    id: "ldc-induced",
    conceptId: "lift-drag-coefficients",
    kind: "standard",
    difficulty: 2,
    context: "induced drag coefficient",
    generate(rng) {
      const CL = rng.pick([0.4, 0.6, 1.0]);
      const AR = rng.pick([6, 8, 10, 30]);
      const e = rng.pick([0.75, 0.85, 0.95]);
      const ans = (CL * CL) / (Math.PI * e * AR);
      return {
        prompt: md`A wing with aspect ratio ${AR} and span efficiency $e = ${e}$ flies at $C_L = ${CL}$. What is its induced drag coefficient?`,
        answerLabel: "C_Di =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$C_{D,i} = \dfrac{C_L^2}{\pi eAR}$.`],
        solution: [md`$C_{D,i} = \dfrac{${CL}^2}{\pi(${e})(${AR})} = ${fmt(ans, 3)}$.`, AR >= 30 ? "Gliders use very high aspect ratios precisely to make this term small." : "Induced drag grows with C_L², so it dominates at low speed (high C_L) and matters little at cruise."],
        misconceptions: [{ value: CL / (Math.PI * e * AR), errorType: "algebraic" as const, message: "Induced drag goes with C_L SQUARED." }],
      };
    },
  },
  {
    id: "ldc-ldmax",
    conceptId: "lift-drag-coefficients",
    kind: "standard",
    difficulty: 2,
    context: "maximum lift-to-drag ratio",
    generate(rng) {
      const CD0 = rng.pick([0.015, 0.02, 0.03]);
      const AR = rng.pick([7, 9, 12]);
      const e = rng.pick([0.8, 0.9]);
      const ans = 0.5 * Math.sqrt((Math.PI * e * AR) / CD0);
      return {
        prompt: md`An aircraft's drag polar is $C_D = ${CD0} + C_L^2/(\pi eAR)$ with $AR = ${AR}$ and $e = ${e}$. What is its maximum lift-to-drag ratio?`,
        answerLabel: "(L/D)max =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`At best $L/D$, induced drag equals parasite drag, giving $(L/D)_{max} = \tfrac12\sqrt{\pi eAR/C_{D0}}$.`],
        solution: [md`$(L/D)_{max} = \tfrac12\sqrt{\pi(${e})(${AR})/${CD0}} = ${fmt(ans, 3)}$, reached at $C_L = \sqrt{\pi eAR\,C_{D0}} = ${fmt(Math.sqrt(Math.PI * e * AR * CD0), 3)}$.`],
        misconceptions: [{ value: Math.sqrt((Math.PI * e * AR) / CD0), errorType: "algebraic" as const, message: "Don't forget the factor ½: at the optimum C_D = 2C_D0." }],
      };
    },
  },
  {
    id: "ldc-concept",
    conceptId: "lift-drag-coefficients",
    kind: "conceptual",
    difficulty: 2,
    context: "using dimensionless coefficients",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why can lift coefficients measured on a wind-tunnel model be used for the full-size aircraft?",
          options: ["C_L depends only on shape, angle of attack, Reynolds and Mach numbers; matching those makes it scale-independent", "Wind-tunnel air is the same density as at altitude", "Lift doesn't depend on size", "The model is always tested at full speed"],
          fb: ["Right: dimensional analysis. Mismatched Reynolds number is the usual caveat, which is why pressurised and cryogenic tunnels exist.", "Densities usually differ; the coefficient absorbs that.", "Lift scales with wing area.", "Models usually can't match both Re and Mach."],
        },
        {
          prompt: "Why does a finite wing produce less lift at a given angle than the 2D airfoil from the same section?",
          options: ["Tip vortices create downwash that reduces the effective angle of attack", "The tips are made of different material", "Air is heavier near the tips", "Finite wings have no camber"],
          fb: ["Right: lifting-line theory gives a ≈ 2πAR/(AR + 2): the effect shrinks as aspect ratio grows.", "Material doesn't matter to aerodynamics.", "Density is uniform.", "Camber is a section property."],
        },
        {
          prompt: "An aircraft flies slower and slower in level flight. What happens to its total drag?",
          options: ["It first falls, then rises again as induced drag (∝ 1/V²) takes over", "It falls steadily to zero", "It stays constant", "It rises steadily"],
          fb: ["Right: parasite drag ∝ V² falls but induced drag ∝ 1/V² rises; minimum drag is where they're equal, at best L/D.", "Lift must still equal weight, so induced drag grows.", "Both components change with speed.", "At high speed it rises, but not at low speed initially."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what C_L and C_D depend on, and how induced drag varies with C_L."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ldc-glide",
    conceptId: "lift-drag-coefficients",
    kind: "transfer",
    difficulty: 2,
    context: "an airliner gliding with no engines",
    alsoExercises: ["work-energy"],
    generate(rng) {
      const h = rng.pick([8, 10, 12]);
      const LD = rng.pick([15, 17, 19]);
      const ans = h * LD;
      return {
        prompt: md`An airliner loses all engine power at ${h} km altitude. Gliding at its best lift-to-drag ratio of ${LD}, roughly how far (in km, horizontally) can it travel before reaching the ground? Assume still air.`,
        answerLabel: "Range (km) ≈",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`In a steady glide the glide ratio (distance/height lost) equals $L/D$.`],
        solution: [md`Range $\approx h\times L/D = ${h}\times${LD} = ${ans}$ km.`, "In 1983 Air Canada flight 143 (the 'Gimli Glider') ran out of fuel at about 12 km and glided to a safe landing: this estimate is the calculation its pilots needed."],
        misconceptions: [{ value: h / LD, errorType: "algebraic" as const, message: "Each metre of height buys L/D metres of distance: multiply." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "lift-drag-coefficients",
  minutes: 35,
  objective: "Use lift and drag coefficients to size wings, estimate induced and parasite drag, and find the best lift-to-drag ratio.",
  stages: [
    {
      kind: "motivation",
      title: "One number for a whole aircraft",
      body: md`A 1:20 model in a wind tunnel and a full airliner at 10 km look nothing alike numerically: different speeds, densities, forces. Yet engineers predict the airliner from the model. The trick is to divide out the obvious dependencies and keep only what depends on shape. Those dimensionless numbers, $C_L$ and $C_D$, are the common language of aerodynamics, performance and design.`,
    },
    {
      kind: "intuition",
      title: "Force per unit of dynamic pressure and area",
      body: md`Aerodynamic force grows with the dynamic pressure $\tfrac12\rho V^2$ (how hard the air "hits") and the wing area $S$ (how much air is turned). Divide those out and what remains depends on shape, angle of attack and, weakly, Reynolds and Mach numbers:
$$C_L = \frac{L}{\tfrac12\rho V^2S},\qquad C_D = \frac{D}{\tfrac12\rho V^2S}.$$

A real wing pays a price for lift. Air leaks around the tips from the high-pressure underside to the low-pressure top, forming **tip vortices**. They tilt the lift backwards, and that backward component is **induced drag**. Long, slender wings (high aspect ratio) suffer least, which is why gliders and albatrosses look the way they do.`,
      question: {
        type: "choice",
        prompt: "An aircraft doubles its speed in level flight. What happens to the C_L it needs?",
        options: ["It falls to a quarter", "It halves", "It doubles", "It stays the same"],
        explanation: "Lift must still equal weight, and ½ρV²S has quadrupled, so C_L falls to ¼: the aircraft flies at a lower angle of attack.",
      },
    },
    {
      kind: "formal",
      title: "Finite wings and the drag polar",
      body: md`**Aspect ratio** $AR = b^2/S$ ($b$ = span).

**Lift curve of a finite wing** (lifting-line approximation): $C_L = a(\alpha - \alpha_{L0})$ with
$$a = \frac{2\pi AR}{AR + 2}\quad(\text{per rad}),$$
less than the 2D value $2\pi$ because of downwash.

**Drag polar:**
$$C_D = C_{D0} + \frac{C_L^2}{\pi eAR}$$
where $C_{D0}$ is the zero-lift (parasite) drag (skin friction and form drag) and $e\approx0.7$–$0.95$ is the span efficiency ($e = 1$ for an elliptical lift distribution).

**Best lift-to-drag ratio.** Maximise $C_L/C_D$: the optimum is where induced drag equals parasite drag,
$$C_L^* = \sqrt{\pi eAR\,C_{D0}},\qquad\left(\frac LD\right)_{max} = \frac12\sqrt{\frac{\pi eAR}{C_{D0}}}.$$
Graphically, it is the tangent from the origin to the drag polar.

| Aircraft | $(L/D)_{max}$ |
|---|---|
| High-performance glider | 40–60 |
| Airliner | 15–20 |
| Light aircraft | 8–12 |
| Fighter (subsonic) | 7–10 |

**Glide:** in still air the glide ratio is $L/D$: range $\approx h\,(L/D)$.`,
    },
    {
      kind: "visualize",
      title: "The drag polar",
      simId: "drag-polar",
      params: { alpha: 4, AR: 8, e: 0.85, CD0: 0.025 },
      intro: md`Left: the lift curve of a wing with aspect ratio 8 against the 2D thin-airfoil line. Right: the drag polar, with the tangent from the origin marking the best $L/D$.`,
      prediction: {
        type: "choice",
        prompt: "Raise the aspect ratio from 8 to 24 (a sailplane wing). What happens?",
        options: ["The lift curve steepens towards 2π and (L/D)max rises by about √3", "Nothing changes", "(L/D)max falls", "Only the stall angle changes"],
        explanation: "Less downwash means a steeper lift curve; induced drag falls in proportion to 1/AR, so (L/D)max ∝ √AR grows by √3 ≈ 1.7.",
      },
      explore: md`Increase $C_{D0}$ (a draggier fuselage, fixed landing gear) and watch the best $L/D$ fall and move to a higher $C_L$. Push $\alpha$ past stall and see the polar turn back.`,
    },
    {
      kind: "worked",
      title: "Worked example: cruise drag of a light aircraft",
      problem: md`A 1000 kg aircraft with $S = 16$ m², $AR = 7.5$, $e = 0.8$, $C_{D0} = 0.027$ cruises at 60 m/s at sea level ($\rho = 1.225$). Find $C_L$, $C_D$, the drag and the power required.`,
      steps: [
        { label: "Lift coefficient", body: md`$q = \tfrac12(1.225)(60^2) = 2205$ Pa; $C_L = 9810/(2205\times16) = 0.278$.` },
        { label: "Drag coefficient", body: md`$C_{D,i} = 0.278^2/(\pi\times0.8\times7.5) = 0.0041$; $C_D = 0.027 + 0.0041 = 0.0311$.` },
        { label: "Drag and power", body: md`$D = 2205\times16\times0.0311 = 1097$ N; $P = DV = 66$ kW (more at the shaft, after propeller losses).` },
        { label: "Compare with best L/D", body: md`$L/D = 0.278/0.0311 = 8.9$, while $(L/D)_{max} = \tfrac12\sqrt{\pi(0.8)(7.5)/0.027} = 13.2$ at $C_L = 0.71$, i.e. about 38 m/s. Cruising faster costs efficiency but saves time.` },
      ],
      takeaway: "Coefficients turn aircraft performance into a few lines of arithmetic.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ldc-level" },
    { kind: "independent", title: "On your own", templateIds: ["ldc-induced", "ldc-ldmax", "ldc-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Define C_L and C_D, explain where induced drag comes from, and state the condition for best lift-to-drag ratio.",
      keyIdeas: ["C = force/(½ρV²S); depends on shape, α, Re, Mach", "Finite wing: tip vortices, downwash, lower lift slope", "C_D = C_D0 + C_L²/(πeAR)", "Best L/D where induced = parasite drag", "(L/D)max = ½√(πeAR/C_D0); glide ratio = L/D"],
      modelAnswer: md`Lift and drag coefficients divide the forces by dynamic pressure and wing area, leaving numbers that depend only on shape, angle of attack, and Reynolds and Mach numbers, so they transfer between model and full scale. On a finite wing, flow around the tips creates vortices and downwash that tilt the lift backwards: induced drag, $C_L^2/(\pi eAR)$. Adding parasite drag $C_{D0}$ gives the parabolic polar. $L/D$ is maximised where induced and parasite drag are equal, giving $\tfrac12\sqrt{\pi eAR/C_{D0}}$; in a glide, distance per height equals $L/D$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Where these coefficients come from: [[airfoil-lift|airfoil lift]] and [[flow-separation|separation]] at stall.
- At high speed, $C_D$ rises sharply near Mach 1 as [[compressible-flow|compressibility]] and [[shock-waves|shocks]] appear.
- The slope of the lift curve feeds directly into [[aircraft-stability|stability]] calculations.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ldc-level", "ldc-induced", "ldc-glide"], count: 3, pass: 2 / 3 },
  ],
};
