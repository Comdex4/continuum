import type { Lesson, Misconception, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { C_LIGHT, HC_EV_NM, HYDROGEN_RYDBERG_EV, H_PLANCK, M_ELECTRON, SERIES_NAMES, boxLevelEV, boxProbability, hydrogenLevelEV, hydrogenLineNm } from "@/components/sims/optics";

const md = String.raw;

/** Keep misconceptions that are finite and clearly apart from the answer and from each other. */
function distinct(ans: number, list: Misconception[], gap = 0.025): Misconception[] {
  const kept: Misconception[] = [];
  const far = (a: number, b: number) => Math.abs(a - b) > gap * Math.max(Math.abs(a), Math.abs(b));
  for (const m of list) {
    const v = m.value as number;
    if (Number.isFinite(v) && far(v, ans) && kept.every((k) => far(v, k.value as number))) kept.push(m);
  }
  return kept;
}

const RY = HYDROGEN_RYDBERG_EV;

/** Regions [a, b] (fractions of L) and levels whose quantum probability differs clearly from the classical b − a. */
const PROB_CASES = (() => {
  const regions: [number, number, string][] = [
    [0, 0.25, "the left quarter, 0 < x < L/4"],
    [0.25, 0.75, "the middle half, L/4 < x < 3L/4"],
    [1 / 3, 2 / 3, "the middle third, L/3 < x < 2L/3"],
    [0, 1 / 3, "the left third, 0 < x < L/3"],
    [0, 0.1, "the outer tenth on the left, 0 < x < L/10"],
  ];
  const out: { n: number; a: number; b: number; text: string }[] = [];
  for (const n of [1, 2, 3])
    for (const [a, b, text] of regions) if (Math.abs(boxProbability(n, a, b) - (b - a)) > 0.04) out.push({ n, a, b, text });
  return out;
})();

/** Free-electron dye cases with a visible or near-visible absorption peak. */
const DYE_CASES = (() => {
  const out: { N: number; L: number; nm: number }[] = [];
  for (const N of [4, 6, 8, 10])
    for (const L of [0.6, 0.8, 1, 1.2, 1.4]) {
      const nm = ((8 * M_ELECTRON * C_LIGHT * (L * 1e-9) ** 2) / (H_PLANCK * (N + 1))) * 1e9;
      if (nm > 350 && nm < 800) out.push({ N, L, nm });
    }
  return out;
})();

export const templates: ProblemTemplate[] = [
  {
    id: "qb-box-energy",
    conceptId: "quantum-bound-states",
    kind: "standard",
    difficulty: 1,
    context: "energy levels of an electron in a box",
    generate(rng) {
      const L = rng.pick([0.2, 0.5, 1, 2, 5]);
      const n = rng.pick([1, 1, 2, 3]);
      const ans = boxLevelEV(n, L * 1e-9, M_ELECTRON);
      return {
        prompt: md`An electron is confined in a one-dimensional box (an infinite square well) ${L} nm wide. What is the energy of level $n = ${n}$${n === 1 ? ", its ground state" : ""}, in eV?`,
        answerLabel: `E_${n} =`,
        answer: { type: "numeric", value: ans, unit: "eV", relTol: 0.01 },
        hints: [md`Only standing waves with nodes at both walls fit: $\lambda_n = 2L/n$, so $p_n = h/\lambda_n = nh/2L$.`, md`$E_n = \dfrac{p_n^2}{2m} = \dfrac{n^2h^2}{8mL^2}$. Work in joules, then divide by $1.602\times10^{-19}$.`],
        solution: [
          md`$E_1 = \dfrac{h^2}{8mL^2} = \dfrac{(6.626\times10^{-34})^2}{8\times9.109\times10^{-31}\times(${L}\times10^{-9})^2} = ${fmt(boxLevelEV(1, L * 1e-9, M_ELECTRON) * 1.602176634e-19, 4)}$ J $= ${fmt(boxLevelEV(1, L * 1e-9, M_ELECTRON), 4)}$ eV.`,
          n > 1 ? md`$E_${n} = ${n}^2E_1 = ${fmt(ans, 4)}$ eV.` : md`This is the zero-point energy: the electron can never have less, because a wave confined to ${L} nm must have a minimum momentum.`,
        ],
        misconceptions: distinct(ans, [
          { value: n > 1 ? n * boxLevelEV(1, L * 1e-9, M_ELECTRON) : NaN, errorType: "conceptual", message: "Energy grows as n², not n: E_n = n²E₁." },
          { value: ans * 4 * Math.PI * Math.PI, errorType: "algebraic", message: "E_n = n²h²/(8mL²) uses h; with ħ it is n²π²ħ²/(2mL²). Don't mix them." },
          { value: ans * 2, errorType: "algebraic", message: "The denominator is 8mL²: λ = 2L/n gives p = nh/(2L), and E = p²/(2m)." },
        ]),
      };
    },
  },
  {
    id: "qb-box-transition",
    conceptId: "quantum-bound-states",
    kind: "standard",
    difficulty: 2,
    context: "photon emitted by a particle in a box",
    generate(rng) {
      const L = rng.pick([0.5, 0.8, 1, 1.5, 2]);
      const lo = rng.pick([1, 2]);
      const hi = lo + rng.pick([1, 2]);
      const E1 = boxLevelEV(1, L * 1e-9, M_ELECTRON);
      const dE = (hi * hi - lo * lo) * E1;
      const ans = HC_EV_NM / dE;
      return {
        prompt: md`An electron in a one-dimensional box ${L} nm wide drops from level $n = ${hi}$ to $n = ${lo}$. What is the wavelength of the photon it emits?`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
        hints: [md`$E_n = n^2E_1$ with $E_1 = h^2/(8mL^2)$.`, md`The photon carries the difference: $hc/\lambda = E_${hi} - E_${lo} = (${hi}^2 - ${lo}^2)E_1$.`],
        solution: [md`$E_1 = ${fmt(E1, 4)}$ eV, so $\Delta E = (${hi * hi} - ${lo * lo})\times${fmt(E1, 4)} = ${fmt(dE, 4)}$ eV.`, md`$\lambda = hc/\Delta E = 1239.8/${fmt(dE, 4)} = ${fmt(ans, 4)}$ nm.`],
        misconceptions: distinct(ans, [
          { value: HC_EV_NM / (hi * hi * E1), errorType: "conceptual", message: "The photon carries the difference between the two levels, not the energy of the upper one." },
          { value: HC_EV_NM / ((hi - lo) ** 2 * E1), errorType: "algebraic", message: "Use the difference of squares, n₂² − n₁², not (n₂ − n₁)²." },
        ]),
      };
    },
  },
  {
    id: "qb-box-probability",
    conceptId: "quantum-bound-states",
    kind: "standard",
    difficulty: 3,
    context: "probability from a box wavefunction",
    generate(rng) {
      const c = rng.pick(PROB_CASES);
      const ans = boxProbability(c.n, c.a, c.b);
      const k = 2 * c.n;
      return {
        prompt: md`A particle in a box of width $L$ is in level $n = ${c.n}$, with $\psi_${c.n}(x) = \sqrt{2/L}\,\sin(${c.n === 1 ? "" : c.n}\pi x/L)$. What is the probability of finding it in ${c.text}?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$P = \int_a^b|\psi|^2dx = \dfrac{2}{L}\int_a^b\sin^2\!\Big(\dfrac{n\pi x}{L}\Big)dx$.`, md`Use $\sin^2\theta = \tfrac12(1 - \cos2\theta)$: with $u = x/L$, $P = \Big[u - \dfrac{\sin(2n\pi u)}{2n\pi}\Big]_{u_a}^{u_b}$.`],
        solution: [
          md`$P = (u_b - u_a) - \dfrac{\sin(${k}\pi u_b) - \sin(${k}\pi u_a)}{${k}\pi}$ with $u_a = ${fmt(c.a, 4)}$, $u_b = ${fmt(c.b, 4)}$.`,
          md`$P = ${fmt(c.b - c.a, 4)} - \dfrac{${fmt(Math.sin(k * Math.PI * c.b), 4)} - (${fmt(Math.sin(k * Math.PI * c.a), 4)})}{${fmt(k * Math.PI, 4)}} = ${fmt(ans, 4)}$.`,
          md`A classical particle bouncing at constant speed would be found there with probability ${fmt(c.b - c.a, 3)}. The quantum particle favours the antinodes of its standing wave and avoids the walls and nodes.`,
        ],
        misconceptions: distinct(ans, [
          { value: c.b - c.a, errorType: "conceptual", message: "That is the classical answer for a particle equally likely to be anywhere. The probability density is |ψ|², which is not uniform." },
          { value: c.b - c.a + (Math.sin(k * Math.PI * c.b) - Math.sin(k * Math.PI * c.a)) / (k * Math.PI), errorType: "sign", message: "sin² = ½(1 − cos 2θ): the oscillating term is subtracted." },
        ]),
      };
    },
  },
  {
    id: "qb-hydrogen-line",
    conceptId: "quantum-bound-states",
    kind: "standard",
    difficulty: 2,
    context: "wavelength of a hydrogen spectral line",
    generate(rng) {
      const lo = rng.pick([1, 2, 2, 3]);
      const hi = lo + rng.pick([1, 2, 3]);
      const ans = hydrogenLineNm(hi, lo);
      const dE = hydrogenLevelEV(hi) - hydrogenLevelEV(lo);
      return {
        prompt: md`Hydrogen's levels are $E_n = -13.6\text{ eV}/n^2$. What is the wavelength of the photon emitted when the electron drops from $n = ${hi}$ to $n = ${lo}$?`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
        hints: [md`$\Delta E = 13.6\text{ eV}\,\Big(\dfrac{1}{${lo}^2} - \dfrac{1}{${hi}^2}\Big)$.`, md`$\lambda = hc/\Delta E$ with $hc = 1240$ eV·nm.`],
        solution: [
          md`$\Delta E = 13.6\Big(\dfrac{1}{${lo * lo}} - \dfrac{1}{${hi * hi}}\Big) = ${fmt(dE, 4)}$ eV.`,
          md`$\lambda = 1239.8/${fmt(dE, 4)} = ${fmt(ans, 4)}$ nm, a line of the ${SERIES_NAMES[lo]} series (${lo === 1 ? "ultraviolet" : lo === 2 ? "mostly visible" : "infrared"}).`,
        ],
        misconceptions: distinct(ans, [
          { value: HC_EV_NM / (RY * (1 / lo - 1 / hi)), errorType: "algebraic", message: "The levels go as 1/n²: square the quantum numbers." },
          { value: HC_EV_NM / (RY / (hi * hi)), errorType: "conceptual", message: "The photon carries the difference between two levels, not the energy of the upper one." },
        ]),
      };
    },
  },
  {
    id: "qb-hydrogen-ionise",
    conceptId: "quantum-bound-states",
    kind: "standard",
    difficulty: 2,
    context: "ionising hydrogen from an excited level",
    generate(rng) {
      const n = rng.pick([2, 3, 4]);
      const E = RY / (n * n);
      const ans = HC_EV_NM / E;
      return {
        prompt: md`A hydrogen atom is in level $n = ${n}$ ($E_n = -13.6\text{ eV}/n^2$). What is the longest wavelength of light that can ionise it from this level?`,
        answerLabel: "λ_max =",
        answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
        hints: [md`Ionising means lifting the electron to $E = 0$ (free and at rest).`, md`The photon must supply $|E_${n}| = 13.6/${n * n}$ eV; longest wavelength means smallest energy.`],
        solution: [md`$|E_${n}| = 13.6/${n * n} = ${fmt(E, 4)}$ eV.`, md`$\lambda_{\max} = 1239.8/${fmt(E, 4)} = ${fmt(ans, 4)}$ nm. This is the short-wavelength limit of the ${SERIES_NAMES[n]} series, where its lines crowd together.`],
        misconceptions: distinct(ans, [
          { value: HC_EV_NM / RY, errorType: "conceptual", message: "13.6 eV ionises from the ground state. From level n you only need 13.6/n² eV." },
          { value: HC_EV_NM / (RY / n), errorType: "algebraic", message: "Levels scale as 1/n², not 1/n." },
        ]),
      };
    },
  },
  {
    id: "qb-concept",
    conceptId: "quantum-bound-states",
    kind: "conceptual",
    difficulty: 2,
    context: "reasoning about quantised levels",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Make the box twice as wide. The ground-state energy of a particle inside:",
          options: ["Falls to a quarter", "Halves", "Doubles", "Is unchanged"],
          fb: ["Right: E₁ = h²/(8mL²) ∝ 1/L². A larger box allows a longer wavelength, hence lower momentum.", "E depends on L², because E ∝ p² and p ∝ 1/L.", "Confining more tightly raises the energy, not loosening.", "The energy depends on the size of the confinement."],
        },
        {
          prompt: "Why can't a particle in a box have zero energy?",
          options: ["A zero-energy state would have ψ = 0 everywhere: there must be at least half a wavelength between the walls", "Because the walls push on it", "Because it is always moving at the speed of light", "It can, if the box is cold enough"],
          fb: ["Right. The lowest standing wave has λ = 2L, so p ≥ h/2L. Equivalently, confinement forces Δp ≥ ħ/(2Δx).", "Inside the box there is no force at all.", "Its speed depends on its energy and mass; it is far below c.", "Even at absolute zero the ground state keeps its zero-point energy."],
        },
        {
          prompt: "Hydrogen gas glowing in a discharge tube shows:",
          options: ["Bright lines at a few sharp wavelengths, from jumps between levels", "A continuous rainbow", "A single line from the ground state", "Lines whose wavelengths depend on the tube's voltage"],
          fb: ["Right. Each line is a photon with ΔE = E_upper − E_lower; four Balmer lines are visible.", "A continuous spectrum comes from hot dense matter, not a thin gas.", "Many transitions occur; the ground state emits nothing because nothing lies below it.", "The voltage changes how bright the lines are, not where they sit."],
        },
        {
          prompt: "In level n = 2 of a box, the probability of finding the particle exactly at the centre is:",
          options: ["Zero, because the centre is a node of ψ₂", "Largest, because the centre is farthest from the walls", "One half", "The same as anywhere else"],
          fb: ["Right: ψ₂ ∝ sin(2πx/L) vanishes at x = L/2. The particle is found in both halves but never at the node.", "That's true for n = 1, not n = 2.", "Half the probability lies in each half of the box; the density exactly at the centre is zero.", "|ψ|² is not uniform."],
        },
        {
          prompt: "As n grows, hydrogen's energy levels:",
          options: ["Crowd together toward the ionisation energy at E = 0", "Get farther apart", "Stay evenly spaced", "Go to −∞"],
          fb: ["Right: E_n = −13.6/n² eV approaches 0 from below, so each series of lines converges to a limit.", "In a box levels spread apart (n²); in hydrogen (1/n²) they crowd together.", "Only a harmonic oscillator has evenly spaced levels.", "The lowest level is n = 1, at −13.6 eV."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think of standing waves that must fit the confinement."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "qb-dye-colour",
    conceptId: "quantum-bound-states",
    kind: "transfer",
    difficulty: 4,
    context: "colour of a dye molecule in the free-electron model",
    alsoExercises: ["quantum-foundations"],
    generate(rng) {
      const c = rng.pick(DYE_CASES);
      const homo = c.N / 2;
      const E1 = boxLevelEV(1, c.L * 1e-9, M_ELECTRON);
      const dE = (2 * homo + 1) * E1;
      const ans = HC_EV_NM / dE;
      return {
        prompt: md`In a long dye molecule, ${c.N} electrons move freely along a chain of conjugated bonds. Model them as electrons in a one-dimensional box ${c.L} nm long, filling the lowest levels two at a time (one spin up, one spin down). At what wavelength does the molecule absorb most strongly, lifting one electron from the highest filled level to the lowest empty one?`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
        hints: [
          md`With two electrons per level, ${c.N} electrons fill levels $n = 1$ to $${homo}$. The lowest empty level is $n = ${homo + 1}$.`,
          md`$\Delta E = \big((${homo + 1})^2 - ${homo}^2\big)\dfrac{h^2}{8mL^2} = ${2 * homo + 1}\,E_1$.`,
          md`$\lambda = hc/\Delta E$.`,
        ],
        solution: [
          md`$E_1 = h^2/(8m_eL^2) = ${fmt(E1, 4)}$ eV for $L = ${c.L}$ nm.`,
          md`Highest filled level $n = ${homo}$, lowest empty $n = ${homo + 1}$: $\Delta E = ${2 * homo + 1}\times${fmt(E1, 4)} = ${fmt(dE, 4)}$ eV.`,
          md`$\lambda = 1239.8/${fmt(dE, 4)} = ${fmt(ans, 4)}$ nm. Longer chains absorb at longer wavelengths, which is how dye chemists tune colour. This free-electron model is rough but captures that trend.`,
        ],
        misconceptions: distinct(ans, [
          { value: HC_EV_NM / ((2 * c.N + 1) * E1), errorType: "conceptual", message: `Each level holds two electrons, so ${c.N} electrons fill only ${homo} levels, not ${c.N}.` },
          { value: HC_EV_NM / ((homo + 1) ** 2 * E1), errorType: "conceptual", message: "The photon supplies the gap between the two levels, not the whole energy of the upper one." },
          { value: HC_EV_NM / E1, errorType: "algebraic", message: "The gap is (n + 1)² − n² = 2n + 1 times E₁, not E₁ itself." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "quantum-bound-states",
  minutes: 55,
  objective: "Explain why confinement quantises energy, find the levels, wavefunctions and probabilities of a particle in a box, and compute hydrogen's energy levels and the wavelengths of its spectral lines.",
  stages: [
    {
      kind: "motivation",
      title: "Why atoms have fingerprints",
      body: md`Every element glows at its own set of sharp wavelengths. Astronomers read a star's composition from them, street lamps are yellow because of two sodium lines, and the colour of a quantum dot in a television screen is set by its size alone. All of these come from one idea: a matter wave trapped in a region can only take certain shapes, so a bound particle can only have certain energies.`,
    },
    {
      kind: "intuition",
      title: "Standing waves in a box",
      body: md`A guitar string fixed at both ends can only vibrate in modes that fit a whole number of half-wavelengths between the ends. A particle trapped between two impenetrable walls is in the same situation: its de Broglie wave must vanish at both walls, so only wavelengths $\lambda = 2L, L, 2L/3, \dots$ fit.

Each allowed wavelength fixes a momentum $p = h/\lambda$ and so an energy $p^2/2m$. The energies form a ladder, growing as $n^2$, with gaps between the rungs. The particle can't have an energy in a gap, and it can't have zero energy either: even the lowest rung contains half a wavelength. When it drops from one rung to a lower one, it emits a photon carrying exactly the difference.

An atom is a box with soft walls: the electron is held by the nucleus's electric attraction. The rungs are spaced differently, but the idea, and the sharp spectral lines, are the same.`,
      question: {
        type: "choice",
        prompt: "The lowest allowed state of a particle in a box has a wavelength of:",
        options: ["2L: half a wavelength fits between the walls", "L", "Infinite, so the particle is at rest", "L/2"],
        explanation: "The wave must vanish at both walls, and the longest wave that does is half a wavelength: λ = 2L. It has nonzero momentum, so the particle can never be at rest.",
      },
    },
    {
      kind: "formal",
      title: "The Schrödinger equation, the box and hydrogen",
      body: md`**Schrödinger equation.** A particle of mass $m$ with definite energy $E$ in a potential $V(x)$ has a wavefunction obeying
$$-\frac{\hbar^2}{2m}\frac{d^2\psi}{dx^2} + V(x)\,\psi = E\,\psi,$$
and $|\psi(x)|^2\,dx$ is the probability of finding it between $x$ and $x + dx$ (so $\int|\psi|^2dx = 1$).

**Particle in a box** ($V = 0$ for $0 < x < L$, infinite outside). Inside, $\psi'' = -k^2\psi$ with $k = \sqrt{2mE}/\hbar$, the [[second-order-odes|oscillator equation]]. The walls force $\psi(0) = \psi(L) = 0$, so $kL = n\pi$:
$$\psi_n(x) = \sqrt{\frac{2}{L}}\sin\frac{n\pi x}{L},\qquad E_n = \frac{n^2h^2}{8mL^2} = \frac{n^2\pi^2\hbar^2}{2mL^2},\qquad n = 1, 2, 3, \dots$$
Level $n$ has $n - 1$ nodes, like the [[wave-equation|normal modes of a string]]. For an electron in a 1 nm box, $E_1 = 0.376$ eV. The ground-state energy is never zero (zero-point energy), and the levels spread apart as $n^2$; their scale grows as $1/(mL^2)$, so small boxes and light particles show the largest effects.

**Transitions.** A drop from level $n_2$ to $n_1$ emits one photon with $hf = hc/\lambda = E_{n_2} - E_{n_1}$; absorbing a photon of exactly that energy drives the reverse jump.

**Superpositions.** A mix of two levels is not stationary: its probability density sloshes back and forth at the frequency $(E_{n_2} - E_{n_1})/h$, the frequency of the light it would emit.

**Hydrogen.** With the Coulomb potential $V = -e^2/(4\pi\varepsilon_0r)$, the bound energies are
$$E_n = -\frac{13.6\text{ eV}}{n^2},\qquad n = 1, 2, 3, \dots$$
(more precisely 13.598 eV for hydrogen, the Rydberg energy 13.606 eV corrected for the proton's finite mass). The ground state is $-13.6$ eV, so 13.6 eV ionises the atom, and the typical size of level $n$ is $n^2a_0$ with the Bohr radius $a_0 = 0.0529$ nm. Photon wavelengths follow the Rydberg formula
$$\frac{1}{\lambda} = R_H\Big(\frac{1}{n_1^2} - \frac{1}{n_2^2}\Big),\qquad R_H = 1.0968\times10^7\text{ m}^{-1}.$$
Lines ending on $n_1 = 1$ form the Lyman series (ultraviolet, 91–122 nm), on $n_1 = 2$ the Balmer series (365–656 nm, the red H-alpha line at 656.5 nm in vacuum), and on $n_1 = 3$ the Paschen series (infrared, 820–1876 nm).

**Assumptions.** Non-relativistic motion; for hydrogen, the simple Coulomb model without spin or the small fine-structure shifts.`,
    },
    {
      kind: "visualize",
      title: "Particle-in-a-box explorer",
      simId: "particle-in-box",
      params: { L: 1, n: 1, particle: 0, sup: 0, show: 1 },
      intro: md`The energy ladder of a particle in a box of width $L$, with the chosen level's wavefunction or probability density drawn on its rung. Switch on the superposition to mix level $n$ with $n + 1$ and watch the probability density oscillate.`,
      prediction: {
        type: "choice",
        prompt: "You halve the width of the box from 1 nm to 0.5 nm. The ground-state energy:",
        options: ["Quadruples", "Doubles", "Halves", "Stays the same"],
        explanation: "E ∝ 1/L²: halving L doubles the minimum momentum and quadruples the energy, from 0.376 eV to 1.50 eV.",
      },
      explore: md`Step $n$ up and count the nodes. Compare $|\psi|^2$ for $n = 1$ (peaked in the middle) with large $n$ (nearly uniform on average: the classical limit). Change the particle to a proton and see the levels collapse by the mass ratio of about 1836. Then turn on the superposition: the density sloshes from side to side with the period $h/\Delta E$ shown in the readouts.`,
    },
    {
      kind: "visualize",
      title: "Hydrogen's spectral series",
      simId: "hydrogen-spectrum",
      params: { lower: 2, upper: 3 },
      intro: md`Hydrogen's energy levels with the transitions down to a chosen lower level, and the resulting lines on a wavelength scale. The highlighted line is the transition from the chosen upper level.`,
      explore: md`Pick the Balmer series ($n_1 = 2$) and find the four visible lines. Step the upper level up and watch the lines crowd toward the series limit at 364.7 nm. Switch to Lyman and Paschen to see why one series is ultraviolet and the next is infrared.`,
    },
    {
      kind: "worked",
      title: "Worked example: an electron in a 1 nm box",
      problem: md`An electron is confined to a 1.00 nm box. Find $E_1$, $E_2$ and $E_3$, the wavelengths emitted in the drops $2\to1$ and $3\to2$, and the probability of finding a ground-state electron in the middle third of the box.`,
      steps: [
        { label: "Ground state", body: md`$E_1 = \dfrac{h^2}{8mL^2} = \dfrac{(6.626\times10^{-34})^2}{8\times9.109\times10^{-31}\times(10^{-9})^2} = 6.02\times10^{-20}$ J $= 0.376$ eV.` },
        { label: "Ladder", body: md`$E_2 = 4E_1 = 1.504$ eV and $E_3 = 9E_1 = 3.384$ eV.` },
        { label: "Photons", body: md`$2\to1$: $\Delta E = 3E_1 = 1.128$ eV, $\lambda = 1239.8/1.128 = 1099$ nm (near infrared). $3\to2$: $\Delta E = 5E_1 = 1.880$ eV, $\lambda = 659$ nm (red).` },
        { label: "Probability", body: md`$P = \displaystyle\int_{L/3}^{2L/3}\frac{2}{L}\sin^2\frac{\pi x}{L}dx = \Big[u - \frac{\sin 2\pi u}{2\pi}\Big]_{1/3}^{2/3} = \frac13 + \frac{\sqrt3}{2\pi} = 0.609$, compared with $1/3$ for a classical particle bouncing evenly.` },
      ],
      takeaway: "Find E₁ once, scale by n², take differences for photons, and integrate |ψ|² for probabilities.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "qb-box-energy" },
    { kind: "independent", title: "On your own", templateIds: ["qb-box-transition", "qb-box-probability", "qb-hydrogen-line", "qb-hydrogen-ionise", "qb-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why a confined particle has quantised energies and a nonzero ground-state energy, give the particle-in-a-box levels, and explain how hydrogen's levels produce its spectral series.",
      keyIdeas: ["Matter waves must fit the confinement: standing waves with ψ = 0 at the walls", "λ_n = 2L/n, E_n = n²h²/(8mL²), ψ_n = √(2/L) sin(nπx/L)", "|ψ|² is the probability density", "Zero-point energy E₁ > 0, consistent with the uncertainty principle", "Photon energy equals the difference between levels", "Hydrogen: E_n = −13.6 eV/n²; Lyman, Balmer, Paschen series end on n = 1, 2, 3"],
      modelAnswer: md`A bound particle's de Broglie wave must fit its confinement. In a box with impenetrable walls the wave must vanish at both ends, so only standing waves with $\lambda_n = 2L/n$ are allowed, giving $\psi_n = \sqrt{2/L}\sin(n\pi x/L)$ and $E_n = p_n^2/2m = n^2h^2/8mL^2$. The lowest level still has half a wavelength in the box, so its energy is not zero, as the uncertainty principle requires. $|\psi|^2$ gives the probability density, which is not uniform: the particle is never found at a node. A drop between levels emits a photon whose energy equals the difference, so the spectrum consists of sharp lines. In hydrogen the electron is bound by the Coulomb attraction, with levels $E_n = -13.6\text{ eV}/n^2$ that crowd together toward zero. Transitions ending on $n = 1$ form the ultraviolet Lyman series, those ending on $n = 2$ the mostly visible Balmer series, and those ending on $n = 3$ the infrared Paschen series.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Quantum dots are semiconductor boxes a few nanometres across; shrinking them raises their levels and shifts their glow from red toward blue.
- Spectroscopy identifies elements in stars, flames and plasmas from their lines; the [[wave-optics|diffraction grating]] separates them, and the shifts of known lines measure velocities.
- Lasers rely on transitions between discrete levels, and atomic clocks define the second by one of them.
- Molecules vibrate like [[forced-oscillations|springs]]; quantised, their evenly spaced levels set the infrared absorption bands behind the greenhouse effect and [[thermal-radiation|radiative heat transfer]] in gases.
- Solving the Schrödinger equation numerically for other potentials is an eigenvalue problem, the same mathematics as [[eigenvalues|matrix eigenvalues]] and the [[wave-equation|modes of a string]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["qb-box-transition", "qb-hydrogen-line", "qb-dye-colour"], count: 3, pass: 2 / 3 },
  ],
};
