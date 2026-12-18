import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { G0, RU, cStar, vandenkerckhove, exitPressureRatio, thrustCoefficient, expansionForPressure } from "@/components/sims/gasdyn";

const md = String.raw;
const PA_SL = 101.325; // kPa

const PROPELLANTS = [
  { name: "hydrogen–oxygen", Tc: 3500, M: 13.5, g: 1.2 },
  { name: "kerosene–oxygen", Tc: 3600, M: 22, g: 1.22 },
  { name: "methane–oxygen", Tc: 3550, M: 20, g: 1.2 },
  { name: "hydrazine–nitrogen tetroxide", Tc: 3200, M: 20.5, g: 1.24 },
  { name: "solid composite", Tc: 3300, M: 26, g: 1.2 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "rn-cstar",
    conceptId: "rocket-nozzle-performance",
    kind: "standard",
    difficulty: 2,
    context: "characteristic velocity from chamber conditions",
    generate(rng) {
      const pr = rng.pick(PROPELLANTS);
      const R = RU / (pr.M / 1000);
      const Gam = vandenkerckhove(pr.g);
      const ans = cStar(pr.Tc, pr.M, pr.g);
      return {
        prompt: md`A ${pr.name} engine has a chamber temperature of ${pr.Tc} K. Its combustion products have a molar mass of ${pr.M} g/mol and $\gamma = ${pr.g}$. What is the ideal characteristic velocity $c^*$?`,
        answerLabel: "c* =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [
          md`$c^* = \dfrac{\sqrt{RT_c}}{\Gamma}$ with $\Gamma = \sqrt{\gamma}\left(\dfrac{2}{\gamma+1}\right)^{\frac{\gamma+1}{2(\gamma-1)}}$ and $R = R_u/\mathcal M$.`,
          md`Use $\mathcal M$ in kg/mol: $R = 8.314/${fmt(pr.M / 1000, 4)}$ J/(kg·K).`,
        ],
        solution: [
          md`$R = 8.314/${fmt(pr.M / 1000, 4)} = ${fmt(R, 4)}$ J/(kg·K), so $\sqrt{RT_c} = ${fmt(Math.sqrt(R * pr.Tc), 4)}$ m/s.`,
          md`$\Gamma = \sqrt{${pr.g}}\,(2/${fmt(pr.g + 1, 3)})^{${fmt((pr.g + 1) / (2 * (pr.g - 1)), 4)}} = ${fmt(Gam, 4)}$.`,
          md`$c^* = ${fmt(Math.sqrt(R * pr.Tc), 4)}/${fmt(Gam, 4)} = ${fmt(ans, 4)}$ m/s.`,
          "c* depends only on what happens in the chamber (temperature, molar mass, γ): it measures the propellants and the combustion, not the nozzle.",
        ],
        misconceptions: [
          { value: Math.sqrt(R * pr.Tc), errorType: "conceptual" as const, message: "Divide by Γ: c* = p_cA_t/ṁ includes how a choked throat meters the flow, not just √(RT_c)." },
          { value: Math.sqrt(RU * pr.Tc) / Gam, errorType: "unit" as const, message: "Use the specific gas constant R = R_u/𝓜 with 𝓜 in kg/mol, not the universal constant." },
        ],
      };
    },
  },
  {
    id: "rn-cstar-efficiency",
    conceptId: "rocket-nozzle-performance",
    kind: "standard",
    difficulty: 2,
    context: "measured characteristic velocity and combustion efficiency",
    generate(rng) {
      const pr = rng.pick(PROPELLANTS);
      const ideal = cStar(pr.Tc, pr.M, pr.g);
      const eta = rng.pick([0.94, 0.96, 0.97, 0.98]);
      const pc = rng.pick([5, 7, 10, 15]);
      const At = rng.pick([0.01, 0.02, 0.05]);
      const mdot = Math.round(((pc * 1e6 * At) / (eta * ideal)) * 10) / 10;
      const measured = (pc * 1e6 * At) / mdot;
      const ans = measured / ideal;
      return {
        prompt: md`On a test stand a ${pr.name} engine with a ${At} m² throat runs at a chamber pressure of ${pc} MPa while consuming ${mdot} kg/s of propellant. The ideal characteristic velocity for its mixture is ${fmt(ideal, 4)} m/s. What is its $c^*$ efficiency (measured over ideal)?`,
        answerLabel: "η_c* =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`By definition $c^* = p_cA_t/\dot m$, so it can be measured from chamber pressure, throat area and propellant flow.`],
        solution: [
          md`$c^*_{measured} = ${pc}\times10^6\times${At}/${mdot} = ${fmt(measured, 4)}$ m/s.`,
          md`$\eta_{c^*} = ${fmt(measured, 4)}/${fmt(ideal, 4)} = ${fmt(ans, 4)}$.`,
          "Values of 0.95 to 0.99 are typical; a low value points to poor mixing or atomisation in the injector, since the nozzle plays no part in c*.",
        ],
        misconceptions: [
          { value: 1 / ans, errorType: "conceptual" as const, message: "Efficiency is measured over ideal, which is below 1." },
        ],
      };
    },
  },
  {
    id: "rn-thrust-coefficient",
    conceptId: "rocket-nozzle-performance",
    kind: "standard",
    difficulty: 3,
    context: "thrust coefficient at sea level or in vacuum",
    generate(rng) {
      const g = rng.pick([1.2, 1.22, 1.25]);
      const eps = rng.pick([8, 12, 16, 25, 40]);
      const pc = rng.pick([5, 7, 10]);
      const vac = rng.pick([true, false]);
      const pe = exitPressureRatio(eps, g);
      const paPc = vac ? 0 : PA_SL / (pc * 1000);
      const r = thrustCoefficient(eps, paPc, g);
      const ans = r.cf;
      return {
        prompt: md`A rocket nozzle with expansion ratio $A_e/A_t = ${eps}$ expands products with $\gamma = ${g}$ from a ${pc} MPa chamber to an exit pressure of $p_e/p_c = ${fmt(pe, 4)}$. What is its thrust coefficient ${vac ? "in vacuum" : "at sea level (101.3 kPa)"}?`,
        answerLabel: "C_F =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`$C_F = \sqrt{\dfrac{2\gamma^2}{\gamma-1}\left(\dfrac{2}{\gamma+1}\right)^{\frac{\gamma+1}{\gamma-1}}\left[1 - \left(\dfrac{p_e}{p_c}\right)^{\frac{\gamma-1}{\gamma}}\right]} + \dfrac{p_e - p_a}{p_c}\,\dfrac{A_e}{A_t}$.`,
          vac ? md`In vacuum $p_a = 0$.` : md`$p_a/p_c = 101.3/${pc * 1000} = ${fmt(paPc, 4)}$.`,
        ],
        solution: [
          md`Momentum term: $(p_e/p_c)^{(\gamma-1)/\gamma} = ${fmt(pe ** ((g - 1) / g), 4)}$, so it equals $${fmt(r.momentum, 4)}$.`,
          md`Pressure term: $(${fmt(pe, 4)} - ${fmt(paPc, 4)})\times${eps} = ${fmt((pe - paPc) * eps, 4)}$.`,
          md`$C_F = ${fmt(r.momentum, 4)} ${(pe - paPc) * eps >= 0 ? "+" : "-"} ${fmt(Math.abs((pe - paPc) * eps), 4)} = ${fmt(ans, 4)}$.`,
          vac
            ? "In vacuum the pressure term is always positive: a bigger nozzle keeps adding thrust, with diminishing returns."
            : pe < paPc
              ? "At sea level this nozzle is over-expanded (p_e < p_a): the atmosphere pushes back on the exit and the pressure term is negative."
              : "At sea level this nozzle is still under-expanded (p_e > p_a), so the pressure term adds a little thrust.",
        ],
        misconceptions: [
          { value: r.momentum, errorType: "conceptual" as const, message: "Include the pressure term (p_e − p_a)A_e/(p_cA_t): it is what makes C_F depend on altitude." },
          ...(vac ? [] : [{ value: r.momentum + (paPc - pe) * eps, errorType: "sign" as const, message: "The pressure term is (p_e − p_a)A_e/(p_cA_t): exit pressure minus ambient." }]),
        ],
      };
    },
  },
  {
    id: "rn-optimum-expansion",
    conceptId: "rocket-nozzle-performance",
    kind: "standard",
    difficulty: 3,
    context: "optimum expansion ratio for a given altitude",
    alsoExercises: ["isentropic-nozzle-flow"],
    generate(rng) {
      const g = rng.pick([1.2, 1.22, 1.25]);
      const pc = rng.pick([3, 5, 7, 10, 20]);
      const pa = rng.pick([101.3, 50, 26.4]);
      const ratio = (pc * 1000) / pa;
      const ans = expansionForPressure(1 / ratio, g);
      const Me = Math.sqrt((2 / (g - 1)) * (ratio ** ((g - 1) / g) - 1));
      return {
        prompt: md`A rocket engine has a chamber pressure of ${pc} MPa and products with $\gamma = ${g}$. It will fire where the ambient pressure is ${pa} kPa. What nozzle expansion ratio $A_e/A_t$ gives the most thrust there?`,
        answerLabel: "A_e/A_t =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Thrust is greatest when the nozzle expands exactly to ambient pressure, $p_e = p_a$.`,
          md`Find $M_e$ from $p_c/p_e = \left(1 + \tfrac{\gamma-1}{2}M_e^2\right)^{\gamma/(\gamma-1)}$, then $A_e/A_t = A/A^*(M_e)$ with the same $\gamma$.`,
        ],
        solution: [
          md`$p_c/p_e = ${fmt(ratio, 4)}$, so $1 + \tfrac{\gamma-1}{2}M_e^2 = ${fmt(ratio, 4)}^{${fmt((g - 1) / g, 4)}} = ${fmt(ratio ** ((g - 1) / g), 4)}$ and $M_e = ${fmt(Me, 4)}$.`,
          md`$A_e/A_t = \dfrac{1}{M_e}\left[\dfrac{2}{\gamma+1}\left(1 + \dfrac{\gamma-1}{2}M_e^2\right)\right]^{\frac{\gamma+1}{2(\gamma-1)}} = ${fmt(ans, 4)}$.`,
          "Why is this the optimum? Lengthening the nozzle by dA adds (p − p_a)dA of thrust; that is positive while the gas is still above ambient pressure and negative once it is below.",
        ],
        misconceptions: [
          { value: ratio, errorType: "conceptual" as const, message: "The area ratio is not the pressure ratio: find the exit Mach number from the pressure ratio, then use the area–Mach relation." },
          { value: expansionForPressure(1 / ratio, 1.4), errorType: "assumption" as const, message: "Use the products' γ, not air's 1.4: the area ratio depends strongly on γ." },
        ],
      };
    },
  },
  {
    id: "rn-isp-altitude",
    conceptId: "rocket-nozzle-performance",
    kind: "standard",
    difficulty: 4,
    context: "specific impulse from chamber conditions and the nozzle",
    alsoExercises: ["rocket-propulsion"],
    generate(rng) {
      const pr = rng.pick(PROPELLANTS);
      const eps = rng.pick([10, 16, 25]);
      const pc = rng.pick([7, 10, 15]);
      const vac = rng.pick([true, false]);
      const cs = cStar(pr.Tc, pr.M, pr.g);
      const pe = exitPressureRatio(eps, pr.g);
      const paPc = vac ? 0 : PA_SL / (pc * 1000);
      const cf = thrustCoefficient(eps, paPc, pr.g).cf;
      const ans = (cs * cf) / G0;
      const other = (cs * thrustCoefficient(eps, vac ? PA_SL / (pc * 1000) : 0, pr.g).cf) / G0;
      return {
        prompt: md`A ${pr.name} engine runs at ${pc} MPa with a chamber temperature of ${pr.Tc} K; its products have $\mathcal M = ${pr.M}$ g/mol and $\gamma = ${pr.g}$. Its nozzle has $A_e/A_t = ${eps}$, which expands to $p_e/p_c = ${fmt(pe, 4)}$. Find its ideal specific impulse ${vac ? "in vacuum" : "at sea level (101.3 kPa)"}.`,
        answerLabel: "I_sp =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [
          md`Split the problem: $I_{sp} = c^*C_F/g_0$. The chamber sets $c^* = \sqrt{RT_c}/\Gamma$; the nozzle and ambient pressure set $C_F$.`,
          md`$\Gamma = ${fmt(vandenkerckhove(pr.g), 4)}$ for $\gamma = ${pr.g}$, and ${vac ? "$p_a = 0$" : md`$p_a/p_c = ${fmt(paPc, 4)}$`}.`,
        ],
        solution: [
          md`$c^* = \sqrt{${fmt(RU / (pr.M / 1000), 4)}\times${pr.Tc}}/${fmt(vandenkerckhove(pr.g), 4)} = ${fmt(cs, 4)}$ m/s.`,
          md`$C_F = ${fmt(cf, 4)}$ (momentum term ${fmt(thrustCoefficient(eps, paPc, pr.g).momentum, 4)}, pressure term ${fmt((pe - paPc) * eps, 3)}).`,
          md`$I_{sp} = ${fmt(cs, 4)}\times${fmt(cf, 4)}/9.807 = ${fmt(ans, 4)}$ s. ${vac ? "At sea level" : "In vacuum"} the same engine would give ${fmt(other, 4)} s.`,
        ],
        misconceptions: [
          { value: other, errorType: "assumption" as const, message: vac ? "That is the sea-level value. In vacuum p_a = 0, so the pressure term is larger." : "That is the vacuum value. At sea level subtract p_aA_e/(p_cA_t) from C_F." },
          { value: cs / G0, errorType: "conceptual" as const, message: "c*/g₀ leaves out the nozzle: multiply by the thrust coefficient C_F." },
        ],
      };
    },
  },
  {
    id: "rn-concept",
    conceptId: "rocket-nozzle-performance",
    kind: "conceptual",
    difficulty: 2,
    context: "what sets rocket performance and how altitude changes it",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why do upper-stage engines have much larger expansion ratios than first-stage engines?",
          options: ["Near vacuum, expanding further keeps adding thrust; at sea level such a nozzle would be badly over-expanded and could separate", "Upper stages burn hotter propellants that need more area", "Large nozzles are lighter", "The chamber pressure is higher on upper stages"],
          fb: ["Right. The optimum is p_e = p_a, so a lower ambient pressure means a larger optimum A_e/A_t. A first stage must work at sea level, where an over-large nozzle loses thrust and risks flow separation.", "The expansion ratio depends on the pressure ratio and γ, not on temperature.", "Large nozzle extensions are heavy; their length and mass are the usual limit.", "Upper-stage chamber pressures are often lower, not higher."],
        },
        {
          prompt: "An injector change improves mixing and raises the c* efficiency from 0.95 to 0.98. Which performance number does this directly raise?",
          options: ["c*, and with it the specific impulse; the thrust coefficient is unchanged", "Only the thrust coefficient", "Only the thrust, not the specific impulse", "Neither: c* depends only on the nozzle"],
          fb: ["Right. c* = p_cA_t/ṁ measures the combustion; C_F measures the nozzle. I_sp = c*·C_F/g₀ rises with c*.", "C_F depends on γ, the expansion ratio and the pressure ratio, not on combustion quality.", "With the same propellant flow, a higher c* means a higher chamber pressure and more thrust per unit flow: I_sp rises.", "c* is independent of the nozzle's divergent section; it depends on chamber conditions."],
        },
        {
          prompt: "As a rocket climbs from sea level to vacuum with a fixed nozzle, its thrust:",
          options: ["Rises by p_a,SL·A_e, because the ambient pressure pushing back on the exit disappears", "Stays exactly the same", "Falls, because there is no air to push against", "Rises only if the nozzle is under-expanded at sea level"],
          fb: ["Right. F = C_Fp_cA_t with C_F containing −p_aA_e/(p_cA_t); the momentum part doesn't change, so the thrust gain is exactly p_aA_e.", "The pressure term changes with altitude.", "Rockets push on their own exhaust, not on the air; the air only subtracts p_aA_e.", "The gain p_aA_e applies to any nozzle flowing full."],
        },
        {
          prompt: "Two propellant combinations give the same chamber temperature. One has products of molar mass 13 g/mol, the other 26 g/mol. Their ideal c* values differ by a factor of about:",
          options: ["√2 ≈ 1.41, in favour of the lighter products", "2, in favour of the lighter products", "1: temperature alone sets c*", "√2 in favour of the heavier products"],
          fb: ["Right. c* ∝ √(R_uT_c/𝓜): halving the molar mass raises it by √2 (if γ is similar). That is why hydrogen engines lead despite similar flame temperatures.", "The dependence is on √𝓜, not 𝓜.", "Molar mass enters through R = R_u/𝓜.", "Lighter products are faster, not slower."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Separate the chamber (c*) from the nozzle (C_F): I_sp = c*·C_F/g₀, and the ambient pressure only enters C_F through −p_aA_e/(p_cA_t)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "rn-upper-stage",
    conceptId: "rocket-nozzle-performance",
    kind: "transfer",
    difficulty: 4,
    context: "upper-stage Δv from nozzle and chamber performance",
    alsoExercises: ["rocket-propulsion", "exponents-logarithms"],
    generate(rng) {
      const pr = rng.pick(PROPELLANTS.slice(0, 3));
      const eps = rng.pick([40, 60, 100]);
      const eta = rng.pick([0.96, 0.98]);
      const m0 = rng.pick([20, 30, 45]);
      const mf = rng.pick([5, 6, 8]);
      const cs = eta * cStar(pr.Tc, pr.M, pr.g);
      const cf = thrustCoefficient(eps, 0, pr.g).cf;
      const c = cs * cf;
      const ans = (c * Math.log(m0 / mf)) / 1000;
      return {
        prompt: md`An upper stage burns ${pr.name} at $T_c = ${pr.Tc}$ K ($\mathcal M = ${pr.M}$ g/mol, $\gamma = ${pr.g}$) with a $c^*$ efficiency of ${eta}. Its nozzle has $A_e/A_t = ${eps}$ and fires in vacuum, where the ideal thrust coefficient is $C_F = ${fmt(cf, 4)}$. The stage weighs ${m0} t at ignition and ${mf} t at burnout. What Δv does it give, ignoring gravity losses?`,
        answerLabel: "Δv =",
        answer: { type: "numeric", value: ans, unit: "km/s", relTol: 0.01 },
        hints: [
          md`Effective exhaust velocity $c = c^*C_F$, with $c^* = \eta_{c^*}\sqrt{RT_c}/\Gamma$.`,
          md`Then the rocket equation: $\Delta v = c\ln(m_0/m_f)$.`,
        ],
        solution: [
          md`Ideal $c^* = ${fmt(cStar(pr.Tc, pr.M, pr.g), 4)}$ m/s, so the delivered $c^* = ${eta}\times${fmt(cStar(pr.Tc, pr.M, pr.g), 4)} = ${fmt(cs, 4)}$ m/s.`,
          md`$c = c^*C_F = ${fmt(cs, 4)}\times${fmt(cf, 4)} = ${fmt(c, 4)}$ m/s ($I_{sp} = ${fmt(c / G0, 4)}$ s).`,
          md`$\Delta v = ${fmt(c, 4)}\times\ln(${m0}/${mf}) = ${fmt(c, 4)}\times${fmt(Math.log(m0 / mf), 4)} = ${fmt(ans * 1000, 4)}$ m/s.`,
          "A real nozzle also loses a few per cent of C_F to divergence of the exhaust and boundary layers, which a full analysis would include as a thrust-coefficient efficiency.",
        ],
        misconceptions: [
          { value: (cs * Math.log(m0 / mf)) / 1000, errorType: "conceptual" as const, message: "c* alone is not the exhaust velocity: multiply by the thrust coefficient, c = c*·C_F." },
          { value: (c * Math.log10(m0 / mf)) / 1000, errorType: "algebraic" as const, message: "The rocket equation uses the natural logarithm." },
          { value: ((c / eta) * Math.log(m0 / mf)) / 1000, errorType: "assumption" as const, message: "Apply the c* efficiency: the delivered c* is η times the ideal value." },
        ],
      };
    },
  },
];

