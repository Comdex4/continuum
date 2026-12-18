import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

/** Typical unidirectional ply properties (GPa, kg/m³), as tabulated by Tsai & Hahn. */
export const PLIES = [
  { name: "T300/5208 carbon/epoxy", E1: 181, E2: 10.3, G12: 7.17, nu12: 0.28, rho: 1600 },
  { name: "E-glass/epoxy (Scotchply 1002)", E1: 38.6, E2: 8.27, G12: 4.14, nu12: 0.26, rho: 1800 },
  { name: "Kevlar 49/epoxy", E1: 76, E2: 5.5, G12: 2.3, nu12: 0.34, rho: 1460 },
];

type Ply = (typeof PLIES)[number];

export function plyQ(m: Ply) {
  const nu21 = (m.nu12 * m.E2) / m.E1;
  const d = 1 - m.nu12 * nu21;
  return { Q11: m.E1 / d, Q22: m.E2 / d, Q12: (m.nu12 * m.E2) / d, Q66: m.G12, nu21 };
}

/** Modulus of a single ply loaded at θ degrees to its fibres. */
export function offAxisModulus(m: Ply, deg: number) {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  return 1 / (c ** 4 / m.E1 + (1 / m.G12 - (2 * m.nu12) / m.E1) * s * s * c * c + s ** 4 / m.E2);
}

/** Quasi-isotropic in-plane modulus from the invariants U1 and U4. */
export function quasiIsotropicModulus(m: Ply) {
  const q = plyQ(m);
  const U1 = (3 * q.Q11 + 3 * q.Q22 + 2 * q.Q12 + 4 * q.Q66) / 8;
  const U4 = (q.Q11 + q.Q22 + 6 * q.Q12 - 4 * q.Q66) / 8;
  return { E: (U1 * U1 - U4 * U4) / U1, nu: U4 / U1, G: (U1 - U4) / 2, U1, U4 };
}

const plyText = (m: Ply) => md`${m.name} plies ($E_1 = ${m.E1}$ GPa, $E_2 = ${m.E2}$ GPa, $G_{12} = ${m.G12}$ GPa, $\nu_{12} = ${m.nu12}$; typical published values)`;

