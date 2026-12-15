import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const SOLIDS = [
  { name: "aluminium", rho: 2700, c: 900, k: 237 },
  { name: "copper", rho: 8930, c: 385, k: 400 },
  { name: "steel", rho: 7850, c: 470, k: 45 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "conv-newton",
    conceptId: "convective-heat-transfer",
    kind: "standard",
    difficulty: 1,
    context: "Newton's law of cooling",
    generate(rng) {
      const h = rng.pick([10, 25, 80, 150]);
      const A = rng.pick([0.2, 0.5, 1.5]);
      const Ts = rng.pick([60, 85, 120]);
      const Tinf = rng.pick([15, 20, 25]);
      const ans = h * A * (Ts - Tinf);
      return {
        prompt: md`A surface of area ${A} m² at ${Ts} °C is cooled by air at ${Tinf} °C with a heat transfer coefficient of ${h} W/(m²·K). What is the convective heat loss?`,
        answerLabel: "Q̇ =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.003 },
        hints: [md`$\dot Q = hA(T_s - T_\infty)$.`],
        solution: [md`$\dot Q = ${h}\times${A}\times(${Ts} - ${Tinf}) = ${fmt(ans, 4)}$ W.`],
        misconceptions: [{ value: h * A * Ts, errorType: "conceptual" as const, message: "Convection is driven by the temperature difference between surface and fluid, not the surface temperature alone." }],
      };
    },
  },
  {
    id: "conv-nusselt",
    conceptId: "convective-heat-transfer",
    kind: "standard",
    difficulty: 2,
    context: "heat transfer coefficient from a Nusselt number",
    generate(rng) {
      const Nu = rng.pick([12, 40, 85, 210]);
      const Dmm = rng.pick([5, 10, 25, 50]);
      const fl = rng.pick([
        { name: "air", k: 0.026 },
        { name: "water", k: 0.6 },
      ]);
      const D = Dmm / 1000;
      const ans = (Nu * fl.k) / D;
      return {
        prompt: md`A correlation gives Nusselt number $\text{Nu} = ${Nu}$ for ${fl.name} ($k = ${fl.k}$ W/(m·K)) flowing over a ${Dmm} mm diameter tube. What is the heat transfer coefficient?`,
        answerLabel: "h =",
        answer: { type: "numeric", value: ans, unit: "W/(m^2*K)", relTol: 0.003 },
        hints: [md`$\text{Nu} = hD/k_{\text{fluid}}$.`, md`Diameter in metres.`],
        solution: [md`$h = \text{Nu}\,k/D = ${Nu}\times${fl.k}/${fmt(D, 3)} = ${fmt(ans, 4)}$ W/(m²·K).`],
        misconceptions: [
          { value: (Nu * fl.k) / Dmm, errorType: "unit" as const, message: "Convert the diameter to metres." },
          { value: (Nu * D) / fl.k, errorType: "algebraic" as const, message: "Nu = hD/k, so h = Nu·k/D." },
        ],
      };
    },
  },
  {
    id: "conv-dittus",
    conceptId: "convective-heat-transfer",
    kind: "standard",
    difficulty: 3,
    context: "turbulent pipe flow correlation",
    generate(rng) {
      const Re = rng.pick([2e4, 5e4, 1e5]);
      const Pr = rng.pick([3, 5, 7]);
      const Dmm = rng.pick([15, 25, 40]);
      const k = 0.62;
      const D = Dmm / 1000;
      const Nu = 0.023 * Re ** 0.8 * Pr ** 0.4;
      const ans = (Nu * k) / D;
      return {
        prompt: md`Water ($k = 0.62$ W/(m·K), $\text{Pr} = ${Pr}$) is heated as it flows through a ${Dmm} mm pipe at $\text{Re} = ${fmt(Re, 2)}$. Using the Dittus–Boelter correlation $\text{Nu} = 0.023\,\text{Re}^{0.8}\text{Pr}^{n}$ (with $n = 0.4$ for heating), find the heat transfer coefficient.`,
        answerLabel: "h =",
        answer: { type: "numeric", value: ans, unit: "W/(m^2*K)", relTol: 0.005 },
        hints: [md`Compute Nu first, then $h = \text{Nu}\,k/D$.`],
        solution: [md`$\text{Nu} = 0.023\times${fmt(Re, 2)}^{0.8}\times${Pr}^{0.4} = ${fmt(Nu, 4)}$.`, md`$h = ${fmt(Nu, 4)}\times0.62/${fmt(D, 3)} = ${fmt(ans, 4)}$ W/(m²·K).`, "Liquid water in turbulent pipe flow gives h in the thousands: that's why water cooling is so effective."],
        misconceptions: [
          { value: (0.023 * Re ** 0.8 * Pr ** 0.3 * k) / D, errorType: "assumption" as const, message: "n = 0.3 is for a fluid being cooled. Here it is heated, so n = 0.4." },
          { value: 0.023 * Re ** 0.8 * Pr ** 0.4, errorType: "conceptual" as const, message: "That's the Nusselt number, which is dimensionless. Convert it: h = Nu·k/D." },
        ],
      };
    },
  },
  {
    id: "conv-lumped",
    conceptId: "convective-heat-transfer",
    kind: "standard",
    difficulty: 3,
    context: "lumped-capacitance cooling time",
    generate(rng) {
      const s = rng.pick(SOLIDS);
      const Dmm = rng.pick([5, 10, 20]);
      const h = rng.pick([20, 50, 100]);
      const Ti = rng.pick([300, 400, 500]);
      const Tinf = 25;
      const T = rng.pick([50, 80, 100]);
      const D = Dmm / 1000;
      const tau = (s.rho * s.c * D) / (6 * h);
      const ans = tau * Math.log((Ti - Tinf) / (T - Tinf));
      return {
        prompt: md`A ${Dmm} mm ${s.name} ball ($\rho = ${s.rho}$ kg/m³, $c = ${s.c}$ J/(kg·K)) leaves a furnace at ${Ti} °C and cools in air at ${Tinf} °C with $h = ${h}$ W/(m²·K). The Biot number is tiny, so treat its temperature as uniform. How long until it reaches ${T} °C?`,
        answerLabel: "t =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.005 },
        hints: [md`$\dfrac{T - T_\infty}{T_i - T_\infty} = e^{-t/\tau}$ with $\tau = \dfrac{\rho cV}{hA}$.`, md`For a sphere $V/A = D/6$.`],
        solution: [md`$\tau = ${s.rho}\times${s.c}\times${fmt(D, 3)}/(6\times${h}) = ${fmt(tau, 4)}$ s.`, md`$t = \tau\ln\dfrac{${Ti} - ${Tinf}}{${T} - ${Tinf}} = ${fmt(tau, 4)}\times${fmt(Math.log((Ti - Tinf) / (T - Tinf)), 4)} = ${fmt(ans, 4)}$ s.`],
        misconceptions: [
          { value: tau * Math.log(Ti / T), errorType: "conceptual" as const, message: "Use temperature differences from the surroundings: the excess T − T∞ is what decays exponentially." },
          { value: ((s.rho * s.c * D) / (2 * h)) * Math.log((Ti - Tinf) / (T - Tinf)), errorType: "algebraic" as const, message: "For a sphere V/A = (πD³/6)/(πD²) = D/6." },
        ],
      };
    },
  },
  {
    id: "conv-concept",
    conceptId: "convective-heat-transfer",
    kind: "conceptual",
    difficulty: 2,
    context: "convection regimes and the Biot number",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A hot steel billet has Biot number Bi = hL/k = 2. Can you treat it as having a uniform temperature while it cools?",
          options: ["No: internal conduction is slower than surface cooling, so large internal gradients form", "Yes: Bi > 1 means it's well mixed", "Yes, as long as h is constant", "Only if it is a sphere"],
          fb: ["Right. Lumped analysis needs Bi ≲ 0.1, where conduction inside is much faster than convection outside.", "It's the opposite: large Bi means the inside lags the surface.", "Constant h doesn't help when the interior can't keep up.", "Shape changes the length scale but not the criterion."],
        },
        {
          prompt: "Why does blowing on hot soup cool it faster?",
          options: ["Forced flow thins the thermal boundary layer, raising h, and also speeds evaporation", "It lowers the air temperature", "Your breath is very cold", "It reduces the soup's specific heat"],
          fb: ["Right. Moving air sweeps away the warm, humid layer above the surface, steepening the temperature gradient at the interface.", "The surrounding air temperature barely changes.", "Breath is near body temperature.", "Material properties don't change."],
        },
        {
          prompt: "Typical heat transfer coefficients: rank natural convection in air, forced air, and forced water.",
          options: ["Natural air (5–25) < forced air (25–250) < forced water (500–10 000) W/(m²·K)", "All are about the same", "Forced air > forced water", "Natural convection is the highest"],
          fb: ["Right. Water's conductivity is about 25 times air's, and forced flow thins the boundary layer.", "They span about four orders of magnitude.", "Water conducts far better than air.", "Natural convection is the gentlest mode."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Convection is conduction through a thin fluid layer that the flow keeps renewing."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "conv-chip",
    conceptId: "convective-heat-transfer",
    kind: "transfer",
    difficulty: 3,
    context: "electronics cooling",
    generate(rng) {
      const P = rng.pick([15, 40, 95, 150]);
      const Acm = rng.pick([150, 300, 600]);
      const Tmax = rng.pick([70, 80, 85]);
      const Tair = rng.pick([25, 35]);
      const A = Acm / 1e4;
      const ans = P / (A * (Tmax - Tair));
      return {
        prompt: md`A processor dissipates ${P} W through a heat sink with ${Acm} cm² of finned surface (assume fin efficiency of 100 %). The fins must stay below ${Tmax} °C in air at ${Tair} °C. What average heat transfer coefficient is required?`,
        answerLabel: "h =",
        answer: { type: "numeric", value: ans, unit: "W/(m^2*K)", relTol: 0.003 },
        hints: [md`Rearrange $\dot Q = hA\Delta T$.`, md`$1\ \text{cm}^2 = 10^{-4}\ \text{m}^2$.`],
        solution: [md`$h = ${P}/(${fmt(A, 3)}\times${Tmax - Tair}) = ${fmt(ans, 4)}$ W/(m²·K).`, ans < 25 ? "Natural convection could just about do it." : ans < 250 ? "Achievable with a fan blowing through the fins." : "Beyond what forced air can deliver: this needs liquid cooling or more fin area."],
        misconceptions: [{ value: P / (Acm * (Tmax - Tair)), errorType: "unit" as const, message: "Convert cm² to m² before dividing." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "convective-heat-transfer",
  minutes: 50,
  objective: "Use Newton's law of cooling and Nusselt-number correlations to find heat transfer rates, and solve lumped-capacitance cooling problems, checking validity with the Biot number.",
  stages: [
    {
      kind: "motivation",
      title: "When the fluid carries the heat",
      body: md`A fan cools a CPU. Wind chills your face. Fuel flowing through channels keeps a rocket nozzle from melting, and cooling air bled from the compressor lets turbine blades survive gas hotter than their melting point. In each case moving fluid carries heat to or from a surface. That's **convection**, and its rate depends on the flow: speed, turbulence, boundary-layer thickness.

Engineers wrap all that complexity in one number, the heat transfer coefficient, and estimate it from correlations built on the [[reynolds-number]] and the [[boundary-layer]].`,
    },
    {
      kind: "intuition",
      title: "Conduction through a thin layer that keeps being renewed",
      body: md`Right at a wall the fluid is stationary (no slip), so heat crosses the first sliver of fluid by conduction. Then the flow sweeps that warmed fluid away and brings in fresh fluid. The net effect is a **thermal boundary layer** whose thickness $\delta_T$ sets the rate: roughly $q \approx k_{\text{fluid}}\,\Delta T/\delta_T$.

Faster or turbulent flow thins the layer, so heat moves faster. That's why we write $q = h\,\Delta T$ and say that $h \approx k/\delta_T$ captures the flow.

The **Nusselt number** $\text{Nu} = hL/k$ compares the actual heat transfer to pure conduction across the length $L$: it's roughly $L/\delta_T$.`,
      question: {
        type: "choice",
        prompt: "Doubling the air speed over a plate thins its boundary layer. What happens to h?",
        options: ["It increases", "It decreases", "It is unchanged", "It becomes zero"],
        explanation: "h ≈ k/δ_T, and a thinner layer means a steeper gradient at the wall. For laminar flow h ∝ √U.",
      },
    },
    {
      kind: "formal",
      title: "Newton's law, correlations and lumped cooling",
      body: md`**Newton's law of cooling** defines $h$:
$$\dot Q = hA\,(T_s - T_\infty),\qquad R_{\text{conv}} = \frac{1}{hA}.$$

**Dimensionless groups:** $\text{Nu} = hL/k_f$, $\text{Re} = \rho UL/\mu$, $\text{Pr} = \nu/\alpha = c_p\mu/k_f$ (momentum versus thermal diffusivity: 0.7 for air, about 7 for water). Correlations take the form $\text{Nu} = C\,\text{Re}^m\text{Pr}^n$:

| Situation | Correlation |
|---|---|
| Laminar flat plate, average | $\overline{\text{Nu}}_L = 0.664\,\text{Re}_L^{1/2}\text{Pr}^{1/3}$ |
| Turbulent pipe (Dittus–Boelter) | $\text{Nu}_D = 0.023\,\text{Re}_D^{0.8}\text{Pr}^{n}$, $n = 0.4$ heating, $0.3$ cooling |
| Laminar pipe, fully developed, uniform wall T | $\text{Nu}_D = 3.66$ |

**Lumped capacitance.** If the **Biot number** $\text{Bi} = hL_c/k_{\text{solid}} < 0.1$ (with $L_c = V/A$), conduction inside the solid is fast compared with convection at its surface and the temperature is nearly uniform. Energy balance $\rho cV\,dT/dt = -hA(T - T_\infty)$ gives
$$\frac{T - T_\infty}{T_i - T_\infty} = e^{-t/\tau},\qquad \tau = \frac{\rho cV}{hA}.$$
This is a [[first-order-odes|first-order ODE]] with time constant $\tau$.`,
    },
    {
      kind: "visualize",
      title: "Cooling a small object",
      simId: "cooling",
      params: { h: 50, D: 10, mat: 0 },
      intro: md`A sphere cooling from 400 °C in 25 °C air. The curve is the lumped solution; the readout warns you when the Biot number says the lumped model is no longer trustworthy.`,
      prediction: {
        type: "choice",
        prompt: "You double the sphere's diameter. What happens to its cooling time constant?",
        options: ["It doubles", "It halves", "It quadruples", "It is unchanged"],
        explanation: "τ = ρcD/(6h): volume grows as D³ but area only as D², so bigger objects cool more slowly.",
      },
      explore: md`Push $h$ to 500 with a 50 mm steel ball. The Biot number climbs past 0.1 and the lumped answer stops being reliable. Switch to copper: its high conductivity rescues the approximation.`,
    },
    {
      kind: "worked",
      title: "Worked example: air over a heated plate",
      problem: md`Air at 20 °C flows at 5 m/s along a 0.4 m plate held at 80 °C. Air properties: $\nu = 1.7\times10^{-5}$ m²/s, $k = 0.028$ W/(m·K), Pr = 0.7. Find the heat loss per metre of plate width.`,
      steps: [
        { label: "Regime", body: md`$\text{Re}_L = 5\times0.4/1.7\times10^{-5} = 1.18\times10^5$, below $5\times10^5$: laminar.` },
        { label: "Nusselt number", body: md`$\overline{\text{Nu}} = 0.664\times(1.18\times10^5)^{1/2}\times0.7^{1/3} = 0.664\times343\times0.888 = 202$.` },
        { label: "h and heat loss", body: md`$h = 202\times0.028/0.4 = 14.2$ W/(m²·K). Per metre width $A = 0.4$ m², so $\dot Q = 14.2\times0.4\times60 = 340$ W.` },
      ],
      takeaway: "Find Re to pick the regime, use the matching correlation for Nu, then convert to h.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "conv-newton" },
    { kind: "independent", title: "On your own", templateIds: ["conv-nusselt", "conv-dittus", "conv-lumped", "conv-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what the heat transfer coefficient represents physically, how Nusselt correlations are used, and when a cooling object can be treated as having a uniform temperature.",
      keyIdeas: ["q = hΔT; h ≈ k_fluid/δ_T", "Nu = hL/k; correlations Nu = f(Re, Pr)", "Faster or turbulent flow → thinner layer → larger h", "Bi = hL_c/k_solid < 0.1 → lumped", "Exponential decay with τ = ρcV/(hA)"],
      modelAnswer: md`At a wall heat crosses a thin thermal boundary layer by conduction, so $q = h\Delta T$ with $h$ roughly $k_{\text{fluid}}/\delta_T$. Thinner layers from faster or turbulent flow give larger $h$. The Nusselt number $hL/k$ is predicted by correlations in Re and Pr chosen for the geometry and regime; from it I get $h$. If the Biot number $hL_c/k_{\text{solid}}$ is below about 0.1, conduction inside is fast enough that the body's temperature stays uniform, and its excess temperature decays as $e^{-t/\tau}$ with $\tau = \rho cV/(hA)$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The Reynolds analogy links heat transfer to skin friction: for $\text{Pr} \approx 1$, $\text{St} = \text{Nu}/(\text{Re}\,\text{Pr}) \approx C_f/2$, so drag data from the [[boundary-layer]] predicts heating.
- In [[turbulence-intro|turbulent flow]] eddies carry heat as well as momentum, which is why turbulent h is so much higher.
- CFD codes solve the [[energy-equation]] alongside the flow, adding a turbulent Prandtl number to the [[rans-modeling|RANS]] closure.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["conv-nusselt", "conv-lumped", "conv-chip"], count: 3, pass: 2 / 3 },
  ],
};
