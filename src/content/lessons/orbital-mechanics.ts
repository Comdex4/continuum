import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const MU = 398600; // km³/s²
const RE = 6371; // km

export const templates: ProblemTemplate[] = [
  {
    id: "orb-circular",
    conceptId: "orbital-mechanics",
    kind: "standard",
    difficulty: 2,
    context: "circular orbital speed",
    generate(rng) {
      const alt = rng.pick([400, 800, 2000, 35786]);
      const r = RE + alt;
      const ans = Math.sqrt(MU / r);
      return {
        prompt: md`What is the speed of a satellite in a circular orbit at ${alt.toLocaleString("en-US")} km altitude? Use $\mu = GM_\oplus = 398\,600$ km³/s² and Earth radius 6371 km.`,
        answerLabel: "v =",
        answer: { type: "numeric", value: ans, unit: "km/s", relTol: 0.005 },
        hints: [md`Gravity provides the centripetal force: $\dfrac{\mu m}{r^2} = \dfrac{mv^2}{r}$.`, "Use r measured from Earth's CENTRE."],
        solution: [md`$r = ${r}$ km; $v = \sqrt{\mu/r} = \sqrt{398\,600/${r}} = ${fmt(ans, 4)}$ km/s.`],
        misconceptions: [
          { value: Math.sqrt(MU / alt), errorType: "conceptual" as const, message: "Measure r from Earth's centre: add the 6371 km radius." },
          { value: Math.sqrt((2 * MU) / r), errorType: "conceptual" as const, message: "That's escape speed: √(2μ/r)." },
        ],
      };
    },
  },
  {
    id: "orb-period",
    conceptId: "orbital-mechanics",
    kind: "standard",
    difficulty: 2,
    context: "orbital period (Kepler's third law)",
    generate(rng) {
      const alt = rng.pick([400, 1000, 20200]);
      const a = RE + alt;
      const T = 2 * Math.PI * Math.sqrt(a ** 3 / MU);
      const ans = T / 60;
      return {
        prompt: md`Find the period, in minutes, of a circular orbit at ${alt.toLocaleString("en-US")} km altitude ($\mu = 398\,600$ km³/s², $R_\oplus = 6371$ km).`,
        answerLabel: "T =",
        answer: { type: "numeric", value: ans, unit: "minute", relTol: 0.005 },
        hints: [md`$T = 2\pi\sqrt{a^3/\mu}$.`],
        solution: [md`$a = ${a}$ km; $T = 2\pi\sqrt{${a}^3/398\,600} = ${fmt(T, 4)}$ s $= ${fmt(ans, 4)}$ min.`],
        misconceptions: [{ value: T, errorType: "unit" as const, message: "That's in seconds. Convert to minutes." }],
      };
    },
  },
  {
    id: "orb-escape",
    conceptId: "orbital-mechanics",
    kind: "standard",
    difficulty: 2,
    context: "escape speed",
    generate(rng) {
      const body = rng.pick([
        { name: "the Moon", mu: 4903, R: 1737 },
        { name: "Mars", mu: 42828, R: 3390 },
        { name: "Earth", mu: 398600, R: 6371 },
      ]);
      const ans = Math.sqrt((2 * body.mu) / body.R);
      return {
        prompt: md`What is the escape speed from the surface of ${body.name}? ($\mu = ${body.mu.toLocaleString("en-US").replace(/,/g, "\\,")}$ km³/s², radius ${body.R} km; ignore rotation and atmosphere.)`,
        answerLabel: "v_esc =",
        answer: { type: "numeric", value: ans, unit: "km/s", relTol: 0.005 },
        hints: [md`Escape when total energy reaches zero: $\tfrac12v^2 - \mu/R = 0$.`],
        solution: [md`$v_{\text{esc}} = \sqrt{2\mu/R} = \sqrt{2(${body.mu})/${body.R}} = ${fmt(ans, 4)}$ km/s, exactly $\sqrt2$ times the circular speed at that radius.`],
        misconceptions: [{ value: Math.sqrt(body.mu / body.R), errorType: "conceptual" as const, message: "√(μ/R) is circular-orbit speed; escape needs √(2μ/R)." }],
      };
    },
  },
  {
    id: "orb-concept",
    conceptId: "orbital-mechanics",
    kind: "conceptual",
    difficulty: 2,
    context: "how orbits work",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Astronauts on the International Space Station float because:",
          options: ["They and the station are in free fall together", "There is no gravity at that altitude", "The station's spin cancels gravity", "The air pressure holds them up"],
          fb: ["Right: gravity there is still about 90% of surface gravity, but everything falls around the Earth at the same rate.", "At 400 km, g is about 8.7 m/s².", "The ISS doesn't spin for gravity.", "Pressure inside is uniform; it doesn't hold anyone up."],
        },
        {
          prompt: "A spacecraft in a circular orbit fires its engine briefly forward along its velocity (prograde). Its new orbit is:",
          options: ["An ellipse with the burn point as periapsis; apoapsis is higher", "A larger circle", "The same circle, but faster", "It escapes immediately"],
          fb: ["Right: the burn point becomes the lowest point; the opposite side rises. A second burn there would circularise.", "One burn gives an ellipse; it takes two to reach a larger circle (a Hohmann transfer).", "Extra speed at one point changes the orbit's shape.", "Only if the speed reaches √2 times the circular speed."],
        },
        {
          prompt: "Higher circular orbits have:",
          options: ["Lower speeds and longer periods", "Higher speeds and shorter periods", "Higher speeds and longer periods", "The same speed"],
          fb: ["Right: v = √(μ/r) falls with r, and T ∝ r^(3/2) grows.", "Speed falls with radius.", "Speed falls with radius.", "Speed depends on radius."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["An orbit is continuous free fall; energy and angular momentum set its shape."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "orb-hohmann",
    conceptId: "orbital-mechanics",
    kind: "transfer",
    difficulty: 3,
    context: "first burn of a Hohmann transfer",
    alsoExercises: ["work-energy"],
    generate(rng) {
      const alt1 = rng.pick([300, 400, 500]);
      const alt2 = rng.pick([35786, 20200, 10000]);
      const r1 = RE + alt1;
      const r2 = RE + alt2;
      const a = (r1 + r2) / 2;
      const v1 = Math.sqrt(MU / r1);
      const vp = Math.sqrt(MU * (2 / r1 - 1 / a));
      const ans = vp - v1;
      return {
        prompt: md`A satellite in a circular ${alt1} km orbit starts a Hohmann transfer to ${alt2.toLocaleString("en-US")} km altitude. What velocity change $\Delta v$ is needed for the first burn? ($\mu = 398\,600$ km³/s², $R_\oplus = 6371$ km)`,
        answerLabel: "Δv =",
        answer: { type: "numeric", value: ans, unit: "km/s", relTol: 0.01 },
        hints: ["The transfer ellipse has periapsis r₁ and apoapsis r₂, so a = (r₁ + r₂)/2.", md`Vis-viva: $v^2 = \mu\left(\dfrac2r - \dfrac1a\right)$.`],
        solution: [md`$r_1 = ${r1}$, $r_2 = ${r2}$, $a = ${fmt(a, 5)}$ km. Circular speed $${fmt(v1, 4)}$ km/s; transfer periapsis speed $${fmt(vp, 4)}$ km/s; $\Delta v = ${fmt(ans, 3)}$ km/s.`],
        misconceptions: [{ value: Math.sqrt(MU / r1) - Math.sqrt(MU / r2), errorType: "conceptual", message: "You can't jump between circles directly. Compute the transfer ellipse's speed at periapsis with vis-viva." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "orbital-mechanics",
  minutes: 35,
  objective: "Compute circular and escape speeds, orbital periods and transfer burns using Newton's gravity, energy and the vis-viva equation.",
  stages: [
    {
      kind: "motivation",
      title: "Falling and missing",
      body: md`Newton imagined a cannon on a very tall mountain. Fire the ball faster and it lands farther away. Fire it fast enough, about 7.9 km/s near Earth's surface, and the ground curves away beneath it as fast as it falls: it never lands. That's an orbit.

Every satellite, GPS signal, space-station resupply and Mars mission depends on the few equations in this lesson.`,
    },
    {
      kind: "intuition",
      title: "Speed decides the shape",
      body: md`In a circular orbit, gravity supplies exactly the centripetal force needed to bend the path: $\mu/r^2 = v^2/r$, so $v = \sqrt{\mu/r}$.

Go a bit faster than that and gravity can't bend the path tightly enough: you climb, slowing as you trade kinetic for potential energy, then fall back. You're on an **ellipse**. Go $\sqrt2$ times faster and your kinetic energy outweighs the gravitational binding: you **escape** on a parabola, or a hyperbola if faster still.

Specific orbital energy $\varepsilon = \tfrac12v^2 - \mu/r$ decides it: negative is bound, zero or positive escapes.`,
      question: {
        type: "choice",
        prompt: "Circular speed at some radius is 7.7 km/s. What's the escape speed there?",
        options: ["About 10.9 km/s", "15.4 km/s", "7.7 km/s", "About 8.5 km/s"],
        explanation: "v_esc = √2 × v_circ = 1.414 × 7.7 ≈ 10.9 km/s.",
      },
    },
    {
      kind: "formal",
      title: "The equations of two-body motion",
      body: md`With $\mu = GM$ (for Earth, $398\,600$ km³/s²) and $r$ measured from the body's centre:

| Quantity | Formula |
|---|---|
| Circular speed | $v_c = \sqrt{\mu/r}$ |
| Escape speed | $v_{\text{esc}} = \sqrt{2\mu/r}$ |
| Specific energy | $\varepsilon = \tfrac12v^2 - \dfrac\mu r = -\dfrac{\mu}{2a}$ |
| Vis-viva | $v^2 = \mu\left(\dfrac2r - \dfrac1a\right)$ |
| Period (Kepler III) | $T = 2\pi\sqrt{a^3/\mu}$ |
| Ellipse | $r_p = a(1 - e)$, $r_a = a(1 + e)$ |

Angular momentum $h = rv_\perp$ is also conserved, so a spacecraft moves fastest at periapsis.

**Hohmann transfer** between circular orbits $r_1\to r_2$: an ellipse with $a = (r_1 + r_2)/2$, needing one burn at each end.`,
    },
    {
      kind: "visualize",
      title: "From circle to escape",
      simId: "orbit",
      params: { v: 1.0, alt: 400 },
      intro: md`A satellite starts at periapsis with a multiple of the local circular speed. The dashed curve is the exact Kepler conic; the bright trail is a numerical integration of $\ddot{\mathbf r} = -\mu\mathbf r/r^3$.`,
      prediction: {
        type: "choice",
        prompt: "Raise the speed from 1.00 to 1.20 × circular. Roughly how much longer does the orbit take?",
        options: ["More than twice as long", "20% longer", "The same", "It escapes"],
        explanation: "At 1.2 v_c, a = r/(2 − 1.44) ≈ 1.79r, and T ∝ a^(3/2) ≈ 2.4 times longer. Small speed changes make big orbit changes.",
      },
      explore: md`Find the speed multiple where the orbit stops closing. Check that it's $\sqrt2\approx1.414$.`,
    },
    {
      kind: "worked",
      title: "Worked example: geostationary orbit",
      problem: md`At what altitude does a circular orbit have a period of one sidereal day (86 164 s)?`,
      steps: [
        { label: "Kepler III", body: md`$a = \left(\mu\,T^2/4\pi^2\right)^{1/3} = \left(398\,600\times86\,164^2/39.48\right)^{1/3}$.` },
        { label: "Compute", body: md`$a\approx 42\,164$ km.` },
        { label: "Altitude", body: md`$42\,164 - 6371 = 35\,793$ km ≈ 35 786 km (the small difference is from Earth's equatorial radius, 6378 km).` },
        { label: "Speed", body: md`$v = \sqrt{\mu/a} = 3.07$ km/s.` },
      ],
      takeaway: "Kepler's third law turns a desired period into an orbit size.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "orb-circular" },
    { kind: "independent", title: "On your own", templateIds: ["orb-period", "orb-escape", "orb-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what an orbit is, and how speed determines whether it is circular, elliptical or escaping.",
      keyIdeas: ["Orbit = free fall that keeps missing", "v_c = √(μ/r) from gravity = centripetal force", "ε = ½v² − μ/r: negative bound, ≥ 0 escape", "v_esc = √2 v_c", "T = 2π√(a³/μ); vis-viva v² = μ(2/r − 1/a)"],
      modelAnswer: md`An orbit is free fall with enough sideways speed that the body keeps missing the planet. In a circular orbit gravity exactly supplies the centripetal force, giving $v = \sqrt{\mu/r}$. Faster than that, the path becomes an ellipse with the starting point as periapsis; at $\sqrt2$ times circular speed the specific energy $\tfrac12v^2 - \mu/r$ reaches zero and it escapes. Kepler's third law $T = 2\pi\sqrt{a^3/\mu}$ gives periods, and vis-viva gives the speed anywhere on an orbit.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Launch vehicles must reach about 7.8 km/s, plus losses to gravity and [[lift-drag-coefficients|drag]].
- Re-entry turns orbital kinetic energy into heat through [[shock-waves|shock waves]].
- [[momentum|Impulses]] (burns) are how every orbit change is made.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["orb-circular", "orb-escape", "orb-hohmann"], count: 3, pass: 2 / 3 },
  ],
};
