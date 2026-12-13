import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "dp-piston",
    conceptId: "fluid-density-pressure",
    kind: "standard",
    difficulty: 2,
    context: "force on a piston",
    generate(rng) {
      const F = rng.pick([200, 450, 800, 1200, 2500]);
      const dmm = rng.pick([20, 30, 40, 50, 80]);
      const r = dmm / 2000;
      const A = Math.PI * r * r;
      const p = F / A;
      return {
        prompt: md`A force of $${F}$ N pushes a piston of diameter $${dmm}$ mm into a sealed cylinder of oil. What pressure does the piston apply to the oil (above atmospheric)?`,
        answerLabel: "p =",
        answer: { type: "numeric", value: p, unit: "Pa", relTol: 0.015 },
        hints: [
          "Pressure is force per unit area: $p = F/A$.",
          md`The piston face is a circle: $A = \pi r^2$, with $r$ in metres. $${dmm}$ mm diameter means $r = ${fmt(r, 3)}$ m.`,
        ],
        solution: [
          md`$A = \pi r^2 = \pi (${fmt(r, 3)})^2 = ${fmt(A, 3)}\ \text{m}^2$.`,
          md`$p = F/A = ${F} / ${fmt(A, 3)} = ${fmt(p, 3)}$ Pa $\approx ${fmt(p / 1000, 3)}$ kPa.`,
        ],
        misconceptions: [
          { value: F / (Math.PI * (dmm / 1000) ** 2), errorType: "algebraic", message: "You used the diameter as the radius. A = πr², with r = d/2." },
          { value: F / (Math.PI * (dmm / 2) ** 2), errorType: "unit", message: "Convert millimetres to metres before computing the area (1 mm = 0.001 m, so 1 mm² = 10⁻⁶ m²)." },
          { value: F / (dmm / 1000), errorType: "conceptual", message: "Pressure is force per AREA, not per length. Compute the circular area of the piston." },
        ],
      };
    },
  },
  {
    id: "dp-mass",
    conceptId: "fluid-density-pressure",
    kind: "standard",
    difficulty: 1,
    context: "mass of fluid in a tank",
    generate(rng) {
      const fluid = rng.pick([
        { name: "fresh water", rho: 1000 },
        { name: "seawater", rho: 1025 },
        { name: "engine oil", rho: 880 },
        { name: "glycerin", rho: 1260 },
      ]);
      const L = rng.pick([0.5, 0.8, 1.2, 2]);
      const W = rng.pick([0.4, 0.6, 1]);
      const Hcm = rng.pick([30, 45, 60, 90]);
      const V = L * W * (Hcm / 100);
      const m = fluid.rho * V;
      return {
        prompt: md`A rectangular tank, $${L}$ m long and $${W}$ m wide, holds ${fluid.name} ($\rho = ${fluid.rho}$ kg/m³) to a depth of $${Hcm}$ cm. What is the mass of the liquid?`,
        answerLabel: "m =",
        answer: { type: "numeric", value: m, unit: "kg", relTol: 0.01 },
        hints: ["Density is mass per volume, so $m = \\rho V$.", md`Volume $= L \times W \times H$, with $H = ${Hcm / 100}$ m.`],
        solution: [md`$V = ${L}\times${W}\times${Hcm / 100} = ${fmt(V, 3)}$ m³.`, md`$m = \rho V = ${fluid.rho}\times ${fmt(V, 3)} = ${fmt(m, 3)}$ kg.`],
        misconceptions: [
          { value: fluid.rho * L * W * Hcm, errorType: "unit", message: "The depth must be in metres (cm ÷ 100) for kg/m³ to give kilograms." },
          { value: fluid.rho / V, errorType: "algebraic", message: "ρ = m/V rearranges to m = ρV, not ρ/V." },
        ],
      };
    },
  },
  {
    id: "dp-hydraulic",
    conceptId: "fluid-density-pressure",
    kind: "transfer",
    difficulty: 3,
    context: "hydraulic car lift",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const m = rng.pick([900, 1200, 1500, 1800]);
      const D = rng.pick([0.25, 0.3, 0.35, 0.4]);
      const d = rng.pick([0.02, 0.025, 0.03, 0.04]);
      const W = m * 9.81;
      const F = W * (d / D) ** 2;
      return {
        prompt: md`A hydraulic lift raises a $${m}$ kg car on a piston of diameter $${D}$ m. The operator pushes on a small piston of diameter $${fmt(d * 100, 3)}$ cm, connected by oil. Ignoring the pistons' weight and height difference, what force must the operator apply to hold the car up? ($g = 9.81$ m/s²)`,
        answerLabel: "F =",
        answer: { type: "numeric", value: F, unit: "N", relTol: 0.015 },
        hints: [
          "Pressure in a connected, static fluid is the same everywhere at the same height (Pascal's principle).",
          "So $F_1/A_1 = F_2/A_2$. The big piston must support the car's weight $mg$.",
          md`Areas scale with diameter squared: $F = mg\,(d/D)^2$.`,
        ],
        solution: [
          md`Weight: $W = mg = ${m}\times 9.81 = ${fmt(W, 4)}$ N.`,
          md`Equal pressure: $F/A_{small} = W/A_{big}$, so $F = W (d/D)^2 = ${fmt(W, 4)}\times(${d}/${D})^2 = ${fmt(F, 3)}$ N.`,
          "A small force over a long stroke trades for a large force over a short stroke; energy is conserved.",
        ],
        misconceptions: [
          { value: W * (d / D), errorType: "algebraic", message: "Areas scale with the square of the diameter. Use (d/D)², not d/D." },
          { value: m * (d / D) ** 2, errorType: "conceptual", message: "The car's weight is a force, mg, not its mass." },
          { value: W * (D / d) ** 2, errorType: "conceptual", message: "The small piston needs a SMALLER force; that's the point of the lift. Check the ratio direction." },
        ],
      };
    },
  },
  {
    id: "dp-concept",
    conceptId: "fluid-density-pressure",
    kind: "conceptual",
    difficulty: 1,
    context: "what pressure is",
    generate(rng) {
      const q = rng.pick([
        {
          prompt: "A small cube is held at rest deep in a lake. How does the water pressure act on its six faces?",
          options: [
            "Perpendicular to every face, pushing inward, on all six faces",
            "Only downward, on the top face, from the weight of water above",
            "Only upward, on the bottom face",
            "Parallel to the faces, along the direction of any current",
          ],
          fb: [
            "Right: pressure is a scalar; the force it produces always acts normal to a surface, from every side.",
            "Pressure isn't just the weight pressing down: at a point it acts equally in all directions.",
            "There is an upward push on the bottom face (that's buoyancy), but every face feels pressure.",
            "Pressure forces are normal to surfaces. Forces along a surface are shear forces, from viscosity.",
          ],
        },
        {
          prompt: "Why can we describe water with a smooth density field $\\rho(x, y, z)$ even though it is made of discrete molecules?",
          options: [
            "Any volume we care about contains so many molecules that averages are smooth and well defined",
            "Water molecules are actually continuous blobs",
            "Density is only defined for a whole container, so it's constant",
            "Because water is incompressible",
          ],
          fb: [
            "Right: this is the continuum hypothesis. A cubic micrometre of water holds about 3×10¹⁰ molecules.",
            "Molecules are discrete; the continuum is an averaging approximation.",
            "Density can vary from point to point, e.g. in the atmosphere or a heated tank.",
            "Incompressibility is a separate assumption. Air is compressible yet still treated as a continuum.",
          ],
        },
      ]);
      return {
        prompt: q.prompt,
        answer: {
          type: "choice",
          options: q.options,
          correctIndex: 0,
          optionFeedback: q.fb,
          optionErrorTypes: q.options.map((_, i) => (i === 0 ? undefined : "conceptual")),
        },
        hints: ["Think about a single point in the fluid, rather than the container as a whole."],
        solution: [q.fb[0]],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "fluid-density-pressure",
  minutes: 8,
  objective: "Describe a fluid with density and pressure, and compute pressure from force and area.",
  stages: [
    {
      kind: "motivation",
      title: "Why a knife cuts and a spoon doesn't",
      body: md`Press a knife and a spoon onto a tomato with the same force. The knife slices; the spoon barely dents it.

Same force, different outcome. What matters is how concentrated the force is: **force per unit area**, which is **pressure**. Fluids transmit forces *only* through pressure (when at rest), so this is the first quantity of fluid mechanics.`,
      question: {
        type: "choice",
        prompt: "A 60 kg person stands on snow, first in boots, then on skis with 10× the area. The pressure on the snow:",
        options: ["Drops to one tenth", "Stays the same: same weight", "Increases tenfold", "Drops to one hundredth"],
        explanation: "Same force over ten times the area gives one tenth the pressure, which is why skis don't sink.",
      },
    },
    {
      kind: "intuition",
      title: "A fluid as a continuum",
      body: md`Water is made of molecules, but even a speck of it a micrometre across holds roughly $3\times10^{10}$ of them. Averaged over that many, properties become smooth, so we can treat a fluid as a **continuum** with a value at every point.

- **Density** $\rho$: how much mass is packed into each cubic metre.
- **Pressure** $p$: the push the fluid exerts on any surface, per square metre, caused by countless molecular impacts.

Pressure at a point has **no direction**. Put a tiny surface there at any angle and the fluid pushes on it, perpendicular to it, with the same strength. The *force* has a direction (normal to the surface); pressure itself is a scalar.`,
      question: {
        type: "choice",
        prompt: "Tilting a tiny pressure sensor at a point in a still tank changes its reading:",
        options: ["Not at all: pressure at a point is the same in every direction", "It reads highest facing up", "It reads highest facing down", "It reads zero when vertical"],
        explanation: "In a fluid at rest, pressure at a point is isotropic (Pascal's law). Only the force direction changes, always normal to the sensor face.",
      },
    },
    {
      kind: "formal",
      title: "Definitions and units",
      body: md`$$\rho = \frac{m}{V}\qquad\left[\text{kg/m}^3\right] \qquad\qquad p = \frac{F_\perp}{A}\qquad\left[\text{Pa} = \text{N/m}^2\right]$$

where $F_\perp$ is the force component **normal** to the area $A$.

| Quantity | Typical value |
|---|---|
| Density of water | $1000$ kg/m³ |
| Density of air (sea level, 15 °C) | $1.225$ kg/m³ |
| Atmospheric pressure | $101\,325$ Pa $\approx 101$ kPa |

**Pascal's principle.** A pressure change applied anywhere to an enclosed static fluid is transmitted undiminished throughout it. That's how hydraulic brakes and lifts multiply force: equal pressure, unequal areas.

Mind the [[units-dimensions|units]]: one pascal is tiny (a sheet of paper resting on a table exerts about 1 Pa), and areas convert with the *square* of the length factor: $1\ \text{cm}^2 = 10^{-4}\ \text{m}^2$.`,
      question: {
        type: "choice",
        prompt: "$1\\ \\text{mm}^2$ in square metres is:",
        options: ["$10^{-6}\\ \\text{m}^2$", "$10^{-3}\\ \\text{m}^2$", "$10^{-9}\\ \\text{m}^2$", "$10^{-2}\\ \\text{m}^2$"],
        explanation: "$1\\ \\text{mm} = 10^{-3}$ m, so $1\\ \\text{mm}^2 = (10^{-3})^2 = 10^{-6}\\ \\text{m}^2$.",
      },
    },
    {
      kind: "visualize",
      title: "Pressure from molecular impacts",
      simId: "molecules",
      params: { n: 120, temperature: 1 },
      intro: md`An **illustrative** model of a gas: particles bouncing in a box. The wall gauge counts the momentum they deliver per unit time per unit wall length, a 2D analogue of pressure.`,
      prediction: {
        type: "choice",
        prompt: "If you double the number of particles in the box (same temperature), the measured pressure will roughly:",
        options: ["Double", "Stay the same", "Quadruple", "Halve"],
        explanation: "Twice as many particles means twice as many wall impacts per second at the same speeds: pressure ∝ number density.",
      },
      explore: md`Change the particle count, then the temperature (particle speed). Pressure rises with both. This is the microscopic picture behind the [[ideal-gas|ideal gas law]] $p = \rho R T$. Notice the gauge fluctuates: with few particles the continuum idea breaks down.`,
    },
    {
      kind: "worked",
      title: "Worked example: a syringe",
      problem: md`A nurse pushes a syringe plunger of diameter $1.0$ cm with a force of $15$ N. What pressure does this create in the liquid?`,
      steps: [
        { label: "Area in SI units", body: md`$r = 0.5\ \text{cm} = 0.005$ m. $A = \pi r^2 = \pi(0.005)^2 = 7.85\times10^{-5}\ \text{m}^2$.` },
        { label: "Pressure", body: md`$p = F/A = 15 / 7.85\times10^{-5} = 1.91\times10^5$ Pa $\approx 191$ kPa above atmospheric, nearly twice atmospheric pressure.` },
        { label: "Sanity check", body: md`A modest finger force over a small area makes a large pressure, which is why syringes can inject through fine needles.` },
      ],
      takeaway: "Convert to metres before squaring; use the radius, not the diameter.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "dp-piston" },
    { kind: "independent", title: "On your own", templateIds: ["dp-mass", "dp-concept", "dp-hydraulic"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What do density and pressure mean for a fluid, and why does it make sense to define them at a point? What direction does pressure act in?",
      keyIdeas: [
        "Density = mass per volume; pressure = normal force per area",
        "Continuum hypothesis: averages over huge numbers of molecules",
        "Pressure at a point is the same in all directions (scalar)",
        "The resulting force acts normal to any surface",
      ],
      modelAnswer: md`Density is mass per unit volume (kg/m³); pressure is the normal force per unit area a fluid exerts (Pa = N/m²). Because even tiny volumes contain enormous numbers of molecules, we can average and treat the fluid as a continuum with a value at every point. Pressure at a point is a scalar, equal in all directions; the force it produces on any surface acts perpendicular to that surface.`,
    },
    {
      kind: "application",
      title: "Engineering: why brakes are hydraulic",
      body: md`In a car's brake system, your foot pushes a small master cylinder piston; brake fluid carries that pressure to larger pistons at each wheel. By Pascal's principle the pressure is the same, so the force is multiplied by the area ratio, by a factor of 10 or more.

This works because brake fluid is nearly **incompressible**. Air in the lines compresses instead of transmitting pressure, which is why "spongy" brakes are dangerous.

Next: in a fluid under gravity, pressure isn't uniform: it grows with depth. → [[hydrostatic-pressure]]`,
    },
    {
      kind: "mastery",
      title: "Check: are you ready to move on?",
      templateIds: ["dp-piston", "dp-hydraulic", "dp-mass"],
      count: 3,
      pass: 2 / 3,
    },
  ],
};
