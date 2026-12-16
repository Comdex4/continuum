import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Keep misconceptions that differ from the answer by more than the tolerance. */
const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

export const templates: ProblemTemplate[] = [
  {
    id: "se-beam-reactions",
    conceptId: "statics-equilibrium",
    kind: "standard",
    difficulty: 1,
    context: "reactions of a simply supported beam under a point load",
    generate(rng) {
      const L = rng.pick([4, 5, 6, 8, 10]);
      const choices = Array.from({ length: L - 1 }, (_, i) => i + 1).filter((a) => 2 * a !== L);
      const a = rng.pick(choices);
      const P = rng.pick([6, 9, 12, 15, 18, 20, 24, 30]);
      const atA = rng.pick([true, false]);
      const RA = (P * (L - a)) / L;
      const RB = (P * a) / L;
      const ans = atA ? RA : RB;
      const other = atA ? RB : RA;
      return {
        prompt: md`A beam of span ${L} m rests on a pin at A and a roller at B. A ${P} kN load acts ${a} m from A. Ignoring the beam's weight, find the vertical reaction at ${atA ? "A" : "B"}.`,
        answerLabel: `R_${atA ? "A" : "B"} =`,
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [
          md`Take moments about the *other* support, so that its unknown reaction drops out.`,
          atA ? md`About B: $R_A\cdot${L} - ${P}\cdot${L - a} = 0$.` : md`About A: $R_B\cdot${L} - ${P}\cdot${a} = 0$.`,
        ],
        solution: [
          atA
            ? md`Moments about B (counterclockwise positive): $-R_A(${L}) + ${P}(${L - a}) = 0$, so $R_A = ${P}\times${L - a}/${L} = ${fmt(RA, 4)}$ kN.`
            : md`Moments about A: $R_B(${L}) - ${P}(${a}) = 0$, so $R_B = ${P}\times${a}/${L} = ${fmt(RB, 4)}$ kN.`,
          md`Check with vertical forces: $R_A + R_B = ${fmt(RA, 4)} + ${fmt(RB, 4)} = ${P}$ kN. The support nearer the load carries more of it.`,
        ],
        misconceptions: [
          { value: other, errorType: "conceptual" as const, message: "That is the other support's reaction. The support nearer the load carries the larger share: take moments about the far support." },
          { value: P / 2, errorType: "assumption" as const, message: "The supports share the load equally only when it sits at midspan." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "se-udl-reactions",
    conceptId: "statics-equilibrium",
    kind: "standard",
    difficulty: 2,
    context: "reactions under a partial distributed load",
    generate(rng) {
      const L = rng.pick([6, 8, 10]);
      const c = rng.pick([2, 3, 4]);
      const w = rng.pick([4, 5, 6, 8, 10]);
      const atA = rng.pick([true, false]);
      const W = w * c;
      const RB = (W * (c / 2)) / L;
      const RA = W - RB;
      const ans = atA ? RA : RB;
      const atMid = W / 2;
      const atEnd = atA ? W - (W * c) / L : (W * c) / L;
      return {
        prompt: md`A simply supported beam AB spans ${L} m. A uniformly distributed load of ${w} kN/m covers the ${c} m nearest A; the rest of the span is unloaded. Find the reaction at ${atA ? "A" : "B"}.`,
        answerLabel: `R_${atA ? "A" : "B"} =`,
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [
          md`Replace the distributed load by its resultant: total ${w} × ${c} = ${W} kN, acting at the centroid of the loaded length.`,
          md`The resultant acts ${fmt(c / 2, 3)} m from A. Now take moments about a support.`,
        ],
        solution: [
          md`Resultant $W = w c = ${w}\times${c} = ${W}$ kN at $x = ${fmt(c / 2, 3)}$ m from A.`,
          md`Moments about A: $R_B = W\,(c/2)/L = ${W}\times${fmt(c / 2, 3)}/${L} = ${fmt(RB, 4)}$ kN.`,
          md`Vertical forces: $R_A = W - R_B = ${fmt(RA, 4)}$ kN.`,
        ],
        misconceptions: [
          { value: atMid, errorType: "conceptual" as const, message: "The resultant of a distributed load acts at the centroid of the loaded length, not at midspan." },
          { value: atEnd, errorType: "conceptual" as const, message: "Place the resultant at the middle of the loaded length (c/2), not at its end." },
          { value: atA ? w - (w * c) / 2 / L : (w * c) / 2 / L, errorType: "conceptual" as const, message: "Use the total load w·c, not the intensity w, in the moment equation." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "se-cantilever-wall",
    conceptId: "statics-equilibrium",
    kind: "standard",
    difficulty: 2,
    context: "reactions at a built-in support",
    generate(rng) {
      const L = rng.pick([2, 2.5, 3, 4]);
      const P = rng.pick([2, 4, 5, 8, 10]);
      const w = rng.pick([1, 2, 3, 4]);
      const askM = rng.pick([true, false]);
      const V = P + w * L;
      const M = P * L + (w * L * L) / 2;
      const ans = askM ? M : V;
      return {
        prompt: md`A horizontal cantilever of length ${L} m is built into a wall. It carries its own weight as a uniform ${w} kN/m and a ${P} kN load at its free end. Find the ${askM ? "magnitude of the moment the wall exerts on the beam" : "vertical force the wall exerts on the beam"}.`,
        answerLabel: askM ? "M_wall =" : "V_wall =",
        answer: askM ? { type: "numeric", value: M, unit: "kN*m", relTol: 0.01 } : { type: "numeric", value: V, unit: "kN", relTol: 0.01 },
        hints: [
          md`A fixed support provides two force components and a moment: three unknowns, three equations.`,
          askM ? md`Take moments about the wall. The distributed load's resultant ${fmt(w * L, 3)} kN acts at $L/2$.` : md`Sum vertical forces: the distributed load contributes its total, $wL$.`,
        ],
        solution: askM
          ? [md`Moments about the wall: $M = P L + (wL)(L/2) = ${P}\times${L} + ${fmt(w * L, 3)}\times${fmt(L / 2, 3)} = ${fmt(M, 4)}$ kN·m, counterclockwise on the beam if it projects to the right.`]
          : [md`$V = P + wL = ${P} + ${w}\times${L} = ${fmt(V, 4)}$ kN upward. There is no horizontal reaction, since no load has a horizontal component.`],
        misconceptions: askM
          ? [
              { value: P * L + w * L * L, errorType: "conceptual" as const, message: "The distributed load's resultant acts at its centroid, L/2 from the wall, not at the tip." },
              { value: P * L, errorType: "assumption" as const, message: "The beam's own weight also has a moment about the wall." },
            ].filter(distinct(ans))
          : [{ value: P, errorType: "assumption" as const, message: "Add the beam's weight, w·L, to the tip load." }].filter(distinct(ans)),
      };
    },
  },
  {
    id: "se-cable-boom",
    conceptId: "statics-equilibrium",
    kind: "standard",
    difficulty: 3,
    context: "a pinned boom held by a cable",
    generate(rng) {
      const L = rng.pick([3, 4, 5, 6]);
      const h = rng.pick([2, 3, 4]);
      const W = rng.pick([5, 8, 10, 12]);
      const G = rng.pick([0, 1, 2]);
      const askT = rng.pick([true, true, false]);
      const len = Math.hypot(L, h);
      const s = h / len;
      const c = L / len;
      const T = (W + G / 2) / s;
      const Ax = T * c;
      const ans = askT ? T : Ax;
      return {
        prompt: md`A horizontal boom AB of length ${L} m is pinned to a wall at A. A cable runs from the end B to a point on the wall ${h} m directly above A. A ${W} kN load hangs from B${G ? md`, and the boom weighs ${G} kN (acting at its midpoint)` : ", and the boom's weight is negligible"}. Find ${askT ? "the cable tension" : "the horizontal component of the pin reaction at A"}.`,
        answerLabel: askT ? "T =" : "|A_x| =",
        answer: { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [
          md`Draw the boom's free-body diagram: pin reactions $A_x, A_y$, the cable tension along the cable, and the loads.`,
          md`Moments about A eliminate both pin components. Only the cable's vertical component $T\sin\theta$ has a moment arm, with $\sin\theta = ${h}/\sqrt{${L}^2 + ${h}^2}$.`,
          ...(askT ? [] : [md`Then horizontal equilibrium: $A_x = T\cos\theta$.`]),
        ],
        solution: [
          md`Cable length $\sqrt{${L}^2 + ${h}^2} = ${fmt(len, 4)}$ m, so $\sin\theta = ${fmt(s, 4)}$, $\cos\theta = ${fmt(c, 4)}$.`,
          md`Moments about A: $T\sin\theta\cdot${L} = ${W}\cdot${L}${G ? md` + ${G}\cdot${fmt(L / 2, 3)}` : ""}$, so $T = ${fmt(T, 4)}$ kN.`,
          ...(askT ? [] : [md`Horizontal forces: $A_x = T\cos\theta = ${fmt(Ax, 4)}$ kN, pushing the boom away from the wall (the boom is in compression).`]),
        ],
        misconceptions: (askT
          ? [
              { value: W + G, errorType: "conceptual" as const, message: "The cable is inclined: only its vertical component supports the load, so T is larger than the load." },
              { value: (W + G / 2) / c, errorType: "conceptual" as const, message: "Use the cable's vertical component, T·sinθ with sinθ = h/(cable length), in the moment equation." },
              { value: (W + G) / s, errorType: "assumption" as const, message: "The boom's weight acts at its midpoint, so its moment arm is L/2, not L." },
            ]
          : [
              { value: T, errorType: "conceptual" as const, message: "That is the full tension; the pin's horizontal reaction balances only its horizontal component T·cosθ." },
              { value: T * s, errorType: "conceptual" as const, message: "Horizontal balance uses the cable's horizontal component, T·cosθ." },
            ]
        ).filter(distinct(ans)),
      };
    },
  },
  {
    id: "se-moment-cross",
    conceptId: "statics-equilibrium",
    kind: "standard",
    difficulty: 2,
    context: "the moment of a force as r × F",
    generate(rng) {
      let x = 0, y = 0, Fx = 0, Fy = 0, M = 0;
      for (let i = 0; i < 50 && (M === 0 || (x === 0 && y === 0)); i++) {
        x = rng.int(-4, 4);
        y = rng.int(-3, 3);
        Fx = rng.int(-8, 8) * 5;
        Fy = rng.int(-8, 8) * 5;
        M = x * Fy - y * Fx;
      }
      if (M === 0) [x, y, Fx, Fy, M] = [2, 1, 10, 30, 50];
      const dot = x * Fx + y * Fy;
      return {
        prompt: md`A force $\mathbf F = (${Fx},\ ${Fy})$ N acts at the point $\mathbf r = (${x},\ ${y})$ m in the $xy$-plane. Find its moment about the origin, $M_z$, with counterclockwise positive.`,
        answerLabel: "M_z =",
        answer: { type: "numeric", value: M, unit: "N*m", relTol: 0.005 },
        hints: [md`$\mathbf M = \mathbf r\times\mathbf F$; in the plane only its $z$-component survives.`, md`$M_z = x F_y - y F_x$.`],
        solution: [md`$M_z = (${x})(${Fy}) - (${y})(${Fx}) = ${M}$ N·m, ${M > 0 ? "counterclockwise" : "clockwise"}.`, "Each force component times its perpendicular distance from the origin, with a sign for the sense of turning: the same thing as the cross product."],
        misconceptions: [
          { value: -M, errorType: "sign" as const, message: "Order matters in r × F: M_z = x·F_y − y·F_x, positive counterclockwise." },
          { value: dot, errorType: "conceptual" as const, message: "That is the dot product r · F (the work-like product). A moment needs the cross product." },
        ].filter(distinct(M)),
      };
    },
  },
  {
    id: "se-concept",
    conceptId: "statics-equilibrium",
    kind: "conceptual",
    difficulty: 2,
    context: "supports, free-body diagrams and determinacy",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "How many unknown reaction components does each support provide in a planar problem: pin, roller, fixed (built-in)?",
          options: ["2, 1, 3", "1, 1, 1", "2, 2, 3", "3, 1, 2"],
          fb: ["Right. A pin stops translation both ways; a roller only one way; a fixed support also stops rotation.", "A pin resists sideways and vertical motion, so it gives two components.", "A roller can move along its surface, so it gives only the normal component.", "A pin allows rotation, so it provides no moment."],
        },
        {
          prompt: "A body is acted on by exactly two forces and is in equilibrium. What must be true of them?",
          options: ["Equal, opposite and along the same line", "Equal and opposite, on any lines", "Perpendicular to each other", "Nothing in particular"],
          fb: ["Right: otherwise they would form a couple and turn the body. This is why a pin-ended bar loaded only at its ends carries force along its axis.", "Equal and opposite forces on parallel but separate lines form a couple, which has a net moment.", "Two perpendicular forces can never sum to zero.", "Both force and moment balance constrain them completely."],
        },
        {
          prompt: "A beam sits on a pin and two rollers, with only vertical loads. What can statics alone tell you?",
          options: ["Not all three vertical reactions: the beam is statically indeterminate", "All three reactions, from three equations", "Only that the reactions add to the load", "Nothing, because a beam cannot have three supports"],
          fb: ["Right. For vertical loads there are two useful equations (forces and moments) and three unknown vertical reactions; the beam's stiffness is needed to share the load.", "With only vertical loads, horizontal force balance is trivially satisfied, leaving two equations for three vertical unknowns.", "That is true but you can say more: the problem is indeterminate.", "Continuous beams over several supports are common; they just need deformation to solve."],
        },
        {
          prompt: "A couple (two equal, opposite, parallel forces) acts on a body. Its moment about different points is:",
          options: ["The same about every point", "Largest about the midpoint between the forces", "Zero about a point on either force", "Zero, since the forces cancel"],
          fb: ["Right. A couple is a pure moment, F × separation, wherever you take moments.", "Moving the moment point changes each force's arm, but the changes cancel.", "About a point on one force, the other still has arm d: the moment is F·d.", "The forces cancel, but their moments do not."],
        },
        {
          prompt: "When drawing a free-body diagram of a beam, which forces belong on it?",
          options: ["Every external force on the beam, including support reactions and its own weight", "Only the applied loads", "The forces the beam exerts on its supports", "Only forces that do work"],
          fb: ["Right. Isolate the body, then draw every force other bodies exert on it.", "Without the support reactions nothing balances the loads.", "Those act on the supports, not on the beam: they belong on the supports' diagrams.", "Reactions do no work on a body at rest but are essential to equilibrium."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Equilibrium of a rigid body in the plane: ΣFx = 0, ΣFy = 0 and ΣM = 0 about any point."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "se-crane-tipping",
    conceptId: "statics-equilibrium",
    kind: "transfer",
    difficulty: 3,
    context: "tipping load of a mobile crane",
    alsoExercises: ["newtons-laws", "cross-product"],
    generate(rng) {
      const mc = rng.pick([24, 30, 36, 40]);
      const d = rng.pick([1.5, 2, 2.5]);
      const mw = rng.pick([6, 8, 10, 12]);
      const e = rng.pick([3, 3.5, 4]);
      const s = rng.pick([8, 10, 12, 15]);
      const ans = (mc * d + mw * e) / s;
      return {
        prompt: md`A mobile crane stands on outriggers. Its body (mass ${mc} t) has its centre of gravity ${d} m behind the front outrigger, and a ${mw} t counterweight sits ${e} m behind it. The hook hangs ${s} m in front of the front outrigger; ignore the boom's own weight. What load mass would just make the crane start to tip?`,
        answerLabel: "m_tip =",
        answer: { type: "numeric", value: ans, unit: "tonne", relTol: 0.01 },
        hints: [
          md`At the point of tipping the rear outrigger lifts off: its reaction is zero, and the crane pivots on the front outrigger.`,
          md`Take moments about the front outrigger: the load's moment equals the body's plus the counterweight's (g cancels).`,
        ],
        solution: [
          md`With the rear reaction zero, moments about the front outrigger: $m\,g\,${s} = (${mc}\times${d} + ${mw}\times${e})\,g$.`,
          md`$m = (${fmt(mc * d, 4)} + ${fmt(mw * e, 4)})/${s} = ${fmt(ans, 4)}$ t.`,
          md`Rated loads are well below this: cranes are typically rated at no more than about 75–85% of the tipping load, and the boom's own weight (ignored here) eats into the margin as it extends.`,
        ],
        misconceptions: [
          { value: (mc * d) / s, errorType: "assumption" as const, message: "Include the counterweight's moment: that is what it is for." },
          { value: (mc * s) / d, errorType: "algebraic" as const, message: "Moment arms are inverted: each mass multiplies its own distance from the pivot." },
          { value: (mc * d + mw * e) / (s + d), errorType: "conceptual" as const, message: "Measure every arm from the pivot (the front outrigger), not from the body's centre of gravity." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "statics-equilibrium",
  minutes: 45,
  objective: "Draw a correct free-body diagram for a rigid body, choose moment points that eliminate unknowns, and find the support reactions of beams, booms and frames.",
  stages: [
    {
      kind: "motivation",
      title: "Everything that stays put is solving equations",
      body: md`A bridge, a bookshelf, a crane lifting a beam, the bones of your forearm holding a cup: each is in equilibrium, and the forces in it are fixed by that fact alone. Before anyone can ask whether a part is strong enough (the rest of this course), they must know the forces acting on it. Statics finds them. It is [[newtons-laws|Newton's second law]] with zero acceleration, plus its rotational partner with zero angular acceleration, and almost all of the skill is in drawing the right diagram.`,
    },
    {
      kind: "intuition",
      title: "Forces that balance, turning effects that balance",
      body: md`Hold a broom horizontally by one end: your hand must push up *and* twist, because the broom's weight acts away from your grip. Hold it at its balance point and the twist disappears. A rigid body at rest needs both: the forces must cancel, and their turning effects (moments) about any point must cancel too.

A moment is force times perpendicular distance, the lever arm. That is why the support nearer a load carries more of it: about the far support the load has a long arm, so the near support's reaction must be large to cancel it. Taking moments about a point where unknown forces act removes them from the equation, which is the main trick in statics.`,
      question: {
        type: "choice",
        prompt: "Two people carry a 3 m plank with a 60 kg box on it, 1 m from the front person. Who carries more of the box's weight?",
        options: ["The front person: two thirds of it", "The back person, who is further away", "Both carry half", "It depends on how hard each pushes"],
        explanation: "Moments about the back person: F_front × 3 = W × 2, so the front person carries 2W/3. The nearer support always carries more.",
      },
    },
    {
      kind: "formal",
      title: "Equations of equilibrium",
      body: md`**Moment of a force.** A force $\mathbf F$ applied at position $\mathbf r$ (from point O) has moment $\mathbf M_O = \mathbf r\times\mathbf F$, the [[cross-product|cross product]]. In the plane only the $z$-component survives:
$$M_O = x F_y - y F_x = F\,d,$$
with $d$ the perpendicular distance from O to the force's line of action; counterclockwise is positive. A **couple**, two equal and opposite forces a distance $d$ apart, has the same moment $Fd$ about every point.

**Equilibrium.** A rigid body is in static equilibrium when
$$\sum\mathbf F = \mathbf 0, \qquad \sum\mathbf M_O = \mathbf 0 .$$
In the plane that is three scalar equations, $\sum F_x = 0$, $\sum F_y = 0$, $\sum M_O = 0$, and the moment equation may be taken about *any* point: choose one through which unknown forces pass. (Two moment equations about different points plus one force equation also work, as long as the force direction is not perpendicular to the line joining the points.)

**Free-body diagram.** Isolate the body, replace every support by the forces it can exert, and draw every external force, including the body's weight at its centre of gravity. A distributed load $w(x)$ is replaced by its resultant $\int w\,dx$ acting at its centroid; for a uniform load over length $c$, that is $wc$ at $c/2$.

| Support | Prevents | Unknowns |
|---|---|---|
| Roller or smooth surface | motion normal to the surface | 1 force |
| Pin (hinge) | translation in any direction | 2 forces |
| Fixed (built-in) | translation and rotation | 2 forces + 1 moment |
| Cable | stretching | 1 tension, along the cable |

**Two-force members.** A body loaded only at two points, with no moments, is in equilibrium only if the two forces are equal, opposite and collinear: such a member carries pure tension or compression along the line joining the points. This is the basis of [[truss-analysis|truss analysis]].

**Determinacy.** With three equations, a planar body with exactly three independent reaction components (not all parallel, not all concurrent) is *statically determinate*. More reactions make it *indeterminate*: the extra forces depend on how the structure deforms. Fewer, or badly arranged ones, make it a mechanism.`,
    },
    {
      kind: "visualize",
      title: "Reactions on a loaded beam",
      simId: "beam-loader",
      params: { support: 0, L: 6, P: 12, a: 2, w: 0, b: 100, h: 200, E: 200 },
      intro: md`A beam on a pin at the left and a roller at the right. The top panel is the free-body diagram: the applied loads and the support reactions, drawn to scale. Below are the internal shear force and bending moment, which you will meet in [[beam-bending]]; for now, watch the reactions.`,
      prediction: {
        type: "choice",
        prompt: "The 12 kN load sits 2 m from the left support of the 6 m beam. What are the reactions?",
        options: ["8 kN at the left, 4 kN at the right", "4 kN at the left, 8 kN at the right", "6 kN each", "12 kN at the left, 0 at the right"],
        explanation: "Moments about the right support: R_A × 6 = 12 × 4, so R_A = 8 kN; vertical balance leaves R_B = 4 kN.",
      },
      explore: md`Slide the load from one support to the other and watch the reactions trade places linearly: each is the load times the distance to the *other* support, over the span. Add a uniform load and check that each reaction rises by $wL/2$. Then switch to a cantilever: the single fixed support must now supply a force *and* a moment, and the moment grows with the load's distance from the wall.`,
    },
    {
      kind: "worked",
      title: "Worked example: a boom held by a cable",
      problem: md`A 4 m horizontal boom AB is pinned to a wall at A and held by a cable from B to a point C on the wall 3 m above A. The boom weighs 2 kN (at its midpoint) and carries a 10 kN load at B. Find the cable tension and the pin reaction at A.`,
      steps: [
        { label: "Free-body diagram", body: md`On the boom: pin components $A_x$, $A_y$ at A; tension $T$ along BC; 2 kN at 2 m; 10 kN at 4 m. Three unknowns, three equations: determinate. The cable is 5 m long, so $\sin\theta = 3/5$ and $\cos\theta = 4/5$, with $\theta$ the angle between the cable and the boom.` },
        { label: "Moments about A", body: md`Both pin components pass through A, so they drop out. Only $T$'s vertical part has an arm: $T\sin\theta\cdot 4 = 10\cdot 4 + 2\cdot 2 = 44$ kN·m, so $T = 44/(0.6\times4) = 18.3$ kN.` },
        { label: "Force balance", body: md`Horizontal: $A_x = T\cos\theta = 14.7$ kN, pushing the boom out from the wall (the boom is in compression). Vertical: $A_y = 12 - T\sin\theta = 12 - 11 = 1$ kN, upward.` },
        { label: "Check", body: md`Moments about B (where $T$, $A_x$ and the 10 kN load all pass): $A_y\cdot 4 = 2\cdot 2$, and $1\times4 = 4$. ✓ A second moment point is the cheapest check in statics.` },
      ],
      takeaway: "Choose the moment point to kill as many unknowns as possible, then mop up with force balance, then check with a different moment point.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "se-beam-reactions" },
    { kind: "independent", title: "On your own", templateIds: ["se-udl-reactions", "se-cantilever-wall", "se-cable-boom", "se-moment-cross", "se-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the conditions for a rigid body to be in static equilibrium, describe how to draw a free-body diagram, and explain how you would find the reactions of a simply supported beam.",
      keyIdeas: ["ΣF = 0 and ΣM = 0 (three equations in the plane)", "Moment = r × F = force × perpendicular distance", "Isolate the body; replace supports by the reactions they can provide", "Roller 1, pin 2, fixed 3 unknowns", "Distributed load → resultant at its centroid", "Take moments about a point that eliminates unknowns; check with another"],
      modelAnswer: md`A rigid body at rest has zero net force and zero net moment about every point; in the plane that gives $\sum F_x = 0$, $\sum F_y = 0$, $\sum M = 0$. The moment of a force is $\mathbf r\times\mathbf F$, or the force times its perpendicular distance from the point. To draw a free-body diagram, isolate the body and draw every external force on it: loads, weight, and the reactions each support can provide (one force for a roller, two for a pin, two forces and a moment for a fixed support). Distributed loads are replaced by their resultant at the centroid. For a simply supported beam, take moments about one support to find the other reaction directly, then use vertical force balance for the first, and check with moments about a second point. If there are more unknown reactions than equations the structure is statically indeterminate, and its deformation is needed.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- In [[truss-analysis|trusses]], equilibrium of each joint, or of a cut-off piece, gives the force in every member.
- The reactions are the starting point of every [[beam-bending|shear-force and bending-moment diagram]], and of the stress calculations in [[stress-strain]].
- Adding acceleration turns these equations back into [[rotational-dynamics|rigid-body dynamics]]: statics is its special case $\mathbf a = 0$, $\boldsymbol\alpha = 0$.
- The same moment balance underlies the [[aircraft-stability|trim of an aircraft]], where lift, weight and tail force must have zero net moment about the centre of gravity.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["se-udl-reactions", "se-cable-boom", "se-crane-tipping"], count: 3, pass: 2 / 3 },
  ],
};
