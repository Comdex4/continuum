import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const g = 9.81;
const PATM = 101325;

const LIQUIDS = [
  { name: "fresh water", rho: 1000 },
  { name: "seawater", rho: 1025 },
  { name: "olive oil", rho: 910 },
  { name: "mercury", rho: 13600 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "hydro-depth",
    conceptId: "hydrostatic-pressure",
    kind: "standard",
    difficulty: 2,
    context: "pressure at depth",
    generate(rng) {
      const place = rng.pick([
        { where: "a diver", liquid: LIQUIDS[1], h: rng.pick([8, 12, 18, 25, 30]) },
        { where: "the bottom of a swimming pool", liquid: LIQUIDS[0], h: rng.pick([1.8, 2.5, 3.5, 4]) },
        { where: "a sensor in an oil storage tank", liquid: LIQUIDS[2], h: rng.pick([3, 5, 7]) },
      ]);
      const absolute = rng.next() < 0.4;
      const gauge = place.liquid.rho * g * place.h;
      const value = absolute ? gauge + PATM : gauge;
      return {
        prompt: md`What is the **${absolute ? "absolute" : "gauge"}** pressure on ${place.where} at a depth of $${place.h}$ m in ${place.liquid.name} ($\rho = ${place.liquid.rho}$ kg/m³)? Take $g = 9.81$ m/s²${absolute ? " and atmospheric pressure $p_{atm} = 101.3$ kPa" : ""}.`,
        answerLabel: "p =",
        answer: { type: "numeric", value, unit: "Pa", relTol: 0.01 },
        hints: [
          md`In a fluid at rest, pressure grows linearly with depth: $p = p_{surface} + \rho g h$.`,
          absolute
            ? "Absolute pressure includes the atmosphere pressing on the surface."
            : "Gauge pressure is measured relative to the atmosphere, so leave atmospheric pressure out.",
        ],
        solution: [
          md`$\rho g h = ${place.liquid.rho}\times 9.81\times ${place.h} = ${fmt(gauge, 4)}$ Pa (gauge).`,
          absolute ? md`Absolute: $${fmt(gauge, 4)} + 101\,325 = ${fmt(value, 4)}$ Pa.` : md`Gauge pressure: $${fmt(gauge / 1000, 4)}$ kPa.`,
        ],
        misconceptions: [
          absolute
            ? { value: gauge, errorType: "assumption", message: "That's gauge pressure. Absolute pressure adds the atmospheric pressure acting on the surface." }
            : { value: gauge + PATM, errorType: "assumption", message: "That's absolute pressure. Gauge pressure excludes the atmosphere." },
          { value: place.liquid.rho * place.h, errorType: "conceptual", message: "ρh has units of kg/m². Multiply by g to turn mass per area into weight per area, i.e. pressure." },
          { value: (absolute ? PATM : 0) + 1000 * g * place.h, errorType: "assumption", message: `That uses the density of fresh water; this liquid is ${place.liquid.name}.` },
        ].filter((m) => Math.abs(m.value - value) / value > 0.005),
      };
    },
  },
  {
    id: "hydro-manometer",
    conceptId: "hydrostatic-pressure",
    kind: "standard",
    difficulty: 3,
    context: "U-tube manometer",
    generate(rng) {
      const dh = rng.pick([15, 25, 40, 60, 75]);
      const liquid = rng.pick([LIQUIDS[0], LIQUIDS[3]]);
      const dp = liquid.rho * g * (dh / 1000);
      return {
        prompt: md`A U-tube manometer filled with ${liquid.name} ($\rho = ${liquid.rho}$ kg/m³) is connected between two points of a gas pipe. The liquid levels in the two arms differ by $${dh}$ mm. What is the pressure difference between the two points? (Neglect the gas's own weight.)`,
        answerLabel: md`\Delta p =`,
        answer: { type: "numeric", value: dp, unit: "Pa", relTol: 0.01 },
        hints: [
          "At the same height in a connected, static liquid, pressure is equal.",
          md`The extra column of height $\Delta h$ in one arm is supported by the pressure difference: $\Delta p = \rho g \Delta h$.`,
        ],
        solution: [md`$\Delta p = \rho g\Delta h = ${liquid.rho}\times 9.81\times ${dh / 1000} = ${fmt(dp, 3)}$ Pa.`],
        misconceptions: [
          { value: liquid.rho * g * dh, errorType: "unit", message: "Convert millimetres to metres: 1 mm = 0.001 m." },
          { value: liquid.rho === 1000 ? 13600 * g * dh / 1000 : 1000 * g * dh / 1000, errorType: "assumption", message: "Use the density of the manometer liquid that's actually in the tube." },
        ],
      };
    },
  },
  {
    id: "hydro-eardrum",
    conceptId: "hydrostatic-pressure",
    kind: "transfer",
    difficulty: 3,
    context: "eardrum force while diving",
    alsoExercises: ["fluid-density-pressure"],
    generate(rng) {
      const h = rng.pick([2, 3, 4, 5]);
      const Amm2 = rng.pick([55, 60, 65, 70]);
      const F = 1025 * g * h * Amm2 * 1e-6;
      return {
        prompt: md`A swimmer dives to $${h}$ m in seawater ($\rho = 1025$ kg/m³) without equalising their ears, so air behind the eardrum stays at surface pressure. The eardrum's area is about $${Amm2}$ mm². What net force does the water exert on the eardrum?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: F, unit: "N", relTol: 0.015 },
        hints: [
          "The net force comes from the pressure *difference* across the eardrum: water side minus air side.",
          "The air side is at surface pressure, so the difference is the gauge pressure $\\rho g h$.",
          "Force = pressure × area, with the area in m² (1 mm² = 10⁻⁶ m²).",
        ],
        solution: [
          md`$\Delta p = \rho g h = 1025\times9.81\times${h} = ${fmt(1025 * g * h, 4)}$ Pa.`,
          md`$F = \Delta p\,A = ${fmt(1025 * g * h, 4)}\times ${Amm2}\times10^{-6} = ${fmt(F, 3)}$ N, comparable to the weight of a large apple, pressing on a membrane about a tenth of a millimetre thick.`,
        ],
        misconceptions: [
          { value: (1025 * g * h + PATM) * Amm2 * 1e-6, errorType: "assumption", message: "Atmospheric pressure acts on both sides of the eardrum and cancels. Use the difference." },
          { value: 1025 * g * h * Amm2, errorType: "unit", message: "Convert the area to m²: 1 mm² = 10⁻⁶ m²." },
        ],
      };
    },
  },
  {
    id: "hydro-paradox",
    conceptId: "hydrostatic-pressure",
    kind: "conceptual",
    difficulty: 2,
    context: "hydrostatic paradox",
    generate(rng) {
      const variant = rng.pick([
        {
          prompt: "Three containers are filled with water to the same depth: a narrow tube, a wide tank, and a cone that widens upward. Which has the highest pressure at the bottom?",
          options: ["All three are equal", "The wide tank: it holds the most water", "The cone: the extra water at the top presses down", "The narrow tube: the water is concentrated"],
          fb: [
            "Right: hydrostatic pressure depends only on depth, density and g, not on the container's shape or volume.",
            "More water, but spread over a larger base. Pressure depends only on depth.",
            "The slanted walls support the extra water. Pressure at the bottom depends only on depth.",
            "Narrowness doesn't concentrate pressure; depth is all that matters.",
          ],
        },
        {
          prompt: "A dam holds back a reservoir 40 m deep and 5 km long. If the reservoir were only 50 m long but still 40 m deep, the water pressure at the base of the dam would be:",
          options: ["The same", "100 times smaller", "100 times larger", "Zero"],
          fb: [
            "Right: pressure at the base depends only on the depth of water, not on how much water lies behind the dam.",
            "Pressure depends on depth only. The length of the reservoir doesn't enter p = p₀ + ρgh.",
            "Pressure depends on depth only.",
            "There's still 40 m of water above the base.",
          ],
        },
      ]);
      return {
        prompt: variant.prompt,
        answer: { type: "choice", options: variant.options, correctIndex: 0, optionFeedback: variant.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Look at the formula $p = p_0 + \\rho g h$. Which variables appear?"],
        solution: [variant.fb[0]],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "hydrostatic-pressure",
  minutes: 8,
  objective: "Derive and use p = p₀ + ρgh for a fluid at rest.",
  stages: [
    {
      kind: "motivation",
      title: "Why dams are thicker at the bottom",
      body: md`Look at the cross-section of any large dam: a thin wall at the top, a massive wedge at the base. Divers feel their ears ache after a couple of metres. Submarines have a crush depth.

All three are the same fact: **in a fluid at rest, pressure increases with depth**. By how much, and why?`,
      question: {
        type: "choice",
        prompt: "Why does pressure increase as you go deeper in a lake?",
        options: [
          "The water below must hold up the weight of all the water above it",
          "Water is denser at depth because it's compressed",
          "Cold water sinks and presses harder",
          "Fish displace more water at depth",
        ],
        explanation: "Each layer supports the weight of the column above. (Water's compressibility is real but tiny: density changes by less than 0.5% at 1000 m.)",
      },
    },
    {
      kind: "intuition",
      title: "A column of water holding itself up",
      body: md`Imagine a vertical column of water with cross-section $A$, inside a still lake. Nothing accelerates, so the forces on it balance.

- Push down on its top: $p_{top}A$.
- Push up on its bottom: $p_{bottom}A$.
- Its weight: $mg = \rho (A h) g$.

The bottom must push up harder than the top pushes down, by exactly the weight. That's [[newtons-laws|Newton's first law]] applied to a chunk of fluid.

Notice what *doesn't* appear: the width of the lake, the shape of its banks, the total volume. Only **depth**.`,
    },
    {
      kind: "formal",
      title: "The hydrostatic equation",
      body: md`Balancing forces on the column:

$$p_{bottom}A = p_{top}A + \rho g A h \quad\Longrightarrow\quad p = p_0 + \rho g h$$

where $h$ is depth below the level where pressure is $p_0$.

In differential form (with $z$ pointing **up**): $\dfrac{dp}{dz} = -\rho g$. Pressure decreases as you go up; it's a [[derivative]] of pressure with height. When density varies with height, as in the atmosphere, you integrate this instead.

**Gauge vs absolute.** Most gauges read pressure *relative to the atmosphere*:
$$p_{gauge} = p_{abs} - p_{atm}$$
At 10 m of water, $\rho g h \approx 98$ kPa, about one extra atmosphere.`,
      question: {
        type: "choice",
        prompt: "At what depth in fresh water is the gauge pressure about 1 atmosphere (101 kPa)?",
        options: ["About 10 m", "About 1 m", "About 100 m", "About 0.76 m"],
        explanation: "$h = p/(\\rho g) = 101\\,325/(1000\\times 9.81) \\approx 10.3$ m. (0.76 m is the mercury barometer height: mercury is 13.6× denser.)",
      },
    },
    {
      kind: "visualize",
      title: "Probe the tank",
      simId: "pressure-tank",
      params: { depth: 0.5, rho: 1000, shape: 0 },
      intro: md`A tank of liquid with a movable pressure probe. Change the liquid density, the probe depth, and the container's shape.`,
      prediction: {
        type: "choice",
        prompt: "You switch from the straight tank to the funnel-shaped one (wider at the top), at the same liquid depth. The pressure at the bottom will:",
        options: ["Stay the same", "Increase, because there's more liquid", "Decrease, because the walls hold the liquid up", "Depend on where along the bottom you measure"],
        explanation: "Only depth matters: the hydrostatic paradox.",
      },
      explore: md`Drag the probe: the gauge should rise **linearly** with depth. Double the density and the slope doubles. Switch shapes at fixed depth: the bottom pressure doesn't budge.`,
    },
    {
      kind: "worked",
      title: "Worked example: a water tower",
      problem: md`A water tower's surface is 32 m above a kitchen tap. With the tap closed, what is the gauge pressure at the tap?`,
      steps: [
        { label: "Model", body: md`Closed tap means static water in a connected system. The surface is open to the atmosphere, so $p_0 = p_{atm}$ there.` },
        { label: "Apply", body: md`$p_{gauge} = \rho g h = 1000\times 9.81\times 32 = 3.14\times10^5$ Pa $= 314$ kPa.` },
        { label: "Interpret", body: md`About 3 atmospheres above ambient, typical of household water supply. The pipe route doesn't matter, only the height difference.` },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "hydro-depth" },
    { kind: "independent", title: "On your own", templateIds: ["hydro-manometer", "hydro-paradox", "hydro-eardrum"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Derive, in words, why pressure increases with depth in a still fluid, and state the formula. What is the difference between gauge and absolute pressure?",
      keyIdeas: [
        "Force balance on a column: bottom pressure supports the weight above",
        "p = p₀ + ρgh (depends only on depth, density, g)",
        "Shape/volume of container doesn't matter",
        "Gauge = absolute − atmospheric",
      ],
      modelAnswer: md`Consider a column of fluid: since it is at rest, the upward pressure force on its bottom must equal the downward pressure force on its top plus its weight. Dividing by area gives $p = p_0 + \rho g h$, so pressure rises linearly with depth and depends only on depth, density and $g$, not on the container's shape. Gauge pressure is measured relative to the atmosphere: $p_{gauge} = p_{abs} - p_{atm}$.`,
    },
    {
      kind: "application",
      title: "Blood pressure and buoyancy",
      body: md`Standing up, the blood pressure in your feet is higher than in your head by $\rho g h \approx 1060\times9.81\times1.5 \approx 16$ kPa, more than the typical diastolic pressure. That's why giraffes evolved very high blood pressure and tight skin on their legs.

The same pressure difference between the top and bottom of a submerged object pushes it upward: [[buoyancy]]. Archimedes' principle is just the hydrostatic equation integrated over a body's surface.`,
      question: {
        type: "choice",
        prompt: "Blood pressure cuffs are placed on the upper arm, roughly at heart height. Why?",
        options: [
          "To avoid adding a hydrostatic offset ρgh from height differences",
          "Because arteries are widest there",
          "Because the arm has the most blood",
          "It makes no difference where the cuff goes",
        ],
        explanation: "A cuff on the ankle of a standing person would read about 16 kPa (≈120 mmHg) higher, purely from hydrostatics.",
      },
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["hydro-depth", "hydro-eardrum", "hydro-manometer"], count: 3, pass: 2 / 3 },
  ],
};
