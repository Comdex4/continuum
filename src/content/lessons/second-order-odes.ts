import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "so-period",
    conceptId: "second-order-odes",
    kind: "standard",
    difficulty: 2,
    context: "period of a mass on a spring",
    generate(rng) {
      const m = rng.pick([0.2, 0.5, 2, 4]);
      const k = rng.pick([20, 50, 80, 200]);
      const T = 2 * Math.PI * Math.sqrt(m / k);
      return {
        prompt: md`A ${m} kg mass on a spring of stiffness ${k} N/m obeys $m\ddot x + kx = 0$. Find the period of oscillation.`,
        answerLabel: "T =",
        answer: { type: "numeric", value: T, unit: "s", relTol: 0.003 },
        hints: [md`Natural angular frequency $\omega_n = \sqrt{k/m}$.`, md`$T = 2\pi/\omega_n$.`],
        solution: [md`$\omega_n = \sqrt{${k}/${m}} = ${fmt(Math.sqrt(k / m), 4)}$ rad/s.`, md`$T = 2\pi/\omega_n = ${fmt(T, 4)}$ s.`],
        misconceptions: [
          { value: 2 * Math.PI * Math.sqrt(k / m), errorType: "algebraic", message: "ω = √(k/m), so T = 2π√(m/k): a heavier mass oscillates more slowly." },
          { value: Math.sqrt(m / k), errorType: "conceptual", message: "That's 1/ω: multiply by 2π to get the period." },
        ],
      };
    },
  },
  {
    id: "so-damping-ratio",
    conceptId: "second-order-odes",
    kind: "standard",
    difficulty: 2,
    context: "damping ratio",
    generate(rng) {
      const m = rng.pick([1, 2, 5]);
      const k = rng.pick([50, 100, 200]);
      const c = rng.pick([2, 5, 10, 30]);
      const z = c / (2 * Math.sqrt(k * m));
      return {
        prompt: md`For $${m}\ddot x + ${c}\dot x + ${k}x = 0$ (SI units), find the damping ratio $\zeta$.`,
        answerLabel: "ζ =",
        answer: { type: "numeric", value: z, relTol: 0.003 },
        hints: [md`$\zeta = \dfrac{c}{2\sqrt{km}} = \dfrac{c}{c_{\text{crit}}}$.`],
        solution: [md`$\zeta = \dfrac{${c}}{2\sqrt{${k}\times${m}}} = ${fmt(z, 4)}$: ${z < 1 ? "underdamped, so it oscillates while decaying" : z === 1 ? "critically damped" : "overdamped, so it creeps back without oscillating"}.`],
        misconceptions: [{ value: c / Math.sqrt(k * m), errorType: "algebraic", message: "Critical damping is c = 2√(km): divide by that, including the 2." }],
      };
    },
  },
  {
    id: "so-regime",
    conceptId: "second-order-odes",
    kind: "conceptual",
    difficulty: 2,
    context: "classifying the motion",
    generate(rng) {
      const v = rng.pick([
        { eq: md`\ddot x + 2\dot x + 10x = 0`, i: 0 },
        { eq: md`\ddot x + 6\dot x + 9x = 0`, i: 1 },
        { eq: md`\ddot x + 7\dot x + 6x = 0`, i: 2 },
        { eq: md`\ddot x + 16x = 0`, i: 3 },
        { eq: md`2\ddot x + \dot x + 8x = 0`, i: 0 },
      ]);
      const names = ["Underdamped: decaying oscillation", "Critically damped: fastest return without overshoot", "Overdamped: slow return, no oscillation", "Undamped: oscillates forever"];
      const why = [
        "The characteristic roots are complex with negative real part (ζ < 1).",
        "The characteristic equation has a repeated real root (ζ = 1).",
        "The characteristic roots are two distinct negative reals (ζ > 1).",
        "With no damping term the roots are purely imaginary (ζ = 0).",
      ];
      const order = [v.i, ...[0, 1, 2, 3].filter((k) => k !== v.i)];
      return {
        prompt: md`How does the solution of $${v.eq}$ behave?`,
        answer: { type: "choice", options: order.map((k) => names[k]), correctIndex: 0, optionFeedback: order.map((k) => (k === v.i ? `Right. ${why[k]}` : `Compute the discriminant of the characteristic equation. ${why[v.i]}`)), optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`Characteristic equation $ar^2 + br + c = 0$: look at $b^2 - 4ac$.`],
        solution: [why[v.i]],
      };
    },
  },
  {
    id: "so-roots",
    conceptId: "second-order-odes",
    kind: "standard",
    difficulty: 3,
    context: "characteristic roots",
    generate(rng) {
      const r1 = -rng.pick([1, 2]);
      const r2 = -rng.pick([3, 4, 5]);
      const b = -(r1 + r2);
      const c = r1 * r2;
      return {
        prompt: md`The overdamped equation $\ddot y + ${b}\dot y + ${c}y = 0$ has solutions $y = Ae^{r_1t} + Be^{r_2t}$. Which root controls how slowly the motion dies out? Give that root.`,
        answerLabel: "r =",
        answer: { type: "numeric", value: r1, absTol: 1e-9 },
        hints: [md`Solve $r^2 + ${b}r + ${c} = 0$.`, "At long times the term that decays slowest dominates: the root closest to zero."],
        solution: [md`$r^2 + ${b}r + ${c} = (r - (${r1}))(r - (${r2}))$, roots $${r1}$ and $${r2}$.`, md`$e^{${r1}t}$ decays slowest, so $r = ${r1}$ sets the settling time ~ $${fmt(-1 / r1, 3)}$ s per $e$-fold.`],
        misconceptions: [
          { value: r2, errorType: "conceptual", message: "That root decays fastest and vanishes first; the root nearer zero lingers." },
          { value: -r1, errorType: "sign", message: "The roots of a damped system are negative: solutions decay." },
        ],
      };
    },
  },
  {
    id: "so-suspension",
    conceptId: "second-order-odes",
    kind: "transfer",
    difficulty: 3,
    context: "critical damping for a suspension",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const m = rng.pick([250, 300, 400]);
      const k = rng.pick([15000, 20000, 30000]);
      const z = rng.pick([0.3, 0.5, 0.7]);
      const c = z * 2 * Math.sqrt(k * m);
      return {
        prompt: md`A quarter-car model has sprung mass ${m} kg on a spring of stiffness ${k} N/m. Designers want damping ratio $\zeta = ${z}$ for a comfortable ride. What damper coefficient $c$ is needed?`,
        answerLabel: "c =",
        answer: { type: "numeric", value: c, unit: "N*s/m", relTol: 0.005 },
        hints: [md`Critical damping $c_{\text{crit}} = 2\sqrt{km}$.`, md`$c = \zeta\,c_{\text{crit}}$.`],
        solution: [md`$c_{\text{crit}} = 2\sqrt{${k}\times${m}} = ${fmt(2 * Math.sqrt(k * m), 4)}$ N·s/m.`, md`$c = ${z}\times${fmt(2 * Math.sqrt(k * m), 4)} = ${fmt(c, 4)}$ N·s/m.`],
        misconceptions: [{ value: z * Math.sqrt(k * m), errorType: "algebraic", message: "c_crit = 2√(km): you dropped the factor 2." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "second-order-odes",
  minutes: 40,
  objective: "Solve constant-coefficient second-order linear ODEs and classify oscillators as undamped, underdamped, critically damped or overdamped.",
  stages: [
    {
      kind: "motivation",
      title: "Everything vibrates",
      body: md`Newton's second law involves acceleration, the *second* derivative of position. So whenever a restoring force pulls something back toward equilibrium, you get a second-order ODE: a mass on a spring, a pendulum, a car's suspension, an aircraft wing flexing, the pitch of a plane disturbed by a gust, an electrical circuit.

They all share one equation, $m\ddot x + c\dot x + kx = 0$, and its solutions come in a few shapes: oscillation, decaying oscillation, and sluggish creep. Engineers choose $m$, $c$ and $k$ to get the shape they want.`,
    },
    {
      kind: "intuition",
      title: "Restoring force, inertia, friction",
      body: md`The spring pulls back with force $-kx$. Inertia $m$ makes the mass overshoot equilibrium, so it swings back and forth, at a natural frequency $\omega_n = \sqrt{k/m}$: stiffer springs vibrate faster, heavier masses slower.

Damping $c\dot x$ resists motion and bleeds off energy. A little damping makes the swings die away gradually (**underdamped**). A lot of damping smothers the oscillation so the mass creeps back (**overdamped**). In between is **critical damping**, the fastest return without overshoot, which is what you want in a door closer or a car suspension (slightly underdamped is more comfortable).

The single number that decides which is the **damping ratio** $\zeta = c/(2\sqrt{km})$.`,
      question: {
        type: "choice",
        prompt: "Quadrupling the mass on a spring (no damping) changes the period by a factor of:",
        options: ["2", "4", "1/2", "1/4"],
        explanation: "T = 2π√(m/k): four times the mass gives √4 = 2 times the period.",
      },
    },
    {
      kind: "formal",
      title: "The characteristic equation",
      body: md`For $a\ddot y + b\dot y + cy = 0$, try $y = e^{rt}$: then $ar^2 + br + c = 0$, the **characteristic equation**.

| Roots | General solution | Behaviour |
|---|---|---|
| Two real $r_1\ne r_2$ | $Ae^{r_1t} + Be^{r_2t}$ | overdamped (if both negative) |
| Repeated $r$ | $(A + Bt)e^{rt}$ | critically damped |
| Complex $\alpha\pm i\beta$ | $e^{\alpha t}(A\cos\beta t + B\sin\beta t)$ | oscillation, decaying if $\alpha < 0$ |

For $m\ddot x + c\dot x + kx = 0$:
$$\omega_n = \sqrt{\frac km},\qquad \zeta = \frac{c}{2\sqrt{km}},\qquad \omega_d = \omega_n\sqrt{1 - \zeta^2}\ (\zeta < 1).$$
Underdamped: $x = Xe^{-\zeta\omega_nt}\cos(\omega_dt - \phi)$, with $A$, $B$ (or amplitude and phase) fixed by $x(0)$ and $\dot x(0)$.

**Forced** oscillators $m\ddot x + c\dot x + kx = F_0\cos\omega t$ add a particular solution; near $\omega\approx\omega_n$ with small damping the response is large: **resonance**.`,
    },
    {
      kind: "visualize",
      title: "Tune the damping",
      simId: "oscillator",
      params: { m: 1, k: 10, c: 0.4, x0: 0.6 },
      intro: md`A mass on a spring with a damper, released from rest at $x_0$. The plot shows $x(t)$ from the exact solution, and the readouts show $\omega_n$, $\zeta$ and the regime.`,
      prediction: {
        type: "choice",
        prompt: "With m = 1 kg and k = 10 N/m, what damping c gives critical damping?",
        options: ["c ≈ 6.3 N·s/m", "c = 10 N·s/m", "c ≈ 3.2 N·s/m", "c = 20 N·s/m"],
        explanation: "c_crit = 2√(km) = 2√10 ≈ 6.32. Increase c to that value and the overshoot just disappears.",
      },
      explore: md`Raise $c$ slowly and watch the oscillations die faster, until at about 6.3 they vanish. Keep going: overdamped motion is *slower* to settle. Then double the mass and compare the period: it grows by $\sqrt2$.`,
    },
    {
      kind: "worked",
      title: "Worked example: an underdamped response",
      problem: md`Solve $\ddot x + 2\dot x + 10x = 0$ with $x(0) = 1$, $\dot x(0) = 0$.`,
      steps: [
        { label: "Roots", body: md`$r^2 + 2r + 10 = 0 \Rightarrow r = -1\pm3i$.` },
        { label: "General solution", body: md`$x = e^{-t}(A\cos3t + B\sin3t)$.` },
        { label: "Initial conditions", body: md`$x(0) = A = 1$. $\dot x(0) = -A + 3B = 0 \Rightarrow B = 1/3$. So $x = e^{-t}\left(\cos3t + \tfrac13\sin3t\right)$: oscillation with period $2\pi/3\approx2.09$ s inside an $e^{-t}$ envelope.` },
      ],
      takeaway: "The real part of the roots sets the decay rate; the imaginary part sets the oscillation frequency.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "so-period" },
    { kind: "independent", title: "On your own", templateIds: ["so-damping-ratio", "so-regime", "so-roots"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How do you solve a constant-coefficient second-order ODE, and how do the roots determine whether an oscillator is under-, critically or overdamped?",
      keyIdeas: ["Try e^(rt): characteristic equation ar² + br + c = 0", "Complex roots → oscillation with e^(αt) envelope", "Repeated root → critical damping (A + Bt)e^(rt)", "Real distinct roots → overdamped", "ωₙ = √(k/m), ζ = c/(2√(km))"],
      modelAnswer: md`Substituting $y = e^{rt}$ turns the ODE into the characteristic equation $ar^2 + br + c = 0$. Complex roots $\alpha\pm i\beta$ give oscillation at frequency $\beta$ inside an $e^{\alpha t}$ envelope (underdamped); a repeated root gives $(A + Bt)e^{rt}$ (critically damped, fastest return without overshoot); two distinct real roots give a sum of exponentials (overdamped). For a mass–spring–damper, $\omega_n = \sqrt{k/m}$ and $\zeta = c/(2\sqrt{km})$ decide which case applies.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Coupled oscillators have several natural frequencies: the [[eigenvalues]] of the stiffness matrix.
- The [[aircraft-stability|short-period and phugoid modes]] of an aircraft are damped oscillators.
- Driving an oscillator at its natural frequency gives [[forced-oscillations|resonance]].
- The [[wave-equation|wave equation]] is the PDE cousin: every point of a string is an oscillator coupled to its neighbours.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["so-period", "so-damping-ratio", "so-suspension"], count: 3, pass: 2 / 3 },
  ],
};
