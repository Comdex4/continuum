import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const NU_AIR = 1.5e-5;
const NU_WATER = 1.0e-6;

export const templates: ProblemTemplate[] = [
  {
    id: "da-pi-count",
    conceptId: "dimensional-analysis",
    kind: "standard",
    difficulty: 1,
    context: "counting Π groups",
    generate(rng) {
      const v = rng.pick([
        { what: "the drag force $F$ on a smooth sphere", vars: "$F$, speed $V$, diameter $D$, fluid density $\\rho$ and viscosity $\\mu$", n: 5, k: 3, groups: "$C_D = F/(\\rho V^2D^2)$ and $Re = \\rho VD/\\mu$" },
        { what: "the pressure drop $\\Delta p$ along a rough pipe", vars: "$\\Delta p$, mean speed $V$, diameter $D$, length $L$, roughness height $\\varepsilon$, density $\\rho$ and viscosity $\\mu$", n: 7, k: 3, groups: "$\\Delta p/(\\rho V^2)$, $Re$, $L/D$ and $\\varepsilon/D$" },
        { what: "the period $T$ of a pendulum", vars: "$T$, length $L$, gravity $g$ and bob mass $m$", n: 4, k: 3, groups: "$T\\sqrt{g/L}$ alone: no other group contains mass, so $m$ cannot appear" },
        { what: "the thrust $T$ of a propeller", vars: "$T$, diameter $D$, rotation rate $n$, forward speed $V$, air density $\\rho$ and viscosity $\\mu$", n: 6, k: 3, groups: "$C_T = T/(\\rho n^2D^4)$, the advance ratio $J = V/(nD)$ and a Reynolds number" },
        { what: "the excess pressure $\\Delta p$ inside a soap bubble", vars: "$\\Delta p$, radius $R$ and surface tension $\\sigma$", n: 3, k: 2, groups: "$\\Delta p R/\\sigma$. Here the dimensions M, L, T only combine as two independent ones (pressure and surface tension both carry $M T^{-2}$), so $k = 2$" },
      ]);
      const ans = v.n - v.k;
      return {
        prompt: md`Suppose ${v.what} depends only on ${v.vars}. How many independent dimensionless groups describe the problem?`,
        answerLabel: "number of Π groups =",
        answer: { type: "numeric", value: ans, absTol: 0 },
        hints: [md`Buckingham Π: groups $=$ (number of variables) $-$ (number of independent dimensions).`, md`Count every variable, including the one you want to predict, then count the independent dimensions among M, L, T.`],
        solution: [md`There are ${v.n} variables and ${v.k} independent dimensions, so $${v.n} - ${v.k} = ${ans}$ group${ans === 1 ? "" : "s"}: ${v.groups}.`],
        misconceptions: [
          { value: v.n, errorType: "conceptual" as const, message: "Subtract the number of independent dimensions from the number of variables." },
          { value: ans - 1, errorType: "conceptual" as const, message: "The quantity you are predicting counts as one of the variables too." },
        ].filter((m) => m.value !== ans && m.value >= 0),
      };
    },
  },
  {
    id: "da-exponent",
    conceptId: "dimensional-analysis",
    kind: "standard",
    difficulty: 2,
    context: "finding exponents by matching dimensions",
    generate(rng) {
      const v = rng.pick([
        { setup: "A pendulum's period is assumed to be $T = C\\,L^a g^b$ with $C$ a pure number.", ask: "b", ans: -0.5, work: "Seconds: $[T] = \\mathrm{s} = \\mathrm{m}^a(\\mathrm{m\\,s^{-2}})^b$. Time: $1 = -2b$, so $b = -\\tfrac12$; length: $0 = a + b$, so $a = \\tfrac12$. $T = C\\sqrt{L/g}$." },
        { setup: "The speed of deep-water waves is assumed to be $c = C\\,g^a\\lambda^b$, where $\\lambda$ is the wavelength.", ask: "a", ans: 0.5, work: "$\\mathrm{m\\,s^{-1}} = (\\mathrm{m\\,s^{-2}})^a\\mathrm{m}^b$. Time: $-1 = -2a$, so $a = \\tfrac12$; length: $1 = a + b$, so $b = \\tfrac12$. $c = C\\sqrt{g\\lambda}$ (in fact $C = 1/\\sqrt{2\\pi}$)." },
        { setup: "G. I. Taylor assumed the radius of a blast wave depends only on the energy released, the air density and time: $R = C\\,E^a\\rho^b t^c$.", ask: "c", ans: 0.4, work: "$\\mathrm{m} = (\\mathrm{kg\\,m^2s^{-2}})^a(\\mathrm{kg\\,m^{-3}})^b\\mathrm{s}^c$. Mass: $0 = a + b$. Length: $1 = 2a - 3b = 5a$, so $a = \\tfrac15$, $b = -\\tfrac15$. Time: $0 = -2a + c$, so $c = \\tfrac25$. $R = C(Et^2/\\rho)^{1/5}$." },
        { setup: "The speed of water leaving a small hole a depth $h$ below the surface is assumed to be $V = C\\,g^a h^b$.", ask: "b", ans: 0.5, work: "$\\mathrm{m\\,s^{-1}} = (\\mathrm{m\\,s^{-2}})^a\\mathrm{m}^b$. Time: $a = \\tfrac12$; length: $1 = a + b$, so $b = \\tfrac12$. $V = C\\sqrt{gh}$ (Torricelli: $C = \\sqrt2$)." },
        { setup: "The frequency of a vibrating string is assumed to be $f = C\\,L^a T^b \\mu^c$, with length $L$, tension $T$ (N) and mass per length $\\mu$ (kg/m).", ask: "b", ans: 0.5, work: "$\\mathrm{s}^{-1} = \\mathrm{m}^a(\\mathrm{kg\\,m\\,s^{-2}})^b(\\mathrm{kg\\,m^{-1}})^c$. Time: $-1 = -2b$, so $b = \\tfrac12$. Mass: $0 = b + c$, so $c = -\\tfrac12$. Length: $0 = a + b - c$, so $a = -1$. $f = (C/L)\\sqrt{T/\\mu}$." },
      ]);
      return {
        prompt: md`${v.setup} Using dimensions alone, find the exponent $${v.ask}$.`,
        answerLabel: `${v.ask} =`,
        answer: { type: "numeric", value: v.ans, absTol: 0.005 },
        hints: [md`Write each quantity's units in base units (kg, m, s).`, md`Match the powers of each base unit on both sides: one equation per dimension.`],
        solution: [md`${v.work}`],
        misconceptions: [{ value: -v.ans, errorType: "sign" as const, message: "Check the sign: a quantity in the denominator of a unit (like s⁻² in g) flips the sign of its contribution." }],
      };
    },
  },
  {
    id: "da-reynolds-match",
    conceptId: "dimensional-analysis",
    kind: "standard",
    difficulty: 2,
    context: "model speed for Reynolds similarity",
    generate(rng) {
      const S = rng.pick([4, 5, 8, 10]);
      const Vp = rng.pick([2, 3, 5, 8]);
      const water = rng.pick([true, false]);
      const ans = water ? Vp * S * (NU_WATER / NU_AIR) : Vp * S;
      return {
        prompt: md`A small drone moving at ${Vp} m/s in air is to be studied with a 1 : ${S} scale model${water ? " in a water tunnel" : " in a wind tunnel"}. What test speed gives the same Reynolds number? Use $\nu_{\text{air}} = 1.5\times10^{-5}$ m²/s${water ? " and $\\nu_{\\text{water}} = 1.0\\times10^{-6}$ m²/s" : ""}.`,
        answerLabel: "V_model =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: [md`Set $V_mL_m/\nu_m = V_pL_p/\nu_p$.`, md`$V_m = V_p\,\dfrac{L_p}{L_m}\,\dfrac{\nu_m}{\nu_p}$.`],
        solution: water
          ? [md`$V_m = ${Vp}\times${S}\times\dfrac{1.0\times10^{-6}}{1.5\times10^{-5}} = ${fmt(ans, 4)}$ m/s.`, "Water's viscosity-to-density ratio is 15 times smaller than air's, which is why water tunnels and towing tanks reach high Reynolds numbers at modest speeds."]
          : [md`Same fluid, so $V_m = ${Vp}\times${S} = ${fmt(ans, 4)}$ m/s.`, ans > 100 ? "That is fast enough for compressibility to matter: a reason to test small models in water or pressurised tunnels." : "A smaller model must go faster by the scale factor."],
        misconceptions: [
          { value: Vp / S, errorType: "conceptual" as const, message: "A smaller model needs a higher speed to keep VL/ν the same, not a lower one." },
          { value: Vp, errorType: "assumption" as const, message: "Testing at the full-size speed gives a Reynolds number S times too small." },
          ...(water ? [{ value: Vp * S, errorType: "assumption" as const, message: "The model fluid is water, so the viscosity ratio ν_water/ν_air enters too." }] : []),
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "da-froude",
    conceptId: "dimensional-analysis",
    kind: "standard",
    difficulty: 2,
    context: "Froude scaling of a ship model",
    generate(rng) {
      const Lp = rng.pick([80, 120, 150, 200]);
      const Lm = rng.pick([2, 4, 5]);
      const Vp = rng.pick([8, 10, 12]);
      const ans = Vp * Math.sqrt(Lm / Lp);
      return {
        prompt: md`A ${Lp} m ship cruises at ${Vp} m/s. Its wave pattern is studied with a ${Lm} m model in a towing tank. At what speed must the model be towed so that the Froude numbers $Fr = V/\sqrt{gL}$ match?`,
        answerLabel: "V_model =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: [md`Equal $V/\sqrt{gL}$ with the same $g$ means $V \propto \sqrt L$.`],
        solution: [md`$V_m = V_p\sqrt{L_m/L_p} = ${Vp}\sqrt{${Lm}/${Lp}} = ${fmt(ans, 4)}$ m/s.`, "At this speed the model's Reynolds number is far too low, so its viscous drag is computed separately and corrected: the standard towing-tank procedure."],
        misconceptions: [
          { value: (Vp * Lm) / Lp, errorType: "conceptual" as const, message: "Froude similarity scales speed with the square root of length, not length itself." },
          { value: (Vp * Lp) / Lm, errorType: "conceptual" as const, message: "That is Reynolds matching (and inverted for Froude). Fr = V/√(gL) needs V ∝ √L." },
        ],
      };
    },
  },
  {
    id: "da-force-scale",
    conceptId: "dimensional-analysis",
    kind: "standard",
    difficulty: 3,
    context: "scaling a measured force to full size",
    generate(rng) {
      const S = rng.pick([5, 8, 10]);
      const Vp = rng.pick([3, 4, 6]);
      const Fm = rng.pick([12, 20, 35, 50]);
      const Vm = Vp * S * (NU_WATER / NU_AIR);
      const rhoA = 1.2;
      const rhoW = 998;
      const ans = Fm * (rhoA / rhoW) * (Vp / Vm) ** 2 * S ** 2;
      return {
        prompt: md`A slow survey vehicle flies at ${Vp} m/s in air. A 1 : ${S} scale model is tested in a water tunnel at ${fmt(Vm, 3)} m/s, the speed that matches the Reynolds number. The model's drag is ${Fm} N. Predict the full-size drag in air. Use $\rho_{\text{air}} = 1.2$ kg/m³ and $\rho_{\text{water}} = 998$ kg/m³.`,
        answerLabel: "F_full =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.01 },
        hints: [md`With Re matched, the drag coefficient $F/(\rho V^2L^2)$ is the same for model and full size.`, md`$F_p = F_m\dfrac{\rho_p}{\rho_m}\left(\dfrac{V_p}{V_m}\right)^2\left(\dfrac{L_p}{L_m}\right)^2$.`],
        solution: [
          md`$\dfrac{\rho_p}{\rho_m} = ${fmt(rhoA / rhoW, 3)}$, $\left(\dfrac{V_p}{V_m}\right)^2 = ${fmt((Vp / Vm) ** 2, 3)}$, $\left(\dfrac{L_p}{L_m}\right)^2 = ${S * S}$.`,
          md`$F_p = ${Fm}\times${fmt(rhoA / rhoW, 3)}\times${fmt((Vp / Vm) ** 2, 3)}\times${S * S} = ${fmt(ans, 3)}$ N.`,
        ],
        misconceptions: [
          { value: Fm * S ** 2, errorType: "assumption" as const, message: "Densities and speeds differ between the tests, so they must be scaled too, not just the area." },
          { value: Fm * (rhoA / rhoW) * (Vp / Vm) ** 2 * S, errorType: "algebraic" as const, message: "Force scales with area: the length ratio is squared." },
        ],
      };
    },
  },
  {
    id: "da-concept",
    conceptId: "dimensional-analysis",
    kind: "conceptual",
    difficulty: 2,
    context: "similarity",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why can't a towing-tank ship model in water match both the full-size Froude number and Reynolds number?",
          options: ["Matching Fr needs V ∝ √L, matching Re in the same fluid needs V ∝ 1/L; both can't hold unless the model fluid had a far lower viscosity", "Water is incompressible", "The Froude number does not depend on speed", "Models are always tested at full-size speed"],
          fb: ["Right. So towing tanks match Froude (waves) and correct the viscous drag separately.", "Compressibility isn't the issue at ship speeds.", "Fr = V/√(gL) depends on speed.", "Then neither number would match."],
        },
        {
          prompt: "What does the Buckingham Π theorem guarantee?",
          options: ["A relation between n variables built from k dimensions can be rewritten as a relation between n − k dimensionless groups", "The exact form of the relationship", "That every constant in the relation equals 1", "That viscosity can always be neglected"],
          fb: ["Right. It reduces the number of things to vary, but the function itself must come from theory or experiment.", "It tells you which groups to use, not the function connecting them.", "Constants like 2π and ½ still appear.", "It says nothing about which effects are small."],
        },
        {
          prompt: "Full similarity between a model and the full-size object requires:",
          options: ["Geometric similarity and equal values of every relevant dimensionless group", "Only the same shape", "Only the same speed", "Only the same fluid"],
          fb: ["Right: same shape, scaled, and the same Re, Fr, Mach… whichever matter for the flow.", "Shape alone isn't enough: Re or Fr must match too.", "Same speed at a different size changes Re.", "Same fluid doesn't guarantee the groups match."],
        },
        {
          prompt: "Data for flow past cylinders of many sizes, speeds and fluids collapse onto a single curve when plotted as:",
          options: ["Drag coefficient against Reynolds number", "Drag force against speed", "Drag force against diameter", "Speed against viscosity"],
          fb: ["Right. That collapse is dimensional analysis in action.", "Each size and fluid would give its own curve.", "Each speed and fluid would give its own curve.", "That leaves out the force you want to predict."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Physical laws can't depend on the units you choose, so they must be relations between dimensionless groups."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "da-blast",
    conceptId: "dimensional-analysis",
    kind: "transfer",
    difficulty: 3,
    context: "estimating a blast's energy from photographs",
    alsoExercises: ["units-dimensions", "exponents-logarithms"],
    generate(rng) {
      const R = rng.pick([80, 100, 120, 140]);
      const tms = rng.pick([10, 16, 25]);
      const rho = 1.2;
      const E = (rho * R ** 5) / (tms / 1000) ** 2;
      const ans = E / 1e12;
      return {
        prompt: md`In 1950 G. I. Taylor estimated the energy of the first atomic test from a published photo sequence, using only dimensional analysis: the blast radius depends on energy $E$, air density $\rho$ and time $t$, giving $R \approx (Et^2/\rho)^{1/5}$ with a constant close to 1. A fireball has radius ${R} m at $t = ${tms}$ ms in air of density 1.2 kg/m³. Estimate $E$ in terajoules.`,
        answerLabel: "E ≈",
        answer: { type: "numeric", value: ans, unit: "TJ", relTol: 0.01 },
        hints: [md`Invert: $E = \rho R^5/t^2$.`, md`Convert ms to s before squaring.`],
        solution: [md`$E = 1.2\times${R}^5/(${fmt(tms / 1000, 3)})^2 = ${fmt(E, 3)}$ J $= ${fmt(ans, 3)}$ TJ.`, md`That is about ${fmt(ans / 4.184, 3)} kilotonnes of TNT. Taylor's estimate (about 17 kt) was so close to the classified value that it caused a stir.`],
        misconceptions: [
          { value: (rho * R ** 5) / tms ** 2 / 1e12, errorType: "unit" as const, message: "Time must be in seconds: 1 ms = 10⁻³ s." },
          { value: ((rho * R ** 5) / (tms / 1000) ** 2) ** 0.2 / 1e12, errorType: "algebraic" as const, message: "Invert the fifth root properly: E = ρR⁵/t²." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "dimensional-analysis",
  minutes: 45,
  objective: "Use the Buckingham Π theorem to find the dimensionless groups of a problem, recognise Re, Fr, Ma and friends, and design a model test that predicts full-scale behaviour.",
  stages: [
    {
      kind: "motivation",
      title: "Predicting a full-size result from a small test",
      body: md`Aircraft, ships, bridges, heart valves and rockets are all tested as scale models first. That only works if the model's results carry over to full size. Dimensional analysis tells you which combinations of variables actually govern a problem, how many experiments you really need, and how to run a small test so that it behaves like the full-size object. It also lets you guess the shape of a law before doing any calculus. G. I. Taylor famously estimated the yield of an atomic bomb from a magazine photo this way.`,
    },
    {
      kind: "intuition",
      title: "Nature doesn't care about your units",
      body: md`Any true physical relation must hold whether you measure in metres or feet. That means it can only connect quantities in combinations whose units cancel: dimensionless groups.

The drag $F$ on a sphere could depend on speed $V$, diameter $D$, density $\rho$ and viscosity $\mu$: five variables. Mapping $F$ against all four inputs might take $10^4$ experiments. But only two dimensionless groups can be formed, $C_D = F/(\tfrac12\rho V^2A)$ and $Re = \rho VD/\mu$, so the whole problem reduces to a single curve, $C_D = f(Re)$. A dozen experiments is enough.`,
      question: {
        type: "choice",
        prompt: "Two spheres, one 10 times larger than the other, move through the same fluid. The large one moves at 1/10 the speed of the small one. Their drag coefficients are:",
        options: ["Equal, because their Reynolds numbers are equal", "Different by a factor of 10", "Different by a factor of 100", "Impossible to compare"],
        explanation: "VD is the same for both, so Re matches, and C_D depends only on Re.",
      },
    },
    {
      kind: "formal",
      title: "The Buckingham Π theorem",
      body: md`**Dimensions.** Every quantity's units can be written in base dimensions: mass M, length L, time T (and temperature Θ, current I if needed). Force is $MLT^{-2}$, viscosity $ML^{-1}T^{-1}$.

**Theorem.** If a relation involves $n$ variables built from $k$ independent dimensions, it can be rewritten as a relation between $n - k$ dimensionless groups $\Pi_1, \dots, \Pi_{n-k}$.

**Method (repeating variables).**
1. List all $n$ variables, including the one you want to predict.
2. Count the independent dimensions $k$ (usually 3).
3. Choose $k$ *repeating* variables that together contain all the dimensions but don't form a group on their own (typically $\rho$, $V$, $L$).
4. Combine each remaining variable with powers of the repeating ones and solve for the exponents that make it dimensionless. This is a small [[linear-systems|linear system]], one equation per dimension.

**Groups you will meet.**

| Group | Definition | Ratio of |
|---|---|---|
| Reynolds $Re$ | $\rho VL/\mu$ | inertia / viscous forces |
| Froude $Fr$ | $V/\sqrt{gL}$ | inertia / gravity (waves) |
| Mach $Ma$ | $V/a$ | flow speed / sound speed |
| Strouhal $St$ | $fL/V$ | unsteadiness / flow time |
| Weber $We$ | $\rho V^2L/\sigma$ | inertia / surface tension |
| Euler, $C_p$ | $\Delta p/(\tfrac12\rho V^2)$ | pressure / dynamic pressure |

**Similarity.** A model predicts full size when it is geometrically similar and every relevant group matches. Then every dimensionless output, such as $C_D$, $C_L$ or $C_p$, is the same, and forces scale as $F_p = F_m\,\dfrac{\rho_pV_p^2L_p^2}{\rho_mV_m^2L_m^2}$.`,
    },
    {
      kind: "visualize",
      title: "Testing a scale model",
      simId: "similarity",
      params: { Vp: 20, Dp: 1, scale: 10, fluid: 0, Vm: 40 },
      intro: md`A 1 m sphere moving at 20 m/s in air is studied with a 1 : 10 model. The curve is the measured $C_D(Re)$ of a smooth sphere. The model's drag coefficient is used to predict the full-size drag, which only works if both points sit at the same place on the curve.`,
      prediction: {
        type: "choice",
        prompt: "The model is tested in the same air at 40 m/s, twice the full-size speed. Will its drag coefficient predict the full-size drag well?",
        options: ["No: its Reynolds number is 5 times too low, on the other side of the drag crisis", "Yes, because the shape is the same", "Yes, because it's faster", "Only if the model is heavier"],
        explanation: "Re scales with VD: 2 × 1/10 = 1/5 of the full-size value. Here that puts the model before the drag crisis and the full-size sphere after it.",
      },
      explore: md`Find the model speed that matches Re in air (the readout gives it). It is supersonic, so the test would be ruined by compressibility. Switch the model to water: the matching speed drops by a factor of 15. Then move the full-size speed so that both points lie on the flat part of the curve, where $C_D$ barely depends on Re: there a mismatch costs little. That is why engineers can sometimes get away with imperfect similarity, and why they must check where on the curve they are.`,
    },
    {
      kind: "worked",
      title: "Worked example: pressure drop in a pipe",
      problem: md`Find the dimensionless groups for the pressure drop $\Delta p$ over a length $L$ of smooth pipe of diameter $D$, carrying fluid of density $\rho$ and viscosity $\mu$ at mean speed $V$.`,
      steps: [
        { label: "Count", body: md`Variables: $\Delta p, V, D, L, \rho, \mu$, so $n = 6$. Dimensions M, L, T, so $k = 3$ and there are $6 - 3 = 3$ groups.` },
        { label: "Repeating variables", body: md`Choose $\rho$, $V$, $D$: together they contain M, L and T.` },
        { label: "Π₁ for Δp", body: md`$\Pi_1 = \Delta p\,\rho^aV^bD^c$. M: $1 + a = 0$; T: $-2 - b = 0$; L: $-1 - 3a + b + c = 0$. So $a = -1$, $b = -2$, $c = 0$: $\Pi_1 = \Delta p/(\rho V^2)$.` },
        { label: "Π₂ and Π₃", body: md`The same procedure gives $\Pi_2 = \mu/(\rho VD) = 1/Re$ and $\Pi_3 = L/D$.` },
        { label: "Result", body: md`$\dfrac{\Delta p}{\rho V^2} = \phi\!\left(Re, \dfrac{L}{D}\right)$. Since $\Delta p$ grows in proportion to $L$ in fully developed flow, $\dfrac{\Delta p}{\rho V^2} = \dfrac{L}{D}\,\dfrac{f(Re)}{2}$: the Darcy friction factor. For laminar flow, [[poiseuille-flow]] gives $f = 64/Re$.` },
      ],
      takeaway: "Dimensional analysis finds the right variables to plot; theory or experiment supplies the function.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "da-pi-count" },
    { kind: "independent", title: "On your own", templateIds: ["da-exponent", "da-reynolds-match", "da-froude", "da-force-scale", "da-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the Buckingham Π theorem, explain how to find the groups, and describe what it takes for a scale model to predict full-size behaviour.",
      keyIdeas: ["n variables, k dimensions → n − k groups", "Repeating variables; solve exponent equations per dimension", "Re, Fr, Ma, St, We, C_p", "Similarity: same shape and same governing groups", "Forces scale with ρV²L² once groups match", "Often can't match everything: Fr vs Re in ship models"],
      modelAnswer: md`A physical law can't depend on the choice of units, so it can be written as a relation between dimensionless groups. If $n$ variables involve $k$ independent dimensions, there are $n - k$ groups. To find them, pick $k$ repeating variables (such as $\rho$, $V$, $L$) and combine each other variable with powers of them, choosing exponents so that each dimension cancels. In fluids the common groups are Reynolds, Froude, Mach, Strouhal and Weber numbers and pressure or force coefficients. A model reproduces full-size behaviour if it is geometrically similar and the relevant groups match; then its coefficients equal the full-size ones and forces scale with $\rho V^2L^2$. Often not every group can be matched at once (Froude and Reynolds in a towing tank), so engineers match the dominant one and correct for the rest.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[lift-drag-coefficients|Lift and drag coefficients]] are Π groups; wind-tunnel data are plotted against Re and Mach for exactly this reason.
- Writing the [[navier-stokes]] equations in dimensionless form makes $1/Re$ appear in front of the viscous term, explaining when it can be neglected and when [[boundary-layer|boundary layers]] form.
- The Nusselt and Biot numbers of [[convective-heat-transfer]] are the heat-transfer members of the same family.
- In [[cfd-workflow|CFD]], you specify a case by its dimensionless groups, and validation data from experiments carry over only if those groups match.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["da-pi-count", "da-force-scale", "da-blast"], count: 3, pass: 2 / 3 },
  ],
};
