import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Exact gain of an M-point moving average at frequency f (signed: negative in odd sidelobes). */
const maGain = (f: number, M: number, fs: number) => Math.sin((Math.PI * f * M) / fs) / (M * Math.sin((Math.PI * f) / fs));
const deg = (rad: number) => (rad * 180) / Math.PI;

export const templates: ProblemTemplate[] = [
  {
    id: "sig-filt-ma-null",
    conceptId: "digital-filters",
    kind: "standard",
    difficulty: 2,
    context: "the nulls of a moving average",
    generate(rng) {
      if (rng.pick([true, false])) {
        const fs = rng.pick([100, 200, 500, 1000]);
        const M = rng.pick([4, 5, 8, 10, 20, 25]);
        const ans = fs / M;
        return {
          prompt: md`A signal sampled at ${fs} Hz is smoothed by a moving average over ${M} points, $y_n = \frac{1}{${M}}\sum_{j=0}^{${M - 1}} x_{n-j}$. What is the lowest frequency it removes completely?`,
          answerLabel: "f =",
          answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.005 },
          hints: [md`The average of exactly one cycle of a sine is zero.`, md`The window lasts $M/f_s$ seconds.`],
          solution: [md`The window spans $M/f_s = ${M}/${fs} = ${fmt(M / fs, 3)}$ s. A sine that completes exactly one cycle in that time averages to zero in every window, so the first null is at $f = f_s/M = ${fmt(ans, 3)}$ Hz.`, md`Its multiples, $${fmt(2 * ans, 3)}$ Hz, $${fmt(3 * ans, 3)}$ Hz and so on, are removed too.`],
          misconceptions: [
            { value: fs / (2 * M), errorType: "conceptual" as const, message: "Half a cycle doesn't average to zero: the window must hold one whole cycle, so f = f_s/M." },
            { value: M / fs, errorType: "unit" as const, message: "M/f_s is the window's duration in seconds. The null frequency is its inverse, f_s/M." },
          ],
        };
      }
      const { hum, fs } = rng.pick([{ hum: 50, fs: 500 }, { hum: 50, fs: 1000 }, { hum: 50, fs: 2000 }, { hum: 60, fs: 600 }, { hum: 60, fs: 1200 }, { hum: 60, fs: 3000 }]);
      const ans = fs / hum;
      return {
        prompt: md`A strain-gauge signal sampled at ${fs} Hz picks up ${hum} Hz mains hum. Over how many points should a moving average run to remove the hum exactly? Give the smallest number that works.`,
        answerLabel: "M =",
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`A moving average removes $f$ exactly when its window holds one whole cycle of $f$.`],
        solution: [md`One hum cycle lasts $1/${hum}$ s $= ${fs}/${hum} = ${ans}$ samples, so $M = ${ans}$ puts the hum on the first null, $f_s/M = ${hum}$ Hz.`, md`The harmonics at $${2 * hum}$, $${3 * hum}$ Hz, … sit on the other nulls and vanish too. The price is a delay of $(M-1)/2 = ${fmt((ans - 1) / 2, 3)}$ samples, and genuine signal content approaching ${hum} Hz is attenuated too.`],
        misconceptions: [{ value: fs / (2 * hum), errorType: "conceptual" as const, message: "Half a cycle doesn't average to zero: the window must hold a whole cycle, M = f_s/f." }],
      };
    },
  },
  {
    id: "sig-filt-ma-gain",
    conceptId: "digital-filters",
    kind: "standard",
    difficulty: 2,
    context: "gain and delay of a moving average",
    generate(rng) {
      if (rng.pick([true, false])) {
        const fs = rng.pick([100, 200, 500, 1000]);
        const M = rng.pick([4, 5, 10, 20]);
        const q = rng.pick([0.2, 0.3, 0.4, 0.5, 0.6]);
        const f = Math.round(((q * fs) / M) * 100) / 100;
        const ans = maGain(f, M, fs);
        const x = (Math.PI * f * M) / fs;
        return {
          prompt: md`A moving average over $M = ${M}$ points runs at $f_s = ${fs}$ Hz. Its gain is
$$|H(f)| = \left|\frac{\sin(\pi f M/f_s)}{M\sin(\pi f/f_s)}\right|.$$
What fraction of a ${f} Hz sine's amplitude does it pass?`,
          answerLabel: "|H| =",
          answer: { type: "numeric", value: ans, relTol: 0.01 },
          hints: [md`Work in radians: $\pi f M/f_s = ${fmt(x, 4)}$ and $\pi f/f_s = ${fmt(x / M, 4)}$.`],
          solution: [md`$|H| = \dfrac{\sin(${fmt(x, 4)})}{${M}\sin(${fmt(x / M, 4)})} = \dfrac{${fmt(Math.sin(x), 4)}}{${fmt(M * Math.sin(x / M), 4)}} = ${fmt(ans, 4)}$, or $${fmt(20 * Math.log10(ans), 3)}$ dB.`, md`The first null is at $f_s/M = ${fmt(fs / M, 3)}$ Hz, so a sine at ${fmt(q * 100, 2)} % of that frequency is already noticeably reduced.`],
          misconceptions: [
            { value: M * ans, errorType: "algebraic" as const, message: "Divide by M: the moving average has a gain of exactly 1 at zero frequency." },
            { value: Math.sin(x) / x, errorType: "assumption" as const, message: "sin(πfM/f_s)/(πfM/f_s) is the large-M approximation. Use the exact discrete formula, with M sin(πf/f_s) below." },
          ],
        };
      }
      const M = rng.pick([5, 11, 21, 25, 50, 101]);
      const fs = rng.pick([100, 250, 500, 1000]);
      const ans = ((M - 1) / (2 * fs)) * 1000;
      return {
        prompt: md`A real-time moving average over the last ${M} samples smooths a signal sampled at ${fs} Hz. By how many milliseconds does its output lag the signal?`,
        answerLabel: "delay =",
        answer: { type: "numeric", value: ans, unit: "ms", relTol: 0.005 },
        hints: [md`The average of samples $n, n-1, \dots, n-M+1$ describes the signal at the middle of that window.`],
        solution: [md`The window's centre is $(M-1)/2 = ${fmt((M - 1) / 2, 3)}$ samples back, so the delay is $${fmt((M - 1) / 2, 3)}/${fs}$ s $= ${fmt(ans, 4)}$ ms.`, "Its phase is linear in frequency, so every component is delayed by the same amount and waveforms keep their shape."],
        misconceptions: [
          { value: (M / (2 * fs)) * 1000, errorType: "arithmetic" as const, message: "Off by one: the centre of M samples is (M − 1)/2 samples back." },
          { value: (M / fs) * 1000, errorType: "conceptual" as const, message: "The average is centred half a window back, not a whole window." },
        ],
      };
    },
  },
  {
    id: "sig-filt-alpha",
    conceptId: "digital-filters",
    kind: "standard",
    difficulty: 2,
    context: "designing exponential smoothing",
    generate(rng) {
      if (rng.pick([true, false])) {
        const fs = rng.pick([100, 200, 500, 1000]);
        const fc = rng.pick([1, 2, 5, 10, 20].filter((v) => v <= fs / 10));
        const x = (2 * Math.PI * fc) / fs;
        const ans = 1 - Math.exp(-x);
        return {
          prompt: md`Exponential smoothing, $y_n = y_{n-1} + \alpha\,(x_n - y_{n-1})$, is to act as a first-order low-pass with cutoff ${fc} Hz on data sampled at ${fs} Hz. What smoothing factor $\alpha$ gives the same time constant as the analog filter?`,
          answerLabel: "α =",
          answer: { type: "numeric", value: ans, relTol: 0.01 },
          hints: [md`The time constant is $\tau = 1/(2\pi f_c)$ and the sample interval $\Delta t = 1/f_s$.`, md`Between samples the analog filter closes the fraction $1 - e^{-\Delta t/\tau}$ of the gap to its input.`],
          solution: [md`$\Delta t/\tau = 2\pi f_c/f_s = ${fmt(x, 4)}$, so $\alpha = 1 - e^{-${fmt(x, 4)}} = ${fmt(ans, 4)}$.`, md`For comparison, the small-$\alpha$ approximation $\alpha \approx 2\pi f_c/f_s$ gives $${fmt(x, 4)}$.`],
          misconceptions: [
            { value: x, errorType: "assumption" as const, message: "α ≈ 2πf_c/f_s holds only when that number is much smaller than 1. The exact value is α = 1 − e^{−2πf_c/f_s}." },
            { value: Math.exp(-x), errorType: "conceptual" as const, message: "That's 1 − α, the weight kept on the previous output. α is the weight on the new sample." },
            { value: 1 - Math.exp(-fc / fs), errorType: "algebraic" as const, message: "The time constant is τ = 1/(2πf_c): the exponent is 2πf_c/f_s." },
          ],
        };
      }
      const alpha = rng.pick([0.02, 0.05, 0.1, 0.2]);
      const fs = rng.pick([100, 500, 1000]);
      const w = -fs * Math.log(1 - alpha);
      const ans = w / (2 * Math.PI);
      return {
        prompt: md`A data logger running at ${fs} Hz smooths its readings with $y_n = y_{n-1} + ${alpha}\,(x_n - y_{n-1})$. What cutoff frequency does this first-order low-pass have?`,
        answerLabel: "f_c =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.01 },
        hints: [md`Match the per-sample decay: $1 - \alpha = e^{-\Delta t/\tau}$.`, md`Then $f_c = 1/(2\pi\tau)$.`],
        solution: [md`$\tau = \dfrac{\Delta t}{-\ln(1-\alpha)} = \dfrac{1/${fs}}{${fmt(-Math.log(1 - alpha), 4)}} = ${fmt(1 / w, 4)}$ s.`, md`$f_c = \dfrac{1}{2\pi\tau} = ${fmt(ans, 4)}$ Hz. The approximation $\alpha f_s/2\pi = ${fmt((alpha * fs) / (2 * Math.PI), 4)}$ Hz is close only for small $\alpha$.`],
        misconceptions: [
          { value: w, errorType: "unit" as const, message: "That's 1/τ, the angular cutoff in rad/s. Divide by 2π for hertz." },
          { value: (alpha * fs) / (2 * Math.PI), errorType: "assumption" as const, message: "α ≈ 2πf_c/f_s only for α ≪ 1. Use 1 − α = e^{−2πf_c/f_s}." },
          { value: alpha * fs, errorType: "algebraic" as const, message: "Remember the 2π: f_c = 1/(2πτ)." },
        ],
      };
    },
  },
  {
    id: "sig-filt-lag",
    conceptId: "digital-filters",
    kind: "standard",
    difficulty: 2,
    context: "phase and time lag of a first-order low-pass",
    generate(rng) {
      const fc = rng.pick([2, 5, 10, 20]);
      const q = rng.pick([0.25, 0.5, 1.5, 2, 3]);
      const f = fc * q;
      const phi = Math.atan(q);
      if (rng.pick([true, false])) {
        return {
          prompt: md`A first-order low-pass filter with cutoff ${fc} Hz, $H(f) = 1/(1 + i f/f_c)$, is applied to a ${fmt(f, 3)} Hz sine. By how many degrees does the output lag the input?`,
          answerLabel: "lag =",
          answer: { type: "numeric", value: deg(phi), unit: "deg", relTol: 0.01 },
          hints: [md`The phase of $1/(1 + ia)$ is $-\arctan a$.`],
          solution: [md`$\varphi = -\arctan(f/f_c) = -\arctan(${fmt(q, 3)}) = ${fmt(-deg(phi), 4)}°$, so the output lags by $${fmt(deg(phi), 4)}°$.`, md`The gain there is $1/\sqrt{1 + ${fmt(q * q, 4)}} = ${fmt(1 / Math.sqrt(1 + q * q), 3)}$. At $f = f_c$ the lag would be exactly 45°.`],
          misconceptions: [
            { value: deg(Math.atan(1 / q)), errorType: "algebraic" as const, message: "The phase is −arctan(f/f_c), with the signal frequency on top." },
            { value: 45, errorType: "conceptual" as const, message: "The lag is 45° only at the cutoff. Elsewhere it is arctan(f/f_c)." },
          ],
        };
      }
      const ans = (phi / (2 * Math.PI * f)) * 1000;
      return {
        prompt: md`A first-order low-pass filter with cutoff ${fc} Hz, $H(f) = 1/(1 + i f/f_c)$, is applied to a ${fmt(f, 3)} Hz sine. By how many milliseconds is the output delayed?`,
        answerLabel: "time lag =",
        answer: { type: "numeric", value: ans, unit: "ms", relTol: 0.01 },
        hints: [md`First find the phase lag, $\arctan(f/f_c)$, in radians.`, md`A phase lag $\varphi$ at frequency $f$ is a time lag $\varphi/(2\pi f)$.`],
        solution: [md`$\varphi = \arctan(${fmt(q, 3)}) = ${fmt(phi, 4)}$ rad, so $t = \varphi/(2\pi f) = ${fmt(phi, 4)}/(2\pi\times${fmt(f, 3)}) = ${fmt(ans, 4)}$ ms.`, md`The time constant is $\tau = 1/(2\pi f_c) = ${fmt(1000 / (2 * Math.PI * fc), 4)}$ ms: slow components lag by about $\tau$, faster ones by less.`],
        misconceptions: [
          { value: 1000 / (2 * Math.PI * fc), errorType: "assumption" as const, message: "The lag equals τ = 1/(2πf_c) only for f ≪ f_c. At this frequency it is arctan(f/f_c)/(2πf)." },
          { value: (deg(phi) / (2 * Math.PI * f)) * 1000, errorType: "unit" as const, message: "Convert the phase to radians before dividing by 2πf." },
        ],
      };
    },
  },
  {
    id: "sig-filt-highpass",
    conceptId: "digital-filters",
    kind: "standard",
    difficulty: 3,
    context: "removing drift with a high-pass filter",
    generate(rng) {
      const fc = rng.pick([0.1, 0.2, 0.5, 1]);
      if (rng.pick([true, false])) {
        const q = rng.pick([0.05, 0.1, 0.2, 0.25]);
        const f = fc * q;
        const ans = q / Math.sqrt(1 + q * q);
        return {
          prompt: md`To remove slow drift, a sensor signal is high-pass filtered by subtracting its first-order low-pass (cutoff ${fc} Hz), which gives $H(f) = \dfrac{i f/f_c}{1 + i f/f_c}$. What fraction of a drift component at ${fmt(f, 3)} Hz survives?`,
          answerLabel: "|H| =",
          answer: { type: "numeric", value: ans, relTol: 0.01 },
          hints: [md`$|ia/(1 + ia)| = a/\sqrt{1 + a^2}$ with $a = f/f_c$.`],
          solution: [md`$a = ${fmt(f, 3)}/${fc} = ${q}$, so $|H| = ${q}/\sqrt{1 + ${fmt(q * q, 4)}} = ${fmt(ans, 4)}$, i.e. $${fmt(20 * Math.log10(ans), 3)}$ dB.`, "Components well above the cutoff pass almost unchanged, and the mean (f = 0) is removed entirely."],
          misconceptions: [
            { value: 1 / Math.sqrt(1 + q * q), errorType: "conceptual" as const, message: "That's the low-pass part, which is subtracted. The high-pass gain is (f/f_c)/√(1 + (f/f_c)²)." },
            { value: q, errorType: "assumption" as const, message: "|H| ≈ f/f_c only far below the cutoff; keep the √(1 + (f/f_c)²)." },
          ],
        };
      }
      const q = rng.pick([2, 4, 5, 10]);
      const f = fc * q;
      const ans = deg(Math.atan(1 / q));
      return {
        prompt: md`A first-order high-pass filter with cutoff ${fc} Hz, $H(f) = \dfrac{i f/f_c}{1 + i f/f_c}$, removes drift from a vibration signal at ${fmt(f, 3)} Hz. By how many degrees does it shift the vibration's phase? Give a lead as positive.`,
        answerLabel: "phase =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [md`The phase of $ia$ is $+90°$; the phase of $1/(1 + ia)$ is $-\arctan a$.`],
        solution: [md`$\varphi = 90° - \arctan(${q}) = \arctan(1/${q}) = ${fmt(ans, 4)}°$, a lead.`, md`The gain there is $${q}/\sqrt{1 + ${q * q}} = ${fmt(q / Math.sqrt(1 + q * q), 4)}$, so the vibration passes almost unchanged, but its timing shifts slightly. Filtering forwards and backwards would cancel the shift.`],
        misconceptions: [
          { value: -ans, errorType: "sign" as const, message: "A high-pass filter leads: its phase is positive, 90° − arctan(f/f_c)." },
          { value: deg(Math.atan(q)), errorType: "algebraic" as const, message: "The lead is 90° − arctan(f/f_c) = arctan(f_c/f)." },
        ],
      };
    },
  },
  {
    id: "sig-filt-db",
    conceptId: "digital-filters",
    kind: "standard",
    difficulty: 3,
    context: "cutoff and order from attenuation in decibels",
    generate(rng) {
      if (rng.pick([true, false])) {
        const fh = rng.pick([50, 60, 100]);
        const A = rng.pick([6, 10, 20, 30]);
        const ans = fh / Math.sqrt(10 ** (A / 10) - 1);
        return {
          prompt: md`A first-order low-pass filter, $|H| = 1/\sqrt{1 + (f/f_c)^2}$, must attenuate ${fh} Hz interference by at least ${A} dB. What is the highest cutoff frequency it can have?`,
          answerLabel: "f_c =",
          answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.01 },
          hints: [md`Attenuation in dB is $-20\log_{10}|H|$, so $|H|^2 = 10^{-A/10}$.`, md`Solve $1 + (f/f_c)^2 = 10^{A/10}$ for $f_c$.`],
          solution: [md`$1 + (${fh}/f_c)^2 = 10^{${A}/10} = ${fmt(10 ** (A / 10), 4)}$, so $f_c = ${fh}/\sqrt{${fmt(10 ** (A / 10) - 1, 4)}} = ${fmt(ans, 4)}$ Hz.`, "A single pole only falls 20 dB per decade, so heavy attenuation close to the band you want needs a higher-order filter."],
          misconceptions: [
            { value: fh / 10 ** (A / 20), errorType: "assumption" as const, message: "|H| ≈ f_c/f holds only far above the cutoff; solve 1 + (f/f_c)² = 10^{A/10} exactly." },
            { value: fh / Math.sqrt(10 ** (A / 20) - 1), errorType: "algebraic" as const, message: "A = −20 log₁₀|H| makes |H|² = 10^{−A/10}: use A/10 for the squared ratio." },
          ],
        };
      }
      const n = rng.pick([2, 4, 6, 8]);
      const k = rng.pick([2, 3, 5, 10]);
      const ans = 10 * Math.log10(1 + k ** (2 * n));
      return {
        prompt: md`An order-${n} Butterworth low-pass filter has $|H| = 1/\sqrt{1 + (f/f_c)^{2n}}$. By how many decibels does it attenuate a component at ${k} times its cutoff frequency?`,
        answerLabel: "attenuation (dB) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Attenuation $= -20\log_{10}|H| = 10\log_{10}\left(1 + (f/f_c)^{2n}\right)$.`],
        solution: [md`$10\log_{10}(1 + ${k}^{${2 * n}}) = ${fmt(ans, 4)}$ dB.`, md`Far above the cutoff this is about $20n\log_{10}(f/f_c)$: ${20 * n} dB per decade for order ${n}.`],
        misconceptions: [
          { value: 20 * Math.log10(k), errorType: "conceptual" as const, message: "That's a first-order filter. Each order adds another 20 dB per decade." },
          { value: 10 * n * Math.log10(k), errorType: "algebraic" as const, message: "Attenuation is −20 log₁₀|H|, and far above cutoff |H| ≈ (f_c/f)^n, giving 20n log₁₀(f/f_c)." },
        ],
      };
    },
  },
  {
    id: "sig-filt-concept",
    conceptId: "digital-filters",
    kind: "conceptual",
    difficulty: 2,
    context: "delay, phase and where to filter",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Any filter that smooths a signal in real time, using only present and past samples, must:",
          options: ["Delay it", "Leave its timing unchanged, if well designed", "Advance it slightly", "Change its frequency"],
          fb: ["Right. A smoothed value can only respond to a change after the change has happened.", "Only offline, zero-phase filtering avoids the delay.", "That would need future samples.", "A linear filter never changes a sinusoid's frequency, only its size and phase."],
        },
        {
          prompt: "You want to smooth recorded test data without shifting its peaks in time. The best approach is to:",
          options: ["Filter forwards, then backwards over the reversed record (zero phase)", "Use a longer moving average", "Use a higher-order low-pass", "Use exponential smoothing with a smaller α"],
          fb: ["Right. The two phase shifts cancel; the gain is applied twice.", "A longer window means a longer delay.", "Higher order means more phase lag.", "A smaller α smooths more and delays more."],
        },
        {
          prompt: "Subtracting a signal's first-order low-pass from the signal itself gives:",
          options: ["A high-pass filter that removes the mean and slow drift", "Zero", "A band-pass filter centred on f_c", "A low-pass with twice the cutoff"],
          fb: ["Right: H = 1 − 1/(1 + if/f_c) = (if/f_c)/(1 + if/f_c).", "Only if the low-pass passed everything unchanged.", "It passes everything well above f_c, not a band.", "It removes the low frequencies instead of keeping them."],
        },
        {
          prompt: "Why can't a digital filter applied after sampling remove aliasing?",
          options: ["Once sampled, an aliased component looks exactly like a genuine one at the alias frequency", "Digital filters can't attenuate high frequencies", "It can, if the filter order is high enough", "Aliasing changes only amplitudes, not frequencies"],
          fb: ["Right. Anti-aliasing filtering has to be analog, before the converter.", "They can, but only frequencies below f_s/2 exist after sampling.", "No order helps: the information is already lost.", "Aliasing moves energy to the wrong frequency."],
        },
        {
          prompt: "Raising the order of a low-pass filter while keeping its cutoff fixed:",
          options: ["Steepens the roll-off but adds phase lag", "Moves the cutoff up", "Removes the delay", "Makes the filter zero-phase"],
          fb: ["Right: 20 dB per decade per order, and more lag near the cutoff.", "The cutoff stays where it is designed to be.", "More poles mean more delay, not less.", "Only forward–backward filtering is zero-phase."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about which samples a real-time filter can use, and what a filter does to each sinusoid it passes."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sig-filt-sensor",
    conceptId: "digital-filters",
    kind: "transfer",
    difficulty: 3,
    context: "a slow sensor is a low-pass filter",
    alsoExercises: ["first-order-odes", "rc-circuits"],
    generate(rng) {
      const tau = rng.pick([0.2, 0.5, 0.8, 1.5]);
      const f = rng.pick([0.2, 0.5, 1]);
      const Ar = rng.pick([0.6, 1.2, 2.5]);
      const x = 2 * Math.PI * f * tau;
      const setup = md`A thermocouple with time constant $\tau = ${tau}$ s obeys $\tau\,\dot T_m + T_m = T_{\text{gas}}$. It measures a gas temperature that fluctuates sinusoidally at ${f} Hz, and its reading oscillates with an amplitude of ${Ar} K.`;
      if (rng.pick([true, false])) {
        const ans = Ar * Math.sqrt(1 + x * x);
        return {
          prompt: md`${setup} What is the true amplitude of the gas temperature fluctuation?`,
          answerLabel: "amplitude =",
          answer: { type: "numeric", value: ans, unit: "K", relTol: 0.01 },
          hints: [md`The sensor is a first-order low-pass: $|H| = 1/\sqrt{1 + (2\pi f\tau)^2}$.`, md`True amplitude = reading ÷ $|H|$.`],
          solution: [md`$2\pi f\tau = ${fmt(x, 4)}$, so $|H| = 1/\sqrt{1 + ${fmt(x * x, 4)}} = ${fmt(1 / Math.sqrt(1 + x * x), 4)}$.`, md`True amplitude $= ${Ar}/${fmt(1 / Math.sqrt(1 + x * x), 4)} = ${fmt(ans, 4)}$ K. The reading also lags by $\arctan(${fmt(x, 3)})/(2\pi f) = ${fmt(Math.atan(x) / (2 * Math.PI * f), 3)}$ s. Correcting a measurement this way is a deconvolution, and it amplifies noise at high frequencies.`],
          misconceptions: [
            { value: Ar, errorType: "conceptual" as const, message: "A first-order sensor attenuates fluctuations faster than about 1/(2πτ): correct by dividing by |H|." },
            { value: Ar * (1 + x), errorType: "algebraic" as const, message: "The magnitude of 1 + i2πfτ is √(1 + (2πfτ)²): the parts add in quadrature." },
            { value: Ar * x, errorType: "assumption" as const, message: "|H| ≈ 1/(2πfτ) only when 2πfτ ≫ 1. Use the exact √(1 + (2πfτ)²)." },
          ],
        };
      }
      const ans = Math.atan(x) / (2 * Math.PI * f);
      return {
        prompt: md`${setup} By how many seconds do the reading's peaks lag the gas temperature's?`,
        answerLabel: "time lag =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`The phase lag of $1/(1 + i2\pi f\tau)$ is $\arctan(2\pi f\tau)$.`, md`Convert the phase to time: divide by $2\pi f$.`],
        solution: [md`$\varphi = \arctan(${fmt(x, 4)}) = ${fmt(Math.atan(x), 4)}$ rad, so the lag is $\varphi/(2\pi f) = ${fmt(ans, 4)}$ s.`, md`That is a little less than $\tau = ${tau}$ s: the lag approaches $\tau$ only for slow fluctuations.`],
        misconceptions: [
          { value: tau, errorType: "assumption" as const, message: "The lag equals τ only for slow fluctuations (2πfτ ≪ 1); here use arctan(2πfτ)/(2πf)." },
          { value: deg(Math.atan(x)) / (2 * Math.PI * f), errorType: "unit" as const, message: "Convert the phase to radians before dividing by 2πf." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "digital-filters",
  minutes: 50,
  objective: "Design and analyse simple digital filters: predict the gain, phase and delay of a moving average and a first-order low-pass at any frequency, build a high-pass from a low-pass, and choose between real-time and zero-phase filtering.",
  stages: [
    {
      kind: "motivation",
      title: "Smoothing has a price",
      body: md`A drone's flight controller reads its accelerometer a thousand times a second, and the readings are buried in vibration from the propellers. So the controller smooths them, and every bit of smoothing delays the signal it reacts to; smooth too hard and the drone starts to wobble. The same trade-off appears whenever a measurement is cleaned up: a wind-tunnel balance, a strain gauge on a fatigue rig, a temperature probe in a combustor. Digital filters are the tools for it: a few lines of code that pass the frequencies you want and suppress the ones you don't. Their frequency response tells you exactly what they will do to every component of a signal, including how late it will arrive, before you run them.`,
    },
    {
      kind: "intuition",
      title: "Averages that forget",
      body: md`A **moving average** replaces each sample with the mean of the last $M$. Slow variations pass almost unchanged; a sine that completes exactly one cycle (or two, or three) within the window averages to zero and vanishes; wiggles in between are reduced. Because the result summarises the last $M$ samples, it describes the signal as it was about half a window ago.

**Exponential smoothing** keeps a running value and moves it a fraction $\alpha$ of the way toward each new sample. Old samples fade out gradually instead of dropping off the end of a window. It behaves like a thermometer or an RC circuit: it follows slow changes, can't keep up with fast ones, and lags by about its time constant.`,
      question: {
        type: "choice",
        prompt: "A real-time moving average over the last 50 samples smooths a signal sampled at 1 kHz. By how much does it delay a slowly varying trend?",
        options: ["24.5 ms", "50 ms", "1 ms", "Not at all"],
        explanation: "The average of the last 50 samples is centred (50 − 1)/2 = 24.5 samples back, which is 24.5 ms at 1 kHz.",
      },
    },
    {
      kind: "formal",
      title: "Frequency response of digital filters",
      body: md`**Frequency response.** A linear, time-invariant filter changes a sinusoid's amplitude and phase but never its frequency. Its frequency response $H(f) = |H|\,e^{i\varphi}$ gives the gain $|H|$ and phase $\varphi$ at each frequency, and a component at $f$ is delayed by $-\varphi/(2\pi f)$. In the time domain the filter convolves the input with its impulse response; by the [[fourier-transform|convolution theorem]] that is the same as multiplying spectra, $Y(f) = H(f)\,X(f)$, so the output PSD is $|H|^2$ times the input's.

**Moving average (FIR).** $y_n = \frac{1}{M}\sum_{j=0}^{M-1} x_{n-j}$ has
$$H(f) = \frac{\sin(\pi f M/f_s)}{M\sin(\pi f/f_s)}\,e^{-i\pi f (M-1)/f_s}.$$
The gain is 1 at $f = 0$ and zero at $f = f_s/M,\ 2f_s/M, \dots$. The phase is linear in $f$, so every component is delayed by the same $(M-1)/2$ samples and waveforms keep their shape. Filters like this, with a finite impulse response (FIR), are always stable.

**First-order low-pass (IIR).** Exponential smoothing, $y_n = y_{n-1} + \alpha\,(x_n - y_{n-1})$, is the sampled form of the [[first-order-odes|first-order system]] $\tau\,\dot y + y = x$, with
$$\alpha = 1 - e^{-\Delta t/\tau},\qquad \tau = \frac{1}{2\pi f_c},\qquad \Delta t = \frac{1}{f_s}.$$
Well below $f_s$ it behaves like the analog filter $H(f) = 1/(1 + i f/f_c)$:
$$|H| = \frac{1}{\sqrt{1 + (f/f_c)^2}},\qquad \varphi = -\arctan(f/f_c).$$
At the cutoff the gain is $1/\sqrt2$ ($-3$ dB) and the lag 45°; far above it the gain falls by 20 dB per decade, and slow components lag by about $\tau$. Its impulse response decays forever (an infinite impulse response, IIR), yet it costs one multiply per sample however heavy the smoothing.

**High-pass.** Subtracting the low-pass output from the signal gives $H = (if/f_c)/(1 + if/f_c)$: the mean and slow drift are removed and fast fluctuations pass, with a phase lead.

**Steeper filters.** An order-$n$ Butterworth low-pass has $|H| = 1/\sqrt{1 + (f/f_c)^{2n}}$: flat in the passband and falling by $20n$ dB per decade, at the cost of more phase lag.

**Causality and zero phase.** A real-time filter can only use past samples, so it must delay. Offline, filter forwards and then backwards over the reversed record: the phase shifts cancel exactly and the gain is applied twice (SciPy's filtfilt does this).

**Filter before sampling.** Once a signal is sampled, an alias is indistinguishable from a real component ([[sampling-aliasing]]), so anti-aliasing filters must be analog, ahead of the converter.`,
    },
    {
      kind: "visualize",
      title: "Filter-response explorer",
      simId: "digital-filter",
      params: { type: 0, M: 5, fc: 2, f0: 20, input: 0 },
      intro: md`A filter running at $f_s = 100$ Hz. The upper panel shows its gain against frequency up to the Nyquist frequency, with a marker at the input frequency $f_0$; the lower panel shows the input and output in time. The readouts give the gain, phase and time shift at $f_0$.`,
      prediction: {
        type: "choice",
        prompt: "The filter is a 5-point moving average at f_s = 100 Hz and the input a 20 Hz sine. Once the filter has started up, the output will be:",
        options: ["Zero", "The same sine, slightly smaller", "The sine delayed by 50 ms", "A 4 Hz sine"],
        explanation: "A 20 Hz sine has a period of exactly 5 samples, so every 5-point window averages one whole cycle to zero: f_s/M = 20 Hz is the first null.",
      },
      explore: md`Sweep $f_0$ up through 20 Hz: the gain falls to zero at the null and rises again into a sidelobe, where the output comes out inverted. Switch to sine plus noise and raise $M$: the output gets smoother and later. Now choose the first-order low-pass: no nulls, a gentle roll-off and a lag that depends on frequency. Set $f_0$ equal to $f_c$ and read a gain of $-3$ dB and a lag of a little under 45° (the sampled filter lags about half a sample less than the analog one). Feed it a step: the moving average ramps up over $M$ samples, while the low-pass rises exponentially with time constant $\tau = 1/(2\pi f_c)$. Finally pick the high-pass: the step's level disappears and only a decaying blip at the jump survives.`,
    },
    {
      kind: "worked",
      title: "Worked example: smoothing a fatigue-rig signal",
      problem: md`A strain gauge on a fatigue rig is sampled at 500 Hz. The load cycles at 5 Hz, and the signal carries broadband electrical noise. Compare a 25-point moving average with a first-order low-pass at $f_c = 10$ Hz: what does each do to the 5 Hz load signal and to the noise, and how could the delay be removed in post-processing?`,
      steps: [
        { label: "Moving average at 5 Hz", body: md`$|H| = \dfrac{\sin(\pi\cdot5\cdot25/500)}{25\sin(\pi\cdot5/500)} = \dfrac{\sin(\pi/4)}{25\sin(\pi/100)} = 0.900$ ($-0.91$ dB). Every component is delayed by $(25-1)/2 = 12$ samples $= 24$ ms.` },
        { label: "Low-pass at 5 Hz", body: md`$\alpha = 1 - e^{-2\pi\cdot10/500} = 0.118$. At 5 Hz the exact response of the recursion gives a gain of $0.895$ and a phase of $-24.8°$, a time lag of $24.8/360\times200$ ms $= 13.8$ ms. (The analog formula gives $0.894$ and $-26.6°$: close, since $5$ Hz is far below $f_s$.)` },
        { label: "Noise", body: md`The moving average's nulls fall at 20, 40, 60 Hz and so on, but between them its sidelobes pass up to $0.22$ of the amplitude ($-13$ dB). The low-pass falls smoothly, passing $0.106$ ($-19.5$ dB) at 100 Hz and less above.` },
        { label: "Zero phase offline", body: md`Running the low-pass forwards and then backwards cancels its phase: the 5 Hz load signal comes out with no lag, and with gain $0.895^2 = 0.80$. If that loss matters, raise $f_c$: the noise rejection weakens, but the load signal passes almost untouched.` },
      ],
      takeaway: "Every causal smoother trades noise for delay. Work out the gain and phase at the frequencies you care about, and when you can process offline, filter forwards and backwards to remove the lag.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sig-filt-ma-null" },
    { kind: "independent", title: "On your own", templateIds: ["sig-filt-ma-gain", "sig-filt-alpha", "sig-filt-lag", "sig-filt-highpass", "sig-filt-db", "sig-filt-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what a digital filter does to each frequency in a signal, and compare a moving average with a first-order low-pass: their responses, their delays and when to use each.",
      keyIdeas: ["A linear filter scales and shifts each sinusoid: H(f) = |H|e^{iφ}", "Moving average: nulls at multiples of f_s/M, constant delay (M − 1)/2 samples", "Exponential smoothing: α = 1 − e^{−Δt/τ}, τ = 1/(2πf_c)", "First order: −3 dB and 45° lag at f_c, 20 dB per decade", "High-pass = signal minus low-pass", "Real-time filters delay; forward–backward filtering is zero-phase", "Anti-aliasing must happen before sampling"],
      modelAnswer: md`A linear filter multiplies each frequency component by its frequency response $H(f)$: the magnitude scales the component and the phase shifts it in time by $-\varphi/(2\pi f)$, while the frequency itself never changes. A moving average over $M$ samples has gain $\sin(\pi fM/f_s)/(M\sin(\pi f/f_s))$: one at zero frequency, zero wherever a whole number of cycles fits in the window, with sidelobes in between, and a constant delay of $(M-1)/2$ samples that preserves waveform shape. It is ideal for removing a known interference such as mains hum. Exponential smoothing, $y_n = y_{n-1} + \alpha(x_n - y_{n-1})$ with $\alpha = 1 - e^{-\Delta t/\tau}$, is a first-order low-pass with cutoff $f_c = 1/(2\pi\tau)$: $-3$ dB and 45° of lag at the cutoff, a 20 dB per decade roll-off, and a frequency-dependent lag of about $\tau$ for slow signals. Subtracting it from the signal gives a high-pass that removes drift. Any real-time filter delays its output; offline, filtering forwards and backwards removes the phase shift. Aliasing can't be undone digitally, so anti-aliasing filters go before the converter.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The first-order low-pass is the same equation as an [[rc-circuits|RC circuit]], a thermocouple or a pressure tube: measurement systems filter your signal whether you ask them to or not.
- In [[feedback-control|feedback control]], the phase lag of a sensor filter eats into the phase margin; smoothing too hard makes a loop oscillate.
- A filter reshapes a [[power-spectra|power spectrum]] predictably: the output PSD is $|H|^2$ times the input's.
- Next steps in SciPy's signal module: Butterworth designs for steep, flat filters, and Savitzky–Golay smoothing, which fits local polynomials and keeps peak heights better than a moving average of the same width.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sig-filt-ma-null", "sig-filt-alpha", "sig-filt-sensor"], count: 3, pass: 2 / 3 },
  ],
};
