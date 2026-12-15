import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "th-sensible",
    conceptId: "temperature-heat",
    kind: "standard",
    difficulty: 1,
    context: "heat to warm a substance",
    generate(rng) {
      const sub = rng.pick([
        { name: "water", c: 4186 },
        { name: "aluminium", c: 900 },
        { name: "air (at constant pressure)", c: 1005 },
      ]);
      const m = rng.pick([0.5, 2, 5]);
      const dT = rng.pick([10, 25, 60]);
      const ans = m * sub.c * dT;
      return {
        prompt: md`How much heat is needed to raise ${m} kg of ${sub.name} by ${dT} K? (Specific heat $c = ${sub.c}$ J/(kg·K).)`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: ans, unit: "J", relTol: 0.005 },
        hints: [md`$Q = mc\Delta T$.`],
        solution: [md`$Q = ${m}\times${sub.c}\times${dT} = ${fmt(ans, 4)}$ J $= ${fmt(ans / 1000, 4)}$ kJ.`],
        misconceptions: [{ value: sub.c * dT, errorType: "conceptual" as const, message: "Multiply by the mass too." }],
      };
    },
  },
  {
    id: "th-mixing",
    conceptId: "temperature-heat",
    kind: "standard",
    difficulty: 2,
    context: "equilibrium temperature",
    generate(rng) {
      const m1 = rng.pick([0.2, 0.5, 1]);
      const T1 = rng.pick([80, 90, 70]);
      const m2 = rng.pick([0.3, 1, 2]);
      const T2 = rng.pick([10, 20, 15]);
      const ans = (m1 * T1 + m2 * T2) / (m1 + m2);
      return {
        prompt: md`${m1} kg of water at ${T1} °C is mixed with ${m2} kg of water at ${T2} °C in an insulated container. What is the final temperature, in °C?`,
        answerLabel: "T =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: ["Heat lost by the hot water = heat gained by the cold water.", md`$m_1c(T_1 - T) = m_2c(T - T_2)$; $c$ cancels.`],
        solution: [md`$T = \dfrac{${m1}(${T1}) + ${m2}(${T2})}{${m1 + m2}} = ${fmt(ans, 4)}$ °C.`],
        misconceptions: [{ value: (T1 + T2) / 2, errorType: "conceptual" as const, message: "Weight each temperature by its mass." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "th-conduction",
    conceptId: "temperature-heat",
    kind: "standard",
    difficulty: 2,
    context: "conduction through a wall",
    generate(rng) {
      const k = rng.pick([0.04, 0.8, 1.7]);
      const A = rng.pick([2, 10, 15]);
      const L = rng.pick([0.1, 0.2, 0.05]);
      const dT = rng.pick([15, 20, 30]);
      const ans = (k * A * dT) / L;
      const mat = k === 0.04 ? "insulation board" : k === 0.8 ? "brick" : "concrete";
      return {
        prompt: md`Heat conducts through a ${mat} wall ($k = ${k}$ W/(m·K)) of area ${A} m² and thickness ${+(L * 100).toFixed(6)} cm. The faces are at temperatures ${dT} K apart. What is the heat flow rate?`,
        answerLabel: "Q̇ =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.005 },
        hints: [md`Fourier's law: $\dot Q = kA\,\Delta T/L$.`, "Thickness in metres."],
        solution: [md`$\dot Q = \dfrac{${k}\times${A}\times${dT}}{${L}} = ${fmt(ans, 4)}$ W.`],
        misconceptions: [
          { value: k * A * dT * L, errorType: "algebraic" as const, message: "Thicker walls conduct LESS: divide by L." },
          { value: (k * A * dT) / (L * 100), errorType: "unit" as const, message: "Convert the thickness to metres." },
        ],
      };
    },
  },
  {
    id: "th-concept",
    conceptId: "temperature-heat",
    kind: "conceptual",
    difficulty: 1,
    context: "temperature versus heat",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "On the molecular scale, a gas's temperature measures:",
          options: ["The average kinetic energy of its molecules' random motion", "The total energy of all molecules", "How many molecules there are", "The speed of the gas as a whole"],
          fb: ["Right: ⟨½mv²⟩ = (3/2)k_B T for a monatomic gas.", "Total energy also depends on how much gas there is.", "That's amount of substance.", "Bulk flow speed doesn't change temperature; random motion does."],
        },
        {
          prompt: "A metal bench and a wooden bench sit in the same shade all day. The metal one feels colder because:",
          options: ["Metal conducts heat away from your hand faster", "Metal is at a lower temperature", "Wood produces heat", "Metal has more internal energy"],
          fb: ["Right: both are at air temperature; your skin senses heat-flow rate, not temperature.", "Both reached the same temperature as the air.", "Wood doesn't generate heat.", "Your sense of cold depends on heat transfer rate."],
        },
        {
          prompt: "Heat is best described as:",
          options: ["Energy transferred because of a temperature difference", "The energy contained in a hot object", "Another word for temperature", "A fluid that flows from hot to cold"],
          fb: ["Right: an object contains internal energy; heat is energy in transit.", "That's internal energy.", "Temperature is a property; heat is a transfer.", "The 18th-century caloric theory was abandoned."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Temperature is a state; heat is a transfer."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "th-kettle",
    conceptId: "temperature-heat",
    kind: "transfer",
    difficulty: 2,
    context: "time to boil a kettle",
    alsoExercises: ["work-energy"],
    generate(rng) {
      const m = rng.pick([1, 1.5]);
      const T0 = rng.pick([10, 15, 20]);
      const P = rng.pick([2000, 2500, 3000]);
      const eff = rng.pick([0.8, 0.9]);
      const Q = m * 4186 * (100 - T0);
      const ans = Q / (eff * P);
      return {
        prompt: md`A ${P} W kettle heats ${m} kg of water from ${T0} °C to 100 °C. ${+(eff * 100).toFixed(6)}% of the electrical energy goes into the water. How long does it take? ($c = 4186$ J/(kg·K))`,
        answerLabel: "t =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`Energy needed $Q = mc\Delta T$; useful power $= ${eff}\times${P}$ W.`],
        solution: [md`$Q = ${m}(4186)(${100 - T0}) = ${fmt(Q, 4)}$ J; $t = Q/(${eff}\times${P}) = ${fmt(ans, 4)}$ s ≈ ${fmt(ans / 60, 2)} min.`],
        misconceptions: [{ value: Q / P, errorType: "conceptual", message: "Only part of the power reaches the water: divide by the useful power." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "temperature-heat",
  minutes: 25,
  objective: "Distinguish temperature from heat, compute sensible heat with Q = mcΔT, solve mixing problems and estimate conduction with Fourier's law.",
  stages: [
    {
      kind: "motivation",
      title: "Engines, weather and re-entry",
      body: md`A jet engine turns heat into thrust; a spacecraft's heat shield must survive the heat of re-entry; weather is driven by the Sun heating the ground unevenly. All of thermodynamics starts with two ideas that everyday language blurs together: **temperature** and **heat**.`,
    },
    {
      kind: "intuition",
      title: "Jiggling molecules",
      body: md`Zoom in on a gas and you see molecules flying around and colliding. Temperature measures how vigorously they move: the average kinetic energy of their random motion. Double the absolute temperature and you double that average energy.

Put a hot object against a cold one and the fast molecules jostle the slow ones, passing energy across until the averages match. That energy in transit is **heat**. It always flows from higher to lower temperature, and it stops once the temperatures are equal (thermal equilibrium).

How much the temperature rises when you add heat depends on the material: water needs about four times as much energy per kilogram as air to warm by one degree.`,
      question: {
        type: "choice",
        prompt: "A bathtub of warm water and a cup of boiling water. Which contains more internal energy?",
        options: ["Probably the bathtub: far more mass", "The cup: it's hotter", "They're equal", "Neither has any"],
        explanation: "Temperature is an average; internal energy scales with the amount of substance. 100 kg at 40 °C holds far more thermal energy than 0.3 kg at 100 °C.",
      },
    },
    {
      kind: "formal",
      title: "Quantities and laws",
      body: md`**Absolute temperature:** $T(\text{K}) = T(°\text{C}) + 273.15$. A temperature *difference* is the same in K and °C.

**Kinetic theory** (monatomic ideal gas): $\langle\tfrac12mv^2\rangle = \tfrac32k_BT$.

**Sensible heat:** $Q = mc\Delta T$. Typical $c$ in J/(kg·K): water 4186, air 1005 ($c_p$), aluminium 900, steel 490.

**Latent heat:** $Q = mL$ at constant temperature (water: $L_f = 334$ kJ/kg, $L_v = 2257$ kJ/kg).

**Heat transfer modes:**

| Mode | Law |
|---|---|
| Conduction | $\dot Q = -kA\,\dfrac{dT}{dx}$ (Fourier) |
| Convection | $\dot Q = hA(T_s - T_\infty)$ |
| Radiation | $\dot Q = \varepsilon\sigma A T^4$ |

In 3D, conduction with no sources gives the heat equation $\partial T/\partial t = \alpha\nabla^2T$, the [[diffusion-equation|diffusion equation]].`,
    },
    {
      kind: "visualize",
      title: "Temperature as molecular motion",
      simId: "molecules",
      params: { n: 150, temperature: 1, volume: 1 },
      intro: md`Each dot is a molecule. The temperature slider sets their mean kinetic energy; the pressure readout comes from the momentum they deliver to the walls.`,
      prediction: {
        type: "choice",
        prompt: "Double the temperature. By what factor does the molecules' typical speed increase?",
        options: ["About 1.41 (√2)", "2", "4", "1 (no change)"],
        explanation: "Kinetic energy ∝ T and KE ∝ v², so v ∝ √T: doubling T multiplies speeds by √2.",
      },
      explore: md`Watch the measured pressure as you change temperature at fixed width: it should be proportional to $T$, a preview of the [[ideal-gas|ideal gas law]].`,
    },
    {
      kind: "worked",
      title: "Worked example: ice in a drink",
      problem: md`50 g of ice at 0 °C is dropped into 300 g of water at 25 °C. What's the final temperature? ($L_f = 334$ kJ/kg, $c = 4186$ J/(kg·K))`,
      steps: [
        { label: "Melting needs", body: md`$0.05\times334\,000 = 16\,700$ J.` },
        { label: "Available", body: md`Cooling 0.3 kg of water to 0 °C would release $0.3(4186)(25) = 31\,395$ J: more than enough to melt it all.` },
        { label: "Balance", body: md`$0.3(4186)(25 - T) = 16\,700 + 0.05(4186)(T - 0)$ ⇒ $31\,395 - 1255.8T = 16\,700 + 209.3T$.` },
        { label: "Solve", body: md`$T = 14\,695/1465.1 = 10.0$ °C.` },
      ],
      takeaway: "Check first whether a phase change completes; then balance all heat flows.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "th-sensible" },
    { kind: "independent", title: "On your own", templateIds: ["th-mixing", "th-conduction", "th-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What's the difference between temperature and heat, and how do you compute the heat to warm something or the rate it conducts through a wall?",
      keyIdeas: ["Temperature ∝ average molecular KE", "Heat = energy in transit due to ΔT", "Q = mcΔT; Q = mL for phase changes", "Fourier: Q̇ = kAΔT/L", "Equilibrium when temperatures match"],
      modelAnswer: md`Temperature measures the average kinetic energy of molecular motion; heat is energy transferred because of a temperature difference, always from hot to cold until equilibrium. Warming a mass $m$ by $\Delta T$ needs $Q = mc\Delta T$, and a phase change needs $mL$ at constant temperature. Conduction through a wall follows Fourier's law, $\dot Q = kA\,\Delta T/L$: proportional to area and temperature difference, inversely proportional to thickness.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[ideal-gas|The ideal gas law]] links temperature to pressure and density.
- [[first-law-thermo|The first law]] balances heat against work.
- The [[energy-equation|energy equation]] of fluid flow carries heat with the flow.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["th-sensible", "th-conduction", "th-kettle"], count: 3, pass: 2 / 3 },
  ],
};