export const templates: ProblemTemplate[] = [
  {
    id: "cl-ply-constants",
    conceptId: "composite-laminates",
    kind: "standard",
    difficulty: 2,
    context: "minor Poisson's ratio and the ply stiffness matrix",
    generate(rng) {
      const m = rng.pick(PLIES);
      const q = plyQ(m);
      const askNu = rng.pick([true, false]);
      if (askNu) {
        return {
          prompt: md`A unidirectional ply of ${m.name} has $E_1 = ${m.E1}$ GPa along the fibres, $E_2 = ${m.E2}$ GPa across them and major Poisson's ratio $\nu_{12} = ${m.nu12}$. Find the minor Poisson's ratio $\nu_{21}$, the contraction along the fibres per unit transverse strain when the ply is pulled across its fibres.`,
          answerLabel: "ν₂₁ =",
          answer: { type: "numeric", value: q.nu21, relTol: 0.01 },
          hints: [md`The compliance matrix is symmetric: $\nu_{12}/E_1 = \nu_{21}/E_2$.`],
          solution: [md`$\nu_{21} = \nu_{12}E_2/E_1 = ${m.nu12}\times${m.E2}/${m.E1} = ${fmt(q.nu21, 4)}$.`, md`Pulled across the fibres, the ply hardly contracts along them: the stiff fibres refuse to shorten. The two Poisson's ratios of an orthotropic ply are not equal.`],
          misconceptions: [
            { value: m.nu12, errorType: "conceptual" as const, message: "For an orthotropic ply the two Poisson's ratios differ: ν₂₁ = ν₁₂E₂/E₁." },
            { value: (m.nu12 * m.E1) / m.E2, errorType: "algebraic" as const, message: "The symmetry is ν₁₂/E₁ = ν₂₁/E₂, so ν₂₁ = ν₁₂E₂/E₁ (smaller than ν₁₂)." },
          ].filter(distinct(q.nu21)),
        };
      }
      return {
        prompt: md`For a unidirectional ply of ${plyText(m)}, find the stiffness-matrix term $Q_{12}$ that couples $\sigma_1$ to $\varepsilon_2$, in GPa.`,
        answerLabel: "Q₁₂ =",
        answer: { type: "numeric", value: q.Q12, unit: "GPa", relTol: 0.01 },
        hints: [md`$Q_{12} = \dfrac{\nu_{12}E_2}{1 - \nu_{12}\nu_{21}}$ with $\nu_{21} = \nu_{12}E_2/E_1$.`],
        solution: [
          md`$\nu_{21} = ${m.nu12}\times${m.E2}/${m.E1} = ${fmt(q.nu21, 4)}$; $1 - \nu_{12}\nu_{21} = ${fmt(1 - m.nu12 * q.nu21, 5)}$.`,
          md`$Q_{12} = ${m.nu12}\times${m.E2}/${fmt(1 - m.nu12 * q.nu21, 5)} = ${fmt(q.Q12, 4)}$ GPa. The other terms: $Q_{11} = ${fmt(q.Q11, 4)}$, $Q_{22} = ${fmt(q.Q22, 4)}$, $Q_{66} = G_{12} = ${m.G12}$ GPa.`,
        ],
        misconceptions: [
          { value: (m.nu12 * m.E1) / (1 - m.nu12 * q.nu21), errorType: "conceptual" as const, message: "Q₁₂ = ν₁₂E₂/(1 − ν₁₂ν₂₁) = ν₂₁E₁/(1 − ν₁₂ν₂₁): either way the product is ν₁₂E₂, not ν₁₂E₁." },
          { value: m.G12, errorType: "conceptual" as const, message: "G₁₂ is Q₆₆, the shear term. Q₁₂ is the Poisson coupling between the two normal directions." },
        ].filter(distinct(q.Q12)),
      };
    },
  },
  {
    id: "cl-off-axis",
    conceptId: "composite-laminates",
    kind: "standard",
    difficulty: 3,
    context: "stiffness of a ply loaded off its fibre direction",
    generate(rng) {
      const m = rng.pick(PLIES);
      const th = rng.pick([10, 15, 20, 30, 45, 60]);
      const ans = offAxisModulus(m, th);
      const c = Math.cos((th * Math.PI) / 180);
      const s = Math.sin((th * Math.PI) / 180);
      return {
        prompt: md`A single unidirectional ply of ${plyText(m)} is pulled in a direction at ${th}° to its fibres. Find its Young's modulus in the loading direction.`,
        answerLabel: "E_x =",
        answer: { type: "numeric", value: ans, unit: "GPa", relTol: 0.01 },
        hints: [
          md`Transform the stress to the ply axes, find the ply strains, and transform the strain back. The result is $\dfrac{1}{E_x} = \dfrac{\cos^4\theta}{E_1} + \Big(\dfrac{1}{G_{12}} - \dfrac{2\nu_{12}}{E_1}\Big)\sin^2\theta\cos^2\theta + \dfrac{\sin^4\theta}{E_2}$.`,
        ],
        solution: [
          md`$\cos^4\theta/E_1 = ${fmt(c ** 4 / m.E1, 4)}$; $(1/G_{12} - 2\nu_{12}/E_1)\sin^2\theta\cos^2\theta = ${fmt((1 / m.G12 - (2 * m.nu12) / m.E1) * s * s * c * c, 4)}$; $\sin^4\theta/E_2 = ${fmt(s ** 4 / m.E2, 4)}$ (all in GPa⁻¹).`,
          md`$E_x = 1/${fmt(1 / ans, 4)} = ${fmt(ans, 4)}$ GPa, ${fmt((100 * ans) / m.E1, 3)}% of $E_1$.`,
          md`The stiffness collapses within a few degrees of the fibres because the soft shear term $1/G_{12}$ takes over: off-axis, the matrix carries the load.`,
        ],
        misconceptions: [
          { value: m.E1 * c * c + m.E2 * s * s, errorType: "conceptual" as const, message: "Stiffness does not rotate like a vector (cos²θ). It is a fourth-order tensor: cos⁴θ, sin⁴θ and a shear-dominated cross term." },
          { value: 1 / (c ** 4 / m.E1 + s ** 4 / m.E2), errorType: "assumption" as const, message: "Include the shear term (1/G₁₂ − 2ν₁₂/E₁)sin²θcos²θ: off-axis it dominates." },
          { value: m.E1 * c ** 4 + m.E2 * s ** 4, errorType: "conceptual" as const, message: "Transform the compliance (1/E), not the modulus, and keep the shear term." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "cl-cross-ply",
    conceptId: "composite-laminates",
    kind: "standard",
    difficulty: 3,
    context: "effective modulus of a symmetric cross-ply laminate",
    generate(rng) {
      const m = rng.pick(PLIES);
      const n0 = rng.pick([1, 2, 3]);
      const n90 = rng.pick([1, 2].filter((x) => x !== n0 || n0 === 1));
      const f0 = n0 / (n0 + n90);
      const q = plyQ(m);
      const A11 = f0 * q.Q11 + (1 - f0) * q.Q22;
      const A22 = f0 * q.Q22 + (1 - f0) * q.Q11;
      const A12 = q.Q12;
      const ans = (A11 * A22 - A12 * A12) / A22;
      const layup = `[${n0 > 1 ? `0${["", "", "₂", "₃"][n0]}` : "0"}/${n90 > 1 ? `90₂` : "90"}]ₛ`;
      return {
        prompt: md`A symmetric ${layup} laminate is made of ${plyText(m)}, all plies of equal thickness. Using classical lamination theory, find its effective in-plane Young's modulus $E_x$ along the 0° direction.`,
        answerLabel: "E_x =",
        answer: { type: "numeric", value: ans, unit: "GPa", relTol: 0.01 },
        hints: [
          md`Per unit thickness, $A_{ij}/h = \sum_k \bar Q_{ij}^{(k)}\,t_k/h$. For 0° plies $\bar Q_{11} = Q_{11}$, $\bar Q_{22} = Q_{22}$; for 90° plies they swap. $\bar Q_{12} = Q_{12}$ for both.`,
          md`With no shear coupling, $E_x = \dfrac{A_{11}A_{22} - A_{12}^2}{h\,A_{22}}$.`,
        ],
        solution: [
          md`$Q_{11} = ${fmt(q.Q11, 4)}$, $Q_{22} = ${fmt(q.Q22, 4)}$, $Q_{12} = ${fmt(q.Q12, 4)}$ GPa. Fraction of 0° plies: ${fmt(f0, 3)}.`,
          md`$A_{11}/h = ${fmt(f0, 3)}\,Q_{11} + ${fmt(1 - f0, 3)}\,Q_{22} = ${fmt(A11, 4)}$; $A_{22}/h = ${fmt(A22, 4)}$; $A_{12}/h = ${fmt(A12, 4)}$ GPa.`,
          md`$E_x = (A_{11}A_{22} - A_{12}^2)/(hA_{22}) = ${fmt(ans, 4)}$ GPa: close to the rule-of-mixtures average of the plies' moduli, because the Poisson coupling of a cross-ply is weak.`,
        ],
        misconceptions: [
          { value: m.E1, errorType: "conceptual" as const, message: "Only some plies run along x: the 90° plies are much softer in that direction and dilute the stiffness." },
          { value: f0 * m.E1, errorType: "assumption" as const, message: "The 90° plies are not stiffness-free: they add E₂ (and Poisson coupling) in proportion to their thickness." },
          { value: (A11 * A22 - A12 * A12) / A11, errorType: "algebraic" as const, message: "That is E_y. For E_x divide by A₂₂: E_x = (A₁₁A₂₂ − A₁₂²)/(hA₂₂)." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "cl-quasi-iso",
    conceptId: "composite-laminates",
    kind: "standard",
    difficulty: 4,
    context: "modulus of a quasi-isotropic laminate",
    generate(rng) {
      const m = rng.pick(PLIES);
      const layup = rng.pick(["[0/±45/90]ₛ", "[0/±60]ₛ", "[0/45/90/−45]ₛ"]);
      const qi = quasiIsotropicModulus(m);
      const ply4 = (m.E1 + 2 * offAxisModulus(m, 45) + m.E2) / 4;
      return {
        prompt: md`A ${layup} laminate of ${plyText(m)} has equal numbers of plies at each angle. Its in-plane stiffness is the same in every direction. Find its Young's modulus.`,
        answerLabel: "E =",
        answer: { type: "numeric", value: qi.E, unit: "GPa", relTol: 0.01 },
        hints: [
          md`For equal plies at angles spaced evenly round 180° (at least three directions), the $A$ matrix is isotropic: $A_{11}/h = U_1$ and $A_{12}/h = U_4$, with $U_1 = (3Q_{11} + 3Q_{22} + 2Q_{12} + 4Q_{66})/8$ and $U_4 = (Q_{11} + Q_{22} + 6Q_{12} - 4Q_{66})/8$.`,
          md`Then $E = (U_1^2 - U_4^2)/U_1$, $\nu = U_4/U_1$ and $G = (U_1 - U_4)/2$.`,
        ],
        solution: [
          md`Ply stiffnesses: $Q_{11} = ${fmt(plyQ(m).Q11, 4)}$, $Q_{22} = ${fmt(plyQ(m).Q22, 4)}$, $Q_{12} = ${fmt(plyQ(m).Q12, 4)}$, $Q_{66} = ${m.G12}$ GPa.`,
          md`$U_1 = ${fmt(qi.U1, 4)}$ GPa, $U_4 = ${fmt(qi.U4, 4)}$ GPa.`,
          md`$E = (U_1^2 - U_4^2)/U_1 = ${fmt(qi.E, 4)}$ GPa, with $\nu = ${fmt(qi.nu, 3)}$ and $G = ${fmt(qi.G, 4)}$ GPa, and it is the same for ${layup} as for any other quasi-isotropic layup of these plies.`,
          md`That is ${fmt((100 * qi.E) / m.E1, 3)}% of $E_1$: the price of stiffness in every direction.`,
        ],
        misconceptions: [
          { value: ply4, errorType: "conceptual" as const, message: "Averaging the plies' off-axis moduli ignores how bonded plies restrain each other's shear and Poisson strains. Average the stiffness matrices (the A matrix), then invert." },
          { value: (m.E1 + m.E2) / 2, errorType: "conceptual" as const, message: "(E₁ + E₂)/2 is a cross-ply estimate. The ±45° plies are much less stiff along x, so the quasi-isotropic modulus is lower." },
          { value: qi.U1, errorType: "algebraic" as const, message: "U₁ is A₁₁/h, a stiffness at zero lateral strain. The modulus allows lateral contraction: E = (U₁² − U₄²)/U₁." },
        ].filter(distinct(qi.E)),
      };
    },
  },
  {
    id: "cl-laminate-concept",
    conceptId: "composite-laminates",
    kind: "conceptual",
    difficulty: 2,
    context: "orthotropy, symmetry, balance and quasi-isotropy",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why are aircraft laminates almost always made symmetric about their mid-plane?",
          options: ["So the coupling matrix B is zero: in-plane loads then do not bend or twist the laminate, and it does not warp as it cools after curing", "To make the laminate quasi-isotropic", "To make A₁₆ and A₂₆ zero", "Because symmetric laminates are stronger in tension"],
          fb: ["Right: B = Σ Q̄ₖ(zₖ² − zₖ₋₁²)/2 vanishes when the stack is a mirror image about z = 0.", "Symmetry and quasi-isotropy are different properties: [0/90]ₛ is symmetric but not quasi-isotropic.", "That is what balance does: a −θ ply for every +θ ply.", "Strength isn't the reason; coupling and warping are."],
        },
        {
          prompt: "A [0/30]ₛ laminate is pulled along x. Besides stretching, it:",
          options: ["Shears in its plane, because it is unbalanced (A₁₆ ≠ 0)", "Bends, because B ≠ 0", "Does nothing else: it is symmetric", "Contracts more than an isotropic sheet"],
          fb: ["Right: with no −30° plies to cancel them, the 30° plies' Q̄₁₆ terms add up, so tension produces shear strain.", "It is symmetric, so B = 0: no bending.", "Symmetric removes bending coupling, not shear–extension coupling.", "Its Poisson's ratio isn't the issue; the shear coupling is."],
        },
        {
          prompt: "Why do designers add ±45° plies to a laminate that is loaded mainly along 0°?",
          options: ["To carry shear and torsion, and to protect against loads off the main axis and impact", "To increase the 0° modulus", "Because 45° plies are the strongest in tension", "To make the laminate thinner"],
          fb: ["Right: ±45° plies give high in-plane shear stiffness and strength (they turn shear into fibre tension and compression).", "They lower E_x; that is the price for shear capability.", "Plies are strongest along their fibres; at 45° to the load they are weak alone.", "They add thickness."],
        },
        {
          prompt: "A quasi-isotropic laminate has:",
          options: ["The same in-plane stiffness in every direction, but different properties through its thickness and in bending", "The same properties as aluminium", "Identical stiffness in all three dimensions", "Fibres in every direction within each ply"],
          fb: ["Right: its A matrix is isotropic, but the D (bending) matrix generally isn't, and through-thickness it is matrix-dominated.", "Its modulus happens to be similar to aluminium for carbon/epoxy, but strength, density and failure modes differ.", "Through-thickness it is weak and soft, controlled by the resin.", "Each ply is still unidirectional; the isotropy comes from stacking."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A = ΣQ̄ₖtₖ (in-plane), B (coupling) zero if symmetric, A₁₆ = A₂₆ = 0 if balanced."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cl-skin-transfer",
    conceptId: "composite-laminates",
    kind: "transfer",
    difficulty: 4,
    context: "replacing an aluminium skin with carbon/epoxy of equal stiffness",
    alsoExercises: ["stress-strain", "matrices"],
    generate(rng) {
      const m = PLIES[0];
      const tAl = rng.pick([1.2, 1.6, 2, 2.5, 3]);
      const ask = rng.pick(["thickness", "mass"] as const);
      const qi = quasiIsotropicModulus(m);
      const EAl = 73;
      const rhoAl = 2780;
      const tC = (tAl * EAl) / qi.E;
      const ratio = (tC * m.rho) / (tAl * rhoAl);
      const ans = ask === "thickness" ? tC : 100 * (1 - ratio);
      return {
        prompt: md`A fuselage panel's aluminium 2024-T3 skin ($E = 73$ GPa, density 2780 kg/m³, typical) is ${tAl} mm thick. It is to be replaced by a quasi-isotropic ${m.name} laminate (density 1600 kg/m³; ply data $E_1 = 181$, $E_2 = 10.3$, $G_{12} = 7.17$ GPa, $\nu_{12} = 0.28$) with the same in-plane stiffness $Et$ in every direction. ${ask === "thickness" ? "How thick must the laminate be?" : "What percentage of the skin's mass does this save?"}`,
        answerLabel: ask === "thickness" ? "t =" : "saving =",
        answer: ask === "thickness" ? { type: "numeric", value: ans, unit: "mm", relTol: 0.01 } : { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Quasi-isotropic modulus from the invariants: $E = (U_1^2 - U_4^2)/U_1$.`,
          md`Equal $Et$: $t_c = t_\text{Al}E_\text{Al}/E_c$. Mass per unit area is $\rho t$.`,
        ],
        solution: [
          md`$E_\text{QI} = ${fmt(qi.E, 4)}$ GPa (from $U_1 = ${fmt(qi.U1, 4)}$, $U_4 = ${fmt(qi.U4, 4)}$ GPa).`,
          md`$t_c = ${tAl}\times73/${fmt(qi.E, 4)} = ${fmt(tC, 4)}$ mm.`,
          md`Mass ratio $= (1600\times${fmt(tC, 4)})/(2780\times${tAl}) = ${fmt(ratio, 3)}$: a saving of ${fmt(100 * (1 - ratio), 3)}%.`,
          md`Almost all the saving comes from the lower density, because a quasi-isotropic carbon laminate is only about as stiff as aluminium. Tailoring the layup to the actual loads (more 0° plies where the load is mainly axial) saves more, which is the real attraction of laminates.`,
        ],
        misconceptions: ask === "thickness"
          ? [
              { value: (tAl * EAl) / m.E1, errorType: "assumption" as const, message: "That assumes every fibre runs along the load (E₁). A quasi-isotropic laminate is much less stiff: E ≈ 70 GPa." },
              { value: tAl, errorType: "conceptual" as const, message: "Equal stiffness means equal E·t, and the laminate's modulus differs from aluminium's." },
            ].filter(distinct(ans))
          : [
              { value: 100 * (1 - (((tAl * EAl) / m.E1) * m.rho) / (tAl * rhoAl)), errorType: "assumption" as const, message: "That assumes all fibres along the load (E₁). Stiff in every direction needs a quasi-isotropic laminate, E ≈ 70 GPa." },
              { value: 100 * (1 - m.rho / rhoAl), errorType: "assumption" as const, message: "The thicknesses differ: the laminate must be t·E_Al/E_QI thick for equal stiffness." },
            ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "composite-laminates",
  minutes: 55,
  objective: "Describe a unidirectional ply by its orthotropic stiffness, transform it to any angle, assemble the A matrix of a symmetric laminate, and find its effective in-plane moduli, including quasi-isotropic layups.",
  stages: [
    {
      kind: "motivation",
      title: "Half an airliner by weight",
      body: md`The wings and fuselage of the newest airliners are about half carbon-fibre composite by structural weight. A carbon fibre is stiffer and stronger than steel at a fifth of its density, but only along its length; across it, the resin carries the load, and the stiffness drops to a twentieth. So composite structure is built from thin **plies**, each with its fibres in one direction, stacked at chosen angles into a **laminate**. Get the stacking right and you have a skin as stiff as aluminium in every direction at 60% of the weight, or one far stiffer than aluminium in the direction that matters. Get it wrong and the panel shears when you pull it, or curls up when it cools from the oven.`,
    },
    {
      kind: "intuition",
      title: "Stiff along, soft across, softer still at an angle",
      body: md`Pull a ply along its fibres and you stretch the fibres themselves: very stiff. Pull across them and you mostly stretch resin: soft. Pull at an angle and something surprising happens: the stiffness falls far faster than you would guess by "resolving" the fibres, because the fibres simply rotate and the resin between them shears. At 45° a carbon ply is less than a tenth as stiff as along its fibres.

So a single ply is a poor structural material on its own. Bond plies at different angles together, though, and each restrains the others: a $+45°$ ply that wants to shear one way is held by a $-45°$ ply that wants to shear the other. The laminate's stiffness is found by adding the plies' stiffness matrices, weighted by thickness, not by averaging their moduli. Spread the fibres evenly round the compass, for instance at 0°, ±45° and 90°, and the in-plane stiffness becomes the same in every direction.`,
      question: {
        type: "choice",
        prompt: "A carbon/epoxy ply has E₁ = 181 GPa. Pulled at just 15° to its fibres, its modulus is about:",
        options: ["73 GPa, less than half of E₁", "175 GPa (181 cos 15°)", "169 GPa (181 cos² 15°)", "181 GPa: 15° is too small to matter"],
        explanation: "1/E_x = cos⁴θ/E₁ + (1/G₁₂ − 2ν₁₂/E₁)sin²θcos²θ + sin⁴θ/E₂. At 15° the shear term, with 1/G₁₂ = 0.14 GPa⁻¹, already dominates: E_x ≈ 73 GPa.",
      },
    },
    {
      kind: "formal",
      title: "Ply stiffness, transformation and the A matrix",
      body: md`**The ply.** In its own axes (1 along the fibres, 2 across, in plane stress) a unidirectional ply obeys
$$\begin{Bmatrix}\sigma_1\\ \sigma_2\\ \tau_{12}\end{Bmatrix} = \begin{bmatrix}Q_{11} & Q_{12} & 0\\ Q_{12} & Q_{22} & 0\\ 0 & 0 & Q_{66}\end{bmatrix}\begin{Bmatrix}\varepsilon_1\\ \varepsilon_2\\ \gamma_{12}\end{Bmatrix},$$
with $Q_{11} = E_1/(1 - \nu_{12}\nu_{21})$, $Q_{22} = E_2/(1 - \nu_{12}\nu_{21})$, $Q_{12} = \nu_{12}E_2/(1 - \nu_{12}\nu_{21})$, $Q_{66} = G_{12}$ and $\nu_{21} = \nu_{12}E_2/E_1$. Four independent constants describe it: an **orthotropic** material.

**Rotation.** Stress and strain are [[tensors|second-order tensors]], so rotating to axes at angle $\theta$ to the fibres gives the transformed stiffness $\bar Q(\theta)$, with $c = \cos\theta$, $s = \sin\theta$:
$$\bar Q_{11} = Q_{11}c^4 + 2(Q_{12} + 2Q_{66})s^2c^2 + Q_{22}s^4,\qquad \bar Q_{12} = (Q_{11} + Q_{22} - 4Q_{66})s^2c^2 + Q_{12}(s^4 + c^4),$$
$$\bar Q_{66} = (Q_{11} + Q_{22} - 2Q_{12} - 2Q_{66})s^2c^2 + Q_{66}(s^4 + c^4),\qquad \bar Q_{16} = (Q_{11} - Q_{12} - 2Q_{66})sc^3 + (Q_{12} - Q_{22} + 2Q_{66})s^3c,$$
and $\bar Q_{22}$, $\bar Q_{26}$ likewise. Off-axis, $\bar Q_{16}$ and $\bar Q_{26}$ couple stretching to shear. The modulus of a single ply at angle $\theta$ is
$$\frac{1}{E_x} = \frac{c^4}{E_1} + \Big(\frac{1}{G_{12}} - \frac{2\nu_{12}}{E_1}\Big)s^2c^2 + \frac{s^4}{E_2}.$$

**Classical lamination theory.** Plies are perfectly bonded and the laminate deforms like a thin plate: mid-plane strains $\varepsilon^0$ plus curvatures $\kappa$. The force and moment resultants are
$$\{N\} = [A]\{\varepsilon^0\} + [B]\{\kappa\},\qquad \{M\} = [B]\{\varepsilon^0\} + [D]\{\kappa\},$$
$$A_{ij} = \sum_k \bar Q_{ij}^{(k)}\,t_k,\qquad B_{ij} = \tfrac12\sum_k \bar Q_{ij}^{(k)}(z_k^2 - z_{k-1}^2),\qquad D_{ij} = \tfrac13\sum_k \bar Q_{ij}^{(k)}(z_k^3 - z_{k-1}^3).$$
A **symmetric** layup has $B = 0$: in-plane loads cause no bending. A **balanced** one (a $-\theta$ ply for every $+\theta$) has $A_{16} = A_{26} = 0$: tension causes no shear. Then, with $h$ the total thickness and $a = A^{-1}$ ([[matrices|matrix inverse]]),
$$E_x = \frac{1}{h\,a_{11}} = \frac{A_{11}A_{22} - A_{12}^2}{h\,A_{22}},\qquad E_y = \frac{1}{h\,a_{22}},\qquad G_{xy} = \frac{A_{66}}{h},\qquad \nu_{xy} = \frac{A_{12}}{A_{22}} .$$

**Quasi-isotropic layups.** Equal plies at $n \ge 3$ angles spaced $180°/n$ apart ($[0/\pm60]_s$, $[0/\pm45/90]_s$) give an isotropic $A$: $A_{11}/h = U_1$, $A_{12}/h = U_4$, with $U_1 = (3Q_{11} + 3Q_{22} + 2Q_{12} + 4Q_{66})/8$ and $U_4 = (Q_{11} + Q_{22} + 6Q_{12} - 4Q_{66})/8$, so $E = (U_1^2 - U_4^2)/U_1$. For T300/5208 that is 69.7 GPa, close to aluminium. Bending stiffness $D$ still depends on the stacking order.`,
    },
    {
      kind: "visualize",
      title: "Stacking plies",
      simId: "laminate-stiffness",
      params: { mat: 0, layup: 0, phi: 30 },
      intro: md`A stack of T300/5208 carbon/epoxy plies. The polar plot shows the laminate's Young's modulus in every in-plane direction; the readouts give the $A$ matrix per unit thickness and the effective moduli. Start with all plies at 0° and the load 30° off the fibres.`,
      prediction: {
        type: "choice",
        prompt: "With every ply at 0°, what is the laminate's modulus 30° off the fibre direction?",
        options: ["About 29 GPa, a sixth of E₁", "About 136 GPa (181 cos²30°)", "About 157 GPa (181 cos 30°)", "181 GPa"],
        explanation: "1/E = cos⁴30°/181 + (1/7.17 − 0.56/181)(0.1875) + sin⁴30°/10.3 = 0.0348 GPa⁻¹, so E = 28.8 GPa.",
      },
      explore: md`Turn the load angle and watch the stiffness collapse within a few degrees of the fibres. Switch to the cross-ply $[0/90]_s$: two stiff directions, soft at 45°. Try $[\pm45]_s$: soft along $x$ (25 GPa, yet stiffer than a single ply at 45°, because the plies restrain each other) but very stiff in shear. Then $[0/\pm45/90]_s$ and $[0/\pm60]_s$: a perfect circle at 69.7 GPa. Finally the unbalanced $[0/30]_s$: look at $A_{16}$, the coupling that makes it shear when pulled.`,
    },
    {
      kind: "worked",
      title: "Worked example: a quasi-isotropic carbon skin",
      problem: md`Find the in-plane moduli of a $[0/\pm45/90]_s$ laminate of T300/5208 ($E_1 = 181$, $E_2 = 10.3$, $G_{12} = 7.17$ GPa, $\nu_{12} = 0.28$), and compare with a cross-ply.`,
      steps: [
        { label: "Ply stiffness", body: md`$\nu_{21} = 0.28\times10.3/181 = 0.0159$; $1 - \nu_{12}\nu_{21} = 0.9955$. $Q_{11} = 181.8$, $Q_{22} = 10.35$, $Q_{12} = 2.90$, $Q_{66} = 7.17$ GPa.` },
        { label: "Transformed plies", body: md`At ±45°, $s^2c^2 = 1/4$: $\bar Q_{11} = (Q_{11} + 2Q_{12} + 4Q_{66} + Q_{22})/4 = 56.7$ GPa and $\bar Q_{12} = (Q_{11} + Q_{22} - 4Q_{66})/4 + Q_{12}/2 = 42.3$ GPa; at 90°, $\bar Q_{11} = Q_{22}$.` },
        { label: "A matrix", body: md`Averaging the four orientations equally: $A_{11}/h = (181.8 + 56.7 + 56.7 + 10.35)/4 = 76.4$ GPa $= U_1$; $A_{12}/h = (2.90 + 42.3 + 42.3 + 2.90)/4 = 22.6$ GPa $= U_4$; $A_{66}/h = 26.9$ GPa; $A_{16} = A_{26} = 0$.` },
        { label: "Moduli", body: md`$E = (76.4^2 - 22.6^2)/76.4 = 69.7$ GPa, $\nu = 22.6/76.4 = 0.30$, $G = (76.4 - 22.6)/2 = 26.9$ GPa $= E/[2(1 + \nu)]$, as an isotropic material must have.` },
        { label: "Comparison", body: md`A $[0/90]_s$ cross-ply has $E_x = E_y = 96.0$ GPa, but $G_{xy}$ only 7.17 GPa and 25 GPa or so at 45°: stiffer along two axes, far weaker in shear.` },
      ],
      takeaway: "Add the plies' transformed stiffness matrices, weighted by thickness, then invert: averaging moduli or rotating the fibres like vectors gives wrong answers.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cl-ply-constants" },
    { kind: "independent", title: "On your own", templateIds: ["cl-off-axis", "cl-cross-ply", "cl-quasi-iso", "cl-laminate-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how the stiffness of a unidirectional ply is described and transformed, how classical lamination theory builds a laminate's stiffness, and what symmetric, balanced and quasi-isotropic layups achieve.",
      keyIdeas: ["Orthotropic ply: E₁, E₂, G₁₂, ν₁₂; ν₂₁ = ν₁₂E₂/E₁; Q matrix", "Q̄(θ) by tensor transformation; off-axis modulus falls fast (shear term)", "A = ΣQ̄ₖtₖ, B, D; N = Aε⁰ + Bκ", "Symmetric: B = 0; balanced: A₁₆ = A₂₆ = 0", "E_x = 1/(h a₁₁) = (A₁₁A₂₂ − A₁₂²)/(hA₂₂)", "Quasi-isotropic: A isotropic, E = (U₁² − U₄²)/U₁ ≈ 70 GPa for carbon/epoxy"],
      modelAnswer: md`A unidirectional ply is orthotropic: in plane stress it needs four constants, $E_1$, $E_2$, $G_{12}$ and $\nu_{12}$ (with $\nu_{21} = \nu_{12}E_2/E_1$), giving a stiffness matrix $Q$ with $Q_{11} = E_1/(1 - \nu_{12}\nu_{21})$ and so on. Because stress and strain are tensors, rotating to an angle $\theta$ gives $\bar Q(\theta)$, with fourth powers of $\cos\theta$ and $\sin\theta$ and shear-coupling terms $\bar Q_{16}$, $\bar Q_{26}$; the off-axis modulus falls steeply because the resin's shear compliance $1/G_{12}$ takes over. Classical lamination theory treats the laminate as a thin plate whose strain is linear through the thickness, so the force resultants are $N = A\varepsilon^0 + B\kappa$ with $A = \sum \bar Q_k t_k$; the moduli come from inverting $A$, for instance $E_x = (A_{11}A_{22} - A_{12}^2)/(hA_{22})$ when $A_{16} = 0$. A symmetric layup makes $B = 0$, so in-plane loads do not bend it or warp it on cooling; a balanced one makes $A_{16} = A_{26} = 0$, so tension does not cause shear. Equal plies at three or more evenly spaced angles give an isotropic $A$, $E = (U_1^2 - U_4^2)/U_1$, about 70 GPa for carbon/epoxy.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Wing covers are tailored: mostly 0° plies along the span for bending, ±45° plies for torsion and shear, and some 90° plies against transverse loads and for damage tolerance.
- Laminated panels in compression buckle according to their $D$ matrix: the same [[plate-buckling|plate buckling]] analysis with orthotropic bending stiffnesses, where putting ±45° plies on the outside raises the buckling load.
- Failure is checked ply by ply: the laminate strains give each ply's strains, rotated to its own axes and compared with criteria such as maximum strain or Tsai–Wu.
- Aeroelastic tailoring uses the $A_{16}$ and $D_{16}$ couplings deliberately, so that bending twists a wing nose-down and relieves gust loads.
- Composites do not show the stable crack growth of metals: impact damage, delamination and environmental knock-downs replace [[fatigue-fracture|fatigue cracking]] as the main durability concerns.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cl-off-axis", "cl-quasi-iso", "cl-skin-transfer"], count: 3, pass: 2 / 3 },
  ],
};
