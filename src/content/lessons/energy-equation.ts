import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const G = 9.81;

export const templates: ProblemTemplate[] = [
  {
    id: "ee-headloss",
    conceptId: "energy-equation",
    kind: "standard",
    difficulty: 2,
    context: "Darcy–Weisbach head loss",
    generate(rng) {
      const f = rng.pick([0.018, 0.02, 0.025]);
      const L = rng.pick([50, 100, 200]);
      const D = rng.pick([0.05, 0.1, 0.2]);
      const V = rng.pick([1.5, 2, 3]);
      const ans = (f * L * V * V) / (D * 2 * G);
      return {
        prompt: md`Water flows at ${V} m/s through ${L} m of pipe with diameter ${+(D * 1000).toFixed(6)} mm and Darcy friction factor $f = ${f}$. What is the friction head loss?`,
        answerLabel: "h_f =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.005 },
        hints: [md`$h_f = f\dfrac{L}{D}\dfrac{V^2}{2g}$.`],
        solution: [md`$h_f = ${f}\times\dfrac{${L}}{${D}}\times\dfrac{${V}^2}{2(9.81)} = ${fmt(ans, 4)}$ m of water.`],
        misconceptions: [
          { value: (f * L * V * V) / D, errorType: "algebraic" as const, message: "Divide by 2g to get head (metres)." },
          { value: (f * L * V) / (D * 2 * G), errorType: "algebraic" as const, message: "Velocity is squared." },
        ],
      };
    },
  },
  {
    id: "ee-pump",
    conceptId: "energy-equation",
    kind: "standard",
    difficulty: 2,
    context: "pump power",
    generate(rng) {
      const Q = rng.pick([0.01, 0.02, 0.05]);
      const dz = rng.pick([10, 20, 30]);
      const hL = rng.pick([2, 4, 6]);
      const eta = rng.pick([0.7, 0.8]);
      const hp = dz + hL;
      const ans = (1000 * G * Q * hp) / eta;
      return {
        prompt: md`A pump lifts ${+(Q * 1000).toFixed(6)} L/s of water from one open reservoir to another ${dz} m higher. Pipe losses total ${hL} m of head. If the pump is ${+(eta * 100).toFixed(6)}% efficient, what electrical (shaft) power does it need?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.005 },
        hints: [md`Energy equation between the free surfaces: $h_p = \Delta z + h_L$ (velocities and gauge pressures are zero there).`, md`Fluid power $= \rho gQh_p$; shaft power = fluid power / η.`],
        solution: [md`$h_p = ${dz} + ${hL} = ${hp}$ m; $\rho gQh_p = ${fmt(1000 * G * Q * hp, 4)}$ W; $P = ${fmt(ans, 4)}$ W.`],
        misconceptions: [
          { value: 1000 * G * Q * hp, errorType: "conceptual" as const, message: "That's the power given to the water. Divide by the efficiency." },
          { value: (1000 * G * Q * dz) / eta, errorType: "conceptual" as const, message: "The pump must also overcome the pipe losses." },
        ],
      };
    },
  },
  {
    id: "ee-drain",
    conceptId: "energy-equation",
    kind: "standard",
    difficulty: 3,
    context: "flow from a tank with losses",
    generate(rng) {
      const H = rng.pick([5, 8, 12]);
      const K = rng.pick([2, 4, 6]);
      const ans = Math.sqrt((2 * G * H) / (1 + K));
      return {
        prompt: md`Water drains from a large open tank through a pipe to a free jet ${H} m below the water surface. The total loss coefficient (entrance, friction and fittings combined) is $K = ${K}$, so losses are $KV^2/2g$. What is the exit velocity?`,
        answerLabel: "V =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: [md`$H = \dfrac{V^2}{2g}(1 + K)$: the head available becomes exit kinetic energy plus losses.`],
        solution: [md`$V = \sqrt{\dfrac{2gH}{1 + K}} = \sqrt{\dfrac{2(9.81)(${H})}{${1 + K}}} = ${fmt(ans, 4)}$ m/s, compared with $${fmt(Math.sqrt(2 * G * H), 4)}$ m/s without losses (Torricelli).`],
        misconceptions: [
          { value: Math.sqrt(2 * G * H), errorType: "conceptual" as const, message: "That ignores losses (Torricelli). Include the K term." },
          { value: Math.sqrt((2 * G * H) / K), errorType: "conceptual" as const, message: "The exit jet still carries kinetic energy: divide by 1 + K." },
        ],
      };
    },
  },
  {
    id: "ee-concept",
    conceptId: "energy-equation",
    kind: "conceptual",
    difficulty: 2,
    context: "grade lines and losses",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Along a straight pipe of constant diameter with friction, the energy grade line:",
          options: ["Slopes down steadily, parallel to the hydraulic grade line", "Is horizontal", "Slopes up", "Jumps at every metre"],
          fb: ["Right: friction removes head at a steady rate; the gap V²/2g between EGL and HGL is constant because V is.", "Horizontal only without friction.", "Energy can't increase without a pump.", "Losses are spread continuously along the pipe."],
        },
        {
          prompt: "Where the hydraulic grade line drops below the pipe itself:",
          options: ["The pressure inside the pipe is below atmospheric", "The flow reverses", "The pipe is empty", "The velocity is zero"],
          fb: ["Right: HGL = p/ρg + z, so HGL < z means p < 0 gauge. Air can be sucked in or the water can cavitate.", "Flow direction depends on the EGL slope.", "The pipe is still full, under suction.", "Velocity is set by the EGL–HGL gap."],
        },
        {
          prompt: "How does the steady-flow energy equation differ from Bernoulli's equation?",
          options: ["It adds pump/turbine work and head losses (and can include heat)", "It applies only to gases", "It ignores elevation", "It has no kinetic energy term"],
          fb: ["Right: Bernoulli is the special case with no losses, no shaft work and no heat transfer.", "It applies to liquids and gases.", "Elevation head z is included.", "The V²/2g term is central."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["EGL = p/ρg + V²/2g + z; HGL = p/ρg + z."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ee-turbine",
    conceptId: "energy-equation",
    kind: "transfer",
    difficulty: 3,
    context: "hydroelectric turbine output",
    alsoExercises: ["first-law-thermo"],
    generate(rng) {
      const H = rng.pick([50, 100, 200]);
      const Q = rng.pick([5, 10, 20]);
      const lossFrac = rng.pick([0.05, 0.1]);
      const eta = rng.pick([0.9, 0.92]);
      const ans = 1000 * G * Q * H * (1 - lossFrac) * eta;
      return {
        prompt: md`A hydroelectric scheme has ${H} m between reservoir and tailwater, and passes ${Q} m³/s. Penstock losses take ${+(lossFrac * 100).toFixed(6)}% of the head and the turbine–generator is ${+(eta * 100).toFixed(6)}% efficient. What electrical power does it produce?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, unit: "W", relTol: 0.005 },
        hints: [md`Turbine head $h_t = H - h_L$.`, md`$P = \eta\rho gQh_t$.`],
        solution: [md`$h_t = ${fmt(H * (1 - lossFrac), 4)}$ m; $P = ${eta}\times1000\times9.81\times${Q}\times${fmt(H * (1 - lossFrac), 4)} = ${fmt(ans, 4)}$ W $\approx ${fmt(ans / 1e6, 3)}$ MW.`],
        misconceptions: [{ value: 1000 * G * Q * H, errorType: "conceptual", message: "Subtract the penstock loss and apply the efficiency." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "energy-equation",
  minutes: 35,
  objective: "Apply the steady-flow energy equation with head losses, pumps and turbines, and read energy and hydraulic grade lines.",
  stages: [
    {
      kind: "motivation",
      title: "Bernoulli for real pipes",
      body: md`[[bernoulli|Bernoulli's equation]] assumes no friction. Real pipelines lose energy to friction and fittings, and they contain pumps and turbines. The energy equation, which is [[first-law-thermo|the first law]] for a flowing fluid, keeps the books honest. It's how engineers size the pump for a building, the pipes for a city's water supply, and the turbines in a dam.`,
    },
    {
      kind: "intuition",
      title: "Energy as height",
      body: md`It's convenient to express energy per unit weight of fluid as a height, called **head**:

- pressure head $p/\rho g$,
- velocity head $V^2/2g$,
- elevation head $z$.

Their sum, the **total head**, would stay constant in frictionless flow (Bernoulli). In a real pipe it falls steadily as friction turns mechanical energy into heat, the **head loss** $h_L$. A pump adds head $h_p$; a turbine extracts head $h_t$.

Plotting total head along a pipe gives the **energy grade line** (EGL). Drop the velocity head and you get the **hydraulic grade line** (HGL), which is the height water would rise to in a piezometer tube.`,
      question: {
        type: "choice",
        prompt: "Water leaves a reservoir 20 m above a pipe outlet. With no losses it would exit at √(2g·20) ≈ 19.8 m/s. With losses it exits:",
        options: ["More slowly, since part of the 20 m of head is lost to friction", "Faster", "At the same speed", "Not at all"],
        explanation: "H = V²/2g + h_L: whatever head is lost isn't available as kinetic energy.",
      },
    },
    {
      kind: "formal",
      title: "The steady-flow energy equation",
      body: md`Between sections 1 and 2 of a pipe system (incompressible, steady):
$$\frac{p_1}{\rho g} + \alpha_1\frac{V_1^2}{2g} + z_1 + h_p = \frac{p_2}{\rho g} + \alpha_2\frac{V_2^2}{2g} + z_2 + h_t + h_L.$$
($\alpha\approx1$ for turbulent flow, 2 for laminar, to account for a non-uniform velocity profile.)

**Major (friction) losses**, Darcy–Weisbach: $h_f = f\dfrac{L}{D}\dfrac{V^2}{2g}$, with $f = 64/Re$ (laminar) or from the Moody chart / Colebrook equation (turbulent).

**Minor losses:** $h_m = K\dfrac{V^2}{2g}$ (entrance $K\approx0.5$, 90° elbow $\approx0.3$–$0.9$, open globe valve $\approx10$).

**Power:** pump $P = \rho gQh_p/\eta_p$; turbine $P = \eta_t\rho gQh_t$.

The general form, with heat $\dot Q$ and shaft work $\dot W_s$, is
$$\dot Q - \dot W_s = \dot m\left[(h_2 - h_1) + \tfrac12(V_2^2 - V_1^2) + g(z_2 - z_1)\right],$$
with enthalpy $h = u + p/\rho$.`,
    },
    {
      kind: "visualize",
      title: "Grade lines along a pipeline",
      simId: "pipe-energy",
      params: { H: 10, L: 50, D: 50, rough: 1, pump: 0 },
      intro: md`A reservoir drives water through a horizontal pipe to a free jet. The orange EGL and blue HGL show where the 10 m of head goes.`,
      prediction: {
        type: "choice",
        prompt: "Double the pipe diameter to 100 mm. What happens to the flow rate?",
        options: ["It rises by far more than a factor of two", "It doubles", "It stays the same", "It halves"],
        explanation: "Friction loss ∝ (L/D)V², so with fixed head V rises roughly as √D, and area grows as D²: Q grows roughly as D^2.5, nearly 6×.",
      },
      explore: md`Add a pump and watch the EGL jump at mid-length. Then make the pipe long and narrow: where does the HGL fall below the pipe (negative gauge pressure)? Try old cast iron to see roughness matter.`,
    },
    {
      kind: "worked",
      title: "Worked example: sizing a pump",
      problem: md`A building needs 8 L/s of water lifted 25 m. The 60 m pipe has $D = 0.05$ m, $f = 0.02$, and fittings with $\sum K = 5$. Find the pump head and power (η = 75%).`,
      steps: [
        { label: "Velocity", body: md`$A = 1.963\times10^{-3}$ m², $V = 4.07$ m/s, $V^2/2g = 0.845$ m.` },
        { label: "Losses", body: md`$h_L = (fL/D + \sum K + 1)\,V^2/2g = (24 + 5 + 1)(0.845) = 25.4$ m, counting the exit velocity head as a loss.` },
        { label: "Pump head", body: md`$h_p = 25 + 25.4 = 50.4$ m.` },
        { label: "Power", body: md`$P = 1000(9.81)(0.008)(50.4)/0.75 = 5.27$ kW.` },
        { label: "Insight", body: md`Losses are as big as the lift! A 65 mm pipe would cut $V^2/2g$ by a factor of $(50/65)^4\approx0.35$ and save over half the pumping energy.` },
      ],
      takeaway: "Head losses scale with V², so modest increases in diameter can save a lot of energy.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ee-headloss" },
    { kind: "independent", title: "On your own", templateIds: ["ee-pump", "ee-drain", "ee-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Write the steady-flow energy equation in head form, describe the loss terms, and explain the EGL and HGL.",
      keyIdeas: ["p/ρg + V²/2g + z + h_p = … + h_t + h_L", "Major loss f(L/D)V²/2g; minor KV²/2g", "Pump power ρgQh_p/η", "EGL = total head, HGL = EGL − V²/2g", "HGL below the pipe ⇒ suction"],
      modelAnswer: md`Between two sections, pressure head plus velocity head plus elevation, plus pump head, equals the same sum downstream plus turbine head plus losses. Friction losses follow Darcy–Weisbach, $f(L/D)V^2/2g$, and fittings add $KV^2/2g$. Pump power is $\rho gQh_p/\eta$. The energy grade line plots the total head along the pipe, falling with losses and jumping at pumps; the hydraulic grade line sits $V^2/2g$ below it and shows piezometric height. Where the HGL drops below the pipe, the pressure is below atmospheric.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The friction factor for laminar flow, $64/Re$, comes from [[poiseuille-flow|Poiseuille's solution]].
- [[turbulence-intro|Turbulence]] is why turbulent friction factors are so much larger.
- In [[compressible-flow|compressible flow]] the energy equation is written with enthalpy.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ee-headloss", "ee-pump", "ee-turbine"], count: 3, pass: 2 / 3 },
  ],
};
