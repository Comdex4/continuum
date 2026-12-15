import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const amplitudeRatio = (r: number, zeta: number) => 1 / Math.sqrt((1 - r * r) ** 2 + (2 * zeta * r) ** 2);

export const templates: ProblemTemplate[] = [
  {
    id: "fo-natural",
    conceptId: "forced-oscillations",
    kind: "standard",
    difficulty: 1,
    context: "natural frequency in hertz",
    generate(rng) {
      const m = rng.pick([20, 50, 120, 300]);
      const k = rng.pick([2e4, 5e4, 1.2e5, 4e5]);
      const ans = Math.sqrt(k / m) / (2 * Math.PI);
      return {
        prompt: md`A ${m} kg pump sits on mounts with total stiffness $${fmt(k, 3)}$ N/m. What is its natural frequency in hertz?`,
        answerLabel: "fₙ =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.003 },
        hints: [md`$\omega_n = \sqrt{k/m}$ in rad/s.`, md`$f_n = \omega_n/2\pi$.`],
        solution: [md`$\omega_n = \sqrt{${fmt(k, 3)}/${m}} = ${fmt(Math.sqrt(k / m), 4)}$ rad/s, so $f_n = ${fmt(ans, 4)}$ Hz.`],
        misconceptions: [{ value: Math.sqrt(k / m), errorType: "unit" as const, message: "√(k/m) is in rad/s. Divide by 2π for cycles per second." }],
      };
    },
  },
  {
    id: "fo-mag",
    conceptId: "forced-oscillations",
    kind: "standard",
    difficulty: 2,
    context: "dynamic magnification",
    generate(rng) {
      const r = rng.pick([0.5, 0.8, 1.2, 1.5, 2]);
      const z = rng.pick([0.05, 0.1, 0.2, 0.3]);
      const ans = amplitudeRatio(r, z);
      return {
        prompt: md`A damped oscillator with $\zeta = ${z}$ is driven at $\omega/\omega_n = ${r}$. By what factor does its steady amplitude exceed the static deflection $F_0/k$?`,
        answerLabel: "X/(F₀/k) =",
        answer: { type: "numeric", value: ans, relTol: 0.003 },
        hints: [md`$\dfrac{X}{F_0/k} = \dfrac{1}{\sqrt{(1 - r^2)^2 + (2\zeta r)^2}}$ with $r = \omega/\omega_n$.`],
        solution: [md`$(1 - r^2)^2 = ${fmt((1 - r * r) ** 2, 4)}$, $(2\zeta r)^2 = ${fmt((2 * z * r) ** 2, 4)}$.`, md`Magnification $= 1/\sqrt{${fmt((1 - r * r) ** 2 + (2 * z * r) ** 2, 4)}} = ${fmt(ans, 4)}$.`],
        misconceptions: [
          { value: 1 / Math.abs(1 - r * r), errorType: "assumption" as const, message: "That ignores damping. Include the (2ζr)² term; it matters most near resonance." },
          { value: 1 / ((1 - r * r) ** 2 + (2 * z * r) ** 2), errorType: "algebraic" as const, message: "Take the square root of the denominator." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "fo-peak",
    conceptId: "forced-oscillations",
    kind: "standard",
    difficulty: 2,
    context: "amplitude at resonance",
    generate(rng) {
      const F = rng.pick([50, 200, 800]);
      const k = rng.pick([1e4, 4e4, 2e5]);
      const z = rng.pick([0.02, 0.05, 0.1]);
      const ans = (F / k / (2 * z)) * 1000;
      return {
        prompt: md`A structure of stiffness $${fmt(k, 2)}$ N/m and damping ratio ${z} is driven by a force of amplitude ${F} N exactly at its natural frequency. What is the vibration amplitude, in millimetres?`,
        answerLabel: "X =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.003 },
        hints: [md`At $r = 1$: $X = \dfrac{F_0/k}{2\zeta}$.`],
        solution: [md`Static deflection $F_0/k = ${fmt((F / k) * 1000, 4)}$ mm.`, md`At resonance $X = ${fmt((F / k) * 1000, 4)}/(2\times${z}) = ${fmt(ans, 4)}$ mm: ${fmt(1 / (2 * z), 3)} times the static deflection.`],
        misconceptions: [
          { value: (F / k) * 1000, errorType: "conceptual" as const, message: "That's the static deflection. At resonance only damping limits the amplitude: X = (F₀/k)/(2ζ)." },
          { value: (F / k / z) * 1000, errorType: "algebraic" as const, message: "The peak magnification is 1/(2ζ), not 1/ζ." },
        ],
      };
    },
  },
  {
    id: "fo-isolation",
    conceptId: "forced-oscillations",
    kind: "standard",
    difficulty: 3,
    context: "vibration isolation",
    generate(rng) {
      const r = rng.pick([2, 2.5, 3, 4, 5]);
      const ans = (1 / (r * r - 1)) * 100;
      return {
        prompt: md`A machine on lightly damped springs (take $\zeta \approx 0$) runs at ${r} times the mounts' natural frequency. What percentage of its unbalanced force is transmitted to the floor? (For an undamped mount the transmissibility equals the magnification $1/|1 - r^2|$.)`,
        answerLabel: "Transmitted (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.003 },
        hints: [md`$TR = 1/|1 - r^2|$ with $r = ${r}$.`],
        solution: [md`$TR = 1/(${r}^2 - 1) = 1/${fmt(r * r - 1, 4)} = ${fmt(ans / 100, 4)}$, i.e. $${fmt(ans, 3)}\,\%$.`, md`Isolation only works above $r = \sqrt2$: soft mounts (low $\omega_n$) are the goal.`],
        misconceptions: [{ value: (1 / (r * r)) * 100, errorType: "assumption" as const, message: "1/r² is only the large-r approximation; use 1/(r² − 1)." }],
      };
    },
  },
  {
    id: "fo-concept",
    conceptId: "forced-oscillations",
    kind: "conceptual",
    difficulty: 2,
    context: "phase and frequency regimes",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "An oscillator is driven exactly at its natural frequency. What is the phase between force and displacement?",
          options: ["Displacement lags the force by 90°", "In phase", "Displacement lags by 180°", "It depends on the mass"],
          fb: ["Right. At resonance the force is in phase with the velocity, so it does maximum work: that's why the amplitude builds up.", "In phase only for very slow driving (r ≪ 1).", "180° lag is the high-frequency limit (r ≫ 1).", "At r = 1 the lag is 90° for any mass or damping."],
        },
        {
          prompt: "You drive an oscillator far above its natural frequency (r ≫ 1). What does the motion look like?",
          options: ["Small amplitude, almost opposite to the force: inertia dominates", "Large amplitude, in phase with the force", "The same as the static deflection", "Unbounded growth"],
          fb: ["Right. The mass can't keep up: X ≈ F₀/(mω²), lagging by nearly 180°.", "That's not right: amplitude falls as 1/r² above resonance.", "Static deflection is the r ≪ 1 limit.", "Only an undamped system driven exactly at resonance grows without bound."],
        },
        {
          prompt: "Adding damping to a machine mount changes the transmitted force how?",
          options: ["Reduces it near resonance but increases it at high frequencies", "Reduces it at all frequencies", "Has no effect", "Increases it near resonance"],
          fb: ["Right. Damping tames the resonance peak, but above r = √2 a damper transmits force that a pure spring wouldn't.", "Above √2·ωₙ damping makes isolation slightly worse.", "Damping matters a great deal near resonance.", "Damping always lowers the resonance peak."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Below resonance the spring dominates, at resonance damping, above it inertia."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fo-vortex",
    conceptId: "forced-oscillations",
    kind: "transfer",
    difficulty: 3,
    context: "vortex-shedding resonance of a chimney",
    alsoExercises: ["flow-separation"],
    generate(rng) {
      const D = rng.pick([0.5, 1, 2, 3]);
      const fn = rng.pick([0.8, 1.2, 2.5]);
      const St = 0.2;
      const ans = (fn * D) / St;
      return {
        prompt: md`Wind blowing past a cylindrical chimney of diameter ${D} m sheds vortices from alternate sides at frequency $f = \text{St}\,V/D$ with Strouhal number $\text{St} \approx 0.2$. The chimney's first natural frequency is ${fn} Hz. At what wind speed does the shedding frequency match it, risking resonance?`,
        answerLabel: "V =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.003 },
        hints: [md`Set $\text{St}\,V/D = f_n$ and solve for $V$.`],
        solution: [md`$V = f_nD/\text{St} = ${fn}\times${D}/0.2 = ${fmt(ans, 4)}$ m/s.`, "Engineers add helical strakes to tall chimneys to break up the regular shedding near this speed."],
        misconceptions: [{ value: fn * D * St, errorType: "algebraic" as const, message: "Rearrange f = St·V/D: V = fD/St." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "forced-oscillations",
  minutes: 45,
  objective: "Find the steady-state amplitude and phase of a driven damped oscillator, explain resonance and the quality factor, and design for vibration isolation.",
  stages: [
    {
      kind: "motivation",
      title: "Small pushes, big motion",
      body: md`Push a child on a swing at just the right moment and a gentle shove builds a large swing. Push at the wrong rhythm and nothing happens. That is **resonance**, and it is behind some of engineering's most spectacular failures and most useful devices: bridges set swaying by wind or footsteps, aircraft flutter, engines shaking their mounts, but also tuned mass dampers, radio receivers and vibration sensors.

What decides the response is the ratio of the driving frequency to the natural frequency, and how much damping there is.`,
    },
    {
      kind: "intuition",
      title: "Three regimes",
      body: md`Drive a mass on a spring slowly and it just follows the force: the spring does the work and the displacement is the static deflection $F_0/k$, in phase with the force.

Drive it very fast and the mass can't keep up. Inertia dominates, the motion is tiny and almost opposite to the force.

In between, at the natural frequency, the spring force and inertia cancel each other and only damping resists. The force is then in step with the *velocity*, pumping energy in every cycle, and the amplitude climbs until damping dissipates as much as the force supplies: $1/(2\zeta)$ times the static deflection. Light damping means a tall, narrow peak.`,
      question: {
        type: "choice",
        prompt: "An oscillator has damping ratio ζ = 0.05. Driven at resonance, its amplitude is about how many times the static deflection?",
        options: ["10", "20", "5", "1"],
        explanation: "1/(2ζ) = 1/0.1 = 10.",
      },
    },
    {
      kind: "formal",
      title: "The frequency response",
      body: md`For $m\ddot x + c\dot x + kx = F_0\cos\omega t$, try $x = \operatorname{Re}(Xe^{i\omega t})$ (see [[complex-exponential|phasors]]):
$$(k - m\omega^2 + ic\omega)X = F_0.$$
With $r = \omega/\omega_n$, $\omega_n = \sqrt{k/m}$, $\zeta = c/(2\sqrt{km})$:
$$\frac{|X|}{F_0/k} = \frac{1}{\sqrt{(1 - r^2)^2 + (2\zeta r)^2}},\qquad \varphi = \operatorname{atan2}(2\zeta r,\ 1 - r^2)\ \text{(lag)}.$$
The full solution is this steady state plus the free (transient) response, which decays.

| Regime | Magnification | Phase lag |
|---|---|---|
| $r \ll 1$ | $\approx 1$ | $\approx 0°$ |
| $r = 1$ | $1/(2\zeta)$ | $90°$ |
| $r \gg 1$ | $\approx 1/r^2$ | $\approx 180°$ |

The peak sits at $r = \sqrt{1 - 2\zeta^2}$ (for $\zeta < 0.707$). The **quality factor** $Q \approx 1/(2\zeta)$ measures the peak's sharpness: the half-power bandwidth is $\Delta\omega \approx \omega_n/Q$.

**Isolation.** Force transmitted to the base: $TR = \sqrt{\dfrac{1 + (2\zeta r)^2}{(1 - r^2)^2 + (2\zeta r)^2}}$, which is less than 1 only for $r > \sqrt2$.`,
    },
    {
      kind: "visualize",
      title: "Sweep the drive frequency",
      simId: "resonance",
      params: { r: 0.5, zeta: 0.1 },
      intro: md`Left: the magnification curve with your operating point. Right: the steady-state force (grey) and response (amber) in time.`,
      prediction: {
        type: "choice",
        prompt: "With ζ = 0.1, what is the magnification when you drive at r = 1?",
        options: ["5", "10", "1", "Infinite"],
        explanation: "1/(2ζ) = 5. Only an undamped system has an infinite peak.",
      },
      explore: md`Slide $r$ through 1 and watch the response swing from in phase to 90° behind to nearly opposite. Then lower $\zeta$ to 0.02: the peak shoots up and narrows. Set $\zeta$ above 0.707 and the peak disappears entirely.`,
    },
    {
      kind: "worked",
      title: "Worked example: a washing machine on its feet",
      problem: md`A 60 kg washing machine on rubber feet ($k = 2.4\times10^5$ N/m, $\zeta = 0.1$) spins at 1200 rpm with an unbalanced force of amplitude 150 N. Find the vibration amplitude.`,
      steps: [
        { label: "Frequencies", body: md`$\omega_n = \sqrt{2.4\times10^5/60} = 63.2$ rad/s. Drive: $1200\times2\pi/60 = 125.7$ rad/s, so $r = 1.99$.` },
        { label: "Magnification", body: md`$1/\sqrt{(1 - 3.95)^2 + (0.398)^2} = 0.336$.` },
        { label: "Amplitude", body: md`$X = 0.336\times150/2.4\times10^5 = 0.21$ mm. Fine at full speed, but on the way up the drum passes $r = 1$, where the amplitude would be $1/(2\zeta) = 5$ times the static 0.63 mm, about 3 mm. That's the shudder you feel as it speeds up.` },
      ],
      takeaway: "Compute r first; it tells you which regime you're in before any arithmetic.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fo-natural" },
    { kind: "independent", title: "On your own", templateIds: ["fo-mag", "fo-peak", "fo-isolation", "fo-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe how a damped oscillator responds to sinusoidal forcing below, at and above its natural frequency, and what limits the amplitude at resonance.",
      keyIdeas: ["Steady state at the drive frequency; transient decays", "Magnification 1/√((1−r²)² + (2ζr)²)", "r ≪ 1: follows the force; r ≫ 1: small and opposite", "At r = 1: 90° lag, amplitude (F₀/k)/(2ζ), limited by damping", "Isolation needs r > √2"],
      modelAnswer: md`After the transient dies out, the oscillator moves at the drive frequency with magnification $1/\sqrt{(1-r^2)^2 + (2\zeta r)^2}$ relative to the static deflection. Far below resonance it follows the force in phase; far above, inertia dominates and the motion is small and nearly opposite. At $r = 1$ the spring and inertia cancel, the displacement lags by 90° so the force is in phase with velocity, and the amplitude grows until damping balances it at $(F_0/k)/(2\zeta)$. Mounts isolate vibration only when $r > \sqrt2$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Vortex shedding behind cylinders, studied in [[flow-separation]], can lock on to a structure's natural frequency.
- Coupled structures have many natural frequencies, the [[eigenvalues]] of their stiffness and mass matrices.
- Continuous systems like strings and beams resonate at a whole ladder of frequencies: the normal modes of the [[wave-equation]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fo-mag", "fo-peak", "fo-vortex"], count: 3, pass: 2 / 3 },
  ],
};

