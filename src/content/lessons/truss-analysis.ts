import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

/** Bending moment of the equivalent simple beam at interior joint j of the six-panel truss (five joint loads P). */
const jointMoment = (P: number, a: number, j: number) => (P * a * j * (6 - j)) / 2;

export const templates: ProblemTemplate[] = [
  {
    id: "tr-determinacy",
    conceptId: "truss-analysis",
    kind: "standard",
    difficulty: 1,
    context: "counting members, joints and reactions",
    generate(rng) {
      const n = rng.pick([3, 4, 5, 6]);
      const v = rng.pick([
        { text: md`a Warren truss of ${n} triangular panels along its bottom chord (no verticals), on a pin at one end and a roller at the other`, m: 4 * n - 1, j: 2 * n + 1, r: 3, note: "determinate: it is built by adding one joint and two members to a triangle, over and over" },
        { text: md`a Warren truss of ${n} triangular panels along its bottom chord (no verticals), pinned at *both* ends`, m: 4 * n - 1, j: 2 * n + 1, r: 4, note: "one redundant: the second pin adds a horizontal reaction statics cannot find" },
        { text: md`a Pratt truss of ${2 * n} panels (bottom chord, top chord, inclined end posts, a vertical at every interior joint and one diagonal per interior panel) on a pin and a roller, with *both* diagonals fitted in the two middle panels`, m: 4 * (2 * n) - 3 + 2, j: 2 * (2 * n), r: 3, note: "two redundant members, one per cross-braced panel" },
        { text: md`a frame of ${n} rectangular panels (top chord, bottom chord and verticals, but no diagonals) on a pin and a roller`, m: 3 * n + 1, j: 2 * (n + 1), r: 3, note: "negative: a mechanism. Rectangles can shear into parallelograms; diagonals are what make a truss rigid" },
      ]);
      const ans = v.m + v.r - 2 * v.j;
      return {
        prompt: md`For ${v.text}, count the members $m$, joints $j$ and reaction components $r$, and compute the degree of static indeterminacy $m + r - 2j$ (zero means determinate; negative means a mechanism).`,
        answerLabel: "m + r − 2j =",
        answer: { type: "numeric", value: ans, absTol: 0 },
        hints: [md`Each joint gives two equations ($\sum F_x = 0$, $\sum F_y = 0$); each member force and each reaction component is one unknown.`, md`A pin provides 2 reaction components, a roller 1.`],
        solution: [md`$m = ${v.m}$, $j = ${v.j}$, $r = ${v.r}$, so $m + r - 2j = ${v.m} + ${v.r} - ${2 * v.j} = ${ans}$: ${v.note}.`, "The count is necessary but not sufficient: members must also be arranged so that no part can move, which is why the solver in the instrument also checks that its equations are not singular."],
        misconceptions: [
          { value: v.m - 2 * v.j, errorType: "conceptual" as const, message: "Include the support reactions: they are unknowns too." },
          { value: -ans, errorType: "sign" as const, message: "Unknowns minus equations: m + r − 2j." },
        ].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "tr-apex",
    conceptId: "truss-analysis",
    kind: "standard",
    difficulty: 2,
    context: "method of joints on a triangular truss",
    generate(rng) {
      const S = rng.pick([6, 8, 10, 12]);
      const H = rng.pick([2, 3, 4]);
      const P = rng.pick([10, 12, 20, 24, 30]);
      const rafter = rng.pick([true, false]);
      const half = S / 2;
      const len = Math.hypot(half, H);
      const sin = H / len;
      const cos = half / len;
      const Fr = P / (2 * sin);
      const Ft = Fr * cos;
      const ans = rafter ? Fr : Ft;
      return {
        prompt: md`A symmetric triangular truss has span ${S} m and rise ${H} m: two rafters meeting at the apex and a horizontal tie between the supports (pin and roller). A ${P} kN load acts at the apex. Find the magnitude of the force in ${rafter ? "each rafter" : "the tie"}, and decide whether it is tension or compression.`,
        answerLabel: rafter ? "|F_rafter| =" : "|F_tie| =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [
          md`Each rafter makes an angle $\theta$ with the horizontal, $\tan\theta = ${H}/${half}$, so $\sin\theta = ${fmt(sin, 4)}$.`,
          rafter ? md`At the apex, by symmetry the two rafter forces are equal: $2F\sin\theta = P$.` : md`Find the rafter force at the apex first, then go to a support joint: the tie balances the rafter's horizontal component.`,
        ],
        solution: [
          md`Apex joint: $2F_r\sin\theta = ${P}$, so $F_r = ${fmt(Fr, 4)}$ kN, compression (the rafters push up on the apex).`,
          md`Support joint: the rafter pushes outward with horizontal component $F_r\cos\theta = ${fmt(Ft, 4)}$ kN, so the tie pulls back with ${fmt(Ft, 4)} kN: tension. ${rafter ? "" : md`Equivalently $F_t = PS/(4H)$: a flatter roof means a much larger tie force.`}`,
        ],
        misconceptions: [
          { value: P / 2, errorType: "conceptual" as const, message: "Each rafter carries half the load *vertically*, but it is inclined, so its axial force is larger: divide by sinθ." },
          ...(rafter
            ? [{ value: P / (2 * cos), errorType: "conceptual" as const, message: "The rafters' vertical components hold up the load: use sinθ (θ from the horizontal), not cosθ." }]
            : [{ value: (P / 2) * (H / half), errorType: "algebraic" as const, message: "The tie force is (P/2)·cotθ = (P/2)·(half-span/rise): the flatter the roof, the larger it gets." }]),
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "tr-chord-section",
    conceptId: "truss-analysis",
    kind: "standard",
    difficulty: 3,
    context: "method of sections on a Pratt bridge truss",
    generate(rng) {
      const a = rng.pick([2, 3, 4]);
      const h = rng.pick([3, 4, 5]);
      const P = rng.pick([10, 20, 30, 40]);
      const k = rng.pick([2, 3]);
      const R = 2.5 * P;
      const M = jointMoment(P, a, k);
      const ans = M / h;
      return {
        prompt: md`A Pratt bridge truss has six panels, each ${a} m wide and ${h} m high, on a pin and a roller. Each of the five interior bottom joints carries ${P} kN. In panel $k$ (counting from the left support) the diagonal runs from the top joint at $x = (k-1)\cdot${a}$ m down to the bottom joint at $x = k\cdot${a}$ m. Use the method of sections to find the force in the top-chord member of panel ${k}, and say whether it is in tension or compression.`,
        answerLabel: "|F_top| =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [
          md`By symmetry each support reacts ${fmt(R, 4)} kN.`,
          md`Cut panel ${k}: the section crosses the top chord, the diagonal and the bottom chord. The diagonal and the bottom chord meet at the bottom joint at $x = ${k * a}$ m: take moments about that joint and only the top chord remains.`,
        ],
        solution: [
          md`Reactions: $R = 5\times${P}/2 = ${fmt(R, 4)}$ kN.`,
          md`Moments about the bottom joint at $x = ${k * a}$ m, for the part left of the cut: $${fmt(R, 4)}\times${k * a}${Array.from({ length: k - 1 }, (_, i) => md` - ${P}\times${(k - 1 - i) * a}`).join("")} = ${fmt(M, 4)}$ kN·m.`,
          md`The top chord's moment about that joint balances it: $F\cdot${h} = ${fmt(M, 4)}$, so $F = ${fmt(ans, 4)}$ kN, compression (it pushes on the cut part).`,
          "The top chord force is the bending moment divided by the depth: a truss is a deep beam whose chords carry the moment and whose web carries the shear.",
        ],
        misconceptions: [
          { value: (R * k * a) / h, errorType: "assumption" as const, message: "Include the moments of the joint loads to the left of the cut, not just the reaction's." },
          { value: jointMoment(P, a, k - 1) / h, errorType: "conceptual" as const, message: "That moment point (the top joint) gives the bottom-chord force. For the top chord, take moments where the diagonal meets the bottom chord." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "tr-diagonal",
    conceptId: "truss-analysis",
    kind: "standard",
    difficulty: 3,
    context: "web member force from the panel shear",
    generate(rng) {
      const a = rng.pick([2, 3, 4]);
      const h = rng.pick([3, 4]);
      const P = rng.pick([10, 20, 30, 40]);
      const k = rng.pick([1, 2, 3]);
      const R = 2.5 * P;
      const V = R - (k - 1) * P;
      const len = Math.hypot(a, h);
      const sin = h / len;
      const ans = V / sin;
      const what = k === 1 ? "the inclined end post (from the left support up to the first top joint)" : md`the diagonal in panel ${k}`;
      return {
        prompt: md`The same six-panel Pratt truss as before: panels ${a} m wide and ${h} m high, ${P} kN at each of the five interior bottom joints, and in panel $k$ the diagonal runs from the top joint at $x = (k-1)a$ down to the bottom joint at $x = ka$. Find the magnitude of the force in ${what}.`,
        answerLabel: "|F| =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [
          md`Cut through panel ${k}. The chords are horizontal, so only the inclined member can balance the vertical forces on the cut part.`,
          md`Shear in the panel: $V = R - (\text{loads to the left}) = ${fmt(R, 4)} - ${(k - 1) * P} = ${fmt(V, 4)}$ kN. The member's vertical component must equal it: $F\sin\theta = V$, with $\sin\theta = ${h}/\sqrt{${a}^2 + ${h}^2}$.`,
        ],
        solution: [
          md`$V = ${fmt(V, 4)}$ kN; $\sin\theta = ${h}/${fmt(len, 4)} = ${fmt(sin, 4)}$.`,
          md`$F = V/\sin\theta = ${fmt(ans, 4)}$ kN, ${k === 1 ? "compression: the end post props the truss up off the support" : "tension: in a Pratt truss the diagonals hang the loads from the top joints toward the supports"}.`,
        ],
        misconceptions: [
          { value: V, errorType: "conceptual" as const, message: "The member is inclined; only its vertical component balances the shear, so F = V/sinθ." },
          { value: V * sin, errorType: "algebraic" as const, message: "Divide the shear by sinθ: the vertical component is F·sinθ." },
          ...(k > 1 ? [{ value: R / sin, errorType: "assumption" as const, message: "Subtract the joint loads to the left of the cut from the reaction." }] : []),
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "tr-concept",
    conceptId: "truss-analysis",
    kind: "conceptual",
    difficulty: 2,
    context: "zero-force members, two-force members and truss types",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Three members meet at an unloaded joint; two of them are collinear. What can you say about the third member?",
          options: ["It carries no force", "It carries the same force as the collinear pair", "It is in compression", "Nothing without solving the whole truss"],
          fb: ["Right. Perpendicular to the collinear pair, nothing else can balance it, so it must be zero.", "Only the collinear pair share a line; the third has a component nothing else can cancel.", "If it carried any force, nothing at the joint could balance the component across the collinear line.", "Joint equilibrium alone settles it."],
        },
        {
          prompt: "Why do the members of an ideal truss carry only axial force?",
          options: ["They are pin-jointed and loaded only at their ends, so each is a two-force member", "Steel is strong in tension", "The joints are welded", "The loads are always vertical"],
          fb: ["Right. Two forces in equilibrium must be collinear, along the line joining the pins.", "Material has nothing to do with it; it is a consequence of equilibrium.", "Welded joints transmit moments; the pin-jointed ideal is an approximation that works because members are slender.", "Members are inclined at many angles whatever the load direction."],
        },
        {
          prompt: "Under downward loads, the diagonals of a Pratt truss are in tension and those of a Howe truss in compression. Why is the Pratt the common choice in steel?",
          options: ["The long diagonals carry tension, which cannot buckle; the short verticals take the compression", "Pratt trusses use fewer members", "Tension members are cheaper to paint", "Howe trusses cannot be built in steel"],
          fb: ["Right. Long compression members must be heavy to resist buckling; tension members can be slender. Timber Howe trusses reversed the logic because timber joints handled compression well.", "Both have the same members, mirrored.", "Painting has nothing to do with it.", "They can; it is a matter of efficiency."],
        },
        {
          prompt: "When using the method of sections, why should the cut generally cross no more than three members with unknown forces?",
          options: ["The cut-off part gives only three equilibrium equations", "Cutting more members weakens the truss", "Only three members can meet at a joint", "Because the truss has three supports"],
          fb: ["Right. Three equations, three unknowns. Choosing moment points where two unknown lines cross isolates each force in one equation.", "The cut is imaginary.", "Many members can meet at a joint.", "The number of supports is unrelated."],
        },
        {
          prompt: "Halving the depth of a bridge truss (same span and loads) does what to the chord forces near midspan?",
          options: ["Roughly doubles them", "Halves them", "Leaves them unchanged", "Makes them zero"],
          fb: ["Right. Chord force ≈ bending moment / depth, and the moment depends only on span and loads.", "Shallower means a shorter lever arm for the chord couple, so larger forces.", "The moment is the same, but it is resisted with a shorter arm.", "The chords must still carry the moment."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Every member is a two-force member; every joint, and every cut-off piece, is in equilibrium."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "tr-bracket-transfer",
    conceptId: "truss-analysis",
    kind: "transfer",
    difficulty: 3,
    context: "a cantilever truss projecting from a wall",
    alsoExercises: ["statics-equilibrium"],
    generate(rng) {
      const nP = rng.pick([3, 4, 5]);
      const a = rng.pick([1.5, 2]);
      const h = rng.pick([1, 1.2, 1.5, 2]);
      const W = rng.pick([5, 8, 10, 15]);
      const q = rng.pick([0.5, 1, 1.5]);
      const L = nP * a;
      const M = W * L + (q * L * L) / 2;
      const ans = M / h;
      return {
        prompt: md`A sign gantry arm is a planar cantilever truss projecting ${fmt(L, 3)} m from a wall: ${nP} panels, each ${a} m long and ${h} m deep, with its top and bottom chords pinned to the wall. In the panel next to the wall, the diagonal runs from the top wall joint down to the first bottom joint. The arm carries a ${W} kN sign at its tip and its own weight, ${q} kN/m along its length (treat it as distributed; in reality it reaches the arm through the joints). Find the force in the bottom-chord member next to the wall, and say whether it is tension or compression.`,
        answerLabel: "|F| =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [
          md`Cut through the first panel: the section crosses the top chord, the diagonal and the bottom chord. The top chord and the diagonal meet at the top wall joint.`,
          md`Take moments about the top wall joint for the part of the arm outside the cut: the loads' moment is $WL + qL^2/2$.`,
        ],
        solution: [
          md`Moment of the loads about the wall: $${W}\times${fmt(L, 3)} + ${q}\times${fmt(L, 3)}^2/2 = ${fmt(M, 4)}$ kN·m.`,
          md`Only the bottom chord has a moment arm (the depth, ${h} m) about the top wall joint: $F = ${fmt(M, 4)}/${h} = ${fmt(ans, 4)}$ kN, compression. The top chord near the wall is in tension: the arm hogs, like a cantilever beam.`,
        ],
        misconceptions: [
          { value: (W * L) / h, errorType: "assumption" as const, message: "The arm's own weight also has a moment about the wall: q·L²/2." },
          { value: (W * L + q * L * L) / h, errorType: "conceptual" as const, message: "The resultant of the distributed weight acts at L/2, so its moment is q·L²/2." },
          { value: W + q * L, errorType: "conceptual" as const, message: "That is the shear at the wall. The chord forces carry the moment, divided by the depth." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "truss-analysis",
  minutes: 50,
  objective: "Find the force in any member of a statically determinate truss by the method of joints or the method of sections, spot zero-force members, and say which members are in tension and which in compression.",
  stages: [
    {
      kind: "motivation",
      title: "Triangles carry bridges",
      body: md`Railway bridges, roof trusses, crane jibs, electricity pylons and the frames of early aircraft are all assemblies of straight bars joined at their ends. Arranged in triangles, slender bars make structures that are light, stiff and easy to analyse: every member is either pulled (tension) or pushed (compression), and [[statics-equilibrium|equilibrium]] alone tells you by how much. Knowing those forces is how an engineer sizes each member, and how they decide which members must be stocky enough not to buckle.`,
    },
    {
      kind: "intuition",
      title: "Each bar pushes or pulls along its length",
      body: md`Picture a bar with a frictionless pin at each end, loaded only through the pins. The two end forces must be equal, opposite and along the bar, or the bar would spin: it is a **two-force member**. So each member's whole story is one number, positive for tension and negative for compression.

A joint is a small particle held still by the members meeting there, plus any external load or reaction. With all the forces through one point, moments are automatic: each joint gives just two equations, $\sum F_x = 0$ and $\sum F_y = 0$. A triangle is the simplest shape that cannot deform without changing a bar's length, which is why trusses are made of them; a square panel without a diagonal folds flat.`,
      question: {
        type: "choice",
        prompt: "A 24 kN load hangs from the apex of a triangular roof truss whose rafters slope at 37° (sin 37° ≈ 0.6). The force in each rafter is about:",
        options: ["20 kN compression", "12 kN compression", "20 kN tension", "15 kN compression"],
        explanation: "At the apex 2F sinθ = 24, so F = 12/0.6 = 20 kN, and the rafters push up on the apex: compression.",
      },
    },
    {
      kind: "formal",
      title: "Joints, sections and determinacy",
      body: md`**Assumptions of an ideal truss.** Members are straight and joined by frictionless pins; loads and reactions act only at joints; self-weight is neglected or lumped at joints. Then each member is a two-force member, with force $F$ (tension positive) along its unit vector.

**Method of joints.** For each joint, $\sum F_x = 0$ and $\sum F_y = 0$. Start at a joint with at most two unknowns, usually after finding the support reactions from the whole truss, and move from joint to joint. Assume every unknown member force is tension (pulling away from the joint); a negative answer means compression.

**Method of sections.** To find one member force deep inside a truss, cut through it and at most two other members, and apply all *three* equilibrium equations to one piece. Take moments about the point where the other two cut members' lines meet, and only the wanted force remains. In a parallel-chord truss this gives
$$F_\text{chord} = \frac{M}{h}, \qquad F_\text{web}\sin\theta = V,$$
where $M$ and $V$ are the bending moment and shear the loads would produce in a simple beam at that section, and $h$ is the depth. The chords carry the bending, the web members the shear.

**Zero-force members.** At an unloaded joint where (i) only two non-collinear members meet, both are zero; (ii) three members meet and two are collinear, the third is zero. Zero-force members are not useless: they brace other members against buckling and carry load when the loading changes.

**Determinacy.** With $j$ joints, $m$ members and $r$ reaction components there are $2j$ equations and $m + r$ unknowns:
$$m + r = 2j \;\text{(determinate, if also stable)},\quad m + r > 2j \;\text{(indeterminate)},\quad m + r < 2j \;\text{(mechanism)}.$$
The equations together form one [[linear-systems|linear system]] $A\mathbf F = \mathbf b$; the truss is stable exactly when $A$ is nonsingular. Large trusses are solved this way by computer.`,
    },
    {
      kind: "visualize",
      title: "Tension and compression in a bridge truss",
      simId: "truss-solver",
      params: { kind: 0, height: 3, P: 20, all: 1, pos: 0.5 },
      intro: md`A six-panel Pratt bridge truss with 20 kN at each interior bottom joint. The instrument writes two equilibrium equations per joint and solves all of them at once. Blue members are in tension, red in compression, and line width shows the size of the force.`,
      prediction: {
        type: "choice",
        prompt: "Under these downward loads, what are the diagonals of the Pratt truss doing?",
        options: ["Carrying tension", "Carrying compression", "Carrying nothing", "Half in tension, half in compression"],
        explanation: "The Pratt diagonals slope down toward midspan, so they hang the deck loads from the top joints and pass them toward the supports: tension. The verticals and the top chord are in compression.",
      },
      explore: md`Switch to the Howe truss (the same truss with the diagonals mirrored): now the diagonals are in compression and the verticals in tension. Halve the height and watch the chord forces double while the diagonals barely change. Change to a single load and slide it along: find the vertical that carries nothing when the load is at midspan, and explain why from its joint. On the Pratt roof, notice the two short verticals that are always zero under top-chord loads, and on the wall bracket, which chord hogs into tension.`,
    },
    {
      kind: "worked",
      title: "Worked example: method of sections",
      problem: md`A six-panel Pratt bridge truss has panels 3 m wide and 4 m high and carries 30 kN at each of its five interior bottom joints. In the left half the diagonals run from each top joint down to the next bottom joint toward midspan. Find the forces in the three members of the third panel (from $x = 6$ m to $x = 9$ m).`,
      steps: [
        { label: "Reactions", body: md`Symmetric: each support carries $5\times30/2 = 75$ kN.` },
        { label: "Cut and choose moment points", body: md`The cut through panel 3 crosses the top chord, the diagonal from the top joint at $x = 6$ m to the bottom joint at $x = 9$ m, and the bottom chord. Work with the left piece.` },
        { label: "Top chord", body: md`Moments about the bottom joint at $x = 9$ m (where the diagonal and bottom chord meet): $75\times9 - 30\times6 - 30\times3 = 405$ kN·m. So $F_\text{top}\times4 = 405$, $F_\text{top} = 101.25$ kN, compression.` },
        { label: "Bottom chord", body: md`Moments about the top joint at $x = 6$ m (where the diagonal and top chord meet): $75\times6 - 30\times3 = 360$ kN·m, so $F_\text{bottom} = 360/4 = 90$ kN, tension.` },
        { label: "Diagonal", body: md`Vertical forces: shear $V = 75 - 30 - 30 = 15$ kN must be carried by the diagonal, length 5 m, $\sin\theta = 4/5$: $F_d = 15/0.8 = 18.75$ kN, tension. Check horizontally: $-101.25 + 90 + 18.75\times0.6 = 0$. ✓` },
      ],
      takeaway: "One cut, three equations, three answers: choose moment points where two of the unknown lines intersect.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "tr-apex" },
    { kind: "independent", title: "On your own", templateIds: ["tr-determinacy", "tr-chord-section", "tr-diagonal", "tr-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why truss members carry only axial force, describe the method of joints and the method of sections, and state how to recognise zero-force members and check determinacy.",
      keyIdeas: ["Pin-jointed, loaded at joints → two-force members", "Joints: two equations each, start where ≤ 2 unknowns", "Assume tension; negative means compression", "Sections: cut ≤ 3 members, moments about intersections", "Chord force = M/h, web carries the shear", "Zero-force rules at unloaded joints", "m + r = 2j and a nonsingular system"],
      modelAnswer: md`In an ideal truss the members are pinned at their ends and loads act only at the joints, so each member is a two-force member: the two end forces must be collinear, along the member, giving pure tension or compression. In the method of joints, each joint is a particle in equilibrium with two equations; starting from a joint with no more than two unknowns (after finding the reactions), you work through the truss, assuming tension and reading a negative answer as compression. In the method of sections you cut through at most three members and apply three equilibrium equations to one piece, taking moments about the point where two of the unknown forces' lines meet. In a parallel-chord truss the chord forces are the bending moment divided by the depth and the diagonals carry the shear. At an unloaded joint with two non-collinear members both are zero, and with three members of which two are collinear the third is zero. A plane truss is determinate when $m + r = 2j$ and its equations are nonsingular; more unknowns make it indeterminate, fewer a mechanism.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Every member force feeds a strength check: tension members by [[stress-strain|stress against yield]], compression members also against [[column-buckling|buckling]], which usually governs long ones.
- A truss is a beam with its material concentrated in the chords: the chord force $M/h$ is the truss version of the [[beam-bending|flexure formula]].
- Large trusses and frames are solved as one [[linear-systems|linear system]], and indeterminate ones by adding compatibility of deformations: the starting point of the stiffness method used in structural software.
- Aircraft ribs, early fuselages and spacecraft structures are trusses; the [[lift-drag-coefficients|aerodynamic loads]] on them arrive at the joints.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["tr-chord-section", "tr-diagonal", "tr-bracket-transfer"], count: 3, pass: 2 / 3 },
  ],
};
