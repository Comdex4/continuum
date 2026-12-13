import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const FLUIDS = [
  { name: "water at 20 °C", rho: 998, mu: 1.0e-3 },
  { name: "air at 20 °C", rho: 1.204, mu: 1.81e-5 },
  { name: "SAE 30 oil at 40 °C", rho: 876, mu: 0.1 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "re-pipe",
    conceptId: "reynolds-number",
    kind: "standard",
    difficulty: 2,
    context: "pipe Reynolds number",
    generate(rng) {
      const f = rng.pick(FLUIDS);
      const Dmm = rng.pick([10, 25, 50, 100]);
      const V = rng.pick(f.name.startsWith("air") ? [2, 5, 10] : [0.1, 0.5, 1, 2]);
      const Re = (f.rho * V * (Dmm / 1000)) / f.mu;
      return {
        prompt: md`${f.name[0].toUpperCase() + f.name.slice(1)} ($\rho = ${f.rho}$ kg/m³, $\mu = ${fmt(f.mu, 3)}$ Pa·s) flows at an average $${V}$ m/s through a pipe of diameter $${Dmm}$ mm. What is the Reynolds number?`,
        answerLabel: "Re =",
        answer: { type: "numeric", value: Re, relTol: 0.01 },
        hints: [
          md`For pipe flow, $\mathrm{Re} = \dfrac{\rho V D}{\mu}$, using the **diameter** as the length scale.`,
          "Put everything in SI units: D in metres. Re is dimensionless.",
        ],
        solution: [md`$\mathrm{Re} = \dfrac{${f.rho}\times${V}\times${Dmm / 1000}}{${fmt(f.mu, 3)}} = ${fmt(Re, 3)}$.`],
        misconceptions: [
          { value: Re / 2, errorType: "assumption", message: "Pipe Reynolds number conventionally uses the diameter, not the radius." },
          { value: Re * 1000, errorType: "unit", message: "Convert the diameter to metres." },
          { value: (V * (Dmm / 1000)) / f.mu, errorType: "algebraic", message: "Include the density: Re = ρVD/μ (or VD/ν with ν = μ/ρ)." },
        ],
      };
    },
  },
  {
    id: "re-regime",
    conceptId: "reynolds-number",
    kind: "standard",
    difficulty: 2,
    context: "predicting the flow regime",
    generate(rng) {
      const cases = [
        { s: "Water (ν = 1.0×10⁻⁶ m²/s) flows at 0.05 m/s through a 20 mm pipe.", re: (0.05 * 0.02) / 1e-6 },
        { s: "Water (ν = 1.0×10⁻⁶ m²/s) flows at 1.5 m/s through a 50 mm pipe.", re: (1.5 * 0.05) / 1e-6 },
        { s: "Oil (ν = 1.1×10⁻⁴ m²/s) flows at 1 m/s through a 30 mm pipe.", re: (1 * 0.03) / 1.1e-4 },
        { s: "Blood (ν ≈ 3.3×10⁻⁶ m²/s) flows at 0.3 m/s through a 25 mm aorta.", re: (0.3 * 0.025) / 3.3e-6 },
        { s: "Water (ν = 1.0×10⁻⁶ m²/s) flows at 0.12 m/s through a 25 mm pipe.", re: (0.12 * 0.025) / 1e-6 },
      ];
      const c = rng.pick(cases);
      const idx = c.re < 2300 ? 0 : c.re < 4000 ? 1 : 2;
      const options = ["Laminar (Re < 2300)", "Transitional (2300–4000)", "Turbulent (Re > 4000)"];
      return {
        prompt: md`${c.s} Using the usual pipe-flow thresholds, what regime do you expect?`,
        answer: {
          type: "choice",
          options,
          correctIndex: idx,
          optionFeedback: options.map((_, i) => (i === idx ? `Right: Re ≈ ${Math.round(c.re).toLocaleString("en")}.` : `Compute Re = VD/ν first: it's about ${Math.round(c.re).toLocaleString("en")}.`)),
          optionErrorTypes: options.map((_, i) => (i === idx ? undefined : "arithmetic")),
        },
        hints: ["$\\mathrm{Re} = VD/\\nu$. Convert mm to m."],
        solution: [md`$\mathrm{Re} \approx ${fmt(c.re, 3)}$, so the flow is ${options[idx].split(" ")[0].toLowerCase()}.`],
      };
    },
  },
  {
    id: "re-critical-speed",
    conceptId: "reynolds-number",
    kind: "standard",
    difficulty: 3,
    context: "speed at transition",
    generate(rng) {
      const f = rng.pick([FLUIDS[0], FLUIDS[2]]);
      const Dmm = rng.pick([10, 20, 40, 80]);
      const V = (2300 * f.mu) / (f.rho * (Dmm / 1000));
      return {
        prompt: md`Above what average speed would you expect flow of ${f.name} ($\rho = ${f.rho}$ kg/m³, $\mu = ${fmt(f.mu, 3)}$ Pa·s) in a $${Dmm}$ mm pipe to stop being reliably laminar? Use $\mathrm{Re}_{crit} = 2300$.`,
        answerLabel: "V =",
        answer: { type: "numeric", value: V, unit: "m/s", relTol: 0.015 },
        hints: [md`Set $\rho V D/\mu = 2300$ and solve for $V$.`],
        solution: [md`$V = \dfrac{2300\,\mu}{\rho D} = \dfrac{2300\times${fmt(f.mu, 3)}}{${f.rho}\times${Dmm / 1000}} = ${fmt(V, 3)}$ m/s.`],
        misconceptions: [{ value: (2300 * f.rho * (Dmm / 1000)) / f.mu, errorType: "algebraic", message: "Rearrange carefully: V = Re·μ/(ρD)." }],
      };
    },
  },
  {
    id: "re-model",
    conceptId: "reynolds-number",
    kind: "transfer",
    difficulty: 4,
    context: "wind tunnel vs water tunnel model",
    alsoExercises: ["units-dimensions"],
    generate(rng) {
      const scale = rng.pick([5, 10, 20]);
      const Vfull = rng.pick([15, 20, 30]);
      const nuAir = 1.5e-5;
      const nuWater = 1.0e-6;
      const water = rng.next() < 0.5;
      const nuModel = water ? nuWater : nuAir;
      const Vm = (Vfull * scale * nuModel) / nuAir;
      return {
        prompt: md`A $1{:}${scale}$ scale model of a vehicle that travels at $${Vfull}$ m/s in air ($\nu = 1.5\times10^{-5}$ m²/s) is tested in a ${water ? "water tunnel" : "wind tunnel"} (${water ? md`water $\nu = 1.0\times10^{-6}$` : md`air, same $\nu$`} m²/s). For dynamic similarity, what test speed matches the full-scale Reynolds number?`,
        answerLabel: md`V_{model} =`,
        answer: { type: "numeric", value: Vm, unit: "m/s", relTol: 0.015 },
        hints: [
          md`Match $\mathrm{Re} = VL/\nu$: $\dfrac{V_m L_m}{\nu_m} = \dfrac{V_f L_f}{\nu_f}$.`,
          md`$L_m = L_f/${scale}$, so $V_m = V_f\cdot ${scale}\cdot \nu_m/\nu_f$.`,
        ],
        solution: [
          md`$V_m = ${Vfull}\times ${scale}\times\dfrac{${water ? "1.0\\times10^{-6}" : "1.5\\times10^{-5}"}}{1.5\times10^{-5}} = ${fmt(Vm, 3)}$ m/s.`,
          water
            ? "Water's low kinematic viscosity makes the matched speed practical: one reason water tunnels are used."
            : "In air, a small model needs an impractically high speed, which may also violate incompressibility (Mach number). Real tests compromise, or use pressurized or cryogenic tunnels.",
        ],
        misconceptions: [
          { value: Vfull / scale, errorType: "conceptual", message: "A smaller model needs a HIGHER speed (or lower ν) to keep VL/ν the same." },
          { value: Vfull * scale, errorType: water ? "assumption" : "unknown", message: "Account for the change of fluid: the kinematic viscosities differ." },
        ].filter((m) => Math.abs(m.value - Vm) / Vm > 0.01),
      };
    },
  },
  {
    id: "re-meaning",
    conceptId: "reynolds-number",
    kind: "conceptual",
    difficulty: 2,
    context: "what Re compares",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A bacterium swims with Re ≈ 10⁻⁴. If it stops beating its flagellum, it will:",
          options: ["Stop almost instantly: viscous forces dominate and inertia is negligible", "Coast for several body lengths", "Accelerate", "Sink to the bottom immediately"],
          fb: [
            "Right: at tiny Re, viscosity overwhelms inertia. A bacterium coasts less than the width of an atom.",
            "Coasting needs inertia, which is negligible at Re ≪ 1.",
            "Nothing pushes it forward once it stops swimming.",
            "Sedimentation is extremely slow at this size.",
          ],
        },
        {
          prompt: "The Reynolds number is best described as the ratio of:",
          options: ["Inertial forces to viscous forces", "Viscous forces to gravitational forces", "Flow speed to the speed of sound", "Pressure forces to inertial forces"],
          fb: [
            "Right: Re = ρVL/μ ~ (ρV²/L)/(μV/L²).",
            "That's not a standard group; gravity appears in the Froude number.",
            "That's the Mach number.",
            "That's related to the Euler number.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Large Re: inertia wins. Small Re: viscosity wins."],
        solution: [v.fb[0]],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "reynolds-number",
  minutes: 9,
  objective: "Compute Re = ρVL/μ, interpret it as inertia vs viscosity, and predict laminar vs turbulent flow.",
  stages: [
    {
      kind: "motivation",
      title: "Smoke that suddenly goes wild",
      body: md`Watch smoke rise from an extinguished candle. For a few centimetres it climbs in a smooth, glassy ribbon. Then, abruptly, it breaks into swirling chaos.

Same smoke, same air. What changed? The ribbon sped up as it rose. Somewhere along the way, a balance tipped between two competing effects, and a single number tells you when.`,
    },
    {
      kind: "intuition",
      title: "Inertia versus viscosity",
      body: md`Every moving fluid parcel feels two competing tendencies:

- **Inertia** wants it to keep going, and any small swirl to keep swirling and grow.
- **[[viscosity|Viscosity]]** smears out differences in velocity, damping disturbances.

When viscosity wins, disturbances die out and the flow stays smooth and orderly: **laminar**. When inertia wins by a wide margin, disturbances grow, tangle and cascade into eddies of every size: **turbulent**.

A sliver of honey sliding off a spoon: viscosity wins. A river: inertia wins overwhelmingly.`,
    },
    {
      kind: "formal",
      title: "The Reynolds number",
      body: md`Compare an inertial force scale with a viscous one:

$$\mathrm{Re} = \frac{\text{inertial}}{\text{viscous}} \sim \frac{\rho V^2/L}{\mu V/L^2} = \frac{\rho V L}{\mu} = \frac{VL}{\nu}$$

$V$ is a characteristic speed, $L$ a characteristic length (pipe **diameter**, chord of a wing, length of a ship), $\nu = \mu/\rho$. The [[units-dimensions|units]] cancel completely: Re is **dimensionless**.

**Pipe flow (rough guide):** laminar below ~2300; transitional ~2300–4000; turbulent above ~4000. Very smooth, disturbance-free pipes can stay laminar much higher; the threshold depends on disturbances.

**Similarity:** two geometrically similar flows with the same Re behave the same, which is why small models in wind tunnels can predict full-size aircraft, *if* Re is matched.`,
      question: {
        type: "choice",
        prompt: "A car (L ≈ 4 m) at 30 m/s in air (ν ≈ 1.5×10⁻⁵ m²/s) has Re of roughly:",
        options: ["8 × 10⁶", "8 × 10³", "2 × 10⁻³", "8 × 10⁹"],
        explanation: "$\\mathrm{Re} = 30\\times4/1.5\\times10^{-5} = 8\\times10^6$. Everyday vehicles operate at very high Re: turbulent wakes are the norm.",
      },
    },
    {
      kind: "visualize",
      title: "Pipe flow regimes",
      simId: "reynolds",
      params: { V: 0.05, D: 20, nu: 1 },
      intro: md`Dye is injected at the centre of a pipe (Reynolds' 1883 experiment). This is an **illustrative** model: the laminar profile is the exact parabolic solution, but the turbulent mixing is a stochastic visual model, not a solution of the Navier–Stokes equations.`,
      prediction: {
        type: "choice",
        prompt: "You double the pipe diameter and halve the flow speed (same fluid). The dye streak will:",
        options: ["Behave the same: Re is unchanged", "Become more turbulent", "Become more laminar", "Disappear"],
        explanation: "Re ∝ VD, and (V/2)(2D) = VD. Same Re, same regime.",
      },
      explore: md`Increase the speed until the dye streak breaks up. Note the Re where it happens. Then switch fluid to oil and find how fast you must go now. Look at the velocity profile panel: laminar flow is a parabola; turbulent flow is blunter, with steeper gradients at the wall, hence more friction.`,
    },
    {
      kind: "worked",
      title: "Worked example: is the water main turbulent?",
      problem: md`A 150 mm water main carries 20 L/s of water at 15 °C ($\nu = 1.14\times10^{-6}$ m²/s). Laminar or turbulent?`,
      steps: [
        { label: "Average speed", body: md`$A = \frac{\pi}{4}(0.15)^2 = 0.0177$ m². $V = Q/A = 0.020/0.0177 = 1.13$ m/s.` },
        { label: "Reynolds number", body: md`$\mathrm{Re} = VD/\nu = 1.13\times0.15/1.14\times10^{-6} = 1.49\times10^5$.` },
        { label: "Verdict", body: md`Far above 4000: fully turbulent. Practically all water supply pipes are turbulent, so friction calculations use turbulent correlations (Moody chart), not the laminar formula.` },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "re-pipe" },
    { kind: "independent", title: "On your own", templateIds: ["re-regime", "re-meaning", "re-critical-speed"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What does the Reynolds number compare, how do you compute it, and what does it predict? Why does it let small models stand in for large objects?",
      keyIdeas: [
        "Ratio of inertial to viscous effects",
        "Re = ρVL/μ = VL/ν, dimensionless",
        "Low Re → laminar; high Re → turbulent (pipe ≈ 2300 / 4000)",
        "Dynamic similarity: same Re → same flow behaviour",
      ],
      modelAnswer: md`The Reynolds number $\mathrm{Re} = \rho VL/\mu = VL/\nu$ compares inertial effects with viscous ones. At low Re viscosity damps disturbances and flow is laminar; at high Re inertia amplifies them and flow becomes turbulent (in pipes, roughly above 2300–4000). Because Re is dimensionless, geometrically similar flows with equal Re behave the same, so a model tested at matched Re predicts the full-size flow.`,
    },
    {
      kind: "application",
      title: "Aerospace: why Re matters for wings",
      body: md`A small drone wing (chord 0.15 m at 10 m/s) operates at Re ≈ $10^5$; an airliner wing (chord 5 m at 250 m/s, thin air) at Re ≈ $5\times10^7$. At low Re the [[boundary-layer]] stays laminar longer and separates more easily, so small drones stall more abruptly and use different airfoil shapes than airliners.

On the way to the [[navier-stokes|Navier–Stokes equations]]: written in dimensionless form, $1/\mathrm{Re}$ appears in front of the viscous term. Re literally sets how much viscosity matters.`,
      question: {
        type: "choice",
        prompt: "An airfoil tested at Re = 10⁵ in a small tunnel will be used on a full-size aircraft at Re = 10⁷. A key risk is:",
        options: [
          "Boundary-layer behaviour (transition, separation) differs, so lift and drag data may not transfer",
          "The lift coefficient will be exactly 100 times larger",
          "Air becomes incompressible at higher Re",
          "There's no risk: the shape is identical",
        ],
        explanation: "Geometric similarity alone isn't enough; without matched Re the viscous behaviour can differ markedly.",
      },
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["re-pipe", "re-critical-speed", "re-model"], count: 3, pass: 2 / 3 },
  ],
};
