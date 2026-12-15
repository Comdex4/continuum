import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "rc-tau",
    conceptId: "rc-circuits",
    kind: "standard",
    difficulty: 1,
    context: "RC time constant",
    generate(rng) {
      const R = rng.pick([1, 4.7, 10, 47]);
      const C = rng.pick([10, 22, 100, 470]);
      const ans = R * C;
      return {
        prompt: md`What is the time constant of a ${R} kΩ resistor in series with a ${C} µF capacitor, in milliseconds?`,
        answerLabel: "τ =",
        answer: { type: "numeric", value: ans, unit: "ms", relTol: 0.003 },
        hints: [md`$\tau = RC$.`, md`kΩ × µF $= 10^3\times10^{-6}$ s $=$ ms.`],
        solution: [md`$\tau = ${R}\times10^3\times${C}\times10^{-6} = ${fmt(ans / 1000, 4)}$ s $= ${fmt(ans, 4)}$ ms.`],
        misconceptions: [{ value: ans * 1000, errorType: "unit" as const, message: "kΩ·µF is milliseconds: 10³ × 10⁻⁶ = 10⁻³ s." }],
      };
    },
  },
  {
    id: "rc-charge",
    conceptId: "rc-circuits",
    kind: "standard",
    difficulty: 2,
    context: "capacitor voltage while charging",
    generate(rng) {
      const V = rng.pick([5, 9, 12]);
      const tau = rng.pick([2, 5, 10]);
      const t = rng.pick([1, 3, 8, 15]);
      const ans = V * (1 - Math.exp(-t / tau));
      return {
        prompt: md`An uncharged capacitor is switched onto a ${V} V supply through a resistor; the time constant is ${tau} ms. What is the capacitor's voltage ${t} ms later?`,
        answerLabel: "V_C =",
        answer: { type: "numeric", value: ans, unit: "V", relTol: 0.003 },
        hints: [md`Charging: $V_C = V_s(1 - e^{-t/\tau})$.`],
        solution: [md`$V_C = ${V}(1 - e^{-${t}/${tau}}) = ${V}\times${fmt(1 - Math.exp(-t / tau), 4)} = ${fmt(ans, 4)}$ V.`],
        misconceptions: [
          { value: V * Math.exp(-t / tau), errorType: "conceptual" as const, message: "e^(−t/τ) alone describes discharging. Charging approaches the supply: V(1 − e^(−t/τ))." },
          { value: Math.min(V, (V * t) / tau), errorType: "assumption" as const, message: "The charging current falls as the capacitor fills, so the voltage rises exponentially, not linearly." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "rc-discharge",
    conceptId: "rc-circuits",
    kind: "standard",
    difficulty: 3,
    context: "time to discharge",
    generate(rng) {
      const R = rng.pick([10, 100, 1000]);
      const C = rng.pick([100, 470, 1000]);
      const V0 = rng.pick([50, 120, 400]);
      const Vs = rng.pick([5, 10, 30]);
      const tau = (R * 1e3 * C * 1e-6);
      const ans = tau * Math.log(V0 / Vs);
      return {
        prompt: md`A ${C} µF capacitor charged to ${V0} V is discharged through a ${R} kΩ bleeder resistor. How long until it is below a safe ${Vs} V?`,
        answerLabel: "t =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.003 },
        hints: [md`$V = V_0e^{-t/RC}$.`, md`Solve: $t = RC\ln(V_0/V)$.`],
        solution: [md`$RC = ${fmt(tau, 4)}$ s.`, md`$t = ${fmt(tau, 4)}\times\ln(${V0}/${Vs}) = ${fmt(tau, 4)}\times${fmt(Math.log(V0 / Vs), 4)} = ${fmt(ans, 4)}$ s.`],
        misconceptions: [
          { value: tau * (V0 / Vs), errorType: "algebraic" as const, message: "Take the natural log of the ratio: t = RC ln(V₀/V)." },
          { value: tau, errorType: "conceptual" as const, message: "One time constant only gets you to 37 % of the start. Solve V₀e^(−t/τ) = V for t." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "rc-cutoff",
    conceptId: "rc-circuits",
    kind: "standard",
    difficulty: 2,
    context: "low-pass filter cutoff",
    generate(rng) {
      const R = rng.pick([1, 3.3, 10, 33]);
      const C = rng.pick([10, 47, 100]);
      const ans = 1 / (2 * Math.PI * R * 1e3 * C * 1e-9);
      return {
        prompt: md`An RC low-pass filter uses ${R} kΩ and ${C} nF. What is its cutoff (−3 dB) frequency?`,
        answerLabel: "f_c =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.003 },
        hints: [md`$f_c = \dfrac{1}{2\pi RC}$.`],
        solution: [md`$RC = ${fmt(R * 1e3 * C * 1e-9, 3)}$ s, so $f_c = 1/(2\pi\times${fmt(R * 1e3 * C * 1e-9, 3)}) = ${fmt(ans, 4)}$ Hz.`, "Signals well below f_c pass almost unchanged; above it the output falls by half for every doubling of frequency."],
        misconceptions: [{ value: 1 / (R * 1e3 * C * 1e-9), errorType: "unit" as const, message: "1/(RC) is the cutoff in rad/s. Divide by 2π for hertz." }],
      };
    },
  },
  {
    id: "rc-concept",
    conceptId: "rc-circuits",
    kind: "conceptual",
    difficulty: 2,
    context: "capacitor behaviour",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "The instant a switch connects an uncharged capacitor through a resistor to a battery, the capacitor behaves like:",
          options: ["A short circuit: full current V/R flows", "An open circuit: no current", "A resistor equal to R", "A second battery"],
          fb: ["Right. With no charge there's no voltage across it, so the whole supply appears across R.", "That's its behaviour after a long time, when it's fully charged.", "It has no resistance; its voltage depends on its charge.", "It acts like a battery only once charged."],
        },
        {
          prompt: "After about how many time constants is a charging capacitor considered fully charged for practical purposes?",
          options: ["About 5 (over 99 %)", "1", "2", "It never gets close"],
          fb: ["Right. 1 − e⁻⁵ = 0.993.", "After one τ it is at 63 %.", "After two τ it is at 86 %.", "Mathematically it never quite arrives, but after 5τ the gap is under 1 %."],
        },
        {
          prompt: "An RC low-pass filter is fed a square wave whose period is much shorter than RC. The output looks like:",
          options: ["A small triangle-like ripple around the average value", "A perfect copy of the square wave", "Zero", "A sine wave of large amplitude"],
          fb: ["Right. The capacitor can barely respond in each half-period, so it charges and discharges almost linearly by small amounts: the filter averages the input.", "Only when RC is much shorter than the period.", "The DC average passes through.", "The harmonics are heavily attenuated, so the ripple is small."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A capacitor's voltage can't jump: it changes only as charge flows."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "rc-thermal",
    conceptId: "rc-circuits",
    kind: "transfer",
    difficulty: 3,
    context: "thermal time constant of a temperature probe",
    alsoExercises: ["convective-heat-transfer"],
    generate(rng) {
      const mg = rng.pick([20, 50, 120]);
      const c = rng.pick([400, 800]);
      const Amm2 = rng.pick([12, 25, 40]);
      const h = rng.pick([50, 150, 400]);
      const tau = ((mg * 1e-6) * c) / (h * Amm2 * 1e-6);
      const ans = tau * Math.log(20);
      return {
        prompt: md`A thermocouple bead behaves like an RC circuit: thermal capacitance $mc$ charging through the convective resistance $1/(hA)$. The bead has mass ${mg} mg, specific heat ${c} J/(kg·K) and surface area ${Amm2} mm², and sits in a flow with $h = ${h}$ W/(m²·K). After a step change in gas temperature, how long until it reads 95 % of the step?`,
        answerLabel: "t₉₅ =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.005 },
        hints: [md`By analogy $\tau = R_{\text{th}}C_{\text{th}} = mc/(hA)$.`, md`95 % of a step: $1 - e^{-t/\tau} = 0.95$, so $t = \tau\ln 20 \approx 3\tau$.`],
        solution: [md`$\tau = ${fmt(mg * 1e-6, 2)}\times${c}/(${h}\times${fmt(Amm2 * 1e-6, 2)}) = ${fmt(tau, 4)}$ s.`, md`$t_{95} = \tau\ln20 = ${fmt(ans, 4)}$ s.`, "A smaller bead or faster flow gives a quicker probe: important when measuring fluctuating temperatures in a flow."],
        misconceptions: [
          { value: tau, errorType: "conceptual" as const, message: "One time constant reaches only 63 %. 95 % needs ln 20 ≈ 3 time constants." },
          { value: ((mg * 1e-3) * c * Math.log(20)) / (h * Amm2 * 1e-6), errorType: "unit" as const, message: "1 mg = 10⁻⁶ kg." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "rc-circuits",
  minutes: 35,
  objective: "Derive and use the exponential charging and discharging of an RC circuit, interpret its time constant, and design a first-order low-pass filter.",
  stages: [
    {
      kind: "motivation",
      title: "Circuits with memory",
      body: md`Resistors respond instantly. Add a capacitor and the circuit remembers: it takes time to charge, and it smooths out fast changes. That makes RC circuits the timing element in countless devices, the anti-aliasing filter in front of every data-acquisition channel, the debounce on a button, and a model for anything that relaxes exponentially, from a cooling thermocouple to a pressure transducer's tubing.`,
    },
    {
      kind: "intuition",
      title: "Filling a bucket through a narrow pipe",
      body: md`Connect an empty capacitor to a battery through a resistor. At first there's no voltage on the capacitor, so the whole battery voltage drives current through the resistor: charge rushes in. As the capacitor fills, its voltage rises, the difference left to drive current shrinks, and the flow slows. The voltage creeps toward the supply ever more slowly.

The natural timescale is $RC$: bigger resistance means a slower flow; bigger capacitance means more charge to move. After one time constant the capacitor has covered 63 % of the gap; after five, over 99 %.`,
      question: {
        type: "choice",
        prompt: "You double R in an RC charging circuit. How does the time to reach 63 % of the supply change?",
        options: ["It doubles", "It halves", "It quadruples", "Unchanged"],
        explanation: "τ = RC, and 63 % is reached at t = τ.",
      },
    },
    {
      kind: "formal",
      title: "The RC equation",
      body: md`KVL around a source $V_s$, resistor and capacitor, with $I = C\,dV_C/dt$:
$$RC\frac{dV_C}{dt} + V_C = V_s.$$
A linear [[first-order-odes|first-order ODE]] with time constant $\tau = RC$.

**Charging** from zero: $V_C = V_s(1 - e^{-t/\tau})$, current $I = (V_s/R)e^{-t/\tau}$.

**Discharging** from $V_0$: $V_C = V_0e^{-t/\tau}$, so the time to reach $V$ is $t = \tau\ln(V_0/V)$.

| $t/\tau$ | 1 | 2 | 3 | 5 |
|---|---|---|---|---|
| charged | 63 % | 86 % | 95 % | 99.3 % |

**Low-pass filter.** Take the output across $C$ with a sinusoidal input. With [[complex-exponential|phasors]], the capacitor's impedance is $1/(i\omega C)$ and
$$\frac{V_{\text{out}}}{V_{\text{in}}} = \frac{1}{1 + i\omega RC},\qquad \left|\frac{V_{\text{out}}}{V_{\text{in}}}\right| = \frac{1}{\sqrt{1 + (\omega RC)^2}}.$$
The cutoff, where the amplitude falls to $1/\sqrt2$ (−3 dB), is $f_c = 1/(2\pi RC)$. Swap R and C and you get a high-pass filter.`,
    },
    {
      kind: "visualize",
      title: "Square wave through an RC filter",
      simId: "rc",
      params: { tau: 1, period: 8 },
      intro: md`A square-wave input (grey) and the capacitor voltage (amber). Change the time constant relative to the period of the square wave.`,
      prediction: {
        type: "choice",
        prompt: "With τ much longer than the square wave's period, the output will be:",
        options: ["A small ripple around the average", "A faithful square wave", "Zero", "Twice the input"],
        explanation: "The capacitor can't keep up and averages the input: low-pass filtering.",
      },
      explore: md`Start with $\tau$ much shorter than the period: the output nearly reproduces the square wave, with rounded edges. Lengthen $\tau$ and watch the edges become exponential ramps and then a small ripple. That's the trade-off in every sensor filter: noise rejection against response time.`,
    },
    {
      kind: "worked",
      title: "Worked example: an anti-aliasing filter",
      problem: md`A pressure sensor is sampled at 1 kHz. To suppress noise above the 500 Hz Nyquist limit, you place an RC low-pass filter in front with $f_c = 100$ Hz using a 100 nF capacitor. Find R, the attenuation at 500 Hz, and the settling time after a step.`,
      steps: [
        { label: "Resistor", body: md`$R = 1/(2\pi f_cC) = 1/(2\pi\times100\times10^{-7}) = 15.9$ kΩ.` },
        { label: "Attenuation", body: md`At 500 Hz, $\omega RC = 500/100 = 5$, so the gain is $1/\sqrt{26} = 0.196$: noise there is cut to a fifth.` },
        { label: "Settling", body: md`$\tau = RC = 1.59$ ms; to 99 % takes $\approx 5\tau = 8$ ms. A first-order filter is gentle; sharper roll-off needs higher-order designs.` },
      ],
      takeaway: "Pick the cutoff from the signal you need to keep and the noise you need to reject, then check the time response.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "rc-tau" },
    { kind: "independent", title: "On your own", templateIds: ["rc-charge", "rc-discharge", "rc-cutoff", "rc-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why a capacitor charges exponentially through a resistor, what the time constant means, and how an RC circuit filters signals.",
      keyIdeas: ["RC dV/dt + V = V_s, first-order ODE", "Current falls as the capacitor's voltage rises", "τ = RC: 63 % after τ, ~99 % after 5τ", "Discharge V₀e^(−t/τ)", "Low-pass gain 1/√(1 + (ωRC)²), f_c = 1/(2πRC)"],
      modelAnswer: md`The current through the resistor is set by the voltage left over, $V_s - V_C$, and that current is what charges the capacitor. So as the capacitor fills, the current falls, and $RC\,dV_C/dt = V_s - V_C$ gives an exponential approach $V_C = V_s(1 - e^{-t/RC})$. The time constant $RC$ is the time to cover 63 % of the gap; after about five time constants it is essentially done. Discharge follows $V_0e^{-t/RC}$. For sinusoidal inputs the capacitor's output falls off above $f_c = 1/(2\pi RC)$ with gain $1/\sqrt{1 + (\omega RC)^2}$: a low-pass filter.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Lumped cooling in [[convective-heat-transfer]] is the same equation, with $\tau = \rho cV/(hA)$.
- Add an inductor and you get an RLC circuit, the electrical twin of the damped oscillator in [[forced-oscillations]].
- Every measured signal you analyse in [[measurement-uncertainty]] has passed through some filter; knowing its time constant tells you what it can and can't resolve.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["rc-charge", "rc-discharge", "rc-thermal"], count: 3, pass: 2 / 3 },
  ],
};
