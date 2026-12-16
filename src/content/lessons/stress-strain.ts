import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

const MATS = [
  { name: "steel", E: 200, alpha: 12e-6, nu: 0.3, alphaTex: "12\\times10^{-6}" },
  { name: "aluminium", E: 70, alpha: 23e-6, nu: 0.33, alphaTex: "23\\times10^{-6}" },
];

const area = (d: number) => (Math.PI * d * d) / 4;

export const templates: ProblemTemplate[] = [
  {
    id: "ss-normal-stress",
    conceptId: "stress-strain",
    kind: "standard",
    difficulty: 1,
    context: "average normal stress in a rod",
    generate(rng) {
      const d = rng.pick([10, 12, 16, 20, 25, 30]);
      const P = rng.pick([10, 15, 20, 25, 40, 50, 60, 80]);
      const what = rng.pick(["a steel tie rod in a roof truss", "a hanger supporting a walkway", "a bolt tightened to a known preload", "a short solid strut, in compression"]);
      const ans = (P * 1000) / area(d);
      return {
        prompt: md`${what[0].toUpperCase() + what.slice(1)} has a solid circular cross-section ${d} mm in diameter and carries an axial force of ${P} kN. Find the magnitude of the average normal stress.`,
        answerLabel: "σ =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [md`$\sigma = P/A$ with $A = \pi d^2/4$.`, md`Working in N and mm gives N/mm², which is exactly MPa.`],
        solution: [
          md`$A = \pi(${d})^2/4 = ${fmt(area(d), 4)}$ mm².`,
          md`$\sigma = ${P}\,000/${fmt(area(d), 4)} = ${fmt(ans, 4)}$ MPa${what.includes("compression") ? " (compressive)" : " (tensile)"}.`,
        ],
        misconceptions: [
          { value: (P * 1000) / (Math.PI * d * d), errorType: "conceptual" as const, message: "Area of a circle is πr² = πd²/4: you used the diameter as the radius." },
          { value: (P * 1000) / (Math.PI * d), errorType: "conceptual" as const, message: "Stress is force over cross-sectional area (πd²/4), not over the circumference." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ss-elongation",
    conceptId: "stress-strain",
    kind: "standard",
    difficulty: 2,
    context: "axial deformation δ = PL/AE",
    generate(rng) {
      const mat = rng.pick(MATS);
      const d = rng.pick([10, 12, 16, 20, 25]);
      const L = rng.pick([0.5, 1, 1.5, 2, 3, 4]);
      const P = rng.pick([5, 8, 10, 15, 20]);
      const ans = (P * 1000 * L * 1000) / (area(d) * mat.E * 1000);
      return {
        prompt: md`A ${mat.name} rod ($E = ${mat.E}$ GPa), ${L} m long and ${d} mm in diameter, carries an axial tension of ${P} kN. By how much does it stretch?`,
        answerLabel: "δ =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [md`$\delta = \varepsilon L = \dfrac{\sigma}{E}L = \dfrac{PL}{AE}$.`, md`Keep units consistent: N, mm and MPa (N/mm²), with $E = ${mat.E}\,000$ MPa.`],
        solution: [
          md`$A = ${fmt(area(d), 4)}$ mm², $\sigma = ${fmt((P * 1000) / area(d), 4)}$ MPa, $\varepsilon = \sigma/E = ${fmt((P * 1000) / area(d) / (mat.E * 1000), 4)}$.`,
          md`$\delta = \varepsilon L = ${fmt(ans, 4)}$ mm.`,
        ],
        misconceptions: [
          { value: ans / 4, errorType: "conceptual" as const, message: "Area of a circle is πd²/4; using πd² makes the area four times too big." },
          { value: (P * 1000 * L * 1000) / (area(d) * mat.E * 1000) * (mat.E === 200 ? 200 / 70 : 70 / 200), errorType: "assumption" as const, message: "Use the modulus of the rod's own material." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ss-poisson",
    conceptId: "stress-strain",
    kind: "standard",
    difficulty: 2,
    context: "lateral contraction from Poisson's ratio",
    generate(rng) {
      const mat = rng.pick(MATS);
      const d = rng.pick([20, 25, 30, 40, 50]);
      const sigma = rng.pick([60, 80, 100, 120, 150]);
      const eps = sigma / (mat.E * 1000);
      const ans = mat.nu * eps * d * 1000; // µm
      return {
        prompt: md`A ${mat.name} bar ($E = ${mat.E}$ GPa, $\nu = ${mat.nu}$) of diameter ${d} mm is pulled to an axial stress of ${sigma} MPa, within the elastic range. By how many micrometres does its diameter shrink?`,
        answerLabel: "|Δd| =",
        answer: { type: "numeric", value: ans, unit: "um", relTol: 0.01 },
        hints: [md`Axial strain $\varepsilon = \sigma/E$.`, md`Lateral strain $\varepsilon_\text{lat} = -\nu\varepsilon$, and $\Delta d = \varepsilon_\text{lat}\,d$.`],
        solution: [
          md`$\varepsilon = ${sigma}/${mat.E}\,000 = ${fmt(eps, 4)}$; $\varepsilon_\text{lat} = -${mat.nu}\times${fmt(eps, 4)} = ${fmt(-mat.nu * eps, 4)}$.`,
          md`$\Delta d = ${fmt(-mat.nu * eps, 4)}\times${d}$ mm $= ${fmt(-ans / 1000, 4)}$ mm, a shrinkage of ${fmt(ans, 4)} µm: tiny, which is why strain gauges are needed to measure it.`,
        ],
        misconceptions: [
          { value: eps * d * 1000, errorType: "assumption" as const, message: "The lateral strain is ν times the axial strain, not equal to it." },
          { value: (eps / mat.nu) * d * 1000, errorType: "algebraic" as const, message: "Multiply by ν: ε_lat = −ν·ε." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ss-thermal",
    conceptId: "stress-strain",
    kind: "standard",
    difficulty: 3,
    context: "thermal stress in a restrained bar",
    generate(rng) {
      const mat = rng.pick(MATS);
      const gap = rng.pick([false, true]);
      const L = rng.pick([1, 2, 3, 5]);
      let dT = rng.pick([30, 40, 50, 60, 80]);
      let g = gap ? rng.pick([0.2, 0.3, 0.5, 0.8]) : 0;
      // Make sure the gap closes, with stress left over.
      if (gap && mat.alpha * dT * L * 1000 < 1.3 * g) {
        dT = 80;
        g = Math.min(g, Math.round(mat.alpha * dT * L * 1000 * 0.5 * 10) / 10);
      }
      const free = mat.alpha * dT * L * 1000; // mm
      const ans = (mat.E * 1000 * (free - g)) / (L * 1000);
      return {
        prompt: gap
          ? md`A ${mat.name} bar ($E = ${mat.E}$ GPa, $\alpha = ${mat.alphaTex}$ K⁻¹), ${L} m long, is fixed to a rigid wall at one end. At the other end there is a ${g} mm gap to a second rigid wall. The bar is heated by ${dT} K. What compressive stress develops?`
          : md`A ${mat.name} bar ($E = ${mat.E}$ GPa, $\alpha = ${mat.alphaTex}$ K⁻¹), ${L} m long, is fitted stress-free between two rigid walls and then heated by ${dT} K. What compressive stress develops?`,
        answerLabel: "|σ| =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: gap
          ? [md`First find the free expansion $\alpha\Delta T L$ and compare it with the gap.`, md`Only the expansion beyond the gap is prevented: that part must be squeezed back by stress, $\sigma = E(\alpha\Delta T L - g)/L$.`]
          : [md`The walls keep the total strain at zero, so the mechanical strain must cancel the thermal strain: $\sigma/E + \alpha\Delta T = 0$.`],
        solution: gap
          ? [
              md`Free expansion: $\alpha\Delta T L = ${mat.alphaTex}\times${dT}\times${L * 1000}$ mm $= ${fmt(free, 4)}$ mm, more than the ${g} mm gap.`,
              md`Prevented expansion ${fmt(free - g, 4)} mm, strain ${fmt((free - g) / (L * 1000), 4)}: $\sigma = E\varepsilon = ${fmt(ans, 4)}$ MPa compression.`,
            ]
          : [md`$|\sigma| = E\alpha\Delta T = ${mat.E}\,000\times${mat.alphaTex}\times${dT} = ${fmt(ans, 4)}$ MPa compression. The length does not matter: long or short, a fully restrained bar sees the same stress.`],
        misconceptions: gap
          ? [
              { value: mat.E * 1000 * mat.alpha * dT, errorType: "assumption" as const, message: "Some of the expansion is free: the bar only becomes stressed once the gap has closed." },
              { value: (mat.E * 1000 * g) / (L * 1000), errorType: "conceptual" as const, message: "The stress comes from the expansion the wall prevents (αΔTL − g), not from the gap itself." },
            ].filter(distinct(ans))
          : [{ value: mat.E * 1000 * mat.alpha * dT * L, errorType: "conceptual" as const, message: "Stress depends on strain, which for a fully restrained bar is αΔT whatever the length." }].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ss-bolt-shear",
    conceptId: "stress-strain",
    kind: "standard",
    difficulty: 2,
    context: "average shear stress in a pin or bolt",
    generate(rng) {
      const d = rng.pick([10, 12, 16, 20, 24]);
      const V = rng.pick([10, 15, 20, 30, 40]);
      const double = rng.pick([true, false]);
      const n = double ? 2 : 1;
      const ans = (V * 1000) / (n * area(d));
      return {
        prompt: double
          ? md`A ${d} mm pin joins a flat bar to a clevis (a fork), so the pin is cut by two shear planes. The bar pulls on the pin with ${V} kN. Find the average shear stress in the pin.`
          : md`Two overlapping plates are joined by a single ${d} mm bolt, which is cut by one shear plane. The plates pull apart with ${V} kN. Find the average shear stress in the bolt.`,
        answerLabel: "τ =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [md`Average shear stress = shear force on a plane / area of that plane.`, double ? md`In double shear the force is shared by two cross-sections: $\tau = V/(2A)$.` : md`Single shear: one cross-section carries all of it, $\tau = V/A$.`],
        solution: [md`$A = \pi(${d})^2/4 = ${fmt(area(d), 4)}$ mm²; $\tau = ${V}\,000/(${n}\times${fmt(area(d), 4)}) = ${fmt(ans, 4)}$ MPa.`, "The true distribution is not uniform (it peaks at the centre and there is bending in a loose fit); design codes use this average with allowable values chosen to match."],
        misconceptions: [
          double
            ? { value: (V * 1000) / area(d), errorType: "conceptual" as const, message: "In double shear the load is carried by two cross-sections of the pin." }
            : { value: (V * 1000) / (2 * area(d)), errorType: "conceptual" as const, message: "A lap joint with one bolt has a single shear plane, so one cross-section carries all the force." },
        ],
      };
    },
  },
  {
    id: "ss-fos-diameter",
    conceptId: "stress-strain",
    kind: "standard",
    difficulty: 2,
    context: "sizing a rod for a factor of safety",
    generate(rng) {
      const P = rng.pick([20, 30, 40, 60, 80, 100]);
      const sy = rng.pick([250, 275, 355]);
      const n = rng.pick([1.5, 2, 2.5, 3]);
      const ans = Math.sqrt((4 * P * 1000 * n) / (Math.PI * sy));
      return {
        prompt: md`A tension rod must carry ${P} kN. It is made of steel with yield strength ${sy} MPa, and the design calls for a factor of safety of ${n} against yield. What is the smallest diameter it can have?`,
        answerLabel: "d_min =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [md`Allowable stress $\sigma_\text{allow} = \sigma_y/n$.`, md`Require $P/A \le \sigma_\text{allow}$, so $A \ge P n/\sigma_y$, then $d = \sqrt{4A/\pi}$.`],
        solution: [
          md`$\sigma_\text{allow} = ${sy}/${n} = ${fmt(sy / n, 4)}$ MPa.`,
          md`$A = ${P}\,000/${fmt(sy / n, 4)} = ${fmt((P * 1000 * n) / sy, 4)}$ mm², $d = \sqrt{4A/\pi} = ${fmt(ans, 4)}$ mm. In practice you would round up to the next stock size.`,
        ],
        misconceptions: [
          { value: Math.sqrt((4 * P * 1000) / (Math.PI * sy * n)), errorType: "conceptual" as const, message: "A factor of safety lowers the allowable stress (σ_y/n), so the rod gets bigger, not smaller." },
          { value: Math.sqrt((P * 1000 * n) / (Math.PI * sy)), errorType: "algebraic" as const, message: "That is the radius. The diameter is twice it: d = √(4A/π)." },
          { value: Math.sqrt((4 * P * 1000) / (Math.PI * sy)), errorType: "assumption" as const, message: "Apply the factor of safety: the working stress is σ_y/n." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ss-concept",
    conceptId: "stress-strain",
    kind: "conceptual",
    difficulty: 2,
    context: "stress, strain, stiffness and strength",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A steel rod and an aluminium rod of the same size carry the same axial load. Which statement is right?",
          options: ["Same stress; the aluminium stretches about three times as much", "The steel has the higher stress because it is stiffer", "Same strain, because the load is the same", "The aluminium has lower stress because it is softer"],
          fb: ["Right. Stress is P/A, independent of material. Strain is σ/E, and E_steel/E_aluminium ≈ 200/70.", "Stress depends only on force and area.", "Equal stress, different E, so different strain.", "Stress is P/A whatever the material."],
        },
        {
          prompt: "What is the difference between stiffness and strength?",
          options: ["Stiffness (E) sets how much a part deflects; strength (σ_y) sets the stress at which it yields", "They are two names for the same property", "Stiffness is for compression, strength for tension", "Strength is E multiplied by the area"],
          fb: ["Right. A high-strength steel is no stiffer than mild steel: both have E ≈ 200 GPa.", "Steels with very different yield strengths share the same modulus.", "Both apply in tension and compression.", "E times area is the axial rigidity, a stiffness."],
        },
        {
          prompt: "A rod is fixed between rigid walls and heated. Doubling its length does what to the thermal stress?",
          options: ["Nothing: the stress is EαΔT whatever the length", "Doubles it", "Halves it", "Quadruples it"],
          fb: ["Right. The prevented strain is αΔT for any length.", "The prevented expansion doubles, but so does the length it is spread over.", "Strain, not elongation, sets the stress.", "Nothing in σ = EαΔT depends on length."],
        },
        {
          prompt: "Poisson's ratio for most metals is about 0.3. What does that mean for a bar pulled in tension?",
          options: ["Its width shrinks by about 0.3 times the axial strain", "It stretches 0.3 times as much as rubber", "Its volume stays exactly the same", "Its width grows by 0.3 times the axial strain"],
          fb: ["Right: ε_lat = −νε. With ν < 0.5 the volume increases slightly in tension; ν = 0.5 would mean incompressible.", "ν is a ratio of strains in one material, not a comparison between materials.", "Constant volume needs ν = 0.5, as for rubber.", "Pulled bars get thinner: the lateral strain is negative."],
        },
        {
          prompt: "Why do engineers design to a factor of safety rather than right up to the yield stress?",
          options: ["Loads, material properties, dimensions and the model itself are all uncertain", "Yield stress is always overestimated by testing", "So the part never deforms at all", "Because the factor of safety makes the material stronger"],
          fb: ["Right. The factor of safety covers what is not known exactly, and it is larger where failure would be worse or the loads less certain.", "Tests are not biased that way; they vary, which is part of the uncertainty.", "Every loaded part deforms elastically; the aim is to stay elastic.", "It changes the allowable stress, not the material."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Stress is force per area; strain is change in length per length; E links them in the elastic range."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ss-hanging-cable",
    conceptId: "stress-strain",
    kind: "transfer",
    difficulty: 4,
    context: "a deep mine-hoist cable stretching under its own weight",
    alsoExercises: ["definite-integral"],
    generate(rng) {
      const L = rng.pick([500, 800, 1000, 1500, 2000]);
      const askStretch = rng.pick([true, false]);
      const rho = 7850;
      const E = 200e9;
      const g = 9.81;
      const sTop = (rho * g * L) / 1e6; // MPa
      const stretch = ((rho * g * L * L) / (2 * E)) * 1000; // mm
      return {
        prompt: md`A uniform steel cable hangs ${L} m down a mine shaft with nothing attached ($\rho = 7850$ kg/m³, $E = 200$ GPa, $g = 9.81$ m/s²). Treat it as a solid elastic rod. ${askStretch ? "How much does it stretch under its own weight?" : "What is the largest tensile stress in it, and where?"}`,
        answerLabel: askStretch ? "δ =" : "σ_max =",
        answer: askStretch ? { type: "numeric", value: stretch, unit: "mm", relTol: 0.01 } : { type: "numeric", value: sTop, unit: "MPa", relTol: 0.01 },
        hints: [
          md`At height $y$ above the bottom, the cable supports the weight of the length below: $N(y) = \rho g A y$, so $\sigma(y) = \rho g y$. The area cancels.`,
          ...(askStretch ? [md`The stress varies, so add up the stretch of each slice: $\delta = \int_0^L \dfrac{\sigma(y)}{E}\,dy$.`] : [md`The stress is largest where the most cable hangs below: at the top.`]),
        ],
        solution: askStretch
          ? [md`$\delta = \displaystyle\int_0^L \frac{\rho g y}{E}\,dy = \frac{\rho g L^2}{2E} = \frac{7850\times9.81\times${L}^2}{2\times200\times10^9} = ${fmt(stretch, 4)}$ mm.`, md`It is half what you would get by applying the top stress ${fmt(sTop, 3)} MPa along the whole length, because the average stress is half the maximum. Real hoist ropes are wound strands, so they stretch more than a solid rod; and for very deep shafts the self-weight stress itself becomes the limit, which is why tapered or multi-stage ropes are used.`]
          : [md`$\sigma_\text{max} = \rho g L = 7850\times9.81\times${L} = ${fmt(sTop * 1e6, 4)}$ Pa $= ${fmt(sTop, 4)}$ MPa, at the top, where the whole cable hangs below.`, md`It does not depend on the cable's diameter: a thicker cable is heavier in proportion. So there is a length at which any cable breaks under its own weight, $\sigma_\text{u}/(\rho g)$: for a 1770 MPa wire steel, about ${fmt(1770e6 / (rho * g) / 1000, 3)} km.`],
        misconceptions: askStretch
          ? [{ value: (rho * g * L * L) / E * 1000, errorType: "conceptual" as const, message: "The stress grows from zero at the bottom to ρgL at the top; integrate, rather than using the top stress everywhere." }]
          : [{ value: sTop / 2, errorType: "conceptual" as const, message: "That is the average stress. The top of the cable carries the full weight below it." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "stress-strain",
  minutes: 50,
  objective: "Compute normal, shear and thermal stresses and the resulting strains and deformations of axially loaded members, and size a member for a factor of safety.",
  stages: [
    {
      kind: "motivation",
      title: "Will it hold, and how much will it give?",
      body: md`[[statics-equilibrium|Statics]] tells you that a hanger carries 40 kN. It does not tell you whether a 10 mm rod will snap, or how far the walkway will sag when it does not. For that you need two ideas that scale away the size of the part: **stress**, force per unit area, which decides when a material yields or breaks; and **strain**, stretch per unit length, which decides how much it deforms. One property, Young's modulus, links them. With these you can size a bolt, predict how far a cable stretches, and explain why railway lines buckle on hot days.`,
    },
    {
      kind: "intuition",
      title: "Per unit area, per unit length",
      body: md`Hang a load from one wire, then from two identical wires side by side. Each wire now carries half the load, and stretches half as much: what matters is the force per unit of cross-section, the stress. Now hang the original load from a wire twice as long: it stretches twice as far, because every centimetre stretches by the same amount. What matters is the stretch per unit length, the strain.

For most solids, up to a limit, stress is proportional to strain: Hooke's law. The constant, Young's modulus $E$, is a property of the material, not of the part: about 200 GPa for every steel, 70 GPa for aluminium, 10 GPa for timber along the grain. As the bar stretches it also gets thinner, by a fixed fraction of its axial strain: Poisson's ratio.`,
      question: {
        type: "choice",
        prompt: "A rod stretches 1 mm under a load. A rod of the same material, twice as long and twice the diameter, carries the same load. How much does it stretch?",
        options: ["0.5 mm", "1 mm", "2 mm", "0.25 mm"],
        explanation: "Twice the diameter gives four times the area, so a quarter of the stress and strain; twice the length doubles the stretch: 1 × 2/4 = 0.5 mm.",
      },
    },
    {
      kind: "formal",
      title: "Engineering stress, strain and Hooke's law",
      body: md`**Normal stress.** For an axial force $P$ spread over a cross-section of area $A$,
$$\sigma = \frac{P}{A},$$
tension positive. Units: Pa = N/m²; in practice MPa = N/mm². This *engineering* stress uses the original area; it is the uniform stress away from loading points and holes (Saint-Venant's principle).

**Shear and bearing stress.** A force $V$ parallel to a plane of area $A$ gives an average shear stress $\tau = V/A$; a pin in *double shear* has two such planes, $\tau = V/(2A)$. A bolt pressing on the side of its hole gives a bearing stress $P/(td)$ for plate thickness $t$ and bolt diameter $d$.

**Strain.** A bar of length $L$ that lengthens by $\delta$ has normal strain $\varepsilon = \delta/L$ (dimensionless, often quoted in microstrain, $10^{-6}$). Shear strain $\gamma$ is the change, in radians, of an initially right angle.

**Hooke's law and the elastic constants.**
$$\sigma = E\varepsilon, \qquad \tau = G\gamma, \qquad \varepsilon_\text{lat} = -\nu\,\varepsilon, \qquad G = \frac{E}{2(1+\nu)} \text{ (isotropic)}.$$
Combining, the **axial deformation** of a uniform bar is
$$\delta = \frac{PL}{AE},$$
and for a bar whose load, area or material varies, $\delta = \int_0^L \dfrac{P(x)}{A(x)E(x)}\,dx$.

**Thermal strain.** A temperature change $\Delta T$ adds a free strain $\alpha\Delta T$ that produces no stress if unrestrained: $\varepsilon = \sigma/E + \alpha\Delta T$. A bar held between rigid walls has $\varepsilon = 0$, so $\sigma = -E\alpha\Delta T$, independent of its length.

**The stress–strain curve and design.** A tensile test gives $E$ (the initial slope), the yield strength $\sigma_y$ (where permanent deformation starts; often the 0.2% offset stress), and the ultimate tensile strength (the peak engineering stress before necking). For ductile metals the design condition is usually $\sigma \le \sigma_\text{allow} = \sigma_y/n$, with a **factor of safety** $n > 1$ covering uncertainty in loads, material and analysis.

| Material | $E$ (GPa) | $\nu$ | $\sigma_y$ (MPa) | $\alpha$ (10⁻⁶/K) |
|---|---|---|---|---|
| Structural steel | 200 | 0.26–0.3 | 250–355 | 12 |
| Aluminium 6061-T6 | 69 | 0.33 | 276 | 23.6 |
| Titanium Ti-6Al-4V | 114 | 0.34 | 880 | 8.6 |

Stress on a plane cut at an angle to the bar's axis has both normal and shear parts; working them out for any plane, and finding the planes where shear vanishes, is the job of the stress [[tensors|tensor and Mohr's circle]].`,
    },
    {
      kind: "visualize",
      title: "Loading and heating a bar",
      simId: "axial-bar",
      params: { mat: 0, mode: 1, P: 50, d: 20, L: 3, dT: 50 },
      intro: md`A round bar on the left, drawn with its deformation exaggerated; its stress–strain diagram on the right, for an idealised elastic–perfectly plastic material. The bar starts held between rigid walls and heated by 50 K. Switch the ends to free to apply a load instead.`,
      prediction: {
        type: "choice",
        prompt: "The structural-steel bar (E = 200 GPa, α = 11.7 × 10⁻⁶ /K) is held between rigid walls and heated by 50 K. What stress develops?",
        options: ["About 117 MPa compression, whatever the bar's length or diameter", "None: nothing is pushing on it", "It depends on the length: longer bars expand more", "About 117 MPa tension"],
        explanation: "The walls cancel the free thermal strain αΔT = 585 × 10⁻⁶, so σ = −EαΔT = −117 MPa. Length and diameter cancel out of the stress (though not out of the force).",
      },
      explore: md`Change the length and diameter: the stress stays put, but the force on the walls scales with the area. Notice the warning: a 3 m rod only 20 mm thick buckles at under 2 kN, long before it reaches this stress. Shorten it to 0.3 m and it no longer buckles first ([[column-buckling]] explains why length matters so much). Swap to aluminium: lower $E$, but higher $\alpha$, so a larger stress. Then free the ends and pull with 50 kN: 159 MPa, 2.4 mm of stretch on 3 m, and a diameter that shrinks by about 4 µm. Push past $\sigma_y A$ and the idealised material flows without limit.`,
    },
    {
      kind: "worked",
      title: "Worked example: a steel tie rod",
      problem: md`A 3 m steel tie rod, 20 mm in diameter, carries 50 kN. Take $E = 200$ GPa, $\nu = 0.3$, $\sigma_y = 250$ MPa. Find the stress, the elongation, the change in diameter and the factor of safety against yield. What diameter would give a factor of safety of 2 at a reduced load of 40 kN?`,
      steps: [
        { label: "Stress", body: md`$A = \pi(20)^2/4 = 314.2$ mm²; $\sigma = 50\,000/314.2 = 159.2$ MPa.` },
        { label: "Strain and elongation", body: md`$\varepsilon = 159.2/200\,000 = 7.96\times10^{-4}$ (796 µε); $\delta = \varepsilon L = 7.96\times10^{-4}\times3000 = 2.39$ mm.` },
        { label: "Diameter change", body: md`$\varepsilon_\text{lat} = -0.3\times7.96\times10^{-4} = -2.39\times10^{-4}$; $\Delta d = -2.39\times10^{-4}\times20 = -0.0048$ mm, about 5 µm thinner.` },
        { label: "Factor of safety", body: md`$n = 250/159.2 = 1.57$.` },
        { label: "Sizing", body: md`$\sigma_\text{allow} = 250/2 = 125$ MPa; $A \ge 40\,000/125 = 320$ mm²; $d \ge \sqrt{4\times320/\pi} = 20.2$ mm, so choose the next stock size up, such as 22 mm.` },
      ],
      takeaway: "Work in N and mm and the stresses come out directly in MPa; strains are small numbers, so quote them in microstrain.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ss-normal-stress" },
    { kind: "independent", title: "On your own", templateIds: ["ss-elongation", "ss-poisson", "ss-thermal", "ss-bolt-shear", "ss-fos-diameter", "ss-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Define normal stress, shear stress and strain, state Hooke's law with the meaning of E and ν, give the formulas for axial deformation and thermal stress, and explain the factor of safety.",
      keyIdeas: ["σ = P/A, τ = V/A (double shear V/2A)", "ε = δ/L, dimensionless", "σ = Eε; E is a material property", "ε_lat = −νε", "δ = PL/AE", "Restrained bar: σ = −EαΔT, independent of length", "σ_allow = σ_y/n"],
      modelAnswer: md`Normal stress is the internal force per unit area perpendicular to a cut, $\sigma = P/A$; average shear stress is the force parallel to a plane over its area, $\tau = V/A$, halved for a pin in double shear. Normal strain is the change in length per unit length, $\varepsilon = \delta/L$. In the elastic range Hooke's law gives $\sigma = E\varepsilon$, where Young's modulus $E$ is a property of the material (about 200 GPa for steel), and the bar contracts sideways by $\varepsilon_\text{lat} = -\nu\varepsilon$ with Poisson's ratio $\nu$ around 0.3 for metals. Together these give the elongation of a uniform bar, $\delta = PL/(AE)$. A temperature rise adds a free strain $\alpha\Delta T$; if the bar is fully restrained, its total strain is zero and the stress is $-E\alpha\Delta T$, whatever its length. Designs keep the working stress below an allowable stress $\sigma_y/n$, where the factor of safety $n$ covers uncertainty in loads, properties and the analysis.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Bending puts a stress that varies across the section: the [[beam-bending|flexure formula]] is Hooke's law applied fibre by fibre.
- Twisting a shaft produces shear stress and shear strain, linked by $G$: [[shaft-torsion]].
- A compressed member can fail sideways at a stress far below yield: [[column-buckling]].
- Stresses on inclined planes, and the principal stresses that failure criteria use, come from the [[tensors|stress tensor]].
- In fluids the same word "stress" appears with strain *rate* in place of strain: compare Hooke's law with [[viscosity|Newton's law of viscosity]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ss-elongation", "ss-thermal", "ss-hanging-cable"], count: 3, pass: 2 / 3 },
  ],
};
