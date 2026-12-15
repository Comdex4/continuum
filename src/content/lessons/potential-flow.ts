import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "pf-velocity",
    conceptId: "potential-flow",
    kind: "standard",
    difficulty: 1,
    context: "velocity from a potential",
    generate(rng) {
      const A = rng.pick([0.5, 1, 2, 3]);
      const x = rng.pick([1, 2, 3]);
      const y = rng.pick([1, 2, 4]);
      const corner = rng.pick([true, false]);
      const ans = corner ? 2 * A * Math.hypot(x, y) : A * Math.hypot(x, y);
      return {
        prompt: corner
          ? md`A flow has velocity potential $\phi = ${A}(x^2 - y^2)$ m²/s, with $x$ and $y$ in metres. What is the flow speed at $(${x}, ${y})$ m?`
          : md`A flow has velocity potential $\phi = ${A}\,xy$ m²/s, with $x$ and $y$ in metres. What is the flow speed at $(${x}, ${y})$ m?`,
        answerLabel: "|u| =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: [md`$u = \partial\phi/\partial x$, $v = \partial\phi/\partial y$: the velocity is the [[gradient]] of $\phi$.`, md`Then speed $= \sqrt{u^2 + v^2}$.`],
        solution: corner
          ? [md`$u = 2\cdot${A}x = ${2 * A * x}$, $v = -2\cdot${A}y = ${-2 * A * y}$ m/s.`, md`Speed $= \sqrt{${2 * A * x}^2 + ${2 * A * y}^2} = ${fmt(ans, 4)}$ m/s. This is flow into a 90° corner.`]
          : [md`$u = ${A}y = ${A * y}$, $v = ${A}x = ${A * x}$ m/s.`, md`Speed $= \sqrt{${A * y}^2 + ${A * x}^2} = ${fmt(ans, 4)}$ m/s.`],
        misconceptions: [
          { value: corner ? A * (x * x - y * y) : A * x * y, errorType: "conceptual" as const, message: "φ itself isn't the speed: differentiate it to get the velocity components." },
        ].filter((m) => Math.abs(Math.abs(m.value) - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "pf-half-body",
    conceptId: "potential-flow",
    kind: "standard",
    difficulty: 2,
    context: "Rankine half-body",
    generate(rng) {
      const U = rng.pick([2, 5, 10]);
      const Q = rng.pick([4, 6, 10, 15]);
      const askWidth = rng.pick([true, false]);
      const ans = askWidth ? Q / U : Q / (2 * Math.PI * U);
      return {
        prompt: askWidth
          ? md`A line source emitting ${Q} m²/s (per metre of depth) sits in a uniform stream of ${U} m/s. The dividing streamline forms a Rankine half-body. How wide does the body become far downstream?`
          : md`A line source emitting ${Q} m²/s (per metre of depth) sits in a uniform stream of ${U} m/s. How far upstream of the source is the stagnation point?`,
        answerLabel: askWidth ? "width =" : "distance =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.005 },
        hints: askWidth
          ? [md`Far downstream, all the source's output flows inside the body at the stream speed $U$.`, md`Width $= Q/U$.`]
          : [md`On the axis upstream of the source, the source's outward speed $Q/(2\pi r)$ cancels the stream $U$.`],
        solution: askWidth
          ? [md`Width $= Q/U = ${Q}/${U} = ${fmt(ans, 4)}$ m.`]
          : [md`$U = Q/(2\pi b)$ gives $b = Q/(2\pi U) = ${Q}/(2\pi\times${U}) = ${fmt(ans, 4)}$ m.`],
        misconceptions: askWidth
          ? [{ value: Q / (2 * Math.PI * U), errorType: "conceptual" as const, message: "That's the stagnation distance. Far downstream the body carries the source's whole output Q at speed U, so the width is Q/U." }]
          : [{ value: Q / U, errorType: "conceptual" as const, message: "The source's speed at radius r is Q/(2πr): include the 2π." }],
      };
    },
  },
  {
    id: "pf-cylinder-cp",
    conceptId: "potential-flow",
    kind: "standard",
    difficulty: 2,
    context: "pressure on a cylinder",
    generate(rng) {
      const U = rng.pick([10, 15, 20, 25]);
      const th = rng.pick([15, 20, 45, 60, 90]);
      const rho = 1.2;
      const s = Math.sin((th * Math.PI) / 180);
      const ans = 0.5 * rho * U * U * (1 - 4 * s * s);
      return {
        prompt: md`In potential flow past a circular cylinder (air, 1.2 kg/m³, free stream ${U} m/s), what is $p - p_\infty$ at a point on the surface ${th}° around from the front stagnation point?`,
        answerLabel: "p − p∞ =",
        answer: { type: "numeric", value: ans, unit: "Pa", relTol: 0.005, absTol: 0.5 },
        hints: [md`The surface speed is $2U\sin\theta$.`, md`Bernoulli: $p - p_\infty = \tfrac12\rho(U^2 - V^2)$, so $C_p = 1 - 4\sin^2\theta$.`],
        solution: [md`$C_p = 1 - 4\sin^2${th}° = ${fmt(1 - 4 * s * s, 4)}$.`, md`$p - p_\infty = \tfrac12\times1.2\times${U}^2\times${fmt(1 - 4 * s * s, 4)} = ${fmt(ans, 4)}$ Pa.`, th === 90 ? "The lowest pressure on the cylinder, three dynamic pressures below ambient." : "Pressure equals ambient at 30°, falls below it until 90°, then recovers symmetrically on the back."],
        misconceptions: [
          { value: 0.5 * rho * U * U * (1 - s * s), errorType: "conceptual" as const, message: "The surface speed is 2U sin θ, so the speed ratio squared is 4 sin² θ." },
          { value: -ans, errorType: "sign" as const, message: "Faster flow means lower pressure: p − p∞ = ½ρ(U² − V²)." },
        ].filter((m) => Math.abs(m.value - ans) > Math.max(1, 0.01 * Math.abs(ans))),
      };
    },
  },
  {
    id: "pf-stagnation",
    conceptId: "potential-flow",
    kind: "standard",
    difficulty: 3,
    context: "stagnation points of a spinning cylinder",
    generate(rng) {
      const a = rng.pick([0.1, 0.2, 0.5]);
      const U = rng.pick([5, 10, 20]);
      const ratio = rng.pick([0.2, 0.3, 0.5, 0.7, 0.85]);
      const G = 4 * Math.PI * U * a * ratio;
      const ans = (Math.asin(ratio) * 180) / Math.PI;
      return {
        prompt: md`A cylinder of radius ${a} m in a ${U} m/s stream carries a circulation of ${fmt(G, 4)} m²/s, turning the flow over its top faster. Both stagnation points move below the horizontal. By what angle below the horizontal does each sit?`,
        answerLabel: "angle =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.005 },
        hints: [md`On the surface the speed is $2U\sin\theta + \Gamma/(2\pi a)$ (with $\theta$ measured from the downstream axis). Set it to zero.`, md`$\sin\theta = -\Gamma/(4\pi Ua)$.`],
        solution: [md`$\Gamma/(4\pi Ua) = ${fmt(G, 4)}/(4\pi\times${U}\times${a}) = ${fmt(ratio, 3)}$.`, md`$\theta = -\arcsin(${fmt(ratio, 3)}) = -${fmt(ans, 4)}°$: both points sit ${fmt(ans, 4)}° below the horizontal, front and back.`, md`Lift per metre is $\rho U\Gamma$ (Kutta–Joukowski).`],
        misconceptions: [
          { value: (Math.asin(Math.min(1, G / (2 * Math.PI * U * a))) * 180) / Math.PI, errorType: "algebraic" as const, message: "The stream contributes 2U sin θ at the surface, so the condition is sin θ = −Γ/(4πUa)." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "pf-concept",
    conceptId: "potential-flow",
    kind: "conceptual",
    difficulty: 2,
    context: "ideal flow",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Potential flow predicts zero drag on a cylinder (d'Alembert's paradox). What does the real flow do that the model leaves out?",
          options: ["The boundary layer separates on the back, so pressure never recovers and a low-pressure wake forms", "The fluid compresses", "Gravity pulls the fluid down", "The cylinder vibrates"],
          fb: ["Right. Pressure drag comes from the missing pressure recovery behind the body: a viscous effect.", "At low speeds compressibility is negligible.", "Gravity only adds hydrostatic buoyancy.", "Vibration is a consequence of vortex shedding, not the cause of drag."],
        },
        {
          prompt: "Why can elementary potential flows be added together?",
          options: ["The velocity potential obeys Laplace's equation, which is linear", "Bernoulli's equation is linear", "Pressure is a scalar", "Viscosity is small"],
          fb: ["Right. Sums of solutions of ∇²φ = 0 are solutions too. Bernoulli, which gives the pressure, is not linear.", "p depends on V², so pressures don't add.", "Being scalar doesn't make it add.", "Neglecting viscosity is needed for the model, but linearity is what allows superposition."],
        },
        {
          prompt: "A spinning cylinder in a stream has a circulation Γ. Its lift per unit length is:",
          options: ["ρUΓ, perpendicular to the stream", "ρU²Γ", "Zero, as for any cylinder", "ρΓ²"],
          fb: ["Right: the Kutta–Joukowski theorem, the same law that gives an airfoil its lift.", "Check units: ρUΓ is N/m.", "Without circulation, yes; with it there is lift (the Magnus effect).", "Check units: that's not a force per length."],
        },
        {
          prompt: "What does a velocity potential φ require of a flow?",
          options: ["Irrotational: ∇ × u = 0", "Incompressible", "Steady", "Two-dimensional"],
          fb: ["Right. u = ∇φ exists only when the curl vanishes. Incompressibility then gives ∇²φ = 0.", "Compressible flows can still have a potential.", "Unsteady irrotational flows have one too.", "3D irrotational flows have one too."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Potential flow is inviscid and irrotational, and its governing equation is linear."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "pf-flettner",
    conceptId: "potential-flow",
    kind: "transfer",
    difficulty: 3,
    context: "thrust from a rotor sail",
    alsoExercises: ["airfoil-lift"],
    generate(rng) {
      const D = rng.pick([3, 4, 5]);
      const H = rng.pick([18, 24, 30]);
      const U = rng.pick([8, 10, 12]);
      const rho = 1.2;
      const a = D / 2;
      const ans = (4 * Math.PI * rho * U * U * a * H) / 1000;
      return {
        prompt: md`Some cargo ships carry Flettner rotors: tall spinning cylinders that turn wind into thrust by the Magnus effect. Prandtl's ideal-flow estimate of a rotor's maximum lift is the circulation at which the two stagnation points merge at the bottom of the cylinder. Estimate this maximum force on a rotor ${D} m in diameter and ${H} m tall in a ${U} m/s wind ($\rho = 1.2$ kg/m³).`,
        answerLabel: "L_max ≈",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [md`Stagnation points merge when $\Gamma/(4\pi Ua) = 1$.`, md`Then use Kutta–Joukowski over the height: $L = \rho U\Gamma H$.`],
        solution: [md`$\Gamma_{\max} = 4\pi Ua = 4\pi\times${U}\times${a} = ${fmt(4 * Math.PI * U * a, 4)}$ m²/s.`, md`$L = \rho U\Gamma H = 1.2\times${U}\times${fmt(4 * Math.PI * U * a, 4)}\times${H} = ${fmt(ans * 1000, 4)}$ N $\approx ${fmt(ans, 3)}$ kN.`, md`That is $C_L = 4\pi \approx 12.6$ on the projected area $DH$, several times what a wing sail achieves. Real rotors lose some of this to the viscous boundary layer and tip vortices, and need end plates to approach it.`],
        misconceptions: [
          { value: (2 * Math.PI * rho * U * U * a * H) / 1000, errorType: "algebraic" as const, message: "The stagnation points merge at Γ = 4πUa, not 2πUa." },
          { value: (4 * Math.PI * rho * U * U * D * H) / 1000, errorType: "magnitude" as const, message: "a is the radius, half the diameter." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "potential-flow",
  minutes: 50,
  objective: "Describe irrotational flow with a velocity potential and stream function, build flows around bodies by superposing elementary solutions, find their pressures with Bernoulli, and explain both the Magnus lift and the missing drag.",
  stages: [
    {
      kind: "motivation",
      title: "Flow fields from a handful of building blocks",
      body: md`Outside thin [[boundary-layer|boundary layers]] and wakes, the air around a wing or the water around a ship's bow is nearly inviscid and irrotational. Under those conditions the [[euler-equations|Euler equations]] collapse into a single linear equation, so complicated flows can be built by adding simple ones. That idea gave aerodynamics its first quantitative theories of lift. It still powers the panel methods used in early aircraft design and the pressure fields that boundary-layer calculations take as input.`,
    },
    {
      kind: "intuition",
      title: "A flow with no spin",
      body: md`Imagine tiny paddle wheels carried by the flow. If none of them turns, the flow is *irrotational* (zero [[curl]]), and the velocity can be written as the gradient of a single scalar, the velocity potential $\phi$, just as a conservative force is the gradient of a potential energy. If the fluid is also incompressible, $\nabla\cdot\mathbf u = 0$ turns into $\nabla^2\phi = 0$: [[laplacian|Laplace's equation]].

Laplace's equation is linear, so solutions add. Put a source in a uniform stream and you get the flow around a blunt nose. Put a source and a sink close together (a doublet) and you get the flow around a cylinder. Add a swirl and the cylinder gains lift.`,
      question: {
        type: "choice",
        prompt: "Two potential flows are added together. Which of these can NOT simply be added?",
        options: ["Their pressures", "Their velocity potentials", "Their stream functions", "Their velocity fields"],
        explanation: "Pressure comes from Bernoulli, p = p₀ − ½ρV², which depends on the square of the velocity: add velocities first, then compute pressure.",
      },
    },
    {
      kind: "formal",
      title: "Potential, stream function and the elementary flows",
      body: md`For 2D incompressible irrotational flow, the potential $\phi$ and stream function $\psi$ satisfy
$$u = \frac{\partial\phi}{\partial x} = \frac{\partial\psi}{\partial y},\qquad v = \frac{\partial\phi}{\partial y} = -\frac{\partial\psi}{\partial x},\qquad \nabla^2\phi = \nabla^2\psi = 0.$$
Lines of constant $\psi$ are streamlines; lines of constant $\phi$ cross them at right angles.

| Flow | $\psi$ (polar $r, \theta$) | Velocity |
|---|---|---|
| Uniform stream | $Ur\sin\theta$ | $U$ along $x$ |
| Source of strength $Q$ | $\dfrac{Q}{2\pi}\theta$ | $u_r = Q/(2\pi r)$ |
| Vortex of circulation $\Gamma$ (clockwise) | $\dfrac{\Gamma}{2\pi}\ln r$ | $u_\theta = -\Gamma/(2\pi r)$ |
| Doublet | $-\dfrac{\kappa\sin\theta}{r}$ | source + sink merged |

**Cylinder.** Stream + doublet with $\kappa = Ua^2$: $\psi = U\sin\theta\,(r - a^2/r)$, so $r = a$ is a streamline. The surface speed is $2U\sin\theta$, and Bernoulli, which holds everywhere in irrotational flow, gives
$$C_p = 1 - 4\sin^2\theta.$$
The pressure is symmetric front to back, so the drag is zero: **d'Alembert's paradox**.

**Spinning cylinder.** Add a vortex: the stagnation points move to $\sin\theta = -\Gamma/(4\pi Ua)$, the flow over the top speeds up, and the cylinder feels a lift
$$L' = \rho U\Gamma\quad\text{per unit length}$$
(the **Kutta–Joukowski theorem**). It holds for any 2D body, including the [[airfoil-lift|airfoil]], where the Kutta condition sets $\Gamma$.

**Half-body.** Stream + source: stagnation point $Q/(2\pi U)$ upstream of the source, far width $Q/U$.`,
    },
    {
      kind: "visualize",
      title: "Superposing simple flows",
      simId: "potential",
      params: { flow: 1, m: 0.4, g: 0.3 },
      intro: md`Streamlines are traced from the analytic velocity field; shading is $C_p$ from Bernoulli. Red dots mark stagnation points.`,
      prediction: {
        type: "choice",
        prompt: "On the plain cylinder, where is the pressure lowest?",
        options: ["At the top and bottom, where the speed reaches 2U", "At the front stagnation point", "At the back", "It is the same all round"],
        explanation: "The surface speed is 2U sin θ, maximal at θ = 90°, so C_p = 1 − 4 = −3 there.",
      },
      explore: md`Notice the perfect front–back symmetry of the plain cylinder: that symmetry is exactly why the drag is zero. Switch to the spinning cylinder and raise the spin: the stagnation points slide down, the top gets faster (bluer) and lift appears. Beyond a spin of 1 the stagnation point leaves the surface and a ring of fluid is carried round with the cylinder. Then try the source in a stream, a model for the nose of a bridge pier or a hill, and the source–sink pair, an early model of an airship hull.`,
    },
    {
      kind: "worked",
      title: "Worked example: the nose of a bridge pier",
      problem: md`A bridge pier 2 m wide with a rounded nose stands in a river flowing at 1.5 m/s. Model the nose as a Rankine half-body. Find the source strength, where the flow stagnates, and the pressure rise there.`,
      steps: [
        { label: "Source strength", body: md`The half-body's far width is $Q/U$, so $Q = U\times2 = 3$ m²/s per metre of depth.` },
        { label: "Stagnation point", body: md`$b = Q/(2\pi U) = 3/(2\pi\times1.5) = 0.318$ m upstream of the source, which fixes where the nose is.` },
        { label: "Pressure", body: md`At stagnation, $C_p = 1$: $\Delta p = \tfrac12\rho U^2 = \tfrac12\times1000\times1.5^2 = 1125$ Pa above the free stream, about 11 cm of water. That's why water piles up slightly against the pier.` },
        { label: "Reality check", body: md`Along the sides the flow speeds up (up to about $1.26U$ on a half-body), so the pressure drops below ambient and the river bed there is prone to scour. The model is good on the upstream side; downstream the real wake departs from it.` },
      ],
      takeaway: "Pick elementary flows whose dividing streamline has the shape you need; Bernoulli then gives the pressure everywhere.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "pf-velocity" },
    { kind: "independent", title: "On your own", templateIds: ["pf-half-body", "pf-cylinder-cp", "pf-stagnation", "pf-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what potential flow assumes, why flows can be superposed, how the flow around a cylinder is built, and what it gets right and wrong.",
      keyIdeas: ["Inviscid, incompressible, irrotational: u = ∇φ", "∇²φ = 0 is linear, so solutions superpose", "Uniform stream, source, vortex, doublet", "Cylinder = stream + doublet: C_p = 1 − 4 sin²θ", "Zero drag: d'Alembert's paradox", "Add circulation: lift ρUΓ (Kutta–Joukowski)"],
      modelAnswer: md`Potential flow assumes inviscid, incompressible, irrotational flow. Zero curl means the velocity is the gradient of a potential, and incompressibility then gives Laplace's equation, which is linear, so elementary solutions (uniform stream, source, sink, vortex, doublet) can be added. A stream plus a doublet produces flow around a cylinder with surface speed $2U\sin\theta$ and $C_p = 1 - 4\sin^2\theta$; adding a vortex shifts the stagnation points and produces lift $\rho U\Gamma$ per unit length. Pressures follow from Bernoulli after the velocities are added. The theory predicts the pressure well on the front of bodies and over attached flow such as on wings, but it predicts zero drag because it has no boundary layer, no separation and no wake.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[airfoil-lift|airfoil]] instrument maps the spinning-cylinder flow onto a wing shape with a conformal map: the Kutta condition picks the circulation.
- Panel methods cover a body with many sources and vortices and solve for their strengths: fast enough for early design before running full [[cfd-workflow|CFD]].
- [[boundary-layer|Boundary-layer]] theory takes the potential-flow pressure at the wall as its input, and [[flow-separation]] explains where the two part company.
- The same Laplace equation governs [[electric-potential|electrostatics]] and steady [[heat-conduction]], so the same superposition tricks work there.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["pf-cylinder-cp", "pf-stagnation", "pf-flettner"], count: 3, pass: 2 / 3 },
  ],
};
