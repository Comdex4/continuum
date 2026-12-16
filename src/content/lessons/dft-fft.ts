import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const sinc = (u: number) => (u === 0 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));

export const templates: ProblemTemplate[] = [
  {
    id: "sig-dft-bin",
    conceptId: "dft-fft",
    kind: "standard",
    difficulty: 1,
    context: "bins and frequencies",
    generate(rng) {
      const kind = rng.pick(["spacing", "freq", "index"] as const);
      if (kind === "index") {
        const { fs, N } = rng.pick([{ fs: 1024, N: 1024 }, { fs: 2048, N: 1024 }, { fs: 1000, N: 2000 }, { fs: 5000, N: 1000 }, { fs: 8192, N: 4096 }]);
        const df = fs / N;
        const k = rng.int(12, 180);
        const f = k * df;
        return {
          prompt: md`Data sampled at ${fs} Hz are analysed with an ${N}-point DFT, bins numbered from $k = 0$. Which bin holds a tone at ${f} Hz?`,
          answerLabel: "k =",
          answer: { type: "numeric", value: k, absTol: 0 },
          hints: [md`Bin $k$ sits at $f_k = kf_s/N$.`, md`Here the bin spacing is $f_s/N = ${df}$ Hz.`],
          solution: [md`$k = f\,N/f_s = ${f}\times${N}/${fs} = ${k}$.`],
          misconceptions: [{ value: 2 * k, errorType: "conceptual" as const, message: "The N bins span 0 to f_s (the upper half are negative frequencies), so the spacing is f_s/N, not f_s/(2N)." }],
        };
      }
      const fs = rng.pick([1000, 2000, 2048, 5000, 8000]);
      const N = rng.pick([256, 512, 1024, 2048, 4096]);
      const df = fs / N;
      if (kind === "spacing") {
        return {
          prompt: md`A ${N}-point FFT is taken of data sampled at ${fs} Hz. What is the spacing between its frequency bins?`,
          answerLabel: "Δf =",
          answer: { type: "numeric", value: df, unit: "Hz", relTol: 0.005 },
          hints: [md`The record lasts $T = N/f_s$; the DFT tests whole numbers of cycles per record.`],
          solution: [md`$T = ${N}/${fs} = ${fmt(N / fs, 4)}$ s, so $\Delta f = 1/T = f_s/N = ${fmt(df, 4)}$ Hz.`],
          misconceptions: [
            { value: df / 2, errorType: "conceptual" as const, message: "The N bins span 0 to f_s (the upper half are negative frequencies), so the spacing is f_s/N." },
            { value: N / fs, errorType: "algebraic" as const, message: "N/f_s is the record length T. The spacing is its inverse, f_s/N." },
          ],
        };
      }
      const k = rng.int(5, N / 4);
      const ans = k * df;
      return {
        prompt: md`A ${N}-point FFT is taken of data sampled at ${fs} Hz. Which frequency does bin $k = ${k}$ represent (bins numbered from 0)?`,
        answerLabel: "f_k =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.005 },
        hints: [md`$f_k = kf_s/N$.`],
        solution: [md`$f_{${k}} = ${k}\times${fs}/${N} = ${fmt(ans, 4)}$ Hz.`],
        misconceptions: [
          { value: ans / 2, errorType: "conceptual" as const, message: "The bin spacing is f_s/N; the bins up to N/2 cover 0 to f_s/2." },
          { value: k / N, errorType: "unit" as const, message: "k/N is in cycles per sample. Multiply by f_s to get hertz." },
        ],
      };
    },
  },
  {
    id: "sig-dft-resolution",
    conceptId: "dft-fft",
    kind: "standard",
    difficulty: 2,
    context: "record length for frequency resolution",
    generate(rng) {
      const gap = rng.pick([0.1, 0.2, 0.25, 0.5, 2]);
      const fs = rng.pick([500, 1000, 2000]);
      const askN = rng.pick([true, false]);
      const T = 1 / gap;
      const N = fs * T;
      return {
        prompt: askN
          ? md`Two tones ${gap} Hz apart must fall in different bins of a DFT. Data are sampled at ${fs} Hz. Requiring the bin spacing to be no larger than the separation, how many samples must the record contain at least?`
          : md`Two tones ${gap} Hz apart must fall in different bins of a DFT. Requiring the bin spacing to be no larger than the separation, how long must the record be at least?`,
        answerLabel: askN ? "N =" : "T =",
        answer: askN ? { type: "numeric", value: N, relTol: 0.001 } : { type: "numeric", value: T, unit: "s", relTol: 0.005 },
        hints: [md`The bin spacing is $\Delta f = 1/T$, where $T$ is the record length.`, askN ? md`Then $N = f_sT$.` : md`The sampling rate doesn't enter: only the length of the record does.`],
        solution: askN
          ? [md`$T \ge 1/${gap} = ${fmt(T, 3)}$ s, so $N = f_sT = ${fs}\times${fmt(T, 3)} = ${fmt(N, 5)}$ samples.`, "Sampling faster adds samples but not resolution: the spacing is 1/T either way. (With a Hann window, allow about twice as long.)"]
          : [md`$\Delta f = 1/T \le ${gap}$ Hz gives $T \ge ${fmt(T, 3)}$ s.`, "Sampling faster doesn't help: the bin spacing f_s/N = 1/T depends only on how long you record."],
        misconceptions: askN
          ? [
              { value: T, errorType: "unit" as const, message: "That is the record length in seconds. Multiply by f_s for the number of samples." },
              { value: N / 2, errorType: "conceptual" as const, message: "The bin spacing is f_s/N, so N = f_s/Δf." },
            ]
          : [
              { value: T / 2, errorType: "conceptual" as const, message: "The bin spacing is 1/T; to make it no larger than the separation you need T ≥ 1/Δf." },
              { value: gap, errorType: "algebraic" as const, message: "Invert: T = 1/Δf." },
            ],
      };
    },
  },
  {
    id: "sig-dft-amplitude",
    conceptId: "dft-fft",
    kind: "standard",
    difficulty: 2,
    context: "amplitude from a DFT bin",
    generate(rng) {
      const N = rng.pick([256, 512, 1024, 4096]);
      if (rng.pick([true, false, true])) {
        const A = rng.pick([0.5, 1.2, 2.5, 3, 5]);
        const M = (A * N) / 2;
        const k = rng.int(10, 60);
        return {
          prompt: md`An ${N}-point DFT (no window) of a sampled sine wave that fits a whole number of cycles in the record gives $|X_{${k}}| = ${M}$, with the same value in the mirror bin $N - ${k}$, and nothing elsewhere. What is the sine's amplitude?`,
          answerLabel: "A =",
          answer: { type: "numeric", value: A, relTol: 0.005 },
          hints: [md`The DFT sum adds up $N$ samples, so it grows with $N$.`, md`A cosine $A\cos(\cdot)$ splits into two complex exponentials of size $A/2$, one at bin $k$ and one at $N - k$: $|X_k| = AN/2$.`],
          solution: [md`$A = 2|X_k|/N = 2\times${M}/${N} = ${fmt(A, 3)}$.`],
          misconceptions: [
            { value: M / N, errorType: "algebraic" as const, message: "The tone is split between bins k and N − k: multiply by 2." },
            { value: M, errorType: "conceptual" as const, message: "The DFT sum grows with N. Divide by N/2 to get the amplitude." },
          ],
        };
      }
      const mean = rng.pick([0.4, 1.5, 2.2, 10.5]);
      const S = mean * N;
      return {
        prompt: md`The zero-frequency bin of an ${N}-point DFT of a velocity record is $X_0 = ${fmt(S, 5)}$ (m/s). What is the record's mean velocity?`,
        answerLabel: "mean =",
        answer: { type: "numeric", value: mean, unit: "m/s", relTol: 0.005 },
        hints: [md`$X_0 = \sum_n x_n e^0 = \sum_n x_n$.`],
        solution: [md`$\bar x = X_0/N = ${fmt(S, 5)}/${N} = ${fmt(mean, 3)}$ m/s.`, "The DC bin has no mirror partner, so there is no factor of 2 here."],
        misconceptions: [{ value: (2 * S) / N, errorType: "algebraic" as const, message: "The zero-frequency bin has no mirror image, so the mean is X₀/N without the factor 2." }],
      };
    },
  },
  {
    id: "sig-dft-leakage",
    conceptId: "dft-fft",
    kind: "standard",
    difficulty: 3,
    context: "scalloping loss of a tone between bins",
    generate(rng) {
      const { fs, N } = rng.pick([{ fs: 1000, N: 1000 }, { fs: 2000, N: 1000 }, { fs: 500, N: 1000 }, { fs: 1024, N: 1024 }]);
      const df = fs / N;
      const d = rng.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5]) * rng.pick([1, -1]);
      const k0 = rng.pick([37, 50, 120, 200]);
      const f = Math.round((k0 + d) * df * 1000) / 1000;
      const ans = Math.abs(sinc(d));
      return {
        prompt: md`Data sampled at ${fs} Hz are analysed with an ${N}-point DFT and no window. A tone at ${f} Hz is present. What fraction of the tone's true amplitude does the largest bin show?`,
        answerLabel: "fraction =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Find where the tone sits in bins: $fN/f_s$. How far is it from the nearest whole bin?`, md`A tone $\delta$ bins from a bin centre reads $|\operatorname{sinc}\delta| = |\sin(\pi\delta)/(\pi\delta)|$ of its amplitude there (for a long record).`],
        solution: [
          md`$fN/f_s = ${f}\times${N}/${fs} = ${fmt(k0 + d, 4)}$, so the nearest bin is ${k0} and $\delta = ${fmt(Math.abs(d), 2)}$ bins.`,
          md`$|\operatorname{sinc}\delta| = \dfrac{\sin(${fmt(Math.abs(d), 2)}\pi)}{${fmt(Math.abs(d), 2)}\pi} = ${fmt(ans, 4)}$, i.e. ${fmt(20 * Math.log10(ans), 3)} dB.`,
          "The rest of the tone's energy has leaked into other bins. A Hann window cuts this scalloping loss to at most 1.4 dB, at the cost of a wider peak.",
        ],
        misconceptions: [
          { value: 1 - Math.abs(d), errorType: "conceptual" as const, message: "The bin's response falls off as a sinc, not a straight line: sin(πδ)/(πδ)." },
          { value: Math.abs(Math.sin(d) / d), errorType: "algebraic" as const, message: "The argument counts bins, so the sinc is sin(πδ)/(πδ)." },
        ],
      };
    },
  },
  {
    id: "sig-dft-fft-cost",
    conceptId: "dft-fft",
    kind: "standard",
    difficulty: 2,
    context: "operation counts of the DFT and FFT",
    generate(rng) {
      const m = rng.pick([10, 12, 14, 16, 20]);
      const N = 2 ** m;
      if (rng.pick([true, false])) {
        const ans = N / m;
        return {
          prompt: md`Taking the cost of a direct DFT as $N^2$ operations and of a radix-2 FFT as $N\log_2N$, how many times faster is the FFT for $N = 2^{${m}} = ${fmt(N, 7)}$?`,
          answerLabel: "speed-up =",
          answer: { type: "numeric", value: ans, relTol: 0.01 },
          hints: [md`Ratio $= N^2/(N\log_2N) = N/\log_2N$.`],
          solution: [md`$N/\log_2N = ${fmt(N, 7)}/${m} = ${fmt(ans, 4)}$.`, "The advantage grows with N: that is why spectra of million-sample records take milliseconds."],
          misconceptions: [
            { value: N, errorType: "algebraic" as const, message: "The FFT still costs N log₂N, so the ratio is N/log₂N." },
            { value: N / Math.log10(N), errorType: "algebraic" as const, message: "Each halving step of the FFT counts once: use log base 2." },
          ],
        };
      }
      const td = rng.pick([20, 50, 120, 400]);
      const ans = (td * m) / N;
      return {
        prompt: md`A direct DFT of $N = ${N}$ points takes ${td} ms on a small processor. Assuming costs proportional to $N^2$ for the direct sum and $N\log_2N$ for the FFT, with the same constant, roughly how long would an FFT take, in milliseconds?`,
        answerLabel: "t_FFT =",
        answer: { type: "numeric", value: ans, unit: "ms", relTol: 0.01 },
        hints: [md`$t_{\text{FFT}} = t_{\text{direct}}\times\dfrac{N\log_2N}{N^2} = t_{\text{direct}}\,\dfrac{\log_2N}{N}$.`],
        solution: [md`$\log_2${N} = ${m}$, so $t = ${td}\times${m}/${N} = ${fmt(ans, 3)}$ ms.`],
        misconceptions: [
          { value: td / N, errorType: "algebraic" as const, message: "The FFT costs N log₂N, not N: multiply by log₂N." },
          { value: (td * Math.log10(N)) / N, errorType: "algebraic" as const, message: "Use log base 2: the FFT halves the problem at each stage." },
        ],
      };
    },
  },
  {
    id: "sig-dft-concept",
    conceptId: "dft-fft",
    kind: "conceptual",
    difficulty: 2,
    context: "reading DFT output",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "You append zeros to a 1 s record to make it 4 s long before taking the DFT. The result:",
          options: ["Samples the same spectrum on a 4× finer grid, but still can't separate tones much closer than 1 Hz", "Separates tones 0.25 Hz apart", "Removes leakage", "Reduces the noise in every bin"],
          fb: ["Right. Zero padding interpolates; resolution is set by the 1 s of real data.", "The extra points carry no new information about the signal.", "Leakage comes from the 1 s record's ends; padding doesn't change them.", "The same noise is just interpolated."],
        },
        {
          prompt: "With N fixed, you double the sampling rate. The DFT's bins:",
          options: ["Become twice as far apart, and the spectrum extends to twice the frequency", "Become twice as close together", "Stay the same", "Lose their negative frequencies"],
          fb: ["Right: Δf = f_s/N doubles because the record is now half as long, and f_s/2 doubles too.", "Closer bins need a longer record, not a faster rate.", "Δf = f_s/N changes with f_s when N is fixed.", "Real data always have mirrored negative-frequency bins."],
        },
        {
          prompt: "For a real-valued signal, the DFT bins above N/2:",
          options: ["Are complex conjugates of the bins below: they represent negative frequencies", "Contain frequencies above f_s/2", "Are always zero", "Hold the signal's noise"],
          fb: ["Right: X_(N−k) is the conjugate of X_k, so bins 0…N/2 hold all the information.", "Frequencies above f_s/2 can't be represented: they alias.", "They are mirror images, not zeros.", "Noise is spread over all bins."],
        },
        {
          prompt: "A tone that doesn't fit a whole number of cycles into the record leaks into many bins because:",
          options: ["The DFT treats the record as one period of a repeating signal, and the repeat has a jump", "The FFT rounds the tone's frequency", "The sampling rate is too low", "The tone's amplitude is too large"],
          fb: ["Right. The jump at the wrap-around contains every frequency. Windows taper it away.", "The FFT computes the DFT exactly; it doesn't round frequencies.", "Leakage happens even far below the Nyquist frequency.", "Leakage is proportional to amplitude, but it happens at any amplitude."],
        },
        {
          prompt: "Why is N often chosen as a power of 2?",
          options: ["The radix-2 FFT halves the transform repeatedly, which needs N = 2^m", "The DFT is undefined for other N", "Powers of 2 avoid aliasing", "Only powers of 2 give integer bins"],
          fb: ["Right. Other lengths work too, with mixed-radix FFTs, but powers of 2 are the simplest and often fastest.", "The DFT is defined for any N.", "Aliasing depends on f_s, not N.", "Bins are integers for any N."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Bin k tests for k whole cycles in the record; the spacing is f_s/N = 1/T."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sig-dft-fan",
    conceptId: "dft-fft",
    kind: "transfer",
    difficulty: 3,
    context: "fan speed from a blade-passing peak",
    alsoExercises: ["units-dimensions"],
    generate(rng) {
      const B = rng.pick([5, 7, 9, 11]);
      const { fs, N } = rng.pick([{ fs: 8192, N: 8192 }, { fs: 10000, N: 5000 }, { fs: 4096, N: 4096 }]);
      const df = fs / N;
      const k = Math.round((B * rng.pick([1200, 1500, 1800, 2400, 2950])) / 60 / df);
      const fbp = k * df;
      const ans = (60 * fbp) / B;
      return {
        prompt: md`A microphone next to a ${B}-blade fan is sampled at ${fs} Hz. In an ${N}-point FFT of the recording, the strongest peak is in bin ${k}, the blade-passing tone. Estimate the fan's speed in revolutions per minute.`,
        answerLabel: "speed (rpm) =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`Bin $k$ is at $kf_s/N$ Hz.`, md`Each revolution sends ${B} blades past the microphone, so the blade-passing frequency is ${B} times the shaft's revolutions per second.`],
        solution: [
          md`$f = ${k}\times${fs}/${N} = ${fmt(fbp, 4)}$ Hz.`,
          md`Shaft rate $= ${fmt(fbp, 4)}/${B} = ${fmt(fbp / B, 4)}$ rev/s $= ${fmt(ans, 4)}$ rpm.`,
          md`The bin spacing of ${df} Hz limits the answer to about $\pm${fmt((60 * df) / (2 * B), 2)}$ rpm unless the peak is interpolated.`,
        ],
        misconceptions: [
          { value: 60 * fbp, errorType: "conceptual" as const, message: "The peak is the blade-passing frequency, B times the shaft rate: divide by the number of blades." },
          { value: fbp / B, errorType: "unit" as const, message: "That is in revolutions per second. Multiply by 60 for rpm." },
          { value: (30 * fbp) / B, errorType: "conceptual" as const, message: "The bin spacing is f_s/N, not f_s/(2N)." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "dft-fft",
  minutes: 50,
  objective: "Compute and interpret a discrete Fourier transform: map bins to frequencies with Δf = f_s/N, recover amplitudes, predict leakage, and explain why the FFT costs only N log₂N operations.",
  stages: [
    {
      kind: "motivation",
      title: "What the numbers in an FFT array mean",
      body: md`Every spectrum you compute from data, on an oscilloscope, in NumPy or MATLAB, or in a vibration monitor on a gearbox, is a discrete Fourier transform computed by a fast Fourier transform. The output is just an array of complex numbers. Knowing which frequency each entry represents, how to turn it into an amplitude, and why a pure tone sometimes smears across dozens of entries is the difference between reading a spectrum and being fooled by one. The FFT's speed is why spectra are everywhere: for a million samples it is tens of thousands of times faster than the direct sum.`,
    },
    {
      kind: "intuition",
      title: "Testing the record against whole numbers of cycles",
      body: md`Multiply a record by a test cosine and add up the products. If the record contains that frequency, the products keep the same sign and pile up; if it doesn't, they cancel over whole cycles. The DFT does this (with a cosine and a sine at once, packaged as $e^{-i2\pi kn/N}$) for test tones that fit exactly $k = 0, 1, 2, \dots$ cycles into the record.

So a record of length $T$ is tested at frequencies $0, 1/T, 2/T, \dots$: a grid with spacing $1/T$. A longer record gives a finer grid. A tone that falls between two grid frequencies doesn't cancel cleanly against any of them, so it shows up partly everywhere: that is leakage.`,
      question: {
        type: "choice",
        prompt: "A 2 s record is sampled at 1000 Hz, giving N = 2000 samples. How far apart are the DFT's test frequencies?",
        options: ["0.5 Hz", "1000 Hz", "2 Hz", "500 Hz"],
        explanation: "Δf = 1/T = 1/(2 s) = 0.5 Hz, the same as f_s/N = 1000/2000.",
      },
    },
    {
      kind: "formal",
      title: "The DFT, its bins and the FFT",
      body: md`**Definition.** For $N$ samples $x_0, \dots, x_{N-1}$ taken at rate $f_s$,
$$X_k = \sum_{n=0}^{N-1} x_n\,e^{-i2\pi kn/N},\qquad x_n = \frac1N\sum_{k=0}^{N-1} X_k\,e^{i2\pi kn/N}.$$
Bin $k$ measures $k$ cycles per record, the frequency
$$f_k = k\,\frac{f_s}{N} = \frac{k}{T},\qquad T = \frac{N}{f_s}.$$
Bins above $N/2$ are negative frequencies, $(k - N)f_s/N$: [[sampling-aliasing|aliasing]] again. For real data $X_{N-k} = \overline{X_k}$, so bins $0$ to $N/2$ carry all the information.

**Resolution.** The bin spacing $\Delta f = f_s/N = 1/T$ depends only on the record length. Tones closer than about $1/T$ can't be separated, however fast you sample.

**Amplitudes.** A tone $A\cos(2\pi f_kt + \phi)$ that fits a whole number of cycles gives $|X_k| = AN/2$, so $A = 2|X_k|/N$; the mean is $X_0/N$.

**Leakage and windows.** The DFT treats the record as one period of a repeating signal. If a tone doesn't fit a whole number of cycles, the repeat has a jump, and the tone leaks into every bin: a tone $\delta$ bins from the nearest bin centre reads $A|\operatorname{sinc}\delta|$ there (only 64 % at $\delta = \tfrac12$), with sidelobes falling slowly, as $1/(\text{distance})$. Multiplying the record by a smooth **window** such as the Hann window $w_n = \tfrac12 - \tfrac12\cos(2\pi n/N)$ tapers the ends and suppresses leakage, at the price of a main lobe twice as wide. **Zero padding** (appending zeros) samples the same spectrum more finely but does not improve resolution.

**The FFT.** The direct sum costs $N^2$ complex multiplications. Splitting it into even- and odd-numbered samples, with $E_k$ and $O_k$ their $N/2$-point DFTs,
$$X_k = E_k + e^{-i2\pi k/N}O_k,\qquad X_{k+N/2} = E_k - e^{-i2\pi k/N}O_k,$$
turns one $N$-point transform into two of half the size plus $N/2$ multiplications. Repeating the split $\log_2N$ times gives a cost proportional to $N\log_2N$: for $N = 2^{20}$, about 50 000 times less work.`,
    },
    {
      kind: "visualize",
      title: "Bins, leakage and windows",
      simId: "dft-bins",
      params: { N: 32, cycles: 5, win: 0, pad: 1, db: 0 },
      intro: md`A 32-sample record of a single tone (top, with its implied repetition shown faintly) and its DFT (bottom, bins as stems). The tone fits exactly 5 cycles, so all its energy lands in bin 5.`,
      prediction: {
        type: "choice",
        prompt: "The tone is changed to 5.5 cycles per record (rectangular window). What will the DFT show?",
        options: ["Energy spread over many bins, with the peak split between bins 5 and 6, each reading about 64 % of the amplitude", "A single bin at 5.5", "Two clean bins at 5 and 6 and nothing else", "No change"],
        explanation: "There is no bin at 5.5. Half a bin away, each neighbour reads |sinc(½)| = 2/π ≈ 0.64, and the jump at the wrap-around spreads energy into every other bin.",
      },
      explore: md`Move the tone between 5 and 6 cycles and watch the jump at the wrap-around appear and the "highest bin" readout dip to 0.64 (−3.9 dB). Switch to the dB scale to see how far the leakage reaches. Turn on the Hann window: the jump disappears, the far leakage collapses, and the worst-case dip shrinks to −1.4 dB, but the peak now covers three bins. Add zero padding: the line traces the smooth spectrum between bins without making the peak any narrower. Finally push the tone above 16 cycles with $N = 16$ and watch it alias.`,
    },
    {
      kind: "worked",
      title: "Worked example: a 4-point DFT by hand, then by FFT",
      problem: md`Four samples taken at $f_s = 400$ Hz are $x = (2, 1, 0, 1)$. Find the DFT, interpret it, and repeat the calculation with one FFT split.`,
      steps: [
        { label: "Direct sum", body: md`With $N = 4$, $e^{-i2\pi/4} = -i$, so $X_k = \sum_n x_n(-i)^{kn}$. $X_0 = 2 + 1 + 0 + 1 = 4$; $X_1 = 2 + 1(-i) + 0 + 1(-i)^3 = 2 - i + i = 2$; $X_2 = 2 - 1 + 0 - 1 = 0$; $X_3 = 2 + 1(i) + 0 + 1(-i) = 2$.` },
        { label: "Interpret", body: md`Bins are at $kf_s/N = 0, 100, 200$ Hz (bin 3 is $-100$ Hz). Mean $= X_0/N = 1$; the 100 Hz component has amplitude $2|X_1|/N = 1$ and phase 0. So $x_n = 1 + \cos(2\pi\cdot100\,t_n)$, which matches $(2, 1, 0, 1)$. $X_3 = \overline{X_1}$ is its negative-frequency mirror.` },
        { label: "FFT split", body: md`Evens $(x_0, x_2) = (2, 0)$ give $E = (2, 2)$; odds $(x_1, x_3) = (1, 1)$ give $O = (2, 0)$. With $W = -i$: $X_0 = E_0 + O_0 = 4$, $X_1 = E_1 + WO_1 = 2$, $X_2 = E_0 - O_0 = 0$, $X_3 = E_1 - WO_1 = 2$. The same answer, with the work shared.` },
        { label: "At scale", body: md`For $N = 1024$ the direct sum needs $1024^2 \approx 10^6$ multiplications; the FFT needs about $1024\times10 \approx 10^4$, a hundred times fewer.` },
      ],
      takeaway: "Bin k is at k·f_s/N; amplitudes are 2|X_k|/N and the mean is X₀/N; the FFT is the same sum organised so that work is reused.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sig-dft-bin" },
    { kind: "independent", title: "On your own", templateIds: ["sig-dft-resolution", "sig-dft-amplitude", "sig-dft-leakage", "sig-dft-fft-cost", "sig-dft-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what the DFT of a sampled record computes, how to turn bin numbers into frequencies and bin values into amplitudes, what leakage is, and why the FFT is fast.",
      keyIdeas: ["X_k correlates the record with e^(−i2πkn/N): k cycles per record", "f_k = k·f_s/N; Δf = 1/T set by record length", "Bins above N/2 are negative frequencies; mirror for real data", "A = 2|X_k|/N for an on-bin tone; mean = X₀/N", "Leakage: non-whole cycles leak into all bins; windows reduce it; zero padding only interpolates", "FFT: even/odd split, cost ∝ N log₂N instead of N²"],
      modelAnswer: md`The DFT correlates a record of $N$ samples with complex exponentials that fit $k = 0, 1, \dots, N-1$ whole cycles into it. Bin $k$ therefore sits at $k f_s/N$ Hz, the spacing is $1/T$ where $T$ is the record length, and the bins above $N/2$ are negative frequencies that mirror the lower half for real data. A tone with a whole number of cycles in the record gives $|X_k| = AN/2$, so its amplitude is $2|X_k|/N$, and the mean is $X_0/N$. Because the DFT treats the record as periodic, a tone that doesn't fit a whole number of cycles creates a jump at the wrap-around and leaks into every bin; a window such as the Hann window tapers the ends to reduce this, at the cost of a wider peak, and zero padding only interpolates the spectrum. The FFT computes the same numbers by repeatedly splitting the sum into even and odd samples, so the cost grows as $N\log_2N$ instead of $N^2$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Averaging windowed DFTs of segments gives the [[power-spectra|power spectra]] used to analyse noisy measurements.
- Cross-correlating long records via the FFT is how [[correlation|time delays]] are found quickly, including the image correlations of particle image velocimetry.
- Fast convolution with FFTs makes long [[digital-filters|digital filters]] cheap.
- In Python, NumPy's rfft and rfftfreq functions return exactly the bins $0$ to $N/2$ and their frequencies (see [[sci-numpy-arrays]]).
- The FFT is the classic divide-and-conquer algorithm of [[algo-complexity|algorithm analysis]]: halving the problem gives the $\log N$.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sig-dft-bin", "sig-dft-amplitude", "sig-dft-fan"], count: 3, pass: 2 / 3 },
  ],
};
