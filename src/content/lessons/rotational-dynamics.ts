import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const G = 9.81;

/** Shape factor k in I = k·m·R² for bodies that roll. */
const SHAPES = [
  { name: "solid sphere", k: 0.4, I: md`\tfrac25 mR^2` },
  { name: "solid cylinder", k: 0.5, I: md`\tfrac12 mR^2` },
  { name: "thin-walled hoop", k: 1, I: md`mR^2` },
  { name: "thin spherical shell", k: 2 / 3, I: md`\tfrac23 mR^2` },
];

export const templates: ProblemTemplate[] = [
  {
    id: "rot-torque",
    conceptId: "rotational-dynamics",
    kind: "standard",
    difficulty: 1,
    context: "torque from an angled force",
    generate(rng) {
      const r = rng.pick([0.25, 0.3, 0.4, 0.5]);
      const F = rng.pick([80, 120, 200, 250]);
      const th = rng.pick([20, 30, 60, 70]);
      const ans = F * r * Math.sin((th * Math.PI) / 180);
      return {
        prompt: md`You push on the end of a ${r} m wrench with a force of ${F} N directed at ${th}° to the wrench handle. What torque do you apply about the bolt?`,
        answerLabel: "τ =",
        answer: { type: "numeric", value: ans, unit: "N*m", relTol: 0.003 },
        hints: [md`$\tau = rF\sin\theta$, where $\theta$ is the angle between the lever arm and the force.`, md`Only the component of force perpendicular to the handle turns the bolt.`],
        solution: [md`$\tau = ${r}\times${F}\times\sin${th}° = ${fmt(ans, 4)}$ N·m.`, md`A perpendicular push would give $${fmt(F * r, 3)}$ N·m: angle the force and you waste some of it.`],
        misconceptions: [
          { value: F * r, errorType: "assumption" as const, message: "That assumes the force is perpendicular to the wrench. Multiply by sin θ." },
          { value: F * r * Math.cos((th * Math.PI) / 180), errorType: "conceptual" as const, message: "cos θ gives the component along the handle, which only pulls on the bolt. The turning component is F sin θ." },
        ],
      };
    },
  },
  {
    id: "rot-inertia",
    conceptId: "rotational-dynamics",
    kind: "standard",
    difficulty: 2,
    context: "angular acceleration of a flywheel",
    generate(rng) {
      const m = rng.pick([10, 25, 40, 80]);
      const R = rng.pick([0.2, 0.3, 0.5]);
      const tau = rng.pick([5, 12, 30, 60]);
      const I = 0.5 * m * R * R;
      const ans = tau / I;
      return {
        prompt: md`A motor applies a steady torque of ${tau} N·m to a uniform solid disk flywheel of mass ${m} kg and radius ${R} m. Ignoring friction, what is its angular acceleration?`,
        answerLabel: "α =",
        answer: { type: "numeric", value: ans, unit: "rad/s^2", relTol: 0.003 },
        hints: [md`$\tau = I\alpha$.`, md`For a solid disk about its axis, $I = \tfrac12 mR^2$.`],
        solution: [md`$I = \tfrac12\times${m}\times${R}^2 = ${fmt(I, 4)}$ kg·m².`, md`$\alpha = \tau/I = ${tau}/${fmt(I, 4)} = ${fmt(ans, 4)}$ rad/s².`],
        misconceptions: [
          { value: tau / (m * R * R), errorType: "conceptual" as const, message: "mR² is a hoop, with all its mass at the rim. A solid disk has I = ½mR²." },
          { value: tau / m, errorType: "conceptual" as const, message: "Rotation resists through the moment of inertia, not the mass alone: α = τ/I." },
        ],
      };
    },
  },
  {
    id: "rot-rolling",
    conceptId: "rotational-dynamics",
    kind: "standard",
    difficulty: 2,
    context: "rolling down a slope",
    generate(rng) {
      const s = rng.pick(SHAPES);
      const h = rng.pick([0.5, 1.2, 2, 3.5]);
      const ans = Math.sqrt((2 * G * h) / (1 + s.k));
      return {
        prompt: md`A ${s.name} ($I = ${s.I}$) rolls without slipping from rest down a ramp, dropping ${h} m in height. How fast is its centre moving at the bottom? Take $g = 9.81$ m/s².`,
        answerLabel: "v =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.003 },
        hints: [md`Energy: $mgh = \tfrac12 mv^2 + \tfrac12 I\omega^2$.`, md`Rolling without slipping means $\omega = v/R$, so $\tfrac12 I\omega^2 = \tfrac12 k\,mv^2$.`],
        solution: [md`$mgh = \tfrac12 mv^2(1 + k)$ with $k = ${fmt(s.k, 3)}$.`, md`$v = \sqrt{2gh/(1 + k)} = \sqrt{2\times9.81\times${h}/${fmt(1 + s.k, 3)}} = ${fmt(ans, 4)}$ m/s.`],
        misconceptions: [
          { value: Math.sqrt(2 * G * h), errorType: "assumption" as const, message: "That's a frictionless slide. A rolling body also stores energy in its spin, so it arrives slower." },
          { value: Math.sqrt(2 * G * h * (1 + s.k)), errorType: "algebraic" as const, message: "The spin energy is extra kinetic energy competing for the same mgh, so (1 + k) goes in the denominator." },
        ],
      };
    },
  },
  {
    id: "rot-angmom",
    conceptId: "rotational-dynamics",
    kind: "standard",
    difficulty: 3,
    context: "conservation of angular momentum",
    generate(rng) {
      const I1 = rng.pick([4.5, 6, 8]);
      const I2 = rng.pick([1.2, 1.6, 2.0]);
      const w1 = rng.pick([30, 45, 60]);
      const ans = (I1 * w1) / I2;
      return {
        prompt: md`A figure skater spins at ${w1} rpm with arms outstretched, moment of inertia ${I1} kg·m². She pulls her arms in, reducing it to ${I2} kg·m². Ignoring friction from the ice, what is her new spin rate in rpm?`,
        answerLabel: "ω₂ (rpm) =",
        answer: { type: "numeric", value: ans, relTol: 0.003 },
        hints: [md`No external torque, so $L = I\omega$ stays the same.`, md`Units of $\omega$ cancel: you can stay in rpm.`],
        solution: [md`$I_1\omega_1 = I_2\omega_2$, so $\omega_2 = ${I1}\times${w1}/${I2} = ${fmt(ans, 4)}$ rpm.`, md`Kinetic energy rises by the factor $I_1/I_2 = ${fmt(I1 / I2, 3)}$: her muscles do work pulling her arms inward.`],
        misconceptions: [
          { value: (I2 * w1) / I1, errorType: "algebraic" as const, message: "Smaller I must mean faster spin. ω₂ = I₁ω₁/I₂." },
          { value: w1 * Math.sqrt(I1 / I2), errorType: "conceptual" as const, message: "That conserves kinetic energy, which isn't conserved here. Angular momentum is." },
        ],
      };
    },
  },
  {
    id: "rot-concept",
    conceptId: "rotational-dynamics",
    kind: "conceptual",
    difficulty: 2,
    context: "rotational intuition",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A solid cylinder and a hoop of the same mass and radius race from rest down the same ramp, both rolling without slipping. Which arrives first?",
          options: ["The cylinder: less of its energy goes into spin", "The hoop: its mass is further out", "They tie: same mass and radius", "Whichever is heavier"],
          fb: ["Right. The cylinder has I = ½mR², so a third of its energy is rotational, versus half for the hoop.", "Mass at the rim means more rotational inertia, which soaks up more energy and slows it.", "Same m and R isn't enough: how the mass is distributed changes I.", "Mass cancels: v = √(2gh/(1 + k)) for any mass."],
        },
        {
          prompt: "Why does a helicopter need a tail rotor?",
          options: ["To cancel the reaction torque from driving the main rotor, which would spin the fuselage", "To provide forward thrust", "To add lift at the tail", "To cool the engine"],
          fb: ["Right. The engine torques the rotor one way and the rotor torques the body the other way; with no tail rotor angular momentum conservation would set the fuselage spinning.", "Forward flight comes from tilting the main rotor.", "The tail rotor pushes sideways, not up.", "It's a torque balance device."],
        },
        {
          prompt: "A spinning bicycle wheel held by its axle resists being tilted. What is going on?",
          options: ["Its angular momentum vector is large, and a torque only changes it at rate dL/dt = τ, sideways to L", "Air pressure holds it upright", "The spinning makes it heavier", "Friction in the bearings"],
          fb: ["Right. The torque from your tilt rotates L instead of tipping the wheel: that's gyroscopic precession.", "Air plays no part; it works in a vacuum.", "Mass doesn't change with spin.", "Better bearings make the effect stronger, not weaker."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about where the mass sits and what is conserved."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "rot-flywheel",
    conceptId: "rotational-dynamics",
    kind: "transfer",
    difficulty: 3,
    context: "energy stored in a flywheel",
    alsoExercises: ["work-energy"],
    generate(rng) {
      const m = rng.pick([5, 8, 12]);
      const R = rng.pick([0.15, 0.2, 0.25]);
      const rpm = rng.pick([20000, 30000, 40000]);
      const w = (rpm * 2 * Math.PI) / 60;
      const I = 0.5 * m * R * R;
      const ans = (0.5 * I * w * w) / 1000;
      return {
        prompt: md`A kinetic energy recovery system stores braking energy in a ${m} kg solid carbon-composite disk of radius ${R} m spinning at ${rpm} rpm. How much energy does it hold, in kilojoules?`,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "kJ", relTol: 0.003 },
        hints: [md`$E = \tfrac12 I\omega^2$ with $I = \tfrac12 mR^2$.`, md`Convert rpm to rad/s: multiply by $2\pi/60$.`],
        solution: [md`$\omega = ${rpm}\times2\pi/60 = ${fmt(w, 4)}$ rad/s, $I = ${fmt(I, 4)}$ kg·m².`, md`$E = \tfrac12\times${fmt(I, 4)}\times${fmt(w, 4)}^2 = ${fmt(ans * 1000, 4)}$ J $= ${fmt(ans, 4)}$ kJ.`, "Energy grows with ω², which is why flywheels spin as fast as their material strength allows."],
        misconceptions: [
          { value: (0.5 * I * rpm * rpm) / 1000, errorType: "unit" as const, message: "ω must be in rad/s. Multiply rpm by 2π/60 first." },
          { value: (0.5 * m * R * R * w * w) / 1000, errorType: "conceptual" as const, message: "That uses I = mR² (a hoop). A solid disk has I = ½mR²." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "rotational-dynamics",
  minutes: 45,
  objective: "Apply τ = Iα and conservation of angular momentum, compute moments of inertia and rotational kinetic energy, and analyse rolling without slipping.",
  stages: [
    {
      kind: "motivation",
      title: "Things that spin",
      body: md`Turbines, propellers, wheels, flywheels, reaction wheels that point space telescopes, helicopter rotors, a figure skater: much of engineering spins. Linear mechanics alone can't tell you how fast a turbine spools up, why a hoop loses a race to a disk, or why a satellite can turn itself around without firing a thruster.

Rotation has its own versions of force, mass and momentum, and once you see the parallels each one is a short step from what you already know.`,
    },
    {
      kind: "intuition",
      title: "Leverage and where the mass sits",
      body: md`To loosen a stuck bolt you push far from it, perpendicular to the handle. What turns the bolt is **torque**: force times lever arm.

How hard it is to spin something up depends not just on its mass but on how far that mass sits from the axis. A kilogram at the rim of a wheel resists spin four times more than a kilogram at half the radius, because it has to move twice as fast and the resistance goes as distance squared. That resistance is the **moment of inertia**, $I = \sum m r^2$.

Spin carries **angular momentum** $L = I\omega$, conserved unless an external torque acts. Pull your mass inward, $I$ drops, and you must spin faster.`,
      question: {
        type: "choice",
        prompt: "Two wheels have the same mass and radius. One is a solid disk, the other has nearly all its mass in the rim. Which needs more torque for the same angular acceleration?",
        options: ["The rim-heavy wheel", "The solid disk", "They're the same", "It depends on the speed"],
        explanation: "Mass further out means larger I = Σmr², and τ = Iα.",
      },
    },
    {
      kind: "formal",
      title: "The rotational toolkit",
      body: md`| Linear | Rotational (fixed axis) |
|---|---|
| position $x$ | angle $\theta$ (rad) |
| velocity $v$ | angular velocity $\omega$ (rad/s) |
| mass $m$ | moment of inertia $I = \int r^2\,dm$ |
| force $F$ | torque $\boldsymbol\tau = \mathbf r\times\mathbf F$, $|\tau| = rF\sin\theta$ |
| $F = ma$ | $\tau = I\alpha$ |
| $p = mv$ | $L = I\omega$ |
| $\tfrac12 mv^2$ | $\tfrac12 I\omega^2$ |

The torque is a [[cross-product]]: its direction is the axis of the twist. The moment of inertia is a [[multiple-integrals|mass integral]]. Common results, writing $I = k\,mR^2$:

| Body (about its symmetry axis) | $k$ |
|---|---|
| thin hoop or ring | $1$ |
| solid disk or cylinder | $\tfrac12$ |
| solid sphere | $\tfrac25$ |
| thin spherical shell | $\tfrac23$ |

**Parallel-axis theorem:** about an axis a distance $d$ from the centre of mass, $I = I_{cm} + md^2$.

**Rolling without slipping:** the contact point is momentarily at rest, so $v = \omega R$. Total kinetic energy is $\tfrac12 mv^2(1 + k)$, and down a slope of angle $\beta$, $a = g\sin\beta/(1 + k)$.

**Angular momentum** obeys $d\mathbf L/dt = \boldsymbol\tau_{\text{ext}}$. With no external torque, $\mathbf L$ is constant in size and direction.`,
    },
    {
      kind: "visualize",
      title: "The rolling race",
      simId: "rolling",
      params: { angle: 20, shape: 1 },
      intro: md`Four bodies of equal mass and radius start together down the same slope, plus a frictionless sliding block for reference. The highlighted one is the shape you pick.`,
      prediction: {
        type: "choice",
        prompt: "Rank the finishers: hoop, solid cylinder, solid sphere, spherical shell.",
        options: ["Sphere, cylinder, shell, hoop", "Hoop, shell, cylinder, sphere", "All tie", "Cylinder, sphere, hoop, shell"],
        explanation: "Smaller k means less energy locked in spin: sphere (0.4), cylinder (0.5), shell (0.67), hoop (1).",
      },
      explore: md`Change the slope. Does the finishing order ever change? Look at the readout for the fraction of kinetic energy in rotation: it is $k/(1 + k)$, independent of the angle.`,
    },
    {
      kind: "worked",
      title: "Worked example: spinning up a turbine",
      problem: md`A small gas turbine rotor has $I = 0.08$ kg·m². Starting from rest, the starter motor gives 15 N·m. How long until it reaches 30 000 rpm, and how much energy is stored then?`,
      steps: [
        { label: "Angular acceleration", body: md`$\alpha = \tau/I = 15/0.08 = 187.5$ rad/s².` },
        { label: "Target speed", body: md`$30\,000\times2\pi/60 = 3142$ rad/s, so $t = \omega/\alpha = 16.8$ s.` },
        { label: "Energy", body: md`$E = \tfrac12 I\omega^2 = \tfrac12\times0.08\times3142^2 = 395$ kJ, the same as a 1-tonne car at 100 km/h. A burst rotor is a serious hazard, which is why turbines have containment rings.` },
      ],
      takeaway: "Convert rpm to rad/s before anything else; every rotational formula assumes radians.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "rot-torque" },
    { kind: "independent", title: "On your own", templateIds: ["rot-inertia", "rot-rolling", "rot-angmom", "rot-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain torque, moment of inertia and angular momentum, how they relate, and why a solid cylinder beats a hoop down a ramp.",
      keyIdeas: ["τ = r × F, magnitude rF sin θ", "I = Σmr²: mass far from the axis counts more", "τ = Iα; L = Iω conserved without external torque", "Rotational KE ½Iω²", "Rolling: v = ωR, KE = ½mv²(1 + k); smaller k rolls faster"],
      modelAnswer: md`Torque is the turning effect of a force, $\tau = rF\sin\theta$, and it produces angular acceleration $\alpha = \tau/I$. The moment of inertia $I = \sum mr^2$ weights mass by the square of its distance from the axis. Angular momentum $L = I\omega$ changes only under external torque, so pulling mass inward spins you faster. A spinning body stores $\tfrac12 I\omega^2$. When rolling without slipping, $v = \omega R$ and the kinetic energy is $\tfrac12 mv^2(1 + k)$ where $I = kmR^2$; a solid cylinder ($k = \tfrac12$) puts less of its energy into spin than a hoop ($k = 1$), so it rolls faster.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[aircraft-stability|Aircraft stability]] is a balance of pitching moments about the centre of gravity.
- The vorticity of a fluid ([[vorticity]]) is twice the local angular velocity of fluid elements, and Kelvin's theorem is angular momentum conservation for a vortex tube: stretch it and it spins faster.
- Turbomachinery uses the angular momentum form of the [[momentum-control-volume|momentum equation]]: the Euler turbine equation.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["rot-inertia", "rot-rolling", "rot-flywheel"], count: 3, pass: 2 / 3 },
  ],
};
