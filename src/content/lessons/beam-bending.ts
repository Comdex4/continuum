import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

export const templates: ProblemTemplate[] = [
  {
    id: "bb-max-moment",
    conceptId: "beam-bending",
    kind: "standard",
    difficulty: 2,
    context: "maximum bending moment in standard beams",
    generate(rng) {
      const L = rng.pick([2, 3, 4, 5, 6, 8]);
      const P = rng.pick([5, 10, 12, 20, 30]);
      const w = rng.pick([2, 4, 5, 6, 10]);
      const a = rng.pick([0.5, 1, 1.5, 2].filter((x) => x < L / 2));
      const v = rng.pick([
        { text: md`a simply supported beam of span ${L} m carrying a uniform load of ${w} kN/m over its whole length`, M: (w * L * L) / 8, where: "at midspan", work: md`$M_\text{max} = wL^2/8 = ${w}\times${L}^2/8$`, wrong: [{ value: (w * L * L) / 2, message: "wL²/2 is the cantilever's wall moment. A simply supported beam's peak is wL²/8, at midspan." }, { value: (w * L * L) / 4, message: "Reactions are wL/2 each; at midspan M = (wL/2)(L/2) − (wL/2)(L/4) = wL²/8." }] },
        { text: md`a simply supported beam of span ${L} m carrying a ${P} kN point load at midspan`, M: (P * L) / 4, where: "under the load", work: md`$M_\text{max} = PL/4 = ${P}\times${L}/4$`, wrong: [{ value: (P * L) / 2, message: "Each reaction is P/2, acting at L/2 from the centre: M = (P/2)(L/2) = PL/4." }, { value: P * L, message: "PL is the moment of a cantilever. Here each support carries half the load over half the span." }] },
        { text: md`a simply supported beam of span ${L} m carrying a ${P} kN point load ${a} m from the left support`, M: (P * a * (L - a)) / L, where: "under the load", work: md`$M_\text{max} = Pab/L = ${P}\times${a}\times${L - a}/${L}$`, wrong: [{ value: (P * L) / 4, message: "PL/4 holds only for a load at midspan; off-centre it is Pab/L." }, { value: P * a, message: "Use the left reaction, P·b/L, times a: M = Pab/L." }] },
        { text: md`a cantilever of length ${L} m carrying a ${P} kN point load at its free end`, M: P * L, where: "at the wall", work: md`$M_\text{max} = PL = ${P}\times${L}$`, wrong: [{ value: (P * L) / 4, message: "PL/4 is for a simply supported beam. A cantilever's wall resists the full moment PL." }] },
        { text: md`a cantilever of length ${L} m carrying a uniform load of ${w} kN/m over its whole length`, M: (w * L * L) / 2, where: "at the wall", work: md`$M_\text{max} = wL^2/2 = ${w}\times${L}^2/2$`, wrong: [{ value: (w * L * L) / 8, message: "wL²/8 is for a simply supported beam. For a cantilever, the resultant wL acts L/2 from the wall: wL²/2." }, { value: w * L * L, message: "The resultant wL acts at L/2, not at the tip." }] },
      ]);
      return {
        prompt: md`Find the largest bending moment (magnitude) in ${v.text}. Ignore the beam's own weight.`,
        answerLabel: "M_max =",
        answer: { type: "numeric", value: v.M, unit: "kN*m", relTol: 0.01 },
        hints: [md`Find the reactions, then the moment where the shear force passes through zero (or at a fixed end).`, md`For a section at $x$, $M(x)$ is the moment about the cut of all forces on one side.`],
        solution: [md`${v.work} $= ${fmt(v.M, 4)}$ kN·m, ${v.where}.`],
        misconceptions: v.wrong.map((m) => ({ ...m, errorType: "conceptual" as const })).filter(distinct(v.M)),
      };
    },
  },
  {
    id: "bb-second-moment",
    conceptId: "beam-bending",
    kind: "standard",
    difficulty: 2,
    context: "second moment of area of a section",
    generate(rng) {
      const v = rng.pick(["rect", "rect", "box", "circle"] as const);
      if (v === "circle") {
        const d = rng.pick([40, 50, 60, 80, 100]);
        const I = (Math.PI * d ** 4) / 64;
        return {
          prompt: md`Find the second moment of area of a solid circular section of diameter ${d} mm about a diameter.`,
          answerLabel: "I =",
          answer: { type: "numeric", value: I, unit: "mm^4", relTol: 0.01 },
          hints: [md`$I = \int y^2\,dA$ about the centroidal axis; for a circle it is $\pi d^4/64$.`],
          solution: [md`$I = \pi(${d})^4/64 = ${fmt(I, 4)}$ mm⁴.`, md`The *polar* moment $J = \pi d^4/32$ is twice this: it is used for [[shaft-torsion|torsion]], not bending.`],
          misconceptions: [{ value: (Math.PI * d ** 4) / 32, errorType: "conceptual" as const, message: "πd⁴/32 is the polar moment J, used for torsion. For bending about a diameter, I = πd⁴/64." }],
        };
      }
      const b = rng.pick([50, 75, 100, 150, 200]);
      const h = rng.pick([150, 200, 250, 300, 400]);
      if (v === "rect") {
        const I = (b * h ** 3) / 12;
        return {
          prompt: md`A rectangular beam ${b} mm wide and ${h} mm deep bends in the vertical plane. Find its second moment of area about the horizontal axis through its centroid.`,
          answerLabel: "I =",
          answer: { type: "numeric", value: I, unit: "mm^4", relTol: 0.01 },
          hints: [md`$I = \int_{-h/2}^{h/2} y^2\,b\,dy$.`, md`The dimension cubed is the one measured *perpendicular* to the bending axis: the depth.`],
          solution: [md`$I = \displaystyle\int_{-h/2}^{h/2} b\,y^2\,dy = \frac{bh^3}{12} = \frac{${b}\times${h}^3}{12} = ${fmt(I, 4)}$ mm⁴.`],
          misconceptions: [
            { value: (h * b ** 3) / 12, errorType: "conceptual" as const, message: "Cube the depth (the dimension perpendicular to the bending axis): bh³/12, not hb³/12." },
            { value: (b * h ** 3) / 3, errorType: "conceptual" as const, message: "bh³/3 is about the base. About the centroid, I = bh³/12." },
          ].filter(distinct(I)),
        };
      }
      const t = rng.pick([5, 8, 10]);
      const B = b;
      const H = h;
      const I = (B * H ** 3 - (B - 2 * t) * (H - 2 * t) ** 3) / 12;
      return {
        prompt: md`A hollow rectangular steel tube is ${B} mm wide and ${H} mm deep (outside), with walls ${t} mm thick all round. Find its second moment of area about the horizontal centroidal axis.`,
        answerLabel: "I =",
        answer: { type: "numeric", value: I, unit: "mm^4", relTol: 0.01 },
        hints: [md`Subtract the hole: $I = \dfrac{BH^3 - bh^3}{12}$ with inner dimensions $b = B - 2t$, $h = H - 2t$. Both share the same centroidal axis.`],
        solution: [md`Inner: ${B - 2 * t} × ${H - 2 * t} mm. $I = (${B}\times${H}^3 - ${B - 2 * t}\times${H - 2 * t}^3)/12 = ${fmt(I, 4)}$ mm⁴.`, md`That is ${fmt((100 * I) / ((B * H ** 3) / 12), 3)}% of the solid section's $I$ with only ${fmt((100 * (B * H - (B - 2 * t) * (H - 2 * t))) / (B * H), 3)}% of its material: material far from the axis does most of the work.`],
        misconceptions: [
          { value: (B * H ** 3 - (B - t) * (H - t) ** 3) / 12, errorType: "arithmetic" as const, message: "The wall is on both sides: inner dimensions are B − 2t and H − 2t." },
          { value: ((B - 2 * t) * (H - 2 * t) ** 3) / 12, errorType: "conceptual" as const, message: "That is the hole's I. Subtract it from the outer rectangle's." },
        ].filter(distinct(I)),
      };
    },
  },
  {
    id: "bb-flexure",
    conceptId: "beam-bending",
    kind: "standard",
    difficulty: 2,
    context: "bending stress from the flexure formula",
    generate(rng) {
      const b = rng.pick([50, 75, 100, 150]);
      const h = rng.pick([150, 200, 250, 300]);
      const M = rng.pick([5, 8, 10, 15, 20, 30]);
      const ans = (6 * M * 1e6) / (b * h * h);
      return {
        prompt: md`A rectangular beam section ${b} mm wide and ${h} mm deep carries a sagging bending moment of ${M} kN·m. Find the largest bending stress, and say where it is tensile.`,
        answerLabel: "σ_max =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [md`$\sigma = My/I$, largest at the outer fibres, $y = \pm h/2$.`, md`$I = bh^3/12$, so $\sigma_\text{max} = 6M/(bh^2)$. Convert kN·m to N·mm: multiply by $10^6$.`],
        solution: [
          md`$I = ${b}\times${h}^3/12 = ${fmt((b * h ** 3) / 12, 4)}$ mm⁴, $c = ${h / 2}$ mm.`,
          md`$\sigma_\text{max} = Mc/I = ${M}\times10^6\times${h / 2}/${fmt((b * h ** 3) / 12, 4)} = ${fmt(ans, 4)}$ MPa: tension on the bottom face, compression on the top (sagging).`,
        ],
        misconceptions: [
          { value: (6 * M * 1e6) / (h * b * b), errorType: "conceptual" as const, message: "The depth is the dimension in the plane of bending: I = bh³/12 and c = h/2." },
          { value: (12 * M * 1e6) / (b * h * h), errorType: "conceptual" as const, message: "y is measured from the neutral axis, at mid-depth: the outer fibre is at c = h/2, not h." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "bb-section-moment",
    conceptId: "beam-bending",
    kind: "standard",
    difficulty: 3,
    context: "bending moment at a section of a beam with two loads",
    generate(rng) {
      const L = rng.pick([6, 8, 10]);
      const a1 = rng.pick([1, 2]);
      const a2 = rng.pick([L - 2, L - 1]);
      const P1 = rng.pick([10, 15, 20]);
      const P2 = rng.pick([5, 10, 25]);
      const x = rng.pick([a1 + 1, Math.round((a1 + a2) / 2)].filter((q) => q > a1 && q < a2));
      const RA = (P1 * (L - a1) + P2 * (L - a2)) / L;
      const M = RA * x - P1 * (x - a1);
      const V = RA - P1;
      const askM = rng.pick([true, true, false]);
      const ans = askM ? M : V;
      return {
        prompt: md`A simply supported beam of span ${L} m carries ${P1} kN at ${a1} m and ${P2} kN at ${a2} m from the left support A. Find the ${askM ? "bending moment (sagging positive)" : "shear force (positive when the part to the left is pushed up)"} at $x = ${x}$ m.`,
        answerLabel: askM ? "M(x) =" : "V(x) =",
        answer: askM ? { type: "numeric", value: M, unit: "kN*m", relTol: 0.01 } : { type: "numeric", value: V, unit: "kN", relTol: 0.01, absTol: 0.01 },
        hints: [
          md`Reaction at A, by moments about B: $R_A = [${P1}(${L - a1}) + ${P2}(${L - a2})]/${L}$.`,
          askM ? md`Cut at $x$ and take moments about the cut for everything to its left.` : md`Cut at $x$ and add the vertical forces to its left.`,
        ],
        solution: [
          md`$R_A = ${fmt(RA, 4)}$ kN.`,
          askM
            ? md`$M(${x}) = R_A\,x - ${P1}(${x} - ${a1}) = ${fmt(RA * x, 4)} - ${fmt(P1 * (x - a1), 4)} = ${fmt(M, 4)}$ kN·m.`
            : md`$V(${x}) = R_A - ${P1} = ${fmt(V, 4)}$ kN. Between the loads the shear is constant, so the moment there changes linearly with slope $V$: $dM/dx = V$.`,
        ],
        misconceptions: askM
          ? [{ value: RA * x, errorType: "assumption" as const, message: "Include the moment of the load between A and the cut." }, { value: RA * x - P1 * x, errorType: "conceptual" as const, message: "Each load's arm is its distance from the cut: x − a₁, not x." }].filter(distinct(ans))
          : [{ value: RA, errorType: "assumption" as const, message: "Subtract the load between A and the cut." }].filter(distinct(ans)),
      };
    },
  },
  {
    id: "bb-deflection",
    conceptId: "beam-bending",
    kind: "standard",
    difficulty: 3,
    context: "deflection of standard beams",
    generate(rng) {
      const E = rng.pick([200, 70]);
      const Im = rng.pick([20, 40, 60, 80, 120]); // ×10⁶ mm⁴
      const L = rng.pick([3, 4, 5, 6]);
      const P = rng.pick([5, 10, 15, 20]);
      const w = rng.pick([2, 4, 6, 8]);
      const EI = E * 1e3 * Im * 1e6; // N·mm²
      const Lmm = L * 1000;
      const cases = [
        { text: md`a cantilever of length ${L} m with a ${P} kN load at its tip`, f: (P * 1000 * Lmm ** 3) / (3 * EI), formula: md`PL^3/(3EI)`, where: "at the tip" },
        { text: md`a simply supported beam of span ${L} m with a ${P} kN load at midspan`, f: (P * 1000 * Lmm ** 3) / (48 * EI), formula: md`PL^3/(48EI)`, where: "at midspan" },
        { text: md`a simply supported beam of span ${L} m with a uniform load of ${w} kN/m`, f: (5 * w * Lmm ** 4) / (384 * EI), formula: md`5wL^4/(384EI)`, where: "at midspan" },
        { text: md`a cantilever of length ${L} m with a uniform load of ${w} kN/m`, f: (w * Lmm ** 4) / (8 * EI), formula: md`wL^4/(8EI)`, where: "at the tip" },
      ];
      const i = rng.int(0, 3);
      const c = cases[i];
      const wrong = i === 0 ? c.f / 16 : i === 1 ? c.f * 16 : i === 2 ? (c.f * 384) / 5 / 8 : (c.f * 8 * 5) / 384;
      return {
        prompt: md`Find the largest deflection of ${c.text}. $E = ${E}$ GPa and $I = ${Im}\times10^6$ mm⁴; ignore self-weight.`,
        answerLabel: "δ_max =",
        answer: { type: "numeric", value: c.f, unit: "mm", relTol: 0.01 },
        hints: [md`Standard case: $\delta_\text{max} = ${c.formula}$, ${c.where}.`, md`Use N and mm: $E = ${E}\,000$ N/mm², $L = ${Lmm}$ mm, and a load of $w$ kN/m is $w$ N/mm.`],
        solution: [md`$EI = ${E}\,000\times${Im}\times10^6 = ${fmt(EI, 4)}$ N·mm².`, md`$\delta_\text{max} = ${c.formula} = ${fmt(c.f, 4)}$ mm, ${c.where}. Span over deflection: $L/${Math.round(Lmm / c.f)}$.`],
        misconceptions: [{ value: wrong, errorType: "conceptual" as const, message: i < 2 ? "Check the support case: a cantilever tip load gives PL³/3EI, a simply supported midspan load PL³/48EI (sixteen times less)." : "Check the support case: a uniformly loaded cantilever deflects wL⁴/8EI at its tip, a simply supported beam 5wL⁴/384EI at midspan." }].filter(distinct(c.f)),
      };
    },
  },
  {
    id: "bb-concept",
    conceptId: "beam-bending",
    kind: "conceptual",
    difficulty: 2,
    context: "shear and moment diagrams, I and the neutral axis",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Along a beam, where does the bending moment reach a maximum (between supports)?",
          options: ["Where the shear force passes through zero", "Where the shear force is largest", "Always at midspan", "At the supports"],
          fb: ["Right: dM/dx = V, so M is stationary where V = 0 (or where V jumps through zero under a point load).", "Where V is largest, M is changing fastest, not peaking.", "Only for symmetric loading.", "A simply supported end carries no moment."],
        },
        {
          prompt: "Why are steel beams usually I-shaped?",
          options: ["Material far from the neutral axis contributes most to I (as y²), so flanges give stiffness and strength for little weight", "I-shapes are easier to weld", "The web resists bending, the flanges resist shear", "Because bending stress is largest at the neutral axis"],
          fb: ["Right. The web mainly carries shear and holds the flanges apart.", "Fabrication is not the reason; they are usually rolled.", "It is the other way round: flanges carry the bending, the web the shear.", "Bending stress is zero at the neutral axis and largest at the outer fibres."],
        },
        {
          prompt: "In a beam under a uniformly distributed load, the shear-force diagram is ___ and the bending-moment diagram is ___.",
          options: ["linear; parabolic", "constant; linear", "parabolic; cubic", "linear; linear"],
          fb: ["Right: dV/dx = −w (constant) and dM/dx = V.", "Constant shear means no distributed load between points.", "Those are one order too high: that would need a linearly varying load.", "Integrating a linear V gives a parabola for M."],
        },
        {
          prompt: "A plank is used as a shelf, first lying flat and then on its edge. On edge it is:",
          options: ["Much stiffer and stronger, because I grows with the cube of the depth", "The same, because the area is the same", "Weaker, because it is thinner across", "Stiffer but not stronger"],
          fb: ["Right: for a 20 × 200 mm plank, on edge I is 100 times larger and the bending stress 10 times smaller (if it doesn't tip sideways).", "Area matters for axial load; bending depends on how the area is distributed.", "The depth in the plane of bending is what matters.", "Stress Mc/I falls too: c grows as h but I as h³."],
        },
        {
          prompt: "Where is the bending stress zero in a beam section?",
          options: ["At the neutral axis, through the section's centroid", "At the top surface", "At the bottom surface", "Nowhere: it is uniform across the section"],
          fb: ["Right. With no axial force, the neutral axis passes through the centroid, and σ = My/I grows linearly from it.", "The top is an outer fibre: largest compression in sagging.", "The bottom is an outer fibre: largest tension in sagging.", "Uniform stress is axial loading; bending stress varies linearly with y."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["dV/dx = −w, dM/dx = V, and σ = My/I."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "bb-joist-transfer",
    conceptId: "beam-bending",
    kind: "transfer",
    difficulty: 4,
    context: "sizing a timber floor joist for a deflection limit",
    alsoExercises: ["stress-strain", "statics-equilibrium"],
    generate(rng) {
      const L = rng.pick([3, 3.6, 4, 4.5, 5]);
      const b = rng.pick([47, 63, 75]);
      const w = rng.pick([1.5, 2, 2.5, 3]);
      const E = 11000; // MPa
      const Lmm = L * 1000;
      const ans = Math.cbrt((5 * 12 * 360 * w * Lmm ** 3) / (384 * E * b));
      const pointForm = Math.cbrt((12 * 360 * w * Lmm ** 3) / (48 * E * b));
      const sigma = (6 * ((w * Lmm * Lmm) / 8)) / (b * ans * ans);
      return {
        prompt: md`A timber floor joist (softwood, $E = 11$ GPa) spans ${L} m between walls, simply supported, and carries ${w} kN/m including its share of the floor. It is ${b} mm wide. Building guidance limits the deflection to span/360. What is the smallest depth that meets that limit?`,
        answerLabel: "h_min =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [
          md`Uniform load on a simple span: $\delta = \dfrac{5wL^4}{384EI}$, and you need $\delta \le L/360$.`,
          md`Solve for the required $I$, then use $I = bh^3/12$ to find $h$. In N and mm, ${w} kN/m is ${w} N/mm.`,
        ],
        solution: [
          md`$I_\text{req} = \dfrac{5wL^4}{384E\,(L/360)} = \dfrac{5\times360\,wL^3}{384E} = ${fmt((5 * 360 * w * Lmm ** 3) / (384 * E), 4)}$ mm⁴.`,
          md`$h = \sqrt[3]{12I/b} = ${fmt(ans, 4)}$ mm; you would pick the next standard depth up.`,
          md`Check the stress: $M = wL^2/8 = ${fmt((w * L * L) / 8, 3)}$ kN·m, $\sigma = 6M/(bh^2) = ${fmt(sigma, 3)}$ MPa, well within typical softwood bending strengths. For floors, stiffness rather than strength usually decides the size.`,
        ],
        misconceptions: [
          { value: pointForm, errorType: "conceptual" as const, message: "Use the uniform-load formula 5wL⁴/384EI, not the midspan point-load formula with P = wL (which overestimates the deflection)." },
          { value: Math.cbrt((5 * 12 * 360 * w * Lmm ** 3) / (384 * E * b) / 4), errorType: "conceptual" as const, message: "I = bh³/12 about the centroid, not bh³/3 about the base." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "beam-bending",
  minutes: 55,
  objective: "Draw shear-force and bending-moment diagrams, compute second moments of area, find bending stresses with σ = My/I, and predict deflections of standard beams.",
  stages: [
    {
      kind: "motivation",
      title: "Most structures bend",
      body: md`Floors, shelves, bridges, aircraft wings, diving boards, bones and the chassis of a car all carry their loads mainly by bending. Unlike a [[stress-strain|tie rod]], a bent member is stretched on one side and squashed on the other, and the stress varies across its depth and along its length. Engineers need to know where the moment is largest, how big the stress gets there, and how far the beam sags: a floor that is strong enough but bounces is still a bad floor.`,
    },
    {
      kind: "intuition",
      title: "Stretched below, squashed above",
      body: md`Bend a rubber eraser with lines drawn across it: the lines stay straight but tilt, the bottom face lengthens and the top face shortens. Somewhere in between, a layer neither stretches nor shrinks: the **neutral axis**. The strain, and so the stress, grows in proportion to the distance from it. That is why material far from the neutral axis is so valuable: it is both more highly stressed and further from the axis, so it contributes twice over. An I-beam puts most of its steel in the flanges, as far out as possible.

Along the beam, the internal **bending moment** is what each piece must resist. Cut a loaded beam anywhere: the piece on one side would rotate unless the cut face carried a moment equal to the moment of the loads on that side.`,
      question: {
        type: "choice",
        prompt: "A plank 20 mm thick and 200 mm wide spans a gap. How much stiffer is it on edge than lying flat?",
        options: ["100 times", "10 times", "The same", "1000 times"],
        explanation: "Stiffness goes with I = bh³/12. Flat: 200 × 20³; on edge: 20 × 200³. The ratio is (200/20)² = 100.",
      },
    },
    {
      kind: "formal",
      title: "Shear, moment, stress and deflection",
      body: md`**Internal forces.** Cut the beam at $x$. The left piece's equilibrium requires a shear force $V(x)$ and a bending moment $M(x)$ on the cut. With a distributed load $w(x)$ acting downward,
$$\frac{dV}{dx} = -w, \qquad \frac{dM}{dx} = V .$$
So the moment changes by the area under the shear diagram, $M$ peaks where $V$ crosses zero, a point load makes a jump in $V$ and a kink in $M$, and a uniform load makes $V$ linear and $M$ parabolic. Simple supports and free ends carry no moment.

**Second moment of area.** About the centroidal axis,
$$I = \int_A y^2\,dA:\qquad \frac{bh^3}{12}\ \text{(rectangle)},\qquad \frac{\pi d^4}{64}\ \text{(circle)}.$$
For composite and hollow sections, add and subtract parts; for a part whose own centroid is a distance $d$ from the axis, add $A d^2$ (the parallel-axis theorem).

**Flexure formula.** Plane sections stay plane, so the strain is $\varepsilon = -y/\rho$ (with $\rho$ the radius of curvature), and by [[stress-strain|Hooke's law]] the stress is linear in $y$. Zero net force puts the neutral axis through the centroid, and the moment balance gives
$$\sigma = -\frac{M y}{I},\qquad |\sigma|_\text{max} = \frac{M c}{I} = \frac{M}{S},$$
with $c$ the distance to the outer fibre and $S = I/c$ the section modulus ($bh^2/6$ for a rectangle). With sagging $M > 0$ and $y$ upward, the bottom is in tension.

**Deflection.** The curvature is $1/\rho = M/(EI)$, and for small slopes $EI\,y'' = M(x)$. Integrating twice, with the support conditions fixing the constants, gives the classic results:

| Case | Largest deflection |
|---|---|
| Cantilever, tip load $P$ | $PL^3/(3EI)$ |
| Cantilever, uniform $w$ | $wL^4/(8EI)$ |
| Simply supported, midspan $P$ | $PL^3/(48EI)$ |
| Simply supported, uniform $w$ | $5wL^4/(384EI)$ |

$EI$ is the **flexural rigidity**. Deflection grows as the cube or fourth power of the span, which is why long spans are governed by stiffness.`,
    },
    {
      kind: "visualize",
      title: "Shear and moment diagrams",
      simId: "beam-loader",
      params: { support: 0, L: 5, P: 0, a: 2.5, w: 8, b: 100, h: 300, E: 11 },
      intro: md`A 5 m timber beam, 100 × 300 mm, simply supported and carrying 8 kN/m. Below the free-body diagram are the shear force and bending moment along the span, and the readouts give the peak bending stress and the deflection.`,
      prediction: {
        type: "choice",
        prompt: "Where along this uniformly loaded beam is the bending moment largest, and how big is it?",
        options: ["At midspan, where the shear is zero: wL²/8 = 25 kN·m", "At the supports, where the shear is largest: 20 kN·m", "At midspan: wL²/2 = 100 kN·m", "It is the same everywhere"],
        explanation: "dM/dx = V, so M peaks where V = 0, at midspan by symmetry, with M = (wL/2)(L/2) − w(L/2)²/2 = wL²/8.",
      },
      explore: md`Check that the moment diagram's slope equals the shear at every point. Add a point load and watch the shear diagram jump by exactly $P$ there, while the moment diagram kinks. Double the depth to 600 mm: the stress falls to a quarter and the deflection to an eighth. Switch to steel and the deflection falls by $200/11$ while the stress does not change at all: stiffness depends on the material, stress (for a determinate beam) does not. Finally, make it a cantilever and find the hogging moment at the wall.`,
    },
    {
      kind: "worked",
      title: "Worked example: is this floor beam good enough?",
      problem: md`A timber beam ($E = 11$ GPa), 100 mm wide and 300 mm deep, spans 5 m between simple supports and carries 8 kN/m including its own weight. Find the largest bending moment and stress, and check the deflection against span/360.`,
      steps: [
        { label: "Reactions and moment", body: md`$R_A = R_B = wL/2 = 20$ kN. Shear falls linearly from $+20$ to $-20$ kN, crossing zero at midspan, where $M_\text{max} = wL^2/8 = 8\times5^2/8 = 25$ kN·m.` },
        { label: "Section property", body: md`$I = bh^3/12 = 100\times300^3/12 = 2.25\times10^8$ mm⁴; $c = 150$ mm.` },
        { label: "Bending stress", body: md`$\sigma = Mc/I = 25\times10^6\times150/2.25\times10^8 = 16.7$ MPa: tension at the bottom, compression at the top. Compare with the design bending strength of the timber grade.` },
        { label: "Deflection", body: md`$\delta = \dfrac{5wL^4}{384EI} = \dfrac{5\times8\times5000^4}{384\times11\,000\times2.25\times10^8} = 26.3$ mm $= L/190$. The limit $L/360 = 13.9$ mm is exceeded.` },
        { label: "Redesign", body: md`Deflection goes as $1/h^3$: the depth must rise by $(26.3/13.9)^{1/3} = 1.24$, to about 371 mm. A 100 × 400 mm beam would pass.` },
      ],
      takeaway: "Strength and stiffness are separate checks, and for spans like floors it is often the deflection, not the stress, that sets the size.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "bb-max-moment" },
    { kind: "independent", title: "On your own", templateIds: ["bb-second-moment", "bb-flexure", "bb-section-moment", "bb-deflection", "bb-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how to draw shear-force and bending-moment diagrams, derive or state the flexure formula and what each symbol means, and describe how beam deflections are found.",
      keyIdeas: ["Cut the beam: V and M from equilibrium of one piece", "dV/dx = −w, dM/dx = V; M peaks where V = 0", "Neutral axis through the centroid; strain linear in y", "σ = My/I, largest at c", "I = ∫y² dA; bh³/12", "EI y″ = M; standard results; deflection ∝ L³ or L⁴"],
      modelAnswer: md`Find the reactions, then cut the beam at a general position $x$ and use the equilibrium of one piece to get the shear force $V(x)$ and bending moment $M(x)$. Along the beam $dV/dx = -w$ and $dM/dx = V$, so a uniform load gives a linear shear and a parabolic moment, a point load gives a jump in shear and a kink in moment, and the moment peaks where the shear crosses zero. In bending, plane sections stay plane, so the strain varies linearly with distance $y$ from the neutral axis, which passes through the centroid; by Hooke's law the stress is $\sigma = My/I$, largest at the outer fibre $c$, where $I = \int y^2\,dA$ is the second moment of area ($bh^3/12$ for a rectangle). Curvature is $M/(EI)$, so the deflected shape satisfies $EI\,y'' = M$; integrating twice with the support conditions gives results such as $PL^3/(3EI)$ for a cantilever with a tip load and $5wL^4/(384EI)$ for a uniformly loaded simple span.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- A compressed member that bends sideways is the starting point of [[column-buckling|buckling]]: $EI\,y'' = -Py$ has nontrivial solutions only at critical loads.
- The chord forces of a [[truss-analysis|truss]] are the beam's bending moment divided by its depth: the same idea with the material moved to the outside.
- An aircraft wing is a cantilever beam carrying [[airfoil-lift|lift]]; its spar is sized by the root bending moment, and its tip deflection is visible from the cabin.
- Bending stress varies across the section; combining it with shear and finding the principal stresses at a point uses [[tensors|Mohr's circle]].
- The vibration of beams, such as bridges and turbine blades, adds inertia to $EI\,y''''$ and leads to [[forced-oscillations|resonance]] questions.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["bb-flexure", "bb-deflection", "bb-joist-transfer"], count: 3, pass: 2 / 3 },
  ],
};
