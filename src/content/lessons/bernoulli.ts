import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const g = 9.81;

export const templates: ProblemTemplate[] = [
  {
    id: "bern-venturi",
    conceptId: "bernoulli",
    kind: "standard",
    difficulty: 3,
    context: "venturi pressure drop",
    alsoExercises: ["continuity-equation"],
    generate(rng) {
      const d1 = rng.pick([60, 80, 100]);
      const ratio = rng.pick([0.5, 0.6, 0.7]);
      const d2 = Math.round(d1 * ratio);
      const v1 = rng.pick([1, 1.5, 2, 2.5]);
      const p1k = rng.pick([150, 180, 200, 250]);
      const rho = 1000;
      const v2 = v1 * (d1 / d2) ** 2;
      const p2 = p1k * 1000 - 0.5 * rho * (v2 * v2 - v1 * v1);
      return {
        prompt: md`Water flows through a horizontal venturi meter. At the inlet (diameter $${d1}$ mm) the speed is $${v1}$ m/s and the pressure is $${p1k}$ kPa. What is the pressure at the throat (diameter $${d2}$ mm)? Treat the flow as steady, inviscid and incompressible.`,
        answerLabel: "p₂ =",
        answer: { type: "numeric", value: p2, unit: "Pa", relTol: 0.01 },
        hints: [
          md`First find the throat speed with [[continuity-equation|continuity]]: $v_2 = v_1(d_1/d_2)^2$.`,
          md`Horizontal pipe, so heights cancel: $p_1 + \tfrac12\rho v_1^2 = p_2 + \tfrac12\rho v_2^2$.`,
          md`$p_2 = p_1 - \tfrac12\rho(v_2^2 - v_1^2)$. Work in pascals.`,
        ],
        solution: [
          md`Continuity: $v_2 = ${v1}\times(${d1}/${d2})^2 = ${fmt(v2, 4)}$ m/s.`,
          md`Bernoulli: $p_2 = p_1 - \tfrac12\rho(v_2^2 - v_1^2) = ${p1k * 1000} - 500\times(${fmt(v2 * v2, 4)} - ${fmt(v1 * v1, 3)})$.`,
          md`$p_2 = ${fmt(p2, 4)}$ Pa $\approx ${fmt(p2 / 1000, 3)}$ kPa. Faster flow, lower pressure.`,
        ],
        misconceptions: [
          { value: p1k * 1000 + 0.5 * rho * (v2 * v2 - v1 * v1), errorType: "conceptual", message: "Pressure DROPS where the flow speeds up. The fluid accelerates into the throat because pressure behind it is higher." },
          { value: p1k * 1000 - rho * (v2 * v2 - v1 * v1), errorType: "algebraic", message: "Dynamic pressure is ½ρv²: you dropped the ½." },
          { value: p1k * 1000 - 0.5 * rho * (v1 * (d1 / d2)) ** 2 + 0.5 * rho * v1 * v1, errorType: "prerequisite", message: "The throat speed is wrong: area scales with diameter squared, so v₂ = v₁(d₁/d₂)²." },
          { value: p1k - 0.5 * rho * (v2 * v2 - v1 * v1) / 1000, errorType: "unit", message: "Mixing kPa and Pa: ½ρv² comes out in pascals. Convert p₁ to Pa first." },
        ],
      };
    },
  },
  {
    id: "bern-pitot",
    conceptId: "bernoulli",
    kind: "standard",
    difficulty: 2,
    context: "pitot tube airspeed",
    generate(rng) {
      const dp = rng.pick([150, 400, 800, 1200, 2500]);
      const rho = rng.pick([1.225, 1.112, 0.909]);
      const alt = rho === 1.225 ? "sea level" : rho === 1.112 ? "1000 m altitude" : "3000 m altitude";
      const v = Math.sqrt((2 * dp) / rho);
      return {
        prompt: md`An aircraft's pitot-static system measures a difference of $${dp}$ Pa between stagnation and static pressure. The air density at ${alt} is $${rho}$ kg/m³. What is the airspeed? (Low speed, so treat air as incompressible.)`,
        answerLabel: "V =",
        answer: { type: "numeric", value: v, unit: "m/s", relTol: 0.01 },
        hints: [
          "At the pitot tube's tip the air is brought to rest. Bernoulli along the streamline into the tip: $p_0 = p + \\tfrac12\\rho V^2$.",
          md`So $p_0 - p = \tfrac12\rho V^2$, giving $V = \sqrt{2(p_0 - p)/\rho}$.`,
        ],
        solution: [md`$V = \sqrt{2\times${dp}/${rho}} = ${fmt(v, 3)}$ m/s $\approx ${fmt(v * 1.944, 3)}$ knots.`],
        misconceptions: [
          { value: Math.sqrt(dp / rho), errorType: "algebraic", message: "Dynamic pressure is ½ρV², so V = √(2Δp/ρ): you lost the factor of 2." },
          { value: (2 * dp) / rho, errorType: "algebraic", message: "Take the square root: Δp = ½ρV² is quadratic in V." },
          { value: Math.sqrt((2 * dp) / 1000), errorType: "assumption", message: "That uses the density of water. The fluid here is air." },
          { value: Math.sqrt((2 * dp) / 1.225), errorType: "assumption", message: "Use the density at the aircraft's altitude, not sea level. That difference is why indicated and true airspeed differ." },
        ].filter((m) => Math.abs(m.value - v) / v > 0.005),
      };
    },
  },
  {
    id: "bern-torricelli",
    conceptId: "bernoulli",
    kind: "transfer",
    difficulty: 3,
    context: "jet from a tank",
    alsoExercises: ["hydrostatic-pressure"],
    generate(rng) {
      const h = rng.pick([0.5, 0.8, 1.2, 2, 3]);
      const dmm = rng.pick([10, 15, 20]);
      const v = Math.sqrt(2 * g * h);
      const Q = v * Math.PI * (dmm / 2000) ** 2;
      const askQ = rng.next() < 0.5;
      return {
        prompt: md`A large open tank of water has a small, smooth hole of diameter $${dmm}$ mm in its side, $${h}$ m below the water surface. ${askQ ? "What volume flow rate leaves the hole (ignore the jet contracting)?" : "How fast does the water leave the hole?"}`,
        answerLabel: askQ ? "Q =" : "v =",
        answer: askQ ? { type: "numeric", value: Q, unit: "m^3/s", relTol: 0.015 } : { type: "numeric", value: v, unit: "m/s", relTol: 0.01 },
        hints: [
          "Apply Bernoulli between the free surface (point 1) and the jet just outside the hole (point 2).",
          "Both points are at atmospheric pressure. The tank is large, so the surface barely moves: $v_1 \\approx 0$.",
          md`That leaves $\rho g h = \tfrac12\rho v^2$, so $v = \sqrt{2gh}$, the same speed as falling from height $h$.`,
        ],
        solution: [
          md`$p_{atm} + 0 + \rho g h = p_{atm} + \tfrac12\rho v^2 + 0 \Rightarrow v = \sqrt{2gh} = \sqrt{2\times9.81\times${h}} = ${fmt(v, 3)}$ m/s.`,
          ...(askQ ? [md`$Q = vA = ${fmt(v, 3)}\times\pi(${dmm / 2000})^2 = ${fmt(Q, 3)}$ m³/s.`] : []),
          "Real holes deliver less, by a discharge coefficient of about 0.6 for a sharp-edged orifice, because the jet contracts (vena contracta) and viscosity takes a little energy.",
        ],
        misconceptions: askQ
          ? [{ value: v * Math.PI * (dmm / 1000) ** 2, errorType: "algebraic", message: "Use the radius (d/2) for the hole's area." }]
          : [
              { value: Math.sqrt(g * h), errorType: "algebraic", message: "ρgh = ½ρv² gives v = √(2gh). Keep the factor of 2." },
              { value: 2 * g * h, errorType: "algebraic", message: "Take the square root: v² = 2gh." },
            ],
      };
    },
  },
  {
    id: "bern-height",
    conceptId: "bernoulli",
    kind: "standard",
    difficulty: 3,
    context: "rising pipe",
    generate(rng) {
      const dz = rng.pick([3, 5, 8, 12]);
      const p1k = rng.pick([250, 300, 350, 400]);
      const shrink = rng.next() < 0.5;
      const v1 = rng.pick([1, 2, 3]);
      const v2 = shrink ? v1 * 2 : v1;
      const p2 = p1k * 1000 - 1000 * g * dz - 0.5 * 1000 * (v2 * v2 - v1 * v1);
      return {
        prompt: md`Water flows up a pipe that rises $${dz}$ m. At the bottom the pressure is $${p1k}$ kPa and the speed is $${v1}$ m/s. ${shrink ? md`The pipe narrows on the way up so that the speed at the top is $${v2}$ m/s.` : "The pipe diameter is constant."} Neglecting friction, what is the pressure at the top?`,
        answerLabel: "p₂ =",
        answer: { type: "numeric", value: p2, unit: "Pa", relTol: 0.01 },
        hints: [
          md`Full Bernoulli: $p_1 + \tfrac12\rho v_1^2 + \rho g z_1 = p_2 + \tfrac12\rho v_2^2 + \rho g z_2$.`,
          shrink ? "Both the height gain and the speed gain cost pressure." : "Constant diameter means constant speed, so only the height term changes.",
        ],
        solution: [
          md`$p_2 = p_1 - \rho g\Delta z - \tfrac12\rho(v_2^2 - v_1^2) = ${p1k * 1000} - ${fmt(1000 * g * dz, 4)} - ${fmt(500 * (v2 * v2 - v1 * v1), 4)}$.`,
          md`$p_2 = ${fmt(p2, 4)}$ Pa.`,
        ],
        misconceptions: [
          { value: p1k * 1000 + 1000 * g * dz - 0.5 * 1000 * (v2 * v2 - v1 * v1), errorType: "sign", message: "Rising costs pressure: the ρgz term increases, so p must decrease." },
          ...(shrink ? [{ value: p1k * 1000 - 1000 * g * dz, errorType: "conceptual" as const, message: "Don't forget the kinetic term: the speed changes as the pipe narrows." }] : []),
        ],
      };
    },
  },
  {
    id: "bern-assumptions",
    conceptId: "bernoulli",
    kind: "conceptual",
    difficulty: 2,
    context: "validity of Bernoulli",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Oil is pumped through 2 km of narrow pipeline at constant diameter and height, yet the pressure at the end is far lower than at the start. Which Bernoulli assumption fails?",
          options: ["Inviscid flow: friction dissipates mechanical energy along the pipe", "Steady flow", "Incompressible flow", "Flow along a streamline"],
          fb: [
            "Right: viscosity converts mechanical energy to heat. Real pipe design adds a head-loss term (see the energy equation).",
            "The pumping can be perfectly steady and the pressure still falls.",
            "Oil is nearly incompressible.",
            "We're following the flow along the pipe, which is along streamlines.",
          ],
        },
        {
          prompt: "Is it valid to apply Bernoulli between a point just upstream of a running pump and a point just downstream?",
          options: ["No: the pump adds energy to the fluid between the points", "Yes, if the flow is steady", "Yes, if the pipe is horizontal", "No: the fluid is compressible in a pump"],
          fb: [
            "Right: Bernoulli says mechanical energy per volume is constant along a streamline only when nothing adds or removes energy.",
            "Steadiness isn't enough: the pump does work on the fluid.",
            "Height doesn't matter here: the pump adds energy.",
            "Liquids in pumps are effectively incompressible; the issue is the work input.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "assumption", "assumption", "assumption"] },
        hints: ["List Bernoulli's assumptions: steady, inviscid, incompressible, along a streamline, no work or heat added."],
        solution: [v.fb[0]],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "bernoulli",
  minutes: 10,
  objective: "Use p + ½ρv² + ρgz = constant along a streamline, and know when it applies.",
  stages: [
    {
      kind: "motivation",
      title: "The paper that rises when you blow over it",
      body: md`Hold a strip of paper just under your lips, so it droops away from you, and blow *across the top*. The paper rises into the airstream.

You blew *horizontally*, yet the paper moved *up*. Something about fast-moving air must lower the pressure on top. This connection between **speed and pressure** shows up in carburettors, perfume atomisers, pitot tubes and wings. But it's also one of the most misused results in physics, so we'll be careful about when it holds.`,
      question: {
        type: "choice",
        prompt: "Before the details: in the venturi pipe from the last lesson, the fluid speeds up in the throat. What must be true of the pressure there?",
        options: [
          "Lower than upstream: something has to push the fluid to accelerate it",
          "Higher than upstream: the fluid is squeezed",
          "The same: pressure doesn't depend on speed",
          "Zero",
        ],
        explanation: "To accelerate, a fluid parcel needs a net force forward, so the pressure behind it must exceed the pressure ahead. Squeezing intuition is wrong here.",
      },
    },
    {
      kind: "intuition",
      title: "Energy bookkeeping for a fluid parcel",
      body: md`Follow a small parcel of fluid along a [[velocity-field|streamline]]. Three kinds of mechanical energy per unit volume travel with it:

- **Pressure energy** $p$: the work pressure can do.
- **Kinetic energy** $\tfrac12\rho v^2$, called the dynamic pressure.
- **Potential energy** $\rho g z$.

If no friction drains energy and no pump adds it, the parcel can only **trade** between them. Speeding up (more kinetic) must be paid for with pressure or height. It's [[work-energy|conservation of energy]], in a fluid's units.

And from [[continuity-equation|continuity]] you already know *where* fluid speeds up: wherever the flow area shrinks.`,
    },
    {
      kind: "formal",
      title: "Bernoulli's equation",
      body: md`For **steady, inviscid, incompressible** flow, **along a streamline**:

$$p + \tfrac12\rho v^2 + \rho g z = \text{constant}$$

or between two points on the same streamline:

$$p_1 + \tfrac12\rho v_1^2 + \rho g z_1 = p_2 + \tfrac12\rho v_2^2 + \rho g z_2.$$

**Check with $v = 0$:** it reduces to $p_1 + \rho g z_1 = p_2 + \rho g z_2$, the [[hydrostatic-pressure|hydrostatic equation]] ✓.

**Where it comes from.** Newton's second law along a streamline for an inviscid parcel is $\rho\,v\,\frac{dv}{ds} = -\frac{dp}{ds} - \rho g\frac{dz}{ds}$. Integrating along $s$ gives Bernoulli. It's a consequence of the [[euler-equations]].

**It fails when**: viscous losses matter (long pipes, boundary layers, wakes); a pump, fan or turbine adds or removes energy; density changes (high-speed gas flow, [[compressible-flow]]); or the flow is unsteady.`,
      question: {
        type: "choice",
        prompt: "Stagnation pressure is the pressure where flow is brought to rest. In air moving at 40 m/s (ρ = 1.2 kg/m³), how much higher is it than the static pressure?",
        options: ["960 Pa", "48 Pa", "1920 Pa", "24 Pa"],
        explanation: "$\\tfrac12\\rho v^2 = 0.5\\times1.2\\times1600 = 960$ Pa.",
      },
    },
    {
      kind: "visualize",
      title: "Pressure gauges on the venturi",
      simId: "venturi",
      params: { ratio: 0.5, speed: 1.2, showPressure: 1 },
      intro: md`The same pipe as before, now with piezometer tubes: the height of each liquid column shows the local static pressure. The energy bars show how $p$ and $\tfrac12\rho v^2$ trade off.`,
      prediction: {
        type: "choice",
        prompt: "Make the throat narrower. The liquid column above the throat will:",
        options: ["Drop", "Rise", "Stay the same", "Rise, then drop"],
        explanation: "Narrower throat → faster flow (continuity) → lower pressure (Bernoulli).",
      },
      explore: md`Narrow the throat until the throat pressure approaches the vapour pressure: real liquids would start to boil there (**cavitation**), something Bernoulli predicts and the instrument flags. Notice that the total height ($p/\rho g + v^2/2g$) stays level: that's the energy line.`,
    },
    {
      kind: "worked",
      title: "Worked example: how a venturi meter measures flow",
      problem: md`A venturi meter (inlet $d_1 = 100$ mm, throat $d_2 = 50$ mm) carries water. A manometer reads $p_1 - p_2 = 15$ kPa. What is the flow rate?`,
      steps: [
        { label: "Continuity", body: md`$v_2 = v_1(d_1/d_2)^2 = 4v_1$.` },
        { label: "Bernoulli (horizontal)", body: md`$p_1 - p_2 = \tfrac12\rho(v_2^2 - v_1^2) = \tfrac12\rho(16 - 1)v_1^2 = 7.5\rho v_1^2$.` },
        { label: "Solve", body: md`$v_1 = \sqrt{15\,000/(7.5\times1000)} = \sqrt{2} = 1.41$ m/s.` },
        { label: "Flow rate", body: md`$Q = A_1v_1 = \frac{\pi}{4}(0.1)^2(1.41) = 0.0111$ m³/s $= 11.1$ L/s.` },
        { label: "Reality check", body: md`Real meters multiply by a discharge coefficient $C_d \approx 0.98$ for friction, measured by calibration. Bernoulli gives the physics; experiment gives the last 2%.` },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "bern-venturi" },
    { kind: "independent", title: "On your own", templateIds: ["bern-pitot", "bern-assumptions", "bern-height"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State Bernoulli's equation, explain physically why faster flow has lower pressure, and list the conditions it needs.",
      keyIdeas: [
        "p + ½ρv² + ρgz constant along a streamline",
        "Energy conservation per unit volume: pressure, kinetic, potential",
        "A parcel accelerates only if pressure behind exceeds pressure ahead",
        "Steady, inviscid, incompressible, along a streamline, no work added",
      ],
      modelAnswer: md`Along a streamline in steady, inviscid, incompressible flow with no pumps or turbines, $p + \tfrac12\rho v^2 + \rho g z$ is constant: it's conservation of mechanical energy per unit volume. Faster flow has lower pressure because a fluid parcel only speeds up if the pressure behind it is higher than the pressure ahead; the pressure difference is what does the work of accelerating it.`,
    },
    {
      kind: "application",
      title: "Wings, and a famous wrong explanation",
      body: md`Air over the top of a wing does move faster and the pressure there is lower, and Bernoulli correctly relates the two. But the common explanation, "air over the curved top has farther to go, so it must speed up to meet the air below at the trailing edge", is **false**: the air over the top actually arrives *before* the air underneath. There is no "equal transit time" rule.

The real reason the flow speeds up is the wing's shape and angle forcing the flow to curve, which needs a pressure difference. Bernoulli connects speed and pressure; it doesn't explain *why* the speeds differ. That's the subject of [[airfoil-lift]].`,
      question: {
        type: "choice",
        prompt: "Which statement about Bernoulli and lift is correct?",
        options: [
          "Bernoulli correctly relates the faster flow over a wing to its lower pressure, but doesn't by itself explain why the flow is faster",
          "Air over the top must reach the trailing edge at the same time as air underneath",
          "Bernoulli's equation doesn't apply to air at all",
          "Wings lift only because air bounces off their underside",
        ],
        explanation: "Equal transit time is a myth, and deflection alone is incomplete. Bernoulli is valid outside the boundary layer; the cause of the speed difference is the flow's turning.",
      },
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["bern-venturi", "bern-torricelli", "bern-pitot"], count: 3, pass: 2 / 3 },
  ],
};
