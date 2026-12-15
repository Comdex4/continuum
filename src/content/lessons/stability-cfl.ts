import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "cfl-dt",
    conceptId: "stability-cfl",
    kind: "standard",
    difficulty: 1,
    context: "largest stable time step for advection",
    generate(rng) {
      const dx = rng.pick([0.001, 0.005, 0.01]);
      const c = rng.pick([2, 10, 50]);
      const C = rng.pick([1, 0.8, 0.5]);
      const ans = ((C * dx) / c) * 1000;
      return {
        prompt: md`An explicit upwind scheme advects a pulse at speed $c = ${c}$ m/s on a grid with $\Delta x = ${+(dx * 1000).toFixed(6)}$ mm. If you run at Courant number $C = c\Delta t/\Delta x = ${C}$, what time step is that, in milliseconds?`,
        answerLabel: "Δt (ms) =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$\Delta t = C\Delta x/c$, with $\Delta x$ in metres.`],
        solution: [md`$\Delta t = ${C}\times${dx}/${c} = ${fmt(ans / 1000, 3)}$ s $= ${fmt(ans, 3)}$ ms.`],
        misconceptions: [{ value: ((C * c) / dx) * 1000, errorType: "algebraic" as const, message: "Rearrange C = cΔt/Δx for Δt: Δt = CΔx/c." }],
      };
    },
  },
  {
    id: "cfl-diffusion",
    conceptId: "stability-cfl",
    kind: "standard",
    difficulty: 2,
    context: "explicit diffusion step limit",
    generate(rng) {
      const D = rng.pick([1e-5, 1e-4, 1.4e-7]);
      const N = rng.pick([50, 100, 200]);
      const L = 0.1;
      const dx = L / N;
      const ans = (dx * dx) / (2 * D);
      return {
        prompt: md`Heat diffuses through a ${+(L * 100).toFixed(6)} cm slab ($D = ${fmt(D, 2)}$ m²/s), discretised into ${N} cells and solved with explicit FTCS, which needs $\sigma = D\Delta t/\Delta x^2\le\tfrac12$. What is the largest stable time step?`,
        answerLabel: "Δt_max =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`$\Delta x = ${L}/${N}$; $\Delta t\le\Delta x^2/(2D)$.`],
        solution: [md`$\Delta x = ${fmt(dx, 3)}$ m, $\Delta t_{max} = (${fmt(dx, 3)})^2/(2\times${fmt(D, 2)}) = ${fmt(ans, 3)}$ s.`, "Halving Δx cuts the allowed step by 4, so refining an explicit diffusion grid gets expensive fast; this is why implicit schemes are popular for diffusion."],
        misconceptions: [
          { value: dx / (2 * D), errorType: "algebraic" as const, message: "Diffusion's limit involves Δx SQUARED." },
          { value: (dx * dx) / D, errorType: "conceptual" as const, message: "The FTCS limit is σ ≤ ½, so divide by 2D." },
        ],
      };
    },
  },
  {
    id: "cfl-stiff",
    conceptId: "stability-cfl",
    kind: "standard",
    difficulty: 2,
    context: "Euler stability on a fast-decaying mode",
    generate(rng) {
      const lam = rng.pick([20, 50, 200, 1000]);
      const ans = 2 / lam;
      return {
        prompt: md`A system contains a mode that decays like $e^{-${lam}t}$ (eigenvalue $\lambda = -${lam}$ s⁻¹). What is the largest time step for which forward Euler stays stable?`,
        answerLabel: "Δt_max =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.005 },
        hints: [md`Stability needs $|1 + \lambda\Delta t|\le1$.`],
        solution: [md`$|1 - ${lam}\Delta t|\le1\Rightarrow\Delta t\le2/${lam} = ${fmt(ans, 3)}$ s.`, "Even after that mode has decayed to nothing, it still limits an explicit method's step: the signature of stiffness."],
        misconceptions: [{ value: 1 / lam, errorType: "conceptual" as const, message: "|1 + λΔt| ≤ 1 allows λΔt down to −2, so Δt ≤ 2/|λ|." }],
      };
    },
  },
  {
    id: "cfl-concept",
    conceptId: "stability-cfl",
    kind: "conceptual",
    difficulty: 2,
    context: "what the CFL condition means",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "What is the physical meaning of the CFL condition C = cΔt/Δx ≤ 1 for explicit advection?",
          options: ["In one step, information must not travel farther than the stencil can see (one cell)", "The time step must be smaller than the cell size", "The flow must be subsonic", "The grid must be uniform"],
          fb: ["Right: the numerical domain of dependence must contain the physical one, or the scheme can't possibly get the right answer.", "Δt and Δx have different units; it's their ratio with c that matters.", "It applies to any wave speed, sub- or supersonic.", "Non-uniform grids just use the smallest cell."],
        },
        {
          prompt: "Refining a 3D explicit-advection grid by 2× in every direction increases the computing cost by about:",
          options: ["16× (8× more cells, and the CFL condition halves Δt)", "8×", "2×", "4×"],
          fb: ["Right: cells grow as r³ and steps as r, so cost ∝ r⁴.", "That counts cells but forgets the smaller time step.", "Far more than that.", "It's r⁴, not r²."],
        },
        {
          prompt: "Von Neumann analysis checks stability by:",
          options: ["Substituting a Fourier mode u = Gⁿe^{ikx} and requiring |G| ≤ 1 for every wavenumber", "Running the code until it crashes", "Checking that the scheme conserves mass", "Computing the truncation error"],
          fb: ["Right: each Fourier mode is multiplied by an amplification factor G(k) per step; any |G| > 1 grows without bound.", "Analysis predicts it before running.", "Conservation and stability are different properties.", "Accuracy (consistency) is a separate question from stability."],
        },
        {
          prompt: "The Lax equivalence theorem says that, for a consistent linear scheme:",
          options: ["Stability is equivalent to convergence", "Stability guarantees conservation", "Higher order always means more stable", "Implicit schemes always converge faster"],
          fb: ["Right: consistency + stability ⇔ convergence. A consistent but unstable scheme is useless however small Δt is.", "Conservation is a separate property.", "Often the reverse: high-order explicit schemes can have tighter limits.", "Implicit schemes are more stable, not necessarily faster to converge."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about how far information travels in one time step, and what happens to each Fourier mode."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cfl-wing",
    conceptId: "stability-cfl",
    kind: "transfer",
    difficulty: 3,
    context: "time step for a transonic wing simulation",
    alsoExercises: ["advection-equation"],
    generate(rng) {
      const u = rng.pick([200, 250, 280]);
      const a = 300;
      const dx = rng.pick([1e-4, 5e-4, 1e-3]);
      const C = rng.pick([0.8, 1]);
      const ans = ((C * dx) / (u + a)) * 1e6;
      return {
        prompt: md`An explicit compressible-flow solver runs around a wing at $u = ${u}$ m/s where the speed of sound is $a = ${a}$ m/s. Information travels at up to $|u| + a$. The smallest cell near the leading edge is ${+(dx * 1000).toFixed(6)} mm. At $C = ${C}$, what is the largest time step, in microseconds?`,
        answerLabel: "Δt (µs) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$\Delta t = C\Delta x/(|u| + a)$.`],
        solution: [md`$\Delta t = ${C}\times${dx}/${u + a} = ${fmt(ans / 1e6, 3)}$ s $= ${fmt(ans, 3)}$ µs.`, "The smallest cell anywhere sets the global time step: one reason compressible codes use local time stepping or implicit methods to reach steady state."],
        misconceptions: [{ value: ((C * dx) / u) * 1e6, errorType: "conceptual" as const, message: "Sound waves travel at u + a relative to the grid; the fastest signal sets the limit." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "stability-cfl",
  minutes: 40,
  objective: "Explain why explicit schemes become unstable when the time step is too large, apply the CFL and diffusion limits, and choose explicit or implicit time stepping.",
  stages: [
    {
      kind: "motivation",
      title: "Why simulations explode",
      body: md`Every CFD engineer has seen it: a simulation runs fine for a while, then a few cells oscillate, the values double each step, and within seconds the solver reports NaN. Usually nothing is wrong with the physics or the code. The time step was too large for the grid. The rule that sets the limit, named after Courant, Friedrichs and Lewy (1928), governs the cost of almost every explicit simulation.`,
    },
    {
      kind: "intuition",
      title: "Information can't skip cells",
      body: md`In [[advection-equation|advection]] $u_t + cu_x = 0$, a feature moves a distance $c\Delta t$ per step. An explicit scheme updates each cell only from its immediate neighbours. If $c\Delta t > \Delta x$, the feature that should arrive in a cell comes from *two* cells upstream, which the stencil never looks at. The scheme is trying to compute something it has no information about, and errors grow instead of decaying.

[[diffusion-equation|Diffusion]] is stricter: spreading over a distance $\Delta x$ takes time $\sim\Delta x^2/D$, so the limit tightens with the *square* of the cell size.`,
      question: {
        type: "choice",
        prompt: "You halve Δx in an explicit diffusion simulation. By what factor must Δt shrink?",
        options: ["4", "2", "1 (no change)", "8"],
        explanation: "Δt ≤ Δx²/(2D): halving Δx quarters the allowed step.",
      },
    },
    {
      kind: "formal",
      title: "Stability limits",
      body: md`**Von Neumann analysis.** Insert a Fourier mode $u_j^n = G^ne^{ikj\Delta x}$ into the scheme; stability requires $|G(k)|\le1$ for all $k$.

| Scheme | Equation | Amplification $G$ | Stable when |
|---|---|---|---|
| Upwind | $u_t + cu_x = 0$ | $1 - C(1 - e^{-i\theta})$ | $0\le C\le1$ |
| FTCS (central) | $u_t + cu_x = 0$ | $1 - iC\sin\theta$ | never |
| Lax–Wendroff | $u_t + cu_x = 0$ | $1 - iC\sin\theta - C^2(1 - \cos\theta)$ | $|C|\le1$ |
| FTCS | $u_t = Du_{xx}$ | $1 - 4\sigma\sin^2(\theta/2)$ | $\sigma\le\tfrac12$ |

with $C = c\Delta t/\Delta x$, $\sigma = D\Delta t/\Delta x^2$, $\theta = k\Delta x$.

**CFL condition** (necessary for any explicit scheme): the numerical domain of dependence must include the physical one. For compressible flow the fastest signal is $|u| + a$, so $\Delta t\le C_{max}\,\Delta x/(|u| + a)$.

**Lax equivalence theorem.** For a consistent linear scheme, *stable* ⇔ *convergent*.

**Implicit schemes** (e.g. backward Euler in time) are unconditionally stable for these linear problems: the step is then chosen for accuracy, not stability, at the price of solving a linear system each step.`,
    },
    {
      kind: "visualize",
      title: "Crossing the CFL limit",
      simId: "pde1d",
      params: { eq: 1, ic: 0, scheme: 0, N: 100, r: 0.9 },
      intro: md`Upwind advection of a square pulse at Courant number $C = 0.9$. The white curve is the exact solution.`,
      prediction: {
        type: "choice",
        prompt: "Set the stability number to 1.1. What happens?",
        options: ["High-frequency wiggles appear and grow until the solution blows up", "The pulse moves faster but stays clean", "The pulse just becomes more smeared", "Nothing: C only affects speed"],
        explanation: "|G| > 1 for the shortest wavelengths when C > 1, and those modes grow geometrically every step.",
      },
      explore: md`Set $C = 1$ exactly: upwind becomes a perfect shift, with no smearing at all. Then try diffusion and push $\sigma$ just past 0.5.`,
    },
    {
      kind: "worked",
      title: "Worked example: von Neumann analysis of upwind",
      problem: md`Show that upwind, $u_j^{n+1} = u_j^n - C(u_j^n - u_{j-1}^n)$, is stable only for $0\le C\le1$.`,
      steps: [
        { label: "Substitute a Fourier mode", body: md`$G = 1 - C(1 - e^{-i\theta}) = (1 - C + C\cos\theta) - iC\sin\theta$.` },
        { label: "Magnitude squared", body: md`$|G|^2 = (1 - C)^2 + 2C(1 - C)\cos\theta + C^2 = 1 - 2C(1 - C)(1 - \cos\theta)$.` },
        { label: "Require |G| ≤ 1", body: md`Since $1 - \cos\theta\ge0$, we need $C(1 - C)\ge0$, i.e. $0\le C\le1$.` },
        { label: "Interpret", body: md`The worst mode is $\theta = \pi$ (the grid-scale zigzag), where $G = 1 - 2C$: it grows once $C > 1$. That's the sawtooth you see just before a blow-up.` },
      ],
      takeaway: "Instability shows up first in the shortest wavelengths the grid can hold.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cfl-dt" },
    { kind: "independent", title: "On your own", templateIds: ["cfl-diffusion", "cfl-stiff", "cfl-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the CFL and diffusion stability limits, explain why they exist, and say when you would choose an implicit scheme instead.",
      keyIdeas: ["C = cΔt/Δx ≤ 1 for explicit advection", "Domain of dependence argument", "σ = DΔt/Δx² ≤ ½ for FTCS diffusion", "Von Neumann: |G(k)| ≤ 1 for all modes", "Implicit: unconditionally stable, needs a linear solve; good for stiff/diffusive problems"],
      modelAnswer: md`An explicit scheme gets information only from neighbouring cells, so a signal must not cross more than one cell per step: $C = c\Delta t/\Delta x\le1$ (with $c = |u| + a$ in compressible flow). Diffusion spreads over $\Delta x$ in time $\Delta x^2/D$, giving $\sigma\le\tfrac12$ for FTCS, which tightens quadratically with refinement. Von Neumann analysis makes this precise: every Fourier mode's amplification factor must satisfy $|G|\le1$. When the stable step is far smaller than accuracy needs (fine grids, diffusion, stiff terms), an implicit scheme lets you take large steps at the cost of a linear solve per step.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[finite-volume|Finite-volume]] codes report the maximum Courant number every step.
- Incompressible solvers using [[pressure-velocity-coupling|projection]] treat pressure implicitly, removing the sound-speed limit.
- The cost estimates here drive meshing decisions in the [[cfd-workflow|CFD workflow]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cfl-dt", "cfl-diffusion", "cfl-wing"], count: 3, pass: 2 / 3 },
  ],
};
