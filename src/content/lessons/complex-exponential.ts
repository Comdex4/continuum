import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const ANGLES = [
  { tex: String.raw`\pi/6`, v: Math.PI / 6 },
  { tex: String.raw`\pi/3`, v: Math.PI / 3 },
  { tex: String.raw`3\pi/4`, v: (3 * Math.PI) / 4 },
  { tex: String.raw`2\pi/3`, v: (2 * Math.PI) / 3 },
  { tex: String.raw`5\pi/6`, v: (5 * Math.PI) / 6 },
  { tex: String.raw`-\pi/4`, v: -Math.PI / 4 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "ce-euler",
    conceptId: "complex-exponential",
    kind: "standard",
    difficulty: 1,
    context: "evaluating e^(iθ)",
    generate(rng) {
      const a = rng.pick(ANGLES);
      const A = rng.pick([1, 2, 4]);
      const ans = A * Math.cos(a.v);
      return {
        prompt: md`What is the real part of $${A === 1 ? "" : A}e^{i${a.tex}}$?`,
        answerLabel: "Re =",
        answer: { type: "numeric", value: ans, absTol: 0.002 },
        hints: [md`Euler: $e^{i\theta} = \cos\theta + i\sin\theta$.`],
        solution: [md`$${A === 1 ? "" : A}e^{i${a.tex}} = ${A}\cos(${a.tex}) + ${A}i\sin(${a.tex})$, real part $${fmt(ans, 4)}$.`],
        misconceptions: [{ value: A * Math.sin(a.v), errorType: "conceptual" as const, message: "The real part is the cosine; the sine is the imaginary part." }].filter((m) => Math.abs(m.value - ans) > 0.01),
      };
    },
  },
  {
    id: "ce-product",
    conceptId: "complex-exponential",
    kind: "standard",
    difficulty: 2,
    context: "products in exponential form",
    generate(rng) {
      const A = rng.pick([2, 3, 5]);
      const B = rng.pick([2, 4]);
      const a = rng.pick([ANGLES[0], ANGLES[1], ANGLES[5]]);
      const b = rng.pick([ANGLES[1], ANGLES[2], ANGLES[3]]);
      const ans = A * B * Math.cos(a.v + b.v);
      return {
        prompt: md`Find the real part of $\left(${A}e^{i${a.tex}}\right)\left(${B}e^{i${b.tex}}\right)$.`,
        answerLabel: "Re =",
        answer: { type: "numeric", value: ans, absTol: 0.005, relTol: 0.002 },
        hints: [md`$e^{i\alpha}e^{i\beta} = e^{i(\alpha+\beta)}$: exponents add.`],
        solution: [md`Product $= ${A * B}e^{i(${a.tex} + ${b.tex})}$, angle $${fmt(((a.v + b.v) * 180) / Math.PI, 4)}°$.`, md`Real part $= ${A * B}\cos(${fmt(((a.v + b.v) * 180) / Math.PI, 4)}°) = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: A * B * Math.cos(a.v) * Math.cos(b.v), errorType: "conceptual" as const, message: "Real parts don't multiply on their own: the imaginary parts contribute (i·i = −1). Add the angles instead." }].filter((m) => Math.abs(m.value - ans) > 0.02),
      };
    },
  },
  {
    id: "ce-amplitude",
    conceptId: "complex-exponential",
    kind: "standard",
    difficulty: 2,
    context: "combining sinusoids",
    generate(rng) {
      const A = rng.pick([3, 5, 1.5, 8]);
      const B = rng.pick([4, 12, 2, 6]);
      const ans = Math.hypot(A, B);
      return {
        prompt: md`Write $${A}\cos\omega t + ${B}\sin\omega t$ as $R\cos(\omega t - \varphi)$. What is $R$?`,
        answerLabel: "R =",
        answer: { type: "numeric", value: ans, relTol: 0.002 },
        hints: [md`It's the real part of $(${A} - ${B}i)e^{i\omega t}$: the amplitude is the modulus of $${A} - ${B}i$.`],
        solution: [md`$R = \sqrt{${A}^2 + ${B}^2} = ${fmt(ans, 4)}$, and $\varphi = \operatorname{atan2}(${B}, ${A}) = ${fmt((Math.atan2(B, A) * 180) / Math.PI, 4)}°$.`],
        misconceptions: [{ value: A + B, errorType: "conceptual" as const, message: "The peaks of cos and sin don't line up, so amplitudes don't simply add: they combine like perpendicular vectors." }],
      };
    },
  },
  {
    id: "ce-phase",
    conceptId: "complex-exponential",
    kind: "standard",
    difficulty: 2,
    context: "phase of a combined signal",
    generate(rng) {
      const A = rng.pick([1, 3, -2]);
      const B = rng.pick([1, 4, 2]);
      const ans = (Math.atan2(B, A) * 180) / Math.PI;
      return {
        prompt: md`Writing $${A}\cos\omega t + ${B}\sin\omega t = R\cos(\omega t - \varphi)$, find the phase $\varphi$ in degrees.`,
        answerLabel: "φ =",
        answer: { type: "numeric", value: ans, unit: "deg", absTol: 0.2 },
        hints: [md`Expand: $R\cos(\omega t - \varphi) = R\cos\varphi\cos\omega t + R\sin\varphi\sin\omega t$.`, md`So $R\cos\varphi = ${A}$ and $R\sin\varphi = ${B}$: $\varphi = \operatorname{atan2}(${B}, ${A})$.`],
        solution: [md`$\varphi = \operatorname{atan2}(${B}, ${A}) = ${fmt(ans, 4)}°$.`],
        misconceptions: [{ value: (Math.atan(B / A) * 180) / Math.PI, errorType: "conceptual" as const, message: "With a negative cosine coefficient the phase is in the second quadrant: use atan2, not arctan." }].filter((m) => Math.abs(m.value - ans) > 0.5),
      };
    },
  },
  {
    id: "ce-concept",
    conceptId: "complex-exponential",
    kind: "conceptual",
    difficulty: 2,
    context: "why exponentials simplify calculus",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Displacement is x = Re(X e^{iωt}). What is the velocity in this notation, and what does it mean physically?",
          options: ["Re(iωX e^{iωt}): amplitude ω|X|, leading the displacement by 90°", "Re(ωX e^{iωt}): in phase with the displacement", "Re(X e^{iωt}/(iω)): lagging by 90°", "Re(−ω²X e^{iωt}): opposite to the displacement"],
          fb: ["Right. Differentiating multiplies by iω: scale by ω, rotate 90° ahead.", "The factor is iω, not ω: the i is the 90° phase shift.", "That's integration, not differentiation.", "That's the acceleration (differentiate twice)."],
        },
        {
          prompt: "Why do engineers write cos ωt as Re(e^{iωt}) when solving linear ODEs?",
          options: ["Derivatives of e^{iωt} are just multiplication by iω, so the ODE becomes algebra", "Because cos ωt is not a solution of any ODE", "Because complex numbers are always more accurate", "It removes damping from the problem"],
          fb: ["Right. With x = Xe^{iωt}, m x″ + c x′ + k x becomes (−mω² + icω + k)X.", "cos ωt solves plenty of ODEs; the exponential is just easier to differentiate.", "Accuracy isn't the point; convenience is, and the final answer is the same real function.", "Damping stays; it shows up as the imaginary part icω."],
        },
        {
          prompt: "What is e^{iπ}?",
          options: ["−1", "1", "i", "0"],
          fb: ["Right: cos π + i sin π = −1, a half turn round the unit circle.", "That's e^{i·2π}, a full turn.", "That's e^{iπ/2}, a quarter turn.", "|e^{iθ}| = 1 for every θ, so it can never be 0."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["e^{iθ} is a point on the unit circle at angle θ."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ce-filter",
    conceptId: "complex-exponential",
    kind: "transfer",
    difficulty: 3,
    context: "an RC low-pass filter on a sensor",
    alsoExercises: ["first-order-odes"],
    generate(rng) {
      const tau = rng.pick([0.001, 0.002, 0.005]);
      const f = rng.pick([50, 100, 200, 500]);
      const w = 2 * Math.PI * f;
      const ans = 1 / Math.sqrt(1 + (w * tau) ** 2);
      return {
        prompt: md`A pressure sensor's signal passes through an RC filter with time constant $RC = ${tau * 1000}$ ms, obeying $RC\,\dot v_{out} + v_{out} = v_{in}$. For a sinusoidal input at ${f} Hz, the output amplitude is what fraction of the input amplitude?`,
        answerLabel: "|v_out/v_in| =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`Try $v = Ve^{i\omega t}$: the ODE becomes $(i\omega RC + 1)V_{out} = V_{in}$.`, md`Gain $= 1/|1 + i\omega RC| = 1/\sqrt{1 + (\omega RC)^2}$ with $\omega = 2\pi f$.`],
        solution: [md`$\omega RC = 2\pi(${f})(${tau}) = ${fmt(w * tau, 4)}$.`, md`Gain $= 1/\sqrt{1 + ${fmt((w * tau) ** 2, 4)}} = ${fmt(ans, 4)}$, with the output lagging by $\arctan(\omega RC) = ${fmt((Math.atan(w * tau) * 180) / Math.PI, 3)}°$.`],
        misconceptions: [
          { value: 1 / (1 + w * tau), errorType: "algebraic" as const, message: "The modulus of 1 + iωRC is √(1 + (ωRC)²), not 1 + ωRC." },
          { value: 1 / Math.sqrt(1 + (f * tau) ** 2), errorType: "unit" as const, message: "Use the angular frequency ω = 2πf, not f." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "complex-exponential",
  minutes: 40,
  objective: "Use Euler's formula e^(iθ) = cos θ + i sin θ to combine sinusoids, represent oscillations as phasors, and turn derivatives into multiplication by iω.",
  stages: [
    {
      kind: "motivation",
      title: "The most useful formula in engineering",
      body: md`Sines and cosines are awkward: differentiating swaps them, adding two with different phases needs trig identities, and products are worse. The exponential function is easy: its derivative is itself times a constant, and exponents add when you multiply.

Euler's formula, $e^{i\theta} = \cos\theta + i\sin\theta$, joins the two. With it every oscillation becomes a rotating arrow, every linear vibration or AC-circuit problem becomes algebra, and Fourier analysis becomes possible.`,
    },
    {
      kind: "intuition",
      title: "A point going round a circle",
      body: md`$e^{i\theta}$ is the point at angle $\theta$ on the unit circle. As $\theta = \omega t$ increases, the point goes round at angular speed $\omega$. Its shadow on the horizontal axis moves as $\cos\omega t$; on the vertical axis, as $\sin\omega t$.

A general oscillation $A\cos(\omega t + \varphi)$ is the shadow of an arrow of length $A$ that started at angle $\varphi$: a **phasor** $Ae^{i\varphi}$, rotating as $e^{i\omega t}$. Adding oscillations of the same frequency means adding their phasors as arrows. Differentiating multiplies by $i\omega$: stretch by $\omega$ and turn 90° ahead.`,
      question: {
        type: "choice",
        prompt: "The point e^{iθ} starts at 1 when θ = 0. Where is it when θ = π/2?",
        options: ["At i (straight up)", "At −1", "At 0", "At e^{π/2} ≈ 4.8"],
        explanation: "cos(π/2) + i sin(π/2) = i: a quarter turn.",
      },
    },
    {
      kind: "formal",
      title: "Euler's formula and its consequences",
      body: md`From the Taylor series of $e^x$, $\cos x$ and $\sin x$ with $x = i\theta$:
$$e^{i\theta} = \cos\theta + i\sin\theta,\qquad \cos\theta = \frac{e^{i\theta} + e^{-i\theta}}2,\qquad \sin\theta = \frac{e^{i\theta} - e^{-i\theta}}{2i}.$$
Polar form becomes $z = re^{i\theta}$, so $z_1z_2 = r_1r_2e^{i(\theta_1+\theta_2)}$ and de Moivre's theorem is just $(e^{i\theta})^n = e^{in\theta}$.

**Phasors.** $x(t) = A\cos(\omega t + \varphi) = \operatorname{Re}\!\big(Xe^{i\omega t}\big)$ with complex amplitude $X = Ae^{i\varphi}$. For linear, real-coefficient equations you may compute with $Xe^{i\omega t}$ and take the real part at the end, and
$$\frac{d}{dt}\big(Xe^{i\omega t}\big) = i\omega\,Xe^{i\omega t}.$$
Combining: $a\cos\omega t + b\sin\omega t = R\cos(\omega t - \varphi)$ with $R = \sqrt{a^2 + b^2}$, $\varphi = \operatorname{atan2}(b, a)$.

Two frequencies $f_1 \approx f_2$ give **beats**: the phasors drift in and out of alignment at $|f_1 - f_2|$.`,
    },
    {
      kind: "visualize",
      title: "Rotating arrows",
      simId: "phasor",
      params: { f1: 0.5, A1: 0.8, f2: 0.55, A2: 0.6, ph: 0 },
      intro: md`Two phasors rotate at $f_1$ and $f_2$, added tip to tail. The trace on the right is the real part of the sum against time.`,
      prediction: {
        type: "choice",
        prompt: "With f₁ = 0.50 Hz and f₂ = 0.55 Hz, how often does the combined oscillation swell to its largest?",
        options: ["Every 20 s", "Every 2 s", "Every 1.9 s", "Never: it has constant amplitude"],
        explanation: "The second phasor gains a full turn on the first every 1/(0.55 − 0.50) = 20 s: the beat period.",
      },
      explore: md`Set $f_2 = f_1$: the arrows lock together and the sum is a single sinusoid whose amplitude depends on the phase. Try $\varphi = 180°$ with equal amplitudes: perfect cancellation. Then move $f_2$ further away and watch the beats get faster.`,
    },
    {
      kind: "worked",
      title: "Worked example: steady vibration by algebra",
      problem: md`Find the steady-state response of $\ddot x + 0.4\dot x + 4x = \cos 2t$.`,
      steps: [
        { label: "Phasor guess", body: md`Write the forcing as $\operatorname{Re}(e^{2it})$ and try $x = \operatorname{Re}(Xe^{2it})$.` },
        { label: "Algebra", body: md`$(-4 + 0.4\cdot2i + 4)X = 1$, so $X = 1/(0.8i) = -1.25i$.` },
        { label: "Back to real", body: md`$x = \operatorname{Re}(-1.25i\,e^{2it}) = 1.25\sin 2t$: driven exactly at the natural frequency ($\omega_n = 2$), the response lags the force by 90° and only damping limits it.` },
      ],
      takeaway: "Replace d/dt by iω, solve for the complex amplitude, then read off modulus (amplitude) and argument (phase).",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ce-euler" },
    { kind: "independent", title: "On your own", templateIds: ["ce-product", "ce-amplitude", "ce-phase", "ce-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State Euler's formula, explain what a phasor is, and explain why it turns differential equations with sinusoidal forcing into algebra.",
      keyIdeas: ["e^{iθ} = cos θ + i sin θ, a point on the unit circle", "A cos(ωt + φ) = Re(A e^{iφ} e^{iωt})", "Same-frequency sinusoids add as arrows", "d/dt → multiplication by iω", "Amplitude = modulus, phase = argument of the complex amplitude"],
      modelAnswer: md`Euler's formula $e^{i\theta} = \cos\theta + i\sin\theta$ puts $e^{i\theta}$ on the unit circle at angle $\theta$. A sinusoid $A\cos(\omega t + \varphi)$ is the real part of the phasor $Ae^{i\varphi}$ rotating as $e^{i\omega t}$, so sinusoids of one frequency add like arrows. Because $\frac{d}{dt}e^{i\omega t} = i\omega e^{i\omega t}$, substituting $Xe^{i\omega t}$ into a linear ODE turns each derivative into a factor $i\omega$, leaving an algebraic equation for $X$; its modulus is the amplitude and its argument the phase.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[fourier-series|Fourier series]] build any periodic signal from $e^{ik\omega t}$.
- [[forced-oscillations|Resonance]] falls straight out of the phasor algebra.
- Von Neumann [[stability-cfl|stability analysis]] substitutes $e^{ikx}$ into a numerical scheme and checks the growth factor's modulus.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ce-product", "ce-phase", "ce-filter"], count: 3, pass: 2 / 3 },
  ],
};
