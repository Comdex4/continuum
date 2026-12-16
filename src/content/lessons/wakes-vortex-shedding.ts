import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { CYLINDER_REGIMES, cylinderRegime } from "@/components/sims/expfluids";

const md = String.raw;

const NU_AIR = 1.5e-5;
const NU_WATER = 1.0e-6;

const REGIME_OPTIONS = ["Steady wake (Re < 47)", "Laminar vortex street (47–150)", "Wake transition (150–300)", "Subcritical (300 to 2×10⁵)", "Critical and supercritical (2×10⁵ to 3.5×10⁶)", "Transcritical (above 3.5×10⁶)"];

export const templates: ProblemTemplate[] = [
  {
    id: "vshed-frequency",
    conceptId: "wakes-vortex-shedding",
    kind: "standard",
    difficulty: 1,
    context: "shedding frequency from the Strouhal number",
    generate(rng) {
      const c = rng.pick([
        { s: "a telephone wire", fluid: "air", nu: NU_AIR, Ds: [3, 5, 8], Us: [6, 10, 15] },
        { s: "a car's radio aerial", fluid: "air", nu: NU_AIR, Ds: [4, 6], Us: [15, 25, 30] },
        { s: "a mooring line", fluid: "water", nu: NU_WATER, Ds: [20, 40, 60], Us: [0.3, 0.6, 1.0] },
        { s: "an isolated tube", fluid: "water", nu: NU_WATER, Ds: [12, 19, 25], Us: [0.5, 1.5, 3] },
      ]);
      const Dmm = rng.pick(c.Ds);
      const U = rng.pick(c.Us);
      const D = Dmm / 1000;
      const Re = (U * D) / c.nu;
      const f = (0.2 * U) / D;
      return {
        prompt: md`Estimate the vortex-shedding frequency of ${c.s} of diameter ${Dmm} mm in ${c.fluid} flowing across it at ${U} m/s ($\nu = ${fmt(c.nu, 2)}$ m²/s). Take $\text{St} = 0.2$, after checking that the Reynolds number is in the range where that holds.`,
        answerLabel: "f =",
        answer: { type: "numeric", value: f, unit: "Hz", relTol: 0.01 },
        hints: [
          md`$\text{Re} = UD/\nu$; St ≈ 0.2 holds from about 300 to $2\times10^5$.`,
          md`$f = \text{St}\,U/D$, with $D$ in metres.`,
        ],
        solution: [
          md`$\text{Re} = ${U}\times${fmt(D, 3)}/${fmt(c.nu, 2)} = ${fmt(Re, 3)}$: subcritical, so St ≈ 0.2.`,
          md`$f = 0.2\times${U}/${fmt(D, 3)} = ${fmt(f, 3)}$ Hz.`,
          c.fluid === "air" && f > 20 ? "That is in the audible range: this is the aeolian tone of wires singing in the wind." : "Each period sheds one vortex from each side of the cylinder.",
        ],
        misconceptions: [
          { value: U / D, errorType: "conceptual", message: "The Strouhal number is part of the relation: f = St·U/D, with St ≈ 0.2." },
          { value: (0.2 * U) / Dmm, errorType: "unit", message: "Convert the diameter to metres before dividing." },
          { value: (0.2 * D) / U, errorType: "algebraic", message: "St = fD/U, so f = St·U/D, not St·D/U." },
        ],
      };
    },
  },
  {
    id: "vshed-regime",
    conceptId: "wakes-vortex-shedding",
    kind: "standard",
    difficulty: 2,
    context: "which wake regime?",
    alsoExercises: ["reynolds-number"],
    generate(rng) {
      const c = rng.pick([
        { s: "A 0.1 mm fibre in air moving across it at 3 m/s.", re: (3 * 1e-4) / NU_AIR },
        { s: "A 1 mm wire in an air stream of 1.5 m/s.", re: (1.5 * 1e-3) / NU_AIR },
        { s: "A 2 mm rod towed through water at 0.05 m/s.", re: (0.05 * 2e-3) / NU_WATER },
        { s: "A 1 mm wire in an air stream of 3.5 m/s.", re: (3.5 * 1e-3) / NU_AIR },
        { s: "A 20 mm cylinder in a water channel at 1 m/s.", re: (1 * 0.02) / NU_WATER },
        { s: "A 60 mm cylinder in a wind tunnel at 30 m/s.", re: (30 * 0.06) / NU_AIR },
        { s: "A 0.3 m cylinder in a wind tunnel at 20 m/s.", re: (20 * 0.3) / NU_AIR },
        { s: "A 0.5 m bridge cable in a 15 m/s wind.", re: (15 * 0.5) / NU_AIR },
        { s: "A 4 m chimney in a 30 m/s storm.", re: (30 * 4) / NU_AIR },
      ]);
      const idx = cylinderRegime(c.re);
      return {
        prompt: md`${c.s} Take $\nu = 1.5\times10^{-5}$ m²/s for air and $1.0\times10^{-6}$ m²/s for water. Which flow regime describes the wake of this smooth circular cylinder?`,
        answer: {
          type: "choice",
          options: REGIME_OPTIONS,
          ordered: true,
          correctIndex: idx,
          optionFeedback: REGIME_OPTIONS.map((_, i) => (i === idx ? `Right: Re ≈ ${fmt(c.re, 2)}. ${CYLINDER_REGIMES[idx].note}` : `Compute Re = UD/ν first: it is about ${fmt(c.re, 2)}.`)),
          optionErrorTypes: REGIME_OPTIONS.map((_, i) => (i === idx ? undefined : "conceptual")),
        },
        hints: [md`$\text{Re} = UD/\nu$, with $D$ in metres.`],
        solution: [md`$\text{Re} \approx ${fmt(c.re, 2)}$: ${CYLINDER_REGIMES[idx].name.toLowerCase()}. ${CYLINDER_REGIMES[idx].note}`, "The boundaries are approximate: free-stream turbulence and surface roughness move them, the drag crisis especially."],
      };
    },
  },
  {
    id: "vshed-strouhal-measured",
    conceptId: "wakes-vortex-shedding",
    kind: "standard",
    difficulty: 2,
    context: "Strouhal number from a wake measurement",
    alsoExercises: ["hot-wire-anemometry"],
    generate(rng) {
      const Dmm = rng.pick([5, 10, 20, 25]);
      const U = rng.pick([4, 6, 10, 15]);
      const stTrue = rng.pick([0.19, 0.2, 0.21]);
      const D = Dmm / 1000;
      const F = Number(((2 * stTrue * U) / D).toPrecision(3));
      const St = ((F / 2) * D) / U;
      return {
        prompt: md`A single hot wire, sensitive to the streamwise velocity, sits on the centreline of the wake 6 diameters behind a ${Dmm} mm cylinder in a ${U} m/s air stream. The spectrum of its signal has a sharp peak at ${F} Hz. What is the cylinder's Strouhal number?`,
        answerLabel: "St =",
        answer: { type: "numeric", value: St, relTol: 0.01 },
        hints: [
          "On the centreline, vortices from both rows pass the probe. How many velocity peaks does it see per shedding cycle?",
          md`The shedding frequency is half the centreline frequency; then $\text{St} = fD/U$.`,
        ],
        solution: [
          md`Each cycle sheds one vortex from each side, and both pass the centreline probe, so its streamwise signal repeats twice per cycle: $f = ${F}/2 = ${fmt(F / 2, 3)}$ Hz.`,
          md`$\text{St} = ${fmt(F / 2, 3)}\times${fmt(D, 3)}/${U} = ${fmt(St, 3)}$.`,
          "To see the shedding frequency itself, move the probe off the centreline, about half a diameter to one diameter to the side, where one row dominates.",
        ],
        misconceptions: [
          { value: (F * D) / U, errorType: "conceptual", message: "On the centreline the streamwise velocity fluctuates at twice the shedding frequency: halve it first." },
          { value: ((F / 2) * Dmm) / U, errorType: "unit", message: "Use the diameter in metres." },
          { value: U / ((F / 2) * D), errorType: "algebraic", message: "St = fD/U, not U/(fD)." },
        ],
      };
    },
  },
  {
    id: "vshed-lockin",
    conceptId: "wakes-vortex-shedding",
    kind: "standard",
    difficulty: 3,
    context: "flow speed for vortex-induced vibration",
    alsoExercises: ["forced-oscillations"],
    generate(rng) {
      const c = rng.pick([
        { s: "A steel lamp post", D: 0.168, fns: [2.5, 3, 4], fluid: "air", nu: NU_AIR },
        { s: "A slender radio antenna", D: 0.025, fns: [8, 12, 15], fluid: "air", nu: NU_AIR },
        { s: "An overhead power conductor", D: 0.028, fns: [10, 20, 30], fluid: "air", nu: NU_AIR },
        { s: "A slender instrument rod in a water channel", D: 0.012, fns: [15, 25, 40], fluid: "water", nu: NU_WATER },
      ]);
      const fn = rng.pick(c.fns);
      const cross = rng.pick([true, false]);
      const U = cross ? (fn * c.D) / 0.2 : (fn * c.D) / 0.4;
      const Re = (U * c.D) / c.nu;
      return {
        prompt: md`${c.s} of diameter ${fmt(c.D * 1000, 3)} mm has a natural frequency of ${fn} Hz (in the mode of interest). Taking $\text{St} = 0.2$, at what ${c.fluid === "air" ? "wind" : "current"} speed would you expect ${cross ? "**cross-flow** (transverse) lock-in" : "**in-line** (streamwise) resonance"}?`,
        answerLabel: "U =",
        answer: { type: "numeric", value: U, unit: "m/s", relTol: 0.01 },
        hints: [
          cross ? "Cross-flow forcing comes from the lift, which fluctuates at the shedding frequency." : "In-line forcing comes from the drag, which fluctuates at twice the shedding frequency.",
          cross ? md`Set $f_s = \text{St}\,U/D$ equal to $f_n$.` : md`Set $2f_s = 2\,\text{St}\,U/D$ equal to $f_n$.`,
        ],
        solution: [
          cross
            ? md`Lift fluctuates at $f_s$, so resonance needs $\text{St}\,U/D = f_n$: $U = f_nD/\text{St} = ${fn}\times${fmt(c.D, 3)}/0.2 = ${fmt(U, 3)}$ m/s, a reduced velocity $U/(f_nD) = 5$.`
            : md`Drag fluctuates at $2f_s$, so resonance needs $2\,\text{St}\,U/D = f_n$: $U = f_nD/(2\,\text{St}) = ${fn}\times${fmt(c.D, 3)}/0.4 = ${fmt(U, 3)}$ m/s, a reduced velocity of 2.5.`,
          md`Check: $\text{Re} = ${fmt(U, 3)}\times${fmt(c.D, 3)}/${fmt(c.nu, 2)} = ${fmt(Re, 3)}$, subcritical, so St ≈ 0.2 is reasonable.`,
          cross ? "Near this speed the shedding locks on to the structure's frequency over a band of speeds; how large the motion grows depends on the structure's mass and damping." : "In-line amplitudes are usually much smaller than cross-flow ones, but they arrive at half the flow speed, so they are met first.",
        ],
        misconceptions: [
          { value: cross ? U / 2 : 2 * U, errorType: "conceptual", message: cross ? "That speed puts twice the shedding frequency at f_n, which drives in-line motion. Cross-flow forcing is at f_s itself." : "That speed puts the shedding frequency at f_n, which drives cross-flow motion. In-line forcing (drag) is at 2f_s." },
          { value: 2 * Math.PI * U, errorType: "unit", message: "The natural frequency is in hertz, like f = St·U/D: no factor of 2π is needed." },
          { value: (cross ? 0.2 : 0.4) * fn * c.D, errorType: "algebraic", message: "Rearrange St = fD/U for U: U = fD/St." },
        ],
      };
    },
  },
  {
    id: "vshed-concept",
    conceptId: "wakes-vortex-shedding",
    kind: "conceptual",
    difficulty: 2,
    context: "forces, lock-in and suppression",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A circular cylinder sheds vortices at frequency f. Its lift and drag fluctuate at:",
          options: ["Lift at f, drag at 2f", "Both at f", "Lift at 2f, drag at f", "Both at 2f"],
          fb: ["Right. The lift changes sign as each side sheds in turn; the drag peaks with every vortex, from either side.", "The drag does not care which side sheds: it pulses twice per cycle.", "That is the wrong way round: the lift alternates with the side that sheds.", "The lift alternates in sign once per cycle."],
        },
        {
          prompt: "The 1940 collapse of the Tacoma Narrows Bridge is best explained as:",
          options: ["Torsional flutter: a self-excited aeroelastic instability, not resonance with a Kármán vortex street", "Resonance between the Kármán vortex street and the deck's natural frequency", "Wind gusts at the bridge's natural frequency", "Thermal expansion of the deck"],
          fb: ["Right. The deck's own twisting motion fed energy into it from the wind; vortex shedding explains only the smaller vertical oscillations seen earlier.", "Shedding from the deck is too weak and the frequencies don't match: the large twisting motion was self-excited.", "Gusts are broadband, and they don't explain the steady, growing twisting motion.", "This was a wind-driven failure."],
        },
        {
          prompt: "Helical strakes around a chimney reduce vortex-induced vibration mainly by:",
          options: ["Making the separation points vary along the span, so the shedding is no longer in phase along the chimney", "Reducing the mean drag", "Increasing the structure's damping", "Moving the shedding frequency into the audible range"],
          fb: ["Right. Without spanwise correlation the forces along the span partly cancel. Strakes actually raise the mean drag.", "Strakes increase the drag; that is their price.", "Damping is a property of the structure; strakes change the flow.", "Strakes do not change the frequency much; they disrupt its coherence."],
        },
        {
          prompt: "During lock-in of a flexible cylinder:",
          options: ["The shedding frequency follows the structure's natural frequency over a range of flow speeds, instead of St·U/D", "The shedding stops", "The Strouhal number becomes exactly 0.2", "The vortex street turns into a steady wake"],
          fb: ["Right. The motion organises the shedding, so the frequency stays near f_n while U changes.", "Shedding is stronger and more coherent during lock-in.", "St·U/D no longer gives the frequency during lock-in.", "The wake is strongly periodic."],
        },
        {
          prompt: "Why does a circular cylinder keep St ≈ 0.2 from Re ≈ 300 to about 2×10⁵?",
          options: ["The boundary layer stays laminar up to separation near 80° from the front, so the wake width scales with D throughout", "Viscosity has no effect on any flow above Re = 300", "The vortices always travel at exactly U", "The shedding frequency does not depend on U in that range"],
          fb: ["Right. At the drag crisis the boundary layer turns turbulent first, separation moves back, the wake narrows and St changes.", "Viscosity still sets the boundary layer; the separation point happens to stay put.", "Vortices convect more slowly than U, roughly 0.8–0.9U.", "f is proportional to U: that is what a constant St means."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about which side each vortex comes from, and what the structure is doing to the flow."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "vshed-flowmeter",
    conceptId: "wakes-vortex-shedding",
    kind: "transfer",
    difficulty: 3,
    context: "a vortex flowmeter",
    alsoExercises: ["flow-measurement", "continuity-equation"],
    generate(rng) {
      const Dp = rng.pick([25, 50, 80, 100]);
      const ratio = rng.pick([0.25, 0.28, 0.3]);
      const d = Math.round(Dp * ratio * 10) / 10;
      const St = rng.pick([0.24, 0.26]);
      const Vt = rng.pick([1.2, 2.5, 4, 6]);
      const f = Number(((St * Vt) / (d / 1000)).toPrecision(3));
      const V = (f * (d / 1000)) / St;
      const A = (Math.PI * (Dp / 1000) ** 2) / 4;
      const Q = V * A * 1000;
      const Re = (V * Dp) / 1000 / NU_WATER;
      return {
        prompt: md`A vortex flowmeter in a water line of internal diameter ${Dp} mm has a bluff bar ${d} mm wide spanning the pipe. Its calibration gives $\text{St} = fd/V = ${St}$, where $d$ is the bar width and $V$ the mean velocity in the pipe. The sensor reports a shedding frequency of ${f} Hz. What is the volume flow rate?`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: Q, unit: "L/s", relTol: 0.01 },
        hints: [
          md`$V = f d/\text{St}$, with $d$ in metres.`,
          md`$Q = V\cdot\pi D^2/4$; 1 m³ = 1000 L.`,
        ],
        solution: [
          md`$V = ${f}\times${fmt(d / 1000, 3)}/${St} = ${fmt(V, 3)}$ m/s.`,
          md`$A = \pi(${fmt(Dp / 1000, 3)})^2/4 = ${fmt(A, 3)}$ m², so $Q = ${fmt(V * A, 3)}$ m³/s $= ${fmt(Q, 3)}$ L/s.`,
          md`Because St is nearly constant over the meter's range, $Q \propto f$: this meter gives ${fmt(f / Q, 3)} pulses per litre, its K-factor. The pipe Reynolds number here is ${fmt(Re, 2)}; vortex meters are only linear above a minimum Reynolds number, often of order $10^4$, so check the maker's data at low flows.`,
        ],
        misconceptions: [
          { value: 4 * Q, errorType: "algebraic", message: "The pipe area is πD²/4, not πD²." },
          { value: (Q * Dp) / d, errorType: "conceptual", message: "The Strouhal number is based on the bar width d, the size of the body that sheds the vortices, not the pipe diameter." },
          { value: Q * St, errorType: "conceptual", message: "f·d is not the velocity: divide by the Strouhal number, V = f·d/St." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "wakes-vortex-shedding",
  minutes: 45,
  objective: "Describe the Kármán vortex street and the wake regimes of a circular cylinder, predict shedding frequencies from the Strouhal number, and judge when vortex shedding will drive a structure into vortex-induced vibration.",
  stages: [
    {
      kind: "motivation",
      title: "Why wires sing and chimneys shake",
      body: md`A telephone wire hums in the wind; a tall steel chimney sways across the wind, not along it; a submarine periscope sends out a tell-tale wake; offshore risers fatigue years early. All are the same phenomenon. A bluff body sheds vortices alternately from its two sides, at a frequency set by the flow speed and the body's size. A 10 mm rod in an 8 m/s wind sheds about 160 times a second: you hear it as the **aeolian tone**. When the frequency meets a structural natural frequency, the shedding can lock on and drive large vibrations. The same regularity is useful too: vortex flowmeters count shed vortices to measure flow. This lesson builds on [[flow-separation]], [[reynolds-number]] and [[dimensional-analysis]].`,
    },
    {
      kind: "intuition",
      title: "A self-sustaining alternation",
      body: md`Behind a cylinder, the boundary layers separate and leave two shear layers of opposite vorticity. Each rolls up into a vortex. As the vortex on one side grows, it draws the shear layer from the other side across the wake, and that cross-flow of opposite vorticity cuts off its own supply. The vortex detaches and drifts downstream, and the other side takes its turn. The result is the **Kármán vortex street**: two staggered rows of vortices of opposite sign, moving downstream a little slower than the free stream.

Dimensional analysis says the frequency $f$ can depend only on $U$, $D$ and $\nu$, so $fD/U$ is a function of the Reynolds number alone. For a circular cylinder that function is remarkably flat: $fD/U \approx 0.2$ from a Reynolds number of a few hundred to about $2\times10^5$.`,
      question: {
        type: "choice",
        prompt: "You double the flow speed past the same cylinder, staying in the range where St ≈ 0.2. The shedding frequency:",
        options: ["Doubles", "Stays the same", "Halves", "Rises by a factor of four"],
        explanation: "f = St·U/D with St constant, so f is proportional to U.",
      },
    },
    {
      kind: "formal",
      title: "Strouhal number, regimes and vortex-induced vibration",
      body: md`The **Strouhal number** $\text{St} = fD/U$ relates the shedding frequency $f$ to the free-stream speed and the body's width. For a smooth circular cylinder in a uniform, low-turbulence stream the wake passes through these regimes (boundaries approximate):

| Re | Regime | Shedding |
|---|---|---|
| below 47 | Steady wake (a pair of attached eddies above Re ≈ 5) | none |
| 47–150 | Laminar vortex street | St = 0.212(1 − 21.2/Re) (Roshko) |
| 150–300 | Wake transition to three-dimensional flow | St scatters near 0.2 |
| 300 to 2×10⁵ | Subcritical: laminar separation, turbulent wake | St ≈ 0.2, C_D ≈ 1–1.2 |
| 2×10⁵ to 3.5×10⁶ | Critical and supercritical: the drag crisis | weak, irregular; 0.2–0.5 reported |
| above 3.5×10⁶ | Transcritical | regular again, St ≈ 0.25–0.3 |

Von Kármán showed that an idealised double row of point vortices is only (neutrally) stable when the row spacing $h$ and the vortex spacing $a$ satisfy $h/a = 0.281$. Other shapes shed too, with their own St: about 0.13 for a square section facing the flow.

**Forces.** The lift alternates in sign as each side sheds, so it fluctuates at $f_s$; the drag pulses with every vortex, at $2f_s$.

**Vortex-induced vibration.** A flexible or elastically mounted cylinder with natural frequency $f_n$ is at risk when
$$U_r = \frac{U}{f_nD} \approx \frac{1}{\text{St}} \approx 5 \quad\text{(cross-flow)}, \qquad U_r \approx \frac{1}{2\,\text{St}} \approx 2.5 \quad\text{(in-line)}.$$
Near these speeds the motion organises the shedding and the frequency **locks in** to $f_n$ over a band of flow speeds. The amplitude depends on the mass and damping, combined in the Scruton number $\text{Sc} = 2m\delta/(\rho D^2)$ ($m$ the mass per unit length, $\delta$ the logarithmic decrement): light, lightly damped structures can reach amplitudes of the order of a diameter. Remedies are to raise $f_n$ so that lock-in lies above the design speed, to add damping, or to break up the shedding's coherence along the span with helical strakes or perforated shrouds.

**Measuring shedding.** A hot wire half a diameter to one diameter off the wake centreline gives a clean spectral peak at $f_s$; on the centreline the streamwise velocity fluctuates at $2f_s$. Phase-averaged PIV resolves the vortices themselves.`,
    },
    {
      kind: "visualize",
      title: "Shedding explorer",
      simId: "vortex-shedding",
      params: { logU: 0.9031, logD: -2, fluid: 0, logFn: 2 },
      intro: md`Set the flow speed, cylinder diameter and fluid. The instrument computes the Reynolds number, places it on the Strouhal–Reynolds curve, and gives the shedding frequency. Set a structural natural frequency to see how close the shedding is to lock-in. The animated street is a schematic.`,
      prediction: {
        type: "choice",
        prompt: "At 8 m/s in air, a 10 mm rod sheds at about 160 Hz. You swap it for a 20 mm rod at the same speed. The frequency becomes about:",
        options: ["80 Hz", "160 Hz", "320 Hz", "40 Hz"],
        explanation: "Re doubles to about 10⁴, still subcritical, so St stays near 0.2 and f = St·U/D halves.",
      },
      explore: md`Starting from the 10 mm rod at 8 m/s (Re ≈ 5300, f ≈ 160 Hz), lower the speed until Re falls below 47: the street disappears and a steady pair of eddies remains. Between 47 and 150 watch St climb along Roshko's curve. Now raise the diameter and speed past Re ≈ 2×10⁵: in the drag crisis there is no single shedding frequency. Then return to the 10 mm rod and set the natural frequency to 300 Hz: the speed at which the shedding frequency meets it, about 15 m/s, is the cross-flow lock-in speed, $U_r \approx 5$.`,
    },
    {
      kind: "worked",
      title: "Worked example: will the lamp post vibrate?",
      problem: md`A steel lamp post is a tube of diameter 168 mm whose first bending mode has a natural frequency of 3.0 Hz. At what wind speeds should vortex-induced vibration be expected, and what can be done about it? Take $\nu = 1.5\times10^{-5}$ m²/s.`,
      steps: [
        { label: "Cross-flow lock-in", body: md`Shedding meets $f_n$ when $\text{St}\,U/D = f_n$: $U = 3.0\times0.168/0.2 = 2.52$ m/s, a light breeze, so it will happen often.` },
        { label: "Check St", body: md`At 2.52 m/s, $\text{Re} = 2.52\times0.168/1.5\times10^{-5} = 2.8\times10^4$: subcritical, so St ≈ 0.2 is appropriate.` },
        { label: "In-line resonance", body: md`Drag pulses at $2f_s$, which reaches 3.0 Hz at half the speed, 1.26 m/s. In-line amplitudes are usually much smaller.` },
        { label: "Higher winds", body: md`At 10 m/s the shedding is at $0.2\times10/0.168 = 11.9$ Hz, far above the first mode, though it could approach a higher mode, which needs its own check.` },
        { label: "Remedies", body: md`Whether the motion is large depends on the mass and damping (the Scruton number). If it is, add damping (a tuned mass or chain damper), fit helical strakes over the upper part, or stiffen the post to raise $f_n$; doubling $f_n$ doubles the lock-in speed.` },
      ],
      takeaway: "Vortex-induced vibration is a resonance: find the speed where f = St·U/D meets the natural frequency, check that St applies at that Reynolds number, and remember the in-line resonance at half that speed.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "vshed-frequency" },
    { kind: "independent", title: "On your own", templateIds: ["vshed-regime", "vshed-strouhal-measured", "vshed-lockin", "vshed-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a Kármán vortex street forms behind a circular cylinder, how its frequency depends on the flow, and when it causes vortex-induced vibration.",
      keyIdeas: [
        "Separated shear layers roll up alternately; each vortex cuts off the other side's supply",
        "St = fD/U ≈ 0.2 from Re ≈ 300 to 2×10⁵",
        "Regimes: steady below 47, laminar street to ~150, transition, subcritical, drag crisis, transcritical",
        "Lift at f_s, drag at 2f_s",
        "Lock-in when U/(f_nD) ≈ 5 (cross-flow) or 2.5 (in-line)",
        "Amplitude governed by mass and damping (Scruton number); strakes, damping, stiffening",
      ],
      modelAnswer: md`Behind a bluff body the separated shear layers roll up into vortices. A growing vortex on one side draws the opposite shear layer across the wake, cutting off its own supply, so vortices detach alternately from the two sides and form two staggered rows of opposite sign: the Kármán vortex street. Dimensional analysis makes $\text{St} = fD/U$ a function of Re only, and for a circular cylinder St ≈ 0.2 from about Re = 300 to $2\times10^5$, so the frequency is proportional to $U/D$. Below Re ≈ 47 the wake is steady; between 47 and about 150 the street is laminar, with St rising; the wake then becomes three-dimensional and turbulent; above about $2\times10^5$ the drag crisis disrupts regular shedding until it returns in the transcritical range. The lift fluctuates at the shedding frequency and the drag at twice it. A structure with natural frequency $f_n$ is driven across the flow when $U/(f_nD) \approx 1/\text{St} \approx 5$ and along it at about 2.5; near resonance the shedding locks in to $f_n$. The amplitude depends on mass and damping, the Scruton number, and is reduced by damping, stiffening or strakes.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Wind engineering checks chimneys, masts, bridge cables and lamp posts for vortex-induced vibration; offshore engineering does the same for risers and mooring lines in currents.
- Vortex flowmeters measure flow by counting shed vortices: $Q \propto f$ over a wide range, with no moving parts.
- In the lab, the shedding frequency is measured with a [[hot-wire-anemometry|hot wire]] and a spectrum, and the vortices are resolved with phase-averaged [[piv|PIV]].
- In [[wind-tunnel-testing|wind tunnels]], shedding from models and supports must be kept away from the balance's natural frequencies.
- The resonance itself is the driven oscillator of [[forced-oscillations]], with the twist that the forcing responds to the motion.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["vshed-strouhal-measured", "vshed-lockin", "vshed-flowmeter"], count: 3, pass: 2 / 3 },
  ],
};
