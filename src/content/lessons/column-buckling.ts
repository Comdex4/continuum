import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

const PI2 = Math.PI ** 2;

export const templates: ProblemTemplate[] = [
  {
    id: "cb-euler-pinned",
    conceptId: "column-buckling",
    kind: "standard",
    difficulty: 2,
    context: "Euler load of a pinned strut",
    generate(rng) {
      const d = rng.pick([20, 25, 30, 40, 50]);
      const L = rng.pick([1, 1.5, 2, 2.5, 3]);
      const mat = rng.pick([{ name: "steel", E: 200 }, { name: "aluminium", E: 70 }]);
      const I = (Math.PI * d ** 4) / 64;
      const ans = (PI2 * mat.E * 1000 * I) / (L * 1000) ** 2 / 1000;
      return {
        prompt: md`A solid round ${mat.name} strut ($E = ${mat.E}$ GPa), ${d} mm in diameter and ${L} m long, is pinned at both ends. Find its Euler buckling load.`,
        answerLabel: "P_cr =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [md`$P_\text{cr} = \pi^2EI/L^2$ for pinned ends.`, md`$I = \pi d^4/64$; work in N and mm, then convert to kN.`],
        solution: [md`$I = \pi(${d})^4/64 = ${fmt(I, 4)}$ mm⁴.`, md`$P_\text{cr} = \pi^2\times${mat.E}\,000\times${fmt(I, 4)}/${L * 1000}^2 = ${fmt(ans * 1000, 4)}$ N $= ${fmt(ans, 4)}$ kN.`],
        misconceptions: [
          { value: ans * 2, errorType: "conceptual" as const, message: "Bending (and buckling) uses I = πd⁴/64; πd⁴/32 is the polar moment J used for torsion." },
          { value: ans / 4, errorType: "conceptual" as const, message: "Pinned at both ends means K = 1: the effective length is the actual length." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "cb-effective-length",
    conceptId: "column-buckling",
    kind: "standard",
    difficulty: 2,
    context: "effective length for different end conditions",
    generate(rng) {
      const P0 = rng.pick([40, 60, 80, 120, 150, 200]);
      const v = rng.pick([
        { name: "fixed at the base and free at the top (a flagpole)", K: 2, Ktex: "2" },
        { name: "fixed at both ends", K: 0.5, Ktex: "0.5" },
        { name: "fixed at the base and pinned at the top", K: 0.7, Ktex: "0.7" },
      ]);
      const ans = P0 / v.K ** 2;
      return {
        prompt: md`A column pinned at both ends has an Euler load of ${P0} kN. An identical column (same length, section and material) is instead ${v.name}. Using $K = ${v.Ktex}$, what is its Euler load?`,
        answerLabel: "P_cr =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [md`$P_\text{cr} = \pi^2EI/(KL)^2$: only $K$ changes.`, md`So $P_\text{cr} = P_0/K^2$.`],
        solution: [md`$P_\text{cr} = ${P0}/${v.Ktex}^2 = ${fmt(ans, 4)}$ kN.`, v.K > 1 ? "A flagpole buckles like half of a pinned column twice its length: its effective length is 2L, so it is four times weaker." : "Restraining rotation shortens the effective length (the distance between inflection points of the buckled shape), so the column is stronger."],
        misconceptions: [
          { value: P0 / v.K, errorType: "algebraic" as const, message: "The effective length is squared: divide by K², not K." },
          { value: P0 * v.K ** 2, errorType: "conceptual" as const, message: "Stiffer end restraint gives a shorter effective length and a larger load: P = P₀/K²." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "cb-slenderness",
    conceptId: "column-buckling",
    kind: "standard",
    difficulty: 2,
    context: "slenderness ratio and radius of gyration",
    generate(rng) {
      const L = rng.pick([1.5, 2, 2.5, 3, 4]);
      const K = rng.pick([1, 0.5, 2]);
      const round = rng.pick([true, false]);
      const d = rng.pick([40, 50, 60, 80]);
      const b = rng.pick([40, 50, 60]);
      const h = b * 2;
      const r = round ? d / 4 : b / Math.sqrt(12);
      const ans = (K * L * 1000) / r;
      const ends = K === 1 ? "pinned at both ends" : K === 0.5 ? "fixed at both ends ($K = 0.5$)" : "fixed at the base and free at the top ($K = 2$)";
      return {
        prompt: round
          ? md`A solid round column ${d} mm in diameter and ${L} m long is ${ends}. Find its slenderness ratio $KL/r$.`
          : md`A rectangular timber post ${b} × ${h} mm, ${L} m long, is ${ends}, and free to buckle in either direction. Find its governing slenderness ratio $KL/r$.`,
        answerLabel: "KL/r =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Radius of gyration $r = \sqrt{I/A}$.`, round ? md`For a solid circle, $r = \sqrt{(\pi d^4/64)/(\pi d^2/4)} = d/4$.` : md`A column buckles about the axis with the smaller $I$: $r_\text{min} = \sqrt{(hb^3/12)/(bh)} = b/\sqrt{12}$, with $b$ the smaller side.`],
        solution: [md`$r = ${fmt(r, 4)}$ mm; $KL/r = ${K}\times${L * 1000}/${fmt(r, 4)} = ${fmt(ans, 4)}$.`],
        misconceptions: round
          ? [{ value: (K * L * 1000) / (d / 2), errorType: "conceptual" as const, message: "The radius of gyration of a solid circle is d/4, not the radius d/2." }].filter(distinct(ans))
          : [{ value: (K * L * 1000) / (h / Math.sqrt(12)), errorType: "conceptual" as const, message: "Use the smaller radius of gyration: the post buckles about its weak axis." }].filter(distinct(ans)),
      };
    },
  },
  {
    id: "cb-which-governs",
    conceptId: "column-buckling",
    kind: "standard",
    difficulty: 3,
    context: "buckling or yield: the ideal failure load",
    generate(rng) {
      const d = rng.pick([30, 40, 50, 60]);
      const L = rng.pick([0.4, 0.6, 0.8, 1.5, 2, 3]);
      const sy = 250;
      const E = 200000;
      const A = (Math.PI * d * d) / 4;
      const I = (Math.PI * d ** 4) / 64;
      const Pcr = (PI2 * E * I) / (L * 1000) ** 2 / 1000;
      const Py = (sy * A) / 1000;
      const ans = Math.min(Pcr, Py);
      return {
        prompt: md`A pinned-pinned solid steel column ($E = 200$ GPa, $\sigma_y = 250$ MPa) is ${d} mm in diameter and ${L} m long. Treating it as an ideal column, at what axial load does it fail, and how?`,
        answerLabel: "P_fail =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [md`Compute both the Euler load $\pi^2EI/L^2$ and the squash load $\sigma_y A$.`, md`The column fails at whichever is smaller. Equivalently, compare $L/r$ with the transition slenderness $\pi\sqrt{E/\sigma_y} \approx 89$.`],
        solution: [
          md`$A = ${fmt(A, 4)}$ mm², $I = ${fmt(I, 4)}$ mm⁴, $L/r = ${fmt((L * 1000) / (d / 4), 3)}$.`,
          md`Euler: $P_\text{cr} = ${fmt(Pcr, 4)}$ kN. Squash: $P_y = ${fmt(Py, 4)}$ kN.`,
          Pcr < Py
            ? md`Buckling governs: $P_\text{fail} = ${fmt(Pcr, 4)}$ kN, with the average stress only ${fmt((Pcr * 1000) / A, 3)} MPa, well below yield.`
            : md`Yield governs: $P_\text{fail} = ${fmt(Py, 4)}$ kN. ${Math.abs((L * 1000) / (d / 4) - 89) < 35 ? "This column is near the transition slenderness, where real columns fail noticeably below both ideal curves." : "This is a stocky column; the Euler formula would wrongly predict a higher load."}`,
        ],
        misconceptions: [{ value: Math.max(Pcr, Py), errorType: "conceptual" as const, message: "The column fails at the *smaller* of the Euler and squash loads: whichever limit is reached first." }].filter(distinct(ans)),
      };
    },
  },
  {
    id: "cb-weak-axis",
    conceptId: "column-buckling",
    kind: "standard",
    difficulty: 3,
    context: "buckling of a rectangular column about its weak axis",
    generate(rng) {
      const b = rng.pick([20, 25, 30, 40]);
      const h = b * rng.pick([2, 3, 4]);
      const L = rng.pick([1, 1.5, 2, 2.5]);
      const E = rng.pick([200, 70]);
      const Imin = (h * b ** 3) / 12;
      const Imax = (b * h ** 3) / 12;
      const ans = (PI2 * E * 1000 * Imin) / (L * 1000) ** 2 / 1000;
      return {
        prompt: md`A flat bar ${b} × ${h} mm (${E === 200 ? "steel" : "aluminium"}, $E = ${E}$ GPa) is used as a ${L} m strut, pinned at both ends and free to buckle in any direction. Find its Euler buckling load.`,
        answerLabel: "P_cr =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [md`It will buckle about the axis with the smaller second moment of area.`, md`$I_\text{min} = hb^3/12$ with $b = ${b}$ mm the thin dimension.`],
        solution: [md`$I_\text{min} = ${h}\times${b}^3/12 = ${fmt(Imin, 4)}$ mm⁴ (the other axis has ${fmt(Imax / Imin, 3)} times more).`, md`$P_\text{cr} = \pi^2\times${E}\,000\times${fmt(Imin, 4)}/${L * 1000}^2 = ${fmt(ans, 4)}$ kN. Flat bars are poor struts: the same area as a square or tube would be far stronger.`],
        misconceptions: [{ value: (PI2 * E * 1000 * Imax) / (L * 1000) ** 2 / 1000, errorType: "conceptual" as const, message: "A column buckles the easy way: use the smaller I (thin dimension cubed)." }],
      };
    },
  },
  {
    id: "cb-concept",
    conceptId: "column-buckling",
    kind: "conceptual",
    difficulty: 2,
    context: "what controls buckling",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Two columns have the same dimensions and end conditions: one of high-strength steel (σ_y = 690 MPa), one of mild steel (σ_y = 250 MPa). Both are very slender. Which buckles at the higher load?",
          options: ["Neither: they buckle at the same load, because E is the same", "The high-strength steel, nearly three times higher", "The mild steel, because it is more ductile", "It cannot be compared"],
          fb: ["Right. The Euler load depends on E, I and length, not on strength. High-strength steel only helps stocky columns.", "Strength doesn't enter the Euler formula; all steels have E ≈ 200 GPa.", "Ductility affects what happens after yield, not elastic buckling.", "π²EI/(KL)² is identical for both."],
        },
        {
          prompt: "For the same cross-sectional area, which section makes the best column?",
          options: ["A thin-walled tube", "A solid round bar", "A flat bar", "A solid square bar"],
          fb: ["Right. Putting the material far from the axis raises I, and so r, for the same area (until the wall becomes so thin it crumples locally).", "Solid sections keep material near the axis, where it adds little to I.", "A flat bar has a tiny I about its thin axis and buckles that way.", "Better than a flat bar, but a tube of the same area has a much larger I."],
        },
        {
          prompt: "What does the effective-length factor K represent?",
          options: ["The ratio of the distance between inflection points of the buckled shape to the actual length", "A safety factor for buckling", "The ratio of the column's length to its diameter", "The fraction of the load carried by the column"],
          fb: ["Right: a column buckles like a pinned column of length KL. Fixed ends shorten that length; a free end lengthens it.", "K describes the end conditions, not a margin.", "That is closer to the slenderness ratio, KL/r.", "K is purely geometric."],
        },
        {
          prompt: "A column's slenderness ratio is below π√(E/σ_y). What does the ideal model predict?",
          options: ["It yields before it can buckle elastically", "It buckles at the Euler load", "It cannot fail", "It buckles at half the Euler load"],
          fb: ["Right. Below the transition slenderness the Euler stress exceeds σ_y, so yield comes first. Real columns near the transition fail somewhat lower still.", "The Euler load is higher than the squash load here, so it is not reached.", "It fails by crushing at σ_y·A.", "No factor of two appears in the ideal model."],
        },
        {
          prompt: "Why does the Euler analysis give a critical load but not the size of the sideways deflection?",
          options: ["The linearised equation EIy″ + Py = 0 has nonzero solutions only at P_cr, with any amplitude", "Because the column is assumed rigid", "Because deflection is always zero for columns", "Because the load is applied off-centre"],
          fb: ["Right: it is an eigenvalue problem. The eigenvalue gives the load, the eigenfunction the shape, and the amplitude is undetermined.", "A rigid column could never buckle.", "At P_cr the straight shape stops being the only equilibrium.", "Euler's column is loaded exactly on its axis; eccentric loading gives a different (bending) problem."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["P_cr = π²EI/(KL)²: stiffness, section shape and effective length, but not strength."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cb-thermal-transfer",
    conceptId: "column-buckling",
    kind: "transfer",
    difficulty: 4,
    context: "a heated rod between rigid walls buckles",
    alsoExercises: ["stress-strain"],
    generate(rng) {
      const mat = rng.pick([{ name: "steel", alpha: 12e-6, aTex: "12\\times10^{-6}" }, { name: "aluminium", alpha: 23e-6, aTex: "23\\times10^{-6}" }]);
      const L = rng.pick([0.8, 1, 1.2, 1.5]);
      const d = rng.pick([16, 20, 25, 30]);
      const r = d / 4;
      const Lmm = L * 1000;
      const ans = (PI2 * r * r) / (mat.alpha * Lmm * Lmm);
      return {
        prompt: md`A solid ${mat.name} rod ($\alpha = ${mat.aTex}$ K⁻¹), ${d} mm in diameter and ${L} m long, is fitted stress-free between two rigid walls, with its ends free to rotate (pinned). By how much can its temperature rise before it buckles? Assume it stays elastic.`,
        answerLabel: "ΔT_cr =",
        answer: { type: "numeric", value: ans, unit: "K", relTol: 0.01 },
        hints: [
          md`The walls stop the expansion, so the rod carries a compressive force $P = E\alpha\Delta T\,A$ (from [[stress-strain|thermal stress]]).`,
          md`Set it equal to the Euler load $\pi^2EI/L^2$ and solve for $\Delta T$. $E$ cancels, and $I/A = r^2$ with $r = d/4$.`,
        ],
        solution: [
          md`$E\alpha\Delta T A = \pi^2EI/L^2 \;\Rightarrow\; \Delta T_\text{cr} = \dfrac{\pi^2 r^2}{\alpha L^2}$.`,
          md`$r = ${fmt(r, 3)}$ mm: $\Delta T_\text{cr} = \pi^2\times${fmt(r, 3)}^2/(${mat.aTex}\times${Lmm}^2) = ${fmt(ans, 4)}$ K.`,
          md`The rod is slender ($L/r = ${fmt(Lmm / r, 3)}$), so the thermal stress at buckling, $\pi^2E/(L/r)^2$, stays below yield and the elastic assumption holds. This is why long pipelines and railway track need expansion loops, joints or heavy lateral restraint: a modest temperature rise is enough to buckle them.`,
        ],
        misconceptions: [
          { value: (PI2 * (d / 2) ** 2) / (mat.alpha * Lmm * Lmm), errorType: "conceptual" as const, message: "I/A = r², with r the radius of gyration (d/4 for a solid circle), not the bar's radius." },
          { value: (PI2 * r * r) / (mat.alpha * Lmm), errorType: "algebraic" as const, message: "L appears squared: ΔT = π²r²/(αL²)." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "column-buckling",
  minutes: 45,
  objective: "Calculate Euler buckling loads for different end conditions, use effective length and slenderness to compare columns, and decide whether buckling or yielding governs.",
  stages: [
    {
      kind: "motivation",
      title: "Failing without breaking",
      body: md`Press down on a plastic ruler standing on its end. At first nothing visible happens; then, quite suddenly, it bows sideways and carries no more. Nothing broke, and the stress in it was far below its strength. This is **buckling**, and it is how slender compression members fail: columns, struts in [[truss-analysis|trusses]], the walls of drinks cans, the skin of an aircraft fuselage, railway lines on a hot day. Because it happens at stresses well below yield, a [[stress-strain|stress check]] alone would say these members are safe.`,
    },
    {
      kind: "intuition",
      title: "When bending wins against straightening",
      body: md`A slightly bent column under axial load $P$ has a bending moment $P\times$(sideways deflection), which bends it further. Its bending stiffness $EI$ pushes it back towards straight. At small loads the stiffness wins and the column stays straight. At one particular load, the two balance for *any* small deflection: the straight column is on a knife-edge, and the slightest imperfection grows.

Length matters enormously: a longer column has more lever arm for the load to work with and bends more easily, so the critical load falls as $1/L^2$. How the ends are held matters too: fixing an end against rotation forces the buckled shape into a tighter curve, which takes more load.`,
      question: {
        type: "choice",
        prompt: "A steel rod buckles at 10 kN. A rod of the same material, the same length and twice the diameter will buckle at:",
        options: ["160 kN", "20 kN", "40 kN", "80 kN"],
        explanation: "P_cr ∝ I ∝ d⁴, so doubling the diameter multiplies it by 16.",
      },
    },
    {
      kind: "formal",
      title: "Euler's critical load",
      body: md`**Derivation (pinned ends).** For an ideal column (straight, centrally loaded, linear elastic), bent slightly into $y(x)$, the moment is $M = -Py$, and [[beam-bending|beam theory]] gives
$$EI\,y'' + P\,y = 0, \qquad y(0) = y(L) = 0 .$$
This is the [[second-order-odes|harmonic equation]] with $k^2 = P/(EI)$: $y = A\sin kx + B\cos kx$. The end conditions give $B = 0$ and $A\sin kL = 0$. Apart from the straight solution $A = 0$, a bent equilibrium exists only when $kL = n\pi$, so the lowest critical load is
$$P_\text{cr} = \frac{\pi^2EI}{L^2},$$
with buckled shape $\sin(\pi x/L)$ and undetermined amplitude: an eigenvalue problem.

**End conditions.** Other supports give the same form with an **effective length** $KL$, the distance between inflection points of the buckled shape:
$$P_\text{cr} = \frac{\pi^2EI}{(KL)^2}.$$

| Ends | $K$ (theory) |
|---|---|
| Pinned–pinned | 1 |
| Fixed–free (flagpole) | 2 |
| Fixed–pinned | 0.699 |
| Fixed–fixed | 0.5 |

Real joints are never perfectly fixed, so design codes recommend larger values (for example 0.8 and 0.65 for the last two).

**Slenderness.** Dividing by the area and writing $I = Ar^2$, with **radius of gyration** $r = \sqrt{I/A}$ ($d/4$ for a solid circle, $b/\sqrt{12}$ about the weak axis of a rectangle),
$$\sigma_\text{cr} = \frac{P_\text{cr}}{A} = \frac{\pi^2E}{(KL/r)^2}.$$
The slenderness ratio $\lambda = KL/r$ alone fixes the elastic critical stress for a given material. A column buckles about the axis with the smallest $r$.

**Buckling or yielding?** A stocky column cannot reach its Euler stress: it squashes first, at $P_y = \sigma_yA$. The two limits cross at the transition slenderness
$$\lambda_c = \pi\sqrt{E/\sigma_y}\quad(\approx 89 \text{ for } E = 200\text{ GPa},\ \sigma_y = 250\text{ MPa}).$$
Above $\lambda_c$, elastic buckling governs and the material's strength is irrelevant; below it, yield governs. Near $\lambda_c$, real columns, with their initial crookedness, load eccentricity and residual stresses, fail noticeably below both curves, so design uses empirical column curves (Johnson's parabola, the Perry–Robertson formula of Eurocode 3) instead of the bare minimum of the two.`,
    },
    {
      kind: "visualize",
      title: "Buckling or squashing?",
      simId: "euler-column",
      params: { ends: 0, L: 2.5, d: 40, mat: 0 },
      intro: md`A 40 mm solid steel column, 2.5 m long, pinned at both ends. Left: its first buckling mode. Right: critical stress against slenderness, with the Euler hyperbola, the yield plateau and the column's own point.`,
      prediction: {
        type: "choice",
        prompt: "This column's squash load σ_y·A is 314 kN. Its Euler load is closer to:",
        options: ["40 kN: it buckles at an eighth of its squash load", "314 kN: the same", "600 kN: buckling is never the problem for steel", "160 kN: about half"],
        explanation: "L/r = 2500/10 = 250, far above the transition slenderness of 89: π²EI/L² = 39.7 kN.",
      },
      explore: md`Shorten the column until the point reaches the corner of the curve (near 0.89 m, $L/r \approx 89$): below that, yielding governs and the readout says so. Switch to titanium: three and a half times stronger than this steel, yet at $L = 2.5$ m its failure load *falls*, because its $E$ is lower. Stiffness, not strength, controls slender columns. Change the end conditions and watch the effective length move the point along the slenderness axis: a flagpole (fixed–free) is four times weaker than a pinned column of the same length, a fixed–fixed one four times stronger.`,
    },
    {
      kind: "worked",
      title: "Worked example: one bar, two lengths",
      problem: md`A solid steel bar, 40 mm in diameter ($E = 200$ GPa, $\sigma_y = 250$ MPa), is used as a pinned-pinned strut. Find its ideal failure load for lengths of 2.5 m and 0.8 m.`,
      steps: [
        { label: "Section", body: md`$A = \pi(40)^2/4 = 1257$ mm², $I = \pi(40)^4/64 = 125\,700$ mm⁴, $r = d/4 = 10$ mm. Squash load $P_y = 250\times1257 = 314$ kN.` },
        { label: "Long strut", body: md`$L/r = 2500/10 = 250 > 89$, slender. $P_\text{cr} = \pi^2\times200\,000\times125\,700/2500^2 = 39.7$ kN. Buckling governs, at an average stress of only 32 MPa.` },
        { label: "Short strut", body: md`$L/r = 80 < 89$. $P_\text{cr} = 388$ kN exceeds $P_y = 314$ kN, so the ideal column yields first at 314 kN.` },
        { label: "Reality check", body: md`At $L/r = 80$ the strut is close to the transition, where imperfections matter most: a design-code column curve would give a failure load well below 314 kN. Never trust the ideal minimum near $\lambda_c$.` },
      ],
      takeaway: "Compute both limits, and look at the slenderness: far above λ_c, Euler is accurate; near it, use a design curve.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cb-euler-pinned" },
    { kind: "independent", title: "On your own", templateIds: ["cb-effective-length", "cb-slenderness", "cb-which-governs", "cb-weak-axis", "cb-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why slender columns buckle, derive or state the Euler load and how end conditions enter, define slenderness, and explain when yielding governs instead.",
      keyIdeas: ["EIy″ + Py = 0: eigenvalue problem", "P_cr = π²EI/(KL)²", "K: 1 pinned, 2 flagpole, 0.7 fixed–pinned, 0.5 fixed–fixed", "r = √(I/A); λ = KL/r; σ_cr = π²E/λ²", "Buckles about the weak axis", "Transition λ_c = π√(E/σ_y); stocky columns yield", "Real columns fail lower near λ_c"],
      modelAnswer: md`A column under axial load bends further when it deflects, because the load times the deflection is a bending moment; its bending stiffness resists. For an ideal pinned column, $EI\,y'' + Py = 0$ with zero deflection at the ends has a bent solution only at $P = \pi^2EI/L^2$, the Euler load, with an undetermined amplitude. Other end conditions replace $L$ by an effective length $KL$: $K = 2$ for a flagpole, 0.7 for fixed–pinned and 0.5 for fixed–fixed. Dividing by the area gives $\sigma_\text{cr} = \pi^2E/(KL/r)^2$, where $r = \sqrt{I/A}$ is the radius of gyration and $KL/r$ the slenderness ratio; a column buckles about the axis with the smallest $r$. A stocky column yields at $\sigma_yA$ before it can buckle; the boundary is at $\lambda_c = \pi\sqrt{E/\sigma_y}$. Near it, real columns with imperfections fail below both limits, so design uses empirical column curves.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Compression members of [[truss-analysis|trusses]] are checked against buckling, which is why bridge trusses put long members in tension (the Pratt layout).
- Thin-walled structures such as aircraft fuselages, rocket tanks and drinks cans buckle locally as plates and shells; the same eigenvalue idea extends to them.
- Restrained [[stress-strain|thermal expansion]] creates the compression that buckles rails and pipelines on hot days.
- Mathematically, buckling is an eigenvalue problem like the natural frequencies of [[forced-oscillations|vibrating systems]], and large structures find their buckling loads as [[eigenvalues]] of stiffness matrices.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cb-effective-length", "cb-which-governs", "cb-thermal-transfer"], count: 3, pass: 2 / 3 },
  ],
};
