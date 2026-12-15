import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { areaRatio, isenP } from "@/components/sims/gas";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "cf-mach",
    conceptId: "compressible-flow",
    kind: "standard",
    difficulty: 1,
    context: "speed of sound and Mach number",
    generate(rng) {
      const T = rng.pick([288, 250, 223, 217]);
      const V = rng.pick([150, 250, 280, 600]);
      const a = Math.sqrt(1.4 * 287 * T);
      const ans = V / a;
      return {
        prompt: md`An aircraft flies at ${V} m/s where the air temperature is ${T} K. With $a = \sqrt{\gamma RT}$ ($\gamma = 1.4$, $R = 287$ J/(kg·K)), what is its Mach number?`,
        answerLabel: "M =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$a = \sqrt{1.4\times287\times${T}}$.`],
        solution: [md`$a = ${fmt(a, 4)}$ m/s; $M = ${V}/${fmt(a, 4)} = ${fmt(ans, 3)}$.`, "Sound is slower in cold air, so the same airspeed is a higher Mach number at altitude."],
        misconceptions: [
          { value: V / 340, errorType: "assumption" as const, message: "The speed of sound depends on temperature; 340 m/s is only its sea-level value." },
        ].filter((m) => Math.abs(m.value - ans) > 0.01 * ans),
      };
    },
  },
  {
    id: "cf-stagT",
    conceptId: "compressible-flow",
    kind: "standard",
    difficulty: 2,
    context: "stagnation temperature",
    generate(rng) {
      const T = rng.pick([217, 223, 250]);
      const M = rng.pick([0.85, 2, 3]);
      const ans = T * (1 + 0.2 * M * M);
      return {
        prompt: md`Air at ${T} K flows past an aircraft nose at Mach ${M}. Brought adiabatically to rest at the stagnation point, what temperature does it reach? ($T_0 = T(1 + \tfrac{\gamma - 1}{2}M^2)$, $\gamma = 1.4$.)`,
        answerLabel: "T₀ =",
        answer: { type: "numeric", value: ans, unit: "K", relTol: 0.005 },
        hints: [md`$\tfrac{\gamma - 1}{2} = 0.2$.`],
        solution: [md`$T_0 = ${T}(1 + 0.2\times${M}^2) = ${fmt(ans, 4)}$ K.`, M >= 3 ? "That's why Concorde's nose (Mach 2) reached ~127 °C and the SR-71 (Mach 3+) used titanium." : "Kinetic energy turns into internal energy as the flow stops."],
        misconceptions: [{ value: T * (1 + 0.2 * M), errorType: "algebraic" as const, message: "The Mach number is squared." }],
      };
    },
  },
  {
    id: "cf-pressure",
    conceptId: "compressible-flow",
    kind: "standard",
    difficulty: 2,
    context: "isentropic pressure ratio",
    generate(rng) {
      const M = rng.pick([0.3, 0.5, 0.8, 1, 2]);
      const ans = isenP(M);
      return {
        prompt: md`In isentropic flow of air ($\gamma = 1.4$), what is the ratio of static to stagnation pressure $p/p_0$ at Mach ${M}?`,
        answerLabel: "p/p₀ =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$\dfrac{p}{p_0} = \left(1 + \tfrac{\gamma - 1}{2}M^2\right)^{-\gamma/(\gamma - 1)} = (1 + 0.2M^2)^{-3.5}$.`],
        solution: [md`$(1 + 0.2\times${M}^2)^{-3.5} = ${fmt(ans, 4)}$.`, M === 1 ? "0.528 is the critical pressure ratio: a nozzle chokes when the back pressure falls below 52.8% of the supply pressure." : "Incompressible Bernoulli would predict p/p₀ ≈ 1 − 0.7M²; compare to see where compressibility matters."],
        misconceptions: [{ value: (1 + 0.2 * M * M) ** -1, errorType: "algebraic" as const, message: "That's the temperature ratio T/T₀; pressure has the exponent −γ/(γ − 1) = −3.5." }],
      };
    },
  },
  {
    id: "cf-concept",
    conceptId: "compressible-flow",
    kind: "conceptual",
    difficulty: 2,
    context: "compressibility ideas",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In supersonic flow through a duct, what does a widening (diverging) section do?",
          options: ["Accelerates the flow", "Slows the flow down", "Has no effect", "Makes the flow subsonic"],
          fb: ["Right: (dA/A) = (M² − 1)(dV/V). For M > 1, area and velocity increase together because density falls faster than velocity rises.", "That's subsonic behaviour.", "Area changes always matter.", "Only a shock would do that."],
        },
        {
          prompt: "A nozzle is choked. You lower the downstream (back) pressure further. What happens to the mass flow rate?",
          options: ["It stays the same: the throat is already at Mach 1 and pressure signals can't travel upstream through it", "It increases", "It decreases", "It oscillates"],
          fb: ["Right: ṁ = p₀A*√(γ/RT₀)(2/(γ+1))^((γ+1)/(2(γ−1))). Only raising p₀ or lowering T₀ increases it.", "Information from downstream can't pass the sonic throat.", "It doesn't drop either.", "It's steady."],
        },
        {
          prompt: "Why is airflow below about Mach 0.3 usually treated as incompressible?",
          options: ["Density changes are below about 5%, so assuming constant density costs little accuracy", "Air can't be compressed at low speed", "The speed of sound is infinite there", "Viscosity dominates"],
          fb: ["Right: ρ/ρ₀ ≈ 1 − M²/2 for small M: at M = 0.3 that's about 4.5%.", "Air is always compressible; the change is just small.", "The speed of sound is finite (≈ 340 m/s).", "Viscosity isn't the reason."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Remember dA/A = (M² − 1) dV/V."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cf-rocket",
    conceptId: "compressible-flow",
    kind: "transfer",
    difficulty: 3,
    context: "sizing a rocket nozzle",
    alsoExercises: ["momentum-control-volume"],
    generate(rng) {
      const Me = rng.pick([2, 2.5, 3, 4]);
      const ans = areaRatio(Me);
      return {
        prompt: md`A rocket nozzle should expand its exhaust (treat it as $\gamma = 1.4$) isentropically to Mach ${Me} at the exit. What exit-to-throat area ratio $A_e/A^*$ is needed?
$$\frac{A}{A^*} = \frac1M\left[\frac{2}{\gamma + 1}\left(1 + \frac{\gamma - 1}{2}M^2\right)\right]^{\frac{\gamma + 1}{2(\gamma - 1)}}$$`,
        answerLabel: "Aₑ/A* =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`With $\gamma = 1.4$ the exponent is 3, and $2/(\gamma + 1) = 1/1.2$.`],
        solution: [md`$\dfrac{1}{${Me}}\left[\dfrac{1 + 0.2(${Me})^2}{1.2}\right]^3 = ${fmt(ans, 4)}$.`, "Higher exit Mach means more thrust per kilogram of propellant, but bigger, heavier nozzles; upper stages use very large area ratios because the outside pressure is near zero."],
        misconceptions: [{ value: Me, errorType: "conceptual" as const, message: "Area ratio isn't proportional to Mach number; use the area–Mach relation." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "compressible-flow",
  minutes: 45,
  objective: "Use Mach number, stagnation properties and isentropic relations to analyse high-speed gas flow, including choked converging–diverging nozzles.",
  stages: [
    {
      kind: "motivation",
      title: "When air stops being incompressible",
      body: md`At the speed of a car, air behaves like an incompressible fluid and [[bernoulli|Bernoulli]] works beautifully. An airliner cruises at Mach 0.85, a rocket nozzle reaches Mach 3–4, a turbine blade sees transonic flow. There, density changes as much as velocity does, and new phenomena appear: choking, supersonic acceleration in widening ducts, and [[shock-waves|shock waves]].`,
    },
    {
      kind: "intuition",
      title: "Pressure signals have a speed limit",
      body: md`Pressure disturbances travel at the speed of sound $a$. In slow flow, the air ahead "hears" an approaching wing and moves aside smoothly. At Mach 1 the flow arrives as fast as the warning can travel upstream; above it, the air gets no warning at all.

Speed and density trade off. Squeezing gas through a narrowing channel speeds it up, but it also thins out. Below Mach 1, the speed-up wins and the flow needs a *narrower* channel to go faster. Above Mach 1, thinning wins, and the flow needs a *wider* channel to go faster. That's why rocket nozzles narrow to a throat and then flare out.`,
      question: {
        type: "choice",
        prompt: "Where in a converging–diverging nozzle does the flow reach Mach 1 when it's choked?",
        options: ["At the throat (minimum area)", "At the exit", "At the inlet", "Anywhere it likes"],
        explanation: "dA/A = (M² − 1)dV/V: dA = 0 with dV ≠ 0 requires M = 1, so the sonic point sits at the area minimum.",
      },
    },
    {
      kind: "formal",
      title: "Isentropic flow relations",
      body: md`**Speed of sound and Mach number:** $a = \sqrt{\gamma RT}$, $M = V/a$. Air: $\gamma = 1.4$, $R = 287$ J/(kg·K); $a\approx340$ m/s at 288 K.

**Stagnation (total) properties**, the values if the flow were brought to rest adiabatically ([[energy-equation|energy equation]]) and isentropically:
$$\frac{T_0}{T} = 1 + \frac{\gamma - 1}{2}M^2,\qquad\frac{p_0}{p} = \left(\frac{T_0}{T}\right)^{\frac{\gamma}{\gamma - 1}},\qquad\frac{\rho_0}{\rho} = \left(\frac{T_0}{T}\right)^{\frac{1}{\gamma - 1}}.$$

**Area–velocity relation** (quasi-1D, from continuity and momentum):
$$\frac{dA}{A} = (M^2 - 1)\frac{dV}{V}.$$

**Area–Mach relation:**
$$\frac{A}{A^*} = \frac1M\left[\frac{2}{\gamma + 1}\left(1 + \frac{\gamma - 1}{2}M^2\right)\right]^{\frac{\gamma + 1}{2(\gamma - 1)}}$$
Each $A/A^* > 1$ has a subsonic and a supersonic solution.

**Choking.** With $M = 1$ at the throat, the mass flow reaches its maximum,
$$\dot m_{max} = \frac{p_0A^*}{\sqrt{T_0}}\sqrt{\frac{\gamma}{R}}\left(\frac{2}{\gamma + 1}\right)^{\frac{\gamma + 1}{2(\gamma - 1)}},$$
and is independent of the back pressure. Critical pressure ratio for air: $p^*/p_0 = 0.528$.

**Nozzle regimes** (lowering back pressure $p_b$): subsonic venturi → choked → normal shock in the diverging part → over-expanded (oblique shocks outside) → design → under-expanded (expansion fans outside).`,
    },
    {
      kind: "visualize",
      title: "Choking a nozzle",
      simId: "nozzle",
      params: { Ae: 2, pb: 0.97 },
      intro: md`A converging–diverging nozzle fed from a reservoir. With the back pressure at 97% of the supply pressure, the flow is subsonic everywhere: it speeds up to the throat and slows down again, like a venturi.`,
      prediction: {
        type: "choice",
        prompt: "Lower the back pressure to 0.9. What will you see?",
        options: ["The throat reaches Mach 1, the flow goes supersonic in the diverging part, then a normal shock returns it to subsonic before the exit", "The flow stays subsonic, just faster", "The whole nozzle becomes supersonic with no shock", "The flow reverses"],
        explanation: "0.9 is below the choking pressure (≈0.94 for this area ratio) but above the 'shock at exit' value (≈0.51), so a normal shock stands inside the nozzle.",
      },
      explore: md`Keep lowering $p_b$ and watch the shock move to the exit. The mass-flow readout stays at 1 once choked. Find the design pressure, where the exit pressure equals the back pressure exactly.`,
    },
    {
      kind: "worked",
      title: "Worked example: a supersonic wind tunnel",
      problem: md`A wind tunnel draws air from a reservoir at $p_0 = 500$ kPa, $T_0 = 300$ K and should produce Mach 2.5 in the test section. Find the test-section area ratio, temperature and pressure, and the mass flow for a 10 cm² throat.`,
      steps: [
        { label: "Area ratio", body: md`$A/A^* = \tfrac1{2.5}\left[\tfrac{1 + 0.2(6.25)}{1.2}\right]^3 = 0.4\times(1.875)^3 = 2.64$.` },
        { label: "Temperature and pressure", body: md`$T = 300/(1 + 1.25) = 133$ K (−140 °C!). $p = 500\times2.25^{-3.5} = 29.3$ kPa.` },
        { label: "Mass flow", body: md`$\dot m = \dfrac{500000\times0.001}{\sqrt{300}}\sqrt{\dfrac{1.4}{287}}\,(0.833)^{3} = 28.87\times0.0698\times0.579 = 1.17$ kg/s.` },
        { label: "Practical note", body: md`Moisture would freeze out at 133 K, so supersonic tunnels use dried air, and the low test-section pressure needs a diffuser with a second throat to recover pressure.` },
      ],
      takeaway: "Stagnation conditions plus the Mach number fix everything in an isentropic flow.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cf-mach" },
    { kind: "independent", title: "On your own", templateIds: ["cf-stagT", "cf-pressure", "cf-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why a supersonic nozzle must converge then diverge, what choking means, and how stagnation properties are used.",
      keyIdeas: ["a = √(γRT), M = V/a; incompressible below ~M 0.3", "Stagnation T₀, p₀ from isentropic relations", "dA/A = (M² − 1)dV/V", "M = 1 at the throat; A/A* relation", "Choked: mass flow fixed by p₀, T₀, A*"],
      modelAnswer: md`The Mach number compares flow speed with the speed of sound $\sqrt{\gamma RT}$; above about 0.3, density changes matter. Stagnation temperature and pressure (the values if the flow were stopped isentropically) are constant along an isentropic flow, and $T_0/T = 1 + \tfrac{\gamma - 1}{2}M^2$ links them to the local Mach number. Combining continuity and momentum gives $dA/A = (M^2 - 1)dV/V$: subsonic flow accelerates in a converging duct and supersonic flow in a diverging one, so reaching supersonic speed needs a throat where $M = 1$. Once the throat is sonic, the nozzle is choked: the mass flow depends only on $p_0$, $T_0$ and the throat area, not on the back pressure.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- When the back pressure doesn't match, the flow adjusts through [[shock-waves|shock waves]].
- Near Mach 1 on a wing, local supersonic pockets end in shocks and drag rises: the limit on airliner cruise speed and part of [[lift-drag-coefficients|drag]] prediction.
- Compressible CFD uses conservative [[finite-volume|finite-volume]] schemes with the acoustic [[stability-cfl|CFL limit]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cf-mach", "cf-pressure", "cf-rocket"], count: 3, pass: 2 / 3 },
  ],
};
