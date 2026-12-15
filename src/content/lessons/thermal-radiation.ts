import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const SIGMA = 5.67e-8;
const K = 273.15;

export const templates: ProblemTemplate[] = [
  {
    id: "rad-emit",
    conceptId: "thermal-radiation",
    kind: "standard",
    difficulty: 1,
    context: "Stefan–Boltzmann emission",
    generate(rng) {
      const eps = rng.pick([0.1, 0.5, 0.8, 0.95]);
      const A = rng.pick([0.05, 0.2, 1]);
      const TC = rng.pick([100, 250, 500, 800]);
      const T = TC + K;
      const ans = eps * SIGMA * A * T ** 4;
      return {
        prompt: md`A surface of area ${A} m² and emissivity ${eps} is at ${TC} °C. How much power does it radiate (ignore what it absorbs)? Use $\sigma = 5.67\times10^{-8}$ W/(m²·K⁴).`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.003 },
        hints: [md`$P = \varepsilon\sigma AT^4$.`, md`$T$ must be in kelvin: the fourth power makes this critical.`],
        solution: [md`$T = ${fmt(T, 5)}$ K, $T^4 = ${fmt(T ** 4, 4)}$ K⁴.`, md`$P = ${eps}\times5.67\times10^{-8}\times${A}\times${fmt(T ** 4, 4)} = ${fmt(ans, 4)}$ W.`],
        misconceptions: [
          { value: eps * SIGMA * A * TC ** 4, errorType: "unit" as const, message: "Radiation depends on absolute temperature. Convert to kelvin before taking the fourth power." },
          { value: SIGMA * A * T ** 4, errorType: "assumption" as const, message: "That's a perfect blackbody. Multiply by the emissivity." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "rad-net",
    conceptId: "thermal-radiation",
    kind: "standard",
    difficulty: 2,
    context: "net radiative exchange with surroundings",
    generate(rng) {
      const eps = rng.pick([0.6, 0.8, 0.9]);
      const D = rng.pick([0.05, 0.1, 0.2]);
      const L = rng.pick([1, 2, 5]);
      const Ts = rng.pick([150, 200, 300]) + K;
      const Tsur = rng.pick([10, 20, 30]) + K;
      const A = Math.PI * D * L;
      const ans = eps * SIGMA * A * (Ts ** 4 - Tsur ** 4);
      return {
        prompt: md`An uninsulated steam pipe, ${fmt(D * 100, 2)} cm in diameter and ${L} m long, has surface temperature ${fmt(Ts - K, 3)} °C and emissivity ${eps}. It runs through a large room whose walls are at ${fmt(Tsur - K, 3)} °C. What is its net radiative heat loss?`,
        answerLabel: "Q̇_rad =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.003 },
        hints: [md`Small object in large surroundings: $\dot Q = \varepsilon\sigma A(T_s^4 - T_{\text{sur}}^4)$.`, md`Lateral area $A = \pi DL$; kelvin throughout.`],
        solution: [md`$A = \pi\times${D}\times${L} = ${fmt(A, 4)}$ m².`, md`$\dot Q = ${eps}\times5.67\times10^{-8}\times${fmt(A, 4)}\times(${fmt(Ts, 5)}^4 - ${fmt(Tsur, 5)}^4) = ${fmt(ans, 4)}$ W.`],
        misconceptions: [
          { value: eps * SIGMA * A * (Ts - Tsur) ** 4, errorType: "algebraic" as const, message: "It's the difference of fourth powers, T_s⁴ − T_sur⁴, not the fourth power of the difference." },
          { value: eps * SIGMA * A * Ts ** 4, errorType: "assumption" as const, message: "The room radiates back. Subtract what the pipe absorbs from its surroundings." },
        ],
      };
    },
  },
  {
    id: "rad-wien",
    conceptId: "thermal-radiation",
    kind: "standard",
    difficulty: 1,
    context: "Wien's displacement law",
    generate(rng) {
      const v = rng.pick([
        { what: "the filament of an incandescent bulb at 2500 °C", T: 2500 + K },
        { what: "a human body at 37 °C", T: 37 + K },
        { what: "a glowing-red electric hob at 800 °C", T: 800 + K },
        { what: "the Sun's surface at 5500 °C", T: 5500 + K },
      ]);
      const ans = 2898 / v.T;
      return {
        prompt: md`At what wavelength does the thermal emission from ${v.what} peak? Use $\lambda_{\max}T = 2898$ µm·K.`,
        answerLabel: "λ_max (µm) =",
        answer: { type: "numeric", value: ans, relTol: 0.003 },
        hints: [md`$\lambda_{\max} = 2898/T$ with $T$ in kelvin.`],
        solution: [md`$\lambda_{\max} = 2898/${fmt(v.T, 5)} = ${fmt(ans, 4)}$ µm.`, ans > 0.75 ? "That's in the infrared: most of the emission is invisible." : "That's in the visible band (0.38 to 0.75 µm)."],
        misconceptions: [{ value: 2898 / (v.T - K), errorType: "unit" as const, message: "Wien's constant is in µm·K: use kelvin." }],
      };
    },
  },
  {
    id: "rad-radiator",
    conceptId: "thermal-radiation",
    kind: "standard",
    difficulty: 3,
    context: "spacecraft radiator sizing",
    generate(rng) {
      const P = rng.pick([500, 2000, 5000, 20000]);
      const T = rng.pick([280, 300, 330]);
      const eps = rng.pick([0.8, 0.85, 0.9]);
      const ans = P / (eps * SIGMA * T ** 4);
      return {
        prompt: md`A spacecraft must reject ${P} W of waste heat. Its radiator panels run at ${T} K with emissivity ${eps} and face deep space (treat the sink as 0 K, and assume the panels see no sunlight). What radiating area is needed?`,
        answerLabel: "A =",
        answer: { type: "numeric", value: ans, unit: "m^2", relTol: 0.003 },
        hints: [md`In vacuum radiation is the only way out: $P = \varepsilon\sigma AT^4$.`],
        solution: [md`$A = ${P}/(${eps}\times5.67\times10^{-8}\times${T}^4) = ${fmt(ans, 4)}$ m².`, "Each square metre at 300 K rejects only about 400 W, which is why the ISS needs radiators larger than a tennis court."],
        misconceptions: [
          { value: P / (SIGMA * T ** 4), errorType: "assumption" as const, message: "A real panel is not a perfect blackbody: divide by εσT⁴." },
          { value: P / (eps * SIGMA * T ** 2), errorType: "algebraic" as const, message: "Emission goes as the fourth power of temperature." },
        ],
      };
    },
  },
  {
    id: "rad-concept",
    conceptId: "thermal-radiation",
    kind: "conceptual",
    difficulty: 2,
    context: "emission, absorption and the T⁴ law",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A surface's absolute temperature doubles. By what factor does its emitted radiation increase?",
          options: ["16", "2", "4", "8"],
          fb: ["Right. Emission goes as T⁴, and 2⁴ = 16. That's why radiation dominates at high temperature.", "Radiation is far more sensitive than linear.", "That would be a T² law; emission goes as T⁴.", "2³ = 8: one power short."],
        },
        {
          prompt: "Why are spacecraft and emergency blankets often shiny or gold-coated?",
          options: ["Low emissivity: they radiate (and absorb) little thermal infrared", "Gold conducts heat away faster", "Shiny surfaces are cooler to the touch", "It looks good on camera"],
          fb: ["Right. A good reflector has low absorptivity and, by Kirchhoff's law, equally low emissivity, so it neither gains nor loses much by radiation.", "In vacuum there's nothing to conduct into.", "Touch feel is about conduction, not radiation.", "It is functional, not decorative."],
        },
        {
          prompt: "A white roof and a black roof are in sunshine. The white one stays cooler. Why?",
          options: ["White paint absorbs little visible sunlight but emits strongly in the infrared", "White paint has higher thermal conductivity", "White surfaces emit no radiation", "The black roof has more mass"],
          fb: ["Right. Absorptivity at solar wavelengths and emissivity at thermal infrared wavelengths can differ: white paint is a poor solar absorber but a good infrared emitter.", "Conductivity doesn't control solar heating.", "Every surface above 0 K emits.", "Mass affects how fast it warms, not the equilibrium temperature."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Remember the T⁴ law and that good absorbers are good emitters at the same wavelength."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "rad-reentry",
    conceptId: "thermal-radiation",
    kind: "transfer",
    difficulty: 3,
    context: "radiative-equilibrium wall temperature in hypersonic flight",
    alsoExercises: ["shock-waves"],
    generate(rng) {
      const qkW = rng.pick([50, 150, 400, 800]);
      const eps = rng.pick([0.8, 0.85, 0.9]);
      const ans = ((qkW * 1000) / (eps * SIGMA)) ** 0.25;
      return {
        prompt: md`Behind the bow shock of a re-entering vehicle, convective heating to a ceramic tile is ${qkW} kW/m². If the tile is insulated behind (no conduction inward) and in radiative equilibrium, so it re-radiates all incoming heat, what is its surface temperature? Emissivity ${eps}.`,
        answerLabel: "T_w =",
        answer: { type: "numeric", value: ans, unit: "K", relTol: 0.003 },
        hints: [md`In equilibrium $q_{\text{conv}} = \varepsilon\sigma T_w^4$.`, md`$T_w = (q/\varepsilon\sigma)^{1/4}$, with $q$ in W/m².`],
        solution: [md`$T_w = (${qkW * 1000}/(${eps}\times5.67\times10^{-8}))^{1/4} = ${fmt(ans, 4)}$ K, or about ${fmt(ans - K, 3)} °C.`, "High emissivity is a design goal for heat-shield coatings: every bit of ε lowers the wall temperature, and the T⁴ law means large heat fluxes raise it only modestly."],
        misconceptions: [
          { value: ((qkW * 1000) / SIGMA) ** 0.25, errorType: "assumption" as const, message: "Include the emissivity: a non-black surface must run hotter to radiate the same flux." },
          { value: (qkW / (eps * SIGMA)) ** 0.25, errorType: "unit" as const, message: "Convert kW/m² to W/m² first." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "thermal-radiation",
  minutes: 35,
  objective: "Compute emitted and exchanged radiation with the Stefan–Boltzmann law and emissivity, locate the spectral peak with Wien's law, and find radiative-equilibrium temperatures.",
  stages: [
    {
      kind: "motivation",
      title: "Heat that needs no medium",
      body: md`Sunlight crosses 150 million km of vacuum to warm your face. A spacecraft can only dump its waste heat by glowing it into space. A re-entry heat shield survives because its surface, at well over 1000 °C, radiates away most of the heat the shock layer pours onto it. And every surface around you, your skin included, is radiating in the infrared right now.

Thermal radiation is electromagnetic: it needs no medium, and it rises steeply with temperature, as the fourth power. At room temperature it competes with natural convection. At furnace or re-entry temperatures it dominates.`,
    },
    {
      kind: "intuition",
      title: "Everything glows",
      body: md`Any object above absolute zero emits electromagnetic radiation because its charged particles jostle thermally. An ideal emitter, a **blackbody**, emits a characteristic spectrum that depends only on its temperature.

Heat it up and two things happen. It emits much more in total, going as $T^4$. And the peak of its spectrum shifts to shorter wavelengths: a hob at 800 °C glows dull red, a lamp filament at 2500 °C glows yellow-white, while you, at 310 K, glow only in the far infrared at about 10 µm.

Real surfaces emit a fraction $\varepsilon$ (the **emissivity**) of the blackbody amount. A good absorber at a given wavelength is an equally good emitter there.`,
      question: {
        type: "choice",
        prompt: "A tungsten filament at 3000 K and a hob at 1000 K have the same emissivity and area. How much more does the filament radiate?",
        options: ["81 times", "3 times", "9 times", "27 times"],
        explanation: "(3000/1000)⁴ = 81.",
      },
    },
    {
      kind: "formal",
      title: "The radiation laws",
      body: md`**Stefan–Boltzmann law.** A blackbody emits $E_b = \sigma T^4$ per unit area, with $\sigma = 5.67\times10^{-8}$ W/(m²·K⁴). A real (grey) surface emits
$$E = \varepsilon\sigma T^4,\qquad 0 < \varepsilon \le 1.$$

**Kirchhoff's law.** In equilibrium, at each wavelength, absorptivity equals emissivity: $\alpha_\lambda = \varepsilon_\lambda$.

**Planck's law** gives the spectral distribution, and its peak obeys **Wien's displacement law**:
$$\lambda_{\max}T = 2898\ \mu\text{m·K}.$$

**Exchange.** A small grey body (area $A$, emissivity $\varepsilon$) inside large surroundings at $T_{\text{sur}}$:
$$\dot Q = \varepsilon\sigma A\,(T_s^4 - T_{\text{sur}}^4).$$
For small temperature differences this linearises to $h_{\text{rad}}A(T_s - T_{\text{sur}})$ with $h_{\text{rad}} \approx 4\varepsilon\sigma T^3$, about 6 W/(m²·K) at room temperature: comparable to natural convection.

**Radiative equilibrium.** A surface that cannot conduct heat away settles where absorbed flux equals emitted: $q_{\text{in}} = \varepsilon\sigma T^4$.

All temperatures are **kelvin**; the fourth power punishes any slip.`,
    },
    {
      kind: "visualize",
      title: "The blackbody spectrum",
      simId: "blackbody",
      params: { T: 1500, eps: 0.8 },
      intro: md`Spectral emissive power against wavelength. The solid curve is a blackbody at your temperature, the dashed one a grey surface with your emissivity, and the band shows visible light.`,
      prediction: {
        type: "choice",
        prompt: "At 1500 K, roughly what fraction of the emitted energy is in the visible band?",
        options: ["Well under 1 %", "About half", "About 10 %", "Most of it"],
        explanation: "The peak is at 1.9 µm, deep in the infrared. Even a 2800 K lamp filament puts only about 10 % in the visible.",
      },
      explore: md`Raise the temperature to 5800 K, the Sun's surface, and watch the peak slide into the visible band. Note how fast the total emission grows: the area under the curve goes as $T^4$.`,
    },
    {
      kind: "worked",
      title: "Worked example: how warm is a satellite?",
      problem: md`A spherical satellite near Earth absorbs sunlight (1361 W/m²) on its cross-section $\pi R^2$ and radiates from its whole surface $4\pi R^2$. Its coating has solar absorptivity $\alpha_s = 0.3$ and infrared emissivity $\varepsilon = 0.8$. Ignoring Earth and internal power, what is its equilibrium temperature?`,
      steps: [
        { label: "Balance", body: md`$\alpha_s G\pi R^2 = \varepsilon\sigma(4\pi R^2)T^4$, so $T^4 = \dfrac{\alpha_s G}{4\varepsilon\sigma}$.` },
        { label: "Numbers", body: md`$T^4 = \dfrac{0.3\times1361}{4\times0.8\times5.67\times10^{-8}} = 2.25\times10^9$, $T = 218$ K ($-55$ °C).` },
        { label: "Design lever", body: md`The radius cancels: only $\alpha_s/\varepsilon$ matters. A black coating ($\alpha_s = \varepsilon$) gives 278 K; white paint (low $\alpha_s$, high $\varepsilon$) runs colder; bare polished metal (high $\alpha_s/\varepsilon$) runs hot. Thermal engineers tune this ratio to set a spacecraft's temperature.` },
      ],
      takeaway: "Write the energy balance in kelvin, solve for T⁴, and take the fourth root last.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "rad-emit" },
    { kind: "independent", title: "On your own", templateIds: ["rad-net", "rad-wien", "rad-radiator", "rad-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the Stefan–Boltzmann and Wien laws, explain emissivity and Kirchhoff's law, and write the net exchange between a small object and large surroundings.",
      keyIdeas: ["E_b = σT⁴; real surfaces εσT⁴", "λ_max·T = 2898 µm·K", "Absorptivity = emissivity at each wavelength", "Q̇ = εσA(T_s⁴ − T_sur⁴)", "Kelvin; T⁴ dominates at high T"],
      modelAnswer: md`Every surface emits thermal radiation. A blackbody emits $\sigma T^4$ per unit area and a real surface a fraction $\varepsilon$ of that. The spectrum peaks at $\lambda_{\max} = 2898/T$ µm, shifting to shorter wavelengths as it heats. Kirchhoff's law says that at each wavelength a surface absorbs the same fraction it emits, so good absorbers are good emitters. A small grey body in large surroundings loses net $\varepsilon\sigma A(T_s^4 - T_{\text{sur}}^4)$. Temperatures must be absolute, and the fourth power makes radiation dominant at high temperatures and in vacuum.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- In hypersonic flight, the [[shock-waves|shock layer]] heats the vehicle and radiative cooling sets the wall temperature.
- Radiation and convection act in parallel at a surface; add the radiative conductance to $hA$ from [[convective-heat-transfer]].
- Spacecraft thermal design is an energy balance like the [[first-law-thermo|first law]], with radiation as the only exit.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["rad-net", "rad-radiator", "rad-reentry"], count: 3, pass: 2 / 3 },
  ],
};
