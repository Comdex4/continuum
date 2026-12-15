import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const E_CHARGE = 1.602e-19;
const M_P = 1.673e-27;
const M_E = 9.109e-31;

export const templates: ProblemTemplate[] = [
  {
    id: "mag-wire",
    conceptId: "magnetism-induction",
    kind: "standard",
    difficulty: 1,
    context: "force on a current-carrying wire",
    generate(rng) {
      const B = rng.pick([0.05, 0.2, 0.5, 1.2]);
      const I = rng.pick([2, 5, 10, 30]);
      const L = rng.pick([0.1, 0.25, 0.5]);
      const th = rng.pick([30, 50, 70]);
      const ans = B * I * L * Math.sin((th * Math.PI) / 180);
      return {
        prompt: md`A ${L} m length of wire carrying ${I} A lies in a uniform ${B} T magnetic field, at ${th}° to the field direction. What force acts on it?`,
        answerLabel: "F =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.003 },
        hints: [md`$\mathbf F = I\mathbf L\times\mathbf B$, magnitude $BIL\sin\theta$.`],
        solution: [md`$F = ${B}\times${I}\times${L}\times\sin${th}° = ${fmt(ans, 4)}$ N, perpendicular to both the wire and the field.`],
        misconceptions: [
          { value: B * I * L, errorType: "assumption" as const, message: "Only the component of the wire perpendicular to B feels the force: multiply by sin θ." },
          { value: B * I * L * Math.cos((th * Math.PI) / 180), errorType: "conceptual" as const, message: "A wire parallel to the field feels no force, so the factor is sin θ, not cos θ." },
        ],
      };
    },
  },
  {
    id: "mag-radius",
    conceptId: "magnetism-induction",
    kind: "standard",
    difficulty: 2,
    context: "circular motion of a charged particle",
    generate(rng) {
      const pt = rng.pick([
        { name: "proton", m: M_P, v: [1e5, 1e6, 5e6] },
        { name: "electron", m: M_E, v: [1e6, 5e6, 2e7] },
      ]);
      const v = rng.pick(pt.v);
      const B = rng.pick([0.01, 0.1, 0.5, 1]);
      const ans = ((pt.m * v) / (E_CHARGE * B)) * 1000;
      return {
        prompt: md`A ${pt.name} ($m = ${fmt(pt.m, 4)}$ kg) moves at $${fmt(v, 2)}$ m/s perpendicular to a uniform ${B} T field. What is the radius of its circular path, in millimetres? ($e = 1.602\times10^{-19}$ C.)`,
        answerLabel: "r =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.003 },
        hints: [md`The magnetic force $qvB$ supplies the centripetal force $mv^2/r$.`, md`$r = mv/(qB)$.`],
        solution: [md`$r = mv/(eB) = ${fmt(pt.m, 4)}\times${fmt(v, 2)}/(1.602\times10^{-19}\times${B}) = ${fmt(ans / 1000, 4)}$ m $= ${fmt(ans, 4)}$ mm.`, "This is how mass spectrometers sort ions: heavier ions at the same speed curve less."],
        misconceptions: [
          { value: ((E_CHARGE * B) / (pt.m * v)) * 1000, errorType: "algebraic" as const, message: "Set qvB = mv²/r and solve for r: r = mv/(qB)." },
          { value: ((pt.m * v * v) / (E_CHARGE * B)) * 1000, errorType: "algebraic" as const, message: "One factor of v cancels: qvB = mv²/r gives r = mv/(qB)." },
        ],
      };
    },
  },
  {
    id: "mag-faraday",
    conceptId: "magnetism-induction",
    kind: "standard",
    difficulty: 2,
    context: "Faraday's law for a changing field",
    generate(rng) {
      const N = rng.pick([50, 100, 200, 500]);
      const Acm = rng.pick([4, 10, 20]);
      const dB = rng.pick([0.05, 0.2, 0.5]);
      const dtms = rng.pick([10, 50, 200]);
      const ans = (N * Acm * 1e-4 * dB) / (dtms * 1e-3);
      return {
        prompt: md`A coil of ${N} turns, each enclosing ${Acm} cm², sits in a magnetic field perpendicular to its plane. The field rises steadily by ${dB} T over ${dtms} ms. What EMF is induced?`,
        answerLabel: "|ℰ| =",
        answer: { type: "numeric", value: ans, unit: "V", relTol: 0.003 },
        hints: [md`$\mathcal E = -N\,d\Phi/dt$ with $\Phi = BA$.`, md`Area in m², time in s.`],
        solution: [md`$d\Phi/dt = A\,\Delta B/\Delta t = ${fmt(Acm * 1e-4, 2)}\times${dB}/${fmt(dtms * 1e-3, 2)} = ${fmt((Acm * 1e-4 * dB) / (dtms * 1e-3), 4)}$ Wb/s.`, md`$|\mathcal E| = ${N}\times${fmt((Acm * 1e-4 * dB) / (dtms * 1e-3), 4)} = ${fmt(ans, 4)}$ V.`],
        misconceptions: [
          { value: ans / N, errorType: "assumption" as const, message: "Each turn contributes its own EMF: multiply by N." },
          { value: (N * Acm * dB) / (dtms * 1e-3), errorType: "unit" as const, message: "Convert cm² to m² (×10⁻⁴)." },
        ],
      };
    },
  },
  {
    id: "mag-generator",
    conceptId: "magnetism-induction",
    kind: "standard",
    difficulty: 3,
    context: "peak EMF of a rotating coil",
    generate(rng) {
      const N = rng.pick([50, 120, 300]);
      const A = rng.pick([0.01, 0.02, 0.05]);
      const B = rng.pick([0.2, 0.4, 0.8]);
      const rpm = rng.pick([600, 1500, 3000]);
      const w = (rpm * 2 * Math.PI) / 60;
      const ans = N * B * A * w;
      return {
        prompt: md`A generator coil of ${N} turns, area ${A} m² each, spins at ${rpm} rpm in a uniform ${B} T field. What is the peak EMF?`,
        answerLabel: "ℰ_peak =",
        answer: { type: "numeric", value: ans, unit: "V", relTol: 0.003 },
        hints: [md`$\Phi = BA\cos\omega t$, so $\mathcal E = NBA\omega\sin\omega t$.`, md`Convert rpm to rad/s.`],
        solution: [md`$\omega = ${rpm}\times2\pi/60 = ${fmt(w, 4)}$ rad/s.`, md`$\mathcal E_{\text{peak}} = NBA\omega = ${N}\times${B}\times${A}\times${fmt(w, 4)} = ${fmt(ans, 4)}$ V.`],
        misconceptions: [
          { value: N * B * A * rpm, errorType: "unit" as const, message: "ω must be in rad/s: multiply rpm by 2π/60." },
          { value: N * B * A * (rpm / 60), errorType: "unit" as const, message: "rpm/60 is revolutions per second. Multiply by 2π for rad/s." },
        ],
      };
    },
  },
  {
    id: "mag-concept",
    conceptId: "magnetism-induction",
    kind: "conceptual",
    difficulty: 2,
    context: "induction and the magnetic force",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A magnet is dropped through a vertical copper pipe. Compared with falling through a plastic pipe, it:",
          options: ["Falls much more slowly: induced eddy currents oppose its motion", "Falls faster: copper attracts it", "Falls at the same rate: copper isn't magnetic", "Stops completely"],
          fb: ["Right. The moving magnet changes the flux through rings of the pipe, inducing currents whose field opposes the change (Lenz's law), so it drifts down at a slow terminal speed.", "Copper isn't ferromagnetic; the effect is induction, not attraction.", "Copper isn't magnetic, but it conducts, and that's enough.", "The braking force needs motion, so it slows the magnet but can't hold it still."],
        },
        {
          prompt: "Why does the magnetic force on a moving charge do no work?",
          options: ["It is always perpendicular to the velocity", "Magnetic fields store no energy", "The charge is too small", "It does work only on electrons"],
          fb: ["Right. F = qv × B is perpendicular to v, so F·v = 0: it changes direction but not speed.", "Magnetic fields do store energy; the point is the force's direction.", "Size doesn't matter; the geometry does.", "It's true for any charge."],
        },
        {
          prompt: "Why doesn't a transformer work on steady DC?",
          options: ["Induction needs a changing flux; steady current gives a constant flux", "DC is too low in voltage", "The core saturates instantly", "DC flows only on the surface of wires"],
          fb: ["Right. Faraday's law: EMF = −N dΦ/dt. No change, no EMF in the secondary.", "Voltage level isn't the issue.", "Saturation is a separate concern.", "That's the skin effect, which is an AC phenomenon."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Induction responds to change, and always opposes it."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "mag-flowmeter",
    conceptId: "magnetism-induction",
    kind: "transfer",
    difficulty: 3,
    context: "electromagnetic flowmeter",
    alsoExercises: ["continuity-equation"],
    generate(rng) {
      const Dmm = rng.pick([25, 50, 100]);
      const B = rng.pick([0.01, 0.02, 0.05]);
      const emf = rng.pick([0.5, 1, 2.5, 4]);
      const D = Dmm / 1000;
      const v = (emf * 1e-3) / (B * D);
      const ans = v * ((Math.PI * D * D) / 4) * 1000;
      return {
        prompt: md`An electromagnetic flowmeter on a ${Dmm} mm pipe applies a ${B} T field across the flow. Electrodes on opposite walls measure ${emf} mV. Conducting fluid moving at mean speed $V$ through the field generates $\mathcal E = BDV$. What is the volume flow rate, in litres per second?`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: ans, unit: "L/s", relTol: 0.003 },
        hints: [md`Solve for the mean speed: $V = \mathcal E/(BD)$.`, md`$Q = VA$ with $A = \pi D^2/4$.`],
        solution: [md`$V = ${fmt(emf * 1e-3, 2)}/(${B}\times${fmt(D, 3)}) = ${fmt(v, 4)}$ m/s.`, md`$Q = ${fmt(v, 4)}\times\pi\times${fmt(D, 3)}^2/4 = ${fmt(ans / 1000, 4)}$ m³/s $= ${fmt(ans, 4)}$ L/s.`, "No moving parts and no obstruction: ideal for slurries and blood. It needs a conducting fluid, so it can't meter oil or gas."],
        misconceptions: [
          { value: v, errorType: "conceptual" as const, message: "That's the mean velocity in m/s. Multiply by the pipe area for the volume flow rate." },
          { value: (emf / (B * D)) * ((Math.PI * D * D) / 4) * 1000, errorType: "unit" as const, message: "Convert the EMF from mV to V." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "magnetism-induction",
  minutes: 45,
  objective: "Calculate magnetic forces on moving charges and currents, apply Faraday's and Lenz's laws to find induced EMFs, and explain how generators, motors and transformers work.",
  stages: [
    {
      kind: "motivation",
      title: "Turning motion into electricity and back",
      body: md`Nearly all the world's electricity is made by spinning a coil in a magnetic field, and most of it is used by motors doing the reverse. Transformers step voltages up for transmission and down for your laptop. Magnetic fields steer particle beams, read hard drives and measure the flow of blood and slurries without touching them.

Two ideas cover all of it: moving charges feel a sideways magnetic force, and a changing magnetic flux induces an EMF.`,
    },
    {
      kind: "intuition",
      title: "Sideways forces and changing flux",
      body: md`A magnetic field pushes on a charge only if it moves, and then sideways: perpendicular to both its velocity and the field. So it bends paths into circles rather than speeding charges up. A current is moving charge, so a wire carrying current across a field is pushed sideways too. That's a motor.

Turn it around: move a wire through a field and the charges in it get pushed along the wire, producing an EMF. More generally, **any change** in the magnetic flux through a loop, whether from moving the loop, changing the field, or rotating the coil, induces an EMF around it.

**Lenz's law** fixes the direction: the induced current always opposes the change that caused it. That's why it takes work to turn a loaded generator, and why eddy currents brake trains.`,
      question: {
        type: "choice",
        prompt: "A coil sits in a strong but perfectly steady magnetic field. Is there an induced EMF?",
        options: ["No: the flux isn't changing", "Yes, proportional to B", "Yes, but only if the coil is copper", "Only if the coil has many turns"],
        explanation: "Faraday's law depends on the rate of change of flux, not the flux itself.",
      },
    },
    {
      kind: "formal",
      title: "Lorentz force and Faraday's law",
      body: md`**Lorentz force** on a charge $q$ (field $\mathbf B$ in tesla):
$$\mathbf F = q(\mathbf E + \mathbf v\times\mathbf B).$$
The magnetic part is a [[cross-product]]: $|F| = qvB\sin\theta$, perpendicular to $\mathbf v$, so it does no work. In a uniform field a charge moving perpendicular to $\mathbf B$ circles with radius $r = mv/(qB)$.

**Force on a wire:** $\mathbf F = I\mathbf L\times\mathbf B$, magnitude $BIL\sin\theta$.

**Magnetic flux** through a surface: $\Phi = \int\mathbf B\cdot d\mathbf A$ (webers); uniform field over a flat loop, $\Phi = BA\cos\theta$.

**Faraday's law** for an $N$-turn coil:
$$\mathcal E = -N\frac{d\Phi}{dt}.$$
The minus sign is **Lenz's law**. In differential form, $\nabla\times\mathbf E = -\partial\mathbf B/\partial t$: a changing magnetic field creates an electric field with [[curl]].

**Motional EMF:** a conductor of length $L$ moving at $v$ perpendicular to $B$: $\mathcal E = BLv$.

**AC generator:** coil rotating at $\omega$: $\Phi = BA\cos\omega t$, so $\mathcal E = NBA\omega\sin\omega t$.

**Ideal transformer:** $V_s/V_p = N_s/N_p$, with power conserved, $V_pI_p = V_sI_s$.`,
    },
    {
      kind: "visualize",
      title: "A simple AC generator",
      simId: "generator",
      params: { N: 100, B: 0.2, A: 0.01, rpm: 600 },
      intro: md`A rectangular coil turning in a uniform field. Left: the coil seen end-on with the flux through it. Right: flux and EMF against time.`,
      prediction: {
        type: "choice",
        prompt: "When is the EMF largest: when the coil's plane is perpendicular to B (maximum flux) or parallel to B (zero flux)?",
        options: ["Parallel to B: the flux is changing fastest there", "Perpendicular: the flux is largest", "It is constant", "Both are equal"],
        explanation: "EMF tracks the rate of change of flux. Flux passes through zero at its steepest, so that's when the EMF peaks.",
      },
      explore: md`Double the speed: the peak EMF doubles and so does the frequency. Notice the EMF is 90° out of phase with the flux, the derivative of a cosine is a sine.`,
    },
    {
      kind: "worked",
      title: "Worked example: eddy-current brake on a rollercoaster",
      problem: md`A copper fin 0.1 m tall passes between magnets with $B = 0.8$ T at 20 m/s. Estimate the motional EMF across the fin, and explain why the braking force falls as the car slows.`,
      steps: [
        { label: "EMF", body: md`$\mathcal E = BLv = 0.8\times0.1\times20 = 1.6$ V across the fin.` },
        { label: "Current and force", body: md`Copper's resistance is tiny, so large eddy currents flow, $I \propto \mathcal E \propto v$. The force on them is $BIL \propto v$.` },
        { label: "Consequence", body: md`The braking force is proportional to speed, like viscous drag. It brakes hard at high speed and fades as the car slows, without contact or wear, but it can't hold a car stationary, so a friction brake finishes the job.` },
      ],
      takeaway: "Induced currents oppose the motion that creates them, with a force that grows with speed.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "mag-wire" },
    { kind: "independent", title: "On your own", templateIds: ["mag-radius", "mag-faraday", "mag-generator", "mag-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe the magnetic force on moving charges and currents, state Faraday's law with Lenz's rule, and explain how an AC generator produces a sinusoidal EMF.",
      keyIdeas: ["F = qv × B, perpendicular to v: does no work; r = mv/(qB)", "Wire: F = ILB sin θ", "ℰ = −N dΦ/dt; only change in flux matters", "Lenz: induced current opposes the change", "Rotating coil: ℰ = NBAω sin ωt"],
      modelAnswer: md`A charge moving through a magnetic field feels $q\mathbf v\times\mathbf B$, perpendicular to its velocity, so the field bends its path into a circle of radius $mv/(qB)$ without changing its speed. A current-carrying wire feels $BIL\sin\theta$. Faraday's law says the EMF around a coil is $-N\,d\Phi/dt$: only a changing flux induces anything, and Lenz's minus sign means the induced current opposes the change. In a generator the coil rotates so its flux is $BA\cos\omega t$; differentiating gives a sinusoidal EMF of peak $NBA\omega$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Magnetohydrodynamics couples these laws to the [[navier-stokes]] equations for conducting fluids: liquid metals, plasmas, and the Sun.
- Electromagnetic flowmeters turn the motional EMF of a conducting liquid into a flow measurement for the [[continuity-equation]].
- Maxwell's equations combine Gauss's law, Faraday's law and Ampère's law into electromagnetic waves, solutions of the [[wave-equation]] travelling at the speed of light.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["mag-radius", "mag-generator", "mag-flowmeter"], count: 3, pass: 2 / 3 },
  ],
};
