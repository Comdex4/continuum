import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "fc-p-offset",
    conceptId: "feedback-control",
    kind: "standard",
    difficulty: 1,
    context: "steady-state error under proportional control",
    generate(rng) {
      const K = rng.pick([0.5, 1, 2]);
      const Kp = rng.pick([2, 4, 9]);
      const R = rng.pick([10, 20, 30]);
      const L = K * Kp;
      const ans = (R * L) / (1 + L);
      return {
        prompt: md`An oven's temperature responds to heater power with a steady-state gain of ${K} K per percent of power. A proportional controller sets power $= ${Kp}\,\%/\text{K}\times$ (setpoint − temperature). The setpoint is raised by ${R} K. By how much does the oven temperature finally rise?`,
        answerLabel: "ΔT =",
        answer: { type: "numeric", value: ans, unit: "K", relTol: 0.005 },
        hints: [md`In steady state, $y = K\,K_p(r - y)$.`, md`Solve: $y = \dfrac{KK_p}{1 + KK_p}\,r$.`],
        solution: [md`Loop gain $KK_p = ${fmt(L, 3)}$.`, md`$\Delta T = ${R}\times\dfrac{${fmt(L, 3)}}{1 + ${fmt(L, 3)}} = ${fmt(ans, 4)}$ K, leaving an offset of ${fmt(R - ans, 3)} K. Proportional action needs a nonzero error to produce any power at all.`],
        misconceptions: [
          { value: R, errorType: "conceptual" as const, message: "Proportional control alone leaves a steady-state error: the output stops short of the setpoint." },
          { value: R * L, errorType: "algebraic" as const, message: "The controller acts on the error r − y, not on r: solve y = KKp(r − y)." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "fc-closed-tau",
    conceptId: "feedback-control",
    kind: "standard",
    difficulty: 2,
    context: "closed-loop time constant",
    generate(rng) {
      const K = rng.pick([1, 2, 0.5]);
      const tau = rng.pick([4, 10, 30]);
      const Kp = rng.pick([1, 3, 4, 9]);
      const ans = tau / (1 + K * Kp);
      return {
        prompt: md`A process has transfer function $G(s) = \dfrac{${K}}{${tau}s + 1}$ (time in seconds). Under proportional control with $K_p = ${Kp}$, what is the closed-loop time constant?`,
        answerLabel: "τ_cl =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.005 },
        hints: [md`Closed loop: $\dfrac{K_pG}{1 + K_pG} = \dfrac{KK_p}{\tau s + 1 + KK_p}$.`, md`Divide through by $1 + KK_p$ to read off the new time constant.`],
        solution: [md`$\tau_{cl} = \dfrac{\tau}{1 + KK_p} = \dfrac{${tau}}{1 + ${fmt(K * Kp, 3)}} = ${fmt(ans, 4)}$ s.`, "Feedback makes the system faster; the price is larger control effort at the start of a step."],
        misconceptions: [
          { value: tau / (K * Kp), errorType: "algebraic" as const, message: "The denominator is 1 + KKp, from τs + 1 + KKp." },
          { value: tau, errorType: "conceptual" as const, message: "Closing the loop moves the pole: the closed-loop system is faster than the plant." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "fc-gain-for-error",
    conceptId: "feedback-control",
    kind: "standard",
    difficulty: 2,
    context: "choosing a proportional gain",
    generate(rng) {
      const K = rng.pick([0.5, 1.5, 2, 4]);
      const pct = rng.pick([1, 2, 5, 10]);
      const e = pct / 100;
      const ans = (1 / e - 1) / K;
      return {
        prompt: md`A plant has steady-state gain ${K}. What proportional gain $K_p$ keeps the steady-state error after a step change in setpoint to ${pct} % of the step?`,
        answerLabel: "K_p =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`Steady-state error fraction $= \dfrac{1}{1 + KK_p}$.`],
        solution: [md`$\dfrac{1}{1 + ${K}K_p} = ${e}$ gives $K_p = \dfrac{1/${e} - 1}{${K}} = ${fmt(ans, 4)}$.`, "High gains like this amplify sensor noise and, with any delay in the loop, can destabilise it. Integral action removes the error instead."],
        misconceptions: [
          { value: 1 / e / K, errorType: "algebraic" as const, message: "Solve 1/(1 + KKp) = e: subtract the 1 before dividing by K." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "fc-pi-damping",
    conceptId: "feedback-control",
    kind: "standard",
    difficulty: 3,
    context: "damping of a PI loop",
    generate(rng) {
      const tau = rng.pick([1, 2, 5]);
      const Kp = rng.pick([0.5, 1, 2, 4]);
      const Ki = rng.pick([0.5, 1, 2, 4]);
      const ans = (1 + Kp) / (2 * Math.sqrt(tau * Ki));
      return {
        prompt: md`A PI controller $C(s) = K_p + K_i/s$ with $K_p = ${Kp}$ and $K_i = ${Ki}$ s⁻¹ controls the plant $G(s) = \dfrac{1}{${tau}s + 1}$. What is the damping ratio of the closed-loop poles?`,
        answerLabel: "ζ =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`Characteristic equation: $1 + CG = 0$, i.e. $${tau}s^2 + (1 + K_p)s + K_i = 0$.`, md`Divide by ${tau} and match $s^2 + 2\zeta\omega_ns + \omega_n^2$.`],
        solution: [
          md`$s^2 + \dfrac{1 + ${Kp}}{${tau}}s + \dfrac{${Ki}}{${tau}} = 0$, so $\omega_n = \sqrt{${Ki}/${tau}} = ${fmt(Math.sqrt(Ki / tau), 4)}$ rad/s.`,
          md`$2\zeta\omega_n = ${fmt((1 + Kp) / tau, 4)}$, so $\zeta = ${fmt(ans, 4)}$${ans < 1 ? " (underdamped: expect some overshoot)" : " (no oscillation)"}.`,
        ],
        misconceptions: [
          { value: Kp / (2 * Math.sqrt(tau * Ki)), errorType: "algebraic" as const, message: "The plant's own damping adds to Kp: the s-coefficient is 1 + Kp." },
          { value: (1 + Kp) / (2 * Math.sqrt(Ki / tau)), errorType: "algebraic" as const, message: "Divide the whole equation by τ first: ωn = √(Ki/τ) and 2ζωn = (1 + Kp)/τ." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "fc-concept",
    conceptId: "feedback-control",
    kind: "conceptual",
    difficulty: 2,
    context: "what each term of a PID does",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why does adding integral action remove the steady-state error after a step?",
          options: ["The integral keeps growing while any error remains, so the loop can only settle with zero error", "It makes the controller faster", "It filters sensor noise", "It reduces the plant gain"],
          fb: ["Right. In steady state the integral must stop changing, which requires e = 0.", "It usually makes the response slower and more oscillatory.", "Integral action doesn't filter the measurement.", "The plant is unchanged."],
        },
        {
          prompt: "What is the main benefit and the main drawback of derivative action?",
          options: ["It adds damping by reacting to the rate of change, but amplifies high-frequency sensor noise", "It removes offset, but causes windup", "It speeds up the response, but adds offset", "It has no drawbacks"],
          fb: ["Right. So derivative terms are usually filtered and act on the measurement rather than the error.", "That describes integral action.", "Derivative action doesn't add offset.", "Noise amplification is a real limit."],
        },
        {
          prompt: "A loop that was well behaved starts oscillating with growing amplitude after the gain is raised. The most likely cause is:",
          options: ["Delay or lag in the loop: at high gain the correction arrives too late and reinforces the error", "The setpoint is too high", "Integral action is switched off", "The sensor is too accurate"],
          fb: ["Right. Every real loop has lag, which limits how much gain it can tolerate.", "Setpoint size doesn't change stability of a linear loop.", "Removing integral action makes loops more stable, not less.", "Accuracy doesn't destabilise loops."],
        },
        {
          prompt: "Integrator windup happens when:",
          options: ["The actuator saturates, so the error persists and the integral keeps growing, causing a large overshoot once it unsaturates", "The derivative gain is too small", "The plant has no delay", "The setpoint is constant"],
          fb: ["Right. Anti-windup logic stops integrating while the actuator is at its limit.", "Windup involves the integral term.", "Delay isn't required for windup.", "It happens after setpoint changes or large disturbances."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["P reacts to the present error, I to its accumulated past, D to its trend."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fc-drone",
    conceptId: "feedback-control",
    kind: "transfer",
    difficulty: 3,
    context: "altitude hold for a quadcopter",
    alsoExercises: ["newtons-laws", "second-order-odes"],
    generate(rng) {
      const m = rng.pick([0.8, 1.2, 2.5]);
      const Kp = rng.pick([8, 12, 20]);
      const zeta = rng.pick([0.6, 0.7, 0.8]);
      const ans = 2 * zeta * Math.sqrt(Kp * m);
      return {
        prompt: md`A ${m} kg quadcopter holds altitude by adjusting thrust around its hover value: extra thrust $\Delta T = K_p(h_{\text{set}} - h) - K_d\dot h$. With $K_p = ${Kp}$ N/m, what derivative gain gives the altitude loop a damping ratio of ${zeta}?`,
        answerLabel: "K_d =",
        answer: { type: "numeric", value: ans, unit: "N*s/m", relTol: 0.005 },
        hints: [md`Newton: $m\ddot h = \Delta T$. Substitute the control law and transform: $ms^2 + K_ds + K_p = 0$.`, md`Match $s^2 + 2\zeta\omega_ns + \omega_n^2$: $\omega_n = \sqrt{K_p/m}$, $K_d = 2\zeta\sqrt{K_pm}$.`],
        solution: [
          md`$\omega_n = \sqrt{${Kp}/${m}} = ${fmt(Math.sqrt(Kp / m), 4)}$ rad/s.`,
          md`$K_d = 2\zeta m\omega_n = 2\times${zeta}\times\sqrt{${Kp}\times${m}} = ${fmt(ans, 4)}$ N·s/m.`,
          "Without the derivative term the drone would bob up and down forever: a pure double integrator under proportional control has zero damping. Real flight controllers add integral action for battery sag and wind.",
        ],
        misconceptions: [
          { value: 2 * zeta * Math.sqrt(Kp / m), errorType: "algebraic" as const, message: "That's 2ζωn, the coefficient after dividing by m. Multiply back by m: Kd = 2ζ√(Kp m)." },
          { value: zeta * Math.sqrt(Kp * m), errorType: "algebraic" as const, message: "The s-coefficient is 2ζωn: keep the factor 2." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "feedback-control",
  minutes: 50,
  objective: "Analyse a feedback loop with transfer functions, explain what proportional, integral and derivative action each do, predict steady-state error and closed-loop poles, and recognise the limits set by lag, noise and saturation.",
  stages: [
    {
      kind: "motivation",
      title: "Measure, compare, correct",
      body: md`A thermostat, cruise control, a drone's attitude loop, an autopilot, the fan speed of a wind tunnel and the pressure regulator on a test rig all work the same way: they measure what is happening, compare it with what should be happening, and correct. Feedback lets a system hit its target even when the plant is imperfectly known and disturbances push it around. It can also make a stable system oscillate, so knowing how to analyse a loop matters as much as knowing how to build one.`,
    },
    {
      kind: "intuition",
      title: "Present, past and future error",
      body: md`**Proportional:** push in proportion to how far off you are now. Bigger gain, faster response, but with a constant load (a hill, a draughty room) a proportional controller can only produce effort if some error remains: it settles short of the target.

**Integral:** keep adding up the error over time. As long as any error remains, the correction grows, so the only place the loop can settle is exactly on target.

**Derivative:** react to how fast the error is changing, easing off before overshooting. It acts like a damper.

The catch is lag: the plant takes time to respond, so a correction based on the present error arrives late. Push hard enough and the corrections start chasing their own tail.`,
      question: {
        type: "choice",
        prompt: "A car's cruise control uses only proportional action. On a long, steady uphill, the speed settles:",
        options: ["Slightly below the setpoint", "Exactly at the setpoint", "Above the setpoint", "Oscillating forever"],
        explanation: "The extra throttle needed for the hill can only come from a speed error. Integral action would remove that error.",
      },
    },
    {
      kind: "formal",
      title: "The feedback loop in transfer functions",
      body: md`With reference $r$, output $y$, error $e = r - y$, controller $C(s)$ and plant $G(s)$:
$$\frac{Y}{R} = \frac{CG}{1 + CG},\qquad \frac{E}{R} = \frac{1}{1 + CG}.$$
The closed-loop poles are the roots of the **characteristic equation** $1 + C(s)G(s) = 0$: feedback moves the poles.

**PID:** $C(s) = K_p + \dfrac{K_i}{s} + K_ds$ (in practice the derivative is filtered and applied to $y$ rather than $e$).

**Proportional control of a first-order plant** $G = K/(\tau s + 1)$:
$$\frac{Y}{R} = \frac{KK_p}{\tau s + 1 + KK_p}:\qquad \tau_{cl} = \frac{\tau}{1 + KK_p},\qquad e_{ss} = \frac{1}{1 + KK_p}.$$

**Integral action** puts a $1/s$ in the loop, so by the [[laplace-transform|final value theorem]] $e_{ss} = \lim_{s\to0}\dfrac{1}{1 + CG} = 0$ for a step. With PI on the same plant the closed loop is second order: $\tau s^2 + (1 + KK_p)s + KK_i = 0$.

**Limits.**
- *Lag and delay:* a delay $e^{-sT}$ adds phase lag that grows with frequency; above some gain the loop oscillates and then goes unstable.
- *Noise:* derivative action amplifies measurement noise.
- *Saturation:* actuators have limits; an integrator that keeps growing while saturated causes **windup**.

**Tuning** in practice: start with P, raise it until the response is brisk, add I to remove offset, add D if it overshoots. Rules such as Ziegler–Nichols give starting values from a step test.`,
    },
    {
      kind: "visualize",
      title: "Tuning a PID loop",
      simId: "pid",
      params: { plant: 0, kp: 2, ki: 0, kd: 0, dist: 0 },
      intro: md`The setpoint (grey) steps to 1 at $t = 1$ s; the output is amber and the controller's effort $u$ is blue below. The plant's steady-state gain is 1.`,
      prediction: {
        type: "choice",
        prompt: "With proportional gain only, Kp = 2, where does the output settle?",
        options: ["At 2/3 of the setpoint", "Exactly at the setpoint", "At half the setpoint", "At twice the setpoint"],
        explanation: "KKp/(1 + KKp) = 2/3. The remaining third is the error needed to make the effort.",
      },
      explore: md`Raise $K_p$: the offset shrinks and the response quickens, but look at the effort spike. Add a little $K_i$: the offset vanishes; too much and it overshoots. Switch on the load disturbance and compare P with PI. Then pick the lightly damped plant: proportional gain makes it ring; add $K_d$ to calm it. Finally choose the plant with a delay and raise $K_p$ toward 7: the oscillations last longer and longer, and beyond about 7 they grow. That is the limit every real loop lives with.`,
    },
    {
      kind: "worked",
      title: "Worked example: designing a PI controller",
      problem: md`A plant $G(s) = 1/(2s + 1)$ needs zero steady-state error and closed-loop poles with $\omega_n = 1$ rad/s and $\zeta = 0.7$. Choose $K_p$ and $K_i$.`,
      steps: [
        { label: "Characteristic equation", body: md`$1 + \left(K_p + \dfrac{K_i}{s}\right)\dfrac{1}{2s + 1} = 0 \Rightarrow 2s^2 + (1 + K_p)s + K_i = 0$, i.e. $s^2 + \dfrac{1 + K_p}{2}s + \dfrac{K_i}{2} = 0$.` },
        { label: "Match coefficients", body: md`$\omega_n^2 = K_i/2 = 1$, so $K_i = 2$ s⁻¹. $2\zeta\omega_n = (1 + K_p)/2 = 1.4$, so $K_p = 1.8$.` },
        { label: "Predict", body: md`Settling time $\approx 4/(\zeta\omega_n) = 5.7$ s. The pole pair alone would overshoot 4.6 %, but the PI controller also adds a zero at $s = -K_i/K_p = -1.1$, which speeds the rise and raises the overshoot to about 9.5 %.` },
        { label: "Check", body: md`Set the instrument to the first-order plant with $K_p = 1.8$, $K_i = 2$: the readouts agree. Turn on the disturbance: the integral restores the output to the setpoint.` },
      ],
      takeaway: "Write the characteristic equation, choose where you want the poles, and match coefficients; then check the zeros and the effort.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fc-p-offset" },
    { kind: "independent", title: "On your own", templateIds: ["fc-closed-tau", "fc-gain-for-error", "fc-pi-damping", "fc-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a feedback loop is analysed, what each PID term does, and what limits how aggressive a controller can be.",
      keyIdeas: ["Y/R = CG/(1 + CG); poles from 1 + CG = 0", "P: faster but leaves offset 1/(1 + KKp)", "I: removes steady-state error (final value theorem)", "D: adds damping, amplifies noise", "Lag/delay limits gain: oscillation then instability", "Saturation and integrator windup"],
      modelAnswer: md`The controller acts on the error between setpoint and measurement; with controller $C$ and plant $G$ the closed loop is $CG/(1 + CG)$ and its poles are the roots of $1 + CG = 0$, so feedback relocates the poles. Proportional action speeds the response (a first-order plant's time constant becomes $\tau/(1 + KK_p)$) but leaves a steady-state error $1/(1 + KK_p)$ for a step. Integral action accumulates error, so the loop can only settle at zero error. Derivative action responds to the trend and adds damping but amplifies noise, so it is filtered and applied to the measurement. Gain is limited by lag and delay, which turn high gain into oscillation and instability, by noise, and by actuator saturation, which also causes integrator windup.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[aircraft-stability|Aircraft stability]] augmentation and autopilots are feedback loops around the aircraft's natural modes.
- Spacecraft attitude control uses reaction wheels from [[rotational-dynamics]] inside a PD or PID loop.
- Active flow control, holding a wind tunnel's speed, a combustor's equivalence ratio or a jet's pressure, closes loops around [[compressible-flow]] and [[convective-heat-transfer|thermal]] plants.
- Controllers run on computers, so the [[numerical-odes|time-stepping]] and sampling rate matter: sampling adds a delay of its own.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fc-p-offset", "fc-pi-damping", "fc-drone"], count: 3, pass: 2 / 3 },
  ],
};
