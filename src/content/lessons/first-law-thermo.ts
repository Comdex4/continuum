import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const RU = 8.314;

export const templates: ProblemTemplate[] = [
  {
    id: "fl-balance",
    conceptId: "first-law-thermo",
    kind: "standard",
    difficulty: 1,
    context: "applying ΔU = Q − W",
    generate(rng) {
      const Q = rng.pick([500, 1200, -300]);
      const W = rng.pick([200, 800, -400]);
      const ans = Q - W;
      return {
        prompt: md`A gas ${Q >= 0 ? `absorbs ${Q} J of heat` : `loses ${-Q} J of heat`} while ${W >= 0 ? `doing ${W} J of work on its surroundings` : `having ${-W} J of work done on it`}. What is the change in its internal energy?`,
        answerLabel: "ΔU =",
        answer: { type: "numeric", value: ans, unit: "J", relTol: 0.002, absTol: 1e-9 },
        hints: ["ΔU = Q − W, with Q into the gas positive and W by the gas positive."],
        solution: [md`$\Delta U = (${Q}) - (${W}) = ${ans}$ J.`],
        misconceptions: [{ value: Q + W, errorType: "sign" as const, message: "Work done BY the gas takes energy out: ΔU = Q − W." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "fl-isobaric",
    conceptId: "first-law-thermo",
    kind: "standard",
    difficulty: 2,
    context: "work and heat at constant pressure",
    generate(rng) {
      const n = rng.pick([1, 2, 0.5]);
      const T1 = rng.pick([300, 350]);
      const dT = rng.pick([100, 200, 50]);
      const diatomic = rng.pick([true, false]);
      const cp = diatomic ? 3.5 * RU : 2.5 * RU;
      const ans = n * cp * dT;
      return {
        prompt: md`${n} mol of a ${diatomic ? "diatomic" : "monatomic"} ideal gas at ${T1} K is heated at constant pressure to ${T1 + dT} K. How much heat is added? (${diatomic ? md`$c_p = \tfrac72R_u$` : md`$c_p = \tfrac52R_u$`}, $R_u = 8.314$ J/(mol·K))`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: ans, unit: "J", relTol: 0.005 },
        hints: [md`At constant pressure $Q = nc_p\Delta T$: it pays for both $\Delta U = nc_v\Delta T$ and the work $W = p\Delta V = nR_u\Delta T$.`],
        solution: [md`$Q = ${n}\times${diatomic ? "3.5" : "2.5"}\times8.314\times${dT} = ${fmt(ans, 4)}$ J. Of this, $W = nR_u\Delta T = ${fmt(n * RU * dT, 4)}$ J leaves as work.`],
        misconceptions: [
          { value: n * (cp - RU) * dT, errorType: "conceptual" as const, message: "That's ΔU only (c_v). At constant pressure the gas also does work as it expands." },
          { value: n * RU * dT, errorType: "conceptual" as const, message: "That's only the work. Add the rise in internal energy." },
        ],
      };
    },
  },
  {
    id: "fl-isothermal",
    conceptId: "first-law-thermo",
    kind: "standard",
    difficulty: 3,
    context: "isothermal work",
    generate(rng) {
      const n = rng.pick([1, 2]);
      const T = rng.pick([300, 400]);
      const r = rng.pick([2, 3, 0.5]);
      const ans = n * RU * T * Math.log(r);
      return {
        prompt: md`${n} mol of ideal gas is ${r > 1 ? "expanded" : "compressed"} isothermally at ${T} K until its volume is ${r} times the original. How much heat is added to the gas? (Negative if heat is removed.)`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: ans, unit: "J", relTol: 0.005 },
        hints: [md`Isothermal ideal gas: $\Delta U = 0$, so $Q = W$.`, md`$W = nR_uT\ln(V_2/V_1)$.`],
        solution: [md`$Q = W = ${n}(8.314)(${T})\ln${r} = ${fmt(ans, 4)}$ J.`, r > 1 ? "All the heat added leaves again as work." : "The work done on the gas is removed again as heat."],
        misconceptions: [
          { value: 0, errorType: "conceptual" as const, message: "ΔU is zero, but Q isn't: Q = W." },
          { value: n * RU * T * (r - 1), errorType: "algebraic" as const, message: "Integrate p dV with p = nRT/V: the result is a logarithm." },
        ],
      };
    },
  },
  {
    id: "fl-concept",
    conceptId: "first-law-thermo",
    kind: "conceptual",
    difficulty: 2,
    context: "processes and energy",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "When a gas is compressed adiabatically (no heat transfer), its temperature:",
          options: ["Rises, because the work done on it becomes internal energy", "Falls", "Stays the same", "Depends only on the pressure"],
          fb: ["Right: Q = 0 so ΔU = −W > 0. That's why a bicycle pump gets hot and why diesel engines ignite fuel without a spark.", "Expansion cools; compression heats.", "That would be isothermal, which needs heat to flow out.", "It depends on the work done."],
        },
        {
          prompt: "On a p–V diagram, the work done by a gas in a process is:",
          options: ["The area under the path", "The slope of the path", "The change in p × V", "Always pΔV"],
          fb: ["Right: W = ∫p dV.", "The slope is dp/dV.", "Δ(pV) = nRΔT, which isn't the work in general.", "Only at constant pressure."],
        },
        {
          prompt: "For an ideal gas, internal energy depends on:",
          options: ["Temperature only", "Pressure only", "Volume only", "Pressure and volume independently"],
          fb: ["Right: U = n c_v T. So any isothermal process has ΔU = 0.", "Two states with the same T but different p have the same U.", "Same reason.", "Only through their product, i.e. through T."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["ΔU = Q − W; W = ∫p dV; U depends on T for an ideal gas."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fl-diesel",
    conceptId: "first-law-thermo",
    kind: "transfer",
    difficulty: 3,
    context: "adiabatic compression in an engine",
    alsoExercises: ["ideal-gas"],
    generate(rng) {
      const T1 = rng.pick([300, 320, 340]);
      const r = rng.pick([16, 18, 20, 9]);
      const ans = T1 * r ** 0.4;
      return {
        prompt: md`An engine compresses air (γ = 1.4) adiabatically and reversibly from ${T1} K with compression ratio $V_1/V_2 = ${r}$. What is the temperature at the end of compression?`,
        answerLabel: "T₂ =",
        answer: { type: "numeric", value: ans, unit: "K", relTol: 0.005 },
        hints: [md`Reversible adiabatic: $TV^{\gamma - 1}$ is constant.`],
        solution: [md`$T_2 = T_1\left(\dfrac{V_1}{V_2}\right)^{\gamma - 1} = ${T1}\times${r}^{0.4} = ${fmt(ans, 4)}$ K.`, r >= 16 ? "Hot enough to ignite diesel fuel (autoignition ≈ 500 K) with no spark plug." : "A petrol engine's lower ratio keeps the mixture below its autoignition point until the spark."],
        misconceptions: [
          { value: T1 * r, errorType: "conceptual" as const, message: "That would need p constant. Adiabatic: T ∝ V^(1−γ)." },
          { value: T1 * r ** 1.4, errorType: "algebraic" as const, message: "The exponent is γ − 1 = 0.4 for temperature; γ is for pressure." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "first-law-thermo",
  minutes: 35,
  objective: "Apply ΔU = Q − W to ideal-gas processes, compute work as the area under a p–V path, and relate heat capacities to processes.",
  stages: [
    {
      kind: "motivation",
      title: "Energy conservation, with heat included",
      body: md`[[work-energy|Mechanical energy]] is conserved only when nothing gets hot. The first law of thermodynamics fixes the books by treating heat as another form of energy transfer. With it you can analyse engines, refrigerators, compressors, turbines and the air flowing through a jet engine. In fluid dynamics it becomes the [[energy-equation|energy equation]].`,
    },
    {
      kind: "intuition",
      title: "Two ways in, one store",
      body: md`A gas stores energy as **internal energy** $U$: the random motion of its molecules. There are two ways to change it:

1. **Heat** $Q$: put it in contact with something hotter.
2. **Work** $W$: let it push a piston out (it loses energy), or push the piston in (it gains energy).

So $\Delta U = Q - W$, where $W$ is the work done **by** the gas.

On a $p$–$V$ diagram, the work done as the gas expands is the area under the path, $\int p\,dV$. Different paths between the same two states do different amounts of work, and so need different amounts of heat. But $\Delta U$ depends only on the end states: for an ideal gas, only on the temperatures.`,
      question: {
        type: "choice",
        prompt: "A gas expands at constant temperature, doing 500 J of work. How much heat did it absorb?",
        options: ["500 J", "0 J", "−500 J", "It can't be determined"],
        explanation: "Ideal gas at constant T: ΔU = 0, so Q = W = 500 J. All the heat it absorbs leaves as work.",
      },
    },
    {
      kind: "formal",
      title: "The first law for a closed system",
      body: md`$$\Delta U = Q - W,\qquad W = \int_{V_1}^{V_2}p\,dV.$$
For an ideal gas $U = nc_vT$, and $c_p - c_v = R_u$, $\gamma = c_p/c_v$ (5/3 monatomic, 7/5 diatomic).

| Process | Work $W$ | $\Delta U$ | Heat $Q$ |
|---|---|---|---|
| Isochoric ($V$ const) | 0 | $nc_v\Delta T$ | $nc_v\Delta T$ |
| Isobaric ($p$ const) | $p\Delta V = nR_u\Delta T$ | $nc_v\Delta T$ | $nc_p\Delta T$ |
| Isothermal | $nR_uT\ln(V_2/V_1)$ | 0 | $= W$ |
| Adiabatic, reversible | $\dfrac{p_1V_1 - p_2V_2}{\gamma - 1}$ | $-W$ | 0 |

Reversible adiabatic: $pV^\gamma$ and $TV^{\gamma - 1}$ are constant.

**Open systems** (steady flow through a device): $\dot Q - \dot W_s = \dot m\left[\Delta h + \Delta\tfrac12V^2 + g\Delta z\right]$ with enthalpy $h = u + p/\rho$.`,
    },
    {
      kind: "visualize",
      title: "Four processes on a p–V diagram",
      simId: "pv-diagram",
      params: { process: 0, gas: 1, n: 1, T1: 300, V1: 10, r: 2 },
      intro: md`Isobaric expansion: the shaded area is the work done by the gas. The readouts check $\Delta U = Q - W$.`,
      prediction: {
        type: "choice",
        prompt: "Switch to adiabatic with the same volume doubling. Compared with isobaric, the work done is:",
        options: ["Smaller, and the gas cools", "Larger, and the gas heats up", "The same", "Zero"],
        explanation: "With no heat supplied, the pressure falls steeply as it expands (pV^γ const), so less area under the curve; the work comes out of internal energy, so T drops.",
      },
      explore: md`Compare isothermal and adiabatic curves from the same start. The adiabatic is steeper because the gas cools as it expands. Then try a compression ($r < 1$) to see work done ON the gas.`,
    },
    {
      kind: "worked",
      title: "Worked example: a cycle",
      problem: md`1 mol of a monatomic gas goes round a rectangle on the p–V diagram: from (100 kPa, 10 L) to (100 kPa, 20 L) to (200 kPa, 20 L) to (200 kPa, 10 L) and back. Find the net work and net heat.`,
      steps: [
        { label: "Work", body: md`Expansion at 100 kPa: $+100\times10 = +1000$ J. Compression at 200 kPa: $-200\times10 = -2000$ J. Constant-volume legs: 0. Net $W = -1000$ J.` },
        { label: "Direction", body: md`Going round **anticlockwise**, the net work is negative: work is done ON the gas (a heat pump or refrigerator).` },
        { label: "Heat", body: md`A full cycle returns to the start, so $\Delta U = 0$ and $Q_{\text{net}} = W_{\text{net}} = -1000$ J: net heat flows out.` },
      ],
      takeaway: "Net work in a cycle is the enclosed area; clockwise cycles are engines, anticlockwise ones are refrigerators.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fl-isobaric" },
    { kind: "independent", title: "On your own", templateIds: ["fl-balance", "fl-isothermal", "fl-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the first law, explain the sign convention, and summarise W, Q and ΔU for the four ideal-gas processes.",
      keyIdeas: ["ΔU = Q − W (Q in, W by gas)", "W = ∫p dV = area under path", "Ideal gas U depends on T only", "Isothermal ΔU = 0; adiabatic Q = 0; isochoric W = 0", "c_p − c_v = R; pV^γ const for reversible adiabatic"],
      modelAnswer: md`Energy is conserved: $\Delta U = Q - W$, with $Q$ the heat added to the system and $W$ the work done by it. Work is $\int p\,dV$, the area under the path on a $p$–$V$ diagram, so it depends on the path while $\Delta U$ depends only on the end states (temperature, for an ideal gas). Isochoric: no work, heat equals $nc_v\Delta T$. Isobaric: $W = p\Delta V$ and $Q = nc_p\Delta T$. Isothermal: $\Delta U = 0$ so $Q = W = nRT\ln(V_2/V_1)$. Adiabatic: $Q = 0$, so the work comes from internal energy and $pV^\gamma$ stays constant.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[energy-equation|energy equation]] applies the first law to a flowing fluid.
- [[compressible-flow|Compressible flow]] relations follow from adiabatic expansion of a gas through a nozzle.
- Behind a [[shock-waves|shock wave]], energy is conserved but the process is not reversible.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fl-balance", "fl-isobaric", "fl-diesel"], count: 3, pass: 2 / 3 },
  ],
};
