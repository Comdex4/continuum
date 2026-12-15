import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "rans-nut",
    conceptId: "rans-modeling",
    kind: "standard",
    difficulty: 2,
    context: "eddy viscosity from k and ε",
    generate(rng) {
      const k = rng.pick([0.01, 0.05, 0.2, 1]);
      const eps = rng.pick([0.01, 0.1, 1]);
      const ans = (0.09 * k * k) / eps;
      return {
        prompt: md`In a k–ε model the eddy viscosity is $\nu_t = C_\mu k^2/\varepsilon$ with $C_\mu = 0.09$. At a point where $k = ${k}$ m²/s² and $\varepsilon = ${eps}$ m²/s³, what is $\nu_t$?`,
        answerLabel: "ν_t =",
        answer: { type: "numeric", value: ans, unit: "m^2/s", relTol: 0.01 },
        hints: [md`Square $k$ first.`],
        solution: [md`$\nu_t = 0.09(${k})^2/${eps} = ${fmt(ans, 3)}$ m²/s.`, md`Compare with air's molecular $\nu\approx1.5\times10^{-5}$ m²/s: turbulent transport usually dominates by orders of magnitude.`],
        misconceptions: [
          { value: (0.09 * k) / eps, errorType: "algebraic" as const, message: "k is squared in ν_t = C_μ k²/ε." },
          { value: (k * k) / eps, errorType: "conceptual" as const, message: "Don't forget C_μ = 0.09." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9 * Math.max(1, ans)),
      };
    },
  },
  {
    id: "rans-stress",
    conceptId: "rans-modeling",
    kind: "standard",
    difficulty: 2,
    context: "Reynolds shear stress",
    generate(rng) {
      const rho = rng.pick([1.2, 1000]);
      const uv = rng.pick([0.01, 0.04, 0.1]) * (rho > 100 ? 0.01 : 1);
      const ans = rho * uv;
      return {
        prompt: md`In a turbulent ${rho > 100 ? "water" : "air"} flow ($\rho = ${rho}$ kg/m³) the measured velocity correlation is $\overline{u'v'} = -${fmt(uv, 3)}$ m²/s². What is the Reynolds shear stress $\tau_t = -\rho\overline{u'v'}$?`,
        answerLabel: "τ_t =",
        answer: { type: "numeric", value: ans, unit: "Pa", relTol: 0.01 },
        hints: ["Watch the two minus signs."],
        solution: [md`$\tau_t = -${rho}\times(-${fmt(uv, 3)}) = ${fmt(ans, 3)}$ Pa.`, "Positive: fluid moving up (v′ > 0) tends to be slow (u′ < 0), so the eddies carry momentum down towards the wall, just like a stress."],
        misconceptions: [{ value: -ans, errorType: "sign" as const, message: "−ρ times a negative correlation is positive." }],
      };
    },
  },
  {
    id: "rans-yplus",
    conceptId: "rans-modeling",
    kind: "standard",
    difficulty: 3,
    context: "first cell height for y⁺",
    alsoExercises: ["boundary-layer"],
    generate(rng) {
      const U = rng.pick([10, 20, 40]);
      const x = rng.pick([0.5, 1, 2]);
      const yp = rng.pick([1, 30]);
      const nu = 1.5e-5;
      const Rex = (U * x) / nu;
      const Cf = 0.0592 * Rex ** -0.2;
      const ut = U * Math.sqrt(Cf / 2);
      const ans = ((yp * nu) / ut) * 1e6;
      return {
        prompt: md`You're meshing a turbulent boundary layer in air ($\nu = 1.5\times10^{-5}$ m²/s) at $U = ${U}$ m/s, ${x} m from the leading edge. With $C_f = 0.0592\,Re_x^{-1/5}$, find the friction velocity $u_\tau = U\sqrt{C_f/2}$ and then the wall distance (in µm) of the first cell centre for $y^+ = u_\tau y/\nu = ${yp}$.`,
        answerLabel: "y (µm) =",
        answer: { type: "numeric", value: ans, relTol: 0.02 },
        hints: [md`$Re_x = Ux/\nu$, then $C_f$, then $u_\tau$, then $y = y^+\nu/u_\tau$.`],
        solution: [md`$Re_x = ${fmt(Rex, 3)}$, $C_f = ${fmt(Cf, 3)}$, $u_\tau = ${fmt(ut, 3)}$ m/s, $y = ${yp}(1.5\times10^{-5})/${fmt(ut, 3)} = ${fmt(ans, 3)}$ µm.`, yp === 1 ? "y⁺ ≈ 1 resolves the viscous sublayer (needed by low-Re models like k–ω SST without wall functions)." : "y⁺ ≈ 30 puts the first cell in the log layer, where wall functions apply."],
        misconceptions: [{ value: ((yp * nu) / U) * 1e6, errorType: "conceptual" as const, message: "y⁺ uses the friction velocity u_τ, not the free-stream speed U." }],
      };
    },
  },
  {
    id: "rans-concept",
    conceptId: "rans-modeling",
    kind: "conceptual",
    difficulty: 2,
    context: "the closure problem and model choice",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why do the Reynolds-averaged Navier–Stokes equations need a turbulence model?",
          options: ["Averaging creates new unknowns, the Reynolds stresses −ρ<u′ᵢu′ⱼ>, with no equation to determine them", "Averaging removes the pressure term", "The averaged equations are nonlinear", "The viscosity becomes unknown"],
          fb: ["Right: this is the closure problem. Every attempt to write equations for the stresses introduces higher-order correlations.", "Pressure stays (as the mean pressure).", "Nonlinearity is why the stresses appear, but it's the extra unknowns that need modelling.", "Molecular viscosity is known; the eddy viscosity is what we model."],
        },
        {
          prompt: "The Boussinesq hypothesis assumes that the Reynolds stresses are:",
          options: ["Proportional to the mean strain rate, through an eddy viscosity ν_t", "Zero near walls only", "Equal to the molecular viscous stresses", "Constant everywhere"],
          fb: ["Right: −<u′v′> = ν_t ∂ū/∂y in a shear flow. It makes turbulence act like extra (variable) viscosity.", "That's not the hypothesis.", "ν_t is usually far larger than ν and varies through the flow.", "ν_t varies from point to point; that's what k and ε (or ω) determine."],
        },
        {
          prompt: "Why is k–ω SST popular for external aerodynamics with adverse pressure gradients?",
          options: ["It uses k–ω near walls and k–ε in the free stream, with a stress limiter that improves separation prediction", "It needs no mesh near the wall", "It resolves all the eddies", "It is the cheapest model available"],
          fb: ["Right: Menter blended the strengths of both models and limited the eddy viscosity in adverse gradients, where standard k–ε delays separation.", "It actually wants y⁺ ≈ 1 near walls.", "That would be DNS.", "One-equation models such as Spalart–Allmaras are cheaper."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Averaging a nonlinear term leaves a correlation of fluctuations behind."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "rans-inlet",
    conceptId: "rans-modeling",
    kind: "transfer",
    difficulty: 3,
    context: "setting CFD inlet turbulence",
    alsoExercises: ["turbulence-intro"],
    generate(rng) {
      const U = rng.pick([5, 10, 20]);
      const I = rng.pick([0.01, 0.05, 0.1]);
      const D = rng.pick([0.05, 0.1, 0.2]);
      const l = 0.07 * D;
      const k = 1.5 * (I * U) ** 2;
      const ans = (0.09 ** 0.75 * k ** 1.5) / l;
      return {
        prompt: md`A CFD inlet is a duct of diameter $D = ${D}$ m with $U = ${U}$ m/s and turbulence intensity ${+(I * 100).toFixed(6)}%. Common practice: $k = \tfrac32(IU)^2$, length scale $\ell = 0.07D$, and $\varepsilon = C_\mu^{3/4}k^{3/2}/\ell$ with $C_\mu = 0.09$. What value of $\varepsilon$ should you enter?`,
        answerLabel: "ε =",
        answer: { type: "numeric", value: ans, unit: "m^2/s^3", relTol: 0.02 },
        hints: [md`$k = ${fmt(k, 3)}$ m²/s², $\ell = ${fmt(l, 3)}$ m, $C_\mu^{3/4} = 0.164$.`],
        solution: [md`$\varepsilon = 0.164(${fmt(k, 3)})^{1.5}/${fmt(l, 3)} = ${fmt(ans, 3)}$ m²/s³.`, "Inlet values are rough estimates; check the results aren't too sensitive to them (they usually matter little for wall-bounded flows, more for free shear flows)."],
        misconceptions: [{ value: (0.09 ** 0.75 * k ** 1.5) / D, errorType: "conceptual" as const, message: "The turbulence length scale is ℓ = 0.07D, not the full diameter." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "rans-modeling",
  minutes: 35,
  objective: "Derive the Reynolds stresses by averaging, explain the closure problem, and use eddy-viscosity models (k–ε, k–ω SST) and y⁺ sensibly in CFD.",
  stages: [
    {
      kind: "motivation",
      title: "Engineering turbulence on a budget",
      body: md`[[turbulence-intro|Resolving every eddy]] around a car or wing would need around $10^{15}$ grid points. Yet engineers run useful turbulent CFD on a laptop every day. The trick is to stop asking what the flow does at every instant and ask only for its **average**. That is RANS (Reynolds-Averaged Navier–Stokes), and it remains the industry workhorse.`,
    },
    {
      kind: "intuition",
      title: "Averaging leaves a footprint",
      body: md`Imagine averaging a gusty wind. The mean velocity is smooth, but the gusts don't simply vanish: an upward gust that carries slow air up and a downward gust that carries fast air down together move momentum, exactly like a stress.

So when you average the [[navier-stokes|Navier–Stokes equations]], you get the mean-flow equations plus an extra term, the **Reynolds stress**, made of averaged products of fluctuations like $\overline{u'v'}$. These are new unknowns. No exact equation closes the system, so we *model* them, most often by treating turbulence as a much larger, spatially varying viscosity.`,
      question: {
        type: "choice",
        prompt: "Fluctuations average to zero (u̅′ = 0). Why doesn't the product u′v′ average to zero too?",
        options: ["Because u′ and v′ are correlated: upward-moving fluid tends to be slower", "Because it's squared", "Because v′ is always positive", "It does average to zero"],
        explanation: "In a shear flow, v′ > 0 brings slow fluid up (u′ < 0) and v′ < 0 brings fast fluid down (u′ > 0), so <u′v′> < 0.",
      },
    },
    {
      kind: "formal",
      title: "RANS equations and eddy-viscosity models",
      body: md`Substituting $u_i = \bar u_i + u_i'$ into incompressible Navier–Stokes and averaging:
$$\rho\left(\frac{\partial\bar u_i}{\partial t} + \bar u_j\frac{\partial\bar u_i}{\partial x_j}\right) = -\frac{\partial\bar p}{\partial x_i} + \frac{\partial}{\partial x_j}\left(\mu\frac{\partial\bar u_i}{\partial x_j} - \rho\overline{u_i'u_j'}\right).$$
The **Reynolds stress tensor** $-\rho\overline{u_i'u_j'}$ adds six unknowns: the **closure problem**.

**Boussinesq hypothesis:** $-\overline{u_i'u_j'} = \nu_t\left(\dfrac{\partial\bar u_i}{\partial x_j} + \dfrac{\partial\bar u_j}{\partial x_i}\right) - \tfrac23k\,\delta_{ij}$.

| Model | Equations | $\nu_t$ | Typical use |
|---|---|---|---|
| Spalart–Allmaras | 1 ($\tilde\nu$) | from $\tilde\nu$ | external aero, attached flows |
| Standard k–ε | 2 | $C_\mu k^2/\varepsilon$, $C_\mu = 0.09$ | free shear flows, industrial; poor in adverse gradients |
| k–ω SST | 2 | $\approx k/\omega$, limited | wall-bounded flows, separation |
| Reynolds stress models | 7 | none (stresses solved) | strong swirl, anisotropy |

**Near the wall.** Wall units: $u_\tau = \sqrt{\tau_w/\rho}$, $y^+ = u_\tau y/\nu$. Viscous sublayer for $y^+ < 5$; log law $\bar u/u_\tau = \tfrac1\kappa\ln y^+ + 5.0$ for $y^+\gtrsim30$ ($\kappa = 0.41$). Either resolve the sublayer (first cell at $y^+\approx1$) or bridge it with **wall functions** (first cell at $30 < y^+ < 300$).`,
    },
    {
      kind: "visualize",
      title: "What averaging throws away",
      simId: "turbulence",
      params: { logRe: 5, I: 0.15, win: 5, view: 1 },
      intro: md`The same illustrative turbulent signal, this time with a long averaging window. The running average is what a RANS solver computes; everything around it is what the turbulence model has to account for.`,
      prediction: {
        type: "choice",
        prompt: "Shrink the averaging window T to 0.1. Does the 'mean' still look steady?",
        options: ["No: it follows the large eddies, so it's no longer a true mean", "Yes, it is identical", "It becomes exactly zero", "It becomes the rms value"],
        explanation: "RANS assumes an average over many large-eddy turnover times. With a short window you're partly resolving eddies: closer to what LES or URANS do.",
      },
      explore: md`Raise the intensity $I$: the readout for $k = \tfrac32u'^2$ grows with its square. That $k$ is exactly what a k–ε or k–ω model transports.`,
    },
    {
      kind: "worked",
      title: "Worked example: choosing first-cell height",
      problem: md`You'll use k–ω SST without wall functions for a car model at 30 m/s (air, $\nu = 1.5\times10^{-5}$ m²/s), about 2 m from the nose. Find the first cell height for $y^+ = 1$.`,
      steps: [
        { label: "Reynolds number", body: md`$Re_x = 30(2)/1.5\times10^{-5} = 4\times10^6$.` },
        { label: "Skin friction", body: md`$C_f = 0.0592(4\times10^6)^{-0.2} = 0.0592/20.9 = 0.00283$.` },
        { label: "Friction velocity", body: md`$u_\tau = 30\sqrt{0.00283/2} = 1.13$ m/s.` },
        { label: "Cell height", body: md`$y = y^+\nu/u_\tau = 1.5\times10^{-5}/1.13 = 13$ µm. With growth ratio ~1.2, about 25–30 prism layers reach the boundary-layer edge.` },
      ],
      takeaway: "Pick the wall treatment first; it sets the near-wall mesh.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "rans-nut" },
    { kind: "independent", title: "On your own", templateIds: ["rans-stress", "rans-yplus", "rans-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Where do Reynolds stresses come from, why must they be modelled, and how does an eddy-viscosity model close the equations?",
      keyIdeas: ["Decompose u = ū + u′ and time-average", "Nonlinear term leaves −ρ<u′ᵢu′ⱼ>: new unknowns (closure problem)", "Boussinesq: stresses ∝ mean strain via ν_t", "k–ε: ν_t = C_μ k²/ε; SST blends k–ω near wall and k–ε away", "Wall treatment: y⁺ ≈ 1 (resolve) or 30–300 (wall functions)"],
      modelAnswer: md`Splitting velocity into mean and fluctuation and averaging Navier–Stokes leaves the averaged product of fluctuations, $-\rho\overline{u_i'u_j'}$, which acts like an extra stress. Those six components have no exact equation: the closure problem. Eddy-viscosity models assume the stresses are proportional to the mean strain rate through $\nu_t$, then compute $\nu_t$ from transported turbulence quantities: $C_\mu k^2/\varepsilon$ in k–ε, or $k/\omega$ in k–ω SST, which handles walls and adverse pressure gradients better. Near walls you either resolve the viscous sublayer ($y^+\approx1$) or use wall functions with the first cell in the log layer.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The full [[cfd-workflow|CFD workflow]]: choose the model, mesh to the right $y^+$, set inlet $k$ and $\varepsilon$/$\omega$, check convergence.
- RANS models are discretised with the [[finite-volume|finite-volume method]] and solved with [[pressure-velocity-coupling|pressure–velocity coupling]].
- Their known weakness, predicting [[flow-separation|separation]], is why stall predictions need careful validation.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["rans-nut", "rans-yplus", "rans-inlet"], count: 3, pass: 2 / 3 },
  ],
};
