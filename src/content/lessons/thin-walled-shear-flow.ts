import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

/** Channel (or I-section with b = full flange width): web h, flanges b, thicknesses tw and tf; centreline dimensions. */
const channelIxx = (h: number, b: number, tw: number, tf: number) => (tw * h ** 3) / 12 + 2 * b * tf * (h / 2) ** 2;

export const templates: ProblemTemplate[] = [
  {
    id: "sf-flange-flow",
    conceptId: "thin-walled-shear-flow",
    kind: "standard",
    difficulty: 2,
    context: "shear flow where a channel's flange meets its web",
    generate(rng) {
      const h = rng.pick([120, 150, 200, 250]);
      const b = rng.pick([50, 60, 75, 80]);
      const t = rng.pick([1.5, 2, 2.5, 3]);
      const S = rng.pick([4, 5, 8, 10, 12]);
      const I = channelIxx(h, b, t, t);
      const ans = (S * 1000 * t * b * (h / 2)) / I;
      return {
        prompt: md`A thin-walled channel has a web ${h} mm deep and flanges ${b} mm wide, all ${t} mm thick (centreline dimensions), so $I_{xx} = ${fmt(I, 4)}$ mm⁴ about its horizontal axis of symmetry. It carries a vertical shear force of ${S} kN through its shear centre. Find the magnitude of the shear flow in the top flange where it meets the web.`,
        answerLabel: "q =",
        answer: { type: "numeric", value: ans, unit: "N/mm", relTol: 0.01 },
        hints: [
          md`With $I_{xy} = 0$ and only $S_y$: $q(s) = -\dfrac{S_y}{I_{xx}}\displaystyle\int_0^s t\,y\,ds$, starting from $q = 0$ at the flange's free edge.`,
          md`Along the top flange, $y = h/2$ is constant, so at the junction the integral is $t\,b\,(h/2)$: the first moment of the flange's area.`,
        ],
        solution: [
          md`$\int_0^b t\,y\,ds = ${t}\times${b}\times${h / 2} = ${fmt(t * b * (h / 2), 4)}$ mm³.`,
          md`$|q| = ${S}\,000\times${fmt(t * b * (h / 2), 4)}/${fmt(I, 4)} = ${fmt(ans, 4)}$ N/mm, a shear stress of $q/t = ${fmt(ans / t, 4)}$ MPa.`,
          md`The flow grows linearly from zero at the flange tip, because $y$ is constant along the flange.`,
        ],
        misconceptions: [
          { value: (S * 1000 * t * b * h) / I, errorType: "conceptual" as const, message: "y is measured from the neutral axis: the flange is at h/2, not h." },
          { value: (S * 1000 * t * b * (h / 2)) / I / t, errorType: "conceptual" as const, message: "That is the shear stress τ = q/t. Shear flow q is force per unit length of wall, in N/mm." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "sf-web-max",
    conceptId: "thin-walled-shear-flow",
    kind: "standard",
    difficulty: 3,
    context: "largest shear stress in the web of a channel or I-section",
    generate(rng) {
      const isI = rng.pick([false, true]);
      const h = rng.pick([150, 200, 250, 300]);
      const b = rng.pick(isI ? [100, 120, 150] : [50, 60, 75, 80]);
      const t = rng.pick([2, 2.5, 3, 4]);
      const S = rng.pick([10, 15, 20, 25, 30]);
      const I = channelIxx(h, b, t, t);
      const Q = t * b * (h / 2) + (t * h * h) / 8;
      const ans = (S * 1000 * Q) / (I * t);
      const avg = (S * 1000) / (h * t);
      return {
        prompt: md`A thin-walled ${isI ? "I-section" : "channel"} has a web ${h} mm deep and ${isI ? `flanges ${b} mm wide overall` : `flanges ${b} mm wide`}, all ${t} mm thick (centreline dimensions). It carries a vertical shear force of ${S} kN through its shear centre. Find the largest shear stress in the web.`,
        answerLabel: "τ_max =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [
          md`$I_{xx} = th^3/12 + 2\,(bt)(h/2)^2$. The shear flow peaks on the neutral axis, at mid-web.`,
          md`At mid-web, $\int t\,y\,ds$ covers ${isI ? "both halves of the top flange" : "the top flange"} ($tbh/2$) plus the upper half of the web ($th^2/8$).`,
        ],
        solution: [
          md`$I_{xx} = ${fmt(I, 4)}$ mm⁴.`,
          md`First moment above the neutral axis: $tb\,h/2 + th^2/8 = ${fmt(t * b * (h / 2), 4)} + ${fmt((t * h * h) / 8, 4)} = ${fmt(Q, 4)}$ mm³.`,
          md`$q_\text{max} = S_y Q/I_{xx} = ${fmt((S * 1000 * Q) / I, 4)}$ N/mm, so $\tau_\text{max} = q/t = ${fmt(ans, 4)}$ MPa.`,
          md`The average over the web, $S/(ht) = ${fmt(avg, 3)}$ MPa, is ${fmt((100 * avg) / ans, 3)}% of this: nearly all the shear goes through the web, fairly evenly, because the flanges carry most of the bending.`,
        ],
        misconceptions: [
          { value: avg, errorType: "assumption" as const, message: "S/(ht) is the web average. The shear flow varies parabolically up the web and peaks on the neutral axis." },
          { value: (S * 1000 * ((t * h * h) / 8)) / (I * t), errorType: "assumption" as const, message: "The shear flow arriving from the flange adds to the web's: include tb·h/2 in the first moment." },
          { value: (1.5 * S * 1000) / (h * t), errorType: "conceptual" as const, message: "1.5S/A is the result for a solid rectangle. A flanged section's web carries a flatter, different distribution." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "sf-channel-centre",
    conceptId: "thin-walled-shear-flow",
    kind: "standard",
    difficulty: 3,
    context: "shear centre of a channel",
    generate(rng) {
      const h = rng.pick([100, 150, 200, 250]);
      const b = rng.pick([40, 50, 60, 75, 80]);
      const tw = rng.pick([1.5, 2, 3]);
      const tf = rng.pick([tw, tw, 1.5 * tw, 2 * tw]);
      const ans = (3 * tf * b * b) / (tw * h + 6 * b * tf);
      const centroid = (b * b * tf) / (h * tw + 2 * b * tf);
      const same = tf === tw;
      return {
        prompt: md`A thin-walled channel has a web ${h} mm deep and ${tw} mm thick, and two flanges ${b} mm wide and ${tf} mm thick (centreline dimensions). How far from the web centreline is its shear centre? (Give the distance; then say on which side.)`,
        answerLabel: "e =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [
          md`Apply a vertical shear $S$. Each flange carries a horizontal force $F = \int q\,ds$, with $q$ growing linearly from zero at the tip: $F = S\,t_f\,h\,b^2/(4I_{xx})$.`,
          md`The two flange forces form a couple $F h$. The web force is $S$, on the web line. For no twist, $S\,e = F h$ about the web.`,
        ],
        solution: [
          md`$I_{xx} = t_w h^3/12 + 2\,b\,t_f(h/2)^2 = ${fmt(channelIxx(h, b, tw, tf), 4)}$ mm⁴.`,
          md`$e = \dfrac{F h}{S} = \dfrac{t_f h^2 b^2}{4 I_{xx}} = \dfrac{3 t_f b^2}{t_w h + 6 b t_f} = ${fmt(ans, 4)}$ mm${same ? md` (with equal thicknesses, $3b^2/(h + 6b)$)` : ""}.`,
          md`It lies on the far side of the web from the flanges, outside the section. The centroid, by contrast, is ${fmt(centroid, 3)} mm from the web on the flange side.`,
        ],
        misconceptions: [
          { value: centroid, errorType: "conceptual" as const, message: "That is the centroid. The shear centre is fixed by the moment of the shear flows and lies on the other side of the web." },
          { value: b / 2, errorType: "conceptual" as const, message: "The shear centre is not at mid-flange: it is where the resultant of the shear flows acts, found from the flange couple." },
          { value: (3 * tf * b * b) / (tw * h + 6 * b * tf) / 2, errorType: "algebraic" as const, message: "Both flanges carry a force F; together they form a couple F·h, not F·h/2." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "sf-load-torque",
    conceptId: "thin-walled-shear-flow",
    kind: "standard",
    difficulty: 3,
    context: "twisting moment when a load misses the shear centre",
    generate(rng) {
      const h = rng.pick([100, 150, 200, 250]);
      const b = rng.pick([40, 50, 60, 75]);
      const S = rng.pick([2, 3, 5, 8, 10]);
      const e = (3 * b * b) / (h + 6 * b);
      const xc = (b * b) / (h + 2 * b);
      const where = rng.pick([
        { name: "along the centreline of the web", d: e },
        { name: "through the centroid", d: e + xc },
      ]);
      const ans = S * where.d; // kN·mm = N·m
      return {
        prompt: md`A channel-section beam (web ${h} mm, flanges ${b} mm, uniform thin wall) carries a vertical load of ${S} kN applied ${where.name}. What twisting moment does this load exert about the beam's shear centre?`,
        answerLabel: "T =",
        answer: { type: "numeric", value: ans, unit: "N*m", relTol: 0.01 },
        hints: [md`For equal thicknesses the shear centre is $e = 3b^2/(h + 6b)$ from the web centreline, on the side away from the flanges.`, md`The centroid is $b^2/(h + 2b)$ from the web on the flange side. Torque = load × lever arm to the shear centre.`],
        solution: [
          md`$e = 3\times${b}^2/(${h} + 6\times${b}) = ${fmt(e, 4)}$ mm${where.d !== e ? md`; centroid $\bar x = ${b}^2/(${h} + 2\times${b}) = ${fmt(xc, 4)}$ mm, so the lever arm is $e + \bar x = ${fmt(where.d, 4)}$ mm` : ""}.`,
          md`$T = ${S}\,000\text{ N}\times${fmt(where.d / 1000, 4)}\text{ m} = ${fmt(ans, 4)}$ N·m. The beam bends and also twists; an open section is very flexible in torsion, so the twist can be large.`,
        ],
        misconceptions: [
          { value: 0, errorType: "conceptual" as const, message: "A load through the web or the centroid still misses the shear centre, so it does twist the channel." },
          ...(where.d !== e ? [{ value: S * e, errorType: "assumption" as const, message: "The centroid is on the other side of the web from the shear centre: add the two distances." }] : [{ value: S * xc, errorType: "conceptual" as const, message: "The twist is about the shear centre, not the centroid." }]),
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "sf-shear-centre-concept",
    conceptId: "thin-walled-shear-flow",
    kind: "conceptual",
    difficulty: 2,
    context: "shear flow and the shear centre",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Where is the shear centre of an angle section (two straight legs meeting at a corner)?",
          options: ["At the corner where the legs meet", "At the centroid", "At the middle of the longer leg", "Outside the section, behind the corner"],
          fb: ["Right: every shear flow runs along one of the two legs, so all of them pass through the corner, and so must their resultant.", "The centroid lies off both legs; shear flows along the legs have a moment about it.", "The resultant of flows along both legs must pass through their common point.", "That happens for a channel, whose flange flows form a couple; an angle's flows all meet at the corner."],
        },
        {
          prompt: "Why is shear flow q (force per unit length) more useful than shear stress in thin-walled sections?",
          options: ["Where walls of different thickness meet, the shear flows add up like a fluid flow at a junction, while stresses do not", "Because shear stress is zero in thin walls", "Because q is always constant", "Because q does not depend on the load"],
          fb: ["Right: equilibrium of a junction requires the incoming q to equal the outgoing q, whatever the thicknesses.", "The stress is q/t, and is not zero.", "q is constant only in an unloaded wall or a closed section in pure torsion.", "q is proportional to the shear force."],
        },
        {
          prompt: "How does the shear flow vary along a horizontal flange of a channel under vertical shear?",
          options: ["Linearly, from zero at the free edge", "Parabolically, peaking at mid-flange", "Constant", "Zero, since flanges carry only bending"],
          fb: ["Right: q = −(S/I)∫ty ds with y constant along the flange.", "Parabolic variation happens in the web, where y changes along the wall.", "It must be zero at the free edge.", "Flanges do carry horizontal shear flow: that is what makes the channel's shear centre lie outside it."],
        },
        {
          prompt: "A doubly symmetric I-section beam is loaded through its centroid. It:",
          options: ["Bends without twisting, because its shear centre coincides with its centroid", "Twists, because the flanges carry shear flows", "Twists unless the load is applied through the web", "Twists only if it is short"],
          fb: ["Right: the flange flows on either side of the web cancel, and with two axes of symmetry the shear centre is at the centroid.", "The flange flows are equal and opposite on the two sides of the web, so they give no net couple.", "For an I-section the web passes through the centroid anyway.", "Length plays no part in where the shear centre is."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["q = τt; at a junction the flows balance; the shear centre is where the resultant of the shear flows acts."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "sf-dnose-transfer",
    conceptId: "thin-walled-shear-flow",
    kind: "transfer",
    difficulty: 4,
    context: "shear centre of an open semicircular leading-edge skin",
    alsoExercises: ["definite-integral", "unsymmetric-bending"],
    generate(rng) {
      const R = rng.pick([40, 50, 60, 75, 90, 100]);
      const t = rng.pick([0.8, 1, 1.2, 1.6]);
      const ans = (4 * R) / Math.PI;
      return {
        prompt: md`During assembly, the leading-edge skin of a light-aircraft wing is a thin semicircular shell of radius ${R} mm and thickness ${t} mm, not yet riveted to the spar, so it is an open section. Where would a vertical load have to act for it to bend without twisting? Give the distance from the centre of the semicircle.`,
        answerLabel: "e =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [
          md`Measure $\theta$ round the arc from the top, so $y = R\cos\theta$ and $ds = R\,d\theta$. Then $I_{xx} = \int_0^\pi t\,R^2\cos^2\theta\,R\,d\theta = \pi tR^3/2$.`,
          md`$q(\theta) = -\dfrac{S}{I_{xx}}\displaystyle\int_0^\theta t\,R\cos\theta'\,R\,d\theta' = -\dfrac{S\,tR^2\sin\theta}{I_{xx}}$. Each element's force $q\,R\,d\theta$ is tangential, so its moment about the centre is $q R^2 d\theta$.`,
        ],
        solution: [
          md`Moment of the shear flows about the centre: $\int_0^\pi q R^2\,d\theta = -\dfrac{S\,tR^4}{I_{xx}}\int_0^\pi \sin\theta\,d\theta = -\dfrac{2S\,tR^4}{\pi tR^3/2} = -\dfrac{4SR}{\pi}$.`,
          md`So the resultant acts $e = 4R/\pi = ${fmt(ans, 4)}$ mm from the centre, independent of $t$: outside the shell, ${fmt(ans - R, 3)} mm beyond its nose on the convex side, just as a channel's shear centre lies behind its web.`,
          md`The centroid is only $2R/\pi = ${fmt((2 * R) / Math.PI, 4)}$ mm from the centre. Once the skin is riveted to the spar it becomes a closed D-cell, whose shear centre moves back towards the spar and whose torsional stiffness rises enormously.`,
        ],
        misconceptions: [
          { value: (2 * R) / Math.PI, errorType: "conceptual" as const, message: "2R/π is the centroid of the arc. The shear centre is where the shear flows' resultant acts: 4R/π." },
          { value: R, errorType: "conceptual" as const, message: "The resultant does not act at the nose: compute the moment of q about the centre, ∫qR² dθ." },
          { value: 0, errorType: "conceptual" as const, message: "The centre of the circle would be right for a closed tube, not for an open shell." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "thin-walled-shear-flow",
  minutes: 55,
  objective: "Find the shear-flow distribution in thin-walled open sections, turn it into shear stress, and locate the shear centre of channels, angles and curved sections.",
  stages: [
    {
      kind: "motivation",
      title: "Why a channel twists",
      body: md`Push down on the web of a steel channel or an aluminium C-section rib, and it twists as it bends. Aircraft spars, ribs and stringers are often open sections like this, built from thin sheet. To size their thin walls you need to know how the shear force is shared out around the wall; to stop them twisting you need to know where the loads must pass. Both answers come from one idea: in a thin wall the shear stress runs along the wall, and the product of stress and thickness, the **shear flow**, behaves like a fluid flowing round the section.`,
    },
    {
      kind: "intuition",
      title: "Shear flow as a current in the walls",
      body: md`In a beam whose bending moment varies along its length, the bending stress on one face of a slice differs from the stress on the other. Cut a short piece of flange free: the push on one end is not balanced by the push on the other, so the cut edge must carry a shear force along the beam to keep it in equilibrium. By the symmetry of shear stresses, that same shear acts round the wall in the plane of the section.

Starting from a free edge, where it must be zero, the shear flow builds up as you move along the wall, by an amount proportional to the area passed and its distance from the neutral axis. Where walls meet, flows in equal flows out. In a channel under vertical shear, the flow runs along the top flange into the web, down the web and out along the bottom flange. The two flange flows push in opposite directions and form a couple: the section twists unless the load is moved off the web to balance it. That place is the **shear centre**.`,
      question: {
        type: "choice",
        prompt: "In a channel under downward shear, the horizontal shear flows in the top and bottom flanges are:",
        options: ["In opposite directions, forming a couple about the web", "In the same direction, adding to a sideways force", "Zero, because the load is vertical", "Equal to the flow in the web"],
        explanation: "Flow enters the web from one flange and leaves into the other, so the two flange flows point in opposite horizontal directions: a couple, which the load must balance by acting off the web.",
      },
    },
    {
      kind: "formal",
      title: "The shear flow formula and the shear centre",
      body: md`Let $s$ run along the wall centreline and $z$ along the beam. Equilibrium of a wall element along $z$ gives
$$\frac{\partial q}{\partial s} + t\,\frac{\partial \sigma_z}{\partial z} = 0,\qquad q = \tau t .$$
With the [[unsymmetric-bending|general bending formula]] for $\sigma_z$ and $dM_x/dz = S_y$, $dM_y/dz = S_x$, integrating from a point where $q = q_0$:
$$q(s) = q_0 - \frac{S_xI_{xx} - S_yI_{xy}}{I_{xx}I_{yy} - I_{xy}^2}\int_0^s t\,x\,ds - \frac{S_yI_{yy} - S_xI_{xy}}{I_{xx}I_{yy} - I_{xy}^2}\int_0^s t\,y\,ds .$$
For an open section, start at a free edge, where $q_0 = 0$. With a symmetric section ($I_{xy} = 0$) and only $S_y$,
$$q(s) = -\frac{S_y}{I_{xx}}\int_0^s t\,y\,ds = -\frac{S_y\,Q(s)}{I_{xx}},$$
where $Q$ is the first moment of the wall passed so far. On a straight wall parallel to $x$, $q$ is linear; on a wall parallel to $y$ it is parabolic. At junctions, $\sum q_\text{in} = \sum q_\text{out}$.

**Shear centre.** The shear flows are statically equivalent to a force equal to the applied shear acting through a definite point, the shear centre. A load through it bends the beam without twisting it; a load at distance $d$ from it adds a torque $S d$. Find it by equating the moment of $\int q\,ds$ about any convenient point to that of the applied shear.

**Results to remember.** For a channel (web $h$, flanges $b$, thicknesses $t_w$, $t_f$), the flange force is $F = S\,t_fhb^2/(4I_{xx})$ and
$$e = \frac{Fh}{S} = \frac{3t_fb^2}{t_wh + 6bt_f}$$
from the web, on the side away from the flanges. A section with two axes of symmetry has its shear centre at the centroid; one with one axis has it on that axis. Sections whose walls all meet at one point (angles, T's, crosses) have it at that point. An open semicircle of radius $R$ has it $4R/\pi$ from its centre.`,
    },
    {
      kind: "visualize",
      title: "Shear flow round a channel",
      simId: "thin-walled-section",
      params: { shape: 0, view: 1, h: 200, b: 80, t: 2, Sy: 10, load: 2 },
      intro: md`A channel with a 200 mm web and 80 mm flanges, 2 mm thick, carrying 10 kN applied along its web. The blue fence shows the shear flow round the walls, with arrows for its direction; the cross marks the shear centre, computed numerically from the moments of the flows.`,
      prediction: {
        type: "choice",
        prompt: "Where do you expect this channel's shear centre to be?",
        options: ["About 28 mm behind the web, outside the section", "On the web centreline", "At the centroid, about 18 mm in front of the web", "Halfway along the flanges"],
        explanation: "e = 3b²/(h + 6b) = 3 × 80²/(200 + 480) = 28.2 mm, on the far side of the web from the flanges. The flange couple has to be balanced by moving the load back.",
      },
      explore: md`Move the load line to the shear centre and watch the twisting torque vanish. Check the readout of the resultant: the shear flows add up to exactly the applied force. Widen the flanges and see the shear centre move further out; deepen the web and see it move back. Switch to the I-section (shear centre at the centroid), the Z (also at the centroid, by antisymmetry), the angle (at the corner) and the closed box, where the flow goes round both webs.`,
    },
    {
      kind: "worked",
      title: "Worked example: a channel-section spar",
      problem: md`A channel has a 200 mm web and 80 mm flanges, all 2 mm thick, and carries a vertical shear of 10 kN. Find the shear flow at the flange–web junction, the largest shear stress, the shear centre, and the torque if the load is applied along the web.`,
      steps: [
        { label: "Second moment", body: md`$I_{xx} = th^3/12 + 2bt(h/2)^2 = 1.333\times10^6 + 3.200\times10^6 = 4.533\times10^6$ mm⁴.` },
        { label: "Flange", body: md`From the free tip, $q = (S/I_{xx})\,t\,(h/2)\,s$, linear in $s$. At the junction ($s = 80$ mm): $q = 10\,000\times2\times100\times80/4.533\times10^6 = 35.3$ N/mm.` },
        { label: "Web", body: md`Down the web the flow keeps growing, parabolically, to a peak at the neutral axis: $q_\text{max} = (S/I_{xx})(tbh/2 + th^2/8) = 10\,000\times26\,000/4.533\times10^6 = 57.4$ N/mm, so $\tau_\text{max} = q/t = 28.7$ MPa.` },
        { label: "Shear centre", body: md`Each flange carries $F = \int_0^b q\,ds = 35.3\times80/2 = 1412$ N. The couple $Fh = 1412\times200 = 2.82\times10^5$ N·mm must equal $S\,e$: $e = 28.2$ mm behind the web, matching $3b^2/(h + 6b)$.` },
        { label: "Torque", body: md`Applied along the web, the load misses the shear centre by 28.2 mm: $T = 10\,\text{kN}\times28.2\,\text{mm} = 282$ N·m of twist on a section that is very flexible in torsion.` },
      ],
      takeaway: "Shear flow starts at zero at free edges, grows with the first moment of the wall passed, and balances at junctions; its resultant fixes the shear centre, which for a channel lies outside the section.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "sf-flange-flow" },
    { kind: "independent", title: "On your own", templateIds: ["sf-web-max", "sf-channel-centre", "sf-load-torque", "sf-shear-centre-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what shear flow is and how to find its distribution in a thin-walled open section, then define the shear centre and explain why a channel's lies outside it.",
      keyIdeas: ["q = τt, force per unit length of wall", "Equilibrium of a wall element: ∂q/∂s = −t ∂σ/∂z", "q = −(S/I)∫ty ds from a free edge (symmetric section)", "Linear on flanges, parabolic on webs; flows balance at junctions", "Shear centre: where the resultant of q acts; load through it gives no twist", "Channel: flange flows form a couple, e = 3b²/(h + 6b) behind the web"],
      modelAnswer: md`In a thin wall the shear stress runs along the wall and is nearly uniform through the thickness, so it is convenient to work with the shear flow $q = \tau t$, a force per unit length. Because the bending moment changes along the beam, the bending stress on the two faces of a slice differs, and the equilibrium of a piece of wall cut from a free edge requires $\partial q/\partial s = -t\,\partial\sigma/\partial z$. For a section with $I_{xy} = 0$ under a shear $S_y$, this integrates to $q(s) = -(S_y/I_{xx})\int_0^s ty\,ds$ starting from zero at a free edge, so it is linear along a flange, parabolic down a web, and the flows add at junctions. The shear flows are equivalent to a single force equal to the shear, acting through the shear centre; a load through that point bends the beam without twisting it, and any offset adds a torque. In a channel the flows in the two flanges run in opposite directions and form a couple about the web, so the load must act behind the web, at $e = 3b^2/(h + 6b)$ for equal thicknesses, to balance it.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- When the walls form a closed cell, there is no free edge: $q_0$ is unknown, and finding it needs the twist-compatibility condition of [[closed-section-torsion|closed-section torsion]].
- Wing designers place the flexural axis (the line of shear centres) relative to the aerodynamic centre, because the offset sets the torque the wing box must carry and drives divergence and flutter.
- Shear webs in spars are thin enough to buckle in shear, and their design leads to [[plate-buckling|plate buckling]] and tension-field webs.
- The same balance $\partial q/\partial s + t\,\partial\sigma/\partial z = 0$ gives the rivet and bond loads between a skin and its stringers: the shear flow times the rivet pitch is the force each rivet carries.
- Structural idealisation, replacing flanges and stringers by concentrated "booms" and skins by pure shear panels, turns these integrals into sums, which is how wing boxes are analysed by hand.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["sf-web-max", "sf-channel-centre", "sf-dnose-transfer"], count: 3, pass: 2 / 3 },
  ],
};
