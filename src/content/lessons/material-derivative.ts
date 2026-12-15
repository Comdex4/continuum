import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "md-nozzle",
    conceptId: "material-derivative",
    kind: "standard",
    difficulty: 2,
    context: "acceleration in a steady nozzle",
    generate(rng) {
      const u1 = rng.pick([2, 4, 5]);
      const u2 = rng.pick([8, 10, 12]);
      const L = rng.pick([0.2, 0.5, 1]);
      const x = L / 2;
      const k = (u2 - u1) / L;
      const u = u1 + k * x;
      const ans = u * k;
      return {
        prompt: md`In a steady nozzle of length $L = ${L}$ m, the velocity rises linearly from ${u1} m/s at the inlet to ${u2} m/s at the outlet: $u(x) = ${u1} + ${fmt(k, 4)}x$. What is the acceleration of a fluid particle at the midpoint, $x = ${fmt(x, 3)}$ m?`,
        answerLabel: "a =",
        answer: { type: "numeric", value: ans, unit: "m/s^2", relTol: 0.005 },
        hints: [md`Steady means $\partial u/\partial t = 0$, but particles still speed up as they move: $a = u\,\dfrac{\partial u}{\partial x}$.`],
        solution: [md`$u = ${fmt(u, 4)}$ m/s, $\partial u/\partial x = ${fmt(k, 4)}$ s⁻¹, so $a = ${fmt(u, 4)}\times${fmt(k, 4)} = ${fmt(ans, 4)}$ m/s².`],
        misconceptions: [
          { value: 0, errorType: "conceptual" as const, message: "Steady flow can still accelerate particles: the convective term u ∂u/∂x is not zero." },
          { value: k, errorType: "conceptual" as const, message: "Multiply the gradient by the local speed u." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "md-temperature",
    conceptId: "material-derivative",
    kind: "standard",
    difficulty: 2,
    context: "rate of change following a particle",
    generate(rng) {
      const dTdt = rng.pick([0.5, -0.2, 1]);
      const u = rng.pick([2, 3, 5]);
      const dTdx = rng.pick([-0.4, 0.3, -1]);
      const ans = dTdt + u * dTdx;
      return {
        prompt: md`At a point in a flow, the temperature changes at $\partial T/\partial t = ${dTdt}$ K/s, the velocity is $u = ${u}$ m/s in $x$, and $\partial T/\partial x = ${dTdx}$ K/m. What rate of temperature change does a fluid particle passing through experience?`,
        answerLabel: "DT/Dt =",
        answer: { type: "numeric", value: ans, unit: "K/s", relTol: 0.002, absTol: 1e-9 },
        hints: [md`$\dfrac{DT}{Dt} = \dfrac{\partial T}{\partial t} + u\dfrac{\partial T}{\partial x}$.`],
        solution: [md`$\dfrac{DT}{Dt} = ${dTdt} + ${u}(${dTdx}) = ${fmt(ans, 4)}$ K/s.`],
        misconceptions: [
          { value: dTdt, errorType: "conceptual" as const, message: "Include the convective term: the particle moves into warmer or colder fluid." },
          { value: dTdt - u * dTdx, errorType: "sign" as const, message: "The convective term is +u ∂T/∂x." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "md-2d",
    conceptId: "material-derivative",
    kind: "standard",
    difficulty: 3,
    context: "acceleration in a 2D field",
    generate(rng) {
      const k = rng.pick([0.5, 1, 2]);
      const x = rng.pick([1, 2, 3]);
      const y = rng.pick([1, 2]);
      const ans = k * k * x;
      return {
        prompt: md`The steady stagnation flow $\mathbf u = (${k}x,\; -${k}y)$ s⁻¹ has $x, y$ in metres. Find the $x$-component of particle acceleration $a_x$ at $(${x}, ${y})$.`,
        answerLabel: "a_x =",
        answer: { type: "numeric", value: ans, unit: "m/s^2", relTol: 0.002 },
        hints: [md`$a_x = u\dfrac{\partial u}{\partial x} + v\dfrac{\partial u}{\partial y}$ (steady).`, md`$\partial u/\partial y = 0$ here.`],
        solution: [md`$a_x = (${k}x)(${k}) + (-${k}y)(0) = ${k * k}x = ${fmt(ans, 4)}$ m/s².`, "Similarly a_y = k²y: particles accelerate away from the stagnation point even though the field never changes."],
        misconceptions: [
          { value: k * x, errorType: "conceptual" as const, message: "That's the velocity u, not the acceleration. Multiply by ∂u/∂x." },
          { value: 0, errorType: "conceptual" as const, message: "Steady doesn't mean unaccelerated: include the convective terms." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "md-concept",
    conceptId: "material-derivative",
    kind: "conceptual",
    difficulty: 2,
    context: "local versus convective change",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A sensor fixed to a bridge reads a falling temperature, yet each parcel of river water keeps its own temperature. What's happening?",
          options: ["Colder water is being carried past: ∂T/∂t ≠ 0 while DT/Dt = 0", "The water is losing heat", "The sensor is faulty", "The flow must be steady"],
          fb: ["Right: pure advection. The local change is entirely due to convection: ∂T/∂t = −u·∇T.", "Each parcel keeps its temperature, so DT/Dt = 0.", "A fixed sensor legitimately sees ∂T/∂t.", "The field at the sensor is changing in time, so the flow isn't steady for T."],
        },
        {
          prompt: md`The convective acceleration $(\mathbf u\cdot\nabla)\mathbf u$ is:`,
          options: ["Nonlinear in u, and the source of most of the difficulty in Navier–Stokes", "Always zero in steady flow", "Only important in viscous flow", "A pressure term"],
          fb: ["Right: velocity multiplying its own gradient makes the equations nonlinear and enables turbulence.", "Steady nozzles and bends prove otherwise.", "It is an inertia term; it matters most when viscosity is weak.", "It comes from kinematics, not from pressure."],
        },
        {
          prompt: "D/Dt is the rate of change seen by:",
          options: ["An observer moving with a fluid particle", "A fixed observer", "An observer moving at the speed of sound", "No observer: it's purely mathematical"],
          fb: ["Right: that's why it's called the material (or substantial) derivative.", "That's ∂/∂t.", "Sound speed plays no role in its definition.", "It's exactly what a thermometer riding on the particle reads."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`$D/Dt = \partial/\partial t + \mathbf u\cdot\nabla$: local change plus change from moving.`],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "md-weather",
    conceptId: "material-derivative",
    kind: "transfer",
    difficulty: 3,
    context: "cold-air advection forecast",
    alsoExercises: ["temperature-heat"],
    generate(rng) {
      const wind = rng.pick([10, 15, 20]);
      const grad = rng.pick([2, 3, 5]);
      const ans = (wind * 3.6 * grad) / 100;
      return {
        prompt: md`A north wind blows at ${wind} m/s (air moves southward). The air to the north is colder: temperature drops by ${grad} K for every 100 km you go north. If each air parcel keeps its temperature ($DT/Dt = 0$), how fast does the temperature fall at a fixed weather station, in K per hour?`,
        answerLabel: "cooling rate =",
        answer: { type: "numeric", value: ans, unit: "K/hour", relTol: 0.01 },
        hints: [md`$\partial T/\partial t = -\mathbf u\cdot\nabla T$.`, "Convert the wind to km/h: multiply by 3.6."],
        solution: [md`Wind speed $= ${wind}\times3.6 = ${wind * 3.6}$ km/h. Cold air arrives at $${wind * 3.6}\text{ km/h}\times\dfrac{${grad}\text{ K}}{100\text{ km}} = ${fmt(ans, 4)}$ K/h.`],
        misconceptions: [{ value: (wind * grad) / 100, errorType: "unit", message: "Convert m/s to km/h (× 3.6) before multiplying by K/km." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "material-derivative",
  minutes: 30,
  objective: "Compute the material derivative, separate local from convective change, and find the acceleration of fluid particles in steady and unsteady flows.",
  stages: [
    {
      kind: "motivation",
      title: "Newton's law needs the particle's acceleration",
      body: md`Newton's second law applies to a *particle*: $\mathbf F = m\mathbf a$. But fluid mechanics describes flows with *fields* at fixed points. How do you get a particle's acceleration from a field?

You can't just take $\partial\mathbf u/\partial t$. Water flowing steadily through a garden-hose nozzle has $\partial\mathbf u/\partial t = 0$ everywhere, yet every drop speeds up as it passes through. The **material derivative** is the tool that fixes this, and it's where the famous nonlinear term of the Navier–Stokes equations comes from.`,
    },
    {
      kind: "intuition",
      title: "Two reasons things change",
      body: md`Ride along with a fluid particle holding a thermometer. Its reading changes for two reasons:

1. **Local change**: the temperature at your current location is changing in time ($\partial T/\partial t$).
2. **Convective change**: you're moving into a place where the temperature is different ($\mathbf u\cdot\nabla T$).

Add them and you get what you actually feel: $\dfrac{DT}{Dt} = \dfrac{\partial T}{\partial t} + \mathbf u\cdot\nabla T$.

In a steady nozzle the first term vanishes but the second doesn't. In a river carrying a warm patch past a fixed sensor, each parcel keeps its temperature ($DT/Dt = 0$), yet the sensor sees change because the two terms cancel.`,
      question: {
        type: "choice",
        prompt: "Flow speeds up from 2 m/s to 8 m/s through a steady nozzle. ∂u/∂t is zero. Is the particle acceleration zero?",
        options: ["No: it's u ∂u/∂x, which is positive", "Yes, the flow is steady", "Only if the nozzle is long", "It's negative"],
        explanation: "Steady means the field doesn't change at fixed points. Particles still speed up as they move into the faster region.",
      },
    },
    {
      kind: "formal",
      title: "The material derivative",
      body: md`For any field $\phi(\mathbf x, t)$:
$$\frac{D\phi}{Dt} = \underbrace{\frac{\partial\phi}{\partial t}}_{\text{local}} + \underbrace{\mathbf u\cdot\nabla\phi}_{\text{convective}} = \frac{\partial\phi}{\partial t} + u\frac{\partial\phi}{\partial x} + v\frac{\partial\phi}{\partial y} + w\frac{\partial\phi}{\partial z}.$$
It is the chain rule applied along a path with $d\mathbf x/dt = \mathbf u$.

**Particle acceleration** applies it to each velocity component:
$$\mathbf a = \frac{D\mathbf u}{Dt} = \frac{\partial\mathbf u}{\partial t} + (\mathbf u\cdot\nabla)\mathbf u,\qquad a_x = \frac{\partial u}{\partial t} + u\frac{\partial u}{\partial x} + v\frac{\partial u}{\partial y} + w\frac{\partial u}{\partial z}.$$

The convective acceleration $(\mathbf u\cdot\nabla)\mathbf u$ is **nonlinear**: velocity multiplies its own gradient. This term is why fluid flows can become turbulent, and why the Navier–Stokes equations are so hard.

**Pure advection** of a conserved property is $D\phi/Dt = 0$: the [[advection-equation|advection equation]].`,
    },
    {
      kind: "visualize",
      title: "Change at a point versus change on a parcel",
      simId: "pde1d",
      params: { eq: 1, ic: 1, scheme: 2, N: 100, r: 0.5 },
      intro: md`A warm patch is carried along at constant speed: $DT/Dt = 0$ for every parcel. Pick one fixed $x$ on the plot and watch the value there.`,
      prediction: {
        type: "choice",
        prompt: "At a fixed point just ahead of the pulse, what does ∂T/∂t do as the pulse arrives?",
        options: ["Rises, then falls back to zero after the pulse passes", "Stays zero because each parcel keeps its temperature", "Only falls", "Oscillates forever"],
        explanation: "The local derivative ∂T/∂t = −u ∂T/∂x is nonzero whenever a gradient sweeps past, even though DT/Dt = 0.",
      },
      explore: md`Switch to Advection–diffusion. Now $DT/Dt = D\,\partial^2T/\partial x^2\neq 0$: parcels themselves exchange heat, and the peak falls as it moves.`,
    },
    {
      kind: "worked",
      title: "Worked example: unsteady and convective together",
      problem: md`A 1D flow has $u(x, t) = 2x + 3t$ (m/s, with $x$ in m, $t$ in s). Find the particle acceleration at $x = 1$, $t = 2$.`,
      steps: [
        { label: "Local", body: md`$\partial u/\partial t = 3$ m/s².` },
        { label: "Convective", body: md`$u = 2(1) + 3(2) = 8$ m/s; $\partial u/\partial x = 2$ s⁻¹; so $u\,\partial u/\partial x = 16$ m/s².` },
        { label: "Total", body: md`$a = 3 + 16 = 19$ m/s².` },
        { label: "Interpret", body: md`Most of the acceleration comes from the particle moving into a faster region, not from the field changing in time.` },
      ],
      takeaway: "Always add both parts: local ∂/∂t plus convective u·∇.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "md-nozzle" },
    { kind: "independent", title: "On your own", templateIds: ["md-temperature", "md-2d", "md-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is the material derivative and why can a steady flow still accelerate particles?",
      keyIdeas: ["D/Dt = ∂/∂t + u·∇", "Rate of change following a particle", "Local change + convective change", "a = ∂u/∂t + (u·∇)u", "Convective term is nonlinear; nonzero in steady nozzles"],
      modelAnswer: md`$D/Dt = \partial/\partial t + \mathbf u\cdot\nabla$ is the rate of change seen by an observer moving with a fluid particle. It adds the local change at a fixed point to the convective change from moving through a non-uniform field. Applied to velocity it gives particle acceleration $\partial\mathbf u/\partial t + (\mathbf u\cdot\nabla)\mathbf u$. In a steady nozzle the first term is zero, but particles still speed up because they move into regions of higher velocity, so the convective term is nonzero. That nonlinear term is central to Navier–Stokes.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The left side of the [[navier-stokes|Navier–Stokes equations]] is $\rho\,D\mathbf u/Dt$.
- [[euler-equations|Euler's equations]] are $\rho\,D\mathbf u/Dt = -\nabla p + \rho\mathbf g$; integrating along a streamline gives Bernoulli.
- The [[continuity-differential|differential continuity equation]] can be written $D\rho/Dt + \rho\nabla\cdot\mathbf u = 0$.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["md-nozzle", "md-2d", "md-weather"], count: 3, pass: 2 / 3 },
  ],
};
