import type { Lesson, ProblemTemplate, Rng } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Three correlation samples around a peak, with the parabolic-fit offset δ of the true maximum. */
function peakTriple(rng: Rng) {
  const c0 = rng.pick([0.72, 0.81, 0.88, 0.93, 0.97]);
  const drops = [0.06, 0.1, 0.15, 0.2, 0.3, 0.4];
  const d1 = rng.pick(drops);
  const d2 = rng.pick(drops.filter((d) => d !== d1));
  const cm = Math.round((c0 - d1) * 100) / 100;
  const cp = Math.round((c0 - d2) * 100) / 100;
  const delta = (cm - cp) / (2 * (cm - 2 * c0 + cp));
  return { c0, cm, cp, delta };
}

export const templates: ProblemTemplate[] = [
  {
    id: "sig-xcorr-speed",
    conceptId: "correlation",
    kind: "standard",
    difficulty: 2,
    context: "transit time between two sensors",
    generate(rng) {
      const d = rng.pick([0.05, 0.1, 0.15, 0.2]);
      const fs = rng.pick([5000, 10000, 20000]);
      const m = Math.round((d * fs) / rng.pick([5, 8, 12, 20]));
      const tau = m / fs;
      const ans = d / tau;
      return {
        prompt: md`Two wall-pressure sensors sit ${fmt(d * 1000, 3)} mm apart, one behind the other, under a turbulent boundary layer. Both are sampled at ${fs / 1000} kHz, and the cross-correlation of the downstream signal against the upstream one peaks at a lag of +${m} samples. Estimate the speed at which the pressure patterns are carried downstream.`,
        answerLabel: "U_c =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [md`Convert the lag to time: $\tau = m/f_s$.`, md`Speed = separation ÷ transit time.`],
        solution: [md`$\tau = ${m}/${fs} = ${fmt(tau * 1000, 4)}$ ms.`, md`$U_c = d/\tau = ${d}/${fmt(tau, 4)} = ${fmt(ans, 4)}$ m/s. Reading the peak to the nearest sample leaves an uncertainty of about $\pm${fmt(50 / m, 2)}$ %, unless it is interpolated.`],
        misconceptions: [
          { value: (d * m) / fs, errorType: "algebraic" as const, message: "Speed is separation divided by transit time: U = d/(m/f_s)." },
          { value: d / m, errorType: "unit" as const, message: "The lag is in samples. Convert it to seconds with τ = m/f_s first." },
        ],
      };
    },
  },
  {
    id: "sig-xcorr-leak",
    conceptId: "correlation",
    kind: "standard",
    difficulty: 3,
    context: "locating a leak between two sensors",
    generate(rng) {
      const L = rng.pick([100, 150, 200, 300]);
      const c = rng.pick([1100, 1200, 1400]);
      const fs = rng.pick([2000, 5000, 10000]);
      const frac = rng.pick([0.1, 0.2, 0.3, 0.4]);
      const m = Math.round(((L * (1 - 2 * frac)) / c) * fs);
      const tau = m / fs;
      const ans = (L - c * tau) / 2;
      return {
        prompt: md`A leak hisses somewhere between two acoustic sensors, A and B, clamped to a water main ${L} m apart. Sound travels along the pipe at ${c} m/s. Both signals are sampled at ${fs / 1000} kHz, and the cross-correlation shows B's signal lagging A's by ${m} samples. How far is the leak from A?`,
        answerLabel: "distance from A =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.01 },
        hints: [md`If the leak is $d$ from A, the sound takes $d/c$ to reach A and $(L - d)/c$ to reach B.`, md`The lag is the difference: $\tau = (L - 2d)/c$.`],
        solution: [
          md`$\tau = ${m}/${fs} = ${fmt(tau * 1000, 4)}$ ms, so the path difference is $c\tau = ${fmt(c * tau, 4)}$ m.`,
          md`$d = (L - c\tau)/2 = (${L} - ${fmt(c * tau, 4)})/2 = ${fmt(ans, 4)}$ m from A. Check: the travel times are $${fmt((ans / c) * 1000, 4)}$ and $${fmt(((L - ans) / c) * 1000, 4)}$ ms, which differ by the measured lag.`,
        ],
        misconceptions: [
          { value: (L + c * tau) / 2, errorType: "sign" as const, message: "That's the distance from B. A hears the leak first, so the leak is nearer A." },
          { value: c * tau, errorType: "conceptual" as const, message: "The lag is the difference between the two travel times, (L − d)/c − d/c, so d = (L − cτ)/2." },
        ],
      };
    },
  },
  {
    id: "sig-xcorr-coefficient",
    conceptId: "correlation",
    kind: "standard",
    difficulty: 2,
    context: "the correlation coefficient and noise",
    generate(rng) {
      if (rng.pick([true, false])) {
        const sx = rng.pick([0.2, 0.4, 0.5]);
        const sy = rng.pick([0.3, 0.5, 0.8]);
        const rho = rng.pick([0.3, 0.45, 0.6, 0.75, 0.9]);
        const C = Math.round(rho * sx * sy * 1e4) / 1e4;
        const ans = C / (sx * sy);
        return {
          prompt: md`Two hot-wire probes measure velocity fluctuations with RMS values ${sx} m/s and ${sy} m/s. At the lag where their cross-correlation peaks, $\langle u_1(t)\,u_2(t+\tau)\rangle = ${C}$ m²/s². What is the correlation coefficient there?`,
          answerLabel: "ρ =",
          answer: { type: "numeric", value: ans, relTol: 0.01 },
          hints: [md`$\rho = R_{xy}/(\sigma_x\sigma_y)$.`],
          solution: [md`$\rho = ${C}/(${sx}\times${sy}) = ${fmt(ans, 3)}$.`, md`So about ${fmt(ans * ans * 100, 2)} % of the variance of one signal is shared with the other at that lag (that is, $\rho^2$).`],
          misconceptions: [
            { value: C, errorType: "conceptual" as const, message: "Normalise by σ_x σ_y, so that the coefficient lies between −1 and 1." },
            { value: C / (sx * sx * sy * sy), errorType: "algebraic" as const, message: "Divide by the product of the RMS values, σ_x σ_y, not of the variances." },
          ],
        };
      }
      const r = rng.pick([0.5, 1.5, 2, 3]);
      const ans = 1 / (1 + r * r);
      return {
        prompt: md`Two sensors record the same broadband signal, one delayed, and each adds its own independent noise with an RMS ${r} times the signal's. What value should the correlation coefficient reach at its peak?`,
        answerLabel: "ρ_peak =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Only the shared signal contributes to $R_{xy}$ at the peak: $\sigma_s^2$.`, md`Each sensor's variance is $\sigma_s^2(1 + r^2)$.`],
        solution: [md`$\rho = \dfrac{\sigma_s^2}{\sqrt{\sigma_s^2(1+r^2)}\sqrt{\sigma_s^2(1+r^2)}} = \dfrac{1}{1 + r^2} = \dfrac{1}{1 + ${fmt(r * r, 3)}} = ${fmt(ans, 3)}$.`, "Noise lowers the peak but doesn't move it; a longer record makes the peak stand out from the random ripples."],
        misconceptions: [
          { value: 1 / (1 + r), errorType: "conceptual" as const, message: "Variances add, not RMS values: the ratio enters squared, 1/(1 + r²)." },
          { value: 1 / Math.sqrt(1 + r * r), errorType: "assumption" as const, message: "Both sensors carry noise, so each contributes a factor 1/√(1 + r²): together 1/(1 + r²)." },
        ],
      };
    },
  },
  {
    id: "sig-xcorr-subsample",
    conceptId: "correlation",
    kind: "standard",
    difficulty: 3,
    context: "locating a correlation peak between samples",
    generate(rng) {
      const { c0, cm, cp, delta } = peakTriple(rng);
      if (rng.pick([true, false])) {
        return {
          prompt: md`A sampled cross-correlation has its largest value, ${c0}, at lag $k$; its neighbours at $k-1$ and $k+1$ are ${cm} and ${cp}. Fitting a parabola through these three points, where is the true peak relative to lag $k$, in samples? (Positive means toward $k+1$.)`,
          answerLabel: "δ =",
          answer: { type: "numeric", value: delta, relTol: 0.01, absTol: 0.005 },
          hints: [md`For a parabola through $(-1, c_-)$, $(0, c_0)$ and $(1, c_+)$, the vertex is at $\delta = \dfrac{c_- - c_+}{2(c_- - 2c_0 + c_+)}$.`],
          solution: [md`$\delta = \dfrac{${cm} - ${cp}}{2(${cm} - 2\times${c0} + ${cp})} = \dfrac{${fmt(cm - cp, 3)}}{${fmt(2 * (cm - 2 * c0 + cp), 3)}} = ${fmt(delta, 3)}$ samples.`, `The peak lies toward the larger neighbour (${cm > cp ? "k − 1" : "k + 1"}), as it should.`],
          misconceptions: [
            { value: -delta, errorType: "sign" as const, message: "The peak moves toward the larger neighbour. Check the sign of c₋ − c₊." },
            { value: 2 * delta, errorType: "algebraic" as const, message: "The vertex of the parabola has a factor 2 in the denominator: δ = (c₋ − c₊)/(2(c₋ − 2c₀ + c₊))." },
          ],
        };
      }
      const k = rng.int(3, 9);
      const fs = rng.pick([1000, 2000, 5000]);
      const ans = ((k + delta) / fs) * 1000;
      return {
        prompt: md`The cross-correlation of two microphone signals sampled at ${fs / 1000} kHz is largest, ${c0}, at a lag of ${k} samples, with ${cm} at ${k - 1} samples and ${cp} at ${k + 1}. Using a parabolic fit through these three values, estimate the time delay.`,
        answerLabel: "delay =",
        answer: { type: "numeric", value: ans, unit: "ms", relTol: 0.005 },
        hints: [md`The vertex offset is $\delta = \dfrac{c_- - c_+}{2(c_- - 2c_0 + c_+)}$ samples.`, md`Delay $= (k + \delta)/f_s$.`],
        solution: [md`$\delta = \dfrac{${cm} - ${cp}}{2(${cm} - 2\times${c0} + ${cp})} = ${fmt(delta, 3)}$, so the peak is at $${fmt(k + delta, 4)}$ samples.`, md`Delay $= ${fmt(k + delta, 4)}/${fs}$ s $= ${fmt(ans, 4)}$ ms.`],
        misconceptions: [
          { value: (k / fs) * 1000, errorType: "strategy" as const, message: "Refine the peak: the parabola places it a fraction of a sample away from lag k." },
          { value: ((k - delta) / fs) * 1000, errorType: "sign" as const, message: "The peak moves toward the larger neighbour. Check the sign of δ." },
        ],
      };
    },
  },
  {
    id: "sig-xcorr-autocorr",
    conceptId: "correlation",
    kind: "standard",
    difficulty: 2,
    context: "periods and time scales from autocorrelation",
    generate(rng) {
      if (rng.pick([true, false])) {
        const fs = rng.pick([2000, 5000, 8000, 10000]);
        const m = Math.round(fs / rng.pick([40, 65, 83, 120, 150]));
        const ans = fs / m;
        return {
          prompt: md`The autocorrelation of a hot-wire signal in a cylinder wake, sampled at ${fs / 1000} kHz, oscillates as it decays. Its first peak after zero lag is at ${m} samples. What is the shedding frequency?`,
          answerLabel: "f =",
          answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.01 },
          hints: [md`A periodic component matches itself again after one full period.`],
          solution: [md`The period is $${m}/${fs}$ s $= ${fmt((m / fs) * 1000, 4)}$ ms, so $f = f_s/m = ${fmt(ans, 4)}$ Hz.`, "The decay of the oscillation shows how quickly the shedding loses phase coherence, which is why its spectral peak has a width."],
          misconceptions: [
            { value: fs / (2 * m), errorType: "conceptual" as const, message: "Successive peaks are one full period apart; the first trough comes at half a period." },
            { value: m / fs, errorType: "unit" as const, message: "That's the period in seconds. The frequency is its inverse." },
          ],
        };
      }
      const U = rng.pick([5, 10, 15, 20]);
      const th = rng.pick([2, 4, 6, 10]);
      const T = th / Math.LN2;
      const ans = U * T;
      return {
        prompt: md`In a wind tunnel with mean speed ${U} m/s, the autocorrelation coefficient of the streamwise velocity fluctuation decays roughly as $\rho(\tau) = e^{-\tau/T}$ and falls to 0.5 at $\tau = ${th}$ ms. Using Taylor's frozen-turbulence hypothesis, estimate the integral length scale $L = U\,T$.`,
        answerLabel: "L =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [md`For an exponential, the integral time scale $\int_0^\infty \rho\,d\tau$ is $T$.`, md`$e^{-\tau/T} = 0.5$ when $\tau = T\ln 2$.`],
        solution: [md`$T = ${th}/\ln 2 = ${fmt(T, 4)}$ ms.`, md`$L = U\,T = ${U}\times${fmt(T / 1000, 4)} = ${fmt(ans / 1000, 4)}$ m $= ${fmt(ans, 4)}$ mm: roughly the size of the energy-containing eddies.`],
        misconceptions: [
          { value: U * th, errorType: "assumption" as const, message: "ρ = e^{−τ/T} falls to ½ at τ = T ln 2, not at T: T = τ_½/ln 2." },
          { value: U * th * Math.LN2, errorType: "algebraic" as const, message: "Divide by ln 2: T = τ_½/ln 2." },
        ],
      };
    },
  },
  {
    id: "sig-xcorr-concept",
    conceptId: "correlation",
    kind: "conceptual",
    difficulty: 2,
    context: "reading cross-correlations",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Sensor B is downstream of sensor A. With R_AB(τ) = ⟨a(t) b(t + τ)⟩, the cross-correlation peaks at τ = +8 ms. This means:",
          options: ["B sees each pattern 8 ms after A", "A sees each pattern 8 ms after B", "The flow must be reversed", "The sensors are 8 m apart"],
          fb: ["Right: b(t + 8 ms) matches a(t), so b repeats a 8 ms later.", "That would put the peak at −8 ms.", "A positive lag with B downstream is exactly what forward flow gives.", "The lag is a time; the separation is speed × time."],
        },
        {
          prompt: "Why does a pure tone give a poor time-delay estimate?",
          options: ["Its correlation repeats every period, so the delay is known only up to whole periods", "A tone has no correlation", "Its peak is too sharp to locate", "Tones travel faster than noise"],
          fb: ["Right: the correlation of a tone is a cosine, with equal peaks every period.", "It correlates perfectly, at many lags.", "Its peaks are broad, not sharp.", "The propagation speed doesn't depend on the waveform here."],
        },
        {
          prompt: "Broadband signals give sharp cross-correlation peaks because:",
          options: ["Their autocorrelation is narrow, about 1/(bandwidth) wide", "They are louder", "They contain no noise", "They have a single frequency"],
          fb: ["Right: the autocorrelation and the PSD are a Fourier pair, so a wide spectrum means a narrow correlation.", "Loudness scales the peak, not its width.", "Noise lowers the peak but doesn't set its width.", "That describes a tone, which gives the broadest, most ambiguous peaks."],
        },
        {
          prompt: "Independent noise at both sensors:",
          options: ["Lowers the correlation peak but doesn't move it", "Shifts the peak toward zero lag", "Raises the peak", "Removes the peak, however long the record"],
          fb: ["Right: the noise adds to the variances but not, on average, to the cross-product.", "Uncorrelated noise has no preferred lag.", "The peak coefficient falls to 1/(1 + r²).", "With enough data the peak always emerges from the random ripples."],
        },
        {
          prompt: "Computing a cross-correlation as IFFT(X*·Y) without zero padding gives:",
          options: ["A circular correlation, in which large lags wrap around and contaminate the result", "Exactly the linear correlation", "The power spectrum", "A result that is slower to compute than the direct sum"],
          fb: ["Right: pad each record with N zeros to get the linear correlation.", "The DFT treats the records as periodic, so the ends wrap around.", "X*·Y is the cross-spectrum; its inverse FFT is the correlation.", "The FFT route costs O(N log N) against O(N²) for all lags directly."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A cross-correlation peaks at the shift that lines up the shared part of two signals; its width is set by the signal's bandwidth."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sig-xcorr-piv",
    conceptId: "correlation",
    kind: "transfer",
    difficulty: 3,
    context: "particle image velocimetry: velocity from image correlation",
    alsoExercises: ["velocity-field"],
    generate(rng) {
      const { c0, cm, cp, delta } = peakTriple(rng);
      const k = rng.int(4, 12);
      const s = rng.pick([10, 15, 20, 25]);
      const dt = rng.pick([20, 50, 100]);
      const ans = ((k + delta) * s) / dt;
      return {
        prompt: md`In particle image velocimetry, two images of a seeded flow are taken ${dt} μs apart. For one small interrogation window, the cross-correlation of the two image patches is largest, ${c0}, at a streamwise displacement of ${k} pixels, with ${cm} at ${k - 1} px and ${cp} at ${k + 1} px; the cross-stream displacement is zero. Each pixel spans ${s} μm of the flow. Estimate the streamwise velocity in that window.`,
        answerLabel: "u =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [md`Locate the peak between pixels with a parabolic fit: $\delta = \dfrac{c_- - c_+}{2(c_- - 2c_0 + c_+)}$.`, md`Velocity = displacement ÷ time; note that 1 μm/μs = 1 m/s.`],
        solution: [
          md`$\delta = \dfrac{${cm} - ${cp}}{2(${cm} - 2\times${c0} + ${cp})} = ${fmt(delta, 3)}$ px, so the displacement is $${fmt(k + delta, 4)}$ px $= ${fmt((k + delta) * s, 4)}$ μm.`,
          md`$u = ${fmt((k + delta) * s, 4)}\ \mu\text{m}/${dt}\ \mu\text{s} = ${fmt(ans, 4)}$ m/s. Repeating this for every window of the image gives a whole velocity field from one pair of photographs.`,
        ],
        misconceptions: [
          { value: (k * s) / dt, errorType: "strategy" as const, message: "Refine the peak to a fraction of a pixel with the parabolic fit through the peak and its neighbours." },
          { value: ((k - delta) * s) / dt, errorType: "sign" as const, message: "The peak moves toward the larger neighbour. Check the sign of δ." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "correlation",
  minutes: 50,
  objective: "Use auto- and cross-correlation to measure time delays and time scales: compute and normalise correlations, read a delay from the peak with sub-sample precision, and judge when noise or narrow bandwidth makes the estimate unreliable.",
  stages: [
    {
      kind: "motivation",
      title: "Two sensors, one disturbance",
      body: md`A water main is leaking somewhere under 200 m of road, and digging it all up would be expensive. Two acoustic sensors clamped to the pipe at either end both hear the leak's hiss, buried in traffic noise, but one hears it a few tens of milliseconds later than the other. Find that delay and the leak is pinned to within a metre or so. The tool is the cross-correlation: slide one signal past the other and see where they match best. The same idea measures how fast eddies travel between two probes, ranges targets in radar and sonar, times GPS signals, and lies at the heart of particle image velocimetry, which turns pairs of photographs of a seeded flow into velocity fields.`,
    },
    {
      kind: "intuition",
      title: "Slide, multiply, average",
      body: md`Multiply two signals sample by sample and average the products. If they rise and fall together, the products are mostly positive and the average is large; if they are unrelated, positive and negative products cancel. The cross-correlation does this for every relative shift. When one signal is a delayed copy of the other, the average peaks at the shift that lines them up: the delay.

Correlating a signal with itself gives the autocorrelation, which always peaks at zero shift. How quickly it falls away says how long the signal remembers its past. A broadband, random signal decorrelates fast, so its correlation peaks are sharp; a periodic signal matches itself again every period, so its peaks repeat.`,
      question: {
        type: "choice",
        prompt: "Signal y is a copy of x delayed by 5 ms, plus independent noise. With R_xy(τ) = ⟨x(t) y(t + τ)⟩, the cross-correlation peaks at:",
        options: ["τ = +5 ms", "τ = −5 ms", "τ = 0", "Nowhere: the noise hides it"],
        explanation: "y(t + τ) contains x(t + τ − 5 ms), which lines up with x(t) when τ = 5 ms. The independent noise averages out of the product.",
      },
    },
    {
      kind: "formal",
      title: "Correlation functions and delay estimation",
      body: md`**Definitions.** For signals with their means removed, the cross-correlation and the correlation coefficient are
$$R_{xy}(\tau) = \langle x(t)\,y(t+\tau)\rangle,\qquad \rho_{xy}(\tau) = \frac{R_{xy}(\tau)}{\sigma_x\sigma_y},\qquad -1 \le \rho_{xy} \le 1.$$
From $N$ samples, $\hat R_{xy}[m] = \frac{1}{N}\sum_n x_n\,y_{n+m}$ at lag $m$, a time shift of $m/f_s$.

**Time delay.** If $y(t) = a\,x(t - D) + n(t)$, with noise $n$ unrelated to $x$, then $R_{xy}(\tau) = a\,R_{xx}(\tau - D)$: the autocorrelation of $x$, moved to peak at $\tau = D$. A positive peak lag means $y$ lags $x$.

**Autocorrelation.** $R_{xx}(0) = \sigma^2$, and $R_{xx}$ is even and never exceeds $\sigma^2$. Its Fourier transform is the power spectral density (the Wiener–Khinchin theorem; see [[power-spectra]]), so by the reciprocity of [[fourier-transform|transform pairs]] a signal of bandwidth $B$ has an autocorrelation about $1/B$ wide. Broadband signals give sharp, unambiguous delay peaks. A narrowband signal near $f_0$ gives an oscillating correlation with nearly equal peaks every $1/f_0$, and a pure tone fixes the delay only up to whole periods. The integral time scale $T = \int_0^\infty \rho_{xx}(\tau)\,d\tau$ measures how long a signal remembers its past; in turbulence, $U\,T$ estimates the integral length scale (Taylor's frozen-turbulence hypothesis).

**Noise.** Independent noise at both sensors, with RMS $r$ times the signal's, lowers the peak coefficient to $1/(1 + r^2)$ but doesn't move the peak. The random scatter of the estimate falls roughly as $1/\sqrt{B\,T_r}$ for a record of length $T_r$.

**Computing it.** Directly, each lag costs $N$ multiplications. With the [[dft-fft|FFT]], $\hat R_{xy} = \mathrm{IFFT}(X^*\,Y)/N$ gives every lag for $O(N\log N)$ operations, but the result is circular: pad both records with $N$ zeros so that large lags don't wrap around.

**Sub-sample peaks.** With the largest value $c_0$ at lag $k$ and neighbours $c_-$ and $c_+$, a parabola through the three points peaks at
$$k + \delta,\qquad \delta = \frac{c_- - c_+}{2\,(c_- - 2c_0 + c_+)},$$
which locates the delay to a small fraction of a sample.`,
    },
    {
      kind: "visualize",
      title: "Cross-correlation delay finder",
      simId: "xcorr-delay",
      params: { source: 0, D: 12, r: 1, N: 1024 },
      intro: md`Two sensors sampled at 1 kHz record the same source signal, the second delayed by $D$, and each adds its own noise. The upper panel shows the two records; the lower one shows their correlation coefficient against lag, out to ±150 ms, with the true delay marked and the peak located by a parabolic fit.`,
      prediction: {
        type: "choice",
        prompt: "The source is switched from broadband noise to a pure 40 Hz tone, keeping D = 12 ms. The correlation will:",
        options: ["Oscillate, with nearly equal peaks every 25 ms, so the delay is ambiguous", "Show a single, sharper peak at 12 ms", "Peak at 40 ms", "Be flat"],
        explanation: "A tone's autocorrelation is a cosine at the same frequency, so ρ(τ) ∝ cos(2π · 40 Hz · (τ − 12 ms)), with peaks at 12 ms plus or minus multiples of 25 ms.",
      },
      explore: md`Move $D$ and watch the peak follow it; the readouts compare the fitted estimate with the truth. Raise the noise ratio $r$: the peak drops toward $1/(1 + r^2)$ but stays at the right lag until it sinks among the random ripples, which shrink as the record grows from 256 to 4096 samples. Switch to the narrowband source (38–42 Hz): the peak broadens and neighbours 25 ms away rise almost as high, so with heavy noise and a short record the estimate can jump to the wrong one. The pure tone is the limit, with equal peaks everywhere. Finally read the speed the delay implies for sensors 0.10 m apart.`,
    },
    {
      kind: "worked",
      title: "Worked example: finding a leak",
      problem: md`Two acoustic sensors, A and B, are clamped to a water main 200 m apart. Sound travels along the pipe at 1100 m/s. Both signals are sampled at 5 kHz, and the cross-correlation of B against A peaks at a lag of +200 samples. Where is the leak, and how precisely is it located?`,
      steps: [
        { label: "Delay", body: md`$\tau = 200/5000$ s $= 40$ ms. The lag is positive, so B hears the hiss 40 ms after A: the leak is nearer A.` },
        { label: "Geometry", body: md`With the leak a distance $d$ from A, the travel times are $d/c$ and $(L-d)/c$, so $\tau = (L - 2d)/c$ and
$$d = \frac{L - c\tau}{2} = \frac{200 - 1100\times0.040}{2} = \frac{200 - 44}{2} = 78\ \text{m}.$$` },
        { label: "Check", body: md`Travel times: $78/1100 = 70.9$ ms to A and $122/1100 = 110.9$ ms to B. They differ by 40.0 ms, as measured.` },
        { label: "Precision", body: md`One sample, 0.2 ms, moves $d$ by $c\,\Delta t/2 = 0.11$ m, and a parabolic fit does better still. The real limit is the sound speed: a 5 % error in $c$ changes $c\tau$ by 2.2 m and $d$ by 1.1 m. The hiss is broadband, so the peak is sharp and unambiguous.` },
      ],
      takeaway: "Correlate, read the lag of the peak, convert it to time, and let the geometry turn the time difference into a position. Check the sign convention and the propagation speed: they decide where you dig.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sig-xcorr-speed" },
    { kind: "independent", title: "On your own", templateIds: ["sig-xcorr-leak", "sig-xcorr-coefficient", "sig-xcorr-subsample", "sig-xcorr-autocorr", "sig-xcorr-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how cross-correlation measures the time delay between two signals: what it computes, why its peak sits at the delay, what makes the peak sharp or ambiguous, and how noise and sampling limit the estimate.",
      keyIdeas: ["R_xy(τ) = ⟨x(t) y(t + τ)⟩, normalised by σ_x σ_y", "A delayed copy gives a peak at τ = D; a positive lag means y lags x", "Autocorrelation and PSD are a Fourier pair: broadband gives sharp peaks, tones give ambiguous ones", "Independent noise lowers the peak to 1/(1 + r²) but doesn't move it", "FFT computation needs zero padding to avoid wrap-around", "A parabolic fit locates the peak between samples"],
      modelAnswer: md`The cross-correlation $R_{xy}(\tau) = \langle x(t)\,y(t+\tau)\rangle$ averages the product of one signal with a shifted copy of the other, for every shift. Where the shared part of the signals lines up, the products are consistently positive and the correlation peaks; dividing by $\sigma_x\sigma_y$ gives a coefficient between $-1$ and $1$. If $y$ is a delayed copy of $x$ plus unrelated noise, the cross-correlation is the autocorrelation of $x$ shifted to the delay, so the peak's lag is the delay. The autocorrelation is the Fourier transform of the power spectrum: a broadband signal has a narrow autocorrelation and gives a sharp peak, while a narrowband or periodic signal gives repeating peaks that leave the delay ambiguous by whole periods. Independent noise lowers the peak, to $1/(1 + r^2)$ for equal noise ratios, without moving it, and longer records reduce the random ripples. The correlation is computed efficiently with the FFT, zero-padded to avoid wrap-around, and a parabola through the peak and its neighbours locates the delay to a fraction of a sample.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Particle image velocimetry cross-correlates small windows of two flow images taken microseconds apart; each peak gives a local particle displacement, refined to sub-pixel precision with the same parabolic fit, and together they map a [[velocity-field]].
- In [[turbulence-intro|turbulence]], autocorrelations give integral time and length scales, and two-point correlations show how large the eddies are.
- Correlation flowmeters time natural turbulence or temperature fluctuations between two sensors on a pipe to measure the flow without obstructing it.
- Radar, sonar and GPS locate things by correlating what they receive with a known transmitted code: a matched filter.
- Correlated errors matter in [[measurement-uncertainty|uncertainty]] analysis: the correlation coefficient decides whether two errors reinforce or cancel.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sig-xcorr-speed", "sig-xcorr-subsample", "sig-xcorr-piv"], count: 3, pass: 2 / 3 },
  ],
};
