import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { EPS0, K_E, distinct } from "./em-shared";

const md = String.raw;
const R_EARTH = 6.371e6; // m, mean radius

export const templates: ProblemTemplate[] = [
  {
    id: "gauss-flux-enclosed",
    conceptId: "gauss-law",
    kind: "standard",
    difficulty: 1,
    context: "net flux through a closed surface",
    generate(rng) {
      const q1 = rng.pick([2, 3, 5, 8, 12]);
      const q2 = -rng.pick([1, 4, 6, 9]);
      const q3 = rng.pick([-7, -3, 4, 10]);
      const surface = rng.pick(["a closed cardboard box", "an inflated balloon", "an imaginary sphere of radius 30 cm"]);
      const enc = (q1 + q2) * 1e-9;
      const ans = enc / EPS0;
      return {
        prompt: md`Point charges of $${q1}$ nC and $${q2}$ nC sit inside ${surface}; a third charge of $${q3}$ nC sits just outside it. What is the net electric flux outward through the closed surface?`,
        answerLabel: "Φ_E =",
        answer: { type: "numeric", value: ans, unit: "N m^2 / C", relTol: 0.005 },
        hints: [md`Gauss's law: $\oint\mathbf E\cdot d\mathbf A = Q_{\text{enc}}/\varepsilon_0$. Only the charge *inside* counts, with its sign.`, md`$Q_{\text{enc}} = (${q1}) + (${q2})$ nC; $\varepsilon_0 = 8.854\times10^{-12}$ C²/(N m²).`],
        solution: [
          md`$Q_{\text{enc}} = ${q1} + (${q2}) = ${q1 + q2}$ nC. The outside charge sends as many field lines in as out, so it adds nothing to the *net* flux.`,
          md`$\Phi_E = Q_{\text{enc}}/\varepsilon_0 = ${q1 + q2}\times10^{-9}/8.854\times10^{-12} = ${fmt(ans, 4)}$ N m²/C (equivalently V m).`,
          "The shape and size of the surface do not matter, nor where inside it the charges sit.",
        ],
        misconceptions: distinct(ans, [
          { value: ((q1 + q2 + q3) * 1e-9) / EPS0, errorType: "conceptual", message: "A charge outside the surface changes the field on it, but every line that enters also leaves: its net flux is zero. Count only the enclosed charge." },
          { value: ((Math.abs(q1) + Math.abs(q2)) * 1e-9) / EPS0, errorType: "sign", message: "Charges enter with their signs: the negative charge's field lines point inward and cancel part of the positive charge's outward flux." },
          { value: enc * K_E, errorType: "algebraic", message: "That is Q/(4πε0), the Coulomb constant times Q. The flux through a whole closed surface is Q/ε0: the 4π is the solid angle of the full sphere." },
        ]),
      };
    },
  },
  {
    id: "gauss-sphere-field",
    conceptId: "gauss-law",
    kind: "standard",
    difficulty: 2,
    context: "field of a uniformly charged ball",
    generate(rng) {
      const Rcm = rng.pick([4, 5, 8, 10]);
      const Q = rng.pick([5, 12, 20, 40]);
      const inside = rng.next() < 0.5;
      const rcm = inside ? rng.pick([0.25, 0.4, 0.6, 0.75]) * Rcm : rng.pick([1.5, 2, 3]) * Rcm;
      const R = Rcm / 100;
      const r = rcm / 100;
      const kQ = K_E * Q * 1e-9;
      const ans = (inside ? (kQ * r) / R ** 3 : kQ / r ** 2) / 1000;
      return {
        prompt: md`A solid insulating ball of radius ${Rcm} cm carries ${Q} nC spread uniformly through its volume. What is the magnitude of the electric field ${fmt(rcm, 3)} cm from its centre, in kN/C?`,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "kN/C", relTol: 0.005 },
        hints: [
          md`Use a spherical Gaussian surface of radius $r$ concentric with the ball: by symmetry $E$ is radial and the same everywhere on it, so $\oint\mathbf E\cdot d\mathbf A = E\,4\pi r^2$.`,
          inside ? md`The point is inside the ball. The enclosed charge is only the fraction $(r/R)^3$ of $Q$.` : md`The point is outside the ball, so the whole charge is enclosed.`,
        ],
        solution: inside
          ? [
              md`Inside: $Q_{\text{enc}} = Q\,(r/R)^3$, so $E\,4\pi r^2 = Q r^3/(\varepsilon_0 R^3)$ and $E = \dfrac{kQr}{R^3}$.`,
              md`$E = 8.988\times10^{9}\times${Q}\times10^{-9}\times${fmt(r, 3)}/${fmt(R, 3)}^3 = ${fmt(ans * 1000, 4)}$ N/C $= ${fmt(ans, 4)}$ kN/C.`,
              "Inside a uniform ball the field grows linearly from zero at the centre to its maximum at the surface.",
            ]
          : [
              md`Outside: all of $Q$ is enclosed, so $E\,4\pi r^2 = Q/\varepsilon_0$ and $E = kQ/r^2$, as if the charge were a point at the centre.`,
              md`$E = 8.988\times10^{9}\times${Q}\times10^{-9}/${fmt(r, 3)}^2 = ${fmt(ans * 1000, 4)}$ N/C $= ${fmt(ans, 4)}$ kN/C.`,
            ],
        misconceptions: distinct(
          ans,
          inside
            ? [
                { value: kQ / r ** 2 / 1000, errorType: "conceptual", message: "Only the charge inside the Gaussian sphere through the point counts. Inside the ball that is Q(r/R)³, not all of Q." },
                { value: kQ / R ** 2 / 1000, errorType: "conceptual", message: "That is the field at the surface. Inside, the enclosed charge shrinks as r³ and the area as r², so E ∝ r." },
                { value: (K_E * Q * 1e-9 * rcm) / Rcm ** 3 / 1000, errorType: "unit", message: "Convert both radii to metres before using k = 8.988 × 10⁹ N m²/C²." },
              ]
            : [
                { value: (kQ * r) / R ** 3 / 1000, errorType: "conceptual", message: "kQr/R³ holds only inside the ball. Outside, the whole charge is enclosed and E = kQ/r²." },
                { value: kQ / R ** 2 / 1000, errorType: "conceptual", message: "That is the field at the ball's surface. Use the distance to the point, r." },
                { value: (K_E * Q * 1e-9) / rcm ** 2 / 1000, errorType: "unit", message: "Convert r to metres before using k = 8.988 × 10⁹ N m²/C²." },
              ],
        ),
      };
    },
  },
  {
    id: "gauss-line-charge",
    conceptId: "gauss-law",
    kind: "standard",
    difficulty: 2,
    context: "field of a long line charge",
    generate(rng) {
      const lam = rng.pick([2, 5, 8, 15, 30]);
      const rcm = rng.pick([1, 2, 3, 5, 10]);
      const what = rng.pick(["a long, thin charged plastic rod", "a long straight wire in a Geiger counter", "a long charged filament"]);
      const r = rcm / 100;
      const ans = (lam * 1e-9) / (2 * Math.PI * EPS0 * r) / 1000;
      return {
        prompt: md`${what[0].toUpperCase() + what.slice(1)} carries ${lam} nC per metre. Far from its ends, what is the electric field ${rcm} cm from its axis, in kN/C?`,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "kN/C", relTol: 0.005 },
        hints: [
          md`Use a cylindrical Gaussian surface of radius $r$ and length $\ell$, coaxial with the line. The field is radial, so no flux crosses the flat ends.`,
          md`Curved surface: $E\cdot 2\pi r\ell = \lambda\ell/\varepsilon_0$.`,
        ],
        solution: [
          md`The length $\ell$ cancels: $E = \dfrac{\lambda}{2\pi\varepsilon_0 r}$.`,
          md`$E = ${lam}\times10^{-9}/(2\pi\times8.854\times10^{-12}\times${fmt(r, 2)}) = ${fmt(ans * 1000, 4)}$ N/C $= ${fmt(ans, 4)}$ kN/C.`,
          "A line charge's field falls as 1/r, more slowly than a point charge's 1/r².",
        ],
        misconceptions: distinct(ans, [
          { value: (K_E * lam * 1e-9) / r ** 2 / 1000, errorType: "conceptual", message: "kλ/r² treats the line as a point charge. Gauss's law with a cylinder gives E = λ/(2πε0 r), falling as 1/r." },
          { value: (lam * 1e-9) / (4 * Math.PI * EPS0 * r) / 1000, errorType: "algebraic", message: "The curved area of the cylinder is 2πrℓ, so E = λ/(2πε0 r), not λ/(4πε0 r)." },
          { value: (lam * 1e-9) / (2 * Math.PI * EPS0 * rcm) / 1000, errorType: "unit", message: "Convert r from centimetres to metres." },
        ]),
      };
    },
  },
  {
    id: "gauss-planes",
    conceptId: "gauss-law",
    kind: "standard",
    difficulty: 2,
    context: "fields of charged sheets and conductor surfaces",
    generate(rng) {
      const sigma = rng.pick([5, 20, 50, 120, 300]);
      const v = rng.pick(["sheet", "pair", "conductor"] as const);
      const s = sigma * 1e-9;
      const ans = v === "sheet" ? s / (2 * EPS0) : s / EPS0;
      const prompt = {
        sheet: md`A large, thin insulating sheet carries a uniform surface charge of ${sigma} nC/m². What is the electric field a few millimetres from it, far from its edges?`,
        pair: md`Two large parallel insulating sheets, a few millimetres apart, carry uniform surface charges of $+${sigma}$ and $-${sigma}$ nC/m². What is the electric field between them, far from the edges?`,
        conductor: md`A metal object in electrostatic equilibrium has ${sigma} nC/m² of charge on its surface at one spot. What is the electric field just outside the metal there?`,
      }[v];
      const sol = {
        sheet: [md`A pillbox straddling the sheet, with faces of area $A$ on both sides: flux leaves through both faces, $2EA = \sigma A/\varepsilon_0$, so $E = \sigma/(2\varepsilon_0)$.`],
        pair: [md`Each sheet alone gives $\sigma/(2\varepsilon_0)$ pointing away from the positive sheet and toward the negative one. Between them the two fields add; outside they cancel.`, md`So between the sheets $E = \sigma/\varepsilon_0$ (and zero outside): this is the field in a parallel-plate capacitor.`],
        conductor: [md`Put a pillbox with one face inside the metal, where $E = 0$, and one face just outside. Only the outer face has flux: $EA = \sigma A/\varepsilon_0$, so $E = \sigma/\varepsilon_0$, perpendicular to the surface.`],
      }[v];
      return {
        prompt,
        answerLabel: "E =",
        answer: { type: "numeric", value: ans, unit: "N/C", relTol: 0.005 },
        hints: [md`Use a pillbox Gaussian surface whose flat faces are parallel to the sheet. By symmetry the field is perpendicular to the sheet, so only the flat faces carry flux.`, md`Count the faces with flux: is the field nonzero on both faces, or only one?`],
        solution: [...sol, md`$E = ${fmt(ans, 4)}$ N/C (with $\varepsilon_0 = 8.854\times10^{-12}$ C²/(N m²)).`, "None of these fields depends on the distance from the sheet, as long as you stay close compared with the sheet's size."],
        misconceptions: distinct(ans, [
          v === "sheet"
            ? { value: s / EPS0, errorType: "conceptual", message: "An isolated sheet sends half its flux out of each side, so E = σ/(2ε0). σ/ε0 is the field outside a conductor, where the inside field is zero." }
            : { value: s / (2 * EPS0), errorType: "conceptual", message: v === "pair" ? "σ/(2ε0) is the field of one sheet. Between oppositely charged sheets the two fields point the same way and add." : "Inside the metal E = 0, so all the flux leaves through the outer face: E = σ/ε0." },
          { value: sigma / EPS0, errorType: "unit", message: "Convert nC/m² to C/m² (×10⁻⁹)." },
        ]),
      };
    },
  },
  {
    id: "gauss-conducting-shell",
    conceptId: "gauss-law",
    kind: "standard",
    difficulty: 3,
    context: "charge on a conducting shell around a point charge",
    generate(rng) {
      const q = rng.pick([-6, -3, 2, 4, 9]);
      const Q = rng.pick([-5, 3, 7, 12]);
      const a = rng.pick([4, 5, 6]);
      const b = a + rng.pick([1, 2, 3]);
      const v = rng.pick(["inner", "outer", "field"] as const);
      if (v === "field") {
        const rcm = rng.pick([1.5, 2, 3]) * b;
        const r = rcm / 100;
        const ans = (K_E * Math.abs(q + Q) * 1e-9) / r ** 2 / 1000;
        return {
          prompt: md`A point charge of $${q}$ nC sits at the centre of a thick metal spherical shell (inner radius ${a} cm, outer radius ${b} cm) that carries a net charge of $${Q}$ nC. What is the magnitude of the field ${fmt(rcm, 3)} cm from the centre, in kN/C?`,
          answerLabel: "|E| =",
          answer: { type: "numeric", value: ans, unit: "kN/C", relTol: 0.005 },
          hints: [md`Draw a Gaussian sphere of radius ${fmt(rcm, 3)} cm. What total charge does it enclose?`, md`It encloses the point charge and the whole shell: $q + Q$.`],
          solution: [md`$Q_{\text{enc}} = q + Q = ${q} + (${Q}) = ${q + Q}$ nC.`, md`$|E| = k|q + Q|/r^2 = 8.988\times10^9\times${Math.abs(q + Q)}\times10^{-9}/${fmt(r, 3)}^2 = ${fmt(ans, 4)}$ kN/C.`, "The metal does not shield the outside from the charge within: it moves charge −q to its inner surface and q + Q to its outer surface."],
          misconceptions: distinct(ans, [
            { value: (K_E * Math.abs(Q) * 1e-9) / r ** 2 / 1000, errorType: "conceptual", message: "A closed metal shell does not hide the charge inside it from the outside. The Gaussian sphere encloses q + Q." },
            { value: (K_E * Math.abs(q) * 1e-9) / r ** 2 / 1000, errorType: "conceptual", message: "The shell's own charge is enclosed too: Q_enc = q + Q." },
          ]),
        };
      }
      const ans = v === "inner" ? -q : q + Q;
      return {
        prompt: md`A point charge of $${q}$ nC sits at the centre of a thick metal spherical shell (inner radius ${a} cm, outer radius ${b} cm) that carries a net charge of $${Q}$ nC. In equilibrium, how much charge sits on the shell's ${v} surface?`,
        answerLabel: v === "inner" ? "Q_inner =" : "Q_outer =",
        answer: { type: "numeric", value: ans, unit: "nC", relTol: 0.005 },
        hints: [md`Take a Gaussian sphere inside the metal, between ${a} and ${b} cm. In equilibrium $E = 0$ there, so the charge it encloses must be zero.`, md`The shell's net charge is shared between its two surfaces: $Q_{\text{inner}} + Q_{\text{outer}} = ${Q}$ nC.`],
        solution: [
          md`Inside the metal $E = 0$, so a Gaussian sphere there encloses zero charge: $q + Q_{\text{inner}} = 0$, giving $Q_{\text{inner}} = ${-q}$ nC.`,
          md`The rest of the shell's charge is on the outside: $Q_{\text{outer}} = Q - Q_{\text{inner}} = ${Q} - (${-q}) = ${q + Q}$ nC.`,
          md`So the ${v} surface carries $${ans}$ nC.`,
        ],
        misconceptions: distinct(ans, v === "inner"
          ? [
              { value: q, errorType: "sign", message: "The inner surface must cancel the point charge's field inside the metal, so it carries −q." },
              { value: Q, errorType: "conceptual", message: "A conductor's own excess charge goes to its outer surface; the inner surface holds just enough to cancel the charge in the cavity, −q." },
            ]
          : [
              { value: Q, errorType: "conceptual", message: "The inner surface takes −q, so the outer surface must hold Q + q for the shell's total to be Q." },
              { value: Q - q, errorType: "sign", message: "Q_outer = Q − Q_inner and Q_inner = −q, so Q_outer = Q + q." },
            ]),
      };
    },
  },
  {
    id: "gauss-differential-form",
    conceptId: "gauss-law",
    kind: "standard",
    difficulty: 3,
    context: "charge density from a measured field",
    alsoExercises: ["divergence"],
    generate(rng) {
      const alpha = rng.pick([800, 1500, 2500, 4000]);
      const beta = rng.pick([-1200, -300, 600, 1000]);
      const ans = EPS0 * (alpha + beta) * 1e9;
      return {
        prompt: md`In a region of space the electric field is $\mathbf E = (\alpha x,\ \beta y,\ 0)$ with $\alpha = ${alpha}$ V/m² and $\beta = ${beta}$ V/m² (x and y in metres). What charge density is present there, in nC/m³?`,
        answerLabel: "ρ =",
        answer: { type: "numeric", value: ans, unit: "nC/m^3", relTol: 0.005 },
        hints: [md`Gauss's law in differential form: $\nabla\cdot\mathbf E = \rho/\varepsilon_0$.`, md`$\nabla\cdot\mathbf E = \partial E_x/\partial x + \partial E_y/\partial y + \partial E_z/\partial z$.`],
        solution: [md`$\nabla\cdot\mathbf E = \alpha + \beta = ${alpha + beta}$ V/m².`, md`$\rho = \varepsilon_0\nabla\cdot\mathbf E = 8.854\times10^{-12}\times${alpha + beta} = ${fmt(ans * 1e-9, 4)}$ C/m³ $= ${fmt(ans, 4)}$ nC/m³, uniform throughout the region.`],
        misconceptions: distinct(ans, [
          { value: EPS0 * alpha * 1e9, errorType: "conceptual", message: "The divergence sums the rate of change of every component along its own direction: ∂Ex/∂x + ∂Ey/∂y." },
          { value: EPS0 * (alpha - beta) * 1e9, errorType: "sign", message: "Add the two partial derivatives with their own signs: ∇·E = α + β." },
          { value: ((alpha + beta) / EPS0) * 1e-9 * 1e-9, errorType: "algebraic", message: "ρ = ε0 ∇·E: multiply by ε0, don't divide." },
        ]),
      };
    },
  },
  {
    id: "gauss-concept",
    conceptId: "gauss-law",
    kind: "conceptual",
    difficulty: 2,
    context: "what Gauss's law does and doesn't say",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A point charge q sits at the centre of a cube. What is the electric flux through one face of the cube?",
          options: ["q/(6ε0)", "q/ε0", "Zero, because the field is not perpendicular to the face", "It can't be found without integrating the field over the face"],
          fb: [
            "Right. The total flux through the closed cube is q/ε0, and by symmetry the six faces share it equally.",
            "q/ε0 is the flux through the whole closed surface, all six faces together.",
            "The field is not perpendicular to most of the face, but it still has a perpendicular component everywhere on it, so the flux is not zero.",
            "You could integrate, but symmetry plus Gauss's law gives the answer at once: six identical faces share q/ε0.",
          ],
        },
        {
          prompt: "Gauss's law holds for any closed surface. Why can't it give you the field of a short charged rod?",
          options: [
            "The field isn't constant in magnitude and direction over any simple closed surface, so E can't be taken out of the flux integral",
            "Gauss's law only applies to point charges",
            "A rod has no enclosed charge",
            "The flux through a surface around a rod is zero",
          ],
          fb: [
            "Right. The law is still true, but it fixes only the integral of E·n. Without a symmetry that makes E·n constant on the surface, one equation can't determine a whole field.",
            "It applies to any charge distribution; superposition of point charges is how it is proved.",
            "Any surface around the rod encloses its charge.",
            "The flux is Q/ε0 for any surface enclosing the rod.",
          ],
        },
        {
          prompt: "A solid metal block sits in a steady external electric field. In equilibrium, where is any excess charge on the block?",
          options: ["Entirely on its outer surface", "Spread uniformly through its volume", "Concentrated at its centre", "Nowhere: metals can't hold excess charge"],
          fb: [
            "Right. In equilibrium E = 0 inside the metal (otherwise free charges would still be moving), so by Gauss's law any small surface inside encloses zero charge. Excess charge can only sit on the surface.",
            "Charge inside would produce a field inside, which would push the free electrons until it vanished.",
            "Like charges repel; they spread as far apart as they can, onto the surface.",
            "Metals hold excess charge perfectly well, on their surfaces.",
          ],
        },
        {
          prompt: "A closed surface has zero net electric flux through it. What can you conclude?",
          options: ["The net charge inside is zero", "There is no charge inside", "The field is zero everywhere on the surface", "There are no charges anywhere nearby"],
          fb: [
            "Right. Zero flux means zero net enclosed charge; there may be equal positive and negative charges inside, and charges outside can make the field on the surface large.",
            "Equal and opposite charges inside also give zero net flux.",
            "Field lines from an outside charge can cross the surface in and out, giving a nonzero field but zero net flux.",
            "Outside charges contribute no net flux, however close they are.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Gauss's law fixes the total outward flux through a closed surface, Q_enc/ε0, and nothing else."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "gauss-earth-charge",
    conceptId: "gauss-law",
    kind: "transfer",
    difficulty: 3,
    context: "the charge on the Earth from the fair-weather field",
    alsoExercises: ["electric-field"],
    generate(rng) {
      const E = rng.pick([100, 120, 130, 150]);
      const ans = (EPS0 * E * 4 * Math.PI * R_EARTH ** 2) / 1000;
      return {
        prompt: md`On a clear day there is a downward electric field of about ${E} V/m at the ground, almost the same all over the globe. Treat the Earth as a conducting sphere of radius 6371 km with all of the field's charge on its surface. Estimate the magnitude of the Earth's net surface charge, in kilocoulombs.`,
        answerLabel: "|Q| =",
        answer: { type: "numeric", value: ans, unit: "kC", relTol: 0.01 },
        hints: [
          md`The ground is a conductor, so just above it $E = \sigma/\varepsilon_0$.`,
          md`Or take a Gaussian sphere just above the surface: $E\cdot4\pi R^2 = |Q|/\varepsilon_0$. A downward field means the enclosed charge is negative.`,
        ],
        solution: [
          md`$\sigma = \varepsilon_0E = 8.854\times10^{-12}\times${E} = ${fmt(EPS0 * E, 4)}$ C/m², about one nanocoulomb per square metre.`,
          md`$|Q| = \sigma\cdot4\pi R^2 = ${fmt(EPS0 * E, 4)}\times4\pi\times(6.371\times10^6)^2 = ${fmt(ans * 1000, 4)}$ C $\approx ${fmt(ans, 3)}$ kC, negative because the field points down into the ground.`,
          "An equal positive charge sits in the atmosphere above, so seen from space the Earth–atmosphere system is close to neutral. Thunderstorms, which carry negative charge to the ground, keep the system charged against the slow leak through the weakly conducting air.",
        ],
        misconceptions: distinct(ans, [
          { value: (2 * EPS0 * E * 4 * Math.PI * R_EARTH ** 2) / 1000, errorType: "conceptual", message: "σ/(2ε0) is the field of an isolated thin sheet, which sends flux out of both sides. The ground is a conductor: all the flux leaves through the top, so E = σ/ε0." },
          { value: (EPS0 * E * R_EARTH ** 2) / 1000, errorType: "algebraic", message: "The Gaussian sphere's area is 4πR²." },
          { value: (EPS0 * E * 4 * Math.PI * 6371 ** 2) / 1000, errorType: "unit", message: "Convert the radius to metres: 6371 km = 6.371 × 10⁶ m." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "gauss-law",
  minutes: 50,
  objective: "Compute electric flux, state Gauss's law in integral and differential form, use it with spherical, cylindrical and planar symmetry to find fields in one line, and explain where charge sits on conductors in equilibrium.",
  stages: [
    {
      kind: "motivation",
      title: "A shortcut through Coulomb's law",
      body: md`Coulomb's law and superposition give the field of any charge distribution, but the sum is often a hard integral. Yet the field of a charged ball, a long wire or a big flat plate can be written down in a single line, and the answer explains things the integral hides: why a car is a safe place in a lightning storm, why charge on a conductor sits on its surface, why the inside of a charged shell is field-free, and why coaxial cables don't radiate their signals into the neighbourhood.

The shortcut is **Gauss's law**. It is also the first of Maxwell's four equations, and it stays true when charges move.`,
    },
    {
      kind: "intuition",
      title: "Counting field lines through a closed surface",
      body: md`Picture field lines starting on positive charges and ending on negative ones, with their density showing the field's strength. Wrap any closed surface, a balloon of any shape, around some charges. Every line that starts inside and ends outside must cross the balloon once outward; a line from a charge *outside* that enters the balloon must leave it again. So the net number of lines leaving depends only on the charge inside.

That net outward count is the **electric flux**. Gauss's law says it equals the enclosed charge divided by $\varepsilon_0$, whatever the shape of the surface and wherever the charges sit inside.

On its own that fixes only a total. It becomes a tool when symmetry tells you the field has the same magnitude everywhere on a cleverly chosen surface and is perpendicular to it: then the flux is just $E$ times an area, and you can solve for $E$.`,
      question: {
        type: "choice",
        prompt: "You enlarge a spherical surface around a point charge from radius 1 cm to 2 cm. The field on the surface drops to a quarter. The total flux through the surface:",
        options: ["Stays the same", "Drops to a quarter", "Doubles", "Halves"],
        explanation: "The field falls as 1/r² while the area grows as r²: the product, the flux, is q/ε0 at every radius.",
      },
    },
    {
      kind: "formal",
      title: "Flux, Gauss's law and the symmetric cases",
      body: md`**Electric flux** through a surface $S$ with outward unit normal $\hat{\mathbf n}$:
$$\Phi_E = \int_S \mathbf E\cdot d\mathbf A = \int_S \mathbf E\cdot\hat{\mathbf n}\,dA \qquad(\text{N m}^2/\text{C} = \text{V m}).$$
For a uniform field through a flat area, $\Phi_E = EA\cos\theta$.

**Gauss's law, integral form.** For any closed surface,
$$\oint_S \mathbf E\cdot d\mathbf A = \frac{Q_{\text{enc}}}{\varepsilon_0},\qquad \varepsilon_0 = 8.854\,187\,8188\times10^{-12}\ \text{F/m}\ (\text{CODATA 2022}).$$

**Differential form.** Write $Q_{\text{enc}} = \int_V\rho\,dV$ and apply the [[divergence-theorem]] to the left side; since the result holds for every volume,
$$\nabla\cdot\mathbf E = \frac{\rho}{\varepsilon_0}.$$
Charge density is the source of the field's [[divergence]]; where there is no charge, field lines neither start nor end.

**Using symmetry.** Choose a Gaussian surface on which $E$ is constant and parallel (or perpendicular) to $\hat{\mathbf n}$:

| Charge | Gaussian surface | Result |
|---|---|---|
| Point $q$, or any spherically symmetric $Q$, outside it | sphere, $E\cdot4\pi r^2$ | $E = \dfrac{Q}{4\pi\varepsilon_0r^2}$ |
| Uniform ball, radius $R$, inside | sphere, encloses $Q(r/R)^3$ | $E = \dfrac{Qr}{4\pi\varepsilon_0R^3}$ |
| Infinite line, $\lambda$ per length | coaxial cylinder, $E\cdot2\pi r\ell$ | $E = \dfrac{\lambda}{2\pi\varepsilon_0r}$ |
| Infinite thin sheet, $\sigma$ per area | pillbox through the sheet, $2EA$ | $E = \dfrac{\sigma}{2\varepsilon_0}$ |
| Conductor surface, local $\sigma$ | pillbox, inner face in the metal | $E = \dfrac{\sigma}{\varepsilon_0}$, normal to the surface |

**Conductors in electrostatic equilibrium.** Free charges move until they stop, so $\mathbf E = 0$ inside the metal. Then any Gaussian surface inside encloses no charge: excess charge lives on the surface. The field just outside is $\sigma/\varepsilon_0$ and perpendicular to the surface (a tangential component would still push charge along it). A charge $q$ in a cavity induces $-q$ on the cavity wall and $+q$ on the outside; an empty cavity has $\mathbf E = 0$, which is why a metal enclosure shields its interior from outside fields.

**Assumptions.** Static charges in vacuum (in a dielectric, $\varepsilon_0$ becomes $\varepsilon_r\varepsilon_0$ for the free charge); "infinite" lines and sheets mean you are much closer to them than to their ends or edges.`,
    },
    {
      kind: "visualize",
      title: "Gauss's-law explorer",
      simId: "gauss-surface-explorer",
      params: { dist: 1, size: 3, cx: 0, cy: 0 },
      intro: md`A charge distribution in cross-section with a Gaussian surface you can move and resize: a sphere around a point charge or a charged ball, a cylinder around a line charge, or a pillbox through a charged sheet. The outline is coloured by $\mathbf E\cdot\hat{\mathbf n}$ (amber outward, blue inward). The flux readout is a numerical integral of $\mathbf E\cdot\hat{\mathbf n}$ over the surface, computed from the field itself, independently of Gauss's law.`,
      prediction: {
        type: "choice",
        prompt: "A spherical Gaussian surface encloses half of a uniformly charged ball's volume, but it is off-centre. The flux through it is:",
        options: ["Half the flux through a surface enclosing the whole ball", "Zero, because the surface is not centred", "The same as for the whole ball", "Impossible to predict without symmetry"],
        explanation: "Flux depends only on enclosed charge, so it is Q_enc/ε0 regardless of position. What symmetry buys you is the field, not the flux.",
      },
      explore: md`With the ball, shrink a centred sphere inside it and watch the enclosed charge fall as $r^3$ and the field on the surface fall linearly. Move the sphere off-centre: the field on it is no longer uniform (the colours vary) but the flux still equals $Q_{\text{enc}}/\varepsilon_0$. Slide it entirely off the charge: amber and blue regions cancel and the flux is zero. Then try the line charge and the sheet, and check that the cylinder's length and the pillbox's height don't change the field you infer.`,
    },
    {
      kind: "worked",
      title: "Worked example: inside and outside a charged ball",
      problem: md`A plastic ball of radius 5.0 cm carries 20 nC spread uniformly through its volume. Find the field 2.0 cm, 5.0 cm and 10 cm from the centre.`,
      steps: [
        { label: "Choose the surface", body: md`Spherical symmetry: the field is radial with magnitude depending only on $r$. A concentric sphere of radius $r$ has $\oint\mathbf E\cdot d\mathbf A = E\cdot4\pi r^2$.` },
        { label: "Inside, r = 2.0 cm", body: md`Enclosed fraction $(2/5)^3 = 0.064$, so $Q_{\text{enc}} = 1.28$ nC and $E = kQ_{\text{enc}}/r^2 = kQr/R^3 = 8.988\times10^9\times20\times10^{-9}\times0.02/0.05^3 = 2.88\times10^4$ N/C.` },
        { label: "Surface, r = 5.0 cm", body: md`$E = kQ/R^2 = 8.988\times10^9\times20\times10^{-9}/0.05^2 = 7.19\times10^4$ N/C, the maximum.` },
        { label: "Outside, r = 10 cm", body: md`All 20 nC enclosed: $E = kQ/r^2 = 1.80\times10^4$ N/C, a quarter of the surface value at twice the radius, exactly as for a point charge.` },
        { label: "Check", body: md`The inside and outside formulas agree at $r = R$, and the inside field vanishes at the centre, where by symmetry it has no direction to point.` },
      ],
      takeaway: "Pick a surface on which symmetry makes E constant and normal; then the flux is E times area and Gauss's law gives E from the enclosed charge.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "gauss-flux-enclosed" },
    { kind: "independent", title: "On your own", templateIds: ["gauss-sphere-field", "gauss-line-charge", "gauss-planes", "gauss-conducting-shell", "gauss-differential-form", "gauss-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State Gauss's law in integral and differential form, explain why it gives the field only when there is enough symmetry, give the fields of a sphere, a line and a plane, and explain where excess charge sits on a conductor in equilibrium.",
      keyIdeas: [
        "Flux = ∮E·dA = Q_enc/ε0 for any closed surface; outside charges add no net flux",
        "Differential form ∇·E = ρ/ε0, via the divergence theorem",
        "Symmetry must make E constant and normal on the surface to solve for E",
        "Sphere kQ/r² outside, kQr/R³ inside a uniform ball; line λ/(2πε0r); sheet σ/(2ε0)",
        "Conductor: E = 0 inside, charge on the surface, E = σ/ε0 just outside",
      ],
      modelAnswer: md`The electric flux through a closed surface, $\oint\mathbf E\cdot d\mathbf A$, equals the enclosed charge over $\varepsilon_0$; charges outside send in as much flux as they take out. Applying the divergence theorem gives the local form $\nabla\cdot\mathbf E = \rho/\varepsilon_0$. The law always holds but only fixes an integral, so it yields the field only when symmetry makes $E$ constant and normal on a suitable surface: a sphere for spherical charge (giving $kQ/r^2$ outside and $kQr/R^3$ inside a uniform ball), a coaxial cylinder for a line ($\lambda/2\pi\varepsilon_0 r$), a pillbox for a sheet ($\sigma/2\varepsilon_0$). In a conductor in equilibrium the field inside is zero, so excess charge sits on the surface, the field just outside is $\sigma/\varepsilon_0$ and normal to it, and an empty cavity is shielded.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Gauss's law is the first of [[maxwell-equations]], and it holds unchanged for moving charges; its magnetic partner, $\oint\mathbf B\cdot d\mathbf A = 0$, says there are no magnetic charges.
- Coaxial cables, Faraday cages and the shielded rooms around MRI scanners and sensitive instruments all rely on $\mathbf E = 0$ inside conductors.
- The parallel-plate result $E = \sigma/\varepsilon_0$ is the field inside every capacitor in [[electric-potential]] and [[dc-circuits]].
- Gravity obeys the same inverse-square law, so Gauss's law works for it too: it is why a planet's gravity outside it is that of a point mass, and why gravity falls linearly toward the centre of a uniform body.
- In fluids, $\nabla\cdot\mathbf u = 0$ plays the role of a charge-free region: [[potential-flow]] sources and sinks are the fluid version of point charges.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["gauss-sphere-field", "gauss-conducting-shell", "gauss-earth-charge"], count: 3, pass: 2 / 3 },
  ],
};
