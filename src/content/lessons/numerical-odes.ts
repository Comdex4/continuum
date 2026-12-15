import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "node-euler",
    conceptId: "numerical-odes",
    kind: "standard",
    difficulty: 1,
    context: "two Euler steps",
    generate(rng) {
      const k = rng.pick([0.5, 1, 2]);
      const h = rng.pick([0.1, 0.2, 0.25]);
      const y0 = rng.pick([1, 2, 10]);
      const ans = y0 * (1 - k * h) ** 2;
      return {
        prompt: md`Apply forward Euler to $y' = -${k}y$, $y(0) = ${y0}$, with step $h = ${h}$. What is the approximation to $y(${fmt(2 * h, 2)})$ after two steps?`,
        answerLabel: "y₂ =",
        answer: { type: "numeric", value: ans, relTol: 1e-6 },
        hints: [md`$y_{n+1} = y_n + h f(t_n, y_n) = y_n(1 - ${k}h)$.`],
        solution: [md`$y_1 = ${y0}(1 - ${fmt(k * h, 3)}) = ${fmt(y0 * (1 - k * h), 4)}$, $y_2 = ${fmt(ans, 5)}$. Exact: $${y0}e^{-${fmt(2 * k * h, 3)}} = ${fmt(y0 * Math.exp(-2 * k * h), 5)}$.`],
        misconceptions: [
          { value: y0 * Math.exp(-2 * k * h), errorType: "conceptual" as const, message: "That's the exact solution; Euler gives y₀(1 − kh)²." },
          { value: y0 * (1 - k * h), errorType: "strategy" as const, message: "That's only one step." },
        ],
      };
    },
  },
  {
    id: "node-heun",
    conceptId: "numerical-odes",
    kind: "standard",
    difficulty: 2,
    context: "one Heun (RK2) step",
    generate(rng) {
      const h = rng.pick([0.1, 0.2, 0.5]);
      const y0 = rng.pick([1, 2]);
      // y' = t + y
      const k1 = 0 + y0;
      const k2 = h + (y0 + h * k1);
      const ans = y0 + (h / 2) * (k1 + k2);
      return {
        prompt: md`Take one step of Heun's method (improved Euler) for $y' = t + y$, $y(0) = ${y0}$, with $h = ${h}$:
$k_1 = f(t_0, y_0)$, $k_2 = f(t_0 + h, y_0 + hk_1)$, $y_1 = y_0 + \tfrac h2(k_1 + k_2)$.`,
        answerLabel: "y₁ =",
        answer: { type: "numeric", value: ans, relTol: 1e-6 },
        hints: [md`$k_1 = 0 + ${y0}$; then evaluate $f$ at the Euler-predicted point.`],
        solution: [md`$k_1 = ${k1}$, $k_2 = ${h} + (${y0} + ${h}\cdot${k1}) = ${fmt(k2, 4)}$, $y_1 = ${y0} + ${h / 2}(${k1} + ${fmt(k2, 4)}) = ${fmt(ans, 5)}$.`, md`Exact: $y = (y_0 + 1)e^t - t - 1 = ${fmt((y0 + 1) * Math.exp(h) - h - 1, 5)}$.`],
        misconceptions: [{ value: y0 + h * k1, errorType: "strategy" as const, message: "That's just the Euler predictor; Heun averages the slopes at both ends." }],
      };
    },
  },
  {
    id: "node-steps",
    conceptId: "numerical-odes",
    kind: "standard",
    difficulty: 3,
    context: "step size for a target accuracy",
    generate(rng) {
      const m = rng.pick([
        { name: "forward Euler", p: 1 },
        { name: "Heun's method (RK2)", p: 2 },
        { name: "classical RK4", p: 4 },
      ]);
      const h = 0.1;
      const e0 = 1e-2;
      const target = rng.pick([1e-4, 1e-6]);
      const ans = h * (target / e0) ** (1 / m.p);
      return {
        prompt: md`With ${m.name} and step $h = 0.1$, the global error at the final time is $10^{-2}$. Assuming error $\propto h^p$ with the method's order, what step size gives an error of $${fmt(target, 1)}$?`,
        answerLabel: "h =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$h_{new} = h\,(\text{target}/\text{error})^{1/p}$, with $p = ${m.p}$.`],
        solution: [md`$h = 0.1\times(${fmt(target / e0, 1)})^{1/${m.p}} = ${fmt(ans, 3)}$: ${fmt(Math.round(0.1 / ans), 3)}× more steps.`, "Higher-order methods reach high accuracy with far fewer steps, which is why RK4 and its adaptive cousins (like SciPy's RK45) are the default."],
        misconceptions: [{ value: h * (target / e0), errorType: "conceptual" as const, message: `Error ∝ h^${m.p}: take the ${m.p === 1 ? "first" : m.p === 2 ? "square" : "fourth"} root of the error ratio.` }].filter((x) => Math.abs(x.value - ans) > 1e-12),
      };
    },
  },
  {
    id: "node-concept",
    conceptId: "numerical-odes",
    kind: "conceptual",
    difficulty: 2,
    context: "methods and their properties",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Forward Euler applied to an undamped oscillator (y″ = −y) shows the amplitude slowly growing. Why?",
          options: ["Its amplification factor for purely imaginary λΔt has |1 + iωΔt| > 1, so every step adds a little energy", "Round-off error", "The exact solution grows", "The step size is too small"],
          fb: ["Right: the imaginary axis lies outside Euler's stability disc, however small Δt is (only the growth rate shrinks).", "It happens in exact arithmetic too.", "The exact solution is a constant-amplitude cosine.", "Smaller steps reduce the growth but never remove it."],
        },
        {
          prompt: "What is the main advantage of the implicit (backward) Euler method?",
          options: ["It is stable for any step size on decaying problems, so stiff equations can use large steps", "It is fourth-order accurate", "It needs no equation solving", "It conserves energy exactly"],
          fb: ["Right: R(z) = 1/(1 − z) has |R| < 1 for every Re z < 0. The cost is solving an equation each step.", "It's first order.", "It needs a (possibly nonlinear) solve each step.", "It damps oscillations artificially."],
        },
        {
          prompt: "What does 'fourth order' mean for RK4?",
          options: ["The global error shrinks like Δt⁴: halve the step and the error falls about 16×", "It evaluates f four times per step, so it is four times more accurate", "It solves fourth-order ODEs", "It needs four initial conditions"],
          fb: ["Right: four slope evaluations per step buy fourth-order accuracy.", "The four evaluations are the cost; the order is how error scales with Δt.", "Any order of ODE can be written as a first-order system.", "One initial condition per unknown, as always."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about the amplification factor R(λΔt) and how error scales with Δt."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "node-coffee",
    conceptId: "numerical-odes",
    kind: "transfer",
    difficulty: 2,
    context: "a cooling cup of coffee",
    alsoExercises: ["temperature-heat"],
    generate(rng) {
      const T0 = rng.pick([90, 85, 95]);
      const Ta = rng.pick([20, 22]);
      const k = rng.pick([0.05, 0.1]);
      const dt = rng.pick([1, 2, 5]);
      const n = 3;
      const ans = Ta + (T0 - Ta) * (1 - k * dt) ** n;
      return {
        prompt: md`Coffee cools by Newton's law, $\dfrac{dT}{dt} = -k(T - T_a)$, with $k = ${k}$ per minute, room temperature $T_a = ${Ta}$ °C and $T(0) = ${T0}$ °C. Use forward Euler with $\Delta t = ${dt}$ min to estimate the temperature after ${n} steps (${n * dt} min).`,
        answerLabel: "T (°C) =",
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`Each step multiplies $T - T_a$ by $(1 - k\Delta t)$.`],
        solution: [md`$T_3 = ${Ta} + ${T0 - Ta}(1 - ${fmt(k * dt, 2)})^3 = ${fmt(ans, 4)}$ °C. Exact: $${Ta} + ${T0 - Ta}e^{-${fmt(k * n * dt, 3)}} = ${fmt(Ta + (T0 - Ta) * Math.exp(-k * n * dt), 4)}$ °C.`, "Euler under-predicts the temperature here because it uses the steepest (initial) slope over each whole step."],
        misconceptions: [
          { value: T0 * (1 - k * dt) ** n, errorType: "conceptual" as const, message: "Cooling is towards room temperature: it's T − Tₐ that decays." },
          { value: Ta + (T0 - Ta) * Math.exp(-k * n * dt), errorType: "conceptual" as const, message: "That's the exact solution; the question asks for the Euler estimate." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "numerical-odes",
  minutes: 40,
  objective: "March ODE solutions forward with Euler, Runge–Kutta and implicit methods, and judge their accuracy (order) and stability (amplification factor).",
  stages: [
    {
      kind: "motivation",
      title: "When no formula exists",
      body: md`Most differential equations, from planetary orbits to chemical kinetics to the semi-discrete equations a CFD code produces, have no closed-form solution. What we can always do is start from the initial condition and take small steps, using the equation to tell us which way to go. Every simulation that evolves in time is built on this idea.`,
    },
    {
      kind: "intuition",
      title: "Follow the slope, carefully",
      body: md`An ODE $y' = f(t, y)$ tells you the slope everywhere. **Euler's method** walks along the slope at the start of each step: $y_{n+1} = y_n + \Delta t\,f(t_n, y_n)$. On a curving solution it keeps overshooting, and the errors add up.

**Runge–Kutta** methods sample the slope at several points inside the step and average them, the way you'd check the road ahead before committing. **Implicit** methods use the slope at the *end* of the step, which needs an equation solve but never runs away on decaying problems.

Two separate questions: how fast does the error shrink as $\Delta t\to0$ (**accuracy**), and does the solution stay bounded at the $\Delta t$ you can afford (**stability**)?`,
      question: {
        type: "choice",
        prompt: "Euler on y′ = −y with Δt = 3: each step multiplies y by 1 − 3 = −2. What happens?",
        options: ["The solution flips sign and doubles every step: it blows up", "It decays correctly", "It stays constant", "It decays faster than the exact solution"],
        explanation: "|1 − λΔt| > 1 for Δt > 2: forward Euler is unstable even though the true solution decays.",
      },
    },
    {
      kind: "formal",
      title: "Methods, order and stability",
      body: md`| Method | Update | Order | $R(z)$, $z = \lambda\Delta t$ |
|---|---|---|---|
| Forward Euler | $y_{n+1} = y_n + \Delta t f_n$ | 1 | $1 + z$ |
| Backward Euler | $y_{n+1} = y_n + \Delta t f_{n+1}$ | 1 | $1/(1 - z)$ |
| Heun (RK2) | $k_1 = f_n$, $k_2 = f(t_n + \Delta t, y_n + \Delta tk_1)$, $y_{n+1} = y_n + \tfrac{\Delta t}{2}(k_1 + k_2)$ | 2 | $1 + z + z^2/2$ |
| RK4 | four stages, weights $\tfrac16, \tfrac26, \tfrac26, \tfrac16$ | 4 | $\sum_{k=0}^4 z^k/k!$ |

**Order.** Local error per step $O(\Delta t^{p+1})$; over $T/\Delta t$ steps the global error is $O(\Delta t^p)$.

**Stability.** For the test equation $y' = \lambda y$ each step multiplies by $R(\lambda\Delta t)$. The method is stable when $|R|\le1$. Forward Euler needs $|1 + \lambda\Delta t|\le1$, so for real $\lambda < 0$: $\Delta t\le2/|\lambda|$.

**Systems.** Write higher-order ODEs as first-order systems, e.g. $y'' = -\omega^2y$ becomes $(y, v)' = (v, -\omega^2y)$. The relevant $\lambda$ are the eigenvalues of the Jacobian, here $\pm i\omega$.

**Stiffness.** When some eigenvalues are very large and negative (fast-decaying modes), explicit methods are forced to tiny steps for stability alone; implicit methods are the cure.`,
    },
    {
      kind: "visualize",
      title: "Accuracy and stability side by side",
      simId: "ode-methods",
      params: { prob: 0, method: 0, dt: 0.5 },
      intro: md`Left: forward Euler on $y' = -y$ against the exact solution. Right: Euler's stability region, the disc $|1 + z|\le1$, with this problem's $\lambda\Delta t$ marked.`,
      prediction: {
        type: "choice",
        prompt: "Increase Δt to 2.5. What do you expect?",
        options: ["The marker leaves the shaded disc and the numerical solution oscillates with growing amplitude", "The solution becomes more accurate", "Nothing changes", "The solution decays to zero in one step"],
        explanation: "λΔt = −2.5 is outside |1 + z| ≤ 1: R = −1.5, so the error flips sign and grows by 1.5× each step.",
      },
      explore: md`Switch to the oscillator: Euler is unstable for *every* $\Delta t$ (its marker sits on the imaginary axis, outside the disc). Then try RK4, whose region covers part of the imaginary axis. Finally pick the stiff problem with $\Delta t = 0.1$ and compare forward and backward Euler.`,
    },
    {
      kind: "worked",
      title: "Worked example: one RK4 step",
      problem: md`Take one RK4 step for $y' = -2y$, $y(0) = 1$, $\Delta t = 0.5$, and compare with the exact $e^{-1}$.`,
      steps: [
        { label: "Stages", body: md`$k_1 = -2$; $k_2 = -2(1 + 0.25k_1) = -1$; $k_3 = -2(1 + 0.25k_2) = -1.5$; $k_4 = -2(1 + 0.5k_3) = -0.5$.` },
        { label: "Combine", body: md`$y_1 = 1 + \tfrac{0.5}{6}(-2 - 2 - 3 - 0.5) = 1 - 0.625 = 0.375$.` },
        { label: "Compare", body: md`Exact $e^{-1} = 0.3679$: error $0.007$. Euler would give $1 + 0.5(-2) = 0$, error $0.37$.` },
        { label: "Check with R(z)", body: md`$z = -1$: $R = 1 - 1 + \tfrac12 - \tfrac16 + \tfrac1{24} = 0.375$. ✓` },
      ],
      takeaway: "RK4 costs four slope evaluations per step but is vastly more accurate than four Euler steps.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "node-euler" },
    { kind: "independent", title: "On your own", templateIds: ["node-heun", "node-steps", "node-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Compare forward Euler, RK4 and backward Euler in terms of accuracy, stability and cost.",
      keyIdeas: ["Euler: first order, explicit, cheap", "RK4: fourth order, four evaluations per step", "Stability: |R(λΔt)| ≤ 1", "Forward Euler on decay needs Δt ≤ 2/|λ|", "Implicit methods: stable for large steps, need a solve; suited to stiff problems"],
      modelAnswer: md`Forward Euler uses the slope at the start of each step: cheap, explicit, but only first order, and stable only when $|1 + \lambda\Delta t|\le1$ (so $\Delta t\le2/|\lambda|$ for decay; never for pure oscillation). RK4 combines four slope samples for fourth-order accuracy and a larger stability region. Backward Euler evaluates the slope at the end of the step, which requires solving an equation, but it is stable for any step on decaying problems, which makes it the tool for stiff systems.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- A discretised PDE is a huge ODE system; its eigenvalues set the [[stability-cfl|CFL limit]] on the time step.
- Implicit time stepping is standard in [[pressure-velocity-coupling|incompressible CFD]] and stiff chemistry.
- [[orbital-mechanics|Orbit]] simulations need methods that don't let energy drift.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["node-euler", "node-heun", "node-coffee"], count: 3, pass: 2 / 3 },
  ],
};
