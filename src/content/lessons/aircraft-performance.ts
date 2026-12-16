import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const g = 9.81;

/** Minimum-drag speed for weight W (N), density ρ, area S, polar C_D0 + kC_L². */
function vmd(W: number, rho: number, S: number, k: number, CD0: number) {
  return Math.sqrt((2 * W) / (rho * S)) * Math.pow(k / CD0, 0.25);
}

export const templates: ProblemTemplate[] = [
  {
    id: "perf-vmd",
    conceptId: "aircraft-performance",
    kind: "standard",
    difficulty: 2,
    context: "minimum-drag speed",
    generate(rng) {
      const jet = rng.pick([false, true]);
      const W = jet ? rng.pick([70, 80, 90]) : rng.pick([9, 10, 11]); // kN
      const S = jet ? rng.pick([28, 30, 32]) : rng.pick([15, 16]);
      const AR = jet ? 8 : rng.pick([7, 7.5, 8]);
      const e = 0.8;
      const CD0 = jet ? rng.pick([0.018, 0.02, 0.022]) : rng.pick([0.025, 0.028, 0.032]);
      const rho = jet ? 0.41 : 1.225;
      const k = 1 / (Math.PI * e * AR);
      const ans = vmd(W * 1000, rho, S, k, CD0);
      const base = Math.sqrt((2 * W * 1000) / (rho * S));
      return {
        prompt: md`${jet ? "A business jet" : "A light aircraft"} weighing ${W} kN has ${S} m² of wing with aspect ratio ${AR}, Oswald efficiency ${e} and $C_{D0} = ${CD0}$. ${jet ? "At 10 km altitude ($\\rho = 0.41$ kg/m³)" : "At sea level ($\\rho = 1.225$ kg/m³)"}, at what speed is its drag lowest in level flight?`,
        answerLabel: "V_md =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [md`Drag is least where induced drag equals parasite drag: $C_L = \sqrt{C_{D0}/k}$ with $k = 1/(\pi e AR)$.`, md`Then $V = \sqrt{2W/(\rho SC_L)}$, i.e. $V_{md} = \sqrt{\dfrac{2W}{\rho S}}\left(\dfrac{k}{C_{D0}}\right)^{1/4}$.`],
        solution: [
          md`$k = 1/(\pi\times${e}\times${AR}) = ${fmt(k, 4)}$, so $C_L^* = \sqrt{${CD0}/${fmt(k, 4)}} = ${fmt(Math.sqrt(CD0 / k), 4)}$.`,
          md`$V_{md} = \sqrt{2\times${W * 1000}/(${rho}\times${S}\times${fmt(Math.sqrt(CD0 / k), 4)})} = ${fmt(ans, 4)}$ m/s.`,
          md`Here $L/D$ is at its maximum, $\tfrac12\sqrt{\pi eAR/C_{D0}} = ${fmt(0.5 / Math.sqrt(k * CD0), 3)}$, and the drag is $W/(L/D)_{max} = ${fmt((W * 1000 * 2 * Math.sqrt(k * CD0)) / 1000, 3)}$ kN.`,
        ],
        misconceptions: [
          { value: base * Math.sqrt(k / CD0), errorType: "algebraic" as const, message: "C_L* = √(C_D0/k), and V ∝ 1/√C_L, so the speed involves (k/C_D0) to the power ¼." },
          { value: ans * Math.pow(3, -0.25), errorType: "conceptual" as const, message: "That is the minimum-power speed, 3^(−1/4) ≈ 0.76 of the minimum-drag speed." },
          { value: base, errorType: "conceptual" as const, message: "That would be the speed at C_L = 1. Find the C_L where induced and parasite drag are equal first." },
        ],
      };
    },
  },
  {
    id: "perf-power",
    conceptId: "aircraft-performance",
    kind: "standard",
    difficulty: 2,
    context: "power required at a given speed",
    generate(rng) {
      const W = rng.pick([9000, 10000, 11000]);
      const S = 16;
      const AR = 7.5;
      const e = 0.8;
      const CD0 = rng.pick([0.025, 0.028]);
      const V = rng.pick([35, 45, 55, 65]);
      const rho = 1.225;
      const k = 1 / (Math.PI * e * AR);
      const q = 0.5 * rho * V * V;
      const Dp = q * S * CD0;
      const Di = (k * W * W) / (q * S);
      const ans = ((Dp + Di) * V) / 1000;
      return {
        prompt: md`A ${W / 1000} kN light aircraft with 16 m² of wing, $C_{D0} = ${CD0}$, aspect ratio 7.5 and Oswald efficiency 0.8 flies level at ${V} m/s at sea level ($\rho = 1.225$ kg/m³). What power must its propeller deliver to the air?`,
        answerLabel: "P_R =",
        answer: { type: "numeric", value: ans, unit: "kW", relTol: 0.01 },
        hints: [md`Power required is drag times speed. Drag has two parts: $D = qSC_{D0} + \dfrac{kW^2}{qS}$ with $k = 1/(\pi eAR)$.`],
        solution: [
          md`$q = ${fmt(q, 4)}$ Pa. Parasite drag $qSC_{D0} = ${fmt(Dp, 4)}$ N; induced drag $kW^2/(qS) = ${fmt(Di, 4)}$ N.`,
          md`$P_R = (${fmt(Dp, 4)} + ${fmt(Di, 4)})\times${V} = ${fmt(ans, 4)}$ kW.`,
          Di > Dp ? "At this low speed the induced drag is the larger part." : "At this speed parasite drag is the larger part.",
        ],
        misconceptions: [
          { value: (Dp * V) / 1000, errorType: "conceptual" as const, message: "Include the induced (lift-dependent) drag kW²/(qS)." },
          { value: (Di * V) / 1000, errorType: "conceptual" as const, message: "Include the parasite drag qSC_D0." },
        ],
      };
    },
  },
  {
    id: "perf-climb",
    conceptId: "aircraft-performance",
    kind: "standard",
    difficulty: 2,
    context: "rate of climb from excess power",
    generate(rng) {
      const Ps = rng.pick([100, 120, 150]);
      const eta = rng.pick([0.75, 0.8, 0.85]);
      const PR = rng.pick([25, 30, 35]);
      const W = rng.pick([9, 10, 11]);
      const ans = (eta * Ps - PR) / W;
      return {
        prompt: md`At its best climb speed a ${W} kN aircraft needs ${PR} kW to stay level. Its engine delivers ${Ps} kW to a propeller of efficiency ${eta}. What is its rate of climb?`,
        answerLabel: "RC =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [md`Excess power lifts the weight: $W\cdot RC = P_A - P_R$.`, md`Power available is $\eta_{pr}P_{shaft}$.`],
        solution: [md`$P_A = ${eta}\times${Ps} = ${fmt(eta * Ps, 4)}$ kW; excess $= ${fmt(eta * Ps - PR, 4)}$ kW.`, md`$RC = ${fmt((eta * Ps - PR) * 1000, 4)}/${W * 1000} = ${fmt(ans, 4)}$ m/s.`],
        misconceptions: [
          { value: (Ps - PR) / W, errorType: "conceptual" as const, message: "Only η_pr·P_shaft reaches the air as thrust power." },
          { value: (eta * Ps) / W, errorType: "conceptual" as const, message: "Part of the available power is needed to stay level: use the excess, P_A − P_R." },
          { value: ((eta * Ps - PR) / W) * g, errorType: "unit" as const, message: "Divide the excess power by the weight in newtons, not by the mass." },
        ],
      };
    },
  },
  {
    id: "perf-breguet-jet",
    conceptId: "aircraft-performance",
    kind: "standard",
    difficulty: 3,
    context: "Breguet range of a jet",
    generate(rng) {
      const V = rng.pick([230, 240, 250]);
      const LD = rng.pick([15, 17, 19]);
      const tsfc = rng.pick([15, 16, 17, 18]); // g/(kN·s)
      const f = rng.pick([0.2, 0.25, 0.3, 0.35]);
      const c = tsfc * 1e-6;
      const lnr = Math.log(1 / (1 - f));
      const ans = ((V * LD) / (g * c)) * lnr / 1000;
      return {
        prompt: md`An airliner cruises at ${V} m/s with $L/D = ${LD}$ and engines of TSFC ${tsfc} g/(kN·s). Fuel makes up ${Math.round(f * 100)}% of its weight at the start of cruise. Using the Breguet equation (constant speed and $L/D$), how far can it cruise?`,
        answerLabel: "R =",
        answer: { type: "numeric", value: ans, unit: "km", relTol: 0.01 },
        hints: [md`$R = \dfrac{V}{g\,c_T}\dfrac LD\ln\dfrac{W_0}{W_1}$ with $c_T$ in kg/(N·s): ${tsfc}$ g/(kN·s) $= ${tsfc}\times10^{-6}$ kg/(N·s).`, md`$W_1 = (1 - ${f})W_0$.`],
        solution: [
          md`$V/(g c_T) = ${V}/(9.81\times${tsfc}\times10^{-6}) = ${fmt(V / (g * c), 4)}$ m.`,
          md`$\ln(W_0/W_1) = \ln(1/${fmt(1 - f, 3)}) = ${fmt(lnr, 4)}$.`,
          md`$R = ${fmt(V / (g * c), 4)}\times${LD}\times${fmt(lnr, 4)} = ${fmt(ans, 4)}$ km, before reserves, climb and descent.`,
        ],
        misconceptions: [
          { value: ((V * LD) / (g * c)) * f / 1000, errorType: "algebraic" as const, message: "Use ln(W₀/W₁), not the fuel fraction: the aircraft gets lighter, and more efficient, as it burns fuel." },
          { value: ((V * LD) / c) * lnr / 1000, errorType: "unit" as const, message: "With TSFC as a mass flow per newton, the fuel weight flow is g·c_T·T: include g." },
          { value: ((V * LD) / (g * c)) * Math.log(1 + f) / 1000, errorType: "algebraic" as const, message: "W₀/W₁ = 1/(1 − f), not 1 + f." },
        ],
      };
    },
  },
  {
    id: "perf-breguet-prop",
    conceptId: "aircraft-performance",
    kind: "standard",
    difficulty: 3,
    context: "Breguet range of a propeller aircraft",
    generate(rng) {
      const eta = rng.pick([0.8, 0.85]);
      const LD = rng.pick([10, 12, 14]);
      const bsfc = rng.pick([0.25, 0.27, 0.3]); // kg/(kW·h)
      const f = rng.pick([0.08, 0.1, 0.15]);
      const cP = bsfc / 3.6e6; // kg/J
      const lnr = Math.log(1 / (1 - f));
      const ans = ((eta * LD) / (g * cP)) * lnr / 1000;
      return {
        prompt: md`A piston-engined aircraft has a best $L/D$ of ${LD}, a propeller efficiency of ${eta} and an engine that burns ${bsfc} kg of fuel per kW·h of shaft work. Fuel is ${Math.round(f * 100)}% of its take-off weight. What is its Breguet range flying at best $L/D$?`,
        answerLabel: "R =",
        answer: { type: "numeric", value: ans, unit: "km", relTol: 0.01 },
        hints: [md`$R = \dfrac{\eta_{pr}}{g\,c_P}\dfrac LD\ln\dfrac{W_0}{W_1}$ with $c_P$ in kg/J.`, md`$1$ kW·h $= 3.6\times10^6$ J.`],
        solution: [
          md`$c_P = ${bsfc}/(3.6\times10^6) = ${fmt(cP, 4)}$ kg/J.`,
          md`$\eta_{pr}/(g c_P) = ${eta}/(9.81\times${fmt(cP, 4)}) = ${fmt(eta / (g * cP), 4)}$ m; $\ln(1/${fmt(1 - f, 3)}) = ${fmt(lnr, 4)}$.`,
          md`$R = ${fmt(eta / (g * cP), 4)}\times${LD}\times${fmt(lnr, 4)} = ${fmt(ans, 4)}$ km.`,
          "No speed appears: for a propeller aircraft, fuel flow is proportional to power, so the best range comes at the speed of best L/D.",
        ],
        misconceptions: [
          { value: ans / 3600, errorType: "unit" as const, message: "Convert kg/(kW·h) to kg/J: divide by 3.6 × 10⁶ (1000 W × 3600 s)." },
          { value: ans / eta, errorType: "conceptual" as const, message: "Only η_pr of the shaft power becomes thrust power: include the propeller efficiency." },
          { value: (ans / lnr) * f, errorType: "algebraic" as const, message: "Use ln(W₀/W₁) rather than the fuel fraction." },
        ],
      };
    },
  },
  {
    id: "perf-endurance",
    conceptId: "aircraft-performance",
    kind: "standard",
    difficulty: 3,
    context: "endurance of a jet-powered surveillance aircraft",
    generate(rng) {
      const LD = rng.pick([18, 22, 25]);
      const tsfc = rng.pick([18, 20, 22]);
      const f = rng.pick([0.3, 0.4, 0.5]);
      const c = tsfc * 1e-6;
      const sec = (LD / (g * c)) * Math.log(1 / (1 - f));
      const ans = sec / 3600;
      return {
        prompt: md`A high-altitude surveillance aircraft with a turbofan loiters at its best $L/D$ of ${LD}. The engine's TSFC is ${tsfc} g/(kN·s) and fuel is ${Math.round(f * 100)}% of the weight at the start of the loiter. How long can it stay up?`,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "h", relTol: 0.01 },
        hints: [md`Fuel weight flow is $g\,c_TT$ with $T = D = W/(L/D)$, so $dt = -\dfrac{L/D}{g c_T}\dfrac{dW}W$.`, md`$E = \dfrac{1}{g c_T}\dfrac LD\ln\dfrac{W_0}{W_1}$, the same at any speed with this $L/D$.`],
        solution: [
          md`$\dfrac{L/D}{g c_T} = ${LD}/(9.81\times${tsfc}\times10^{-6}) = ${fmt(LD / (g * c), 4)}$ s.`,
          md`$E = ${fmt(LD / (g * c), 4)}\times\ln(1/${fmt(1 - f, 3)}) = ${fmt(sec, 4)}$ s $= ${fmt(ans, 4)}$ h.`,
          "For a jet, fuel flow is proportional to thrust, so endurance is longest at minimum drag, (L/D)max, whatever the speed.",
        ],
        misconceptions: [
          { value: sec, errorType: "unit" as const, message: "That is in seconds: divide by 3600 for hours." },
          { value: ans * g, errorType: "unit" as const, message: "Include g: the fuel weight flow is g·c_T·T." },
          { value: (LD / (g * c)) * f / 3600, errorType: "algebraic" as const, message: "Use ln(W₀/W₁) rather than the fuel fraction." },
        ],
      };
    },
  },
  {
    id: "perf-glide",
    conceptId: "aircraft-performance",
    kind: "standard",
    difficulty: 3,
    context: "minimum sink rate of a sailplane",
    generate(rng) {
      const m = rng.pick([350, 450, 525]);
      const S = rng.pick([10.5, 11]);
      const AR = rng.pick([18, 20, 22]);
      const e = 0.9;
      const CD0 = rng.pick([0.009, 0.01, 0.011]);
      const rho = 1.225;
      const W = m * g;
      const k = 1 / (Math.PI * e * AR);
      const CL = Math.sqrt((3 * CD0) / k);
      const V = Math.sqrt((2 * W) / (rho * S * CL));
      const ans = (V * 4 * CD0) / CL;
      const LDmax = 0.5 / Math.sqrt(k * CD0);
      const Vmd = vmd(W, rho, S, k, CD0);
      return {
        prompt: md`A ${m} kg sailplane has ${S} m² of wing, aspect ratio ${AR}, Oswald efficiency ${e} and $C_{D0} = ${CD0}$. What is its minimum sink rate in still air at sea level ($\rho = 1.225$ kg/m³)?`,
        answerLabel: "sink =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [md`Sink rate $= V\sin\gamma = DV/W$: power required divided by weight. It is least at the minimum-power condition.`, md`There $C_L = \sqrt{3C_{D0}/k}$ and $C_D = 4C_{D0}$, with $V = \sqrt{2W/(\rho SC_L)}$.`],
        solution: [
          md`$k = ${fmt(k, 4)}$, $C_L = \sqrt{3\times${CD0}/${fmt(k, 4)}} = ${fmt(CL, 4)}$, $C_D = ${fmt(4 * CD0, 3)}$.`,
          md`$V = \sqrt{2\times${fmt(W, 4)}/(1.225\times${S}\times${fmt(CL, 4)})} = ${fmt(V, 4)}$ m/s.`,
          md`Sink $= V\,C_D/C_L = ${fmt(V, 4)}\times${fmt(4 * CD0, 3)}/${fmt(CL, 4)} = ${fmt(ans, 4)}$ m/s. Any thermal rising faster than this lets it climb.`,
          md`The best glide, $(L/D)_{max} = ${fmt(LDmax, 3)}$, comes at the faster ${fmt(Vmd, 3)} m/s.`,
        ],
        misconceptions: [
          { value: Vmd / LDmax, errorType: "conceptual" as const, message: "That is the sink at the best-glide speed. Minimum sink is at the slower minimum-power speed, where C_L = √(3C_D0/k)." },
          { value: V / LDmax, errorType: "conceptual" as const, message: "At the minimum-power speed L/D is only (√3/2)(L/D)max: use C_D/C_L at that condition." },
        ],
      };
    },
  },
  {
    id: "perf-concept",
    conceptId: "aircraft-performance",
    kind: "conceptual",
    difficulty: 2,
    context: "choosing the right speed",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A propeller aircraft wants to stay airborne as long as possible on its fuel. At what speed should it fly?",
          options: ["The minimum-power speed, about 0.76 of the minimum-drag speed", "The minimum-drag speed (best L/D)", "About 1.32 times the minimum-drag speed", "As slowly as possible, just above the stall"],
          fb: ["Right. A piston engine's fuel flow is proportional to power, so least power means least fuel per hour.", "Best L/D gives the best range for a propeller aircraft, not the best endurance.", "That is the best-range speed for a jet.", "Below the minimum-power speed, the rising induced drag makes the power required go up again."],
        },
        {
          prompt: "A jet wants to fly as far as possible on its fuel. Which condition does the Breguet equation point to?",
          options: ["The highest V·(L/D), about 1.32 times the minimum-drag speed, where √C_L/C_D is largest", "The minimum-drag speed", "The minimum-power speed", "The maximum speed"],
          fb: ["Right. A jet's fuel flow is proportional to thrust, so distance per unit fuel is proportional to V/D; flying a little faster than minimum drag pays.", "That maximises a jet's endurance, not its range.", "Minimum power is the propeller-endurance condition.", "At top speed the drag rises much faster than the speed."],
        },
        {
          prompt: "A glider pilot wants to cover the most ground in still air. At what speed should they fly?",
          options: ["The best-glide speed, at (L/D)max", "The minimum-sink speed", "The stall speed", "The fastest safe speed"],
          fb: ["Right. The glide angle satisfies tan γ = D/L, so the flattest glide comes at maximum L/D.", "Minimum sink keeps the glider up longest, not furthest.", "Near the stall the glide is steep.", "Fast flight has a steep glide in still air."],
        },
        {
          prompt: "Flying into a headwind, a glider pilot trying to reach a distant field should fly:",
          options: ["Faster than the still-air best-glide speed", "At exactly the still-air best-glide speed", "Slower, at the minimum-sink speed", "As slowly as possible to stay up longer"],
          fb: ["Right. Over the ground the best glide is the tangent to the sink polar drawn from the headwind speed, which moves the touch point to a higher airspeed.", "The headwind changes the ground speed, so the optimum moves.", "Flying slowly gives the wind more time to push you back.", "Staying up longer in a headwind means drifting backward longer."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Ask what the fuel flow (or sink rate) is proportional to: drag, power, or something else."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "perf-electric",
    conceptId: "aircraft-performance",
    kind: "transfer",
    difficulty: 3,
    context: "range of a battery-electric aircraft",
    alsoExercises: ["work-energy", "jet-propulsion"],
    generate(rng) {
      const es = rng.pick([200, 250, 300]); // Wh/kg
      const mb = rng.pick([200, 300, 400]);
      const m = rng.pick([800, 1000, 1200]);
      const LD = rng.pick([12, 15, 18]);
      const eta = rng.pick([0.75, 0.8, 0.85]);
      const E = es * mb * 3600;
      const ans = (eta * E * LD) / (m * g) / 1000;
      return {
        prompt: md`A ${m} kg electric aircraft carries ${mb} kg of batteries storing ${es} W·h/kg. Motor, controller and propeller together turn ${Math.round(eta * 100)}% of the battery energy into thrust work, and it cruises at $L/D = ${LD}$. Ignoring climb and reserves, how far can it fly?`,
        answerLabel: "R =",
        answer: { type: "numeric", value: ans, unit: "km", relTol: 0.01 },
        hints: [md`Thrust work = drag × distance, and $D = W/(L/D)$ in level flight.`, md`Unlike fuel, a battery doesn't get lighter as it discharges, so $W$ is constant: no logarithm.`],
        solution: [
          md`Battery energy $E = ${es}\times${mb}\times3600 = ${fmt(E, 4)}$ J.`,
          md`Drag $D = ${m}\times9.81/${LD} = ${fmt((m * g) / LD, 4)}$ N.`,
          md`$R = \eta E/D = ${eta}\times${fmt(E, 4)}/${fmt((m * g) / LD, 4)} = ${fmt(ans, 4)}$ km.`,
          "The same reasoning as Breguet's, but with constant weight. Batteries store about fifty times less energy per kilogram than kerosene, which is why electric aircraft are small and short-ranged.",
        ],
        misconceptions: [
          { value: ((eta * es * 3600 * LD) / g) * Math.log(m / (m - mb)) / 1000, errorType: "assumption" as const, message: "The Breguet logarithm assumes the aircraft gets lighter as fuel burns. A battery's mass stays on board." },
          { value: ans / eta, errorType: "conceptual" as const, message: "Only part of the battery energy becomes thrust work: multiply by the efficiency." },
          { value: ans / 3600, errorType: "unit" as const, message: "1 W·h = 3600 J." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "aircraft-performance",
  minutes: 55,
  objective: "Use the drag polar to find the minimum-drag and minimum-power speeds, read power-required and power-available curves for climb and top speed, and predict range, endurance and gliding performance with the Breguet equations.",
  stages: [
    {
      kind: "motivation",
      title: "One drag polar, many answers",
      body: md`How far can an airliner fly on a tank of fuel? How long can a surveillance drone circle? How fast can a light aircraft climb, and why does a glider pilot fly at one speed to stay up and another to go far? Each answer combines the aircraft's [[lift-drag-coefficients|drag polar]], whose induced part comes from [[finite-wings|finite-wing theory]], with how its engine turns fuel into thrust ([[jet-propulsion]]). This lesson builds those connections into the formulas that performance engineers use every day.`,
    },
    {
      kind: "intuition",
      title: "Two kinds of drag pulling in opposite directions",
      body: md`In level flight lift must equal weight. Fly fast and the wing needs only a small lift coefficient, so induced drag is small, but parasite drag grows with $V^2$. Fly slowly and the wing must work at a high $C_L$: induced drag, which grows as $1/V^2$, takes over. Their sum has a minimum: the speed of best $L/D$.

Power is drag times speed, so the power curve tilts toward slower speeds: its minimum sits at about three quarters of the minimum-drag speed. Which minimum matters depends on what you are rationing. Fuel flow in a piston engine follows *power*, so it stays up longest at minimum power; a jet's fuel flow follows *thrust*, so it stays up longest at minimum drag. Range asks for distance per unit fuel, which brings the speed back in.`,
      question: {
        type: "choice",
        prompt: "A glider in still air descends at its sink rate. Its sink rate is lowest at:",
        options: ["The minimum-power speed, slower than best glide", "The best-glide (minimum-drag) speed", "The highest safe speed", "The same at all speeds"],
        explanation: "Sink rate × weight = drag × speed = power required. Least power, least sink: about 0.76 of the best-glide speed for a parabolic polar.",
      },
    },
    {
      kind: "formal",
      title: "Drag, power, climb, range and endurance",
      body: md`**Level flight** with the parabolic polar $C_D = C_{D0} + kC_L^2$, $k = 1/(\pi e_0AR)$:
$$D(V) = \tfrac12\rho V^2SC_{D0} + \frac{2kW^2}{\rho V^2S}.$$

| Condition | $C_L$ | $C_D$ | Speed | $L/D$ |
|---|---|---|---|---|
| Minimum drag | $\sqrt{C_{D0}/k}$ | $2C_{D0}$ | $V_{md} = \sqrt{\dfrac{2W}{\rho S}}\left(\dfrac{k}{C_{D0}}\right)^{1/4}$ | $(L/D)_{max} = \dfrac{1}{2\sqrt{kC_{D0}}}$ |
| Minimum power | $\sqrt{3C_{D0}/k}$ | $4C_{D0}$ | $3^{-1/4}V_{md} = 0.760\,V_{md}$ | $0.866\,(L/D)_{max}$ |
| Best jet range | $\sqrt{C_{D0}/(3k)}$ | $\tfrac43C_{D0}$ | $3^{1/4}V_{md} = 1.316\,V_{md}$ | $0.866\,(L/D)_{max}$ |

**Power.** Required: $P_R = DV$. Available: a propeller delivers $P_A = \eta_{pr}P_{shaft}$, roughly constant with speed; a jet's thrust is roughly constant, so $P_A = TV$. Both fall with altitude as the air thins.

**Climb.** Excess power raises the weight: rate of climb $RC = (P_A - P_R)/W$. The ceiling is where the best $RC$ falls to zero (absolute) or 0.5 m/s (service). The top speed is where $P_A = P_R$ on the fast side.

**Breguet range.** Distance per unit fuel, integrated as the weight falls from $W_0$ to $W_1$ at constant $V$ and $L/D$ (TSFC $c_T$ in kg/(N·s), power-specific consumption $c_P$ in kg/J):
$$R_{jet} = \frac{V}{g\,c_T}\frac LD\ln\frac{W_0}{W_1},\qquad R_{prop} = \frac{\eta_{pr}}{g\,c_P}\frac LD\ln\frac{W_0}{W_1}.$$
**Endurance**: $E_{jet} = \dfrac{1}{g\,c_T}\dfrac LD\ln\dfrac{W_0}{W_1}$, longest at $(L/D)_{max}$. A propeller aircraft lasts longest at the minimum-power condition, maximum $C_L^{3/2}/C_D$.

**Gliding.** With no thrust, $\tan\gamma = D/L$: the flattest glide is at $(L/D)_{max}$ and covers $h\,(L/D)$ from height $h$. The sink rate $V\sin\gamma = P_R/W$ is least at the minimum-power speed.`,
    },
    {
      kind: "visualize",
      title: "Power required and power available",
      simId: "power-curves",
      params: { craft: 0, alt: 0, load: 100 },
      intro: md`Power required (the U-shaped curve) and power available for three typical aircraft with parabolic polars. Markers show the stall, minimum-power, minimum-drag and best-jet-range speeds; the gap between the curves is the power left for climbing. For the sailplane the chart shows the sink-rate polar instead.`,
      prediction: {
        type: "choice",
        prompt: "For the light propeller aircraft, which marked speed gives the longest endurance?",
        options: ["The minimum-power speed, about 30 m/s", "The minimum-drag speed, about 39 m/s", "The best-jet-range speed, about 52 m/s", "The top speed"],
        explanation: "A piston engine's fuel flow follows its power, so the bottom of the power-required curve is the endurance speed.",
      },
      explore: md`Climb to altitude: the power-required curve slides to higher speeds and up, while the engine's power falls, until the two curves just touch at the ceiling. Reduce the weight (fuel burned) and every key speed drops by the square root of the weight ratio. Switch to the business jet: thrust is roughly constant, so its power available is a straight line through the origin, and the best climb speed is much higher. Then the sailplane: find the tangent from the origin that gives the best glide, and the top of the polar that gives minimum sink.`,
    },
    {
      kind: "worked",
      title: "Worked example: a light aircraft's numbers",
      problem: md`A light aircraft weighs 11 kN, with $S = 16$ m², $AR = 7.5$, $e_0 = 0.8$, $C_{D0} = 0.028$ and $C_{L,max} = 1.6$. Its engine gives 120 kW to a propeller of efficiency 0.8 and burns 0.27 kg per kW·h. At sea level, find the key speeds, the best rate of climb, and the range on fuel that is 10% of the take-off weight.`,
      steps: [
        { label: "Polar", body: md`$k = 1/(\pi\times0.8\times7.5) = 0.0531$; $(L/D)_{max} = 1/(2\sqrt{0.0531\times0.028}) = 13.0$.` },
        { label: "Speeds", body: md`$V_{md} = \sqrt{2\times11\,000/(1.225\times16)}\,(0.0531/0.028)^{1/4} = 33.5\times1.173 = 39.3$ m/s, with $D_{min} = 11\,000/13.0 = 848$ N. $V_{mp} = 0.760\times39.3 = 29.9$ m/s, comfortably above the stall speed $\sqrt{2W/(\rho SC_{L,max})} = 26.5$ m/s.` },
        { label: "Climb", body: md`At $V_{mp}$, $P_R = 975\times29.9 = 29.2$ kW. With $P_A = 0.8\times120 = 96$ kW, $RC = (96 - 29.2)/11 = 6.1$ m/s. (A real propeller's efficiency falls at low speed, so the true best-climb speed is a little faster.)` },
        { label: "Range", body: md`$c_P = 0.27/(3.6\times10^6) = 7.5\times10^{-8}$ kg/J. $R = \dfrac{0.8}{9.81\times7.5\times10^{-8}}\times13.0\times\ln\dfrac{1}{0.9} = 1.087\times10^6\times13.0\times0.1054 = 1490$ km, flying at the best-$L/D$ speed.` },
      ],
      takeaway: "Find k and (L/D)max first; the minimum-drag speed then anchors every other key speed by fixed factors. Match the condition to the engine: fuel follows power for propellers, thrust for jets.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "perf-vmd" },
    { kind: "independent", title: "On your own", templateIds: ["perf-power", "perf-climb", "perf-breguet-jet", "perf-glide", "perf-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how the drag of an aircraft varies with speed, which speeds give minimum drag and minimum power, and how range, endurance, climb and gliding performance follow from them.",
      keyIdeas: ["D = parasite (∝ V²) + induced (∝ 1/V²)", "Minimum drag where they are equal: (L/D)max", "Minimum power at 0.76 V_md, C_D = 4C_D0", "RC = (P_A − P_R)/W; ceiling where it vanishes", "Breguet: R = (V/gc_T)(L/D) ln(W₀/W₁) for jets; η_pr/(gc_P) for propellers", "Glide: best distance at (L/D)max, minimum sink at minimum power"],
      modelAnswer: md`In level flight, drag is the sum of parasite drag, which grows as $V^2$, and induced drag, which falls as $1/V^2$; it is least where they are equal, at $C_L = \sqrt{C_{D0}/k}$, which gives $(L/D)_{max}$. Power required, $DV$, is least at a lower speed, $0.76\,V_{md}$, where $C_D = 4C_{D0}$. The gap between power available and required, divided by the weight, is the rate of climb, and the ceiling is where that gap closes. Integrating fuel burn as the weight falls gives the Breguet equations: for a jet, whose fuel flow follows thrust, $R = (V/gc_T)(L/D)\ln(W_0/W_1)$, best at about $1.32\,V_{md}$, and endurance is best at minimum drag; for a propeller aircraft, whose fuel flow follows power, range is best at $(L/D)_{max}$ and endurance at minimum power. A glider's flattest glide is at $(L/D)_{max}$ and its slowest sink at the minimum-power speed.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Airliners cruise-climb or step-climb as fuel burns, keeping close to the best-range $C_L$ as the weight falls, and plan reserves with exactly these equations.
- Sailplane pilots use the sink polar to choose speeds between thermals (MacCready theory): the stronger the next climb, the faster they fly between them.
- Design studies trade span, wing area and engine size against the Breguet range: a lower TSFC, a higher $L/D$ or a lighter structure each buys distance.
- The trim speed and $L/D$ also set the slow height-for-speed oscillation of [[dynamic-stability|the phugoid]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["perf-breguet-prop", "perf-endurance", "perf-glide", "perf-electric"], count: 3, pass: 2 / 3 },
  ],
};
