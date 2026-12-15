import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const overshootPct = (zeta: number) => 100 * Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta));

export const templates: ProblemTemplate[] = [
  {
    id: "lt-transform",
    conceptId: "laplace-transform",
    kind: "standard",
    difficulty: 1,
    context: "transform of a standard function",
    generate(rng) {
      const A = rng.pick([2, 3, 5]);
      const s0 = rng.pick([1, 2, 4]);
      const v = rng.pick([
        { f: md`${A}e^{-3t}`, F: md`\dfrac{${A}}{s + 3}`, val: A / (s0 + 3) },
        { f: md`${A}`, F: md`\dfrac{${A}}{s}`, val: A / s0 },
        { f: md`${A}t`, F: md`\dfrac{${A}}{s^2}`, val: A / (s0 * s0) },
        { f: md`${A}\sin 2t`, F: md`\dfrac{${2 * A}}{s^2 + 4}`, val: (2 * A) / (s0 * s0 + 4) },
        { f: md`${A}\cos 2t`, F: md`\dfrac{${A}s}{s^2 + 4}`, val: (A * s0) / (s0 * s0 + 4) },
      ]);
      return {
        prompt: md`Find the Laplace transform $F(s)$ of $f(t) = ${v.f}$ (for $t \ge 0$) and evaluate it at $s = ${s0}$.`,
        answerLabel: `F(${s0}) =`,
        answer: { type: "numeric", value: v.val, relTol: 0.005 },
        hints: [md`$\mathcal{L}\{f\} = \int_0^\infty f(t)e^{-st}\,dt$; or use the table: $1 \to 1/s$, $t \to 1/s^2$, $e^{-at} \to 1/(s + a)$, $\sin\omega t \to \omega/(s^2 + \omega^2)$, $\cos\omega t \to s/(s^2 + \omega^2)$.`],
        solution: [md`$F(s) = ${v.F}$, so $F(${s0}) = ${fmt(v.val, 4)}$.`],
        misconceptions: [],
      };
    },
  },
  {
    id: "lt-final-value",
    conceptId: "laplace-transform",
    kind: "standard",
    difficulty: 2,
    context: "final value theorem",
    generate(rng) {
      const b = rng.pick([2, 4, 6, 10]);
      const c = rng.pick([1, 3, 5]);
      const d = rng.pick([2, 4, 5, 8]);
      const M = rng.pick([1, 2, 3]);
      const ans = (M * b) / d;
      return {
        prompt: md`A system has transfer function $G(s) = \dfrac{${b}}{s^2 + ${c}s + ${d}}$. A step input of size ${M} is applied. What value does the output settle to?`,
        answerLabel: "y(∞) =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`A step of size $M$ has transform $M/s$, so $Y(s) = G(s)M/s$.`, md`Final value theorem: $y(\infty) = \lim_{s\to0} sY(s) = M\,G(0)$, valid because the poles are in the left half-plane.`],
        solution: [md`$y(\infty) = ${M}\times G(0) = ${M}\times\dfrac{${b}}{${d}} = ${fmt(ans, 4)}$.`, "G(0) is the system's DC (steady-state) gain."],
        misconceptions: [
          { value: b * M, errorType: "algebraic" as const, message: "Evaluate G at s = 0: the constant term in the denominator remains." },
          { value: (b * M) / c, errorType: "algebraic" as const, message: "At s = 0 the s-term vanishes; divide by the constant term." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "lt-inverse",
    conceptId: "laplace-transform",
    kind: "standard",
    difficulty: 3,
    context: "inverse transform by partial fractions",
    generate(rng) {
      const A = rng.pick([2, 6, 12]);
      const a = rng.pick([1, 2]);
      const b = rng.pick([3, 4, 5]);
      const t0 = rng.pick([0.5, 1, 2]);
      const ans = (A / (b - a)) * (Math.exp(-a * t0) - Math.exp(-b * t0));
      return {
        prompt: md`Find $y(t)$ for $Y(s) = \dfrac{${A}}{(s + ${a})(s + ${b})}$ and evaluate it at $t = ${t0}$.`,
        answerLabel: `y(${t0}) =`,
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`Partial fractions: $\dfrac{${A}}{(s + ${a})(s + ${b})} = \dfrac{P}{s + ${a}} + \dfrac{R}{s + ${b}}$. Cover-up: $P = ${A}/(${b} - ${a})$.`, md`$\dfrac{1}{s + a} \to e^{-at}$.`],
        solution: [
          md`$P = \dfrac{${A}}{${b} - ${a}} = ${fmt(A / (b - a), 4)}$, $R = -P$.`,
          md`$y(t) = ${fmt(A / (b - a), 4)}\,(e^{-${a}t} - e^{-${b}t})$.`,
          md`$y(${t0}) = ${fmt(A / (b - a), 4)}\times(${fmt(Math.exp(-a * t0), 4)} - ${fmt(Math.exp(-b * t0), 4)}) = ${fmt(ans, 4)}$.`,
        ],
        misconceptions: [
          { value: A * (Math.exp(-a * t0) - Math.exp(-b * t0)), errorType: "algebraic" as const, message: "Find the partial-fraction coefficients: P = A/(b − a), not A." },
          { value: (A / (b - a)) * (Math.exp(-a * t0) + Math.exp(-b * t0)), errorType: "sign" as const, message: "The second coefficient is −P: the terms subtract, so y(0) = 0." },
        ],
      };
    },
  },
  {
    id: "lt-overshoot",
    conceptId: "laplace-transform",
    kind: "standard",
    difficulty: 2,
    context: "overshoot from the characteristic polynomial",
    generate(rng) {
      const v = rng.pick([
        { c: 2, k: 4 },
        { c: 4, k: 16 },
        { c: 2, k: 16 },
        { c: 6, k: 25 },
        { c: 3, k: 9 },
        { c: 1, k: 4 },
      ]);
      const wn = Math.sqrt(v.k);
      const zeta = v.c / (2 * wn);
      const ans = overshootPct(zeta);
      return {
        prompt: md`A system has transfer function $G(s) = \dfrac{${v.k}}{s^2 + ${v.c}s + ${v.k}}$. By what percentage does its unit-step response overshoot the final value?`,
        answerLabel: "overshoot (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Match $s^2 + 2\zeta\omega_ns + \omega_n^2$: $\omega_n = \sqrt{${v.k}}$, $\zeta = ${v.c}/(2\omega_n)$.`, md`Overshoot $= 100\,e^{-\pi\zeta/\sqrt{1 - \zeta^2}}$ %.`],
        solution: [md`$\omega_n = ${fmt(wn, 4)}$ rad/s, $\zeta = ${fmt(zeta, 4)}$.`, md`Overshoot $= 100\,e^{-\pi\times${fmt(zeta, 3)}/\sqrt{1 - ${fmt(zeta * zeta, 3)}}} = ${fmt(ans, 3)}$ %.`],
        misconceptions: [
          { value: overshootPct(v.c / wn), errorType: "algebraic" as const, message: "The s-coefficient is 2ζωn, so ζ = c/(2ωn)." },
          { value: 100 * Math.exp(-Math.PI * zeta), errorType: "algebraic" as const, message: "The exponent is −πζ/√(1 − ζ²)." },
        ].filter((m) => Number.isFinite(m.value) && Math.abs(m.value - ans) / ans > 0.02),
      };
    },
  },
  {
    id: "lt-settling",
    conceptId: "laplace-transform",
    kind: "standard",
    difficulty: 2,
    context: "settling time from pole positions",
    generate(rng) {
      const sigma = rng.pick([0.5, 1, 2, 4]);
      const wd = rng.pick([3, 5, 8]);
      const ans = 4 / sigma;
      return {
        prompt: md`A stable system's dominant poles are at $s = -${sigma} \pm ${wd}i$. Estimate its 2 % settling time.`,
        answerLabel: "t_s ≈",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`The envelope of the response decays as $e^{-\sigma t}$, set by the real part.`, md`It falls to 2 % when $e^{-\sigma t} \approx 0.02$, i.e. $\sigma t \approx 4$.`],
        solution: [md`$t_s \approx 4/\sigma = 4/${sigma} = ${fmt(ans, 3)}$ s.`, md`The imaginary part, ${wd} rad/s, sets how fast it rings (period $2\pi/${wd} = ${fmt((2 * Math.PI) / wd, 3)}$ s), not how fast it settles.`],
        misconceptions: [
          { value: 4 / wd, errorType: "conceptual" as const, message: "The decay rate is the real part of the pole; the imaginary part is the ringing frequency." },
          { value: 1 / sigma, errorType: "conceptual" as const, message: "1/σ is one time constant (37 % remaining). 2 % takes about 4 time constants." },
        ],
      };
    },
  },
  {
    id: "lt-concept",
    conceptId: "laplace-transform",
    kind: "conceptual",
    difficulty: 2,
    context: "poles and transfer functions",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A transfer function has a pole at s = +0.5. Its step response:",
          options: ["Grows without bound, like e^(0.5t)", "Settles quickly", "Oscillates with constant amplitude", "Is zero"],
          fb: ["Right. A pole in the right half-plane is an unstable mode.", "Settling needs every pole in the left half-plane.", "Constant oscillation needs poles exactly on the imaginary axis.", "The mode is excited by the step."],
        },
        {
          prompt: "Why does the Laplace transform turn a linear ODE into algebra?",
          options: ["Differentiation in t becomes multiplication by s (minus initial values)", "It removes all the derivatives' coefficients", "It only works for first-order equations", "It approximates the solution numerically"],
          fb: ["Right: L{y'} = sY − y(0), so derivatives become powers of s.", "The coefficients stay; they become polynomial coefficients in s.", "It works for any order of linear constant-coefficient ODE.", "It is exact."],
        },
        {
          prompt: "Poles at s = ±3i (on the imaginary axis) produce a step response that:",
          options: ["Oscillates forever at 3 rad/s without decaying", "Decays in about 4/3 s", "Grows", "Never moves"],
          fb: ["Right: zero damping. This is marginal stability.", "There's no real part, so no decay.", "Without a positive real part, it doesn't grow.", "It oscillates around the final value."],
        },
        {
          prompt: "A pure time delay of T seconds multiplies a signal's transform by:",
          options: ["e^(−sT)", "1/(sT)", "sT", "1/(1 + sT)"],
          fb: ["Right, the shift theorem. Delays are not rational functions of s, which is why they are hard to control.", "That is an integrator scaled by T.", "That is a scaled differentiator.", "That is a first-order lag, which smooths rather than delays."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Each pole p contributes a term e^(pt) to the response."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "lt-sag",
    conceptId: "laplace-transform",
    kind: "transfer",
    difficulty: 3,
    context: "overshoot of a car's suspension under a sudden load",
    alsoExercises: ["second-order-odes", "newtons-laws"],
    generate(rng) {
      const m = rng.pick([250, 300, 400]);
      const k = rng.pick([18000, 25000, 30000]);
      const c = rng.pick([1200, 1800, 2400]);
      const zeta = c / (2 * Math.sqrt(k * m));
      const ans = overshootPct(zeta);
      return {
        prompt: md`One corner of a car is modelled as a mass ${m} kg on a spring $k = ${k}$ N/m and damper $c = ${c}$ N·s/m, so its displacement under a force obeys $m\ddot x + c\dot x + kx = F(t)$. A heavy load is dropped suddenly into the boot (a step force). By what percentage does the body dip past its final sagged position before settling?`,
        answerLabel: "overshoot (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Transform: $X(s)/F(s) = 1/(ms^2 + cs + k)$, a standard second-order system.`, md`$\omega_n = \sqrt{k/m}$ and $\zeta = c/(2\sqrt{km})$.`],
        solution: [
          md`$\omega_n = \sqrt{${k}/${m}} = ${fmt(Math.sqrt(k / m), 4)}$ rad/s; $\zeta = ${c}/(2\sqrt{${k}\times${m}}) = ${fmt(zeta, 4)}$.`,
          md`Overshoot $= 100\,e^{-\pi\zeta/\sqrt{1 - \zeta^2}} = ${fmt(ans, 3)}$ %.`,
          "Passenger cars typically sit around ζ ≈ 0.2–0.4: softer feels more comfortable, but bounces more.",
        ],
        misconceptions: [
          { value: overshootPct(c / (2 * k)), errorType: "algebraic" as const, message: "ζ = c/(2√(km)): the mass belongs inside the square root." },
          { value: overshootPct(Math.min(0.99, c / Math.sqrt(k * m))), errorType: "algebraic" as const, message: "Don't forget the factor 2: c = 2ζ√(km)." },
        ].filter((mm) => Math.abs(mm.value - ans) / ans > 0.02),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "laplace-transform",
  minutes: 45,
  objective: "Transform linear ODEs into algebraic equations, invert them with partial fractions, write transfer functions, and read a system's speed, overshoot and stability from its poles.",
  stages: [
    {
      kind: "motivation",
      title: "Solving differential equations with algebra",
      body: md`Circuits, suspensions, autopilots, sensors and heat exchangers are all described by linear ODEs with constant coefficients. The Laplace transform turns every derivative into a multiplication by $s$, so an ODE becomes an algebraic equation you can rearrange. Engineers go further: they describe a system by its transfer function and judge its behaviour, how fast, how bouncy, whether stable, from a few points in the complex plane called poles. That is the language of control engineering.`,
    },
    {
      kind: "intuition",
      title: "Testing a signal against exponentials",
      body: md`The transform $F(s) = \int_0^\infty f(t)e^{-st}\,dt$ weighs the signal against the decaying exponential $e^{-st}$ for every value of $s$. Its key property comes from integrating by parts: the transform of $f'$ is $sF(s) - f(0)$. So for a system starting at rest, $\dfrac{d}{dt}$ becomes "multiply by $s$", and an ODE like $\tau\dot y + y = u$ becomes $(\tau s + 1)Y = U$.

The ratio $Y/U = 1/(\tau s + 1)$ is the system's **transfer function**. Its pole at $s = -1/\tau$ is exactly the exponent in the response $e^{-t/\tau}$: poles are the system's natural modes.`,
      question: {
        type: "choice",
        prompt: "A system obeys ẏ + 2y = u, starting from rest. Its transfer function Y(s)/U(s) is:",
        options: ["1/(s + 2)", "s + 2", "2/s", "1/(2s + 1)"],
        explanation: "Transform: sY + 2Y = U, so Y/U = 1/(s + 2), with a pole at s = −2: the response decays like e^(−2t).",
      },
    },
    {
      kind: "formal",
      title: "Transforms, transfer functions and poles",
      body: md`**Definition.** $F(s) = \mathcal L\{f\} = \displaystyle\int_0^\infty f(t)e^{-st}\,dt$, with $s$ a complex number.

| $f(t)$ | $F(s)$ |
|---|---|
| $1$ (unit step) | $1/s$ |
| $t$ | $1/s^2$ |
| $e^{-at}$ | $1/(s + a)$ |
| $\sin\omega t$ | $\omega/(s^2 + \omega^2)$ |
| $\cos\omega t$ | $s/(s^2 + \omega^2)$ |
| $e^{-at}f(t)$ | $F(s + a)$ |
| $f(t - T)$ (delayed) | $e^{-sT}F(s)$ |

**Properties.** $\mathcal L\{f'\} = sF - f(0)$; $\mathcal L\{f''\} = s^2F - sf(0) - f'(0)$; integration divides by $s$. **Final value theorem:** if all poles of $sF(s)$ are in the left half-plane, $\lim_{t\to\infty}f(t) = \lim_{s\to0}sF(s)$.

**Inverting.** Split $F(s)$ into [[integration-techniques|partial fractions]] and read each term off the table.

**Transfer function.** For a system at rest, $G(s) = Y(s)/U(s)$. Its **poles** (roots of the denominator) give the natural modes $e^{pt}$:
- real part $< 0$: decays; $> 0$: grows (unstable); $= 0$: persists;
- imaginary part $\pm\omega_d$: oscillation at $\omega_d$.

**The standard second-order system** $G(s) = \dfrac{\omega_n^2}{s^2 + 2\zeta\omega_ns + \omega_n^2}$, the same as the [[second-order-odes|damped oscillator]]. For $0 < \zeta < 1$, poles $-\zeta\omega_n \pm i\omega_n\sqrt{1 - \zeta^2}$, and the step response has
$$\text{overshoot} = e^{-\pi\zeta/\sqrt{1 - \zeta^2}},\qquad t_{\text{peak}} = \frac{\pi}{\omega_d},\qquad t_{s,2\%} \approx \frac{4}{\zeta\omega_n}.$$`,
    },
    {
      kind: "visualize",
      title: "Poles and the step response",
      simId: "poles",
      params: { zeta: 0.3, wn: 2 },
      intro: md`Left: the poles of the standard second-order system in the complex $s$-plane. Right: its response to a unit step. The dashed arc has radius $\omega_n$.`,
      prediction: {
        type: "choice",
        prompt: "Keep ωn fixed and lower ζ toward 0. The poles move:",
        options: ["Along the arc toward the imaginary axis, and the ringing lasts longer", "Away from the imaginary axis, settling faster", "Onto the real axis", "They don't move"],
        explanation: "The real part −ζωn shrinks, so the oscillation decays more slowly, while |s| stays ωn.",
      },
      explore: md`Slide $\zeta$ through 1: the two poles meet on the real axis and split along it, and the overshoot disappears. Push $\zeta$ well above 1 and the response becomes sluggish, because one pole creeps toward the origin. Now make $\zeta$ negative: the poles cross into the right half-plane and the response grows. Finally change $\omega_n$ with $\zeta$ fixed: the whole response speeds up or slows down without changing its shape. Speed comes from the distance to the origin; damping comes from the angle.`,
    },
    {
      kind: "worked",
      title: "Worked example: solving an ODE by transform",
      problem: md`Solve $\ddot y + 3\dot y + 2y = 1$ for $t \ge 0$ with $y(0) = \dot y(0) = 0$.`,
      steps: [
        { label: "Transform", body: md`$(s^2 + 3s + 2)Y = \dfrac1s$, so $Y = \dfrac{1}{s(s + 1)(s + 2)}$.` },
        { label: "Partial fractions", body: md`$Y = \dfrac{A}{s} + \dfrac{B}{s + 1} + \dfrac{C}{s + 2}$. Cover-up: $A = \dfrac{1}{1\cdot2} = \tfrac12$, $B = \dfrac{1}{(-1)(1)} = -1$, $C = \dfrac{1}{(-2)(-1)} = \tfrac12$.` },
        { label: "Invert", body: md`$y(t) = \tfrac12 - e^{-t} + \tfrac12e^{-2t}$.` },
        { label: "Check", body: md`$y(0) = \tfrac12 - 1 + \tfrac12 = 0$. The final value $\tfrac12$ agrees with the final value theorem: $\lim_{s\to0} sY = \tfrac12$. The poles $-1$ and $-2$ are real: $\zeta = 3/(2\sqrt2) = 1.06$, overdamped, so no overshoot.` },
      ],
      takeaway: "Transform, solve the algebra, split into partial fractions, invert term by term; initial conditions are built in.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "lt-transform" },
    { kind: "independent", title: "On your own", templateIds: ["lt-final-value", "lt-inverse", "lt-overshoot", "lt-settling", "lt-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how the Laplace transform solves a linear ODE, what a transfer function and its poles are, and how pole positions relate to the response.",
      keyIdeas: ["F(s) = ∫ f e^(−st) dt", "L{f'} = sF − f(0): derivatives → powers of s", "Partial fractions and table to invert", "G(s) = Y/U for a system at rest", "Poles = natural modes e^(pt); left half-plane = stable", "Second order: ζ sets overshoot, ζωn sets settling (≈ 4/ζωn)"],
      modelAnswer: md`The Laplace transform $F(s) = \int_0^\infty f e^{-st}dt$ turns differentiation into multiplication by $s$ (minus initial values), so a linear constant-coefficient ODE becomes an algebraic equation. Solve for $Y(s)$, split it into partial fractions and invert each term from a table. For a system at rest, the transfer function $G(s) = Y/U$ captures its dynamics, and its poles are the exponents of its natural modes $e^{pt}$. Poles in the left half-plane decay (stable), on the imaginary axis persist, and in the right half-plane grow. For a second-order system, the damping ratio, the angle of the poles, sets the overshoot $e^{-\pi\zeta/\sqrt{1 - \zeta^2}}$, and the real part sets the settling time, about $4/(\zeta\omega_n)$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[feedback-control|Feedback control]] is designed by moving a system's poles where you want them.
- The [[rc-circuits|RC circuit]] is $1/(RCs + 1)$; set $s = i\omega$ in any transfer function and you get its frequency response, as in [[forced-oscillations]].
- [[aircraft-stability|Aircraft dynamic modes]] (short period, phugoid) are pairs of poles; handling qualities are specified by their damping and frequency.
- The [[stability-cfl|stability of numerical schemes]] is the same question asked of a discrete-time system: are its modes decaying?`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["lt-final-value", "lt-inverse", "lt-sag"], count: 3, pass: 2 / 3 },
  ],
};
