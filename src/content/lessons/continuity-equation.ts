import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "cont-diameter",
    conceptId: "continuity-equation",
    kind: "standard",
    difficulty: 2,
    context: "pipe contraction",
    generate(rng) {
      const setting = rng.pick(["water main", "fuel line", "cooling-water pipe", "irrigation pipe"]);
      const d1 = rng.pick([50, 80, 100, 150, 200]);
      const ratio = rng.pick([0.4, 0.5, 0.6, 0.75]);
      const d2 = Math.round(d1 * ratio);
      const v1 = rng.pick([0.8, 1.2, 1.5, 2, 2.5]);
      const v2 = v1 * (d1 / d2) ** 2;
      return {
        prompt: md`Water flows through ${/^[aeiou]/.test(setting) ? "an" : "a"} ${setting} of inner diameter $${d1}$ mm at $${v1}$ m/s. The pipe narrows to $${d2}$ mm. Assuming steady, incompressible flow, what is the speed in the narrow section?`,
        answerLabel: "v₂ =",
        answer: { type: "numeric", value: v2, unit: "m/s", relTol: 0.01 },
        hints: [
          "Volume flow rate is conserved: $A_1 v_1 = A_2 v_2$.",
          md`Areas of circles scale with diameter squared, so $v_2 = v_1 (d_1/d_2)^2$. You don't need to convert mm because only the ratio matters.`,
        ],
        solution: [
          md`$A_1v_1 = A_2v_2 \Rightarrow v_2 = v_1\dfrac{A_1}{A_2} = v_1\left(\dfrac{d_1}{d_2}\right)^2$.`,
          md`$v_2 = ${v1}\times\left(\dfrac{${d1}}{${d2}}\right)^2 = ${fmt(v2, 3)}$ m/s.`,
        ],
        misconceptions: [
          { value: v1 * (d1 / d2), errorType: "algebraic", message: "Flow rate depends on AREA, which goes as diameter squared. Square the diameter ratio." },
          { value: v1 * (d2 / d1) ** 2, errorType: "conceptual", message: "In a narrower section the fluid must move faster, not slower, to carry the same flow rate. Your ratio is inverted." },
          { value: v1, errorType: "conceptual", message: "The speed can't stay the same: the same volume per second must squeeze through a smaller area." },
        ],
      };
    },
  },
  {
    id: "cont-fill",
    conceptId: "continuity-equation",
    kind: "standard",
    difficulty: 2,
    context: "filling time from flow rate",
    alsoExercises: ["units-dimensions"],
    generate(rng) {
      const dmm = rng.pick([12, 16, 19, 25]);
      const v = rng.pick([1.5, 2, 2.5, 3]);
      const VL = rng.pick([10, 20, 50, 200]);
      const what = VL <= 20 ? "bucket" : VL <= 50 ? "watering trough" : "water butt";
      const A = Math.PI * (dmm / 2000) ** 2;
      const Q = A * v;
      const t = (VL / 1000) / Q;
      return {
        prompt: md`A garden hose with inner diameter $${dmm}$ mm delivers water at an average speed of $${v}$ m/s. How long does it take to fill a $${VL}$-litre ${what}?`,
        answerLabel: "t =",
        answer: { type: "numeric", value: t, unit: "s", relTol: 0.015 },
        hints: [
          md`Volume flow rate $Q = A v$, in m³/s.`,
          md`$A = \pi (d/2)^2$ with $d$ in metres; $1\ \text{L} = 10^{-3}\ \text{m}^3$.`,
          md`Time $= V / Q$.`,
        ],
        solution: [
          md`$A = \pi(${dmm / 2000})^2 = ${fmt(A, 3)}\ \text{m}^2$.`,
          md`$Q = Av = ${fmt(Q, 3)}\ \text{m}^3/\text{s} = ${fmt(Q * 1000, 3)}$ L/s.`,
          md`$t = V/Q = ${VL / 1000} / ${fmt(Q, 3)} = ${fmt(t, 3)}$ s.`,
        ],
        misconceptions: [
          { value: VL / Q, errorType: "unit", message: "Convert litres to cubic metres (1 L = 0.001 m³) before dividing by a flow rate in m³/s." },
          { value: (VL / 1000) / (Math.PI * (dmm / 1000) ** 2 * v), errorType: "algebraic", message: "You used the diameter as the radius; A = π(d/2)²." },
        ],
      };
    },
  },
  {
    id: "cont-branch",
    conceptId: "continuity-equation",
    kind: "standard",
    difficulty: 3,
    context: "branching pipes",
    generate(rng) {
      const D = rng.pick([100, 120, 150]);
      const V = rng.pick([1, 1.5, 2]);
      const d1 = rng.pick([50, 60, 70]);
      const d2 = rng.pick([60, 80]);
      const Q = (Math.PI / 4) * (D / 1000) ** 2 * V;
      // Choose branch 1's speed so it carries 30–60% of the flow (keeps v₂ physical).
      const frac = rng.pick([0.3, 0.4, 0.5, 0.6]);
      const v1 = Number(((frac * Q) / ((Math.PI / 4) * (d1 / 1000) ** 2)).toPrecision(2));
      const Q1 = (Math.PI / 4) * (d1 / 1000) ** 2 * v1;
      const v2 = (Q - Q1) / ((Math.PI / 4) * (d2 / 1000) ** 2);
      return {
        prompt: md`A $${D}$ mm pipe carrying water at $${V}$ m/s splits into two branches. Branch 1 ($${d1}$ mm diameter) carries water at $${v1}$ m/s. What is the speed in branch 2 ($${d2}$ mm diameter)?`,
        answerLabel: "v₂ =",
        answer: { type: "numeric", value: v2, unit: "m/s", relTol: 0.015 },
        hints: [
          "What flows in must flow out: $Q = Q_1 + Q_2$.",
          md`Compute each flow rate with $Q = \frac{\pi}{4}d^2 v$, then $v_2 = Q_2 / A_2$.`,
        ],
        solution: [
          md`$Q = \tfrac{\pi}{4}(${D / 1000})^2(${V}) = ${fmt(Q, 3)}$ m³/s.`,
          md`$Q_1 = \tfrac{\pi}{4}(${d1 / 1000})^2(${v1}) = ${fmt(Q1, 3)}$ m³/s, so $Q_2 = ${fmt(Q - Q1, 3)}$ m³/s.`,
          md`$v_2 = Q_2/A_2 = ${fmt(v2, 3)}$ m/s.`,
        ],
        misconceptions: [
          { value: V - v1, errorType: "conceptual", message: "Speeds don't add or subtract across a junction; flow RATES do. Convert each speed to Q = Av first." },
        ],
      };
    },
  },
  {
    id: "cont-artery",
    conceptId: "continuity-equation",
    kind: "transfer",
    difficulty: 3,
    context: "narrowed artery",
    generate(rng) {
      const blocked = rng.pick([30, 40, 50, 60, 75]);
      const v1 = rng.pick([0.2, 0.25, 0.3, 0.4]);
      const v2 = v1 / (1 - blocked / 100);
      return {
        prompt: md`Plaque narrows a section of an artery so that its cross-sectional **area** is reduced by $${blocked}\%$. Upstream, blood flows at an average $${v1}$ m/s. Treating blood as incompressible and the flow as steady, what is the average speed through the narrowed section?`,
        answerLabel: "v =",
        answer: { type: "numeric", value: v2, unit: "m/s", relTol: 0.01 },
        hints: [
          md`If the area is reduced by $${blocked}\%$, the remaining area is $${100 - blocked}\%$ of the original.`,
          "Continuity: $A_1 v_1 = A_2 v_2$.",
        ],
        solution: [
          md`$A_2 = ${(100 - blocked) / 100}\,A_1$.`,
          md`$v_2 = v_1 A_1/A_2 = ${v1} / ${(100 - blocked) / 100} = ${fmt(v2, 3)}$ m/s.`,
          "Faster flow means lower pressure in the narrowing (Bernoulli), which can partially collapse a flexible vessel: one reason stenoses are dangerous.",
        ],
        misconceptions: [
          { value: v1 * (1 + blocked / 100), errorType: "algebraic", message: "A 50% smaller area doubles the speed; it doesn't add 50%. Use v₂ = v₁·A₁/A₂." },
          { value: v1 * (1 - blocked / 100), errorType: "conceptual", message: "Speed increases where the vessel narrows: the same flow must pass through less area." },
        ],
      };
    },
  },
  {
    id: "cont-concept",
    conceptId: "continuity-equation",
    kind: "conceptual",
    difficulty: 2,
    context: "when continuity applies",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Air flows through a jet engine's compressor, where it's squeezed to a much higher density. Is $A_1 v_1 = A_2 v_2$ valid between inlet and outlet?",
          options: [
            "No: mass is conserved, so ρ₁A₁v₁ = ρ₂A₂v₂, and ρ changes here",
            "Yes: volume flow is always conserved",
            "No: continuity only applies to liquids",
            "Yes, as long as the flow is steady",
          ],
          fb: [
            "Right: the fundamental law is conservation of MASS. Volume flow is conserved only when density is constant.",
            "Volume isn't conserved when a gas is compressed; mass is.",
            "Continuity (mass conservation) applies to all fluids; the incompressible form doesn't.",
            "Steady flow is needed, but so is constant density for the volume-flow form.",
          ],
        },
        {
          prompt: "Water from a tap falls in a smooth stream that gets narrower as it falls. Why?",
          options: [
            "Gravity speeds the water up, so the same flow rate needs less area",
            "Surface tension squeezes the stream",
            "Air pressure pushes the stream inward",
            "Water evaporates as it falls",
          ],
          fb: [
            "Right: Q = Av is constant, and v increases as the water falls, so A must shrink.",
            "Surface tension eventually breaks the stream into drops, but the steady narrowing is continuity.",
            "Air pressure acts all around the stream equally.",
            "Evaporation over a fraction of a second is negligible.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "assumption"] },
        hints: ["Start from what's truly conserved: mass."],
        solution: [v.fb[0]],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "continuity-equation",
  minutes: 8,
  objective: "Apply conservation of mass to steady pipe flows: ρ₁A₁v₁ = ρ₂A₂v₂, and A₁v₁ = A₂v₂ when incompressible.",
  stages: [
    {
      kind: "motivation",
      title: "The thumb on the hose",
      body: md`Put your thumb over the end of a garden hose and the water shoots much further. You didn't add any water, and the tap didn't change. So where did the extra speed come from?

The answer is one of the most useful ideas in engineering: **what flows in must flow out**.`,
      question: {
        type: "choice",
        prompt: "Covering half the hose opening, roughly how does the exit speed change (same flow rate from the tap)?",
        options: ["It roughly doubles", "It stays the same", "It halves", "It quadruples"],
        explanation: "Same volume per second through half the area → twice the speed. (In practice the tap pressure limits this, but the idea holds.)",
      },
    },
    {
      kind: "intuition",
      title: "A conveyor belt of fluid",
      body: md`In steady flow through a pipe, nothing piles up anywhere: every second, the same amount of fluid passes every cross-section.

Picture the fluid as a column advancing through the pipe. In time $\Delta t$, a slice of length $v\,\Delta t$ crosses a section of area $A$, so the **volume flow rate** is

$$Q = \frac{A\,v\,\Delta t}{\Delta t} = A v.$$

If $Q$ must be the same at a wide section and a narrow one, the fluid has to **speed up** where the pipe narrows. Rivers run fast in gorges and slow in wide pools for exactly this reason.`,
    },
    {
      kind: "formal",
      title: "Conservation of mass",
      body: md`For steady flow through a stream tube with one inlet and one outlet, the **mass flow rate** $\dot m = \rho A v$ is constant:

$$\rho_1 A_1 v_1 = \rho_2 A_2 v_2$$

For an **incompressible** fluid ($\rho_1 = \rho_2$), this becomes

$$A_1 v_1 = A_2 v_2 = Q.$$

Liquids are effectively incompressible; gases are too when speeds are below about Mach 0.3 (≈ 100 m/s in air).

**Assumptions**: steady flow; $v$ is the *average* speed over the section (real pipe flow is slower near the walls); no leaks. With several inlets/outlets: $\sum Q_{in} = \sum Q_{out}$.

For circular pipes, $A = \frac{\pi}{4}d^2$, so $v_2 = v_1 (d_1/d_2)^2$: halve the diameter, quadruple the speed.

The general, pointwise version is $\partial\rho/\partial t + \nabla\cdot(\rho\mathbf{u}) = 0$, see [[continuity-differential]], which needs [[divergence]].`,
      question: {
        type: "choice",
        prompt: "A pipe's diameter is halved. The flow speed in the narrow part (incompressible, steady) is:",
        options: ["4 times larger", "2 times larger", "Half as large", "Unchanged"],
        explanation: "Area goes as $d^2$: half the diameter gives a quarter of the area, so four times the speed.",
      },
    },
    {
      kind: "visualize",
      title: "Flow through a narrowing pipe",
      simId: "venturi",
      params: { ratio: 0.5, speed: 1.2, showPressure: 0 },
      intro: md`A pipe with an adjustable throat. Tracer particles move with the local average speed. Flow rate readouts are shown at the inlet and the throat.`,
      prediction: {
        type: "choice",
        prompt: "Set the throat area to half the inlet area. Compared with the inlet, particles in the throat will move:",
        options: ["Twice as fast", "At the same speed", "Half as fast", "Four times as fast"],
        explanation: "Half the area, same Q → twice the speed. (Four times would be for half the diameter.)",
      },
      explore: md`Watch the particle spacing: in the throat, particles spread out along the flow because each one is moving faster. Check that $A\,v$ reads the same at both sections whatever you do. Keep the instrument in mind: in the next lesson its pressure gauges switch on.`,
    },
    {
      kind: "worked",
      title: "Worked example: a fire nozzle",
      problem: md`A fire hose of diameter 65 mm carries 0.012 m³/s of water to a nozzle with a 25 mm exit. Find the speed in the hose and at the exit.`,
      steps: [
        { label: "Areas", body: md`$A_h = \frac{\pi}{4}(0.065)^2 = 3.32\times10^{-3}$ m². $A_n = \frac{\pi}{4}(0.025)^2 = 4.91\times10^{-4}$ m².` },
        { label: "Hose speed", body: md`$v_h = Q/A_h = 0.012/3.32\times10^{-3} = 3.6$ m/s.` },
        { label: "Exit speed", body: md`$v_n = Q/A_n = 24.4$ m/s. Check: $v_h(65/25)^2 = 3.6\times6.76 = 24.4$ m/s ✓.` },
        { label: "So what?", body: md`Raising the water's speed sevenfold requires a pressure drop across the nozzle; finding it is the job of [[bernoulli|Bernoulli's equation]].` },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cont-diameter" },
    { kind: "independent", title: "On your own", templateIds: ["cont-fill", "cont-concept", "cont-artery"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the continuity equation for a pipe, explain where it comes from, and say when the simpler form A₁v₁ = A₂v₂ is allowed.",
      keyIdeas: [
        "Conservation of mass: mass flow rate ρAv is constant in steady flow",
        "Q = Av is the volume crossing a section per second",
        "A₁v₁ = A₂v₂ requires constant density (incompressible)",
        "Narrower section → faster flow",
      ],
      modelAnswer: md`In steady flow, mass can't accumulate anywhere, so the mass flow rate $\rho A v$ through every cross-section is the same: $\rho_1A_1v_1 = \rho_2A_2v_2$. Here $Av$ is the volume crossing a section per second. If the density is constant (liquids, or gases well below Mach 0.3), this simplifies to $A_1v_1 = A_2v_2$, so the fluid speeds up wherever the passage narrows.`,
    },
    {
      kind: "application",
      title: "Engineering: sizing pipes and ducts",
      body: md`HVAC engineers pick duct sizes from continuity: to move $0.5$ m³/s of air at a quiet $4$ m/s, the duct needs $A = Q/v = 0.125$ m². Make it smaller and the air speeds up and gets noisy, and pressure losses climb steeply.

In aircraft engines the compressible form matters: density rises through the compressor, so the flow passage must **shrink** to keep the axial speed reasonable, which is why compressors taper toward the combustor.`,
      question: {
        type: "choice",
        prompt: "Air enters a compressor stage and leaves at twice the density. To keep the same axial speed, the outlet area must be:",
        options: ["Half the inlet area", "The same", "Twice the inlet area", "A quarter of the inlet area"],
        explanation: "$\\rho_1A_1v = \\rho_2A_2v$ with $\\rho_2 = 2\\rho_1$ gives $A_2 = A_1/2$.",
      },
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cont-diameter", "cont-branch", "cont-artery"], count: 3, pass: 2 / 3 },
  ],
};
