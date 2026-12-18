import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { EPS0, MU0, distinct } from "./em-shared";

const md = String.raw;

const MEDIA = [
  { name: "sea water", sigma: 4, er: 81 },
  { name: "lake water", sigma: 0.01, er: 80 },
  { name: "wet soil", sigma: 0.01, er: 20 },
  { name: "dry sandy soil", sigma: 1e-4, er: 4 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "maxw-displacement-rate",
    conceptId: "maxwell-equations",
    kind: "standard",
    difficulty: 2,
    context: "displacement current in a charging capacitor",
    generate(rng) {
      const Rcm = rng.pick([2, 5, 8, 10]);
      const I = rng.pick([0.1, 0.5, 2, 5]);
      const R = Rcm / 100;
      const A = Math.PI * R * R;
      const ans = I / (EPS0 * A);
      return {
        prompt: md`A parallel-plate capacitor with circular plates of radius ${Rcm} cm is being charged by a steady current of ${I} A. Ignoring fringing, how fast is the electric field between the plates increasing?`,
        answerLabel: "dE/dt =",
        answer: { type: "numeric", value: ans, unit: "V/(m s)", relTol: 0.005 },
        hints: [md`Between the plates $E = \sigma/\varepsilon_0 = Q/(\varepsilon_0A)$.`, md`So $dE/dt = I/(\varepsilon_0A)$: the displacement current $\varepsilon_0A\,dE/dt$ equals the conduction current in the wires.`],
        solution: [
          md`$A = \pi R^2 = \pi\times${fmt(R, 2)}^2 = ${fmt(A, 4)}$ m².`,
          md`$\dfrac{dE}{dt} = \dfrac{I}{\varepsilon_0A} = \dfrac{${I}}{8.854\times10^{-12}\times${fmt(A, 4)}} = ${fmt(ans, 4)}$ V/(m s).`,
          "That enormous rate is what a modest current means in terms of field: the displacement current ε0 dΦ_E/dt is the same size as the current in the wires, so Ampère's law gives the same magnetic field whichever surface you choose.",
        ],
        misconceptions: distinct(ans, [
          { value: I / EPS0, errorType: "conceptual", message: "The current spreads over the plate area: E = Q/(ε0A), so dE/dt = I/(ε0A)." },
          { value: I / (EPS0 * Math.PI * Rcm * Rcm), errorType: "unit", message: "Convert the radius to metres before finding the area." },
          { value: I * EPS0 * A, errorType: "algebraic", message: "I = ε0A dE/dt, so dE/dt = I/(ε0A): divide, don't multiply." },
        ]),
      };
    },
  },
  {
    id: "maxw-capacitor-field",
    conceptId: "maxwell-equations",
    kind: "standard",
    difficulty: 3,
    context: "magnetic field between charging capacitor plates",
    generate(rng) {
      const Rcm = rng.pick([4, 5, 10]);
      const I = rng.pick([0.5, 1, 2, 4]);
      const inside = rng.next() < 0.6;
      const rcm = inside ? rng.pick([0.3, 0.5, 0.8]) * Rcm : rng.pick([1.5, 2]) * Rcm;
      const R = Rcm / 100;
      const r = rcm / 100;
      const ans = (inside ? (MU0 * I * r) / (2 * Math.PI * R * R) : (MU0 * I) / (2 * Math.PI * r)) * 1e6;
      return {
        prompt: md`A capacitor with circular plates of radius ${Rcm} cm, a few millimetres apart, is charged by a steady ${I} A. In the gap between the plates, what is the magnetic field ${fmt(rcm, 3)} cm from the axis, in microtesla? (The field between the plates is uniform; ignore fringing.)`,
        answerLabel: "B =",
        answer: { type: "numeric", value: ans, unit: "uT", relTol: 0.005 },
        hints: [
          md`Use the Ampère–Maxwell law around a circle of radius $r$ in the gap: $B\cdot2\pi r = \mu_0\varepsilon_0\,d\Phi_E/dt$, since no conduction current crosses the gap.`,
          inside ? md`The circle encloses only the fraction $(r/R)^2$ of the plate area, so it captures that fraction of the displacement current $I$.` : md`Outside the plates the circle captures all the changing flux: the displacement current through it is the full $I$.`,
        ],
        solution: inside
          ? [md`$\varepsilon_0\,d\Phi_E/dt$ through the circle is $I(r/R)^2$, so $B\cdot2\pi r = \mu_0I r^2/R^2$ and $B = \dfrac{\mu_0Ir}{2\pi R^2}$.`, md`$B = 1.2566\times10^{-6}\times${I}\times${fmt(r, 3)}/(2\pi\times${fmt(R, 3)}^2) = ${fmt(ans, 4)}$ μT.`, "It grows linearly with r, exactly like the field inside a wire carrying the same current spread over the same area."]
          : [md`The circle encloses all of the displacement current, $I$: $B = \dfrac{\mu_0I}{2\pi r} = ${fmt(ans, 4)}$ μT.`, "Outside the plates the field is the same as next to the wire: the displacement current makes the current look continuous across the gap."],
        misconceptions: distinct(
          ans,
          inside
            ? [
                { value: 0, errorType: "conceptual", message: "No charge crosses the gap, but the changing electric flux there acts as a current (the displacement current) and has a magnetic field around it." },
                { value: ((MU0 * I) / (2 * Math.PI * r)) * 1e6, errorType: "conceptual", message: "A circle smaller than the plates captures only the fraction (r/R)² of the changing flux, hence of the displacement current." },
              ]
            : [
                { value: 0, errorType: "conceptual", message: "No charge crosses the gap, but the changing electric flux there acts as a current (the displacement current) and has a magnetic field around it." },
                { value: ((MU0 * I * r) / (2 * Math.PI * R * R)) * 1e6, errorType: "conceptual", message: "Outside the plates, the circle encloses all the changing flux, so the displacement current through it is the full I." },
              ],
        ),
      };
    },
  },
  {
    id: "maxw-crossover-frequency",
    conceptId: "maxwell-equations",
    kind: "standard",
    difficulty: 3,
    context: "conduction versus displacement current in a medium",
    generate(rng) {
      const m = rng.pick(MEDIA);
      const ans = m.sigma / (2 * Math.PI * m.er * EPS0) / 1e6;
      return {
        prompt: md`In ${m.name} (conductivity $\sigma = ${fmt(m.sigma, 2)}$ S/m, relative permittivity $\varepsilon_r = ${m.er}$), a field $E_0\cos\omega t$ drives a conduction current density $\sigma E$ and a displacement current density $\varepsilon_r\varepsilon_0\,\partial E/\partial t$. Above what frequency, in MHz, does the displacement current's amplitude exceed the conduction current's?`,
        answerLabel: "f =",
        answer: { type: "numeric", value: ans, unit: "MHz", relTol: 0.005 },
        hints: [md`The amplitudes are $\sigma E_0$ and $\omega\varepsilon_r\varepsilon_0E_0$.`, md`They are equal at $\omega = \sigma/(\varepsilon_r\varepsilon_0)$; convert to $f = \omega/2\pi$.`],
        solution: [
          md`Equal when $\sigma = \omega\varepsilon_r\varepsilon_0$, i.e. $f = \dfrac{\sigma}{2\pi\varepsilon_r\varepsilon_0} = \dfrac{${fmt(m.sigma, 2)}}{2\pi\times${m.er}\times8.854\times10^{-12}} = ${fmt(ans * 1e6, 4)}$ Hz $= ${fmt(ans, 4)}$ MHz.`,
          "Below this frequency the medium behaves as a conductor and fields decay within a skin depth; well above it, it behaves as a lossy dielectric that waves can cross. This is why submarines are signalled at very low frequencies, while ground-penetrating radar needs dry ground.",
          "This uses the low-frequency permittivity; real materials' ε_r and σ themselves change with frequency, especially for water above a few GHz.",
        ],
        misconceptions: distinct(ans, [
          { value: m.sigma / (2 * Math.PI * EPS0) / 1e6, errorType: "assumption", message: "In a material the displacement current is ε_r ε0 ∂E/∂t: include the relative permittivity." },
          { value: m.sigma / (m.er * EPS0) / 1e6, errorType: "unit", message: "σ/(ε_r ε0) is the angular frequency in rad/s. Divide by 2π for hertz." },
          { value: (2 * Math.PI * m.er * EPS0) / m.sigma / 1e6, errorType: "algebraic", message: "The crossover is where σ = ωε: ω = σ/ε, not ε/σ." },
        ]),
      };
    },
  },
  {
    id: "maxw-continuity",
    conceptId: "maxwell-equations",
    kind: "standard",
    difficulty: 3,
    context: "charge conservation from the continuity equation",
    alsoExercises: ["divergence-theorem"],
    generate(rng) {
      const kappa = rng.pick([20, 50, 120, 300]);
      const acm = rng.pick([2, 5, 10]);
      const a = acm / 100;
      const ans = 4 * Math.PI * a ** 3 * kappa * 1000;
      return {
        prompt: md`In a region of a conductor the current density points radially outward from a point O and grows with distance: $\mathbf J = \kappa\,\mathbf r$, with $\kappa = ${kappa}$ A/m³. At what rate, in milliamps, is the charge inside a sphere of radius ${acm} cm about O decreasing?`,
        answerLabel: "−dQ/dt =",
        answer: { type: "numeric", value: ans, unit: "mA", relTol: 0.005 },
        hints: [md`Charge conservation: $\partial\rho/\partial t = -\nabla\cdot\mathbf J$. For $\mathbf J = \kappa\mathbf r = \kappa(x, y, z)$, $\nabla\cdot\mathbf J = 3\kappa$.`, md`Integrate over the sphere's volume, or equivalently find the current leaving through its surface: $J(a)\cdot4\pi a^2$.`],
        solution: [
          md`Differential form: $\partial\rho/\partial t = -3\kappa$ everywhere, so $-dQ/dt = 3\kappa\cdot\tfrac43\pi a^3 = 4\pi a^3\kappa$.`,
          md`Integral form: the current crossing the sphere is $J(a)\cdot4\pi a^2 = \kappa a\cdot4\pi a^2$, the same thing, as the [[divergence-theorem]] guarantees.`,
          md`$-dQ/dt = 4\pi\times${fmt(a, 2)}^3\times${kappa} = ${fmt(ans / 1000, 4)}$ A $= ${fmt(ans, 4)}$ mA.`,
        ],
        misconceptions: distinct(ans, [
          { value: (4 / 3) * Math.PI * a ** 3 * kappa * 1000, errorType: "algebraic", message: "∇·(κ r) = κ(∂x/∂x + ∂y/∂y + ∂z/∂z) = 3κ, not κ." },
          { value: kappa * a * Math.PI * a * a * 1000, errorType: "conceptual", message: "Current leaves through the whole sphere, area 4πa², not a cross-section πa²." },
          { value: 4 * Math.PI * acm ** 3 * kappa * 1e-3, errorType: "unit", message: "Convert the radius to metres before cubing it." },
        ]),
      };
    },
  },
  {
    id: "maxw-induced-e-field",
    conceptId: "maxwell-equations",
    kind: "standard",
    difficulty: 3,
    context: "electric field induced by a changing magnetic field",
    alsoExercises: ["magnetism-induction"],
    generate(rng) {
      const Rcm = rng.pick([2, 4, 5, 10]);
      const dB = rng.pick([0.5, 2, 10, 40]);
      const inside = rng.next() < 0.5;
      const rcm = inside ? rng.pick([0.25, 0.5, 0.75]) * Rcm : rng.pick([1.5, 2, 3]) * Rcm;
      const R = Rcm / 100;
      const r = rcm / 100;
      const ans = (inside ? (r / 2) * dB : ((R * R) / (2 * r)) * dB) * 1000;
      return {
        prompt: md`A long solenoid of radius ${Rcm} cm has a uniform field inside it that is increasing at ${dB} T/s; outside it the magnetic field is negligible. What is the magnitude of the induced electric field ${fmt(rcm, 3)} cm from the axis, in mV/m?`,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "mV/m", relTol: 0.005 },
        hints: [md`Faraday's law in integral form around a circle of radius $r$: $E\cdot2\pi r = -\dfrac{d\Phi_B}{dt}$.`, inside ? md`Inside, the flux through the circle is $B\pi r^2$.` : md`Outside, the flux through the circle is all the solenoid's flux, $B\pi R^2$, even though $B = 0$ on the circle itself.`],
        solution: inside
          ? [md`$E\cdot2\pi r = \pi r^2\,dB/dt$, so $E = \dfrac{r}{2}\dfrac{dB}{dt} = \dfrac{${fmt(r, 3)}}{2}\times${dB} = ${fmt(ans, 4)}$ mV/m.`, "The induced field circles the axis, so it can drive a current around a loop: this is the EMF of Faraday's law, located in space."]
          : [md`$E\cdot2\pi r = \pi R^2\,dB/dt$, so $E = \dfrac{R^2}{2r}\dfrac{dB}{dt} = \dfrac{${fmt(R, 3)}^2}{2\times${fmt(r, 3)}}\times${dB} = ${fmt(ans, 4)}$ mV/m.`, "There is an electric field where there is no magnetic field at all: what matters is the changing flux the loop encloses."],
        misconceptions: distinct(
          ans,
          inside
            ? [
                { value: ((R * R) / (2 * r)) * dB * 1000, errorType: "conceptual", message: "Inside the solenoid, a circle of radius r encloses only the flux Bπr²." },
                { value: r * dB * 1000, errorType: "algebraic", message: "The circle's circumference is 2πr and its area πr²: E = (r/2) dB/dt." },
              ]
            : [
                { value: 0, errorType: "conceptual", message: "B is zero on the circle, but the flux it encloses is changing. Faraday's law puts an electric field there." },
                { value: (r / 2) * dB * 1000, errorType: "conceptual", message: "Outside, the flux enclosed stops growing with r: it is BπR², so E = R²(dB/dt)/(2r)." },
              ],
        ),
      };
    },
  },
  {
    id: "maxw-concept",
    conceptId: "maxwell-equations",
    kind: "conceptual",
    difficulty: 2,
    context: "what each equation says",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Which of Maxwell's equations says that there are no magnetic monopoles?",
          options: ["∇·B = 0", "∇·E = ρ/ε0", "∇×E = −∂B/∂t", "∇×B = μ0J + μ0ε0 ∂E/∂t"],
          fb: [
            "Right. Zero divergence means no sources or sinks of B: every field line closes, and the flux of B through any closed surface is zero.",
            "That's Gauss's law for E: charges are the sources of E.",
            "That's Faraday's law: a changing B makes a circulating E.",
            "That's the Ampère–Maxwell law: currents and changing E make a circulating B.",
          ],
        },
        {
          prompt: "Why did Maxwell add the displacement-current term to Ampère's law?",
          options: [
            "Without it, taking the divergence of ∇×B = μ0J forces ∇·J = 0, which contradicts charge piling up on a capacitor plate",
            "To make the magnetic field of a wire stronger",
            "Because experiments had already measured a magnetic field between capacitor plates",
            "To include magnetic monopoles",
          ],
          fb: [
            "Right. The divergence of a curl is zero, so the original law only works when charge never accumulates. Adding ε0 ∂E/∂t makes ∇·(J + ε0∂E/∂t) = 0 automatically, by Gauss's law and charge conservation.",
            "It changes nothing for steady currents in wires.",
            "Maxwell's argument was theoretical; the field between plates was measured much later.",
            "Monopoles would change ∇·B, not Ampère's law.",
          ],
        },
        {
          prompt: "A loop of wire encircles a long solenoid at a distance where the solenoid's magnetic field is negligible. The solenoid current is increased. What happens in the loop?",
          options: ["An EMF is induced: the changing flux inside the loop produces a circulating electric field along it", "Nothing: there is no magnetic field at the wire", "A force pushes the loop outward", "An EMF appears only if the loop moves"],
          fb: [
            "Right. Faraday's law in integral form, ∮E·dℓ = −dΦ_B/dt, involves the flux through the loop, not the field on the wire.",
            "The field at the wire is zero, but the enclosed flux changes, and that's what induces the EMF.",
            "With no field at the wire, there's no magnetic force on it.",
            "Moving is one way to change flux; a changing field is another.",
          ],
        },
        {
          prompt: "Which pair of equations together guarantees that electric charge is conserved?",
          options: ["Gauss's law for E and the Ampère–Maxwell law", "Faraday's law and Gauss's law for B", "Faraday's law and the Ampère–Maxwell law", "Gauss's law for B and the Ampère–Maxwell law"],
          fb: [
            "Right. Take the divergence of the Ampère–Maxwell law: 0 = μ0∇·J + μ0ε0 ∂(∇·E)/∂t, and Gauss's law turns ∇·E into ρ/ε0, giving ∂ρ/∂t + ∇·J = 0.",
            "Those two involve only fields, not charge or current.",
            "Together they give electromagnetic waves, but charge enters through Gauss's law.",
            "Gauss's law for B has no charge in it.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Divergence equations say what fields spread from; curl equations say what makes them circulate."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "maxw-leaky-capacitor",
    conceptId: "maxwell-equations",
    kind: "transfer",
    difficulty: 4,
    context: "self-discharge of a capacitor with a leaky dielectric",
    alsoExercises: ["rc-circuits"],
    generate(rng) {
      const er = rng.pick([2.2, 3.5, 4, 6]);
      const sigma = rng.pick([1e-10, 3e-11, 1e-11, 2e-12]);
      const Acm2 = rng.pick([20, 100, 400]);
      const dmm = rng.pick([0.05, 0.1, 0.5]);
      const tau = (er * EPS0) / sigma;
      const ans = tau * Math.LN2;
      return {
        prompt: md`A parallel-plate capacitor with plates of ${Acm2} cm² separated by ${dmm} mm is filled with an insulator of relative permittivity ${er} that conducts very slightly, with $\sigma = ${fmt(sigma, 2)}$ S/m. It is charged and then disconnected. How long does it take for its voltage to fall to half, in seconds?`,
        answerLabel: "t½ =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.005 },
        hints: [
          md`The leakage resistance is $R = d/(\sigma A)$ and the capacitance $C = \varepsilon_r\varepsilon_0A/d$. The voltage decays as $e^{-t/RC}$.`,
          md`Multiply them: $RC = \varepsilon_r\varepsilon_0/\sigma$. The plate area and gap cancel.`,
        ],
        solution: [
          md`$\tau = RC = \dfrac{d}{\sigma A}\cdot\dfrac{\varepsilon_r\varepsilon_0A}{d} = \dfrac{\varepsilon_r\varepsilon_0}{\sigma} = \dfrac{${er}\times8.854\times10^{-12}}{${fmt(sigma, 2)}} = ${fmt(tau, 4)}$ s.`,
          md`Half the voltage at $t_{1/2} = \tau\ln2 = ${fmt(ans, 4)}$ s, whatever the plate size or spacing.`,
          md`Inside the dielectric the leakage current density $\sigma E$ and the displacement current density $\varepsilon_r\varepsilon_0\,\partial E/\partial t$ are equal and opposite, so the total current there is zero and, by the Ampère–Maxwell law, this discharging capacitor makes no magnetic field. The same $\varepsilon/\sigma$ is the time in which any free charge placed inside a conductor disappears to its surface.`,
        ],
        misconceptions: distinct(ans, [
          { value: tau, errorType: "conceptual", message: "τ = RC is the time to fall to 1/e ≈ 37%. Halving takes τ ln 2." },
          { value: (EPS0 / sigma) * Math.LN2, errorType: "assumption", message: "The capacitance includes the relative permittivity: C = ε_r ε0 A/d." },
          { value: sigma / (er * EPS0), errorType: "algebraic", message: "RC = (d/σA)(ε_r ε0 A/d) = ε_r ε0/σ: the conductivity is in the denominator." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "maxwell-equations",
  minutes: 55,
  objective: "State Maxwell's four equations in integral and differential form, explain what each says physically, show why Ampère's law needs the displacement current, and derive charge conservation from them.",
  stages: [
    {
      kind: "motivation",
      title: "Four equations for everything electric and magnetic",
      body: md`Coulomb's and Gauss's laws, Biot–Savart and Ampère, Faraday and Lenz: so far these have looked like separate laws for separate situations. In 1861–65 James Clerk Maxwell found that, with one missing term added, they fit together into four equations that describe every electric and magnetic phenomenon outside quantum mechanics, from a capacitor charging to a radio transmitter, a motor and the light from the Sun. The missing term predicted that electric and magnetic fields can sustain each other as a wave travelling at the speed of light. Light, it turned out, is electromagnetic.`,
    },
    {
      kind: "intuition",
      title: "Sources and circulations",
      body: md`Any vector field is pinned down by two things: where it spreads out from (its divergence) and where it swirls (its curl). Maxwell's equations give exactly those two things for $\mathbf E$ and for $\mathbf B$:

- **E spreads out from charges.** Field lines start on positive charges and end on negative ones (Gauss).
- **B spreads out from nothing.** There are no magnetic charges, so B lines always close (Gauss for magnetism).
- **E swirls around a changing B.** That swirling E is the EMF of induction (Faraday).
- **B swirls around currents, and around a changing E** (Ampère–Maxwell).

The last half-sentence is Maxwell's. Charge a capacitor: current flows in the wire but no charge crosses the gap. Draw a loop around the wire and Ampère's law gives a magnetic field; stretch a surface bounded by the same loop so that it passes between the plates instead, and no current crosses it at all. The two surfaces can't both be right. What does cross the gap is a growing electric field, and counting $\varepsilon_0\,d\Phi_E/dt$ as a current, the **displacement current**, makes both surfaces agree.`,
      question: {
        type: "choice",
        prompt: "While a capacitor charges, is there a magnetic field in the gap between its plates?",
        options: ["Yes: the changing electric field there acts as a current", "No: no charge flows across the gap", "Only once it is fully charged", "Only if the gap contains a dielectric"],
        explanation: "The displacement current ε0 dΦ_E/dt between the plates equals the conduction current in the wires, and it has a magnetic field circling it just as the wire's current does. Once charging stops, E stops changing and the field disappears.",
      },
    },
    {
      kind: "formal",
      title: "The four equations",
      body: md`In vacuum with charge density $\rho$ and current density $\mathbf J$:

| Law | Integral form | Differential form | What it says |
|---|---|---|---|
| Gauss | $\oint_S\mathbf E\cdot d\mathbf A = \dfrac{Q_{\text{enc}}}{\varepsilon_0}$ | $\nabla\cdot\mathbf E = \dfrac{\rho}{\varepsilon_0}$ | charges are sources of E |
| Gauss for magnetism | $\oint_S\mathbf B\cdot d\mathbf A = 0$ | $\nabla\cdot\mathbf B = 0$ | no magnetic monopoles; B lines close |
| Faraday | $\oint_C\mathbf E\cdot d\boldsymbol\ell = -\dfrac{d\Phi_B}{dt}$ | $\nabla\times\mathbf E = -\dfrac{\partial\mathbf B}{\partial t}$ | a changing B makes a circulating E |
| Ampère–Maxwell | $\oint_C\mathbf B\cdot d\boldsymbol\ell = \mu_0I_{\text{enc}} + \mu_0\varepsilon_0\dfrac{d\Phi_E}{dt}$ | $\nabla\times\mathbf B = \mu_0\mathbf J + \mu_0\varepsilon_0\dfrac{\partial\mathbf E}{\partial t}$ | currents and a changing E make a circulating B |

The integral and differential forms are linked by the [[divergence-theorem]] (closed surfaces) and Stokes' theorem (loops bounding a surface), which is why [[divergence]] and [[curl]] appear. Together with the Lorentz force $\mathbf F = q(\mathbf E + \mathbf v\times\mathbf B)$ they are the whole of classical electrodynamics.

**Why the displacement current.** The divergence of any curl is zero. Applied to Ampère's original law $\nabla\times\mathbf B = \mu_0\mathbf J$, that forces $\nabla\cdot\mathbf J = 0$: current could never pile up charge anywhere, which a charging capacitor plainly does. With Maxwell's term,
$$0 = \nabla\cdot(\nabla\times\mathbf B) = \mu_0\nabla\cdot\mathbf J + \mu_0\varepsilon_0\frac{\partial}{\partial t}\nabla\cdot\mathbf E = \mu_0\Big(\nabla\cdot\mathbf J + \frac{\partial\rho}{\partial t}\Big),$$
using Gauss's law. So the equations now *imply* **charge conservation**,
$$\frac{\partial\rho}{\partial t} + \nabla\cdot\mathbf J = 0,$$
the same continuity equation that expresses mass conservation in a fluid ([[continuity-differential]]). The displacement current density is $\varepsilon_0\,\partial\mathbf E/\partial t$; in a material it becomes $\varepsilon_r\varepsilon_0\,\partial\mathbf E/\partial t$.

**Why it hides at low frequencies.** For a field oscillating at angular frequency $\omega$ in a material of conductivity $\sigma$, conduction current $\sigma E$ beats displacement current $\omega\varepsilon_r\varepsilon_0E$ until $\omega = \sigma/(\varepsilon_r\varepsilon_0)$, which for copper is about $7\times10^{18}$ rad/s. In circuits the term only matters in capacitors; in empty space it is everything.

**In matter** one writes $\nabla\cdot\mathbf D = \rho_{\text{free}}$ and $\nabla\times\mathbf H = \mathbf J_{\text{free}} + \partial\mathbf D/\partial t$, with $\mathbf D = \varepsilon_r\varepsilon_0\mathbf E$ and $\mathbf B = \mu_r\mu_0\mathbf H$ for simple linear materials.`,
    },
    {
      kind: "visualize",
      title: "Divergence and curl, the language of the equations",
      simId: "vector-field",
      params: { field: 4, overlay: 2, bx: 0.6, by: 0.4, bs: 0.8, particles: 0 },
      intro: md`The magnetic field around a long straight current, seen end-on, has exactly the shape of this "free vortex": it circles the wire and falls as $1/r$. The control box reports the circulation $\oint\mathbf u\cdot d\boldsymbol\ell$ around its edge, the left side of Ampère's law, and the colour shows the curl.`,
      prediction: {
        type: "choice",
        prompt: "The box sits beside the wire without enclosing it. The circulation of B around the box is:",
        options: ["Zero: no current threads the box", "Positive, because B circles anticlockwise everywhere", "Equal to the full μ0I", "Undefined"],
        explanation: "Ampère's law: circulation = μ0 × current threading the loop. The sides nearer the wire, where B is stronger, run more nearly across the field, and the contributions around the box cancel exactly. Locally ∇ × B = 0 wherever J = 0 and E is steady.",
      },
      explore: md`Move the box over the origin: the circulation jumps to the full value, the analogue of $\mu_0I$, whatever the box's size. Then switch the field to *Point source* and the overlay to divergence: that is the field of a line charge, with zero divergence everywhere except on the charge, and an outflow through the box that is zero unless the box encloses it: Gauss's law. Try *Solid rotation*: its uniform curl is the field inside a wire with current spread evenly through it.`,
    },
    {
      kind: "worked",
      title: "Worked example: the magnetic field inside a charging capacitor",
      problem: md`A capacitor with circular plates of radius 5.0 cm, a few millimetres apart, is charged by a steady 2.0 A. Find the rate of change of the field between the plates, the displacement current, and the magnetic field in the gap 3.0 cm and 8.0 cm from the axis.`,
      steps: [
        { label: "Changing field", body: md`$E = Q/(\varepsilon_0A)$ with $A = \pi(0.05)^2 = 7.85\times10^{-3}$ m², so $dE/dt = I/(\varepsilon_0A) = 2.0/(8.854\times10^{-12}\times7.85\times10^{-3}) = 2.88\times10^{13}$ V/(m s).` },
        { label: "Displacement current", body: md`$I_d = \varepsilon_0\,d\Phi_E/dt = \varepsilon_0A\,dE/dt = 2.0$ A: exactly the current in the wires, so the "current" is continuous across the gap.` },
        { label: "Inside, r = 3.0 cm", body: md`A circle of radius $r$ captures the fraction $(r/R)^2 = 0.36$ of $I_d$: $B\cdot2\pi r = \mu_0(0.36\times2.0)$, giving $B = \mu_0Ir/(2\pi R^2) = 4.8$ μT.` },
        { label: "Outside, r = 8.0 cm", body: md`All of $I_d$ is enclosed: $B = \mu_0I/(2\pi r) = 5.0$ μT, the same as 8 cm from the wire leading to the plate.` },
      ],
      takeaway: "The displacement current fills the gap in the circuit: the magnetic field doesn't care whether the current through a loop is moving charge or a changing electric field.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "maxw-displacement-rate" },
    { kind: "independent", title: "On your own", templateIds: ["maxw-capacitor-field", "maxw-induced-e-field", "maxw-continuity", "maxw-crossover-frequency", "maxw-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Write down Maxwell's four equations in integral and differential form, say what each means physically, explain why Ampère's law needed the displacement current, and show how charge conservation follows.",
      keyIdeas: [
        "∇·E = ρ/ε0: charges are sources of E",
        "∇·B = 0: no monopoles, B lines close",
        "∇×E = −∂B/∂t: changing B makes circulating E (Faraday)",
        "∇×B = μ0J + μ0ε0∂E/∂t: currents and changing E make circulating B",
        "Integral and differential forms linked by the divergence and Stokes theorems",
        "Divergence of Ampère–Maxwell plus Gauss gives ∂ρ/∂t + ∇·J = 0",
      ],
      modelAnswer: md`Gauss's law, $\oint\mathbf E\cdot d\mathbf A = Q_{\text{enc}}/\varepsilon_0$ or $\nabla\cdot\mathbf E = \rho/\varepsilon_0$, says charges are the sources of $\mathbf E$. Gauss's law for magnetism, $\oint\mathbf B\cdot d\mathbf A = 0$ or $\nabla\cdot\mathbf B = 0$, says there are no magnetic charges. Faraday's law, $\oint\mathbf E\cdot d\boldsymbol\ell = -d\Phi_B/dt$ or $\nabla\times\mathbf E = -\partial\mathbf B/\partial t$, says a changing magnetic field makes a circulating electric field. The Ampère–Maxwell law, $\oint\mathbf B\cdot d\boldsymbol\ell = \mu_0I + \mu_0\varepsilon_0\,d\Phi_E/dt$ or $\nabla\times\mathbf B = \mu_0\mathbf J + \mu_0\varepsilon_0\,\partial\mathbf E/\partial t$, says currents and changing electric fields make circulating magnetic fields. The forms are related by the divergence and Stokes theorems. Without the displacement current, the divergence of Ampère's law would force $\nabla\cdot\mathbf J = 0$, contradicting a charging capacitor; with it, taking the divergence and using Gauss's law gives $\partial\rho/\partial t + \nabla\cdot\mathbf J = 0$, so charge conservation is built in.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- In empty space, Faraday's law and the displacement current feed each other: the result is [[electromagnetic-waves]] travelling at $1/\sqrt{\mu_0\varepsilon_0}$.
- Maxwell's equations are already consistent with [[special-relativity]]: Einstein's 1905 paper was titled "On the electrodynamics of moving bodies". Electric and magnetic fields are two faces of one field that mix when you change frame.
- Engineers solve them numerically for antennas, waveguides and radar cross-sections with the same [[finite-differences|finite-difference]] and finite-volume ideas used for fluids.
- In a conducting fluid they couple to the [[navier-stokes]] equations as magnetohydrodynamics, which describes the Sun, fusion plasmas and the Earth's liquid-iron core.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["maxw-capacitor-field", "maxw-induced-e-field", "maxw-leaky-capacitor"], count: 3, pass: 2 / 3 },
  ],
};
