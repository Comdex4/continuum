import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Apparent frequency of a tone at f sampled at fs, and the multiple of fs it folds by. */
function fold(f: number, fs: number) {
  const k = Math.round(f / fs);
  return { k, fa: Math.abs(f - k * fs) };
}

export const templates: ProblemTemplate[] = [
  {
    id: "sig-alias-fold",
    conceptId: "sampling-aliasing",
    kind: "standard",
    difficulty: 2,
    context: "apparent frequency of an undersampled tone",
    generate(rng) {
      const what = rng.pick(["A vibration sensor on a pump", "A hot-wire probe in a wind tunnel", "A microphone near a cooling fan", "A strain gauge on a turbine blade"]);
      const fs = rng.pick([100, 200, 250, 500, 1000]);
      const f = Math.round(fs * rng.pick([0.3, 0.42, 0.62, 0.78, 0.9, 1.12, 1.35, 1.68, 2.2, 2.85]));
      const { k, fa } = fold(f, fs);
      const aliased = f > fs / 2;
      return {
        prompt: md`${what} produces a pure tone at ${f} Hz. It is sampled at ${fs} samples per second, with no anti-alias filter. At what frequency does the tone appear in the sampled data?`,
        answerLabel: "f_a =",
        answer: { type: "numeric", value: fa, unit: "Hz", relTol: 0.005 },
        hints: [md`The highest frequency the samples can represent is $f_s/2 = ${fs / 2}$ Hz. Anything above it folds back.`, md`Take the distance to the nearest whole multiple of $f_s$: $f_a = |f - kf_s|$ with $k = \operatorname{round}(f/f_s)$.`],
        solution: aliased
          ? [md`$f_s/2 = ${fs / 2}$ Hz, so ${f} Hz is above the Nyquist frequency and will alias.`, md`$k = \operatorname{round}(${f}/${fs}) = ${k}$, so $f_a = |${f} - ${k}\times${fs}| = ${fa}$ Hz.`, md`In the data this is indistinguishable from a genuine ${fa} Hz tone.`]
          : [md`$f = ${f}$ Hz is below $f_s/2 = ${fs / 2}$ Hz, so it is sampled faithfully and appears at its true frequency, ${f} Hz.`],
        misconceptions: [
          { value: f, errorType: "conceptual" as const, message: "Above f_s/2 the samples can't show the true frequency: it folds back below f_s/2." },
          { value: Math.abs(fs - f), errorType: "conceptual" as const, message: aliased ? "Fold by the nearest multiple of f_s, k = round(f/f_s), which is not always 1." : "Below f_s/2 there is no folding: the tone appears at its true frequency." },
          { value: f % fs, errorType: "conceptual" as const, message: "f mod f_s can still be above f_s/2. Take the distance to the nearest multiple of f_s instead." },
          { value: fs / 2, errorType: "conceptual" as const, message: "Frequencies above f_s/2 don't pile up at f_s/2: each one folds to its own place." },
        ],
      };
    },
  },
  {
    id: "sig-alias-nyquist",
    conceptId: "sampling-aliasing",
    kind: "standard",
    difficulty: 1,
    context: "Nyquist frequency and minimum sampling rate",
    generate(rng) {
      const askLimit = rng.pick([true, false]);
      if (askLimit) {
        const fs = rng.pick([200, 500, 1000, 2048, 44100, 48000]);
        return {
          prompt: md`A data logger samples at ${fs} samples per second. What is the highest frequency it can represent without aliasing (its Nyquist frequency)?`,
          answerLabel: "f_N =",
          answer: { type: "numeric", value: fs / 2, unit: "Hz", relTol: 0.005 },
          hints: [md`A sinusoid needs more than two samples per cycle to be pinned down.`],
          solution: [md`$f_N = f_s/2 = ${fs}/2 = ${fs / 2}$ Hz.`, "Real anti-alias filters roll off gradually, so the usable band is somewhat lower than this."],
          misconceptions: [
            { value: fs, errorType: "conceptual" as const, message: "The limit is half the sampling rate: at least two samples are needed per cycle." },
            { value: 2 * fs, errorType: "algebraic" as const, message: "The Nyquist frequency is half the sampling rate, not twice it." },
          ],
        };
      }
      const B = rng.pick([50, 120, 400, 2500, 20000]);
      const what = B === 20000 ? "Audio for human hearing" : rng.pick(["A pressure signal", "A vibration signal", "A velocity signal"]);
      return {
        prompt: md`${what} contains no frequencies above ${B} Hz. According to the sampling theorem, what sampling rate must be exceeded to capture it completely? (Give the limiting value.)`,
        answerLabel: "f_s >",
        answer: { type: "numeric", value: 2 * B, unit: "Hz", relTol: 0.005 },
        hints: [md`The theorem requires $f_s > 2B$, where $B$ is the highest frequency present.`],
        solution: [md`$f_s > 2B = 2\times${B} = ${2 * B}$ Hz.`, B === 20000 ? "That is why audio is sampled at 44.1 or 48 kHz: a little above 40 kHz, leaving room for the anti-alias filter to roll off." : "In practice you would sample several times faster, because the anti-alias filter needs room to roll off."],
        misconceptions: [
          { value: B, errorType: "conceptual" as const, message: "Sampling at B gives only one sample per cycle of the highest frequency; you need more than two." },
          { value: B / 2, errorType: "algebraic" as const, message: "The sampling rate must exceed twice the highest frequency, not half of it." },
        ],
      };
    },
  },
  {
    id: "sig-alias-wheel",
    conceptId: "sampling-aliasing",
    kind: "standard",
    difficulty: 3,
    context: "wagon-wheel effect on film",
    generate(rng) {
      const S = rng.pick([3, 4, 5, 6, 8]);
      const F = rng.pick([24, 25, 30]);
      const m = rng.pick([1, 2]);
      const R = Math.round((m * F / S + rng.pick([-0.6, -0.4, -0.25, 0.2, 0.3, 0.5])) * 100) / 100;
      const spacings = (S * R) / F;
      const mm = Math.round(spacings);
      const stepRev = (spacings - mm) / S;
      const ans = stepRev * F;
      return {
        prompt: md`A cart wheel with ${S} identical spokes turns at ${R} revolutions per second and is filmed at ${F} frames per second. How fast does the wheel *appear* to turn, in revolutions per second? Give a negative value if it appears to turn backwards.`,
        answerLabel: "apparent rate (rev/s) =",
        answer: { type: "numeric", value: ans, relTol: 0.01, absTol: 0.002 },
        hints: [md`The spoke pattern looks identical after $1/${S}$ of a turn, so between frames only the motion modulo one spoke spacing is visible.`, md`Per frame the wheel turns $R/F$ revolutions, i.e. $SR/F$ spoke spacings. Subtract the nearest whole number of spacings, convert back to revolutions, and multiply by $F$.`],
        solution: [
          md`Per frame: $R/F = ${R}/${F} = ${fmt(R / F, 4)}$ rev, which is $${fmt(spacings, 4)}$ spoke spacings.`,
          md`The nearest whole number is ${mm}, so the visible step is $${fmt(spacings - mm, 3)}$ spacings $= ${fmt(stepRev, 3)}$ rev per frame.`,
          md`Apparent rate $= ${fmt(stepRev, 3)}\times${F} = ${fmt(ans, 3)}$ rev/s${ans < 0 ? ": the wheel seems to turn slowly backwards." : ": it seems to creep slowly forwards."}`,
        ],
        misconceptions: [
          { value: -ans, errorType: "sign" as const, message: ans < 0 ? "Each frame the spokes fall just short of a whole spacing, so the pattern slips backwards." : "Each frame the spokes move a little more than a whole spacing, so the pattern creeps forwards." },
          { value: R, errorType: "conceptual" as const, message: "The camera only sees the wheel once per frame, and the spokes' symmetry hides whole spacings: what you see is the folded rate, not R." },
          { value: ans * S, errorType: "algebraic" as const, message: "That is the rate in spoke spacings per second. Divide by the number of spokes to get revolutions per second." },
        ],
      };
    },
  },
  {
    id: "sig-alias-quant",
    conceptId: "sampling-aliasing",
    kind: "standard",
    difficulty: 2,
    context: "converter resolution and quantisation noise",
    generate(rng) {
      const kind = rng.pick(["step", "sqnr", "bits"] as const);
      if (kind === "step") {
        const b = rng.pick([8, 10, 12, 16]);
        const V = rng.pick([1, 2.5, 5, 10]);
        const ans = ((2 * V) / 2 ** b) * 1000;
        return {
          prompt: md`A ${b}-bit converter spans $\pm${V}$ V. What is its quantisation step (the voltage of one least-significant bit), in millivolts?`,
          answerLabel: "Δ =",
          answer: { type: "numeric", value: ans, unit: "mV", relTol: 0.01 },
          hints: [md`A $b$-bit converter has $2^b$ levels spread over its full range.`, md`The full range from $-${V}$ V to $+${V}$ V is ${2 * V} V wide.`],
          solution: [md`$\Delta = \dfrac{${2 * V}\text{ V}}{2^{${b}}} = \dfrac{${2 * V}}{${2 ** b}}\text{ V} = ${fmt(ans, 4)}$ mV.`, md`Rounding to the nearest level adds an error of RMS $\Delta/\sqrt{12} = ${fmt(ans / Math.sqrt(12), 3)}$ mV.`],
          misconceptions: [
            { value: (V / 2 ** b) * 1000, errorType: "algebraic" as const, message: "The range from −V to +V is 2V wide." },
            { value: ((2 * V) / b) * 1000, errorType: "conceptual" as const, message: "A b-bit converter has 2^b levels, not b." },
          ],
        };
      }
      if (kind === "sqnr") {
        const b = rng.pick([8, 10, 12, 14]);
        const ans = 6.02 * b + 1.76;
        return {
          prompt: md`What is the signal-to-quantisation-noise ratio of an ideal ${b}-bit converter digitising a full-scale sine wave, in dB?`,
          answerLabel: "SQNR (dB) =",
          answer: { type: "numeric", value: ans, relTol: 0.01 },
          hints: [md`The quantisation error has RMS $\Delta/\sqrt{12}$; a full-scale sine has amplitude $2^b\Delta/2$ and RMS amplitude$/\sqrt2$.`, md`The result is $6.02b + 1.76$ dB.`],
          solution: [md`$\text{SQNR} = 20\log_{10}\!\left(\dfrac{2^b\Delta/(2\sqrt2)}{\Delta/\sqrt{12}}\right) = 6.02b + 1.76 = 6.02\times${b} + 1.76 = ${fmt(ans, 4)}$ dB.`, "Each extra bit halves the step and buys about 6 dB."],
          misconceptions: [
            { value: 3.01 * b + 1.76, errorType: "algebraic" as const, message: "SQNR in dB is 20 log₁₀ of the RMS amplitude ratio (10 log₁₀ of the power ratio): about 6 dB per bit." },
            { value: 6.02 * b, errorType: "assumption" as const, message: "For a full-scale sine add 1.76 dB: SQNR = 6.02b + 1.76 dB." },
          ],
        };
      }
      const V = rng.pick([1, 5, 10]);
      const s = rng.pick([0.5, 1, 2, 5]);
      const ratio = (2 * V * 1000) / s;
      const ans = Math.ceil(Math.log2(ratio) - 1e-9);
      return {
        prompt: md`A converter spanning $\pm${V}$ V must resolve steps of ${s} mV or smaller. What is the minimum number of bits?`,
        answerLabel: "bits =",
        answer: { type: "numeric", value: ans, absTol: 0 },
        hints: [md`You need at least $2V/\Delta$ levels: here $${2 * V}\text{ V}/${s}\text{ mV} = ${fmt(ratio, 4)}$.`, md`Find the smallest $b$ with $2^b \ge$ that number.`],
        solution: [md`$\log_2 ${fmt(ratio, 4)} = ${fmt(Math.log2(ratio), 4)}$, so $b = ${ans}$ bits (step $${fmt((2 * V * 1000) / 2 ** ans, 3)}$ mV).`],
        misconceptions: [
          { value: Math.floor(Math.log2(ratio) + 1e-9), errorType: "rounding" as const, message: "Round up: with one bit fewer the step is coarser than required." },
          { value: Math.ceil(Math.log2(ratio / 2) - 1e-9), errorType: "algebraic" as const, message: "The full range from −V to +V is 2V wide." },
        ],
      };
    },
  },
  {
    id: "sig-alias-min-rate",
    conceptId: "sampling-aliasing",
    kind: "standard",
    difficulty: 4,
    context: "sampling rate for a real anti-alias filter",
    generate(rng) {
      const n = rng.pick([4, 6, 8]);
      const A = rng.pick([40, 60]);
      const fc = rng.pick([100, 500, 1000, 5000]);
      const ratio = (10 ** (A / 10) - 1) ** (1 / (2 * n));
      const ans = fc * (1 + ratio);
      return {
        prompt: md`A ${n}-pole Butterworth anti-alias filter with cutoff $f_c = ${fc}$ Hz has gain $|H| = 1/\sqrt{1 + (f/f_c)^{${2 * n}}}$. Only the band from 0 to $f_c$ will be analysed. What is the lowest sampling rate for which everything that can fold into that band is attenuated by at least ${A} dB?`,
        answerLabel: "f_s =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.01 },
        hints: [md`A frequency $f$ a little above $f_s/2$ lands at $f_s - f$. The lowest frequency that can land inside $0$ to $f_c$ is therefore $f_s - f_c$.`, md`Require $|H(f_s - f_c)| \le 10^{-${A}/20}$, i.e. $\left(\dfrac{f_s - f_c}{f_c}\right)^{${2 * n}} \ge 10^{${A / 10}} - 1$.`],
        solution: [
          md`$\dfrac{f_s - f_c}{f_c} \ge (10^{${A / 10}} - 1)^{1/${2 * n}} = ${fmt(ratio, 4)}$.`,
          md`$f_s \ge ${fc}\times(1 + ${fmt(ratio, 4)}) = ${fmt(ans, 4)}$ Hz, about ${fmt(ans / fc, 3)} times the cutoff.`,
          "Steeper filters (more poles) allow sampling closer to 2f_c; a gentle filter forces a much higher rate.",
        ],
        misconceptions: [
          { value: 2 * fc, errorType: "assumption" as const, message: "2f_c assumes a perfect brick-wall filter. A real filter rolls off gradually, so frequencies just above f_s/2 still get through." },
          { value: 2 * fc * ratio, errorType: "assumption" as const, message: "Requiring the attenuation at f_s/2 protects the whole band up to f_s/2. If only 0 to f_c is analysed, the first frequency that can fold into it is f_s − f_c." },
          { value: fc * ratio, errorType: "conceptual" as const, message: "That is where the filter reaches the attenuation. The sampling rate must put f_s − f_c there, so add f_c." },
        ],
      };
    },
  },
  {
    id: "sig-alias-concept",
    conceptId: "sampling-aliasing",
    kind: "conceptual",
    difficulty: 2,
    context: "aliasing and anti-alias filters",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why must the anti-alias filter be an analogue filter placed before the converter?",
          options: ["After sampling, an alias is indistinguishable from a genuine signal at the same frequency, so no digital processing can separate them", "Digital filters cannot be low-pass", "Analogue filters have no phase lag", "The converter would be damaged by high frequencies"],
          fb: ["Right. Once the samples are taken, the information needed to tell them apart is gone.", "Digital low-pass filters are common; they just act too late here.", "Analogue filters do add phase lag.", "High frequencies don't damage a converter; they fold."],
        },
        {
          prompt: "A sharp peak in a measured spectrum moves when you change the sampling rate. What does that tell you?",
          options: ["It is an alias of content above f_s/2", "It is a genuine frequency of the flow", "The filter is too steep", "The converter has too few bits"],
          fb: ["Right. A genuine frequency stays put; an alias at |f − kf_s| moves with f_s. Changing f_s is a standard test.", "A genuine tone appears at the same frequency whatever f_s is (as long as f_s > 2f).", "Filter steepness doesn't move peaks.", "Quantisation adds a noise floor; it doesn't move peaks."],
        },
        {
          prompt: "You sample a 50 Hz sine at exactly 100 samples per second. What can happen?",
          options: ["The samples can all land on zero crossings and the sine vanishes: the theorem needs f_s strictly greater than 2f", "It is captured perfectly, since f_s = 2f", "It appears at 100 Hz", "It appears at 25 Hz"],
          fb: ["Right. At exactly two samples per cycle the result depends on the phase: anything from the full amplitude to nothing.", "At exactly 2f the phase decides what you see; the theorem needs f_s > 2B.", "Nothing can appear above f_s/2 = 50 Hz.", "50 Hz sits exactly at f_s/2; it doesn't fold to 25 Hz."],
        },
        {
          prompt: "A film shows a helicopter's rotor almost standing still. The most likely reason is:",
          options: ["The blade-passing rate is close to a whole multiple of the frame rate", "The rotor really is turning slowly", "The camera's shutter is too slow", "The rotor blades are flexible"],
          fb: ["Right. Each frame catches the blades in nearly the same place, so their apparent rate folds to almost zero.", "The rotor is turning at full speed; the sampling hides it.", "A slow shutter blurs the blades; it doesn't freeze them.", "Flexibility doesn't change where the blades are seen each frame."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Samples only record the signal at instants n/f_s; frequencies that differ by a multiple of f_s pass through the same points."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sig-alias-spatial",
    conceptId: "sampling-aliasing",
    kind: "transfer",
    difficulty: 4,
    context: "spatial aliasing by a microphone array",
    alsoExercises: ["wave-equation"],
    generate(rng) {
      const d = rng.pick([0.05, 0.1, 0.2]);
      const f = Math.round(343 / (d * rng.pick([1.1, 1.25, 1.4, 1.6, 1.8])));
      const lam = 343 / f;
      const nu = 1 / lam;
      const nua = Math.abs(nu - 1 / d);
      const ans = 1 / nua;
      return {
        prompt: md`Microphones are mounted every ${d} m along a duct to track an acoustic wave travelling downstream. The wave has frequency ${f} Hz and the speed of sound is 343 m/s. Treating the array as a sampler in space, what wavelength does it appear to measure?`,
        answerLabel: "λ_apparent =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.01 },
        hints: [md`$\lambda = c/f$. The array takes $1/d$ samples per metre, so it can only represent wavelengths longer than $2d = ${2 * d}$ m.`, md`Fold the spatial frequency $1/\lambda$ (cycles per metre) exactly like a temporal frequency: $\nu_a = |1/\lambda - k/d|$, and $\lambda_a = 1/\nu_a$.`],
        solution: [
          md`$\lambda = 343/${f} = ${fmt(lam, 4)}$ m, shorter than $2d = ${2 * d}$ m, so the array aliases it.`,
          md`$1/\lambda = ${fmt(nu, 4)}$ m⁻¹ and $1/d = ${fmt(1 / d, 4)}$ m⁻¹. The nearest multiple is $k = 1$, so $\nu_a = ${fmt(nua, 4)}$ m⁻¹ and $\lambda_a = ${fmt(ans, 4)}$ m.`,
          md`Because $1/\lambda - 1/d$ is negative, the aliased pattern also appears to travel *upstream*. Spatial aliasing can reverse a wave's apparent direction, just as a wagon wheel seems to turn backwards.`,
        ],
        misconceptions: [
          { value: lam, errorType: "conceptual" as const, message: "With one microphone every d, the array can't see wavelengths shorter than 2d at their true value." },
          { value: 1 / (nu + 1 / d), errorType: "sign" as const, message: "Fold by subtracting the array's spatial sampling rate 1/d, not adding it." },
          { value: 2 * d, errorType: "conceptual" as const, message: "Wavelengths shorter than 2d don't stop at 2d: they fold to a longer apparent wavelength." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "sampling-aliasing",
  minutes: 45,
  objective: "Choose a sampling rate for a measurement, predict the frequency at which an undersampled signal will appear, and explain why the anti-alias filter must come before the converter.",
  stages: [
    {
      kind: "motivation",
      title: "A peak that isn't there",
      body: md`Every digital measurement (a pressure transducer on a data logger, a hot-wire in a wind tunnel, a microphone, an accelerometer, a camera) records a continuous signal only at discrete instants. Sample too slowly and fast motion masquerades as slow motion: wheels in films turn backwards, a helicopter rotor seems to stand still, and a data logger reports a clean spectral peak at a frequency where nothing is happening. Worse, once the samples are taken there is no way to tell the impostor from the real thing. This lesson shows exactly where a frequency ends up after sampling, how fast you must sample, and what the hardware must do before the converter.`,
    },
    {
      kind: "intuition",
      title: "A stroboscope that can't count turns",
      body: md`Think of a sinusoid as a rotating arrow (a [[complex-exponential|phasor]]) turning $f$ times per second. Sampling at $f_s$ is like lighting it with a strobe $f_s$ times per second: between flashes the arrow turns through $360°\times f/f_s$. The samples only show where the arrow ends up, not how many whole turns it made in between.

So a tone at 49 Hz sampled 50 times per second turns $0.98$ of a revolution per flash, which looks exactly like turning back $0.02$ of a revolution: a slow tone at 1 Hz, running backwards. Any two frequencies that differ by a whole multiple of $f_s$ produce identical samples. The highest frequency that can't be confused with a slower one is half the sampling rate.`,
      question: {
        type: "choice",
        prompt: "A wheel with one painted spoke turns at 23 revolutions per second and is filmed at 24 frames per second. On film it appears to:",
        options: ["Turn slowly backwards, once per second", "Turn forwards at 23 revolutions per second", "Stand still", "Turn slowly forwards, once per second"],
        explanation: "Each frame it advances 23/24 of a turn, which looks exactly like going back 1/24 of a turn. At 24 frames per second that is −1 rev/s.",
      },
    },
    {
      kind: "formal",
      title: "Nyquist, folding and the sampling theorem",
      body: md`**Sampling.** Measuring $x(t)$ every $\Delta t$ gives samples $x_n = x(n\Delta t)$ at the sampling rate $f_s = 1/\Delta t$.

**Aliasing.** Because $f_s\Delta t = 1$, for any whole number $k$
$$\cos\big(2\pi(f + kf_s)\,n\Delta t\big) = \cos(2\pi f\,n\Delta t + 2\pi kn) = \cos(2\pi f\,n\Delta t).$$
Frequencies that differ by a multiple of $f_s$ give identical samples, and since $\cos(-\theta) = \cos\theta$, so do $f$ and $-f$. The distinguishable range is $0 \le f \le f_s/2$; the top of it, $f_N = f_s/2$, is the **Nyquist frequency**. A tone at $f$ appears at
$$f_a = |f - kf_s|,\qquad k = \operatorname{round}(f/f_s).$$
Plotted against $f$, the apparent frequency is a zig-zag that folds back at every multiple of $f_s/2$.

**Sampling theorem (Nyquist–Shannon).** If $x(t)$ has no content at or above $B$ and $f_s > 2B$, the samples determine $x(t)$ completely:
$$x(t) = \sum_n x_n\,\operatorname{sinc}\!\left(\frac{t - n\Delta t}{\Delta t}\right),\qquad \operatorname{sinc}u = \frac{\sin \pi u}{\pi u}.$$
At exactly $f_s = 2f$ a sine can be caught at its zero crossings every time, which is why the inequality is strict.

**Anti-alias filtering.** An alias cannot be told apart from a genuine tone once sampled, so content above $f_s/2$ must be removed *before* the converter, by an analogue low-pass filter. Real filters roll off gradually, so $f_s$ is usually chosen 2.5 to 10 times the highest frequency of interest. (Oversampling converters run far faster internally and filter digitally before reducing the rate, which relaxes, but doesn't remove, the analogue filter.)

**Quantisation.** A $b$-bit converter spanning a range $V_{FS}$ has step $\Delta = V_{FS}/2^b$. Rounding adds an error with RMS value $\Delta/\sqrt{12}$; for a full-scale sine the signal-to-quantisation-noise ratio is about $6.02b + 1.76$ dB, roughly 6 dB per bit.`,
    },
    {
      kind: "visualize",
      title: "The aliasing scope",
      simId: "aliasing-scope",
      params: { f: 46, fs: 50, aa: 0, bits: 0 },
      intro: md`A 46 Hz tone sampled 50 times per second. The grey curve is the tone, the dots are the samples, and the amber curve is the slowest sinusoid through those samples, which is what any analysis of the data will report. Below, the folding diagram maps every true frequency to the frequency it appears at.`,
      prediction: {
        type: "choice",
        prompt: "The tone is at 46 Hz and f_s = 50 Hz. What frequency will the samples describe?",
        options: ["4 Hz", "46 Hz", "25 Hz", "96 Hz"],
        explanation: "46 Hz is 4 Hz short of f_s, so each sample catches the wave a little earlier in its cycle: f_a = |46 − 50| = 4 Hz.",
      },
      explore: md`Sweep $f$ from 0 to 100 Hz and watch the dot run up and down the zig-zag: the apparent frequency rises to $f_s/2$, falls back to zero at $f_s$, and repeats. Find every frequency that aliases to 10 Hz (there are four below 100 Hz). Then switch on the anti-alias filter: tones above $0.4f_s$ shrink before they are sampled, so whatever still aliases is weak. Finally choose a 3-bit converter and a slow tone, and look at the staircase of quantised samples.`,
    },
    {
      kind: "worked",
      title: "Worked example: vortex shedding logged too slowly",
      problem: md`A 20 mm cylinder sits in a 13 m/s stream. With a Strouhal number of about 0.2 it should shed vortices at $f = 0.2\times13/0.02 = 130$ Hz. A pressure tap behind it is logged at 200 samples per second, and the spectrum shows a sharp peak at 70 Hz. Explain the peak and choose a better setup.`,
      steps: [
        { label: "Nyquist check", body: md`$f_s/2 = 100$ Hz, below 130 Hz, so the shedding tone cannot appear at its true frequency.` },
        { label: "Fold", body: md`$k = \operatorname{round}(130/200) = 1$, so $f_a = |130 - 200| = 70$ Hz: exactly the mysterious peak.` },
        { label: "Confirm", body: md`Log again at 250 samples per second. A genuine 70 Hz tone would stay at 70 Hz; the alias moves to $|130 - 250| = 120$ Hz. Changing $f_s$ is the standard test for aliasing.` },
        { label: "Fix", body: md`To keep the shedding frequency and its first harmonic (260 Hz), low-pass the analogue signal at about 300 Hz *before* the converter and sample at 1 kHz or more, so that what the filter lets through stays well below $f_s/2$.` },
      ],
      takeaway: "Once sampled, an alias is indistinguishable from a real signal. Prevent it before the converter, and test for it by changing f_s.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sig-alias-fold" },
    { kind: "independent", title: "On your own", templateIds: ["sig-alias-nyquist", "sig-alias-wheel", "sig-alias-quant", "sig-alias-min-rate", "sig-alias-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain aliasing: why it happens, how to predict where a frequency appears after sampling, and how a measurement system prevents it.",
      keyIdeas: ["Samples can't distinguish f from f ± k·f_s", "Nyquist frequency f_s/2 is the highest representable", "f_a = |f − k·f_s| with k = round(f/f_s)", "Sampling theorem: f_s > 2B recovers a band-limited signal", "Analogue anti-alias filter before the converter; f_s several times the band", "Quantisation step V_FS/2^b, about 6 dB per bit"],
      modelAnswer: md`Sampling records a signal only at instants $n/f_s$, and sinusoids whose frequencies differ by a whole multiple of $f_s$ pass through exactly the same points. So only frequencies up to the Nyquist frequency $f_s/2$ are represented faithfully; a tone at $f$ appears at $|f - kf_s|$, where $k$ is the nearest whole number to $f/f_s$, and the apparent frequency folds back and forth as $f$ rises. The sampling theorem says that a signal with no content at or above $B$ is captured completely if $f_s > 2B$. Since an alias can't be separated from a real signal after sampling, a measurement system removes content above $f_s/2$ with an analogue anti-alias filter before the converter, and samples several times faster than the highest frequency of interest because real filters roll off gradually. The converter also rounds each sample to one of $2^b$ levels, adding quantisation noise about 6 dB lower for each extra bit.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Every bin of a [[dft-fft|discrete Fourier transform]] assumes the samples are free of aliases; the frequency axis stops at $f_s/2$ for exactly this reason.
- In [[power-spectra|measured spectra]], a peak that moves when $f_s$ changes is an alias, not physics.
- Space is sampled too: a [[finite-differences|finite-difference grid]] with spacing $\Delta x$ can't represent waves shorter than $2\Delta x$, which is why under-resolved [[cfd-workflow|CFD]] meshes produce spurious wiggles.
- Reducing the sampling rate of stored data needs a [[digital-filters|digital low-pass filter]] first, the digital twin of the anti-alias filter.
- Resolving the smallest eddies of [[turbulence-intro|turbulence]] with a hot-wire sets the sampling rate needed for the whole experiment.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sig-alias-fold", "sig-alias-quant", "sig-alias-spatial"], count: 3, pass: 2 / 3 },
  ],
};
