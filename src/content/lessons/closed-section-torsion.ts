import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

/**
 * Two-cell rectangular box (Bredt–Batho): cells of width w1 and w2 and height h, skins ts, the three spar webs tw.
 * Returns the circulating shear flows q1, q2 (N/mm) for a torque T (N·mm), and the twist rate ×G (1/mm²·N/mm…).
 */
export function twoCellBox(w1: number, w2: number, h: number, ts: number, tw: number, T: number) {
  const A1 = w1 * h;
  const A2 = w2 * h;
  const d12 = h / tw;
  const d1 = (2 * w1) / ts + 2 * d12;
  const d2 = (2 * w2) / ts + 2 * d12;
  // Equal twist rates: (q1 d1 − q2 d12)/A1 = (q2 d2 − q1 d12)/A2.
  const r = (d1 / A1 + d12 / A2) / (d2 / A2 + d12 / A1);
  const q1 = T / (2 * (A1 + r * A2));
  const q2 = r * q1;
  const thetaG = (q1 * d1 - q2 * d12) / (2 * A1); // G × twist rate
  return { A1, A2, d1, d2, d12, q1, q2, thetaG };
}

export const templates: ProblemTemplate[] = [
  {
    id: "ct-bredt-stress",
    conceptId: "closed-section-torsion",
    kind: "standard",
    difficulty: 2,
    context: "shear stress in a single-cell box under torque",
    generate(rng) {
      const b = rng.pick([300, 400, 500, 600]);
      const h = rng.pick([100, 120, 150, 200]);
      const ts = rng.pick([1.5, 2, 2.5]);
      const tw = rng.pick([2, 3, 4]);
      const T = rng.pick([5, 8, 10, 15, 20]);
      const A = b * h;
      const q = (T * 1e6) / (2 * A);
      const tmin = Math.min(ts, tw);
      const ans = q / tmin;
      return {
        prompt: md`A single-cell rectangular wing box is ${b} mm wide and ${h} mm deep (wall centrelines), with skins ${ts} mm thick and spar webs ${tw} mm thick. It carries a pure torque of ${T} kN·m. Find the largest shear stress in its walls.`,
        answerLabel: "τ_max =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [md`In pure torsion the shear flow round a closed cell is constant: $q = T/(2A)$, with $A$ the area enclosed by the wall centreline.`, md`$\tau = q/t$ is largest where the wall is thinnest.`],
        solution: [
          md`$A = ${b}\times${h} = ${fmt(A, 4)}$ mm².`,
          md`$q = T/(2A) = ${T}\times10^6/(2\times${fmt(A, 4)}) = ${fmt(q, 4)}$ N/mm, the same in every wall.`,
          md`$\tau_\text{max} = q/t_\text{min} = ${fmt(q, 4)}/${tmin} = ${fmt(ans, 4)}$ MPa, in the ${ts < tw ? "skins" : ts > tw ? "spar webs" : "walls (all equal)"}.`,
        ],
        misconceptions: [
          { value: (T * 1e6) / (A * tmin), errorType: "algebraic" as const, message: "The torque is T = ∮q p ds = 2Aq: don't drop the 2." },
          { value: q / Math.max(ts, tw), errorType: "conceptual" as const, message: "The shear flow is the same in every wall, so the stress q/t is largest in the thinnest wall." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ct-twist-rate",
    conceptId: "closed-section-torsion",
    kind: "standard",
    difficulty: 3,
    context: "twist rate and torsion constant of a single-cell box",
    generate(rng) {
      const b = rng.pick([300, 400, 500, 600]);
      const h = rng.pick([100, 120, 150, 200]);
      const ts = rng.pick([1.5, 2, 2.5]);
      const tw = rng.pick([2, 3, 4]);
      const T = rng.pick([5, 8, 10, 15, 20]);
      const G = 28000; // MPa
      const A = b * h;
      const oint = (2 * b) / ts + (2 * h) / tw;
      const J = (4 * A * A) / oint;
      const rate = (T * 1e6) / (G * J); // rad/mm
      const ans = rate * 1000 * (180 / Math.PI); // deg/m
      return {
        prompt: md`An aluminium-alloy box ($G = 28$ GPa) is ${b} mm wide and ${h} mm deep (centrelines), with skins ${ts} mm and spar webs ${tw} mm thick. Find its rate of twist under a torque of ${T} kN·m, in degrees per metre.`,
        answerLabel: "dθ/dz =",
        answer: { type: "numeric", value: ans, unit: "deg/m", relTol: 0.01 },
        hints: [md`Bredt–Batho: $\dfrac{d\theta}{dz} = \dfrac{T}{4A^2G}\displaystyle\oint\frac{ds}{t}$, i.e. torsion constant $J = 4A^2/\oint ds/t$.`, md`$\oint ds/t = 2b/t_s + 2h/t_w$. Keep N and mm, then convert rad/mm to °/m.`],
        solution: [
          md`$\oint ds/t = 2\times${b}/${ts} + 2\times${h}/${tw} = ${fmt(oint, 4)}$; $A = ${fmt(A, 4)}$ mm².`,
          md`$J = 4A^2/\oint ds/t = ${fmt(J, 4)}$ mm⁴.`,
          md`$d\theta/dz = T/(GJ) = ${T}\times10^6/(28\,000\times${fmt(J, 4)}) = ${fmt(rate, 4)}$ rad/mm $= ${fmt(ans, 4)}$ °/m.`,
        ],
        misconceptions: [
          { value: ((T * 1e6) / (G * ((4 * A) / oint))) * 1000 * (180 / Math.PI), errorType: "algebraic" as const, message: "J = 4A²/∮ds/t: the enclosed area is squared." },
          { value: rate * 1000, errorType: "unit" as const, message: "That is in rad/m. Multiply by 180/π for degrees." },
          { value: ((T * 1e6) / (G * ((4 * A * A) / ((2 * b + 2 * h) / ts)))) * 1000 * (180 / Math.PI), errorType: "assumption" as const, message: "Each wall contributes its own length over its own thickness: ∮ds/t = 2b/tₛ + 2h/t_w, not the perimeter over the skin thickness." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ct-open-closed",
    conceptId: "closed-section-torsion",
    kind: "standard",
    difficulty: 3,
    context: "slitting a thin tube: stiffness and stress penalty",
    generate(rng) {
      const R = rng.pick([20, 25, 40, 50, 60, 75]);
      const t = rng.pick([0.5, 1, 1.2, 1.5, 2]);
      const ask = rng.pick(["stiffness", "stiffness", "stress"] as const);
      const ans = ask === "stiffness" ? 3 * (R / t) ** 2 : (3 * R) / t;
      return {
        prompt: md`A thin-walled circular tube has mean radius ${R} mm and wall thickness ${t} mm. It is slit along its whole length, turning it into an open section. By what factor does ${ask === "stiffness" ? "its torsional stiffness fall" : "the largest shear stress under a given torque rise"}?`,
        answerLabel: "factor =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Closed: $q = T/(2A)$ with $A = \pi R^2$, and $J = 4A^2/\oint ds/t = 2\pi R^3 t$.`,
          md`Open: $J = \sum st^3/3 = 2\pi R t^3/3$, and $\tau_\text{max} = T t/J$.`,
        ],
        solution: [
          md`Closed: $J_c = 2\pi R^3t$ and $\tau_c = T/(2\pi R^2 t)$. Open: $J_o = 2\pi R t^3/3$ and $\tau_o = Tt/J_o = 3T/(2\pi R t^2)$.`,
          ask === "stiffness"
            ? md`$J_c/J_o = 3R^2/t^2 = 3\times(${R}/${t})^2 = ${fmt(ans, 4)}$.`
            : md`$\tau_o/\tau_c = 3R/t = 3\times${R}/${t} = ${fmt(ans, 4)}$.`,
          md`A closed cell carries torque by a shear flow circulating round the whole enclosed area, with a lever arm of order $R$; an open wall can only circulate within its own thickness, with a lever arm of order $t$.`,
        ],
        misconceptions: ask === "stiffness"
          ? [
              { value: R / t, errorType: "conceptual" as const, message: "The ratio of J's is 3(R/t)²: the lever arm and the enclosed area both change." },
              { value: (R / t) ** 2, errorType: "algebraic" as const, message: "Open-section J = st³/3: keep the factor 3." },
              { value: 3 * R / t, errorType: "conceptual" as const, message: "3R/t is the stress ratio. Stiffness falls by 3(R/t)²." },
            ].filter(distinct(ans))
          : [
              { value: 3 * (R / t) ** 2, errorType: "conceptual" as const, message: "That is the stiffness ratio. The stress, τ = Tt/J against T/(2At), rises by 3R/t." },
              { value: R / t, errorType: "algebraic" as const, message: "Open-section J = st³/3: keep the factor 3." },
            ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ct-two-cell",
    conceptId: "closed-section-torsion",
    kind: "standard",
    difficulty: 4,
    context: "how two cells of a wing box share a torque",
    generate(rng) {
      const w1 = rng.pick([200, 250, 300]);
      const w2 = rng.pick([300, 400, 500]);
      const h = rng.pick([120, 150, 200]);
      const ts = rng.pick([1.5, 2]);
      const tw = rng.pick([2, 3]);
      const T = rng.pick([10, 15, 20, 25]);
      const s = twoCellBox(w1, w2, h, ts, tw, T * 1e6);
      const ask = rng.pick(["q1", "q2", "mid"] as const);
      const ans = ask === "q1" ? s.q1 : ask === "q2" ? s.q2 : Math.abs(s.q1 - s.q2);
      const shareAsSingle = T * 1e6 / (2 * (s.A1 + s.A2));
      return {
        prompt: md`A two-cell wing box is ${h} mm deep. The front cell is ${w1} mm wide and the rear cell ${w2} mm wide (centreline dimensions); the skins are ${ts} mm thick and all three spar webs ${tw} mm thick. It carries a torque of ${T} kN·m. Find ${ask === "q1" ? "the shear flow q₁ in the front cell's outer walls" : ask === "q2" ? "the shear flow q₂ in the rear cell's outer walls" : "the magnitude of the shear flow in the middle spar web"}.`,
        answerLabel: ask === "mid" ? "|q₁ − q₂| =" : ask === "q1" ? "q₁ =" : "q₂ =",
        answer: { type: "numeric", value: ans, unit: "N/mm", relTol: 0.01 },
        hints: [
          md`Unknowns: circulating flows $q_1$, $q_2$. Torque: $T = 2A_1q_1 + 2A_2q_2$. The middle web carries $q_1 - q_2$.`,
          md`Compatibility: both cells twist at the same rate, $\dfrac{1}{2A_iG}\oint_i \dfrac{q\,ds}{t}$. For cell 1: $\dfrac{q_1\delta_1 - q_2\delta_{12}}{2A_1G}$, with $\delta_1 = \oint_1 ds/t$ (including the middle web) and $\delta_{12} = h/t_w$.`,
        ],
        solution: [
          md`$A_1 = ${fmt(s.A1, 4)}$, $A_2 = ${fmt(s.A2, 4)}$ mm²; $\delta_1 = ${fmt(s.d1, 4)}$, $\delta_2 = ${fmt(s.d2, 4)}$, $\delta_{12} = ${fmt(s.d12, 4)}$.`,
          md`Equal twist: $(q_1\delta_1 - q_2\delta_{12})/A_1 = (q_2\delta_2 - q_1\delta_{12})/A_2$ gives $q_2/q_1 = ${fmt(s.q2 / s.q1, 4)}$.`,
          md`Torque: $${T}\times10^6 = 2(${fmt(s.A1, 4)}\,q_1 + ${fmt(s.A2, 4)}\,q_2)$, so $q_1 = ${fmt(s.q1, 4)}$ N/mm and $q_2 = ${fmt(s.q2, 4)}$ N/mm; the middle web carries $|q_1 - q_2| = ${fmt(Math.abs(s.q1 - s.q2), 4)}$ N/mm.`,
          md`The front cell carries ${fmt((100 * 2 * s.A1 * s.q1) / (T * 1e6), 3)}% of the torque. Ignoring the middle web and treating the box as one cell would give $q = ${fmt(shareAsSingle, 4)}$ N/mm everywhere: the middle web changes the distribution only a little, because it carries little torque.`,
        ],
        misconceptions: [
          { value: shareAsSingle, errorType: "assumption" as const, message: "Treating the box as one big cell ignores the middle web; the two flows differ because the cells must twist together." },
          ...(ask !== "mid" ? [{ value: (T * 1e6) / (4 * (ask === "q1" ? s.A1 : s.A2)), errorType: "assumption" as const, message: "The cells do not carry half the torque each: they share it so that they twist at the same rate." }] : []),
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ct-torsion-box-concept",
    conceptId: "closed-section-torsion",
    kind: "conceptual",
    difficulty: 2,
    context: "closed and open sections in torsion",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why is the shear flow constant round a single closed cell in pure torsion?",
          options: ["Equilibrium of any piece of wall along the beam needs ∂q/∂s = 0 when there is no bending stress gradient", "Because the wall thickness is constant", "Because the shear stress is constant", "Because the cell is circular"],
          fb: ["Right: with no change in direct stress along the beam, a wall element's longitudinal equilibrium makes q the same at both its edges, whatever the thicknesses.", "q is constant even when t varies; then τ = q/t varies instead.", "τ = q/t changes wherever t changes.", "Bredt–Batho applies to any single-cell shape."],
        },
        {
          prompt: "Aircraft wings are built as closed boxes (skins plus spars) rather than open channels mainly because:",
          options: ["A closed cell is hundreds to thousands of times stiffer and stronger in torsion for the same material", "Closed boxes are lighter", "Open sections cannot carry bending", "Fuel has to be stored somewhere"],
          fb: ["Right: J closed ~ 4A²/∮ds/t against Σst³/3 for the same walls; torsional stiffness keeps divergence and flutter away.", "They use the same sheet; the gain is in stiffness, not weight.", "Open sections carry bending perfectly well.", "Fuel tanks are a bonus, not the structural reason."],
        },
        {
          prompt: "A large door or access panel is cut in a torsion box. The main structural concern is:",
          options: ["The cell becomes open over that length, so its torsional stiffness collapses unless the cut-out is framed or bridged", "The box gets heavier", "Bending strength doubles near the hole", "Nothing: the remaining walls still enclose an area"],
          fb: ["Right: with one wall missing, no shear flow can circulate round the cell, so it behaves as an open section locally.", "Removing material makes it lighter.", "Bending strength falls, if anything.", "The enclosed area only counts if the shear flow can go all the way round."],
        },
        {
          prompt: "In a two-cell box under torque, how much shear flow does the middle web carry?",
          options: ["The difference of the two cell flows, q₁ − q₂, which is often small", "The sum q₁ + q₂", "None, ever", "All of it"],
          fb: ["Right: the two cells' circulating flows run in opposite directions through the shared web.", "The two circulations oppose each other in the shared web.", "It carries q₁ − q₂, which is zero only when the cells are balanced.", "The outer walls carry q₁ and q₂; the middle web just the difference."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["q = T/2A; dθ/dz = (q/2AG)∮ds/t; open sections: J = Σst³/3."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ct-wing-twist-transfer",
    conceptId: "closed-section-torsion",
    kind: "transfer",
    difficulty: 4,
    context: "tip twist of a wing box under aerodynamic torque",
    alsoExercises: ["shaft-torsion", "thin-walled-shear-flow", "definite-integral"],
    generate(rng) {
      const b = rng.pick([400, 500, 600]);
      const h = rng.pick([120, 150, 180]);
      const ts = rng.pick([1.5, 2, 2.5]);
      const tw = rng.pick([2.5, 3, 4]);
      const L = rng.pick([4, 5, 6]);
      const w = rng.pick([2000, 3000, 4000]);
      const d = rng.pick([0.1, 0.15, 0.2]);
      const G = 28000; // MPa
      const A = b * h;
      const J = (4 * A * A) / ((2 * b) / ts + (2 * h) / tw); // mm⁴
      const GJ = (G * J) / 1e6; // N·m²
      const m = w * d; // N·m per m
      const theta = (m * L * L) / (2 * GJ);
      const ans = (theta * 180) / Math.PI;
      return {
        prompt: md`A straight wing of semi-span ${L} m has a single-cell aluminium-alloy box ($G = 28$ GPa), ${b} mm wide and ${h} mm deep, with ${ts} mm skins and ${tw} mm spar webs, uniform along the span. In a manoeuvre the lift is ${w} N per metre of span, acting ${d * 1000} mm ahead of the box's shear centre all along the span. The root is built in. Find the twist at the tip, in degrees.`,
        answerLabel: "θ_tip =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [
          md`The torque per unit span is $m = w\,d$; at distance $z$ from the root the box carries $T(z) = m(L - z)$.`,
          md`$d\theta/dz = T(z)/(GJ)$ with $J = 4A^2/\oint ds/t$. Integrate from root to tip: $\theta_\text{tip} = mL^2/(2GJ)$.`,
        ],
        solution: [
          md`$J = 4A^2/\oint ds/t = 4\times${fmt(A, 4)}^2/(${fmt((2 * b) / ts + (2 * h) / tw, 4)}) = ${fmt(J, 4)}$ mm⁴, so $GJ = ${fmt(GJ, 4)}$ N·m².`,
          md`$m = ${w}\times${d} = ${fmt(m, 4)}$ N·m/m; root torque $mL = ${fmt(m * L, 4)}$ N·m.`,
          md`$\theta_\text{tip} = \displaystyle\int_0^L \frac{m(L - z)}{GJ}\,dz = \frac{mL^2}{2GJ} = ${fmt(theta, 4)}$ rad $= ${fmt(ans, 4)}°$.`,
          md`Lift ahead of the flexural axis twists the tip nose-up, which raises the lift further: above a critical speed this feedback runs away (divergence). A stiff closed box keeps that speed well above the flight envelope.`,
        ],
        misconceptions: [
          { value: ans * 2, errorType: "assumption" as const, message: "The torque falls linearly to zero at the tip; using the root torque all along the span doubles the twist. Integrate T(z)/(GJ)." },
          { value: (m * L * L) / (2 * ((G * ((2 * b * ts ** 3 + 2 * h * tw ** 3) / 3)) / 1e6)) * (180 / Math.PI), errorType: "conceptual" as const, message: "That uses the open-section J = Σst³/3. The skins and spars form a closed cell: J = 4A²/∮ds/t." },
          { value: theta, errorType: "unit" as const, message: "That is in radians; convert to degrees." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "closed-section-torsion",
  minutes: 55,
  objective: "Use the Bredt–Batho equations to find shear flows, stresses and twist rates in single- and two-cell closed sections, and compare them with open sections of the same material.",
  stages: [
    {
      kind: "motivation",
      title: "The wing is a torsion box",
      body: md`A wing's lift does not act through the line about which the wing twists, so the structure must carry a torque that grows towards the root, and resist it stiffly: a wing that twists too easily raises its own angle of attack until it diverges, or flutters. The answer in almost every aircraft is the **torsion box**, the skins and front and rear spars forming a closed thin-walled tube. Remove one wall, as a careless cut-out would, and the same material becomes hundreds or thousands of times more flexible in torsion. The [[shaft-torsion|round-shaft theory]] cannot explain this; the theory of thin closed cells can.`,
    },
    {
      kind: "intuition",
      title: "Circulating round the cell",
      body: md`In a closed cell, the shear can flow all the way round, like a current in a loop. Every wall element carries the same shear flow $q$, and each contributes a twisting moment equal to $q$ times its length times its distance from the axis: added up round the cell, that is $q$ times twice the enclosed area. A big enclosed area means a small shear flow for a given torque.

In an open section the shear cannot go round. It can only circulate within the thickness of each wall: one way near one face, the other way near the other. The lever arm is a fraction of the thickness instead of the size of the section, so for the same torque the stresses are enormous and the twist much larger. This is why you can twist a slit drinking straw easily and an intact one hardly at all.`,
      question: {
        type: "choice",
        prompt: "A thin closed tube and an identical tube slit along its length carry the same small torque. Compared with the closed tube, the slit tube's wall stress is:",
        options: ["Much larger, by a factor of about 3R/t", "The same", "Smaller, because the slit relieves stress", "Larger, by a factor of 2"],
        explanation: "Closed: τ = T/(2πR²t). Open: τ = Tt/J with J = 2πRt³/3, so τ = 3T/(2πRt²). The ratio is 3R/t, about 150 for R/t = 50.",
      },
    },
    {
      kind: "formal",
      title: "Bredt–Batho theory",
      body: md`**Single cell.** In pure torsion the direct stresses do not vary along the beam, so equilibrium of a wall element gives $\partial q/\partial s = 0$: the shear flow is constant round the cell, even where the thickness changes. Its moment about any point is $\oint q\,p\,ds = q\oint p\,ds = 2Aq$, where $p$ is the perpendicular distance to the wall tangent and $A$ the area enclosed by the wall centreline. So
$$q = \frac{T}{2A},\qquad \tau = \frac{q}{t}.$$
The twist rate follows from compatibility (or from equating strain energy to the work of the torque):
$$\frac{d\theta}{dz} = \frac{1}{2AG}\oint\frac{q}{t}\,ds = \frac{T}{4A^2G}\oint\frac{ds}{t},\qquad J = \frac{4A^2}{\oint ds/t}.$$
For a thin circular tube this gives $J = 2\pi R^3t$, the thin-tube limit of the [[shaft-torsion|shaft]] result.

**Open sections.** The shear stress varies linearly through each wall's thickness and circulates within it (Saint-Venant torsion of thin strips):
$$J = \sum \frac{s\,t^3}{3},\qquad \tau_\text{max} = \frac{T\,t_\text{max}}{J},\qquad \frac{d\theta}{dz} = \frac{T}{GJ}.$$
Slitting a thin tube multiplies its compliance by $3R^2/t^2$ and its stress by $3R/t$.

**Multi-cell boxes.** Each cell $i$ has its own circulating flow $q_i$; a wall shared by cells $i$ and $j$ carries $q_i - q_j$. The torque is $T = \sum 2A_iq_i$, and compatibility requires every cell to twist at the same rate:
$$\frac{d\theta}{dz} = \frac{1}{2A_iG}\oint_i \frac{q\,ds}{t}\quad\text{for every cell } i .$$
For two cells, with $\delta_i = \oint_i ds/t$ and $\delta_{12}$ for the shared web: $(q_1\delta_1 - q_2\delta_{12})/A_1 = (q_2\delta_2 - q_1\delta_{12})/A_2$, which with the torque equation is a [[linear-systems|2 × 2 linear system]]. In practice the cells share the torque roughly in proportion to their enclosed areas, and the middle web carries little.

**Assumptions.** Thin walls, linear elastic material, a cross-section that keeps its shape (ribs see to that), and free warping. Restraining warping at a root adds direct stresses near it, most strongly in open sections.`,
    },
    {
      kind: "visualize",
      title: "Open against closed",
      simId: "open-closed-torsion",
      params: { shape: 0, size: 50, h: 150, t: 1, tw: 2, T: 20, mat: 0, split: 0.4 },
      intro: md`A thin aluminium tube of radius 50 mm and wall 1 mm carrying 20 N·m, drawn intact on the left and slit on the right. The readouts compare the shear stresses, torsion constants and twist rates of the two.`,
      prediction: {
        type: "choice",
        prompt: "How much faster does the slit tube twist than the closed one, for the same torque?",
        options: ["About 7500 times", "About 50 times", "About twice", "The same: the material has not changed"],
        explanation: "J_closed/J_open = 3(R/t)² = 3 × 50² = 7500. The closed tube twists 0.05°/m with a wall stress of 1.3 MPa; the slit one would twist 390°/m, and its wall stress, 191 MPa, is already near yield for this tiny torque.",
      },
      explore: md`Halve the wall thickness and watch the ratio quadruple. Switch to the rectangular box and check $q = T/2A$ against the readout; make the spar webs thinner and see the stress rise in them but not in the skins. Then try the two-cell box: slide the middle web from one side to the other and watch how the torque is shared between the cells and how little flow the middle web itself carries.`,
    },
    {
      kind: "worked",
      title: "Worked example: a wing box and its cut-out",
      problem: md`A single-cell aluminium box ($G = 28$ GPa) is 600 mm wide and 150 mm deep, with 2 mm skins and 3 mm spar webs. Find the shear stresses and twist rate under 20 kN·m, then compare with the same walls cut open.`,
      steps: [
        { label: "Shear flow", body: md`$A = 600\times150 = 9.0\times10^4$ mm². $q = T/2A = 20\times10^6/1.8\times10^5 = 111$ N/mm. Skins: $\tau = 111/2 = 55.6$ MPa; webs: $111/3 = 37.0$ MPa.` },
        { label: "Torsion constant", body: md`$\oint ds/t = 2\times600/2 + 2\times150/3 = 700$, so $J = 4A^2/700 = 4.63\times10^7$ mm⁴.` },
        { label: "Twist rate", body: md`$d\theta/dz = T/GJ = 20\times10^6/(28\,000\times4.63\times10^7) = 1.54\times10^{-5}$ rad/mm $= 0.88$ °/m.` },
        { label: "Cut open", body: md`If one skin panel is removed over a length, that length is an open section: $J = \sum st^3/3 = (2\times600\times2^3 + 2\times150\times3^3)/3 = 5900$ mm⁴, about 7800 times smaller.` },
        { label: "Consequence", body: md`Open, the same torque would need $\tau = Tt_\text{max}/J = 20\times10^6\times3/5900 \approx 10\,000$ MPa: impossible for any alloy. Cut-outs must be framed so that the torque has a closed path round them.` },
      ],
      takeaway: "A closed cell carries torque with q = T/2A; its stiffness 4A²/∮ds/t dwarfs the Σst³/3 of the same walls opened up.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ct-bredt-stress" },
    { kind: "independent", title: "On your own", templateIds: ["ct-twist-rate", "ct-open-closed", "ct-two-cell", "ct-torsion-box-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the Bredt–Batho results for a single closed cell, explain why an open section of the same walls is so much more flexible, and describe how two cells share a torque.",
      keyIdeas: ["q constant round a cell in pure torsion", "T = 2Aq, A = enclosed area", "dθ/dz = (T/4A²G)∮ds/t; J = 4A²/∮ds/t", "Open: J = Σst³/3, τ = Tt/J; lever arm ~ t not ~ size", "Slit tube: stiffness ratio 3(R/t)²", "Two cells: T = 2A₁q₁ + 2A₂q₂, equal twist rates; shared web carries q₁ − q₂"],
      modelAnswer: md`In pure torsion of a thin closed cell, longitudinal equilibrium of each wall element makes the shear flow $q$ the same all round, even where the thickness changes. Its moment about any point is $2Aq$, with $A$ the area enclosed by the wall centreline, so $q = T/(2A)$ and the stress is $q/t$, largest in the thinnest wall. Compatibility gives the twist rate $d\theta/dz = (T/4A^2G)\oint ds/t$, so the torsion constant is $J = 4A^2/\oint ds/t$. In an open section no flow can circulate round the section; the stress circulates within each wall's thickness, the lever arm is of order $t$, and $J = \sum st^3/3$ with $\tau = Tt/J$. For a thin tube slit along its length the stiffness falls by $3(R/t)^2$ and the stress rises by $3R/t$. In a two-cell box each cell carries its own circulating flow, the shared web carries the difference, the torque is $2A_1q_1 + 2A_2q_2$, and the flows are fixed by requiring both cells to twist at the same rate.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Under transverse shear a closed section has no free edge, so the open-section [[thin-walled-shear-flow|shear flow]] needs an extra constant flow $q_0$ round the cell, found from zero twist; that also locates the closed section's shear centre.
- Wing torsional stiffness $GJ$, with the distance between the flexural axis and the aerodynamic centre, sets the divergence speed and enters flutter calculations.
- Fuselages are large single cells: cabin pressure, bending and torsion all act on the same skin, which is why windows and doors need heavy surrounding frames.
- Helicopter rotor blades, wind-turbine blades and bicycle frames all use closed thin-walled sections for torsional stiffness.
- In finite-element models, shell elements capture these effects automatically, including warping restraint near roots and cut-outs.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ct-twist-rate", "ct-two-cell", "ct-wing-twist-transfer"], count: 3, pass: 2 / 3 },
  ],
};
