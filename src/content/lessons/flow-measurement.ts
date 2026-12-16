import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { machFromPitot, pitotDeltaP } from "@/components/sims/expfluids";

const md = String.raw;

const g = 9.81;
const R_AIR = 287;
const RHO_WATER = 998;

/** Standard-atmosphere static pressure (kPa) and temperature (K) in the troposphere. */
function isa(hKm: number) {
  const T = 288.15 - 6.5 * hKm;
  return { T, p: 101.325 * (T / 288.15) ** 5.2559 };
}

export const templates: ProblemTemplate[] = [
  {
    id: "flowmeas-inclined",
    conceptId: "flow-measurement",
    kind: "standard",
    difficulty: 2,
    context: "pitot-static probe read on an inclined manometer",
    generate(rng) {
      const liquid = rng.pick([
        { name: "water", rho: 998 },
        { name: "manometer oil", rho: 800 },
      ]);
      const theta = rng.pick([10, 15, 20, 30]);
      const L = rng.pick([40, 55, 70, 85, 100, 120]);
      const rho = rng.pick([1.16, 1.2, 1.23]);
      const s = Math.sin((theta * Math.PI) / 180);
      const h = L * s;
      const dp = liquid.rho * g * (h / 1000);
      const V = Math.sqrt((2 * dp) / rho);
      return {
        prompt: md`A pitot-static probe in a wind tunnel is connected to an inclined manometer filled with ${liquid.name} ($\rho_m = ${liquid.rho}$ kg/m³). The tube is inclined at ${theta}° to the horizontal and the meniscus moves ${L} mm along it. The air density is ${rho} kg/m³. What is the airspeed? (Neglect the weight of the air in the connecting tubes.)`,
        answerLabel: "V =",
        answer: { type: "numeric", value: V, unit: "m/s", relTol: 0.01 },
        hints: [
          md`The height of liquid that balances the pressure difference is vertical: $h = L\sin\theta$.`,
          md`$p_0 - p = \rho_m g h$, then $V = \sqrt{2(p_0 - p)/\rho_{\text{air}}}$.`,
        ],
        solution: [
          md`Vertical height: $h = ${L}\sin ${theta}° = ${fmt(h, 3)}$ mm.`,
          md`$p_0 - p = \rho_m g h = ${liquid.rho}\times 9.81\times ${fmt(h / 1000, 3)} = ${fmt(dp, 3)}$ Pa.`,
          md`$V = \sqrt{2\times ${fmt(dp, 3)}/${rho}} = ${fmt(V, 3)}$ m/s.`,
          md`Tilting the tube spreads a ${fmt(h, 3)} mm column over ${L} mm of scale: ${fmt(1 / s, 2)} times the resolution of a vertical tube.`,
        ],
        misconceptions: [
          { value: Math.sqrt((2 * liquid.rho * g * (L / 1000)) / rho), errorType: "conceptual", message: "L is measured along the sloping tube; the height that balances the pressure is L sin θ." },
          { value: Math.sqrt((2 * dp) / liquid.rho), errorType: "conceptual", message: "The dynamic pressure is ½ρV² of the air, so use the air's density in the speed formula, not the manometer liquid's." },
          { value: Math.sqrt(dp / rho), errorType: "algebraic", message: "p₀ − p = ½ρV², so V = √(2Δp/ρ): the 2 is easy to drop." },
        ],
      };
    },
  },
  {
    id: "flowmeas-compressible",
    conceptId: "flow-measurement",
    kind: "standard",
    difficulty: 3,
    context: "compressibility correction for a pitot-static probe",
    alsoExercises: ["compressible-flow"],
    generate(rng) {
      const hKm = rng.pick([0, 3, 6, 9]);
      const atm = isa(hKm);
      const p = Number(atm.p.toPrecision(3));
      const T = Number(atm.T.toPrecision(4));
      const M0 = rng.pick([0.55, 0.6, 0.65, 0.7, 0.75, 0.8]);
      const dp = Number(pitotDeltaP(M0, p).toPrecision(3));
      const M = machFromPitot(dp, p);
      const a = Math.sqrt(1.4 * R_AIR * T);
      const V = M * a;
      const rho = (p * 1000) / (R_AIR * T);
      const Vinc = Math.sqrt((2 * dp * 1000) / rho);
      const Vsl = Math.sqrt((2 * dp * 1000) / 1.225);
      const where = hKm === 0 ? "at sea level" : `at ${hKm * 1000} m`;
      return {
        prompt: md`A pitot-static probe on a research aircraft ${where} measures $p_0 - p = ${dp}$ kPa. The static pressure is ${p} kPa and the static temperature ${T} K. What is the true airspeed? Treat the deceleration into the probe as isentropic, with $\gamma = 1.4$ and $R = 287$ J/(kg·K).`,
        answerLabel: "V =",
        answer: { type: "numeric", value: V, unit: "m/s", relTol: 0.01 },
        hints: [
          md`At this speed the air is compressed as it is brought to rest, so use $p_0/p = \left(1 + \tfrac{\gamma - 1}{2}M^2\right)^{\gamma/(\gamma-1)}$, not $\tfrac12\rho V^2$.`,
          md`Invert for the Mach number: $M = \sqrt{5\left[(p_0/p)^{2/7} - 1\right]}$, then $V = M\sqrt{\gamma RT}$.`,
        ],
        solution: [
          md`$p_0/p = 1 + ${dp}/${p} = ${fmt(1 + dp / p, 4)}$.`,
          md`$M = \sqrt{5\left[${fmt(1 + dp / p, 4)}^{2/7} - 1\right]} = ${fmt(M, 3)}$.`,
          md`$a = \sqrt{1.4\times 287\times ${T}} = ${fmt(a, 4)}$ m/s, so $V = Ma = ${fmt(V, 4)}$ m/s.`,
          md`The incompressible formula with the local density $\rho = p/RT = ${fmt(rho, 3)}$ kg/m³ would give ${fmt(Vinc, 4)} m/s, ${fmt((Vinc / V - 1) * 100, 2)}% too high: close to the series estimate $M^2/8 = ${fmt((M * M) / 8 * 100, 2)}$%.`,
        ],
        misconceptions: [
          { value: Vinc, errorType: "assumption", message: "√(2Δp/ρ) assumes the air isn't compressed as it is brought to rest. Above about Mach 0.3 that overestimates the speed; use the isentropic relation." },
          { value: Vsl, errorType: "assumption", message: "That uses sea-level density. Airspeed indicators are graduated that way, but the true airspeed needs the local conditions (here through the Mach number and local temperature)." },
          { value: M, errorType: "conceptual", message: "That is the Mach number. Multiply by the local speed of sound √(γRT) to get the airspeed." },
        ],
      };
    },
  },
  {
    id: "flowmeas-orifice",
    conceptId: "flow-measurement",
    kind: "standard",
    difficulty: 2,
    context: "flow rate through an orifice plate",
    generate(rng) {
      const D = rng.pick([80, 100, 150, 200]);
      const d = Math.round(D * rng.pick([0.4, 0.5, 0.6, 0.7]));
      const beta = d / D;
      const dpk = rng.pick([5, 10, 20, 40]);
      const C = rng.pick([0.6, 0.605, 0.61]);
      const A = (Math.PI * (d / 1000) ** 2) / 4;
      const E = 1 / Math.sqrt(1 - beta ** 4);
      const vIdeal = Math.sqrt((2 * dpk * 1000) / RHO_WATER);
      const Q = C * A * E * vIdeal * 1000;
      return {
        prompt: md`Water ($\rho = 998$ kg/m³) flows along a ${D} mm pipe through a sharp-edged orifice plate with a ${d} mm bore. The differential pressure across the plate is ${dpk} kPa and its discharge coefficient is $C_d = ${C}$. What is the volume flow rate, in litres per second?`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: Q, unit: "L/s", relTol: 0.01 },
        hints: [
          md`$Q = C_d\,A_o\sqrt{\dfrac{2\Delta p}{\rho(1-\beta^4)}}$ with $A_o$ the bore area and $\beta = d/D$.`,
          md`The factor $1/\sqrt{1-\beta^4}$ accounts for the kinetic energy the water already has upstream.`,
        ],
        solution: [
          md`$\beta = ${d}/${D} = ${fmt(beta, 3)}$, so $1/\sqrt{1-\beta^4} = ${fmt(E, 4)}$; bore area $A_o = \pi(${fmt(d / 1000, 3)})^2/4 = ${fmt(A, 4)}$ m².`,
          md`$\sqrt{2\Delta p/\rho} = \sqrt{2\times ${dpk * 1000}/998} = ${fmt(vIdeal, 4)}$ m/s.`,
          md`$Q = ${C}\times ${fmt(A, 4)}\times ${fmt(E, 4)}\times ${fmt(vIdeal, 4)} = ${fmt(Q / 1000, 4)}$ m³/s $= ${fmt(Q, 3)}$ L/s.`,
          md`Without $C_d$ Bernoulli would promise ${fmt(Q / C, 3)} L/s. The jet leaving a sharp edge contracts to a vena contracta narrower than the bore, which is why $C_d$ is near 0.6.`,
        ],
        misconceptions: [
          { value: Q / C, errorType: "assumption", message: "That is the ideal Bernoulli flow rate. An orifice delivers only about 60% of it: multiply by C_d." },
          { value: Q / E, errorType: "assumption", message: "Include the velocity-of-approach factor 1/√(1 − β⁴): the water upstream is already moving." },
          { value: Q * (D / d) ** 2, errorType: "conceptual", message: "Use the bore (orifice) area, where the flow is fastest, not the pipe area." },
        ],
      };
    },
  },
  {
    id: "flowmeas-calibration",
    conceptId: "flow-measurement",
    kind: "standard",
    difficulty: 2,
    context: "calibrating a Venturi meter with a weigh tank",
    generate(rng) {
      const D = rng.pick([80, 100, 120]);
      const beta = rng.pick([0.5, 0.6]);
      const d = Math.round(D * beta);
      const dpk = rng.pick([8, 12, 15, 20, 25]);
      const Ctrue = rng.pick([0.96, 0.97, 0.98, 0.985]);
      const t = rng.pick([30, 60, 90]);
      const A = (Math.PI * (d / 1000) ** 2) / 4;
      const Qi = A * Math.sqrt((2 * dpk * 1000) / (RHO_WATER * (1 - beta ** 4)));
      const m = Number((Ctrue * Qi * RHO_WATER * t).toPrecision(3));
      const Qa = m / (RHO_WATER * t);
      const Cd = Qa / Qi;
      return {
        prompt: md`A Venturi meter (inlet ${D} mm, throat ${d} mm) is calibrated with water ($\rho = 998$ kg/m³). In one run the water is diverted into a weigh tank, which collects ${m} kg in ${t} s, while the differential pressure stays at ${dpk} kPa. What is the meter's discharge coefficient at this flow?`,
        answerLabel: "C_d =",
        answer: { type: "numeric", value: Cd, relTol: 0.005 },
        hints: [
          md`$C_d = Q_{\text{actual}}/Q_{\text{ideal}}$. The weigh tank gives $Q_{\text{actual}} = m/(\rho t)$.`,
          md`$Q_{\text{ideal}} = A_t\sqrt{2\Delta p/[\rho(1-\beta^4)]}$ with $\beta = d/D$.`,
        ],
        solution: [
          md`$Q_{\text{actual}} = ${m}/(998\times ${t}) = ${fmt(Qa, 4)}$ m³/s.`,
          md`$\beta = ${fmt(beta, 2)}$, $A_t = ${fmt(A, 4)}$ m², $Q_{\text{ideal}} = ${fmt(A, 4)}\sqrt{2\times ${dpk * 1000}/(998\times ${fmt(1 - beta ** 4, 4)})} = ${fmt(Qi, 4)}$ m³/s.`,
          md`$C_d = ${fmt(Qa, 4)}/${fmt(Qi, 4)} = ${fmt(Cd, 3)}$.`,
          "A Venturi's gentle contraction loses little energy, so C_d is close to 1. Repeating the run at several flow rates gives C_d against Reynolds number: the calibration curve.",
        ],
        misconceptions: [
          { value: 1 / Cd, errorType: "algebraic", message: "C_d = actual ÷ ideal, so it is below 1: the real meter passes less than Bernoulli predicts." },
          { value: Cd * Math.sqrt(1 / (1 - beta ** 4)), errorType: "assumption", message: "The ideal flow rate needs the velocity-of-approach factor 1/√(1 − β⁴)." },
          { value: Cd * RHO_WATER, errorType: "unit", message: "The tank measures mass: divide by the density (and the time) to get a volume flow rate." },
        ],
      };
    },
  },
  {
    id: "flowmeas-concept",
    conceptId: "flow-measurement",
    kind: "conceptual",
    difficulty: 2,
    context: "how pressure-based instruments go wrong",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why is an orifice plate's discharge coefficient about 0.6 while a Venturi tube's is about 0.98?",
          options: ["The jet leaving a sharp-edged orifice contracts to a vena contracta narrower than the bore, and it loses energy in the eddies around it", "Water is compressed by the orifice plate", "The orifice is measured with a less accurate manometer", "A Venturi has no pressure drop"],
          fb: ["Right. The Venturi's smooth contraction keeps the flow attached, so Bernoulli nearly holds.", "Liquids are essentially incompressible at these pressures.", "C_d describes the flow, not the gauge.", "It has a pressure drop at the throat; that is what it measures."],
        },
        {
          prompt: "A pitot-static probe is read by a transducer with a fixed uncertainty of ±1 Pa. Why does the speed become uncertain at low speed?",
          options: ["Δp grows as V², so at low speed the fixed ±1 Pa is a large fraction of a small Δp", "Pitot tubes stop working below 10 m/s", "The static holes close at low speed", "Air becomes compressible at low speed"],
          fb: ["Right. u_V/V = ½ u_Δp/Δp, and Δp falls fast as V falls.", "They work; they just produce tiny pressures.", "The holes don't change; the pressure signal shrinks.", "Compressibility matters at high speed, not low."],
        },
        {
          prompt: "At 250 m/s near sea level (M ≈ 0.73), V = √(2Δp/ρ) applied to a pitot-static reading:",
          options: ["Overestimates the speed by several per cent, because the air is compressed as it is brought to rest", "Underestimates the speed by several per cent", "Is exact, because Bernoulli holds along every streamline", "Fails only above Mach 1"],
          fb: ["Right: by about M²/8, nearly 7% here. Solve the isentropic relation for M instead.", "Compression raises p₀ above p + ½ρV², so the formula reads high, not low.", "Incompressible Bernoulli assumes constant density.", "The error grows smoothly with M², from about 1% at Mach 0.3."],
        },
        {
          prompt: "A pitot tube is flown supersonically. What does it measure?",
          options: ["The stagnation pressure behind the normal shock that stands in front of it, related to the upstream Mach number by the Rayleigh pitot formula", "The free-stream stagnation pressure, as at low speed", "The static pressure", "Nothing useful: pitot tubes only work subsonically"],
          fb: ["Right. The shock loses stagnation pressure, so the subsonic formula no longer applies.", "The shock in front of the tube lowers the stagnation pressure it receives.", "It still faces the flow and brings it to rest.", "With the Rayleigh formula it remains a standard supersonic instrument."],
        },
        {
          prompt: "Why must static-pressure holes be small, square-edged and free of burrs?",
          options: ["A burr or rounded edge disturbs the flow over the hole, so the hole senses a local pressure that differs from the true static pressure", "Large holes let the air leak out of the pipe", "Small holes make the manometer respond faster", "Burrs make the probe heavier"],
          fb: ["Right. A raised burr can make the hole read high or low depending on which side it is.", "The tubing is sealed; leakage isn't the issue.", "Small holes actually respond more slowly.", "Weight has nothing to do with it."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Ask what the instrument actually senses, and which assumption of Bernoulli's equation the situation stretches."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "flowmeas-low-speed",
    conceptId: "flow-measurement",
    kind: "transfer",
    difficulty: 3,
    context: "lowest speed a pressure transducer can measure to a given uncertainty",
    alsoExercises: ["measurement-uncertainty"],
    generate(rng) {
      const fluid = rng.pick([
        { name: "air", rho: 1.2, us: [0.25, 0.5, 1, 2] },
        { name: "water", rho: 998, us: [10, 25, 50] },
      ]);
      const u = rng.pick(fluid.us);
      const target = rng.pick([0.5, 1, 2]);
      const t = target / 100;
      const dpMin = u / (2 * t);
      const V = Math.sqrt((2 * dpMin) / fluid.rho);
      return {
        prompt: md`A differential-pressure transducer with a standard uncertainty of ±${u} Pa reads a pitot-static probe in ${fluid.name} ($\rho = ${fluid.rho}$ kg/m³). Considering only the transducer, below what speed does the uncertainty in the measured speed exceed ${target}%?`,
        answerLabel: "V_min =",
        answer: { type: "numeric", value: V, unit: "m/s", relTol: 0.01 },
        hints: [
          md`$V = \sqrt{2\Delta p/\rho}$ is a power law, $V \propto \Delta p^{1/2}$, so $u_V/V = \tfrac12\,u_{\Delta p}/\Delta p$.`,
          md`Find the $\Delta p$ at which $\tfrac12\,u/\Delta p$ equals the target, then convert it to a speed.`,
        ],
        solution: [
          md`$\dfrac{u_V}{V} = \dfrac12\dfrac{${u}}{\Delta p} = ${t}$ gives $\Delta p = ${u}/(2\times ${t}) = ${fmt(dpMin, 3)}$ Pa.`,
          md`$V_{\min} = \sqrt{2\times ${fmt(dpMin, 3)}/${fluid.rho}} = ${fmt(V, 3)}$ m/s. Slower flows give a smaller $\Delta p$ and a larger relative uncertainty.`,
          "To measure slower, use a more sensitive gauge (an inclined or micro-manometer), average many readings to beat down random error, or switch to an instrument whose signal doesn't vanish as V², such as a hot wire or PIV.",
        ],
        misconceptions: [
          { value: Math.sqrt((2 * (u / t)) / fluid.rho), errorType: "conceptual", message: "Because V ∝ √Δp, the relative uncertainty in V is half that in Δp. Don't set u/Δp itself equal to the target." },
          { value: Math.sqrt((2 * ((2 * u) / t)) / fluid.rho), errorType: "conceptual", message: "The square root halves the relative uncertainty (u_V/V = ½u_Δp/Δp); it doesn't double it." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "flow-measurement",
  minutes: 45,
  objective: "Turn manometer and transducer readings from pitot-static probes, Venturis and orifice plates into speeds and flow rates, correct for compressibility and discharge coefficients, and state how far the result can be trusted.",
  stages: [
    {
      kind: "motivation",
      title: "Every experiment starts with a speed",
      body: md`Water companies bill by the reading of a flow meter, aircraft fly on the airspeed from a pitot-static probe, and every wind-tunnel test begins by measuring the tunnel's speed. Most of these instruments share one idea: make the flow produce a pressure difference, measure it with a manometer or transducer, and convert it with [[bernoulli|Bernoulli's equation]].

The physics fits on one line. The craft lies in knowing where that line is wrong (a misaligned probe, a burr on a pressure hole, turbulence, compressibility, a jet that contracts after an orifice) and in calibrating away what theory cannot predict.`,
    },
    {
      kind: "intuition",
      title: "Make the flow produce a pressure",
      body: md`A pitot tube faces the flow. Fluid entering it is brought to rest, so it senses the **stagnation pressure** $p_0$. Holes in the side of the probe, parallel to the flow, sense the **static pressure** $p$. The difference is the dynamic pressure, $p_0 - p = \tfrac12\rho V^2$.

A Venturi tube or an orifice plate does the same for a whole pipe. It forces the flow through a smaller area, the fluid speeds up ([[continuity-equation|continuity]]) and its pressure drops (Bernoulli), and the drop tells you the flow rate.

Because the pressure grows as the square of the speed, these instruments are very sensitive at high speed and very insensitive at low speed: halve the speed and the signal falls to a quarter.`,
      question: {
        type: "choice",
        prompt: "The flow through an orifice meter doubles. Its differential pressure changes by a factor of:",
        options: ["4", "2", "√2", "8"],
        explanation: "Q is proportional to √Δp, so Δp ∝ Q²: double the flow, four times the pressure difference.",
      },
    },
    {
      kind: "formal",
      title: "Probes, meters and their corrections",
      body: md`**Manometers and transducers.** A liquid column balances the pressure difference: $\Delta p = (\rho_m - \rho)gh$, where $\rho_m$ is the manometer liquid. Inclining the tube at an angle $\theta$ spreads the same height over a scale length $L = h/\sin\theta$, magnifying the reading by $1/\sin\theta$ (5.8 times at 10°). Most laboratories now use electronic transducers, a diaphragm whose deflection is sensed by strain gauges or capacitance, whose uncertainty is quoted as a few pascals plus a fraction of the reading.

**The pitot-static probe.**
$$V = \sqrt{\frac{2(p_0 - p)}{\rho}}$$
In the classic Prandtl tube the static holes ring the shaft several diameters behind the rounded nose and well ahead of the stem, where the suction around the nose and the stagnation in front of the stem are both small and partly cancel. Errors to know:
- *Misalignment.* A round-nosed total-pressure tube reads within about 1% up to roughly 10–15° of yaw; the static holes are more sensitive. Shrouded (Kiel) probes tolerate much larger angles.
- *Turbulence.* The probe averages a pressure that is quadratic in velocity, so in turbulent flow it reads high by a fraction of order $Tu^2$: about 0.5–1.5% at 10% intensity.
- *Shear and walls.* In a velocity gradient the effective measuring point moves about 0.15 tube diameters toward the faster flow (MacMillan's correction).
- *Low Reynolds number.* When $Vd/\nu$ of the tube falls to the order of a hundred or below, viscous stresses add to the stagnation pressure and the tube reads high.
- *Hole quality.* Static holes must be small, square-edged and free of burrs.

**Compressibility.** For a gas brought isentropically to rest,
$$\frac{p_0}{p} = \left(1 + \frac{\gamma - 1}{2}M^2\right)^{\gamma/(\gamma-1)}, \qquad p_0 - p = \tfrac12\rho V^2\left(1 + \frac{M^2}{4} + \frac{M^4}{40} + \cdots\right)\ (\gamma = 1.4).$$
The incompressible formula therefore overestimates the speed by about $M^2/8$: 1.1% at Mach 0.3, 3% at 0.5, 6% at 0.7. Measure $p$ and $T$ as well, solve for $M$, and take $V = M\sqrt{\gamma RT}$ ([[compressible-flow]]). Supersonically a normal shock stands in front of the probe, and the Rayleigh pitot formula links the pressure behind it to the upstream Mach number.

**Differential-pressure flow meters.** With bore or throat diameter $d$ in a pipe of diameter $D$ and $\beta = d/D$,
$$Q = C_d\,\frac{\pi d^2}{4}\sqrt{\frac{2\Delta p}{\rho(1-\beta^4)}}.$$
The factor $1/\sqrt{1-\beta^4}$ (velocity of approach) accounts for the kinetic energy the fluid already has upstream. The **discharge coefficient** $C_d$ collects everything Bernoulli leaves out:

| Meter | Typical $C_d$ | Why | Permanent pressure loss |
|---|---|---|---|
| Venturi tube | 0.98–0.995 | smooth contraction, thin boundary layers | small: the diffuser recovers most of $\Delta p$ |
| Flow nozzle | 0.95–0.99 | rounded entry, abrupt exit | larger |
| Orifice plate | about 0.6 | the jet contracts to a vena contracta narrower than the bore | most of $\Delta p$ |

For gases an expansibility factor slightly below 1 is added. Standards such as ISO 5167 give $C_d$ as a function of $\beta$ and Reynolds number for standard geometries, along with the straight pipe lengths needed upstream.

**Calibration and uncertainty.** A calibration measures $C_d = Q_{\text{actual}}/Q_{\text{ideal}}$ against a primary standard (a weigh tank and timer, or a reference meter) over a range of Reynolds numbers, and it holds only for that range and installation. Since $V \propto \sqrt{\Delta p}$, $u_V/V = \tfrac12\,u_{\Delta p}/\Delta p$ ([[measurement-uncertainty]]): a fixed pressure uncertainty matters most at low speed.`,
    },
    {
      kind: "visualize",
      title: "Pitot-static probe on a manometer",
      simId: "pitot-manometer",
      params: { V: 20, liquid: 0, theta: 90, res: 0.5 },
      intro: md`A pitot-static probe in sea-level air is connected to a liquid manometer. The lower graph compares two errors across the whole speed range: the error of the incompressible formula $\sqrt{2\Delta p/\rho}$, and the uncertainty in $V$ that comes from reading the manometer to the stated resolution.`,
      prediction: {
        type: "choice",
        prompt: "At 20 m/s the water column is about 25 mm high. If the airspeed doubles to 40 m/s, the column will be:",
        options: ["About four times as high, because Δp grows as V²", "About twice as high", "The same height, because the manometer measures the static pressure", "Half as high"],
        explanation: "p₀ − p = ½ρV², so doubling V quadruples Δp and the column height.",
      },
      explore: md`Lower the speed to 3 m/s: the water column is about half a millimetre high and the reading alone makes $V$ uncertain by over 40%. Switch to oil and tilt the tube to 10° to win back resolution. Then raise the speed past about 140 m/s and watch the compressibility error of the incompressible formula pass 2%; switch to mercury, since a water column would run off the 400 mm scale. Every pressure-based instrument has a working band like this one: too slow and the signal vanishes, too fast and the density changes.`,
    },
    {
      kind: "worked",
      title: "Worked example: a tunnel speed with its uncertainty",
      problem: md`A pitot-static probe in a wind tunnel is read on an inclined manometer filled with oil ($\rho_m = 800$ kg/m³ $\pm 0.5\%$), set at $\theta = 10.0° \pm 0.2°$. The reading is $L = 62.0 \pm 0.5$ mm. The air is at $p = 100.5$ kPa and $T = 22.0 \pm 0.5$ °C. Find the airspeed and its standard uncertainty.`,
      steps: [
        { label: "Air density", body: md`$\rho = p/(RT) = 100\,500/(287\times 295.15) = 1.186$ kg/m³. The temperature uncertainty contributes $0.5/295 = 0.17\%$ and the barometer about $0.1\%$, so $u_\rho/\rho \approx 0.20\%$.` },
        { label: "Dynamic pressure", body: md`$h = L\sin\theta = 62.0\times\sin 10° = 10.77$ mm, so $\Delta p = \rho_m g h = 800\times 9.81\times 0.01077 = 84.5$ Pa.` },
        { label: "Speed", body: md`$V = \sqrt{2\times 84.5/1.186} = 11.94$ m/s.` },
        { label: "Uncertainty of Δp", body: md`Relative contributions: reading $0.5/62.0 = 0.81\%$; angle $\cot\theta\,u_\theta = 5.67\times 0.0035 = 1.98\%$; oil density $0.5\%$. Combined in quadrature: $\sqrt{0.81^2 + 1.98^2 + 0.5^2} = 2.20\%$.` },
        { label: "Uncertainty of V", body: md`$V \propto \Delta p^{1/2}\rho^{-1/2}$, so $u_V/V = \tfrac12\sqrt{2.20^2 + 0.20^2} = 1.10\%$, and $V = 11.94 \pm 0.13$ m/s.` },
      ],
      takeaway: "The angle, not the reading, dominates: at 10° a fifth of a degree is a 2% error in Δp. Calibrate a shallow inclined gauge's scale factor directly rather than trusting its nominal angle.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "flowmeas-inclined" },
    { kind: "independent", title: "On your own", templateIds: ["flowmeas-compressible", "flowmeas-orifice", "flowmeas-calibration", "flowmeas-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a pitot-static probe and an orifice meter turn a pressure difference into a speed or a flow rate, and list what makes each read wrong.",
      keyIdeas: [
        "p₀ − p = ½ρV², so V = √(2Δp/ρ)",
        "Manometer Δp = (ρ_m − ρ)gh; an inclined tube magnifies the reading by 1/sin θ",
        "Probe errors: yaw, turbulence (reads high by order Tu²), shear, low Reynolds number, poor static holes",
        "Compressibility: the incompressible formula reads high by about M²/8",
        "Q = C_d A √(2Δp/(ρ(1 − β⁴))); C_d ≈ 0.6 for an orifice, ≈ 0.98 for a Venturi",
        "Calibrate against a primary standard; u_V/V = ½ u_Δp/Δp",
      ],
      modelAnswer: md`A pitot tube facing the flow brings the fluid to rest and senses the stagnation pressure $p_0$; side holes sense the static pressure $p$. Bernoulli gives $V = \sqrt{2(p_0 - p)/\rho}$, and the pressure difference is read on a manometer ($\Delta p = (\rho_m - \rho)gh$, magnified by inclining the tube) or a transducer. The probe reads wrong if it is yawed by more than about 10–15°, in strong turbulence (high by order $Tu^2$), in shear or near walls, at very low probe Reynolds numbers, if its static holes are burred, and above about Mach 0.3 unless the isentropic relation replaces $\tfrac12\rho V^2$. An orifice plate makes the whole flow accelerate through a bore of diameter $d$; $Q = C_dA\sqrt{2\Delta p/(\rho(1-\beta^4))}$, where the velocity-of-approach factor accounts for upstream kinetic energy and the discharge coefficient (about 0.6, because the jet contracts to a vena contracta) comes from calibration or a standard. Because the speed goes as the square root of $\Delta p$, its relative uncertainty is half that of the pressure, which makes slow flows hard to measure.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[hot-wire-anemometry|Hot-wire anemometers]] are calibrated against a pitot-static probe in a calibration jet.
- [[wind-tunnel-testing|Wind tunnels]] set and monitor their speed with pitot-static probes or the pressure drop across the contraction.
- An aircraft's airspeed indicator is a pitot-static manometer whose scale has the [[compressible-flow]] correction built in.
- Vortex-shedding flowmeters avoid pressure measurement altogether by counting vortices ([[wakes-vortex-shedding]]).
- Every flow measurement's uncertainty propagates into what is computed from it ([[measurement-uncertainty]]).`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["flowmeas-compressible", "flowmeas-orifice", "flowmeas-low-speed"], count: 3, pass: 2 / 3 },
  ],
};
