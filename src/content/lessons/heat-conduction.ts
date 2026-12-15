import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const MATERIALS = [
  { name: "brick", k: 0.7 },
  { name: "concrete", k: 1.4 },
  { name: "glass", k: 0.96 },
  { name: "oak", k: 0.17 },
  { name: "steel", k: 45 },
];
const INSULATION = [
  { name: "mineral wool", k: 0.038 },
  { name: "polystyrene foam", k: 0.033 },
  { name: "cork", k: 0.045 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "cond-wall",
    conceptId: "heat-conduction",
    kind: "standard",
    difficulty: 1,
    context: "Fourier's law through a plane wall",
    generate(rng) {
      const mat = rng.pick(MATERIALS.slice(0, 4));
      const Lcm = rng.pick([5, 10, 20, 25]);
      const A = rng.pick([2, 6, 12]);
      const dT = rng.pick([10, 15, 25]);
      const L = Lcm / 100;
      const ans = (mat.k * A * dT) / L;
      return {
        prompt: md`A ${Lcm} cm thick ${mat.name} wall ($k = ${mat.k}$ W/(m·K)) of area ${A} m² has its faces held at temperatures ${dT} K apart. What is the steady heat flow through it?`,
        answerLabel: "Q̇ =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.003 },
        hints: [md`Fourier's law for a slab: $\dot Q = kA\,\Delta T/L$.`, md`Put the thickness in metres.`],
        solution: [md`$\dot Q = ${mat.k}\times${A}\times${dT}/${fmt(L, 3)} = ${fmt(ans, 4)}$ W.`],
        misconceptions: [
          { value: (mat.k * A * dT) / Lcm, errorType: "unit" as const, message: "k is per metre, so the thickness must be in metres." },
          { value: mat.k * A * dT * L, errorType: "algebraic" as const, message: "A thicker wall lets less heat through: divide by L." },
        ],
      };
    },
  },
  {
    id: "cond-series",
    conceptId: "heat-conduction",
    kind: "standard",
    difficulty: 2,
    context: "insulated composite wall",
    generate(rng) {
      const wall = rng.pick(MATERIALS.slice(0, 2));
      const ins = rng.pick(INSULATION);
      const L1 = rng.pick([0.1, 0.2]);
      const L2 = rng.pick([0.05, 0.1, 0.15]);
      const dT = rng.pick([20, 30, 40]);
      const R = L1 / wall.k + L2 / ins.k;
      const ans = dT / R;
      return {
        prompt: md`A wall is ${fmt(L1 * 100, 2)} cm of ${wall.name} ($k = ${wall.k}$ W/(m·K)) lined with ${fmt(L2 * 100, 2)} cm of ${ins.name} ($k = ${ins.k}$ W/(m·K)). The outer surfaces are ${dT} K apart. What is the heat flux through it?`,
        answerLabel: "q =",
        answer: { type: "numeric", value: ans, unit: "W/m^2", relTol: 0.003 },
        hints: [md`Per square metre, each layer has resistance $R = L/k$.`, md`Layers in series: resistances add, $q = \Delta T/(R_1 + R_2)$.`],
        solution: [md`$R_1 = ${L1}/${wall.k} = ${fmt(L1 / wall.k, 4)}$, $R_2 = ${L2}/${ins.k} = ${fmt(L2 / ins.k, 4)}$ m²·K/W.`, md`$q = ${dT}/${fmt(R, 4)} = ${fmt(ans, 4)}$ W/m². The insulation carries ${fmt(((L2 / ins.k) / R) * 100, 3)} % of the resistance.`],
        misconceptions: [
          { value: dT * (wall.k / L1 + ins.k / L2), errorType: "conceptual" as const, message: "Adding conductances is for paths side by side (parallel). Layers stacked in series add their resistances." },
          { value: dT / (L1 / wall.k), errorType: "assumption" as const, message: "Don't drop the insulation layer: it dominates the resistance." },
        ],
      };
    },
  },
  {
    id: "cond-interface",
    conceptId: "heat-conduction",
    kind: "standard",
    difficulty: 2,
    context: "temperature at a layer interface",
    generate(rng) {
      const ins = rng.pick(INSULATION);
      const Lw = rng.pick([0.1, 0.2]);
      const Li = rng.pick([0.05, 0.08, 0.1]);
      const Tin = rng.pick([20, 22]);
      const Tout = rng.pick([-10, -5, 0]);
      const kw = 0.7;
      const R1 = Li / ins.k;
      const R2 = Lw / kw;
      const q = (Tin - Tout) / (R1 + R2);
      const ans = Tin - q * R1;
      return {
        prompt: md`A wall has ${fmt(Li * 100, 2)} cm of ${ins.name} ($k = ${ins.k}$) on the inside and ${fmt(Lw * 100, 2)} cm of brick ($k = 0.7$ W/(m·K)) on the outside. The inner surface is at ${Tin} °C and the outer at ${Tout} °C. What is the temperature where the insulation meets the brick?`,
        answerLabel: "T_interface (°C) =",
        answer: { type: "numeric", value: ans, absTol: 0.05 },
        hints: [md`Find the flux from the total resistance, then step through the first layer: $T_{\text{int}} = T_{\text{in}} - qR_1$.`, md`The temperature drop across each layer is proportional to its resistance.`],
        solution: [md`$R_1 = ${fmt(R1, 4)}$, $R_2 = ${fmt(R2, 4)}$ m²·K/W, so $q = ${Tin - Tout}/${fmt(R1 + R2, 4)} = ${fmt(q, 4)}$ W/m².`, md`$T_{\text{int}} = ${Tin} - ${fmt(q, 4)}\times${fmt(R1, 4)} = ${fmt(ans, 3)}$ °C. Almost the whole drop happens across the insulation, so the brick sits near the outdoor temperature.`],
        misconceptions: [
          { value: (Tin + Tout) / 2, errorType: "assumption" as const, message: "The midpoint only applies if both layers had equal resistance. Split the drop in proportion to R." },
          { value: Tin - q * R2, errorType: "conceptual" as const, message: "Stepping in from the inside, you cross the insulation first, so subtract q·R₁ (the insulation's resistance)." },
        ].filter((m) => Math.abs(m.value - ans) > 0.5),
      };
    },
  },
  {
    id: "cond-pipe",
    conceptId: "heat-conduction",
    kind: "standard",
    difficulty: 3,
    context: "radial conduction through pipe insulation",
    generate(rng) {
      const r1 = rng.pick([0.02, 0.03, 0.05]);
      const t = rng.pick([0.02, 0.04, 0.06]);
      const r2 = r1 + t;
      const k = rng.pick([0.035, 0.045, 0.06]);
      const dT = rng.pick([80, 120, 150]);
      const ans = (2 * Math.PI * k * dT) / Math.log(r2 / r1);
      return {
        prompt: md`A steam pipe of outer radius ${fmt(r1 * 100, 2)} cm is lagged with ${fmt(t * 100, 2)} cm of insulation ($k = ${k}$ W/(m·K)). The inner and outer surfaces of the insulation differ by ${dT} K. What is the heat loss per metre of pipe?`,
        answerLabel: "Q̇/L =",
        answer: { type: "numeric", value: ans, unit: "W/m", relTol: 0.003 },
        hints: [md`In a cylinder the area grows with radius, so the gradient isn't uniform.`, md`$\dot Q/L = \dfrac{2\pi k\,\Delta T}{\ln(r_2/r_1)}$.`],
        solution: [md`$r_2 = ${fmt(r2, 3)}$ m, $\ln(r_2/r_1) = ${fmt(Math.log(r2 / r1), 4)}$.`, md`$\dot Q/L = 2\pi\times${k}\times${dT}/${fmt(Math.log(r2 / r1), 4)} = ${fmt(ans, 4)}$ W/m.`],
        misconceptions: [
          { value: (k * 2 * Math.PI * r1 * dT) / t, errorType: "assumption" as const, message: "That treats the lagging as a flat slab with the pipe's surface area. The area grows outward, so use ln(r₂/r₁)." },
          { value: (2 * Math.PI * k * dT) / (r2 / r1), errorType: "algebraic" as const, message: "The denominator is the natural log of the radius ratio, not the ratio itself." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "cond-concept",
    conceptId: "heat-conduction",
    kind: "conceptual",
    difficulty: 2,
    context: "reading temperature profiles",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In steady conduction through a two-layer wall, the temperature profile is steep in layer A and shallow in layer B. What does that tell you?",
          options: ["Layer A has the lower thermal conductivity", "Layer A has the higher conductivity", "More heat flows through A than B", "Layer A is thicker"],
          fb: ["Right. The same flux q passes through both, and q = −k dT/dx, so a steeper gradient means smaller k.", "High k needs only a gentle gradient to carry the flux.", "In steady state with no sources, the flux is the same through every layer.", "Thickness sets the total drop, not the slope."],
        },
        {
          prompt: "Why does a metal bench feel colder than a wooden one at the same temperature?",
          options: ["Metal conducts heat away from your skin much faster", "Metal is actually at a lower temperature", "Wood generates heat", "Metal has higher specific heat"],
          fb: ["Right. Both are at air temperature, but steel's conductivity is hundreds of times wood's, so it pulls heat from your skin rapidly and the contact surface stays cold.", "In equilibrium they're at the same temperature.", "Wood is inert.", "Steel's specific heat per kilogram is lower than wood's; conductivity is what matters for touch."],
        },
        {
          prompt: "Steady 1D conduction in a slab with constant k and no heat generation gives what temperature profile?",
          options: ["A straight line", "An exponential decay", "A parabola", "A sine wave"],
          fb: ["Right. d²T/dx² = 0, so T is linear in x.", "Exponentials appear in fins or transients, not a plain slab.", "Parabolas appear with uniform internal heat generation.", "Sines appear in transient solutions of the diffusion equation."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["The heat flux is the same through every layer in steady state."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cond-shield",
    conceptId: "heat-conduction",
    kind: "transfer",
    difficulty: 3,
    context: "sizing a thermal protection layer",
    generate(rng) {
      const q = rng.pick([20, 50, 100]);
      const k = rng.pick([0.05, 0.1, 0.2]);
      const Tout = rng.pick([900, 1100, 1300]);
      const Tin = rng.pick([150, 200, 250]);
      const ans = ((k * (Tout - Tin)) / (q * 1000)) * 100;
      return {
        prompt: md`During a long, steady heating phase, a ceramic-fibre insulation layer ($k = ${k}$ W/(m·K)) carries ${q} kW/m² by conduction. Its hot face is at ${Tout} °C, and the bond line behind it must stay below ${Tin} °C. Treating the conduction as steady, what minimum thickness is needed, in centimetres?`,
        answerLabel: "L =",
        answer: { type: "numeric", value: ans, unit: "cm", relTol: 0.003 },
        hints: [md`Rearrange $q = k\,\Delta T/L$ for $L$.`, md`Convert kW/m² to W/m².`],
        solution: [md`$L = k\,\Delta T/q = ${k}\times${Tout - Tin}/${q * 1000} = ${fmt(ans / 100, 4)}$ m $= ${fmt(ans, 4)}$ cm.`, "Real heat-shield design is transient: the heating pulse ends before the back face warms up, so tiles can be thinner than this steady-state bound. The diffusion time L²/α decides."],
        misconceptions: [{ value: ((k * (Tout - Tin)) / q) * 100, errorType: "unit" as const, message: "The flux is in kW/m²; convert to W/m² before dividing." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "heat-conduction",
  minutes: 40,
  objective: "Use Fourier's law to compute steady conduction through slabs and cylinders, combine layers as thermal resistances, and read temperature profiles.",
  stages: [
    {
      kind: "motivation",
      title: "How fast does heat move?",
      body: md`Thermodynamics tells you how much heat a process needs. It doesn't tell you how fast the heat gets there, or how thick to make the insulation, or how hot a turbine blade's core runs, or how long a re-entry heat shield must hold out. That's **heat transfer**, and it comes in three modes: conduction through solids and still fluids, convection by moving fluid, and radiation.

Conduction is the simplest and the foundation for the others: every convection problem ends in conduction through a thin layer of fluid at the wall.`,
    },
    {
      kind: "intuition",
      title: "Heat flows down the temperature gradient",
      body: md`In a solid, faster-vibrating molecules jostle their slower neighbours (and in metals, free electrons carry energy too). The net effect is a flow of heat from hot to cold, proportional to how steeply the temperature changes with distance.

Double the temperature difference across a slab and you double the flow. Double the thickness and you halve it. The material's **thermal conductivity** $k$ sets the scale: steel conducts about a thousand times better than foam insulation.

This looks exactly like current through a resistor: temperature difference is the voltage, heat flow is the current, and $L/(kA)$ is the resistance. Layers stacked in series add their resistances.`,
      question: {
        type: "choice",
        prompt: "You double a wall's insulation thickness. What happens to the heat loss through the insulation (ignoring the other layers)?",
        options: ["It halves", "It quarters", "It doubles", "It is unchanged"],
        explanation: "Q̇ = kAΔT/L, so twice the L means half the flow.",
      },
    },
    {
      kind: "formal",
      title: "Fourier's law and thermal resistance",
      body: md`**Fourier's law**: the heat flux vector (W/m²) is
$$\mathbf q = -k\nabla T,$$
pointing down the [[gradient]]. Conservation of energy in a solid then gives the heat (diffusion) equation $\rho c\,\partial T/\partial t = \nabla\cdot(k\nabla T) + \dot q_{\text{gen}}$.

**Steady 1D slab** (no generation): $d^2T/dx^2 = 0$, a linear profile, and
$$\dot Q = \frac{kA\,(T_1 - T_2)}{L} = \frac{\Delta T}{R},\qquad R_{\text{slab}} = \frac{L}{kA}.$$

**Cylindrical shell** (pipe lagging), length $\ell$:
$$\dot Q = \frac{2\pi k\ell\,(T_1 - T_2)}{\ln(r_2/r_1)},\qquad R_{\text{cyl}} = \frac{\ln(r_2/r_1)}{2\pi k\ell}.$$

**Networks.** In series (layers), $R_{\text{tot}} = \sum R_i$ and the temperature drop across each layer is $\dot Q R_i$. In parallel (side-by-side paths), conductances $1/R$ add. A surface exchanging heat with a fluid adds a convective resistance $1/(hA)$; buildings use the **U-value** $U = 1/(R_{\text{tot}}A)$ in W/(m²·K).

| Material | $k$ (W/(m·K)) |
|---|---|
| copper | 400 |
| steel | 15 to 50 |
| concrete | 1.4 |
| glass | 1.0 |
| wood | 0.12 to 0.2 |
| mineral wool | 0.04 |
| still air | 0.026 |`,
    },
    {
      kind: "visualize",
      title: "Temperature through a composite wall",
      simId: "conduction",
      params: { k1: 0.7, L1: 20, k2: 0.04, L2: 10, h: 10 },
      intro: md`Air films on both sides, a structural layer and an insulation layer. The profile is straight inside each layer and the drop across each is proportional to its resistance.`,
      prediction: {
        type: "choice",
        prompt: "With 10 cm of insulation on 20 cm of brick, where does most of the temperature drop happen?",
        options: ["Across the insulation", "Across the brick", "Across the air films", "Evenly across all"],
        explanation: "R_ins = 0.1/0.04 = 2.5 versus R_brick = 0.2/0.7 = 0.29 m²·K/W: the insulation carries over 80 % of the drop (the air films take most of the rest).",
      },
      explore: md`Set the insulation thickness to zero. How much does the flux increase? Then put the insulation back and double the brick: barely any change. Improve the weakest link in a series circuit, and the strongest barely matters.`,
    },
    {
      kind: "worked",
      title: "Worked example: is it worth insulating the loft?",
      problem: md`A 60 m² loft ceiling is 12 mm plasterboard ($k = 0.17$) with air films giving $R_{\text{films}} = 0.2$ m²·K/W. The house is at 20 °C, the loft at 0 °C. Compare the heat loss with and without 200 mm of mineral wool ($k = 0.04$).`,
      steps: [
        { label: "Without insulation", body: md`$R = 0.2 + 0.012/0.17 = 0.271$ m²·K/W, so $q = 20/0.271 = 73.8$ W/m², and $\dot Q = 4.4$ kW.` },
        { label: "With insulation", body: md`Add $0.2/0.04 = 5.0$: $R = 5.27$, $q = 3.8$ W/m², $\dot Q = 228$ W.` },
        { label: "Interpret", body: md`A 95 % cut. Over a 180-day heating season at this temperature difference that saves about $(4.4 - 0.23)\times24\times180 \approx 18\,000$ kWh.` },
      ],
      takeaway: "In a series path the largest resistance controls the heat flow; that's why a thin layer of good insulation matters more than a thick structural wall.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cond-wall" },
    { kind: "independent", title: "On your own", templateIds: ["cond-series", "cond-interface", "cond-pipe", "cond-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State Fourier's law and explain how to find the heat flow and the interface temperatures in a wall made of several layers.",
      keyIdeas: ["q = −k∇T: heat flows down the gradient", "Slab: Q̇ = kAΔT/L, linear profile", "Thermal resistance L/(kA); series resistances add", "Same flux through each layer; drop ∝ R", "Cylinder: ln(r₂/r₁)/(2πkℓ)"],
      modelAnswer: md`Fourier's law says the heat flux is $\mathbf q = -k\nabla T$, proportional to the temperature gradient. In steady 1D conduction with no sources, the profile in each layer is linear and $\dot Q = kA\Delta T/L$, which I write as $\Delta T/R$ with $R = L/(kA)$. For layers in series the same heat flows through each, so the resistances add, $\dot Q = \Delta T_{\text{total}}/\sum R_i$, and the drop across layer $i$ is $\dot QR_i$. Interface temperatures follow by stepping through the layers. For a pipe, the resistance is $\ln(r_2/r_1)/(2\pi k\ell)$ because the area grows with radius.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Unsteady conduction is the [[diffusion-equation]] with diffusivity $\alpha = k/(\rho c)$: the same mathematics as viscous momentum diffusion.
- At a wall, heat leaves the solid through a thin fluid layer, which is the subject of [[convective-heat-transfer]].
- Hot surfaces also lose heat by [[thermal-radiation]], which matters most at high temperature and in vacuum.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cond-series", "cond-pipe", "cond-shield"], count: 3, pass: 2 / 3 },
  ],
};
