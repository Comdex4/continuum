import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "ode-decay",
    conceptId: "first-order-odes",
    kind: "standard",
    difficulty: 2,
    context: "exponential decay",
    generate(rng) {
      const y0 = rng.pick([50, 80, 100, 200]);
      const k = rng.pick([0.1, 0.2, 0.3, 0.5]);
      const t = rng.pick([2, 4, 5, 10]);
      const y = y0 * Math.exp(-k * t);
      return {
        prompt: md`$\dfrac{dy}{dt} = -${k}y$ with $y(0) = ${y0}$. Find $y(${t})$.`,
        answerLabel: md`y(${t}) =`,
        answer: { type: "numeric", value: y, relTol: 0.002 },
        hints: ["Separate: dy/y = −k dt, integrate both sides.", md`$y(t) = y_0e^{-kt}$.`],
        solution: [md`$y(${t}) = ${y0}e^{-${fmt(k * t, 3)}} = ${fmt(y, 4)}$.`],
        misconceptions: [{ value: y0 * (1 - k * t), errorType: "conceptual" as const, message: "The rate is proportional to y, which keeps shrinking: the decay is exponential, not linear." }].filter((m) => Math.abs(m.value - y) > 0.01),
      };
    },
  },
  {
    id: "ode-halflife",
    conceptId: "first-order-odes",
    kind: "standard",
    difficulty: 2,
    context: "half-life",
    generate(rng) {
      const k = rng.pick([0.05, 0.1, 0.2, 0.35, 0.693]);
      const th = Math.LN2 / k;
      return {
        prompt: md`A quantity obeys $\dfrac{dy}{dt} = -${k}y$ ($t$ in hours). How long does it take to halve?`,
        answerLabel: "t½ =",
        answer: { type: "numeric", value: th, unit: "h", relTol: 0.003 },
        hints: [md`Set $e^{-kt} = \tfrac12$ and take logs.`],
        solution: [md`$t_{1/2} = \dfrac{\ln2}{k} = \dfrac{0.6931}{${k}} = ${fmt(th, 4)}$ h.`, "It doesn't depend on the starting amount: every half-life cuts the remaining quantity in half."],
        misconceptions: [{ value: 0.5 / k, errorType: "algebraic" as const, message: "Solve e^(−kt) = ½: t = ln 2 / k, not 0.5/k." }].filter((m) => Math.abs(m.value - th) > 1e-6),
      };
    },
  },
  {
    id: "ode-euler",
    conceptId: "first-order-odes",
    kind: "standard",
    difficulty: 2,
    context: "Euler's method by hand",
    generate(rng) {
      const y0 = rng.pick([1, 2]);
      const h = rng.pick([0.1, 0.2, 0.5]);
      const f = (t: number, y: number) => t + y;
      const y1 = y0 + h * f(0, y0);
      const y2 = y1 + h * f(h, y1);
      const exact = -2 * h - 1 + (y0 + 1) * Math.exp(2 * h); // y = −t − 1 + (y0 + 1)eᵗ at t = 2h
      return {
        prompt: md`Use **two** steps of Euler's method with $h = ${h}$ to estimate $y(${fmt(2 * h, 2)})$ for $\dfrac{dy}{dt} = t + y$, $y(0) = ${y0}$.`,
        answerLabel: md`y(${fmt(2 * h, 2)}) ≈`,
        answer: { type: "numeric", value: y2, relTol: 0.0005 },
        hints: [md`Euler: $y_{n+1} = y_n + h\,f(t_n, y_n)$.`, md`Step 1: $y_1 = ${y0} + ${h}(0 + ${y0}) = ${fmt(y1, 4)}$.`],
        solution: [md`$y_1 = ${fmt(y1, 4)}$ at $t = ${h}$.`, md`$y_2 = ${fmt(y1, 4)} + ${h}(${h} + ${fmt(y1, 4)}) = ${fmt(y2, 5)}$.`, md`(Exact: $${fmt(exact, 5)}$. Euler underestimates here because the solution curves upward.)`],
        misconceptions: [{ value: y1, errorType: "strategy" as const, message: "That's after one step: take a second step from (h, y₁)." }].filter((m) => Math.abs(m.value - y2) > 1e-9),
      };
    },
  },
  {
    id: "ode-concept",
    conceptId: "first-order-odes",
    kind: "conceptual",
    difficulty: 2,
    context: "reading an ODE",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`For $\dfrac{dy}{dt} = ky\left(1 - \dfrac{y}{K}\right)$ with $k > 0$, the equilibrium $y = K$ is:`,
          options: ["Stable: nearby solutions approach it", "Unstable: nearby solutions move away", "Not an equilibrium", "Stable only if K < 0"],
          fb: ["Right: just below K the slope is positive, just above it's negative, so solutions converge on K.", "That's y = 0 for this equation.", "At y = K the right-hand side is zero, so it is one.", "K is a positive capacity here."],
        },
        {
          prompt: "A slope field for dy/dt = f(t, y) shows:",
          options: ["The slope every solution curve must have as it passes each point", "The solution for one initial condition", "Where f is zero only", "The area under each solution"],
          fb: ["Right: solutions are curves that are tangent to the field everywhere.", "It covers all initial conditions at once.", "Zero-slope points are just where the segments are horizontal.", "Areas aren't shown."],
        },
        {
          prompt: "Halving the step size h in Euler's method roughly:",
          options: ["Halves the error at a fixed end time", "Quarters the error", "Doesn't change the error", "Doubles the error"],
          fb: ["Right: Euler is first-order: global error ∝ h. RK4's error drops 16× instead.", "That's a second-order method.", "Smaller steps follow the curve better.", "Smaller steps reduce, not increase, truncation error (until rounding dominates)."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["The ODE tells you the slope at every point; think about which way the solution is pushed."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ode-cooling",
    conceptId: "first-order-odes",
    kind: "transfer",
    difficulty: 3,
    context: "Newton's law of cooling",
    alsoExercises: ["temperature-heat", "exponents-logarithms"],
    generate(rng) {
      const Ta = rng.pick([20, 22, 25]);
      const T0 = rng.pick([90, 95, 85]);
      const T1 = rng.pick([40, 50, 60]);
      const k = rng.pick([0.05, 0.08, 0.1]);
      const t = Math.log((T0 - Ta) / (T1 - Ta)) / k;
      return {
        prompt: md`A cup of coffee at ${T0} °C cools in a ${Ta} °C room according to $\dfrac{dT}{dt} = -${k}(T - ${Ta})$ ($t$ in minutes). How long until it reaches ${T1} °C?`,
        answerLabel: "t =",
        answer: { type: "numeric", value: t, unit: "minute", relTol: 0.005 },
        hints: [md`Let $\theta = T - T_a$: then $d\theta/dt = -k\theta$, so $\theta = \theta_0e^{-kt}$.`, md`Solve $${T1 - Ta} = ${T0 - Ta}e^{-${k}t}$.`],
        solution: [md`$t = \dfrac{1}{${k}}\ln\dfrac{${T0 - Ta}}{${T1 - Ta}} = ${fmt(t, 4)}$ min.`],
        misconceptions: [{ value: Math.log(T0 / T1) / k, errorType: "conceptual", message: "It's the temperature DIFFERENCE from the room that decays exponentially, not the temperature itself." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "first-order-odes",
  minutes: 40,
  objective: "Model a quantity by its rate of change, solve separable and linear first-order ODEs, and approximate solutions with Euler's method.",
  stages: [
    {
      kind: "motivation",
      title: "Laws of nature are about rates",
      body: md`Physical laws rarely tell you a quantity directly. They tell you how it *changes*: a hot object loses heat at a rate proportional to how much hotter it is than its surroundings; a radioactive sample decays at a rate proportional to how much is left; drag slows a falling body at a rate that depends on its speed.

An equation linking a quantity to its own rate of change is a **differential equation**. Solving one means finding the function that obeys the law at every instant, then using it to predict the future.`,
    },
    {
      kind: "intuition",
      title: "Following the arrows",
      body: md`$\dfrac{dy}{dt} = f(t, y)$ prescribes a slope at every point of the $(t, y)$ plane. Draw a short segment with that slope at each point: a **slope field**. A solution is a curve that follows the segments everywhere, like a leaf floating on a current. The initial condition $y(0) = y_0$ picks which curve.

**Euler's method** follows the arrows numerically: from the current point, step forward a time $h$ along the current slope, recompute the slope, step again. It drifts off the true curve when the slope changes within a step; smaller steps, or smarter methods like **Runge–Kutta**, which sample the slope several times per step, stay closer.`,
      question: {
        type: "choice",
        prompt: md`For $dy/dt = -2y$, what is the slope of the solution through the point $(t, y) = (1, 3)$?`,
        options: ["−6", "−2", "6", "−3"],
        explanation: "Plug y = 3 into the right-hand side: −2 × 3 = −6. The slope doesn't depend on t here.",
      },
    },
    {
      kind: "formal",
      title: "Solution methods",
      body: md`**Separable**: $\dfrac{dy}{dt} = g(t)\,h(y)$. Separate and integrate: $\displaystyle\int\frac{dy}{h(y)} = \int g(t)\,dt$.
- $\dot y = -ky \Rightarrow y = y_0e^{-kt}$, half-life $t_{1/2} = \ln2/k$, time constant $\tau = 1/k$.
- Logistic $\dot y = ky(1 - y/K) \Rightarrow y = \dfrac{K}{1 + (K/y_0 - 1)e^{-kt}}$.

**Linear**: $\dot y + p(t)\,y = q(t)$. Multiply by the integrating factor $\mu = e^{\int p\,dt}$; then $(\mu y)' = \mu q$. For constant coefficients, $\dot y = -k(y - y_\infty)$ gives $y = y_\infty + (y_0 - y_\infty)e^{-kt}$.

**Equilibria** solve $f(y^*) = 0$. Stable if $f'(y^*) < 0$ (nearby solutions return), unstable if $f'(y^*) > 0$.

**Numerical methods** with step $h$:
- Euler: $y_{n+1} = y_n + h\,f(t_n, y_n)$; global error $\sim h$.
- RK4: four slope samples per step; global error $\sim h^4$.
- For $\dot y = -ky$, Euler gives $y_{n+1} = (1 - kh)y_n$: stable only if $kh < 2$.`,
    },
    {
      kind: "visualize",
      title: "Follow the slope field",
      simId: "slope-field",
      params: { ode: 0, k: 1, y0: 2, h: 0.5, method: 2 },
      intro: md`Grey segments are the slope field of $\dot y = -ky$. White is the exact solution; amber is Euler's method and green is RK4, both with step $h$. Click the plot to change $y(0)$.`,
      prediction: {
        type: "choice",
        prompt: "Keep k = 1 and increase h to 1.5. What will Euler's method do?",
        options: ["Overshoot below zero and oscillate around the exact solution", "Follow the exact solution more closely", "Grow without bound", "Stop at zero exactly"],
        explanation: "Each Euler step multiplies y by (1 − kh) = −0.5: the sign flips every step while shrinking. At kh > 2 the factor exceeds 1 in size and the oscillation grows: instability.",
      },
      explore: md`Push $k$ to 2 with $h = 1.2$: $kh = 2.4$ and Euler blows up, while RK4 survives a bit longer. Then switch to Logistic and start from several $y(0)$ values: every positive start converges on the stable equilibrium $y = 2$.`,
    },
    {
      kind: "worked",
      title: "Worked example: draining a tank",
      problem: md`Water drains from a tank so that its volume obeys $\dfrac{dV}{dt} = -0.2V$ L/min, starting from 500 L, while a tap adds 30 L/min. Find $V(t)$ and the long-run volume.`,
      steps: [
        { label: "Model", body: md`$\dfrac{dV}{dt} = 30 - 0.2V = -0.2(V - 150)$.` },
        { label: "Solve", body: md`Linear with $V_\infty = 150$: $V(t) = 150 + (500 - 150)e^{-0.2t} = 150 + 350e^{-0.2t}$.` },
        { label: "Interpret", body: md`The volume decays toward the stable equilibrium 150 L, where inflow equals outflow, with time constant $1/0.2 = 5$ min: after 5 time constants (25 min) less than 1% of the initial 350 L excess remains.` },
      ],
      takeaway: "Rewrite ẏ = a − ky as ẏ = −k(y − y∞): the solution relaxes exponentially toward the equilibrium y∞.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ode-decay" },
    { kind: "independent", title: "On your own", templateIds: ["ode-halflife", "ode-euler", "ode-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is a first-order ODE, how do you solve a separable one, and how does Euler's method approximate solutions?",
      keyIdeas: ["dy/dt = f(t, y) prescribes slopes; solutions follow the slope field", "Separate variables and integrate", "ẏ = −ky gives exponential decay; half-life ln 2/k", "Equilibria: f(y*) = 0, stable if f′(y*) < 0", "Euler: yₙ₊₁ = yₙ + h f; error ∝ h; unstable if kh > 2"],
      modelAnswer: md`A first-order ODE gives the rate of change of $y$ in terms of $t$ and $y$, so it defines a slope at every point and solutions are curves that follow that slope field from an initial value. A separable equation is solved by moving all the $y$ terms to one side and integrating; $\dot y = -ky$ gives $y_0e^{-kt}$ with half-life $\ln 2/k$. Equilibria are where the rate is zero. Euler's method steps along the current slope, $y_{n+1} = y_n + hf$, with error proportional to $h$; for decay problems it goes unstable if $kh > 2$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[second-order-odes]] model oscillators; they are rewritten as pairs of first-order equations to be solved numerically.
- [[numerical-odes]] develops Runge–Kutta methods and adaptive step sizes properly.
- Every explicit CFD time step is Euler's method (or a Runge–Kutta step) applied to millions of coupled ODEs at once, and [[stability-cfl|stability limits]] like $kh < 2$ reappear as the CFL condition.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ode-decay", "ode-euler", "ode-cooling"], count: 3, pass: 2 / 3 },
  ],
};
