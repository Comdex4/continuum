import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "dt-cube",
    conceptId: "divergence-theorem",
    kind: "standard",
    difficulty: 2,
    context: "flux out of a cube",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([1, 2, -1]);
      const c = rng.pick([2, 3, 1]);
      const L = rng.pick([2, 3, 0.5]);
      const div = a + b + c;
      const ans = div * L ** 3;
      return {
        prompt: md`Find the total outward flux of $\mathbf F = (${a}x,\; ${b}y,\; ${c}z)$ through the surface of the cube $0\le x, y, z\le ${L}$.`,
        answerLabel: "Flux =",
        answer: { type: "numeric", value: ans, relTol: 1e-6, absTol: 1e-9 },
        hints: [md`Use the divergence theorem: flux $= \iiint_V \nabla\cdot\mathbf F\,dV$.`, md`$\nabla\cdot\mathbf F = ${div}$, a constant, so the integral is ${div} × volume.`],
        solution: [md`$\nabla\cdot\mathbf F = ${a} + (${b}) + ${c} = ${div}$, and $V = ${L}^3 = ${fmt(L ** 3, 4)}$. Flux $= ${fmt(ans, 5)}$.`, "Six surface integrals collapse into one volume integral of a constant."],
        misconceptions: [
          { value: div * L * L, errorType: "conceptual" as const, message: "Multiply the divergence by the VOLUME (L³), not a face area." },
          { value: div * 6 * L * L, errorType: "conceptual" as const, message: "The divergence integrates over the volume, not the surface area." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "dt-sphere",
    conceptId: "divergence-theorem",
    kind: "standard",
    difficulty: 2,
    context: "flux through a sphere",
    generate(rng) {
      const R = rng.pick([1, 2, 3]);
      const k = rng.pick([1, 2, 3]);
      const ans = 4 * Math.PI * k * R ** 3;
      return {
        prompt: md`Find the outward flux of $\mathbf F = ${k === 1 ? "" : k}\,(x, y, z)$ through the sphere of radius ${R} centred on the origin.`,
        answerLabel: "Flux =",
        answer: { type: "numeric", value: ans, relTol: 0.002 },
        hints: [md`$\nabla\cdot\mathbf F = ${3 * k}$.`, md`The sphere's volume is $\tfrac43\pi R^3$.`],
        solution: [md`Flux $= ${3 * k}\cdot\tfrac43\pi(${R})^3 = ${4 * k * R ** 3}\pi\approx ${fmt(ans, 5)}$.`, md`Check on the surface: $\mathbf F\cdot\hat{\mathbf n} = ${k}R$ everywhere, times area $4\pi R^2$, gives the same $${4 * k}\pi R^3$.`],
        misconceptions: [
          { value: 4 * Math.PI * k * R * R, errorType: "conceptual" as const, message: "On the sphere |F| = kR, not k: the flux is kR × 4πR²." },
          { value: (4 / 3) * Math.PI * k * R ** 3, errorType: "algebraic" as const, message: "∇·(x, y, z) = 3, not 1." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "dt-source",
    conceptId: "divergence-theorem",
    kind: "standard",
    difficulty: 3,
    context: "speed around a point source",
    generate(rng) {
      const Q = rng.pick([0.5, 2, 4]);
      const r = rng.pick([0.5, 1, 2]);
      const ans = Q / (4 * Math.PI * r * r);
      return {
        prompt: md`A small spherical outlet releases fluid at $Q = ${Q}$ m³/s, spreading equally in all directions. What is the radial speed at distance $r = ${r}$ m?`,
        answerLabel: "u_r =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.005 },
        hints: ["Every sphere around the source carries the same flux Q (no sources between them).", md`$Q = u_r\cdot 4\pi r^2$.`],
        solution: [md`$u_r = \dfrac{Q}{4\pi r^2} = \dfrac{${Q}}{4\pi(${r})^2} = ${fmt(ans, 4)}$ m/s.`, "This is why speed falls as 1/r² away from a 3D source: the same flow spreads over ever larger spheres."],
        misconceptions: [
          { value: Q / (2 * Math.PI * r), errorType: "conceptual" as const, message: "That's the 2D (line source) result. In 3D the flux spreads over a sphere's area 4πr²." },
          { value: Q / ((4 / 3) * Math.PI * r ** 3), errorType: "conceptual" as const, message: "Divide by the surface area the flow crosses, not the enclosed volume." },
        ].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "dt-concept",
    conceptId: "divergence-theorem",
    kind: "conceptual",
    difficulty: 2,
    context: "meaning of the divergence theorem",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "An incompressible flow (∇·u = 0) passes through a closed box with no sources inside. The net volume flux out of the box is:",
          options: ["Zero", "Positive", "Negative", "Equal to the box volume"],
          fb: ["Right: whatever enters must leave. That's the integral form of continuity.", "Positive net outflow would need a source inside.", "Negative net outflow would need a sink inside.", "Flux has units of volume per time; with ∇·u = 0 it's zero."],
        },
        {
          prompt: "The divergence theorem connects:",
          options: ["A volume integral of ∇·F to the flux of F through the bounding surface", "A line integral to a surface integral of ∇×F", "The gradient to a potential difference", "Divergence and curl"],
          fb: ["Right: what's produced inside equals what flows out.", "That's Stokes' theorem.", "That's the gradient (fundamental) theorem for line integrals.", "They are separate quantities; the theorem links div to flux."],
        },
        {
          prompt: "Finite-volume CFD codes use the divergence theorem to:",
          options: ["Turn volume integrals of flux divergences into sums of fluxes over cell faces", "Avoid computing pressure", "Make the flow irrotational", "Eliminate the need for a mesh"],
          fb: ["Right: what leaves one cell through a face enters its neighbour, so conservation is exact.", "Pressure is still needed.", "It doesn't change the physics, only how it's discretised.", "The faces of mesh cells are exactly the surfaces it needs."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Total production inside = net flow out through the boundary."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "dt-heating",
    conceptId: "divergence-theorem",
    kind: "transfer",
    difficulty: 3,
    context: "heat flux leaving a chip",
    alsoExercises: ["temperature-heat"],
    generate(rng) {
      const P = rng.pick([5, 20, 65]);
      const side = rng.pick([10, 20, 30]);
      const A = 6 * (side / 1000) ** 2;
      const ans = P / A;
      return {
        prompt: md`A cube-shaped component ${side} mm on a side dissipates ${P} W internally in steady state, losing heat evenly through all six faces. Using the divergence theorem, what is the average heat flux through its surface?`,
        answerLabel: "q =",
        answer: { type: "numeric", value: ans, unit: "W/m^2", relTol: 0.005 },
        hints: [md`In steady state $\iiint\dot q\,dV = \oint\mathbf q\cdot\hat{\mathbf n}\,dA$: all the power generated must cross the surface.`, `Surface area = 6 × (${side} mm)².`],
        solution: [md`$A = 6(${side / 1000})^2 = ${fmt(A, 4)}$ m², so $q = ${P}/${fmt(A, 4)} = ${fmt(ans, 4)}$ W/m².`],
        misconceptions: [{ value: P / (A / 6), errorType: "conceptual", message: "Heat leaves through all six faces, not one." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "divergence-theorem",
  minutes: 30,
  objective: "Use the divergence theorem to convert between flux through a closed surface and the volume integral of divergence, and apply it to conservation laws.",
  stages: [
    {
      kind: "motivation",
      title: "Count at the border, not everywhere",
      body: md`To know how much water a lake gains each hour, you could measure every spring on its floor, or just gauge the rivers flowing in and out. The **divergence theorem** guarantees the two answers match.

This is the bridge between the *integral* form of physical laws (what flows through the walls of a control volume) and their *differential* form (what happens at a point). It is also the foundation of the finite-volume method that most CFD codes are built on.`,
    },
    {
      kind: "intuition",
      title: "Internal flows cancel",
      body: md`Chop a region into tiny boxes. Each box's net outflow is $(\nabla\cdot\mathbf F)\,dV$. Now add them up. Wherever two boxes share a face, the flow leaving one enters the other: those contributions cancel exactly. All that survives is the flux through the **outer** surface.
$$\sum_{\text{boxes}}(\nabla\cdot\mathbf F)\,dV = \text{flux through the boundary}.$$
That's the whole theorem. Divergence counts sources; the boundary flux counts what escapes; in a steady state they must agree.`,
      question: {
        type: "choice",
        prompt: "A field has ∇·F = 2 everywhere. The flux out of a region of volume 5 is:",
        options: ["10", "2", "5", "Depends on the shape of the region"],
        explanation: "∭ 2 dV = 2 × 5 = 10, regardless of the region's shape.",
      },
    },
    {
      kind: "formal",
      title: "The theorem (Gauss)",
      body: md`For a region $V$ with closed boundary surface $S$ and outward unit normal $\hat{\mathbf n}$:
$$\iiint_V\nabla\cdot\mathbf F\,dV = \oiint_S\mathbf F\cdot\hat{\mathbf n}\,dA.$$
In 2D it reads $\iint_A\nabla\cdot\mathbf F\,dA = \oint_C\mathbf F\cdot\hat{\mathbf n}\,ds$.

**Conservation laws.** For a quantity with density $\phi$, flux $\mathbf J$ and source $s$:
$$\frac{d}{dt}\iiint_V\phi\,dV = -\oiint_S\mathbf J\cdot\hat{\mathbf n}\,dA + \iiint_V s\,dV.$$
Applying the theorem to the surface term and shrinking $V$ gives the differential form $\partial_t\phi + \nabla\cdot\mathbf J = s$. With $\phi = \rho$ and $\mathbf J = \rho\mathbf u$, this is [[continuity-differential|the continuity equation]].

**Watch out:** the theorem needs $\mathbf F$ smooth inside $V$. A point source at the origin ($\mathbf F = \hat{\mathbf r}/r^2$) has zero divergence everywhere except the origin, yet its flux through any sphere around it is $4\pi$.`,
    },
    {
      kind: "visualize",
      title: "Flux through a box",
      simId: "vector-field",
      params: { field: 2, overlay: 1, bx: 0.6, by: 0.4, bs: 1, particles: 0 },
      intro: md`A point source sits at the origin. The readouts give the box's net outflow $\oint\mathbf u\cdot\hat{\mathbf n}\,ds$ and the divergence at the box centre. By the theorem, the outflow equals $\iint\nabla\cdot\mathbf u\,dA$ over the box.`,
      prediction: {
        type: "choice",
        prompt: "Move the box so it contains the origin. What happens to the outflow?",
        options: ["It jumps to the source strength and stays there wherever the box is, as long as it contains the origin", "It stays zero", "It grows with box size", "It becomes negative"],
        explanation: "All the divergence is concentrated at the source point. Any box enclosing it captures the full strength m; any box missing it captures zero.",
      },
      explore: md`Switch to the Expansion field, where the divergence is the same everywhere: now outflow grows with box area. Then try Solid rotation: no matter where the box goes, the outflow is zero.`,
    },
    {
      kind: "worked",
      title: "Worked example: a cylinder",
      problem: md`Find the outward flux of $\mathbf F = (x, y, z^2)$ through the closed cylinder $x^2 + y^2\le 4$, $0\le z\le 3$.`,
      steps: [
        { label: "Divergence", body: md`$\nabla\cdot\mathbf F = 1 + 1 + 2z = 2 + 2z$.` },
        { label: "Set up", body: md`$\iiint(2 + 2z)\,dV = \int_0^3(2 + 2z)\cdot(\text{area } 4\pi)\,dz$, since the integrand depends only on $z$.` },
        { label: "Integrate", body: md`$4\pi\big[2z + z^2\big]_0^3 = 4\pi(6 + 9) = 60\pi\approx 188.5$.` },
        { label: "Check one face", body: md`Directly, the top face ($z = 3$) contributes $9\times 4\pi = 36\pi$, the side contributes $|\mathbf F_{\text{radial}}| = 2$ over area $2\pi\cdot2\cdot3$, giving $24\pi$, and the bottom contributes 0. Total $60\pi$. ✓` },
      ],
      takeaway: "Three surface integrals became one volume integral; the direct check confirms it.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "dt-cube" },
    { kind: "independent", title: "On your own", templateIds: ["dt-sphere", "dt-source", "dt-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the divergence theorem and explain why it is true and why it matters for conservation laws.",
      keyIdeas: ["∭ ∇·F dV = ∯ F·n dA", "Interior fluxes cancel between neighbouring cells", "Converts integral conservation laws to differential form", "Basis of the finite-volume method", "Needs F smooth inside; point sources break it"],
      modelAnswer: md`The volume integral of $\nabla\cdot\mathbf F$ over a region equals the outward flux of $\mathbf F$ through its closed boundary. It's true because, if you split the region into small cells, the flux leaving one cell through a shared face enters its neighbour, so only the outer surface survives. It lets us turn the integral (control-volume) form of a conservation law into the differential form $\partial_t\phi + \nabla\cdot\mathbf J = s$, and it is the foundation of finite-volume CFD, where fluxes through cell faces are balanced exactly.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[continuity-differential|differential continuity equation]] follows by applying the theorem to a control volume.
- The [[finite-volume|finite-volume method]] is a discrete divergence theorem: each cell balances fluxes through its faces.
- Gauss's law in electrostatics, $\oint\mathbf E\cdot d\mathbf A = Q/\varepsilon_0$, is the same theorem applied to $\nabla\cdot\mathbf E = \rho/\varepsilon_0$.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["dt-cube", "dt-source", "dt-heating"], count: 3, pass: 2 / 3 },
  ],
};
