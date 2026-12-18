import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { MU0, distinct } from "./em-shared";

const md = String.raw;
const DEG = 180 / Math.PI;

export const templates: ProblemTemplate[] = [
  {
    id: "mstat-long-wire",
    conceptId: "magnetostatics",
    kind: "standard",
    difficulty: 1,
    context: "field of a long straight wire",
    generate(rng) {
      const I = rng.pick([2, 5, 12, 25, 80]);
      const rcm = rng.pick([0.5, 1, 2, 5, 10]);
      const r = rcm / 100;
      const ans = ((MU0 * I) / (2 * Math.PI * r)) * 1e6;
      return {
        prompt: md`A long straight wire carries a steady ${I} A. What is the magnetic field ${rcm} cm from it, in microtesla?`,
        answerLabel: "B =",
        answer: { type: "numeric", value: ans, unit: "uT", relTol: 0.005 },
        hints: [md`Ampère's law around a circle of radius $r$ centred on the wire: $B\cdot2\pi r = \mu_0 I$.`, md`$\mu_0 = 1.2566\times10^{-6}$ N/A², and $r$ in metres.`],
        solution: [
          md`By symmetry $\mathbf B$ circles the wire with the same magnitude everywhere on a circle around it, so $\oint\mathbf B\cdot d\boldsymbol\ell = B\cdot2\pi r = \mu_0 I$.`,
          md`$B = \dfrac{\mu_0 I}{2\pi r} = \dfrac{1.2566\times10^{-6}\times${I}}{2\pi\times${fmt(r, 3)}} = ${fmt(ans, 4)}$ μT.`,
          "For comparison, the Earth's field at the surface is 25–65 μT.",
        ],
        misconceptions: distinct(ans, [
          { value: ((MU0 * I) / (2 * r)) * 1e6, errorType: "conceptual", message: "μ0I/(2R) is the field at the centre of a circular loop. A long straight wire gives μ0I/(2πr)." },
          { value: ((MU0 * I) / (4 * Math.PI * r)) * 1e6, errorType: "algebraic", message: "The Amperian circle has circumference 2πr: B = μ0I/(2πr)." },
          { value: ((MU0 * I) / (2 * Math.PI * rcm)) * 1e6, errorType: "unit", message: "Convert r to metres." },
        ]),
      };
    },
  },
  {
    id: "mstat-loop-axis",
    conceptId: "magnetostatics",
    kind: "standard",
    difficulty: 2,
    context: "Biot–Savart field of a circular coil",
    generate(rng) {
      const N = rng.pick([1, 10, 50, 200]);
      const Rcm = rng.pick([2, 5, 10, 15]);
      const I = rng.pick([0.5, 1, 2, 5]);
      const zf = rng.pick([0, 0, 0.5, 1, 2]);
      const zcm = zf * Rcm;
      const R = Rcm / 100;
      const z = zcm / 100;
      const ans = ((MU0 * N * I * R * R) / (2 * (R * R + z * z) ** 1.5)) * 1e6;
      const where = zcm === 0 ? "at its centre" : md`on its axis, ${fmt(zcm, 3)} cm from its centre`;
      return {
        prompt: md`A flat circular coil of ${N} turn${N > 1 ? "s" : ""} and radius ${Rcm} cm carries ${I} A. What is the magnetic field ${where}, in microtesla?`,
        answerLabel: "B =",
        answer: { type: "numeric", value: ans, unit: "uT", relTol: 0.005 },
        hints: [
          md`Biot–Savart: every element $d\boldsymbol\ell$ of the loop is the same distance $\sqrt{R^2+z^2}$ from an axial point, and the off-axis components cancel in pairs.`,
          md`$B = \dfrac{\mu_0 N I R^2}{2(R^2+z^2)^{3/2}}$, which at the centre is $\mu_0NI/(2R)$.`,
        ],
        solution: [
          md`Each element contributes $dB = \dfrac{\mu_0 I\,d\ell}{4\pi(R^2+z^2)}$; only the axial part, a fraction $R/\sqrt{R^2+z^2}$, survives. Integrating $d\ell$ around the loop gives $2\pi R$, so $B = \dfrac{\mu_0NIR^2}{2(R^2+z^2)^{3/2}}$ for $N$ turns.`,
          md`$B = \dfrac{1.2566\times10^{-6}\times${N}\times${I}\times${fmt(R, 3)}^2}{2(${fmt(R, 3)}^2 + ${fmt(z, 3)}^2)^{3/2}} = ${fmt(ans, 4)}$ μT.`,
          "Ampère's law can't give this: no Amperian loop has a constant B along it. Biot–Savart always works, at the cost of an integral.",
        ],
        misconceptions: distinct(ans, [
          { value: ((MU0 * N * I) / (2 * Math.PI * Math.hypot(R, z))) * 1e6, errorType: "conceptual", message: "That is the field of a long straight wire. A loop's field at its centre is μ0NI/(2R), larger by a factor of π." },
          { value: ((MU0 * I * R * R) / (2 * (R * R + z * z) ** 1.5)) * 1e6, errorType: "assumption", message: `Each of the ${N} turns contributes the same field: multiply by N.` },
          { value: ((MU0 * N * I) / (2 * R)) * 1e6, errorType: "conceptual", message: "μ0NI/(2R) is the field at the centre. Along the axis it falls as R³/(R² + z²)^(3/2): one factor from the inverse square, one from taking only the axial component." },
        ]),
      };
    },
  },
  {
    id: "mstat-solenoid",
    conceptId: "magnetostatics",
    kind: "standard",
    difficulty: 2,
    context: "field inside a long solenoid",
    generate(rng) {
      const N = rng.pick([200, 400, 800, 1500]);
      const Lcm = rng.pick([10, 20, 30, 50]);
      const n = N / (Lcm / 100);
      if (rng.next() < 0.5) {
        const I = rng.pick([0.5, 1.5, 3, 6]);
        const ans = MU0 * n * I * 1000;
        return {
          prompt: md`A long solenoid, ${Lcm} cm long, has ${N} turns of wire carrying ${I} A. What is the magnetic field well inside it, away from the ends, in millitesla?`,
          answerLabel: "B =",
          answer: { type: "numeric", value: ans, unit: "mT", relTol: 0.005 },
          hints: [md`Ampère's law around a rectangle with one side inside the solenoid (length $\ell$) and one outside, where $B \approx 0$: $B\ell = \mu_0 n\ell I$.`, md`$n$ is turns per metre: $${N}/${fmt(Lcm / 100, 2)}$ m.`],
          solution: [md`$n = ${N}/${fmt(Lcm / 100, 2)} = ${fmt(n, 4)}$ turns/m.`, md`$B = \mu_0nI = 1.2566\times10^{-6}\times${fmt(n, 4)}\times${I} = ${fmt(ans, 4)}$ mT, uniform across the cross-section.`],
          misconceptions: distinct(ans, [
            { value: MU0 * N * I * 1000, errorType: "conceptual", message: "Use turns per unit length, n = N/L, not the total number of turns." },
            { value: MU0 * (N / Lcm) * I * 1000, errorType: "unit", message: "n must be in turns per metre: divide N by the length in metres." },
          ]),
        };
      }
      const Bmt = rng.pick([5, 10, 20, 50]);
      const ans = (Bmt / 1000) / (MU0 * n);
      return {
        prompt: md`A solenoid ${Lcm} cm long is wound with ${N} turns. What current gives a field of ${Bmt} mT in its middle?`,
        answerLabel: "I =",
        answer: { type: "numeric", value: ans, unit: "A", relTol: 0.005 },
        hints: [md`Inside a long solenoid $B = \mu_0 nI$ with $n = N/L$.`],
        solution: [md`$n = ${N}/${fmt(Lcm / 100, 2)} = ${fmt(n, 4)}$ turns/m.`, md`$I = B/(\mu_0 n) = ${fmt(Bmt / 1000, 3)}/(1.2566\times10^{-6}\times${fmt(n, 4)}) = ${fmt(ans, 4)}$ A.`, "Real coils need iron cores or superconductors for fields much above a few tenths of a tesla: the current otherwise gets too large."],
        misconceptions: distinct(ans, [
          { value: (Bmt / 1000) / (MU0 * N), errorType: "conceptual", message: "Use turns per unit length, n = N/L, not the total number of turns." },
          { value: (Bmt / 1000) / (MU0 * (N / Lcm)), errorType: "unit", message: "n must be in turns per metre." },
        ]),
      };
    },
  },
  {
    id: "mstat-parallel-force",
    conceptId: "magnetostatics",
    kind: "standard",
    difficulty: 2,
    context: "force between parallel currents",
    generate(rng) {
      const I1 = rng.pick([10, 50, 200, 1000]);
      const I2 = rng.pick([5, 20, 100, 500]);
      const dcm = rng.pick([1, 2, 5, 20]);
      const same = rng.next() < 0.5;
      const d = dcm / 100;
      const ans = ((MU0 * I1 * I2) / (2 * Math.PI * d)) * 1000;
      return {
        prompt: md`Two long parallel conductors ${dcm} cm apart carry ${I1} A and ${I2} A in ${same ? "the same direction" : "opposite directions"}. What is the magnitude of the force per metre of length on each, in mN/m? Does it pull them together or push them apart?`,
        answerLabel: "F/L =",
        answer: { type: "numeric", value: ans, unit: "mN/m", relTol: 0.005 },
        hints: [md`Wire 1's field at wire 2 is $B_1 = \mu_0I_1/(2\pi d)$; the force per length on wire 2 is $I_2B_1$.`, md`For the direction, use $\mathbf F = I\mathbf L\times\mathbf B$ with the right-hand rule.`],
        solution: [
          md`$F/L = \dfrac{\mu_0I_1I_2}{2\pi d} = \dfrac{1.2566\times10^{-6}\times${I1}\times${I2}}{2\pi\times${fmt(d, 2)}} = ${fmt(ans, 4)}$ mN/m, the same on both (Newton's third law).`,
          same ? "Currents in the same direction attract, so the wires are pulled together." : "Currents in opposite directions repel, so the wires are pushed apart.",
          "Until 2019 the ampere was defined by this force: 2 × 10⁻⁷ N per metre between two wires 1 m apart carrying 1 A.",
        ],
        misconceptions: distinct(ans, [
          { value: ((MU0 * I1 * I2) / d) * 1000, errorType: "algebraic", message: "The field of a long wire is μ0I/(2πr): don't drop the 2π." },
          { value: ((MU0 * I1 * I2) / (2 * Math.PI * dcm)) * 1000, errorType: "unit", message: "Convert d to metres." },
          { value: ((MU0 * I1 * I2) / (2 * Math.PI * d * d)) * 1000, errorType: "conceptual", message: "A long wire's field falls as 1/d, not 1/d²." },
        ]),
      };
    },
  },
  {
    id: "mstat-thick-wire",
    conceptId: "magnetostatics",
    kind: "standard",
    difficulty: 3,
    context: "Ampère's law inside a thick conductor",
    generate(rng) {
      const amm = rng.pick([2, 4, 5, 10]);
      const I = rng.pick([20, 50, 100, 400]);
      const inside = rng.next() < 0.6;
      const rmm = inside ? rng.pick([0.25, 0.5, 0.8]) * amm : rng.pick([1.5, 2, 4]) * amm;
      const a = amm / 1000;
      const r = rmm / 1000;
      const ans = (inside ? (MU0 * I * r) / (2 * Math.PI * a * a) : (MU0 * I) / (2 * Math.PI * r)) * 1000;
      return {
        prompt: md`A straight copper bar of circular cross-section, radius ${amm} mm, carries ${I} A spread uniformly over its cross-section. What is the magnetic field ${fmt(rmm, 3)} mm from its axis, in millitesla?`,
        answerLabel: "B =",
        answer: { type: "numeric", value: ans, unit: "mT", relTol: 0.005 },
        hints: [md`Ampère's law around a circle of radius $r$: $B\cdot2\pi r = \mu_0 I_{\text{enc}}$.`, inside ? md`Inside, the enclosed current is the fraction $(r/a)^2$ of the total.` : md`Outside, all the current is enclosed.`],
        solution: inside
          ? [md`$I_{\text{enc}} = I(r/a)^2$, so $B = \dfrac{\mu_0 I r}{2\pi a^2}$.`, md`$B = 1.2566\times10^{-6}\times${I}\times${fmt(r, 3)}/(2\pi\times${fmt(a, 3)}^2) = ${fmt(ans, 4)}$ mT.`, "Inside, B grows linearly with r, peaks at the surface and then falls as 1/r outside: the magnetic twin of the uniformly charged ball."]
          : [md`All the current is enclosed: $B = \dfrac{\mu_0I}{2\pi r} = 1.2566\times10^{-6}\times${I}/(2\pi\times${fmt(r, 3)}) = ${fmt(ans, 4)}$ mT.`, "Outside a round conductor the field is the same as if all the current ran along the axis."],
        misconceptions: distinct(
          ans,
          inside
            ? [
                { value: ((MU0 * I) / (2 * Math.PI * r)) * 1000, errorType: "conceptual", message: "Inside the bar, the Amperian circle encloses only the fraction (r/a)² of the current." },
                { value: ((MU0 * I) / (2 * Math.PI * a)) * 1000, errorType: "conceptual", message: "That is the field at the surface. Inside, B = μ0Ir/(2πa²)." },
                { value: ((MU0 * I * (r / a)) / (2 * Math.PI * r)) * 1000, errorType: "algebraic", message: "The enclosed current scales with the enclosed area, (r/a)², not with r/a." },
              ]
            : [
                { value: ((MU0 * I * r) / (2 * Math.PI * a * a)) * 1000, errorType: "conceptual", message: "μ0Ir/(2πa²) applies inside the bar only. Outside, all the current is enclosed." },
                { value: ((MU0 * I) / (2 * Math.PI * a)) * 1000, errorType: "conceptual", message: "Use the distance to the point, r, not the bar's radius." },
              ],
        ),
      };
    },
  },
  {
    id: "mstat-two-wires",
    conceptId: "magnetostatics",
    kind: "standard",
    difficulty: 3,
    context: "superposing the fields of two wires",
    generate(rng) {
      const I1 = rng.pick([10, 20, 30]);
      const I2 = rng.pick([5, 15, 40]);
      const dcm = rng.pick([4, 6, 10]);
      const same = rng.next() < 0.5;
      const h = dcm / 200; // half-separation, m
      const B1 = (MU0 * I1) / (2 * Math.PI * h);
      const B2 = (MU0 * I2) / (2 * Math.PI * h);
      const ans = Math.abs(same ? B1 - B2 : B1 + B2) * 1e6;
      return {
        prompt: md`Two long parallel wires ${dcm} cm apart carry ${I1} A and ${I2} A in ${same ? "the same direction" : "opposite directions"}. What is the magnitude of the magnetic field midway between them, in microtesla?`,
        answerLabel: "B =",
        answer: { type: "numeric", value: ans, unit: "uT", relTol: 0.005 },
        hints: [md`Each wire gives $\mu_0I/(2\pi r)$ with $r = ${fmt(dcm / 2, 3)}$ cm.`, md`Use the right-hand rule at the midpoint: do the two fields point the same way there, or opposite ways?`],
        solution: [
          md`At ${fmt(h * 100, 3)} cm: $B_1 = ${fmt(B1 * 1e6, 4)}$ μT and $B_2 = ${fmt(B2 * 1e6, 4)}$ μT.`,
          same
            ? md`With currents in the same direction, the fields circle each wire the same way, so between the wires they point in opposite directions: $B = |B_1 - B_2| = ${fmt(ans, 4)}$ μT.`
            : md`With opposite currents the fields point the same way between the wires and add: $B = B_1 + B_2 = ${fmt(ans, 4)}$ μT.`,
          "This is why the two conductors of a cable carry opposite currents side by side: outside the pair their fields nearly cancel.",
        ],
        misconceptions: distinct(ans, [
          same
            ? { value: (B1 + B2) * 1e6, errorType: "sign", message: "Between two wires with parallel currents, their fields point in opposite directions and partly cancel." }
            : { value: Math.abs(B1 - B2) * 1e6, errorType: "sign", message: "Between two wires with opposite currents, their fields point the same way and add." },
          { value: (Math.abs(same ? B1 - B2 : B1 + B2) / 2) * 1e6, errorType: "conceptual", message: "The midpoint is half the separation from each wire: use r = d/2." },
        ]),
      };
    },
  },
  {
    id: "mstat-square-loop",
    conceptId: "magnetostatics",
    kind: "standard",
    difficulty: 4,
    context: "Biot–Savart for straight segments",
    generate(rng) {
      const acm = rng.pick([4, 5, 8, 10, 20]);
      const I = rng.pick([1, 2, 5, 10]);
      const a = acm / 100;
      const ans = ((2 * Math.SQRT2 * MU0 * I) / (Math.PI * a)) * 1e6;
      return {
        prompt: md`A square loop of wire with sides of ${acm} cm carries ${I} A. What is the magnetic field at its centre, in microtesla? (A straight segment gives $B = \dfrac{\mu_0I}{4\pi d}(\sin\theta_1+\sin\theta_2)$ at perpendicular distance $d$, where $\theta_1$ and $\theta_2$ are the angles its ends make with the perpendicular.)`,
        answerLabel: "B =",
        answer: { type: "numeric", value: ans, unit: "uT", relTol: 0.005 },
        hints: [md`The centre is $d = a/2$ from each side, and each end of a side is seen at 45° from the perpendicular.`, md`All four sides give fields in the same direction (perpendicular to the loop), so add them.`],
        solution: [
          md`One side: $B_1 = \dfrac{\mu_0I}{4\pi(a/2)}(2\sin45°) = \dfrac{\sqrt2\,\mu_0I}{2\pi a}$.`,
          md`Four sides: $B = \dfrac{2\sqrt2\,\mu_0I}{\pi a} = \dfrac{2\sqrt2\times1.2566\times10^{-6}\times${I}}{\pi\times${fmt(a, 3)}} = ${fmt(ans, 4)}$ μT.`,
          md`The circle inscribed in the square (diameter $a$) would give $\mu_0I/a$, about 11% more: all of its wire is as close to the centre as the midpoints of the square's sides, while the square's corners are farther away.`,
        ],
        misconceptions: distinct(ans, [
          { value: ((4 * MU0 * I) / (2 * Math.PI * (a / 2))) * 1e6, errorType: "assumption", message: "μ0I/(2πd) is for an infinitely long wire. A finite side contributes only (μ0I/4πd)(sin θ1 + sin θ2) = √2 μ0I/(4πd)." },
          { value: ((MU0 * I) / a) * 1e6, errorType: "conceptual", message: "μ0I/(2R) is the circular-loop result. Treat the square as four straight segments." },
          { value: ((Math.SQRT2 * MU0 * I) / (2 * Math.PI * a)) * 1e6, errorType: "arithmetic", message: "That is one side. All four sides add in the same direction." },
        ]),
      };
    },
  },
  {
    id: "mstat-concept",
    conceptId: "magnetostatics",
    kind: "conceptual",
    difficulty: 2,
    context: "when Ampère's law helps",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Ampère's law, ∮B·dℓ = μ0I_enc, is true for every closed loop. Why can't you use it to find the field at the centre of a single circular current loop?",
          options: [
            "No Amperian path has B constant and tangent along it, so B can't be pulled out of the integral",
            "Ampère's law only applies to straight wires",
            "The enclosed current is zero",
            "The loop's field is zero at its centre",
          ],
          fb: [
            "Right. The law is true but only gives an integral. It yields B only with enough symmetry: infinite wires, solenoids, toroids, sheets. For a single loop you need Biot–Savart.",
            "It applies to any steady current; it just isn't always useful.",
            "A path threading the loop encloses its current once.",
            "The field at the centre is μ0I/(2R), not zero.",
          ],
        },
        {
          prompt: "Inside a long ideal solenoid, how does the field vary across the cross-section?",
          options: ["It is uniform: the same on the axis and near the windings", "It is strongest on the axis", "It is strongest near the windings", "It falls as 1/r from the axis"],
          fb: [
            "Right. A rectangular Amperian loop with one side inside gives Bℓ = μ0nIℓ wherever that side sits, so B = μ0nI everywhere inside.",
            "That's true of a single loop, not of a long solenoid.",
            "Ampère's law with the inside edge at different radii gives the same B each time.",
            "That's the field outside a straight wire.",
          ],
        },
        {
          prompt: "Two long parallel wires carry currents in the same direction. They:",
          options: ["Attract each other", "Repel each other", "Feel no force: magnetic forces act only on moving charges", "Twist to become perpendicular"],
          fb: [
            "Right. Each wire's field at the other, crossed with its current, points toward the first wire: parallel currents attract, opposite currents repel (the reverse of like charges).",
            "Opposite currents repel; parallel currents attract.",
            "The currents are moving charges; that's exactly what the field acts on.",
            "The force is along the line joining them, with no torque for parallel wires.",
          ],
        },
        {
          prompt: "Why do magnetic field lines never start or end, unlike electric field lines?",
          options: ["There are no magnetic charges: ∇·B = 0", "Magnetic fields are always weaker", "Field lines are only a drawing convention", "They do end, on the poles of magnets"],
          fb: [
            "Right. No magnetic monopole has ever been found, so the flux of B through any closed surface is zero and every field line closes on itself.",
            "Strength has nothing to do with it.",
            "The lines are a picture, but whether they can end reflects a real law, ∇·B = 0.",
            "Inside a bar magnet the lines continue from the south pole back to the north pole and close.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Ampère's law is always true but only useful when symmetry makes B constant along the path."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "mstat-oersted-compass",
    conceptId: "magnetostatics",
    kind: "transfer",
    difficulty: 3,
    context: "Ørsted's experiment: a compass under a wire",
    alsoExercises: ["trigonometry"],
    generate(rng) {
      const I = rng.pick([2, 5, 10, 20]);
      const hcm = rng.pick([2, 3, 5, 8]);
      const BE = rng.pick([15, 18, 20, 25]);
      const Bw = (MU0 * I) / (2 * Math.PI * (hcm / 100));
      const ans = Math.atan(Bw / (BE * 1e-6)) * DEG;
      return {
        prompt: md`A compass sits on a bench where the horizontal component of the Earth's field is ${BE} μT, pointing north. A long straight wire runs north–south ${hcm} cm directly above the compass and carries ${I} A. By what angle does the needle swing away from north?`,
        answerLabel: "θ =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [md`Under the wire, its field is horizontal and east–west: $B_w = \mu_0I/(2\pi h)$.`, md`The needle lines up with the vector sum of $B_w$ (east–west) and the Earth's $B_E$ (north): $\tan\theta = B_w/B_E$.`],
        solution: [
          md`$B_w = \dfrac{1.2566\times10^{-6}\times${I}}{2\pi\times${fmt(hcm / 100, 2)}} = ${fmt(Bw * 1e6, 4)}$ μT, perpendicular to north.`,
          md`$\theta = \arctan(B_w/B_E) = \arctan(${fmt(Bw * 1e6, 4)}/${BE}) = ${fmt(ans, 4)}°$.`,
          "This is how Ørsted discovered in 1820 that currents make magnetic fields. The vertical part of the Earth's field doesn't turn a compass that can only rotate horizontally.",
        ],
        misconceptions: distinct(ans, [
          { value: Math.atan((BE * 1e-6) / Bw) * DEG, errorType: "algebraic", message: "θ is measured from north, so tan θ = B_wire/B_Earth, not the inverse." },
          { value: Math.atan(((MU0 * I) / (2 * Math.PI * hcm)) / (BE * 1e-6)) * DEG, errorType: "unit", message: "Convert the height to metres before computing the wire's field." },
          { value: Math.asin(Math.min(1, Bw / (BE * 1e-6))) * DEG, errorType: "conceptual", message: "The two fields are perpendicular, so the angle comes from tan θ = B_wire/B_Earth; sin would need the resultant in the denominator." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "magnetostatics",
  minutes: 50,
  objective: "Find the magnetic fields of steady currents with the Biot–Savart law and, where symmetry allows, Ampère's law: wires, loops, solenoids and thick conductors, and the force between parallel currents.",
  stages: [
    {
      kind: "motivation",
      title: "Where magnetic fields come from",
      body: md`The previous course started with the magnetic field already there and asked what it does to moving charges. This lesson asks where it comes from. Every electromagnet, MRI scanner, loudspeaker, relay, particle-accelerator magnet and the coils that read a hard disk are designed with two tools: the **Biot–Savart law**, which builds the field of any current piece by piece, and **Ampère's law**, which gives the answer in one line when the geometry is symmetric enough. The same laws explain why the two wires of a cable are run side by side and why busbars in a substation are braced against each other.`,
    },
    {
      kind: "intuition",
      title: "Currents are wrapped in field lines",
      body: md`A steady current makes a magnetic field that curls around it: grip the wire with your right thumb along the current and your fingers show the field's direction. The field of a long wire falls off as $1/r$, like the electric field of a line charge.

Bend the wire into a loop and the curls from every part of it reinforce in the middle, giving a field through the loop like that of a short bar magnet. Stack many loops into a **solenoid** and the fields inside add to a strong, nearly uniform field along the axis, while outside they almost cancel.

Ampère's law is a bookkeeping rule: go around any closed path adding up the component of $\mathbf B$ along the path, and the total is $\mu_0$ times the current threading the path. When symmetry makes $B$ the same all along a well-chosen path, that sum is just $B$ times a length.`,
      question: {
        type: "choice",
        prompt: "You walk in a circle around a long straight wire, then in a square around it, both enclosing the wire once. The sum of B·dℓ around each path:",
        options: ["Is the same, μ0I, for both", "Is larger around the circle because it's closer", "Is zero for the square because B isn't along its sides", "Depends on the size of each path"],
        explanation: "Ampère's law: ∮B·dℓ depends only on the current threading the path. Only on the circle is B constant and tangent, which is why the circle is the useful choice.",
      },
    },
    {
      kind: "formal",
      title: "Biot–Savart, Ampère and the standard fields",
      body: md`**Biot–Savart law.** A steady current $I$ in a wire element $d\boldsymbol\ell$ contributes, at displacement $\mathbf r$ from the element,
$$d\mathbf B = \frac{\mu_0}{4\pi}\,\frac{I\,d\boldsymbol\ell\times\hat{\mathbf r}}{r^2},\qquad \mu_0 = 1.256\,637\,061\,27\times10^{-6}\ \text{N/A}^2\ (\text{CODATA 2022}).$$
Since the 2019 SI redefinition $\mu_0$ is measured rather than defined as $4\pi\times10^{-7}$; the two differ by about one part in $10^{10}$, which never matters here. The law is the magnetic analogue of Coulomb's law, with a [[cross-product]] making the field perpendicular to both the current and $\mathbf r$.

**Ampère's law** (steady currents):
$$\oint_C\mathbf B\cdot d\boldsymbol\ell = \mu_0I_{\text{enc}},\qquad \nabla\times\mathbf B = \mu_0\mathbf J,$$
the differential form following from Stokes' theorem: current density is the source of [[curl]] in $\mathbf B$. Its partner $\nabla\cdot\mathbf B = 0$ says field lines close on themselves.

**Using it.** Ampère's law gives $B$ only when symmetry makes $\mathbf B$ constant in magnitude and tangent (or perpendicular) along a path: infinite straight wires, cylindrical conductors, solenoids, toroids and current sheets. Otherwise use Biot–Savart.

| Source | Field |
|---|---|
| Long straight wire, distance $r$ | $B = \dfrac{\mu_0I}{2\pi r}$, circling the wire |
| Round conductor of radius $a$, uniform current, inside | $B = \dfrac{\mu_0Ir}{2\pi a^2}$ |
| Straight segment, perpendicular distance $d$ | $B = \dfrac{\mu_0I}{4\pi d}(\sin\theta_1 + \sin\theta_2)$ |
| Circular loop of $N$ turns, on axis at $z$ | $B = \dfrac{\mu_0NIR^2}{2(R^2+z^2)^{3/2}}$, which is $\dfrac{\mu_0NI}{2R}$ at the centre |
| Long solenoid, $n$ turns per metre | $B = \mu_0nI$ inside, uniform; $\approx 0$ outside |
| Toroid of $N$ turns, radius $r$ inside the windings | $B = \dfrac{\mu_0NI}{2\pi r}$ |

**Force between parallel currents** $I_1$, $I_2$ a distance $d$ apart: each feels
$$\frac{F}{L} = \frac{\mu_0I_1I_2}{2\pi d},$$
attractive for parallel currents and repulsive for opposite ones.

**Assumptions.** Steady (DC) currents in vacuum or non-magnetic materials; "long" means long compared with the distances involved. Iron cores multiply the field by a large and field-dependent relative permeability; time-varying currents need the displacement-current term of [[maxwell-equations]].`,
    },
    {
      kind: "visualize",
      title: "Magnetic-field explorer",
      simId: "magnetostatics-field-explorer",
      params: { src: 2, I: 2, len: 30, probeX: 0, probeY: 0 },
      intro: md`Field lines of a long wire (seen end-on), a single loop, or a finite solenoid (both cut through their axis). The loop and solenoid fields are computed exactly from the Biot–Savart law (elliptic integrals for each turn). Drag the probe to read $\mathbf B$ and compare it with the ideal formula: $\mu_0I/(2\pi r)$, the on-axis loop formula, or the infinite-solenoid $\mu_0nI$.`,
      prediction: {
        type: "choice",
        prompt: "A 30 cm solenoid with 600 turns carries 2 A. At the centre of one of its ends, compared with its middle, the field is about:",
        options: ["Half as large", "The same: the field inside a solenoid is uniform", "Zero", "Twice as large"],
        explanation: "At the end you have only the half of the solenoid that lies on one side, so the field is about μ0nI/2. Ampère's 'uniform field' holds well inside, away from the ends.",
      },
      explore: md`Move the probe along the solenoid's axis and watch $B$ hold near $\mu_0nI$ in the middle and fall to half at the ends. Shorten the solenoid until it is a fat coil: the uniform region disappears and Ampère's law no longer describes it. Switch to the wire and check that doubling $r$ halves $B$. On the loop, compare the probe on the axis with the on-axis formula, then move it off the axis, where no simple formula applies.`,
    },
    {
      kind: "worked",
      title: "Worked example: how good is the ideal solenoid?",
      problem: md`A solenoid 30 cm long and 2.0 cm in radius has 600 turns carrying 2.0 A. Find the field in its middle from Ampère's law, compare it with the exact on-axis field there and at one end, and compare with a single loop of the same radius and current.`,
      steps: [
        { label: "Ampère's law", body: md`$n = 600/0.30 = 2000$ turns/m, so $B = \mu_0nI = 1.2566\times10^{-6}\times2000\times2.0 = 5.03$ mT.` },
        { label: "Exact, at the middle", body: md`Summing the loop formula over the winding gives, on the axis at the centre, $B = \mu_0nI\,\dfrac{L/2}{\sqrt{(L/2)^2+R^2}} = 5.03\times\dfrac{0.15}{0.1513} = 4.98$ mT: within 1% of the ideal value.` },
        { label: "Exact, at an end", body: md`At the centre of an end face, $B = \dfrac{\mu_0nI}{2}\,\dfrac{L}{\sqrt{L^2+R^2}} = 2.51$ mT: half the middle value, because only half the solenoid surrounds the point.` },
        { label: "One loop", body: md`A single loop of radius 2.0 cm with 2.0 A gives $\mu_0I/(2R) = 62.8$ μT at its centre: 80 times weaker. Packing 2000 turns per metre is what makes the solenoid strong.` },
      ],
      takeaway: "Ampère's law gives the answer in one line when the symmetry is nearly perfect; Biot–Savart tells you how nearly perfect it is.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "mstat-long-wire" },
    { kind: "independent", title: "On your own", templateIds: ["mstat-loop-axis", "mstat-solenoid", "mstat-parallel-force", "mstat-thick-wire", "mstat-two-wires", "mstat-square-loop", "mstat-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the Biot–Savart law and Ampère's law, explain when Ampère's law can give the field, derive the fields of a long wire and a long solenoid, and give the force between parallel currents.",
      keyIdeas: [
        "dB = (μ0/4π) I dℓ × r̂ / r²: works for any steady current",
        "∮B·dℓ = μ0 I_enc; ∇×B = μ0 J; always true, useful only with symmetry",
        "Wire μ0I/(2πr); loop centre μ0I/(2R); solenoid μ0nI",
        "Parallel currents attract with F/L = μ0I1I2/(2πd)",
        "∇·B = 0: field lines close",
      ],
      modelAnswer: md`The Biot–Savart law adds up contributions $d\mathbf B = (\mu_0/4\pi)I\,d\boldsymbol\ell\times\hat{\mathbf r}/r^2$ from every element of a steady current and always works, though the integral can be hard. Ampère's law says the circulation $\oint\mathbf B\cdot d\boldsymbol\ell$ around any loop is $\mu_0$ times the current threading it (locally, $\nabla\times\mathbf B = \mu_0\mathbf J$). It is always true but gives $B$ only when symmetry makes $B$ constant and tangent along a path. Around a long wire that path is a circle, giving $B = \mu_0I/2\pi r$; for a long solenoid it is a rectangle with one side inside, giving $B = \mu_0nI$, uniform inside. A loop's field at its centre, from Biot–Savart, is $\mu_0I/2R$. One wire's field acting on another's current gives a force per length $\mu_0I_1I_2/2\pi d$, attractive for parallel currents.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Ampère's law fails for currents that change in time: a charging capacitor breaks it. Fixing it with the displacement current completes [[maxwell-equations]].
- Inductance, the property that sets the resonant frequency of every [[ac-circuits|AC circuit]], is the solenoid field's flux per unit current: $L = \mu_0n^2A\ell$ for a long solenoid.
- [[magnetism-induction|Induction]] in transformers and motors uses these fields: the coil designs come straight from the solenoid and toroid results.
- The Biot–Savart law has an exact twin in fluid dynamics: the velocity induced by a line vortex, with [[vorticity]] in place of current. Wing-tip vortices and the [[finite-wings|lifting-line theory]] of wings are computed with it.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["mstat-loop-axis", "mstat-thick-wire", "mstat-oersted-compass"], count: 3, pass: 2 / 3 },
  ],
};
