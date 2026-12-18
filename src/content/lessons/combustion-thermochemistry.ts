import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { FUELS, HF, H_FG_WATER, MW, CP_PRODUCTS, o2Stoich, afrStoich, lhvMolar, flameTemperature, type Fuel } from "@/components/sims/gasdyn";

const md = String.raw;

/** Hydrocarbons for stoichiometry problems: C, H and molar mass from atomic masses. */
const HYDROCARBONS = [
  { name: "methane", formula: "CH₄", C: 1, H: 4 },
  { name: "ethane", formula: "C₂H₆", C: 2, H: 6 },
  { name: "propane", formula: "C₃H₈", C: 3, H: 8 },
  { name: "butane", formula: "C₄H₁₀", C: 4, H: 10 },
  { name: "n-heptane", formula: "C₇H₁₆", C: 7, H: 16 },
  { name: "kerosene (approximated as C₁₂H₂₃)", formula: "C₁₂H₂₃", C: 12, H: 23 },
].map((f) => ({ ...f, M: 12.011 * f.C + 1.008 * f.H }));

const asFuel = (f: (typeof HYDROCARBONS)[number]): Fuel => ({ key: f.name, name: f.name, formula: f.formula, C: f.C, H: f.H, M: f.M, hf: 0 });
const HC_FUELS = FUELS.filter((f) => f.C > 0);