const WE = { g: 1.22, Tc: 3500, M: 22, pc: 7, eps: 16, At: 0.05 };
const weCs = cStar(WE.Tc, WE.M, WE.g);
const weSl = thrustCoefficient(WE.eps, PA_SL / (WE.pc * 1000), WE.g);
const weVac = thrustCoefficient(WE.eps, 0, WE.g);
const wePe = exitPressureRatio(WE.eps, WE.g) * WE.pc * 1000;
const weOpt = expansionForPressure(PA_SL / (WE.pc * 1000), WE.g);

export const lesson: Lesson = {
  conceptId: "rocket-nozzle-performance",
  minutes: 55,
  objective: "Compute a rocket engine's characteristic velocity and thrust coefficient, combine them into thrust and specific impulse, choose the expansion ratio for an altitude, and explain how performance changes as the vehicle climbs.",
  stages: [
    {
      kind: "motivation",
      title: "Two engines, one rocket",
      body: md`The first stage of a launcher and its upper stage can burn the same propellants at similar chamber pressures, yet the upper-stage engine has a nozzle many times larger and a specific impulse 10 to 15% higher. In [[rocket-propulsion]] specific impulse was a given number. Here we take it apart: the chamber, through the chemistry of [[combustion-thermochemistry|combustion]], sets one factor; the [[isentropic-nozzle-flow|nozzle]] and the outside pressure set the other. Knowing which is which tells an engineer whether a shortfall on the test stand is the injector's fault or the nozzle's, and how big to make the nozzle for a given job.`,
    },
    {
      kind: "intuition",
      title: "The chamber makes hot gas; the nozzle turns it into thrust",
      body: md`The combustion chamber's job is to produce a lot of hot, light gas. How well it does that is captured by one velocity, $c^*$: the chamber pressure it can hold up per unit of propellant flow through a given throat. Hot, low-molar-mass gas pushes harder and flows through the choked throat faster, so $c^*$ rises with $\sqrt{T_c/\mathcal M}$. The nozzle shape plays no part in it.

The nozzle's job is to convert that pressure into momentum. Its contribution is a pure number, the thrust coefficient $C_F$: how much thrust you get per unit of chamber pressure times throat area. A longer diverging section expands the gas further and speeds it up, but the exit area also feels the outside air pushing back. While the exhaust is still above the ambient pressure, extra length helps; once it is below, extra length hurts. So the best nozzle is the one whose exit pressure matches the ambient pressure, and since the ambient pressure falls as the rocket climbs, no fixed nozzle can be best all the way up.`,
      question: {
        type: "choice",
        prompt: "An engine's injector is improved so that combustion is more complete. Which factor of I_sp = c*·C_F/g₀ improves?",
        options: ["c*", "C_F", "Both equally", "Neither: I_sp is fixed by the propellants"],
        explanation: "c* depends on what happens in the chamber (temperature, molar mass, completeness of combustion). C_F depends on γ, the nozzle's expansion ratio and the ambient pressure.",
      },
    },
    {
      kind: "formal",
      title: "Characteristic velocity, thrust coefficient and optimum expansion",
      body: md`Model the exhaust as a calorically perfect gas with constant $\gamma$ and molar mass $\mathcal M$ expanding isentropically (frozen composition) from the chamber, where $p_c$ and $T_c$ are stagnation values, through a choked throat of area $A_t$.

**Characteristic velocity.** The choked mass flow is $\dot m = p_cA_t\,\Gamma/\sqrt{RT_c}$ with
$$\Gamma = \sqrt{\gamma}\left(\frac{2}{\gamma+1}\right)^{\frac{\gamma+1}{2(\gamma-1)}},\qquad c^* \equiv \frac{p_cA_t}{\dot m} = \frac{\sqrt{RT_c}}{\Gamma},\quad R = \frac{R_u}{\mathcal M}.$$
$\Gamma = 0.6485$ for $\gamma = 1.2$ and $0.6847$ for $\gamma = 1.4$. Typical $c^*$: about 1500 m/s for solids, 1780 m/s for kerosene–oxygen, 2300 m/s for hydrogen–oxygen. Measured $c^* = p_cA_t/\dot m$ over the ideal value is the **$c^*$ efficiency**, a check on the injector and combustion.

**Thrust coefficient.** With the momentum and pressure thrust from [[rocket-propulsion]], $F = \dot mv_e + (p_e - p_a)A_e \equiv C_Fp_cA_t$, where
$$C_F = \sqrt{\frac{2\gamma^2}{\gamma-1}\left(\frac{2}{\gamma+1}\right)^{\frac{\gamma+1}{\gamma-1}}\left[1 - \left(\frac{p_e}{p_c}\right)^{\frac{\gamma-1}{\gamma}}\right]} + \frac{p_e - p_a}{p_c}\,\frac{A_e}{A_t}.$$
$p_e/p_c$ follows from the expansion ratio $\varepsilon = A_e/A_t$ through the area–Mach relation (with the products' $\gamma$, not air's). $C_F$ is typically 1.3 to 2; even infinite expansion into vacuum gives only $C_F = 2.17$ for $\gamma = 1.22$.

**Specific impulse** separates neatly:
$$I_{sp} = \frac{F}{\dot mg_0} = \frac{c^*C_F}{g_0},\qquad c = c^*C_F.$$

**Optimum expansion.** Extending the nozzle by $dA$ adds thrust $(p - p_a)\,dA$, so thrust at a given ambient pressure is greatest when $p_e = p_a$: the nozzle is **matched** there. A nozzle with $p_e > p_a$ is **under-expanded** (it could have used more area); with $p_e < p_a$ it is **over-expanded** and the pressure term is negative. Strongly over-expanded nozzles separate from the wall, roughly once $p_e$ falls below about 0.25 to 0.4 of $p_a$ (Summerfield's criterion), which the ideal formula does not describe.

**Altitude.** For a fixed engine only the $-p_aA_e$ term changes with altitude, so thrust rises by $p_{a,SL}A_e$ from sea level to vacuum. Vacuum engines use large expansion ratios (40 to 200); sea-level engines are limited by over-expansion at lift-off. Altitude-compensating ideas (extendable nozzles, dual-bell nozzles, aerospikes) try to stay close to matched all the way up.`,
    },
    {
      kind: "visualize",
      title: "Rocket performance calculator",
      simId: "rocket-nozzle-performance-calc",
      params: { Tc: 3500, molar: 22, gamma: 1.22, pc: 7, eps: 16, alt: 0 },
      intro: md`Choose chamber conditions, the nozzle's expansion ratio and the altitude. The left plot shows $C_F$ against expansion ratio at the current ambient pressure and in vacuum; the right plot shows $I_{sp}$ against altitude for your nozzle and for an ideal nozzle that is always matched.`,
      prediction: {
        type: "choice",
        prompt: "With ε = 16 and p_c = 7 MPa (exit pressure about 45 kPa), the nozzle at sea level is:",
        options: ["Over-expanded: p_e is below 101 kPa, so a smaller nozzle (ε ≈ 8.6) would give more sea-level thrust", "Matched", "Under-expanded: a larger nozzle would help at sea level", "Not choked"],
        explanation: "p_e ≈ 44.5 kPa < 101.3 kPa. The sea-level optimum, where p_e = p_a, is ε ≈ 8.6 with C_F = 1.588 against 1.551 for ε = 16. But ε = 16 does better at altitude and in vacuum.",
      },
      explore: md`Move the altitude slider: the specific impulse of your fixed nozzle climbs toward its vacuum value, and touches the always-matched envelope at exactly one altitude, where $p_e = p_a$. Increase ε to vacuum-engine values (60 to 100) at sea level and watch the Summerfield warning appear. Lower the molar mass to hydrogen–oxygen values (about 13 g/mol) and see $c^*$ and $I_{sp}$ rise by $\sqrt{22/13} \approx 1.3$ while $C_F$ is unchanged. Raise $\gamma$ toward 1.3: $c^*$ hardly moves, but the vacuum $C_F$ falls.`,
    },
    {
      kind: "worked",
      title: "Worked example: a kerosene–oxygen first-stage engine",
      problem: md`An engine runs at $p_c = 7$ MPa, $T_c = 3500$ K, with products of $\mathcal M = 22$ g/mol and $\gamma = 1.22$. Its throat area is 0.05 m² and its expansion ratio 16. Find $c^*$, the mass flow, and the thrust and specific impulse at sea level and in vacuum. What expansion ratio would be best at sea level?`,
      steps: [
        { label: "Characteristic velocity", body: md`$R = 8314/22 = 377.9$ J/(kg·K), $\Gamma(1.22) = ${fmt(vandenkerckhove(WE.g), 4)}$, so $c^* = \sqrt{377.9\times3500}/${fmt(vandenkerckhove(WE.g), 4)} = ${fmt(weCs, 4)}$ m/s and $\dot m = p_cA_t/c^* = 7\times10^6\times0.05/${fmt(weCs, 4)} = ${fmt((WE.pc * 1e6 * WE.At) / weCs, 4)}$ kg/s.` },
        { label: "Exit conditions", body: md`The supersonic root of $A/A^* = 16$ with $\gamma = 1.22$ gives $p_e/p_c = ${fmt(wePe / (WE.pc * 1000), 3)}$, so $p_e = ${fmt(wePe, 3)}$ kPa: over-expanded at sea level, though above the separation threshold of roughly $0.3p_a$.` },
        { label: "Thrust coefficient", body: md`Momentum term ${fmt(weSl.momentum, 4)}. Pressure term at sea level: $(${fmt(wePe, 3)} - 101.3)/7000\times16 = ${fmt(weSl.cf - weSl.momentum, 3)}$, so $C_{F,SL} = ${fmt(weSl.cf, 4)}$. In vacuum: $+${fmt(weVac.cf - weVac.momentum, 3)}$, so $C_{F,vac} = ${fmt(weVac.cf, 4)}$.` },
        { label: "Thrust and specific impulse", body: md`$F = C_Fp_cA_t$: ${fmt((weSl.cf * WE.pc * 1e6 * WE.At) / 1000, 3)} kN at sea level, ${fmt((weVac.cf * WE.pc * 1e6 * WE.At) / 1000, 3)} kN in vacuum (the difference is $101.3\ \text{kPa}\times0.8\ \text{m}^2 = 81$ kN). $I_{sp} = c^*C_F/g_0$: ${fmt((weCs * weSl.cf) / 9.80665, 3)} s and ${fmt((weCs * weVac.cf) / 9.80665, 3)} s.` },
        { label: "Sea-level optimum", body: md`Matching $p_e = 101.3$ kPa ($p_c/p_e = 69.1$) needs $\varepsilon = ${fmt(weOpt, 3)}$, giving $C_{F,SL} = ${fmt(thrustCoefficient(weOpt, PA_SL / (WE.pc * 1000), WE.g).cf, 4)}$: 2.4% more sea-level thrust, but a lower vacuum $C_F$. First stages compromise toward a somewhat over-expanded nozzle because most of their burn is at altitude.` },
      ],
      takeaway: "I_sp = c*·C_F/g₀: the chamber (T_c, 𝓜, γ) sets c*, the nozzle (ε, γ) and the ambient pressure set C_F. Thrust is greatest when p_e = p_a, and climbing gains exactly p_a,SL·A_e of thrust.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "rn-cstar" },
    { kind: "independent", title: "On your own", templateIds: ["rn-cstar-efficiency", "rn-thrust-coefficient", "rn-optimum-expansion", "rn-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what the characteristic velocity and the thrust coefficient each measure, how they combine into specific impulse, why the best nozzle has its exit pressure equal to the ambient pressure, and what happens to a fixed engine's performance as it climbs.",
      keyIdeas: [
        "c* = p_cA_t/ṁ = √(RT_c)/Γ: chamber and combustion only",
        "C_F = momentum term + (p_e − p_a)A_e/(p_cA_t): nozzle and ambient",
        "I_sp = c*·C_F/g₀; F = C_Fp_cA_t",
        "Optimum when p_e = p_a: extra area adds (p − p_a)dA",
        "Over-expanded below p_a, under-expanded above; separation when strongly over-expanded",
        "Thrust rises by p_a,SL·A_e from sea level to vacuum",
      ],
      modelAnswer: md`The characteristic velocity $c^* = p_cA_t/\dot m = \sqrt{RT_c}/\Gamma$ measures how much chamber pressure a given propellant flow sustains through a choked throat; it depends only on the chamber (temperature, molar mass and $\gamma$ of the products, and how completely they burned), so a measured $c^*$ efficiency diagnoses the injector. The thrust coefficient $C_F = F/(p_cA_t)$ measures how well the nozzle turns that pressure into thrust: a momentum term that grows as the nozzle expands the gas to a lower exit pressure, plus the pressure term $(p_e - p_a)A_e/(p_cA_t)$. Specific impulse is their product, $I_{sp} = c^*C_F/g_0$. Because extending the nozzle adds $(p - p_a)dA$ of thrust, thrust is greatest when the exit pressure equals the ambient pressure; a nozzle with $p_e > p_a$ is under-expanded, one with $p_e < p_a$ is over-expanded and pays a negative pressure term, and if strongly over-expanded its flow separates from the wall. As a fixed engine climbs, only the $-p_aA_e$ term changes, so its thrust rises by $p_{a,SL}A_e$ and its specific impulse rises toward the vacuum value. That is why upper-stage engines, which never fire at sea level, use much larger expansion ratios.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Engine test programmes report $c^*$ efficiency and $C_F$ efficiency separately, to tell injector problems from nozzle problems.
- The Space Shuttle main engine, the RS-25, was a sea-level-started engine with $\varepsilon = 69$, only possible because its very high chamber pressure (about 20 MPa) kept the exit pressure high enough to avoid separation at lift-off.
- Real performance codes replace constant $\gamma$ and frozen composition with equilibrium or finite-rate chemistry in the nozzle: recombination as the gas cools releases energy and raises $I_{sp}$ a little above the frozen estimate.
- Nozzle contours are designed with the method of characteristics ([[oblique-shocks-expansion|Prandtl–Meyer expansion]] generalised) to turn the flow axial with little loss; bell nozzles shorten the ideal contour to save mass.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["rn-isp-altitude", "rn-optimum-expansion", "rn-upper-stage", "rn-thrust-coefficient"], count: 3, pass: 2 / 3 },
  ],
};
