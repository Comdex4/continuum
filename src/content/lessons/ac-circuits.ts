import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { distinct } from "./em-shared";

const md = String.raw;
const DEG = 180 / Math.PI;
const TWO_PI = 2 * Math.PI;

export const templates: ProblemTemplate[] = [
  {
    id: "acc-reactance",
    conceptId: "ac-circuits",
    kind: "standard",
    difficulty: 1,
    context: "reactance of an inductor or capacitor",
    generate(rng) {
      const f = rng.pick([50, 60, 400, 1000, 20000]);
      if (rng.next() < 0.5) {
        const LmH = rng.pick([2, 10, 50, 200]);
        const ans = TWO_PI * f * LmH * 1e-3;
        return {
          prompt: md`What is the reactance of a ${LmH} mH inductor at ${f} Hz?`,
          answerLabel: "X_L =",
          answer: { type: "numeric", value: ans, unit: "ohm", relTol: 0.005 },
          hints: [md`$X_L = \omega L$ with $\omega = 2\pi f$ in rad/s.`],
          solution: [md`$X_L = 2\pi fL = 2\pi\times${f}\times${fmt(LmH * 1e-3, 3)} = ${fmt(ans, 4)}$ Ω.`, "An inductor's reactance grows with frequency: it passes DC and blocks high frequencies."],
          misconceptions: distinct(ans, [
            { value: f * LmH * 1e-3, errorType: "unit", message: "Reactance uses the angular frequency ω = 2πf, not f." },
            { value: 1 / (TWO_PI * f * LmH * 1e-3), errorType: "conceptual", message: "1/(ωL) inverts the inductor's behaviour. Inductive reactance rises with frequency: X_L = ωL." },
          ]),
        };
      }
      const CuF = rng.pick([0.1, 1, 4.7, 22, 100]);
      const ans = 1 / (TWO_PI * f * CuF * 1e-6);
      return {
        prompt: md`What is the reactance of a ${CuF} μF capacitor at ${f} Hz?`,
        answerLabel: "X_C =",
        answer: { type: "numeric", value: ans, unit: "ohm", relTol: 0.005 },
        hints: [md`$X_C = 1/(\omega C)$ with $\omega = 2\pi f$ in rad/s.`],
        solution: [md`$X_C = \dfrac{1}{2\pi fC} = \dfrac{1}{2\pi\times${f}\times${fmt(CuF * 1e-6, 3)}} = ${fmt(ans, 4)}$ Ω.`, "A capacitor's reactance falls with frequency: it blocks DC and passes high frequencies."],
        misconceptions: distinct(ans, [
          { value: 1 / (f * CuF * 1e-6), errorType: "unit", message: "Reactance uses the angular frequency ω = 2πf, not f." },
          { value: TWO_PI * f * CuF * 1e-6, errorType: "conceptual", message: "ωC is the capacitor's susceptance. Its reactance is 1/(ωC), falling as frequency rises." },
        ]),
      };
    },
  },
  {
    id: "acc-series-current",
    conceptId: "ac-circuits",
    kind: "standard",
    difficulty: 2,
    context: "current in a series RLC circuit",
    generate(rng) {
      const R = rng.pick([20, 50, 100, 220]);
      const LmH = rng.pick([20, 50, 100]);
      const CuF = rng.pick([1, 2.2, 4.7, 10]);
      const f = rng.pick([100, 250, 500, 1000]);
      const V = rng.pick([5, 10, 12, 24]);
      const XL = TWO_PI * f * LmH * 1e-3;
      const XC = 1 / (TWO_PI * f * CuF * 1e-6);
      const Z = Math.hypot(R, XL - XC);
      const ans = (V / Z) * 1000;
      return {
        prompt: md`A ${R} Ω resistor, a ${LmH} mH inductor and a ${CuF} μF capacitor are in series across a ${V} V (rms), ${f} Hz supply. What rms current flows, in milliamps?`,
        answerLabel: "I_rms =",
        answer: { type: "numeric", value: ans, unit: "mA", relTol: 0.01 },
        hints: [md`Find $X_L = \omega L$ and $X_C = 1/(\omega C)$.`, md`In series the impedances add as complex numbers: $Z = R + j(X_L - X_C)$, so $|Z| = \sqrt{R^2 + (X_L - X_C)^2}$.`],
        solution: [
          md`$\omega = 2\pi\times${f} = ${fmt(TWO_PI * f, 4)}$ rad/s; $X_L = ${fmt(XL, 4)}$ Ω, $X_C = ${fmt(XC, 4)}$ Ω.`,
          md`$|Z| = \sqrt{${R}^2 + (${fmt(XL, 4)} - ${fmt(XC, 4)})^2} = ${fmt(Z, 4)}$ Ω.`,
          md`$I_{\text{rms}} = V_{\text{rms}}/|Z| = ${V}/${fmt(Z, 4)} = ${fmt(ans, 4)}$ mA.`,
        ],
        misconceptions: distinct(ans, [
          { value: (V / (R + XL + XC)) * 1000, errorType: "conceptual", message: "Voltages across R, L and C are out of phase, so impedances add as complex numbers, and the inductor's and capacitor's reactances oppose each other." },
          { value: (V / Math.sqrt(R * R + XL * XL + XC * XC)) * 1000, errorType: "conceptual", message: "X_L and X_C point in opposite directions (+90° and −90°): subtract them before squaring." },
          { value: (V / R) * 1000, errorType: "assumption", message: "V/R holds only at resonance, where X_L = X_C. Check the reactances at this frequency." },
        ]),
      };
    },
  },
  {
    id: "acc-phase-angle",
    conceptId: "ac-circuits",
    kind: "standard",
    difficulty: 2,
    context: "phase between voltage and current",
    generate(rng) {
      const R = rng.pick([10, 33, 47, 100]);
      const XL = rng.pick([20, 60, 150, 300]);
      const XC = rng.pick([40, 90, 120, 250]);
      const X = XL - XC;
      const ans = Math.atan2(X, R) * DEG;
      return {
        prompt: md`In a series circuit, $R = ${R}$ Ω, $X_L = ${XL}$ Ω and $X_C = ${XC}$ Ω. By what angle does the supply voltage lead the current? (Give a negative angle if the voltage lags.)`,
        answerLabel: "φ =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01, absTol: 0.05 },
        hints: [md`$Z = R + j(X_L - X_C) = |Z|e^{j\varphi}$, and $V = ZI$, so the voltage leads the current by $\varphi = \arctan\big((X_L - X_C)/R\big)$.`],
        solution: [
          md`$X_L - X_C = ${XL} - ${XC} = ${X}$ Ω.`,
          md`$\varphi = \arctan(${X}/${R}) = ${fmt(ans, 4)}°$.`,
          X > 0 ? "The circuit is inductive: the voltage leads the current." : "The circuit is capacitive: the voltage lags the current (the current leads).",
        ],
        misconceptions: distinct(ans, [
          { value: Math.atan2(R, X) * DEG, errorType: "algebraic", message: "tan φ is reactance over resistance: (X_L − X_C)/R." },
          { value: Math.atan2(XL + XC, R) * DEG, errorType: "conceptual", message: "The capacitor's reactance opposes the inductor's: use X_L − X_C." },
          { value: Math.atan2(X, R), errorType: "unit", message: "Convert the angle from radians to degrees." },
        ]),
      };
    },
  },
  {
    id: "acc-resonant-frequency",
    conceptId: "ac-circuits",
    kind: "standard",
    difficulty: 2,
    context: "resonant frequency of an LC circuit",
    generate(rng) {
      const LmH = rng.pick([1, 4.7, 10, 47, 100]);
      const CnF = rng.pick([10, 47, 100, 470, 1000]);
      const L = LmH * 1e-3;
      const C = CnF * 1e-9;
      const ans = 1 / (TWO_PI * Math.sqrt(L * C)) / 1000;
      return {
        prompt: md`A ${LmH} mH inductor and a ${CnF} nF capacitor are connected in series with a small resistance. At what frequency does the current peak, in kHz?`,
        answerLabel: "f₀ =",
        answer: { type: "numeric", value: ans, unit: "kHz", relTol: 0.005 },
        hints: [md`Resonance is where $X_L = X_C$: $\omega_0L = 1/(\omega_0C)$.`, md`$\omega_0 = 1/\sqrt{LC}$ rad/s, and $f_0 = \omega_0/2\pi$.`],
        solution: [md`$\omega_0 = 1/\sqrt{LC} = 1/\sqrt{${fmt(L, 3)}\times${fmt(C, 3)}} = ${fmt(ans * 1000 * TWO_PI, 4)}$ rad/s.`, md`$f_0 = \omega_0/2\pi = ${fmt(ans, 4)}$ kHz.`, "The resistance sets how sharp the peak is but not, in a series circuit, where it is."],
        misconceptions: distinct(ans, [
          { value: 1 / Math.sqrt(L * C) / 1000, errorType: "unit", message: "1/√(LC) is the angular frequency in rad/s. Divide by 2π for hertz." },
          { value: 1 / (TWO_PI * L * C) / 1000, errorType: "algebraic", message: "Solving ωL = 1/(ωC) gives ω² = 1/(LC): take the square root." },
        ]),
      };
    },
  },
  {
    id: "acc-q-bandwidth",
    conceptId: "ac-circuits",
    kind: "standard",
    difficulty: 3,
    context: "quality factor and bandwidth",
    alsoExercises: ["forced-oscillations"],
    generate(rng) {
      const R = rng.pick([2, 5, 10, 22]);
      const LmH = rng.pick([10, 50, 100, 200]);
      const CuF = rng.pick([0.47, 1, 2.2, 10]);
      const L = LmH * 1e-3;
      const C = CuF * 1e-6;
      const f0 = 1 / (TWO_PI * Math.sqrt(L * C));
      const Q = Math.sqrt(L / C) / R;
      const ans = R / (TWO_PI * L);
      return {
        prompt: md`A series RLC circuit has $R = ${R}$ Ω, $L = ${LmH}$ mH and $C = ${CuF}$ μF. What is its bandwidth, the width in hertz of the band over which the power delivered is at least half its peak?`,
        answerLabel: "Δf =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.005 },
        hints: [md`$Q = \dfrac{1}{R}\sqrt{\dfrac{L}{C}}$ and the half-power bandwidth is $\Delta f = f_0/Q$.`, md`These combine to $\Delta f = R/(2\pi L)$.`],
        solution: [
          md`$f_0 = 1/(2\pi\sqrt{LC}) = ${fmt(f0, 4)}$ Hz and $Q = \sqrt{L/C}/R = ${fmt(Q, 4)}$.`,
          md`$\Delta f = f_0/Q = R/(2\pi L) = ${R}/(2\pi\times${fmt(L, 3)}) = ${fmt(ans, 4)}$ Hz.`,
          md`At the band edges $|X_L - X_C| = R$, $|Z| = \sqrt2R$, the current is $1/\sqrt2$ of its peak and the power half.`,
        ],
        misconceptions: distinct(ans, [
          { value: R / L, errorType: "unit", message: "R/L is the bandwidth in rad/s. Divide by 2π for hertz." },
          { value: f0 * Q, errorType: "algebraic", message: "A higher Q means a sharper peak, so the bandwidth is f0/Q, not f0·Q." },
          { value: f0 / Q / 2, errorType: "conceptual", message: "f0/Q is the full width between the two half-power points, not the half-width." },
        ]),
      };
    },
  },
  {
    id: "acc-average-power",
    conceptId: "ac-circuits",
    kind: "standard",
    difficulty: 3,
    context: "average power and power factor",
    generate(rng) {
      const V = rng.pick([120, 230, 240]);
      const f = V === 120 ? 60 : 50;
      const R = rng.pick([8, 12, 20, 30]);
      const LmH = rng.pick([20, 40, 80]);
      const XL = TWO_PI * f * LmH * 1e-3;
      const Z = Math.hypot(R, XL);
      const I = V / Z;
      const ans = I * I * R;
      return {
        prompt: md`A motor winding behaves like a ${R} Ω resistance in series with ${LmH} mH of inductance. It runs from a ${V} V (rms), ${f} Hz supply. What average power does it draw?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.005 },
        hints: [md`$|Z| = \sqrt{R^2 + X_L^2}$ and $I_{\text{rms}} = V_{\text{rms}}/|Z|$.`, md`Only the resistance dissipates energy on average: $P = I_{\text{rms}}^2R = V_{\text{rms}}I_{\text{rms}}\cos\varphi$.`],
        solution: [
          md`$X_L = 2\pi\times${f}\times${fmt(LmH * 1e-3, 2)} = ${fmt(XL, 4)}$ Ω, $|Z| = ${fmt(Z, 4)}$ Ω, $I_{\text{rms}} = ${fmt(I, 4)}$ A.`,
          md`$P = I_{\text{rms}}^2R = ${fmt(I, 4)}^2\times${R} = ${fmt(ans, 4)}$ W.`,
          md`Power factor $\cos\varphi = R/|Z| = ${fmt(R / Z, 3)}$: the supply must carry $V_{\text{rms}}I_{\text{rms}} = ${fmt(V * I, 4)}$ VA to deliver ${fmt(ans, 3)} W. Utilities charge large users for that extra current, so they add capacitors to cancel the inductive reactance.`,
        ],
        misconceptions: distinct(ans, [
          { value: V * I, errorType: "conceptual", message: "V_rms·I_rms is the apparent power in volt-amperes. The inductor stores and returns energy each cycle; average power is V_rms·I_rms·cos φ." },
          { value: (V * V) / R, errorType: "assumption", message: "V²/R ignores the inductor, which limits the current. Find |Z| first." },
          { value: 2 * ans, errorType: "conceptual", message: "The supply voltage is an rms value already. Using peak values would need P = ½V₀I₀ cos φ." },
        ]),
      };
    },
  },
  {
    id: "acc-voltage-magnification",
    conceptId: "ac-circuits",
    kind: "standard",
    difficulty: 3,
    context: "component voltages at resonance",
    generate(rng) {
      const R = rng.pick([5, 10, 20]);
      const LmH = rng.pick([20, 50, 100]);
      const CuF = rng.pick([0.5, 1, 2]);
      const V = rng.pick([1, 2, 5]);
      const L = LmH * 1e-3;
      const C = CuF * 1e-6;
      const X0 = Math.sqrt(L / C);
      const ans = (V / R) * X0;
      return {
        prompt: md`A series circuit with $R = ${R}$ Ω, $L = ${LmH}$ mH and $C = ${CuF}$ μF is driven at its resonant frequency by a ${V} V (rms) source. What is the rms voltage across the capacitor?`,
        answerLabel: "V_C =",
        answer: { type: "numeric", value: ans, unit: "V", relTol: 0.005 },
        hints: [md`At resonance $X_L = X_C = \sqrt{L/C}$ and $|Z| = R$.`, md`$V_C = I X_C$ with $I = V/R$.`],
        solution: [
          md`$X_C = X_L = \sqrt{L/C} = \sqrt{${fmt(L, 3)}/${fmt(C, 3)}} = ${fmt(X0, 4)}$ Ω; $I = V/R = ${fmt(V / R, 4)}$ A.`,
          md`$V_C = IX_C = ${fmt(V / R, 4)}\times${fmt(X0, 4)} = ${fmt(ans, 4)}$ V, which is $Q = ${fmt(X0 / R, 4)}$ times the source voltage.`,
          "The inductor has the same voltage, 180° out of phase, so the two cancel in the loop sum. Capacitors in resonant circuits must be rated for Q times the supply voltage.",
        ],
        misconceptions: distinct(ans, [
          { value: V, errorType: "conceptual", message: "The source voltage equals the voltage across R at resonance, but V_L and V_C can be far larger: they cancel each other, not the source." },
          { value: V / 3, errorType: "assumption", message: "AC voltages across series parts don't simply share the supply: they add as phasors, and V_L and V_C point in opposite directions." },
        ]),
      };
    },
  },
  {
    id: "acc-concept",
    conceptId: "ac-circuits",
    kind: "conceptual",
    difficulty: 2,
    context: "phasors, resonance and power",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "At the resonant frequency of a series RLC circuit, which is true?",
          options: ["The impedance equals R and the current is in phase with the voltage", "The impedance is zero", "The current is zero", "The voltages across L and C are both zero"],
          fb: [
            "Right. X_L = X_C cancel, leaving |Z| = R, so the current peaks at V/R with φ = 0.",
            "The reactances cancel but the resistance remains.",
            "The current is largest at resonance, not zero (that's a parallel LC circuit).",
            "They are equal and opposite, and can each be Q times the source voltage.",
          ],
        },
        {
          prompt: "An ideal inductor is connected to an AC supply. Its average power consumption is:",
          options: ["Zero: it stores energy for a quarter cycle and returns it the next", "V_rms·I_rms", "I²X_L", "Infinite, because it has no resistance"],
          fb: [
            "Right. The current lags the voltage by 90°, so cos φ = 0: energy flows in and back out each cycle.",
            "That's the apparent power; with φ = 90° the real power is zero.",
            "I²X_L is the reactive power (in var), the amplitude of the energy sloshing back and forth, not power consumed.",
            "Its reactance ωL limits the current, and it dissipates nothing.",
          ],
        },
        {
          prompt: "You double the resistance in a series RLC circuit and leave L and C alone. The resonance:",
          options: ["Stays at the same frequency but becomes twice as broad", "Moves to a lower frequency", "Becomes twice as sharp", "Disappears"],
          fb: [
            "Right. f0 = 1/(2π√LC) doesn't involve R, while Q = √(L/C)/R halves, so the bandwidth f0/Q doubles.",
            "In a series RLC circuit, R changes the width of the peak, not its position.",
            "More resistance means more loss per cycle: lower Q, broader peak.",
            "The peak gets lower and broader but is still there at f0.",
          ],
        },
        {
          prompt: "Why do AC circuit calculations use complex numbers?",
          options: [
            "A sinusoid at one frequency is fixed by an amplitude and a phase, which one complex number holds; differentiation becomes multiplication by jω",
            "Because AC currents are imaginary",
            "Only to simplify the arithmetic of resistors",
            "Because the voltage can be negative",
          ],
          fb: [
            "Right. Writing V = Re(Ṽe^{jωt}) turns the circuit's differential equations into algebra: Z_L = jωL, Z_C = 1/(jωC), and Ohm's law V = ZI holds for phasors.",
            "The physical current is the real part; the complex number is bookkeeping for amplitude and phase.",
            "Resistors alone need no phase; it's L and C that shift it.",
            "Negative values are fine with real numbers; the issue is phase.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Draw the phasors: V_R along I, V_L 90° ahead, V_C 90° behind."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "acc-radio-tuning",
    conceptId: "ac-circuits",
    kind: "transfer",
    difficulty: 3,
    context: "tuning an AM radio",
    alsoExercises: ["forced-oscillations"],
    generate(rng) {
      const LuH = rng.pick([200, 240, 330]);
      const fk = rng.pick([540, 700, 909, 1000, 1215, 1600]);
      const L = LuH * 1e-6;
      const w = TWO_PI * fk * 1000;
      const ans = (1 / (w * w * L)) * 1e12;
      return {
        prompt: md`The tuning circuit of an AM radio is a ${LuH} μH coil (the ferrite-rod antenna) with a variable capacitor. To what capacitance, in picofarads, must the capacitor be set to receive a station broadcasting at ${fk} kHz?`,
        answerLabel: "C =",
        answer: { type: "numeric", value: ans, unit: "pF", relTol: 0.005 },
        hints: [md`The circuit responds most strongly at its resonant frequency, $f_0 = 1/(2\pi\sqrt{LC})$.`, md`Solve for $C$: $C = 1/(\omega^2L)$ with $\omega = 2\pi f$.`],
        solution: [
          md`$\omega = 2\pi\times${fk}\times10^3 = ${fmt(w, 4)}$ rad/s.`,
          md`$C = \dfrac{1}{\omega^2L} = \dfrac{1}{(${fmt(w, 4)})^2\times${fmt(L, 3)}} = ${fmt(ans * 1e-12, 4)}$ F $= ${fmt(ans, 4)}$ pF.`,
          "Because C ∝ 1/f², covering the AM band from 540 to 1600 kHz needs a capacitor that varies by a factor of about 9. The circuit's Q decides how well it rejects the neighbouring station 9 or 10 kHz away.",
        ],
        misconceptions: distinct(ans, [
          { value: (1 / ((fk * 1000) ** 2 * L)) * 1e12, errorType: "unit", message: "Resonance is at ω = 1/√(LC) with ω = 2πf: include the (2π)²." },
          { value: (1 / (w * L)) * 1e12, errorType: "algebraic", message: "ω²LC = 1, so C = 1/(ω²L): the frequency is squared." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "ac-circuits",
  minutes: 55,
  objective: "Analyse circuits driven by sinusoidal sources with phasors and complex impedance, find the resonant frequency, quality factor and bandwidth of a series RLC circuit, and compute average power and power factor.",
  stages: [
    {
      kind: "motivation",
      title: "The grid, the radio and the wireless charger",
      body: md`Mains electricity alternates at 50 or 60 Hz. A radio picks one station out of hundreds by resonating at its frequency. A phone's wireless charger, a metal detector, an induction hob and the filter in every audio crossover are all resonant circuits of inductors and capacitors. And industrial users pay penalties when their motors draw current that does no work.

In a DC circuit, resistors are all that matter once things settle. With alternating current, inductors and capacitors store energy and give it back every cycle, so currents and voltages shift in time relative to each other. Keeping track of those shifts is what phasors and impedance are for.`,
    },
    {
      kind: "intuition",
      title: "Rotating arrows",
      body: md`A sinusoid $V_0\cos(\omega t + \varphi)$ is the shadow of an arrow of length $V_0$ rotating at angular speed $\omega$. In a circuit driven at one frequency, every current and voltage rotates at the same $\omega$, so you can freeze the picture and keep only lengths and relative angles: these are **phasors**.

Through a resistor the voltage is in step with the current. Across an inductor it is a quarter-turn **ahead** (it responds to how fast the current changes), and its size grows with frequency. Across a capacitor it is a quarter-turn **behind** (it builds up as charge accumulates), and its size falls with frequency. In a series circuit the three voltages add like vectors; the inductor's and capacitor's point in opposite directions and partly cancel.

At one frequency they cancel completely. The circuit then looks like a bare resistor, the current is largest, and the inductor and capacitor pass energy back and forth between them, while the voltage across each can be many times the supply's: **resonance**.`,
      question: {
        type: "choice",
        prompt: "You raise the frequency of the supply to a capacitor while keeping the voltage the same. The current through it:",
        options: ["Increases", "Decreases", "Stays the same", "Drops to zero"],
        explanation: "X_C = 1/(ωC) falls with frequency: the capacitor charges and discharges more times per second, moving more charge per second.",
      },
    },
    {
      kind: "formal",
      title: "Phasors, impedance and resonance",
      body: md`**Phasors.** Write $v(t) = \operatorname{Re}\big(\tilde V e^{j\omega t}\big)$ with the complex amplitude $\tilde V = V_0e^{j\varphi}$ (engineers write $j$ for $\sqrt{-1}$; see [[complex-exponential]]). Then $d/dt \to j\omega$, and each element obeys $\tilde V = Z\tilde I$ with

| Element | Impedance $Z$ | Reactance | Voltage relative to current |
|---|---|---|---|
| Resistor | $R$ | — | in phase |
| Inductor | $j\omega L$ | $X_L = \omega L$ | leads by 90° |
| Capacitor | $\dfrac{1}{j\omega C} = -\dfrac{j}{\omega C}$ | $X_C = \dfrac{1}{\omega C}$ | lags by 90° |

Impedances combine like resistances: in series they add, in parallel their reciprocals add. Kirchhoff's laws from [[dc-circuits]] hold for phasors.

**Series RLC.** $Z = R + j(X_L - X_C)$, so
$$|Z| = \sqrt{R^2 + (X_L - X_C)^2},\qquad \tan\varphi = \frac{X_L - X_C}{R},$$
where $\varphi$ is the angle by which the voltage leads the current.

**Resonance.** $X_L = X_C$ at
$$\omega_0 = \frac{1}{\sqrt{LC}},\qquad f_0 = \frac{1}{2\pi\sqrt{LC}}.$$
There $|Z| = R$, $\varphi = 0$, and the current $V/R$ is largest. The **quality factor** and the half-power **bandwidth** are
$$Q = \frac{\omega_0L}{R} = \frac{1}{R}\sqrt{\frac{L}{C}},\qquad \Delta f = \frac{f_0}{Q} = \frac{R}{2\pi L}.$$
At resonance $V_L = V_C = Q\,V$. This is the same mathematics as the driven, damped oscillator of [[forced-oscillations]]: $L \leftrightarrow m$, $R \leftrightarrow b$, $1/C \leftrightarrow k$, charge $\leftrightarrow$ displacement.

**Power.** With rms values $V_{\text{rms}} = V_0/\sqrt2$, $I_{\text{rms}} = I_0/\sqrt2$, the average power is
$$P = V_{\text{rms}}I_{\text{rms}}\cos\varphi = I_{\text{rms}}^2R.$$
$\cos\varphi$ is the **power factor**; $V_{\text{rms}}I_{\text{rms}}$ is the apparent power (VA). Ideal inductors and capacitors dissipate nothing on average.

**Assumptions.** Linear components, a single sinusoidal frequency, steady state (the transient from switching on has died away, after a few $L/R$ or $RC$ times), and wires short compared with the wavelength.`,
    },
    {
      kind: "visualize",
      title: "RLC resonance explorer",
      simId: "rlc-phasor-resonance",
      params: { R: 10, L: 50, C: 2, f: 400, V: 5 },
      intro: md`Left: the phasor diagram of a series RLC circuit, with the current along the reference direction and $V_R$, $V_L$, $V_C$ adding tip to tail to the supply voltage, all rotating together. Right: the current amplitude and phase across frequency on a log axis, with the half-power band shaded and your drive frequency marked.`,
      prediction: {
        type: "choice",
        prompt: "With R = 10 Ω, L = 50 mH and C = 2 μF driven by 5 V rms, how large is the voltage across the capacitor at resonance (503 Hz)?",
        options: ["About 79 V: Q ≈ 16 times the supply", "5 V, the supply voltage", "2.5 V, half the supply", "0 V, because L and C cancel"],
        explanation: "At resonance I = V/R = 0.5 A and X_C = √(L/C) = 158 Ω, so V_C = 79 V. The capacitor and inductor voltages cancel each other, not the source.",
      },
      explore: md`Sweep the drive frequency through resonance and watch $V_L$ and $V_C$ swap sizes while the supply phasor swings from lagging to leading the current. Raise $R$: the peak stays at $f_0$ but broadens and drops. Then halve $C$: $f_0$ rises by $\sqrt2$ and $Q$ rises too. Notice how much of the phase change happens inside the shaded band.`,
    },
    {
      kind: "worked",
      title: "Worked example: on and off resonance",
      problem: md`A series circuit has $R = 10$ Ω, $L = 50$ mH and $C = 2.0$ μF, driven by 5.0 V rms. Find $f_0$, $Q$ and the bandwidth; the current and the capacitor voltage at resonance; and the current, phase and power at 400 Hz.`,
      steps: [
        { label: "Resonance", body: md`$f_0 = 1/(2\pi\sqrt{0.05\times2\times10^{-6}}) = 503$ Hz. $\sqrt{L/C} = 158$ Ω, so $Q = 158/10 = 15.8$ and $\Delta f = f_0/Q = R/(2\pi L) = 31.8$ Hz.` },
        { label: "At 503 Hz", body: md`$|Z| = R$, so $I = 5.0/10 = 0.50$ A, and $V_C = V_L = 0.50\times158 = 79$ V: sixteen times the supply.` },
        { label: "At 400 Hz", body: md`$X_L = 2\pi\times400\times0.05 = 125.7$ Ω, $X_C = 1/(2\pi\times400\times2\times10^{-6}) = 198.9$ Ω. $|Z| = \sqrt{10^2 + 73.3^2} = 74.0$ Ω, so $I = 67.6$ mA.` },
        { label: "Phase and power", body: md`$\varphi = \arctan(-73.3/10) = -82.2°$: the circuit is capacitive and the current leads. $P = I^2R = 0.0676^2\times10 = 45.7$ mW, against 2.5 W at resonance. The power factor is $10/74.0 = 0.135$.` },
      ],
      takeaway: "Off resonance, reactance dominates and little power flows; at resonance the reactances cancel, the current is limited only by R, and the stored energy swings between L and C.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "acc-reactance" },
    { kind: "independent", title: "On your own", templateIds: ["acc-series-current", "acc-phase-angle", "acc-resonant-frequency", "acc-q-bandwidth", "acc-average-power", "acc-voltage-magnification", "acc-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what a phasor is and why it turns AC circuits into algebra, give the impedances of R, L and C, describe series resonance with its Q and bandwidth, and explain the power factor.",
      keyIdeas: [
        "Phasor: complex amplitude; d/dt becomes jω",
        "Z_R = R, Z_L = jωL, Z_C = 1/(jωC); combine like resistances",
        "|Z| = √(R² + (X_L − X_C)²), tan φ = (X_L − X_C)/R",
        "f0 = 1/(2π√LC); Q = √(L/C)/R; Δf = f0/Q; V_L = V_C = QV at resonance",
        "P = V_rms I_rms cos φ = I²R; L and C dissipate nothing on average",
      ],
      modelAnswer: md`At a single frequency every voltage and current is a sinusoid fixed by an amplitude and a phase, which a complex number (a phasor) records; differentiation becomes multiplication by $j\omega$, so the circuit equations become Ohm's law $\tilde V = Z\tilde I$ with $Z_R = R$, $Z_L = j\omega L$ and $Z_C = 1/(j\omega C)$. In series they add: $|Z| = \sqrt{R^2 + (X_L - X_C)^2}$, and the voltage leads the current by $\arctan((X_L - X_C)/R)$. At $f_0 = 1/2\pi\sqrt{LC}$ the reactances cancel, the impedance is just $R$ and the current peaks; the sharpness is $Q = \sqrt{L/C}/R$, the half-power bandwidth is $f_0/Q$, and the inductor and capacitor voltages reach $Q$ times the supply. Only resistance dissipates energy on average, so $P = V_{\text{rms}}I_{\text{rms}}\cos\varphi = I^2_{\text{rms}}R$, and the power factor $\cos\varphi$ measures how much of the current does useful work.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Resonant circuits select frequencies in radios and are the analogue cousins of the [[digital-filters]] that do the same job in software.
- The [[laplace-transform]] generalises impedance from $j\omega$ to $s$, covering transients as well as steady states.
- Power engineers correct poor power factors with capacitor banks, and size cables and transformers by apparent power in VA, not watts.
- Wireless chargers and RFID tags couple two resonant circuits through a shared magnetic field ([[magnetism-induction]]); matching their resonant frequencies is what makes the transfer efficient.
- When the circuit becomes comparable in size to the wavelength, lumped L and C give way to [[electromagnetic-waves]] guided along transmission lines.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["acc-series-current", "acc-q-bandwidth", "acc-radio-tuning"], count: 3, pass: 2 / 3 },
  ],
};
