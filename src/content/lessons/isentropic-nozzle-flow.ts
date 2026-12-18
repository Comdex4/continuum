import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { areaRatio, machFromArea, isenP, normalShock, solveNozzle } from "@/components/sims/gas";
import { bisect } from "@/components/sims/gasdyn";

const md = String.raw;

/** Gas constant of air, J/(kg·K). */
const R_AIR = 287;
const G = 1.4;
/** Choked mass-flow parameter for air: ṁ√T₀/(p₀A*) = √(γ/R)(2/(γ+1))^((γ+1)/(2(γ−1))), in s·√K/m. */
const FLOW_PARAM = Math.sqrt(G / R_AIR) * (2 / (G + 1)) ** ((G + 1) / (2 * (G - 1)));

export const templates: ProblemTemplate[] = [
  {
    id: "inf-area-mach",
    conceptId: "isentropic-nozzle-flow",
    kind: "standard",
    difficulty: 2,
    context: "design exit Mach number from the area ratio",
    alsoExercises: ["root-finding"],
    generate(rng) {
      const ratio = rng.pick([1.5, 2, 2.5, 3, 4, 5]);
      const ans = machFromArea(ratio, true);
      const sub = machFromArea(ratio, false);
      return {
        prompt: md`A converging–diverging nozzle for air ($\gamma = 1.4$) has an exit area ${ratio} times its throat area. When it runs at its design condition (supersonic all the way to the exit, no shocks), what is the exit Mach number?`,
        answerLabel: "M_e =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [
          md`Choked at the throat, so the throat is the sonic area: $A^* = A_t$ and $A_e/A^* = ${ratio}$.`,
          md`Solve $\dfrac{A}{A^*} = \dfrac{1}{M}\left[\dfrac{2}{\gamma+1}\left(1 + \dfrac{\gamma-1}{2}M^2\right)\right]^{\frac{\gamma+1}{2(\gamma-1)}}$ for $M > 1$: try values, or bisect between 1 and 5.`,
        ],
        solution: [
          md`With $\gamma = 1.4$ the relation is $A/A^* = \dfrac{1}{M}\left(\dfrac{1 + 0.2M^2}{1.2}\right)^{3}$.`,
          md`It has two roots for $A/A^* = ${ratio}$: $M = ${fmt(sub, 4)}$ (subsonic) and $M = ${fmt(ans, 4)}$ (supersonic). Check: $A/A^*(${fmt(ans, 4)}) = ${fmt(areaRatio(ans), 4)}$.`,
          md`At the design condition the diverging section accelerates the flow, so $M_e = ${fmt(ans, 4)}$.`,
        ],
        misconceptions: [
          { value: sub, errorType: "conceptual" as const, message: "That is the subsonic root: the nozzle choked but decelerated the flow again (a venturi). At the design condition the flow stays supersonic in the diverging part." },
          { value: ratio, errorType: "conceptual" as const, message: "Mach number is not proportional to area. Solve the area–Mach relation for the supersonic root." },
        ],
      };
    },
  },
  {
    id: "inf-mass-flow",
    conceptId: "isentropic-nozzle-flow",
    kind: "standard",
    difficulty: 2,
    context: "maximum (choked) mass flow through a throat",
    alsoExercises: ["ideal-gas"],
    generate(rng) {
      const p0 = rng.pick([200, 350, 500, 800, 1200]);
      const T0 = rng.pick([288, 300, 400, 600, 900]);
      const Acm = rng.pick([2, 5, 8, 12, 20]);
      const A = Acm * 1e-4;
      const ans = (FLOW_PARAM * p0 * 1000 * A) / Math.sqrt(T0);
      const rho0 = (p0 * 1000) / (R_AIR * T0);
      const a0 = Math.sqrt(G * R_AIR * T0);
      return {
        prompt: md`Air is supplied from a reservoir at ${p0} kPa and ${T0} K to a nozzle whose throat area is ${Acm} cm². The back pressure is low enough that the throat is choked. What mass flow rate passes through the nozzle?`,
        answerLabel: "ṁ =",
        answer: { type: "numeric", value: ans, unit: "kg/s", relTol: 0.01 },
        hints: [
          md`At a choked throat $M = 1$: $\dot m = \rho^* V^* A_t$ with $T^* = T_0/1.2$, $\rho^* = 0.6339\,\rho_0$ and $V^* = a^* = \sqrt{\gamma R T^*}$.`,
          md`All of this collapses to $\dot m = \dfrac{p_0A_t}{\sqrt{T_0}}\sqrt{\dfrac{\gamma}{R}}\left(\dfrac{2}{\gamma+1}\right)^{\frac{\gamma+1}{2(\gamma-1)}} = 0.04042\,\dfrac{p_0A_t}{\sqrt{T_0}}$ for air (SI units).`,
        ],
        solution: [
          md`Reservoir density $\rho_0 = p_0/(RT_0) = ${fmt(rho0, 4)}$ kg/m³; at the throat $\rho^* = 0.6339\rho_0 = ${fmt(0.6339 * rho0, 4)}$ kg/m³.`,
          md`$T^* = ${T0}/1.2 = ${fmt(T0 / 1.2, 4)}$ K, so $V^* = \sqrt{1.4\times287\times${fmt(T0 / 1.2, 4)}} = ${fmt(Math.sqrt(G * R_AIR * T0 / 1.2), 4)}$ m/s.`,
          md`$\dot m = \rho^*V^*A_t = ${fmt(ans, 4)}$ kg/s. Equivalently $0.04042\times${p0 * 1000}\times${fmt(A, 3)}/\sqrt{${T0}} = ${fmt(ans, 4)}$ kg/s.`,
          "Lowering the back pressure further cannot raise this: once the throat is sonic, no signal from downstream reaches the reservoir. Only p₀, T₀ or the throat area can change it.",
        ],
        misconceptions: [
          { value: rho0 * a0 * A, errorType: "conceptual" as const, message: "At the throat the gas has already expanded and cooled: use ρ* = 0.634ρ₀ and a* = 0.913a₀, not the reservoir density and sound speed." },
          { value: ans * Math.sqrt(T0), errorType: "algebraic" as const, message: "The mass flow scales with p₀/√T₀: divide by the square root of the stagnation temperature." },
        ],
      };
    },
  },
  {
    id: "inf-design-pressure",
    conceptId: "isentropic-nozzle-flow",
    kind: "standard",
    difficulty: 2,
    context: "back pressure for the design condition",
    generate(rng) {
      const ratio = rng.pick([1.5, 2, 2.5, 3, 4]);
      const p0 = rng.pick([300, 500, 700, 1000]);
      const Me = machFromArea(ratio, true);
      const ans = p0 * isenP(Me);
      const sub = p0 * isenP(machFromArea(ratio, false));
      return {
        prompt: md`A converging–diverging nozzle with exit-to-throat area ratio ${ratio} is fed with air at a stagnation pressure of ${p0} kPa. At what back pressure does it run at its design condition, with the exit pressure equal to the back pressure and no shocks or expansion waves outside?`,
        answerLabel: "p_b =",
        answer: { type: "numeric", value: ans, unit: "kPa", relTol: 0.01 },
        hints: [
          md`Find the supersonic exit Mach number from $A_e/A^* = ${ratio}$.`,
          md`Then $p_e/p_0 = \left(1 + 0.2M_e^2\right)^{-3.5}$, and at the design condition $p_b = p_e$.`,
        ],
        solution: [
          md`Supersonic root of the area–Mach relation: $M_e = ${fmt(Me, 4)}$.`,
          md`$p_e/p_0 = (1 + 0.2\times${fmt(Me * Me, 4)})^{-3.5} = ${fmt(isenP(Me), 4)}$.`,
          md`$p_b = p_e = ${fmt(ans, 4)}$ kPa.`,
          md`For comparison, the nozzle first chokes when $p_b$ falls to ${fmt(sub, 4)} kPa (the subsonic root). Between those two values the flow inside cannot be shock-free.`,
        ],
        misconceptions: [
          { value: sub, errorType: "conceptual" as const, message: "That back pressure only just chokes the throat; the flow then decelerates subsonically in the diverging part. The design condition uses the supersonic root." },
          { value: 0.5283 * p0, errorType: "conceptual" as const, message: "0.528p₀ is the pressure at the sonic throat, not at the exit. Use the exit Mach number." },
        ],
      };
    },
  },
  {
    id: "inf-shock-at-exit",
    conceptId: "isentropic-nozzle-flow",
    kind: "standard",
    difficulty: 3,
    context: "back pressure that holds a normal shock at the exit plane",
    alsoExercises: ["shock-waves"],
    generate(rng) {
      const ratio = rng.pick([1.5, 2, 2.5, 3, 4]);
      const p0 = rng.pick([300, 500, 700, 1000]);
      const Me = machFromArea(ratio, true);
      const pe = p0 * isenP(Me);
      const jump = normalShock(Me).p;
      const ans = pe * jump;
      return {
        prompt: md`Air at a stagnation pressure of ${p0} kPa flows through a converging–diverging nozzle with $A_e/A_t = ${ratio}$. At what back pressure does a normal shock stand exactly at the exit plane? ($\gamma = 1.4$)`,
        answerLabel: "p_b =",
        answer: { type: "numeric", value: ans, unit: "kPa", relTol: 0.01 },
        hints: [
          md`Upstream of the shock the flow is the design flow: find $M_e$ and $p_e$ from the area ratio.`,
          md`The back pressure equals the pressure just behind the shock: $p_2/p_1 = 1 + \dfrac{2\gamma}{\gamma+1}(M_1^2 - 1)$.`,
        ],
        solution: [
          md`Supersonic exit flow: $M_e = ${fmt(Me, 4)}$, $p_e = ${p0}\times${fmt(isenP(Me), 4)} = ${fmt(pe, 4)}$ kPa.`,
          md`Normal shock at $M_1 = ${fmt(Me, 4)}$: $p_2/p_1 = 1 + 1.1667\times(${fmt(Me * Me, 4)} - 1) = ${fmt(jump, 4)}$.`,
          md`$p_b = ${fmt(pe, 4)}\times${fmt(jump, 4)} = ${fmt(ans, 4)}$ kPa. Between this and the design pressure ${fmt(pe, 4)} kPa the nozzle is over-expanded, with oblique shocks in the jet outside.`,
        ],
        misconceptions: [
          { value: pe, errorType: "conceptual" as const, message: "That is the design back pressure. A normal shock at the exit raises the pressure by the shock ratio p₂/p₁." },
          { value: p0 * isenP(machFromArea(ratio, false)), errorType: "conceptual" as const, message: "That back pressure is the one that first chokes the throat, with fully subsonic flow downstream; a shock appears only below it." },
        ],
      };
    },
  },
  {
    id: "inf-shock-position",
    conceptId: "isentropic-nozzle-flow",
    kind: "standard",
    difficulty: 4,
    context: "locating a normal shock in the diverging section",
    alsoExercises: ["shock-waves", "root-finding"],
    generate(rng) {
      const ratio = rng.pick([2, 2.5, 3]);
      const frac = rng.pick([0.25, 0.4, 0.55]);
      const s0 = solveNozzle(ratio, 0.5);
      const pb = Math.round((s0.p2 + frac * (s0.p1 - s0.p2)) * 1000) / 1000;
      const k = pb * ratio;
      const Me = bisect((M) => isenP(M) * areaRatio(M) - k, 1e-6, 1);
      const p0ratio = pb / isenP(Me);
      const Ms = bisect((M) => normalShock(M).p0 - p0ratio, 1, 20);
      const ans = areaRatio(Ms);
      return {
        prompt: md`A converging–diverging nozzle with $A_e/A_t = ${ratio}$ discharges air into a back pressure of ${pb} times the reservoir stagnation pressure. A normal shock stands in the diverging section. Find the area ratio $A_s/A_t$ at which it stands. ($\gamma = 1.4$)`,
        answerLabel: "A_s/A_t =",
        answer: { type: "numeric", value: ans, relTol: 0.015 },
        hints: [
          md`Mass is conserved and the flow after the shock is isentropic, so $p_{01}A_t = p_{0e}A_e^*$. That gives $\dfrac{p_eA_e}{p_{01}A_t} = \dfrac{p_e}{p_{0e}}\dfrac{A_e}{A_e^*}$, a function of the exit Mach number alone.`,
          md`Solve $\dfrac{p_e}{p_{0e}}\dfrac{A_e}{A_e^*}(M_e) = ${fmt(k, 4)}$ for subsonic $M_e$; then $p_{0e}/p_{01} = (p_b/p_{01})/(p_e/p_{0e})$ is the shock's stagnation-pressure ratio.`,
          md`Find the shock Mach number $M_s$ with that $p_{02}/p_{01}$, and $A_s/A_t = A/A^*(M_s)$ because the flow upstream of the shock is isentropic from the sonic throat.`,
        ],
        solution: [
          md`Exit plane: $p_e = p_b$, so $\dfrac{p_eA_e}{p_{01}A_t} = ${pb}\times${ratio} = ${fmt(k, 4)}$. Solving $\left(1 + 0.2M_e^2\right)^{-3.5}\cdot A/A^*(M_e) = ${fmt(k, 4)}$ on the subsonic branch gives $M_e = ${fmt(Me, 4)}$.`,
          md`$p_e/p_{0e} = ${fmt(isenP(Me), 4)}$, so $p_{0e}/p_{01} = ${pb}/${fmt(isenP(Me), 4)} = ${fmt(p0ratio, 4)}$: the shock destroyed ${fmt(100 * (1 - p0ratio), 3)}% of the stagnation pressure.`,
          md`A normal shock with $p_{02}/p_{01} = ${fmt(p0ratio, 4)}$ has $M_s = ${fmt(Ms, 4)}$ (bisect the normal-shock table).`,
          md`Upstream of the shock the supersonic isentropic flow from the throat has $A_s/A_t = A/A^*(${fmt(Ms, 4)}) = ${fmt(ans, 4)}$.`,
        ],
        misconceptions: [
          { value: ratio, errorType: "assumption" as const, message: "The shock is not at the exit: at this back pressure it sits inside the diverging section. Find where from the stagnation-pressure loss." },
        ],
      };
    },
  },
  {
    id: "inf-concept",
    conceptId: "isentropic-nozzle-flow",
    kind: "conceptual",
    difficulty: 2,
    context: "how converging–diverging nozzles behave",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A converging–diverging nozzle is already choked. The back pressure is lowered further. The mass flow rate:",
          options: ["Stays the same: the sonic throat isolates the reservoir from downstream changes", "Increases, because the pressure difference is larger", "Decreases, because a shock forms", "Increases until the design back pressure is reached"],
          fb: ["Right. Pressure signals travel at the speed of sound relative to the gas, and at the throat the gas moves at exactly that speed, so news of the lower back pressure cannot travel upstream past it.", "That holds only before choking. After it, ṁ = 0.0404p₀A_t/√T₀ for air, independent of p_b.", "Shocks in the diverging section are downstream of the throat; they don't change the mass flow.", "The mass flow reaches its maximum at the first critical back pressure and then stays there."],
        },
        {
          prompt: "In supersonic flow, a diverging duct makes the flow:",
          options: ["Accelerate, because density falls faster than velocity rises", "Decelerate, as in a subsonic diffuser", "Keep a constant speed", "Become subsonic"],
          fb: ["Right. dA/A = (M² − 1)dV/V: for M > 1 area and velocity rise together, because the gas expands so much that a larger area is needed to pass the same mass.", "That is subsonic behaviour (M < 1, where dA and dV have opposite signs).", "Only at M = 1 can the area be stationary (dA = 0), which is why the sonic point is at the throat.", "Supersonic flow can only become subsonic through a shock, not by the area change alone."],
        },
        {
          prompt: "A rocket nozzle is over-expanded at sea level. That means:",
          options: ["Its exit pressure is below the ambient pressure, so oblique shocks in the plume raise the jet's pressure", "Its exit pressure is above the ambient pressure", "The nozzle is not choked", "A normal shock must be standing at the throat"],
          fb: ["Right. The nozzle expanded the gas past ambient pressure; the atmosphere recompresses the jet through oblique shocks (shock diamonds), and strongly over-expanded nozzles may separate.", "That is under-expansion: the jet keeps expanding outside through expansion fans.", "Over- and under-expansion both describe choked nozzles with supersonic exits.", "A normal shock can never stand at the throat, where M = 1 and the shock strength is zero."],
        },
        {
          prompt: "Why does a normal shock in the diverging section move toward the exit as the back pressure is lowered?",
          options: ["A shock further downstream is stronger, loses more stagnation pressure, and so leaves the lower exit pressure the back pressure now demands", "Lower back pressure pushes the shock downstream mechanically", "The mass flow rises and carries the shock along", "The shock weakens as it moves downstream"],
          fb: ["Right. The shock stands where its stagnation-pressure loss makes the subsonic flow behind it leave the exit at exactly p_b. Lower p_b needs a bigger loss, so a higher shock Mach number, so a larger area.", "The shock position follows from the conservation laws, not from a push.", "The mass flow is fixed once the throat is choked.", "The Mach number ahead of it grows with area, so the shock strengthens as it moves downstream."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about where M = 1 sits, which way information can travel, and the area–velocity relation dA/A = (M² − 1)dV/V."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "inf-blowdown-tunnel",
    conceptId: "isentropic-nozzle-flow",
    kind: "transfer",
    difficulty: 4,
    context: "run time of a blowdown supersonic wind tunnel",
    alsoExercises: ["ideal-gas", "compressible-flow"],
    generate(rng) {
      const M = rng.pick([1.5, 2, 2.5, 3]);
      const Ats = rng.pick([0.01, 0.02, 0.04]);
      const p0 = rng.pick([300, 500, 700]);
      const V = rng.pick([20, 40, 80]);
      const pi = rng.pick([1500, 2000, 3000]);
      const T0 = 290;
      const ratio = areaRatio(M);
      const At = Ats / ratio;
      const mdot = (FLOW_PARAM * p0 * 1000 * At) / Math.sqrt(T0);
      const dm = (V * (pi - p0) * 1000) / (R_AIR * T0);
      const ans = dm / mdot;
      return {
        prompt: md`A blowdown wind tunnel has a Mach ${M} test section of ${Ats} m². A regulator holds the stagnation pressure at ${p0} kPa and the stagnation temperature is ${T0} K. Air comes from a ${V} m³ tank charged to ${pi} kPa, which stays at ${T0} K (a heat-storage matrix keeps it isothermal). The run ends when the tank pressure falls to ${p0} kPa. How long is a run?`,
        answerLabel: "t =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.015 },
        hints: [
          md`The test section is the nozzle exit at design: the throat area is $A_t = A_{ts}/(A/A^*)$ at $M = ${M}$.`,
          md`Choked mass flow: $\dot m = 0.04042\,p_0A_t/\sqrt{T_0}$ for air. Usable mass in the tank (ideal gas, constant $T$): $\Delta m = V(p_i - p_0)/(RT_0)$.`,
        ],
        solution: [
          md`$A/A^*(${M}) = ${fmt(ratio, 4)}$, so $A_t = ${Ats}/${fmt(ratio, 4)} = ${fmt(At, 4)}$ m².`,
          md`$\dot m = 0.04042\times${p0 * 1000}\times${fmt(At, 4)}/\sqrt{${T0}} = ${fmt(mdot, 4)}$ kg/s.`,
          md`Usable air: $\Delta m = ${V}\times(${pi} - ${p0})\times10^3/(287\times${T0}) = ${fmt(dm, 4)}$ kg.`,
          md`Run time $t = \Delta m/\dot m = ${fmt(ans, 4)}$ s. Higher Mach numbers run longer from the same tank because their throats, and so their mass flows, are smaller.`,
        ],
        misconceptions: [
          { value: dm / (mdot * ratio), errorType: "conceptual" as const, message: "The mass flow is set by the sonic throat, not the test-section area: A_t = A_ts/(A/A*)." },
          { value: (V * pi * 1000) / (R_AIR * T0) / mdot, errorType: "assumption" as const, message: "The tank cannot be emptied: the run ends when its pressure falls to the regulated stagnation pressure, so only V(p_i − p₀)/(RT) is usable." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "isentropic-nozzle-flow",
  minutes: 55,
  objective: "Use the area–Mach relation to find Mach numbers and choked mass flow in a converging–diverging nozzle, classify its operation from the back pressure, and locate a normal shock in the diverging section.",
  stages: [
    {
      kind: "motivation",
      title: "One nozzle, five different flows",
      body: md`The same converging–diverging nozzle can behave as a gentle venturi, a choked flow meter, a supersonic wind tunnel or a rocket nozzle with a shock inside it, depending only on the pressure it discharges into. Engineers who test rocket engines at sea level see flow separation and shock diamonds; designers of supersonic wind tunnels must make sure the shock is swallowed. In [[compressible-flow]] you met the area–Mach relation and the idea of choking. This lesson puts them to work: how much gas a nozzle can pass, which flow it settles into for a given back pressure, and where a [[shock-waves|normal shock]] stands when the back pressure is too high for shock-free supersonic flow.`,
    },
    {
      kind: "intuition",
      title: "Lowering the back pressure, step by step",
      body: md`Start with the back pressure equal to the reservoir pressure: nothing moves. Lower it a little and air flows subsonically, fastest at the throat, slowing again in the diverging part: a venturi. Lower it more and the throat reaches Mach 1. Now the throat is **choked**: pressure signals travel at the local sound speed relative to the gas, and at the throat the gas is moving downstream at exactly that speed, so the reservoir can no longer "hear" the back pressure. The mass flow is as large as it will ever be.

Below that, the diverging section *accelerates* the flow supersonically, because in supersonic flow the gas expands so fast that it needs more area to pass the same mass. But a fully supersonic exit has a very low pressure. If the back pressure is higher than that, the flow cannot simply arrive at it: a normal shock forms, jumps the flow to subsonic, and the subsonic flow behind it then decelerates and recompresses to the back pressure. As the back pressure falls the shock moves downstream, reaches the exit, and moves out into the jet as oblique shocks (over-expanded). At one back pressure the exit pressure matches exactly (design). Below that the jet expands further outside the nozzle through expansion fans (under-expanded).`,
      question: {
        type: "choice",
        prompt: "A choked nozzle's back pressure is reduced from the value that first chokes it to the design value. What happens to the mass flow?",
        options: ["It doesn't change", "It rises steadily", "It rises until the shock leaves the nozzle", "It falls, because shocks waste energy"],
        explanation: "Once the throat is sonic the mass flow is fixed at ṁ = 0.0404p₀A_t/√T₀ for air. Everything downstream (shock position, exit pressure) changes, but the reservoir never finds out.",
      },
    },
    {
      kind: "formal",
      title: "Area–Mach relation, choked mass flow and the critical back pressures",
      body: md`**Area–velocity relation.** For steady, isentropic, quasi-one-dimensional flow, mass, momentum and energy combine into
$$\frac{dA}{A} = (M^2 - 1)\frac{dV}{V}.$$
Subsonic flow speeds up in a converging duct, supersonic flow in a diverging one, and $M = 1$ is only possible where $dA = 0$: at the throat.

**Area–Mach relation.** Measuring area against the sonic area $A^*$ (the throat, once choked),
$$\frac{A}{A^*} = \frac{1}{M}\left[\frac{2}{\gamma+1}\left(1 + \frac{\gamma-1}{2}M^2\right)\right]^{\frac{\gamma+1}{2(\gamma-1)}}.$$
Every $A/A^* > 1$ has a subsonic and a supersonic root: for air, $A/A^* = 1.6875$ at both $M = 0.372$ and $M = 2$. Finding the root is a one-variable [[root-finding]] problem; bisection on $[1, 5]$ or $[0, 1]$ always works.

**Choked mass flow.** With $M = 1$ at the throat,
$$\dot m_{max} = \frac{p_0A_t}{\sqrt{T_0}}\sqrt{\frac{\gamma}{R}}\left(\frac{2}{\gamma+1}\right)^{\frac{\gamma+1}{2(\gamma-1)}} = 0.04042\,\frac{p_0A_t}{\sqrt{T_0}}\ \text{(air, SI)}.$$
It depends only on the reservoir state and the throat area. At the throat $p^*/p_0 = 0.5283$ and $T^*/T_0 = 0.8333$.

**Operating regimes** for a nozzle of exit ratio $A_e/A_t$, as the back pressure $p_b$ falls:

| Back pressure | Flow |
|---|---|
| $p_1 < p_b < p_0$ | subsonic throughout (venturi), not choked |
| $p_b = p_1$ | choked, subsonic exit: $p_1 = p_0\,(p/p_0)$ at the subsonic root of $A_e/A^*$ |
| $p_2 < p_b < p_1$ | normal shock in the diverging section |
| $p_b = p_2$ | normal shock at the exit: $p_2 = p_3\times(p_2/p_1)_{shock}$ |
| $p_3 < p_b < p_2$ | over-expanded: oblique shocks outside |
| $p_b = p_3$ | design: $p_3 = p_0\,(p/p_0)$ at the supersonic root |
| $p_b < p_3$ | under-expanded: expansion fans outside |

**Shock in the nozzle.** Across the shock $T_0$ is unchanged but $p_0$ drops to $p_{02}$, so the sonic area for the flow behind it grows: $p_{01}A_t = p_{02}A_2^*$. Because the exit pressure is known ($p_e = p_b$ for a subsonic exit),
$$\frac{p_eA_e}{p_{01}A_t} = \frac{p_e}{p_{0e}}\,\frac{A_e}{A_e^*}$$
is a function of $M_e$ alone. Solve it for $M_e$, read off $p_{0e}/p_{01}$, find the shock Mach number with that loss from the [[shock-waves|normal-shock relations]], and the shock stands where the supersonic flow reaches that Mach number.`,
    },
    {
      kind: "visualize",
      title: "Back pressure and the shock in the nozzle",
      simId: "nozzle",
      params: { Ae: 2, pb: 0.75 },
      intro: md`A converging–diverging nozzle with $A_e/A_t = 2$ discharging air into a back pressure of $0.75p_0$. The top panel shows the nozzle coloured by Mach number; below it are the pressure and Mach number along the axis.`,
      prediction: {
        type: "choice",
        prompt: "At p_b = 0.75p₀ (between the choking pressure 0.937p₀ and the exit-shock pressure 0.513p₀), where does the normal shock stand?",
        options: ["In the diverging section, before the exit (at A/A_t ≈ 1.4)", "At the throat", "At the exit plane", "There is no shock; the flow is subsonic everywhere"],
        explanation: "The back pressure lies between the first and second critical values, so a shock stands inside the diverging section. The worked example below finds it at A/A_t = 1.40, where the Mach number has reached 1.76.",
      },
      explore: md`Lower $p_b$ slowly and watch the shock move toward the exit while the mass-flow readout stays at 1. Find the second critical pressure, where the shock reaches the exit (about 0.513 here), then the design pressure (0.094), where the pressure curve meets the back-pressure line with no jump at all. Raise $p_b$ above 0.937: the throat unchokes and the mass flow falls. Then change $A_e/A_t$: a larger exit area makes the design pressure much lower and widens the range of back pressures with a shock inside.`,
    },
    {
      kind: "worked",
      title: "Worked example: where does the shock stand?",
      problem: md`A nozzle with $A_e/A_t = 2$ is supplied with air at $p_{01} = 500$ kPa and discharges into $p_b = 375$ kPa ($0.75p_{01}$). Classify the flow, locate the normal shock, and find the exit Mach number and the stagnation-pressure loss.`,
      steps: [
        { label: "Critical pressures", body: md`Roots of $A/A^* = 2$: $M = 0.306$ and $M = 2.197$. So $p_1 = 0.937p_0 = 469$ kPa (choking), $p_3 = 0.0939p_0 = 47$ kPa (design), and with $p_2/p_1 = 5.47$ for a shock at $M = 2.197$, $p_2 = 0.513p_0 = 257$ kPa. Since $257 < 375 < 469$ kPa, a normal shock stands inside the diverging section.` },
        { label: "Exit Mach number", body: md`$\dfrac{p_eA_e}{p_{01}A_t} = 0.75\times2 = 1.5 = \dfrac{p_e}{p_{0e}}\dfrac{A_e}{A_e^*}$. Trying values on the subsonic branch, $M_e = 0.380$ gives $0.9050\times1.6575 = 1.500$. So $M_e = 0.380$.` },
        { label: "Stagnation-pressure loss", body: md`$p_{0e} = p_e/0.9050 = 375/0.9050 = 414$ kPa, so $p_{02}/p_{01} = 0.829$: the shock destroyed 17% of the stagnation pressure.` },
        { label: "Shock position", body: md`A normal shock with $p_{02}/p_{01} = 0.829$ has $M_s = 1.763$ (then $M_2 = 0.625$ and $p_2/p_1 = 3.46$). Upstream the supersonic flow from the throat reaches $M = 1.763$ where $A/A_t = A/A^*(1.763) = 1.400$. The shock stands at 70% of the exit area.` },
        { label: "Check", body: md`Behind the shock, $A_2^* = A_t/0.829 = 1.207A_t$, so at the exit $A_e/A_2^* = 2/1.207 = 1.657$, whose subsonic root is $M = 0.380$, the exit Mach number found above.` },
      ],
      takeaway: "Use the exit pressure to get the exit Mach number from p_eA_e/(p₀₁A_t), then the stagnation-pressure loss, then the shock Mach number and its area. The sonic area grows across a shock in proportion to the stagnation-pressure loss.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "inf-design-pressure" },
    { kind: "independent", title: "On your own", templateIds: ["inf-area-mach", "inf-mass-flow", "inf-shock-at-exit", "inf-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why a converging–diverging nozzle chokes, what sets its maximum mass flow, and how its flow changes as the back pressure is lowered from the reservoir pressure to zero, including where a normal shock can stand.",
      keyIdeas: [
        "dA/A = (M² − 1)dV/V: M = 1 only at the throat",
        "Two roots of A/A* for every area ratio",
        "Choked: ṁ = 0.0404p₀A_t/√T₀ for air, independent of p_b",
        "Regimes: venturi, choked subsonic exit, shock inside, over-expanded, design, under-expanded",
        "Shock position from p₀ loss: p₀₁A_t = p₀₂A₂*",
        "Shock moves downstream and strengthens as p_b falls",
      ],
      modelAnswer: md`For quasi-one-dimensional isentropic flow $dA/A = (M^2 - 1)dV/V$, so subsonic flow accelerates in a converging duct and supersonic flow in a diverging one, and sonic flow is only possible at the throat. When the back pressure falls far enough the throat reaches $M = 1$ and chokes: disturbances can no longer travel upstream past it, so the mass flow stays at $\dot m = \sqrt{\gamma/R}\,(2/(\gamma+1))^{(\gamma+1)/(2(\gamma-1))}p_0A_t/\sqrt{T_0}$, set only by the reservoir and the throat. For each area ratio the area–Mach relation has a subsonic and a supersonic root, which give the choking back pressure $p_1$ and the design pressure $p_3$. Between them shock-free flow is impossible: a normal shock stands in the diverging section, at the position where its stagnation-pressure loss (which enlarges the sonic area behind it, $p_{01}A_t = p_{02}A_2^*$) lets the subsonic flow leave at exactly $p_b$. As $p_b$ falls the shock moves downstream and strengthens until it sits at the exit at $p_2$. Below that the nozzle is over-expanded with oblique shocks outside, at $p_3$ it runs at design, and below $p_3$ it is under-expanded with expansion fans in the jet.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Supersonic wind tunnels set the test-section Mach number by the area ratio alone, then need a second throat downstream to swallow the starting shock and recover pressure efficiently.
- Critical-flow venturis and sonic orifices meter gas flow precisely because a choked throat makes $\dot m$ depend only on $p_0$, $T_0$ and the throat area.
- Rocket nozzles are designed for a chosen ambient pressure; the thrust consequences of over- and under-expansion are taken up in [[rocket-nozzle-performance]].
- Real nozzles add boundary layers, which shrink the effective throat, and flow separation when strongly over-expanded; the quasi-one-dimensional model is the starting point that tells you which of those effects to worry about.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["inf-shock-at-exit", "inf-shock-position", "inf-blowdown-tunnel", "inf-mass-flow"], count: 3, pass: 2 / 3 },
  ],
};

