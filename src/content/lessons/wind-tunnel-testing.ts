import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { blockageFactor } from "@/components/sims/expfluids";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "wtunnel-contraction",
    conceptId: "wind-tunnel-testing",
    kind: "standard",
    difficulty: 1,
    context: "test-section speed from the contraction pressure drop",
    alsoExercises: ["bernoulli", "continuity-equation"],
    generate(rng) {
      const CR = rng.pick([4, 6, 7, 9]);
      const dp = rng.pick([150, 400, 900, 1500]);
      const rho = rng.pick([1.18, 1.2, 1.22]);
      const f = 1 - 1 / CR ** 2;
      const V = Math.sqrt((2 * dp) / (rho * f));
      return {
        prompt: md`A wind tunnel's contraction has an area ratio of ${CR}:1 between the settling chamber and the test section. Wall pressure taps show that the static pressure in the settling chamber is ${dp} Pa above that at the entrance to the test section. With $\rho = ${rho}$ kg/m³ and no losses in the contraction, what is the test-section speed?`,
        answerLabel: "V =",
        answer: { type: "numeric", value: V, unit: "m/s", relTol: 0.01 },
        hints: [
          md`Continuity: the settling-chamber speed is $V/${CR}$.`,
          md`Bernoulli: $\Delta p = \tfrac12\rho V^2\left(1 - 1/\text{CR}^2\right)$.`,
        ],
        solution: [
          md`$\Delta p = \tfrac12\rho\left(V^2 - (V/${CR})^2\right) = \tfrac12\rho V^2(1 - 1/${CR * CR})$.`,
          md`$V = \sqrt{\dfrac{2\times${dp}}{${rho}\times${fmt(f, 4)}}} = ${fmt(V, 3)}$ m/s.`,
          "Tunnels set their speed this way, with the contraction's pressure drop calibrated once against a pitot-static probe in the empty test section, because the probe itself would disturb the model.",
        ],
        misconceptions: [
          { value: Math.sqrt((2 * dp) / rho), errorType: "assumption", message: "The air in the settling chamber is slow but not still: include its dynamic pressure, the factor 1 − 1/CR²." },
          { value: Math.sqrt(dp / (rho * f)), errorType: "algebraic", message: "Dynamic pressure is ½ρV², so V = √(2Δp/(ρ(1 − 1/CR²)))." },
          { value: Math.sqrt((2 * dp) / (rho * (1 - 1 / CR))), errorType: "conceptual", message: "Velocity scales with the area ratio, so dynamic pressure scales with its square: 1 − 1/CR², not 1 − 1/CR." },
        ],
      };
    },
  },
  {
    id: "wtunnel-reynolds",
    conceptId: "wind-tunnel-testing",
    kind: "standard",
    difficulty: 2,
    context: "matching Reynolds number in a pressurised tunnel",
    alsoExercises: ["dimensional-analysis"],
    generate(rng) {
      const S = rng.pick([4, 5, 6]);
      const Vp = rng.pick([60, 70, 80]);
      const Vm = rng.pick([80, 100]);
      const pm = (S * Vp) / Vm;
      return {
        prompt: md`A 1:${S} scale model of a light aircraft must match the full-size Reynolds number at ${Vp} m/s in air at 1.0 bar. The tunnel reaches ${Vm} m/s and can be pressurised; its air is at the same temperature as in the full-size case. At what absolute pressure must the tunnel run?`,
        answerLabel: "p =",
        answer: { type: "numeric", value: pm, unit: "bar", relTol: 0.01 },
        hints: [
          md`$\text{Re} = \rho VL/\mu$, and $\mu$ depends on temperature, not pressure.`,
          md`At fixed temperature, $\rho \propto p$, so $p_m = p_p\,\dfrac{V_p}{V_m}\dfrac{L_p}{L_m}$.`,
        ],
        solution: [
          md`Equal Re with equal $\mu$: $\rho_mV_mL_m = \rho_pV_pL_p$, so $\rho_m/\rho_p = (V_p/V_m)(L_p/L_m) = (${Vp}/${Vm})\times${S} = ${fmt(pm, 3)}$.`,
          md`At the same temperature density is proportional to pressure: $p_m = ${fmt(pm, 3)}$ bar.`,
          md`Matching by speed alone would need ${S * Vp} m/s, a Mach number near ${fmt((S * Vp) / 340, 2)}, which would change the flow itself. That is why high-Reynolds-number tunnels are pressurised or cryogenic.`,
        ],
        misconceptions: [
          { value: Vp / Vm, errorType: "conceptual", message: "The model is also smaller: the length ratio enters Re as well as the speed ratio." },
          { value: (S * S * Vp) / Vm, errorType: "conceptual", message: "Re contains a length, not an area: the scale enters once." },
          { value: (S * Vm) / Vp, errorType: "algebraic", message: "The faster model flow needs less density, not more: the factor is V_p/V_m." },
        ],
      };
    },
  },
  {
    id: "wtunnel-maskell",
    conceptId: "wind-tunnel-testing",
    kind: "standard",
    difficulty: 2,
    context: "blockage correction for a bluff model",
    alsoExercises: ["lift-drag-coefficients"],
    generate(rng) {
      const c = rng.pick([
        { s: "a square flat plate held normal to the flow", cd: 1.17 },
        { s: "a model lorry", cd: 0.8 },
        { s: "a model of a tall building", cd: 1.1 },
        { s: "a model car", cd: 0.35 },
      ]);
      const S = rng.pick([0.04, 0.06, 0.09]);
      const C = rng.pick([1.2, 1.5, 2.0]);
      const q = rng.pick([150, 250, 400]);
      const F = Number((c.cd * blockageFactor(c.cd, S / C, true) * q * S).toPrecision(3));
      const cdu = F / (q * S);
      const k = blockageFactor(cdu, S / C, true);
      const cdc = cdu / k;
      return {
        prompt: md`In a closed test section of cross-section ${C} m², ${c.s} with frontal area ${S} m² is tested at a dynamic pressure of ${q} Pa, set from the empty-tunnel calibration. The balance reads a drag of ${F} N. Using Maskell's correction for bluff bodies, $q_c/q_u = 1 + \tfrac52 C_{D_u}S/C$, what is the corrected drag coefficient?`,
        answerLabel: "C_D =",
        answer: { type: "numeric", value: cdc, relTol: 0.01 },
        hints: [
          md`First $C_{D_u} = F/(q_uS)$, then the dynamic-pressure ratio.`,
          md`The model really felt $q_c > q_u$, so $C_{D_c} = F/(q_cS) = C_{D_u}/(q_c/q_u)$.`,
        ],
        solution: [
          md`$C_{D_u} = ${F}/(${q}\times${S}) = ${fmt(cdu, 4)}$; blockage $S/C = ${fmt((S / C) * 100, 3)}\%$.`,
          md`$q_c/q_u = 1 + 2.5\times${fmt(cdu, 4)}\times${fmt(S / C, 3)} = ${fmt(k, 4)}$.`,
          md`$C_{D_c} = ${fmt(cdu, 4)}/${fmt(k, 4)} = ${fmt(cdc, 4)}$, ${fmt((1 - 1 / k) * 100, 2)}% lower.`,
        ],
        misconceptions: [
          { value: cdu, errorType: "conceptual", message: "That is the uncorrected value. The walls speed up the flow around the model and its wake, so the true dynamic pressure is higher than q_u." },
          { value: cdu * k, errorType: "sign", message: "The correction lowers C_D: the model felt a higher dynamic pressure than q_u, so divide by q_c/q_u." },
          { value: cdu / blockageFactor(cdu, S / C, false), errorType: "assumption", message: "That is the wake-blockage term for streamlined bodies. A bluff body's large separated wake needs Maskell's factor of 5/2." },
        ],
      };
    },
  },
  {
    id: "wtunnel-budget",
    conceptId: "wind-tunnel-testing",
    kind: "standard",
    difficulty: 2,
    context: "uncertainty budget for a drag coefficient",
    alsoExercises: ["measurement-uncertainty"],
    generate(rng) {
      const uF = rng.pick([0.2, 0.3, 0.5]);
      const uV = rng.pick([0.3, 0.4, 0.5, 0.75]);
      const ud = rng.pick([0.1, 0.2, 0.3]);
      const u = Math.sqrt(uF ** 2 + (2 * uV) ** 2 + (2 * ud) ** 2);
      const parts = [
        { n: "force", v: uF },
        { n: "speed", v: 2 * uV },
        { n: "area", v: 2 * ud },
      ].sort((a, b) => b.v - a.v);
      return {
        prompt: md`The drag coefficient of a sphere is found from $C_D = F/(\tfrac12\rho V^2S)$ with $S = \pi d^2/4$. The balance force has a relative standard uncertainty of ${uF}%, the tunnel speed ${uV}%, and the diameter ${ud}%; take $\rho$ as exact and the errors as independent. What is the relative standard uncertainty of $C_D$, in per cent?`,
        answerLabel: "u(C_D)/C_D (%) =",
        answer: { type: "numeric", value: u, relTol: 0.01 },
        hints: [
          md`For a product of powers, relative uncertainties combine as $\sqrt{\sum (n_i\,u_i)^2}$, with $n_i$ the power.`,
          md`$C_D \propto F\,V^{-2}d^{-2}$: the speed and diameter uncertainties count twice.`,
        ],
        solution: [
          md`Terms: force ${uF}%, speed $2\times${uV} = ${fmt(2 * uV, 3)}$%, area $2\times${ud} = ${fmt(2 * ud, 3)}$%.`,
          md`$u = \sqrt{${uF}^2 + ${fmt(2 * uV, 3)}^2 + ${fmt(2 * ud, 3)}^2} = ${fmt(u, 3)}$%.`,
          `The largest term is the ${parts[0].n}: that is where better calibration pays off first, because the terms add in quadrature.`,
        ],
        misconceptions: [
          { value: Math.sqrt(uF ** 2 + uV ** 2 + ud ** 2), errorType: "conceptual", message: "V and d appear squared, so their relative uncertainties are doubled before combining." },
          { value: uF + 2 * uV + 2 * ud, errorType: "conceptual", message: "Independent errors add in quadrature, not linearly: they rarely all push the same way." },
          { value: Math.sqrt(uF ** 2 + uV ** 2 + (2 * ud) ** 2), errorType: "conceptual", message: "The dynamic pressure is ½ρV²: the speed uncertainty counts twice too." },
        ],
      };
    },
  },
  {
    id: "wtunnel-concept",
    conceptId: "wind-tunnel-testing",
    kind: "conceptual",
    difficulty: 2,
    context: "what the tunnel does to the measurement",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why are trip strips fitted near the leading edges of many wind-tunnel models?",
          options: ["At the model's lower Reynolds number the boundary layer would stay laminar further back than at full scale; the strip fixes transition where it would occur on the full-size vehicle", "To measure the skin friction", "To reduce the model's drag", "To stop the model vibrating"],
          fb: ["Right. Transition location controls skin friction and separation, so it has to be fixed when Re cannot be matched.", "Trips change the boundary layer; they don't measure it.", "A trip usually raises the drag; the point is to make it realistic.", "Vibration is controlled by stiffness and damping."],
        },
        {
          prompt: "In a closed test section, the walls make the measured drag of a bluff model:",
          options: ["Too high, because the walls confine the flow and speed it up around the model and its wake", "Too low, because the walls shelter the model", "Unchanged, as long as the speed is measured upstream", "Too high only for streamlined models"],
          fb: ["Right. That is blockage: the model feels a higher dynamic pressure than the one measured upstream.", "Confinement accelerates the flow around the model; it doesn't shelter it.", "The upstream speed is exactly what no longer describes the flow at the model.", "Bluff bodies, with their wide wakes, suffer most."],
        },
        {
          prompt: "To raise the Reynolds number of a small model without approaching the speed of sound, a tunnel can:",
          options: ["Pressurise the gas to raise its density, or cool it to cryogenic temperatures to raise density and lower viscosity", "Simply increase the speed until Re matches", "Use a smaller model", "Heat the gas"],
          fb: ["Right. Both raise ρ/μ without raising the speed.", "The speed needed is usually transonic or worse, which changes the flow.", "A smaller model lowers Re further.", "Heating lowers density and raises viscosity: Re falls."],
        },
        {
          prompt: "A six-component balance measures:",
          options: ["Three forces (drag, side force, lift) and three moments (roll, pitch, yaw)", "Six pressures on the model's surface", "The drag at six speeds", "Three velocity components and three turbulence intensities"],
          fb: ["Right. Calibration loads in every direction give the matrix that separates the six from their interactions.", "Pressures are measured with taps and scanners, not a balance.", "A balance measures loads at whatever speed is set.", "Velocities need probes or PIV."],
        },
        {
          prompt: "Why does a wind tunnel have a settling chamber with a honeycomb and screens upstream of a large contraction?",
          options: ["To straighten the flow and damp its turbulence while it is slow; the contraction then accelerates it, shrinking the remaining variations relative to the mean speed", "To raise the pressure in the test section", "To heat the flow", "To create turbulence that mimics the atmosphere"],
          fb: ["Right. Flow quality is set upstream: screens act where the flow is slow, and the contraction does the rest.", "The test section is at lower pressure than the settling chamber.", "Screens and honeycombs do not heat the flow measurably.", "Atmospheric turbulence is added deliberately with spires and roughness, downstream of the contraction."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Ask how the tunnel differs from the free flight or free stream you want to represent."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "wtunnel-cyclist",
    conceptId: "wind-tunnel-testing",
    kind: "transfer",
    difficulty: 3,
    context: "from a tunnel test to a rider's power",
    alsoExercises: ["work-energy", "lift-drag-coefficients"],
    generate(rng) {
      const T = rng.pick([
        { C: 8, s: "4.0 m × 2.0 m" },
        { C: 10, s: "4.0 m × 2.5 m" },
        { C: 12, s: "4.0 m × 3.0 m" },
      ]);
      const S = rng.pick([0.32, 0.36, 0.4]);
      const cd = rng.pick([0.6, 0.7, 0.8]);
      const Vt = rng.pick([12, 14, 15]);
      const Vr = rng.pick([10, 11, 12.5]);
      const rho = 1.2;
      const q = 0.5 * rho * Vt ** 2;
      const F = Number((cd * blockageFactor(cd, S / T.C, true) * q * S).toPrecision(3));
      const cdu = F / (q * S);
      const k = blockageFactor(cdu, S / T.C, true);
      const cdc = cdu / k;
      const P = 0.5 * rho * Vr ** 3 * cdc * S;
      return {
        prompt: md`A cyclist with a frontal area of ${S} m² is tested in a closed test section ${T.s} at ${Vt} m/s ($\rho = 1.2$ kg/m³), and the balance under the bike reads a drag of ${F} N. Correct for blockage with Maskell's $q_c/q_u = 1 + \tfrac52C_{D_u}S/C$, then find the power the rider needs to overcome air drag when riding at ${Vr} m/s through still air of the same density.`,
        answerLabel: "P =",
        answer: { type: "numeric", value: P, unit: "W", relTol: 0.01 },
        hints: [
          md`$C_{D_u} = F/(\tfrac12\rho V_t^2S)$; correct it; then the drag on the road is $\tfrac12\rho V_r^2C_DS$.`,
          md`Power is force times speed: $P = \tfrac12\rho V_r^3C_DS$.`,
        ],
        solution: [
          md`$q_u = \tfrac12\times1.2\times${Vt}^2 = ${fmt(q, 4)}$ Pa, so $C_{D_u} = ${F}/(${fmt(q, 4)}\times${S}) = ${fmt(cdu, 4)}$.`,
          md`$S/C = ${S}/${T.C} = ${fmt(S / T.C, 3)}$: $q_c/q_u = 1 + 2.5\times${fmt(cdu, 4)}\times${fmt(S / T.C, 3)} = ${fmt(k, 4)}$, so $C_D = ${fmt(cdc, 4)}$ and $C_DS = ${fmt(cdc * S, 3)}$ m².`,
          md`$P = \tfrac12\times1.2\times${Vr}^3\times${fmt(cdc * S, 3)} = ${fmt(P, 3)}$ W. Uncorrected, the estimate would be ${fmt(P * k, 3)} W. Rolling resistance and drivetrain losses come on top.`,
        ],
        misconceptions: [
          { value: P * k, errorType: "conceptual", message: "Correct for blockage first: the rider in the tunnel felt a higher dynamic pressure than the upstream value." },
          { value: F * Vr, errorType: "conceptual", message: "The measured force belongs to the tunnel speed. Drag scales with speed squared, so recompute it at the riding speed." },
          { value: 0.5 * rho * Vr ** 2 * cdc * S, errorType: "conceptual", message: "That is the drag force. Power is force times speed." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "wind-tunnel-testing",
  minutes: 50,
  objective: "Explain how a wind tunnel produces a controlled test flow, correct force measurements for blockage and wall interference, judge the effect of a Reynolds-number mismatch, and build the uncertainty budget of a measured coefficient.",
  stages: [
    {
      kind: "motivation",
      title: "The tunnel is not the sky",
      body: md`The Wright brothers built a small wind tunnel in 1901 because the published lift data they relied on had turned out to be wrong. Wind tunnels still shape aircraft, racing cars, bicycles, bridges and buildings, and they supply the data that [[cfd-workflow|CFD]] is checked against. But a tunnel result is never simply the answer. The model is smaller than the real thing, held on a support, surrounded by walls, and often tested at the wrong Reynolds number. A useful result is a measurement, plus corrections for what the tunnel did to the flow, plus an honest uncertainty. This lesson builds on [[flow-measurement]], [[dimensional-analysis]] and [[lift-drag-coefficients]].`,
    },
    {
      kind: "intuition",
      title: "What the walls do",
      body: md`Picture a model in a closed test section. The air that must pass the model and its wake is squeezed between the model and the walls, so it speeds up. The model therefore feels a higher dynamic pressure than the one measured upstream, and every force coefficient based on the upstream value comes out too high. That is **blockage**. A bluff body, whose wide separated wake also displaces the flow, suffers most.

The other differences from free air work in the same spirit. The model is smaller, so its Reynolds number is lower, and its boundary layers may stay laminar where the real ones are turbulent. The support disturbs the flow. The walls also change the downwash behind a lifting wing. Each effect has to be estimated and either corrected or folded into the uncertainty.`,
      question: {
        type: "choice",
        prompt: "A bluff model fills 8% of a closed test section. Compared with the same model in unconfined air at the same upstream speed, its measured drag is:",
        options: ["Higher", "Lower", "The same", "Higher or lower depending on the fan"],
        explanation: "The confined flow speeds up around the model and its wake, raising the dynamic pressure it actually feels: Maskell's correction for this case is about 20% for a body with C_D ≈ 1.",
      },
    },
    {
      kind: "formal",
      title: "The tunnel, its corrections and the budget",
      body: md`**The tunnel.** Air passes a **settling chamber** with a honeycomb and screens, which straighten it and damp turbulence while it is slow, then a **contraction** of area ratio CR (typically 6–9), the **test section**, and a **diffuser** that recovers pressure before the fan. Open-circuit tunnels draw air from the room; closed-return tunnels recirculate it. The speed is set from the contraction's pressure drop, calibrated against a pitot-static probe in the empty test section:
$$p_1 - p_2 = \tfrac12\rho V^2\left(1 - \frac{1}{\text{CR}^2}\right).$$

**Forces.** A strain-gauge **balance**, outside the tunnel or inside the model, measures up to six components: drag, side force, lift, and the rolling, pitching and yawing moments. It is calibrated with known loads in every direction, giving a matrix that separates the components from their interactions. Separate runs measure the support's own loads and its interference.

**Blockage** (closed test section). The body's volume (solid blockage) and its wake (wake blockage) both raise the speed at the model. For streamlined bodies, Thom's wake term is $\varepsilon_{wb} = \tfrac{S}{4C}C_{D_u}$, with $q_c = q_u(1 + \varepsilon)^2$ and $\varepsilon$ the sum of the solid and wake terms. For bluff bodies with large separated wakes, Maskell's correction is about five times larger:
$$\frac{q_c}{q_u} = 1 + \frac52\,C_{D_u}\frac{S}{C}, \qquad C_{D_c} = \frac{C_{D_u}}{q_c/q_u},$$
with $S$ the model's frontal area and $C$ the test-section area. The corrections are reliable only for modest blockage, which is why models are sized to a few per cent of the test section.

**Lift interference.** The walls of a closed test section reduce the downwash behind a lifting wing. Glauert's corrections, added to the measured values, are $\Delta\alpha = \delta\,\tfrac{S_w}{C}C_L$ (in radians) and $\Delta C_D = \delta\,\tfrac{S_w}{C}C_L^2$, with $S_w$ the wing area and $\delta \approx 0.125$ for a small wing in a closed circular section. For $S_w/C = 0.05$ and $C_L = 0.8$: $\Delta\alpha = 0.29°$ and $\Delta C_D = 0.004$, or 40 drag counts. Open-jet test sections need corrections of the opposite sign.

**Buoyancy.** Boundary layers growing on the walls make the static pressure fall along a closed test section, which pushes the model downstream with an extra force of roughly $-(dp/dx)$ times its volume.

**Reynolds-number mismatch.** A model at scale $1{:}s$ needs $s$ times the full-size speed to match Re, usually far beyond what compressibility allows. Remedies: **trip strips** that fix transition where it occurs at full scale; **speed sweeps** to check that coefficients have stopped changing with Re; **pressurised** tunnels (higher $\rho$); **cryogenic** tunnels with cold nitrogen (higher $\rho$, lower $\mu$). Road vehicles also need ground simulation, such as a moving belt.

**Uncertainty budget.** For $C_D = F/(qS)$ with independent errors,
$$\frac{u(C_D)}{C_D} = \sqrt{\left(\frac{u_F}{F}\right)^2 + \left(\frac{u_q}{q}\right)^2 + \left(\frac{u_S}{S}\right)^2 + u_{\text{corr}}^2},$$
where a quantity entering squared ($q \propto V^2$, $S \propto d^2$) doubles its contribution. Repeat runs give the random part; calibrations bound the systematic part ([[measurement-uncertainty]]).`,
    },
    {
      kind: "visualize",
      title: "Correction and budget",
      simId: "tunnel-corrections",
      params: { sc: 4.6, cdu: 0.315, wake: 0, uF: 0.3, uq: 0.8, uS: 0.5, uc: 25 },
      intro: md`A drag measurement in a closed test section. Set the blockage ratio, the uncorrected drag coefficient, and the uncertainty of each input. The instrument applies the blockage correction, builds the uncertainty budget, and compares the size of the correction with the combined uncertainty.`,
      prediction: {
        type: "choice",
        prompt: "The blockage ratio doubles from 5% to 10%, with the same uncorrected C_D. The blockage correction:",
        options: ["Roughly doubles", "Stays the same", "Halves", "Quadruples"],
        explanation: "q_c/q_u − 1 = (5/2)C_Du·S/C is proportional to S/C. The percentage change in C_D, 1 − q_u/q_c, grows slightly less than in proportion.",
      },
      explore: md`The default is the model car of the worked example below: a correction of 3.5% against a combined uncertainty of 1.3%, so skipping the correction would bias the result by about 2.6 standard uncertainties. Raise S/C to 10%: the correction grows to 7.3%, and its own uncertainty becomes the largest term in the budget. Switch to a streamlined model: the wake term shrinks to a fifth (though solid blockage, not modelled here, would then matter). Finally, set each input uncertainty to zero in turn and see which improvement pays off most.`,
    },
    {
      kind: "worked",
      title: "Worked example: a model car",
      problem: md`A 1:4 scale car model (frontal area 0.1375 m², length 1.125 m) is tested in a closed test section 2.0 m × 1.5 m. The contraction pressure drop, calibrated against a pitot-static probe, gives $q_u = 980$ Pa ($\rho = 1.20$ kg/m³), and the balance reads a drag of 42.5 N. The relative standard uncertainties are 0.3% for the force and 0.8% for $q$, and the model's dimensions are known to 0.25%. Take the uncertainty of the blockage correction as a quarter of its size. Find the corrected $C_D$ with its uncertainty, and compare the Reynolds number with the full-size car (4.5 m long) at 30 m/s.`,
      steps: [
        { label: "Speed and Reynolds number", body: md`$V = \sqrt{2\times980/1.20} = 40.4$ m/s. $\text{Re}_m = 40.4\times1.125/1.5\times10^{-5} = 3.0\times10^6$; the full-size car at 30 m/s has $\text{Re} = 30\times4.5/1.5\times10^{-5} = 9.0\times10^6$, three times more. Matching would need 120 m/s (Mach 0.35), so instead a speed sweep checks that $C_D$ has stopped changing with Re.` },
        { label: "Uncorrected coefficient", body: md`$C_{D_u} = 42.5/(980\times0.1375) = 0.3154$.` },
        { label: "Blockage", body: md`$S/C = 0.1375/3.0 = 0.0458$ (4.6%). $q_c/q_u = 1 + 2.5\times0.3154\times0.0458 = 1.0361$, so $C_{D_c} = 0.3154/1.0361 = 0.3044$, 3.5% lower.` },
        { label: "Budget", body: md`Area from squared dimensions: $2\times0.25 = 0.5\%$. Correction: a quarter of 3.49%, 0.87%. Combined: $\sqrt{0.3^2 + 0.8^2 + 0.5^2 + 0.87^2} = 1.32\%$, so $u(C_D) = 0.0040$.` },
        { label: "Result", body: md`$C_D = 0.304 \pm 0.004$ (standard uncertainty; about $\pm0.008$ at 95%). Skipping the correction would have biased $C_D$ by 0.011, about 2.6 standard uncertainties: large enough to matter, small enough that its own uncertainty is a modest term.` },
      ],
      takeaway: "A tunnel coefficient is a reading, a set of corrections and a budget: correct for what the walls did, check the Reynolds-number sensitivity, and report the uncertainty with its largest terms.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "wtunnel-contraction" },
    { kind: "independent", title: "On your own", templateIds: ["wtunnel-reynolds", "wtunnel-maskell", "wtunnel-budget", "wtunnel-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how a wind tunnel produces its test flow, the main ways the tunnel makes a measurement differ from free air, and how a measured drag coefficient is corrected and given an uncertainty.",
      keyIdeas: [
        "Settling chamber (honeycomb, screens), contraction, test section, diffuser",
        "Speed from contraction Δp = ½ρV²(1 − 1/CR²), calibrated against a pitot",
        "Balances: up to six components, calibration matrix, support tares",
        "Blockage raises q at the model: Maskell q_c/q_u = 1 + (5/2)C_Du S/C for bluff bodies",
        "Lift interference (Glauert), buoyancy",
        "Reynolds mismatch: trips, speed sweeps, pressurised or cryogenic tunnels",
        "Budget: relative uncertainties in quadrature, squared quantities doubled, correction included",
      ],
      modelAnswer: md`Air passes a settling chamber, where a honeycomb and screens straighten it and damp turbulence, then a contraction that accelerates it into the test section and further reduces relative non-uniformity, and a diffuser that recovers pressure. The speed is set from the contraction's pressure drop, $\tfrac12\rho V^2(1 - 1/\text{CR}^2)$, calibrated against a pitot-static probe. Forces come from a calibrated balance measuring up to three forces and three moments, with the support's loads removed. The walls confine the flow, so the model and its wake see a higher dynamic pressure than the upstream value; for bluff bodies Maskell's correction $q_c/q_u = 1 + \tfrac52C_{D_u}S/C$ is applied, and lifting models also need Glauert's lift-interference corrections and a buoyancy correction. The model's Reynolds number is usually too low, so transition is fixed with trip strips, speed sweeps check Reynolds sensitivity, and high-Re tunnels are pressurised or cryogenic. The coefficient's uncertainty combines the relative uncertainties of force, dynamic pressure and area in quadrature, doubling those of quantities that enter squared, plus the uncertainty of the corrections.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Tunnel data validate [[cfd-workflow|CFD]], with corrections and uncertainties that the comparison has to respect.
- Wake surveys with [[flow-measurement|pitot rakes]], [[hot-wire-anemometry|hot wires]] or [[piv|PIV]] measure drag and flow structure without a balance.
- Models shed vortices too: supports and models are checked for [[wakes-vortex-shedding|vortex shedding]] near the balance's natural frequencies.
- Similarity from [[dimensional-analysis]] tells you which groups (Re, Mach, Strouhal, Froude) must match, and which mismatch you can live with.
- Sports, building and vehicle aerodynamics all rest on the same steps: a reading, corrections and a budget ([[measurement-uncertainty]]).`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["wtunnel-maskell", "wtunnel-budget", "wtunnel-cyclist"], count: 3, pass: 2 / 3 },
  ],
};
