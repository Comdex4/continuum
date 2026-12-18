import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Longitudinal one-dimensional Kolmogorov constant, C₁ = (18/55)C ≈ 0.49 for C = 1.5 (empirical, measured about 0.5 ± 0.05). */
const C1 = 0.49;
const FLUIDS = [
  { name: "air", nu: 1.5e-5 },
  { name: "water", nu: 1.0e-6 },
] as const;

export const templates: ProblemTemplate[] = [
  {
    id: "tspec-kolmogorov-scales",
    conceptId: "turbulent-energy-spectrum",
    kind: "standard",
    difficulty: 1,
    context: "Kolmogorov length, time or velocity scale from ε and ν",
    generate(rng) {
      const fl = rng.pick(FLUIDS);
      const eps = rng.pick([0.01, 0.1, 1, 10, 100]);
      const which = rng.pick(["eta", "tau", "v"] as const);
      const nu = fl.nu;
      const eta = (nu ** 3 / eps) ** 0.25;
      const tau = Math.sqrt(nu / eps);
      const v = (nu * eps) ** 0.25;
      const common = md`Turbulence in ${fl.name} ($\nu = ${fmt(nu, 2)}$ m²/s) dissipates $\varepsilon = ${eps}$ W/kg.`;
      if (which === "eta") {
        return {
          prompt: md`${common} What is the Kolmogorov length scale $\eta$?`,
          answerLabel: "η =",
          answer: { type: "numeric", value: eta, unit: "m", relTol: 0.01 },
          hints: [md`The smallest eddies depend only on $\nu$ (m²/s) and $\varepsilon$ (m²/s³). The only length they make is $\eta = (\nu^3/\varepsilon)^{1/4}$.`],
          solution: [md`$\eta = \left(\dfrac{(${fmt(nu, 2)})^3}{${eps}}\right)^{1/4} = ${fmt(eta, 3)}$ m $= ${fmt(eta * 1e6, 3)}$ μm.`, md`At this size the eddy Reynolds number $v_\eta\eta/\nu$ is exactly 1: viscosity is as strong as inertia, and velocity gradients are smoothed out.`],
          misconceptions: [{ value: (nu / eps) ** 0.25, errorType: "algebraic", message: "Check the units: (ν/ε)^(1/4) is not a length. η = (ν³/ε)^(1/4) has units (m⁶/s³ ÷ m²/s³)^(1/4) = m." }],
        };
      }
      if (which === "tau") {
        return {
          prompt: md`${common} What is the Kolmogorov time scale $\tau_\eta$?`,
          answerLabel: "τ_η =",
          answer: { type: "numeric", value: tau, unit: "s", relTol: 0.01 },
          hints: [md`The only time made from $\nu$ and $\varepsilon$ is $\tau_\eta = (\nu/\varepsilon)^{1/2}$.`],
          solution: [md`$\tau_\eta = \sqrt{${fmt(nu, 2)}/${eps}} = ${fmt(tau, 3)}$ s.`, "It is the turnover time of the smallest eddies; a probe or a simulation that must resolve them needs a response, or a time step, shorter than this."],
          misconceptions: [{ value: nu / eps, errorType: "algebraic", message: "ν/ε has units of s²: take the square root." }],
        };
      }
      return {
        prompt: md`${common} What is the Kolmogorov velocity scale $v_\eta$?`,
        answerLabel: "v_η =",
        answer: { type: "numeric", value: v, unit: "m/s", relTol: 0.01 },
        hints: [md`The only velocity made from $\nu$ and $\varepsilon$ is $v_\eta = (\nu\varepsilon)^{1/4}$.`],
        solution: [md`$v_\eta = (${fmt(nu, 2)}\times ${eps})^{1/4} = ${fmt(v, 3)}$ m/s.`, md`Check: $v_\eta = \eta/\tau_\eta = ${fmt(eta, 3)}/${fmt(tau, 3)}$.`],
        misconceptions: [{ value: Math.sqrt(nu * eps), errorType: "algebraic", message: "νε has units m⁴/s⁴, so the velocity is its fourth root, not its square root." }],
      };
    },
  },
  {
    id: "tspec-epsilon-from-spectrum",
    conceptId: "turbulent-energy-spectrum",
    kind: "standard",
    difficulty: 3,
    context: "dissipation rate from the inertial range of a measured spectrum",
    alsoExercises: ["turbulence-statistics"],
    generate(rng) {
      const U = rng.pick([5, 10, 15, 20]);
      const f = rng.pick([100, 200, 400, 800]);
      const eps0 = rng.pick([0.5, 2, 5, 20]);
      const k = (2 * Math.PI * f) / U;
      const S = Number(((C1 * eps0 ** (2 / 3) * k ** (-5 / 3) * 2 * Math.PI) / U).toPrecision(3));
      const E11 = (S * U) / (2 * Math.PI);
      const eps = ((E11 * k ** (5 / 3)) / C1) ** 1.5;
      return {
        prompt: md`A hot wire in a jet, mean speed ${U} m/s, gives a one-sided frequency spectrum (with $\int_0^\infty S\,df = u'^2$) of $S(f) = ${fmt(S, 3)}$ (m/s)²/Hz at $f = ${f}$ Hz, in the middle of a clear $f^{-5/3}$ range. Using Taylor's hypothesis and $E_{11}(\kappa_1) = C_1\varepsilon^{2/3}\kappa_1^{-5/3}$ with $C_1 = ${C1}$, estimate $\varepsilon$.`,
        answerLabel: "ε =",
        answer: { type: "numeric", value: eps, unit: "W/kg", relTol: 0.02 },
        hints: [
          md`Taylor's hypothesis: $\kappa_1 = 2\pi f/\bar U$, and since $E_{11}\,d\kappa_1 = S\,df$, $E_{11} = S\,\bar U/(2\pi)$.`,
          md`Then $\varepsilon = \left(E_{11}\kappa_1^{5/3}/C_1\right)^{3/2}$.`,
        ],
        solution: [
          md`$\kappa_1 = 2\pi\times ${f}/${U} = ${fmt(k, 4)}$ m⁻¹ and $E_{11} = ${fmt(S, 3)}\times ${U}/(2\pi) = ${fmt(E11, 4)}$ m³/s².`,
          md`$E_{11}\kappa_1^{5/3} = ${fmt(E11 * k ** (5 / 3), 4)}$ m²/s², so $\varepsilon = (${fmt(E11 * k ** (5 / 3), 4)}/${C1})^{3/2} = ${fmt(eps, 3)}$ W/kg.`,
          md`Use the *one-dimensional* constant $C_1 \approx 0.49$ (empirical, about 0.5 ± 0.05) for a spectrum measured along one line; the three-dimensional constant $C \approx 1.5$ belongs to $E(\kappa)$. Read the level over the whole plateau of the compensated spectrum, not at one point.`,
        ],
        misconceptions: [
          { value: ((S * f ** (5 / 3)) / C1) ** 1.5, errorType: "unit", message: "S(f) is per hertz and f is not a wavenumber. Convert both with Taylor's hypothesis: κ₁ = 2πf/U and E₁₁ = S U/(2π)." },
          { value: ((E11 * k ** (5 / 3)) / 1.5) ** 1.5, errorType: "conceptual", message: "C ≈ 1.5 is the constant of the three-dimensional spectrum E(κ). A single probe measures the one-dimensional E₁₁, whose constant is C₁ ≈ 0.49." },
          { value: (E11 * k ** (5 / 3)) / C1, errorType: "algebraic", message: "That is ε^(2/3). Raise it to the power 3/2." },
        ],
      };
    },
  },
  {
    id: "tspec-estimate-eta",
    conceptId: "turbulent-energy-spectrum",
    kind: "estimation",
    difficulty: 2,
    context: "Kolmogorov scale estimated from the large eddies",
    generate(rng) {
      const fl = rng.pick(FLUIDS);
      const up = rng.pick([0.2, 0.5, 1, 2]);
      const L = rng.pick([0.02, 0.05, 0.1, 0.5, 1]);
      const eps = (0.5 * up ** 3) / L;
      const eta = (fl.nu ** 3 / eps) ** 0.25;
      const Re = (up * L) / fl.nu;
      return {
        prompt: md`In a flow of ${fl.name} ($\nu = ${fmt(fl.nu, 2)}$ m²/s) the large eddies have $u' = ${up}$ m/s and integral length $L = ${L}$ m. Estimate the dissipation rate as $\varepsilon \approx C_\varepsilon u'^3/L$ with $C_\varepsilon = 0.5$, and from it the Kolmogorov length $\eta$.`,
        answerLabel: "η ≈",
        answer: { type: "numeric", value: eta, unit: "m", relTol: 0.03 },
        hints: [md`Energy enters the cascade at the rate the large eddies lose it: $u'^2$ per eddy turnover time $L/u'$, times an empirical constant.`, md`Then $\eta = (\nu^3/\varepsilon)^{1/4}$.`],
        solution: [
          md`$\varepsilon \approx 0.5\times ${up}^3/${L} = ${fmt(eps, 3)}$ W/kg: viscosity does not appear, because the large eddies set the rate.`,
          md`$\eta = (${fmt(fl.nu, 2)}^3/${fmt(eps, 3)})^{1/4} = ${fmt(eta, 3)}$ m.`,
          md`Check: $L/\eta = ${fmt(L / eta, 3)}$, close to $(C_\varepsilon)^{1/4}Re_L^{3/4}$ with $Re_L = u'L/\nu = ${fmt(Re, 3)}$. $C_\varepsilon$ is empirical, about 0.4–1 depending on the flow and on how $L$ is defined, so this is an order-of-magnitude estimate; because $\eta \propto \varepsilon^{-1/4}$, a factor of two in $\varepsilon$ moves $\eta$ by only 19%.`,
        ],
        misconceptions: [
          { value: (fl.nu ** 3 / (up ** 3 / L)) ** 0.25, errorType: "assumption", message: "The problem asks for C_ε = 0.5; leaving it out (C_ε = 1) makes η 16% too small." },
          { value: (fl.nu / eps) ** 0.25, errorType: "algebraic", message: "η = (ν³/ε)^(1/4): the viscosity is cubed." },
        ],
      };
    },
  },
  {
    id: "tspec-inertial-decades",
    conceptId: "turbulent-energy-spectrum",
    kind: "standard",
    difficulty: 2,
    context: "width of the inertial range from the Reynolds number",
    generate(rng) {
      const Re = rng.pick([3e4, 1e5, 3e5, 1e6, 1e7, 1e8]);
      const dec = Math.log10(Re ** 0.75 / 360);
      return {
        prompt: md`Take Pope's demarcations: the energy-containing range ends near $\kappa_{EI} = 2\pi/(L/6)$ and the dissipation range begins near $\kappa_{DI} = 2\pi/(60\eta)$, with $L = k^{3/2}/\varepsilon$ and $L/\eta = Re_L^{3/4}$. How many decades of wavenumber does the inertial range span when $Re_L = ${fmt(Re, 2)}$?`,
        answerLabel: "decades =",
        answer: { type: "numeric", value: dec, relTol: 0.03 },
        hints: [md`$\kappa_{DI}/\kappa_{EI} = \dfrac{L/6}{60\eta} = \dfrac{L}{360\,\eta}$.`, md`Decades $= \log_{10}\left(Re_L^{3/4}/360\right)$.`],
        solution: [
          md`$L/\eta = (${fmt(Re, 2)})^{3/4} = ${fmt(Re ** 0.75, 3)}$, so $\kappa_{DI}/\kappa_{EI} = ${fmt(Re ** 0.75, 3)}/360 = ${fmt(Re ** 0.75 / 360, 3)}$.`,
          md`$\log_{10}(${fmt(Re ** 0.75 / 360, 3)}) = ${fmt(dec, 3)}$ decades.`,
          md`A clean $-5/3$ range needs a large Reynolds number: it vanishes below $Re_L \approx 360^{4/3} \approx 2600$, and each extra decade of inertial range costs a factor $10^{4/3} \approx 21$ in $Re_L$.`,
        ],
        misconceptions: [
          { value: Math.log10(Re ** 0.75), errorType: "conceptual", message: "That is the whole span from L to η. The inertial range is narrower: it starts at L/6 and ends at 60η." },
          { value: Math.log10(Re), errorType: "conceptual", message: "The scale separation is L/η = Re^(3/4), not Re, and the inertial range is narrower still (L/6 to 60η)." },
        ],
      };
    },
  },
  {
    id: "tspec-concept",
    conceptId: "turbulent-energy-spectrum",
    kind: "conceptual",
    difficulty: 2,
    context: "what the ranges of the energy spectrum mean",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Where in the spectrum is most of the turbulent kinetic energy, and where is most of it dissipated?",
          options: ["Energy at the large scales (low κ), dissipation at the small scales near κη ≈ 0.1–1", "Both at the small scales", "Both at the large scales", "Energy at the small scales, dissipation at the large"],
          fb: ["Right. The dissipation spectrum 2νκ²E peaks near κη ≈ 0.26 in Pope's model; at high Re the two are separated by the inertial range.", "The small scales hold little energy; they matter because their gradients are steep.", "Dissipation needs steep velocity gradients, which only small eddies have.", "It is the other way round."],
        },
        {
          prompt: "Why does E(κ) in the inertial range depend on ε but not on ν?",
          options: ["Those eddies are too large for viscosity to act; they only pass energy on at the rate ε set by the large eddies", "Because ν is small in all fluids", "Because the inertial range is where energy is produced", "Because ε and ν are the same thing"],
          fb: ["Right. Dimensional analysis with ε and κ alone gives E = Cε^(2/3)κ^(−5/3).", "Viscosity is small, but it still sets η; it matters at the dissipation end.", "Production happens at the large scales.", "ε is a rate per unit mass (m²/s³), ν a diffusivity (m²/s)."],
        },
        {
          prompt: "At fixed ε and ν, the Reynolds number of a flow rises 100-fold. What happens to the Kolmogorov length η?",
          options: ["Nothing: η depends only on ε and ν; the large scale L grows instead", "It falls 100-fold", "It falls 100^(3/4) ≈ 32-fold", "It grows"],
          fb: ["Right. Scale separation L/η = Re^(3/4) can grow from either end; here it grows from the large end.", "η = (ν³/ε)^(1/4) has no Re in it.", "L/η grows 32-fold, but at fixed ε and ν that is L growing.", "η is unchanged."],
        },
        {
          prompt: "Plotting E(κ)κ^(5/3)/ε^(2/3) against κη (a compensated spectrum) is useful because:",
          options: ["The inertial range shows as a flat plateau at the Kolmogorov constant, so its width and level, and hence ε, can be read", "It removes the dissipation range", "It makes every spectrum a straight line", "It converts a frequency spectrum into a wavenumber spectrum"],
          fb: ["Right. A slope that is nearly −5/3 hides deviations; a plateau makes them obvious.", "The dissipation range still falls away at the right.", "Only the inertial range becomes flat.", "That conversion is Taylor's hypothesis, a separate step."],
        },
        {
          prompt: "Doubling the speed of the large eddies u′ at fixed integral length L multiplies ε (≈ C_ε u′³/L) by:",
          options: ["8", "2", "4", "√2"],
          fb: ["Right: ε ∝ u′³. η then falls by 8^(1/4) ≈ 1.7.", "ε grows with the cube of u′, not linearly.", "Energy per unit mass grows as u′², but it is also delivered faster, as u′/L.", "ε grows much faster than u′."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Large eddies hold the energy and set the rate ε; viscosity acts only at the smallest scales."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "tspec-bioreactor-transfer",
    conceptId: "turbulent-energy-spectrum",
    kind: "transfer",
    difficulty: 4,
    context: "Kolmogorov scale in a stirred bioreactor",
    alsoExercises: ["turbulence-intro"],
    generate(rng) {
      const P = rng.pick([5, 20, 50, 200]);
      const V = rng.pick([2, 10, 50, 200]);
      const nu = 1.0e-6;
      const eps = P / V; // W/kg with V in litres of water (1 kg/L)
      const eta = (nu ** 3 / eps) ** 0.25;
      return {
        prompt: md`An impeller puts ${P} W of shaft power into ${V} L of culture medium (density 1000 kg/m³, $\nu = 1.0\times10^{-6}$ m²/s). In steady state all of it is dissipated by turbulence. Using the mean dissipation rate, what is the Kolmogorov length $\eta$? Cells about 15 μm across are thought to be damaged by eddies smaller than themselves.`,
        answerLabel: "η =",
        answer: { type: "numeric", value: eta, unit: "m", relTol: 0.02 },
        hints: [md`The mean dissipation per unit mass is the power divided by the mass: $\varepsilon = P/(\rho V)$.`, md`$\eta = (\nu^3/\varepsilon)^{1/4}$; watch the litres.`],
        solution: [
          md`Mass $= 1000\times ${V}\times10^{-3} = ${V}$ kg, so $\varepsilon = ${P}/${V} = ${fmt(eps, 3)}$ W/kg.`,
          md`$\eta = \left((10^{-6})^3/${fmt(eps, 3)}\right)^{1/4} = ${fmt(eta, 3)}$ m $= ${fmt(eta * 1e6, 3)}$ μm.`,
          `${eta * 1e6 > 15 ? "On average the smallest eddies are larger than the cells." : "The smallest eddies are already smaller than the cells on average."} But dissipation is far from uniform: near the impeller ε is commonly ten to fifty times the mean, which shrinks η by 10^(1/4) to 50^(1/4), about 1.8 to 2.7 times. That, more than the mean, is what limits impeller speed.`,
        ],
        misconceptions: [
          { value: (nu ** 3 / (eps / 1000)) ** 0.25, errorType: "unit", message: "A litre is 10⁻³ m³, so the medium's mass is V kg, not 1000V kg." },
          { value: (nu / eps) ** 0.25, errorType: "algebraic", message: "η = (ν³/ε)^(1/4): the viscosity is cubed." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "turbulent-energy-spectrum",
  minutes: 55,
  objective: "Read a turbulence energy spectrum: identify its energy-containing, inertial and dissipation ranges, compute Kolmogorov's scales, estimate ε from a measured spectrum or from u′³/L, and relate the range of scales to the Reynolds number.",
  stages: [
    {
      kind: "motivation",
      title: "Where does the energy go?",
      body: md`Stir a cup of coffee and stop: within seconds the swirls die. The kinetic energy you put in at the scale of the spoon was not removed there; it was handed down through smaller and smaller eddies until, at a fraction of a millimetre, viscosity turned it into heat. The [[power-spectra|energy spectrum]] shows that hand-down eddy size by eddy size. It tells a CFD engineer how fine a grid must be, an experimentalist how fast to sample and how small a probe must be, and anyone how much energy the flow is dissipating, from a single hot-wire record.`,
    },
    {
      kind: "intuition",
      title: "Three ranges",
      body: md`Sort the eddies by size, large on the left (low wavenumber $\kappa \approx 2\pi/\ell$) and small on the right.

- **Energy-containing range.** The largest eddies, comparable to the flow itself, take energy from the mean flow. They hold most of the kinetic energy $k$, and they depend on the geometry.
- **Inertial range.** Middle-sized eddies are too big for viscosity and too small to remember the geometry. They only pass energy down, at the rate $\varepsilon$ set by the large eddies. Their spectrum depends on $\varepsilon$ and $\kappa$ alone.
- **Dissipation range.** At the smallest scales viscosity wins and turns kinetic energy into heat. The size where that happens, the **Kolmogorov scale** $\eta$, depends only on $\varepsilon$ and $\nu$.

The higher the Reynolds number, the further apart the large and small ends are, and the wider the inertial range between them.`,
      question: {
        type: "choice",
        prompt: "A river and a laboratory channel flow have the same ε and ν, but the river is a thousand times wider. Compared with the lab flow, the river's smallest eddies are:",
        options: ["The same size", "A thousand times bigger", "About 180 times bigger (1000^(3/4))", "Smaller"],
        explanation: "η = (ν³/ε)^(1/4) does not know about the width. The river has a wider inertial range, added at the large-scale end.",
      },
    },
    {
      kind: "formal",
      title: "Kolmogorov's scales, the −5/3 law and the model spectrum",
      body: md`**Spectrum.** The energy spectrum $E(\kappa)$ distributes the turbulent kinetic energy over wavenumber magnitude: $k = \int_0^\infty E(\kappa)\,d\kappa$ and $\varepsilon = \int_0^\infty 2\nu\kappa^2E(\kappa)\,d\kappa$. The factor $\kappa^2$ is why dissipation lives at the small scales.

**Kolmogorov scales** (1941), from $\varepsilon$ and $\nu$ alone:
$$\eta = \left(\frac{\nu^3}{\varepsilon}\right)^{1/4},\qquad \tau_\eta = \left(\frac{\nu}{\varepsilon}\right)^{1/2},\qquad v_\eta = (\nu\varepsilon)^{1/4},\qquad \frac{v_\eta\eta}{\nu} = 1.$$

**Inertial range.** For $1/L \ll \kappa \ll 1/\eta$, dimensional analysis with $\varepsilon$ and $\kappa$ gives
$$E(\kappa) = C\,\varepsilon^{2/3}\kappa^{-5/3},$$
with the Kolmogorov constant $C \approx 1.5$, an empirical value (measurements give about 1.4–1.7). A probe measures the one-dimensional spectrum of one component along one line, $E_{11}(\kappa_1) = C_1\varepsilon^{2/3}\kappa_1^{-5/3}$ with $C_1 = \tfrac{18}{55}C \approx 0.49$ (measured about 0.5 ± 0.05).

**Estimating ε.** (1) From the large eddies: $\varepsilon \approx C_\varepsilon u'^3/L$ with $C_\varepsilon$ empirical, about 0.4–1 depending on the flow and the definition of $L$. (2) From a measured spectrum: convert with Taylor's hypothesis, $\kappa_1 = 2\pi f/\bar U$ and $E_{11} = S(f)\bar U/2\pi$, then $\varepsilon = \left(E_{11}\kappa_1^{5/3}/C_1\right)^{3/2}$, read from the plateau of the compensated spectrum.

**Scale separation.** With $\varepsilon \sim u'^3/L$, $L/\eta \sim Re_L^{3/4}$, $T/\tau_\eta \sim Re_L^{1/2}$ and $u'/v_\eta \sim Re_L^{1/4}$.

**Pope's model spectrum** (Turbulent Flows, 2000) joins the three ranges:
$$E(\kappa) = C\varepsilon^{2/3}\kappa^{-5/3}f_L(\kappa L)f_\eta(\kappa\eta),\quad f_L = \left(\frac{\kappa L}{\sqrt{(\kappa L)^2 + c_L}}\right)^{11/3},\quad f_\eta = e^{-\beta\left([(\kappa\eta)^4 + c_\eta^4]^{1/4} - c_\eta\right)},$$
with $L = k^{3/2}/\varepsilon$, $\beta = 5.2$, and $c_L$, $c_\eta$ fixed by requiring the right $k$ and $\varepsilon$ (at high Re, 6.78 and 0.40). Pope's demarcations: the energy-containing range ends near $\ell_{EI} = L/6$, the dissipation range begins near $\ell_{DI} = 60\eta$. At high Re about 80% of $k$ lies at $\kappa < 2\pi/\ell_{EI}$ and about 90% of $\varepsilon$ at $\kappa > 2\pi/\ell_{DI}$.`,
    },
    {
      kind: "visualize",
      title: "The model spectrum",
      simId: "turbulence-model-spectrum",
      params: { logRe: 3, logEps: 0, fluid: 0, view: 0 },
      intro: md`This is Pope's model spectrum, with $c_L$ and $c_\eta$ solved numerically so that it carries exactly the chosen $k$ and $\varepsilon$. Set the Reynolds number $Re_L = k^2/(\varepsilon\nu)$, the dissipation rate and the fluid; the shading marks the three ranges.`,
      prediction: {
        type: "choice",
        prompt: "At fixed ε and fluid, you raise Re_L from 10³ to 10⁷. The Kolmogorov length η:",
        options: ["Stays the same, while L grows and the inertial range widens", "Falls 1000-fold, as 10^(4×3/4)", "Falls 10 000-fold, with Re", "Grows with L"],
        explanation: "η depends only on ε and ν. At fixed ε, a higher Re means more energy k and a larger L = k^(3/2)/ε.",
      },
      explore: md`Watch the η readout stay put while L moves. At $Re_L = 10^{1.5}$ there is no inertial range at all: Pope's demarcations cross. Switch to *Compensated*: at high Re a plateau appears at $C = 1.5$, the level from which ε is read. Switch to *Premultiplied*: the energy hump and the dissipation hump separate as Re grows, the visual meaning of "energy at large scales, dissipation at small". Finally change ε at fixed Re and note that the shape in $\kappa\eta$ does not change: only the axes rescale.`,
    },
    {
      kind: "worked",
      title: "Worked example: ε from a hot-wire spectrum",
      problem: md`In air ($\nu = 1.5\times10^{-5}$ m²/s) at $\bar U = 10$ m/s, a hot-wire spectrum shows a clear $f^{-5/3}$ range, with $S(200\ \text{Hz}) = 2.0\times10^{-4}$ (m/s)²/Hz (illustrative numbers). Estimate $\varepsilon$, the Kolmogorov scales and the frequency at which the Kolmogorov eddies pass the wire.`,
      steps: [
        { label: "To wavenumber", body: md`$\kappa_1 = 2\pi(200)/10 = 125.7$ m⁻¹; $E_{11} = S\bar U/2\pi = 2.0\times10^{-4}\times10/2\pi = 3.18\times10^{-4}$ m³/s².` },
        { label: "Dissipation", body: md`$E_{11}\kappa_1^{5/3} = 3.18\times10^{-4}\times3153 = 1.004$ m²/s², so $\varepsilon = (1.004/0.49)^{3/2} = 2.93$ W/kg.` },
        { label: "Kolmogorov scales", body: md`$\eta = (\nu^3/\varepsilon)^{1/4} = 0.184$ mm, $\tau_\eta = (\nu/\varepsilon)^{1/2} = 2.26$ ms, $v_\eta = (\nu\varepsilon)^{1/4} = 0.081$ m/s.` },
        { label: "Passing frequency", body: md`By Taylor's hypothesis, an eddy of size $\eta$ passes at $f_\eta = \bar U/(2\pi\eta) = 10/(2\pi\times1.84\times10^{-4}) = 8.6$ kHz: the hot wire must respond to and be sampled at well over this to see the dissipation range.` },
        { label: "Check", body: md`$\varepsilon$ is sensitive: because it scales as $S^{3/2}$, a 10% error in the spectrum level is a 15% error in $\varepsilon$, but only 4% in $\eta$.` },
      ],
      takeaway: "Kolmogorov's scales need only ε and ν, and ε can be read from the inertial range of one probe's spectrum once Taylor's hypothesis turns frequency into wavenumber.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "tspec-kolmogorov-scales" },
    { kind: "independent", title: "On your own", templateIds: ["tspec-estimate-eta", "tspec-inertial-decades", "tspec-epsilon-from-spectrum", "tspec-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe the turbulence energy spectrum: its three ranges, Kolmogorov's scales, the −5/3 law, how ε is estimated, and how the range of scales depends on Reynolds number.",
      keyIdeas: [
        "k = ∫E dκ, ε = ∫2νκ²E dκ",
        "Energy-containing range at large scales, set by the geometry",
        "Inertial range E = Cε^(2/3)κ^(−5/3), C ≈ 1.5 empirical; C₁ ≈ 0.49 for a 1-D spectrum",
        "Dissipation range near η = (ν³/ε)^(1/4); τ_η, v_η",
        "ε ≈ C_ε u′³/L, or from the inertial range of a measured spectrum via Taylor",
        "L/η ~ Re^(3/4); the inertial range needs high Re",
      ],
      modelAnswer: md`The spectrum $E(\kappa)$ spreads the kinetic energy over wavenumber, with $k = \int E\,d\kappa$ and $\varepsilon = \int2\nu\kappa^2E\,d\kappa$. The largest eddies, in the energy-containing range, take energy from the mean flow and hold most of $k$; their form depends on the flow. At high Reynolds number an inertial range follows, where eddies only pass energy on at the rate $\varepsilon$, so $E = C\varepsilon^{2/3}\kappa^{-5/3}$ with an empirical $C \approx 1.5$ (and $C_1 \approx 0.49$ for the one-dimensional spectrum a probe measures). Viscosity takes over in the dissipation range, near the Kolmogorov scales $\eta = (\nu^3/\varepsilon)^{1/4}$, $\tau_\eta = (\nu/\varepsilon)^{1/2}$ and $v_\eta = (\nu\varepsilon)^{1/4}$, where most of the dissipation happens. $\varepsilon$ can be estimated from the large eddies, $\varepsilon \approx C_\varepsilon u'^3/L$, or from the level of the inertial range of a measured spectrum, after converting frequency to wavenumber with Taylor's hypothesis. Since $L/\eta \sim Re^{3/4}$, the range of scales, and the width of the inertial range, grow with Reynolds number; below $Re_L$ of a few thousand there is no inertial range at all.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[les-and-dns|DNS]] must resolve down to η, so its grid grows like $(L/\eta)^3 \sim Re^{9/4}$; an LES cuts the spectrum off in the inertial range.
- [[turbulence-measurement|Turbulence measurements]] choose sampling rates and probe sizes from $f_\eta$ and η.
- Mixing, combustion and bioreactors care about η, because molecular mixing and shear on particles happen at the smallest scales.
- The inertial-range constant and the −5/3 law are the benchmark every turbulence model and experiment is checked against.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["tspec-epsilon-from-spectrum", "tspec-inertial-decades", "tspec-bioreactor-transfer"], count: 3, pass: 2 / 3 },
  ],
};
