import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { C_LIGHT, EPS0, distinct } from "./em-shared";

const md = String.raw;
const RAD = Math.PI / 180;
const SOLAR_1AU = 1361; // W/m², total solar irradiance at 1 AU
const GM_SUN = 1.32712440018e20; // m³/s²
const AU = 1.495978707e11; // m

export const templates: ProblemTemplate[] = [
  {
    id: "emw-field-ratio",
    conceptId: "electromagnetic-waves",
    kind: "standard",
    difficulty: 1,
    context: "E = cB in a plane wave",
    generate(rng) {
      if (rng.next() < 0.5) {
        const E0 = rng.pick([0.5, 3, 20, 150, 1000]);
        const ans = (E0 / C_LIGHT) * 1e9;
        return {
          prompt: md`A plane electromagnetic wave in vacuum has an electric-field amplitude of ${E0} V/m. What is the amplitude of its magnetic field, in nanotesla?`,
          answerLabel: "B₀ =",
          answer: { type: "numeric", value: ans, unit: "nT", relTol: 0.005 },
          hints: [md`In a plane wave in vacuum $E = cB$ at every point and instant.`],
          solution: [md`$B_0 = E_0/c = ${E0}/(2.998\times10^8) = ${fmt(ans * 1e-9, 4)}$ T $= ${fmt(ans, 4)}$ nT.`, "The magnetic field looks tiny in tesla, but it carries exactly as much energy as the electric field: B²/(2μ0) = ε0E²/2 when E = cB."],
          misconceptions: distinct(ans, [
            { value: E0 * C_LIGHT * 1e9, errorType: "algebraic", message: "E = cB, so B = E/c: divide by the speed of light." },
            { value: E0 * 1e9, errorType: "conceptual", message: "E and B have different units and are not numerically equal: B = E/c." },
          ]),
        };
      }
      const BnT = rng.pick([0.1, 2, 10, 50]);
      const ans = BnT * 1e-9 * C_LIGHT;
      return {
        prompt: md`A radio wave's magnetic field oscillates with an amplitude of ${BnT} nT. What is the amplitude of its electric field?`,
        answerLabel: "E₀ =",
        answer: { type: "numeric", value: ans, unit: "V/m", relTol: 0.005 },
        hints: [md`$E_0 = cB_0$.`],
        solution: [md`$E_0 = cB_0 = 2.998\times10^8\times${BnT}\times10^{-9} = ${fmt(ans, 4)}$ V/m.`],
        misconceptions: distinct(ans, [
          { value: (BnT * 1e-9) / C_LIGHT, errorType: "algebraic", message: "E = cB: multiply by c." },
          { value: BnT * C_LIGHT, errorType: "unit", message: "Convert nanotesla to tesla first." },
        ]),
      };
    },
  },
  {
    id: "emw-intensity",
    conceptId: "electromagnetic-waves",
    kind: "standard",
    difficulty: 2,
    context: "intensity and field amplitude",
    generate(rng) {
      if (rng.next() < 0.5) {
        const E0 = rng.pick([10, 50, 200, 800, 3000]);
        const ans = 0.5 * C_LIGHT * EPS0 * E0 * E0;
        return {
          prompt: md`A plane wave in vacuum has an electric-field amplitude of ${E0} V/m. What is its intensity?`,
          answerLabel: "I =",
          answer: { type: "numeric", value: ans, unit: "W/m^2", relTol: 0.005 },
          hints: [md`The Poynting vector $S = EB/\mu_0 = E^2/(\mu_0c)$ oscillates as $\cos^2$; its average is half its peak.`, md`$I = \langle S\rangle = \tfrac12c\varepsilon_0E_0^2 = E_0^2/(2\mu_0c)$.`],
          solution: [md`$I = \tfrac12c\varepsilon_0E_0^2 = \tfrac12\times2.998\times10^8\times8.854\times10^{-12}\times${E0}^2 = ${fmt(ans, 4)}$ W/m².`, md`In terms of the rms field, $I = c\varepsilon_0E_{\text{rms}}^2$ with $E_{\text{rms}} = E_0/\sqrt2 = ${fmt(E0 / Math.SQRT2, 4)}$ V/m.`],
          misconceptions: distinct(ans, [
            { value: C_LIGHT * EPS0 * E0 * E0, errorType: "conceptual", message: "That is the peak of S. The time average of cos² is ½: I = ½cε0E0²." },
            { value: 0.5 * EPS0 * E0 * E0, errorType: "conceptual", message: "½ε0E0² is (twice the electric part of) an energy density in J/m³. Intensity is energy density times speed: multiply by c." },
          ]),
        };
      }
      const src = rng.pick([
        { name: "Sunlight at the top of the atmosphere", I: 1361 },
        { name: "Sunlight at the ground on a clear day", I: 1000 },
        { name: "A 5 mW laser pointer focused to a 1 mm² spot", I: 5000 },
        { name: "Mobile-phone exposure guidance at 1.8 GHz", I: 9 },
      ]);
      const ans = Math.sqrt((2 * src.I) / (C_LIGHT * EPS0));
      return {
        prompt: md`${src.name} has an intensity of ${src.I} W/m². Treating it as a plane wave, what is the amplitude of its electric field?`,
        answerLabel: "E₀ =",
        answer: { type: "numeric", value: ans, unit: "V/m", relTol: 0.005 },
        hints: [md`$I = \tfrac12c\varepsilon_0E_0^2$; solve for $E_0$.`],
        solution: [md`$E_0 = \sqrt{\dfrac{2I}{c\varepsilon_0}} = \sqrt{\dfrac{2\times${src.I}}{2.998\times10^8\times8.854\times10^{-12}}} = ${fmt(ans, 4)}$ V/m.`, md`The magnetic amplitude is $E_0/c = ${fmt((ans / C_LIGHT) * 1e6, 4)}$ μT.`],
        misconceptions: distinct(ans, [
          { value: Math.sqrt(src.I / (C_LIGHT * EPS0)), errorType: "conceptual", message: "That is the rms field. The amplitude is √2 times larger, because I = ½cε0E0²." },
          { value: (2 * src.I) / (C_LIGHT * EPS0), errorType: "algebraic", message: "I depends on E0², so take the square root." },
        ]),
      };
    },
  },
  {
    id: "emw-point-source",
    conceptId: "electromagnetic-waves",
    kind: "standard",
    difficulty: 2,
    context: "field strength from an isotropic transmitter",
    generate(rng) {
      const s = rng.pick([
        { name: "A 50 kW broadcast transmitter", P: 50e3, r: [5, 10, 30], unit: "km", f: 1000 },
        { name: "A 1 W handheld radio", P: 1, r: [0.5, 1, 3], unit: "m", f: 1 },
        { name: "A 10 W Wi-Fi access point (effective radiated power)", P: 10, r: [2, 5, 20], unit: "m", f: 1 },
      ]);
      const rr = rng.pick(s.r);
      const r = rr * s.f;
      const I = s.P / (4 * Math.PI * r * r);
      const ans = Math.sqrt((2 * I) / (C_LIGHT * EPS0));
      return {
        prompt: md`${s.name} radiates equally in all directions. Far from it, ${rr} ${s.unit} away, what is the amplitude of the electric field of its wave?`,
        answerLabel: "E₀ =",
        answer: { type: "numeric", value: ans, unit: "V/m", relTol: 0.005 },
        hints: [md`The power spreads over a sphere: $I = P/(4\pi r^2)$.`, md`Then $E_0 = \sqrt{2I/(c\varepsilon_0)}$.`],
        solution: [
          md`$I = \dfrac{${fmt(s.P, 3)}}{4\pi\times(${fmt(r, 3)})^2} = ${fmt(I, 4)}$ W/m².`,
          md`$E_0 = \sqrt{2I/(c\varepsilon_0)} = ${fmt(ans, 4)}$ V/m.`,
          "The field falls as 1/r, not 1/r²: intensity goes as E², and it is the intensity that falls as 1/r². That slow fall-off is why radiated fields dominate the static ones (∝ 1/r²) far from a source.",
        ],
        misconceptions: distinct(ans, [
          { value: Math.sqrt((2 * s.P) / (r * r) / (C_LIGHT * EPS0)), errorType: "conceptual", message: "The power spreads over the area of a sphere, 4πr²." },
          { value: Math.sqrt(I / (C_LIGHT * EPS0)), errorType: "conceptual", message: "That is the rms field. The amplitude is √2 times it: I = ½cε0E0²." },
          ...(s.f > 1 ? [{ value: Math.sqrt((2 * (s.P / (4 * Math.PI * rr * rr))) / (C_LIGHT * EPS0)), errorType: "unit" as const, message: "Convert kilometres to metres." }] : []),
        ]),
      };
    },
  },
  {
    id: "emw-radiation-pressure",
    conceptId: "electromagnetic-waves",
    kind: "standard",
    difficulty: 2,
    context: "force of light on a surface",
    generate(rng) {
      const P = rng.pick([1, 5, 20, 100, 1000]);
      const reflect = rng.next() < 0.5;
      const ans = ((reflect ? 2 : 1) * P) / C_LIGHT * 1e9;
      return {
        prompt: md`A ${P} W laser beam strikes a surface at normal incidence and is ${reflect ? "completely reflected by a mirror" : "completely absorbed by a black target"}. What force does the light exert, in nanonewtons?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: ans, unit: "nN", relTol: 0.005 },
        hints: [md`Light carries momentum $U/c$ for energy $U$, so a beam of power $P$ delivers momentum $P/c$ per second.`, reflect ? md`A mirror reverses the momentum: the change is twice the incoming momentum.` : md`An absorber takes up all the incoming momentum.`],
        solution: [
          reflect ? md`$F = 2P/c = 2\times${P}/(2.998\times10^8) = ${fmt(ans * 1e-9, 4)}$ N $= ${fmt(ans, 4)}$ nN.` : md`$F = P/c = ${P}/(2.998\times10^8) = ${fmt(ans * 1e-9, 4)}$ N $= ${fmt(ans, 4)}$ nN.`,
          "Tiny, but measurable with a torsion balance, and large enough to steer spacecraft over months and to trap microscopic beads in optical tweezers.",
        ],
        misconceptions: distinct(ans, [
          reflect
            ? { value: (P / C_LIGHT) * 1e9, errorType: "conceptual", message: "Reflection reverses the light's momentum, so the change is 2P/c per second, twice the absorbed case." }
            : { value: ((2 * P) / C_LIGHT) * 1e9, errorType: "conceptual", message: "An absorber only stops the light: F = P/c. The factor 2 is for a mirror, which reverses the momentum." },
          { value: P * C_LIGHT * 1e9, errorType: "algebraic", message: "Momentum is energy divided by c: F = P/c." },
        ]),
      };
    },
  },
  {
    id: "emw-polarisers",
    conceptId: "electromagnetic-waves",
    kind: "standard",
    difficulty: 2,
    context: "Malus's law through polarising filters",
    generate(rng) {
      const I0 = rng.pick([100, 400, 1000]);
      const three = rng.next() < 0.5;
      if (!three) {
        const th = rng.pick([20, 30, 45, 60, 70]);
        const ans = 0.5 * I0 * Math.cos(th * RAD) ** 2;
        return {
          prompt: md`Unpolarised light of intensity ${I0} W/m² passes through a polarising filter and then a second one whose axis is at ${th}° to the first. What intensity emerges?`,
          answerLabel: "I =",
          answer: { type: "numeric", value: ans, unit: "W/m^2", relTol: 0.005 },
          hints: [md`An ideal polariser passes half of unpolarised light, leaving it polarised along its axis.`, md`Then Malus's law: $I = I_1\cos^2\theta$.`],
          solution: [md`After the first: $I_1 = ${I0}/2 = ${I0 / 2}$ W/m².`, md`After the second: $I = ${I0 / 2}\cos^2${th}° = ${fmt(ans, 4)}$ W/m².`, "The field component along the second axis is E cos θ, and intensity goes as the field squared."],
          misconceptions: distinct(ans, [
            { value: I0 * Math.cos(th * RAD) ** 2, errorType: "assumption", message: "Unpolarised light loses half its intensity at the first polariser." },
            { value: 0.5 * I0 * Math.cos(th * RAD), errorType: "conceptual", message: "The field is reduced by cos θ; intensity goes as the field squared, so by cos² θ." },
          ]),
        };
      }
      const ans = 0.5 * I0 * Math.cos(45 * RAD) ** 4;
      return {
        prompt: md`Two polarising filters are crossed (axes at 90°), so no light gets through. A third filter is slipped between them with its axis at 45° to both. Unpolarised light of intensity ${I0} W/m² is incident on the first. What intensity now emerges from the last?`,
        answerLabel: "I =",
        answer: { type: "numeric", value: ans, unit: "W/m^2", relTol: 0.005 },
        hints: [md`Apply Malus's law at each filter in turn, starting with $I_0/2$ after the first.`],
        solution: [md`After the first: $I_0/2 = ${I0 / 2}$ W/m². After the middle one: $\times\cos^245° = \tfrac12$. After the last: $\times\cos^245° = \tfrac12$ again.`, md`$I = \tfrac{I_0}{2}\cdot\tfrac12\cdot\tfrac12 = I_0/8 = ${fmt(ans, 4)}$ W/m².`, "Adding a filter lets light through: each filter projects the field onto its own axis, and the middle one turns the polarisation halfway."],
        misconceptions: distinct(ans, [
          { value: 0, errorType: "conceptual", message: "The middle filter re-polarises the light at 45°, which has a component along the last axis." },
          { value: I0 / 4, errorType: "assumption", message: "There are two Malus factors of cos² 45° = ½ after the first filter's ½: I0/8." },
          { value: I0 / 2, errorType: "conceptual", message: "Each filter after the first passes cos² 45° = ½ of what reaches it." },
        ]),
      };
    },
  },
  {
    id: "emw-wavelength-in-medium",
    conceptId: "electromagnetic-waves",
    kind: "standard",
    difficulty: 2,
    context: "wave speed in a dielectric",
    generate(rng) {
      const mat = rng.pick([
        { name: "ice", er: 3.2 },
        { name: "PTFE (Teflon)", er: 2.1 },
        { name: "an FR-4 circuit board", er: 4.4 },
        { name: "dry concrete", er: 5 },
      ]);
      const fGHz = rng.pick([1, 2.45, 5.8, 10]);
      const ans = (C_LIGHT / (fGHz * 1e9 * Math.sqrt(mat.er))) * 100;
      return {
        prompt: md`A ${fGHz} GHz wave travels through ${mat.name}, a non-magnetic insulator with relative permittivity ${mat.er} at this frequency. What is its wavelength inside the material, in centimetres?`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: ans, unit: "cm", relTol: 0.005 },
        hints: [md`In a medium, $\varepsilon_0 \to \varepsilon_r\varepsilon_0$ in the wave equation, so $v = 1/\sqrt{\mu_0\varepsilon_r\varepsilon_0} = c/\sqrt{\varepsilon_r}$.`, md`The frequency is unchanged; $\lambda = v/f$.`],
        solution: [
          md`$v = c/\sqrt{\varepsilon_r} = 2.998\times10^8/\sqrt{${mat.er}} = ${fmt(C_LIGHT / Math.sqrt(mat.er), 4)}$ m/s; the refractive index is $n = \sqrt{\varepsilon_r} = ${fmt(Math.sqrt(mat.er), 3)}$.`,
          md`$\lambda = v/f = ${fmt(C_LIGHT / Math.sqrt(mat.er), 4)}/(${fGHz}\times10^9) = ${fmt(ans, 4)}$ cm, against ${fmt((C_LIGHT / (fGHz * 1e9)) * 100, 4)} cm in vacuum.`,
          "Circuit-board designers use exactly this to size antennas and transmission lines; at optical frequencies n² is the optical permittivity, which is why water's n = 1.33 is far from √80.",
        ],
        misconceptions: distinct(ans, [
          { value: (C_LIGHT / (fGHz * 1e9 * mat.er)) * 100, errorType: "conceptual", message: "The speed goes as 1/√(ε_r), not 1/ε_r: n = √ε_r." },
          { value: (C_LIGHT / (fGHz * 1e9)) * 100, errorType: "assumption", message: "That is the vacuum wavelength. The wave is slower in the material, so its wavelength is shorter by √ε_r." },
        ]),
      };
    },
  },
  {
    id: "emw-concept",
    conceptId: "electromagnetic-waves",
    kind: "conceptual",
    difficulty: 2,
    context: "structure of a plane wave",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A plane wave travels in the +z direction with its electric field along +x at some instant and place. The magnetic field there points along:",
          options: ["+y", "−y", "+z", "+x"],
          fb: [
            "Right. The Poynting vector E × B points along the travel direction: x̂ × ŷ = ẑ.",
            "Then E × B would point along −z, against the travel direction.",
            "The fields of a plane wave in vacuum are transverse: ∇·B = 0 rules out a component along z.",
            "B is perpendicular to E, not parallel.",
          ],
        },
        {
          prompt: "Which step in deriving the wave equation from Maxwell's equations needs the displacement current?",
          options: [
            "Taking the curl of Faraday's law and substituting ∇×B: without μ0ε0∂E/∂t there is no second time derivative and no wave",
            "Showing that ∇·E = 0 in vacuum",
            "Showing that B has no divergence",
            "None: Faraday's law alone gives the wave equation",
          ],
          fb: [
            "Right. ∇×(∇×E) = −∂(∇×B)/∂t, and only Maxwell's term turns the right side into −μ0ε0 ∂²E/∂t². Without it, a changing E couldn't regenerate B.",
            "That's Gauss's law with no charge; no displacement current involved.",
            "That's Gauss's law for magnetism.",
            "Faraday's law alone says a changing B makes E; the wave needs the reverse as well.",
          ],
        },
        {
          prompt: "In an electromagnetic plane wave in vacuum, how is the energy shared between the electric and magnetic fields?",
          options: ["Equally, at every point and instant", "Almost all in the electric field, because B = E/c is tiny", "Almost all in the magnetic field", "It alternates between them, like a pendulum"],
          fb: [
            "Right. u_E = ½ε0E² and u_B = B²/(2μ0) = ε0E²/2 when B = E/c: equal shares, oscillating in phase.",
            "B is small in tesla, but it is divided by μ0, which is also small: the energies match.",
            "With B = E/c the two energy densities are exactly equal.",
            "In a travelling wave E and B are in phase, both peaking together; the alternation happens in a standing wave or an LC circuit.",
          ],
        },
        {
          prompt: "Two linearly polarised waves of equal amplitude, one along x and one along y, travel together along z. If the y wave lags the x wave by a quarter cycle, the result is:",
          options: ["Circularly polarised: the field's tip traces a circle", "Linearly polarised at 45°", "Unpolarised", "Zero: they cancel"],
          fb: [
            "Right. With equal amplitudes and a 90° phase difference, E = E0(cos ωt, sin ωt) at a fixed point: constant length, rotating direction.",
            "In phase (or 180° apart) they would give linear polarisation at ±45°.",
            "Unpolarised light has a randomly varying phase; here the phase is fixed.",
            "Perpendicular fields can't cancel each other.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["E, B and the direction of travel form a right-handed set, with E = cB."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "emw-solar-sail",
    conceptId: "electromagnetic-waves",
    kind: "transfer",
    difficulty: 3,
    context: "accelerating a solar sail",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const m = rng.pick([5, 10, 50, 200]);
      const side = rng.pick([6, 10, 20, 40]);
      const dAU = rng.pick([0.7, 1, 1.5]);
      const A = side * side;
      const I = SOLAR_1AU / (dAU * dAU);
      const a = (2 * I * A) / (C_LIGHT * m);
      const ans = a * 1000;
      const g = GM_SUN / (dAU * AU) ** 2;
      return {
        prompt: md`A spacecraft of total mass ${m} kg carries a square, perfectly reflecting solar sail ${side} m on a side, held face-on to the Sun at ${dAU} AU. The solar intensity at 1 AU is 1361 W/m² and falls as the inverse square of distance. What acceleration does sunlight give the craft, in mm/s²?`,
        answerLabel: "a =",
        answer: { type: "numeric", value: ans, unit: "mm/s^2", relTol: 0.005 },
        hints: [md`Intensity at ${dAU} AU: $I = 1361/${dAU}^2$ W/m².`, md`A perfect reflector at normal incidence feels pressure $2I/c$; force $= 2IA/c$; then $a = F/m$.`],
        solution: [
          md`$I = 1361/${dAU}^2 = ${fmt(I, 4)}$ W/m²; pressure $2I/c = ${fmt((2 * I) / C_LIGHT, 4)}$ Pa.`,
          md`$F = (2I/c)A = ${fmt((2 * I) / C_LIGHT, 4)}\times${A} = ${fmt(a * m, 4)}$ N, so $a = F/m = ${fmt(a, 4)}$ m/s² $= ${fmt(ans, 4)}$ mm/s².`,
          md`The Sun's gravity there is $GM_\odot/r^2 = ${fmt(g * 1000, 4)}$ mm/s², so light provides ${fmt((a / g) * 100, 3)}% of it. Both fall as $1/r^2$, so that ratio is the same at every distance: it is set by the sail's area per unit mass. Tilting the sail lets it gain or lose orbital speed and spiral outward or inward.`,
        ],
        misconceptions: distinct(ans, [
          { value: ((I * A) / (C_LIGHT * m)) * 1000, errorType: "conceptual", message: "A reflecting sail reverses the light's momentum: pressure 2I/c, twice the absorbed value." },
          { value: ((2 * SOLAR_1AU * A) / (C_LIGHT * m)) * 1000, errorType: "assumption", message: `At ${dAU} AU the intensity is 1361/${dAU}², not 1361 W/m².` },
          { value: ((2 * SOLAR_1AU * dAU * dAU * A) / (C_LIGHT * m)) * 1000, errorType: "algebraic", message: "Intensity falls with distance: divide by d², don't multiply." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "electromagnetic-waves",
  minutes: 55,
  objective: "Derive the electromagnetic wave equation from Maxwell's equations, use c = 1/√(μ0ε0) and E = cB, compute intensity, energy flow and radiation pressure with the Poynting vector, and describe and manipulate polarisation.",
  stages: [
    {
      kind: "motivation",
      title: "Light is electromagnetism",
      body: md`In 1862 Maxwell calculated the speed at which a disturbance in his equations would travel. The answer came out from two constants measured on a laboratory bench with charges and currents, and it matched the measured speed of light. "We can scarcely avoid the inference," he wrote, "that light consists in the transverse undulations of the same medium which is the cause of electric and magnetic phenomena." Twenty-five years later Hertz made such waves with a spark gap and detected them across his laboratory.

Radio, Wi-Fi, microwaves, infrared, visible light, X-rays: one phenomenon, at different frequencies. This lesson derives the wave, then asks how much energy and momentum it carries and what its polarisation means.`,
    },
    {
      kind: "intuition",
      title: "Fields that keep each other going",
      body: md`Faraday's law says a changing magnetic field creates a circulating electric field. Maxwell's displacement current says a changing electric field creates a circulating magnetic field. Far from any charges, each can sustain the other: a changing $\mathbf E$ makes a $\mathbf B$, whose change makes more $\mathbf E$ a little further along, and the disturbance runs off at a speed fixed by how strongly each field responds to the other, set by $\mu_0$ and $\varepsilon_0$.

In the simplest such wave, a **plane wave**, $\mathbf E$ and $\mathbf B$ are perpendicular to each other and to the direction of travel, oscillate in step, and always have $E = cB$. The wave carries energy in the direction $\mathbf E\times\mathbf B$, and with it momentum, so it pushes on whatever absorbs or reflects it. The direction in which $\mathbf E$ points, fixed, rotating or random, is its **polarisation**.`,
      question: {
        type: "choice",
        prompt: "In a plane electromagnetic wave, at the instant the electric field at a point is at its maximum, the magnetic field there is:",
        options: ["Also at its maximum", "Zero", "Half its maximum", "At its minimum, pointing the opposite way"],
        explanation: "In a travelling plane wave E and B oscillate in phase, with E = cB at every point and instant.",
      },
    },
    {
      kind: "formal",
      title: "From Maxwell's equations to the wave",
      body: md`**The wave equation.** In vacuum with no charges or currents, Maxwell's equations are $\nabla\cdot\mathbf E = 0$, $\nabla\cdot\mathbf B = 0$, $\nabla\times\mathbf E = -\partial\mathbf B/\partial t$ and $\nabla\times\mathbf B = \mu_0\varepsilon_0\,\partial\mathbf E/\partial t$. Take the curl of Faraday's law and use the identity $\nabla\times(\nabla\times\mathbf E) = \nabla(\nabla\cdot\mathbf E) - \nabla^2\mathbf E$:
$$-\nabla^2\mathbf E = -\frac{\partial}{\partial t}(\nabla\times\mathbf B) = -\mu_0\varepsilon_0\frac{\partial^2\mathbf E}{\partial t^2}\quad\Longrightarrow\quad \nabla^2\mathbf E = \mu_0\varepsilon_0\frac{\partial^2\mathbf E}{\partial t^2},$$
and the same for $\mathbf B$. Each component obeys the [[wave-equation]] with the [[laplacian]] on the left, and wave speed
$$c = \frac{1}{\sqrt{\mu_0\varepsilon_0}} = 299\,792\,458\ \text{m/s}.$$
Since 2019, $c$ is exact by definition of the metre and $\varepsilon_0 = 1/(\mu_0c^2)$ follows from the measured $\mu_0$.

**Plane waves.** $\mathbf E = E_0\cos(kz - \omega t)\,\hat{\mathbf x}$ solves it when $\omega = ck$ (so $\lambda f = c$). Gauss's law makes the wave transverse (no $E_z$). Faraday's law, $\partial E_x/\partial z = -\partial B_y/\partial t$, gives $\mathbf B = (E_0/c)\cos(kz - \omega t)\,\hat{\mathbf y}$: in phase with $\mathbf E$, perpendicular to it, and
$$E = cB.$$
$\mathbf E$, $\mathbf B$ and the direction of travel $\hat{\mathbf k}$ form a right-handed set.

**Energy flow.** The energy density $u = \tfrac12\varepsilon_0E^2 + \dfrac{B^2}{2\mu_0}$ splits equally between the fields when $E = cB$. The **Poynting vector**
$$\mathbf S = \frac{1}{\mu_0}\mathbf E\times\mathbf B$$
is the power per unit area carried, pointing along $\hat{\mathbf k}$. Its time average is the **intensity**
$$I = \langle S\rangle = \frac{E_0^2}{2\mu_0c} = \tfrac12c\varepsilon_0E_0^2 = c\varepsilon_0E_{\text{rms}}^2.$$
From a source of power $P$ radiating evenly, $I = P/(4\pi r^2)$, so $E_0 \propto 1/r$.

**Momentum and radiation pressure.** A wave carrying energy $U$ carries momentum $U/c$. At normal incidence the pressure is $I/c$ on a perfect absorber and $2I/c$ on a perfect reflector.

**Polarisation.** The general plane wave along $z$ is $\mathbf E = \big(E_{0x}\cos(kz - \omega t),\ E_{0y}\cos(kz - \omega t + \delta),\ 0\big)$. If $\delta = 0$ or $\pi$ the polarisation is linear; if $E_{0x} = E_{0y}$ and $\delta = \pm\pi/2$ it is circular; otherwise elliptical. An ideal polariser transmits the component of $\mathbf E$ along its axis: linearly polarised light at angle $\theta$ to the axis emerges with
$$I = I_0\cos^2\theta\qquad(\text{Malus's law}),$$
and unpolarised light loses half its intensity.

**In matter.** In a non-magnetic insulator $\varepsilon_0 \to \varepsilon_r\varepsilon_0$, so $v = c/\sqrt{\varepsilon_r}$ and the refractive index is $n = \sqrt{\varepsilon_r}$, with $\varepsilon_r$ taken at the wave's frequency.

**Assumptions.** Plane waves are the far-field limit, many wavelengths from the source; linear, isotropic media.`,
    },
    {
      kind: "visualize",
      title: "Plane-wave visualiser",
      simId: "em-plane-wave",
      params: { E: 1000, ratio: 45, delta: 0, analyser: 0 },
      intro: md`A plane wave travelling to the right, drawn in perspective: $\mathbf E$ (amber), $\mathbf B$ (blue) and the Poynting vector $\mathbf S$ (white) sampled along the axis. On the right, the tip of $\mathbf E$ at one point, seen by someone the wave is approaching, and the fraction an ideal polariser (the analyser) would pass. Set the amplitude split between $x$ and $y$ and the phase $\delta$ between them.`,
      prediction: {
        type: "choice",
        prompt: "With equal x and y amplitudes (split 45°) and the phase δ set to 90°, what does a polariser pass as you rotate it?",
        options: ["Half the intensity at every angle", "Everything at 45° and nothing at 135°", "Nothing at any angle", "Everything at 0° and nothing at 90°"],
        explanation: "Circularly polarised light has equal field components along every direction on average, so an ideal polariser passes half at any angle, just as for unpolarised light. A quarter-wave plate is needed to tell them apart.",
      },
      explore: md`Start with δ = 0: the wave is linearly polarised at the split angle, and the analyser follows Malus's law, passing $\cos^2$ of the angle between them. Set δ = 90° and watch $\mathbf E$ corkscrew: the tip traces a circle. Notice that $\mathbf S$ never points backwards, and that for circular polarisation it is constant in time. Change the amplitude: intensity and radiation pressure go as $E_0^2$.`,
    },
    {
      kind: "worked",
      title: "Worked example: sunlight at the Earth",
      problem: md`Sunlight above the atmosphere has an intensity of 1361 W/m². Find the amplitudes of its electric and magnetic fields, and the force it exerts on a perfectly reflecting sail of 100 m × 100 m held face-on.`,
      steps: [
        { label: "Electric field", body: md`$E_0 = \sqrt{2I/(c\varepsilon_0)} = \sqrt{2\times1361/(2.998\times10^8\times8.854\times10^{-12})} = 1.01\times10^3$ V/m, an rms value of 716 V/m.` },
        { label: "Magnetic field", body: md`$B_0 = E_0/c = 3.38$ μT, a tenth of the Earth's static field, oscillating at about $5\times10^{14}$ Hz.` },
        { label: "Pressure and force", body: md`Reflected: $p = 2I/c = 9.08\times10^{-6}$ Pa. On $10^4$ m², $F = 0.091$ N, about the weight of a 9 g mass on Earth, but acting continuously with no propellant.` },
        { label: "Check", body: md`The energy density is $u = I/c = 4.54\times10^{-6}$ J/m³, half electric and half magnetic; the absorbed pressure $I/c$ equals it, as it must for radiation moving in one direction.` },
      ],
      takeaway: "Intensity fixes the field amplitudes through I = ½cε0E0², and the momentum flux I/c sets the radiation pressure.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "emw-field-ratio" },
    { kind: "independent", title: "On your own", templateIds: ["emw-intensity", "emw-point-source", "emw-radiation-pressure", "emw-polarisers", "emw-wavelength-in-medium", "emw-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Derive the wave equation for E from Maxwell's equations in vacuum, explain why the wave is transverse with E = cB, give the Poynting vector, intensity and radiation pressure, and describe linear and circular polarisation and Malus's law.",
      keyIdeas: [
        "Curl of Faraday + Ampère–Maxwell gives ∇²E = μ0ε0 ∂²E/∂t², so c = 1/√(μ0ε0)",
        "Gauss's laws make the wave transverse; Faraday gives E = cB, in phase, E × B along k",
        "S = E × B/μ0; I = ½cε0E0²; equal energy in E and B",
        "Radiation pressure I/c absorbed, 2I/c reflected",
        "Polarisation: linear (δ = 0), circular (equal amplitudes, δ = ±90°); Malus I = I0 cos²θ; unpolarised loses half",
      ],
      modelAnswer: md`In vacuum, taking the curl of Faraday's law and substituting the Ampère–Maxwell law (with $\nabla\cdot\mathbf E = 0$) gives $\nabla^2\mathbf E = \mu_0\varepsilon_0\,\partial^2\mathbf E/\partial t^2$, a wave equation with speed $c = 1/\sqrt{\mu_0\varepsilon_0}$, which is the speed of light. For a plane wave the divergence equations forbid components along the direction of travel, and Faraday's law gives a magnetic field perpendicular to $\mathbf E$, in phase with it, with $E = cB$; $\mathbf E\times\mathbf B$ points along the travel direction. The energy is shared equally between the fields, and the Poynting vector $\mathbf S = \mathbf E\times\mathbf B/\mu_0$ gives the power per area, averaging to $I = \tfrac12c\varepsilon_0E_0^2$. The wave carries momentum $U/c$, so it exerts pressure $I/c$ on an absorber and $2I/c$ on a mirror. Its polarisation is the pattern traced by $\mathbf E$: linear when the $x$ and $y$ components are in phase, circular when they are equal and a quarter cycle apart; a polariser passes $\cos^2\theta$ of linearly polarised light and half of unpolarised light.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[wave-optics]] treats light as exactly these waves: interference, diffraction and thin films are superpositions of solutions of the wave equation, and polarisation explains glare-cutting sunglasses and LCD screens.
- At the [[quantum-foundations|quantum]] level the wave's energy and momentum come in photons, $E = hf$ and $p = h/\lambda$, consistent with momentum $U/c$.
- Antennas are designed so that the radiated $\mathbf S$ goes where it is wanted; the $1/r$ fall-off of $E$ sets the range of every radio link.
- Radiation pressure shapes comet tails, limits how massive a star can be, and holds atoms and microscopic beads in laser traps.
- In conductors the displacement current loses to conduction and the wave decays within a skin depth: the reason metals are shiny and why submarines are hard to reach by radio.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["emw-intensity", "emw-polarisers", "emw-solar-sail"], count: 3, pass: 2 / 3 },
  ],
};
