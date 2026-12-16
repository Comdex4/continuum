import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Standard gravity: the conventional constant in the definition of specific impulse. */
const G0 = 9.80665;
/** Universal gas constant, J/(mol·K). */
const RU = 8.314;

export const templates: ProblemTemplate[] = [
  {
    id: "rp-isp",
    conceptId: "rocket-propulsion",
    kind: "standard",
    difficulty: 1,
    context: "specific impulse from a test-stand firing",
    generate(rng) {
      const mdot = rng.pick([120, 250, 300, 450, 600]);
      const isp0 = rng.pick([265, 290, 311, 340, 380, 452]);
      const FkN = Math.round((mdot * isp0 * G0) / 1000);
      const c = (FkN * 1000) / mdot;
      const ans = c / G0;
      return {
        prompt: md`On a vacuum test stand, a rocket engine produces ${FkN} kN of thrust while consuming ${mdot} kg/s of propellant. What is its specific impulse?`,
        answerLabel: "I_sp =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`Specific impulse is thrust per unit *weight* flow of propellant: $I_{sp} = F/(\dot m g_0)$.`, md`Use the thrust in newtons and $g_0 = 9.80665$ m/s².`],
        solution: [
          md`Effective exhaust velocity: $c = F/\dot m = ${FkN * 1000}/${mdot} = ${fmt(c, 4)}$ m/s.`,
          md`$I_{sp} = c/g_0 = ${fmt(c, 4)}/9.807 = ${fmt(ans, 4)}$ s.`,
          "Seconds are a convenient unit: the number is the same whether thrust and flow are measured in SI or US customary units.",
        ],
        misconceptions: [
          { value: c, errorType: "conceptual" as const, message: "That is the effective exhaust velocity c = F/ṁ in m/s. Specific impulse divides it by g₀: I_sp = c/g₀." },
          { value: FkN / (mdot * G0), errorType: "unit" as const, message: "Convert the thrust to newtons before dividing: 1 kN = 1000 N." },
        ],
      };
    },
  },
  {
    id: "rp-tsiolkovsky",
    conceptId: "rocket-propulsion",
    kind: "standard",
    difficulty: 2,
    context: "the rocket equation for one stage",
    generate(rng) {
      const isp = rng.pick([290, 311, 348, 380, 450]);
      const m0 = rng.pick([30, 45, 120, 250]);
      const frac = rng.pick([0.8, 0.85, 0.88, 0.9]);
      const mf = Math.round(m0 * (1 - frac) * 10) / 10;
      const c = isp * G0;
      const R = m0 / mf;
      const ans = (c * Math.log(R)) / 1000;
      return {
        prompt: md`A stage with an engine of specific impulse ${isp} s has a mass of ${m0} t when it ignites and ${mf} t when its propellant is used up. Ignoring gravity and drag, what velocity change does it give?`,
        answerLabel: "Δv =",
        answer: { type: "numeric", value: ans, unit: "km/s", relTol: 0.01 },
        hints: [md`Tsiolkovsky: $\Delta v = c\ln(m_0/m_f)$ with $c = I_{sp}g_0$.`, md`The mass ratio is initial mass over final mass, both including everything that is still attached.`],
        solution: [
          md`$c = ${isp}\times9.807 = ${fmt(c, 4)}$ m/s.`,
          md`Mass ratio $m_0/m_f = ${m0}/${mf} = ${fmt(R, 4)}$, so $\ln(m_0/m_f) = ${fmt(Math.log(R), 4)}$.`,
          md`$\Delta v = ${fmt(c, 4)}\times${fmt(Math.log(R), 4)} = ${fmt(ans * 1000, 4)}$ m/s $\approx ${fmt(ans, 3)}$ km/s.`,
        ],
        misconceptions: [
          { value: (c * Math.log10(R)) / 1000, errorType: "algebraic" as const, message: "The rocket equation uses the natural logarithm, ln, not log₁₀." },
          { value: (c * Math.log(m0 / (m0 - mf))) / 1000, errorType: "conceptual" as const, message: "The ratio is initial mass over final (burnout) mass, not over the propellant mass." },
          { value: (isp * Math.log(R)) / 1000, errorType: "unit" as const, message: "Multiply the specific impulse by g₀ to get the exhaust velocity in m/s before using the rocket equation." },
          { value: (c * R) / 1000, errorType: "conceptual" as const, message: "Δv grows with the logarithm of the mass ratio, not with the ratio itself." },
        ],
      };
    },
  },
  {
    id: "rp-propellant",
    conceptId: "rocket-propulsion",
    kind: "standard",
    difficulty: 2,
    context: "propellant for a spacecraft manoeuvre",
    generate(rng) {
      const md0 = rng.pick([800, 1200, 2500, 4000]);
      const dv = rng.pick([300, 500, 1000, 1500, 2200]);
      const isp = rng.pick([225, 312, 320]);
      const c = isp * G0;
      const x = dv / c;
      const ans = md0 * (Math.exp(x) - 1);
      return {
        prompt: md`A spacecraft has a mass of ${md0} kg without propellant. Its thruster has a specific impulse of ${isp} s. How much propellant must it carry to make a ${dv} m/s manoeuvre?`,
        answerLabel: "m_p =",
        answer: { type: "numeric", value: ans, unit: "kg", relTol: 0.01 },
        hints: [md`Invert the rocket equation: $m_0/m_f = e^{\Delta v/c}$.`, md`The propellant is $m_0 - m_f = m_f\,(e^{\Delta v/c} - 1)$.`],
        solution: [
          md`$c = ${isp}\times9.807 = ${fmt(c, 4)}$ m/s, so $\Delta v/c = ${fmt(x, 4)}$ and $e^{\Delta v/c} = ${fmt(Math.exp(x), 4)}$.`,
          md`$m_p = ${md0}\times(${fmt(Math.exp(x), 4)} - 1) = ${fmt(ans, 4)}$ kg.`,
          "The exponential is why every extra metre per second costs more propellant than the last: the propellant for the end of the burn has to be accelerated during all of the start.",
        ],
        misconceptions: [
          { value: md0 * Math.exp(x), errorType: "conceptual" as const, message: "That is the initial (wet) mass. Subtract the dry mass to get the propellant." },
          { value: md0 * x, errorType: "conceptual" as const, message: "The rocket equation is exponential, not linear: the unburnt propellant has to be accelerated too." },
          { value: md0 * (1 - Math.exp(-x)), errorType: "algebraic" as const, message: "m₀/m_f = e^(Δv/c), so m₀ = m_f e^(Δv/c) and the propellant is m_f(e^(Δv/c) − 1)." },
        ],
      };
    },
  },
  {
    id: "rp-pressure",
    conceptId: "rocket-propulsion",
    kind: "standard",
    difficulty: 3,
    context: "specific impulse at sea level and in vacuum",
    generate(rng) {
      const mdot = rng.pick([250, 300, 400]);
      const ve = rng.pick([2700, 2900, 3100]);
      const Ae = rng.pick([0.8, 1.0, 1.4]);
      const pe = rng.pick([40, 60, 80]);
      const vac = rng.pick([true, false]);
      const pa = vac ? 0 : 101.325;
      const F = mdot * ve + (pe - pa) * 1000 * Ae;
      const ans = F / (mdot * G0);
      return {
        prompt: md`A first-stage engine burns ${mdot} kg/s of propellant. Its exhaust leaves the nozzle at ${ve} m/s with an exit pressure of ${pe} kPa over an exit area of ${Ae} m². What is its specific impulse ${vac ? "in vacuum" : "at sea level (101.3 kPa)"}?`,
        answerLabel: "I_sp =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.005 },
        hints: [md`Thrust includes the pressure term: $F = \dot m v_e + (p_e - p_a)A_e$.`, md`Then $I_{sp} = F/(\dot m g_0)$. ${vac ? "In vacuum $p_a = 0$." : "At sea level $p_a = 101.3$ kPa, more than the exit pressure."}`],
        solution: [
          md`$F = ${mdot}\times${ve} + (${pe} - ${fmt(pa, 4)})\times10^3\times${Ae} = ${fmt(F / 1000, 4)}$ kN.`,
          md`$I_{sp} = ${fmt(F, 5)}/(${mdot}\times9.807) = ${fmt(ans, 4)}$ s.`,
          vac
            ? "In vacuum the exit pressure pushes on the exit plane with nothing pushing back, so the specific impulse beats v_e/g₀."
            : "At sea level the atmosphere pushes back on the exit area harder than the exhaust pushes out (the nozzle is over-expanded), so the specific impulse falls below v_e/g₀.",
        ],
        misconceptions: [
          { value: ve / G0, errorType: "conceptual" as const, message: "Include the pressure thrust (p_e − p_a)A_e: it is why the same engine has a different I_sp at sea level and in vacuum." },
          vac
            ? { value: (mdot * ve + (pe - 101.325) * 1000 * Ae) / (mdot * G0), errorType: "assumption" as const, message: "In vacuum the ambient pressure is zero, so the full exit pressure adds thrust." }
            : { value: (mdot * ve + pe * 1000 * Ae) / (mdot * G0), errorType: "assumption" as const, message: "At sea level subtract the ambient pressure: the pressure term is (p_e − p_a)A_e." },
        ],
      };
    },
  },
  {
    id: "rp-staging",
    conceptId: "rocket-propulsion",
    kind: "standard",
    difficulty: 3,
    context: "Δv of a two-stage rocket",
    generate(rng) {
      const mp1 = rng.pick([180, 240, 300]);
      const eps1 = rng.pick([0.06, 0.08]);
      const ms1 = Math.round((mp1 * eps1) / (1 - eps1));
      const r = rng.pick([0.2, 0.25]);
      const mp2 = Math.round(mp1 * r);
      const ms2 = Math.max(2, Math.round((mp2 * rng.pick([0.08, 0.1])) / 0.92));
      const mpl = rng.pick([5, 8, 12]);
      const isp1 = rng.pick([290, 300, 310]);
      const isp2 = rng.pick([340, 350, 450]);
      const c1 = isp1 * G0;
      const c2 = isp2 * G0;
      const m0 = mp1 + ms1 + mp2 + ms2 + mpl;
      const R1 = m0 / (m0 - mp1);
      const R2 = (mp2 + ms2 + mpl) / (ms2 + mpl);
      const dv1 = c1 * Math.log(R1);
      const dv2 = c2 * Math.log(R2);
      const ans = (dv1 + dv2) / 1000;
      const noUpper = c1 * Math.log((ms1 + mp1) / ms1) + dv2;
      const noDrop = dv1 + c2 * Math.log((ms1 + mp2 + ms2 + mpl) / (ms1 + ms2 + mpl));
      return {
        prompt: md`A two-stage rocket carries a ${mpl} t payload. Stage 1 holds ${mp1} t of propellant in ${ms1} t of structure and engines, with $I_{sp} = ${isp1}$ s. Stage 2 holds ${mp2} t of propellant in ${ms2} t of structure, with $I_{sp} = ${isp2}$ s. The empty first stage is dropped before stage 2 fires. What is the total ideal Δv (no gravity or drag losses)?`,
        answerLabel: "Δv =",
        answer: { type: "numeric", value: ans, unit: "km/s", relTol: 0.01 },
        hints: [md`Apply the rocket equation to each stage in turn and add the results.`, md`During stage 1's burn, everything above it (stage 2 and the payload) is part of its mass. Stage 2 starts without stage 1's empty structure.`],
        solution: [
          md`Lift-off mass $${m0}$ t; stage 1 burnout $${m0 - mp1}$ t: $\Delta v_1 = ${fmt(c1, 4)}\ln(${fmt(R1, 4)}) = ${fmt(dv1, 4)}$ m/s.`,
          md`Drop ${ms1} t. Stage 2 runs from $${mp2 + ms2 + mpl}$ t to $${ms2 + mpl}$ t: $\Delta v_2 = ${fmt(c2, 4)}\ln(${fmt(R2, 4)}) = ${fmt(dv2, 4)}$ m/s.`,
          md`Total $\Delta v = ${fmt(ans, 4)}$ km/s.`,
        ],
        misconceptions: [
          { value: noUpper / 1000, errorType: "conceptual" as const, message: "Stage 1 also has to accelerate the whole upper stage and payload: they belong in both its initial and its burnout mass." },
          { value: noDrop / 1000, errorType: "conceptual" as const, message: "The empty first stage is dropped, so it isn't part of stage 2's masses. Dropping dead weight is the whole point of staging." },
        ],
      };
    },
  },
  {
    id: "rp-gravity",
    conceptId: "rocket-propulsion",
    kind: "standard",
    difficulty: 3,
    context: "gravity loss of a sounding rocket",
    generate(rng) {
      const m0 = rng.pick([500, 800, 1200]);
      const f = rng.pick([0.6, 0.7, 0.75]);
      const isp = rng.pick([230, 250, 265]);
      const tb = rng.pick([20, 30, 45]);
      const c = isp * G0;
      const ideal = c * Math.log(1 / (1 - f));
      const g = 9.81;
      const ans = ideal - g * tb;
      return {
        prompt: md`A sounding rocket with a lift-off mass of ${m0} kg, ${Math.round(f * 100)}% of it propellant, climbs vertically. Its motor has $I_{sp} = ${isp}$ s and burns for ${tb} s. Ignoring drag and the small change of $g$ with height, how fast is it climbing at burnout?`,
        answerLabel: "v_bo =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [md`During a vertical burn, gravity removes $g$ m/s of speed every second: $v = c\ln(m_0/m_f) - g\,t_b$.`, md`The mass ratio is $1/(1 - ${f})$ whatever the total mass.`],
        solution: [
          md`Ideal $\Delta v = ${fmt(c, 4)}\ln(${fmt(1 / (1 - f), 4)}) = ${fmt(ideal, 4)}$ m/s.`,
          md`Gravity loss $g\,t_b = 9.81\times${tb} = ${fmt(g * tb, 4)}$ m/s.`,
          md`$v_{bo} = ${fmt(ideal, 4)} - ${fmt(g * tb, 4)} = ${fmt(ans, 4)}$ m/s. A longer, gentler burn wastes more to gravity, which is why launchers want thrust well above their weight.`,
        ],
        misconceptions: [
          { value: ideal, errorType: "assumption" as const, message: "That is the ideal Δv. Climbing vertically, gravity takes g·t_b away from it." },
        ],
      };
    },
  },
  {
    id: "rp-exhaust",
    conceptId: "rocket-propulsion",
    kind: "standard",
    difficulty: 4,
    context: "ideal exhaust velocity from chamber conditions",
    alsoExercises: ["compressible-flow"],
    generate(rng) {
      const prop = rng.pick([
        { name: "hydrogen–oxygen", T: 3500, M: 13.5, g: 1.2 },
        { name: "kerosene–oxygen", T: 3600, M: 22, g: 1.22 },
        { name: "methane–oxygen", T: 3500, M: 20, g: 1.2 },
        { name: "solid composite", T: 3300, M: 26, g: 1.2 },
      ]);
      const ratio = rng.pick([50, 70, 100, 200]);
      const k = (prop.g - 1) / prop.g;
      const RT = (RU * prop.T) / (prop.M / 1000);
      const full = Math.sqrt(((2 * prop.g) / (prop.g - 1)) * RT);
      const bracket = 1 - Math.pow(1 / ratio, k);
      const ans = full * Math.sqrt(bracket);
      return {
        prompt: md`A ${prop.name} engine has a chamber temperature of ${prop.T} K. Treat the combustion products as an ideal gas with molar mass ${prop.M} g/mol and $\gamma = ${prop.g}$, expanding isentropically through the nozzle to 1/${ratio} of the chamber pressure. What is the ideal exhaust velocity?`,
        answerLabel: "v_e =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [
          md`Energy: $v_e^2 = 2c_p(T_c - T_e)$, with $T_e/T_c = (p_e/p_c)^{(\gamma-1)/\gamma}$ for isentropic expansion.`,
          md`With $c_p = \dfrac{\gamma}{\gamma-1}\dfrac{R_u}{\mathcal M}$: $v_e = \sqrt{\dfrac{2\gamma}{\gamma-1}\dfrac{R_uT_c}{\mathcal M}\left[1 - \left(\dfrac{p_e}{p_c}\right)^{(\gamma-1)/\gamma}\right]}$, with $\mathcal M$ in kg/mol.`,
        ],
        solution: [
          md`$R_uT_c/\mathcal M = 8.314\times${prop.T}/${fmt(prop.M / 1000, 3)} = ${fmt(RT, 4)}$ J/kg, and $2\gamma/(\gamma - 1) = ${fmt((2 * prop.g) / (prop.g - 1), 4)}$.`,
          md`$(p_e/p_c)^{(\gamma-1)/\gamma} = (1/${ratio})^{${fmt(k, 3)}} = ${fmt(1 - bracket, 4)}$, so the bracket is $${fmt(bracket, 4)}$.`,
          md`$v_e = \sqrt{${fmt((2 * prop.g) / (prop.g - 1), 4)}\times${fmt(RT, 4)}\times${fmt(bracket, 4)}} = ${fmt(ans, 4)}$ m/s, an $I_{sp}$ of about ${fmt(ans / G0, 3)} s.`,
          "Hot, light exhaust is fast exhaust: v_e grows with √(T_c/𝓜), which is why hydrogen–oxygen engines lead even though their flame is no hotter than kerosene's.",
        ],
        misconceptions: [
          { value: full, errorType: "conceptual" as const, message: "That is the limit for expansion to zero pressure. The exhaust only gets the enthalpy released between p_c and p_e: include the bracket." },
          { value: ans / Math.sqrt(1000), errorType: "unit" as const, message: "Use the molar mass in kg/mol (divide g/mol by 1000) so R_u/𝓜 comes out in J/(kg·K)." },
        ],
      };
    },
  },
  {
    id: "rp-concept",
    conceptId: "rocket-propulsion",
    kind: "conceptual",
    difficulty: 2,
    context: "how rockets and staging work",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why do launch vehicles use several stages?",
          options: ["Dropping empty tanks and engines means later burns don't accelerate dead mass, so the same propellant gives more Δv", "Each extra stage adds thrust, and thrust sets the final speed", "The upper stages can be refuelled in flight", "Upper-stage propellants release more energy per kilogram"],
          fb: ["Right. Δv depends on the mass ratio, and discarding structure raises the mass ratio of every later burn.", "Final speed is set by exhaust velocity and mass ratio, not by thrust.", "No launcher refuels in flight.", "Some upper stages do use better propellants, but staging pays off even with identical stages."],
        },
        {
          prompt: "A rocket's specific impulse is 300 s. What does that number mean?",
          options: ["One kilogram-weight of propellant per second produces 300 kilograms-weight of thrust: I_sp = F/(ṁg₀)", "The engine can fire for 300 seconds", "The rocket reaches orbit in 300 seconds", "The exhaust leaves at 300 m/s"],
          fb: ["Right. Equivalently, the effective exhaust velocity is c = I_sp·g₀ ≈ 2.94 km/s.", "Burn time depends on how much propellant is loaded, not on I_sp.", "Time to orbit isn't fixed by the engine's efficiency.", "Multiply by g₀: c ≈ 2940 m/s."],
        },
        {
          prompt: "A rocket starts with a mass ratio m₀/m_f = 3. If the propellant load is doubled while the dry mass stays the same, its Δv:",
          options: ["Rises by a factor of about 1.46, since ln 5 / ln 3 ≈ 1.46", "Doubles", "More than doubles, because there is more propellant", "Stays the same, because the rocket is heavier"],
          fb: ["Right. The propellant was 2m_f; doubling it gives m₀/m_f = 5. Δv grows only with the logarithm of the mass ratio.", "Δv isn't proportional to propellant mass: early propellant must accelerate the rest.", "The logarithm gives diminishing returns, not increasing ones.", "Extra propellant does add Δv, just less than in proportion."],
        },
        {
          prompt: "The same engine has a higher specific impulse in vacuum than at sea level. Why?",
          options: ["The atmosphere pushes back on the nozzle exit area, reducing the pressure thrust (p_e − p_a)A_e", "There is no air resistance on the exhaust in vacuum", "Gravity is weaker in space", "The propellant burns hotter in vacuum"],
          fb: ["Right. In vacuum p_a = 0, so the pressure term adds thrust instead of subtracting it.", "In a supersonic nozzle flowing full, the exit velocity is set by the nozzle, not by the air beyond it.", "I_sp is defined with the constant g₀, not local gravity.", "Chamber conditions don't depend on the outside pressure."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think in terms of momentum (F = ṁc + pressure term) and the mass ratio in Δv = c ln(m₀/m_f)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "rp-hohmann",
    conceptId: "rocket-propulsion",
    kind: "transfer",
    difficulty: 4,
    context: "propellant for an orbit-raising transfer",
    alsoExercises: ["orbital-mechanics", "exponents-logarithms"],
    generate(rng) {
      const h1 = rng.pick([250, 300, 400, 500]);
      const target = rng.pick([
        { name: "geostationary orbit, radius 42 164 km", r2: 42164 },
        { name: "a navigation-satellite orbit of radius 26 560 km", r2: 26560 },
      ]);
      const isp = rng.pick([310, 320, 325]);
      const dry = rng.pick([1500, 2000, 3000]);
      const mu = 398600;
      const r1 = 6378 + h1;
      const r2 = target.r2;
      const a = (r1 + r2) / 2;
      const v1 = Math.sqrt(mu / r1);
      const vp = Math.sqrt(mu * (2 / r1 - 1 / a));
      const va = Math.sqrt(mu * (2 / r2 - 1 / a));
      const v2 = Math.sqrt(mu / r2);
      const dv1 = (vp - v1) * 1000;
      const dv2 = (v2 - va) * 1000;
      const dv = dv1 + dv2;
      const c = isp * G0;
      const ans = dry * (Math.exp(dv / c) - 1);
      return {
        prompt: md`A satellite with a dry mass of ${dry} kg is released in a circular orbit ${h1} km above the equator. Its own engine ($I_{sp} = ${isp}$ s) must take it to ${target.name}, by a Hohmann transfer with no plane change. How much propellant does it need? Use $\mu = 398\,600$ km³/s² and an Earth radius of 6378 km.`,
        answerLabel: "m_p =",
        answer: { type: "numeric", value: ans, unit: "kg", relTol: 0.02 },
        hints: [
          md`Transfer ellipse: $a = (r_1 + r_2)/2$. Vis-viva gives the speeds at its ends: $v^2 = \mu(2/r - 1/a)$.`,
          md`Two burns: $\Delta v_1 = v_p - \sqrt{\mu/r_1}$ at the start and $\Delta v_2 = \sqrt{\mu/r_2} - v_a$ at the end.`,
          md`Then $m_p = m_{dry}\,(e^{\Delta v/c} - 1)$ with $c = I_{sp}g_0$.`,
        ],
        solution: [
          md`$r_1 = ${r1}$ km, $r_2 = ${r2}$ km, $a = ${fmt(a, 5)}$ km.`,
          md`$\Delta v_1 = ${fmt(vp, 4)} - ${fmt(v1, 4)} = ${fmt(dv1, 4)}$ m/s; $\Delta v_2 = ${fmt(v2, 4)} - ${fmt(va, 4)} = ${fmt(dv2, 4)}$ m/s; total $${fmt(dv, 4)}$ m/s.`,
          md`$c = ${fmt(c, 4)}$ m/s, $e^{\Delta v/c} = ${fmt(Math.exp(dv / c), 4)}$, so $m_p = ${dry}\times${fmt(Math.exp(dv / c) - 1, 4)} = ${fmt(ans, 4)}$ kg.`,
          "The satellite needs more propellant than its own dry mass: one reason many operators let the launcher's upper stage do part of the climb.",
        ],
        misconceptions: [
          { value: dry * (Math.exp(dv1 / c) - 1), errorType: "strategy" as const, message: "A Hohmann transfer needs a second burn at apoapsis to circularise. Add both Δv's." },
          { value: dry * Math.exp(dv / c), errorType: "conceptual" as const, message: "That is the total mass at the start. The propellant is that minus the dry mass." },
          { value: (dry * dv) / c, errorType: "conceptual" as const, message: "Propellant grows exponentially with Δv/c, not linearly." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "rocket-propulsion",
  minutes: 50,
  objective: "Compute a rocket's thrust and specific impulse, use the Tsiolkovsky equation to relate Δv to propellant, and explain with numbers why reaching orbit takes several stages.",
  stages: [
    {
      kind: "motivation",
      title: "Why a launcher is mostly propellant",
      body: md`A satellite in low Earth orbit moves at about 7.8 km/s. Climbing out of the atmosphere and fighting gravity on the way adds roughly 1.5 km/s more, so a launcher must supply about 9.3 to 9.5 km/s of velocity change. Its engines throw exhaust backward at only 3 to 4.5 km/s. The Tsiolkovsky equation then says that well over 85% of the lift-off mass has to be propellant, and that a single stage built with today's materials can only just reach orbit, if at all, with almost nothing left for a payload. This lesson builds that argument from [[momentum-control-volume|momentum]], then shows how staging gets around it.`,
    },
    {
      kind: "intuition",
      title: "Throwing mass backward, with diminishing returns",
      body: md`A rocket in space has nothing to push against except its own propellant. Each kilogram thrown backward at speed $c$ gives the rest of the rocket a kick of momentum $c\,dm$. Early in the burn, though, that kick has to accelerate all the propellant that has not been burned yet. Late in the burn the rocket is light and the same kilogram of exhaust changes its speed much more.

That is why the speed gained depends on the *ratio* of starting to final mass, and only through its logarithm: going from a mass ratio of 3 to 9 gains as much speed as going from 1 to 3. Two levers remain. A faster exhaust (a higher [[compressible-flow|nozzle]] exit speed, from hotter, lighter combustion products) multiplies every gain. Throwing away empty tanks part-way (staging) restarts the logarithm with a lighter vehicle.`,
      question: {
        type: "choice",
        prompt: "A stage reaches a certain Δv with mass ratio m₀/m_f = 3. To double that Δv with the same engine, the mass ratio must become:",
        options: ["9", "6", "4.5", "3√2 ≈ 4.2"],
        explanation: "Δv = c ln(m₀/m_f), so doubling Δv squares the mass ratio: 3² = 9. Every further km/s costs a multiplicative factor in mass.",
      },
    },
    {
      kind: "formal",
      title: "Thrust, specific impulse and the rocket equation",
      body: md`**Thrust.** A control volume around the engine (see [[momentum-control-volume]]) gives
$$F = \dot m v_e + (p_e - p_a)A_e,$$
momentum thrust plus pressure thrust over the exit area $A_e$. All of it is lumped into an **effective exhaust velocity** $c = F/\dot m$.

**Specific impulse** is thrust per unit weight flow of propellant,
$$I_{sp} = \frac{F}{\dot m g_0} = \frac{c}{g_0},\qquad g_0 = 9.80665\ \text{m/s}^2,$$
measured in seconds. $g_0$ is a fixed conversion constant, not the local gravity. Higher ambient pressure lowers $F$, so the same engine has a lower $I_{sp}$ at sea level than in vacuum.

**Ideal exhaust velocity.** Energy conservation through an isentropic nozzle (see [[compressible-flow]]) gives
$$v_e = \sqrt{\frac{2\gamma}{\gamma-1}\,\frac{R_uT_c}{\mathcal M}\left[1 - \left(\frac{p_e}{p_c}\right)^{(\gamma-1)/\gamma}\right]}:$$
hot (high $T_c$), light (low molar mass $\mathcal M$) products expanded through a large pressure ratio.

| Propellants (typical) | Vacuum $I_{sp}$ |
|---|---|
| Solid composite | 260–295 s |
| Kerosene–oxygen | 300–360 s |
| Methane–oxygen | 330–380 s |
| Hydrogen–oxygen | 420–465 s |
| Electric (ion, Hall) | 1500–4000 s, at tiny thrust |

**Tsiolkovsky rocket equation.** With no external forces, momentum conservation over $dt$ gives $m\,dv = -c\,dm$. Integrating from $m_0$ to $m_f$ ([[exponents-logarithms|logarithms]]):
$$\Delta v = c\ln\frac{m_0}{m_f},\qquad \frac{m_0}{m_f} = e^{\Delta v/c}.$$
Burning vertically against gravity for a time $t_b$ costs a **gravity loss**: $\Delta v = c\ln(m_0/m_f) - g\,t_b$.

**Staging.** Each stage $i$ contributes $c_i\ln(m_{0,i}/m_{f,i})$, where its masses include everything above it, and the empty stage is dropped before the next fires. With structural coefficient $\varepsilon = m_s/(m_s + m_p)$, an empty single stage reaches at most
$$\Delta v_{max} = c\ln(1/\varepsilon),$$
about 8.4 km/s for $I_{sp} = 340$ s and $\varepsilon = 0.08$: short of orbit. For $n$ identical stages sharing $\Delta v$ equally, the payload fraction is
$$\frac{m_{pl}}{m_0} = \left(\frac{e^{-\Delta v/(nc)} - \varepsilon}{1 - \varepsilon}\right)^n.$$`,
    },
    {
      kind: "visualize",
      title: "Staging and Δv",
      simId: "rocket-staging",
      params: { stages: 1, isp: 340, eps: 0.08, dv: 9.4 },
      intro: md`A launcher of identical stages that share the Δv equally. The bars show what each kilogram on the pad is: propellant, structure, or payload. The curve shows the payload fraction for every number of stages.`,
      prediction: {
        type: "choice",
        prompt: "With one stage (I_sp = 340 s, 8% structure), what payload fraction can reach 9.4 km/s?",
        options: ["None: even an empty stage tops out near 8.4 km/s", "About 1%", "About 4%", "About 10%"],
        explanation: "c ln(1/ε) = 3.33 km/s × ln 12.5 ≈ 8.4 km/s. Without staging, no payload at all reaches 9.4 km/s.",
      },
      explore: md`Go to two stages: the impossible becomes about 3% payload. Then try three, four and five: each extra stage helps less, while costing engines, separation systems and risk, which is why most launchers have two or three. Raise $I_{sp}$ to hydrogen–oxygen values (about 450 s) and notice how much more it buys than one more stage, although hydrogen's low density makes its tanks bulky, so real hydrogen stages have a larger $\varepsilon$. Push the structural coefficient up to 0.12 and watch the payload collapse: tank and engine mass are as important as exhaust speed.`,
    },
    {
      kind: "worked",
      title: "Worked example: what staging buys",
      problem: md`A two-stage launcher carries an 8 t payload. Stage 1 holds 200 t of propellant in 14 t of structure; stage 2 holds 44 t of propellant in 4 t of structure. Both engines have an effective exhaust velocity of 3.3 km/s ($I_{sp} \approx 337$ s). Find the ideal Δv, and compare it with a single stage carrying the same propellant and structure.`,
      steps: [
        { label: "Stage 1", body: md`Lift-off mass $200 + 14 + 44 + 4 + 8 = 270$ t. At stage-1 burnout $270 - 200 = 70$ t remain: $\Delta v_1 = 3.3\ln(270/70) = 3.3\times1.350 = 4.45$ km/s.` },
        { label: "Stage 2", body: md`The empty first stage (14 t) is dropped, so stage 2 starts at 56 t and burns out at $4 + 8 = 12$ t: $\Delta v_2 = 3.3\ln(56/12) = 3.3\times1.540 = 5.08$ km/s.` },
        { label: "Total", body: md`$\Delta v = 4.45 + 5.08 = 9.54$ km/s, enough for low Earth orbit after typical losses, with a payload of 3.0% of the lift-off mass.` },
        { label: "Without staging", body: md`One stage with all 244 t of propellant and all 18 t of structure: $\Delta v = 3.3\ln(270/26) = 3.3\times2.340 = 7.72$ km/s. Carrying the empty first-stage tanks all the way costs 1.8 km/s, the difference between orbit and falling back.` },
      ],
      takeaway: "Apply the rocket equation stage by stage, with each stage's masses including everything above it. Staging wins by not accelerating structure that has finished its job.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "rp-tsiolkovsky" },
    { kind: "independent", title: "On your own", templateIds: ["rp-isp", "rp-propellant", "rp-pressure", "rp-staging", "rp-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain where a rocket's thrust comes from, what specific impulse measures, how the rocket equation relates Δv to propellant, and why launchers use stages.",
      keyIdeas: ["F = ṁv_e + (p_e − p_a)A_e; c = F/ṁ", "I_sp = F/(ṁg₀) = c/g₀, in seconds", "v_e rises with chamber temperature and falls with molar mass", "Δv = c ln(m₀/m_f): logarithmic in the mass ratio", "Gravity loss g·t_b during vertical burns", "Single stage limited to c ln(1/ε); staging drops dead mass"],
      modelAnswer: md`A rocket produces thrust by expelling propellant: a control volume around the engine gives $F = \dot m v_e + (p_e - p_a)A_e$, and dividing by the propellant flow defines the effective exhaust velocity $c$. Specific impulse is $c/g_0$, thrust per unit weight flow of propellant; it is highest for hot, light exhaust expanded through a large pressure ratio, and higher in vacuum than at sea level because the ambient pressure no longer pushes back on the exit. With no external forces, momentum conservation gives $m\,dv = -c\,dm$, which integrates to $\Delta v = c\ln(m_0/m_f)$: the speed gained depends logarithmically on the mass ratio, so each extra km/s multiplies the mass needed. Gravity subtracts about $g\,t_b$ during a vertical burn. Because tanks and engines are a fixed fraction of the propellant, a single stage can reach at most $c\ln(1/\varepsilon)$, about 8 to 9 km/s, which is not enough for orbit with a payload. Staging drops empty structure so each later burn starts with a fresh, favourable mass ratio, though the gain shrinks with every extra stage.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Mission design adds up Δv budgets: launch to low orbit (about 9.4 km/s), [[orbital-mechanics|orbit transfers]] (about 3.9 km/s from a low equatorial orbit to geostationary), landing and return. The rocket equation turns each budget into propellant.
- Reusable boosters keep propellant in reserve to fly back and land, trading payload for recovered hardware: the same equation sets the price.
- Air-breathing engines take their working mass from the atmosphere, so their equivalent specific impulse is many thousands of seconds: see [[jet-propulsion]].
- Electric thrusters reach $I_{sp}$ of several thousand seconds but with thrusts of millinewtons to a fraction of a newton: ideal for station-keeping and slow interplanetary spirals, useless for launch.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["rp-staging", "rp-gravity", "rp-exhaust", "rp-hohmann"], count: 3, pass: 2 / 3 },
  ],
};
