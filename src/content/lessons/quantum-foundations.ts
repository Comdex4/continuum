import type { Lesson, Misconception, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { C_LIGHT, E_CHARGE, HBAR, HC_EV_NM, H_PLANCK, M_ELECTRON, M_NEUTRON, M_PROTON, deBroglie, photonEV } from "@/components/sims/optics";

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

const SOURCES = [
  { nm: 121.6, name: "hydrogen's Lyman-alpha ultraviolet line" },
  { nm: 253.7, name: "a germicidal mercury lamp" },
  { nm: 405, name: "a violet diode laser" },
  { nm: 532, name: "a green laser pointer" },
  { nm: 650, name: "a red diode laser" },
  { nm: 1064, name: "an infrared Nd:YAG laser" },
  { nm: 1550, name: "a telecom fibre laser" },
];

const SURFACES = [
  { phi: 2.1, like: "close to that of caesium" },
  { phi: 2.3, like: "close to that of potassium" },
  { phi: 4.3, like: "typical of zinc" },
  { phi: 4.7, like: "typical of copper" },
];

export const templates: ProblemTemplate[] = [
  {
    id: "qf-photon-energy",
    conceptId: "quantum-foundations",
    kind: "standard",
    difficulty: 1,
    context: "energy of a photon",
    generate(rng) {
      const s = rng.pick(SOURCES);
      const ans = photonEV(s.nm);
      return {
        prompt: md`What is the energy, in electronvolts, of one photon from ${s.name}, wavelength ${s.nm} nm?`,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "eV", relTol: 0.01 },
        hints: [md`$E = hf = hc/\lambda$.`, md`A handy combination: $hc = 1240$ eV·nm.`],
        solution: [md`$E = \dfrac{hc}{\lambda} = \dfrac{1239.8\text{ eV·nm}}{${s.nm}\text{ nm}} = ${fmt(ans, 4)}$ eV $= ${fmt(ans * E_CHARGE, 4)}$ J.`, "Shorter wavelength, more energetic photon: ultraviolet photons (a few eV and up) can break chemical bonds, infrared ones can't."],
        misconceptions: distinct(ans, [
          { value: s.nm / HC_EV_NM, errorType: "algebraic", message: "E = hc/λ: the wavelength goes in the denominator." },
          { value: ans * E_CHARGE, errorType: "unit", message: "That is the energy in joules. Divide by e = 1.602 × 10⁻¹⁹ C to get electronvolts." },
        ]),
      };
    },
  },
  {
    id: "qf-photon-rate",
    conceptId: "quantum-foundations",
    kind: "standard",
    difficulty: 2,
    context: "photons per second from a laser",
    generate(rng) {
      const P = rng.pick([0.5, 1, 2, 5]);
      const s = rng.pick(SOURCES.slice(2, 5));
      const E = photonEV(s.nm) * E_CHARGE;
      const ans = (P * 1e-3) / E;
      return {
        prompt: md`A ${P} mW beam from ${s.name} (${s.nm} nm). How many photons does it deliver per second?`,
        answerLabel: "photons per second =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Each photon carries $E = hc/\lambda$, in joules.`, md`Photons per second $= P/E$, with $P$ in watts.`],
        solution: [md`$E = hc/\lambda = (6.626\times10^{-34})(2.998\times10^8)/(${s.nm}\times10^{-9}) = ${fmt(E, 4)}$ J.`, md`$N = P/E = ${P}\times10^{-3}/${fmt(E, 4)} = ${fmt(ans, 4)}$ photons per second. So many that the beam looks perfectly smooth; the graininess shows only at very low light levels.`],
        misconceptions: distinct(ans, [
          { value: ans * 1000, errorType: "unit", message: "Convert milliwatts to watts first." },
          { value: (P * 1e-3) / photonEV(s.nm), errorType: "unit", message: "With the power in watts (J/s), the photon energy must be in joules, not eV." },
        ]),
      };
    },
  },
  {
    id: "qf-photoelectric",
    conceptId: "quantum-foundations",
    kind: "standard",
    difficulty: 2,
    context: "photoelectric stopping potential and threshold",
    generate(rng) {
      const surf = rng.pick(SURFACES);
      if (rng.pick([true, false])) {
        const ans = HC_EV_NM / surf.phi;
        return {
          prompt: md`A metal surface has a work function of ${surf.phi} eV (${surf.like}). What is the longest wavelength of light that can eject electrons from it?`,
          answerLabel: "λ₀ =",
          answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
          hints: [md`An electron escapes only if a single photon gives it at least the work function: $hc/\lambda \ge \phi$.`],
          solution: [md`$\lambda_0 = hc/\phi = 1239.8\text{ eV·nm}/${surf.phi}\text{ eV} = ${fmt(ans, 4)}$ nm.`, md`Longer wavelengths eject nothing, however bright the light: each photon is too weak, and an electron can't add up several.`],
          misconceptions: distinct(ans, [
            { value: surf.phi / HC_EV_NM, errorType: "algebraic", message: "λ₀ = hc/φ: the work function goes in the denominator." },
            { value: (HC_EV_NM / surf.phi) / 2, errorType: "conceptual", message: "At threshold the photon energy just equals the work function: hc/λ₀ = φ." },
          ]),
        };
      }
      const lams = [200, 250, 300, 365, 405, 436].filter((l) => photonEV(l) > surf.phi + 0.3);
      const lam = rng.pick(lams);
      const E = photonEV(lam);
      const ans = E - surf.phi;
      return {
        prompt: md`Light of wavelength ${lam} nm shines on a metal with work function ${surf.phi} eV (${surf.like}). What reverse voltage just stops the fastest photoelectrons from reaching the collector?`,
        answerLabel: "V₀ =",
        answer: { type: "numeric", value: ans, unit: "V", relTol: 0.01 },
        hints: [md`Einstein: $K_{\max} = hf - \phi$.`, md`The stopping potential satisfies $eV_0 = K_{\max}$, so $V_0$ in volts equals $K_{\max}$ in eV.`],
        solution: [md`Photon energy $hc/\lambda = 1239.8/${lam} = ${fmt(E, 4)}$ eV.`, md`$K_{\max} = ${fmt(E, 4)} - ${surf.phi} = ${fmt(ans, 4)}$ eV, so $V_0 = ${fmt(ans, 4)}$ V.`, "Brighter light gives more electrons, so more current, but the same stopping potential."],
        misconceptions: distinct(ans, [
          { value: E, errorType: "conceptual", message: "Part of the photon's energy is spent freeing the electron: K_max = hf − φ." },
          { value: E + surf.phi, errorType: "sign", message: "The work function is subtracted: the electron must pay it to escape." },
        ]),
      };
    },
  },
  {
    id: "qf-de-broglie",
    conceptId: "quantum-foundations",
    kind: "standard",
    difficulty: 2,
    context: "de Broglie wavelength of electrons and neutrons",
    generate(rng) {
      if (rng.pick([true, false, true])) {
        const V = rng.pick([50, 54, 100, 150, 500]);
        const ans = deBroglie(M_ELECTRON, V) * 1e9;
        const p = Math.sqrt(2 * M_ELECTRON * V * E_CHARGE);
        return {
          prompt: md`An electron is accelerated from rest through ${V} V. What is its de Broglie wavelength?`,
          answerLabel: "λ =",
          answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
          hints: [md`Kinetic energy $K = eV$; at this energy $p = \sqrt{2mK}$ is accurate.`, md`$\lambda = h/p$.`],
          solution: [md`$p = \sqrt{2m_eeV} = \sqrt{2\times9.109\times10^{-31}\times${V}\times1.602\times10^{-19}} = ${fmt(p, 4)}$ kg·m/s.`, md`$\lambda = h/p = 6.626\times10^{-34}/${fmt(p, 4)} = ${fmt(ans, 4)}$ nm: comparable with the spacing of atoms in a crystal, which is why such electrons diffract from crystals.`],
          misconceptions: distinct(ans, [
            { value: HC_EV_NM / V, errorType: "conceptual", message: "λ = hc/E holds for photons. For an electron, λ = h/p with p = √(2mK)." },
            { value: (H_PLANCK / Math.sqrt(M_ELECTRON * V * E_CHARGE)) * 1e9, errorType: "algebraic", message: "K = p²/2m, so p = √(2mK): keep the factor 2." },
          ]),
        };
      }
      const v = rng.pick([1000, 2200, 3000]);
      const ans = (H_PLANCK / (M_NEUTRON * v)) * 1e9;
      return {
        prompt: md`Neutrons from a reactor, slowed to ${v} m/s, are used to study crystals. What is their de Broglie wavelength? (Neutron mass $1.675\times10^{-27}$ kg.)`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
        hints: [md`$\lambda = h/p = h/(mv)$.`],
        solution: [md`$\lambda = \dfrac{6.626\times10^{-34}}{1.675\times10^{-27}\times${v}} = ${fmt(ans * 1e-9, 4)}$ m $= ${fmt(ans, 4)}$ nm.`, "Comparable with interatomic spacings, so slow neutrons diffract from crystals just as X-rays do."],
        misconceptions: distinct(ans, [
          { value: (H_PLANCK / (M_ELECTRON * v)) * 1e9, errorType: "assumption", message: "Use the neutron's mass, about 1839 times the electron's." },
          { value: (H_PLANCK / (0.5 * M_NEUTRON * v * v)) * 1e9, errorType: "conceptual", message: "λ = h/p uses the momentum mv, not the kinetic energy." },
        ]),
      };
    },
  },
  {
    id: "qf-uncertainty",
    conceptId: "quantum-foundations",
    kind: "standard",
    difficulty: 3,
    context: "minimum velocity spread from confinement",
    generate(rng) {
      const v = rng.pick([
        { what: "An electron is confined within an atom, a region", dx: rng.pick([0.05, 0.1, 0.2]), unit: "nm", s: 1e-9, m: M_ELECTRON, who: "electron" },
        { what: "An electron is trapped in a semiconductor quantum dot, a region", dx: rng.pick([5, 10]), unit: "nm", s: 1e-9, m: M_ELECTRON, who: "electron" },
        { what: "A proton is held in a nucleus, a region", dx: rng.pick([5, 10]), unit: "fm", s: 1e-15, m: M_PROTON, who: "proton" },
      ]);
      const dx = v.dx * v.s;
      const ans = HBAR / (2 * v.m * dx);
      return {
        prompt: md`${v.what} about ${v.dx} ${v.unit} across. Taking this as the uncertainty $\Delta x$ in its position, what is the smallest possible uncertainty in its velocity?`,
        answerLabel: "Δv ≥",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [md`Heisenberg: $\Delta x\,\Delta p \ge \hbar/2$, with $\hbar = h/2\pi = 1.055\times10^{-34}$ J·s.`, md`$\Delta v = \Delta p/m$.`],
        solution: [md`$\Delta p \ge \dfrac{\hbar}{2\Delta x} = \dfrac{1.055\times10^{-34}}{2\times${fmt(dx, 3)}} = ${fmt(ans * v.m, 4)}$ kg·m/s.`, md`$\Delta v \ge \Delta p/m = ${fmt(ans, 4)}$ m/s. Confinement forces a spread of velocities, and hence a minimum kinetic energy: the ${v.who} can't sit still.`],
        misconceptions: distinct(ans, [
          { value: H_PLANCK / (2 * v.m * dx), errorType: "conceptual", message: "The bound uses ħ = h/2π, not h." },
          { value: HBAR / (v.m * dx), errorType: "algebraic", message: "The minimum product is ħ/2: Δp ≥ ħ/(2Δx)." },
        ]),
      };
    },
  },
  {
    id: "qf-concept",
    conceptId: "quantum-foundations",
    kind: "conceptual",
    difficulty: 2,
    context: "photons and matter waves",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Doubling the intensity of light shining on a metal (same wavelength, above threshold) doubles:",
          options: ["The number of photoelectrons per second, leaving their maximum energy unchanged", "The maximum kinetic energy of the photoelectrons", "The stopping potential", "The work function"],
          fb: ["Right. Intensity counts photons; each photon still delivers hf, so K_max = hf − φ is unchanged.", "K_max depends on the frequency, not the intensity: that was the puzzle wave theory couldn't explain.", "The stopping potential measures K_max, which depends only on frequency.", "The work function is a property of the surface."],
        },
        {
          prompt: "Very dim red light (below threshold) shines on a metal for an hour. Electrons are:",
          options: ["Never ejected, because no single photon has enough energy", "Ejected after enough energy has built up", "Ejected immediately but slowly", "Ejected only if the metal is warm"],
          fb: ["Right. Each photon is absorbed by one electron; below threshold it can't escape, and energy doesn't accumulate.", "Electrons don't store energy from photon to photon; this is why light must be quantised.", "No photon can free an electron below threshold.", "Heating can cause thermionic emission, a different process."],
        },
        {
          prompt: "An electron and a proton have the same de Broglie wavelength. They have the same:",
          options: ["Momentum", "Speed", "Kinetic energy", "Mass"],
          fb: ["Right: λ = h/p, so equal λ means equal p.", "Same p but different mass means different speed: the electron is about 1836 times faster.", "K = p²/2m differs because the masses differ.", "Their masses differ by a factor of about 1836."],
        },
        {
          prompt: "The uncertainty principle Δx·Δp ≥ ħ/2 says:",
          options: ["A wave confined to a small region must contain a wide spread of wavelengths, so a particle cannot have both a sharp position and a sharp momentum", "Measuring instruments are never precise enough", "Particles secretly have exact positions that we can't see", "Momentum is not conserved for small particles"],
          fb: ["Right. It is a property of waves, the same trade-off as duration and bandwidth in a Fourier transform.", "Better instruments can't beat it: it is a property of the state itself.", "The principle concerns what states exist; no state has both sharp.", "Momentum is conserved; it is just spread out."],
        },
        {
          prompt: "Why can an electron microscope resolve far finer detail than a light microscope?",
          options: ["Its electrons have de Broglie wavelengths thousands of times shorter than visible light", "Electrons are smaller than photons", "Electrons travel faster than light in the microscope", "Electrons are charged, so they stick to the sample"],
          fb: ["Right. At 100 kV the electron wavelength is a few picometres, against ~500 nm for light, so the diffraction limit is far smaller.", "Resolution depends on wavelength, not on a particle's 'size'.", "Nothing travels faster than light in vacuum.", "Charge lets magnetic lenses focus them, but wavelength sets the resolution."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["One photon gives its energy to one electron; matter has λ = h/p."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "qf-millikan",
    conceptId: "quantum-foundations",
    kind: "transfer",
    difficulty: 4,
    context: "Planck's constant from photoelectric data",
    alsoExercises: ["electric-potential"],
    generate(rng) {
      const surf = rng.pick(SURFACES.slice(0, 2));
      const pair = rng.pick([
        [365, 436],
        [313, 405],
        [254, 365],
        [254, 436],
      ]);
      const [l1, l2] = pair;
      const V1 = Math.round((photonEV(l1) - surf.phi) * 100) / 100;
      const V2 = Math.round((photonEV(l2) - surf.phi) * 100) / 100;
      const f1 = C_LIGHT / (l1 * 1e-9);
      const f2 = C_LIGHT / (l2 * 1e-9);
      const h = (E_CHARGE * (V1 - V2)) / (f1 - f2);
      const ans = h / 1e-34;
      return {
        prompt: md`In a repeat of Millikan's experiment, mercury lines of ${l1} nm and ${l2} nm shine in turn on the same metal surface. The stopping potentials are ${V1} V and ${V2} V. From these two measurements alone, find Planck's constant.`,
        answerLabel: "h (×10⁻³⁴ J·s) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Einstein's equation $eV_0 = hf - \phi$ is a straight line in $f$ with slope $h/e$ and the unknown $\phi$ as intercept.`,
          md`Subtracting the two measurements eliminates $\phi$: $e(V_1 - V_2) = h(f_1 - f_2)$.`,
          md`$f = c/\lambda$.`,
        ],
        solution: [
          md`$f_1 = c/\lambda_1 = ${fmt(f1, 4)}$ Hz and $f_2 = ${fmt(f2, 4)}$ Hz.`,
          md`$h = \dfrac{e(V_1 - V_2)}{f_1 - f_2} = \dfrac{1.602\times10^{-19}\times${fmt(V1 - V2, 3)}}{${fmt(f1 - f2, 4)}} = ${fmt(h, 4)}$ J·s.`,
          md`The intercept gives the work function: $\phi = hf_1 - eV_1 \approx ${fmt((h * f1) / E_CHARGE - V1, 3)}$ eV. Millikan, who set out to disprove Einstein's photon theory, confirmed it this way in 1916.`,
        ],
        misconceptions: distinct(ans, [
          { value: ((E_CHARGE * V1) / f1) / 1e-34, errorType: "conceptual", message: "eV₀ = hf − φ: one point alone ignores the work function. Use the difference of two points so φ cancels." },
          { value: ((V1 - V2) / (f1 - f2)) / 1e-34, errorType: "unit", message: "The slope of V₀ against f is h/e; multiply by e = 1.602 × 10⁻¹⁹ C." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "quantum-foundations",
  minutes: 55,
  objective: "Use photon energy and momentum to explain the photoelectric effect, compute de Broglie wavelengths of particles, and apply the uncertainty principle as a property of waves.",
  stages: [
    {
      kind: "motivation",
      title: "Light that arrives in lumps",
      body: md`A camera sensor counts light one photon at a time. Solar cells, photomultipliers and the light meters in a lab all rely on light delivering energy in fixed packets. Electron microscopes image single atoms because electrons behave as waves with tiny wavelengths. And the stability of every atom rests on the uncertainty principle. Around 1900 none of this fitted classical physics, in which light was purely a wave and electrons purely particles.`,
    },
    {
      kind: "intuition",
      title: "Why brighter isn't stronger",
      body: md`Shine light on a clean metal and electrons fly out. A classical wave would deliver energy continuously, so brighter light should eject faster electrons, and dim light should eventually eject some if you wait long enough. Neither happens. The fastest electrons' energy depends only on the light's **frequency**; below a threshold frequency nothing comes out, however bright the light; and above it electrons appear instantly even in very dim light.

Einstein's explanation (1905): light comes in photons of energy $hf$. One photon gives all its energy to one electron. Brightness counts photons; colour sets the energy of each.

De Broglie then turned the idea around: if waves can act like particles, particles should act like waves, with wavelength $h/p$. Electrons fired at a crystal do diffract. And anything wave-like obeys the Fourier trade-off you met in signals: a wave squeezed into a small region needs a wide spread of wavelengths, so position and momentum cannot both be sharp.`,
      question: {
        type: "choice",
        prompt: "Red light ejects no electrons from a metal, but dim violet light does. The best explanation is that:",
        options: ["Each violet photon carries more energy than the work function; each red photon carries less", "Violet light is more intense", "Red light is absorbed by the metal and heats it instead", "The electrons need time to absorb enough red light"],
        explanation: "Photon energy hf is set by frequency. Below the threshold no single photon can free an electron, and electrons don't accumulate energy from many photons.",
      },
    },
    {
      kind: "formal",
      title: "Photons, matter waves and uncertainty",
      body: md`**Photons.** Light of frequency $f$ and wavelength $\lambda$ comes in photons of
$$E = hf = \frac{hc}{\lambda},\qquad p = \frac{E}{c} = \frac{h}{\lambda},$$
with $h = 6.626\,070\,15\times10^{-34}$ J·s (exact in the SI). In convenient units $hc = 1239.84$ eV·nm, so a 500 nm photon carries 2.48 eV. The momentum follows from [[special-relativity]]: a massless particle has $E = pc$.

**Photoelectric effect.** A surface holds its electrons with a minimum binding energy, the work function $\phi$ (2 to 6 eV for metals). One photon frees one electron with at most
$$K_{\max} = hf - \phi.$$
The stopping potential is $V_0 = K_{\max}/e$, and nothing is emitted below the threshold $f_0 = \phi/h$ (wavelength $\lambda_0 = hc/\phi$). Intensity sets the number of photons, so the current, not $K_{\max}$.

**Matter waves.** A particle of momentum $p$ has de Broglie wavelength
$$\lambda = \frac{h}{p},$$
with $p = \sqrt{2mK}$ at low speed (and $pc = \sqrt{K^2 + 2Kmc^2}$ in general). An electron accelerated through 100 V has $\lambda = 0.123$ nm, about the spacing of atoms in a crystal.

**Uncertainty.** A wave packet of spatial spread $\Delta x$ is built from wavenumbers $k = 2\pi/\lambda$ spread over $\Delta k$, with $\Delta x\,\Delta k \ge \tfrac12$ (the [[fourier-transform]]'s duration–bandwidth relation in space). Since $p = h/\lambda = \hbar k$, with $\hbar = h/2\pi$,
$$\Delta x\,\Delta p \ge \frac{\hbar}{2}.$$
Here $\Delta x$ and $\Delta p$ are standard deviations. The bound is a property of the state, not of clumsy measurement, and it is reached only by a Gaussian packet.

**Wave–particle duality.** Light and matter both arrive as localised particles (one click per photon or electron) with probabilities that follow wave interference: in a double slit sent one particle at a time, the [[wave-optics|fringe pattern]] builds up dot by dot.`,
    },
    {
      kind: "visualize",
      title: "Photoelectric effect explorer",
      simId: "photoelectric-effect",
      params: { lam: 400, metal: 1, P: 1, V: 0 },
      intro: md`Left: the maximum kinetic energy of the photoelectrons against light frequency for four metals. Right: the photocurrent as the collector voltage is swept, from retarding (negative) to accelerating. The energies and voltages are Einstein's equation exactly; the shape of the current curve is schematic.`,
      prediction: {
        type: "choice",
        prompt: "You double the light's power without changing its wavelength. On the current–voltage graph:",
        options: ["The saturation current doubles, but the stopping voltage stays the same", "The stopping voltage doubles", "Both double", "Nothing changes"],
        explanation: "Twice the power means twice the photons and twice the electrons; each photon still carries hf, so K_max and V₀ are unchanged.",
      },
      explore: md`Lengthen the wavelength until the current vanishes: that is the threshold, and it differs from metal to metal. Notice that the lines on the left are parallel: every metal gives the same slope, $h$ (or $h/e$ in volts per hertz), which is how Millikan measured Planck's constant. Then push into the ultraviolet and watch the stopping voltage climb.`,
    },
    {
      kind: "worked",
      title: "Worked example: violet light on potassium",
      problem: md`Light of 400 nm falls on a surface with work function 2.30 eV. Find the photon energy, the maximum kinetic energy and speed of the photoelectrons, the stopping potential, and the threshold wavelength.`,
      steps: [
        { label: "Photon energy", body: md`$E = hc/\lambda = 1239.8/400 = 3.10$ eV.` },
        { label: "Maximum kinetic energy", body: md`$K_{\max} = 3.10 - 2.30 = 0.80$ eV $= 1.28\times10^{-19}$ J, so $v_{\max} = \sqrt{2K/m_e} = \sqrt{2\times1.28\times10^{-19}/9.109\times10^{-31}} = 5.3\times10^5$ m/s. Far below $c$, so the classical formula is fine.` },
        { label: "Stopping potential", body: md`$V_0 = K_{\max}/e = 0.80$ V. A collector held 0.80 V negative turns back even the fastest electrons.` },
        { label: "Threshold", body: md`$\lambda_0 = hc/\phi = 1239.8/2.30 = 539$ nm. Green light (530 nm) would barely free electrons; red light (700 nm, 1.77 eV per photon) never would, however bright.` },
      ],
      takeaway: "Work in eV and nm with hc = 1240 eV·nm, subtract the work function, and remember that brightness changes how many electrons, never how fast.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "qf-photoelectric" },
    { kind: "independent", title: "On your own", templateIds: ["qf-photon-energy", "qf-photon-rate", "qf-de-broglie", "qf-uncertainty", "qf-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what the photoelectric effect shows about light and how Einstein's equation accounts for it, state the de Broglie relation, and explain where the uncertainty principle comes from.",
      keyIdeas: ["Photons: E = hf = hc/λ, p = h/λ", "K_max = hf − φ; threshold λ₀ = hc/φ; V₀ = K_max/e", "Intensity sets the number of photons and electrons, not their energy", "Matter waves: λ = h/p", "Δx·Δp ≥ ħ/2 from the Fourier trade-off between a wave's extent and its spread of wavelengths", "Particles arrive one at a time; interference sets the probabilities"],
      modelAnswer: md`In the photoelectric effect, light ejects electrons from a metal, but the fastest electrons' energy depends only on the light's frequency, there is a threshold frequency below which nothing is emitted however bright the light, and emission starts instantly. A continuous wave cannot explain this. Einstein proposed that light comes in photons of energy $hf = hc/\lambda$, each absorbed by a single electron, which escapes with at most $K_{\max} = hf - \phi$, where $\phi$ is the work function; the stopping potential is $K_{\max}/e$ and the threshold wavelength $hc/\phi$. Brighter light means more photons and more electrons, not faster ones. Photons also carry momentum $h/\lambda$. De Broglie proposed the converse: a particle of momentum $p$ has wavelength $h/p$, confirmed by electron diffraction. Because a wave confined to a region $\Delta x$ must contain a spread of wavenumbers $\Delta k \ge 1/(2\Delta x)$, and $p = \hbar k$, position and momentum obey $\Delta x\Delta p \ge \hbar/2$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Confining a matter wave in a box or an atom makes only certain wavelengths fit, which quantises energy: [[quantum-bound-states]].
- Photodiodes, solar cells and camera sensors count photons; their response cuts off where a photon can no longer bridge the material's energy gap, just like the photoelectric threshold.
- Electron microscopes and neutron diffraction use matter waves with the [[wave-optics|grating equation]] to image structures and measure crystal spacings.
- The same Fourier trade-off that limits $\Delta x\,\Delta p$ limits a pulse's duration and bandwidth in [[power-spectra|spectral analysis]].
- The spectrum of a hot body, [[thermal-radiation|Planck's law]], was the first place $h$ appeared: it is what you get when the energy of light is counted in photons of $hf$.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["qf-photoelectric", "qf-de-broglie", "qf-millikan"], count: 3, pass: 2 / 3 },
  ],
};
