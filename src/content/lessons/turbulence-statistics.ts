import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const sig4 = (v: number) => Number(v.toPrecision(4));

export const templates: ProblemTemplate[] = [
  {
    id: "tstat-moments",
    conceptId: "turbulence-statistics",
    kind: "standard",
    difficulty: 1,
    context: "skewness or flatness from central moments",
    generate(rng) {
      const up = rng.pick([0.4, 0.6, 0.8, 1.2]);
      const askS = rng.next() < 0.5;
      const m2 = sig4(up * up);
      if (askS) {
        const S0 = rng.pick([-0.6, -0.3, 0.4, 0.8]);
        const m3 = sig4(S0 * up ** 3);
        const S = m3 / m2 ** 1.5;
        return {
          prompt: md`A long velocity record has variance $\overline{u'^2} = ${m2}$ m²/s² and third central moment $\overline{u'^3} = ${m3}$ m³/s³. What is its skewness?`,
          answerLabel: "S =",
          answer: { type: "numeric", value: S, relTol: 0.01 },
          hints: [md`Skewness is the third moment made dimensionless by the rms cubed: $S = \overline{u'^3}/\left(\overline{u'^2}\right)^{3/2}$.`, md`$\left(\overline{u'^2}\right)^{3/2} = u'^3$ with $u' = \sqrt{${m2}}$.`],
          solution: [
            md`$u' = \sqrt{${m2}} = ${fmt(Math.sqrt(m2), 4)}$ m/s, so $u'^3 = ${fmt(m2 ** 1.5, 4)}$ m³/s³.`,
            md`$S = ${m3}/${fmt(m2 ** 1.5, 4)} = ${fmt(S, 3)}$.`,
            S < 0
              ? "Negative skewness: excursions below the mean are rarer but larger than those above it, as on the high-speed side of a shear layer where slow fluid is occasionally swept in."
              : "Positive skewness: rare, strong excursions above the mean, as on the low-speed side of a shear layer where fast fluid occasionally intrudes. A Gaussian signal has S = 0.",
          ],
          misconceptions: [{ value: m3 / m2, errorType: "algebraic", message: "Dividing by the variance leaves units of m/s. Divide by the variance to the power 3/2 (the rms cubed) so the skewness is dimensionless." }],
        };
      }
      const F0 = rng.pick([3.2, 3.8, 4.5, 6]);
      const m4 = sig4(F0 * up ** 4);
      const F = m4 / (m2 * m2);
      return {
        prompt: md`A long velocity record has variance $\overline{u'^2} = ${m2}$ m²/s² and fourth central moment $\overline{u'^4} = ${m4}$ m⁴/s⁴. What is its flatness (kurtosis) factor?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: F, relTol: 0.01 },
        hints: [md`Flatness is $F = \overline{u'^4}/\left(\overline{u'^2}\right)^2$.`, "Square the variance, then divide."],
        solution: [
          md`$\left(\overline{u'^2}\right)^2 = ${m2}^2 = ${fmt(m2 * m2, 4)}$ m⁴/s⁴.`,
          md`$F = ${m4}/${fmt(m2 * m2, 4)} = ${fmt(F, 3)}$.`,
          `A Gaussian signal has F = 3. ${F > 3.5 ? "This record's tails are much heavier: rare, violent events, the intermittency typical of velocity derivatives or of the edge of a jet where the signal switches between turbulent and quiet fluid." : "This record is close to Gaussian, as velocity itself usually is in fully turbulent flow."}`,
        ],
        misconceptions: [
          { value: m4 / m2, errorType: "algebraic", message: "Divide by the variance squared, not the variance, so that the flatness is dimensionless." },
          { value: F - 3, errorType: "conceptual", message: "That is the excess kurtosis F − 3. The flatness factor itself is F, which is 3 for a Gaussian." },
        ],
      };
    },
  },
  {
    id: "tstat-integral-scale",
    conceptId: "turbulence-statistics",
    kind: "standard",
    difficulty: 2,
    context: "integral length scale from an autocorrelation and Taylor's hypothesis",
    generate(rng) {
      const tau1 = rng.pick([2, 3, 5, 8]);
      const r = rng.pick([0.35, 0.5, 0.6, 0.7]);
      const U = rng.pick([5, 8, 12, 20]);
      const TI = -tau1 / 1000 / Math.log(r);
      const L = U * TI;
      return {
        prompt: md`A hot wire in grid turbulence, mean speed ${U} m/s, gives an autocorrelation that is well fitted by $\rho(\tau) = e^{-\tau/T_I}$. At a lag of ${tau1} ms it has fallen to ${r}. Using Taylor's frozen-turbulence hypothesis, what is the integral length scale $L = \bar U T_I$?`,
        answerLabel: "L =",
        answer: { type: "numeric", value: L, unit: "m", relTol: 0.02 },
        hints: [md`For $\rho = e^{-\tau/T_I}$, the integral $\int_0^\infty\rho\,d\tau$ is exactly $T_I$, and $T_I = -\tau/\ln\rho(\tau)$.`, md`Then convert the time scale to a length with the mean speed: $L = \bar U T_I$.`],
        solution: [
          md`$T_I = -\dfrac{${tau1}\ \text{ms}}{\ln ${r}} = ${fmt(TI * 1000, 3)}$ ms.`,
          md`$L = ${U}\times ${fmt(TI, 3)} = ${fmt(L, 3)}$ m.`,
          "Taylor's hypothesis treats the eddies as a frozen pattern swept past the probe at the mean speed. It is good when the turbulence intensity is low (a few per cent here); it fails in strong shear and where u′/U is large.",
        ],
        misconceptions: [
          { value: (-tau1 / 1000 / Math.log10(r)) * U, errorType: "algebraic", message: "Use the natural logarithm: ρ = e^(−τ/T_I) gives T_I = −τ/ln ρ." },
          { value: TI, errorType: "conceptual", message: "That is the integral time scale. Taylor's hypothesis turns it into a length: multiply by the mean speed." },
          { value: (U * tau1) / 1000, errorType: "conceptual", message: "The lag at which you read ρ is not the integral scale; it is only equal to T_I where ρ has fallen to 1/e ≈ 0.37." },
        ],
      };
    },
  },
  {
    id: "tstat-record-length",
    conceptId: "turbulence-statistics",
    kind: "standard",
    difficulty: 3,
    context: "record length needed for a converged mean",
    generate(rng) {
      const Tu = rng.pick([0.05, 0.1, 0.15, 0.2]);
      const d = rng.pick([0.5, 1, 2]);
      const TIms = rng.pick([2, 5, 10, 20]);
      const T = 2 * (TIms / 1000) * ((1.96 * Tu) / (d / 100)) ** 2;
      return {
        prompt: md`In a flow with turbulence intensity ${Tu * 100}% and integral time scale ${TIms} ms, how long must a velocity record be for its time-averaged mean to lie within ±${d}% of the true mean with 95% confidence?`,
        answerLabel: "T =",
        answer: { type: "numeric", value: T, unit: "s", relTol: 0.02 },
        hints: [
          md`A record of length $T$ holds about $N = T/(2T_I)$ independent samples, so the standard error of its mean is $u'\sqrt{2T_I/T}$.`,
          md`Set $1.96\,u'\sqrt{2T_I/T} = \delta\,\bar U$ and solve: $T = 2T_I\left(\dfrac{1.96\,Tu}{\delta}\right)^2$.`,
        ],
        solution: [
          md`Standard error of the mean: $\sigma_{\bar u} = u'\sqrt{2T_I/T}$. Requiring $1.96\,\sigma_{\bar u} = ${d / 100}\,\bar U$ gives $T = 2T_I\left(\dfrac{1.96\times ${Tu}}{${d / 100}}\right)^2$.`,
          md`$T = 2\times ${TIms / 1000}\times ${fmt(((1.96 * Tu) / (d / 100)) ** 2, 4)} = ${fmt(T, 3)}$ s.`,
          md`That is about ${fmt(T / (2 * (TIms / 1000)), 3)} independent samples. Sampling faster does not help: samples closer together than about $2T_I$ repeat the same eddies.`,
        ],
        misconceptions: [
          { value: T / 2, errorType: "algebraic", message: "Each independent sample takes about 2T_I, not T_I: the variance of a time average is 2T_I u′²/T." },
          { value: T / 1.96 ** 2, errorType: "conceptual", message: "That gives one standard error (68% confidence). For 95% the half-width is 1.96 standard errors." },
        ],
      };
    },
  },
  {
    id: "tstat-independent-samples",
    conceptId: "turbulence-statistics",
    kind: "standard",
    difficulty: 2,
    context: "confidence interval of a mean from a correlated record",
    generate(rng) {
      const fs = rng.pick([5, 10, 20]);
      const T = rng.pick([5, 10, 30, 60]);
      const TIms = rng.pick([3, 5, 10, 25]);
      const up = rng.pick([0.3, 0.5, 0.8, 1.5]);
      const Neff = T / (2 * (TIms / 1000));
      const half = 1.96 * up * Math.sqrt((2 * TIms) / 1000 / T);
      const naive = (1.96 * up) / Math.sqrt(fs * 1000 * T);
      return {
        prompt: md`A hot wire samples at ${fs} kHz for ${T} s in a flow with $u' = ${up}$ m/s and integral time scale ${TIms} ms. What is the 95% confidence half-width of the measured mean velocity?`,
        answerLabel: "± ",
        answer: { type: "numeric", value: half, unit: "m/s", relTol: 0.02 },
        hints: [md`The samples are not independent. Count independent samples as $N = T/(2T_I)$.`, md`Half-width $= 1.96\,u'/\sqrt N$.`],
        solution: [
          md`$N = ${T}/(2\times ${TIms / 1000}) = ${fmt(Neff, 4)}$ independent samples (out of ${fmt(fs * 1000 * T, 3)} recorded).`,
          md`Half-width $= 1.96\times ${up}/\sqrt{${fmt(Neff, 4)}} = ${fmt(half, 3)}$ m/s.`,
          md`Treating every sample as independent would claim ±${fmt(naive, 2)} m/s, ${fmt(half / naive, 2)} times too optimistic.`,
        ],
        misconceptions: [
          { value: naive, errorType: "assumption", message: "Consecutive samples see the same eddies, so they are not independent. Only about T/(2T_I) of them count." },
          { value: 1.96 * up * Math.sqrt(TIms / 1000 / T), errorType: "algebraic", message: "An independent sample takes about 2T_I, not T_I, so N = T/(2T_I)." },
          { value: half / 1.96, errorType: "conceptual", message: "That is one standard error. The 95% half-width is 1.96 standard errors." },
        ],
      };
    },
  },
  {
    id: "tstat-concept",
    conceptId: "turbulence-statistics",
    kind: "conceptual",
    difficulty: 2,
    context: "averages, moments and Taylor's hypothesis",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "When can a time average from one probe replace the ensemble average over many repetitions of an experiment?",
          options: ["When the flow is statistically stationary and the record spans many integral time scales", "Always, because both are averages of the same velocity", "Only when the flow is laminar", "When the sampling rate exceeds twice the highest frequency"],
          fb: ["Right. That is the ergodic assumption; it fails for flows that start, stop or drift, which need ensemble or phase averages.", "Not in a flow that changes in time, such as a starting jet or a pulsating flow: there only an ensemble average is meaningful.", "In laminar steady flow there is nothing to average; the question is about turbulence.", "Sampling rate sets the spectrum's range, not whether time and ensemble averages agree."],
        },
        {
          prompt: "Using Reynolds decomposition u = Ū + u′, v = V̄ + v′, which statement is true?",
          options: ["The mean of u′ is zero, but the mean of u′v′ generally is not", "The means of u′ and of u′v′ are both zero", "u′ is always smaller than Ū", "The mean of u′² is zero"],
          fb: ["Right. The correlation of fluctuations survives averaging; −ρ u′v′ is the Reynolds shear stress.", "Products of fluctuations need not average to zero; if they did there would be no Reynolds stresses.", "Fluctuations can exceed the mean, for example near a separation point.", "u′² is never negative; its mean is the variance."],
        },
        {
          prompt: "Taylor's frozen-turbulence hypothesis converts a time signal at a probe into a spatial one. It is most trustworthy when:",
          options: ["The turbulence intensity is low and the eddies change little while they are swept past", "The flow is very turbulent, so the eddies move fast", "The mean velocity is zero", "The probe samples very fast"],
          fb: ["Right. It assumes x = Ū t; with u′/Ū above about 0.1–0.2, or in strong shear, eddies of different sizes travel at different speeds and evolve on the way.", "High intensity is exactly where it fails.", "With no mean velocity there is nothing to sweep the pattern past the probe.", "Sampling speed doesn't make the pattern frozen."],
        },
        {
          prompt: "From the same record, which statistic converges most slowly as the record grows?",
          options: ["The flatness (fourth moment)", "The mean", "The variance", "They all converge equally fast"],
          fb: ["Right. Its estimate is dominated by rare large excursions; for a Gaussian signal its scatter is about √24 times larger than that of the mean for the same number of independent samples.", "The mean converges fastest, with scatter u′/√N.", "The variance converges faster than the higher moments.", "Higher moments weight rare events heavily, so they need longer records."],
        },
        {
          prompt: "An autocorrelation ρ(τ) is measured from a hot-wire record. The integral time scale is:",
          options: ["The area under ρ(τ), usually integrated to its first zero crossing", "The lag at which ρ first reaches zero", "The value of ρ at a lag of one sample", "The period of the strongest peak in the spectrum"],
          fb: ["Right. Integrating noisy ρ far beyond the first zero adds scatter rather than information, hence the usual cut-off.", "The zero crossing is usually two or three times longer than T_I.", "That only says how smooth the signal is at the sampling interval.", "Broadband turbulence has no single period; T_I is related to the spectrum's level at zero frequency, S(0) = 4u′²T_I."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what each average or moment is built from, and which samples carry independent information."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "tstat-wind-transfer",
    conceptId: "turbulence-statistics",
    kind: "transfer",
    difficulty: 3,
    context: "averaging time for wind measured on a meteorological mast",
    alsoExercises: ["measurement-uncertainty", "normal-distribution"],
    generate(rng) {
      const U = rng.pick([6, 8, 10, 12]);
      const Tu = rng.pick([0.1, 0.12, 0.15]);
      const L = rng.pick([60, 100, 150]);
      const d = rng.pick([1, 2, 3]);
      const TI = L / U;
      const Tmin = (2 * TI * ((1.96 * Tu) / (d / 100)) ** 2) / 60;
      return {
        prompt: md`A cup anemometer on a mast at a wind-farm site reads a mean wind of ${U} m/s with turbulence intensity ${Tu * 100}%. The longitudinal integral length scale of the atmospheric turbulence there is about ${L} m. Assuming the wind is statistically steady and Taylor's hypothesis holds, how many minutes of data give a mean within ±${d}% at 95% confidence?`,
        answerLabel: "T =",
        answer: { type: "numeric", value: Tmin, unit: "minute", relTol: 0.02 },
        hints: [md`Convert the length scale to a time scale with Taylor's hypothesis: $T_I = L/\bar U$.`, md`Then $T = 2T_I\left(1.96\,Tu/\delta\right)^2$.`],
        solution: [
          md`$T_I = ${L}/${U} = ${fmt(TI, 3)}$ s.`,
          md`$T = 2\times ${fmt(TI, 3)}\times\left(\dfrac{1.96\times ${Tu}}{${d / 100}}\right)^2 = ${fmt(Tmin * 60, 3)}$ s $= ${fmt(Tmin, 3)}$ min.`,
          `Wind-energy practice averages over 10 minutes, a compromise: longer averages converge better, but over an hour or more the wind is no longer statistically steady (weather and the daily cycle change it), and the stationarity this calculation assumes breaks down. ${Tmin > 10 ? "Here a single 10-minute mean is less precise than asked, so many 10-minute means are binned and averaged." : "Here a 10-minute mean already meets the target."}`,
        ],
        misconceptions: [
          { value: Tmin / 2, errorType: "algebraic", message: "An independent sample takes about 2T_I: the variance of a time average is 2T_I u′²/T." },
          { value: (2 * L * ((1.96 * Tu) / (d / 100)) ** 2) / 60, errorType: "unit", message: "The length scale has to become a time scale first: T_I = L/Ū." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "turbulence-statistics",
  minutes: 50,
  objective: "Describe a turbulent signal by its mean, RMS, skewness, flatness and autocorrelation, find its integral scales with Taylor's hypothesis, and work out how long a record must be for a converged statistic.",
  stages: [
    {
      kind: "motivation",
      title: "Why turbulence is described by statistics",
      body: md`Run the same wind-tunnel experiment twice and the velocity at a point will never repeat: [[turbulence-intro|turbulence]] is chaotic, and tiny differences grow. Yet the *mean* velocity, the *size* of the fluctuations and how long they stay correlated come out the same every time. Those statistics are what engineers design with, what [[rans-modeling|RANS models]] predict and what experiments report. Using them well means knowing what each one measures, what assumptions turn one probe's time signal into them, and how long you must record before they stop changing.`,
    },
    {
      kind: "intuition",
      title: "Mean, size, shape and memory",
      body: md`Picture a hot-wire trace: a wiggly line around a steady level.

- The **mean** is the steady level, and the **RMS** $u'$ is the typical size of the wiggles.
- The **skewness** says whether big excursions go up or down more often; the **flatness** says how often rare, violent excursions happen compared with a bell curve.
- The **autocorrelation** says how long the signal *remembers* itself: if it is above the mean now, is it still above a moment later? The time over which that memory lasts is the **integral time scale**, roughly the time a large eddy takes to pass.

Memory is why long records matter. Samples taken within one integral time of each other repeat the same eddy, so a million samples in a short record can hold only a handful of independent pieces of information.`,
      question: {
        type: "choice",
        prompt: "Two records of the same flow are equally long in seconds. One is sampled at 1 kHz, the other at 50 kHz. Whose mean is more precise?",
        options: ["About the same: precision depends on record length in integral time scales, not on the number of samples", "The 50 kHz record, by a factor of √50", "The 1 kHz record, because it has less noise", "Neither has a meaningful mean"],
        explanation: "Once samples are closer together than about two integral time scales, extra samples repeat the same eddies. Only a longer record adds independent information.",
      },
    },
    {
      kind: "formal",
      title: "Averages, moments, correlations and convergence",
      body: md`**Reynolds decomposition.** $u(\mathbf x, t) = \langle u\rangle + u'$, where $\langle\cdot\rangle$ is the **ensemble average** over many realisations of the same experiment, so $\langle u'\rangle = 0$, although products such as $\langle u'v'\rangle$ need not vanish. In a **statistically stationary** flow the time average $\bar u = \frac1T\int_0^T u\,dt$ converges to the ensemble average as $T\to\infty$ (the ergodic assumption). For flows that start, stop or pulsate, use ensemble or phase averages instead.

**Moments.** RMS $u' = \langle u'^2\rangle^{1/2}$; turbulence intensity $Tu = u'/\bar U$;
$$S = \frac{\langle u'^3\rangle}{u'^3}, \qquad F = \frac{\langle u'^4\rangle}{u'^4}.$$
A Gaussian has $S = 0$, $F = 3$ ([[normal-distribution]]). Velocity in fully developed turbulence is nearly Gaussian; velocity *derivatives* are not (typically $S \approx -0.4$ to $-0.5$ and $F$ from about 4 upward, growing with Reynolds number), a sign of intermittency.

**Correlations.** The two-point correlation $R_{11}(r) = \langle u'(x)u'(x + r)\rangle$ and the [[correlation|autocorrelation]] $\rho(\tau) = \langle u'(t)u'(t + \tau)\rangle/u'^2$ define the **integral scales**
$$L_{11} = \int_0^\infty \frac{R_{11}(r)}{u'^2}\,dr, \qquad T_I = \int_0^\infty \rho(\tau)\,d\tau,$$
in practice integrated to the first zero crossing. $T_I$ is tied to the spectrum: $S(0) = 4u'^2T_I$ for a one-sided spectrum.

**Taylor's frozen-turbulence hypothesis.** If the eddies change little while they are carried past a probe, then $x = \bar U t$, so $L_{11} \approx \bar U T_I$ and a frequency $f$ maps to a wavenumber $\kappa_1 = 2\pi f/\bar U$. It is reasonable for $Tu$ below about 0.1 and away from strong shear.

**Convergence.** For a record of length $T \gg T_I$, the variance of the time-averaged mean is
$$\sigma_{\bar u}^2 \approx \frac{2T_I}{T}\,u'^2,$$
as if the record held $N = T/(2T_I)$ independent samples. The 95% interval is $\pm1.96\,\sigma_{\bar u}$ ([[measurement-uncertainty]]), so a target $\pm\delta\bar U$ needs $T = 2T_I(1.96\,Tu/\delta)^2$. Higher moments converge more slowly: for a Gaussian signal the scatter of the variance, skewness and flatness scales like $\sqrt{2/N}$, $\sqrt{6/N}$ and $\sqrt{24/N}$ times their natural size, with $N$ counted using integrals of $\rho^2$, $\rho^3$, $\rho^4$ in place of $\rho$.`,
    },
    {
      kind: "visualize",
      title: "Watching statistics converge",
      simId: "synthetic-turbulent-signal",
      params: { logT: 2, view: 0, probe: 0, fs: 0, noise: 0, seed: 1 },
      intro: md`This record is **synthetic**: Gaussian noise filtered to a stated von Kármán spectrum with integral time scale $T_I = 1$, so its true statistics are known exactly ($\bar U = 10$ m/s, $u' = 1$ m/s, $S = 0$, $F = 3$). The readouts estimate them from the first $T$ of the record, with the scatter expected from the theory above.`,
      prediction: {
        type: "choice",
        prompt: "You lengthen the record from 4 T_I to 1024 T_I, 256 times longer. The scatter of the measured mean shrinks by about:",
        options: ["16 times (√256)", "256 times", "4 times", "It does not shrink: the sampling rate is unchanged"],
        explanation: "The standard error falls as 1/√T: 256 times the record gives 16 times less scatter.",
      },
      explore: md`In *Convergence*, follow the running mean and running RMS against averaging time on a log axis: both wander outside the ±2σ envelope rarely and settle only after hundreds of $T_I$. Try other realisations: short-record values differ wildly, long-record values agree. Compare the skewness and flatness readouts with their (larger) expected scatter. In *Autocorrelation*, see the measured $\rho(\tau)$ approach the true one as $T$ grows, and how noisy the integral-scale estimate is for short records.`,
    },
    {
      kind: "worked",
      title: "Worked example: how good is a ten-second record?",
      problem: md`A hot wire in a wind tunnel samples at 20 kHz for 10 s. The mean speed is 12 m/s, $u' = 0.6$ m/s, and the autocorrelation falls as $e^{-\tau/T_I}$, reaching $1/e$ at 4 ms (illustrative numbers). Find the integral length scale, the number of independent samples, and the 95% uncertainty of the mean and of $u'$.`,
      steps: [
        { label: "Integral scales", body: md`For an exponential, $T_I = \int_0^\infty e^{-\tau/T_I}d\tau$ is the $1/e$ lag: $T_I = 4$ ms. By Taylor's hypothesis ($Tu = 5\%$, so reasonable) $L = \bar U T_I = 12\times0.004 = 0.048$ m.` },
        { label: "Independent samples", body: md`$N = T/(2T_I) = 10/0.008 = 1250$, against $200\,000$ recorded samples.` },
        { label: "Mean", body: md`$\sigma_{\bar u} = u'/\sqrt N = 0.6/\sqrt{1250} = 0.017$ m/s, so the 95% interval is $\pm0.033$ m/s, $\pm0.28\%$ of the mean.` },
        { label: "RMS", body: md`For a Gaussian signal the relative standard error of $u'$ is $\sqrt{I_2/T}$ with $I_2 = \int_0^\infty\rho^2d\tau = T_I/2 = 2$ ms for an exponential: $\sqrt{0.002/10} = 1.4\%$, so $\pm2.8\%$ at 95%.` },
      ],
      takeaway: "Count independent samples, not recorded samples: T/(2T_I). The mean converges fastest; RMS, skewness and flatness need progressively longer records.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "tstat-integral-scale" },
    { kind: "independent", title: "On your own", templateIds: ["tstat-moments", "tstat-independent-samples", "tstat-record-length", "tstat-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a turbulent velocity signal is described statistically, how its integral scales are found, and how long it must be recorded for a converged mean.",
      keyIdeas: [
        "Reynolds decomposition u = ⟨u⟩ + u′, ⟨u′⟩ = 0 but ⟨u′v′⟩ ≠ 0",
        "Time average equals ensemble average only for stationary flow and long records (ergodicity)",
        "RMS, Tu = u′/Ū, skewness S and flatness F; Gaussian S = 0, F = 3",
        "Autocorrelation ρ(τ); integral time scale T_I = ∫ρ dτ to the first zero",
        "Taylor's hypothesis L = Ū T_I, κ = 2πf/Ū, valid for low Tu",
        "Independent samples N = T/(2T_I); σ of mean = u′√(2T_I/T)",
        "Higher moments converge more slowly",
      ],
      modelAnswer: md`Each velocity component is split into a mean and a fluctuation, $u = \langle u\rangle + u'$, where the mean is strictly an ensemble average; the fluctuation averages to zero, but products such as $\langle u'v'\rangle$ do not. In a statistically stationary flow a long time average at one probe equals the ensemble average. The fluctuations are described by their RMS $u'$ and the intensity $u'/\bar U$, and their shape by the skewness and flatness, which are 0 and 3 for a Gaussian. The autocorrelation $\rho(\tau)$ measures how long the signal remembers itself; its integral, usually taken to the first zero crossing, is the integral time scale $T_I$, and Taylor's frozen-turbulence hypothesis turns it into a length $L = \bar U T_I$, provided the intensity is low. Because samples within about $2T_I$ repeat the same eddies, a record of length $T$ holds about $T/(2T_I)$ independent samples, the standard error of the mean is $u'\sqrt{2T_I/T}$, and a mean within $\pm\delta$ at 95% needs $T = 2T_I(1.96\,Tu/\delta)^2$. Variance, skewness and flatness need longer records still.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[turbulent-energy-spectrum|The energy spectrum]] is the Fourier counterpart of the autocorrelation; its level at zero frequency is fixed by $T_I$.
- [[turbulence-measurement|Measuring turbulence]] uses these convergence rules to set record lengths and PIV snapshot counts.
- RANS inlet conditions need $Tu$ and a length scale, both measured this way ([[rans-modeling]]).
- Wind-energy and building-code wind loads are built on 10-minute means, turbulence intensities and integral scales of atmospheric turbulence.
- The same counting of independent samples applies to any correlated time series, from CFD monitor points to climate records.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["tstat-integral-scale", "tstat-record-length", "tstat-wind-transfer"], count: 3, pass: 2 / 3 },
  ],
};
