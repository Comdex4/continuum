import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const RHO_CU = 1.68e-8;

export const templates: ProblemTemplate[] = [
  {
    id: "dc-series",
    conceptId: "dc-circuits",
    kind: "standard",
    difficulty: 1,
    context: "current in a series circuit",
    generate(rng) {
      const V = rng.pick([6, 9, 12, 24]);
      const R1 = rng.pick([100, 220, 470]);
      const R2 = rng.pick([330, 680, 1000]);
      const ans = (V / (R1 + R2)) * 1000;
      return {
        prompt: md`A ${V} V battery drives current through a ${R1} Ω resistor and a ${R2} Ω resistor connected in series. What current flows, in milliamps?`,
        answerLabel: "I =",
        answer: { type: "numeric", value: ans, unit: "mA", relTol: 0.003 },
        hints: [md`Series resistances add.`, md`$I = V/(R_1 + R_2)$.`],
        solution: [md`$R = ${R1} + ${R2} = ${R1 + R2}$ Ω, so $I = ${V}/${R1 + R2} = ${fmt(ans / 1000, 4)}$ A $= ${fmt(ans, 4)}$ mA.`],
        misconceptions: [
          { value: (V / R1) * 1000, errorType: "assumption" as const, message: "The same current passes through both resistors, so both resist it: add them." },
          { value: (V / ((R1 * R2) / (R1 + R2))) * 1000, errorType: "conceptual" as const, message: "That's the parallel combination. One after the other is series: resistances add." },
        ],
      };
    },
  },
  {
    id: "dc-network",
    conceptId: "dc-circuits",
    kind: "standard",
    difficulty: 2,
    context: "series–parallel equivalent resistance",
    generate(rng) {
      const R1 = rng.pick([100, 150, 220]);
      const R2 = rng.pick([300, 470, 600]);
      const R3 = rng.pick([47, 82, 120]);
      const ans = (R1 * R2) / (R1 + R2) + R3;
      return {
        prompt: md`A ${R1} Ω resistor and a ${R2} Ω resistor are connected in parallel, and that pair is in series with a ${R3} Ω resistor. What is the total resistance?`,
        answerLabel: "R_eq =",
        answer: { type: "numeric", value: ans, unit: "ohm", relTol: 0.003 },
        hints: [md`Parallel: $1/R = 1/R_1 + 1/R_2$, or $R_1R_2/(R_1 + R_2)$ for two.`, md`Then add the series resistor.`],
        solution: [md`$R_{12} = ${R1}\times${R2}/(${R1} + ${R2}) = ${fmt((R1 * R2) / (R1 + R2), 4)}$ Ω.`, md`$R_{\text{eq}} = ${fmt((R1 * R2) / (R1 + R2), 4)} + ${R3} = ${fmt(ans, 4)}$ Ω.`],
        misconceptions: [
          { value: R1 + R2 + R3, errorType: "conceptual" as const, message: "Parallel paths share the current, so they combine to less than either one, not their sum." },
          { value: 1 / (1 / R1 + 1 / R2) + 1 / R3, errorType: "algebraic" as const, message: "Only the parallel pair uses reciprocals. The series resistor adds directly." },
        ],
      };
    },
  },
  {
    id: "dc-divider",
    conceptId: "dc-circuits",
    kind: "standard",
    difficulty: 2,
    context: "voltage divider",
    generate(rng) {
      const Vin = rng.pick([5, 12, 24]);
      const R1 = rng.pick([10, 22, 47]);
      const R2 = rng.pick([4.7, 10, 15]);
      const ans = (Vin * R2) / (R1 + R2);
      return {
        prompt: md`A voltage divider uses $R_1 = ${R1}$ kΩ on top and $R_2 = ${R2}$ kΩ to ground, fed from ${Vin} V. With nothing connected to the output, what is the voltage across $R_2$?`,
        answerLabel: "V_out =",
        answer: { type: "numeric", value: ans, unit: "V", relTol: 0.003 },
        hints: [md`Same current through both: $I = V_{\text{in}}/(R_1 + R_2)$.`, md`$V_{\text{out}} = IR_2 = V_{\text{in}}R_2/(R_1 + R_2)$.`],
        solution: [md`$V_{\text{out}} = ${Vin}\times${R2}/(${R1} + ${R2}) = ${fmt(ans, 4)}$ V.`, "A load connected to the output draws current and pulls this voltage down unless its resistance is much larger than R₂."],
        misconceptions: [
          { value: (Vin * R1) / (R1 + R2), errorType: "conceptual" as const, message: "That's the drop across R₁. The output is across R₂." },
          { value: (Vin * R2) / R1, errorType: "algebraic" as const, message: "Divide by the total resistance R₁ + R₂." },
        ],
      };
    },
  },
  {
    id: "dc-kirchhoff",
    conceptId: "dc-circuits",
    kind: "standard",
    difficulty: 3,
    context: "two sources: node analysis",
    generate(rng) {
      const V1 = rng.pick([12, 15]);
      const V2 = rng.pick([5, 6, 9]);
      const R1 = rng.pick([2, 4]);
      const R2 = rng.pick([3, 6]);
      const R3 = rng.pick([4, 8, 12]);
      const Vn = (V1 / R1 + V2 / R2) / (1 / R1 + 1 / R2 + 1 / R3);
      const ans = (Vn / R3) * 1000;
      return {
        prompt: md`Two batteries share a load. Battery 1 (${V1} V) connects to node N through ${R1} Ω; battery 2 (${V2} V) connects to N through ${R2} Ω; a ${R3} Ω load runs from N to ground, and both batteries' negative terminals are grounded. What current flows through the load, in mA?`,
        answerLabel: "I_load =",
        answer: { type: "numeric", value: ans, unit: "mA", relTol: 0.003 },
        hints: [md`Kirchhoff's current law at N: currents in from each battery equal the current out through the load.`, md`$\dfrac{V_1 - V_N}{R_1} + \dfrac{V_2 - V_N}{R_2} = \dfrac{V_N}{R_3}$.`],
        solution: [md`$V_N = \dfrac{V_1/R_1 + V_2/R_2}{1/R_1 + 1/R_2 + 1/R_3} = ${fmt(Vn, 4)}$ V.`, md`$I_{\text{load}} = V_N/R_3 = ${fmt(ans, 4)}$ mA.`, md`Battery 2 ${Vn > V2 ? "is being charged: current flows into it, since the node sits above its voltage" : "helps supply the load"}.`],
        misconceptions: [
          { value: (V1 / (R1 + R3)) * 1000, errorType: "assumption" as const, message: "Battery 2 is part of the circuit too. Apply KCL at the shared node." },
          { value: ((V1 + V2) / (R1 + R2 + R3)) * 1000, errorType: "conceptual" as const, message: "The batteries aren't in series with each other. Write the current balance at node N." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "dc-concept",
    conceptId: "dc-circuits",
    kind: "conceptual",
    difficulty: 2,
    context: "circuit reasoning",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Household appliances are wired in parallel rather than series. Why?",
          options: ["Each gets the full supply voltage and can be switched independently", "Parallel wiring uses less current overall", "Series wiring is illegal for AC", "Parallel wiring has higher resistance"],
          fb: ["Right. In parallel every branch sees the same voltage; in series one switched-off appliance would break the circuit for all.", "Total current is the sum of branch currents, so parallel draws more.", "It's about function, not legality.", "Adding parallel branches lowers the total resistance."],
        },
        {
          prompt: "Two bulbs, 60 W and 100 W (rated at mains voltage), are connected in series across the mains. Which glows brighter?",
          options: ["The 60 W bulb", "The 100 W bulb", "Both the same", "Neither lights"],
          fb: ["Right. The 60 W bulb has the higher resistance (R = V²/P). In series the same current flows, so power I²R is larger in the larger resistance.", "That's true in parallel, not in series.", "Their resistances differ, so their powers differ.", "Both light, dimly."],
        },
        {
          prompt: "What does Kirchhoff's voltage law express physically?",
          options: ["Energy conservation: the sum of potential changes around any loop is zero", "Charge conservation at a junction", "Ohm's law", "That current is the same everywhere"],
          fb: ["Right. Potential is a single-valued function of position, so going round a loop and back to the start returns you to the same potential.", "That's the current law (KCL).", "Ohm's law relates V and I in one resistor.", "Current is the same only in a single series path."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Series: same current. Parallel: same voltage."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "dc-cable",
    conceptId: "dc-circuits",
    kind: "transfer",
    difficulty: 3,
    context: "power lost in a cable run",
    generate(rng) {
      const I = rng.pick([10, 15, 25, 40]);
      const L = rng.pick([1.5, 2, 3, 5]);
      const Amm = rng.pick([1.5, 2.5, 4, 6]);
      const R = (RHO_CU * 2 * L) / (Amm * 1e-6);
      const ans = I * I * R;
      return {
        prompt: md`An electric bike's battery feeds its motor controller through a ${L} m two-core copper cable (current goes out along one core and back along the other). Each core has a cross-section of ${Amm} mm², and copper's resistivity is $1.68\times10^{-8}$ Ω·m. At ${I} A, how much power is wasted heating the cable?`,
        answerLabel: "P_loss =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.003 },
        hints: [md`$R = \rho\ell/A$, with $\ell$ the total conductor length.`, md`$P = I^2R$.`],
        solution: [md`Total length $2\times${L} = ${2 * L}$ m, $A = ${fmt(Amm * 1e-6, 2)}$ m², so $R = ${fmt(R * 1000, 4)}$ mΩ.`, md`$P = ${I}^2\times${fmt(R, 4)} = ${fmt(ans, 4)}$ W.`, "Losses go as I²: that's why power is transmitted at high voltage and low current."],
        misconceptions: [
          { value: ans / 2, errorType: "assumption" as const, message: "Current flows out and back: count both cores, 2L of conductor." },
          { value: I * I * ((RHO_CU * 2 * L) / Amm), errorType: "unit" as const, message: "Convert mm² to m² (×10⁻⁶)." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "dc-circuits",
  minutes: 40,
  objective: "Apply Ohm's law, combine resistors in series and parallel, analyse circuits with Kirchhoff's laws, and calculate electrical power and losses.",
  stages: [
    {
      kind: "motivation",
      title: "Every instrument has a circuit",
      body: md`Pressure transducers, thermocouple amplifiers, strain gauges, motor drives, battery packs: the hardware of experiments and vehicles is wired together with circuits. Even if electronics isn't your speciality, sizing a cable, reading a sensor through a voltage divider or estimating a battery's losses comes up constantly.

The good news is that DC circuits reduce to two conservation laws and one material law.`,
    },
    {
      kind: "intuition",
      title: "Pressure, flow and pipes",
      body: md`A circuit behaves like a closed loop of pipe. The battery is a pump that raises the "pressure" (potential) of charge; resistors are narrow sections where the pressure drops as charge pushes through. **Current** is the flow rate of charge.

Two rules keep it consistent. At every junction, what flows in flows out (charge is conserved). Around any closed loop, the rises and drops in potential add to zero (energy is conserved).

Resistors in **series** carry the same current one after another, so their resistances add. Resistors in **parallel** sit side by side with the same voltage across them, offering extra paths, so the combination resists less than either alone.`,
      question: {
        type: "choice",
        prompt: "Two identical 100 Ω resistors are connected in parallel. What is their combined resistance?",
        options: ["50 Ω", "200 Ω", "100 Ω", "25 Ω"],
        explanation: "Two equal paths halve the resistance: 100·100/(100 + 100) = 50 Ω.",
      },
    },
    {
      kind: "formal",
      title: "The three laws",
      body: md`**Ohm's law** (for ohmic conductors): $V = IR$. A wire of resistivity $\rho$, length $\ell$, cross-section $A$ has $R = \rho\ell/A$.

**Kirchhoff's current law (KCL):** $\sum I_{\text{in}} = \sum I_{\text{out}}$ at every node.

**Kirchhoff's voltage law (KVL):** $\sum\Delta V = 0$ around every closed loop.

**Combinations:**
$$R_{\text{series}} = R_1 + R_2 + \dots,\qquad \frac{1}{R_{\text{parallel}}} = \frac{1}{R_1} + \frac{1}{R_2} + \dots$$

**Voltage divider:** $V_{\text{out}} = V_{\text{in}}\,R_2/(R_1 + R_2)$.

**Power** dissipated or delivered: $P = VI = I^2R = V^2/R$.

**Nodal analysis.** Choose a ground, write KCL at each unknown node with currents $(V_a - V_b)/R$, and solve the resulting [[linear-systems|linear system]] for the node voltages. Large circuits become a matrix equation $G\mathbf v = \mathbf i$.

**Real sources** have internal resistance $r$: terminal voltage $V = \mathcal E - Ir$. A load draws maximum power when $R_{\text{load}} = r$, at 50 % efficiency.`,
    },
    {
      kind: "visualize",
      title: "A battery and its load",
      simId: "circuit",
      params: { emf: 12, r: 1, R: 4 },
      intro: md`A source with internal resistance driving a load. The curve shows power delivered to the load as you vary its resistance.`,
      prediction: {
        type: "choice",
        prompt: "With internal resistance 1 Ω, which load resistance receives the most power?",
        options: ["1 Ω", "0 Ω (a short)", "As large as possible", "2 Ω"],
        explanation: "Maximum power transfer occurs at R_load = r. A short gets huge current but zero voltage; a huge load gets voltage but no current.",
      },
      explore: md`Watch the efficiency readout as you raise $R$: at maximum power only half the energy reaches the load. That's why power grids run loads far above the source's internal resistance, but audio amplifiers and antennas match impedances.`,
    },
    {
      kind: "worked",
      title: "Worked example: reading a thermistor",
      problem: md`A thermistor's resistance falls from 10 kΩ at 25 °C to 3.6 kΩ at 50 °C. It sits at the bottom of a divider with a fixed 10 kΩ resistor on top, fed from 3.3 V. What output voltages does the microcontroller see at the two temperatures?`,
      steps: [
        { label: "At 25 °C", body: md`$V = 3.3\times10/(10 + 10) = 1.65$ V.` },
        { label: "At 50 °C", body: md`$V = 3.3\times3.6/(10 + 3.6) = 0.874$ V.` },
        { label: "Interpret", body: md`About 31 mV per °C over this range: easily resolved by a 12-bit converter (0.8 mV per step). Choosing the fixed resistor near the sensor's mid-range resistance maximises sensitivity.` },
      ],
      takeaway: "A divider converts a changing resistance into a changing voltage you can measure.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "dc-series" },
    { kind: "independent", title: "On your own", templateIds: ["dc-network", "dc-divider", "dc-kirchhoff", "dc-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State Ohm's law and Kirchhoff's two laws, explain how resistors combine in series and parallel, and how you'd solve a circuit with several sources.",
      keyIdeas: ["V = IR; R = ρℓ/A", "KCL: current in = current out at a node (charge)", "KVL: voltages around a loop sum to zero (energy)", "Series add; parallel reciprocals add", "Nodal analysis → linear system; P = I²R"],
      modelAnswer: md`Ohm's law says the voltage across a resistor is proportional to the current through it, $V = IR$, with $R = \rho\ell/A$ for a wire. Kirchhoff's current law conserves charge: currents into any node sum to those out. His voltage law conserves energy: potential changes around any closed loop sum to zero. Series resistors carry the same current and add; parallel resistors share the same voltage and their reciprocals add. For a circuit with several sources I pick a ground, write KCL at each unknown node in terms of node voltages, and solve the linear system; power in each element is $I^2R$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Add a capacitor and the circuit gains memory: [[rc-circuits]] have exponential transients.
- Thermal resistance networks in [[heat-conduction]] obey exactly the same algebra, with temperature for voltage and heat flow for current.
- Pipe networks follow the same node and loop laws, with a nonlinear pressure–flow relation in place of Ohm's law (see [[poiseuille-flow]]).`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["dc-network", "dc-kirchhoff", "dc-cable"], count: 3, pass: 2 / 3 },
  ],
};
