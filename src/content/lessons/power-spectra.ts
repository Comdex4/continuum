import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "sig-psd-noise-floor",
    conceptId: "power-spectra",
    kind: "standard",
    difficulty: 2,
    context: "white-noise floor of a one-sided PSD",
    generate(rng) {
      const v = rng.pick([
        { what: "A hot-wire anemometer's electronic noise", unit: "m/s", units2: "(m/s)²/Hz", sigmas: [0.02, 0.05, 0.1, 0.2] },
        { what: "A pressure transducer's noise", unit: "Pa", units2: "Pa²/Hz", sigmas: [2, 5, 10] },
      ]);
      const s = rng.pick(v.sigmas);
      const fs = rng.pick([500, 1000, 2000, 5000]);
      const ans = (2 * s * s) / fs;
      return {
        prompt: md`${v.what} is white, with standard deviation ${s} ${v.unit}, and the signal is sampled at ${fs} Hz. What level does it give in the one-sided power spectral density, in ${v.units2}?`,
        answerLabel: `S (${v.units2}) =`,
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`White noise spreads its variance $\sigma^2$ evenly over the band the samples can represent.`, md`A one-sided PSD covers $0$ to $f_s/2$, so $S = \sigma^2/(f_s/2)$.`],
        solution: [md`$S = \dfrac{2\sigma^2}{f_s} = \dfrac{2\times${s}^2}{${fs}} = ${fmt(ans, 3)}$ ${v.units2}.`, md`In decibels that is $10\log_{10}S = ${fmt(10 * Math.log10(ans), 3)}$ dB. Integrating it from 0 to $f_s/2$ gives back $\sigma^2$.`],
        misconceptions: [
          { value: (s * s) / fs, errorType: "assumption" as const, message: "A one-sided spectrum folds the negative frequencies onto the positive ones: S = 2σ²/f_s." },
          { value: (2 * s) / fs, errorType: "conceptual" as const, message: "A PSD is in units² per hertz: use the variance σ², not σ." },
          { value: 2 * s * s * fs, errorType: "algebraic" as const, message: "The variance is spread over f_s/2 hertz: divide by it." },
        ],
      };
    },
  },
  {
    id: "sig-psd-averaging",
    conceptId: "power-spectra",
    kind: "standard",
    difficulty: 2,
    context: "segment averaging: scatter versus resolution",
    generate(rng) {
      if (rng.pick([true, false])) {
        const eps = rng.pick([0.05, 0.1, 0.2, 0.25]);
        const ans = 1 / (eps * eps);
        return {
          prompt: md`A single periodogram of noise scatters by about ±100 % in every bin. How many independent segments must be averaged to bring the scatter down to ±${fmt(eps * 100, 2)} %?`,
          answerLabel: "K =",
          answer: { type: "numeric", value: ans, relTol: 0.001 },
          hints: [md`Averaging $K$ independent estimates divides the standard deviation by $\sqrt K$.`],
          solution: [md`$1/\sqrt K = ${eps}$ gives $K = 1/${eps}^2 = ${fmt(ans, 3)}$ segments.`, "Each segment must still be long enough for the frequency resolution you need, so this sets the total record length."],
          misconceptions: [
            { value: 1 / eps, errorType: "conceptual" as const, message: "The scatter falls as 1/√K, not 1/K, so K = 1/ε²." },
          ],
        };
      }
      const fs = rng.pick([1000, 2000, 5000]);
      const N = rng.pick([16384, 65536, 131072]);
      const K = rng.pick([8, 16, 32, 64]);
      const ans = (fs * K) / N;
      return {
        prompt: md`A record of $N = ${N}$ samples taken at ${fs} Hz is split into ${K} equal segments, whose periodograms are averaged. What is the frequency resolution of the averaged spectrum?`,
        answerLabel: "Δf =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.005 },
        hints: [md`Each segment has $L = N/K$ samples, and its bins are $f_s/L$ apart.`],
        solution: [md`$L = ${N}/${K} = ${N / K}$ samples, so $\Delta f = f_s/L = ${fs}/${N / K} = ${fmt(ans, 4)}$ Hz.`, md`The scatter drops by $\sqrt{${K}} \approx ${fmt(Math.sqrt(K), 3)}$ in exchange for ${K}× coarser bins.`],
        misconceptions: [
          { value: fs / N, errorType: "assumption" as const, message: "Each segment is only N/K samples long, so its bins are f_s/(N/K) apart." },
          { value: fs / K, errorType: "algebraic" as const, message: "The spacing is f_s divided by the segment length L = N/K." },
        ],
      };
    },
  },
  {
    id: "sig-psd-parseval",
    conceptId: "power-spectra",
    kind: "standard",
    difficulty: 2,
    context: "areas under a power spectrum",
    generate(rng) {
      if (rng.pick([true, false])) {
        const P = rng.pick([0.08, 0.18, 0.32, 0.5, 1.28]);
        const ans = Math.sqrt(2 * P);
        return {
          prompt: md`A narrow peak in the one-sided PSD of a velocity signal contains ${P} (m/s)², integrated across the peak. If the peak is a sinusoid, what is its amplitude?`,
          answerLabel: "A =",
          answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
          hints: [md`The area under a PSD is a mean square.`, md`A sinusoid of amplitude $A$ has mean square $A^2/2$.`],
          solution: [md`$A^2/2 = ${P}$, so $A = \sqrt{2\times${P}} = ${fmt(ans, 3)}$ m/s.`, "Reading amplitudes from areas works whatever window or resolution was used; reading them from peak heights does not."],
          misconceptions: [
            { value: Math.sqrt(P), errorType: "algebraic" as const, message: "A sine of amplitude A has mean square A²/2, so A = √(2P)." },
            { value: P, errorType: "conceptual" as const, message: "The area is a mean square: take a square root to get an amplitude." },
          ],
        };
      }
      const S0 = rng.pick([1e-4, 2e-4, 5e-4]);
      const B = rng.pick([200, 500, 800]);
      const ans = Math.sqrt(S0 * B);
      return {
        prompt: md`The one-sided PSD of a velocity fluctuation is roughly flat at $${fmt(S0, 2)}$ (m/s)²/Hz from 0 to ${B} Hz and negligible above. What is the RMS velocity fluctuation?`,
        answerLabel: "u_rms =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [md`$\sigma^2 = \int S\,df$.`],
        solution: [md`$\sigma^2 = ${fmt(S0, 2)}\times${B} = ${fmt(S0 * B, 3)}$ (m/s)², so $u_{\text{rms}} = ${fmt(ans, 3)}$ m/s.`],
        misconceptions: [{ value: S0 * B, errorType: "conceptual" as const, message: "The integral is the variance; the RMS is its square root." }],
      };
    },
  },
  {
    id: "sig-psd-window",
    conceptId: "power-spectra",
    kind: "standard",
    difficulty: 3,
    context: "window corrections and leakage levels",
    generate(rng) {
      if (rng.pick([true, false])) {
        const N = rng.pick([1024, 2048, 4096]);
        const A = rng.pick([0.6, 1.5, 2, 4]);
        const M = (A * N) / 4;
        return {
          prompt: md`A tone that fits a whole number of cycles in the record is analysed with an ${N}-point DFT after a Hann window, $w_n = \tfrac12 - \tfrac12\cos(2\pi n/N)$. Its bin reads $|X_k| = ${M}$. What is the tone's amplitude?`,
          answerLabel: "A =",
          answer: { type: "numeric", value: A, relTol: 0.005 },
          hints: [md`Without a window, $|X_k| = AN/2$.`, md`The Hann window's average value (its coherent gain) is $\tfrac12$, so a windowed tone reads half as much.`],
          solution: [md`$|X_k| = \tfrac12\cdot\dfrac{AN}{2} = \dfrac{AN}{4}$, so $A = 4|X_k|/N = 4\times${M}/${N} = ${fmt(A, 3)}$.`],
          misconceptions: [{ value: (2 * M) / N, errorType: "assumption" as const, message: "The Hann window halves a tone's bin value (coherent gain ½), so A = 4|X_k|/N." }],
        };
      }
      const m = rng.pick([10, 20, 40, 100]);
      const ans = 20 * Math.log10(1 / (Math.PI * m));
      return {
        prompt: md`With a rectangular window, a strong tone lying halfway between bins leaks into a bin $m$ bins away at roughly $1/(\pi m)$ of its amplitude. A weak tone sits ${m} bins from a strong one. Roughly what is the weakest it can be, as an amplitude level in dB relative to the strong tone, and still rise above this leakage?`,
        answerLabel: "level (dB) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Amplitude ratios in decibels: $20\log_{10}(\text{ratio})$.`],
        solution: [md`$20\log_{10}\dfrac{1}{\pi\times${m}} = ${fmt(ans, 3)}$ dB.`, "A Hann window's sidelobes fall much faster (about 18 dB per octave instead of 6), so weak tones that far away become visible."],
        misconceptions: [
          { value: 10 * Math.log10(1 / (Math.PI * m)), errorType: "algebraic" as const, message: "These are amplitude ratios: use 20 log₁₀, not 10 log₁₀." },
          { value: -ans, errorType: "sign" as const, message: "A ratio smaller than 1 is negative in decibels." },
        ],
      };
    },
  },
  {
    id: "sig-psd-db",
    conceptId: "power-spectra",
    kind: "standard",
    difficulty: 1,
    context: "reading decibels on a spectrum",
    generate(rng) {
      if (rng.pick([true, false])) {
        const dB = rng.pick([10, 13, 20, 26, 30, 40]);
        const ans = 10 ** (dB / 10);
        return {
          prompt: md`On a PSD plotted in decibels, a spectral peak stands ${dB} dB above the noise floor. What is the ratio of the PSD values?`,
          answerLabel: "ratio =",
          answer: { type: "numeric", value: ans, relTol: 0.01 },
          hints: [md`A PSD is a power-like quantity (units²/Hz), so $\text{dB} = 10\log_{10}(\text{ratio})$.`],
          solution: [md`$10^{${dB}/10} = ${fmt(ans, 3)}$.`, md`The corresponding amplitude ratio would be $10^{${dB}/20} = ${fmt(10 ** (dB / 20), 3)}$.`],
          misconceptions: [{ value: 10 ** (dB / 20), errorType: "algebraic" as const, message: "For a power quantity such as a PSD, dB = 10 log₁₀(ratio); 20 log₁₀ is for amplitudes." }],
        };
      }
      const r = rng.pick([2, 5, 50, 200, 1000]);
      const ans = 10 * Math.log10(r);
      return {
        prompt: md`The same white noise is sampled ${r} times faster. Its variance is now spread over ${r} times the bandwidth, so the floor of its one-sided PSD, $2\sigma^2/f_s$, drops by a factor of ${r}. How many decibels is that?`,
        answerLabel: "dB =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`PSD ratios convert with $10\log_{10}$.`],
        solution: [md`$10\log_{10}${r} = ${fmt(ans, 3)}$ dB. (Averaging segments, by contrast, leaves the floor's level alone and only steadies it.)`],
        misconceptions: [{ value: 20 * Math.log10(r), errorType: "algebraic" as const, message: "PSD is a power quantity: use 10 log₁₀, not 20 log₁₀." }],
      };
    },
  },
  {
    id: "sig-psd-concept",
    conceptId: "power-spectra",
    kind: "conceptual",
    difficulty: 2,
    context: "periodograms, windows and averaging",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "You record a noisy signal four times longer and compute one periodogram of the whole record. Compared with before, each noise bin is:",
          options: ["Just as scattered, but the bins are four times closer together", "Half as scattered", "Four times less scattered", "Free of scatter"],
          fb: ["Right. A periodogram's scatter doesn't shrink with record length; only averaging or smoothing reduces it.", "That needs four segments averaged, not one long periodogram.", "That would need sixteen segments averaged.", "Every finite record leaves some scatter."],
        },
        {
          prompt: "Why apply a Hann window to each segment before the FFT?",
          options: ["To cut leakage from strong peaks into distant bins, at the cost of a wider main lobe", "To remove the mean", "To increase the frequency resolution", "To reduce the noise floor"],
          fb: ["Right. The taper removes the jump at the segment ends.", "Subtract the mean separately; a window doesn't remove it.", "A window widens the peak: resolution gets slightly worse.", "Windowing doesn't lower the true floor; proper normalisation keeps it where it is."],
        },
        {
          prompt: "Averaging K segments (Bartlett or Welch) trades:",
          options: ["Frequency resolution (bins K times coarser) for lower scatter (about 1/√K)", "Nothing: it's free", "Lower scatter for aliasing", "Amplitude accuracy for phase accuracy"],
          fb: ["Right: shorter segments mean wider bins, but more of them to average.", "Shorter segments give coarser bins.", "Averaging has nothing to do with aliasing.", "Power spectra discard phase altogether."],
        },
        {
          prompt: "Plotted in decibels, white noise appears as:",
          options: ["A flat floor with random scatter, at about 2σ²/f_s", "A peak at f_s/2", "A line falling at 6 dB per octave", "Nothing: noise has no spectrum"],
          fb: ["Right: equal power per hertz at every frequency.", "Noise has no peak; it is spread evenly.", "That slope belongs to a spectrum like 1/f².", "Noise has a spectrum: the floor."],
        },
        {
          prompt: "A spectral peak is to be quoted as precisely as possible. With averaged segments of length L, the bin spacing is f_s/L. The peak frequency is known to about:",
          options: ["±f_s/(2L), unless you interpolate between bins", "±f_s/2", "Exactly", "±1/(record length) whatever L is"],
          fb: ["Right: half a bin either way. Fitting a curve through the top three bins narrows it further.", "f_s/2 is the whole frequency range.", "The peak could be anywhere within its bin.", "The resolution is set by the segment length L, not the whole record."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Resolution comes from the segment length; steadiness comes from the number of segments averaged."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sig-psd-shedding",
    conceptId: "power-spectra",
    kind: "transfer",
    difficulty: 3,
    context: "flow speed from a vortex-shedding peak",
    alsoExercises: ["flow-separation", "dimensional-analysis"],
    generate(rng) {
      const D = rng.pick([0.01, 0.02, 0.025, 0.05]);
      const St = rng.pick([0.2, 0.21]);
      const { fs, L } = rng.pick([{ fs: 1024, L: 1024 }, { fs: 2048, L: 2048 }, { fs: 2048, L: 1024 }, { fs: 4096, L: 4096 }]);
      const df = fs / L;
      const k = Math.round((St * rng.pick([4, 6, 8, 12, 15])) / D / df);
      const f = k * df;
      const ans = (f * D) / St;
      return {
        prompt: md`A hot-wire sits in the wake of a ${fmt(D * 1000, 3)} mm cylinder. Its signal, sampled at ${fs} Hz, is analysed by averaging Hann-windowed segments of ${L} samples. The averaged spectrum peaks in bin ${k} (bins numbered from 0). Taking a Strouhal number of ${St}, estimate the free-stream speed.`,
        answerLabel: "U =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: [md`The peak frequency is $kf_s/L$.`, md`$St = fD/U$, so $U = fD/St$.`],
        solution: [
          md`$f = ${k}\times${fs}/${L} = ${fmt(f, 4)}$ Hz, known to $\pm${fmt(df / 2, 2)}$ Hz.`,
          md`$U = fD/St = ${fmt(f, 4)}\times${D}/${St} = ${fmt(ans, 4)}$ m/s, uncertain by about $\pm${fmt((100 * df) / (2 * f), 2)}$ % from the bin width alone (and more from the uncertainty in $St$).`,
        ],
        misconceptions: [
          { value: f * D * St, errorType: "algebraic" as const, message: "St = fD/U, so U = fD/St: divide by the Strouhal number." },
          { value: f * D, errorType: "conceptual" as const, message: "fD alone isn't a speed estimate: divide by the Strouhal number, St ≈ 0.2." },
          { value: ans / 2, errorType: "conceptual" as const, message: "Bin k of an L-point segment is at k·f_s/L, not k·f_s/(2L)." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "power-spectra",
  minutes: 50,
  objective: "Estimate the power spectrum of a noisy measured signal: choose a window, trade resolution for steadiness by averaging segments, and pick out a dominant frequency such as a vortex-shedding peak with its uncertainty.",
  stages: [
    {
      kind: "motivation",
      title: "Finding the frequency hidden in noise",
      body: md`Measured signals are mostly noise. A hot-wire behind a cylinder records turbulence, electronic noise and, somewhere in there, the vortex-shedding oscillation you care about; an accelerometer on a bridge records traffic, wind and the bridge's own resonances. The power spectrum shows where a signal's variance lives in frequency, and peaks stand out even when they are invisible in the time trace. But a naive FFT of a noisy record gives a spectrum that is itself noisy, however long the record. Windowing, averaging and normalising properly turn a spiky mess into a measurement with error bars.`,
    },
    {
      kind: "intuition",
      title: "Spreading the variance over frequency",
      body: md`The variance of a signal, its mean square fluctuation, is a single number. The power spectral density says how that variance is shared out among frequencies: the area under it between two frequencies is the variance contributed by that band. A sine of amplitude $A$ puts $A^2/2$ into a narrow spike at its frequency; white noise spreads its variance evenly, a flat floor.

Now the catch. Each bin of a single periodogram is a random quantity: for noise, it scatters about its true value by as much as the value itself. A longer record gives more, narrower bins, each just as scattered. Only averaging several independent estimates, for example from separate segments of the record, makes each bin steadier.`,
      question: {
        type: "choice",
        prompt: "Averaging the periodograms of 25 independent segments reduces the scatter of each noise bin from about ±100 % to about:",
        options: ["±20 %", "±4 %", "±50 %", "±100 %: averaging doesn't help"],
        explanation: "Averaging K independent estimates divides the standard deviation by √K = 5.",
      },
    },
    {
      kind: "formal",
      title: "PSD, periodogram, windows and averaging",
      body: md`**Power spectral density.** For a stationary signal with its mean removed, the one-sided PSD $S(f)$, in units² per hertz, distributes the variance over frequency:
$$\sigma^2 = \int_0^{f_s/2} S(f)\,df.$$
A sinusoid of amplitude $A$ contributes $A^2/2$ in a narrow peak; white noise of variance $\sigma^2$ gives a flat floor at $S = 2\sigma^2/f_s$.

**Periodogram.** From $N$ samples multiplied by a window $w_n$, with DFT $X_k$,
$$\hat S_k = \frac{2\,|X_k|^2}{f_s\sum_n w_n^2},\qquad f_k = k\,\frac{f_s}{N}$$
(no factor 2 at $k = 0$ or $k = N/2$). Summing $\hat S_k\,\Delta f$ over the bins gives back the record's mean square (exactly, for the rectangular window): Parseval's theorem.

**Its weakness.** For noise, each bin of one periodogram scatters about its true value with a standard deviation equal to that value, however long the record: more data buys finer bins, not steadier ones.

**Averaging (Bartlett, Welch).** Cut the record into $K$ segments of $L = N/K$ samples, compute a windowed periodogram of each and average them. The scatter falls to about $1/\sqrt K$ of the mean, the [[normal-distribution|standard error]] of an average, but the resolution coarsens to $\Delta f = f_s/L$. Welch's method overlaps the segments, typically by 50 %, to reuse data the window tapers away.

**Windows.** Rectangular: the narrowest peak (main lobe two bins wide) but sidelobes only 13 dB down, falling slowly. Hann: main lobe four bins wide, sidelobes 31 dB down and falling fast. Use Hann (or similar) whenever a strong peak might hide a weak one, and correct peak amplitudes for its coherent gain of ½.

**Practice.** Remove the mean (and any trend) first; choose $L$ for the resolution you need; average as many segments as the record allows; quote a peak frequency to $\pm\Delta f/2$, or interpolate between bins; plot $10\log_{10}S$ in decibels to see peaks and floor together.`,
    },
    {
      kind: "visualize",
      title: "The spectrum analyser",
      simId: "spectrum-analyser",
      params: { f1: 87.3, sigma: 0.3, tone2: 0, win: 0, K: 1 },
      intro: md`A 16 s hot-wire record behind a cylinder, sampled at 1 kHz: a 10 m/s mean flow, a 1 m/s shedding oscillation at 87.3 Hz and broadband noise. The top strip shows a quarter of a second of it; below is its PSD in decibels, with the theoretical noise floor dashed. It starts as a single periodogram of the whole record.`,
      prediction: {
        type: "choice",
        prompt: "You split the record into 16 segments and average their spectra. Compared with one long periodogram, the result will be:",
        options: ["Smoother (scatter about ±25 % instead of ±100 %), with bins 16 times wider", "Identical", "Noisier", "Sharper peaks with the same scatter"],
        explanation: "1/√16 = 0.25, and Δf = f_s/L grows from 0.06 Hz to 0.98 Hz.",
      },
      explore: md`Step $K$ through 1, 4, 16 and 64 and watch the floor tighten around the dashed theoretical level while the peak broadens. Turn the noise down to 0.01 and compare windows with $K = 1$: with the rectangular window the shedding tone has broad skirts of leakage, and with Hann they vanish. Now switch on the weak tone at −60 dB, 12 Hz above the peak: it is buried in the rectangular window's leakage but stands out with Hann. Raise $K$ and watch it sink back into the floor as the bins widen. Finally read the Strouhal number at the peak.`,
    },
    {
      kind: "worked",
      title: "Worked example: a shedding frequency from a noisy record",
      problem: md`A hot-wire 5 diameters behind a 15 mm cylinder in a 5 m/s air stream is sampled at 2 kHz for 60 s ($N = 120\,000$ samples). Plan the spectral analysis and estimate the Strouhal number from the peak.`,
      steps: [
        { label: "Resolution", body: md`Aim for $\Delta f \approx 1$ Hz: segments of $L = 2048$ samples give $\Delta f = 2000/2048 = 0.977$ Hz.` },
        { label: "Averaging", body: md`$K = \lfloor 120\,000/2048\rfloor = 58$ segments, so each noise bin scatters by about $1/\sqrt{58} \approx 13$ %, roughly ±0.6 dB instead of ±100 % for a single periodogram. Overlapping them by 50 % (Welch) roughly doubles the number of segments and steadies the estimate further.` },
        { label: "Window and mean", body: md`Subtract each segment's mean (the 5 m/s would otherwise dominate the low bins) and apply a Hann window so the strong shedding peak doesn't leak across the spectrum.` },
        { label: "Peak and Strouhal number", body: md`The averaged PSD peaks in bin 68: $f = 68\times0.977 = 66.4$ Hz, $\pm0.5$ Hz. Then $St = fD/U = 66.4\times0.015/5 = 0.199$, as expected for a cylinder at $Re = UD/\nu = 5\times0.015/(1.5\times10^{-5}) = 5000$.` },
      ],
      takeaway: "Pick the segment length for the resolution you need, then average as many segments as the record allows; window them, remove the mean, and quote the peak with its ±Δf/2.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sig-psd-noise-floor" },
    { kind: "independent", title: "On your own", templateIds: ["sig-psd-averaging", "sig-psd-parseval", "sig-psd-window", "sig-psd-db", "sig-psd-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how to estimate the power spectrum of a noisy measured signal and find a dominant frequency in it: what the PSD means, why one periodogram isn't enough, and what windows and averaging do.",
      keyIdeas: ["The PSD distributes variance over frequency; its area is the mean square", "A tone of amplitude A carries A²/2; white noise sits at 2σ²/f_s", "One periodogram scatters by ±100 % however long the record", "Averaging K segments: scatter ~1/√K, resolution f_s/L", "Windows trade main-lobe width for low leakage (Hann vs rectangular)", "Remove the mean; quote the peak to ±Δf/2; plot in dB"],
      modelAnswer: md`The power spectral density shows how a signal's variance is spread over frequency: integrating it over a band gives that band's contribution to the mean square, so a sinusoid of amplitude $A$ appears as a peak of area $A^2/2$ and white noise as a flat floor at $2\sigma^2/f_s$. It is estimated from the squared magnitude of the DFT, normalised by the sampling rate and the window. A single periodogram is a poor estimate for noise: each bin scatters by about as much as its own value, and a longer record only makes the bins narrower. So the record is cut into $K$ segments, each is windowed and transformed, and the periodograms are averaged, which reduces the scatter to about $1/\sqrt K$ at the cost of a coarser resolution $f_s/L$. A Hann window suppresses leakage from strong peaks at the cost of a wider main lobe. After removing the mean, the dominant frequency is read from the highest bin and quoted to within half a bin.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- In [[turbulence-intro|turbulence]], the averaged spectrum of a hot-wire signal shows the −5/3 inertial range and where dissipation cuts it off.
- Peaks in the spectra of structural vibrations are [[forced-oscillations|resonances]]; their width gives the damping.
- A shedding peak gives the Strouhal number behind [[flow-separation|separated bluff-body flows]].
- The inverse transform of a PSD is the autocorrelation (the Wiener–Khinchin theorem), the bridge to [[correlation]].
- A spectrum is a measurement: its scatter and resolution belong in the [[measurement-uncertainty|uncertainty]] you report.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sig-psd-noise-floor", "sig-psd-averaging", "sig-psd-shedding"], count: 3, pass: 2 / 3 },
  ],
};
