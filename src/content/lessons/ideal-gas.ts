import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const R_AIR = 287;

export const templates: ProblemTemplate[] = [
  {
    id: "ig-density",
    conceptId: "ideal-gas",
    kind: "standard",
    difficulty: 1,
    context: "air density from p and T",
    generate(rng) {
      const p = rng.pick([101325, 79500, 54000, 26500]);
      const T = rng.pick([288, 268, 249, 223]);
      const ans = p / (R_AIR * T);
      return {
        prompt: md`Find the density of air at $p = ${fmt(p / 1000, 4)}$ kPa and $T = ${T}$ K. ($R = 287$ J/(kg·K))`,
        answerLabel: "ρ =",
        answer: { type: "numeric", value: ans, unit: "kg/m^3", relTol: 0.005 },
        hints: [md`$p = \rho RT\Rightarrow\rho = p/(RT)$, with $p$ in pascals.`],
        solution: [md`$\rho = \dfrac{${p}}{287\times${T}} = ${fmt(ans, 4)}$ kg/m³.`],
        misconceptions: [
          { value: p / 1000 / (R_AIR * T), errorType: "unit" as const, message: "Use pascals, not kilopascals." },
          { value: p / (R_AIR * (T - 273.15)), errorType: "unit" as const, message: "T must be absolute (kelvin)." },
        ],
      };
    },
  },
  {
    id: "ig-tyre",
    conceptId: "ideal-gas",
    kind: "standard",
    difficulty: 2,
    context: "pressure change at constant volume",
    generate(rng) {
      const p1 = rng.pick([200, 220, 240]);
      const T1 = rng.pick([10, 15, 20]);
      const T2 = rng.pick([40, 50, 60]);
      const ans = (p1 + 101.3) * ((T2 + 273.15) / (T1 + 273.15)) - 101.3;
      return {
        prompt: md`A tyre reads ${p1} kPa (gauge) at ${T1} °C. After a long drive the air inside is at ${T2} °C. Assuming the volume is unchanged and atmospheric pressure is 101.3 kPa, what does the gauge read now?`,
        answerLabel: "p (gauge) =",
        answer: { type: "numeric", value: ans, unit: "kPa", relTol: 0.005 },
        hints: ["At constant volume and mass, p/T is constant, using ABSOLUTE pressure and temperature.", "Absolute = gauge + atmospheric; T in kelvin."],
        solution: [md`$p_2 = (${p1} + 101.3)\times\dfrac{${T2} + 273.15}{${T1} + 273.15} = ${fmt(ans + 101.3, 4)}$ kPa absolute, so the gauge reads $${fmt(ans, 4)}$ kPa.`],
        misconceptions: [
          { value: (p1 * T2) / T1, errorType: "unit" as const, message: "Use kelvin and absolute pressure." },
          { value: p1 * ((T2 + 273.15) / (T1 + 273.15)), errorType: "conceptual" as const, message: "Scale the ABSOLUTE pressure, then subtract atmospheric." },
        ],
      };
    },
  },
  {
    id: "ig-moles",
    conceptId: "ideal-gas",
    kind: "standard",
    difficulty: 2,
    context: "pV = nRT",
    generate(rng) {
      const V = rng.pick([0.05, 0.1, 0.5]);
      const p = rng.pick([200, 500, 1000]);
      const T = rng.pick([293, 300, 350]);
      const ans = (p * 1000 * V) / (8.314 * T);
      return {
        prompt: md`A ${+(V * 1000).toFixed(6)} L cylinder holds gas at ${p} kPa and ${T} K. How many moles of gas are in it? ($R_u = 8.314$ J/(mol·K))`,
        answerLabel: "n =",
        answer: { type: "numeric", value: ans, unit: "mol", relTol: 0.005 },
        hints: [md`$n = pV/(R_uT)$ in SI units: Pa and m³.`],
        solution: [md`$n = \dfrac{${+(p * 1000).toFixed(6)}\times${V}}{8.314\times${T}} = ${fmt(ans, 4)}$ mol.`],
        misconceptions: [
          { value: ans * 1000, errorType: "unit" as const, message: "Convert litres to m³ (÷ 1000)." },
          { value: ans / 1000, errorType: "unit" as const, message: "Convert kPa to Pa (× 1000)." },
        ],
      };
    },
  },
  {
    id: "ig-concept",
    conceptId: "ideal-gas",
    kind: "conceptual",
    difficulty: 2,
    context: "using the ideal gas law",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Air density at a high-altitude airport is lower than at sea level on the same day mainly because:",
          options: ["The pressure is lower", "The air is hotter", "Gravity is weaker", "The air has a different composition"],
          fb: ["Right: ρ = p/(RT), and pressure drops much faster with height than T. That's why aircraft need longer runways there.", "Temperature usually falls with height, which would RAISE density.", "g changes by well under 1%.", "The composition of dry air is nearly constant up to about 80 km."],
        },
        {
          prompt: "Why must temperatures be in kelvin in pV = nRT?",
          options: ["The law is a proportionality to T, which only works on an absolute scale with zero at zero molecular energy", "Kelvin is the SI unit, so it's just convention", "Celsius gives answers that are slightly off", "It doesn't matter"],
          fb: ["Right: doubling T in kelvin doubles p; doubling °C (say 10 → 20 °C) does not.", "It's physics, not just convention: the zero point matters.", "Celsius can give answers wildly off, even negative pressures.", "It matters a great deal."],
        },
        {
          prompt: "For air, R in p = ρRT is 287 J/(kg·K) but R_u in pV = nRT is 8.314 J/(mol·K). They're related by:",
          options: ["R = R_u / M, with molar mass M = 0.029 kg/mol", "R = R_u × M", "They're unrelated constants", "R = R_u / N_A"],
          fb: ["Right: 8.314/0.02897 ≈ 287. The specific gas constant is per kilogram, the universal one per mole.", "Units won't work: it's division.", "One is derived from the other.", "Dividing by Avogadro's number gives Boltzmann's constant."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["p = ρRT with absolute p and T."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ig-balloon",
    conceptId: "ideal-gas",
    kind: "transfer",
    difficulty: 3,
    context: "hot-air balloon lift",
    alsoExercises: ["buoyancy"],
    generate(rng) {
      const V = rng.pick([2000, 2800, 3500]);
      const Ta = rng.pick([283, 293]);
      const Ti = rng.pick([363, 373]);
      const p = 101325;
      const ra = p / (R_AIR * Ta);
      const ri = p / (R_AIR * Ti);
      const ans = (ra - ri) * V;
      return {
        prompt: md`A hot-air balloon envelope holds ${V.toLocaleString("en-US")} m³ of air heated to ${Ti} K, surrounded by air at ${Ta} K. Both are at 101 325 Pa. What mass can it lift (envelope, basket and passengers), from buoyancy alone?`,
        answerLabel: "Mass =",
        answer: { type: "numeric", value: ans, unit: "kg", relTol: 0.01 },
        hints: ["Net lift = weight of displaced cold air − weight of hot air inside.", md`Densities from $\rho = p/(RT)$.`],
        solution: [md`$\rho_{\text{out}} = ${fmt(ra, 4)}$, $\rho_{\text{in}} = ${fmt(ri, 4)}$ kg/m³; liftable mass $= (\rho_{\text{out}} - \rho_{\text{in}})V = ${fmt(ans, 4)}$ kg.`],
        misconceptions: [{ value: ra * V, errorType: "conceptual", message: "The hot air inside has weight too: subtract it." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "ideal-gas",
  minutes: 25,
  objective: "Use the ideal gas law in both its molar (pV = nRT) and specific (p = ρRT) forms, with absolute pressure and temperature.",
  stages: [
    {
      kind: "motivation",
      title: "The equation of state for air",
      body: md`Aircraft performance charts, tyre pressures, weather balloons, scuba tanks and every compressible-flow calculation rely on one relation between pressure, density and temperature. For air at everyday conditions it's accurate to a fraction of a percent, and it's the closing equation that makes the equations of [[compressible-flow|compressible flow]] solvable.`,
    },
    {
      kind: "intuition",
      title: "More hits, harder hits",
      body: md`Gas pressure is the momentum delivered by molecules bouncing off a wall. Pack in more molecules (higher density) and there are more hits per second. Heat the gas and each hit is harder *and* more frequent. So pressure is proportional to both density and absolute temperature:
$$p = \rho RT.$$
Squeeze a gas at constant temperature and its pressure rises in proportion (Boyle). Heat it in a sealed container and the pressure rises in proportion to $T$ (Gay-Lussac). Heat it at constant pressure and it expands (Charles).`,
      question: {
        type: "choice",
        prompt: "A sealed container of gas is heated from 27 °C to 327 °C. Its pressure:",
        options: ["Doubles", "Increases twelve-fold", "Stays the same", "Increases by 27%"],
        explanation: "In kelvin: 300 K → 600 K, so p doubles. Using °C would give a nonsense factor of 12.",
      },
    },
    {
      kind: "formal",
      title: "Forms of the law",
      body: md`$$pV = nR_uT\qquad\Longleftrightarrow\qquad p = \rho RT,\quad R = R_u/M.$$

| Symbol | Meaning | Air |
|---|---|---|
| $R_u$ | universal gas constant | 8.314 J/(mol·K) |
| $M$ | molar mass | 0.02897 kg/mol |
| $R$ | specific gas constant | 287 J/(kg·K) |

$p$ and $T$ must be **absolute**: $p_{\text{abs}} = p_{\text{gauge}} + p_{\text{atm}}$; $T(\text{K}) = T(°\text{C}) + 273.15$.

For a fixed mass of gas: $\dfrac{p_1V_1}{T_1} = \dfrac{p_2V_2}{T_2}$.

**Standard sea-level atmosphere:** $p = 101\,325$ Pa, $T = 288.15$ K, $\rho = 1.225$ kg/m³.

The law fails when molecules are crowded (very high pressure) or near condensation.`,
    },
    {
      kind: "visualize",
      title: "Boyle's law on a p–V diagram",
      simId: "pv-diagram",
      params: { process: 2, gas: 1, n: 1, T1: 300, V1: 10, r: 2 },
      intro: md`An isothermal expansion: the gas stays at 300 K while its volume doubles. The path follows the curve $p = nRT/V$, a hyperbola.`,
      prediction: {
        type: "choice",
        prompt: "Change the process to isobaric (constant p) with the same volume doubling. What happens to the final temperature?",
        options: ["It doubles to 600 K", "It stays at 300 K", "It halves", "It quadruples"],
        explanation: "At constant p, V ∝ T (Charles): doubling V doubles T.",
      },
      explore: md`Change $T_1$ and watch the dashed isotherms move: higher temperature means higher pressure at every volume. Then try the isochoric process, where $p\propto T$.`,
    },
    {
      kind: "worked",
      title: "Worked example: air at cruise altitude",
      problem: md`At 11 km the standard atmosphere has $p = 22.6$ kPa and $T = 216.7$ K. Find the density and compare it with sea level.`,
      steps: [
        { label: "Apply", body: md`$\rho = \dfrac{22\,600}{287\times216.7} = 0.363$ kg/m³.` },
        { label: "Compare", body: md`$0.363/1.225 = 0.30$: only 30% of sea-level density.` },
        { label: "Consequence", body: md`Lift $\propto\rho V^2$, so to fly at the same lift coefficient an airliner must go about $1/\sqrt{0.30}\approx1.8$ times faster in true airspeed than at sea level.` },
      ],
      takeaway: "Pressure falls much faster with altitude than temperature, so density falls almost as fast as pressure.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ig-density" },
    { kind: "independent", title: "On your own", templateIds: ["ig-tyre", "ig-moles", "ig-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the ideal gas law in both forms, explain the physical picture, and list the unit traps.",
      keyIdeas: ["pV = nR_uT; p = ρRT", "R = R_u/M; 287 J/(kg·K) for air", "Pressure from molecular impacts ∝ density × T", "Absolute p and T (kelvin)", "Breaks down at high pressure or near condensation"],
      modelAnswer: md`The ideal gas law is $pV = nR_uT$, or per unit mass $p = \rho RT$, where $R = R_u/M$ is 287 J/(kg·K) for air. Pressure comes from molecular impacts: more molecules per volume and faster molecules both increase it, so it's proportional to density and absolute temperature. Pressure must be absolute (add atmospheric to gauge readings) and temperature in kelvin. It works well for air at ordinary conditions but fails at very high pressures or near condensation.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[first-law-thermo|The first law]] tracks the energy in gas processes.
- [[compressible-flow|Compressible flow]] uses $p = \rho RT$ with energy conservation to predict Mach-number effects.
- [[buoyancy|Buoyancy]] explains why hot air rises: it's less dense at the same pressure.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ig-density", "ig-tyre", "ig-balloon"], count: 3, pass: 2 / 3 },
  ],
};
