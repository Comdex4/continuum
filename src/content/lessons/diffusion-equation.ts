import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const sci = (v: number) => {
  const [m, e] = v.toExponential(1).split("e");
  return md`${m.replace(/\.0$/, "")}\times10^{${+e}}`;
};

export const templates: ProblemTemplate[] = [
  {
    id: "diff-timescale",
    conceptId: "diffusion-equation",
    kind: "standard",
    difficulty: 2,
    context: "diffusion time scale",
    generate(rng) {
      const v = rng.pick([
        { what: "heat through a steel plate", D: 1.2e-5, L: rng.pick([0.005, 0.01, 0.02]) },
        { what: "heat into a block of concrete", D: 7e-7, L: rng.pick([0.05, 0.1]) },
        { what: "dye through still water", D: 1e-9, L: rng.pick([0.001, 0.01]) },
      ]);
      const t = (v.L * v.L) / v.D;
      return {
        prompt: md`Estimate the time for ${v.what} to diffuse a distance $L = ${v.L}$ m, given a diffusivity $D = ${sci(v.D)}$ m²/s, using the scaling $t\sim L^2/D$.`,
        answerLabel: "t ≈",
        answer: { type: "numeric", value: t, unit: "s", relTol: 0.01 },
        hints: [md`Diffusion distance grows like $\sqrt{Dt}$, so $t\sim L^2/D$.`],
        solution: [md`$t\sim\dfrac{(${v.L})^2}{${v.D}} = ${fmt(t, 3)}$ s${t > 3600 ? md` $\approx ${fmt(t / 3600, 3)}$ h` : ""}.`, "Doubling the distance quadruples the time: diffusion is fast over short distances and hopeless over long ones."],
        misconceptions: [{ value: v.L / v.D, errorType: "conceptual", message: "Diffusion time scales with distance SQUARED: t ~ L²/D (check the units: L/D has units s/m)." }],
      };
    },
  },
  {
    id: "diff-ftcs-dt",
    conceptId: "diffusion-equation",
    kind: "standard",
    difficulty: 2,
    context: "explicit stability limit",
    generate(rng) {
      const D = rng.pick([1e-4, 2e-5, 1e-3]);
      const dx = rng.pick([0.001, 0.002, 0.005, 0.01]);
      const dt = (dx * dx) / (2 * D);
      return {
        prompt: md`The explicit FTCS scheme for $u_t = Du_{xx}$ is stable only if $\sigma = D\Delta t/\Delta x^2\le\tfrac12$. With $D = ${D}$ m²/s and $\Delta x = ${dx}$ m, what is the largest stable time step?`,
        answerLabel: "Δt_max =",
        answer: { type: "numeric", value: dt, unit: "s", relTol: 0.003 },
        hints: [md`$\Delta t\le\dfrac{\Delta x^2}{2D}$.`],
        solution: [md`$\Delta t_{\max} = \dfrac{(${dx})^2}{2\times${D}} = ${fmt(dt, 4)}$ s.`, "Halving Δx to resolve finer detail cuts the allowed Δt by 4: explicit diffusion gets expensive fast."],
        misconceptions: [
          { value: (dx * dx) / D, errorType: "algebraic", message: "The limit is σ ≤ ½, so Δt ≤ Δx²/(2D)." },
          { value: dx / (2 * D), errorType: "conceptual", message: "The diffusion limit involves Δx squared." },
        ],
      };
    },
  },
  {
    id: "diff-decay",
    conceptId: "diffusion-equation",
    kind: "standard",
    difficulty: 3,
    context: "decay of a wavy profile",
    generate(rng) {
      const D = rng.pick([1e-5, 2e-5, 1e-4]);
      const lam = rng.pick([0.01, 0.02, 0.05]);
      const t = rng.pick([1, 5, 10]);
      const k = (2 * Math.PI) / lam;
      const ratio = Math.exp(-D * k * k * t);
      return {
        prompt: md`A temperature ripple $\sin(2\pi x/\lambda)$ with wavelength $\lambda = ${lam}$ m diffuses with $D = ${D}$ m²/s. What fraction of its amplitude remains after ${t} s? (Each mode decays as $e^{-Dk^2t}$ with $k = 2\pi/\lambda$.)`,
        answerLabel: "fraction =",
        answer: { type: "numeric", value: ratio, relTol: 0.005, absTol: 1e-6 },
        hints: [md`$k = 2\pi/${lam} = ${fmt(k, 4)}$ m⁻¹.`, md`Exponent: $Dk^2t$.`],
        solution: [md`$Dk^2t = ${D}\times${fmt(k * k, 4)}\times${t} = ${fmt(D * k * k * t, 4)}$.`, md`Fraction $= e^{-${fmt(D * k * k * t, 4)}} = ${fmt(ratio, 4)}$.`],
        misconceptions: [{ value: Math.exp((-D * t) / (lam * lam)), errorType: "algebraic" as const, message: "Use k = 2π/λ: the factor (2π)² ≈ 39.5 matters." }].filter((m) => Math.abs(m.value - ratio) > 1e-6),
      };
    },
  },
  {
    id: "diff-concept",
    conceptId: "diffusion-equation",
    kind: "conceptual",
    difficulty: 2,
    context: "what diffusion does",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`In $u_t = Du_{xx}$, a point where the profile curves upward ($u_{xx} > 0$, a local dip) will:`,
          options: ["Rise, because it's lower than the average of its neighbours", "Fall further", "Stay the same", "Move sideways"],
          fb: ["Right: u_xx measures how far a point sits below its neighbours' average, so diffusion fills dips and flattens peaks.", "That would be anti-diffusion, which is unstable.", "Only straight-line profiles (u_xx = 0) stay put.", "Pure diffusion doesn't transport profiles sideways; that's advection."],
        },
        {
          prompt: "Viscosity in a fluid diffuses:",
          options: ["Momentum, with diffusivity ν = μ/ρ", "Mass", "Pressure", "Temperature only"],
          fb: ["Right: the viscous term ν∇²u in Navier–Stokes is a diffusion term for velocity.", "Mass diffusion is a separate process (Fick's law).", "Pressure isn't diffused; it's set by an elliptic constraint in incompressible flow.", "Thermal diffusivity is a different coefficient, α = k/(ρc)."],
        },
        {
          prompt: "Under diffusion with no sources and insulated or periodic boundaries, the total amount ∫u dx:",
          options: ["Stays constant", "Decays exponentially", "Grows", "Oscillates"],
          fb: ["Right: diffusion only moves the stuff around; it neither creates nor destroys it.", "The peaks decay, but the total is conserved.", "There are no sources.", "Diffusion is monotone: no oscillation."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`The second derivative compares a point with the average of its neighbours: $u_{xx}\approx\dfrac{u_{i+1} - 2u_i + u_{i-1}}{\Delta x^2}$.`],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "diff-viscous",
    conceptId: "diffusion-equation",
    kind: "transfer",
    difficulty: 3,
    context: "spin-down of a stirred cup",
    alsoExercises: ["viscosity"],
    generate(rng) {
      const v = rng.pick([
        { fluid: "water", nu: 1e-6 },
        { fluid: "olive oil", nu: 9e-5 },
        { fluid: "honey", nu: 7e-3 },
      ]);
      const L = rng.pick([0.03, 0.05, 0.08]);
      const t = (L * L) / v.nu;
      return {
        prompt: md`Momentum diffuses with the kinematic viscosity $\nu$. Estimate the time for viscous diffusion alone to spread a velocity disturbance across ${Math.round(L * 100)} cm of ${v.fluid} ($\nu = ${sci(v.nu)}$ m²/s), using $t\sim L^2/\nu$.`,
        answerLabel: "t ≈",
        answer: { type: "numeric", value: t, unit: "s", relTol: 0.01 },
        hints: [md`$t\sim L^2/\nu$ with $L$ in metres.`],
        solution: [md`$t\sim\dfrac{${L}^2}{${v.nu}} = ${fmt(t, 3)}$ s${t > 60 ? md` $\approx ${fmt(t / 60, 3)}$ min` : ""}.`, v.fluid === "water" ? "Water in a stirred cup actually stops much sooner: turbulence and boundary-layer effects transport momentum far faster than molecular viscosity." : "In viscous fluids molecular diffusion of momentum really is quick, so the flow stays orderly."],
        misconceptions: [{ value: L / v.nu, errorType: "conceptual", message: "Diffusion time goes as L²/ν; L/ν doesn't even have units of time." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "diffusion-equation",
  minutes: 40,
  objective: "Understand the diffusion equation as smoothing, use the L²/D time scale, and solve it numerically with an explicit scheme within its stability limit.",
  stages: [
    {
      kind: "motivation",
      title: "How things spread",
      body: md`Put a hot poker in a cold room, a drop of ink in water, or a moving plate next to still fluid. In each case something spreads out: heat, dye, momentum. The spreading has the same mathematical form, the **diffusion equation**, and the same characteristic signature: sharp features soften quickly, broad ones slowly, and the time to spread a distance $L$ grows like $L^2$.

In fluid dynamics viscosity is diffusion of momentum, so this equation sits inside Navier–Stokes. In CFD it's the friendliest PDE to solve, but it already shows the stability limits that govern every explicit solver.`,
    },
    {
      kind: "intuition",
      title: "Each point moves toward its neighbours' average",
      body: md`The second derivative $u_{xx}$ measures how much a point differs from the average of its neighbours:
$$u_{xx}\approx\frac{u_{i+1} - 2u_i + u_{i-1}}{\Delta x^2} = \frac{2}{\Delta x^2}\left(\frac{u_{i+1} + u_{i-1}}{2} - u_i\right).$$
The diffusion equation $u_t = Du_{xx}$ says: each point moves toward that average, at a rate proportional to the gap. Peaks sink, valleys fill, and the profile relaxes toward uniform.

Why $L^2$? Think of random walkers taking steps: after $n$ steps they've typically wandered $\sqrt n$ steps from where they started. Distance grows like $\sqrt{Dt}$, so time grows like $L^2/D$.`,
      question: {
        type: "choice",
        prompt: "Heat takes 10 s to soak through a 1 mm metal sheet. Roughly how long for a 1 cm sheet of the same metal?",
        options: ["1000 s", "100 s", "10 s", "1 s"],
        explanation: "Ten times the thickness → 10² = 100 times the time: about 1000 s.",
      },
    },
    {
      kind: "formal",
      title: "The equation and its solutions",
      body: md`$$\frac{\partial u}{\partial t} = D\frac{\partial^2u}{\partial x^2}\qquad\left(\text{in 3D: } u_t = D\nabla^2u\right)$$
It follows from a conservation law plus a flux proportional to the gradient: $u_t = -\partial q/\partial x$ with $q = -Du_x$ (Fourier's law for heat, Fick's law for mass, Newton's viscosity law for momentum).

**Exact solutions**
- Fourier mode: $\sin(kx)\,e^{-Dk^2t}$. Short wavelengths decay fastest.
- Spreading Gaussian from a point release of amount $M$: $u = \dfrac{M}{\sqrt{4\pi Dt}}e^{-x^2/4Dt}$, width $\sim\sqrt{2Dt}$.
- Time scale: $t\sim L^2/D$.

**Explicit FTCS scheme** (forward in time, centred in space):
$$u_i^{n+1} = u_i^n + \sigma\left(u_{i+1}^n - 2u_i^n + u_{i-1}^n\right),\qquad \sigma = \frac{D\Delta t}{\Delta x^2}.$$
It is **stable only if** $\sigma\le\tfrac12$; above that, the shortest wavelength on the grid is amplified each step and the solution explodes. Implicit schemes (backward Euler, Crank–Nicolson) are stable for any $\Delta t$ but require solving a linear system each step.

| Quantity | Diffusivity | Typical value |
|---|---|---|
| Heat in steel | $\alpha = k/\rho c$ | $1.2\times10^{-5}$ m²/s |
| Momentum in water | $\nu = \mu/\rho$ | $1.0\times10^{-6}$ m²/s |
| Momentum in air | $\nu$ | $1.5\times10^{-5}$ m²/s |`,
    },
    {
      kind: "visualize",
      title: "Find the stability limit",
      simId: "pde1d",
      params: { eq: 0, ic: 0, scheme: 0, N: 60, r: 0.4 },
      intro: md`Diffusion of a square pulse with the explicit FTCS scheme. The slider "Stability number" sets $\sigma = D\Delta t/\Delta x^2$, and with it the time step.`,
      prediction: {
        type: "choice",
        prompt: "Increase σ from 0.4 to 0.55. What happens?",
        options: ["A sawtooth wiggle appears at the grid scale and grows until the solution blows up", "The solution just becomes less accurate but stays smooth", "Diffusion speeds up physically", "Nothing: FTCS is always stable"],
        explanation: "For σ > ½ the amplification factor of the shortest (two-cell) wave exceeds 1 in magnitude, so round-off at that scale grows every step.",
      },
      explore: md`Try exactly 0.5: still stable, but the sharp edges ring briefly. Compare the Sine wave and the Gaussian at σ = 0.4: the error stays tiny because those profiles are smooth. Then double $N$: at the same σ, the time step drops by four.`,
    },
    {
      kind: "worked",
      title: "Worked example: FTCS by hand",
      problem: md`Grid values $u = (0, 0, 1, 0, 0)$, $\sigma = 0.25$. Take one FTCS step.`,
      steps: [
        { label: "Centre", body: md`$u_2^{1} = 1 + 0.25(0 - 2 + 0) = 0.5$.` },
        { label: "Neighbours", body: md`$u_1^{1} = 0 + 0.25(1 - 0 + 0) = 0.25$, and likewise $u_3^1 = 0.25$.` },
        { label: "Result", body: md`$(0, 0.25, 0.5, 0.25, 0)$: the spike has spread to its neighbours and the total (1) is conserved. With $\sigma = 0.75$ the centre would become $1 - 1.5 = -0.5$: negative, the first sign of instability.` },
      ],
      takeaway: "Each step passes a fraction σ of every value to each neighbour. If σ > ½, a point gives away more than it has, and the scheme goes unstable.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "diff-ftcs-dt" },
    { kind: "independent", title: "On your own", templateIds: ["diff-timescale", "diff-concept", "diff-decay"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What does the diffusion equation describe, why does diffusion time scale as L²/D, and what limits the explicit FTCS time step?",
      keyIdeas: ["uₜ = D uₓₓ: each point moves toward its neighbours' average", "Comes from conservation + flux ∝ −gradient", "Distance ~ √(Dt), so t ~ L²/D", "Short wavelengths decay fastest: e^(−Dk²t)", "FTCS stable only if σ = DΔt/Δx² ≤ ½"],
      modelAnswer: md`The diffusion equation $u_t = Du_{xx}$ comes from conservation plus a flux proportional to the negative gradient; it makes each point relax toward the average of its neighbours, so profiles smooth out and short wavelengths decay fastest, as $e^{-Dk^2t}$. Spreading behaves like a random walk, with distance growing as $\sqrt{Dt}$, so the time to diffuse a distance $L$ is about $L^2/D$. The explicit FTCS scheme is stable only when $\sigma = D\Delta t/\Delta x^2\le\tfrac12$, so refining the grid forces much smaller time steps.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The viscous term $\nu\nabla^2\mathbf u$ in [[navier-stokes|the Navier–Stokes equations]] is momentum diffusion; it shapes the [[boundary-layer]], whose thickness grows like $\sqrt{\nu x/U}$.
- [[stability-cfl|Stability analysis]] generalises the σ ≤ ½ argument to any scheme.
- The [[advection-equation]] is diffusion's counterpart: transport without spreading.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["diff-timescale", "diff-ftcs-dt", "diff-viscous"], count: 3, pass: 2 / 3 },
  ],
};
