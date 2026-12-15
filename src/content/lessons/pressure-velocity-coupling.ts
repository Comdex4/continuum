import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "pv-correct",
    conceptId: "pressure-velocity-coupling",
    kind: "standard",
    difficulty: 2,
    context: "correcting a face velocity",
    generate(rng) {
      const us = rng.pick([1.2, 0.8, 2.0]);
      const dp = rng.pick([50, 100, -80]);
      const rho = 1000;
      const dt = rng.pick([0.01, 0.02]);
      const dx = rng.pick([0.01, 0.02]);
      const ans = us - ((dt / rho) * dp) / dx;
      return {
        prompt: md`In a projection method for water ($\rho = 1000$ kg/m³), the predicted velocity at a face is $u^* = ${us}$ m/s. The pressure solve gives $p_E - p_P = ${dp}$ Pa across the face, with $\Delta x = ${dx}$ m and $\Delta t = ${dt}$ s. Using $u = u^* - \dfrac{\Delta t}{\rho}\dfrac{p_E - p_P}{\Delta x}$, what is the corrected velocity?`,
        answerLabel: "u =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.002 },
        hints: [md`Compute the pressure gradient first: $(p_E - p_P)/\Delta x$.`],
        solution: [md`$\dfrac{\Delta t}{\rho}\dfrac{\Delta p}{\Delta x} = \dfrac{${dt}}{1000}\cdot\dfrac{${dp}}{${dx}} = ${fmt((dt / rho) * (dp / dx), 3)}$ m/s, so $u = ${fmt(ans, 4)}$ m/s.`, "Higher pressure downstream pushes back on the flow, slowing it: pressure acts to remove the excess that would pile up in a cell."],
        misconceptions: [{ value: us + ((dt / rho) * dp) / dx, errorType: "sign" as const, message: "Flow accelerates DOWN the pressure gradient: subtract (Δt/ρ)∂p/∂x." }],
      };
    },
  },
  {
    id: "pv-div",
    conceptId: "pressure-velocity-coupling",
    kind: "standard",
    difficulty: 1,
    context: "discrete divergence of a cell",
    generate(rng) {
      const h = rng.pick([0.1, 0.05]);
      const ue = rng.pick([1.2, 1.5]);
      const uw = rng.pick([1.0, 0.9]);
      const vn = rng.pick([0.3, 0.5]);
      const vs = rng.pick([0.25, 0.65]);
      const ans = (ue - uw + vn - vs) / h;
      return {
        prompt: md`A square cell of side $h = ${h}$ m on a staggered grid has face velocities $u_e = ${ue}$, $u_w = ${uw}$, $v_n = ${vn}$, $v_s = ${vs}$ m/s (positive in $+x$ and $+y$). What is its discrete divergence $(u_e - u_w + v_n - v_s)/h$?`,
        answerLabel: "∇·u =",
        answer: { type: "numeric", value: ans, unit: "s^-1", relTol: 0.005, absTol: 1e-9 },
        hints: ["Net outflow per unit area, divided by the cell size."],
        solution: [md`$(${ue} - ${uw} + ${vn} - ${vs})/${h} = ${fmt(ans, 4)}$ s⁻¹. ${ans > 0 ? "Positive: more fluid leaves than enters, which is impossible for an incompressible fluid." : "Negative: fluid would pile up in the cell."} The pressure correction must drive this to zero.`],
        misconceptions: [{ value: ue - uw + vn - vs, errorType: "unit" as const, message: "Divide the net velocity difference by the cell size h." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "pv-jacobi",
    conceptId: "pressure-velocity-coupling",
    kind: "estimation",
    difficulty: 3,
    context: "how slowly Jacobi iteration converges",
    generate(rng) {
      const N = rng.pick([32, 64, 128]);
      const tol = rng.pick([1e-3, 1e-6]);
      const h = 1 / N;
      const ans = (2 * Math.log(1 / tol)) / (Math.PI * Math.PI * h * h);
      return {
        prompt: md`For the 2D pressure Poisson equation on an $N\times N$ grid ($h = 1/N$), Jacobi iteration reduces the error by about a factor $1 - \tfrac{\pi^2h^2}{2}$ per sweep. Estimate how many sweeps are needed on a ${N} × ${N} grid to reduce the error by a factor of $${fmt(tol, 1)}$.`,
        answerLabel: "Sweeps ≈",
        answer: { type: "numeric", value: ans, relTol: 0.05 },
        hints: [md`Solve $(1 - \pi^2h^2/2)^k = ${fmt(tol, 1)}$ using $\ln(1 - x)\approx -x$: $k\approx\dfrac{2\ln(1/\text{tol})}{\pi^2h^2}$.`],
        solution: [md`$k\approx\dfrac{2\ln(${fmt(1 / tol, 1)})}{\pi^2/${N * N}} = ${fmt(ans, 3)}$ sweeps.`, "Sweeps grow like N²: doubling the resolution quadruples the work per unit of accuracy. That's why real codes use multigrid or Krylov solvers, whose cost grows roughly linearly with the number of cells."],
        misconceptions: [{ value: ans / 2, errorType: "conceptual" as const, message: "That would be Gauss–Seidel, which converges about twice as fast as Jacobi." }],
      };
    },
  },
  {
    id: "pv-concept",
    conceptId: "pressure-velocity-coupling",
    kind: "conceptual",
    difficulty: 3,
    context: "the role of pressure in incompressible flow",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In incompressible flow there is no equation of state linking pressure to density. What determines the pressure?",
          options: ["Whatever pressure field makes the velocity satisfy ∇·u = 0: pressure acts as a Lagrange multiplier for continuity", "The ideal gas law", "The temperature", "Bernoulli's equation everywhere"],
          fb: ["Right: taking the divergence of the momentum equation gives a Poisson equation for p whose source is set by the velocity field.", "Density is constant, so p = ρRT can't fix p.", "Temperature doesn't enter the incompressible momentum equation.", "Bernoulli holds only along streamlines in inviscid, steady flow."],
        },
        {
          prompt: "Storing pressure and velocity at the same points with central differences can produce a 'checkerboard' pressure field. Why?",
          options: ["The central pressure gradient at a node skips the node itself, so an alternating high-low pattern exerts no force and goes undetected", "Round-off error", "The grid is too fine", "The time step is too large"],
          fb: ["Right: staggered (MAC) grids or Rhie–Chow interpolation couple neighbouring pressures and remove the problem.", "It happens in exact arithmetic.", "It's independent of resolution.", "It's a spatial decoupling, not a time-step issue."],
        },
        {
          prompt: "Why does the SIMPLE algorithm under-relax the pressure correction (e.g. p ← p + 0.3p′)?",
          options: ["Its pressure correction neglects neighbour velocity corrections, so applying it fully overshoots and the iteration diverges", "To make the answer more accurate", "To save memory", "Because pressure must be positive"],
          fb: ["Right: under-relaxation trades speed for robustness; PISO and SIMPLEC reduce the need for it.", "Under-relaxation changes the path to the converged answer, not the answer itself.", "Memory use is unchanged.", "Only pressure differences matter in incompressible flow."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Ask what the pressure is FOR in an incompressible flow."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "pv-sparse",
    conceptId: "pressure-velocity-coupling",
    kind: "transfer",
    difficulty: 2,
    context: "why pressure matrices are stored sparsely",
    alsoExercises: ["linear-systems"],
    generate(rng) {
      const N = rng.pick([50, 100, 200]);
      const n = N ** 3;
      const ans = n / 7;
      return {
        prompt: md`A 3D pressure Poisson equation on an ${N} × ${N} × ${N} grid gives a linear system $A\mathbf p = \mathbf b$ with one unknown per cell. Each row of $A$ has at most 7 non-zeros (the cell and its 6 neighbours). How many times more numbers would a dense $A$ store than a sparse one that keeps only the non-zeros?`,
        answerLabel: "Ratio ≈",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Dense: $n^2$ entries with $n = N^3$. Sparse: about $7n$.`],
        solution: [md`$n = ${fmt(n, 3)}$; ratio $= n^2/(7n) = n/7 = ${fmt(ans, 3)}$.`, md`At 8 bytes per entry, the dense matrix would need $${fmt(8 * n * n, 2)}$ bytes. Iterative sparse solvers never form it.`],
        misconceptions: [{ value: n, errorType: "conceptual" as const, message: "The sparse matrix stores about 7 entries per row, not 1." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "pressure-velocity-coupling",
  minutes: 50,
  objective: "Explain how pressure enforces incompressibility, derive the pressure Poisson equation of a projection method, and recognise SIMPLE-type algorithms and their pitfalls.",
  stages: [
    {
      kind: "motivation",
      title: "The equation with no pressure equation",
      body: md`The incompressible [[navier-stokes|Navier–Stokes equations]] give four equations (three momentum, one continuity) for four unknowns ($u, v, w, p$). But none of them is an equation *for* $p$: continuity says $\nabla\cdot\mathbf u = 0$ and contains no pressure at all. Every incompressible CFD solver must manufacture a pressure equation, and how it does so (projection, SIMPLE, PISO) defines the solver.`,
    },
    {
      kind: "intuition",
      title: "Pressure as the enforcer",
      body: md`Imagine taking a time step with momentum alone: viscosity and convection push fluid around, and some cells end up with more fluid flowing in than out. For an incompressible fluid that's impossible.

Pressure fixes it. A cell that would overfill builds up pressure, which pushes fluid away through its faces; a cell that would empty drops in pressure, drawing fluid in. The right pressure field is exactly the one whose push makes every cell balanced again. Finding it means solving a [[laplacian|Poisson equation]] across the whole domain at once, because pushing fluid out of one cell affects its neighbours, and theirs.`,
      question: {
        type: "choice",
        prompt: "After the momentum step, a cell has more inflow than outflow. How should the pressure there change?",
        options: ["Rise, pushing fluid out through its faces", "Fall, drawing more fluid in", "Stay the same", "Become zero"],
        explanation: "Higher pressure in the cell creates gradients pointing outward, accelerating fluid away until inflow and outflow balance.",
      },
    },
    {
      kind: "formal",
      title: "Projection and SIMPLE",
      body: md`**Fractional-step (projection) method** (Chorin, 1968):
1. *Predict*: advance momentum without the new pressure gradient,
$$\mathbf u^* = \mathbf u^n + \Delta t\left[-(\mathbf u\cdot\nabla)\mathbf u + \nu\nabla^2\mathbf u\right].$$
2. *Pressure*: require $\nabla\cdot\mathbf u^{n+1} = 0$ in the correction $\mathbf u^{n+1} = \mathbf u^* - \tfrac{\Delta t}{\rho}\nabla p$; taking the divergence gives
$$\nabla^2p = \frac{\rho}{\Delta t}\nabla\cdot\mathbf u^*,\qquad \frac{\partial p}{\partial n} = 0\text{ at walls (typically)}.$$
3. *Correct*: $\mathbf u^{n+1} = \mathbf u^* - \tfrac{\Delta t}{\rho}\nabla p$.

Mathematically this is the Helmholtz–Hodge decomposition: $\mathbf u^*$ = divergence-free part + gradient part; the projection throws away the gradient part.

**SIMPLE** (Patankar & Spalding, 1972), common for steady problems: guess $p$, solve momentum for $\mathbf u^*$, solve a *pressure-correction* equation for $p'$ from the continuity errors, update $p\leftarrow p + \alpha_pp'$ and $\mathbf u$, and repeat to convergence. It drops some neighbour terms, so under-relaxation ($\alpha_p\approx0.3$) is needed. SIMPLEC and PISO are refinements.

**Grid arrangement.** With $p$ and $\mathbf u$ at the same points, central gradients allow a checkerboard pressure mode. Fixes: a **staggered (MAC) grid** (velocities on faces), or **Rhie–Chow interpolation** on collocated grids.

**Solving the Poisson equation** is usually the most expensive part of an incompressible solver: Jacobi and Gauss–Seidel need $O(N^2)$ sweeps on an $N\times N$ grid; conjugate gradients and multigrid are used in practice.`,
    },
    {
      kind: "visualize",
      title: "Projecting a velocity field",
      simId: "projection",
      params: { field: 0, stage: 0, solver: 1, iters: 200, color: 0 },
      intro: md`Two jets collide head-on in a closed box. This $\mathbf u^*$ is what a momentum step might produce: the colours show its divergence, with fluid piling up in the middle.`,
      prediction: {
        type: "choice",
        prompt: "Switch to 'After: u = u* − ∇p'. What will the corrected flow look like?",
        options: ["The jets turn and flow up and down, away from the collision, with the divergence almost gone", "The jets pass straight through each other", "All motion stops", "The flow reverses direction"],
        explanation: "The pressure peak at the collision point pushes fluid sideways: a stagnation-point flow that conserves mass in every cell.",
      },
      explore: md`Set iterations to 10 and compare Jacobi, Gauss–Seidel and SOR: the leftover divergence shows how far each solver is from the answer. Then try 'Uniform push into a closed box': with nowhere to go, the projection removes almost all of the flow.`,
    },
    {
      kind: "worked",
      title: "Worked example: projection in a 1D channel",
      problem: md`Three cells of unit width in a channel. The inlet and outlet face velocities are fixed at 1. The momentum step predicts interior face velocities $u^*_{1.5} = 1.2$ and $u^*_{2.5} = 0.9$. Find the pressure (with $\Delta t/\rho = 1$) and the corrected velocities.`,
      steps: [
        { label: "Divergences", body: md`Cell 1: $1.2 - 1 = 0.2$. Cell 2: $0.9 - 1.2 = -0.3$. Cell 3: $1 - 0.9 = 0.1$. They sum to zero, as they must.` },
        { label: "Pressure equations", body: md`$\sum_{nb}(p_{nb} - p_i) = \text{div}_i$: $p_2 - p_1 = 0.2$; $p_1 + p_3 - 2p_2 = -0.3$; $p_2 - p_3 = 0.1$.` },
        { label: "Solve", body: md`Fix $p_1 = 0$ (only differences matter): $p_2 = 0.2$, $p_3 = 0.1$. Check cell 2: $0 + 0.1 - 0.4 = -0.3$. ✓` },
        { label: "Correct", body: md`$u_{1.5} = 1.2 - (0.2 - 0) = 1.0$, $u_{2.5} = 0.9 - (0.1 - 0.2) = 1.0$. Every cell now balances.` },
      ],
      takeaway: "Pressure is whatever field removes the continuity error; only its differences matter.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "pv-div" },
    { kind: "independent", title: "On your own", templateIds: ["pv-correct", "pv-jacobi", "pv-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a projection method obtains the pressure in incompressible flow, and name two practical difficulties pressure–velocity coupling must deal with.",
      keyIdeas: ["No pressure equation in incompressible NS; continuity is a constraint", "Predict u*, solve ∇²p = (ρ/Δt)∇·u*, correct u = u* − (Δt/ρ)∇p", "Helmholtz–Hodge: remove the gradient part", "Checkerboarding on collocated grids: staggered grid or Rhie–Chow", "Poisson solve is expensive; SIMPLE needs under-relaxation"],
      modelAnswer: md`Pressure in incompressible flow has no equation of its own; it is whatever field makes the velocity divergence-free. A projection method first advances momentum without the new pressure gradient to get $\mathbf u^*$, then takes the divergence of the correction $\mathbf u = \mathbf u^* - (\Delta t/\rho)\nabla p$ to get a Poisson equation $\nabla^2p = (\rho/\Delta t)\nabla\cdot\mathbf u^*$, solves it, and subtracts the gradient. Practical difficulties: collocated grids allow checkerboard pressure modes (fixed by staggered grids or Rhie–Chow interpolation), the Poisson solve dominates the cost and needs good iterative solvers, and SIMPLE-type steady solvers must under-relax to converge.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[cfd-workflow|CFD workflow]] asks you to choose between SIMPLE, PISO and fractional-step solvers, and to monitor continuity residuals.
- The pressure Poisson equation is a large sparse [[linear-systems|linear system]].
- In [[compressible-flow|compressible flow]] pressure comes from the equation of state instead, and a different family of solvers is used.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["pv-div", "pv-correct", "pv-sparse"], count: 3, pass: 2 / 3 },
  ],
};
