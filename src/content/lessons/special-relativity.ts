import type { Lesson, Misconception, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { C_LIGHT, M_ELECTRON, M_PROTON, MUON_LIFETIME, betaFromKinetic, lorentzGamma, pcFromKinetic, restEnergyMeV } from "@/components/sims/optics";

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

const ME_MEV = restEnergyMeV(M_ELECTRON);
const MP_MEV = restEnergyMeV(M_PROTON);
const YEAR_S = 365.25 * 86400;

export const templates: ProblemTemplate[] = [
  {
    id: "rel-time-dilation",
    conceptId: "special-relativity",
    kind: "standard",
    difficulty: 1,
    context: "time dilation of a moving clock",
    generate(rng) {
      const beta = rng.pick([0.6, 0.8, 0.9, 0.95, 0.99]);
      const g = lorentzGamma(beta);
      if (rng.pick([true, false])) {
        const tau = rng.pick([1, 2, 5, 8]);
        const ans = g * tau;
        return {
          prompt: md`A spacecraft passes Earth at $${beta}c$. A clock on board records ${tau} hours between two events that both happen on the spacecraft. How much time passes between them according to clocks on Earth?`,
          answerLabel: "Δt =",
          answer: { type: "numeric", value: ans, unit: "hour", relTol: 0.01 },
          hints: [md`The on-board clock is present at both events, so it measures the proper time $\Delta\tau$. Every other observer measures a longer time.`, md`$\Delta t = \gamma\,\Delta\tau$ with $\gamma = 1/\sqrt{1 - \beta^2}$.`],
          solution: [md`$\gamma = 1/\sqrt{1 - ${beta}^2} = ${fmt(g, 4)}$.`, md`$\Delta t = \gamma\Delta\tau = ${fmt(g, 4)}\times${tau}$ h $= ${fmt(ans, 4)}$ h. Earth sees the moving clock running slow.`],
          misconceptions: distinct(ans, [
            { value: tau / g, errorType: "conceptual", message: "The proper time, measured by the clock present at both events, is the shortest. Earth's interval is longer: Δt = γΔτ." },
            { value: tau / (1 - beta * beta), errorType: "algebraic", message: "γ = 1/√(1 − β²): take the square root." },
            { value: tau / Math.sqrt(1 - beta), errorType: "algebraic", message: "Square β inside the root: γ = 1/√(1 − β²)." },
          ]),
        };
      }
      const D = rng.pick([4.2, 8.6, 10, 25]);
      const tEarth = D / beta;
      const ans = tEarth / g;
      return {
        prompt: md`A probe travels to a star ${D} light-years away (as measured from Earth) at a steady $${beta}c$. How many years pass on the probe's own clock during the trip?`,
        answerLabel: "Δτ =",
        answer: { type: "numeric", value: ans, unit: "year", relTol: 0.01 },
        hints: [md`In Earth's frame the trip takes $D/v = ${D}/${beta}$ years.`, md`The probe's clock is present at departure and arrival, so it records the proper time $\Delta\tau = \Delta t/\gamma$.`],
        solution: [md`Earth frame: $\Delta t = ${D}/${beta} = ${fmt(tEarth, 4)}$ years; $\gamma = ${fmt(g, 4)}$.`, md`Probe: $\Delta\tau = \Delta t/\gamma = ${fmt(ans, 4)}$ years. In the probe's frame the distance is contracted to $${D}/\gamma = ${fmt(D / g, 4)}$ light-years, covered at $${beta}c$ in the same ${fmt(ans, 4)} years.`],
        misconceptions: distinct(ans, [
          { value: tEarth, errorType: "conceptual", message: "That is the trip time in Earth's frame. The probe's clock records the proper time, γ times less." },
          { value: tEarth * g, errorType: "conceptual", message: "The traveller's clock runs slow as seen from Earth: divide by γ, don't multiply." },
          { value: D / g, errorType: "algebraic", message: "That is the contracted distance in light-years. Divide it by the speed (in c) to get the time." },
        ]),
      };
    },
  },
  {
    id: "rel-length-contraction",
    conceptId: "special-relativity",
    kind: "standard",
    difficulty: 2,
    context: "length contraction",
    generate(rng) {
      if (rng.pick([true, false])) {
        const L0 = rng.pick([50, 80, 120, 300]);
        const beta = rng.pick([0.5, 0.6, 0.8, 0.9, 0.99]);
        const g = lorentzGamma(beta);
        const ans = L0 / g;
        return {
          prompt: md`A spacecraft is ${L0} m long in its own rest frame. How long is it, measured by observers it passes at $${beta}c$?`,
          answerLabel: "L =",
          answer: { type: "numeric", value: ans, unit: "m", relTol: 0.01 },
          hints: [md`The proper length $L_0$ is measured in the object's rest frame; along the motion, other observers measure $L = L_0/\gamma$.`],
          solution: [md`$\gamma = 1/\sqrt{1 - ${beta}^2} = ${fmt(g, 4)}$.`, md`$L = L_0/\gamma = ${L0}/${fmt(g, 4)} = ${fmt(ans, 4)}$ m. Only the length along the motion shrinks; the width and height don't.`],
          misconceptions: distinct(ans, [
            { value: L0 * g, errorType: "conceptual", message: "Moving objects are shorter along their motion: divide by γ." },
            { value: L0 * (1 - beta * beta), errorType: "algebraic", message: "The factor is 1/γ = √(1 − β²): take the square root." },
            { value: L0 * (1 - beta), errorType: "algebraic", message: "1/γ = √(1 − β²), not 1 − β." },
          ]),
        };
      }
      const frac = rng.pick([0.9, 0.8, 0.6, 0.5, 0.25]);
      const ans = Math.sqrt(1 - frac * frac);
      return {
        prompt: md`How fast, as a fraction of $c$, must a rod move along its length for observers to measure it as ${frac * 100}% of its rest length?`,
        answerLabel: "v/c =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$L/L_0 = 1/\gamma = \sqrt{1 - \beta^2}$.`, md`Square both sides: $\beta^2 = 1 - (L/L_0)^2$.`],
        solution: [md`$\sqrt{1 - \beta^2} = ${frac}$, so $\beta^2 = 1 - ${frac}^2 = ${fmt(1 - frac * frac, 4)}$.`, md`$\beta = ${fmt(ans, 4)}$: the rod must move at $${fmt(ans, 4)}c$.`],
        misconceptions: distinct(ans, [
          { value: 1 - frac, errorType: "algebraic", message: "The contraction factor is √(1 − β²), not 1 − β." },
          { value: Math.sqrt(1 - frac), errorType: "algebraic", message: "Square the length ratio: β² = 1 − (L/L₀)²." },
          { value: 1 - frac * frac, errorType: "algebraic", message: "That is β²; take its square root." },
        ]),
      };
    },
  },
  {
    id: "rel-electron-speed",
    conceptId: "special-relativity",
    kind: "standard",
    difficulty: 3,
    context: "speed of an accelerated electron",
    generate(rng) {
      const kV = rng.pick([50, 100, 200, 300, 500, 1000]);
      const K = kV / 1000; // MeV
      const g = 1 + K / ME_MEV;
      const ans = betaFromKinetic(K, ME_MEV);
      return {
        prompt: md`An electron starts from rest and is accelerated through a potential difference of ${kV} kV, as in an electron microscope. What is its final speed as a fraction of $c$? (Electron rest energy ${fmt(ME_MEV, 6)} MeV.)`,
        answerLabel: "v/c =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`It gains kinetic energy $K = eV = ${fmt(K * 1000, 4)}$ keV.`, md`$K = (\gamma - 1)mc^2$, so $\gamma = 1 + K/mc^2$; then $\beta = \sqrt{1 - 1/\gamma^2}$.`],
        solution: [md`$\gamma = 1 + ${fmt(K, 4)}/${fmt(ME_MEV, 6)} = ${fmt(g, 5)}$.`, md`$\beta = \sqrt{1 - 1/\gamma^2} = ${fmt(ans, 4)}$.`, md`The classical $\tfrac12mv^2 = K$ would give $\beta = \sqrt{2K/mc^2} = ${fmt(Math.sqrt((2 * K) / ME_MEV), 4)}$${Math.sqrt((2 * K) / ME_MEV) > 1 ? ", faster than light: impossible" : ", too fast"}.`],
        misconceptions: distinct(ans, [
          { value: Math.sqrt((2 * K) / ME_MEV), errorType: "assumption", message: "½mv² is only the low-speed limit of the kinetic energy. Use K = (γ − 1)mc²." },
          { value: Math.sqrt(1 - 1 / g), errorType: "algebraic", message: "β = √(1 − 1/γ²): square γ." },
          { value: 1 / g, errorType: "algebraic", message: "That is 1/γ. Solve γ = 1/√(1 − β²) for β." },
        ]),
      };
    },
  },
  {
    id: "rel-momentum-energy",
    conceptId: "special-relativity",
    kind: "standard",
    difficulty: 3,
    context: "relativistic momentum of a fast proton",
    generate(rng) {
      const K = rng.pick([50, 100, 250, 1000, 7000]);
      const ans = pcFromKinetic(K, MP_MEV);
      const kTxt = K >= 1000 ? `${K / 1000} GeV` : `${K} MeV`;
      return {
        prompt: md`A proton (rest energy ${fmt(MP_MEV, 6)} MeV) has a kinetic energy of ${kTxt}. What is its momentum? Give $pc$ in MeV (that is, $p$ in MeV/$c$).`,
        answerLabel: "pc =",
        answer: { type: "numeric", value: ans, unit: "MeV", relTol: 0.01 },
        hints: [md`Total energy $E = K + mc^2$.`, md`$E^2 = (pc)^2 + (mc^2)^2$, so $pc = \sqrt{E^2 - (mc^2)^2} = \sqrt{K^2 + 2Kmc^2}$.`],
        solution: [md`$E = ${K} + ${fmt(MP_MEV, 6)} = ${fmt(K + MP_MEV, 6)}$ MeV.`, md`$pc = \sqrt{E^2 - (mc^2)^2} = ${fmt(ans, 5)}$ MeV, so $p = ${fmt(ans, 5)}$ MeV/$c$.`, md`Its speed is $\beta = pc/E = ${fmt(ans / (K + MP_MEV), 4)}$.`],
        misconceptions: distinct(ans, [
          { value: Math.sqrt(2 * MP_MEV * K), errorType: "assumption", message: "p = √(2mK) is the low-speed limit. Use E² = (pc)² + (mc²)² with E = K + mc²." },
          { value: K, errorType: "conceptual", message: "pc = K only for a massless particle. A proton's rest energy adds to the total energy." },
          { value: K + MP_MEV, errorType: "conceptual", message: "That is the total energy E. Momentum comes from (pc)² = E² − (mc²)²." },
        ]),
      };
    },
  },
  {
    id: "rel-mass-energy",
    conceptId: "special-relativity",
    kind: "standard",
    difficulty: 2,
    context: "mass–energy equivalence",
    generate(rng) {
      if (rng.pick([true, false])) {
        const L = 3.828e26;
        const ans = L / (C_LIGHT * C_LIGHT);
        return {
          prompt: md`The Sun radiates $3.828\times10^{26}$ W. How much mass does it lose each second by radiating this energy?`,
          answerLabel: "Δm/Δt =",
          answer: { type: "numeric", value: ans, unit: "kg/s", relTol: 0.01 },
          hints: [md`Energy carried away in 1 s: $3.828\times10^{26}$ J.`, md`$\Delta m = \Delta E/c^2$.`],
          solution: [md`$\Delta m/\Delta t = P/c^2 = 3.828\times10^{26}/(2.998\times10^8)^2 = ${fmt(ans, 4)}$ kg/s.`, "About four million tonnes a second, yet over the Sun's whole life this is well under a thousandth of its mass of 2 × 10³⁰ kg."],
          misconceptions: distinct(ans, [
            { value: L / C_LIGHT, errorType: "algebraic", message: "E = mc²: divide by c squared." },
            { value: L * C_LIGHT * C_LIGHT, errorType: "algebraic", message: "m = E/c²: divide by c², don't multiply." },
          ]),
        };
      }
      const P = rng.pick([1, 2, 3]);
      const E = P * 1e9 * YEAR_S;
      const ans = E / (C_LIGHT * C_LIGHT);
      return {
        prompt: md`A nuclear reactor releases ${P} GW of thermal power continuously for one year (365.25 days). By how much does the total mass of its fuel and products decrease?`,
        answerLabel: "Δm =",
        answer: { type: "numeric", value: ans, unit: "kg", relTol: 0.01 },
        hints: [md`Energy released $E = Pt$, with $t$ in seconds.`, md`$\Delta m = E/c^2$.`],
        solution: [md`$E = ${P}\times10^9\text{ W}\times${fmt(YEAR_S, 5)}\text{ s} = ${fmt(E, 4)}$ J.`, md`$\Delta m = E/c^2 = ${fmt(ans, 4)}$ kg. A year of gigawatt power corresponds to less than half a kilogram of mass: $c^2$ is enormous.`],
        misconceptions: distinct(ans, [
          { value: E / C_LIGHT, errorType: "algebraic", message: "E = mc²: divide by c squared." },
          { value: (P * 1e9) / (C_LIGHT * C_LIGHT), errorType: "unit", message: "That is the mass per second. Multiply by the number of seconds in a year." },
        ]),
      };
    },
  },
  {
    id: "rel-concept",
    conceptId: "special-relativity",
    kind: "conceptual",
    difficulty: 2,
    context: "reasoning about relativity",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Alice flies past Bob at 0.8c. Each sees the other's clock running slow. How can both be right?",
          options: ["Comparing rates needs a judgement of which events are simultaneous, and they disagree about simultaneity", "Only one of them is right; the other is fooled by the light delay", "Both clocks really run slow", "Neither is right; it's an illusion"],
          fb: ["Right. Each compares one moving clock against two of their own synchronised clocks, and their synchronisations differ. The situation is symmetric.", "Even after correcting for light-travel time, each still measures the other's clock as slow.", "Each clock keeps perfect time in its own frame.", "The effect is measured directly, for example with fast-moving unstable particles."],
        },
        {
          prompt: "A spaceship keeps firing its engines. Its speed as seen from Earth:",
          options: ["Approaches c but never reaches it, as its energy grows without limit", "Eventually exceeds c", "Reaches exactly c after enough time", "Stops increasing at 0.5c"],
          fb: ["Right. E = γmc² diverges as v → c, so no finite energy gets a massive object to c.", "No massive object can reach or pass c: γ would be infinite or imaginary.", "Reaching c would take infinite energy.", "Nothing special happens at 0.5c."],
        },
        {
          prompt: "Which quantity do all inertial observers agree on for two events?",
          options: ["The spacetime interval (cΔt)² − Δx²", "The time between them", "The distance between them", "Whether they are simultaneous"],
          fb: ["Right. The interval is invariant; for events on one clock's world line it is (c × proper time)².", "Time intervals depend on the observer (time dilation).", "Lengths depend on the observer (length contraction).", "Simultaneity is relative."],
        },
        {
          prompt: "A photon has no mass. Its momentum is:",
          options: ["E/c", "Zero, because p = mv", "Infinite, because γ is infinite", "Undefined"],
          fb: ["Right: with m = 0, E² = (pc)² + (mc²)² gives E = pc.", "p = mv (or γmv) only applies to massive particles.", "For m = 0, γm is not defined; use E² = (pc)² + (mc²)².", "Light carries momentum: it exerts radiation pressure."],
        },
        {
          prompt: "A charged battery has slightly more mass than the same battery flat. This is because:",
          options: ["Stored energy E adds mass E/c² to any system", "It contains extra electrons", "Chemical bonds weigh more when stretched", "It doesn't: mass is unaffected by energy"],
          fb: ["Right, though far too little to weigh: the energy in a phone battery corresponds to well under a nanogram.", "Charging moves electrons around; it doesn't add any.", "Bonds have no weight of their own; their energy has mass E/c².", "Any change in a system's internal energy changes its mass."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Go back to the postulates: same laws in every inertial frame, same speed of light."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "rel-muon-survival",
    conceptId: "special-relativity",
    kind: "transfer",
    difficulty: 4,
    context: "cosmic-ray muons reaching the ground",
    alsoExercises: ["exponents-logarithms"],
    generate(rng) {
      const H = rng.pick([10, 12, 15]);
      const beta = rng.pick([0.98, 0.99, 0.995, 0.998]);
      const g = lorentzGamma(beta);
      const t = (H * 1e3) / (beta * C_LIGHT);
      const tau = MUON_LIFETIME;
      const ans = Math.exp(-t / (g * tau));
      return {
        prompt: md`Muons made by cosmic rays ${H} km above sea level travel straight down at $${beta}c$. A muon at rest has a mean lifetime of 2.197 μs. What fraction of them reach sea level without decaying? (Ignore their slowing in the air.)`,
        answerLabel: "fraction =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Survival follows exponential decay: fraction $= e^{-t/\tau}$, with the lifetime and the time measured in the same frame.`,
          md`In Earth's frame the trip takes $t = H/v$ and the moving muon's lifetime is dilated to $\gamma\tau$.`,
          md`Equivalently, in the muon's frame the atmosphere is contracted to $H/\gamma$ and the lifetime is $\tau$. Both views give the same answer.`,
        ],
        solution: [
          md`$t = ${H}\times10^3/(${beta}\times2.998\times10^8) = ${fmt(t * 1e6, 4)}$ μs; $\gamma = ${fmt(g, 4)}$, so the dilated lifetime is $\gamma\tau = ${fmt(g * tau * 1e6, 4)}$ μs.`,
          md`Fraction surviving: $e^{-${fmt(t * 1e6, 4)}/${fmt(g * tau * 1e6, 4)}} = ${fmt(ans, 4)}$.`,
          md`Without time dilation it would be $e^{-${fmt(t / tau, 4)}} = ${fmt(Math.exp(-t / tau), 3)}$: essentially none. Detecting plenty of muons at sea level is direct evidence for time dilation.`,
        ],
        misconceptions: distinct(ans, [
          { value: Math.exp(-t / tau), errorType: "conceptual", message: "The muons' clocks run slow in Earth's frame: their lifetime is γτ, not τ." },
          { value: Math.exp(-(t * g) / tau), errorType: "conceptual", message: "Moving clocks run slow: the muon lives longer (γτ), so divide the time by γτ." },
          { value: 1 - t / (g * tau), errorType: "assumption", message: "Decay is exponential: the surviving fraction is e^(−t/γτ), not 1 − t/γτ." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "special-relativity",
  minutes: 55,
  objective: "Use the two postulates of special relativity to compute time dilation, length contraction and relativistic momentum and energy, and read events and clocks on a spacetime diagram.",
  stages: [
    {
      kind: "motivation",
      title: "When Newton's clocks disagree",
      body: md`Particle accelerators push protons to 0.999999991c, and adding more energy makes them heavier rather than faster. Unstable muons made high in the atmosphere reach the ground although they should decay within about 660 m of travel. GPS satellites carry clocks that would drift by kilometres of position error a day if relativity were ignored. All of these follow from two simple postulates and the willingness to give up the idea that time runs at the same rate for everyone.`,
    },
    {
      kind: "intuition",
      title: "A light clock on a train",
      body: md`Build a clock from two mirrors facing each other, a distance $D$ apart, with a pulse of light bouncing between them: one tick per round trip. On a train moving at speed $v$, a passenger sees the light go straight up and down. Someone on the platform sees the mirrors move sideways while the light travels, so the light follows a longer zig-zag path.

If light had the same speed for both, as experiments insist, the platform observer must see each tick take longer. That is **time dilation**: a moving clock runs slow, by a factor $\gamma = 1/\sqrt{1 - v^2/c^2}$ that is extremely close to 1 at everyday speeds and grows without limit as $v \to c$.

The same reasoning forces moving rulers to shrink along their motion and observers to disagree about which distant events are simultaneous. None of this is an illusion of signal delays: it is what remains after those delays are corrected for.`,
      question: {
        type: "choice",
        prompt: "In the platform frame the light in the moving clock travels a diagonal path. Because the speed of light is the same in both frames, the platform observer measures each tick as:",
        options: ["Longer than the passenger does", "Shorter than the passenger does", "The same as the passenger does", "Longer or shorter, depending on the direction of travel"],
        explanation: "A longer path at the same speed takes longer. The direction of travel doesn't matter: γ depends on v².",
      },
    },
    {
      kind: "formal",
      title: "Postulates, Lorentz factor, momentum and energy",
      body: md`**Postulates.** (1) The laws of physics are the same in every inertial frame. (2) The speed of light in vacuum, $c = 299\,792\,458$ m/s, is the same for every inertial observer.

**Lorentz factor.** With $\beta = v/c$,
$$\gamma = \frac{1}{\sqrt{1 - \beta^2}} \ge 1.$$

**Time dilation.** A clock present at two events measures the proper time $\Delta\tau$ between them; an observer for whom the clock moves at $v$ measures
$$\Delta t = \gamma\,\Delta\tau.$$

**Length contraction.** An object of rest (proper) length $L_0$ moving along its length measures $L = L_0/\gamma$. Lengths across the motion are unchanged.

**Lorentz transformation.** For frame S′ moving at $v$ along $x$:
$$x' = \gamma(x - vt),\qquad t' = \gamma\Big(t - \frac{vx}{c^2}\Big).$$
Events simultaneous in S but separated by $\Delta x$ are $\gamma v\Delta x/c^2$ apart in S′: simultaneity is relative. Velocities combine as $u = (u' + v)/(1 + u'v/c^2)$, which never exceeds $c$.

**Invariant interval.** $(c\Delta t)^2 - \Delta x^2$ is the same in every frame; for events on a clock's world line it equals $(c\Delta\tau)^2$. On a spacetime diagram ($ct$ up, $x$ across) light travels at 45°, a moving frame's axes tilt toward the light line, and the hyperbolas $(ct)^2 - x^2 = \text{const}$ calibrate its clocks.

**Momentum and energy.** For a particle of mass $m$:
$$p = \gamma mv,\qquad E = \gamma mc^2,\qquad K = (\gamma - 1)mc^2,\qquad E^2 = (pc)^2 + (mc^2)^2.$$
At rest $E = mc^2$: mass is a form of energy. At low speed $K \approx \tfrac12mv^2$. Massless particles have $E = pc$ and always move at $c$. Particle physicists quote energies in MeV and momenta in MeV/$c$; the electron's rest energy is 0.511 MeV and the proton's 938.3 MeV.`,
    },
    {
      kind: "visualize",
      title: "Spacetime diagram",
      simId: "spacetime-diagram",
      params: { beta: 0.6, particle: 0 },
      intro: md`Our frame S has its time axis ($ct$) vertical and space axis ($x$) horizontal, in the same units so that light moves at 45°. A clock moving at $\beta$ follows the tilted world line; its ticks (one per unit of its own proper time) sit where the grey hyperbolas cross it. The dashed line through one tick is the moving frame's line of simultaneity.`,
      prediction: {
        type: "choice",
        prompt: "At β = 0.6, the moving clock's first tick (τ = 1) happens, according to S, at ct equal to:",
        options: ["1.25", "0.8", "1", "0.6"],
        explanation: "γ = 1/√(1 − 0.36) = 1.25, so one tick of the moving clock takes 1.25 units of S time: the moving clock runs slow.",
      },
      explore: md`Raise $\beta$ toward 0.9 and watch the moving clock's ticks spread out along its world line while its axes close in on the light line. Notice that the dashed line of simultaneity is tilted: events S calls simultaneous, the moving frame doesn't. Set $\beta$ negative: the diagram mirrors, and $\gamma$ is unchanged. Then compare the particle readouts with the classical $\tfrac12mv^2$ at low and high speed.`,
    },
    {
      kind: "worked",
      title: "Worked example: a 1 MeV electron",
      problem: md`An electron is accelerated from rest through 1.00 MV. Find $\gamma$, its speed, its total energy and its momentum. Electron rest energy: 0.511 MeV.`,
      steps: [
        { label: "Kinetic energy", body: md`$K = eV = 1.00$ MeV, about twice the rest energy: relativity is essential.` },
        { label: "Lorentz factor", body: md`$\gamma = 1 + K/mc^2 = 1 + 1.00/0.511 = 2.957$.` },
        { label: "Speed", body: md`$\beta = \sqrt{1 - 1/\gamma^2} = \sqrt{1 - 0.1144} = 0.941$. The classical formula $\beta = \sqrt{2K/mc^2}$ would give 1.98: faster than light, which shows how badly it fails here.` },
        { label: "Energy and momentum", body: md`$E = K + mc^2 = 1.511$ MeV. $pc = \sqrt{E^2 - (mc^2)^2} = \sqrt{1.511^2 - 0.511^2} = 1.422$ MeV, so $p = 1.42$ MeV/$c$. Check: $\beta = pc/E = 1.422/1.511 = 0.941$.` },
      ],
      takeaway: "Work with energies: γ from K/mc², then β and pc. The check β = pc/E catches most slips.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "rel-time-dilation" },
    { kind: "independent", title: "On your own", templateIds: ["rel-length-contraction", "rel-electron-speed", "rel-momentum-energy", "rel-mass-energy", "rel-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the two postulates of special relativity, explain with the light clock why moving clocks run slow, and give the formulas for time dilation, length contraction, relativistic momentum and energy.",
      keyIdeas: ["Same laws in all inertial frames; same c for all observers", "Light clock: longer path at the same speed means a longer tick", "γ = 1/√(1 − v²/c²); Δt = γΔτ; L = L₀/γ", "Simultaneity is relative; the interval (cΔt)² − Δx² is invariant", "p = γmv, E = γmc², K = (γ − 1)mc², E² = (pc)² + (mc²)²", "Nothing with mass reaches c"],
      modelAnswer: md`Special relativity rests on two postulates: the laws of physics are the same in every inertial frame, and light travels at $c$ for every inertial observer. In a light clock the pulse bounces between two mirrors. Seen from a frame where the clock moves, the pulse takes a longer diagonal path at the same speed, so each tick lasts longer: moving clocks run slow by $\gamma = 1/\sqrt{1 - v^2/c^2}$, so $\Delta t = \gamma\Delta\tau$, where the proper time $\Delta\tau$ is measured by a clock present at both events. Moving objects are shortened along their motion, $L = L_0/\gamma$, and observers in relative motion disagree about simultaneity, though all agree on the interval $(c\Delta t)^2 - \Delta x^2$. Momentum is $p = \gamma mv$ and energy $E = \gamma mc^2$, with kinetic energy $(\gamma - 1)mc^2$ and $E^2 = (pc)^2 + (mc^2)^2$; at rest $E = mc^2$. Because $\gamma$ grows without bound as $v \to c$, no massive object can reach the speed of light.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- GPS satellites move at about 3.9 km/s, so special relativity makes their clocks lose about 7 μs a day, while weaker gravity (general relativity) makes them gain about 45 μs. Uncorrected, the net 38 μs a day would become kilometres of position error.
- Accelerators, medical linacs and electron microscopes are designed with $E^2 = (pc)^2 + (mc^2)^2$; magnets bend particles according to their relativistic [[momentum]].
- Nuclear energy is mass–energy bookkeeping: the products of fission and fusion weigh less than the fuel by $E/c^2$.
- Photons carry momentum $E/c$ even though they have no mass, which leads straight to [[quantum-foundations|photons and matter waves]].
- Magnetism is what the [[electric-field|electric force]] between moving charges looks like after a Lorentz transformation: relativity and [[magnetism-induction|electromagnetism]] are one theory.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["rel-time-dilation", "rel-momentum-energy", "rel-muon-survival"], count: 3, pass: 2 / 3 },
  ],
};
