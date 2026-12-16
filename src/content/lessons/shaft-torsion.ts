import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

const torqueFromPower = (kW: number, rpm: number) => (kW * 1000) / ((2 * Math.PI * rpm) / 60);

export const templates: ProblemTemplate[] = [
  {
    id: "st-tau-solid",
    conceptId: "shaft-torsion",
    kind: "standard",
    difficulty: 1,
    context: "peak shear stress in a solid shaft",
    generate(rng) {
      const T = rng.pick([50, 100, 150, 200, 400, 600, 1000]);
      const d = rng.pick([20, 25, 30, 40, 50]);
      const ans = (16 * T * 1000) / (Math.PI * d ** 3);
      return {
        prompt: md`A solid circular shaft ${d} mm in diameter carries a torque of ${T} N·m. Find the largest shear stress in it.`,
        answerLabel: "τ_max =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [md`$\tau_\text{max} = Tc/J$ with $c = d/2$ and $J = \pi d^4/32$.`, md`Together: $\tau_\text{max} = 16T/(\pi d^3)$. Use N·mm and mm.`],
        solution: [md`$J = \pi(${d})^4/32 = ${fmt((Math.PI * d ** 4) / 32, 4)}$ mm⁴.`, md`$\tau_\text{max} = ${T}\times10^3\times${d / 2}/${fmt((Math.PI * d ** 4) / 32, 4)} = ${fmt(ans, 4)}$ MPa, at the surface; it falls linearly to zero at the centre.`],
        misconceptions: [
          { value: (32 * T * 1000) / (Math.PI * d ** 3), errorType: "conceptual" as const, message: "The outer fibre is at the radius, c = d/2, and J = πd⁴/32 (twice the bending I)." },
          { value: (8 * T * 1000) / (Math.PI * d ** 3), errorType: "conceptual" as const, message: "Use the polar moment J = πd⁴/32 with c = d/2, giving 16T/(πd³)." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "st-polar-hollow",
    conceptId: "shaft-torsion",
    kind: "standard",
    difficulty: 2,
    context: "polar moment of a hollow shaft",
    generate(rng) {
      const dout = rng.pick([40, 50, 60, 80, 100]);
      const k = rng.pick([0.5, 0.6, 0.7, 0.8]);
      const din = Math.round(dout * k);
      const J = (Math.PI * (dout ** 4 - din ** 4)) / 32;
      return {
        prompt: md`A hollow shaft has outer diameter ${dout} mm and inner diameter ${din} mm. Find its polar second moment of area $J$.`,
        answerLabel: "J =",
        answer: { type: "numeric", value: J, unit: "mm^4", relTol: 0.01 },
        hints: [md`$J = \int r^2\,dA$ over the annulus: subtract the hole's $J$ from the outer circle's.`, md`$J = \pi(d_o^4 - d_i^4)/32$.`],
        solution: [md`$J = \pi(${dout}^4 - ${din}^4)/32 = ${fmt(J, 4)}$ mm⁴.`, md`That is ${fmt((100 * J) / ((Math.PI * dout ** 4) / 32), 3)}% of the solid shaft's $J$ with ${fmt(100 * (1 - (din / dout) ** 2), 3)}% of its material: the bore removes material that was barely working.`],
        misconceptions: [
          { value: (Math.PI * (dout - din) ** 4) / 32, errorType: "algebraic" as const, message: "Subtract the fourth powers, not the diameters: J = π(dₒ⁴ − dᵢ⁴)/32." },
          { value: (Math.PI * (dout ** 4 - din ** 4)) / 64, errorType: "conceptual" as const, message: "π(dₒ⁴ − dᵢ⁴)/64 is the bending I. The polar moment J is twice it." },
        ].filter(distinct(J)),
      };
    },
  },
  {
    id: "st-twist",
    conceptId: "shaft-torsion",
    kind: "standard",
    difficulty: 2,
    context: "angle of twist",
    generate(rng) {
      const T = rng.pick([100, 200, 300, 500, 800]);
      const d = rng.pick([25, 30, 40, 50]);
      const L = rng.pick([0.5, 1, 1.5, 2]);
      const G = rng.pick([80, 26]);
      const J = (Math.PI * d ** 4) / 32;
      const rad = (T * 1000 * L * 1000) / (G * 1000 * J);
      const ans = (rad * 180) / Math.PI;
      return {
        prompt: md`A solid ${G === 80 ? "steel" : "aluminium"} shaft ($G = ${G}$ GPa), ${d} mm in diameter and ${L} m long, carries a torque of ${T} N·m. Through what angle, in degrees, does one end turn relative to the other?`,
        answerLabel: "φ =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [md`$\varphi = \dfrac{TL}{GJ}$, in radians, with $J = \pi d^4/32$.`, md`In N and mm: $T = ${T}\times10^3$ N·mm, $L = ${L * 1000}$ mm, $G = ${G}\,000$ N/mm².`],
        solution: [md`$J = ${fmt(J, 4)}$ mm⁴; $\varphi = ${T}\times10^3\times${L * 1000}/(${G}\,000\times${fmt(J, 4)}) = ${fmt(rad, 4)}$ rad.`, md`$\varphi = ${fmt(rad, 4)}\times180/\pi = ${fmt(ans, 4)}°$.`],
        misconceptions: [
          { value: rad, errorType: "unit" as const, message: "TL/GJ gives radians; multiply by 180/π for degrees." },
          { value: ans / 2, errorType: "conceptual" as const, message: "Use the polar moment J = πd⁴/32, not the bending I = πd⁴/64." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "st-power-torque",
    conceptId: "shaft-torsion",
    kind: "standard",
    difficulty: 2,
    context: "torque from power and speed",
    generate(rng) {
      const kW = rng.pick([2.2, 5.5, 7.5, 15, 30, 55, 90]);
      const rpm = rng.pick([720, 960, 1450, 2900]);
      const ans = torqueFromPower(kW, rpm);
      return {
        prompt: md`An electric motor delivers ${kW} kW at ${rpm} rpm. What torque does its shaft transmit?`,
        answerLabel: "T =",
        answer: { type: "numeric", value: ans, unit: "N*m", relTol: 0.01 },
        hints: [md`Power = torque × angular speed: $P = T\omega$.`, md`$\omega = 2\pi n/60$ rad/s for $n$ in rpm.`],
        solution: [md`$\omega = 2\pi\times${rpm}/60 = ${fmt((2 * Math.PI * rpm) / 60, 4)}$ rad/s.`, md`$T = P/\omega = ${kW * 1000}/${fmt((2 * Math.PI * rpm) / 60, 4)} = ${fmt(ans, 4)}$ N·m.`, "Same power at lower speed means more torque: that is why gearbox output shafts are thicker than input shafts."],
        misconceptions: [
          { value: (kW * 1000 * 60) / rpm, errorType: "conceptual" as const, message: "One revolution is 2π radians: ω = 2πn/60, not n/60." },
          { value: (kW * 1000) / rpm, errorType: "unit" as const, message: "Convert rpm to rad/s before dividing: ω = 2πn/60." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "st-design-diameter",
    conceptId: "shaft-torsion",
    kind: "standard",
    difficulty: 3,
    context: "sizing a shaft for the power it transmits",
    generate(rng) {
      const kW = rng.pick([5, 10, 20, 50, 100]);
      const rpm = rng.pick([300, 500, 1000, 1500]);
      const tau = rng.pick([30, 40, 50, 60]);
      const T = torqueFromPower(kW, rpm);
      const ans = Math.cbrt((16 * T * 1000) / (Math.PI * tau));
      return {
        prompt: md`A solid steel shaft must transmit ${kW} kW at ${rpm} rpm with an allowable shear stress of ${tau} MPa (which already includes a factor of safety and an allowance for keyways). Find the smallest diameter.`,
        answerLabel: "d_min =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [md`First the torque, $T = P/\omega$.`, md`Then $\tau = 16T/(\pi d^3) \le \tau_\text{allow}$, so $d = \sqrt[3]{16T/(\pi\tau_\text{allow})}$.`],
        solution: [md`$T = ${kW * 1000}/(2\pi\times${rpm}/60) = ${fmt(T, 4)}$ N·m.`, md`$d = \sqrt[3]{16\times${fmt(T * 1000, 4)}/(\pi\times${tau})} = ${fmt(ans, 4)}$ mm; choose the next standard size up.`],
        misconceptions: [
          { value: Math.cbrt((32 * T * 1000) / (Math.PI * tau)), errorType: "conceptual" as const, message: "τ = Tc/J with c = d/2 and J = πd⁴/32 gives 16T/(πd³), not 32T/(πd³)." },
          { value: Math.cbrt((16 * ((kW * 1000 * 60) / rpm) * 1000) / (Math.PI * tau)), errorType: "conceptual" as const, message: "ω = 2πn/60: include the 2π when converting rpm." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "st-concept",
    conceptId: "shaft-torsion",
    kind: "conceptual",
    difficulty: 2,
    context: "stress distribution and hollow shafts",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "How does the shear stress vary across the section of a twisted solid circular shaft?",
          options: ["Linearly, from zero at the centre to a maximum at the surface", "It is uniform across the section", "Largest at the centre", "Parabolically, largest at mid-radius"],
          fb: ["Right: plane sections rotate rigidly, so shear strain and stress are proportional to r.", "Uniform stress would mean every radius strains equally, which a rigid rotation of sections cannot give.", "The centre doesn't move relative to its neighbours: zero strain, zero stress.", "The distribution is linear in r for an elastic shaft."],
        },
        {
          prompt: "Why are drive shafts in cars and aircraft often hollow?",
          options: ["Material near the centre carries little stress; removing it saves weight but little strength or stiffness", "Hollow shafts carry oil", "A hollow shaft has a larger J than a solid one of the same outer diameter", "Hollow shafts are cheaper to machine"],
          fb: ["Right. With a bore of half the outer diameter, J falls only 6% while the mass falls 25%.", "Some do, but that is not the structural reason.", "Removing material can only reduce J; it is the strength-to-weight ratio that improves.", "Tubes are usually costlier to make than bar."],
        },
        {
          prompt: "A shaft must transmit the same power at half the speed. What happens to the torque and the required diameter (same allowable stress)?",
          options: ["Torque doubles; the diameter grows by 2^(1/3) ≈ 1.26", "Torque halves; the diameter shrinks", "Torque doubles; the diameter doubles", "Nothing changes: the power is the same"],
          fb: ["Right: T = P/ω, and d ∝ T^(1/3).", "Lower speed at the same power needs more torque, not less.", "Stress goes as T/d³, so d grows only as the cube root of T.", "Torque, not power, sets the stress."],
        },
        {
          prompt: "Two shafts of the same size carry the same torque: one steel (G = 80 GPa), one aluminium (G = 26 GPa). Which statement is right?",
          options: ["Same shear stress; the aluminium twists about three times as much", "The steel shaft has three times the stress", "Same twist; the aluminium has less stress", "The aluminium has lower stress because it is less stiff"],
          fb: ["Right. τ = Tr/J depends only on geometry and torque; φ = TL/(GJ) depends on G.", "Stress does not depend on the material in this elastic problem.", "Twist goes as 1/G.", "The stress distribution is set by equilibrium and geometry alone."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["τ = Tr/J, φ = TL/(GJ), P = Tω."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "st-gearbox-transfer",
    conceptId: "shaft-torsion",
    kind: "transfer",
    difficulty: 4,
    context: "the output shaft of a reduction gearbox",
    alsoExercises: ["rotational-dynamics"],
    generate(rng) {
      const kW = rng.pick([4, 7.5, 11, 15, 22]);
      const n1 = rng.pick([1450, 960]);
      const i = rng.pick([5, 8, 10, 15, 20]);
      const eta = rng.pick([0.9, 0.94, 0.96]);
      const d = rng.pick([40, 50, 60]);
      const T2 = (eta * kW * 1000) / ((2 * Math.PI * (n1 / i)) / 60);
      const ans = (16 * T2 * 1000) / (Math.PI * d ** 3);
      return {
        prompt: md`A ${kW} kW motor running at ${n1} rpm drives a conveyor through a gearbox with a ${i} : 1 speed reduction and ${Math.round(eta * 100)}% efficiency. The gearbox's solid output shaft is ${d} mm in diameter. Find the largest shear stress in the output shaft at full power.`,
        answerLabel: "τ_max =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [
          md`Power out = efficiency × power in; the output turns at $n_1/i$.`,
          md`$T_2 = P_2/\omega_2$, then $\tau = 16T_2/(\pi d^3)$.`,
        ],
        solution: [
          md`Output speed ${fmt(n1 / i, 4)} rpm, $\omega_2 = ${fmt((2 * Math.PI * (n1 / i)) / 60, 4)}$ rad/s; output power ${fmt(eta * kW, 4)} kW.`,
          md`$T_2 = ${fmt(eta * kW * 1000, 4)}/${fmt((2 * Math.PI * (n1 / i)) / 60, 4)} = ${fmt(T2, 4)}$ N·m, about ${fmt(eta * i, 3)} times the motor torque.`,
          md`$\tau_\text{max} = 16\times${fmt(T2 * 1000, 4)}/(\pi\times${d}^3) = ${fmt(ans, 4)}$ MPa. A gearbox trades speed for torque, so its output shaft needs to be much thicker than its input shaft.`,
        ],
        misconceptions: [
          { value: ans / i, errorType: "conceptual" as const, message: "The output shaft turns i times slower, so it carries i times more torque at the same power." },
          { value: ans / eta, errorType: "assumption" as const, message: "Only the efficiency fraction of the motor's power reaches the output shaft." },
          { value: ans / (i * i), errorType: "conceptual" as const, message: "Divide the input speed by the reduction ratio; don't multiply it." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "shaft-torsion",
  minutes: 45,
  objective: "Find the shear stress and angle of twist in solid and hollow circular shafts, and size a shaft for the power and speed it must transmit.",
  stages: [
    {
      kind: "motivation",
      title: "Moving power by twisting",
      body: md`Every engine, motor and turbine delivers its power through a rotating shaft: car drive shafts, ship propeller shafts, wind-turbine main shafts, the spindle of a drill. A shaft carries a [[rotational-dynamics|torque]], and that torque twists it. Too thin, and it yields or fatigues; too flexible, and it winds up and vibrates. Torsion theory gives the stress and twist in a few lines, and explains why so many shafts are hollow.`,
    },
    {
      kind: "intuition",
      title: "Every radius turns rigidly",
      body: md`Draw a straight line along a rubber rod, fix one end and twist the other. The line becomes a helix. Each circular cross-section rotates as a rigid disc, a little more than the one behind it. A small square drawn on the surface is sheared into a diamond, while near the centre the squares barely distort: the shear strain, and so the shear stress, grows in proportion to the radius.

That makes the core of a solid shaft lazy: it is lightly stressed and close to the axis, so it contributes little to resisting the torque. Remove it and the shaft becomes much lighter while losing little strength or stiffness.`,
      question: {
        type: "choice",
        prompt: "At what radius is the shear stress largest in a solid shaft under torque?",
        options: ["At the outer surface", "At the centre", "Halfway out", "It is the same everywhere"],
        explanation: "τ = Tr/J grows linearly with r: zero at the centre, largest at the surface. Fatigue cracks in shafts start at the surface.",
      },
    },
    {
      kind: "formal",
      title: "The torsion formula",
      body: md`**Kinematics.** For a circular shaft of length $L$ twisted through angle $\varphi$, sections stay plane and radii stay straight, so the shear strain at radius $r$ is $\gamma = r\varphi/L$.

**Stress.** With [[stress-strain|Hooke's law in shear]], $\tau = G\gamma = G r\varphi/L$: linear in $r$. The torque is the sum of the moments of these stresses about the axis, $T = \int_A \tau\,r\,dA = (G\varphi/L)\int_A r^2\,dA$, which defines the **polar second moment of area** $J$:
$$J = \int_A r^2\,dA = \frac{\pi d^4}{32}\ \text{(solid)}, \qquad J = \frac{\pi\,(d_o^4 - d_i^4)}{32}\ \text{(hollow)}.$$
Then
$$\tau = \frac{T r}{J}, \qquad \tau_\text{max} = \frac{T c}{J} = \frac{16T}{\pi d^3}\ \text{(solid)}, \qquad \varphi = \frac{TL}{GJ}\ \text{(radians)}.$$
$GJ/L$ is the **torsional stiffness**. For a circle $J = 2I$, by the perpendicular-axis theorem.

**Power.** A shaft turning at angular speed $\omega$ while carrying torque $T$ transmits $P = T\omega$, with $\omega = 2\pi n/60$ for $n$ in rpm. For the same power, low speed means high torque.

**Limits.** The formulas hold for circular sections only: non-circular sections warp, and their stresses need other methods. Shoulders, keyways and splines raise the local stress, which is why design codes use reduced allowable shear stresses. Yield in pure shear occurs at roughly $0.58\sigma_y$ (von Mises). The state of stress at the surface is pure shear, whose principal stresses $\pm\tau$ act at 45° to the axis, as [[tensors|Mohr's circle]] shows; that is why brittle shafts, and chalk, break along a 45° helix.`,
    },
    {
      kind: "visualize",
      title: "A motor shaft",
      simId: "shaft-twist",
      params: { power: 30, rpm: 1450, dout: 25, k: 0, L: 0.8, mat: 0 },
      intro: md`A 25 mm steel shaft, 0.8 m long, carries 30 kW from a motor at 1450 rpm. Left: the shaft with surface lines that twist under load. Right: the cross-section with the shear stress drawn along a radius.`,
      prediction: {
        type: "choice",
        prompt: "The motor is swapped for one giving the same 30 kW at 725 rpm. What happens to the peak shear stress?",
        options: ["It doubles", "It halves", "It stays the same: the power is unchanged", "It quadruples"],
        explanation: "T = P/ω: half the speed means twice the torque, and τ = Tc/J is proportional to T.",
      },
      explore: md`Halve the speed and check the stress doubles. Now open a bore: at a bore ratio of 0.8 the peak stress rises, but raise the outer diameter until it is back to about 64 MPa (near 30 mm) and read the material used: about half of the equivalent solid shaft. Switch to aluminium: the stress is unchanged, but the twist triples, because $G$ is three times smaller. Make the shaft long and thin and notice how quickly the twist grows ($\varphi \propto L/d^4$).`,
    },
    {
      kind: "worked",
      title: "Worked example: motor shaft check",
      problem: md`A solid steel shaft ($G = 80$ GPa), 25 mm in diameter and 0.8 m long, transmits 30 kW at 1450 rpm. Find the torque, the peak shear stress and the angle of twist. What diameter would bring the stress down to 40 MPa?`,
      steps: [
        { label: "Torque", body: md`$\omega = 2\pi\times1450/60 = 151.8$ rad/s; $T = P/\omega = 30\,000/151.8 = 197.6$ N·m.` },
        { label: "Polar moment", body: md`$J = \pi(25)^4/32 = 38\,350$ mm⁴.` },
        { label: "Stress", body: md`$\tau_\text{max} = Tc/J = 197.6\times10^3\times12.5/38\,350 = 64.4$ MPa at the surface.` },
        { label: "Twist", body: md`$\varphi = TL/(GJ) = 197.6\times10^3\times800/(80\,000\times38\,350) = 0.0515$ rad $= 2.95°$.` },
        { label: "Resize", body: md`$d = \sqrt[3]{16T/(\pi\tau)} = \sqrt[3]{16\times197\,600/(\pi\times40)} = 29.3$ mm, so a 30 mm shaft.` },
      ],
      takeaway: "Torque from power and speed first; then stress goes as 1/d³ and twist as 1/d⁴.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "st-tau-solid" },
    { kind: "independent", title: "On your own", templateIds: ["st-polar-hollow", "st-twist", "st-power-torque", "st-design-diameter", "st-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how shear stress is distributed in a twisted circular shaft, state the torsion formulas for stress and twist, define J for solid and hollow shafts, and connect torque to transmitted power.",
      keyIdeas: ["Sections rotate rigidly; γ = rφ/L", "τ = Tr/J, zero at the centre, largest at the surface", "J = πd⁴/32; hollow π(dₒ⁴ − dᵢ⁴)/32", "φ = TL/(GJ) in radians", "P = Tω, ω = 2πn/60", "Hollow shafts: better strength and stiffness per kilogram"],
      modelAnswer: md`In a circular shaft each cross-section rotates rigidly, so the shear strain is proportional to the radius, $\gamma = r\varphi/L$, and by Hooke's law in shear the stress is too: zero on the axis, largest at the surface. Balancing the torque against these stresses gives $\tau = Tr/J$, where $J = \int r^2\,dA$ is the polar second moment of area, $\pi d^4/32$ for a solid shaft and $\pi(d_o^4 - d_i^4)/32$ for a hollow one. The peak is $\tau = 16T/(\pi d^3)$ for a solid shaft, and the angle of twist is $\varphi = TL/(GJ)$ in radians. A shaft transmits power $P = T\omega$, with $\omega = 2\pi n/60$, so for a given power a slower shaft carries more torque. Because the core is lightly stressed, hollow shafts give much more strength and stiffness per unit mass.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Combined bending and torsion, as in a shaft carrying a pulley, needs the principal stresses at the surface: that is where [[tensors|stress transformation]] comes in.
- A shaft with a disc on it is a torsional spring: with the disc's moment of inertia it has a natural frequency, and [[forced-oscillations|resonance]] with engine firing pulses is a classic cause of shaft failure.
- Turbomachinery shafts in [[rotational-dynamics|rotating systems]] are sized by this theory, then checked for fatigue.
- Torsion in thin-walled closed tubes, such as aircraft wing boxes, follows a related shear-flow theory that grows out of the same equilibrium idea.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["st-twist", "st-design-diameter", "st-gearbox-transfer"], count: 3, pass: 2 / 3 },
  ],
};
