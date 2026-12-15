import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "units-speed",
    conceptId: "units-dimensions",
    kind: "standard",
    difficulty: 1,
    context: "converting speeds",
    generate(rng) {
      const dir = rng.pick(["toSI", "fromSI"] as const);
      if (dir === "toSI") {
        const kmh = rng.pick([36, 54, 72, 90, 108, 130, 250, 900]);
        const ms = kmh / 3.6;
        return {
          prompt: md`A vehicle travels at $${kmh}$ km/h. What is that in metres per second? (Enter the number of m/s.)`,
          answerLabel: "m/s:",
          answer: { type: "numeric", value: ms, relTol: 0.005 },
          hints: [md`Multiply by 1 in a useful form: $\dfrac{1000\ \text{m}}{1\ \text{km}}$ and $\dfrac{1\ \text{h}}{3600\ \text{s}}$.`],
          solution: [md`$${kmh}\ \dfrac{\text{km}}{\text{h}}\times\dfrac{1000\ \text{m}}{\text{km}}\times\dfrac{1\ \text{h}}{3600\ \text{s}} = ${fmt(ms, 4)}$ m/s.`, "Shortcut: divide km/h by 3.6."],
          misconceptions: [{ value: kmh * 3.6, errorType: "unit", message: "A metre per second is FASTER than a km/h, so the number of m/s must be smaller: divide by 3.6." }],
        };
      }
      const ms = rng.pick([5, 12, 20, 30, 45, 80]);
      return {
        prompt: md`Convert $${ms}$ m/s to km/h. (Enter the number of km/h.)`,
        answerLabel: "km/h:",
        answer: { type: "numeric", value: ms * 3.6, relTol: 0.005 },
        hints: ["1 m/s = 3600 m per hour = 3.6 km/h."],
        solution: [md`$${ms}\times3.6 = ${fmt(ms * 3.6, 4)}$ km/h.`],
        misconceptions: [{ value: ms / 3.6, errorType: "unit", message: "Converting to the smaller unit (km/h) needs a bigger number: multiply by 3.6." }],
      };
    },
  },
  {
    id: "units-area-pressure",
    conceptId: "units-dimensions",
    kind: "standard",
    difficulty: 2,
    context: "pressure from a force on a small area",
    generate(rng) {
      const F = rng.pick([50, 120, 300, 600, 800]);
      const Acm = rng.pick([2, 4, 5, 10, 25]);
      const p = F / (Acm * 1e-4);
      return {
        prompt: md`A force of $${F}$ N presses on a piston of area $${Acm}$ cm². What pressure does it exert?`,
        answerLabel: "p =",
        answer: { type: "numeric", value: p, unit: "Pa", relTol: 0.01 },
        hints: [md`Pressure is force per area, $p = F/A$, with $A$ in m².`, md`$1\ \text{cm}^2 = (10^{-2}\ \text{m})^2 = 10^{-4}\ \text{m}^2$: square the conversion factor too.`],
        solution: [md`$A = ${Acm}\times10^{-4} = ${fmt(Acm * 1e-4, 3)}$ m².`, md`$p = ${F}/${fmt(Acm * 1e-4, 3)} = ${fmt(p, 3)}$ Pa $= ${fmt(p / 1000, 3)}$ kPa.`],
        misconceptions: [
          { value: F / Acm, errorType: "unit", message: "Convert the area to m² before dividing." },
          { value: F / (Acm * 1e-2), errorType: "unit", message: "1 cm = 10⁻² m, so 1 cm² = 10⁻⁴ m²: the conversion factor must be squared." },
        ],
      };
    },
  },
  {
    id: "units-dimension-check",
    conceptId: "units-dimensions",
    kind: "conceptual",
    difficulty: 2,
    context: "dimensional consistency",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`A student claims the speed of water leaving a hole at depth $h$ is $v = 2gh$. Using dimensions ($g$ in m/s², $h$ in m), the claim:`,
          options: [md`Can't be right: $gh$ has units m²/s², so the right side is a speed squared`, "Is dimensionally fine", md`Is fine if $g$ is in km/s²`, "Can't be checked without numbers"],
          fb: ["Right: the correct result is v = √(2gh).", "m/s² × m = m²/s², which is a speed squared, not a speed.", "Changing the unit of g doesn't change its dimensions.", "Dimensions can be checked with symbols alone: that's what makes the method powerful."],
        },
        {
          prompt: md`Dynamic viscosity $\mu$ is defined by $\tau = \mu\,\dfrac{du}{dy}$, where $\tau$ is a stress (Pa). Its SI unit is:`,
          options: ["Pa·s", "Pa/s", "m²/s", "N/m"],
          fb: ["Right: du/dy has units 1/s, so μ = τ/(du/dy) has Pa·s.", "Dividing by 1/s multiplies by s.", "That's KINEMATIC viscosity ν = μ/ρ.", "That's a surface tension's unit."],
        },
        {
          prompt: md`Which of these could be a correct formula for a pendulum's period $T$ (length $L$, gravity $g$)?`,
          options: [md`$T = 2\pi\sqrt{L/g}$`, md`$T = 2\pi\sqrt{g/L}$`, md`$T = 2\pi L/g$`, md`$T = 2\pi\,L g$`],
          fb: ["Right: L/g has units s², and its square root is a time.", "g/L has units 1/s²: its root is a frequency, not a time.", "L/g has units s², not s.", "Lg has units m²/s²."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "unit", "unit", "conceptual"] },
        hints: ["Write the units of each symbol and simplify both sides."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "units-scaling",
    conceptId: "units-dimensions",
    kind: "transfer",
    difficulty: 3,
    context: "dimensional analysis predicts scaling",
    alsoExercises: ["second-order-odes"],
    generate(rng) {
      const T1 = rng.pick([0.4, 0.5, 0.8, 1.2]);
      const m1 = rng.pick([0.5, 1, 2]);
      const factor = rng.pick([4, 9, 0.25, 2, 16]);
      const m2 = m1 * factor;
      const T2 = T1 * Math.sqrt(factor);
      return {
        prompt: md`A mass on a spring bounces with period $${T1}$ s when the mass is $${m1}$ kg. Dimensional analysis says the period can depend only on the mass $m$ (kg) and the stiffness $k$ (N/m = kg/s²), so it must be $T = C\sqrt{m/k}$ for some number $C$. What is the period with a $${fmt(m2, 3)}$ kg mass on the same spring?`,
        answerLabel: md`T_2 =`,
        answer: { type: "numeric", value: T2, unit: "s", relTol: 0.01 },
        hints: [md`The same spring has the same $k$ and $C$, so $T \propto \sqrt m$.`, md`$T_2 = T_1\sqrt{m_2/m_1}$.`],
        solution: [md`$m_2/m_1 = ${fmt(factor, 3)}$.`, md`$T_2 = ${T1}\times\sqrt{${fmt(factor, 3)}} = ${fmt(T2, 3)}$ s.`, "No physics beyond units was needed. (Solving the ODE gives C = 2π.)"],
        misconceptions: [
          { value: T1 * factor, errorType: "conceptual", message: "The period scales with the SQUARE ROOT of the mass, not the mass itself." },
          { value: T1 / Math.sqrt(factor), errorType: "conceptual", message: "A heavier mass oscillates more slowly: T grows as √m." },
        ],
      };
    },
  },
  {
    id: "units-density",
    conceptId: "units-dimensions",
    kind: "standard",
    difficulty: 2,
    context: "g/cm³ to kg/m³",
    alsoExercises: ["fluid-density-pressure"],
    generate(rng) {
      const g = rng.pick([0.79, 0.92, 1.26, 2.7, 7.85, 13.6]);
      const name = { 0.79: "ethanol", 0.92: "ice", 1.26: "glycerin", 2.7: "aluminium", 7.85: "steel", 13.6: "mercury" }[g] ?? "a material";
      return {
        prompt: md`The density of ${name} is $${g}$ g/cm³. What is it in kg/m³? (Enter the number of kg/m³.)`,
        answerLabel: "kg/m³:",
        answer: { type: "numeric", value: g * 1000, relTol: 0.005 },
        hints: [md`$1\ \text{g} = 10^{-3}$ kg and $1\ \text{cm}^3 = 10^{-6}$ m³.`],
        solution: [md`$${g}\ \dfrac{\text{g}}{\text{cm}^3} = ${g}\times\dfrac{10^{-3}\ \text{kg}}{10^{-6}\ \text{m}^3} = ${fmt(g * 1000, 4)}$ kg/m³.`, "Water: 1 g/cm³ = 1000 kg/m³ is a useful anchor."],
        misconceptions: [
          { value: g / 1000, errorType: "unit", message: "A cubic metre holds a million cm³, so the number gets bigger: multiply by 1000." },
          { value: g * 1e6, errorType: "unit", message: "You converted the volume but not the mass (g → kg)." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "units-dimensions",
  minutes: 18,
  objective: "Convert units reliably and use dimensions to check formulas and predict how quantities scale.",
  stages: [
    {
      kind: "motivation",
      title: "A $125 million unit error",
      body: md`In 1999 the Mars Climate Orbiter burned up in the Martian atmosphere. One team's software reported thruster impulse in pound-force seconds; another team's software read the numbers as newton seconds. Every calculation was "right"; the units weren't.

Units are not decoration on an answer. They carry information, they catch errors, and, remarkably, they can **predict formulas** before you know any physics.`,
    },
    {
      kind: "intuition",
      title: "Units are algebra",
      body: md`Treat units like variables that multiply and cancel. To convert 72 km/h:
$$72\,\frac{\text{km}}{\text{h}}\times\frac{1000\ \text{m}}{1\ \text{km}}\times\frac{1\ \text{h}}{3600\ \text{s}} = 20\ \frac{\text{m}}{\text{s}}.$$
Each fraction equals 1, so the quantity is unchanged; the units cancel like algebra.

**Dimensions** are the kinds of units: length L, mass M, time T (plus temperature Θ). A speed is $\text{L}/\text{T}$ whether measured in m/s or furlongs per fortnight. Two rules follow:

1. You can only add or equate things with the **same dimensions**.
2. Arguments of $\sin$, $e^x$ and $\log$ must be **dimensionless**.

So if a formula says "speed = acceleration × distance", it's wrong without checking a single number.`,
      question: {
        type: "choice",
        prompt: "The dimensions of force (mass × acceleration) are:",
        options: ["M L T⁻²", "M L T⁻¹", "M L² T⁻²", "M T⁻²"],
        explanation: "Acceleration is L/T², so force is M·L/T². (M L² T⁻² is energy: force × distance.)",
      },
    },
    {
      kind: "formal",
      title: "Dimensional homogeneity",
      body: md`Every valid physical equation is **dimensionally homogeneous**: each term has the same dimensions.

| Quantity | SI unit | Dimensions |
|---|---|---|
| velocity | m/s | L T⁻¹ |
| force | N = kg·m/s² | M L T⁻² |
| pressure, stress | Pa = N/m² | M L⁻¹ T⁻² |
| energy | J = N·m | M L² T⁻² |
| density | kg/m³ | M L⁻³ |
| dynamic viscosity | Pa·s | M L⁻¹ T⁻¹ |

**Predicting formulas.** If a quantity $Q$ depends only on $a, b, c$, write $Q = C\,a^\alpha b^\beta c^\gamma$ and choose the exponents so the dimensions match. A pendulum's period $T$ can depend on length $L$, gravity $g$ and mass $m$: matching dimensions forces $T = C\sqrt{L/g}$, and the mass drops out entirely. The constant $C$ ($= 2\pi$) needs real physics.

**Dimensionless groups** like the [[reynolds-number|Reynolds number]] $\rho V D/\mu$ have no units at all; two flows with the same groups behave alike, which is why wind-tunnel models work. This is the Buckingham Π theorem.

**Conversions with powers:** $1\ \text{cm}^2 = 10^{-4}\ \text{m}^2$ and $1\ \text{cm}^3 = 10^{-6}\ \text{m}^3$: raise the conversion factor to the same power.`,
    },
    {
      kind: "visualize",
      title: "Predicting a period from units alone",
      simId: "oscillator",
      params: { m: 1, k: 10, c: 0, x0: 0.6 },
      intro: md`A mass on a spring. The only quantities available are $m$ (kg) and $k$ (N/m = kg/s²). The only way to make a time from them is $\sqrt{m/k}$, so dimensional analysis predicts $T \propto \sqrt{m/k}$.`,
      prediction: {
        type: "choice",
        prompt: "If you make the mass four times larger (same spring), the period will:",
        options: ["Double", "Quadruple", "Stay the same", "Halve"],
        explanation: "T ∝ √m, and √4 = 2. Watch the period readout to confirm.",
      },
      explore: md`Try $m = 1 \to 4$ and watch the period go from 1.99 s to 3.97 s. Then increase $k$ fourfold instead: the period halves. Finally add damping $c$: units say a new dimensionless group $c/\sqrt{km}$ appears; it's the damping ratio $\zeta$ (up to a factor of 2).`,
    },
    {
      kind: "worked",
      title: "Worked example: drag on a sphere, without physics",
      problem: md`The drag force $F$ on a ball depends on its speed $V$, diameter $D$, and the fluid density $\rho$ (ignore viscosity). Find how $F$ must scale.`,
      steps: [
        { label: "Write a power law", body: md`$F = C\,\rho^a V^b D^c$.` },
        { label: "Match dimensions", body: md`M L T⁻² $=$ (M L⁻³)$^a$ (L T⁻¹)$^b$ L$^c$. Mass: $a = 1$. Time: $-b = -2$, so $b = 2$. Length: $1 = -3a + b + c = -3 + 2 + c$, so $c = 2$.` },
        { label: "Result", body: md`$F = C\,\rho V^2 D^2$. Doubling the speed quadruples the drag, a fact engineers write as $F = \tfrac12\rho V^2 A\,C_D$ ([[lift-drag-coefficients]]).` },
      ],
      takeaway: "Three dimensions (M, L, T) fixed three exponents. Only the dimensionless constant needed experiment.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "units-speed" },
    { kind: "independent", title: "On your own", templateIds: ["units-density", "units-dimension-check", "units-area-pressure"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How do you convert units safely, and how can dimensions check or even predict a formula?",
      keyIdeas: [
        "Multiply by conversion factors equal to 1 so units cancel",
        "Square or cube the factor for areas and volumes",
        "Only quantities with the same dimensions can be added or equated",
        "A power law can be fixed by matching M, L, T exponents",
        "Dimensionless groups (like Re) characterize behaviour",
      ],
      modelAnswer: md`Convert by multiplying by fractions equal to one (like 1000 m / 1 km) so units cancel, raising the factor to a power for areas and volumes. Every valid equation is dimensionally homogeneous, so checking that each term has the same dimensions catches errors. If a quantity depends on a few others, writing it as a power law and matching the exponents of mass, length and time determines the formula up to a constant. Dimensionless groups such as the Reynolds number tell you when two situations behave the same.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[reynolds-number|Reynolds number]] is the most important dimensionless group in fluid mechanics: it decides between smooth and turbulent flow.
- [[lift-drag-coefficients]] are dimensionless so a model in a wind tunnel predicts the full-size aircraft.
- The [[ideal-gas|ideal gas law]] law $p = \rho R T$ only balances if $R$ carries units J/(kg·K).
- In [[cfd-workflow|CFD]], equations are usually solved in non-dimensional form, so one simulation covers a whole family of real flows.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["units-area-pressure", "units-density", "units-scaling"], count: 3, pass: 2 / 3 },
  ],
};
