import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const KE = 8.99e9;
const EPS0 = 8.854e-12;
const E_CHARGE = 1.602e-19;
const M_E = 9.109e-31;

export const templates: ProblemTemplate[] = [
  {
    id: "ep-point",
    conceptId: "electric-potential",
    kind: "standard",
    difficulty: 1,
    context: "potential of a point charge",
    generate(rng) {
      const q = rng.pick([3, 8, 15, 50]);
      const r = rng.pick([0.02, 0.05, 0.1, 0.3]);
      const ans = (KE * q * 1e-9) / r;
      return {
        prompt: md`What is the electric potential ${fmt(r * 100, 2)} cm from a ${q} nC point charge (taking $V = 0$ infinitely far away)?`,
        answerLabel: "V =",
        answer: { type: "numeric", value: ans, unit: "V", relTol: 0.003 },
        hints: [md`$V = kq/r$.`],
        solution: [md`$V = 8.99\times10^9\times${q}\times10^{-9}/${r} = ${fmt(ans, 4)}$ V.`],
        misconceptions: [{ value: (KE * q * 1e-9) / (r * r), errorType: "conceptual" as const, message: "kq/r² is the field. The potential falls off as 1/r." }],
      };
    },
  },
  {
    id: "ep-accelerate",
    conceptId: "electric-potential",
    kind: "standard",
    difficulty: 2,
    context: "electron accelerated through a voltage",
    generate(rng) {
      const V = rng.pick([50, 200, 1000, 5000]);
      const ans = Math.sqrt((2 * E_CHARGE * V) / M_E);
      return {
        prompt: md`An electron starts from rest and is accelerated through a potential difference of ${V} V. How fast is it moving? ($e = 1.602\times10^{-19}$ C, $m_e = 9.109\times10^{-31}$ kg; ignore relativity.)`,
        answerLabel: "v =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.003 },
        hints: [md`The field does work $eV$ on the electron.`, md`$eV = \tfrac12 m_ev^2$.`],
        solution: [md`$v = \sqrt{2eV/m_e} = \sqrt{2\times1.602\times10^{-19}\times${V}/9.109\times10^{-31}} = ${fmt(ans, 4)}$ m/s.`, md`It has gained ${V} eV of kinetic energy, which is what the unit electron-volt means.`],
        misconceptions: [
          { value: Math.sqrt((E_CHARGE * V) / M_E), errorType: "algebraic" as const, message: "Kinetic energy is ½mv², so v = √(2eV/m)." },
          { value: (E_CHARGE * V) / M_E, errorType: "algebraic" as const, message: "Take the square root: eV/m gives v²/2." },
        ],
      };
    },
  },
  {
    id: "ep-capacitance",
    conceptId: "electric-potential",
    kind: "standard",
    difficulty: 2,
    context: "parallel-plate capacitance",
    generate(rng) {
      const Acm = rng.pick([4, 10, 25, 100]);
      const dmm = rng.pick([0.1, 0.2, 0.5, 1]);
      const er = rng.pick([2.2, 3.5, 4.7]);
      const ans = ((EPS0 * er * Acm * 1e-4) / (dmm * 1e-3)) * 1e12;
      return {
        prompt: md`A parallel-plate capacitor has plates of area ${Acm} cm² separated by ${dmm} mm of dielectric with relative permittivity $\varepsilon_r = ${er}$. What is its capacitance in picofarads? ($\varepsilon_0 = 8.854\times10^{-12}$ F/m.)`,
        answerLabel: "C =",
        answer: { type: "numeric", value: ans, unit: "pF", relTol: 0.003 },
        hints: [md`$C = \varepsilon_r\varepsilon_0A/d$.`, md`Area in m² ($10^{-4}$ per cm²) and gap in m.`],
        solution: [md`$C = ${er}\times8.854\times10^{-12}\times${fmt(Acm * 1e-4, 2)}/${fmt(dmm * 1e-3, 2)} = ${fmt(ans * 1e-12, 4)}$ F $= ${fmt(ans, 4)}$ pF.`],
        misconceptions: [
          { value: ans / er, errorType: "assumption" as const, message: "Include the dielectric: it multiplies the capacitance by εᵣ." },
          { value: ((EPS0 * er * Acm * 1e-4) / dmm) * 1e12, errorType: "unit" as const, message: "Convert the gap from millimetres to metres." },
        ],
      };
    },
  },
  {
    id: "ep-energy",
    conceptId: "electric-potential",
    kind: "standard",
    difficulty: 2,
    context: "energy stored in a capacitor",
    generate(rng) {
      const CuF = rng.pick([100, 470, 2200, 10000]);
      const V = rng.pick([5, 12, 25, 50]);
      const C = CuF * 1e-6;
      const ans = 0.5 * C * V * V;
      return {
        prompt: md`A ${CuF} µF capacitor is charged to ${V} V. How much energy does it store?`,
        answerLabel: "U =",
        answer: { type: "numeric", value: ans, unit: "J", relTol: 0.003 },
        hints: [md`$U = \tfrac12CV^2$.`],
        solution: [md`$U = \tfrac12\times${fmt(C, 3)}\times${V}^2 = ${fmt(ans, 4)}$ J.`, md`The charge is $Q = CV = ${fmt(C * V, 3)}$ C; energy is $\tfrac12QV$, not $QV$, because the first charges were moved against almost no voltage.`],
        misconceptions: [
          { value: C * V * V, errorType: "conceptual" as const, message: "The average voltage during charging is V/2, so U = ½CV²." },
          { value: 0.5 * C * V, errorType: "algebraic" as const, message: "The voltage is squared: U = ½CV²." },
        ],
      };
    },
  },
  {
    id: "ep-concept",
    conceptId: "electric-potential",
    kind: "conceptual",
    difficulty: 2,
    context: "fields and potentials",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "How are equipotential surfaces oriented relative to electric field lines?",
          options: ["Perpendicular everywhere", "Parallel", "At 45°", "It depends on the charge"],
          fb: ["Right. E = −∇V, and a gradient is always perpendicular to level surfaces. No work is done moving along an equipotential.", "If they were parallel the field would do work along an equipotential, a contradiction.", "The angle is always 90°.", "This holds for any electrostatic field."],
        },
        {
          prompt: "A capacitor stays connected to a battery while you pull its plates further apart. What happens to the charge on it?",
          options: ["It decreases, because C falls while V is fixed", "It stays the same", "It increases", "It drops to zero"],
          fb: ["Right. C = ε₀A/d falls as d grows, and Q = CV with V held by the battery.", "Charge is fixed only for an isolated capacitor.", "C goes down, not up.", "It falls in proportion to 1/d, not to zero."],
        },
        {
          prompt: "A bird sits on a single high-voltage power line. Why isn't it hurt?",
          options: ["Both feet are at the same potential, so no current flows through it", "Birds have very high resistance", "Power lines are insulated", "The voltage is AC"],
          fb: ["Right. Current needs a potential difference. Touch a second line or ground and it's a different story.", "Its resistance is similar to any small animal's.", "Overhead transmission lines are usually bare conductors.", "AC at the same instantaneous potential at both feet still drives no current."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Potential is energy per charge; what matters is differences."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ep-spark",
    conceptId: "electric-potential",
    kind: "transfer",
    difficulty: 3,
    context: "spark-gap breakdown voltage",
    generate(rng) {
      const gap = rng.pick([0.6, 0.8, 1.0, 1.2]);
      const ratio = rng.pick([8, 10, 12]);
      const Eb = 3e6 * ratio;
      const ans = (Eb * gap * 1e-3) / 1000;
      return {
        prompt: md`Dry air at atmospheric pressure breaks down at about 3 MV/m, and over short gaps the breakdown field rises roughly in proportion to gas density. A spark plug with a ${gap} mm gap fires when the cylinder gas is ${ratio} times denser than ambient air. Treating the field across the gap as uniform, roughly what voltage must the ignition coil supply, in kV?`,
        answerLabel: "V =",
        answer: { type: "numeric", value: ans, unit: "kV", relTol: 0.003 },
        hints: [md`Uniform field: $V = Ed$.`, md`Scale the breakdown field by the density ratio.`],
        solution: [md`$E_b \approx 3\times${ratio} = ${3 * ratio}$ MV/m.`, md`$V = E_bd = ${fmt(Eb, 3)}\times${fmt(gap * 1e-3, 2)} = ${fmt(ans, 3)}$ kV.`, "This is why ignition systems produce tens of kilovolts, and why spark gaps need re-setting as electrodes erode."],
        misconceptions: [
          { value: (3e6 * gap * 1e-3) / 1000, errorType: "assumption" as const, message: "Compressed gas is much harder to break down: scale the field by the density ratio." },
          { value: (Eb / (gap * 1e-3)) / 1000, errorType: "algebraic" as const, message: "In a uniform field V = E·d, not E/d." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "electric-potential",
  minutes: 40,
  objective: "Use electric potential and potential energy, relate field and potential through E = −∇V, and calculate capacitance and stored energy.",
  stages: [
    {
      kind: "motivation",
      title: "Voltage, finally defined",
      body: md`Every battery, socket and circuit diagram talks in volts. A volt is a measure of **electric potential**: energy per unit charge. Thinking in potentials turns vector problems into scalar ones, just as pressure and height turn fluid problems into Bernoulli's equation.

Potentials also explain capacitors, the components that store charge and energy in every electronic circuit, camera flash, defibrillator and electric-vehicle power stage.`,
    },
    {
      kind: "intuition",
      title: "A landscape for charges",
      body: md`Picture potential as height on a hilly landscape. A positive charge rolls downhill, from high potential to low, gaining kinetic energy; it takes work to push it uphill. The electric field is the steepness of the slope, pointing straight downhill.

Contour lines of the landscape are **equipotentials**: moving along one costs no energy, and the field crosses them at right angles.

A **capacitor** is two conductors facing each other. Push charge $+Q$ onto one and $-Q$ onto the other and a potential difference $V$ appears, proportional to $Q$. The ratio $C = Q/V$ is the capacitance: big plates close together store a lot of charge per volt.`,
      question: {
        type: "choice",
        prompt: "A proton is released from rest in an electric field. Which way does it move?",
        options: ["Toward lower potential", "Toward higher potential", "Along an equipotential", "It stays put"],
        explanation: "Positive charges move down the potential, in the direction of E = −∇V.",
      },
    },
    {
      kind: "formal",
      title: "Potential, field and capacitance",
      body: md`**Potential difference** is the work per unit charge done *against* the field:
$$V_B - V_A = -\int_A^B\mathbf E\cdot d\mathbf l,\qquad \mathbf E = -\nabla V.$$
The field is minus the [[gradient]] of the potential. Potential energy of a charge: $U = qV$. One **electron-volt** is $1.602\times10^{-19}$ J.

**Point charge:** $V = kq/r$ (zero at infinity). Potentials from several charges add as scalars.

**Uniform field** between plates a distance $d$ apart: $E = V/d$.

**Capacitance:** $C = Q/V$ (farads). Parallel plates of area $A$, gap $d$, dielectric $\varepsilon_r$:
$$C = \frac{\varepsilon_r\varepsilon_0A}{d},\qquad \varepsilon_0 = 8.854\times10^{-12}\ \text{F/m}.$$

**Stored energy:** charging from 0 to $Q$ against a voltage that rises linearly,
$$U = \tfrac12QV = \tfrac12CV^2 = \frac{Q^2}{2C},$$
held in the field at energy density $\tfrac12\varepsilon_0\varepsilon_rE^2$.

Capacitors in parallel add, $C = C_1 + C_2$; in series, reciprocals add.`,
    },
    {
      kind: "visualize",
      title: "Inside a parallel-plate capacitor",
      simId: "capacitor",
      params: { A: 100, d: 1, er: 1, V: 100 },
      intro: md`Charge on the plates, the uniform field between them and the energy stored, all updating as you change the geometry and voltage.`,
      prediction: {
        type: "choice",
        prompt: "Keeping the voltage fixed, you halve the gap. What happens to the stored energy?",
        options: ["It doubles", "It halves", "It quadruples", "It is unchanged"],
        explanation: "C = ε₀A/d doubles, and U = ½CV² with V fixed, so U doubles.",
      },
      explore: md`Insert a dielectric ($\varepsilon_r = 4$): the capacitance and charge rise fourfold at the same voltage, while the field between the plates is unchanged because $E = V/d$. Now find the gap where the field reaches air's breakdown value of 3 MV/m.`,
    },
    {
      kind: "worked",
      title: "Worked example: a defibrillator",
      problem: md`A defibrillator delivers 200 J from a capacitor charged to 2000 V. What capacitance does it need, and how much charge passes?`,
      steps: [
        { label: "Capacitance", body: md`$U = \tfrac12CV^2 \Rightarrow C = 2U/V^2 = 400/4\times10^6 = 100$ µF.` },
        { label: "Charge", body: md`$Q = CV = 10^{-4}\times2000 = 0.2$ C.` },
        { label: "Check", body: md`$\tfrac12QV = 0.5\times0.2\times2000 = 200$ J. ✓ A few-millisecond pulse means a peak current of tens of amperes.` },
      ],
      takeaway: "Energy goes as V²: doubling the charging voltage quadruples the stored energy.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ep-point" },
    { kind: "independent", title: "On your own", templateIds: ["ep-accelerate", "ep-capacitance", "ep-energy", "ep-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what electric potential is, how it relates to the electric field, and what determines the capacitance and stored energy of a parallel-plate capacitor.",
      keyIdeas: ["V = potential energy per unit charge; differences matter", "E = −∇V; equipotentials ⟂ field lines", "Point charge V = kq/r; uniform field E = V/d", "C = Q/V = ε_rε₀A/d", "U = ½CV²"],
      modelAnswer: md`Electric potential is potential energy per unit charge, so a charge $q$ crossing a potential difference $\Delta V$ gains or loses energy $q\Delta V$. The field is minus the gradient of the potential, pointing downhill and perpendicular to equipotentials. For a point charge $V = kq/r$; between parallel plates the field is uniform, $E = V/d$. A capacitor's capacitance is $C = Q/V$, which for parallel plates is $\varepsilon_r\varepsilon_0A/d$, and it stores $\tfrac12CV^2$ because the voltage rises from zero as it charges.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Batteries and resistors in [[dc-circuits]] are all about potential differences driving current.
- A capacitor charging through a resistor gives the exponential transients of [[rc-circuits]].
- In charge-free regions the potential obeys Laplace's equation $\nabla^2V = 0$ (see [[laplacian]]), the same equation as for potential flow and steady heat conduction.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ep-accelerate", "ep-energy", "ep-spark"], count: 3, pass: 2 / 3 },
  ],
};
