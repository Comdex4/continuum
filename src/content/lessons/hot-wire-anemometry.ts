import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const round3 = (v: number) => Number(v.toFixed(3));
const kingU = (E: number, A: number, B: number, n: number) => ((E * E - A) / B) ** (1 / n);

export const templates: ProblemTemplate[] = [
  {
    id: "hotwire-kings-law",
    conceptId: "hot-wire-anemometry",
    kind: "standard",
    difficulty: 1,
    context: "speed from a King's-law calibration",
    generate(rng) {
      const A = rng.pick([1.3, 1.45, 1.6]);
      const B = rng.pick([0.7, 0.8, 0.9]);
      const n = rng.pick([0.45, 0.5]);
      const U0 = rng.pick([3, 5, 8, 12, 18, 25]);
      const E = round3(Math.sqrt(A + B * U0 ** n));
      const U = kingU(E, A, B, n);
      return {
        prompt: md`A constant-temperature hot wire was calibrated as $E^2 = A + BU^{n}$ with $A = ${A}$ V², $B = ${B}$ V²/(m/s)$^{${n}}$ and $n = ${n}$. It now reads a steady $E = ${E}$ V. What is the flow speed?`,
        answerLabel: "U =",
        answer: { type: "numeric", value: U, unit: "m/s", relTol: 0.01 },
        hints: [md`Rearrange: $U = \left(\dfrac{E^2 - A}{B}\right)^{1/n}$.`, md`Square the voltage first; $A$ is in V².`],
        solution: [
          md`$E^2 = ${fmt(E * E, 4)}$ V², so $\dfrac{E^2 - A}{B} = \dfrac{${fmt(E * E, 4)} - ${A}}{${B}} = ${fmt((E * E - A) / B, 4)}$.`,
          md`$U = ${fmt((E * E - A) / B, 4)}^{1/${n}} = ${fmt(U, 3)}$ m/s.`,
          "Because U goes as a power 1/n ≈ 2 of (E² − A), a 1% error in E becomes several per cent in U: hot-wire voltages must be read precisely.",
        ],
        misconceptions: [
          { value: ((E - A) / B) ** (1 / n), errorType: "algebraic", message: "King's law is written for E², the electrical power: square the voltage before subtracting A." },
          { value: ((E * E - A) / B) ** n, errorType: "algebraic", message: "Undo the power n by raising to 1/n, not to n." },
          { value: ((E * E) / B) ** (1 / n), errorType: "conceptual", message: "Subtract A first: it is the heat the wire loses with no flow at all, which carries no information about speed." },
        ],
      };
    },
  },
  {
    id: "hotwire-two-point",
    conceptId: "hot-wire-anemometry",
    kind: "standard",
    difficulty: 2,
    context: "fitting King's law to two calibration points",
    generate(rng) {
      const A = rng.pick([1.35, 1.5, 1.65]);
      const B = rng.pick([0.75, 0.85, 0.95]);
      const [U1, U2] = rng.pick([
        [1, 9],
        [1, 16],
        [4, 16],
        [4, 25],
        [9, 25],
      ]);
      const U3 = rng.pick([2, 6, 12, 20, 30].filter((u) => u !== U1 && u !== U2));
      const E1 = round3(Math.sqrt(A + B * Math.sqrt(U1)));
      const E2 = round3(Math.sqrt(A + B * Math.sqrt(U2)));
      const E3 = round3(Math.sqrt(A + B * Math.sqrt(U3)));
      const Bf = (E2 * E2 - E1 * E1) / (Math.sqrt(U2) - Math.sqrt(U1));
      const Af = E1 * E1 - Bf * Math.sqrt(U1);
      const U = kingU(E3, Af, Bf, 0.5);
      const linear = U1 + ((E3 - E1) * (U2 - U1)) / (E2 - E1);
      return {
        prompt: md`A hot wire is calibrated against a pitot-static probe at two speeds: $E = ${E1}$ V at ${U1} m/s and $E = ${E2}$ V at ${U2} m/s. Assuming King's law $E^2 = A + B\sqrt U$, what speed corresponds to a reading of $E = ${E3}$ V?`,
        answerLabel: "U =",
        answer: { type: "numeric", value: U, unit: "m/s", relTol: 0.01 },
        hints: [
          md`King's law is linear in $E^2$ and $\sqrt U$: two points give two equations for $A$ and $B$.`,
          md`$B = \dfrac{E_2^2 - E_1^2}{\sqrt{U_2} - \sqrt{U_1}}$, then $A = E_1^2 - B\sqrt{U_1}$.`,
        ],
        solution: [
          md`$E_1^2 = ${fmt(E1 * E1, 4)}$, $E_2^2 = ${fmt(E2 * E2, 4)}$ V², so $B = \dfrac{${fmt(E2 * E2, 4)} - ${fmt(E1 * E1, 4)}}{${Math.sqrt(U2)} - ${Math.sqrt(U1)}} = ${fmt(Bf, 4)}$ V²/(m/s)$^{1/2}$ and $A = ${fmt(Af, 4)}$ V².`,
          md`$U = \left(\dfrac{${fmt(E3 * E3, 4)} - ${fmt(Af, 4)}}{${fmt(Bf, 4)}}\right)^2 = ${fmt(U, 3)}$ m/s.`,
          `Interpolating linearly between the two calibration points would give ${fmt(linear, 3)} m/s: the response is far from linear. A real calibration uses 10 to 20 points spanning the whole range and fits the exponent too.${U3 > U2 || U3 < U1 ? " This reading also lies outside the calibrated range, where any fit is an extrapolation." : ""}`,
        ],
        misconceptions: [
          { value: linear, errorType: "assumption", message: "The voltage is not proportional to speed: fit King's law (linear in E² and √U), don't interpolate linearly in E." },
          { value: Math.sqrt(U), errorType: "algebraic", message: "That is √U. Square it to get the speed." },
        ],
      };
    },
  },
  {
    id: "hotwire-intensity",
    conceptId: "hot-wire-anemometry",
    kind: "standard",
    difficulty: 2,
    context: "mean, rms and turbulence intensity from samples",
    alsoExercises: ["turbulence-intro"],
    generate(rng) {
      const Ubar = rng.pick([6, 8, 10, 12, 15]);
      const Tu0 = rng.pick([0.04, 0.06, 0.08, 0.1, 0.12]);
      const xs: number[] = [];
      for (let i = 0; i < 10; i++) {
        const z = (rng.next() + rng.next() + rng.next() - 1.5) * 2;
        xs.push(Number((Ubar * (1 + Tu0 * z)).toFixed(2)));
      }
      const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
      const ms = xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length;
      const rms = Math.sqrt(ms);
      const Tu = (rms / mean) * 100;
      const rawRms = Math.sqrt(xs.reduce((s, x) => s + x * x, 0) / xs.length);
      const range = Math.max(...xs) - Math.min(...xs);
      return {
        prompt: md`Ten velocity samples from a calibrated hot wire, in m/s: ${xs.join(", ")}. Treating them as a representative record, what is the turbulence intensity $Tu = u'/\bar U$, in per cent?`,
        answerLabel: "Tu (%) =",
        answer: { type: "numeric", value: Tu, relTol: 0.06 },
        hints: [md`First the mean $\bar U$, then the rms of the *fluctuations* $u_i = U_i - \bar U$.`, md`$u' = \sqrt{\tfrac1N\sum (U_i - \bar U)^2}$ and $Tu = u'/\bar U$.`],
        solution: [
          md`$\bar U = ${fmt(mean, 4)}$ m/s.`,
          md`$u' = \sqrt{\tfrac{1}{10}\sum(U_i - \bar U)^2} = ${fmt(rms, 3)}$ m/s (dividing by $N - 1 = 9$ instead gives ${fmt(rms * Math.sqrt(10 / 9), 3)} m/s; with real records of thousands of samples the difference vanishes).`,
          md`$Tu = ${fmt(rms, 3)}/${fmt(mean, 4)} = ${fmt(Tu, 3)}$%.`,
          "Ten samples are far too few for a converged statistic: real records span many integral time scales and contain thousands of independent samples.",
        ],
        misconceptions: [
          { value: (rawRms / mean) * 100, errorType: "conceptual", message: "Take the rms of the fluctuations about the mean, not of the velocity itself (which is just about the mean speed)." },
          { value: (range / mean) * 100, errorType: "conceptual", message: "The range (max − min) is not the rms: it depends on the few most extreme samples and grows with record length." },
        ],
      };
    },
  },
  {
    id: "hotwire-linearize",
    conceptId: "hot-wire-anemometry",
    kind: "standard",
    difficulty: 3,
    context: "velocity fluctuations from voltage fluctuations",
    generate(rng) {
      const A = rng.pick([1.4, 1.5, 1.6]);
      const B = rng.pick([0.7, 0.8, 0.9]);
      const n = rng.pick([0.45, 0.5]);
      const U = rng.pick([5, 8, 10, 15, 20]);
      const E = round3(Math.sqrt(A + B * U ** n));
      const e = rng.pick([10, 15, 20, 30, 40]);
      const dEdU = (n * B * U ** (n - 1)) / (2 * E);
      const up = e / 1000 / dEdU;
      return {
        prompt: md`A hot wire with calibration $E^2 = A + BU^{n}$ ($A = ${A}$ V², $B = ${B}$ V²/(m/s)$^{${n}}$, $n = ${n}$) sits in a flow whose mean speed is ${U} m/s, where its mean voltage is ${E} V. The rms of the voltage fluctuations is ${e} mV. Treating the fluctuations as small, what is the rms velocity fluctuation $u'$?`,
        answerLabel: "u′ =",
        answer: { type: "numeric", value: up, unit: "m/s", relTol: 0.01 },
        hints: [
          md`For small fluctuations $e' = \dfrac{dE}{dU}\,u'$.`,
          md`Differentiate $E^2 = A + BU^n$: $2E\,dE = nBU^{n-1}\,dU$, so $\dfrac{dE}{dU} = \dfrac{nBU^{n-1}}{2E}$.`,
        ],
        solution: [
          md`$\dfrac{dE}{dU} = \dfrac{${n}\times ${B}\times ${U}^{${fmt(n - 1, 2)}}}{2\times ${E}} = ${fmt(dEdU * 1000, 3)}$ mV per m/s.`,
          md`$u' = ${e}/${fmt(dEdU * 1000, 3)} = ${fmt(up, 3)}$ m/s, a turbulence intensity of ${fmt((up / U) * 100, 3)}%.`,
          md`The relative voltage fluctuation $e'/E$ is only ${fmt((e / 1000 / E) * 100, 2)}%: the output is strongly compressed, so relative voltage and velocity fluctuations are not equal.`,
        ],
        misconceptions: [
          { value: (U * e) / 1000 / E, errorType: "assumption", message: "The output is nonlinear: u′/U is several times e′/E. Use the local sensitivity dE/dU." },
          { value: e / 1000 / (n * B * U ** (n - 1)), errorType: "algebraic", message: "That is the sensitivity of E², not E. Differentiating E² gives 2E dE, so divide by 2E." },
        ],
      };
    },
  },
  {
    id: "hotwire-concept",
    conceptId: "hot-wire-anemometry",
    kind: "conceptual",
    difficulty: 2,
    context: "how a hot wire senses the flow",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "What does the servo amplifier in a constant-temperature anemometer do?",
          options: ["Adjusts the bridge voltage so the wire's resistance, and so its temperature, stays constant; that voltage is the signal", "Keeps the current through the wire constant", "Measures the air temperature", "Filters the turbulence out of the signal"],
          fb: ["Right. More cooling needs more power, so the voltage rises with speed.", "That is the constant-current anemometer, whose wire temperature changes with the flow.", "The wire is held at a fixed temperature; the air temperature is measured separately.", "It doesn't filter; it responds to the fluctuations, which is the point."],
        },
        {
          prompt: "Why does a constant-temperature anemometer respond to much higher frequencies than a constant-current one using the same wire?",
          options: ["Its wire temperature hardly changes, so the wire's thermal inertia no longer limits the response; the electronics do", "It uses a thinner wire", "It samples the signal faster", "It heats the wire more, so heat flows faster"],
          fb: ["Right. With a constant current the wire must heat and cool with the flow, which takes a thermal time constant of the order of a millisecond.", "The same wire can be run either way.", "Sampling can't recover what the sensor didn't follow.", "Overheat changes sensitivity, not the thermal-inertia limit."],
        },
        {
          prompt: "A hot wire calibrated in air at 20 °C is used in air at 25 °C without correction. Its velocity readings will be:",
          options: ["Too low, because warmer air cools the wire less", "Too high, because warmer air carries more heat", "Unaffected, because the anemometer keeps the wire temperature constant", "Unaffected, because King's law is dimensionless"],
          fb: ["Right. The heat loss scales with T_w − T_a; a few kelvin of drift means errors of several per cent.", "The wire is hotter than the air; warmer air reduces the temperature difference and the heat loss.", "The wire temperature is constant, but the air's isn't: the difference that drives the cooling changes.", "Its coefficients were fitted at one air temperature."],
        },
        {
          prompt: "Behind a backward-facing step the flow near the wall reverses part of the time. A single hot wire there:",
          options: ["Reads reversed flow as forward flow, because cooling depends on the speed, not its direction", "Measures the reversed flow as negative speed", "Stops working because no heat is lost", "Is ideal, because it responds so fast"],
          fb: ["Right. The signal is rectified, so the mean is too high and the rms is wrong. Use PIV, a pulsed wire or a flying probe there.", "Cooling depends on |U|, not its sign.", "Even still air removes heat by natural convection.", "Speed of response doesn't help if the sign is lost."],
        },
        {
          prompt: "Why is King's law written for E² rather than E?",
          options: ["E²/R_w is the electrical power, which balances the convective heat loss Nu ∝ A′ + B′Reⁿ", "Because voltages can be negative", "To make the units come out in m/s", "Because the wire's resistance is proportional to E"],
          fb: ["Right: the energy balance is in terms of power.", "The bridge voltage is positive; that isn't the reason.", "A and B carry the units; the form comes from the heat balance.", "The wire's resistance is held constant in a CTA."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A hot wire is a heater and a thermometer at once: think about what sets its heat loss."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "hotwire-temperature",
    conceptId: "hot-wire-anemometry",
    kind: "transfer",
    difficulty: 3,
    context: "correcting a hot wire for air-temperature drift",
    alsoExercises: ["convective-heat-transfer"],
    generate(rng) {
      const Tw = rng.pick([220, 240, 250]);
      const Tr = 20;
      const Ta = rng.pick([23, 25, 27, 30]);
      const A = rng.pick([1.35, 1.45]);
      const B = rng.pick([0.8, 0.9]);
      const n = 0.45;
      const E = rng.pick([1.85, 1.95, 2.05]);
      const f = Math.sqrt((Tw - Tr) / (Tw - Ta));
      const Ec = E * f;
      const U = kingU(Ec, A, B, n);
      const Uraw = kingU(E, A, B, n);
      const Uinv = kingU(E / f, A, B, n);
      return {
        prompt: md`A constant-temperature hot wire runs at ${Tw} °C. It was calibrated in air at ${Tr} °C as $E^2 = ${A} + ${B}\,U^{0.45}$ (E in V, U in m/s). During a long run the air warms to ${Ta} °C, and the anemometer reads $E = ${E}$ V. The heat loss, and so $E^2$, is proportional to the temperature difference $T_w - T_a$. What is the flow speed?`,
        answerLabel: "U =",
        answer: { type: "numeric", value: U, unit: "m/s", relTol: 0.01 },
        hints: [
          md`Convert the reading to what it would have been at the calibration temperature: $E_{\text{corr}}^2 = E^2\,\dfrac{T_w - T_{\text{ref}}}{T_w - T_a}$.`,
          md`Then invert the calibration with $E_{\text{corr}}$.`,
        ],
        solution: [
          md`Warmer air cools the wire less, so the reading is low. $E_{\text{corr}} = ${E}\sqrt{\dfrac{${Tw} - ${Tr}}{${Tw} - ${Ta}}} = ${fmt(Ec, 4)}$ V.`,
          md`$U = \left(\dfrac{${fmt(Ec * Ec, 4)} - ${A}}{${B}}\right)^{1/0.45} = ${fmt(U, 3)}$ m/s.`,
          md`Uncorrected, the calibration gives ${fmt(Uraw, 3)} m/s, ${fmt((1 - Uraw / U) * 100, 2)}% low after only ${Ta - Tr} K of drift: about ${fmt(((1 - Uraw / U) * 100) / (Ta - Tr), 2)}% per kelvin. Log the air temperature with every record, or recalibrate.`,
        ],
        misconceptions: [
          { value: Uraw, errorType: "assumption", message: "The calibration holds only at the calibration air temperature: correct the voltage for the warmer air first." },
          { value: Uinv, errorType: "algebraic", message: "The correction is inverted. Warmer air means less cooling and a lower reading, so the corrected voltage must be higher." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "hot-wire-anemometry",
  minutes: 50,
  objective: "Explain how a constant-temperature hot wire senses velocity, calibrate it with King's law, convert its signal to mean velocity, rms fluctuation and turbulence intensity, and recognise the errors of temperature drift, extrapolation and flow reversal.",
  stages: [
    {
      kind: "motivation",
      title: "Listening to turbulence",
      body: md`A pitot tube gives a steady average. [[turbulence-intro|Turbulence]] is a velocity that changes thousands of times a second, and its statistics are what models and simulations must reproduce. For almost a century the instrument that measured them was a wire thinner than a hair, heated by an electric current and cooled by the flow. It is still the reference for fast, single-point velocity signals: it responds to tens of kilohertz, costs little and fits where a camera cannot see. It is also fragile, blind to the direction of the flow and sensitive to the room getting warmer, and knowing those limits is half of using it.`,
    },
    {
      kind: "intuition",
      title: "A heater that is also a thermometer",
      body: md`Blow on a hot spoon and it cools faster: the heat loss grows with the speed of the air. A hot wire turns that into a measurement. The wire's electrical resistance rises with its temperature, so it is both the heater and its own thermometer.

In a **constant-temperature anemometer** a fast feedback circuit keeps the wire at a fixed temperature. When the flow speeds up and carries more heat away, the circuit raises the voltage to supply more power. The voltage is the signal: it rises with speed, but less and less steeply, roughly as the fourth root of the speed.`,
      question: {
        type: "choice",
        prompt: "A hot wire's output roughly follows E² = A + B√U. As the speed rises, the change in voltage per m/s:",
        options: ["Falls: the wire becomes less sensitive at high speed", "Rises: the wire becomes more sensitive at high speed", "Stays constant", "Changes sign"],
        explanation: "dE/dU = B/(4E√U), which falls as U grows. Fast flows give small voltage changes, so the calibration must be good there.",
      },
    },
    {
      kind: "formal",
      title: "Heat balance, King's law and the signal",
      body: md`**The sensor.** A tungsten or platinum-plated wire about 5 μm in diameter and 1 mm long is welded between two prongs. Its resistance rises with temperature, $R_w = R_0[1 + \alpha(T_w - T_0)]$, and the overheat ratio $a = (R_w - R_a)/R_a$, typically about 0.8, puts it some 200–250 K above the air. Hot films (a thin metal film on a quartz substrate) are sturdier versions used in liquids and on walls.

**King's law.** In steady operation the electrical power balances the convective loss, $E^2/R_w \propto hA_w(T_w - T_a)$, with conduction to the prongs and radiation small. For a cylinder in crossflow ([[convective-heat-transfer]]) $\text{Nu} = A' + B'\,\text{Re}^n$, so at a fixed wire temperature
$$E^2 = A + B\,U^n, \qquad n \approx 0.45\text{–}0.5.$$
$A$ is the zero-flow loss. $A$, $B$ and $n$ come from calibration, never from the correlation.

**Constant current versus constant temperature.** With a constant current the wire's temperature follows the flow, so its thermal time constant $M$ (a fraction of a millisecond) limits the response to $f_c = 1/(2\pi M)$, a few hundred hertz, unless the signal is electronically compensated. A constant-temperature anemometer (CTA) puts the wire in a Wheatstone bridge with a servo amplifier that holds $R_w$, and so $T_w$, constant; the thermal inertia drops out, and a well-tuned CTA, checked with a square-wave test, responds to tens or hundreds of kilohertz.

**Calibration.** Place the probe beside a pitot-static probe ([[flow-measurement]]) in a calibration jet or tunnel, record $E$ at 10–20 speeds spanning the range to be measured, and fit King's law or a fourth-order polynomial $U = \sum c_kE^k$ by [[least-squares]]. Never extrapolate beyond the calibrated range. Because the loss scales with $T_w - T_a$, correct for drift in air temperature:
$$E_{\text{corr}} = E\sqrt{\frac{T_w - T_{\text{ref}}}{T_w - T_a}},$$
otherwise expect roughly 1.5–2% error in velocity per kelvin.

**From voltage to statistics.** Low-pass filter the signal and sample it at more than twice the highest frequency of interest, convert *each sample* to velocity, then
$$\bar U = \frac1N\sum U_i, \qquad u' = \sqrt{\frac1N\sum(U_i - \bar U)^2}, \qquad Tu = \frac{u'}{\bar U}.$$
For small fluctuations $u' \approx e'/(dE/dU)$ with $dE/dU = nBU^{n-1}/(2E)$. The record must span many integral time scales for the averages to converge, and eddies smaller than the wire's length are averaged out.

**Direction.** A single wire senses an effective cooling velocity $U_{\text{eff}}^2 = U_N^2 + k^2U_T^2$ (normal and tangential to the wire, $k \approx 0.1$–$0.2$), so it cannot tell which way the flow goes: reversed flow reads as forward flow. Crossed wires (X-probes) measure two components; in very intense turbulence and wherever the flow reverses, use another technique, such as [[piv|PIV]].`,
    },
    {
      kind: "visualize",
      title: "Calibrating a hot wire",
      simId: "hot-wire-calibration",
      params: { fit: 0, umax: 20, noise: 2, Um: 10 },
      intro: md`The points are a synthetic calibration: a probe that follows $E^2 = 1.45 + 0.80\,U^{0.45}$ exactly, plus random voltage noise, sampled at ten speeds up to the top of the calibration range. Choose how to fit them, then use the fit to measure a speed, inside or outside the calibrated range.`,
      prediction: {
        type: "choice",
        prompt: "You fit King's law with the exponent fixed at 0.5 (the textbook value) to calibration points from 1 to 20 m/s. Inside that range, the speeds it returns will be:",
        options: ["Systematically off by a few per cent, with a pattern in the residuals", "Exact, since King's law is the right form", "Wrong by a factor of about two", "Scattered randomly, with no pattern"],
        explanation: "The probe's true exponent is 0.45. A fit with the wrong exponent bends the wrong way and leaves an S-shaped pattern of residuals of a few per cent.",
      },
      explore: md`With $n$ fixed at 0.5 the residual panel shows a systematic pattern, largest at the slowest points. Switch to the fitted exponent: the pattern disappears and only noise remains. Now set the measurement speed above the calibration range: every fit extrapolates, and the polynomial, which matches the points as well as anything inside the range, usually fails worst outside it. Finally lower the calibration range to 10 m/s and measure at 20 m/s. A calibration is only as good as the range it covers.`,
    },
    {
      kind: "worked",
      title: "Worked example: from calibration to turbulence intensity",
      problem: md`A hot wire is calibrated against a pitot-static probe (illustrative numbers): $U$ = 2, 4, 7, 10, 15, 20 m/s give $E$ = 1.600, 1.719, 1.837, 1.925, 2.038, 2.126 V. In a turbulent jet the mean voltage is 2.000 V and the rms voltage fluctuation is 30 mV. Find the mean speed, $u'$ and the turbulence intensity, taking $n = 0.45$.`,
      steps: [
        { label: "Linearise the calibration", body: md`King's law is a straight line in $x = U^{0.45}$ and $y = E^2$. Tabulate: $x$ = 1.366, 1.866, 2.400, 2.818, 3.383, 3.850 and $y$ = 2.560, 2.955, 3.375, 3.706, 4.153, 4.520.` },
        { label: "Fit", body: md`Least squares gives $A = 1.481$ V² and $B = 0.789$ V²/(m/s)$^{0.45}$; every point lies within 0.2% of the fitted curve in speed.` },
        { label: "Mean speed", body: md`$\bar U = \left(\dfrac{2.000^2 - 1.481}{0.789}\right)^{1/0.45} = 13.2$ m/s.` },
        { label: "Sensitivity", body: md`$\dfrac{dE}{dU} = \dfrac{0.45\times 0.789\times 13.2^{-0.55}}{2\times 2.000} = 21.5$ mV per m/s.` },
        { label: "Fluctuations", body: md`$u' = 30/21.5 = 1.39$ m/s, so $Tu = u'/\bar U = 10.6\%$. The voltage fluctuates by only $30/2000 = 1.5\%$: reading that as the turbulence intensity would be wrong by a factor of seven.` },
        { label: "A subtlety", body: md`Because the calibration curve is nonlinear, converting the *mean voltage* is not the same as averaging the converted samples. For these fluctuations the true mean speed is about 0.4% higher than 13.2 m/s. Convert sample by sample, then average.` },
      ],
      takeaway: "The calibration turns volts into velocity, but only point by point and only inside its range: linearise each sample, then take statistics.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "hotwire-kings-law" },
    { kind: "independent", title: "On your own", templateIds: ["hotwire-two-point", "hotwire-intensity", "hotwire-linearize", "hotwire-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a constant-temperature hot wire measures velocity, how it is calibrated and turned into turbulence statistics, and when it should not be trusted.",
      keyIdeas: [
        "Heated wire is heater and thermometer; CTA holds its temperature constant, the bridge voltage is the signal",
        "Energy balance: E² ∝ heat loss; King's law E² = A + BUⁿ, n ≈ 0.45",
        "CTA bandwidth tens–hundreds of kHz; constant current limited by thermal time constant",
        "Calibrate against a pitot-static probe over the full range; never extrapolate",
        "Correct for air-temperature drift: E² ∝ T_w − T_a",
        "Convert each sample, then mean, rms, Tu = u′/Ū; u′ ≈ e′/(dE/dU)",
        "Cannot sense flow direction; fails in reversing or very intense turbulence",
      ],
      modelAnswer: md`A fine wire is heated by a current; its resistance rises with temperature, so it is both heater and thermometer. In a constant-temperature anemometer a servo amplifier adjusts the bridge voltage to keep the wire's resistance, and so its temperature, constant; the power needed equals the convective heat loss, which grows with speed, giving King's law $E^2 = A + BU^n$ with $n$ near 0.45. Because the temperature hardly changes, thermal inertia drops out and the response extends to tens of kilohertz or more, far beyond a constant-current anemometer. The probe is calibrated against a pitot-static probe at many speeds covering the measurement range, and King's law or a polynomial is fitted; readings outside that range are extrapolations. Air-temperature drift changes $T_w - T_a$ and must be corrected (about 2% per kelvin otherwise). Each sample is converted to velocity, then the mean, the rms fluctuation $u'$ and the intensity $u'/\bar U$ are computed; for small fluctuations $u' \approx e'/(dE/dU)$. A single wire senses only the magnitude of the cooling velocity, so it misreads reversed flow and very intense turbulence.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Turbulence spectra, length scales and the inputs of [[rans-modeling|turbulence models]] have been measured with hot wires since the 1930s.
- A hot wire in the wake of a cylinder picks up the shedding frequency of [[wakes-vortex-shedding|the Kármán vortex street]].
- [[wind-tunnel-testing|Wind tunnels]] quote their flow quality as a free-stream turbulence intensity measured with a hot wire.
- Where the flow reverses or a whole field is needed at once, [[piv|PIV]] takes over.
- Hot-film sensors flush with a wall measure skin friction in [[boundary-layer|boundary layers]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["hotwire-two-point", "hotwire-linearize", "hotwire-temperature"], count: 3, pass: 2 / 3 },
  ],
};