export const templates: ProblemTemplate[] = [
  {
    id: "ct-afr",
    conceptId: "combustion-thermochemistry",
    kind: "standard",
    difficulty: 1,
    context: "stoichiometric air–fuel ratio",
    generate(rng) {
      const f = rng.pick(HYDROCARBONS);
      const a = f.C + f.H / 4;
      const ans = afrStoich(asFuel(f));
      return {
        prompt: md`What is the stoichiometric air–fuel ratio, by mass, for burning ${f.name} (${f.formula}, molar mass ${fmt(f.M, 4)} g/mol) in air? Take air as 21% O₂ and 79% N₂ by volume, with a molar mass of 28.97 g/mol.`,
        answerLabel: "AFR_st =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Balance $\mathrm{C}_x\mathrm{H}_y + a(\mathrm{O_2} + 3.76\,\mathrm{N_2}) \to x\,\mathrm{CO_2} + \tfrac{y}{2}\mathrm{H_2O} + 3.76a\,\mathrm{N_2}$: oxygen atoms give $a = x + y/4$.`,
          md`Each mole of $\mathrm{O_2}$ comes with 3.76 mol of $\mathrm{N_2}$, so $4.76a$ moles of air, of mass $4.76a\times28.97$ g, per mole of fuel.`,
        ],
        solution: [
          md`$a = ${f.C} + ${f.H}/4 = ${fmt(a, 4)}$ mol O₂ per mol of fuel.`,
          md`Air: $4.76\times${fmt(a, 4)} = ${fmt(4.76 * a, 4)}$ mol $= ${fmt(4.76 * a * MW.air, 4)}$ g per ${fmt(f.M, 4)} g of fuel.`,
          md`$\text{AFR}_{st} = ${fmt(4.76 * a * MW.air, 4)}/${fmt(f.M, 4)} = ${fmt(ans, 4)}$.`,
        ],
        misconceptions: [
          { value: 4.76 * a, errorType: "conceptual" as const, message: "That is the molar air–fuel ratio. Convert to mass using the molar masses of air and fuel." },
          { value: (a * MW.O2) / f.M, errorType: "conceptual" as const, message: "That is the oxygen–fuel ratio. Air brings 3.76 mol of nitrogen with every mole of oxygen." },
        ],
      };
    },
  },
  {
    id: "ct-equivalence",
    conceptId: "combustion-thermochemistry",
    kind: "standard",
    difficulty: 2,
    context: "equivalence ratio from measured flows",
    generate(rng) {
      const f = rng.pick(HYDROCARBONS);
      const st = afrStoich(asFuel(f));
      const air = rng.pick([1.2, 2.5, 4, 8, 15]);
      const phiTarget = rng.pick([0.5, 0.65, 0.8, 0.9, 1.1, 1.25]);
      const fuel = Math.round(((air / st) * phiTarget) * 10000) / 10000;
      const afr = air / fuel;
      const ans = st / afr;
      return {
        prompt: md`A burner is supplied with ${air} kg/s of air and ${fuel} kg/s of ${f.name} (stoichiometric air–fuel ratio ${fmt(st, 4)}). What is the equivalence ratio, and is the mixture lean or rich?`,
        answerLabel: "φ =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`$\phi = \dfrac{(F/A)}{(F/A)_{st}} = \dfrac{\text{AFR}_{st}}{\text{AFR}}$.`,
          md`$\phi < 1$ is lean (excess air), $\phi > 1$ rich (excess fuel).`,
        ],
        solution: [
          md`Actual air–fuel ratio: $${air}/${fuel} = ${fmt(afr, 4)}$.`,
          md`$\phi = ${fmt(st, 4)}/${fmt(afr, 4)} = ${fmt(ans, 4)}$: ${ans < 1 ? `lean, with ${fmt(100 * (1 / ans - 1), 3)}% excess air` : `rich, with ${fmt(100 * (ans - 1), 3)}% more fuel than the air can burn completely`}.`,
        ],
        misconceptions: [
          { value: afr / st, errorType: "conceptual" as const, message: "That is λ = AFR/AFR_st, the inverse. The equivalence ratio compares fuel–air ratios: φ = AFR_st/AFR." },
          { value: fuel / air, errorType: "conceptual" as const, message: "That is the fuel–air ratio itself. Divide it by the stoichiometric fuel–air ratio." },
        ],
      };
    },
  },
  {
    id: "ct-lhv",
    conceptId: "combustion-thermochemistry",
    kind: "standard",
    difficulty: 2,
    context: "lower heating value from heats of formation",
    generate(rng) {
      const f = rng.pick(HC_FUELS);
      const lhv = lhvMolar(f);
      const ans = lhv / f.M;
      const hhv = (lhv + (f.H / 2) * H_FG_WATER) / f.M;
      return {
        prompt: md`Using standard heats of formation at 298 K, $\Delta h_f^\circ$(${f.formula}, gas) $= ${f.hf}$ kJ/mol, $\Delta h_f^\circ(\mathrm{CO_2}) = ${HF.CO2}$ kJ/mol and $\Delta h_f^\circ(\mathrm{H_2O}, \text{vapour}) = ${HF.H2Og}$ kJ/mol, find the lower heating value of ${f.name.toLowerCase()} in MJ/kg. Its molar mass is ${f.M} g/mol.`,
        answerLabel: "LHV =",
        answer: { type: "numeric", value: ans, unit: "MJ/kg", relTol: 0.01 },
        hints: [
          md`Heat released $= \sum_{reactants}n\Delta h_f^\circ - \sum_{products}n\Delta h_f^\circ$ (O₂ and N₂ have $\Delta h_f^\circ = 0$).`,
          md`Complete combustion of ${f.formula} gives ${f.C} CO₂ and ${f.H / 2} H₂O. The *lower* heating value leaves the water as vapour.`,
        ],
        solution: [
          md`Products: $${f.C}\times(${HF.CO2}) + ${f.H / 2}\times(${HF.H2Og}) = ${fmt(f.C * HF.CO2 + (f.H / 2) * HF.H2Og, 6)}$ kJ.`,
          md`Released: $${f.hf} - (${fmt(f.C * HF.CO2 + (f.H / 2) * HF.H2Og, 6)}) = ${fmt(lhv, 5)}$ kJ per mol of fuel.`,
          md`Per kilogram: $${fmt(lhv, 5)}/${f.M} = ${fmt(ans, 4)}$ MJ/kg. Condensing the water would add $${f.H / 2}\times44.0$ kJ/mol, giving the higher heating value ${fmt(hhv, 4)} MJ/kg.`,
        ],
        misconceptions: [
          { value: hhv, errorType: "assumption" as const, message: "That is the higher heating value, with the product water condensed to liquid. The lower heating value keeps it as vapour (−241.8 kJ/mol)." },
          { value: -(f.C * HF.CO2 + (f.H / 2) * HF.H2Og) / f.M, errorType: "conceptual" as const, message: "Subtract the fuel's own heat of formation: forming the fuel from its elements already released (or absorbed) some of that energy." },
        ],
      };
    },
  },
  {
    id: "ct-hhv",
    conceptId: "combustion-thermochemistry",
    kind: "standard",
    difficulty: 2,
    context: "higher heating value from the lower",
    generate(rng) {
      const f = rng.pick(FUELS);
      const lhv = lhvMolar(f) / f.M;
      const water = ((f.H / 2) * 18.015) / f.M; // kg water per kg fuel
      const hfg = H_FG_WATER / 18.015; // MJ/kg
      const ans = lhv + water * hfg;
      return {
        prompt: md`The lower heating value of ${f.name.toLowerCase()} (${f.formula}, ${f.M} g/mol) is ${fmt(lhv, 4)} MJ/kg. What is its higher heating value? Water's enthalpy of vaporisation at 25 °C is ${fmt(hfg, 4)} MJ/kg.`,
        answerLabel: "HHV =",
        answer: { type: "numeric", value: ans, unit: "MJ/kg", relTol: 0.005 },
        hints: [
          md`The two differ by the latent heat of the water the fuel produces: $\text{HHV} = \text{LHV} + \dfrac{m_{H_2O}}{m_{fuel}}h_{fg}$.`,
          md`One mole of ${f.formula} makes ${f.H / 2} mol of water (18.015 g/mol).`,
        ],
        solution: [
          md`Water per kg of fuel: $${f.H / 2}\times18.015/${f.M} = ${fmt(water, 4)}$ kg.`,
          md`$\text{HHV} = ${fmt(lhv, 4)} + ${fmt(water, 4)}\times${fmt(hfg, 4)} = ${fmt(ans, 4)}$ MJ/kg.`,
          f.C === 0
            ? "Hydrogen's two values differ by 18%: all its products are water. Fuel cells and condensing boilers can recover part of that latent heat; engines and gas turbines, which exhaust hot vapour, cannot, so they are rated on the LHV."
            : "Engines and gas turbines exhaust the water as vapour, so their efficiencies are normally quoted on the LHV; condensing boilers recover some of the latent heat and are sometimes quoted above 100% LHV efficiency for that reason.",
        ],
        misconceptions: [
          { value: lhv + hfg, errorType: "conceptual" as const, message: "The latent heat applies per kilogram of water produced, and a kilogram of fuel makes more (or less) than a kilogram of water." },
          { value: lhv - water * hfg, errorType: "sign" as const, message: "Condensing the water releases its latent heat, so the higher heating value is the larger one." },
        ],
      };
    },
  },
  {
    id: "ct-flame-temperature",
    conceptId: "combustion-thermochemistry",
    kind: "standard",
    difficulty: 3,
    context: "adiabatic flame temperature with constant heat capacities",
    alsoExercises: ["first-law-thermo"],
    generate(rng) {
      const f = rng.pick(FUELS);
      const phi = rng.pick([0.6, 0.7, 0.8, 0.9, 1]);
      const r = flameTemperature(f, phi);
      const ans = r.T;
      const a = o2Stoich(f);
      const noN2 = 298.15 + r.lhv / (r.sumCp - r.n.N2 * CP_PRODUCTS.N2);
      return {
        prompt: md`${f.name} (${f.formula}) burns completely with air at an equivalence ratio of ${phi}, starting from 298 K. Its lower heating value is ${fmt(r.lhv / 1000, 5)} kJ/mol. Assume no dissociation and constant molar heat capacities for the products: CO₂ ${CP_PRODUCTS.CO2}, H₂O ${CP_PRODUCTS.H2O}, O₂ ${CP_PRODUCTS.O2} and N₂ ${CP_PRODUCTS.N2} J/(mol·K). Estimate the adiabatic flame temperature.`,
        answerLabel: "T_ad =",
        answer: { type: "numeric", value: ans, unit: "K", relTol: 0.01 },
        hints: [
          md`Products per mole of fuel at $\phi = ${phi}$: ${f.C} CO₂, ${f.H / 2} H₂O, the unused O₂ $a(1/\phi - 1)$ and the N₂ $3.76a/\phi$, with $a = ${fmt(a, 4)}$.`,
          md`Adiabatic, no work: all the heat released warms the products, $\text{LHV} = \left(\sum n_ic_{p,i}\right)(T_{ad} - 298)$.`,
        ],
        solution: [
          md`Products: ${f.C} CO₂, ${f.H / 2} H₂O, ${fmt(r.n.O2, 4)} O₂, ${fmt(r.n.N2, 4)} N₂.`,
          md`$\sum n_ic_{p,i} = ${f.C}(${CP_PRODUCTS.CO2}) + ${f.H / 2}(${CP_PRODUCTS.H2O}) + ${fmt(r.n.O2, 4)}(${CP_PRODUCTS.O2}) + ${fmt(r.n.N2, 4)}(${CP_PRODUCTS.N2}) = ${fmt(r.sumCp, 4)}$ J/K.`,
          md`$T_{ad} = 298 + ${fmt(r.lhv, 6)}/${fmt(r.sumCp, 4)} = ${fmt(ans, 4)}$ K. Nitrogen absorbs ${fmt((100 * r.n.N2 * CP_PRODUCTS.N2) / r.sumCp, 3)}% of the heat.`,
          "A real flame is cooler: at these temperatures CO₂ and H₂O partly dissociate (absorbing energy), the heat capacities keep rising with temperature, and real flames radiate and lose heat to walls.",
        ],
        misconceptions: [
          { value: noN2, errorType: "conceptual" as const, message: "Air brings 3.76 mol of nitrogen per mole of oxygen. It doesn't react, but it has to be heated too." },
          { value: 298.15 + (r.lhv + (f.H / 2) * H_FG_WATER * 1000) / r.sumCp, errorType: "assumption" as const, message: "The product water stays as vapour in a flame, so use the lower heating value." },
        ],
      };
    },
  },
  {
    id: "ct-concept",
    conceptId: "combustion-thermochemistry",
    kind: "conceptual",
    difficulty: 2,
    context: "flame temperature and mixture strength",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A constant-cp, no-dissociation calculation gives about 2320 K for a stoichiometric methane–air flame; detailed equilibrium calculations give about 2225 K. The main reason for the difference is:",
          options: ["At flame temperatures CO₂ and H₂O partly dissociate into CO, H₂, OH, H and O, which absorbs energy", "Methane never burns completely in air", "The nitrogen reacts to form NOₓ, consuming most of the heat", "The measurement is made far from the flame"],
          fb: ["Right. Dissociation is endothermic and grows rapidly above about 2000 K, so it caps flame temperatures; the rising heat capacities of the products add to the effect.", "Combustion is nearly complete; the shortfall is the energy tied up in dissociated species.", "NOₓ forms in parts per million: important for pollution, negligible for the energy balance.", "Both numbers are calculated adiabatic temperatures; no measurement is involved."],
        },
        {
          prompt: "Burning methane in pure oxygen instead of air, the no-dissociation model predicts about 5900 K. Real oxy-methane flames reach only about 3000 K. Why is the model so far off here?",
          options: ["Without nitrogen to absorb heat, the products get hot enough to dissociate heavily, which the model ignores", "Oxygen doesn't support combustion as well as air", "The heating value of methane is lower in oxygen", "Pure oxygen flames are always fuel-rich"],
          fb: ["Right. Removing the nitrogen diluent removes about two-thirds of the heat capacity; the model then overshoots into a range where dissociation dominates.", "Oxygen is the oxidiser in both cases; air just dilutes it.", "The heating value is a property of the fuel and its products, not of the diluent.", "The equivalence ratio is a choice, not a property of the oxidiser."],
        },
        {
          prompt: "A mixture has an equivalence ratio of 1.3. Which is true?",
          options: ["It is rich: there is not enough oxygen to burn all the fuel to CO₂ and H₂O", "It is lean: there is 30% excess air", "It has 30% less fuel than stoichiometric", "It burns at a higher temperature than any other mixture"],
          fb: ["Right. φ = (F/A)/(F/A)_st > 1 means excess fuel, so some carbon leaves as CO and some hydrogen as H₂.", "Lean mixtures have φ < 1.", "φ > 1 means more fuel than stoichiometric.", "Real flame temperatures peak near φ ≈ 1.05, not at 1.3."],
        },
        {
          prompt: "Why do lean mixtures (φ < 1) burn cooler than stoichiometric ones?",
          options: ["The same heat release is shared with the excess air, which must be heated too", "Lean mixtures release more heat per kilogram of fuel but lose it faster", "The fuel burns incompletely when lean", "Lean mixtures dissociate more"],
          fb: ["Right. Each mole of fuel releases the same heat, but at φ < 1 the products include unused O₂ and extra N₂, so the temperature rise is smaller.", "The heat release per kilogram of fuel is the same: the LHV.", "With excess air the fuel burns completely.", "Dissociation is weaker in cooler, lean flames."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["The flame temperature is the heat released divided by the heat capacity of everything in the products, minus whatever dissociation absorbs."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ct-gas-turbine",
    conceptId: "combustion-thermochemistry",
    kind: "transfer",
    difficulty: 4,
    context: "overall equivalence ratio of a gas-turbine burner",
    alsoExercises: ["jet-propulsion", "first-law-thermo"],
    generate(rng) {
      const T3 = rng.pick([700, 800, 900]);
      const T4 = rng.pick([1400, 1500, 1650, 1800]);
      const cp = 1.15;
      const lhv = 43;
      const kero = HYDROCARBONS[HYDROCARBONS.length - 1];
      const st = afrStoich(asFuel(kero));
      const f = (cp * (T4 - T3)) / (lhv * 1000 - cp * (T4 - 298));
      const ans = f * st;
      return {
        prompt: md`In a jet engine's burner, air arrives from the compressor at ${T3} K and the turbine can accept gas at ${T4} K. The fuel is kerosene (stoichiometric air–fuel ratio ${fmt(st, 4)}, LHV ${lhv} MJ/kg), injected at 298 K. Take $c_p = ${cp}$ kJ/(kg·K) for the gas. Find the overall equivalence ratio. (Energy balance per kg of air: $f\cdot\text{LHV} = c_p(T_4 - T_3) + f\,c_p(T_4 - 298)$.)`,
        answerLabel: "φ =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Solve the energy balance for the fuel–air ratio: $f = \dfrac{c_p(T_4 - T_3)}{\text{LHV} - c_p(T_4 - 298)}$.`,
          md`Then $\phi = f/f_{st} = f\times\text{AFR}_{st}$.`,
        ],
        solution: [
          md`$f = \dfrac{${cp}\times(${T4} - ${T3})}{${lhv * 1000} - ${cp}\times(${T4} - 298)} = ${fmt(f, 4)}$ kg of fuel per kg of air.`,
          md`$\phi = ${fmt(f, 4)}\times${fmt(st, 4)} = ${fmt(ans, 4)}$.`,
          "The overall mixture is very lean because the turbine blades limit the temperature. Real burners burn near stoichiometric in a primary zone for a stable flame, then add dilution air to bring the gas down to the turbine inlet temperature.",
        ],
        misconceptions: [
          { value: f, errorType: "conceptual" as const, message: "That is the fuel–air ratio f. The equivalence ratio divides it by the stoichiometric fuel–air ratio, 1/AFR_st." },
          { value: 1 / (f * st), errorType: "conceptual" as const, message: "That is λ, the inverse. φ = f/f_st." },
        ],
      };
    },
  },
];

