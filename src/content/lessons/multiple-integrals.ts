import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "mi-rect",
    conceptId: "multiple-integrals",
    kind: "standard",
    difficulty: 2,
    context: "integral over a rectangle",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([2, 3, 4]);
      const c = rng.pick([1, 2, 6]);
      const ans = (c * a * a * b * b) / 4;
      return {
        prompt: md`Evaluate $\displaystyle\iint_R ${c === 1 ? "" : c}xy\,dA$ over the rectangle $R = [0, ${a}]\times[0, ${b}]$.`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: ans, relTol: 0.0005 },
        hints: [md`Iterate: $\int_0^{${a}}\left(\int_0^{${b}} ${c === 1 ? "" : c}xy\,dy\right)dx$.`, md`On a rectangle a product splits: $${c === 1 ? "" : c}\left(\int_0^{${a}}x\,dx\right)\left(\int_0^{${b}}y\,dy\right)$.`],
        solution: [md`$${c}\times\dfrac{${a}^2}{2}\times\dfrac{${b}^2}{2} = ${fmt(ans, 5)}$.`],
        misconceptions: [
          { value: c * a * a * b * b, errorType: "algebraic", message: "∫ x dx = x²/2: each one-variable integral brings a factor ½." },
          { value: (c * a * a * b * b) / 2, errorType: "algebraic", message: "Both integrals contribute a ½: the total factor is ¼." },
        ],
      };
    },
  },
  {
    id: "mi-triangle",
    conceptId: "multiple-integrals",
    kind: "standard",
    difficulty: 3,
    context: "variable limits",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const k = rng.pick([3, 6, 12]);
      const ans = (k * a ** 3) / 6;
      return {
        prompt: md`Evaluate $\displaystyle\int_0^{${a}}\!\!\int_0^{x} ${k}y\,dy\,dx$ over the triangle $0\le y\le x\le ${a}$.`,
        answerLabel: "integral =",
        answer: { type: "numeric", value: ans, relTol: 0.0005 },
        hints: [md`Inner integral first, with $x$ held fixed: $\int_0^{x} ${k}y\,dy = ${k / 2}x^2$.`, md`Then $\int_0^{${a}} ${k / 2}x^2\,dx$.`],
        solution: [md`Inner: $${k / 2}x^2$.`, md`Outer: $${k / 2}\cdot\dfrac{${a}^3}{3} = ${fmt(ans, 5)}$.`],
        misconceptions: [{ value: (k * a ** 3) / 2, errorType: "conceptual", message: "The inner limit is y = x, not y = a: the region is a triangle, not a square." }],
      };
    },
  },
  {
    id: "mi-polar",
    conceptId: "multiple-integrals",
    kind: "standard",
    difficulty: 3,
    context: "mass of a disk in polar coordinates",
    generate(rng) {
      const R = rng.pick([0.5, 1, 2, 3]);
      const s0 = rng.pick([2, 5, 10]);
      const M = 2 * Math.PI * s0 * R * R * (1 / 2 + 1 / 3);
      return {
        prompt: md`A disk of radius ${R} m has areal density $\sigma(r) = ${s0}\,(1 + r/${R})$ kg/m², increasing toward the rim. Find its mass.`,
        answerLabel: "M =",
        answer: { type: "numeric", value: M, unit: "kg", relTol: 0.002 },
        hints: [md`In polar coordinates $dA = r\,dr\,d\theta$.`, md`$M = \int_0^{2\pi}\!\int_0^{${R}} ${s0}(1 + r/${R})\,r\,dr\,d\theta$.`],
        solution: [md`$\int_0^{R}(r + r^2/R)\,dr = R^2/2 + R^2/3 = \tfrac56R^2$.`, md`$M = 2\pi\times${s0}\times\tfrac56\times${R}^2 = ${fmt(M, 4)}$ kg.`],
        misconceptions: [{ value: 2 * Math.PI * s0 * (R + R / 2), errorType: "conceptual" as const, message: "dA = r dr dθ: you dropped the Jacobian factor r." }].filter((m) => Math.abs(m.value - M) > 1e-6),
      };
    },
  },
  {
    id: "mi-concept",
    conceptId: "multiple-integrals",
    kind: "conceptual",
    difficulty: 2,
    context: "setting up a double integral",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`$\iint_R 1\,dA$ gives:`,
          options: ["The area of R", "The volume above R", "Zero", "The perimeter of R"],
          fb: ["Right: summing ΔA over all cells adds up to the area.", "Volume would need a height function f(x, y).", "A sum of positive cell areas isn't zero.", "Perimeter is a line integral around the boundary."],
        },
        {
          prompt: md`Why does the polar area element have an extra factor: $dA = r\,dr\,d\theta$?`,
          options: ["A small polar cell is about Δr wide and rΔθ long", "To convert degrees to radians", "Because r is always 1 on the unit circle", "It's a convention with no geometric meaning"],
          fb: ["Right: arcs farther out are longer, so cells there are bigger.", "Angles are in radians already; the factor is geometric.", "r varies across the region.", "It's the area of the cell, so it has a clear meaning."],
        },
        {
          prompt: md`Switching the order of integration over a non-rectangular region requires:`,
          options: ["Redrawing the region and rewriting the limits", "Nothing: just swap dx and dy", "Changing the integrand", "Taking the negative"],
          fb: ["Right: the limits describe the region and must be re-derived for the other order.", "The limits depend on which variable is inner.", "The integrand stays the same.", "The value doesn't change sign."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A double integral sums f · ΔA over small cells covering the region."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "mi-gate",
    conceptId: "multiple-integrals",
    kind: "transfer",
    difficulty: 3,
    context: "hydrostatic force on a gate",
    alsoExercises: ["hydrostatic-pressure"],
    generate(rng) {
      const W = rng.pick([1, 2, 3, 4]);
      const H = rng.pick([1.5, 2, 3, 4]);
      const F = (1000 * 9.81 * W * H * H) / 2;
      return {
        prompt: md`A vertical rectangular sluice gate ${W} m wide holds back water whose surface is level with the gate's top edge. The gate is ${H} m tall. Gauge pressure at depth $y$ is $\rho g y$ ($\rho = 1000$ kg/m³, $g = 9.81$ m/s²). Find the total force on the gate.`,
        answerLabel: "F =",
        answer: { type: "numeric", value: F, unit: "N", relTol: 0.005 },
        hints: [md`$F = \iint p\,dA = \int_0^{${W}}\!\int_0^{${H}} \rho g y\,dy\,dx$.`, md`The width integral just multiplies by ${W}.`],
        solution: [md`$F = \rho g W\int_0^{H}y\,dy = \rho g W H^2/2$.`, md`$= 1000\times9.81\times${W}\times${H}^2/2 = ${fmt(F, 4)}$ N $\approx ${fmt(F / 1000, 3)}$ kN.`],
        misconceptions: [{ value: 1000 * 9.81 * H * W * H, errorType: "conceptual", message: "Pressure varies with depth: using the bottom pressure over the whole gate doubles the force. Use the average, ρgH/2." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "multiple-integrals",
  minutes: 40,
  objective: "Set up and evaluate double integrals over rectangles, general regions and disks, as iterated integrals and in polar coordinates.",
  stages: [
    {
      kind: "motivation",
      title: "Totals over areas and volumes",
      body: md`A dam wall feels water pressure that grows with depth, so the force on each patch is different. A plate might be denser near its rim. Air flows through a duct faster at the centre than near the walls.

To find the total force, total mass, or total flow rate, you have to add up a quantity that varies over a *region*, not just along a line. That's a **multiple integral**: the [[definite-integral|definite integral]]'s idea of slicing and summing, done in two or three dimensions.`,
    },
    {
      kind: "intuition",
      title: "Cells, then strips",
      body: md`Cover the region with a fine grid of small cells, each of area $\Delta A$. Multiply the value of $f$ at each cell by its area and add everything up: as the cells shrink, the sum becomes $\iint_R f\,dA$. If $f$ is a height, it's the volume under the surface; if $f$ is a density, it's the mass.

To compute it, add in an organised way: first sum along a thin **strip** (a one-variable integral with the other variable held fixed), then add up the strips. That's an **iterated integral**. For a region that isn't a rectangle, the strip's ends depend on where the strip is, so the inner limits are functions.`,
      question: {
        type: "choice",
        prompt: md`For the triangle $0\le y\le x\le 1$, integrating $dy$ first, the inner limits are:`,
        options: ["y from 0 to x", "y from 0 to 1", "y from x to 1", "x from 0 to y"],
        explanation: "At a fixed x, a vertical strip runs from the bottom edge y = 0 up to the slanted edge y = x.",
      },
    },
    {
      kind: "formal",
      title: "Iterated and polar integrals",
      body: md`**Fubini's theorem.** For continuous $f$ on a rectangle $[a, b]\times[c, d]$:
$$\iint_R f\,dA = \int_a^b\!\!\int_c^d f(x, y)\,dy\,dx = \int_c^d\!\!\int_a^b f(x, y)\,dx\,dy.$$

**General regions.** If $R = \{a\le x\le b,\ g_1(x)\le y\le g_2(x)\}$:
$$\iint_R f\,dA = \int_a^b\!\!\int_{g_1(x)}^{g_2(x)} f(x, y)\,dy\,dx.$$

**Polar coordinates.** With $x = r\cos\theta$, $y = r\sin\theta$, a small cell has area $dA = r\,dr\,d\theta$:
$$\iint_R f\,dA = \int_{\alpha}^{\beta}\!\!\int_{r_1}^{r_2} f(r\cos\theta, r\sin\theta)\,r\,dr\,d\theta.$$

**Triple integrals** $\iiint_V f\,dV$ work the same way; in cylindrical coordinates $dV = r\,dr\,d\theta\,dz$, in spherical $dV = \rho^2\sin\phi\,d\rho\,d\phi\,d\theta$.

**Uses**: area $\iint 1\,dA$, mass $\iint\sigma\,dA$, centroid $\bar x = \frac1A\iint x\,dA$, force $\iint p\,dA$, flow rate $\iint u\,dA$.`,
    },
    {
      kind: "visualize",
      title: "Filling a region with cells",
      simId: "double-integral",
      params: { region: 0, fn: 3, n: 4, order: 0, s: 0.5 },
      intro: md`Cells cover the region; each contributes $f(\text{centre})\times\Delta A$, coloured by the value of $f$. The readouts compare the cell sum with the exact integral.`,
      prediction: {
        type: "choice",
        prompt: "Switch to the Disk and increase the cell count. Compared with the rectangle, the error will shrink:",
        options: ["More slowly, because cells straddle the curved edge", "Faster, because disks are symmetric", "At the same rate", "Not at all"],
        explanation: "On a rectangle only the midpoint error matters (∝ ΔA). On a disk, cells along the curved edge are either fully counted or dropped, adding a boundary error that decays more slowly and erratically.",
      },
      explore: md`Choose "dy then dx" and slide the strip across the triangle: the strip's top end follows the line $y = x$, so the inner limit depends on $x$. On the disk with $f = x\cdot y$, coloured cells cancel in pairs by symmetry, and the exact answer is zero.`,
    },
    {
      kind: "worked",
      title: "Worked example: flow rate through a pipe",
      problem: md`Laminar flow in a pipe of radius $a$ has velocity $u(r) = U_{\max}(1 - r^2/a^2)$. Find the volume flow rate $Q = \iint u\,dA$ and the mean velocity.`,
      steps: [
        { label: "Polar set-up", body: md`$Q = \int_0^{2\pi}\!\int_0^{a} U_{\max}\left(1 - \frac{r^2}{a^2}\right) r\,dr\,d\theta$.` },
        { label: "Inner integral", body: md`$\int_0^a (r - r^3/a^2)\,dr = \frac{a^2}{2} - \frac{a^2}{4} = \frac{a^2}{4}$.` },
        { label: "Result", body: md`$Q = 2\pi U_{\max}\,a^2/4 = \tfrac12 U_{\max}\pi a^2$, so the mean velocity is $Q/(\pi a^2) = U_{\max}/2$.` },
      ],
      takeaway: "Use polar coordinates for round regions, and never forget the r in dA.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "mi-triangle" },
    { kind: "independent", title: "On your own", templateIds: ["mi-rect", "mi-concept", "mi-polar"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How is a double integral defined, how do you evaluate it as an iterated integral, and when and how do you use polar coordinates?",
      keyIdeas: ["Limit of Σ f·ΔA over cells covering R", "Iterated: inner integral with the other variable fixed", "Inner limits can depend on the outer variable", "Polar: dA = r dr dθ", "Uses: area, mass, force, flow rate"],
      modelAnswer: md`A double integral $\iint_R f\,dA$ is the limit of sums of $f\cdot\Delta A$ over small cells covering $R$. To evaluate it, integrate along strips with one variable held fixed, then integrate over the other variable; for non-rectangular regions the inner limits depend on the outer variable. For round regions use polar coordinates, where $dA = r\,dr\,d\theta$ because cells farther out are bigger. Double integrals give areas, masses, pressure forces and flow rates.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[divergence-theorem|divergence theorem]] turns a volume integral of a divergence into a flux integral over the boundary.
- In a [[momentum-control-volume|control-volume analysis]], mass and momentum fluxes are integrals of $\rho\mathbf u$ over inlet and outlet areas.
- The [[finite-volume|finite-volume method]] method integrates the conservation laws over each cell: a discrete multiple integral.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["mi-rect", "mi-polar", "mi-gate"], count: 3, pass: 2 / 3 },
  ],
};
