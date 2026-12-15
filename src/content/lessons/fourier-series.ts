import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "fs-mean",
    conceptId: "fourier-series",
    kind: "standard",
    difficulty: 1,
    context: "the constant term",
    generate(rng) {
      const H = rng.pick([2, 5, 10, 12]);
      const d = rng.pick([0.1, 0.25, 0.4, 0.6]);
      const ans = H * d;
      return {
        prompt: md`A pulse train is $${H}$ V for a fraction ${d} of each period and 0 V for the rest. What is the constant term $a_0$ of its Fourier series (the DC level)?`,
        answerLabel: "a₀ =",
        answer: { type: "numeric", value: ans, unit: "V", relTol: 0.002 },
        hints: [md`$a_0 = \dfrac1T\displaystyle\int_0^T f(t)\,dt$: the average value over one period.`],
        solution: [md`$a_0 = \dfrac1T(${H}\cdot ${d}T) = ${fmt(ans, 3)}$ V.`],
        misconceptions: [{ value: H / 2, errorType: "conceptual" as const, message: "The average depends on how long the signal is high (the duty cycle), not just on its peak." }].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "fs-square",
    conceptId: "fourier-series",
    kind: "standard",
    difficulty: 2,
    context: "square-wave coefficients",
    generate(rng) {
      const A = rng.pick([1, 2, 5]);
      const k = rng.pick([1, 3, 5, 7]);
      const ans = (4 * A) / (Math.PI * k);
      return {
        prompt: md`A square wave switches between $+${A}$ and $-${A}$ (odd, period $2\pi$), so $f(x) = \sum b_k\sin kx$ with $b_k = \dfrac{2}{\pi}\displaystyle\int_0^\pi ${A}\sin kx\,dx$. Find $b_{${k}}$.`,
        answerLabel: `b${k === 1 ? "₁" : k === 3 ? "₃" : k === 5 ? "₅" : "₇"} =`,
        answer: { type: "numeric", value: ans, relTol: 0.003 },
        hints: [md`$\int_0^\pi\sin kx\,dx = \dfrac{1 - \cos k\pi}{k}$, which is $2/k$ for odd $k$.`],
        solution: [md`$b_k = \dfrac2\pi\cdot${A}\cdot\dfrac{2}{k} = \dfrac{4\cdot${A}}{\pi k}$ for odd $k$.`, md`$b_{${k}} = ${fmt(ans, 4)}$. The coefficients fall off like $1/k$, the signature of a jump.`],
        misconceptions: [
          { value: (4 * A) / Math.PI, errorType: "algebraic" as const, message: "The integral of sin kx brings a factor 1/k." },
          { value: (2 * A) / (Math.PI * k), errorType: "algebraic" as const, message: "Check the integral: ∫₀^π sin kx dx = 2/k for odd k." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.003),
      };
    },
  },
  {
    id: "fs-sawtooth",
    conceptId: "fourier-series",
    kind: "standard",
    difficulty: 3,
    context: "coefficients by integration by parts",
    generate(rng) {
      const k = rng.pick([1, 2, 3, 4, 5]);
      const ans = (2 * (k % 2 ? 1 : -1)) / k;
      return {
        prompt: md`For $f(x) = x$ on $(-\pi, \pi)$, extended periodically, $b_k = \dfrac1\pi\displaystyle\int_{-\pi}^{\pi} x\sin kx\,dx$. Find $b_{${k}}$.`,
        answerLabel: "b =",
        answer: { type: "numeric", value: ans, relTol: 0.002 },
        hints: ["Integrate by parts with u = x, dv = sin kx dx.", md`The result is $b_k = \dfrac{2(-1)^{k+1}}{k}$.`],
        solution: [md`$\int_{-\pi}^{\pi} x\sin kx\,dx = \left[-\dfrac{x\cos kx}{k}\right]_{-\pi}^{\pi} + \dfrac1k\int\cos kx\,dx = -\dfrac{2\pi\cos k\pi}{k}$.`, md`So $b_k = -\dfrac{2\cos k\pi}{k} = \dfrac{2(-1)^{k+1}}{k}$, giving $b_{${k}} = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: 2 / k, errorType: "sign" as const, message: "cos kπ = (−1)ᵏ alternates: even-k coefficients are negative." }].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "fs-power",
    conceptId: "fourier-series",
    kind: "standard",
    difficulty: 3,
    context: "Parseval: power in the harmonics",
    generate(rng) {
      const K = rng.pick([1, 3, 5, 7]);
      let s = 0;
      for (let k = 1; k <= K; k += 2) s += 8 / (Math.PI * Math.PI * k * k);
      const ans = s * 100;
      return {
        prompt: md`A ±1 square wave has mean-square value 1 and Fourier coefficients $b_k = 4/(\pi k)$ for odd $k$. By Parseval's theorem each harmonic carries power $b_k^2/2$. What percentage of the total power is in the harmonics up to and including $k = ${K}$?`,
        answerLabel: "Power (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.003 },
        hints: [md`Parseval: $\overline{f^2} = a_0^2 + \tfrac12\sum(a_k^2 + b_k^2)$.`, md`Each odd harmonic contributes $\tfrac12(4/\pi k)^2 = 8/(\pi^2k^2)$.`],
        solution: [md`Sum $8/(\pi^2k^2)$ over odd $k \le ${K}$: $${fmt(s, 4)}$ of the total, i.e. $${fmt(ans, 4)}\,\%$.`, "The fundamental alone carries about 81 %: a square wave sounds much like a pure tone plus some buzz."],
        misconceptions: [{ value: ((4 / Math.PI) * 100) / 1, errorType: "conceptual" as const, message: "Power goes with the square of the amplitude (and a factor ½ for a sinusoid)." }],
      };
    },
  },
  {
    id: "fs-concept",
    conceptId: "fourier-series",
    kind: "conceptual",
    difficulty: 2,
    context: "convergence and symmetry",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "You add more and more terms of the Fourier series of a square wave. What happens to the overshoot next to each jump?",
          options: ["It stays at about 9 % of the jump but squeezes closer to the jump (Gibbs phenomenon)", "It shrinks to zero", "It grows without bound", "It disappears once N passes 20"],
          fb: ["Right. The partial sums converge everywhere except at the jump, but the overshoot's height never shrinks.", "Its width shrinks; its height doesn't.", "It's bounded at about 9 % of the jump.", "No finite N removes it."],
        },
        {
          prompt: "Which signal's Fourier coefficients decay fastest with harmonic number k?",
          options: ["A smooth signal with no corners or jumps", "A square wave", "A sawtooth wave", "A train of sharp spikes"],
          fb: ["Right. Smoother signals need fewer harmonics: jumps give 1/k decay, corners 1/k², smooth signals faster still.", "Jumps give slow 1/k decay.", "A sawtooth has a jump each period: 1/k.", "Spikes need many harmonics: their coefficients barely decay."],
        },
        {
          prompt: "f(x) is an even function: f(−x) = f(x). What does its Fourier series contain?",
          options: ["Only cosine terms (and a constant)", "Only sine terms", "Both, equally", "No constant term"],
          fb: ["Right. The sine coefficients integrate an odd function over a symmetric interval, so they vanish.", "That's for odd functions.", "Symmetry kills one family.", "An even function can have any mean."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what a sum of smooth sines can and can't do."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fs-spectrum",
    conceptId: "fourier-series",
    kind: "transfer",
    difficulty: 3,
    context: "reading a measured spectrum",
    generate(rng) {
      const f0 = rng.pick([12, 25, 40, 60]);
      const nth = rng.pick([2, 3, 4]);
      const ans = (2 * nth - 1) * f0;
      const ord = ["", "first", "second", "third", "fourth"][nth];
      return {
        prompt: md`A solenoid valve in a test rig opens and closes as a symmetric square wave at ${f0} Hz, and you record the pressure downstream. A spectrum analyser shows peaks at the harmonics of the square wave. At what frequency is the ${ord} peak (counting the fundamental as the first)?`,
        answerLabel: "f =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.001 },
        hints: ["A symmetric square wave contains only odd harmonics.", md`Peaks at $f_0, 3f_0, 5f_0, \dots$`],
        solution: [md`Odd harmonics only: $${f0}, ${3 * f0}, ${5 * f0}, ${7 * f0}, \dots$ Hz.`, md`The ${ord} peak is at $${2 * nth - 1}\times${f0} = ${ans}$ Hz, with amplitude $1/${2 * nth - 1}$ of the fundamental's.`],
        misconceptions: [{ value: nth * f0, errorType: "conceptual" as const, message: "A symmetric square wave has no even harmonics: its spectrum is f₀, 3f₀, 5f₀, …" }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "fourier-series",
  minutes: 45,
  objective: "Expand periodic functions in Fourier series, compute coefficients by integration, and interpret spectra, symmetry, convergence and Parseval's theorem.",
  stages: [
    {
      kind: "motivation",
      title: "Every rhythm is a chord",
      body: md`A violin note, the pressure behind a pump, the lift on a cylinder shedding vortices, the error in a numerical scheme: all are periodic or nearly so, and none is a pure sine. Fourier's insight was that every periodic signal is a sum of sines and cosines at multiples of one frequency.

That changes how you analyse things. Instead of the messy signal you study its **spectrum**: which frequencies are present and how strongly. Linear systems treat each frequency separately, so you can solve one sinusoid at a time and add the answers. This is how heat-equation solutions, vibration analysis and spectral CFD all work.`,
    },
    {
      kind: "intuition",
      title: "Projecting onto sines",
      body: md`How much of $\sin 3x$ is inside a signal $f(x)$? Multiply them and average over a period. Where they rise and fall together the product is positive; any other frequency drifts in and out of step and averages to zero. So the average of $f(x)\sin 3x$ measures exactly the $\sin 3x$ content. That's all the coefficient formulas do.

It's the same as finding a vector's components with dot products: the sines and cosines are perpendicular "directions" in a space of functions.

The shape of a signal shows up in its spectrum. Jumps need many high harmonics (coefficients fall like $1/k$); corners fewer ($1/k^2$); smooth signals very few.`,
      question: {
        type: "choice",
        prompt: "What is the average over one period of sin(3x)·sin(5x)?",
        options: ["0", "1/2", "1", "It depends on the period"],
        explanation: "Different harmonics are orthogonal: their product averages to zero over a full period.",
      },
    },
    {
      kind: "formal",
      title: "The Fourier series",
      body: md`For $f$ with period $2\pi$:
$$f(x) \sim a_0 + \sum_{k=1}^{\infty}\big(a_k\cos kx + b_k\sin kx\big),$$
$$a_0 = \frac{1}{2\pi}\int_{-\pi}^{\pi}f\,dx,\qquad a_k = \frac1\pi\int_{-\pi}^{\pi}f(x)\cos kx\,dx,\qquad b_k = \frac1\pi\int_{-\pi}^{\pi}f(x)\sin kx\,dx.$$
(Period $T$: replace $kx$ by $2\pi kt/T$.) In complex form, $f = \sum_{k=-\infty}^{\infty}c_ke^{ikx}$ with $c_k = \frac1{2\pi}\int f e^{-ikx}dx$.

**Symmetry:** even $f$ → cosines only; odd $f$ → sines only.

**Convergence:** at points where $f$ is smooth the series converges to $f$; at a jump it converges to the midpoint, and partial sums overshoot by about 9 % of the jump however many terms you take (**Gibbs phenomenon**).

**Parseval:** $\displaystyle\frac{1}{2\pi}\int_{-\pi}^{\pi}f^2\,dx = a_0^2 + \frac12\sum_{k\ge1}(a_k^2 + b_k^2)$: power splits among harmonics.

Examples: square wave $\pm1$: $\frac4\pi\left(\sin x + \frac{\sin3x}3 + \frac{\sin5x}5 + \dots\right)$; $f = x$: $2\left(\sin x - \frac{\sin2x}{2} + \frac{\sin3x}{3} - \dots\right)$.`,
    },
    {
      kind: "visualize",
      title: "Build a wave from harmonics",
      simId: "fourier",
      params: { wave: 0, N: 5 },
      intro: md`The amber curve is the partial sum with $N$ harmonics; the grey curve is the target. Bars below show each harmonic's amplitude.`,
      prediction: {
        type: "choice",
        prompt: "As N grows large for the square wave, the overshoot beside each jump:",
        options: ["Stays at about 9 % of the jump but gets narrower", "Shrinks steadily to zero", "Grows without bound", "Vanishes once N passes 20"],
        explanation: "That's the Gibbs phenomenon: the RMS error goes to zero, but the peak overshoot does not.",
      },
      explore: md`Compare the triangle wave: with no jumps its coefficients decay like $1/k^2$, and five harmonics already look almost perfect. Look at the pulse's spectrum: some harmonics are exactly zero, where $\sin(k\pi/4) = 0$.`,
    },
    {
      kind: "worked",
      title: "Worked example: a triangle wave",
      problem: md`Find the Fourier series of $f(x) = |x|$ on $(-\pi, \pi)$.`,
      steps: [
        { label: "Symmetry", body: md`$f$ is even, so $b_k = 0$. Mean: $a_0 = \frac1{2\pi}\int_{-\pi}^{\pi}|x|dx = \pi/2$.` },
        { label: "Cosine coefficients", body: md`$a_k = \frac2\pi\int_0^\pi x\cos kx\,dx = \frac2\pi\cdot\frac{\cos k\pi - 1}{k^2}$: zero for even $k$, $-\frac{4}{\pi k^2}$ for odd $k$.` },
        { label: "Series", body: md`$|x| = \frac\pi2 - \frac4\pi\left(\cos x + \frac{\cos3x}9 + \frac{\cos5x}{25} + \dots\right)$. Setting $x = 0$ gives a bonus: $\sum_{\text{odd }k}1/k^2 = \pi^2/8$.` },
      ],
      takeaway: "Use symmetry first, then integrate by parts; corners give 1/k² decay.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fs-mean" },
    { kind: "independent", title: "On your own", templateIds: ["fs-square", "fs-sawtooth", "fs-power", "fs-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How are Fourier coefficients computed and why does the formula work? What do symmetry, smoothness and Parseval's theorem tell you about a spectrum?",
      keyIdeas: ["Periodic f = a₀ + Σ aₖcos kx + bₖsin kx", "Coefficients are averages of f times the matching sinusoid (orthogonality)", "Even → cosines, odd → sines", "Jumps → 1/k decay and Gibbs overshoot; smoother → faster decay", "Parseval: power is the sum of squared amplitudes"],
      modelAnswer: md`A periodic function is a sum of a constant and sines and cosines at integer multiples of the base frequency. Because different harmonics are orthogonal (their products average to zero), the coefficient of $\cos kx$ or $\sin kx$ is found by multiplying $f$ by that function and averaging over a period. Even functions need only cosines, odd only sines. Jumps make the coefficients decay like $1/k$ and cause the Gibbs overshoot; smoother functions decay faster. Parseval's theorem says the mean square of $f$ equals the sum of the harmonics' powers.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Separation of variables solves the [[diffusion-equation|heat equation]] and the [[wave-equation|wave equation]] as Fourier series, mode by mode.
- [[forced-oscillations|Driven systems]] respond to each harmonic of a periodic force separately.
- Spectra of velocity signals reveal the energy cascade in [[turbulence-intro|turbulence]]; spectral CFD methods represent the whole flow in Fourier modes.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fs-square", "fs-sawtooth", "fs-spectrum"], count: 3, pass: 2 / 3 },
  ],
};
