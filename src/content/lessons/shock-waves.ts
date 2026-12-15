import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { normalShock } from "@/components/sims/gas";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "sw-pressure",
    conceptId: "shock-waves",
    kind: "standard",
    difficulty: 1,
    context: "pressure jump across a normal shock",
    generate(rng) {
      const M = rng.pick([1.5, 2, 2.5, 3]);
      const ans = 1 + (2 * 1.4 / 2.4) * (M * M - 1);
      return {
        prompt: md`A normal shock stands in air ($\gamma = 1.4$) with upstream Mach number $M_1 = ${M}$. Using $\dfrac{p_2}{p_1} = 1 + \dfrac{2\gamma}{\gamma + 1}(M_1^2 - 1)$, by what factor does the static pressure jump?`,
        answerLabel: "p₂/p₁ =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$\dfrac{2\gamma}{\gamma + 1} = \dfrac{2.8}{2.4} = 1.167$.`],
        solution: [md`$p_2/p_1 = 1 + 1.167(${M}^2 - 1) = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: 1 + (2 * 1.4 / 2.4) * (M - 1), errorType: "algebraic" as const, message: "It's M₁² − 1." }],
      };
    },
  },
  {
    id: "sw-m2",
    conceptId: "shock-waves",
    kind: "standard",
    difficulty: 2,
    context: "Mach number behind a normal shock",
    generate(rng) {
      const M = rng.pick([1.5, 2, 3, 5]);
      const ans = normalShock(M).M2;
      return {
        prompt: md`What is the Mach number just behind a normal shock in air ($\gamma = 1.4$) if the upstream Mach number is ${M}?
$$M_2^2 = \frac{1 + \tfrac{\gamma - 1}{2}M_1^2}{\gamma M_1^2 - \tfrac{\gamma - 1}{2}}$$`,
        answerLabel: "M₂ =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`Numerator $1 + 0.2M_1^2$, denominator $1.4M_1^2 - 0.2$; take the square root at the end.`],
        solution: [md`$M_2^2 = \dfrac{1 + 0.2(${M})^2}{1.4(${M})^2 - 0.2} = ${fmt(ans * ans, 4)}$, so $M_2 = ${fmt(ans, 3)}$.`, "Always subsonic behind a normal shock, approaching √((γ−1)/2γ) = 0.378 for very strong shocks."],
        misconceptions: [{ value: ans * ans, errorType: "algebraic" as const, message: "That's M₂²; take the square root." }],
      };
    },
  },
  {
    id: "sw-oblique",
    conceptId: "shock-waves",
    kind: "standard",
    difficulty: 3,
    context: "oblique shock via the normal component",
    generate(rng) {
      const M = rng.pick([2, 3, 4]);
      const beta = rng.pick([40, 45, 50]);
      const Mn = M * Math.sin((beta * Math.PI) / 180);
      const ans = 1 + (2 * 1.4 / 2.4) * (Mn * Mn - 1);
      return {
        prompt: md`A Mach ${M} air stream meets an oblique shock inclined at $\beta = ${beta}°$ to the flow. Only the velocity component normal to the shock is affected. What is the pressure ratio $p_2/p_1$? (Use the normal-shock formula with $M_{n1} = M_1\sin\beta$.)`,
        answerLabel: "p₂/p₁ =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$M_{n1} = ${M}\sin${beta}° = ${fmt(Mn, 3)}$; then $p_2/p_1 = 1 + 1.167(M_{n1}^2 - 1)$.`],
        solution: [md`$M_{n1} = ${fmt(Mn, 4)}$; $p_2/p_1 = ${fmt(ans, 4)}$.`, "An oblique shock is a normal shock in a frame sliding along it: weaker than a normal shock at the same M₁."],
        misconceptions: [{ value: 1 + (2 * 1.4 / 2.4) * (M * M - 1), errorType: "conceptual" as const, message: "That's the NORMAL-shock value; an oblique shock only sees M₁ sin β." }],
      };
    },
  },
  {
    id: "sw-concept",
    conceptId: "shock-waves",
    kind: "conceptual",
    difficulty: 2,
    context: "what shocks do",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Across a normal shock, which quantity stays the same (for a perfect gas, adiabatic flow)?",
          options: ["Stagnation temperature T₀", "Stagnation pressure p₀", "Mach number", "Entropy"],
          fb: ["Right: no heat is added, so total enthalpy, and hence T₀, is conserved.", "p₀ drops: the shock is irreversible.", "M jumps from supersonic to subsonic.", "Entropy rises; that's why p₀ falls."],
        },
        {
          prompt: "Why can't an 'expansion shock' (supersonic flow jumping to a higher Mach number) exist?",
          options: ["It would decrease entropy, violating the second law", "It would violate mass conservation", "Expansions happen too slowly", "It would need infinite pressure"],
          fb: ["Right: the jump equations allow it mathematically, but only compression shocks increase entropy. Expansions happen gradually through fans.", "The jump conditions conserve mass either way.", "Speed isn't the issue.", "Nothing becomes infinite."],
        },
        {
          prompt: "Why do supersonic aircraft have sharp, thin leading edges?",
          options: ["A sharp edge allows a weak attached oblique shock; a blunt one forces a detached bow shock with a strong normal-shock portion and high wave drag", "To reduce weight", "To cut through the air like a knife", "To make the flow laminar"],
          fb: ["Right: if the turning angle exceeds θ_max, the shock detaches. (Re-entry vehicles do the opposite deliberately: a blunt bow shock keeps the heat away from the surface.)", "Weight isn't the main reason.", "A metaphor, not the mechanism.", "Laminar flow is a separate concern."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Shocks conserve mass, momentum and energy but generate entropy."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sw-inlet",
    conceptId: "shock-waves",
    kind: "transfer",
    difficulty: 3,
    context: "pressure recovery in a jet-engine inlet",
    alsoExercises: ["compressible-flow"],
    generate(rng) {
      const M = rng.pick([1.6, 2, 2.5]);
      const ans = normalShock(M).p0 * 100;
      return {
        prompt: md`A simple 'pitot' inlet on a supersonic aircraft decelerates the flow through a single normal shock at the flight Mach number ${M}. What percentage of the free-stream stagnation pressure reaches the engine? Use
$$\frac{p_{02}}{p_{01}} = \left[\frac{(\gamma + 1)M_1^2}{(\gamma - 1)M_1^2 + 2}\right]^{\frac{\gamma}{\gamma - 1}}\left[\frac{\gamma + 1}{2\gamma M_1^2 - (\gamma - 1)}\right]^{\frac{1}{\gamma - 1}},\quad\gamma = 1.4.$$`,
        answerLabel: "Recovery (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Exponents are 3.5 and 2.5 for $\gamma = 1.4$.`],
        solution: [md`$p_{02}/p_{01} = ${fmt(ans / 100, 4)}$, i.e. ${fmt(ans, 3)}%.`, "Losing a quarter or more of the stagnation pressure costs a lot of thrust. Concorde and fighter inlets use a ramp that creates oblique shocks first, so the final normal shock is weak."],
        misconceptions: [{ value: 100, errorType: "conceptual" as const, message: "Shocks are irreversible: stagnation pressure always drops." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "shock-waves",
  minutes: 40,
  objective: "Apply normal and oblique shock relations, explain why shocks are irreversible compressions, and use the θ–β–M relation to predict attached and detached shocks.",
  stages: [
    {
      kind: "motivation",
      title: "Sonic booms and wave drag",
      body: md`The double crack of a sonic boom, the diamond pattern in a jet's exhaust, the sudden drag rise that keeps airliners below Mach 0.9: all are shock waves. A shock squeezes a large jump in pressure, density and temperature into a layer only a few molecular collisions thick. Designing anything supersonic, from fighter inlets to re-entry capsules, means placing and weakening shocks.`,
    },
    {
      kind: "intuition",
      title: "Pile-up when the warning can't get ahead",
      body: md`In subsonic flow, pressure waves race ahead of an object and the air adjusts gradually. In supersonic flow they can't outrun the flow, so compressions steepen: faster, hotter parts of a wave catch up with the slower parts ahead of them until the wave is effectively a jump, much like traffic building into a sudden jam.

Crossing a normal shock, supersonic flow becomes subsonic in an instant. Pressure, density and temperature leap up, and some useful energy is lost to entropy: the stagnation pressure falls. A tilted (**oblique**) shock does the same to the velocity component across it while leaving the component along it untouched, so the flow is turned and stays supersonic if the shock is weak.`,
      question: {
        type: "choice",
        prompt: "Behind a normal shock, the flow is:",
        options: ["Always subsonic", "Always supersonic", "Exactly sonic", "Supersonic if M₁ > 2"],
        explanation: "M₂ < 1 for any M₁ > 1: a normal shock is the abrupt end of supersonic flow.",
      },
    },
    {
      kind: "formal",
      title: "Jump conditions",
      body: md`Conservation of mass, momentum and energy across a thin control volume (Rankine–Hugoniot), with $\gamma = 1.4$ for air:

| Ratio | Normal shock, upstream $M_1$ |
|---|---|
| $M_2^2$ | $\dfrac{1 + \frac{\gamma - 1}{2}M_1^2}{\gamma M_1^2 - \frac{\gamma - 1}{2}}$ |
| $p_2/p_1$ | $1 + \dfrac{2\gamma}{\gamma + 1}(M_1^2 - 1)$ |
| $\rho_2/\rho_1 = V_1/V_2$ | $\dfrac{(\gamma + 1)M_1^2}{(\gamma - 1)M_1^2 + 2}$ (at most 6 for air) |
| $T_2/T_1$ | $(p_2/p_1)/(\rho_2/\rho_1)$ |
| $T_{02}/T_{01}$ | 1 |
| $p_{02}/p_{01}$ | $< 1$ (entropy rises: $s_2 - s_1 = -R\ln(p_{02}/p_{01})$) |

**Oblique shocks.** For shock angle $\beta$ and flow deflection $\theta$, apply the normal-shock relations to $M_{n1} = M_1\sin\beta$; then $M_2 = M_{n2}/\sin(\beta - \theta)$. Geometry and the jump conditions give the **θ–β–M relation**
$$\tan\theta = 2\cot\beta\,\frac{M_1^2\sin^2\beta - 1}{M_1^2(\gamma + \cos2\beta) + 2}.$$
For each $M_1$ there is a maximum deflection $\theta_{max}$. Below it there are two solutions; the **weak** one (smaller $\beta$) is normally seen. Above it, the shock **detaches** and stands ahead of the body as a curved bow shock.

**Limits:** $\beta\to\mu = \arcsin(1/M_1)$ (Mach wave, infinitely weak) and $\beta\to90°$ (normal shock).`,
    },
    {
      kind: "visualize",
      title: "Oblique shocks and detachment",
      simId: "shock",
      params: { mode: 1, M1: 2, theta: 10 },
      intro: md`A wedge turns a Mach 2 stream by 10°. Left: the attached oblique shock and the deflected streamlines. Right: the θ–β–M diagram, with this case marked on the Mach 2 curve.`,
      prediction: {
        type: "choice",
        prompt: "Increase the wedge angle to 25° at Mach 2. What happens?",
        options: ["The shock detaches into a bow shock, because 25° exceeds θ_max ≈ 23° at Mach 2", "The shock angle just increases a little", "The shock disappears", "The flow behind the shock becomes faster"],
        explanation: "No attached solution exists beyond the tip of the Mach 2 curve; the shock moves ahead of the wedge and its centre is nearly normal.",
      },
      explore: md`Raise $M_1$ to 4 with the wedge at 25°: the shock reattaches, because faster flow can be turned further. Switch to the normal-shock view and compare the stagnation-pressure loss with the oblique case.`,
    },
    {
      kind: "worked",
      title: "Worked example: one strong shock or two weak ones?",
      problem: md`Air at Mach 3 must be slowed to subsonic speed for an engine. Compare a single normal shock with an oblique shock at $\beta = 32°$ followed by a normal shock.`,
      steps: [
        { label: "Single normal shock", body: md`$M_1 = 3$: $p_{02}/p_{01} = 0.328$. Two-thirds of the stagnation pressure is lost.` },
        { label: "Oblique shock first", body: md`$M_{n1} = 3\sin32° = 1.59$: recovery 0.899. Deflection from θ–β–M: $\theta\approx14.8°$, and $M_{n2} = 0.672$, so $M_2 = 0.672/\sin(17.2°) = 2.27$.` },
        { label: "Then a normal shock", body: md`At $M = 2.27$: recovery 0.598. Total $0.899\times0.598 = 0.538$.` },
        { label: "Conclusion", body: md`Two shocks recover 54% versus 33% for one. More oblique shocks (or an isentropic ramp) do better still: this is how supersonic inlets are designed.` },
      ],
      takeaway: "Several weak shocks lose far less than one strong shock.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sw-pressure" },
    { kind: "independent", title: "On your own", templateIds: ["sw-m2", "sw-oblique", "sw-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe what happens across a normal shock and an oblique shock, and explain when an oblique shock detaches.",
      keyIdeas: ["Compressions steepen in supersonic flow into near-discontinuities", "Normal shock: M₁ > 1 → M₂ < 1; p, ρ, T rise; T₀ constant; p₀ falls", "Oblique: normal component M₁ sin β obeys normal-shock relations; flow turned by θ", "θ–β–M relation; weak branch", "θ > θ_max → detached bow shock"],
      modelAnswer: md`In supersonic flow compression waves steepen into shocks: thin layers where pressure, density and temperature jump while the velocity drops. Across a normal shock the flow goes from supersonic to subsonic, stagnation temperature is unchanged (adiabatic), but stagnation pressure falls because entropy rises. An oblique shock acts like a normal shock on the velocity component normal to it, $M_1\sin\beta$, while the tangential component is unchanged, so the flow is turned by an angle $\theta$ and is usually still supersonic. The θ–β–M relation gives a maximum turning angle for each Mach number; a body that turns the flow more than that produces a detached bow shock.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Shocks inside [[compressible-flow|nozzles]] set the over-expanded regimes.
- Shock-capturing CFD relies on conservative [[finite-volume|finite-volume]] schemes and limiters.
- Transonic shocks on wings cause drag rise and can trigger [[flow-separation|shock-induced separation]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sw-pressure", "sw-m2", "sw-inlet"], count: 3, pass: 2 / 3 },
  ],
};
