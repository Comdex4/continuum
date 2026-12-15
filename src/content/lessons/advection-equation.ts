import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "adv-solution",
    conceptId: "advection-equation",
    kind: "standard",
    difficulty: 1,
    context: "where the pulse goes",
    generate(rng) {
      const c = rng.pick([0.5, 2, 3, -1.5]);
      const x0 = rng.pick([1, 2, 5]);
      const t = rng.pick([2, 3, 4]);
      const x = x0 + c * t;
      return {
        prompt: md`A concentration pulse peaked at $x = ${x0}$ m at $t = 0$ obeys $\dfrac{\partial u}{\partial t} + (${c})\dfrac{\partial u}{\partial x} = 0$ ($c$ in m/s). Where is the peak at $t = ${t}$ s?`,
        answerLabel: "x_peak =",
        answer: { type: "numeric", value: x, unit: "m", absTol: 1e-6 },
        hints: [md`The exact solution is $u(x, t) = u_0(x - ct)$: the profile translates at speed $c$.`],
        solution: [md`$x = x_0 + ct = ${x0} + (${c})(${t}) = ${x}$ m.`],
        misconceptions: [{ value: x0 - c * t, errorType: "sign", message: "u₀(x − ct) moves in the +c direction: the peak is at x₀ + ct." }],
      };
    },
  },
  {
    id: "adv-cfl",
    conceptId: "advection-equation",
    kind: "standard",
    difficulty: 2,
    context: "Courant number limit",
    generate(rng) {
      const c = rng.pick([10, 50, 200, 340]);
      const dx = rng.pick([0.01, 0.05, 0.1, 0.5]);
      const Cmax = rng.pick([1, 0.8, 0.5]);
      const dt = (Cmax * dx) / c;
      return {
        prompt: md`An explicit upwind solver for $u_t + cu_x = 0$ with $c = ${c}$ m/s and $\Delta x = ${dx}$ m must keep the Courant number $C = c\Delta t/\Delta x\le${Cmax}$. What is the largest time step?`,
        answerLabel: "Δt_max =",
        answer: { type: "numeric", value: dt, unit: "s", relTol: 0.003 },
        hints: [md`$\Delta t\le C_{\max}\,\Delta x/c$.`],
        solution: [md`$\Delta t_{\max} = ${Cmax}\times${dx}/${c} = ${fmt(dt, 4)}$ s.`, "Physically: in one step the wave must not travel further than one cell, or the scheme can't 'see' where information came from."],
        misconceptions: [{ value: (Cmax * c) / dx, errorType: "algebraic", message: "C = cΔt/Δx, so Δt = CΔx/c (check the units: c/Δx is 1/s, not s)." }],
      };
    },
  },
  {
    id: "adv-upwind",
    conceptId: "advection-equation",
    kind: "standard",
    difficulty: 2,
    context: "one upwind update",
    generate(rng) {
      const um = rng.pick([0, 1, 2, 4]);
      const ui = rng.pick([3, 5, 6]);
      const up = rng.pick([0, 2, 7]);
      const C = rng.pick([0.2, 0.5, 0.8]);
      const ans = ui - C * (ui - um);
      return {
        prompt: md`Flow is in the $+x$ direction. With Courant number $C = ${C}$ and grid values $u_{i-1} = ${um}$, $u_i = ${ui}$, $u_{i+1} = ${up}$, compute the first-order upwind update $u_i^{n+1}$.`,
        answerLabel: "u_i^{n+1} =",
        answer: { type: "numeric", value: ans, relTol: 0.0005, absTol: 1e-9 },
        hints: [md`Upwind for $c > 0$ uses the point the flow comes FROM: $u_i^{n+1} = u_i - C(u_i - u_{i-1})$.`],
        solution: [md`$${ui} - ${C}(${ui} - ${um}) = ${fmt(ans, 4)}$.`, "Equivalently it's a weighted average (1 − C)uᵢ + C uᵢ₋₁: a value between its two inputs, which is why upwind never creates new wiggles when C ≤ 1."],
        misconceptions: [{ value: ui - C * (up - ui), errorType: "conceptual" as const, message: "That differences on the downstream side: for flow in +x, information comes from i − 1." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "adv-concept",
    conceptId: "advection-equation",
    kind: "conceptual",
    difficulty: 2,
    context: "behaviour of schemes",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A square pulse is advected with the first-order upwind scheme (C = 0.5). Compared with the exact solution, the numerical pulse:",
          options: ["Is smeared out, as if there were extra diffusion", "Develops growing oscillations", "Is exactly right", "Travels at the wrong speed but keeps its shape"],
          fb: ["Right: upwind's truncation error acts like a diffusion term (numerical diffusion) of size ~cΔx(1 − C)/2.", "That's the centred FTCS scheme, which is unconditionally unstable for advection.", "Only at C = 1 does upwind reproduce the exact shift.", "The pulse's centre moves at the right speed; it's the shape that suffers."],
        },
        {
          prompt: "The centred (FTCS) scheme for the advection equation:",
          options: ["Is unstable for every time step", "Is stable if C ≤ 1", "Is the most accurate choice", "Is stable if C ≤ ½"],
          fb: ["Right: its amplification factor has magnitude √(1 + C² sin²θ) > 1 for every mode.", "That's upwind and Lax–Wendroff.", "It's not even stable.", "That's the diffusion limit, for a different scheme."],
        },
        {
          prompt: md`Along the lines $x - ct = \text{const}$ (characteristics), the solution of $u_t + cu_x = 0$ is:`,
          options: ["Constant", "Zero", "Growing linearly", "Decaying exponentially"],
          fb: ["Right: an observer moving at speed c sees no change: du/dt along x = x₀ + ct is u_t + c u_x = 0.", "Only if it started at zero.", "Nothing drives growth.", "There's no decay term."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Information travels with the flow at speed c."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "adv-pollutant",
    conceptId: "advection-equation",
    kind: "transfer",
    difficulty: 2,
    context: "a spill travelling down a river",
    alsoExercises: ["kinematics", "units-dimensions"],
    generate(rng) {
      const U = rng.pick([0.4, 0.8, 1.2, 1.5]);
      const L = rng.pick([5, 12, 20, 36]);
      const hours = (L * 1000) / U / 3600;
      return {
        prompt: md`A chemical spill enters a river that flows at ${U} m/s. Treating the slug as advected without spreading ($u_t + Uu_x = 0$), how many hours until it reaches a water intake ${L} km downstream?`,
        answerLabel: "t =",
        answer: { type: "numeric", value: hours, unit: "h", relTol: 0.005 },
        hints: ["The slug travels at the flow speed: t = L/U.", "Convert km to m and seconds to hours."],
        solution: [md`$t = \dfrac{${L}\,000\text{ m}}{${U}\text{ m/s}} = ${fmt((L * 1000) / U, 4)}$ s $= ${fmt(hours, 3)}$ h.`, "In reality turbulent mixing also spreads the slug (advection–diffusion), so it arrives earlier and lingers longer, at lower peak concentration."],
        misconceptions: [
          { value: L / U, errorType: "unit", message: "Convert kilometres to metres and seconds to hours before dividing." },
          { value: (L * 1000) / U / 60, errorType: "unit", message: "That's minutes: divide by 3600 for hours." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "advection-equation",
  minutes: 40,
  objective: "Solve the linear advection equation exactly along characteristics, and discretise it with upwind and Lax–Wendroff schemes within the CFL limit.",
  stages: [
    {
      kind: "motivation",
      title: "Carried along by the flow",
      body: md`Smoke drifts downwind. A warm patch of water flows downstream. A pressure pulse races along a pipe. In each case a quantity is **carried** by a flow: it moves without (ideally) changing shape. That's advection, and in fluid dynamics it's everywhere: the $(\mathbf u\cdot\nabla)\mathbf u$ term in Navier–Stokes is the flow advecting its own momentum.

The exact solution is trivially simple: slide the profile along. Yet getting a computer to do this without smearing or wiggling turns out to be one of the central difficulties of CFD.`,
    },
    {
      kind: "intuition",
      title: "Ride along with the flow",
      body: md`Imagine riding a raft at the flow speed $c$. From the raft, the concentration you see never changes: you're moving with the stuff. Mathematically, the rate of change seen by a moving observer is $u_t + cu_x$, and the advection equation says it's zero.

So the profile at time $t$ is the initial profile shifted by $ct$: $u(x, t) = u_0(x - ct)$. The lines $x - ct = \text{const}$ along which values are carried are called **characteristics**.

**Numerically**, a grid point must take its new value from where the flow is coming *from*. Use the upstream neighbour (**upwind**) and the scheme is stable, though it smears sharp edges. Use both neighbours symmetrically (centred differences) and, surprisingly, it blows up for any time step.`,
      question: {
        type: "choice",
        prompt: md`For $u_t + 2u_x = 0$, the value at $x = 5$, $t = 1$ equals the initial value at:`,
        options: ["x = 3", "x = 7", "x = 5", "x = 2.5"],
        explanation: "u(5, 1) = u₀(5 − 2·1) = u₀(3): the value has travelled 2 units to the right.",
      },
    },
    {
      kind: "formal",
      title: "Exact solution and schemes",
      body: md`$$\frac{\partial u}{\partial t} + c\frac{\partial u}{\partial x} = 0,\qquad u(x, 0) = u_0(x)\ \Rightarrow\ u(x, t) = u_0(x - ct).$$

With Courant number $C = c\Delta t/\Delta x$ (take $c > 0$):

| Scheme | Update | Accuracy | Stability |
|---|---|---|---|
| Upwind | $u_i - C(u_i - u_{i-1})$ | 1st order, diffusive | $0\le C\le1$ |
| Centred (FTCS) | $u_i - \tfrac C2(u_{i+1} - u_{i-1})$ | — | never |
| Lax–Wendroff | $u_i - \tfrac C2(u_{i+1} - u_{i-1}) + \tfrac{C^2}{2}(u_{i+1} - 2u_i + u_{i-1})$ | 2nd order, dispersive | $\lvert C\rvert\le1$ |

**The CFL condition** (Courant–Friedrichs–Lewy): an explicit scheme's stencil must contain the physical domain of dependence, so in one step information may not travel further than the stencil reaches: $|C|\le1$ here.

**Godunov's theorem**: no linear scheme can be both higher than first-order accurate and free of new oscillations. Modern CFD uses nonlinear *limiters* to get sharpness without wiggles.`,
    },
    {
      kind: "visualize",
      title: "Smear, wiggle or explode",
      simId: "pde1d",
      params: { eq: 1, ic: 0, scheme: 0, N: 60, r: 0.5 },
      intro: md`A square pulse advected around a periodic domain. White dashed: exact. Amber: the numerical scheme you choose.`,
      prediction: {
        type: "choice",
        prompt: "Switch the scheme from Upwind to Lax–Wendroff (same C = 0.5). What will you see?",
        options: ["Sharper edges, but ripples behind each jump", "Even more smearing", "An exact square pulse", "Immediate blow-up"],
        explanation: "Lax–Wendroff is second order, so it smears less, but its dispersive error makes short wavelengths lag and leaves ripples near discontinuities.",
      },
      explore: md`Set the scheme to Upwind and $C = 1$: the pulse moves exactly one cell per step and stays perfect. Push $C$ to 1.1: unstable. Try Central (FTCS) at any $C$: watch it blow up. Finally compare the schemes on the smooth Gaussian, where Lax–Wendroff's second-order accuracy really shines.`,
    },
    {
      kind: "worked",
      title: "Worked example: numerical diffusion",
      problem: md`Show that first-order upwind behaves like the advection–diffusion equation with an extra diffusivity.`,
      steps: [
        { label: "Taylor-expand", body: md`$u_i - u_{i-1} = \Delta x\,u_x - \tfrac{\Delta x^2}{2}u_{xx} + \ldots$ and $u_i^{n+1} - u_i^n = \Delta t\,u_t + \tfrac{\Delta t^2}{2}u_{tt} + \ldots$` },
        { label: "Substitute", body: md`The scheme becomes $u_t + cu_x = \tfrac{c\Delta x}{2}u_{xx} - \tfrac{\Delta t}{2}u_{tt} + \ldots$, and with $u_{tt} = c^2u_{xx}$: $u_t + cu_x = D_{\text{num}}u_{xx}$.` },
        { label: "Result", body: md`$D_{\text{num}} = \dfrac{c\Delta x}{2}(1 - C)$. It vanishes at $C = 1$ and shrinks with $\Delta x$, but on coarse grids it can swamp real physical diffusion.` },
      ],
      takeaway: "Truncation error isn't just 'error': it adds terms to the equation the computer actually solves. Upwind adds diffusion; Lax–Wendroff adds dispersion.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "adv-upwind" },
    { kind: "independent", title: "On your own", templateIds: ["adv-solution", "adv-cfl", "adv-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is the exact solution of the advection equation, why must numerical schemes use upwind information, and what does the CFL condition say?",
      keyIdeas: ["u(x, t) = u₀(x − ct): profile translates at speed c", "Constant along characteristics x − ct", "Upwind: take information from where flow comes from; stable for C ≤ 1, diffusive", "Centred FTCS always unstable; Lax–Wendroff 2nd order but wiggly", "CFL: C = cΔt/Δx ≤ 1, info can't skip cells"],
      modelAnswer: md`The advection equation $u_t + cu_x = 0$ just translates the initial profile: $u = u_0(x - ct)$, constant along the characteristics $x - ct = $ const. A numerical scheme must take information from the upstream side: first-order upwind is stable for Courant numbers $C = c\Delta t/\Delta x\le1$ but smears profiles (numerical diffusion); the centred scheme is unstable for every step; Lax–Wendroff is second order but adds ripples. The CFL condition says the scheme's stencil must cover the distance information travels in one step, so $C\le1$ here.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[material-derivative]] $D/Dt = \partial_t + \mathbf u\cdot\nabla$ is the advection operator in 3D.
- [[stability-cfl|CFL stability]] constrains every explicit compressible-flow solver, and [[shock-waves]] are captured with upwind-based schemes.
- [[finite-volume|Finite-volume]] codes compute fluxes at cell faces from upwinded, limited reconstructions.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["adv-solution", "adv-cfl", "adv-pollutant"], count: 3, pass: 2 / 3 },
  ],
};