const ch4 = FUELS[1];
const ch4Lean = flameTemperature(ch4, 0.8);

export const lesson: Lesson = {
  conceptId: "combustion-thermochemistry",
  minutes: 50,
  objective: "Balance a combustion reaction, compute air–fuel and equivalence ratios, find heating values from heats of formation, and estimate an adiabatic flame temperature while knowing why real flames run cooler.",
  stages: [
    {
      kind: "motivation",
      title: "How hot, and how much air?",
      body: md`A gas turbine's turbine blades melt if the gas reaching them is too hot. A rocket's exhaust speed grows with its chamber temperature. A boiler's efficiency depends on how much excess air it heats and throws away. All three questions start from the same bookkeeping: how much oxidiser a fuel needs, how much energy it releases, and how hot that energy can make the products. This lesson builds that bookkeeping from atom balances and the [[first-law-thermo|first law]], with the products treated as [[ideal-gas|ideal gases]].`,
    },
    {
      kind: "intuition",
      title: "A fixed packet of energy shared among the products",
      body: md`Burning a mole of fuel releases a fixed amount of energy, set by the chemical bonds broken and formed. In an adiabatic flame that energy has nowhere to go but into heating the products. So the flame temperature is roughly that energy divided by the heat capacity of everything that leaves: carbon dioxide, water vapour, any unused oxygen and, in air, a great deal of nitrogen. Nitrogen does not react, but there are 3.76 molecules of it for every molecule of oxygen, so it soaks up about two-thirds of the heat.

That explains the trends. Excess air (a lean mixture) adds more inert gas to heat, so lean flames are cooler. Pure oxygen removes the nitrogen, so oxy-fuel flames are much hotter. And there is a ceiling the simple model misses: above about 2000 K, CO₂ and H₂O start to break apart (dissociate), which absorbs energy and holds the real temperature down.`,
      question: {
        type: "choice",
        prompt: "Methane burns stoichiometrically, once in air and once in pure oxygen. Compared with the air flame, the oxygen flame's simple (no-dissociation) flame temperature is:",
        options: ["Much higher, because there is no nitrogen to heat", "The same, because the same fuel releases the same heat", "Lower, because oxygen is denser", "Slightly higher, by about 5%"],
        explanation: "The heat released is the same, but in air 7.52 mol of N₂ per mole of methane absorb about 64% of it. Without them the simple model predicts about 5900 K instead of 2300 K; dissociation keeps the real oxy-methane flame near 3000 K.",
      },
    },
    {
      kind: "formal",
      title: "Stoichiometry, heating values and the adiabatic flame temperature",
      body: md`**Stoichiometry.** Complete combustion of a hydrocarbon in air:
$$\mathrm{C}_x\mathrm{H}_y + a\,(\mathrm{O_2} + 3.76\,\mathrm{N_2}) \to x\,\mathrm{CO_2} + \tfrac{y}{2}\,\mathrm{H_2O} + 3.76a\,\mathrm{N_2},\qquad a = x + \tfrac{y}{4}.$$
The stoichiometric air–fuel ratio by mass is $\text{AFR}_{st} = 4.76a\,\mathcal M_{air}/\mathcal M_{fuel}$ with $\mathcal M_{air} = 28.97$ g/mol: 17.2 for methane, 15.6 for propane, about 14.6 for kerosene, 34.2 for hydrogen.

**Equivalence ratio.**
$$\phi = \frac{(F/A)}{(F/A)_{st}} = \frac{\text{AFR}_{st}}{\text{AFR}},\qquad \lambda = 1/\phi.$$
$\phi < 1$ is lean (excess air: the products contain $a(1/\phi - 1)$ mol of O₂ and $3.76a/\phi$ mol of N₂); $\phi > 1$ is rich (unburnt CO and H₂ in the products).

**Heats of formation and heating values.** With standard heats of formation $\Delta h_f^\circ$ (zero for O₂, N₂ and H₂), the heat released at 298 K is
$$Q = \sum_{reactants}n_i\Delta h_{f,i}^\circ - \sum_{products}n_i\Delta h_{f,i}^\circ.$$
| Species (298 K) | $\Delta h_f^\circ$ (kJ/mol) |
|---|---|
| CO₂ | −393.5 |
| H₂O (vapour) | −241.8 |
| H₂O (liquid) | −285.8 |
| CH₄ | −74.9 |
| C₃H₈ | −104.7 |

The **lower heating value** leaves the product water as vapour; the **higher heating value** condenses it, adding 44.0 kJ per mole of water. Methane: LHV $= 802.3$ kJ/mol $= 50.0$ MJ/kg, HHV $= 55.5$ MJ/kg. Engines and turbines exhaust vapour and are rated on the LHV.

**Adiabatic flame temperature.** For a steady, adiabatic burner with no work and negligible kinetic energy, the first law says the products' enthalpy equals the reactants'. With reactants at 298 K, complete combustion, **no dissociation** and **constant product heat capacities**,
$$T_{ad} = 298\ \text{K} + \frac{\text{LHV (per mol fuel)}}{\sum_{products}n_ic_{p,i}}.$$
Using $c_p$ values near 1200 K (CO₂ 56.3, H₂O 43.9, O₂ 35.7, N₂ 33.7 J/(mol·K)), stoichiometric methane–air gives 2316 K.

**Why real flames run cooler.** Three effects pull the real value down: dissociation of CO₂ and H₂O (endothermic, strong above about 2000 K), heat capacities that keep rising with temperature, and heat lost by radiation and to walls. Equilibrium calculations that include dissociation give about 2225 K for stoichiometric methane–air, and real flame temperatures peak slightly rich, near $\phi \approx 1.05$, rather than at $\phi = 1$. For oxy-fuel flames the simple model fails badly: it predicts nearly 5900 K for methane–oxygen against about 3000 K in reality.`,
    },
    {
      kind: "visualize",
      title: "Flame temperature calculator",
      simId: "adiabatic-flame-calculator",
      params: { fuel: 1, oxidiser: 0, phi: 1 },
      intro: md`Complete lean or stoichiometric combustion of four fuels in air or oxygen, with the constant-$c_p$, no-dissociation model above. The curve shows the model's flame temperature across the equivalence ratio; the bar shows where the heat goes.`,
      prediction: {
        type: "choice",
        prompt: "Going from φ = 1 to φ = 0.6 with methane in air, the model's flame temperature:",
        options: ["Falls by roughly 700 K, to about 1600 K", "Falls only slightly, by about 50 K", "Rises, because there is more oxygen to burn the fuel", "Stays the same"],
        explanation: "At φ = 0.6 the products carry 1.33 mol of unused O₂ and 12.5 mol of N₂ instead of 7.52, so Σnc_p rises from 398 to about 614 J/K and T_ad falls from 2316 K to about 1605 K.",
      },
      explore: md`Compare the four fuels in air: their stoichiometric flame temperatures are within a few hundred kelvin of each other, even though their heating values per kilogram differ by more than a factor of two, because the air each needs scales with the heat it releases. Switch to oxygen and watch the temperature leap: the bar shows that nitrogen was absorbing about two-thirds of the heat. Those oxygen numbers are far above anything real, because the model has no dissociation.`,
    },
    {
      kind: "worked",
      title: "Worked example: methane and air at φ = 0.8",
      problem: md`Methane burns with 25% excess air ($\phi = 0.8$), starting at 298 K. Find the air–fuel ratio, the products, and the adiabatic flame temperature with the constant-$c_p$, no-dissociation model.`,
      steps: [
        { label: "Balance", body: md`Stoichiometric: $a = 1 + 4/4 = 2$. At $\phi = 0.8$ the air supplies $2/0.8 = 2.5$ mol O₂ and $3.76\times2.5 = 9.40$ mol N₂. Products: 1 CO₂, 2 H₂O, $2.5 - 2 = 0.5$ O₂, 9.40 N₂.` },
        { label: "Air–fuel ratio", body: md`$\text{AFR}_{st} = 4.76\times2\times28.97/16.04 = 17.19$, so $\text{AFR} = 17.19/0.8 = 21.5$.` },
        { label: "Heat released", body: md`$Q = -74.87 - [-393.51 + 2(-241.83)] = 802.3$ kJ per mol of methane (LHV).` },
        { label: "Flame temperature", body: md`$\sum n_ic_{p,i} = 56.3 + 2(43.9) + 0.5(35.7) + 9.40(33.7) = ${fmt(ch4Lean.sumCp, 4)}$ J/K, so $T_{ad} = 298 + 802\,300/${fmt(ch4Lean.sumCp, 4)} = ${fmt(ch4Lean.T, 4)}$ K.` },
        { label: "Reality check", body: md`At this lean condition dissociation is mild, so the simple estimate is much closer to a full equilibrium calculation than it is at stoichiometric, where it overshoots by about 90 K (2316 K against about 2225 K). Nitrogen took ${fmt((100 * ch4Lean.n.N2 * CP_PRODUCTS.N2) / ch4Lean.sumCp, 3)}% of the heat.` },
      ],
      takeaway: "Balance atoms, add 3.76 N₂ per O₂ (and the excess air), find the heat from heats of formation, and divide by the products' total heat capacity. State the simplifications: complete combustion, no dissociation, constant c_p, adiabatic.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ct-afr" },
    { kind: "independent", title: "On your own", templateIds: ["ct-equivalence", "ct-lhv", "ct-hhv", "ct-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how to find the air a fuel needs, what the equivalence ratio and the two heating values mean, how the adiabatic flame temperature is estimated and what that estimate assumes, and why real flames are cooler.",
      keyIdeas: [
        "a = x + y/4; air brings 3.76 N₂ per O₂",
        "AFR_st by mass; φ = AFR_st/AFR, lean < 1 < rich",
        "Heat released = Σ Δh_f reactants − Σ Δh_f products",
        "LHV: water as vapour; HHV adds its latent heat",
        "T_ad = T₀ + LHV/Σ n c_p, assuming complete combustion, no dissociation, constant c_p, adiabatic",
        "Real flames cooler: dissociation, rising c_p, heat loss; peak slightly rich",
      ],
      modelAnswer: md`Balancing atoms for complete combustion of $\mathrm{C}_x\mathrm{H}_y$ gives $a = x + y/4$ moles of O₂ per mole of fuel, and air brings 3.76 moles of N₂ with each, so the stoichiometric air–fuel ratio is $4.76a\mathcal M_{air}/\mathcal M_{fuel}$, about 17 for methane and 15 for liquid hydrocarbons. The equivalence ratio $\phi = \text{AFR}_{st}/\text{AFR}$ is below 1 for lean mixtures (excess air) and above 1 for rich ones. The heat released follows from heats of formation: reactants minus products. If the product water stays as vapour this is the lower heating value; condensing it adds its latent heat and gives the higher heating value. For an adiabatic burner with no work, the first law makes the products' enthalpy equal the reactants', so with complete combustion, no dissociation and constant heat capacities the flame temperature is the initial temperature plus the heat released divided by $\sum n_ic_p$ of the products. Nitrogen dominates that sum, which is why lean and air-diluted flames are cooler than oxy-fuel ones. Real flames are cooler still, because CO₂ and H₂O dissociate at high temperature, heat capacities rise with temperature, and flames lose heat by radiation; the real maximum is slightly rich of stoichiometric.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Rocket chamber temperature and the molar mass of the products set the characteristic velocity and specific impulse of an engine: see [[rocket-nozzle-performance]].
- Gas turbines run very lean overall because the turbine limits the gas temperature; the burner's primary zone runs near stoichiometric and dilution air cools the products (see [[jet-propulsion]]).
- Heat addition in ramjet burners can thermally choke the duct, linking this lesson to [[fanno-rayleigh-flow|Rayleigh flow]].
- Chemical-equilibrium codes (for example NASA's CEA) replace the simplifications here with dissociation, variable heat capacities and rich-mixture products; the hand estimate tells you what answer to expect.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ct-flame-temperature", "ct-lhv", "ct-gas-turbine", "ct-equivalence"], count: 3, pass: 2 / 3 },
  ],
};

