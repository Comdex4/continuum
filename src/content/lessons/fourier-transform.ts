import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const sinc = (u: number) => Math.sin(Math.PI * u) / (Math.PI * u);

export const templates: ProblemTemplate[] = [
  {
    id: "sig-ft-rect-null",
    conceptId: "fourier-transform",
    kind: "standard",
    difficulty: 1,
    context: "spectrum of a rectangular pulse",
    generate(rng) {
      const v = rng.pick([
        { what: "A valve snaps open for", unit: "ms", scale: 1e-3, Ts: [0.5, 1, 2, 4, 5, 8], sig: "pressure pulse" },
        { what: "An ultrasonic transmitter is switched on for", unit: "μs", scale: 1e-6, Ts: [0.5, 1, 2, 5, 10], sig: "burst of drive voltage" },
      ]);
      const T = rng.pick(v.Ts);
      const lobe = rng.pick([false, true]);
      const Ts = T * v.scale;
      const ans = (lobe ? 2 : 1) / Ts;
      return {
        prompt: lobe
          ? md`${v.what} ${T} ${v.unit}, producing a rectangular ${v.sig}. What is the full width of its spectrum's main lobe, from the first zero below $f = 0$ to the first zero above it?`
          : md`${v.what} ${T} ${v.unit}, producing a rectangular ${v.sig}. At what frequency is the first zero of its spectrum?`,
        answerLabel: lobe ? "main-lobe width =" : "first zero =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.005 },
        hints: [md`A rectangle of width $T$ transforms to $T\operatorname{sinc}(fT) = \dfrac{\sin(\pi fT)}{\pi f}$.`, md`$\sin(\pi fT) = 0$ first at $fT = \pm1$.`],
        solution: [
          md`$X(f) = T\operatorname{sinc}(fT)$ vanishes first at $f = \pm1/T = \pm1/(${T}\times10^{${Math.round(Math.log10(v.scale))}}\text{ s}) = \pm${fmt(1 / Ts, 4)}$ Hz.`,
          lobe ? md`The main lobe runs from $-1/T$ to $+1/T$, so its width is $2/T = ${fmt(ans, 4)}$ Hz.` : md`At that frequency exactly one cycle fits in the pulse, so the contributions cancel.`,
        ],
        misconceptions: lobe
          ? [
              { value: 1 / Ts, errorType: "conceptual" as const, message: "The main lobe runs from −1/T to +1/T: its full width is 2/T." },
              { value: (4 * Math.PI) / Ts, errorType: "unit" as const, message: "That is in rad/s. In hertz the zeros are at ±1/T." },
            ]
          : [
              { value: 1 / (2 * Ts), errorType: "conceptual" as const, message: "The first zero is where exactly one whole cycle fits in the pulse: f = 1/T." },
              { value: (2 * Math.PI) / Ts, errorType: "unit" as const, message: "That is the angular frequency in rad/s. In hertz the first zero is at 1/T." },
              { value: 2 / Ts, errorType: "conceptual" as const, message: "2/T is the width of the whole main lobe; the first zero is at 1/T." },
            ],
      };
    },
  },
  {
    id: "sig-ft-uncertainty",
    conceptId: "fourier-transform",
    kind: "standard",
    difficulty: 2,
    context: "duration–bandwidth uncertainty",
    generate(rng) {
      const st = rng.pick([0.5, 1, 2, 5, 10]);
      const ans = 1 / (4 * Math.PI * st * 1e-3);
      return {
        prompt: md`A pressure pulse has an RMS duration of $\sigma_t = ${st}$ ms. What is the smallest RMS bandwidth $\sigma_f$ its spectrum can possibly have?`,
        answerLabel: "σ_f ≥",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.01 },
        hints: [md`The uncertainty relation for the Fourier transform is $\sigma_t\sigma_f \ge 1/(4\pi)$.`, md`Equality holds only for a Gaussian pulse. Work in seconds.`],
        solution: [md`$\sigma_f \ge \dfrac{1}{4\pi\sigma_t} = \dfrac{1}{4\pi\times${fmt(st * 1e-3, 3)}\text{ s}} = ${fmt(ans, 4)}$ Hz.`, "Only a Gaussian pulse reaches this; any other shape of the same RMS duration has a wider spectrum."],
        misconceptions: [
          { value: 1 / (st * 1e-3), errorType: "conceptual" as const, message: "The bound is σ_tσ_f ≥ 1/(4π), not 1." },
          { value: 1 / (2 * Math.PI * st * 1e-3), errorType: "algebraic" as const, message: "With f in hertz the constant is 1/(4π)." },
          { value: 1 / (4 * Math.PI * st), errorType: "unit" as const, message: "Convert milliseconds to seconds before dividing." },
        ],
      };
    },
  },
  {
    id: "sig-ft-shift",
    conceptId: "fourier-transform",
    kind: "standard",
    difficulty: 2,
    context: "time delay as a phase shift",
    generate(rng) {
      if (rng.pick([true, false])) {
        const f = rng.pick([50, 100, 200, 250]);
        const t0 = rng.pick([0.5, 1, 1.5, 2]);
        const ans = 360 * f * t0 * 1e-3;
        return {
          prompt: md`A signal is delayed by $t_0 = ${t0}$ ms. By how many degrees does this delay the phase of its ${f} Hz component?`,
          answerLabel: "phase lag =",
          answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.005 },
          hints: [md`Shift theorem: $x(t - t_0) \leftrightarrow e^{-i2\pi ft_0}X(f)$.`, md`The phase changes by $-2\pi ft_0$ radians, i.e. $-360°\times ft_0$.`],
          solution: [md`$ft_0 = ${f}\times${fmt(t0 * 1e-3, 3)} = ${fmt(f * t0 * 1e-3, 3)}$ cycles, so the lag is $360°\times${fmt(f * t0 * 1e-3, 3)} = ${fmt(ans, 4)}°$.`, "The magnitude |X(f)| is untouched: a delay only rotates the phase, more at higher frequencies."],
          misconceptions: [
            { value: 2 * Math.PI * f * t0 * 1e-3, errorType: "unit" as const, message: "That is the lag in radians. Multiply by 180/π for degrees." },
            { value: f * t0 * 1e-3, errorType: "unit" as const, message: "That is the delay in cycles. One cycle is 360°." },
          ],
        };
      }
      const slope = rng.pick([0.18, 0.36, 0.72, 1.08, 1.8]);
      const ans = (slope / 360) * 1000;
      return {
        prompt: md`The measured phase of a transmitted signal's spectrum relative to the original falls in a straight line, by ${slope}° for every hertz. Assuming a pure delay, how long is it, in milliseconds?`,
        answerLabel: "t₀ =",
        answer: { type: "numeric", value: ans, unit: "ms", relTol: 0.005 },
        hints: [md`A delay $t_0$ gives phase $-360°\times ft_0$: a straight line in $f$ with slope $-360°\,t_0$ per hertz.`],
        solution: [md`$t_0 = \dfrac{${slope}°/\text{Hz}}{360°} = ${fmt(slope / 360, 3)}$ s $= ${fmt(ans, 3)}$ ms.`, "Finding delays from the slope of a phase spectrum is how group delay is measured."],
        misconceptions: [
          { value: (slope / (2 * Math.PI)) * 1000, errorType: "unit" as const, message: "The slope is in degrees per hertz: divide by 360, not by 2π." },
          { value: (360 / slope) * 1000, errorType: "algebraic" as const, message: "Slope = 360°·t₀, so t₀ = slope/360°." },
        ],
      };
    },
  },
  {
    id: "sig-ft-moving-window",
    conceptId: "fourier-transform",
    kind: "standard",
    difficulty: 3,
    context: "running average through the convolution theorem",
    generate(rng) {
      const T = rng.pick([0.1, 0.2, 0.25, 0.5]);
      const u = rng.pick([0.2, 0.3, 0.4, 0.6, 0.75]);
      const f = Math.round((u / T) * 1000) / 1000;
      const ans = Math.abs(sinc(f * T));
      return {
        prompt: md`A running average over the last ${T} s smooths a measured signal. It is a convolution with a rectangle of height $1/T$ and width $T = ${T}$ s. Using the convolution theorem, what fraction of the amplitude of a ${f} Hz component survives the averaging?`,
        answerLabel: "|H(f)| =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`The output spectrum is $X(f)H(f)$, where $H$ is the transform of the averaging kernel.`, md`A rectangle of height $1/T$ and width $T$ has transform $\operatorname{sinc}(fT) = \sin(\pi fT)/(\pi fT)$ (times a phase factor for the delay).`],
        solution: [md`$fT = ${f}\times${T} = ${fmt(f * T, 3)}$.`, md`$|H| = \left|\dfrac{\sin(\pi\times${fmt(f * T, 3)})}{\pi\times${fmt(f * T, 3)}}\right| = ${fmt(ans, 4)}$.`, md`A component with exactly one cycle in the window, $f = 1/T = ${fmt(1 / T, 3)}$ Hz, would be removed completely.`],
        misconceptions: [
          { value: Math.abs(Math.sin(f * T) / (f * T)), errorType: "algebraic" as const, message: "Here sinc u = sin(πu)/(πu): the argument fT counts cycles, so multiply it by π." },
          { value: T * ans, errorType: "algebraic" as const, message: "The kernel has height 1/T and area 1, so its transform is sinc(fT) with no extra factor T." },
        ],
      };
    },
  },
  {
    id: "sig-ft-parseval",
    conceptId: "fourier-transform",
    kind: "standard",
    difficulty: 3,
    context: "energy from the spectrum (Parseval)",
    generate(rng) {
      const X0 = rng.pick([0.002, 0.005, 0.01]);
      const B = rng.pick([100, 250, 500, 1000]);
      const ans = 2 * B * X0 * X0;
      return {
        prompt: md`A voltage pulse has a spectrum of constant magnitude $|X(f)| = ${X0}$ V/Hz for $-${B} < f < ${B}$ Hz and zero outside. How much energy, $\int x^2\,dt$, does it carry, in V²·s?`,
        answerLabel: "∫x² dt (V²·s) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Parseval: $\int|x|^2\,dt = \int|X|^2\,df$.`, md`Integrate $|X|^2$ over the whole band, negative frequencies included.`],
        solution: [md`$\int|X|^2df = ${X0}^2\times2\times${B} = ${fmt(ans, 4)}$ V²·s.`, md`In time this pulse is $x(t) = 2BX_0\operatorname{sinc}(2Bt)$, peaking at ${fmt(2 * B * X0, 3)} V; integrating its square directly would be much harder.`],
        misconceptions: [
          { value: B * X0 * X0, errorType: "algebraic" as const, message: "The band runs from −B to +B, so it is 2B wide." },
          { value: 2 * B * X0, errorType: "conceptual" as const, message: "Parseval integrates |X|², not |X|." },
        ],
      };
    },
  },
  {
    id: "sig-ft-concept",
    conceptId: "fourier-transform",
    kind: "conceptual",
    difficulty: 2,
    context: "reading transform pairs and theorems",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Which of these signals has the widest spectrum?",
          options: ["A 1 μs electrical spark", "A 10 ms hammer tap", "A 1 s whistle at 2 kHz", "A 10 s steady hum at 50 Hz"],
          fb: ["Right. Bandwidth is roughly the inverse of duration: about 1 MHz here.", "A 10 ms tap spreads to roughly 100 Hz.", "A long tone has a narrow spectrum around 2 kHz.", "A long steady hum is the narrowest of all."],
        },
        {
          prompt: "Shifting a pulse later in time changes its Fourier transform's:",
          options: ["Phase, by −2πft₀ at each frequency; the magnitude is unchanged", "Magnitude at high frequencies", "Width", "Value at f = 0"],
          fb: ["Right: x(t − t₀) ↔ e^(−i2πft₀)X(f).", "|e^(−i2πft₀)| = 1, so magnitudes don't change.", "Width changes with time scaling, not shifting.", "X(0) is the pulse's area, which a shift doesn't change."],
        },
        {
          prompt: "The convolution theorem says that convolving two signals in time:",
          options: ["Multiplies their spectra", "Adds their spectra", "Convolves their spectra", "Leaves the spectrum of the first unchanged"],
          fb: ["Right: (x * h)(t) ↔ X(f)H(f). That is why filtering is multiplication in the frequency domain.", "Addition in time adds spectra; convolution multiplies them.", "It's multiplication in time that convolves spectra.", "Convolution reshapes the spectrum by H(f)."],
        },
        {
          prompt: "The Fourier transform of a pure cosine that lasts forever is:",
          options: ["Two spikes (delta functions) at ±f₀", "A sinc centred on f₀", "A Gaussian centred on f₀", "A flat spectrum"],
          fb: ["Right: cos 2πf₀t ↔ ½[δ(f − f₀) + δ(f + f₀)]. Infinite duration, zero bandwidth.", "A sinc appears if the cosine is cut off after a finite time.", "A Gaussian appears for a Gaussian-windowed burst.", "A flat spectrum belongs to an impulse."],
        },
        {
          prompt: "A Gaussian pulse is special because:",
          options: ["It has the smallest possible product of RMS duration and RMS bandwidth, and its transform is also Gaussian", "It has no spectrum", "Its spectrum has the most sidelobes", "It is the only pulse with a real transform"],
          fb: ["Right: σ_tσ_f = 1/(4π) exactly, the uncertainty limit.", "Every pulse has a spectrum.", "A Gaussian's spectrum has no sidelobes at all.", "Any pulse symmetric about t = 0 has a real transform."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think in pairs: short ↔ wide, delay ↔ phase, convolution ↔ product."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sig-ft-burst",
    conceptId: "fourier-transform",
    kind: "transfer",
    difficulty: 3,
    context: "bandwidth of an ultrasonic tone burst",
    alsoExercises: ["complex-exponential"],
    generate(rng) {
      const f0 = rng.pick([1, 2.25, 5, 10]);
      const N = rng.pick([2, 3, 5, 10]);
      const T = N / (f0 * 1e6);
      const ans = 2 / T;
      return {
        prompt: md`An ultrasonic flaw detector drives its transducer with ${N} cycles of a ${f0} MHz sine wave, switched on and off abruptly. Model it as a rectangular envelope times a cosine. What null-to-null bandwidth around ${f0} MHz must the transducer pass to transmit the main lobe of this burst's spectrum?`,
        answerLabel: "bandwidth =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.01 },
        hints: [md`Modulation theorem: multiplying by $\cos2\pi f_0t$ shifts the envelope's spectrum to $\pm f_0$.`, md`The envelope is a rectangle of duration $T = N/f_0$, whose spectrum has zeros at $\pm1/T$.`],
        solution: [
          md`Duration $T = ${N}/(${f0}\times10^6\text{ Hz}) = ${fmt(T * 1e6, 3)}$ μs.`,
          md`The envelope's spectrum $T\operatorname{sinc}(fT)$ moves to $f_0$, with zeros at $f_0 \pm 1/T$. The main lobe is $2/T = ${fmt(ans / 1e6, 4)}$ MHz wide.`,
          md`Fewer cycles give a shorter burst (better depth resolution) but a wider spectrum: ${N} cycles at ${f0} MHz need ${fmt((ans / (f0 * 1e6)) * 100, 3)} % of the centre frequency.`,
        ],
        misconceptions: [
          { value: 1 / T, errorType: "algebraic" as const, message: "The main lobe extends 1/T on both sides of f₀, so its width is 2/T." },
          { value: 2 * f0 * 1e6, errorType: "conceptual" as const, message: "The burst's spectrum is centred on f₀; its width depends on how long the burst lasts, not on f₀ itself." },
          { value: T, errorType: "unit" as const, message: "That is the burst's duration in seconds. Its bandwidth is the inverse: 2/T." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "fourier-transform",
  minutes: 50,
  objective: "Move between a signal and its spectrum with the Fourier transform: use the standard pairs and the shift, scaling and convolution theorems, and explain why short events have wide spectra.",
  stages: [
    {
      kind: "motivation",
      title: "Spectra of things that don't repeat",
      body: md`[[fourier-series|Fourier series]] describe periodic signals. Most interesting signals aren't periodic: a valve slamming shut, a gust hitting a wing, a heartbeat, an ultrasonic echo, the pressure pulse of a blast. The Fourier transform gives every such signal a spectrum, a continuous description of how much of each frequency it contains. It is the tool behind frequency responses, filters, the uncertainty between duration and bandwidth, and every spectrum computed from measured data.`,
    },
    {
      kind: "intuition",
      title: "Let the period grow forever",
      body: md`Take a click that repeats every second. Its Fourier series has lines every 1 Hz whose heights follow an envelope set by the shape of one click. Repeat it every 10 s instead and the lines are 0.1 Hz apart, under an envelope of the same shape (each line is smaller, because the click is a smaller fraction of each period). Let the gap grow without limit and you have a single click whose spectrum is the envelope itself: a continuous function of frequency.

The envelope's width follows from the click's length. A click lasting $T$ contains frequencies up to roughly $1/T$: a sharp tap excites everything from low notes to high ones, while a long steady tone occupies a narrow band. Short in time means wide in frequency.`,
      question: {
        type: "choice",
        prompt: "A pulse train has spectral lines spaced 1/T_p apart. The pulses keep their shape but the period T_p doubles. The lines:",
        options: ["Become twice as dense and trace out the same envelope shape", "Spread twice as far apart", "Keep their spacing but get taller", "Disappear"],
        explanation: "Line spacing is 1/T_p, so doubling the period halves it. The envelope is the transform of a single pulse, which hasn't changed.",
      },
    },
    {
      kind: "formal",
      title: "The transform, its pairs and its theorems",
      body: md`**Definition.** For a signal $x(t)$,
$$X(f) = \int_{-\infty}^{\infty} x(t)\,e^{-i2\pi ft}\,dt,\qquad x(t) = \int_{-\infty}^{\infty} X(f)\,e^{i2\pi ft}\,df.$$
$X(f)$ is complex: $|X|$ says how much of frequency $f$ is present and $\arg X$ its phase. If $x$ is in volts, $X$ is in V/Hz. (Written with $\omega = 2\pi f$, a factor $1/2\pi$ appears in the inverse.) For a periodic signal of period $T_p$, the series coefficients are samples of the transform of one period: $T_pc_k = X_1(k/T_p)$.

**Standard pairs.**

| $x(t)$ | $X(f)$ |
|---|---|
| rectangle of height 1 and width $T$ | $T\operatorname{sinc}(fT)$, zeros at $\pm1/T, \pm2/T, \dots$ |
| Gaussian $e^{-\pi t^2/T^2}$ | $T\,e^{-\pi f^2T^2}$, also Gaussian |
| $e^{-t/\tau}$ for $t \ge 0$ | $\tau/(1 + i2\pi f\tau)$ |
| $\cos 2\pi f_0t$ | $\tfrac12[\delta(f - f_0) + \delta(f + f_0)]$ |
| impulse $\delta(t)$ | $1$: every frequency equally |

Here $\operatorname{sinc}u = \sin(\pi u)/(\pi u)$.

**Theorems.**
- Shift: $x(t - t_0) \leftrightarrow e^{-i2\pi ft_0}X(f)$. A delay changes only the phase, by $-360°\times ft_0$.
- Scaling: $x(at) \leftrightarrow X(f/a)/|a|$. Squeeze in time, stretch in frequency.
- Modulation: $x(t)\cos2\pi f_0t \leftrightarrow \tfrac12[X(f - f_0) + X(f + f_0)]$.
- Convolution: $(x * h)(t) = \int x(\tau)h(t - \tau)\,d\tau \leftrightarrow X(f)H(f)$. Smoothing, filtering and blurring become multiplication.
- Parseval: $\int|x|^2\,dt = \int|X|^2\,df$. Energy is the same in both domains.

**Uncertainty.** With the RMS duration $\sigma_t$ and RMS bandwidth $\sigma_f$ (the standard deviations of $|x|^2$ and $|X|^2$),
$$\sigma_t\,\sigma_f \ge \frac{1}{4\pi},$$
with equality only for a Gaussian. A brief event cannot have a narrow spectrum.`,
    },
    {
      kind: "visualize",
      title: "Pairs side by side",
      simId: "fourier-pairs",
      params: { shape: 0, T: 0.1, f0: 30, t0: 0 },
      intro: md`Each pulse is drawn above its spectrum. All four shapes share the same duration measure, $T$ = area ÷ peak height, so their spectra can be compared fairly. The spectrum is normalised to its peak; the readouts give the bandwidth and the products that stay fixed.`,
      prediction: {
        type: "choice",
        prompt: "You halve the duration T of the rectangular pulse. Its spectrum's main lobe:",
        options: ["Becomes twice as wide: the first zero moves from 1/T to 2/T", "Becomes half as wide", "Keeps its width but halves in height", "Doesn't change"],
        explanation: "Scaling: squeezing the pulse by 2 stretches its spectrum by 2. The first zero sits at 1/T.",
      },
      explore: md`Drag $T$ and watch the bandwidth readout change while $T\times$bandwidth stays put. Compare shapes: the rectangle's sidelobes come from its sharp edges, while the Gaussian has none and reaches the smallest RMS duration–bandwidth product, $1/4\pi$. Pick the tone burst: the same Gaussian spectrum reappears at $\pm f_0$, the modulation theorem at work. Finally shift the pulse with $t_0$: $|X|$ doesn't move, but the real part starts oscillating in $f$, the phase factor $e^{-i2\pi ft_0}$.`,
    },
    {
      kind: "worked",
      title: "Worked example: a rectangular pulse, and a triangle by convolution",
      problem: md`A valve opens for $T = 2$ ms and produces a rectangular pressure pulse of height $p_0$. Find its spectrum, and the spectrum of the triangular pulse made by convolving the rectangle with itself.`,
      steps: [
        { label: "Set up", body: md`Centre the pulse on $t = 0$: $X(f) = \displaystyle\int_{-T/2}^{T/2} p_0\,e^{-i2\pi ft}\,dt$.` },
        { label: "Integrate", body: md`$X(f) = p_0\left[\dfrac{e^{-i2\pi ft}}{-i2\pi f}\right]_{-T/2}^{T/2} = p_0\,\dfrac{e^{i\pi fT} - e^{-i\pi fT}}{i2\pi f} = p_0\dfrac{\sin\pi fT}{\pi f} = p_0T\operatorname{sinc}(fT)$, using $e^{i\theta} - e^{-i\theta} = 2i\sin\theta$ from [[complex-exponential|Euler's formula]].` },
        { label: "Read it", body: md`At $f = 0$, $X = p_0T$: the pulse's area. The zeros are at $f = \pm1/T, \pm2/T, \dots = \pm500, \pm1000, \dots$ Hz. About 90 % of the energy lies in the main lobe $|f| < 1/T$, so the pulse's bandwidth is roughly 500 Hz. Halve $T$ and it doubles.` },
        { label: "Triangle", body: md`Convolving the rectangle with itself gives a triangle with base $2T$. By the convolution theorem its spectrum is $(p_0T\operatorname{sinc}fT)^2 = p_0^2T^2\operatorname{sinc}^2(fT)$: the same zeros, but sidelobes that fall as $1/f^2$ instead of $1/f$, because the triangle has no jumps.` },
      ],
      takeaway: "Short pulses have wide spectra, and sharp edges give slowly decaying sidelobes. The convolution theorem turns a hard integral in time into a product in frequency.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sig-ft-rect-null" },
    { kind: "independent", title: "On your own", templateIds: ["sig-ft-uncertainty", "sig-ft-shift", "sig-ft-moving-window", "sig-ft-parseval", "sig-ft-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what the Fourier transform of a signal tells you, state two standard pairs and the convolution theorem, and explain why a short pulse has a wide spectrum.",
      keyIdeas: ["X(f) = ∫x e^(−i2πft) dt gives the amount and phase of each frequency", "The limit of a Fourier series as the period grows without bound", "rect ↔ T sinc(fT); Gaussian ↔ Gaussian; impulse ↔ flat", "A delay changes only the phase; time scaling trades duration for bandwidth", "Convolution in time ↔ multiplication in frequency; Parseval for energy", "σ_tσ_f ≥ 1/4π: short events are broadband"],
      modelAnswer: md`The Fourier transform $X(f) = \int x(t)e^{-i2\pi ft}dt$ says how much of each frequency a signal contains (its magnitude) and with what phase. It is the limit of a Fourier series as the period becomes infinite, so the line spectrum becomes continuous. A rectangular pulse of width $T$ transforms to $T\operatorname{sinc}(fT)$, with zeros at multiples of $1/T$; a Gaussian transforms to a Gaussian; an impulse contains all frequencies equally. Delaying a signal multiplies its transform by $e^{-i2\pi ft_0}$, changing only the phase, and squeezing it in time stretches its spectrum. The convolution theorem says convolution in time is multiplication of spectra, which is why filters are described by a frequency response, and Parseval's theorem says energy is the same in either domain. Duration and bandwidth trade off: $\sigma_t\sigma_f \ge 1/4\pi$, so a brief event must spread over a wide band of frequencies.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Sampled data are transformed with the [[dft-fft|DFT and the FFT]], which approximate $X(f)$ at discrete frequencies.
- A system's frequency response is the transform of its impulse response; the [[laplace-transform|transfer function]] on the imaginary axis, $s = i2\pi f$, is the same thing for stable systems.
- [[digital-filters|Filters]] are designed in the frequency domain because the convolution theorem makes their effect a multiplication.
- The transform of a [[correlation|correlation function]] is a power spectrum, which is how [[power-spectra]] connect to time delays.
- Transforming the [[diffusion-equation|heat equation]] in space turns it into one simple ODE per wavenumber: short wavelengths decay fastest, which is why diffusion smooths.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sig-ft-rect-null", "sig-ft-moving-window", "sig-ft-burst"], count: 3, pass: 2 / 3 },
  ],
};
