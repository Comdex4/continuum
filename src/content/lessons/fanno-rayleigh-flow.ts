import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { isenP } from "@/components/sims/gas";
import { fannoFLD, fannoP, fannoP0, machFromFanno, rayT0, rayP, machFromRayleighT0 } from "@/components/sims/gasdyn";

const md = String.raw;
/** Specific heat of air, J/(kg·K). */
const CP = 1005;

export const templates: ProblemTemplate[] = [
  {
    id: "fr-fanno-length",
    conceptId: "fanno-rayleigh-flow",
    kind: "standard",
    difficulty: 2,
    context: "pipe length that chokes a subsonic flow",
    generate(rng) {
      const M1 = rng.pick([0.2, 0.3, 0.4, 0.5, 0.6]);
      const Dcm = rng.pick([2, 3, 5, 8, 10]);
      const f = rng.pick([0.015, 0.02, 0.025]);
      const fld = fannoFLD(M1);
      const ans = (fld * Dcm) / 100 / f;
      return {
        prompt: md`Air enters an insulated pipe of ${Dcm} cm diameter at Mach ${M1}. The Darcy friction factor is ${f}. How long can the pipe be before the flow at its exit reaches Mach 1?`,
        answerLabel: "L* =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.01 },
        hints: [
          md`Fanno flow: $\dfrac{fL^*}{D} = \dfrac{1 - M^2}{\gamma M^2} + \dfrac{\gamma+1}{2\gamma}\ln\dfrac{(\gamma+1)M^2}{2 + (\gamma-1)M^2}$, with $f$ the Darcy factor.`,
          md`Evaluate it at $M_1 = ${M1}$, then $L^* = (fL^*/D)\,D/f$.`,
        ],
        solution: [
          md`$\dfrac{1 - ${M1}^2}{1.4\times${M1}^2} = ${fmt((1 - M1 * M1) / (1.4 * M1 * M1), 4)}$ and $\dfrac{2.4}{2.8}\ln\dfrac{2.4\times${M1}^2}{2 + 0.4\times${M1}^2} = ${fmt(fld - (1 - M1 * M1) / (1.4 * M1 * M1), 4)}$.`,
          md`So $fL^*/D = ${fmt(fld, 4)}$ and $L^* = ${fmt(fld, 4)}\times${Dcm / 100}/${f} = ${fmt(ans, 4)}$ m.`,
          "A longer pipe cannot pass the same mass flow: the inlet Mach number falls until the whole pipe is exactly the choking length.",
        ],
        misconceptions: [
          { value: ans / 4, errorType: "assumption" as const, message: "Tables often give 4f̄L*/D with the Fanning factor f̄ = f/4. With the Darcy factor f, the parameter is fL*/D: don't multiply by 4 again." },
          { value: ans * 100, errorType: "unit" as const, message: "Convert the diameter to metres before multiplying." },
        ],
      };
    },
  },
  {
    id: "fr-fanno-exit",
    conceptId: "fanno-rayleigh-flow",
    kind: "standard",
    difficulty: 3,
    context: "exit Mach number of a pipe with friction",
    alsoExercises: ["root-finding"],
    generate(rng) {
      const M1 = rng.pick([0.2, 0.25, 0.3, 0.4]);
      const share = rng.pick([0.3, 0.5, 0.7, 0.85]);
      const D = rng.pick([0.025, 0.04, 0.05, 0.1]);
      const f = 0.02;
      const fld1 = fannoFLD(M1);
      const L = Math.round(((share * fld1 * D) / f) * 10) / 10;
      const used = (f * L) / D;
      const ans = machFromFanno(fld1 - used, false);
      return {
        prompt: md`Air enters an insulated ${D * 100} cm diameter pipe at Mach ${M1} and flows through ${L} m of it. The Darcy friction factor is 0.02. What is the Mach number at the end of the pipe?`,
        answerLabel: "M₂ =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Use the choking length as a ruler: $\left(\dfrac{fL^*}{D}\right)_2 = \left(\dfrac{fL^*}{D}\right)_1 - \dfrac{fL}{D}$.`,
          md`$(fL^*/D)_1 = ${fmt(fld1, 4)}$ at $M_1 = ${M1}$. Then find the subsonic Mach number with the remaining value.`,
        ],
        solution: [
          md`$(fL^*/D)_1 = ${fmt(fld1, 4)}$ and the pipe uses $fL/D = 0.02\times${L}/${D} = ${fmt(used, 4)}$.`,
          md`Remaining: $(fL^*/D)_2 = ${fmt(fld1 - used, 4)}$. Solving the Fanno relation on the subsonic branch gives $M_2 = ${fmt(ans, 4)}$.`,
          md`Friction has *accelerated* the subsonic flow: the pressure falls along the pipe (here $p_2/p_1 = ${fmt(fannoP(ans) / fannoP(M1), 4)}$), so the density falls and the velocity must rise to carry the same mass flux.`,
        ],
        misconceptions: [
          { value: M1, errorType: "conceptual" as const, message: "Constant area does not mean constant Mach number: friction drives subsonic flow toward M = 1." },
          { value: machFromFanno(fld1 + used, false), errorType: "sign" as const, message: "Friction moves subsonic flow toward M = 1, so fL*/D decreases along the pipe: subtract the pipe's fL/D." },
        ],
      };
    },
  },
  {
    id: "fr-fanno-pressure",
    conceptId: "fanno-rayleigh-flow",
    kind: "standard",
    difficulty: 3,
    context: "pressure drop and stagnation-pressure loss with friction",
    generate(rng) {
      const M1 = rng.pick([0.2, 0.3, 0.4]);
      const M2 = rng.pick([0.6, 0.7, 0.8, 0.9]);
      const p1 = rng.pick([150, 250, 400, 600]);
      const ans = (p1 * fannoP(M2)) / fannoP(M1);
      return {
        prompt: md`Pressure taps on an insulated air duct of constant area read ${p1} kPa where the Mach number is ${M1}. Further along, friction has raised the Mach number to ${M2}. What is the static pressure there?`,
        answerLabel: "p₂ =",
        answer: { type: "numeric", value: ans, unit: "kPa", relTol: 0.01 },
        hints: [
          md`Both points lie on the same Fanno line, so use the ratios to the sonic state: $\dfrac{p}{p^*} = \dfrac{1}{M}\sqrt{\dfrac{\gamma+1}{2 + (\gamma-1)M^2}}$.`,
          md`$p_2 = p_1\,\dfrac{(p/p^*)_2}{(p/p^*)_1}$.`,
        ],
        solution: [
          md`$(p/p^*)_1 = ${fmt(fannoP(M1), 4)}$ at $M = ${M1}$ and $(p/p^*)_2 = ${fmt(fannoP(M2), 4)}$ at $M = ${M2}$.`,
          md`$p_2 = ${p1}\times${fmt(fannoP(M2), 4)}/${fmt(fannoP(M1), 4)} = ${fmt(ans, 4)}$ kPa.`,
          md`The stagnation pressure fell too, by the ratio $(p_0/p_0^*)_2/(p_0/p_0^*)_1 = ${fmt(fannoP0(M2) / fannoP0(M1), 4)}$: that loss is the friction's irreversibility.`,
        ],
        misconceptions: [
          { value: (p1 * isenP(M2)) / isenP(M1), errorType: "conceptual" as const, message: "That uses the isentropic relation, as if p₀ were constant. With friction the stagnation pressure falls, so the static pressure drops further." },
        ],
      };
    },
  },
  {
    id: "fr-rayleigh-max-heat",
    conceptId: "fanno-rayleigh-flow",
    kind: "standard",
    difficulty: 2,
    context: "heat that thermally chokes a duct",
    generate(rng) {
      const M1 = rng.pick([0.15, 0.2, 0.25, 0.3, 0.4]);
      const T01 = rng.pick([300, 400, 500, 600, 800]);
      const r1 = rayT0(M1);
      const T0s = T01 / r1;
      const ans = (CP * (T0s - T01)) / 1000;
      const T1 = T01 / (1 + 0.2 * M1 * M1);
      return {
        prompt: md`Air flows without friction through a constant-area duct, entering at Mach ${M1} with a stagnation temperature of ${T01} K. Heat is added along the duct. How much heat per kilogram of air can be added before the flow chokes? Take $c_p = 1005$ J/(kg·K).`,
        answerLabel: "q* =",
        answer: { type: "numeric", value: ans, unit: "kJ/kg", relTol: 0.01 },
        hints: [
          md`Rayleigh flow: $\dfrac{T_0}{T_0^*} = \dfrac{2(\gamma+1)M^2\left(1 + \frac{\gamma-1}{2}M^2\right)}{(1 + \gamma M^2)^2}$. Choking means reaching $T_0 = T_0^*$.`,
          md`The heat goes into stagnation enthalpy: $q^* = c_p(T_0^* - T_{01})$.`,
        ],
        solution: [
          md`$T_0/T_0^* = ${fmt(r1, 4)}$ at $M_1 = ${M1}$, so $T_0^* = ${T01}/${fmt(r1, 4)} = ${fmt(T0s, 4)}$ K.`,
          md`$q^* = 1005\times(${fmt(T0s, 4)} - ${T01}) = ${fmt(ans * 1000, 4)}$ J/kg $= ${fmt(ans, 4)}$ kJ/kg.`,
          "A low inlet Mach number tolerates a lot of heat before choking; that is why combustion chambers are fed slowly. Adding more forces the inlet Mach number down (less mass flow), not a higher exit Mach number.",
        ],
        misconceptions: [
          { value: (CP * (T1 / r1 - T01)) / 1000, errorType: "assumption" as const, message: "The Rayleigh ratio T₀/T₀* uses the stagnation temperature, not the static temperature." },
          { value: (CP * T0s) / 1000, errorType: "conceptual" as const, message: "The heat that can be added is the rise from T₀₁ to T₀*, not c_pT₀* itself." },
        ],
      };
    },
  },
  {
    id: "fr-rayleigh-exit",
    conceptId: "fanno-rayleigh-flow",
    kind: "standard",
    difficulty: 3,
    context: "Mach number after heat addition in a duct",
    alsoExercises: ["root-finding"],
    generate(rng) {
      const M1 = rng.pick([0.2, 0.25, 0.3, 0.35]);
      const T01 = rng.pick([400, 500, 600]);
      const r1 = rayT0(M1);
      const frac = rng.pick([0.3, 0.5, 0.7]);
      const T0s = T01 / r1;
      const q = Math.round((CP * frac * (T0s - T01)) / 10000) * 10; // kJ/kg, rounded to 10
      const T02 = T01 + (q * 1000) / CP;
      const ans = machFromRayleighT0(r1 * (T02 / T01), false);
      return {
        prompt: md`Air enters a frictionless constant-area combustion duct at Mach ${M1} and a stagnation temperature of ${T01} K. Heat is added at ${q} kJ per kg of air (treat the gas as air throughout, $c_p = 1005$ J/(kg·K), $\gamma = 1.4$). What is the exit Mach number?`,
        answerLabel: "M₂ =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`$T_{02} = T_{01} + q/c_p$. Rayleigh's reference $T_0^*$ is fixed by the inlet: $T_0^* = T_{01}/(T_0/T_0^*)_1$.`,
          md`Find $(T_0/T_0^*)_2 = T_{02}/T_0^*$, then the subsonic Mach number with that ratio.`,
        ],
        solution: [
          md`$T_{02} = ${T01} + ${q * 1000}/1005 = ${fmt(T02, 4)}$ K.`,
          md`$(T_0/T_0^*)_1 = ${fmt(r1, 4)}$, so $(T_0/T_0^*)_2 = ${fmt(r1, 4)}\times${fmt(T02, 4)}/${T01} = ${fmt(r1 * (T02 / T01), 4)}$.`,
          md`Subsonic root: $M_2 = ${fmt(ans, 4)}$. Heating accelerated the subsonic flow toward Mach 1, and the static pressure fell ($p_2/p_1 = ${fmt(rayP(ans) / rayP(M1), 4)}$).`,
        ],
        misconceptions: [
          { value: M1, errorType: "conceptual" as const, message: "Heating a subsonic flow in a constant-area duct accelerates it toward Mach 1." },
          { value: machFromRayleighT0(r1 * (T02 / T01) ** 0.5, false), errorType: "algebraic" as const, message: "T₀/T₀* scales directly with T₀ (T₀* is fixed by the inlet), not with its square root." },
        ],
      };
    },
  },
  {
    id: "fr-concept",
    conceptId: "fanno-rayleigh-flow",
    kind: "conceptual",
    difficulty: 2,
    context: "what friction and heating do to duct flow",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Supersonic air enters an insulated constant-area duct. Along the duct, friction makes the Mach number:",
          options: ["Fall toward 1", "Rise further above 1", "Stay constant", "Jump straight to subsonic at the inlet"],
          fb: ["Right. Both branches of the Fanno line approach M = 1, where entropy is greatest: friction decelerates supersonic flow and accelerates subsonic flow.", "Supersonic flow can't be accelerated by friction; it moves along the Fanno line toward M = 1.", "Friction always changes the Mach number, toward 1.", "Only if the duct is too long does a normal shock form, and then not necessarily at the inlet."],
        },
        {
          prompt: "A duct carrying subsonic flow is lengthened beyond its choking length L*. What happens?",
          options: ["The flow still reaches exactly M = 1 at the exit, but the inlet Mach number and the mass flow fall", "The exit Mach number goes above 1", "A normal shock forms in the duct", "The extra length has no effect"],
          fb: ["Right. Subsonic flow can't pass through M = 1 in a constant-area duct, so the upstream conditions adjust: the duct 'chokes' and passes less mass.", "Going past M = 1 would require entropy to decrease along the Fanno line, which the second law forbids.", "Shocks need supersonic flow; this flow is subsonic.", "The extra friction must be paid for by a lower inlet Mach number."],
        },
        {
          prompt: "Heat is added to supersonic flow in a constant-area duct (Rayleigh flow). The flow:",
          options: ["Decelerates toward Mach 1, and its static pressure and temperature rise", "Accelerates, as heating does to subsonic flow", "Keeps its Mach number while its temperature rises", "Cools down"],
          fb: ["Right. Heat addition always drives the Mach number toward 1 on the Rayleigh line; for supersonic flow that means slowing down and compressing.", "That is the subsonic behaviour.", "The Mach number must change: heat addition moves the state along the Rayleigh line toward its sonic point.", "Its stagnation temperature rises; its static temperature rises too in supersonic Rayleigh flow."],
        },
        {
          prompt: "In subsonic Rayleigh flow between M = 1/√γ ≈ 0.85 and M = 1, adding heat makes the static temperature:",
          options: ["Fall, because the flow accelerates so much that kinetic energy grows faster than the heat added", "Rise, as heating always does", "Stay constant", "Become infinite at M = 1"],
          fb: ["Right. The Rayleigh line has its maximum static temperature at M = 1/√γ; beyond it, heat addition raises T₀ but the gas speeds up so fast that T falls.", "Heating raises T₀ = T + V²/2c_p, but the split between T and V²/2c_p can shift toward velocity.", "T changes except at its maximum point M = 1/√γ.", "T/T* is 1 at M = 1, and at most 1.029 (for γ = 1.4) along the line."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Both Fanno and Rayleigh lines have their maximum entropy at M = 1; friction and heating push the state toward that point from either side."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fr-ramjet-burner",
    conceptId: "fanno-rayleigh-flow",
    kind: "transfer",
    difficulty: 4,
    context: "fuel limit of a ramjet burner set by thermal choking",
    alsoExercises: ["jet-propulsion", "first-law-thermo"],
    generate(rng) {
      const M1 = rng.pick([0.2, 0.25, 0.3]);
      const T01 = rng.pick([550, 650, 750]);
      const lhv = rng.pick([43, 43.5, 120]);
      const fuel = lhv > 100 ? "hydrogen" : "kerosene";
      const r1 = rayT0(M1);
      const T0s = T01 / r1;
      const ans = (CP * (T0s - T01)) / (lhv * 1e6);
      return {
        prompt: md`A ramjet's burner is a constant-area duct. Air enters it at Mach ${M1} with a stagnation temperature of ${T01} K (from ram compression). It burns ${fuel} with a heating value of ${lhv} MJ/kg. Treating the burner as frictionless Rayleigh flow of air ($\gamma = 1.4$, $c_p = 1005$ J/(kg·K)) and neglecting the fuel's mass, what is the largest fuel–air ratio it can burn before the exit thermally chokes?`,
        answerLabel: "f_max =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Thermal choking: the exit reaches $T_0 = T_0^*$, with $T_0^* = T_{01}/(T_0/T_0^*)_{M_1}$.`,
          md`Energy per kg of air: $f\cdot\text{LHV} = c_p(T_0^* - T_{01})$.`,
        ],
        solution: [
          md`$(T_0/T_0^*)_1 = ${fmt(r1, 4)}$ at $M = ${M1}$, so the choking stagnation temperature is $T_0^* = ${fmt(T0s, 4)}$ K.`,
          md`$f_{max} = \dfrac{1005\times(${fmt(T0s, 4)} - ${T01})}{${lhv}\times10^6} = ${fmt(ans, 4)}$.`,
          md`In practice the fuel–air ratio is limited first by stoichiometry and by flame temperature (see [[combustion-thermochemistry]]), so burners are fed at a low Mach number to keep thermal choking out of reach. If the fuel flow exceeded $f_{max}$, the inlet's terminal shock would be pushed forward and the inlet would unstart.`,
        ],
        misconceptions: [
          { value: (CP * T0s) / (lhv * 1e6), errorType: "conceptual" as const, message: "The burner can only add the difference c_p(T₀* − T₀₁), not c_pT₀*." },
          { value: (CP * (T0s - T01)) / (lhv * 1e3), errorType: "unit" as const, message: "The heating value is in MJ/kg: multiply by 10⁶ to get J/kg." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "fanno-rayleigh-flow",
  minutes: 55,
  objective: "Use the Fanno and Rayleigh relations to find how friction and heat transfer change the Mach number, pressure and stagnation pressure in a constant-area duct, and predict when the duct chokes.",
  stages: [
    {
      kind: "motivation",
      title: "Pipelines, burners and choked ducts",
      body: md`A natural-gas pipeline, the exhaust duct of a gas turbine, the burner of a ramjet and the fuel line feeding a rocket engine are all constant-area ducts carrying compressible gas. In a [[isentropic-nozzle-flow|nozzle]], area change drives the flow. In a duct of constant area the driver is something the isentropic model leaves out: **friction** at the walls, or **heat** added by burning fuel. Each pushes the Mach number toward 1, and each can choke the duct just as a throat chokes a nozzle. This lesson builds the two classic models, Fanno flow (friction, no heat) and Rayleigh flow (heat, no friction), from the [[momentum-control-volume|momentum]] and [[first-law-thermo|energy]] balances and the [[second-law-entropy|second law]].`,
    },
    {
      kind: "intuition",
      title: "Why friction speeds up a subsonic gas",
      body: md`Push air through a long pipe. Friction drags on the wall and the pressure falls along the pipe. In a liquid that is the whole story: the velocity stays the same. In a gas, lower pressure means lower density, and with the same mass flux through the same area the gas must move *faster*. So friction accelerates subsonic gas flow, which sounds paradoxical until you see it is the expansion doing the accelerating. The gas speeds up until it reaches Mach 1 at the exit: it can't go further, because that would require entropy to decrease. If the pipe is longer than that choking length, the flow upstream adjusts and less mass gets through.

Supersonic flow does the opposite: friction slows it toward Mach 1, with pressure rising. Heat addition behaves the same way on its own line: heating subsonic flow speeds it up toward Mach 1, heating supersonic flow slows it down toward Mach 1, and too much heat chokes the duct (**thermal choking**). Both processes generate entropy, and on both lines entropy peaks at $M = 1$.`,
      question: {
        type: "choice",
        prompt: "Subsonic air flows through a long insulated pipe of constant diameter. Along the pipe, its velocity:",
        options: ["Rises, because pressure and density fall", "Stays constant, because the area is constant", "Falls, because friction slows it", "Rises above the speed of sound if the pipe is long enough"],
        explanation: "ρV is constant. Friction lowers the pressure, the density falls, and V must rise. The flow approaches but cannot pass Mach 1 in a constant-area duct.",
      },
    },
    {
      kind: "formal",
      title: "The Fanno and Rayleigh relations",
      body: md`Both models are steady, one-dimensional flow of a perfect gas in a duct of constant area, so $\rho V$ is constant. Properties are measured against the sonic state (*) that the flow would reach if it continued to $M = 1$; the * state stays fixed along a given duct, so any two stations compare through their ratios.

**Fanno flow** (adiabatic, with wall friction). Energy: $T_0$ is constant. Momentum with a wall shear $\tau_w = \tfrac{f}{8}\rho V^2$ ($f$ the Darcy friction factor, four times the Fanning factor) gives the length needed to reach $M = 1$:
$$\frac{fL^*}{D} = \frac{1 - M^2}{\gamma M^2} + \frac{\gamma + 1}{2\gamma}\ln\frac{(\gamma + 1)M^2}{2 + (\gamma - 1)M^2},$$
$$\frac{T}{T^*} = \frac{\gamma + 1}{2 + (\gamma - 1)M^2},\qquad \frac{p}{p^*} = \frac{1}{M}\sqrt{\frac{T}{T^*}},\qquad \frac{p_0}{p_0^*} = \frac{A}{A^*}\Big|_{isentropic}.$$
A duct of length $L$ between stations 1 and 2 satisfies $(fL^*/D)_2 = (fL^*/D)_1 - fL/D$. For air, $fL^*/D = 5.30$ at $M = 0.3$ and $0.305$ at $M = 2$; as $M\to\infty$ it tends to only $0.822$, so supersonic ducts choke within a few tens of diameters.

**Rayleigh flow** (frictionless, with heat transfer $q$ per unit mass). Momentum: $p + \rho V^2$ is constant. Energy: $q = c_p(T_{02} - T_{01})$.
$$\frac{p}{p^*} = \frac{1 + \gamma}{1 + \gamma M^2},\qquad \frac{T}{T^*} = M^2\left(\frac{p}{p^*}\right)^2,\qquad \frac{T_0}{T_0^*} = \frac{2(\gamma + 1)M^2\left(1 + \frac{\gamma - 1}{2}M^2\right)}{(1 + \gamma M^2)^2}.$$
Heating raises $T_0$ toward $T_0^*$; the most heat the duct can take is $q^* = c_p(T_0^* - T_{01})$. For air at $M = 0.2$, $T_0/T_0^* = 0.174$: the stagnation temperature can rise almost sixfold before choking. Static temperature peaks at $M = 1/\sqrt{\gamma}$, where $T/T^* = (1+\gamma)^2/4\gamma = 1.029$.

**Choking.** Both lines have maximum entropy at $M = 1$, so neither friction nor heating can carry the flow through Mach 1. If the duct is too long, or too much heat is added:

| Inlet | Too much friction or heat |
|---|---|
| subsonic | the inlet Mach number and mass flow fall until the exit is just sonic |
| supersonic, Fanno | a normal shock forms in the duct (a normal shock links two points on the same Fanno line), moving upstream as the duct lengthens |
| supersonic, Rayleigh | the shock cannot settle inside the duct ($T_0/T_0^*$ is the same on both sides of it), so it is expelled upstream and the duct runs subsonic |

These models bracket reality: real ducts have both friction and heat transfer, and real burners add mass and change the gas composition.`,
    },
    {
      kind: "visualize",
      title: "Fanno and Rayleigh lines",
      simId: "fanno-rayleigh-duct",
      params: { mode: 0, M1: 0.3, fld: 3, heat: 1.5 },
      intro: md`A constant-area duct with friction (Fanno) or heat addition (Rayleigh). The left plot is the temperature–entropy diagram, with the Fanno and Rayleigh lines through the sonic state and the path your duct traces; the right plot is the Mach number along the duct.`,
      prediction: {
        type: "choice",
        prompt: "Air enters at Mach 0.3 (fL*/D = 5.30). The duct has fL/D = 3. Where does the state move on the T–s diagram?",
        options: ["Along the Fanno line to the right (entropy rising), down toward the sonic point, reaching about M = 0.40", "Along the Fanno line to the left, away from M = 1", "Straight up at constant entropy", "All the way to M = 1"],
        explanation: "Friction generates entropy, so the state moves right along the upper (subsonic) branch toward its nose at M = 1. With 3 of the available 5.30 used up, the exit has fL*/D = 2.30, which is M = 0.40. It reaches M = 1 only if fL/D reaches 5.30.",
      },
      explore: md`Increase $fL/D$ past 5.30 and watch the duct choke: the exit stays at Mach 1 while the inlet Mach number falls. Switch the inlet to Mach 2 (supersonic, $fL^*/D = 0.305$) and lengthen the duct past 0.305: a normal shock appears in the duct and moves upstream; beyond 0.588 it leaves the duct altogether. Then switch to Rayleigh flow, start at Mach 0.3 and raise $T_{02}/T_{01}$: the subsonic flow speeds up and chokes when $T_0$ reaches $T_0^*$. Try cooling ($T_{02}/T_{01} < 1$): the flow moves away from Mach 1.`,
    },
    {
      kind: "worked",
      title: "Worked example: air through a long pipe",
      problem: md`Air enters an insulated 5 cm diameter pipe at $M_1 = 0.3$, $p_1 = 200$ kPa and $T_1 = 300$ K. The Darcy friction factor is 0.02. (a) What length chokes the flow? (b) For an 8 m pipe, find the exit Mach number, pressure and the loss of stagnation pressure.`,
      steps: [
        { label: "Choking length", body: md`At $M = 0.3$: $\dfrac{1 - 0.09}{1.4\times0.09} = 7.222$ and $\dfrac{2.4}{2.8}\ln\dfrac{2.4\times0.09}{2 + 0.4\times0.09} = -1.923$, so $fL^*/D = 5.299$ and $L^* = 5.299\times0.05/0.02 = 13.2$ m.` },
        { label: "Exit Mach number", body: md`The 8 m pipe uses $fL/D = 0.02\times8/0.05 = 3.20$, leaving $(fL^*/D)_2 = 5.299 - 3.200 = 2.099$. The subsonic Mach number with that value is $M_2 = 0.412$.` },
        { label: "Pressure", body: md`$(p/p^*)_1 = \tfrac{1}{0.3}\sqrt{2.4/2.036} = 3.619$ and $(p/p^*)_2 = 2.614$, so $p_2 = 200\times2.614/3.619 = 144$ kPa. An isentropic estimate at the same Mach numbers would give 189 kPa: friction costs an extra 45 kPa.` },
        { label: "Stagnation pressure and entropy", body: md`$(p_0/p_0^*) = A/A^*$: 2.035 at $M = 0.3$ and 1.552 at $M = 0.412$, so $p_{02}/p_{01} = 0.763$. With $T_0$ constant, $\Delta s = -R\ln(p_{02}/p_{01}) = 287\times0.271 = 77.8$ J/(kg·K).` },
      ],
      takeaway: "Treat fL*/D as a ruler: subtract the duct's fL/D from the inlet value and read off the exit Mach number. Ratios between two stations come from the ratios to the common sonic state.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fr-fanno-length" },
    { kind: "independent", title: "On your own", templateIds: ["fr-fanno-exit", "fr-rayleigh-max-heat", "fr-fanno-pressure", "fr-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what friction and heat addition each do to subsonic and supersonic flow in a constant-area duct, why neither can take the flow through Mach 1, and what happens when the duct is too long or too much heat is added.",
      keyIdeas: [
        "Fanno: adiabatic, friction; Rayleigh: frictionless, heat transfer; both constant area",
        "Both drive M toward 1 from either side",
        "Entropy is maximum at M = 1 on both lines",
        "fL*/D as a ruler: (fL*/D)₂ = (fL*/D)₁ − fL/D",
        "q* = c_p(T₀* − T₀₁) for thermal choking",
        "Subsonic choking cuts the mass flow; supersonic Fanno choking puts a shock in the duct",
      ],
      modelAnswer: md`In a constant-area duct the mass flux $\rho V$ is fixed. Fanno flow adds wall friction to adiabatic flow, so $T_0$ is constant while the stagnation pressure falls; Rayleigh flow adds heat to frictionless flow, so $p + \rho V^2$ is constant while $T_0$ changes. Either way subsonic flow speeds up toward Mach 1 (friction or heating lower its pressure and density, so the velocity must rise) and supersonic flow slows down toward Mach 1. On the temperature–entropy diagram both lines have their maximum entropy at $M = 1$; since friction and heating raise entropy, they can only move the state toward that point, never through it. The Fanno relation gives the length that brings a flow to Mach 1, $fL^*/D$, and a duct of length $L$ simply subtracts $fL/D$ from it; the Rayleigh relation gives the stagnation temperature $T_0^*$ at choking, so the duct can take at most $q^* = c_p(T_0^* - T_{01})$. If the duct is longer than $L^*$ or more heat is added, a subsonic flow chokes: the inlet Mach number and the mass flow fall so the exit is just sonic. With a supersonic inlet, excess friction puts a normal shock in the duct, which moves upstream as the duct lengthens, while excess heat expels the shock from the duct altogether.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Long gas pipelines and vent lines are sized so that friction does not choke them at the highest flow they must carry; relief valves discharging through long pipes are the classic Fanno case.
- Ramjet and scramjet burners are limited by thermal choking: too much fuel and the inlet unstarts. Feeding the burner at low Mach number, or letting the duct diverge, keeps choking at bay (see [[combustion-thermochemistry]]).
- Shock trains in supersonic test-cell ducts and the pressure recovery of constant-area diffusers follow the supersonic Fanno branch.
- Real ducts combine friction, heat transfer and area change; the generalised one-dimensional flow equations integrate all three, and Fanno and Rayleigh flow are their cleanest special cases.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fr-fanno-exit", "fr-rayleigh-exit", "fr-ramjet-burner", "fr-fanno-pressure"], count: 3, pass: 2 / 3 },
  ],
};
