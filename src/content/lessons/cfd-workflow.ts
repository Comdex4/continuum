import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "cfdw-order",
    conceptId: "cfd-workflow",
    kind: "standard",
    difficulty: 2,
    context: "observed order from three grids",
    generate(rng) {
      const p = rng.pick([1, 2]);
      const fx = rng.pick([0.5, 1.2, 3.0]);
      const C = rng.pick([0.02, 0.05, -0.04]);
      const h = 0.1;
      const f1 = fx + C * h ** p;
      const f2 = fx + C * (2 * h) ** p;
      const f3 = fx + C * (4 * h) ** p;
      const r1 = +f1.toFixed(6);
      const r2 = +f2.toFixed(6);
      const r3 = +f3.toFixed(6);
      const ans = Math.log((r3 - r2) / (r2 - r1)) / Math.log(2);
      return {
        prompt: md`A grid study with refinement ratio $r = 2$ gives a quantity of interest of $f_1 = ${r1}$ (fine), $f_2 = ${r2}$ (medium) and $f_3 = ${r3}$ (coarse). What is the observed order of accuracy $p = \dfrac{\ln\left[(f_3 - f_2)/(f_2 - f_1)\right]}{\ln r}$?`,
        answerLabel: "p =",
        answer: { type: "numeric", value: ans, relTol: 0.02 },
        hints: ["Take the ratio of successive differences first."],
        solution: [md`$\dfrac{f_3 - f_2}{f_2 - f_1} = \dfrac{${fmt(r3 - r2, 4)}}{${fmt(r2 - r1, 4)}} = ${fmt((r3 - r2) / (r2 - r1), 3)}$, so $p = \log_2(${fmt((r3 - r2) / (r2 - r1), 3)}) = ${fmt(ans, 3)}$.`, p === 2 ? "Matching the scheme's formal order (2) is evidence the grids are in the asymptotic range." : "Order 1: typical of first-order upwind convection, or of a second-order scheme degraded by something like a limiter or a poor boundary treatment."],
        misconceptions: [{ value: (r3 - r2) / (r2 - r1), errorType: "strategy" as const, message: "That's the ratio; take log base r of it." }].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "cfdw-richardson",
    conceptId: "cfd-workflow",
    kind: "standard",
    difficulty: 2,
    context: "Richardson extrapolation",
    generate(rng) {
      const f1 = rng.pick([0.3120, 1.0480, 2.6150]);
      const d = rng.pick([0.004, 0.012, -0.008]);
      const f2 = +(f1 + d).toFixed(4);
      const p = rng.pick([1, 2]);
      const ans = f1 + (f1 - f2) / (2 ** p - 1);
      return {
        prompt: md`Fine and medium grids ($r = 2$) give $f_1 = ${f1}$ and $f_2 = ${f2}$. The observed order is $p = ${p}$. Estimate the grid-independent value with Richardson extrapolation, $f_{ext} = f_1 + \dfrac{f_1 - f_2}{r^p - 1}$.`,
        answerLabel: "f_ext =",
        answer: { type: "numeric", value: ans, relTol: 2e-5 },
        hints: [md`$r^p - 1 = ${2 ** p - 1}$.`],
        solution: [md`$f_{ext} = ${f1} + \dfrac{${fmt(f1 - f2, 3)}}{${2 ** p - 1}} = ${fmt(ans, 6)}$.`, md`The fine-grid error estimate is $|f_1 - f_{ext}| = ${fmt(Math.abs(f1 - ans), 2)}$; the grid convergence index (GCI) adds a safety factor of 1.25 to this.`],
        misconceptions: [{ value: f1 - (f1 - f2) / (2 ** p - 1), errorType: "sign" as const, message: "Extrapolate AWAY from the coarse value: add (f₁ − f₂)/(r^p − 1)." }],
      };
    },
  },
  {
    id: "cfdw-cellpe",
    conceptId: "cfd-workflow",
    kind: "standard",
    difficulty: 2,
    context: "mesh needed for bounded central differencing",
    generate(rng) {
      const U = rng.pick([0.1, 0.5, 1]);
      const L = rng.pick([0.1, 0.2, 1]);
      const G = rng.pick([1e-3, 5e-3, 2e-2]);
      const Pe = (U * L) / G;
      const ans = Math.ceil(Pe / 2);
      return {
        prompt: md`A pollutant is transported along a 1D duct of length $L = ${L}$ m at $U = ${U}$ m/s with diffusivity $\Gamma = ${fmt(G, 2)}$ m²/s. Central differencing stays free of wiggles only if the cell Péclet number $U\Delta x/\Gamma\le2$. What is the minimum number of uniform cells?`,
        answerLabel: "N_min =",
        answer: { type: "numeric", value: ans, relTol: 0, absTol: 0.5 },
        hints: [md`$\Delta x = L/N\le2\Gamma/U$, so $N\ge Pe/2$ with $Pe = UL/\Gamma$.`],
        solution: [md`$Pe = ${fmt(Pe, 4)}$, $N\ge${fmt(Pe / 2, 4)}$, so $N_{min} = ${ans}$.`, "For high Péclet numbers this gets expensive, which is why codes default to upwind-biased or bounded high-resolution schemes and refine only where gradients are steep."],
        misconceptions: [{ value: Math.ceil(Pe), errorType: "conceptual" as const, message: "The limit is cell Pe ≤ 2, so N ≥ Pe/2." }].filter((m) => Math.abs(m.value - ans) > 0.5),
      };
    },
  },
  {
    id: "cfdw-concept",
    conceptId: "cfd-workflow",
    kind: "conceptual",
    difficulty: 2,
    context: "verification, validation and good practice",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "What is the difference between verification and validation?",
          options: ["Verification: are we solving the equations right (numerical error)? Validation: are we solving the right equations (agreement with experiment)?", "They mean the same thing", "Verification uses experiments; validation uses grid studies", "Validation is only needed for turbulent flows"],
          fb: ["Right: grid studies and code checks verify; comparison with trusted measurements validates the model (turbulence model, boundary conditions, physics).", "They answer different questions.", "That's backwards.", "Every model needs validation."],
        },
        {
          prompt: "Residuals have dropped by four orders of magnitude. Is the solution converged?",
          options: ["Not necessarily: also check that quantities of interest (drag, pressure drop) have stopped changing and that mass and energy balance", "Yes, always", "Only if the residuals reach exactly zero", "Residuals don't matter"],
          fb: ["Right: residuals measure equation imbalance, not answer accuracy; monitor the outputs you care about and global balances.", "Residual drop alone can be misleading, e.g. with poor scaling or oscillating outputs.", "Iterative solutions never reach exactly zero.", "They are one important indicator."],
        },
        {
          prompt: "Your simulated drag changes by 8% between the medium and fine mesh. What should you do?",
          options: ["Refine further (or locally where gradients are steep) until the change is small, then estimate the remaining error", "Report the fine-mesh value: it's the most accurate", "Switch to a coarser mesh to save time", "Change the turbulence model"],
          fb: ["Right: the solution isn't grid-independent yet; a third mesh lets you check the observed order and extrapolate.", "An 8% change suggests the fine mesh may still carry a similar error.", "That makes it worse.", "Model choice is a validation question; fix the numerical error first."],
        },
        {
          prompt: "Which boundary-condition set is typical for an external-aerodynamics simulation (a car or wing in open air)?",
          options: ["Velocity inlet upstream, pressure outlet downstream, no-slip walls on the body, far-field boundaries several body lengths away", "No-slip walls on all sides of a small box", "Pressure inlet and pressure outlet touching the body", "Periodic boundaries in all directions"],
          fb: ["Right: and check the domain is large enough that moving the far boundaries doesn't change the answer.", "Walls close to the body would confine the flow, like a tiny wind tunnel.", "Boundaries too close distort the pressure field.", "Periodicity suits repeating geometries, not an isolated body."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Separate numerical error from modelling error."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cfdw-drag",
    conceptId: "cfd-workflow",
    kind: "transfer",
    difficulty: 3,
    context: "drag from a mesh-convergence study",
    alsoExercises: ["lift-drag-coefficients"],
    generate(rng) {
      const cd1 = rng.pick([0.300, 0.285, 0.320]);
      const dd = rng.pick([0.008, 0.012]);
      const cd2 = +(cd1 + dd).toFixed(3);
      const V = rng.pick([25, 30, 35]);
      const A = rng.pick([2.0, 2.2]);
      const rho = 1.2;
      const cdx = cd1 + (cd1 - cd2) / 3;
      const ans = 0.5 * rho * V * V * A * cdx;
      return {
        prompt: md`A car simulation on fine and medium meshes ($r = 2$, observed order $p = 2$) gives drag coefficients $C_{D,1} = ${cd1}$ and $C_{D,2} = ${cd2}$. Extrapolate $C_D$, then find the drag force at ${V} m/s ($\rho = 1.2$ kg/m³, frontal area ${A} m²).`,
        answerLabel: "D =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.003 },
        hints: [md`$C_{D,ext} = C_{D,1} + (C_{D,1} - C_{D,2})/3$, then $D = \tfrac12\rho V^2AC_D$.`],
        solution: [md`$C_{D,ext} = ${cd1} - ${fmt(dd, 2)}/3 = ${fmt(cdx, 4)}$; $D = \tfrac12(1.2)(${V})^2(${A})(${fmt(cdx, 4)}) = ${fmt(ans, 4)}$ N.`, "Whether this matches the wind tunnel is a separate question (validation): the extrapolation only removes discretisation error."],
        misconceptions: [{ value: 0.5 * rho * V * V * A * cd1, errorType: "conceptual" as const, message: "That uses the fine-mesh C_D without extrapolating." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "cfd-workflow",
  minutes: 50,
  objective: "Plan and check a CFD study end to end: geometry, mesh, boundary conditions, models, solution, convergence, grid independence and validation.",
  stages: [
    {
      kind: "motivation",
      title: "Colourful fluid dynamics",
      body: md`CFD software will always produce a picture, and the picture always looks convincing. Whether it means anything depends on decisions made long before the solver starts and checks made after it stops. Engineers who trust CFD do so because of a disciplined workflow, not because of the code.`,
    },
    {
      kind: "intuition",
      title: "Every step adds an error you must control",
      body: md`Think of a CFD answer as the true answer plus several errors:
- **Modelling error**: the equations themselves are approximate (a [[rans-modeling|turbulence model]], an incompressibility assumption, a simplified geometry).
- **Discretisation error**: the mesh and schemes approximate those equations ([[finite-volume|finite volumes]], [[finite-differences|differences]]).
- **Iterative error**: the solver stopped before the equations were satisfied.
- **Input error**: wrong boundary conditions or fluid properties.

A good study shrinks the numerical errors until they're demonstrably small (**verification**), then compares with trusted measurements to judge the model (**validation**).`,
      question: {
        type: "choice",
        prompt: "Refining the mesh can reduce which error?",
        options: ["Discretisation error only", "Modelling error", "Input error", "All of them"],
        explanation: "A finer mesh solves the same (possibly wrong) equations more accurately. It can't fix a poor turbulence model or a wrong inlet velocity.",
      },
    },
    {
      kind: "formal",
      title: "The workflow and its checks",
      body: md`| Stage | Key decisions | Checks |
|---|---|---|
| 1. Define the question | Which outputs matter (drag, pressure drop, peak temperature)? | Required accuracy |
| 2. Geometry and domain | Simplifications, symmetry, domain size | Far boundaries don't affect results |
| 3. Mesh | Cell size, inflation layers, refinement zones | Quality (skewness, aspect ratio); $y^+$ suited to wall treatment |
| 4. Physics | Incompressible vs compressible, turbulence model, steady vs unsteady | Reynolds and Mach numbers justify choices |
| 5. Boundary conditions | Inlet velocity and turbulence, outlet pressure, walls | Consistent with the real system |
| 6. Numerics | Schemes (2nd-order upwind is a common default), solver (SIMPLE, PISO, coupled), $\Delta t$ | CFL, cell Péclet number |
| 7. Solve | Initialisation, under-relaxation | Residuals fall; monitored outputs flat; mass and energy balances close |
| 8. Verify | ≥ 3 systematically refined meshes | Observed order; Richardson extrapolation; GCI |
| 9. Validate | Compare with experiment or trusted data | Differences explained |

**Grid convergence** with refinement ratio $r$ and solutions $f_1$ (fine), $f_2$, $f_3$:
$$p = \frac{\ln\left[(f_3 - f_2)/(f_2 - f_1)\right]}{\ln r},\qquad f_{ext} = f_1 + \frac{f_1 - f_2}{r^p - 1},\qquad \text{GCI}_{fine} = 1.25\frac{|f_1 - f_2|/|f_1|}{r^p - 1}.$$

**Cost.** Refining by $r$ in 3D multiplies cells by $r^3$, and an explicit or time-accurate run also needs about $r$ times more steps: roughly $r^4$ overall.`,
    },
    {
      kind: "visualize",
      title: "A grid study you can run",
      simId: "convection-diffusion",
      params: { Pe: 20, N: 8, scheme: 0 },
      intro: md`A steady convection–diffusion problem with an exact answer: the right tool for verification. With 8 cells the cell Péclet number is 2.5 and the central scheme wiggles (red).`,
      prediction: {
        type: "choice",
        prompt: "Increase N to 20. What happens?",
        options: ["The wiggles disappear (P = 1) and the error falls along a slope of −2 on the convergence plot", "The wiggles get worse", "The error stays the same", "The scheme becomes first order"],
        explanation: "Once P ≤ 2 the central scheme is bounded, and in the asymptotic range its error falls like Δx²: the observed order readout approaches 2.",
      },
      explore: md`Switch to upwind: never wiggly, but the observed order is 1, and at high Pe the layer is badly smeared until the mesh is very fine. Raise Pe to 100 and see how many cells each scheme needs for 1% error.`,
    },
    {
      kind: "worked",
      title: "Worked example: is the pressure drop grid-independent?",
      problem: md`A pipe-bend simulation on three meshes (2.1M, 0.26M and 33k cells, so $r = 2$) gives pressure drops of 412.0, 418.4 and 444.0 Pa. Estimate the observed order, the extrapolated value and the fine-grid uncertainty.`,
      steps: [
        { label: "Observed order", body: md`$(444.0 - 418.4)/(418.4 - 412.0) = 25.6/6.4 = 4$, so $p = \log_24 = 2$: consistent with a second-order scheme.` },
        { label: "Extrapolate", body: md`$f_{ext} = 412.0 + (412.0 - 418.4)/3 = 409.9$ Pa.` },
        { label: "Uncertainty", body: md`$\text{GCI} = 1.25\times(6.4/412.0)/3 = 0.65\%$: report $412\pm3$ Pa (numerical uncertainty only).` },
        { label: "Cost check", body: md`Each refinement cost about 8× in cells. The medium mesh is within 2%, so it's fine for design sweeps, with the fine mesh kept for final numbers.` },
      ],
      takeaway: "Three meshes give an order, an extrapolated answer and an error bar.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cfdw-order" },
    { kind: "independent", title: "On your own", templateIds: ["cfdw-richardson", "cfdw-cellpe", "cfdw-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Outline the CFD workflow and explain how you would demonstrate that a result is trustworthy.",
      keyIdeas: ["Define outputs and accuracy first", "Mesh suited to physics (y⁺, refinement), BCs and domain size", "Converged: residuals + flat outputs + balances", "Verification: ≥ 3 meshes, observed order, Richardson/GCI", "Validation against experiment; modelling vs numerical error"],
      modelAnswer: md`Start from the question and the outputs that matter, then build the geometry and a domain large enough not to affect them, mesh it with refinement and wall layers suited to the turbulence model's $y^+$ needs, choose physics models and boundary conditions consistent with the real system, and pick schemes and time steps that respect CFL and Péclet limits. Run until residuals have dropped and the monitored outputs and mass balance have settled. Then verify: solve on at least three systematically refined meshes, compute the observed order, extrapolate and quote a GCI. Finally validate against experimental data, recognising that only this tests the model itself.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Applying the workflow to [[airfoil-lift|airfoils]] and [[lift-drag-coefficients|lift and drag]] prediction.
- [[compressible-flow|Compressible flows]] and [[shock-waves|shocks]] add their own meshing and scheme requirements.
- Every earlier topic feeds in: [[boundary-layer|boundary layers]] set the near-wall mesh, [[stability-cfl|stability]] sets the time step, [[pressure-velocity-coupling|coupling]] sets the solver.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cfdw-order", "cfdw-richardson", "cfdw-drag"], count: 3, pass: 2 / 3 },
  ],
};
