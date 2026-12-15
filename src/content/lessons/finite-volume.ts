import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "fv-update",
    conceptId: "finite-volume",
    kind: "standard",
    difficulty: 1,
    context: "updating a cell from face fluxes",
    generate(rng) {
      const u = rng.pick([1.0, 2.0, 0.5]);
      const Fw = rng.pick([3.0, 4.0, 5.0]);
      const Fe = rng.pick([2.0, 3.5, 6.0]);
      const dx = rng.pick([0.1, 0.2]);
      const dt = rng.pick([0.01, 0.02]);
      const ans = u - (dt / dx) * (Fe - Fw);
      return {
        prompt: md`A 1D cell of width $\Delta x = ${dx}$ holds average value $\bar u = ${u}$. The flux entering through its west face is $F_w = ${Fw}$ and the flux leaving through its east face is $F_e = ${Fe}$ (both in units of $u$·length/time). After one explicit step of $\Delta t = ${dt}$, what is the new cell average?`,
        answerLabel: "ū_new =",
        answer: { type: "numeric", value: ans, relTol: 1e-6, absTol: 1e-9 },
        hints: [md`$\bar u^{n+1} = \bar u^n - \dfrac{\Delta t}{\Delta x}(F_e - F_w)$: out minus in.`],
        solution: [md`$\bar u = ${u} - \dfrac{${dt}}{${dx}}(${Fe} - ${Fw}) = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: u - (dt / dx) * (Fw - Fe), errorType: "sign" as const, message: "Net OUTFLOW (F_e − F_w) decreases the cell's content." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "fv-continuity",
    conceptId: "finite-volume",
    kind: "standard",
    difficulty: 2,
    context: "mass balance on a 2D cell",
    alsoExercises: ["continuity-differential"],
    generate(rng) {
      const dx = rng.pick([0.1, 0.2]);
      const dy = rng.pick([0.1, 0.05]);
      const uw = rng.pick([2, 3]);
      const ue = rng.pick([1.5, 2.5, 4]);
      const vs = rng.pick([0.5, 1]);
      const ans = vs + ((uw - ue) * dy) / dx;
      return {
        prompt: md`An incompressible 2D cell is ${dx} m wide and ${dy} m tall. Velocities normal to its faces: $u_w = ${uw}$ m/s in through the west face, $u_e = ${ue}$ m/s out through the east face, $v_s = ${vs}$ m/s in through the south face (upward). What upward velocity $v_n$ through the north face conserves mass?`,
        answerLabel: "v_n =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: [md`Volume flux = velocity × face length. In = out: $u_w\Delta y + v_s\Delta x = u_e\Delta y + v_n\Delta x$.`],
        solution: [md`$v_n = v_s + (u_w - u_e)\Delta y/\Delta x = ${vs} + (${uw} - ${ue})(${dy})/${dx} = ${fmt(ans, 4)}$ m/s.`, "This discrete balance is exactly the condition a pressure-correction step enforces in every cell."],
        misconceptions: [{ value: vs + (uw - ue), errorType: "conceptual" as const, message: "Weight each velocity by its face length: Δy for east/west faces, Δx for north/south." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "fv-upwind",
    conceptId: "finite-volume",
    kind: "standard",
    difficulty: 2,
    context: "an upwind finite-volume step",
    generate(rng) {
      const C = rng.pick([0.25, 0.5, 0.8]);
      const um = rng.pick([1, 0.8]);
      const u0 = rng.pick([0.2, 0.4]);
      const up = rng.pick([0, 0.1]);
      const ans = u0 - C * (u0 - um);
      return {
        prompt: md`Advection to the right ($a > 0$) with upwind face fluxes $F_{i+1/2} = a\bar u_i$. Cell values are $\bar u_{i-1} = ${um}$, $\bar u_i = ${u0}$, $\bar u_{i+1} = ${up}$, and the Courant number is $C = ${C}$. What is $\bar u_i$ after one step?`,
        answerLabel: "ū_i =",
        answer: { type: "numeric", value: ans, relTol: 1e-6 },
        hints: [md`$\bar u_i^{n+1} = \bar u_i - C(\bar u_i - \bar u_{i-1})$: only the upwind neighbour matters.`],
        solution: [md`$${u0} - ${C}(${u0} - ${um}) = ${fmt(ans, 4)}$.`, "The new value is a weighted average of u_i and u_{i−1} with weights (1 − C) and C: for 0 ≤ C ≤ 1 no new maxima or minima can appear."],
        misconceptions: [{ value: u0 - C * (up - u0), errorType: "conceptual" as const, message: "Upwind takes information from the side the flow comes FROM: the left neighbour here." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "fv-concept",
    conceptId: "finite-volume",
    kind: "conceptual",
    difficulty: 2,
    context: "conservation and limiters",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why does the finite-volume method conserve mass exactly (to round-off), whatever the scheme?",
          options: ["The flux leaving one cell through a face is the same number that enters its neighbour, so internal fluxes cancel in the total", "It uses a very fine grid", "It is always second-order accurate", "It solves the equations in differential form"],
          fb: ["Right: summing over all cells telescopes, leaving only boundary fluxes. That's the discrete divergence theorem.", "Conservation holds on any grid.", "Even first-order upwind conserves exactly.", "It integrates the conservation law over each cell: the integral form."],
        },
        {
          prompt: "Lax–Wendroff is second order but produces wiggles at a jump. Why do flux limiters help?",
          options: ["They use the high-order flux in smooth regions and switch towards upwind near jumps, preventing new extrema", "They make the time step smaller", "They add physical viscosity", "They refine the mesh at jumps"],
          fb: ["Right: φ(r) compares neighbouring slopes; at a jump r is far from 1 and φ falls to 0 (upwind). These are TVD schemes.", "The time step is unchanged.", "The added dissipation is numerical and local, not a physical viscosity.", "That would be adaptive mesh refinement, a different technique."],
        },
        {
          prompt: "Godunov's theorem says that a linear scheme that never creates new extrema:",
          options: ["Can be at most first-order accurate", "Must be implicit", "Must be unstable", "Must be fourth-order"],
          fb: ["Right: so high-order, oscillation-free schemes must be NONLINEAR, which is exactly what limiters provide.", "Explicit upwind is monotone.", "Upwind is stable for C ≤ 1.", "The opposite: at most first order."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what happens to a flux at a face shared by two cells."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fv-lake",
    conceptId: "finite-volume",
    kind: "transfer",
    difficulty: 2,
    context: "a pollutant in a chain of lakes",
    alsoExercises: ["continuity-equation"],
    generate(rng) {
      const V = rng.pick([5e5, 1e6, 2e6]);
      const Q = rng.pick([10, 20, 50]);
      const cin = rng.pick([5, 8]);
      const c = rng.pick([1, 2]);
      const dt = rng.pick([3600, 7200]);
      const ans = c + ((Q * dt) / V) * (cin - c);
      return {
        prompt: md`Treat a well-mixed lake of volume $V = ${fmt(V, 2)}$ m³ as a single finite volume. River water flows in and out at $Q = ${Q}$ m³/s. The inflow carries a pollutant at ${cin} mg/L; the lake is currently at ${c} mg/L (and the outflow carries the lake's concentration, upwind-style). Estimate the lake's concentration after one explicit step of $\Delta t = ${dt / 3600}$ h.`,
        answerLabel: "c (mg/L) =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$c^{n+1} = c^n + \dfrac{\Delta t}{V}\left(Qc_{in} - Qc^n\right)$; convert hours to seconds.`],
        solution: [md`$\dfrac{Q\Delta t}{V} = ${fmt((Q * dt) / V, 3)}$, so $c = ${c} + ${fmt((Q * dt) / V, 3)}(${cin} - ${c}) = ${fmt(ans, 4)}$ mg/L.`, "QΔt/V plays the role of the Courant number: above 1, the explicit update would overshoot the inflow concentration."],
        misconceptions: [{ value: c + ((Q * dt) / V) * cin, errorType: "conceptual" as const, message: "Pollutant also leaves with the outflow at the lake's own concentration." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "finite-volume",
  minutes: 45,
  objective: "Build finite-volume schemes from cell balances of face fluxes, explain why they conserve exactly, and use upwinding and limiters to stay accurate without oscillations.",
  stages: [
    {
      kind: "motivation",
      title: "The method inside commercial CFD",
      body: md`ANSYS Fluent, STAR-CCM+, OpenFOAM and most other industrial CFD codes are finite-volume codes. The reason is a single guarantee: whatever the mesh, whatever the scheme, mass, momentum and energy are conserved exactly in the discrete equations. Shocks land in the right place, and nothing leaks.`,
    },
    {
      kind: "intuition",
      title: "Bookkeeping with boxes",
      body: md`Chop the domain into small cells. Instead of asking for the value at a point, track how much of a quantity each cell *contains*. It can only change by flowing through the cell's faces:
$$\text{change in contents} = \text{inflow} - \text{outflow}.$$
Each face is shared by two cells, and the same flux number is subtracted from one and added to the other, so nothing is created or destroyed except at the boundaries.

All the cleverness goes into estimating the face flux from the cell averages on either side. Take it from the upstream cell (upwind) and the result is robust but smeared; interpolate more cleverly and it's sharper but may wiggle.`,
      question: {
        type: "choice",
        prompt: "Three cells exchange fluxes only with each other (closed ends). The fluxes have errors. Is the total amount conserved?",
        options: ["Yes: each internal flux is added to one cell and subtracted from the next, so errors cancel in the total", "No, errors accumulate", "Only if the fluxes are exact", "Only for upwind"],
        explanation: "Conservation is structural in finite volumes: it doesn't depend on flux accuracy.",
      },
    },
    {
      kind: "formal",
      title: "Integral form and face fluxes",
      body: md`Integrate the conservation law $\partial_tu + \nabla\cdot\mathbf F = 0$ over cell $V_i$ and apply the [[divergence-theorem|divergence theorem]]:
$$\frac{d\bar u_i}{dt} = -\frac{1}{V_i}\sum_{\text{faces}}\mathbf F_f\cdot\mathbf n_fA_f.$$
In 1D with an explicit step:
$$\bar u_i^{n+1} = \bar u_i^n - \frac{\Delta t}{\Delta x}\left(F_{i+1/2} - F_{i-1/2}\right).$$

**Face fluxes for advection** $F = au$, $a > 0$, written with a limiter $\phi(r)$:
$$F_{i+1/2} = a\left[\bar u_i + \tfrac12(1 - C)\,\phi(r_i)\,(\bar u_{i+1} - \bar u_i)\right],\qquad r_i = \frac{\bar u_i - \bar u_{i-1}}{\bar u_{i+1} - \bar u_i}.$$

| $\phi(r)$ | Scheme | Character |
|---|---|---|
| 0 | upwind | 1st order, monotone, diffusive |
| 1 | Lax–Wendroff | 2nd order, oscillates at jumps |
| $\max(0, \min(1, r))$ | minmod | TVD, most diffusive limiter |
| $(r + |r|)/(1 + |r|)$ | van Leer | TVD, smooth |
| $\max(0, \min(2r, 1), \min(r, 2))$ | superbee | TVD, sharpest |

**TVD** (total variation diminishing) schemes never create new extrema. **Godunov's theorem**: a *linear* monotone scheme is at most first order, so high-order oscillation-free schemes must be nonlinear, i.e. limited.

For diffusive fluxes, $F = -\Gamma\,\partial u/\partial x$ at a face is the central difference $-\Gamma(\bar u_{i+1} - \bar u_i)/\Delta x$.`,
    },
    {
      kind: "visualize",
      title: "Upwind, Lax–Wendroff and limiters",
      simId: "finite-volume",
      params: { scheme: 1, N: 60, C: 0.5 },
      intro: md`A square pulse and a smooth bump advected around a periodic domain with the Lax–Wendroff flux. Bars are cell averages; the white line is the exact solution. The readouts track total mass and the minimum and maximum values.`,
      prediction: {
        type: "choice",
        prompt: "Switch to the minmod limiter. What happens at the edges of the square pulse?",
        options: ["The wiggles disappear (no values outside 0–1), at the cost of some rounding of the corners", "The wiggles get larger", "The pulse is smeared as much as upwind", "Mass is no longer conserved"],
        explanation: "Near the jump, r is far from 1, so minmod falls back to upwind; in smooth regions it stays close to Lax–Wendroff.",
      },
      explore: md`Compare upwind (heavily smeared) with superbee (sharp, but it squares off the smooth bump). In every case the total mass readout doesn't change: conservation is built in.`,
    },
    {
      kind: "worked",
      title: "Worked example: one step with a jump",
      problem: md`Cells hold $\bar u = (1, 1, 0, 0)$, advected right with $C = 0.5$. Compute the new value of cell 3 (the first 0) with upwind and with Lax–Wendroff.`,
      steps: [
        { label: "Upwind", body: md`$F_{2.5}/a = \bar u_2 = 1$, $F_{3.5}/a = \bar u_3 = 0$. New $\bar u_3 = 0 - 0.5(0 - 1) = 0.5$.` },
        { label: "Lax–Wendroff fluxes", body: md`$F_{2.5}/a = 1 + \tfrac14(0 - 1) = 0.75$; $F_{3.5}/a = 0 + \tfrac14(0 - 0) = 0$. New $\bar u_3 = 0 - 0.5(0 - 0.75) = 0.375$.` },
        { label: "And upstream", body: md`For cell 2 with LW: $F_{1.5}/a = 1$, $F_{2.5}/a = 0.75$, so $\bar u_2 = 1 - 0.5(0.75 - 1) = 1.125$: an overshoot above 1, the start of the wiggles.` },
        { label: "Limiter fix", body: md`At cell 2, $r = (1 - 1)/(0 - 1) = 0$, so every TVD limiter gives $\phi = 0$: upwind locally, and the overshoot never forms.` },
      ],
      takeaway: "Limiters detect jumps from the ratio of neighbouring slopes and switch to upwind there.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fv-update" },
    { kind: "independent", title: "On your own", templateIds: ["fv-continuity", "fv-upwind", "fv-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe the finite-volume method, why it conserves exactly, and how face fluxes are chosen for advection.",
      keyIdeas: ["Integrate the conservation law over cells; divergence theorem → face fluxes", "Each face flux shared by two cells: exact conservation", "Upwind: monotone, first order, diffusive", "Lax–Wendroff/central: second order, oscillatory at jumps", "TVD limiters φ(r); Godunov's theorem"],
      modelAnswer: md`The finite-volume method stores cell averages and updates them from the fluxes through the cell faces, which comes from integrating the conservation law over each cell and applying the divergence theorem. Each face flux is subtracted from one cell and added to its neighbour, so the totals are conserved exactly regardless of accuracy. For advection, upwind fluxes are stable and free of oscillations but first order and diffusive; Lax–Wendroff is second order but oscillates at discontinuities. Godunov's theorem says linear schemes can't have both, so TVD schemes use a nonlinear limiter $\phi(r)$ that uses the high-order flux in smooth regions and upwind near jumps.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- In incompressible flow, enforcing mass conservation cell by cell is the job of [[pressure-velocity-coupling|pressure–velocity coupling]].
- Shock-capturing for [[compressible-flow|compressible flow]] relies on conservative, limited fluxes so [[shock-waves|shocks]] move at the right speed.
- Choosing schemes and checking their effect is part of the [[cfd-workflow|CFD workflow]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fv-update", "fv-continuity", "fv-lake"], count: 3, pass: 2 / 3 },
  ],
};
