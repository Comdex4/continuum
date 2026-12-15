import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "turb-kolmogorov",
    conceptId: "turbulence-intro",
    kind: "standard",
    difficulty: 2,
    context: "the smallest eddies",
    generate(rng) {
      const L = rng.pick([0.1, 0.5, 1, 2]);
      const e = rng.pick([4, 5, 6]);
      const Re = 10 ** e;
      const ans = L * Re ** -0.75 * 1000;
      return {
        prompt: md`In a turbulent flow the largest eddies are about $L = ${L}$ m across and the Reynolds number based on them is $Re = 10^{${e}}$. Using Kolmogorov scaling $\eta/L\sim Re^{-3/4}$, estimate the size of the smallest eddies in mm.`,
        answerLabel: "η (mm) ≈",
        answer: { type: "numeric", value: ans, relTol: 0.02 },
        hints: [md`$\eta = L\,Re^{-3/4}$; $10^{${e}\times(-3/4)} = 10^{${-0.75 * e}}$.`],
        solution: [md`$\eta = ${L}\times10^{${-0.75 * e}} = ${fmt(ans / 1000, 3)}$ m $= ${fmt(ans, 3)}$ mm.`, "Below this size viscosity smears velocity differences out and the kinetic energy becomes heat."],
        misconceptions: [
          { value: L / Re * 1000, errorType: "algebraic" as const, message: "The exponent is −3/4, not −1." },
          { value: L * Re ** -0.75, errorType: "unit" as const, message: "Convert metres to millimetres." },
        ],
      };
    },
  },
  {
    id: "turb-dns",
    conceptId: "turbulence-intro",
    kind: "standard",
    difficulty: 2,
    context: "how DNS cost grows with Reynolds number",
    generate(rng) {
      const f = rng.pick([2, 4, 10]);
      const ans = f ** 2.25;
      return {
        prompt: md`A direct numerical simulation (DNS) must resolve every eddy down to the Kolmogorov scale, so the number of grid points grows like $N\sim Re^{9/4}$. If the Reynolds number is multiplied by ${f}, by what factor does the number of grid points grow?`,
        answerLabel: "Factor ≈",
        answer: { type: "numeric", value: ans, relTol: 0.02 },
        hints: [md`In each of 3 directions you need $L/\eta\sim Re^{3/4}$ points: $(Re^{3/4})^3 = Re^{9/4}$.`],
        solution: [md`Factor $= ${f}^{9/4} = ${fmt(ans, 3)}$.`, "Counting the smaller time step too, total cost grows roughly like Re³: that's why DNS of a full aircraft is out of reach and engineers use turbulence models."],
        misconceptions: [
          { value: f ** 0.75, errorType: "conceptual" as const, message: "Re^(3/4) is the scale ratio in ONE direction; the grid is 3D." },
          { value: f ** 3, errorType: "conceptual" as const, message: "Re³ includes the time step; the question asks only about grid points." },
        ],
      };
    },
  },
  {
    id: "turb-tke",
    conceptId: "turbulence-intro",
    kind: "standard",
    difficulty: 2,
    context: "turbulent kinetic energy from intensity",
    generate(rng) {
      const U = rng.pick([5, 10, 20, 40]);
      const I = rng.pick([0.01, 0.05, 0.1]);
      const up = I * U;
      const ans = 1.5 * up * up;
      return {
        prompt: md`A wind-tunnel flow has mean speed $U = ${U}$ m/s and turbulence intensity $I = u'/U = ${+(I * 100).toFixed(6)}\%$. Assuming isotropic turbulence ($u'_{rms} = v'_{rms} = w'_{rms}$), what is the turbulent kinetic energy per unit mass $k$? (This is the value a CFD inlet boundary condition asks for.)`,
        answerLabel: "k =",
        answer: { type: "numeric", value: ans, unit: "m^2/s^2", relTol: 0.01 },
        hints: [md`$k = \tfrac12(\overline{u'^2} + \overline{v'^2} + \overline{w'^2}) = \tfrac32(IU)^2$.`],
        solution: [md`$u' = ${fmt(up, 3)}$ m/s, $k = 1.5(${fmt(up, 3)})^2 = ${fmt(ans, 3)}$ m²/s².`],
        misconceptions: [
          { value: 0.5 * up * up, errorType: "conceptual" as const, message: "k sums all THREE fluctuating components: 3 × ½u′²." },
          { value: 1.5 * I * U, errorType: "algebraic" as const, message: "Square the fluctuation velocity." },
        ],
      };
    },
  },
  {
    id: "turb-concept",
    conceptId: "turbulence-intro",
    kind: "conceptual",
    difficulty: 2,
    context: "what turbulence is",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In the energy cascade, where is turbulent kinetic energy mostly dissipated into heat?",
          options: ["At the smallest (Kolmogorov) scales", "At the largest eddies", "Equally at all scales", "At the walls only"],
          fb: ["Right: big eddies take energy from the mean flow and break up into smaller ones; viscosity only wins at the smallest scales.", "Large eddies feed on the mean flow; they barely feel viscosity.", "Each scale mostly passes energy along rather than dissipating it.", "Dissipation happens throughout the turbulent region."],
        },
        {
          prompt: "Why does turbulence greatly increase mixing of heat, momentum and pollutants?",
          options: ["Eddies stir fluid across the flow much faster than molecular diffusion", "Turbulent fluid has higher molecular viscosity", "It reduces density", "Turbulence is steady"],
          fb: ["Right: eddy transport typically beats molecular diffusion by orders of magnitude; that's why we stir coffee.", "Molecular properties don't change.", "Density is unchanged in incompressible turbulence.", "Turbulence is inherently unsteady."],
        },
        {
          prompt: "A turbulent velocity signal is measured twice under identical conditions. What is reproducible?",
          options: ["Its statistics (mean, rms, spectrum), not the instantaneous signal", "The exact signal, sample by sample", "Nothing at all", "Only the peak value"],
          fb: ["Right: turbulence is chaotic: tiny differences grow, so only averages are predictable. That's what turbulence models aim for.", "Chaos makes instantaneous signals unrepeatable.", "Statistics are reproducible.", "Peaks are random."],
        },
        {
          prompt: "Which of these is NOT a hallmark of turbulence?",
          options: ["Steady, layered motion", "Irregular, chaotic fluctuations", "A wide range of eddy sizes", "Enhanced mixing and dissipation"],
          fb: ["Right: steady layered flow is laminar.", "That is a hallmark.", "That is a hallmark.", "That is a hallmark."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think of the cascade: big eddies → small eddies → heat."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "turb-wing",
    conceptId: "turbulence-intro",
    kind: "transfer",
    difficulty: 3,
    context: "could you DNS an airliner wing?",
    alsoExercises: ["reynolds-number"],
    generate(rng) {
      const V = rng.pick([70, 230, 250]);
      const c = rng.pick([3, 5, 6]);
      const nu = V > 200 ? 3.9e-5 : 1.5e-5;
      const Re = (V * c) / nu;
      const ans = 2.25 * Math.log10(Re);
      return {
        prompt: md`A wing with chord ${c} m flies at ${V} m/s where $\nu = ${fmt(nu, 2)}$ m²/s. Estimate the number of DNS grid points needed as $N\sim Re^{9/4}$ (with $Re$ based on chord). Give $\log_{10}N$, the number of orders of magnitude.`,
        answerLabel: "log₁₀ N ≈",
        answer: { type: "numeric", value: ans, relTol: 0.02 },
        hints: [md`$Re = Vc/\nu$, then $\log_{10}N = \tfrac94\log_{10}Re$.`],
        solution: [md`$Re = ${fmt(Re, 3)}$, $\log_{10}Re = ${fmt(Math.log10(Re), 3)}$, $\log_{10}N = ${fmt(ans, 3)}$.`, md`About $10^{${Math.round(ans)}}$ points. The largest simulations today use around $10^{12}$, so engineers use RANS or LES instead of resolving every eddy.`],
        misconceptions: [{ value: Math.log10(Re), errorType: "conceptual" as const, message: "That's log₁₀ Re; the grid grows as Re^(9/4)." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "turbulence-intro",
  minutes: 30,
  objective: "Describe turbulence as chaotic, multi-scale motion, estimate the range of scales from the Reynolds number, and quantify fluctuations with intensity and turbulent kinetic energy.",
  stages: [
    {
      kind: "motivation",
      title: "The last unsolved problem of classical physics",
      body: md`Smoke rising from a candle starts as a smooth plume and then breaks into swirling chaos. Almost every flow engineers care about (pipelines, wings, rivers, combustion, weather) is turbulent. The [[navier-stokes|Navier–Stokes equations]] still describe it exactly, but the solutions are so intricate that we usually can't afford to compute them. Understanding the *structure* of turbulence explains why CFD uses [[rans-modeling|turbulence models]] at all.`,
    },
    {
      kind: "intuition",
      title: "Big whirls have little whirls",
      body: md`Lewis Fry Richardson summed it up in a rhyme: *"Big whirls have little whirls that feed on their velocity, and little whirls have lesser whirls and so on to viscosity."*

Large eddies, the size of the object or pipe, draw energy from the mean flow. They are unstable and break into smaller eddies, which break into smaller ones still. This **energy cascade** continues until the eddies are so small that viscosity smooths them out and turns their energy into heat.

The higher the [[reynolds-number|Reynolds number]], the weaker viscosity is, and the smaller the eddies get before it wins. So high-$Re$ flows contain an enormous range of sizes, all interacting.`,
      question: {
        type: "choice",
        prompt: "As Re increases, the smallest eddies in a flow of fixed size L:",
        options: ["Get smaller", "Get larger", "Stay the same", "Disappear"],
        explanation: "η/L ~ Re^(-3/4): viscosity is relatively weaker, so the cascade continues to finer scales.",
      },
    },
    {
      kind: "formal",
      title: "Scales, averages and fluctuations",
      body: md`**Reynolds decomposition.** Split each quantity into a mean and a fluctuation: $u = \bar u + u'$, with $\overline{u'} = 0$.

**Intensity and energy.** The rms fluctuation $u'_{rms} = \sqrt{\overline{u'^2}}$; turbulence intensity $I = u'_{rms}/\bar U$. The turbulent kinetic energy per unit mass is
$$k = \tfrac12\left(\overline{u'^2} + \overline{v'^2} + \overline{w'^2}\right) \;\overset{\text{isotropic}}{=}\; \tfrac32 u'^2_{rms}.$$

**Kolmogorov (1941).** The energy flux through the cascade is set by the large eddies, $\varepsilon\sim u'^3/L$. The smallest scale depends only on $\varepsilon$ and $\nu$:
$$\eta = \left(\frac{\nu^3}{\varepsilon}\right)^{1/4},\qquad \frac{\eta}{L}\sim Re^{-3/4}.$$
In between, the energy spectrum follows $E(\kappa)\propto\varepsilon^{2/3}\kappa^{-5/3}$ (the inertial range).

**Cost of DNS.** Resolving from $L$ to $\eta$ in 3D needs $N\sim(L/\eta)^3\sim Re^{9/4}$ grid points.

| Approach | Resolves | Cost |
|---|---|---|
| DNS | every eddy | $\sim Re^3$ |
| LES | large eddies; models small ones | moderate |
| RANS | only the mean flow; models all fluctuations | cheap |`,
    },
    {
      kind: "visualize",
      title: "A turbulent signal and its spectrum",
      simId: "turbulence",
      params: { logRe: 4, I: 0.1, win: 1, view: 0 },
      intro: md`This is a synthetic velocity signal built from a Kolmogorov-shaped spectrum. It is illustrative, not a flow solution. The top panel shows $u(t)$ with a running average; the bottom shows the spectrum with its $-5/3$ slope.`,
      prediction: {
        type: "choice",
        prompt: "Raise log₁₀ Re from 4 to 6. What happens to the spectrum?",
        options: ["The −5/3 range extends to much higher wavenumbers (smaller eddies)", "The spectrum shifts to lower wavenumbers", "The slope becomes steeper", "Nothing changes"],
        explanation: "L/η ~ Re^(3/4): two decades of Re add 1.5 decades of scale range. The signal gets finer wiggles on top of the same large swings.",
      },
      explore: md`Change the averaging window $T$. A short window gives a jumpy "mean"; you need many large-eddy turnover times for a steady average. That's the averaging RANS assumes has already been done.`,
    },
    {
      kind: "worked",
      title: "Worked example: scales in a river",
      problem: md`A river 2 m deep flows at 1 m/s ($\nu = 10^{-6}$ m²/s), with turbulence intensity about 10%. Estimate the Reynolds number, the smallest eddy size, and the turbulent kinetic energy.`,
      steps: [
        { label: "Reynolds number", body: md`$Re = UL/\nu = 1(2)/10^{-6} = 2\times10^6$.` },
        { label: "Dissipation rate", body: md`$u' = 0.1$ m/s; with $L$ about the depth, $\varepsilon\sim u'^3/L = 10^{-3}/2 = 5\times10^{-4}$ W/kg.` },
        { label: "Kolmogorov scale", body: md`$\eta = (\nu^3/\varepsilon)^{1/4} = (10^{-18}/5\times10^{-4})^{1/4}\approx0.2$ mm.` },
        { label: "Energy", body: md`$k = 1.5(0.1)^2 = 0.015$ m²/s². Eddies span 2 m down to 0.2 mm: four orders of magnitude.` },
      ],
      takeaway: "Turbulent flows span a huge range of scales, set by the Reynolds number.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "turb-kolmogorov" },
    { kind: "independent", title: "On your own", templateIds: ["turb-dns", "turb-tke", "turb-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe the energy cascade, and explain why simulating every eddy becomes impossible at high Reynolds number.",
      keyIdeas: ["Large eddies extract energy from mean flow", "Cascade to smaller scales; dissipation at Kolmogorov scale η", "η/L ~ Re^(-3/4)", "DNS grid ~ Re^(9/4)", "Fluctuations: u = ū + u′, k = ½ sum of u′²"],
      modelAnswer: md`Large eddies, comparable to the flow's size, draw energy from the mean flow and break into progressively smaller eddies; this cascade continues until viscosity dissipates the energy at the Kolmogorov scale $\eta$, with $\eta/L\sim Re^{-3/4}$. Resolving everything in 3D needs about $Re^{9/4}$ grid points, so at engineering Reynolds numbers (10⁶–10⁸) DNS is unaffordable. Instead we split velocity into mean and fluctuation, describe the fluctuations statistically (intensity, $k$), and model their effect.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[rans-modeling|RANS models]] average the equations and model the Reynolds stresses with quantities like $k$ and $\varepsilon$.
- Turbulent [[boundary-layer|boundary layers]] resist [[flow-separation|separation]] but have higher skin friction.
- A [[cfd-workflow|CFD set-up]] asks for inlet turbulence intensity and length scale: exactly the quantities in this lesson.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["turb-kolmogorov", "turb-tke", "turb-wing"], count: 3, pass: 2 / 3 },
  ],
};
