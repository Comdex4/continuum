import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const G0 = 9.80665;
/** Lower heating value of jet fuel, J/kg. */
const QR = 43e6;

export const templates: ProblemTemplate[] = [
  {
    id: "jp-thrust",
    conceptId: "jet-propulsion",
    kind: "standard",
    difficulty: 1,
    context: "net thrust of a turbojet in flight",
    generate(rng) {
      const mdot = rng.pick([50, 80, 120]);
      const ve = rng.pick([550, 600, 700]);
      const v0 = rng.pick([150, 200, 250]);
      const ans = (mdot * (ve - v0)) / 1000;
      return {
        prompt: md`A turbojet flying at ${v0} m/s swallows ${mdot} kg/s of air and expels it at ${ve} m/s relative to the engine, with the nozzle fully expanded. Neglecting the fuel's mass, what net thrust does it produce?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [md`The engine adds momentum to the air: $F = \dot m(V_e - V_0)$.`, md`The air arrives at the flight speed $V_0$, so its incoming momentum flux $\dot mV_0$ (the ram drag) is subtracted.`],
        solution: [
          md`Gross thrust $\dot mV_e = ${mdot}\times${ve} = ${fmt(mdot * ve, 4)}$ N; ram drag $\dot mV_0 = ${fmt(mdot * v0, 4)}$ N.`,
          md`$F = ${mdot}\times(${ve} - ${v0}) = ${fmt(ans * 1000, 4)}$ N $= ${fmt(ans, 4)}$ kN.`,
        ],
        misconceptions: [
          { value: (mdot * ve) / 1000, errorType: "conceptual" as const, message: "That is the gross thrust. The air enters at the flight speed, so subtract the ram drag ṁV₀." },
          { value: (mdot * (ve + v0)) / 1000, errorType: "sign" as const, message: "The air enters moving at V₀ relative to the engine, in the same direction as it leaves: the momentum change is ṁ(V_e − V₀)." },
        ],
      };
    },
  },
  {
    id: "jp-propulsive",
    conceptId: "jet-propulsion",
    kind: "standard",
    difficulty: 2,
    context: "propulsive efficiency",
    generate(rng) {
      const v0 = rng.pick([200, 230, 250]);
      const ve = rng.pick([300, 350, 450, 600, 800]);
      const ans = 2 / (1 + ve / v0);
      return {
        prompt: md`An engine flying at ${v0} m/s produces a jet that leaves at ${ve} m/s relative to the engine. What is its propulsive efficiency? Give it as a fraction.`,
        answerLabel: "η_p =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Useful power is $FV_0$; the power given to the air is the rise in its kinetic energy, $\tfrac12\dot m(V_e^2 - V_0^2)$.`, md`Their ratio simplifies to $\eta_p = \dfrac{2}{1 + V_e/V_0}$.`],
        solution: [
          md`$V_e/V_0 = ${ve}/${v0} = ${fmt(ve / v0, 4)}$.`,
          md`$\eta_p = 2/(1 + ${fmt(ve / v0, 4)}) = ${fmt(ans, 4)}$.`,
          md`The rest of the power leaves as kinetic energy in the wake: the jet still moves at ${ve - v0} m/s relative to the still air.`,
        ],
        misconceptions: [
          { value: v0 / ve, errorType: "conceptual" as const, message: "η_p = FV₀ / [½ṁ(V_e² − V₀²)] = 2/(1 + V_e/V₀), not the simple speed ratio." },
          { value: 2 / (1 + v0 / ve), errorType: "algebraic" as const, message: "The ratio is inverted: an efficiency can't exceed 1. Use V_e/V₀ in the denominator." },
        ],
      };
    },
  },
  {
    id: "jp-turbofan",
    conceptId: "jet-propulsion",
    kind: "standard",
    difficulty: 3,
    context: "thrust of a separate-flow turbofan",
    generate(rng) {
      const mc = rng.pick([20, 30, 40]);
      const B = rng.pick([5, 8, 10, 12]);
      const v0 = rng.pick([230, 240, 250]);
      const vc = rng.pick([400, 450, 500]);
      const vb = rng.pick([290, 300, 320]);
      const Fc = mc * (vc - v0);
      const Fb = B * mc * (vb - v0);
      const ans = (Fc + Fb) / 1000;
      return {
        prompt: md`A turbofan cruises at ${v0} m/s. Its core takes in ${mc} kg/s of air and exhausts it at ${vc} m/s; the bypass ratio is ${B}, and the bypass air leaves its own nozzle at ${vb} m/s. Both nozzles are fully expanded; neglect the fuel's mass. What is the net thrust?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [md`Bypass ratio $B = \dot m_{bypass}/\dot m_{core}$, so $\dot m_{bypass} = ${B}\times${mc}$ kg/s.`, md`Add the two streams: $F = \dot m_c(V_c - V_0) + \dot m_b(V_b - V_0)$.`],
        solution: [
          md`Core: $${mc}\times(${vc} - ${v0}) = ${fmt(Fc, 4)}$ N.`,
          md`Bypass: $${B * mc}\times(${vb} - ${v0}) = ${fmt(Fb, 4)}$ N.`,
          md`$F = ${fmt(ans, 4)}$ kN, of which the bypass stream gives ${fmt((100 * Fb) / (Fc + Fb), 3)}%.`,
        ],
        misconceptions: [
          { value: Fc / 1000, errorType: "conceptual" as const, message: "The bypass air is accelerated by the fan and gives most of the thrust: include it." },
          { value: (mc * vc + B * mc * vb) / 1000, errorType: "conceptual" as const, message: "Both streams enter at the flight speed: subtract the ram drag ṁV₀ from each." },
          { value: ((1 + B) * mc * (vc - v0)) / 1000, errorType: "assumption" as const, message: "The bypass air leaves at its own, lower speed, not at the core's." },
        ],
      };
    },
  },
  {
    id: "jp-tsfc",
    conceptId: "jet-propulsion",
    kind: "standard",
    difficulty: 2,
    context: "thrust-specific fuel consumption",
    generate(rng) {
      const tsfc0 = rng.pick([14.5, 15.5, 17, 25, 30]);
      const FkN = rng.pick([18, 22, 25, 60]);
      const mf = Math.round(FkN * tsfc0) / 1000; // kg/s, rounded to grams per second
      const askIsp = rng.pick([false, true]);
      const tsfc = (mf * 1000) / FkN; // g/(kN·s)
      const isp = (FkN * 1000) / (mf * G0);
      return {
        prompt: askIsp
          ? md`In cruise an engine produces ${FkN} kN of thrust while burning ${fmt(mf, 3)} kg/s of fuel. Rockets are compared by specific impulse $F/(\dot m g_0)$. What is this engine's specific impulse, counting only the fuel it carries?`
          : md`In cruise an engine produces ${FkN} kN of thrust while burning ${fmt(mf, 3)} kg/s of fuel. What is its thrust-specific fuel consumption, in g/(kN·s)?`,
        answerLabel: askIsp ? "I_sp =" : "TSFC =",
        answer: askIsp ? { type: "numeric", value: isp, unit: "s", relTol: 0.01 } : { type: "numeric", value: tsfc, unit: "g/(kN*s)", relTol: 0.01 },
        hints: askIsp ? [md`$I_{sp} = F/(\dot m_f g_0)$ with $F$ in newtons.`] : [md`TSFC is fuel mass flow per unit thrust: $\dot m_f/F$.`, md`Convert to grams per second per kilonewton.`],
        solution: askIsp
          ? [md`$I_{sp} = ${FkN * 1000}/(${fmt(mf, 3)}\times9.807) = ${fmt(isp, 4)}$ s.`, md`Far beyond any rocket's 450 s: the air the engine pushes is free, and only the fuel is carried.`]
          : [md`$\dot m_f/F = ${fmt(mf * 1000, 4)}\ \text{g/s} \div ${FkN}\ \text{kN} = ${fmt(tsfc, 4)}$ g/(kN·s).`, md`That is ${fmt(tsfc / 28.325, 3)} lb/(lbf·h) in the units engine makers often quote (1 lb/(lbf·h) = 28.3 g/(kN·s)).`],
        misconceptions: askIsp
          ? [{ value: isp * G0, errorType: "conceptual" as const, message: "That is an equivalent exhaust velocity F/ṁ_f in m/s. Divide by g₀ for seconds." }]
          : [{ value: FkN / (mf * 1000), errorType: "algebraic" as const, message: "TSFC is fuel per unit thrust, ṁ_f/F, not thrust per unit fuel." }],
      };
    },
  },
  {
    id: "jp-overall",
    conceptId: "jet-propulsion",
    kind: "standard",
    difficulty: 3,
    context: "overall and thermal efficiency from fuel consumption",
    generate(rng) {
      const v0 = rng.pick([230, 240, 250]);
      const tsfc = rng.pick([15, 16, 17, 28]); // g/(kN·s)
      const etaO = v0 / (tsfc * 1e-6 * QR);
      const askTh = rng.pick([false, true]);
      const etaP = rng.pick([0.62, 0.75, 0.8, 0.85]);
      const ans = askTh ? etaO / etaP : etaO;
      return {
        prompt: askTh
          ? md`An engine cruising at ${v0} m/s has a TSFC of ${tsfc} g/(kN·s) and a propulsive efficiency of ${etaP}. Taking the fuel's heating value as 43 MJ/kg, what is its thermal efficiency? Give it as a fraction.`
          : md`An engine cruising at ${v0} m/s has a TSFC of ${tsfc} g/(kN·s). Taking the fuel's heating value as 43 MJ/kg, what is its overall efficiency (thrust power over fuel power)? Give it as a fraction.`,
        answerLabel: askTh ? "η_th =" : "η_o =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$\eta_o = \dfrac{FV_0}{\dot m_fQ_R} = \dfrac{V_0}{\text{TSFC}\cdot Q_R}$ with TSFC in kg/(N·s): $1$ g/(kN·s) $= 10^{-6}$ kg/(N·s).`, ...(askTh ? [md`Then $\eta_o = \eta_{th}\eta_p$.`] : [])],
        solution: [
          md`TSFC $= ${tsfc}\times10^{-6}$ kg/(N·s), so $\eta_o = ${v0}/(${tsfc}\times10^{-6}\times43\times10^{6}) = ${fmt(etaO, 4)}$.`,
          ...(askTh ? [md`$\eta_{th} = \eta_o/\eta_p = ${fmt(etaO, 4)}/${etaP} = ${fmt(ans, 4)}$.`] : [md`About ${fmt(100 * etaO, 3)}% of the fuel's energy ends up as useful thrust work.`]),
        ],
        misconceptions: askTh
          ? [
              { value: etaO, errorType: "conceptual" as const, message: "That is the overall efficiency. Divide by the propulsive efficiency to get the thermal efficiency: η_o = η_th·η_p." },
              { value: etaO * etaP, errorType: "algebraic" as const, message: "η_o = η_th·η_p, so η_th = η_o/η_p, not the product." },
            ]
          : [{ value: (v0 / (tsfc * 1e-6 * QR)) * G0, errorType: "unit" as const, message: "TSFC here is a mass flow per newton; there is no g in η_o = V₀/(TSFC·Q_R)." }],
      };
    },
  },
  {
    id: "jp-fan",
    conceptId: "jet-propulsion",
    kind: "standard",
    difficulty: 4,
    context: "adding a fan to a turbojet core",
    generate(rng) {
      const v0 = rng.pick([200, 230, 250]);
      const vj = rng.pick([700, 800, 900]);
      const B = rng.pick([3, 5, 8, 10]);
      const ve = Math.sqrt(v0 * v0 + (vj * vj - v0 * v0) / (1 + B));
      const ans = ((1 + B) * (ve - v0)) / (vj - v0);
      return {
        prompt: md`A turbojet cruising at ${v0} m/s has a jet speed of ${vj} m/s. Engineers keep the same core and fuel flow but use its turbine to drive a fan, giving a bypass ratio of ${B}, with core and bypass air leaving at the same speed. Assuming the jet's kinetic-energy output is unchanged (no extra losses), by what factor does the thrust change?`,
        answerLabel: "F_fan/F_jet =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Per kilogram of core air, the kinetic-energy output $\tfrac12(V_j^2 - V_0^2)$ is now shared by $1 + B$ kilograms of air.`,
          md`So $\tfrac12(1 + B)(V_e^2 - V_0^2) = \tfrac12(V_j^2 - V_0^2)$; then compare $(1 + B)(V_e - V_0)$ with $V_j - V_0$.`,
        ],
        solution: [
          md`$V_e = \sqrt{${v0}^2 + (${vj}^2 - ${v0}^2)/${1 + B}} = ${fmt(ve, 4)}$ m/s.`,
          md`Thrust per kg/s of core air: turbojet $${vj - v0}$ N; turbofan $${1 + B}\times(${fmt(ve, 4)} - ${v0}) = ${fmt((1 + B) * (ve - v0), 4)}$ N.`,
          md`Ratio $= ${fmt(ans, 4)}$: the same fuel gives ${fmt(ans, 3)} times the thrust, so the TSFC falls by the same factor. The propulsive efficiency rises from ${fmt(2 / (1 + vj / v0), 3)} to ${fmt(2 / (1 + ve / v0), 3)}.`,
        ],
        misconceptions: [
          { value: 1 + B, errorType: "conceptual" as const, message: "More air doesn't leave at the old jet speed: with the same energy shared by (1 + B) times the air, the jet must slow down." },
          { value: Math.sqrt(1 + B), errorType: "assumption" as const, message: "√(1 + B) is the static (V₀ = 0) result. In flight, the ram drag of the extra air must be paid: use (1 + B)(V_e − V₀)." },
        ],
      };
    },
  },
  {
    id: "jp-concept",
    conceptId: "jet-propulsion",
    kind: "conceptual",
    difficulty: 2,
    context: "jet engine principles",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Two engines give the same thrust at the same flight speed. Which has the higher propulsive efficiency?",
          options: ["The one that accelerates a larger mass of air by a smaller amount", "The one with the faster jet", "The one with the smaller intake", "They are equal, since the thrust is equal"],
          fb: ["Right. Thrust is ṁΔV but the energy wasted in the wake is ½ṁΔV²; for fixed thrust the waste is proportional to ΔV.", "A faster jet leaves more kinetic energy behind.", "A smaller intake means less air, which needs a faster jet for the same thrust.", "Equal thrust doesn't mean equal kinetic energy left in the air."],
        },
        {
          prompt: "Why can't designers keep raising the bypass ratio indefinitely?",
          options: ["The fan and nacelle grow larger, heavier and draggier, and must still fit under the wing, eating the efficiency gain", "Propulsive efficiency falls at high bypass ratios", "The thrust becomes negative", "The core can no longer burn its fuel"],
          fb: ["Right. Ideal propulsive efficiency keeps rising with bypass ratio; installation weight, drag and fan losses set the practical optimum.", "It rises towards 1 as the jet speed approaches the flight speed.", "Thrust stays positive while the jet is faster than the flight speed.", "The core is unchanged; it just drives a bigger fan."],
        },
        {
          prompt: "What is the ram drag of a jet engine?",
          options: ["The momentum flux ṁV₀ of the air it takes in, subtracted from the gross thrust", "Skin friction on the nacelle", "Drag from the shock waves on the intake", "The drag of the pylon that holds the engine"],
          fb: ["Right. Air enters at the flight speed, so only the momentum the engine adds, ṁ(V_e − V₀), is net thrust.", "Nacelle friction is part of the airframe's drag bookkeeping, not the engine's thrust equation.", "Most subsonic intakes have no shocks.", "Pylon drag is also airframe drag."],
        },
        {
          prompt: "An engine's overall efficiency stays the same, but it flies faster. Its TSFC:",
          options: ["Rises, because TSFC = V₀/(η_o Q_R): the same fuel power buys less thrust at higher speed", "Falls", "Stays the same", "Drops to zero"],
          fb: ["Right. Thrust power is F·V₀, so at a given efficiency, thrust per unit fuel falls as V₀ rises. That's why TSFC is always quoted with a flight condition.", "Fuel per unit thrust goes up, not down, at fixed efficiency.", "TSFC depends on V₀ even at fixed efficiency.", "Fuel is still burned to make thrust."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Thrust is the momentum added to the air; the power it costs is the kinetic energy added."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "jp-hover",
    conceptId: "jet-propulsion",
    kind: "transfer",
    difficulty: 3,
    context: "hover power of a rotor from momentum theory",
    alsoExercises: ["momentum-control-volume"],
    generate(rng) {
      const drone = rng.pick([true, false]);
      const rho = 1.225;
      const g = 9.81;
      const mass = drone ? rng.pick([1.2, 2.5, 5]) : rng.pick([1200, 1600, 2000]);
      const D = drone ? rng.pick([0.25, 0.3, 0.38]) : rng.pick([10, 11, 12]);
      const n = drone ? 4 : 1;
      const T = (mass * g) / n;
      const A = (Math.PI * D * D) / 4;
      const each = Math.pow(T, 1.5) / Math.sqrt(2 * rho * A);
      const P = n * each;
      const kW = !drone;
      const ans = kW ? P / 1000 : P;
      const unit = kW ? "kW" : "W";
      const scale = kW ? 1000 : 1;
      return {
        prompt: drone
          ? md`A ${mass} kg quadcopter hovers at sea level ($\rho = 1.225$ kg/m³) on four rotors of ${D} m diameter. Treating each rotor as an actuator disk (momentum theory: uniform flow through the disk, no swirl or losses), what is the ideal total power needed to hover?`
          : md`A ${mass} kg helicopter hovers at sea level ($\rho = 1.225$ kg/m³) on a single main rotor ${D} m in diameter. Treating the rotor as an actuator disk (momentum theory: uniform flow through the disk, no swirl or losses), what is the ideal power needed to hover?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, unit, relTol: 0.01 },
        hints: [
          md`Momentum theory: the air speeds up from rest to $v_i$ at the disk and to $2v_i$ far below it. Thrust $T = \dot m\cdot2v_i = 2\rho Av_i^2$.`,
          md`Power $P = Tv_i = T^{3/2}/\sqrt{2\rho A}$ per rotor${drone ? ", with each rotor carrying a quarter of the weight" : ""}.`,
        ],
        solution: [
          md`Thrust per rotor $T = ${fmt(T, 4)}$ N; disk area $A = \pi(${D}/2)^2 = ${fmt(A, 4)}$ m².`,
          md`$v_i = \sqrt{T/(2\rho A)} = ${fmt(Math.sqrt(T / (2 * rho * A)), 4)}$ m/s, so $P = Tv_i = ${fmt(each, 4)}$ W per rotor.`,
          md`${drone ? `Total for four rotors: $${fmt(P, 4)}$ W.` : `$P = ${fmt(P / 1000, 4)}$ kW.`} Real rotors need roughly 1.4 to 2 times this ideal power (a figure of merit of 0.5 to 0.75), because of tip losses, swirl and blade drag.`,
          "Hovering is the extreme of low propulsive efficiency: no flight speed, so all the power goes into the downwash. Bigger rotors move more air more slowly, the same lesson as the turbofan's bypass ratio.",
        ],
        misconceptions: [
          { value: (P / 2) / scale, errorType: "magnitude" as const, message: "The disk area uses the radius: A = πD²/4, not πD²." },
          { value: (P * Math.SQRT2) / scale, errorType: "algebraic" as const, message: "The far wake moves at 2v_i, so T = 2ρAv_i² and P = T^(3/2)/√(2ρA): keep the 2." },
          ...(drone ? [{ value: (Math.pow(mass * g, 1.5) / Math.sqrt(2 * rho * A)) / scale, errorType: "conceptual" as const, message: "Each rotor carries only a quarter of the weight. Find the power per rotor and multiply by four." }] : []),
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "jet-propulsion",
  minutes: 50,
  objective: "Apply the momentum thrust equation to turbojets and turbofans, compute propulsive, thermal and overall efficiency and TSFC, and explain why high bypass ratios save fuel.",
  stages: [
    {
      kind: "motivation",
      title: "Why airliner engines got so fat",
      body: md`The turbojets of the first jet airliners had slim nacelles and screaming, fast exhausts. Today's engines are dominated by a huge fan, and in cruise they burn about half as much fuel per newton of thrust. Part of the gain comes from hotter, higher-pressure cores, but a large part comes from a simple consequence of the [[momentum-control-volume|momentum equation]]: thrust is mass flow times velocity change, while the energy left behind in the jet grows with the *square* of the velocity change. Pushing a lot of air gently is cheaper than pushing a little air hard.`,
    },
    {
      kind: "intuition",
      title: "Same thrust, different waste",
      body: md`An engine in flight takes in air moving at the flight speed $V_0$ (relative to the engine) and throws it out at $V_e$. Its thrust is the momentum it adds per second, $\dot m(V_e - V_0)$. Seen from the ground, the exhaust is left behind still moving backward at $V_e - V_0$, carrying kinetic energy that did nothing useful.

For a given thrust, you can choose a small mass flow with a big velocity jump or a large mass flow with a small one. The wasted kinetic energy is $\tfrac12\dot m(V_e - V_0)^2 = \tfrac12F(V_e - V_0)$, so for fixed thrust it shrinks in proportion to the velocity jump. That is the case for big fans, propellers and, at the extreme, the long slender wings of a glider.`,
      question: {
        type: "choice",
        prompt: "Engine A accelerates 100 kg/s of air by 200 m/s; engine B accelerates 400 kg/s by 50 m/s. Both give 20 kN. How much kinetic energy per second does each leave in the still air?",
        options: ["A: 2 MW, B: 0.5 MW", "Both 2 MW", "A: 0.5 MW, B: 2 MW", "Both zero, since the thrust is equal"],
        explanation: "½ṁΔV²: ½·100·200² = 2 MW and ½·400·50² = 0.5 MW. Same thrust, a quarter of the waste.",
      },
    },
    {
      kind: "formal",
      title: "The thrust equation and the three efficiencies",
      body: md`**Thrust.** For a control volume around the engine with air mass flow $\dot m_a$ and fuel-to-air ratio $f$,
$$F = \dot m_a\big[(1 + f)V_e - V_0\big] + (p_e - p_a)A_e \approx \dot m_a(V_e - V_0).$$
$\dot m_aV_0$ is the **ram drag**, the momentum the incoming air already has. With $f \approx 0.02$ and a nearly fully expanded nozzle, the approximation is usually within a few percent. $F/\dot m_a$ is the **specific thrust**.

**Propulsive efficiency**: thrust power over the kinetic-energy power given to the air,
$$\eta_p = \frac{FV_0}{\tfrac12\dot m(V_e^2 - V_0^2)} = \frac{2}{1 + V_e/V_0}.$$

**Thermal efficiency**: kinetic-energy power over fuel power, $\eta_{th} = \tfrac12\dot m(V_e^2 - V_0^2)/(\dot m_fQ_R)$, with $Q_R \approx 43$ MJ/kg for jet fuel. For an ideal Brayton cycle with overall pressure ratio $\pi$ it is $1 - \pi^{-(\gamma-1)/\gamma}$ (see [[second-law-entropy]]): 65% at $\pi = 40$, while real cores reach about 50%.

**Overall efficiency** and **thrust-specific fuel consumption**:
$$\eta_o = \eta_{th}\,\eta_p = \frac{FV_0}{\dot m_fQ_R},\qquad \text{TSFC} = \frac{\dot m_f}{F} = \frac{V_0}{\eta_oQ_R}.$$
TSFC is quoted in g/(kN·s) or lb/(lbf·h) ($1$ lb/(lbf·h) $= 28.3$ g/(kN·s)); modern turbofans cruise near 15 g/(kN·s). The equivalent specific impulse $1/(\text{TSFC}\cdot g_0)$ is several thousand seconds, because only the fuel is carried.

**Turbofan.** A fan driven by the core's turbine pushes a bypass stream $\dot m_b = B\,\dot m_c$ ($B$ = **bypass ratio**) around the core:
$$F = \dot m_c(V_c - V_0) + \dot m_b(V_b - V_0).$$
For the same core power, more air leaves more slowly: higher $\eta_p$, lower TSFC.

| Engine | Bypass ratio |
|---|---|
| Turbojet | 0 |
| Military low-bypass turbofan | 0.3–1 |
| Early civil turbofan | 1–2 |
| Mid-size airliner turbofan | 5–6 |
| Large or geared modern turbofan | 9–12 |
| Propeller (turboprop) | effectively 50 or more |`,
    },
    {
      kind: "visualize",
      title: "Adding a fan to the same core",
      simId: "propulsive-efficiency",
      params: { V0: 250, Vj: 900, B: 0, eta: 0.45 },
      intro: md`A core whose fuel flow and thermal efficiency stay fixed. With a bypass ratio $B$, its jet power is shared by $1 + B$ times as much air, all leaving at one speed. The chart tracks propulsive efficiency and TSFC against bypass ratio; the engine sketch shows the streams.`,
      prediction: {
        type: "choice",
        prompt: "Starting from the turbojet (B = 0), keep the core and its fuel flow and add a fan with bypass ratio 10. What happens to the thrust?",
        options: ["It nearly doubles, with the air leaving much more slowly", "It rises elevenfold, with eleven times the air", "It stays the same, since the fuel flow is unchanged", "It falls, since each kilogram of air is accelerated less"],
        explanation: "The same jet power spread over 11 times the air leaves at about 361 m/s instead of 900 m/s; thrust per unit of core flow rises from 650 to about 1220 N per kg/s, a factor of 1.88.",
      },
      explore: md`Watch the TSFC fall and $\eta_p$ climb as $B$ rises, quickly at first and then more slowly: most of the benefit comes by $B \approx 10$. Lower the flight speed toward take-off values: the jet speed now dwarfs $V_0$ and the turbojet's propulsive efficiency collapses, which is why turbojets were thirsty and loud at low speed. Raise the core's thermal efficiency and see that it multiplies the overall efficiency without changing $\eta_p$: the two are independent levers.`,
    },
    {
      kind: "worked",
      title: "Worked example: a turbofan in cruise",
      problem: md`A turbofan cruises at 240 m/s. Its core flow of 30 kg/s leaves at 420 m/s; with a bypass ratio of 8, 240 kg/s of bypass air leaves at 300 m/s. It burns 0.32 kg/s of fuel ($Q_R = 43$ MJ/kg). Find the thrust, TSFC and the three efficiencies.`,
      steps: [
        { label: "Thrust", body: md`Core $30\times(420 - 240) = 5.4$ kN; bypass $240\times(300 - 240) = 14.4$ kN. Total $F = 19.8$ kN, nearly three quarters of it from the fan.` },
        { label: "TSFC", body: md`$\dot m_f/F = 320\ \text{g/s}/19.8\ \text{kN} = 16.2$ g/(kN·s), about 0.57 lb/(lbf·h).` },
        { label: "Powers", body: md`Thrust power $FV_0 = 19\,800\times240 = 4.75$ MW. Kinetic-energy power added to the air: $\tfrac12\cdot30\,(420^2 - 240^2) + \tfrac12\cdot240\,(300^2 - 240^2) = 1.78 + 3.89 = 5.67$ MW. Fuel power $0.32\times43 = 13.8$ MW.` },
        { label: "Efficiencies", body: md`$\eta_p = 4.75/5.67 = 0.84$, $\eta_{th} = 5.67/13.8 = 0.41$, $\eta_o = 4.75/13.8 = 0.35 = \eta_p\eta_{th}$.` },
      ],
      takeaway: "Add up momentum for every stream to get thrust; add up kinetic energy to get the power the engine actually delivered. Their ratio is the propulsive efficiency.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "jp-thrust" },
    { kind: "independent", title: "On your own", templateIds: ["jp-propulsive", "jp-turbofan", "jp-tsfc", "jp-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a jet engine's thrust is calculated, what propulsive, thermal and overall efficiency measure, how TSFC relates to them, and why turbofans with high bypass ratios burn less fuel.",
      keyIdeas: ["F ≈ ṁ(V_e − V₀); ram drag ṁV₀", "η_p = 2/(1 + V_e/V₀)", "η_th = KE power / fuel power; η_o = η_th·η_p", "TSFC = ṁ_f/F = V₀/(η_o Q_R)", "Bypass stream: more air, lower jet speed, higher η_p", "Limits: fan size, weight, nacelle drag"],
      modelAnswer: md`A jet engine's thrust is the momentum it adds to the air: with the nozzle fully expanded and the fuel's mass neglected, $F = \dot m(V_e - V_0)$, where $\dot mV_0$ is the ram drag of the incoming air. Propulsive efficiency compares the useful thrust power $FV_0$ with the kinetic energy given to the air and equals $2/(1 + V_e/V_0)$; thermal efficiency compares that kinetic energy with the fuel's energy; their product is the overall efficiency $FV_0/(\dot m_fQ_R)$. TSFC, fuel flow per unit thrust, equals $V_0/(\eta_oQ_R)$, so a better engine at a given speed has a lower TSFC. For fixed thrust the energy wasted in the jet is proportional to the velocity jump, so a turbofan uses its core's power to accelerate a large bypass stream modestly: the jet is slower, $\eta_p$ is higher and the TSFC lower. The bypass ratio is limited in practice by the size, weight and drag of the fan and nacelle.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[aircraft-performance|Range and endurance]] follow from TSFC through the Breguet equations: a few percent of TSFC is a few percent of range.
- A [[rocket-propulsion|rocket]] is the limiting case with no intake: no ram drag, but all the working mass is carried, so specific impulse is in the hundreds of seconds instead of thousands.
- Supersonic aircraft need fast jets (since $V_e$ must exceed $V_0$), so they use low bypass ratios and afterburners, which add thrust at a steep cost in fuel. Ramjets drop the compressor altogether and rely on ram compression, so they only work at high speed; [[compressible-flow|compressible flow]] and [[shock-waves|shocks]] design their intakes.
- Propellers and open rotors push the bypass idea to its limit, and actuator-disk theory gives the ideal hover power of helicopters and drones.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["jp-turbofan", "jp-overall", "jp-fan", "jp-hover"], count: 3, pass: 2 / 3 },
  ],
};
