import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

// Typical properties of aluminium alloy 2024-T3 sheet.
const E = 73000; // MPa
const NU = 0.33;
const PLATE = (Math.PI ** 2 * E) / (12 * (1 - NU * NU)); // MPa, multiplies k (t/b)²

/** Buckling coefficient of a plate simply supported on all four edges, minimised over the number of half-waves. */
export function kSimplySupported(aOverB: number) {
  let best = Infinity;
  let mBest = 1;
  for (let m = 1; m <= 30; m++) {
    const k = (m / aOverB + aOverB / m) ** 2;
    if (k < best) {
      best = k;
      mBest = m;
    }
  }
  return { k: best, m: mBest };
}

const MAT = md`aluminium alloy 2024-T3 ($E = 73$ GPa, $\nu = 0.33$, typical values)`;

export const templates: ProblemTemplate[] = [
  {
    id: "pb-critical",
    conceptId: "plate-buckling",
    kind: "standard",
    difficulty: 2,
    context: "buckling stress of a long skin panel between stringers",
    generate(rng) {
      const b = rng.pick([100, 120, 150, 180, 200]);
      const t = rng.pick([1, 1.2, 1.6, 2, 2.5]);
      const ans = 4 * PLATE * (t / b) ** 2;
      return {
        prompt: md`A long skin panel of ${MAT}, ${t} mm thick, spans ${b} mm between two stringers, which support it but do not stop it rotating (simply supported edges). Find the compressive stress at which it buckles.`,
        answerLabel: "σ_cr =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [md`$\sigma_\text{cr} = k\,\dfrac{\pi^2E}{12(1-\nu^2)}\Big(\dfrac{t}{b}\Big)^2$, with $b$ the loaded width between supports.`, md`A long plate simply supported on all edges has $k = 4$.`],
        solution: [
          md`$\dfrac{\pi^2E}{12(1-\nu^2)} = \dfrac{\pi^2\times73\,000}{12\times(1-0.33^2)} = ${fmt(PLATE, 4)}$ MPa.`,
          md`$(t/b)^2 = (${t}/${b})^2 = ${fmt((t / b) ** 2, 4)}$.`,
          md`$\sigma_\text{cr} = 4\times${fmt(PLATE, 4)}\times${fmt((t / b) ** 2, 4)} = ${fmt(ans, 4)}$ MPa, far below the alloy's yield strength (about 345 MPa): thin skins buckle early and elastically.`,
        ],
        misconceptions: [
          { value: PLATE * (t / b) ** 2, errorType: "conceptual" as const, message: "k = 1 treats the skin as a strut supported only at its loaded ends. Support along the unloaded edges (the stringers) raises k to 4." },
          { value: (4 * Math.PI ** 2 * E * (t / b) ** 2) / 12, errorType: "assumption" as const, message: "A plate's bending stiffness is Et³/[12(1 − ν²)]: include the (1 − ν²)." },
          { value: 4 * PLATE * (t / b), errorType: "algebraic" as const, message: "The ratio t/b is squared." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "pb-aspect",
    conceptId: "plate-buckling",
    kind: "standard",
    difficulty: 3,
    context: "buckling coefficient of a finite simply supported plate",
    generate(rng) {
      const r = rng.pick([0.5, 0.7, 1.2, 1.4, 1.5, 2.5]);
      const b = rng.pick([100, 150, 200]);
      const a = r * b;
      const { k, m } = kSimplySupported(r);
      const k1 = (1 / r + r) ** 2;
      return {
        prompt: md`A plate ${a} mm long (in the direction of the compression) and ${b} mm wide is simply supported on all four edges. What is its buckling coefficient $k$? (The plate chooses the number of half-waves that gives the lowest load.)`,
        answerLabel: "k =",
        answer: { type: "numeric", value: k, relTol: 0.01 },
        hints: [md`With $m$ half-waves along the length and one across, $k = \Big(\dfrac{mb}{a} + \dfrac{a}{mb}\Big)^2$.`, md`Try $m = 1, 2, 3$ and take the smallest $k$. Each half-wave is then close to square.`],
        solution: [
          md`$a/b = ${r}$. $m = 1$: $k = (1/${r} + ${r})^2 = ${fmt(k1, 4)}$. $m = 2$: $k = (2/${r} + ${r}/2)^2 = ${fmt((2 / r + r / 2) ** 2, 4)}$. $m = 3$: $k = ${fmt((3 / r + r / 3) ** 2, 4)}$.`,
          md`The minimum is $k = ${fmt(k, 4)}$ with $m = ${m}$ half-wave${m > 1 ? "s" : ""}, each about ${fmt(r / m, 3)} times as long as it is wide.`,
          r < 1 ? md`Short plates are stiffer than long ones: the loaded edges' support helps, and $k$ rises above 4.` : md`As $a/b$ grows, the plate keeps its half-waves near square and $k$ stays close to 4.`,
        ],
        misconceptions: [
          { value: 4, errorType: "assumption" as const, message: "k = 4 is the long-plate minimum, reached only when a/b is a whole number. For this aspect ratio, work out k for the best m." },
          { value: k1, errorType: "conceptual" as const, message: "One half-wave is not the lowest-energy shape here: try m = 2 or 3, which keeps each buckle nearly square." },
        ].filter(distinct(k)),
      };
    },
  },
  {
    id: "pb-edges",
    conceptId: "plate-buckling",
    kind: "standard",
    difficulty: 3,
    context: "edge conditions: stringer flanges and clamped panels",
    generate(rng) {
      const free = rng.pick([true, false]);
      const t = rng.pick([1, 1.2, 1.6, 2, 2.5]);
      const b = free ? rng.pick([12, 15, 20, 25]) : rng.pick([100, 120, 150, 200]);
      const k = free ? 0.425 : 6.97;
      const ans = k * PLATE * (t / b) ** 2;
      return {
        prompt: free
          ? md`The outstanding flange of a Z-section stringer is ${b} mm wide and ${t} mm thick, simply supported along its junction with the web and free along its other edge; it is long compared with its width. It is made of ${MAT}. Estimate the compressive stress at which the flange buckles locally.`
          : md`A long skin panel of ${MAT}, ${t} mm thick and ${b} mm between stringers, is bonded so firmly to stiff stringers that its long edges are effectively clamped. Find its buckling stress.`,
        answerLabel: "σ_cr =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [
          md`Same formula, $\sigma_\text{cr} = k\,\pi^2E(t/b)^2/[12(1-\nu^2)]$, with $k$ from the edge conditions of a long plate.`,
          free ? md`One unloaded edge simply supported and the other free: $k \approx 0.425$.` : md`Both unloaded edges clamped: $k \approx 6.97$.`,
        ],
        solution: [
          md`$k = ${k}$ for ${free ? "a long plate with one unloaded edge free and the other simply supported" : "a long plate with both unloaded edges clamped"}.`,
          md`$\sigma_\text{cr} = ${k}\times${fmt(PLATE, 4)}\times(${t}/${b})^2 = ${fmt(ans, 4)}$ MPa.`,
          free
            ? md`With a free edge, $k$ is nearly ten times smaller than for a supported panel, so flanges must be stubby: their width-to-thickness ratio is kept small, or a lip is added to support the free edge.${ans > 345 ? md` Here the elastic result exceeds the yield strength, so the flange would yield first: the formula has left its range of validity.` : ""}`
            : md`Clamping raises the buckling stress by $6.97/4 = 1.74$ over simple support. Real stringers give partial rotational restraint, somewhere between the two.`,
        ],
        misconceptions: [
          { value: 4 * PLATE * (t / b) ** 2, errorType: "assumption" as const, message: free ? "k = 4 needs support on both unloaded edges. A free edge gives k ≈ 0.425." : "k = 4 is for simply supported edges. Clamping both unloaded edges raises it to about 6.97." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "pb-thickness",
    conceptId: "plate-buckling",
    kind: "standard",
    difficulty: 3,
    context: "skin thickness needed to avoid buckling",
    generate(rng) {
      const b = rng.pick([100, 125, 150, 175, 200]);
      const s = rng.pick([40, 60, 80, 100, 120]);
      const ans = b * Math.sqrt(s / (4 * PLATE));
      return {
        prompt: md`A long skin panel of ${MAT} spans ${b} mm between stringers (simply supported edges). How thick must it be if it is not to buckle below a compressive stress of ${s} MPa?`,
        answerLabel: "t_min =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [md`Set $\sigma_\text{cr} = 4\,\dfrac{\pi^2E}{12(1-\nu^2)}(t/b)^2$ equal to ${s} MPa and solve for $t$.`],
        solution: [
          md`$(t/b)^2 = \dfrac{${s}}{4\times${fmt(PLATE, 4)}} = ${fmt(s / (4 * PLATE), 4)}$.`,
          md`$t = ${b}\times\sqrt{${fmt(s / (4 * PLATE), 4)}} = ${fmt(ans, 4)}$ mm.`,
          md`Buckling stress grows only as $t^2$, so it is usually lighter to add stringers (reduce $b$) than to thicken the skin, or to accept buckling and design the panel for its postbuckled strength.`,
        ],
        misconceptions: [
          { value: (b * s) / (4 * PLATE), errorType: "algebraic" as const, message: "σ_cr ∝ (t/b)², so t ∝ √σ: take the square root." },
          { value: b * Math.sqrt(s / PLATE), errorType: "conceptual" as const, message: "Use k = 4 for a long plate supported on all edges, not k = 1." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "pb-effective-width",
    conceptId: "plate-buckling",
    kind: "standard",
    difficulty: 4,
    context: "postbuckled skin: effective width and panel load",
    generate(rng) {
      const b = rng.pick([120, 150, 180, 200]);
      const t = rng.pick([1, 1.2, 1.6, 2]);
      const ss = rng.pick([200, 250, 300]);
      const As = rng.pick([100, 150, 200]);
      const scr = 4 * PLATE * (t / b) ** 2;
      const be = b * Math.sqrt(scr / ss);
      const ask = rng.pick(["be", "load"] as const);
      const load = (ss * (As + be * t)) / 1000; // kN
      const ans = ask === "be" ? be : load;
      return {
        prompt: md`A stiffened panel of ${MAT} has stringers of cross-sectional area ${As} mm² at a pitch of ${b} mm, with a skin ${t} mm thick. Under end compression the skin has buckled, and the stringers (with the skin right next to them) carry a stress of ${ss} MPa. Using von Kármán's effective-width model, find ${ask === "be" ? "the effective width of skin working with each stringer" : "the compressive load carried by each stringer-and-skin bay"}.`,
        answerLabel: ask === "be" ? "b_e =" : "P =",
        answer: ask === "be" ? { type: "numeric", value: ans, unit: "mm", relTol: 0.01 } : { type: "numeric", value: ans, unit: "kN", relTol: 0.01 },
        hints: [
          md`The buckled skin is replaced by a strip of width $b_e$ at the stringer stress $\sigma_s$, chosen so that the strip buckles exactly at $\sigma_s$: $b_e = b\sqrt{\sigma_\text{cr}/\sigma_s}$, with $\sigma_\text{cr}$ the skin's own buckling stress.`,
          md`$\sigma_\text{cr} = 4\,\pi^2E(t/b)^2/[12(1-\nu^2)]$. The bay load is $\sigma_s(A_s + b_e t)$.`,
        ],
        solution: [
          md`$\sigma_\text{cr} = 4\times${fmt(PLATE, 4)}\times(${t}/${b})^2 = ${fmt(scr, 4)}$ MPa.`,
          md`$b_e = ${b}\sqrt{${fmt(scr, 4)}/${ss}} = ${fmt(be, 4)}$ mm, about $1.9\,t\sqrt{E/\sigma_s}$.`,
          md`Load per bay: $${ss}\times(${As} + ${fmt(be, 4)}\times${t}) = ${fmt(load, 4)}$ kN. Had the whole skin stayed flat at ${ss} MPa, it would have been ${fmt((ss * (As + b * t)) / 1000, 4)} kN; the buckled skin still contributes ${fmt((100 * be * t) / (As + be * t), 3)}% of the bay's load.`,
        ],
        misconceptions: ask === "be"
          ? [
              { value: b, errorType: "assumption" as const, message: "After buckling the skin away from the stringers sheds load: only a strip near each stringer works at the stringer stress." },
              { value: (b * scr) / ss, errorType: "algebraic" as const, message: "b_e = b√(σ_cr/σ_s): the strip's buckling stress goes as 1/b_e², so the ratio enters under a square root." },
            ].filter(distinct(ans))
          : [
              { value: (ss * (As + b * t)) / 1000, errorType: "assumption" as const, message: "The buckled skin does not carry the stringer stress across its full width: use the effective width." },
              { value: (ss * As) / 1000, errorType: "assumption" as const, message: "Buckled skin still carries load near the stringers: add σ_s·b_e·t." },
            ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "pb-plate-concept",
    conceptId: "plate-buckling",
    kind: "conceptual",
    difficulty: 2,
    context: "plate buckling, edge support and postbuckling",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why can a thin skin panel buckle at a low stress without the aircraft structure failing?",
          options: ["Plates, unlike columns, are stable after buckling: the stretched middle surface and the stiff stringer edges go on carrying load", "Because skins carry no load", "Because buckling is always elastic and reverses instantly, so it doesn't count", "Because the stringers buckle first"],
          fb: ["Right: a buckled plate develops membrane tension across the waves, and the material near the supported edges stays effective. Many aircraft panels are designed to buckle below limit load.", "Skins carry a large share of the bending and all of the shear.", "Repeated buckling can cause fatigue; it counts, it just isn't failure.", "The skin usually buckles first; the panel fails later, when stringers cripple or buckle as columns."],
        },
        {
          prompt: "A long, simply supported plate under compression buckles into:",
          options: ["Nearly square half-waves, as many as fit along its length", "One long half-wave, like a column", "Waves across its width", "A random pattern that depends on imperfections only"],
          fb: ["Right: k = (mb/a + a/mb)² is smallest when each half-wave is as long as the plate is wide.", "That is a strut's mode; side support makes long waves expensive in energy.", "Across the width it has one half-wave between the supports.", "Imperfections trigger it, but the mode shape follows the minimum-energy pattern."],
        },
        {
          prompt: "Which change raises a skin panel's buckling stress most for the least extra weight?",
          options: ["Adding stringers to reduce the panel width b", "Doubling the frame spacing", "Using a stronger alloy with the same modulus", "Making the panel longer"],
          fb: ["Right: σ_cr ∝ (t/b)², so halving b quadruples it, for the weight of the extra stringers.", "Longer panels do not help: k stays near 4 for long plates.", "Elastic buckling depends on E, not on strength.", "A longer plate just has more half-waves at the same k ≈ 4."],
        },
        {
          prompt: "In a shear web between stiffeners, buckling shows up as:",
          options: ["Diagonal wrinkles, along the direction of the compressive principal stress", "Wrinkles parallel to the stiffeners", "No buckling: shear cannot buckle a plate", "Bulges at the corners only"],
          fb: ["Right: pure shear is tension and compression at 45°; the plate wrinkles across the compression diagonal and can then carry load as a tension field.", "Those come from direct compression along the stiffeners.", "Shear buckling is common in thin spar webs, at τ_cr = k_s π²E(t/b)²/[12(1 − ν²)] with k_s ≥ 5.35.", "The wrinkles cross the whole panel diagonally."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["σ_cr = kπ²E(t/b)²/[12(1 − ν²)]; k depends on the edges and on a/b."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "pb-wing-cover-transfer",
    conceptId: "plate-buckling",
    kind: "transfer",
    difficulty: 4,
    context: "largest stringer pitch in a wing's compression cover",
    alsoExercises: ["beam-bending", "column-buckling"],
    generate(rng) {
      const M = rng.pick([60, 80, 100, 120]); // kN·m
      const h = rng.pick([200, 250, 300]); // mm
      const A = rng.pick([3000, 4000, 5000]); // mm² per cover
      const t = rng.pick([1.6, 2, 2.5, 3]);
      const sigma = (M * 1e6) / h / A; // MPa
      const ans = t * Math.sqrt((4 * PLATE) / sigma);
      return {
        prompt: md`At its root a wing box carries a bending moment of ${M} kN·m at limit load. Its upper and lower covers are ${h} mm apart, and each cover (skin plus stringers) has a cross-sectional area of ${A} mm²; treat the covers as carrying the moment as a couple, with the stress uniform across each cover. The upper skin is ${t} mm thick, ${MAT}. What is the largest stringer pitch if the skin must not buckle below limit load?`,
        answerLabel: "b_max =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [
          md`The cover force is $M/h$, so the compressive stress is $\sigma = M/(hA)$.`,
          md`Treat each skin bay as a long plate simply supported by the stringers ($k = 4$) and solve $\sigma_\text{cr}(b) = \sigma$ for $b$.`,
        ],
        solution: [
          md`Cover force $= ${M}\times10^6/${h} = ${fmt((M * 1e6) / h, 4)}$ N; stress $\sigma = ${fmt(sigma, 4)}$ MPa.`,
          md`$b = t\sqrt{\dfrac{4\pi^2E}{12(1-\nu^2)\,\sigma}} = ${t}\times\sqrt{4\times${fmt(PLATE, 4)}/${fmt(sigma, 4)}} = ${fmt(ans, 4)}$ mm.`,
          md`The covers are a beam's flanges, as in [[beam-bending|bending]]; the stringers must also be checked as [[column-buckling|columns]] between ribs, with an effective width of skin, and for local crippling.`,
        ],
        misconceptions: [
          { value: t * Math.sqrt(PLATE / sigma), errorType: "conceptual" as const, message: "The skin is supported along both stringers, so k = 4, not the strut value k = 1." },
          { value: t * Math.sqrt((4 * PLATE) / ((2 * M * 1e6) / h / A)), errorType: "conceptual" as const, message: "Each cover carries the full couple force M/h, not twice it." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "plate-buckling",
  minutes: 50,
  objective: "Compute buckling stresses of thin plates for different edge conditions and aspect ratios, size skins and stringer pitches, and estimate the postbuckled strength of stiffened panels with an effective width.",
  stages: [
    {
      kind: "motivation",
      title: "Skins that wrinkle and still fly",
      body: md`Look along the fuselage of an airliner on the ground, or a wing upper surface in a steep pull-up, and you may see shallow regular dimples between the stringers: the skin has buckled. It is a millimetre or two thick across a stringer pitch of 150 mm, and it buckles at a few tens of megapascals, far below the yield stress of the alloy. Yet nothing breaks. Understanding thin plates in compression explains how thin the skin can be, how far apart the stringers should be, and why a buckled panel still carries most of its load. It is the plate version of [[column-buckling|Euler buckling]], with a twist: plates are stable after they buckle.`,
    },
    {
      kind: "intuition",
      title: "A column supported along its sides",
      body: md`A thin strip pushed on its ends buckles like a column, at a stress proportional to $(t/\text{length})^2$. Now support the long sides of a wide plate. To buckle, it must bow out between the supports, so the bending happens across the width $b$ as well as along the length, and the sideways supports resist it strongly. The width $b$, not the length, becomes the length that matters, and the support multiplies the column result by a coefficient $k$: about 4 for a long plate simply supported on all edges.

A long plate does not buckle in one long wave: it breaks up into nearly square half-waves, because square dimples cost the least bending energy for the shortening they allow. And once buckled, the plate is not finished: the bulges stretch its middle surface, which stiffens it, and the strips beside the supported edges, which cannot move sideways, go on taking more load.`,
      question: {
        type: "choice",
        prompt: "A long skin panel 1.6 mm thick spans 150 mm between stringers. If the stringer pitch is halved to 75 mm, its buckling stress:",
        options: ["Rises four times", "Doubles", "Stays the same", "Halves"],
        explanation: "σ_cr ∝ (t/b)², so halving b multiplies it by four. That is why aircraft use many closely spaced stringers.",
      },
    },
    {
      kind: "formal",
      title: "The plate buckling stress",
      body: md`A thin plate with in-plane compressive force $N_x$ per unit width and out-of-plane deflection $w(x, y)$ obeys
$$D\nabla^4 w + N_x\frac{\partial^2 w}{\partial x^2} = 0,\qquad D = \frac{Et^3}{12(1-\nu^2)},$$
where $D$ is the plate's flexural rigidity (the $1 - \nu^2$ appears because the plate cannot contract sideways as a beam does). For a plate $a$ long and $b$ wide, simply supported on all edges, try $w = W\sin(m\pi x/a)\sin(\pi y/b)$. [[partial-derivative|Differentiating]] and cancelling gives
$$N_{x,\text{cr}} = \frac{\pi^2D}{b^2}\Big(\frac{mb}{a} + \frac{a}{mb}\Big)^2,\qquad \sigma_\text{cr} = k\,\frac{\pi^2E}{12(1-\nu^2)}\Big(\frac{t}{b}\Big)^2,\qquad k = \Big(\frac{mb}{a} + \frac{a}{mb}\Big)^2 .$$
The plate chooses the $m$ that minimises $k$. Each curve $k(a/b)$ has its minimum, $k = 4$, at $a/b = m$; together they form a "garland", so for $a/b \gtrsim 1$ the coefficient never exceeds 4.5 and long plates have $k = 4$.

**Edge conditions** (long plates, uniform compression):

| Unloaded edges | $k$ |
|---|---|
| Both simply supported | 4.0 |
| Both clamped | 6.97 |
| One simply supported, one free | 0.425 (approximately $0.425 + (b/a)^2$ for finite length) |
| One clamped, one free | 1.28 |

In **shear**, a long simply supported plate buckles at $\tau_\text{cr} = k_s\pi^2E(t/b)^2/[12(1-\nu^2)]$ with $k_s \approx 5.35 + 4(b/a)^2$, in diagonal wrinkles.

**Validity.** These are elastic results: if $\sigma_\text{cr}$ comes out near or above the proportional limit, the plate yields first, and inelastic (tangent-modulus) corrections are needed.

**Postbuckling and effective width.** After buckling, the stress in the middle of the panel stays near $\sigma_\text{cr}$ while it climbs near the supported edges. Von Kármán replaced the skin by two strips of total width $b_e$ at the edge stress $\sigma_e$, chosen so that the strip itself would just buckle at $\sigma_e$:
$$b_e = b\sqrt{\frac{\sigma_\text{cr}}{\sigma_e}} \approx 1.9\,t\sqrt{\frac{E}{\sigma_e}} .$$
A stiffened panel then carries $\sigma_s(A_\text{stringer} + b_e t)$ per bay, and fails when the stringers, with their effective skin, cripple locally or buckle as columns between the ribs or frames.`,
    },
    {
      kind: "visualize",
      title: "Half-waves and the garland curve",
      simId: "plate-buckling-panel",
      params: { ar: 3.3, bt: 94, edge: 0, mat: 0, sigma: 150 },
      intro: md`A 2024-T3 skin panel with $b/t = 94$ (1.6 mm across 150 mm) and length 3.3 times its width, simply supported on all edges. Above, the buckled shape; below, $k$ against $a/b$ for $m = 1$ to 6 half-waves, with the panel marked.`,
      prediction: {
        type: "choice",
        prompt: "How many half-waves will this panel buckle into, and at roughly what stress?",
        options: ["Three, at about 31 MPa", "One, at about 120 MPa", "Three, at about 300 MPa", "Six, at about 15 MPa"],
        explanation: "k is smallest with m = 3 (each half-wave 1.1b long): k = 4.04, and σ_cr = 4.04 × 67 400 × (1/94)² ≈ 31 MPa, a tenth of the yield stress.",
      },
      explore: md`Slide $a/b$ from 0.3 to 5 and watch the plate jump from one half-wave to two, three and more, each time at a crossing of the garland curves. Halve $b/t$ and see the buckling stress rise fourfold. Switch to clamped edges, then to one free edge, and compare $k$. Raise the applied stress past $\sigma_\text{cr}$ and watch the effective width shrink as the skin sheds load to the stringers. Try a very stocky plate ($b/t = 25$): the elastic buckling stress exceeds the yield stress, and the instrument warns that the elastic formula no longer applies.`,
    },
    {
      kind: "worked",
      title: "Worked example: a stiffened fuselage panel",
      problem: md`A 2024-T3 skin ($E = 73$ GPa, $\nu = 0.33$) 1.6 mm thick is stiffened by stringers of area 150 mm² at 150 mm pitch, with frames 500 mm apart. Find the skin's buckling stress, and the load carried per bay when the stringers reach 300 MPa.`,
      steps: [
        { label: "Plate constant", body: md`$\pi^2E/[12(1-\nu^2)] = \pi^2\times73\,000/(12\times0.8911) = 67\,400$ MPa; $(t/b)^2 = (1.6/150)^2 = 1.138\times10^{-4}$.` },
        { label: "Buckling coefficient", body: md`$a/b = 3.33$. $m = 3$: $k = (3/3.33 + 3.33/3)^2 = 4.04$; $m = 4$ gives 4.13 and $m = 2$ gives 5.14, so $m = 3$ and $k = 4.04$.` },
        { label: "Buckling stress", body: md`$\sigma_\text{cr} = 4.04\times67\,400\times1.138\times10^{-4} = 31.0$ MPa, about 9% of the yield stress.` },
        { label: "Effective width", body: md`At $\sigma_s = 300$ MPa: $b_e = 150\sqrt{31.0/300} = 48.2$ mm (the shortcut $1.9t\sqrt{E/\sigma}$ gives 47.4 mm).` },
        { label: "Panel load", body: md`$P = 300\times(150 + 48.2\times1.6) = 68.1$ kN per bay. A skin that stayed flat would have added $300\times150\times1.6 = 72$ kN; the buckled skin adds 23 kN, and the stringers must now be checked as columns over the 500 mm frame pitch.` },
      ],
      takeaway: "Thin skins buckle at a small fraction of their yield stress, but a stiffened panel keeps most of its strength: what fails it is the stringers, working with an effective width of skin.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "pb-critical" },
    { kind: "independent", title: "On your own", templateIds: ["pb-aspect", "pb-edges", "pb-thickness", "pb-effective-width", "pb-plate-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the plate buckling formula and explain what sets the coefficient k, then explain why a stiffened panel can carry load after its skin has buckled.",
      keyIdeas: ["σ_cr = kπ²E(t/b)²/[12(1 − ν²)]; b is the loaded width between supports", "D = Et³/[12(1 − ν²)]", "k = (mb/a + a/mb)², minimum 4 for long SS plates; near-square half-waves", "Edge conditions: clamped 6.97, one free 0.425", "Postbuckling: membrane action, load moves to supported edges", "Effective width b_e = b√(σ_cr/σ_e) ≈ 1.9t√(E/σ)"],
      modelAnswer: md`A thin plate compressed in its plane buckles at $\sigma_\text{cr} = k\pi^2E(t/b)^2/[12(1-\nu^2)]$, where $b$ is the width between the supported unloaded edges, and the $1 - \nu^2$ comes from the plate's flexural rigidity $D = Et^3/[12(1-\nu^2)]$. For a plate simply supported on all four edges, a mode with $m$ half-waves along the length gives $k = (mb/a + a/mb)^2$; the plate picks the $m$ that minimises it, making nearly square half-waves, so long plates have $k = 4$ and short ones more. Clamped unloaded edges raise $k$ to about 6.97; a free edge drops it to about 0.425, which is why stringer flanges are kept stubby. Unlike a column, a plate is stable after buckling: the bulges stretch its middle surface, and the material next to the supported edges, which cannot deflect, keeps taking load. Von Kármán's effective width $b_e = b\sqrt{\sigma_\text{cr}/\sigma_e}$ replaces the buckled skin by strips working at the edge stress, so a stiffened panel carries $\sigma_s(A_s + b_et)$ per bay until its stringers cripple or buckle as columns.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Spar webs are designed as tension fields: they buckle in shear early, then carry the load by diagonal tension, with the stiffeners acting as struts. The [[thin-walled-shear-flow|shear flows]] you computed set the web stresses.
- Fuselage skins under cabin pressure are in tension, which delays buckling; the critical cases are the compression side in bending and the shear near doors.
- [[composite-laminates|Composite]] panels follow the same logic with orthotropic bending stiffnesses $D_{11}, D_{22}, D_{12}, D_{66}$ in place of $D$, and the stacking sequence matters, not just the thickness.
- Local buckling of thin flanges and walls also limits rolled steel sections and thin-walled tubes; design codes classify sections by their $b/t$ ratios.
- Finite-element linear buckling analysis solves the same eigenvalue problem for any shape and boundary condition; the hand formulas are its first check.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["pb-aspect", "pb-effective-width", "pb-wing-cover-transfer"], count: 3, pass: 2 / 3 },
  ],
};
