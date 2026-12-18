import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const NU_AIR = 1.5e-5;
/** One-dimensional Kolmogorov constant (empirical, about 0.5 ± 0.05). */
const C1 = 0.49;

export const templates: ProblemTemplate[] = [
  {
    id: "tmeas-sampling-rate",
    conceptId: "turbulence-measurement",
    kind: "standard",
    difficulty: 2,
    context: "sampling rate needed to reach the Kolmogorov frequency",
    generate(rng) {
      const U = rng.pick([5, 10, 20, 30]);
      const eps = rng.pick([1, 10, 50, 200]);
      const eta = (NU_AIR ** 3 / eps) ** 0.25;
      const fEta = U / (2 * Math.PI * eta);
      const fs = 2 * fEta;
      return {
        prompt: md`A hot wire measures turbulence in air ($\nu = 1.5\times10^{-5}$ m²/s) convected at ${U} m/s, with $\varepsilon = ${eps}$ W/kg. Using Taylor's hypothesis, eddies of size $\eta$ correspond to the frequency $f_\eta = \bar U/(2\pi\eta)$. What is the minimum sampling rate that resolves $f_\eta$ without aliasing (assuming an ideal anti-alias filter)?`,
        answerLabel: "f_s =",
        answer: { type: "numeric", value: fs, unit: "Hz", relTol: 0.02 },
        hints: [md`$\eta = (\nu^3/\varepsilon)^{1/4}$, then $f_\eta = \bar U/(2\pi\eta)$.`, md`Nyquist: sample at more than twice the highest frequency kept, $f_s > 2f_\eta$.`],
        solution: [
          md`$\eta = ${fmt(eta, 3)}$ m, so $f_\eta = ${U}/(2\pi\times ${fmt(eta, 3)}) = ${fmt(fEta, 3)}$ Hz.`,
          md`$f_s = 2f_\eta = ${fmt(fs, 3)}$ Hz.`,
          "In practice sample faster still (often 2.5–3 times the highest frequency of interest), because real anti-alias filters roll off gradually, and check that the anemometer's own bandwidth exceeds f_η.",
        ],
        misconceptions: [
          { value: (2 * U) / eta, errorType: "algebraic", message: "An eddy of size η corresponds to wavenumber 1/η, i.e. frequency U/(2πη): don't drop the 2π." },
          { value: fEta, errorType: "conceptual", message: "That is f_η itself. To resolve it without aliasing, sample at more than twice it (Nyquist)." },
        ],
      };
    },
  },
  {
    id: "tmeas-wire-resolution",
    conceptId: "turbulence-measurement",
    kind: "standard",
    difficulty: 2,
    context: "hot-wire length in Kolmogorov units",
    alsoExercises: ["hot-wire-anemometry"],
    generate(rng) {
      const lmm = rng.pick([0.5, 1, 1.25, 2]);
      const eps = rng.pick([1, 10, 100]);
      const eta = (NU_AIR ** 3 / eps) ** 0.25;
      const r = lmm / 1000 / eta;
      return {
        prompt: md`A hot wire with a sensing length of ${lmm} mm is placed in air turbulence ($\nu = 1.5\times10^{-5}$ m²/s) dissipating $\varepsilon = ${eps}$ W/kg. How long is the wire in Kolmogorov lengths, $\ell/\eta$?`,
        answerLabel: "ℓ/η =",
        answer: { type: "numeric", value: r, relTol: 0.02 },
        hints: [md`$\eta = (\nu^3/\varepsilon)^{1/4}$.`],
        solution: [
          md`$\eta = (${fmt(NU_AIR ** 3, 3)}/${eps})^{1/4} = ${fmt(eta * 1000, 3)}$ mm, so $\ell/\eta = ${lmm}/${fmt(eta * 1000, 3)} = ${fmt(r, 3)}$.`,
          r > 3
            ? "The wire averages the velocity over several Kolmogorov lengths, so the dissipation range of its spectrum, and any ε computed from velocity gradients, is attenuated. Wyngaard's correction, based on a model 3-D spectrum, can partly restore it; a shorter wire is better."
            : "At ℓ/η of order one or less, spatial filtering of the dissipation range is small. Keep the wire's length-to-diameter ratio above about 200, so that conduction to the prongs does not spoil its response.",
        ],
        misconceptions: [{ value: lmm / 1000 / (NU_AIR / eps) ** 0.25, errorType: "algebraic", message: "η = (ν³/ε)^(1/4): cube the viscosity." }],
      };
    },
  },
  {
    id: "tmeas-taylor-spectrum",
    conceptId: "turbulence-measurement",
    kind: "standard",
    difficulty: 3,
    context: "converting a frequency spectrum to a wavenumber spectrum",
    generate(rng) {
      const U = rng.pick([5, 8, 12, 20]);
      const f = rng.pick([50, 100, 300, 1000]);
      const S = Number((rng.pick([1.2, 2.5, 4, 6.4]) * 10 ** -rng.int(3, 5)).toPrecision(2));
      const k = (2 * Math.PI * f) / U;
      const E = (S * U) / (2 * Math.PI);
      return {
        prompt: md`A hot wire in a flow convected at ${U} m/s gives a one-sided spectrum $S(f) = ${fmt(S, 2)}$ (m/s)²/Hz at $f = ${f}$ Hz. Using Taylor's hypothesis, what is the one-dimensional wavenumber spectrum $E_{11}(\kappa_1)$ at the corresponding wavenumber, normalised so that $\int E_{11}\,d\kappa_1 = u'^2$?`,
        answerLabel: "E₁₁ =",
        answer: { type: "numeric", value: E, unit: "m^3/s^2", relTol: 0.02 },
        hints: [md`Taylor: $\kappa_1 = 2\pi f/\bar U$, so $d\kappa_1 = (2\pi/\bar U)\,df$.`, md`Energy in a band is the same either way: $E_{11}\,d\kappa_1 = S\,df$, so $E_{11} = S\,\bar U/(2\pi)$.`],
        solution: [
          md`$\kappa_1 = 2\pi\times ${f}/${U} = ${fmt(k, 4)}$ m⁻¹, an eddy wavelength of $\bar U/f = ${fmt(U / f, 3)}$ m.`,
          md`$E_{11} = ${fmt(S, 2)}\times ${U}/(2\pi) = ${fmt(E, 3)}$ m³/s².`,
          "Both the axis and the density change: stretching the frequency axis into wavenumbers spreads the same energy over a different width. Taylor's hypothesis assumes the pattern is frozen and convected at Ū, which is questionable above about 10–20% turbulence intensity.",
        ],
        misconceptions: [
          { value: (S * 2 * Math.PI) / U, errorType: "algebraic", message: "The conversion is inverted: E₁₁ dκ₁ = S df and dκ₁/df = 2π/U, so E₁₁ = S U/(2π)." },
          { value: S * U, errorType: "algebraic", message: "κ₁ = 2πf/U, so the factor is U/(2π), not U." },
          { value: S, errorType: "conceptual", message: "A spectral density changes when the axis changes: per hertz is not per radian per metre. Multiply by U/(2π)." },
        ],
      };
    },
  },
  {
    id: "tmeas-piv-snapshots",
    conceptId: "turbulence-measurement",
    kind: "standard",
    difficulty: 2,
    context: "number of independent PIV snapshots for converged statistics",
    alsoExercises: ["piv", "turbulence-statistics"],
    generate(rng) {
      if (rng.next() < 0.5) {
        const Tu = rng.pick([0.05, 0.1, 0.2]);
        const d = rng.pick([1, 2]);
        const N = ((1.96 * Tu) / (d / 100)) ** 2;
        return {
          prompt: md`A PIV system records statistically independent snapshots of a flow with turbulence intensity ${Tu * 100}%. How many snapshots are needed for the mean velocity at a point to be within ±${d}% of the true mean with 95% confidence?`,
          answerLabel: "N =",
          answer: { type: "numeric", value: N, relTol: 0.02 },
          hints: [md`Standard error of the mean of $N$ independent samples: $u'/\sqrt N$.`, md`Set $1.96\,u'/\sqrt N = \delta\bar U$: $N = (1.96\,Tu/\delta)^2$.`],
          solution: [md`$N = \left(\dfrac{1.96\times ${Tu}}{${d / 100}}\right)^2 = ${fmt(N, 3)}$.`, "The snapshots must be independent: separated by more than about two integral time scales. A PIV system recording at 15 Hz in a fast flow usually achieves that; a time-resolved system at kilohertz rates does not, and its samples must be counted as in a hot-wire record."],
          misconceptions: [{ value: ((Tu / (d / 100)) ** 2), errorType: "conceptual", message: "That gives a one-standard-error interval (68%). For 95% use 1.96 standard errors." }],
        };
      }
      const d = rng.pick([2, 5, 10]);
      const N = (1.96 / (d / 100)) ** 2 / 2;
      return {
        prompt: md`A PIV system records statistically independent snapshots of a turbulent flow whose velocity fluctuations are close to Gaussian. How many snapshots are needed for the measured RMS $u'$ at a point to be within ±${d}% of the true value with 95% confidence?`,
        answerLabel: "N =",
        answer: { type: "numeric", value: N, relTol: 0.02 },
        hints: [md`For a Gaussian variable, the relative standard error of the sample standard deviation is about $1/\sqrt{2N}$.`, md`Set $1.96/\sqrt{2N} = \delta$: $N = \tfrac12(1.96/\delta)^2$.`],
        solution: [md`$N = \tfrac12\left(\dfrac{1.96}{${d / 100}}\right)^2 = ${fmt(N, 3)}$.`, "The RMS needs no turbulence intensity in this formula because its error is relative to itself. Skewness and flatness need far more snapshots: their standard errors are about √(6/N) and √(24/N)."],
        misconceptions: [
          { value: 2 * N, errorType: "conceptual", message: "The relative error of an RMS is 1/√(2N), not 1/√N: the variance of a Gaussian sample variance is 2σ⁴/N, and the RMS halves the relative error." },
          { value: N / 1.96 ** 2, errorType: "conceptual", message: "That gives a one-standard-error interval (68%). For 95% use 1.96 standard errors." },
        ],
      };
    },
  },
  {
    id: "tmeas-noise-floor",
    conceptId: "turbulence-measurement",
    kind: "standard",
    difficulty: 4,
    context: "frequency where a measured spectrum meets the noise floor",
    alsoExercises: ["power-spectra", "turbulent-energy-spectrum"],
    generate(rng) {
      const U = rng.pick([5, 10]);
      const eps = rng.pick([0.2, 0.5, 1]);
      const sn = rng.pick([0.1, 0.2, 0.3]);
      const fs = rng.pick([2000, 4000, 10000]);
      const N0 = (2 * sn * sn) / fs;
      const A = C1 * eps ** (2 / 3) * (2 * Math.PI) / U; // S(f) = A (2πf/U)^(-5/3)
      const fstar = (U / (2 * Math.PI)) * (A / N0) ** (3 / 5);
      return {
        prompt: md`A time-resolved PIV system samples the streamwise velocity at a point at ${fs} Hz, with random measurement noise of ${sn} m/s RMS (white). The flow is convected at ${U} m/s with $\varepsilon = ${eps}$ W/kg, and its inertial range follows $S(f) = \dfrac{2\pi}{\bar U}C_1\varepsilon^{2/3}\left(\dfrac{2\pi f}{\bar U}\right)^{-5/3}$ with $C_1 = ${C1}$. At what frequency does this spectrum fall to the noise floor?`,
        answerLabel: "f* =",
        answer: { type: "numeric", value: fstar, unit: "Hz", relTol: 0.03 },
        hints: [md`White noise of variance $\sigma_n^2$ spreads evenly from 0 to $f_s/2$: its one-sided level is $2\sigma_n^2/f_s$.`, md`Set $S(f^*) = 2\sigma_n^2/f_s$ and solve for $f^*$; the exponent becomes $3/5$.`],
        solution: [
          md`Noise floor: $N_0 = 2\times ${sn}^2/${fs} = ${fmt(N0, 3)}$ (m/s)²/Hz.`,
          md`$\dfrac{2\pi}{\bar U}C_1\varepsilon^{2/3} = ${fmt(A, 3)}$, so $\left(\dfrac{2\pi f^*}{\bar U}\right)^{5/3} = ${fmt(A, 3)}/${fmt(N0, 3)}$ and $f^* = \dfrac{${U}}{2\pi}\left(${fmt(A / N0, 4)}\right)^{3/5} = ${fmt(fstar, 3)}$ Hz.`,
          fstar < fs / 2
            ? `Above about ${fmt(fstar, 2)} Hz, below the Nyquist frequency of ${fs / 2} Hz, the measured spectrum flattens onto the noise: a slope or an ε read there is the noise, not the turbulence. Subtract the floor or stop the fit well below it.`
            : `The crossing lies above the Nyquist frequency of ${fs / 2} Hz, so within the measured band the inertial range stays above the noise. Its level is still raised near Nyquist, and the spectrum's own dissipation range may matter first.`,
        ],
        misconceptions: [
          { value: (U / (2 * Math.PI)) * (A / (N0 / 2)) ** (3 / 5), errorType: "algebraic", message: "A one-sided spectrum puts all the noise variance between 0 and f_s/2: its level is 2σ²/f_s, not σ²/f_s." },
          { value: (U / (2 * Math.PI)) * (A / (2 * sn * sn)) ** (3 / 5), errorType: "unit", message: "The noise floor is a spectral density: divide the variance by the bandwidth, 2σ²/f_s in (m/s)²/Hz." },
        ],
      };
    },
  },
  {
    id: "tmeas-concept",
    conceptId: "turbulence-measurement",
    kind: "conceptual",
    difficulty: 3,
    context: "errors in measured turbulence statistics and spectra",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A hot-wire signal containing energy up to 20 kHz is sampled at 10 kHz with no anti-alias filter. The measured spectrum near 5 kHz is:",
          options: ["Too high: energy from 5–20 kHz is folded back into 0–5 kHz", "Correct up to 5 kHz", "Too low near 5 kHz", "Unchanged, because the RMS is unchanged"],
          fb: ["Right. Aliasing cannot be removed afterwards; filter below f_s/2 before sampling.", "Unfiltered energy above Nyquist lands below it.", "Aliasing adds energy; it does not remove it.", "The total variance is kept, but redistributed in frequency."],
        },
        {
          prompt: "Electronic noise adds a flat floor to a hot-wire spectrum. Which estimate does it corrupt most?",
          options: ["ε from the velocity-gradient (dissipation) integral, ∫15νκ₁²E₁₁dκ₁, which weights the high wavenumbers", "The mean velocity", "The integral time scale", "The RMS, when the noise is 1% of u′"],
          fb: ["Right. The κ² weight amplifies the floor at high wavenumbers; fit the inertial range instead, or subtract the floor.", "White noise averages out of the mean.", "T_I depends on low frequencies, where the floor is negligible.", "Noise of 1% of u′ changes the RMS by only 0.005%."],
        },
        {
          prompt: "Making PIV interrogation windows smaller:",
          options: ["Improves spatial resolution but raises random error, because each window holds fewer particle pairs", "Improves both resolution and random error", "Has no effect on resolution", "Reduces the noise floor"],
          fb: ["Right. The window size trades spatial filtering against vector noise; seeding density and multi-pass processing ease the trade.", "Fewer particles per window means a noisier correlation peak.", "The window is the spatial filter.", "Smaller windows usually raise the noise floor."],
        },
        {
          prompt: "In a jet's shear layer, Taylor's hypothesis with the local mean velocity distorts a measured spectrum because:",
          options: ["The turbulence intensity is high and eddies travel at a convection velocity that differs from the local mean and varies with their size", "The mean velocity is too high", "Taylor's hypothesis only applies to liquids", "The hot wire cannot measure in a jet"],
          fb: ["Right. Above about 10–20% intensity the frequency-to-wavenumber mapping is uncertain; two-point measurements give the convection velocity directly.", "High speed alone is not the problem.", "It applies to any fluid if the pattern is frozen.", "Hot wires are widely used in jets, away from flow reversal."],
        },
        {
          prompt: "Why do 1000 PIV snapshots taken at 15 Hz in a fast wind tunnel usually give better-converged statistics than 1000 snapshots from a time-resolved system at 5 kHz?",
          options: ["At 15 Hz consecutive snapshots are independent; at 5 kHz they are a fraction of an integral time apart and repeat the same eddies", "The 15 Hz system has more particles", "Time-resolved PIV is less accurate per vector", "They converge equally"],
          fb: ["Right. Count independent samples, T/(2T_I), not snapshots; time-resolved data are for spectra and dynamics.", "Seeding is not the difference.", "Per-vector accuracy can be similar.", "Correlated samples add little information."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Ask which part of the spectrum each error affects: aliasing and noise act at high frequency, record length at low frequency."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "tmeas-plan-transfer",
    conceptId: "turbulence-measurement",
    kind: "transfer",
    difficulty: 4,
    context: "planning a hot-wire record in a jet",
    alsoExercises: ["hot-wire-anemometry", "turbulence-statistics", "turbulent-energy-spectrum"],
    generate(rng) {
      const U = rng.pick([10, 15, 20]);
      const Tu = rng.pick([0.05, 0.1]);
      const L = rng.pick([0.05, 0.1, 0.2]);
      const eps = rng.pick([5, 20, 50]);
      const eta = (NU_AIR ** 3 / eps) ** 0.25;
      const fs = (2 * U) / (2 * Math.PI * eta);
      const TI = L / U;
      const T = 2 * TI * ((1.96 * Tu) / 0.01) ** 2;
      const N = fs * T;
      return {
        prompt: md`You plan hot-wire measurements in an air jet ($\nu = 1.5\times10^{-5}$ m²/s) where the local mean speed is ${U} m/s, the turbulence intensity ${Tu * 100}%, the integral length scale ${L} m and $\varepsilon = ${eps}$ W/kg. You will sample at twice the Kolmogorov frequency $f_\eta = \bar U/(2\pi\eta)$, and record long enough for the mean to be within ±1% with 95% confidence. How many samples does each record contain?`,
        answerLabel: "N =",
        answer: { type: "numeric", value: N, relTol: 0.03 },
        hints: [md`Sampling rate: $\eta = (\nu^3/\varepsilon)^{1/4}$, $f_s = 2\bar U/(2\pi\eta)$.`, md`Record length: $T_I = L/\bar U$ (Taylor) and $T = 2T_I(1.96\,Tu/0.01)^2$. Then $N = f_sT$.`],
        solution: [
          md`$\eta = ${fmt(eta * 1000, 3)}$ mm, $f_\eta = ${fmt(fs / 2, 3)}$ Hz, so $f_s = ${fmt(fs, 3)}$ Hz.`,
          md`$T_I = ${L}/${U} = ${fmt(TI * 1000, 3)}$ ms and $T = 2\times ${fmt(TI, 3)}\times(1.96\times ${Tu}/0.01)^2 = ${fmt(T, 3)}$ s.`,
          md`$N = ${fmt(fs, 3)}\times ${fmt(T, 3)} = ${fmt(N, 3)}$ samples, of which only about ${fmt(T / (2 * TI), 3)} are independent.`,
          "The two requirements pull apart: the fine scales set the sampling rate, the large scales the record length. If only means and RMS are needed, a far slower rate with the same record length gives the same convergence; spectra need both.",
        ],
        misconceptions: [
          { value: N / 2, errorType: "algebraic", message: "An independent sample takes about 2T_I: T = 2T_I(1.96 Tu/δ)²." },
          { value: N * 2 * Math.PI, errorType: "algebraic", message: "An eddy of size η passes at U/(2πη), not U/η: keep the 2π." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "turbulence-measurement",
  minutes: 55,
  objective: "Plan and judge turbulence measurements with hot wires and PIV: choose sampling rate and record length, recognise spatial filtering, aliasing and the noise floor in a spectrum, and apply Taylor's hypothesis to turn a measured frequency spectrum into a wavenumber spectrum.",
  stages: [
    {
      kind: "motivation",
      title: "Every instrument filters the turbulence",
      body: md`A [[hot-wire-anemometry|hot wire]] averages over its length; a [[piv|PIV]] vector averages over its interrogation window; a sampled record sees nothing above half its sampling rate and nothing longer than itself; and every signal carries noise. Each of these filters a different part of the [[turbulent-energy-spectrum|spectrum]]. A measured RMS, spectrum or dissipation rate is only as good as the plan behind it, and the errors are systematic: a longer record will not fix a wire that is too long.`,
    },
    {
      kind: "intuition",
      title: "Which part of the spectrum each choice limits",
      body: md`Lay the spectrum out from low to high frequency.

- **Record length** limits the *low* end: the record must hold many integral time scales for the mean, the RMS and the low-frequency spectrum to converge.
- **Sampling rate** limits the *high* end: frequencies above $f_s/2$ are lost, or, without an anti-alias filter, folded back to corrupt lower frequencies.
- **Probe size** blurs the *small eddies*: anything smaller than the wire or window is averaged out.
- **Noise** sets a *floor*: where the turbulence spectrum falls below it, the measurement shows only the instrument.

A good measurement places the energy-containing range comfortably above the record's lowest frequency and the dissipation range, if it is needed, below the probe, sampling and noise limits.`,
      question: {
        type: "choice",
        prompt: "You need only the mean and RMS velocity, not the spectrum. Which change gives better-converged statistics?",
        options: ["A longer record at the same or lower sampling rate", "A higher sampling rate with the same record length", "A shorter wire", "A lower anti-alias cut-off"],
        explanation: "Convergence depends on the number of independent samples, T/(2T_I), so only a longer record helps.",
      },
    },
    {
      kind: "formal",
      title: "From signals to statistics and spectra",
      body: md`**Record length.** For a mean within $\pm\delta\bar U$ at 95%: $T = 2T_I(1.96\,Tu/\delta)^2$ ([[turbulence-statistics]]). For independent snapshots (typical low-rate PIV) the mean needs $N = (1.96\,Tu/\delta)^2$ and, for a near-Gaussian signal, the RMS within $\pm\delta$ needs $N = \tfrac12(1.96/\delta)^2$. Higher moments need more. Spectra converge by averaging $K$ segments: each estimate scatters by about $1/\sqrt K$ ([[power-spectra]]), and the segment length sets the lowest resolved frequency.

**Sampling rate and aliasing.** Resolve frequencies up to $f_{max}$ with $f_s > 2f_{max}$ and an analogue anti-alias filter below $f_s/2$, applied *before* sampling. By Taylor's hypothesis eddies of size $\eta$ pass at $f_\eta = \bar U/(2\pi\eta)$, often tens of kilohertz in air.

**Taylor's hypothesis applied to a spectrum.** $\kappa_1 = 2\pi f/\bar U$ and $E_{11}(\kappa_1) = S(f)\,\bar U/(2\pi)$, so that $\int E_{11}d\kappa_1 = \int S\,df = u'^2$. It assumes a frozen pattern convected at $\bar U$: reasonable below about 10% intensity, increasingly doubtful above 20% or in strong shear.

**Spatial filtering.** A wire of length $\ell$ or a window of size $W$ averages the velocity over that length, attenuating eddies smaller than about $\ell$: the RMS is slightly low and the dissipation range strongly so. Rules of thumb: $\ell/\eta \lesssim 1$–3 for the dissipation range, $\ell^+ = \ell u_\tau/\nu \lesssim 20$ near a wall (and wire $\ell/d \gtrsim 200$); corrections such as Wyngaard's assume a model spectrum. A PIV window also needs about 10 particle pairs, so smaller windows trade resolution for vector noise.

**Noise floor.** White noise of RMS $\sigma_n$ sampled at $f_s$ adds a flat one-sided floor $2\sigma_n^2/f_s$. It hardly changes the mean or RMS, but it dominates the spectrum where the turbulence falls below it, and the dissipation integral $\varepsilon = 15\nu\int\kappa_1^2E_{11}d\kappa_1$ (isotropic) weights exactly that region. Fit ε from the inertial range, $\varepsilon = (E_{11}\kappa_1^{5/3}/C_1)^{3/2}$ with $C_1 \approx 0.49$ (empirical), well below the floor.`,
    },
    {
      kind: "visualize",
      title: "What the probe does to the spectrum",
      simId: "synthetic-turbulent-signal",
      params: { logT: 6, view: 2, probe: 2, fs: 0, noise: 0, seed: 1 },
      intro: md`The same **synthetic** signal as before, a Gaussian record with a stated von Kármán spectrum, now seen through a measurement: choose a probe length, a sampling rate with or without an anti-alias filter, and electronic noise. The dashed line is the true flow spectrum; the solid line is what the instrument records.`,
      prediction: {
        type: "choice",
        prompt: "The probe averages over 0.2 L, a box average of duration ℓ/U = 0.2 T_I. Compared with the true spectrum, the measured one will:",
        options: ["Fall below it at high frequency, with dips near multiples of U/ℓ = 5/T_I", "Match it everywhere", "Rise above it at high frequency", "Be lower at all frequencies by the same factor"],
        explanation: "A box average has the transfer function sinc²(πfℓ/U): close to 1 for f ≪ U/ℓ, zero at f = U/ℓ, 2U/ℓ, … The large eddies pass untouched.",
      },
      explore: md`Compare the measured u′ readout with the true 1 m/s for each probe length: the RMS barely drops, while the high-frequency spectrum collapses. Set *16/T_I, no filter*: energy above the Nyquist frequency folds back and lifts the spectrum below it; switch on the anti-alias filter to remove it. Add noise of 0.1 u′: the spectrum flattens onto the floor $2\sigma_n^2\Delta t$, while the mean and RMS hardly change. In *Autocorrelation*, the noise appears as a drop of ρ just after zero lag. Finally shorten the record and watch the low-frequency end of the spectrum and the statistics lose their convergence.`,
    },
    {
      kind: "worked",
      title: "Worked example: planning a hot-wire measurement in a jet",
      problem: md`A hot wire 1 mm long will measure in an air jet ($\nu = 1.5\times10^{-5}$ m²/s) where $\bar U = 15$ m/s, $Tu = 10\%$ and $\varepsilon \approx 40$ W/kg (illustrative numbers). Choose the sampling rate and record length for a mean within ±0.5% at 95%, check the wire's resolution, and check the noise floor for 0.01 m/s of electronic noise.`,
      steps: [
        { label: "Small scales", body: md`$\eta = (\nu^3/\varepsilon)^{1/4} = 0.096$ mm, so the wire spans $\ell/\eta = 10$ Kolmogorov lengths: the dissipation range will be attenuated, while the inertial range is fine. $f_\eta = \bar U/(2\pi\eta) = 24.9$ kHz.` },
        { label: "Sampling", body: md`Anti-alias filter at about 25 kHz and sample at 50 kHz or more; the anemometer's bandwidth must exceed 25 kHz.` },
        { label: "Large scales", body: md`With $\varepsilon \approx 0.5u'^3/L$ and $u' = 1.5$ m/s, $L \approx 0.5\times1.5^3/40 = 0.042$ m and $T_I = L/\bar U = 2.8$ ms.` },
        { label: "Record length", body: md`$T = 2T_I(1.96\times0.10/0.005)^2 = 2\times0.0028\times1537 = 8.6$ s, about 430 000 samples at 50 kHz but only about 1500 independent ones. Take several records to check repeatability.` },
        { label: "Noise floor", body: md`Floor $2\sigma_n^2/f_s = 2\times10^{-4}/50\,000 = 4\times10^{-9}$ (m/s)²/Hz. The inertial range at 1 kHz is $S = \tfrac{2\pi}{\bar U}C_1\varepsilon^{2/3}(2\pi f/\bar U)^{-5/3} \approx 1.0\times10^{-4}$ (m/s)²/Hz, more than four decades above it.` },
      ],
      takeaway: "The small scales set the sampling rate and probe size; the large scales set the record length; the noise floor sets how far up the spectrum can be trusted.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "tmeas-sampling-rate" },
    { kind: "independent", title: "On your own", templateIds: ["tmeas-wire-resolution", "tmeas-taylor-spectrum", "tmeas-piv-snapshots", "tmeas-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how to plan and check a turbulence measurement with a hot wire or PIV: record length, sampling rate and aliasing, spatial filtering, Taylor's hypothesis applied to spectra, and the noise floor.",
      keyIdeas: [
        "Record length from T_I and the target uncertainty, T = 2T_I(1.96 Tu/δ)²; independent snapshots for PIV",
        "Higher moments and spectra need more data; spectral scatter ~ 1/√K",
        "Sample above twice f_η = U/(2πη), with an anti-alias filter before sampling",
        "Probe length or window size filters eddies smaller than itself; ℓ/η and ℓ⁺ criteria",
        "Taylor: κ₁ = 2πf/U, E₁₁ = S U/(2π); doubtful at high intensity",
        "Noise floor 2σ²/f_s; corrupts the high-wavenumber end and gradient-based ε",
      ],
      modelAnswer: md`The record must be long enough for the statistics to converge: about $T = 2T_I(1.96\,Tu/\delta)^2$ for the mean, more for RMS and higher moments; for low-rate PIV the snapshots are independent and the mean needs $(1.96\,Tu/\delta)^2$ of them. Spectra are averaged over segments, whose number sets the scatter and whose length sets the lowest frequency. The sampling rate must exceed twice the highest frequency of interest, up to the Kolmogorov frequency $\bar U/(2\pi\eta)$ if the dissipation range is wanted, with an anti-alias filter before sampling, since aliasing cannot be undone. The probe averages the velocity over its length or window, so eddies smaller than it are attenuated: the RMS changes little, the dissipation range a lot; $\ell/\eta$ of order one, or $\ell^+$ below about 20 near walls, keeps that small. Taylor's hypothesis converts frequency spectra to wavenumber spectra, $\kappa_1 = 2\pi f/\bar U$ and $E_{11} = S\bar U/2\pi$, if the intensity is low. White noise adds a floor $2\sigma_n^2/f_s$ that hides the spectrum wherever the turbulence falls below it, which is why ε is best fitted from the inertial range.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Validation data for [[les-and-dns|LES and DNS]] and inputs for [[rans-modeling|RANS]] come from measurements planned this way.
- Near-wall measurements must resolve [[wall-turbulence|wall units]], which are often only microns.
- Wind-tunnel flow-quality reports state free-stream turbulence intensity with its filter band and record length.
- The same rules (independent samples, aliasing, noise floors, sensor averaging) apply to CFD monitor points, accelerometers and atmospheric sensors.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["tmeas-taylor-spectrum", "tmeas-noise-floor", "tmeas-plan-transfer"], count: 3, pass: 2 / 3 },
  ],
};
