import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

/**
 * Thin-walled Z-section: web of height h (between flange centrelines), flanges of width b measured from
 * the web centreline, uniform thickness t; top flange points to +x, bottom flange to −x. Terms in t³ are
 * neglected. The centroid is at the middle of the web.
 */
function zSection(h: number, b: number, t: number) {
  const Ixx = (t * h ** 3) / 12 + (t * b * h * h) / 2;
  const Iyy = (2 * t * b ** 3) / 3;
  const Ixy = (t * h * b * b) / 2;
  return { Ixx, Iyy, Ixy, D: Ixx * Iyy - Ixy * Ixy };
}

/** σ (MPa) from moments in N·mm, second moments in mm⁴ and coordinates in mm. */
function sigma(Mx: number, My: number, I: { Ixx: number; Iyy: number; Ixy: number }, x: number, y: number) {
  const D = I.Ixx * I.Iyy - I.Ixy * I.Ixy;
  return ((My * I.Ixx - Mx * I.Ixy) * x + (Mx * I.Iyy - My * I.Ixy) * y) / D;
}

export const templates: ProblemTemplate[] = [
  {
    id: "ub-z-properties",
    conceptId: "unsymmetric-bending",
    kind: "standard",
    difficulty: 2,
    context: "second moments of a thin-walled Z-section",
    generate(rng) {
      const h = rng.pick([100, 120, 150, 200]);
      const b = rng.pick([40, 50, 60, 80]);
      const t = rng.pick([1.5, 2, 2.5, 3]);
      const I = zSection(h, b, t);
      const ask = rng.pick(["Ixy", "Ixy", "Ixx", "Iyy"] as const);
      const setup = md`A thin-walled Z-section stringer has a web ${h} mm deep and two flanges ${b} mm wide, all ${t} mm thick (dimensions to the wall centrelines). The top flange points in the $+x$ direction and the bottom flange in the $-x$ direction; $x$ and $y$ are centroidal axes, with the centroid at the middle of the web. Neglect terms in $t^3$.`;
      if (ask === "Ixy") {
        return {
          prompt: md`${setup} Find the product second moment of area $I_{xy} = \int xy\,dA$.`,
          answerLabel: "I_xy =",
          answer: { type: "numeric", value: I.Ixy, unit: "mm^4", relTol: 0.01 },
          hints: [md`The web lies on $x = 0$, so it adds nothing. Each flange sits at $y = \pm h/2$.`, md`Top flange: $\int_0^b x\,(h/2)\,t\,dx = t\,h\,b^2/4$. The bottom flange has $x < 0$ and $y < 0$, so its product is positive too.`],
          solution: [
            md`Top flange: $y = +${h / 2}$, $x$ from 0 to ${b}: $\int x y\,t\,dx = t\,\dfrac{h}{2}\,\dfrac{b^2}{2} = ${fmt((t * h * b * b) / 4, 4)}$ mm⁴.`,
            md`Bottom flange: $y = -${h / 2}$, $x$ from $-${b}$ to 0: the same, ${fmt((t * h * b * b) / 4, 4)} mm⁴. Web: $x = 0$, nothing.`,
            md`$I_{xy} = t h b^2/2 = ${fmt(I.Ixy, 4)}$ mm⁴. It is positive because the area lies in the first and third quadrants.`,
          ],
          misconceptions: [
            { value: I.Ixy / 2, errorType: "conceptual" as const, message: "Both flanges contribute, with the same sign: the bottom flange has x < 0 and y < 0, so xy > 0 there too." },
            { value: 0, errorType: "conceptual" as const, message: "Ixy vanishes only if the section has an axis of symmetry along x or y. A Z-section has none." },
          ].filter(distinct(I.Ixy)),
        };
      }
      if (ask === "Ixx") {
        return {
          prompt: md`${setup} Find $I_{xx} = \int y^2\,dA$.`,
          answerLabel: "I_xx =",
          answer: { type: "numeric", value: I.Ixx, unit: "mm^4", relTol: 0.01 },
          hints: [md`Web: $t h^3/12$. Each flange: area $bt$ at distance $h/2$ from the $x$ axis (its own $bt^3/12$ is a $t^3$ term).`],
          solution: [md`Web: $t h^3/12 = ${fmt((t * h ** 3) / 12, 4)}$ mm⁴. Flanges: $2\,(bt)(h/2)^2 = ${fmt((t * b * h * h) / 2, 4)}$ mm⁴.`, md`$I_{xx} = ${fmt(I.Ixx, 4)}$ mm⁴, exactly as for a channel or I-section of the same proportions: $I_{xx}$ does not care which way the flanges point.`],
          misconceptions: [
            { value: (t * b * h * h) / 2, errorType: "assumption" as const, message: "Include the web, th³/12: it is a large share of Ixx." },
            { value: (t * h ** 3) / 12, errorType: "assumption" as const, message: "Include the flanges, 2(bt)(h/2)², by the parallel-axis theorem." },
          ].filter(distinct(I.Ixx)),
        };
      }
      return {
        prompt: md`${setup} Find $I_{yy} = \int x^2\,dA$.`,
        answerLabel: "I_yy =",
        answer: { type: "numeric", value: I.Iyy, unit: "mm^4", relTol: 0.01 },
        hints: [md`The web is on $x = 0$ and thin: neglect it. Each flange runs from the web out to $|x| = b$.`, md`$\int_0^b x^2\,t\,dx = tb^3/3$ per flange.`],
        solution: [md`Each flange: $\int_0^{${b}} x^2\,(${t})\,dx = t b^3/3 = ${fmt((t * b ** 3) / 3, 4)}$ mm⁴.`, md`$I_{yy} = 2tb^3/3 = ${fmt(I.Iyy, 4)}$ mm⁴.`],
        misconceptions: [
          { value: (t * b ** 3) / 6, errorType: "conceptual" as const, message: "Each flange's centroid is b/2 from the y axis, not on it: use tb³/3 (or tb³/12 + bt(b/2)²) per flange." },
          { value: (t * b ** 3) / 3, errorType: "assumption" as const, message: "There are two flanges." },
        ].filter(distinct(I.Iyy)),
      };
    },
  },
  {
    id: "ub-stress",
    conceptId: "unsymmetric-bending",
    kind: "standard",
    difficulty: 3,
    context: "bending stress in a Z-section from the general formula",
    generate(rng) {
      const h = rng.pick([100, 120, 150, 200]);
      const b = rng.pick([40, 50, 60, 80]);
      const t = rng.pick([1.5, 2, 2.5, 3]);
      const M = rng.pick([0.5, 0.8, 1, 1.2, 1.5, 2]);
      const I = zSection(h, b, t);
      const where = rng.pick([
        { name: "the junction of the top flange and the web", x: 0, y: h / 2 },
        { name: "the free edge of the top flange", x: b, y: h / 2 },
        { name: "the free edge of the bottom flange", x: -b, y: -h / 2 },
      ]);
      const ans = sigma(M * 1e6, 0, I, where.x, where.y);
      const naive = (M * 1e6 * where.y) / I.Ixx;
      return {
        prompt: md`A Z-section beam (web ${h} mm, flanges ${b} mm, all ${t} mm thick; top flange towards $+x$, bottom flange towards $-x$) has $I_{xx} = ${fmt(I.Ixx, 4)}$ mm⁴, $I_{yy} = ${fmt(I.Iyy, 4)}$ mm⁴ and $I_{xy} = ${fmt(I.Ixy, 4)}$ mm⁴ about centroidal axes at mid-web. It carries a bending moment $M_x = ${M}$ kN·m and $M_y = 0$, with $M_x$ positive when it stretches the fibres at $y > 0$. Find the direct stress at ${where.name}, $(x, y) = (${where.x}, ${where.y})$ mm, with tension positive.`,
        answerLabel: "σ =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01, absTol: 0.05 },
        hints: [
          md`With $M_y = 0$: $\sigma = \dfrac{M_x\,(I_{yy}\,y - I_{xy}\,x)}{I_{xx}I_{yy} - I_{xy}^2}$.`,
          md`Work in N and mm: $M_x = ${M}\times10^6$ N·mm, and the result is in N/mm² = MPa.`,
        ],
        solution: [
          md`$D = I_{xx}I_{yy} - I_{xy}^2 = ${fmt(I.D, 4)}$ mm⁸.`,
          md`$I_{yy}\,y - I_{xy}\,x = ${fmt(I.Iyy, 4)}\times${where.y} - ${fmt(I.Ixy, 4)}\times(${where.x}) = ${fmt(I.Iyy * where.y - I.Ixy * where.x, 4)}$ mm⁵.`,
          md`$\sigma = ${M}\times10^6\times${fmt(I.Iyy * where.y - I.Ixy * where.x, 4)}/${fmt(I.D, 4)} = ${fmt(ans, 4)}$ MPa (${ans >= 0 ? "tension" : "compression"}).`,
          md`The symmetric-beam formula $M_x y/I_{xx}$ would give ${fmt(naive, 3)} MPa: ${Math.sign(naive) !== Math.sign(ans) ? "the wrong sign as well as the wrong size, because the neutral axis is steeply inclined" : "badly wrong, because the neutral axis is steeply inclined"}.`,
        ],
        misconceptions: [
          { value: naive, errorType: "conceptual" as const, message: "σ = Mₓy/Iₓₓ assumes x and y are principal axes. For a Z-section Iₓᵧ ≠ 0, so use the general formula." },
          { value: (M * 1e6 * (I.Iyy * where.y + I.Ixy * where.x)) / I.D, errorType: "sign" as const, message: "Check the sign of the Iₓᵧ term: σ = Mₓ(Iᵧᵧy − Iₓᵧx)/(IₓₓIᵧᵧ − Iₓᵧ²)." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ub-neutral-axis",
    conceptId: "unsymmetric-bending",
    kind: "standard",
    difficulty: 3,
    context: "angle of the neutral axis under a moment about x",
    generate(rng) {
      const h = rng.pick([100, 120, 150, 200]);
      const b = rng.pick([30, 40, 50, 60]);
      const t = rng.pick([1.5, 2, 3]);
      const I = zSection(h, b, t);
      const ans = (Math.atan(I.Ixy / I.Iyy) * 180) / Math.PI;
      const wrong = (Math.atan(I.Ixy / I.Ixx) * 180) / Math.PI;
      return {
        prompt: md`A Z-section has, about centroidal axes, $I_{xx} = ${fmt(I.Ixx, 4)}$ mm⁴, $I_{yy} = ${fmt(I.Iyy, 4)}$ mm⁴ and $I_{xy} = ${fmt(I.Ixy, 4)}$ mm⁴. It carries a moment about the $x$ axis only ($M_y = 0$). At what angle to the $x$ axis does the neutral axis lie? Give the angle in degrees, anticlockwise positive.`,
        answerLabel: "θ =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [md`Set the general bending stress to zero. With $M_y = 0$ it is proportional to $I_{yy}\,y - I_{xy}\,x$.`, md`So the neutral axis is the line $y = (I_{xy}/I_{yy})\,x$.`],
        solution: [
          md`$\sigma = 0 \Rightarrow I_{yy}\,y = I_{xy}\,x$, a line through the centroid with slope $\tan\theta = I_{xy}/I_{yy} = ${fmt(I.Ixy / I.Iyy, 4)}$.`,
          md`$\theta = ${fmt(ans, 4)}°$. The moment acts about $x$, yet the beam bends about an axis ${fmt(ans, 3)}° away from it: the stress is largest at the points farthest from this line, not at the top and bottom of the web.`,
        ],
        misconceptions: [
          { value: wrong, errorType: "conceptual" as const, message: "The slope is Iₓᵧ/Iᵧᵧ, not Iₓᵧ/Iₓₓ: set Mₓ(Iᵧᵧy − Iₓᵧx) = 0." },
          { value: 90 - ans, errorType: "conceptual" as const, message: "That is the angle from the y axis. Measure from x: tan θ = y/x = Iₓᵧ/Iᵧᵧ." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ub-principal",
    conceptId: "unsymmetric-bending",
    kind: "standard",
    difficulty: 3,
    context: "principal second moments of an angle or Z-section",
    generate(rng) {
      const angle = rng.pick([true, false]);
      const t = rng.pick([2, 3, 4]);
      const b = rng.pick([40, 50, 60, 80]);
      const h = rng.pick([100, 120, 150]);
      const I = angle ? { Ixx: (5 * t * b ** 3) / 24, Iyy: (5 * t * b ** 3) / 24, Ixy: -(t * b ** 3) / 8 } : zSection(h, b, t);
      const avg = (I.Ixx + I.Iyy) / 2;
      const R = Math.hypot((I.Ixx - I.Iyy) / 2, I.Ixy);
      const askMin = rng.pick([true, false]);
      const ans = askMin ? avg - R : avg + R;
      const phi = (0.5 * Math.atan2(2 * I.Ixy, I.Iyy - I.Ixx) * 180) / Math.PI;
      const desc = angle
        ? md`An equal-angle section has two legs ${b} mm long and ${t} mm thick, meeting at a right angle. About centroidal axes parallel to the legs (the centroid is $b/4$ from each leg) and neglecting $t^3$ terms, $I_{xx} = I_{yy} = 5tb^3/24 = ${fmt(I.Ixx, 4)}$ mm⁴ and $I_{xy} = -tb^3/8 = ${fmt(I.Ixy, 4)}$ mm⁴.`
        : md`A Z-section has, about centroidal axes, $I_{xx} = ${fmt(I.Ixx, 4)}$ mm⁴, $I_{yy} = ${fmt(I.Iyy, 4)}$ mm⁴ and $I_{xy} = ${fmt(I.Ixy, 4)}$ mm⁴.`;
      return {
        prompt: md`${desc} Find its ${askMin ? "minimum" : "maximum"} principal second moment of area.`,
        answerLabel: askMin ? "I_min =" : "I_max =",
        answer: { type: "numeric", value: ans, unit: "mm^4", relTol: 0.01 },
        hints: [
          md`Second moments transform like the components of a symmetric tensor, so [[tensors|Mohr's circle]] applies: centre $(I_{xx}+I_{yy})/2$, radius $\sqrt{[(I_{xx}-I_{yy})/2]^2 + I_{xy}^2}$.`,
          md`The principal values are centre ± radius.`,
        ],
        solution: [
          md`Centre $= ${fmt(avg, 4)}$ mm⁴; radius $= \sqrt{(${fmt((I.Ixx - I.Iyy) / 2, 4)})^2 + (${fmt(I.Ixy, 4)})^2} = ${fmt(R, 4)}$ mm⁴.`,
          md`$I_\text{max} = ${fmt(avg + R, 4)}$ mm⁴ and $I_\text{min} = ${fmt(avg - R, 4)}$ mm⁴.`,
          md`The principal axes satisfy $\tan 2\phi = 2I_{xy}/(I_{yy} - I_{xx})$: the minor axis is at $\phi = ${fmt(phi, 3)}°$ to $x$${angle ? ", perpendicular to the angle's line of symmetry, which is the major axis" : ""}, the major axis at right angles to it. About those axes $I_{uv} = 0$ and the simple formula $\sigma = M_u v/I_u$ works again.`,
        ],
        misconceptions: [
          { value: askMin ? Math.min(I.Ixx, I.Iyy) : Math.max(I.Ixx, I.Iyy), errorType: "conceptual" as const, message: "x and y are not principal axes because Iₓᵧ ≠ 0: the extreme second moments lie on rotated axes." },
          { value: askMin ? avg - Math.abs(I.Ixy) : avg + Math.abs(I.Ixy), errorType: "algebraic" as const, message: "The radius of Mohr's circle combines both terms: √[((Iₓₓ − Iᵧᵧ)/2)² + Iₓᵧ²]." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ub-unsymmetric-concept",
    conceptId: "unsymmetric-bending",
    kind: "conceptual",
    difficulty: 2,
    context: "principal axes, Ixy and the neutral axis",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "For which section is the product second moment Ixy zero about centroidal x and y axes?",
          options: ["A channel, with x along its axis of symmetry", "A Z-section with its web vertical", "An equal-angle section with axes parallel to the legs", "Any thin-walled section"],
          fb: ["Right: if either axis is an axis of symmetry, every area element at (x, y) has a mirror at (x, −y) or (−x, y) and the products cancel.", "A Z-section has its area in two opposite quadrants: Iₓᵧ ≠ 0.", "An angle's area lies in two adjacent quadrants unevenly: Iₓᵧ ≠ 0 about axes parallel to its legs.", "Thin walls have nothing to do with it; symmetry does."],
        },
        {
          prompt: "In unsymmetric bending, the neutral axis is:",
          options: ["Through the centroid, but generally not perpendicular to the plane of the applied moment", "Always perpendicular to the plane of the load", "Always parallel to the x axis", "Through the shear centre"],
          fb: ["Right: with no axial force it passes through the centroid, and its angle comes from setting the general bending stress to zero.", "That is true only for loads along a principal axis.", "Only if Iₓᵧ = 0 and Mᵧ = 0.", "The shear centre matters for twisting under shear, not for where bending stress vanishes."],
        },
        {
          prompt: "A beam with a Z-section carries a downward load. Which way does it deflect?",
          options: ["Down and sideways: perpendicular to the neutral axis, not along the load", "Straight down, along the load", "Only sideways", "Down and sideways only if the load misses the centroid"],
          fb: ["Right: the curvature is perpendicular to the neutral axis, which is inclined.", "Straight down only for a load along a principal axis.", "The vertical component is still the larger one for a deep Z.", "Twist comes from missing the shear centre; the sideways bending comes from Iₓᵧ ≠ 0 whatever the load line."],
        },
        {
          prompt: "How are the principal axes of a section found from Ixx, Iyy and Ixy?",
          options: ["They are the eigenvectors of the second-moment tensor: Mohr's circle gives tan 2φ = 2Ixy/(Iyy − Ixx)", "They are always the axes of the longest and shortest dimensions", "They are at 45° to x and y", "They pass through the shear centre"],
          fb: ["Right: second moments of area transform like a symmetric second-order tensor, exactly as stresses do.", "Not in general; for a Z-section the major axis is tilted from the flanges.", "Only when Ixx = Iyy, as for an equal angle.", "Principal axes pass through the centroid."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["σ = [(MᵧIₓₓ − MₓIₓᵧ)x + (MₓIᵧᵧ − MᵧIₓᵧ)y]/(IₓₓIᵧᵧ − Iₓᵧ²)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ub-cantilever-transfer",
    conceptId: "unsymmetric-bending",
    kind: "transfer",
    difficulty: 4,
    context: "a Z-section cantilever that moves sideways under a vertical load",
    alsoExercises: ["beam-bending", "matrices"],
    generate(rng) {
      const h = rng.pick([80, 100, 120]);
      const b = rng.pick([30, 40, 50]);
      const t = rng.pick([1.5, 2, 2.5]);
      const L = rng.pick([0.6, 0.8, 1, 1.2]);
      const P = rng.pick([100, 150, 200, 250]);
      const E = 72000; // MPa
      const I = zSection(h, b, t);
      const Lmm = L * 1000;
      const base = (P * Lmm ** 3) / (3 * E * I.D);
      const v = base * I.Iyy;
      const u = base * I.Ixy;
      const askU = rng.pick([false, true]);
      const ans = askU ? u : v;
      return {
        prompt: md`An aluminium-alloy Z-section bracket ($E = 72$ GPa) is a cantilever ${L} m long, its web vertical, with $I_{xx} = ${fmt(I.Ixx, 4)}$ mm⁴, $I_{yy} = ${fmt(I.Iyy, 4)}$ mm⁴ and $I_{xy} = ${fmt(I.Ixy, 4)}$ mm⁴. A vertical load of ${P} N acts at the free end through the shear centre (so there is no twist). Find the ${askU ? "horizontal (sideways)" : "vertical"} deflection of the tip, as a magnitude.`,
        answerLabel: askU ? "|u_tip| =" : "|v_tip| =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [
          md`Plane sections give strain $\varepsilon = -(x\,u'' + y\,v'')$, so $M_x = -E(I_{xy}u'' + I_{xx}v'')$ and $M_y = -E(I_{yy}u'' + I_{xy}v'')$: a 2 × 2 linear system for the curvatures.`,
          md`With $M_y = 0$: $v'' = -M_x I_{yy}/(ED)$ and $u'' = M_x I_{xy}/(ED)$, where $D = I_{xx}I_{yy} - I_{xy}^2$. Both curvatures follow the cantilever moment $P(L - z)$, so each tip deflection is $PL^3/(3E)$ times its factor.`,
        ],
        solution: [
          md`$D = ${fmt(I.D, 4)}$ mm⁸, so $D/I_{yy} = ${fmt(I.D / I.Iyy, 4)}$ mm⁴ acts as the effective $I$ for vertical bending, ${fmt((100 * I.D) / I.Iyy / I.Ixx, 3)}% of $I_{xx}$.`,
          md`$|v_\text{tip}| = \dfrac{PL^3}{3E}\,\dfrac{I_{yy}}{D} = \dfrac{${P}\times${Lmm}^3}{3\times72\,000}\times\dfrac{${fmt(I.Iyy, 4)}}{${fmt(I.D, 4)}} = ${fmt(v, 4)}$ mm.`,
          md`$|u_\text{tip}| = \dfrac{PL^3}{3E}\,\dfrac{I_{xy}}{D} = ${fmt(u, 4)}$ mm: the tip moves sideways ${fmt(u / v, 3)} times as far as it drops ($I_{xy}/I_{yy}$), perpendicular to the inclined neutral axis.`,
        ],
        misconceptions: askU
          ? [{ value: (P * Lmm ** 3) / (3 * E * I.Ixx) * (I.Ixy / I.Iyy), errorType: "conceptual" as const, message: "The curvatures come from inverting the coupled 2 × 2 system: the factor is Iₓᵧ/(IₓₓIᵧᵧ − Iₓᵧ²), not Iₓᵧ/(IₓₓIᵧᵧ)." }].filter(distinct(ans))
          : [{ value: (P * Lmm ** 3) / (3 * E * I.Ixx), errorType: "conceptual" as const, message: "PL³/(3EIₓₓ) ignores Iₓᵧ. Coupling with sideways bending makes the section less stiff vertically: use Iᵧᵧ/(IₓₓIᵧᵧ − Iₓᵧ²) in place of 1/Iₓₓ." }].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "unsymmetric-bending",
  minutes: 55,
  objective: "Compute Ixx, Iyy and Ixy for thin-walled sections, find bending stresses with the general formula, locate the neutral axis and principal axes, and predict the sideways deflection of unsymmetric beams.",
  stages: [
    {
      kind: "motivation",
      title: "Aircraft are built from unsymmetric sections",
      body: md`Open the inside of a wing or fuselage and you find skins stiffened by thousands of stringers, and most of them are Z, J, angle or hat sections, chosen because they are easy to rivet to a skin and to roll from sheet. None of them has the symmetry that [[beam-bending|the flexure formula]] quietly assumes. Load a Z-section stringer straight down and it does not just bend down: it bends sideways too, and the highest stress turns up at a flange tip rather than at the top of the web. A wing as a whole is also loaded in two planes at once, by lift and by drag. Designing thin-walled structure starts with bending that is not in a plane of symmetry.`,
    },
    {
      kind: "intuition",
      title: "Where the area sits, quadrant by quadrant",
      body: md`For a symmetric section, every bit of area at $(x, y)$ has a mirror twin at $(x, -y)$, so a moment about $x$ only ever needs $I_{xx}$. A Z-section has its top flange in the first quadrant and its bottom flange in the third: the area hangs along a diagonal. Bend it about $x$ and the material on that diagonal resists more than the material off it, so the section prefers to bend about a tilted axis.

The quantity that measures this lopsidedness is the **product second moment** $I_{xy} = \int xy\,dA$: positive when area lies mostly in the first and third quadrants, negative in the second and fourth, zero whenever $x$ or $y$ is an axis of symmetry. There is always a pair of perpendicular axes, the **principal axes**, about which $I_{xy} = 0$; along those the old formula works. Rotate the axes and $I_{xx}$, $I_{yy}$ and $I_{xy}$ change exactly like the components of a [[tensors|stress tensor]], so Mohr's circle finds them.`,
      question: {
        type: "choice",
        prompt: "An equal-angle section is placed with one leg along +x and the other along +y from the corner. About centroidal axes parallel to the legs, Ixy is:",
        options: ["Negative", "Positive", "Zero, because the legs are equal", "Zero, because the legs are perpendicular"],
        explanation: "The centroid is at (b/4, b/4). Most of each leg lies at positive x with negative y, or positive y with negative x, relative to it: second and fourth quadrants, so Ixy = −tb³/8.",
      },
    },
    {
      kind: "formal",
      title: "The general bending formula",
      body: md`Take centroidal axes $x, y$ in the section and $z$ along the beam. Plane sections stay plane, so the direct strain is linear across the section, $\varepsilon = a x + b y$, and so is the stress, $\sigma = E(a x + b y)$; with no axial force the neutral axis passes through the centroid. Moments about the axes are $M_x = \int \sigma y\,dA$ and $M_y = \int \sigma x\,dA$ (signed so that a positive $M_x$ stretches fibres at $y > 0$):
$$M_x = E(a I_{xy} + b I_{xx}),\qquad M_y = E(a I_{yy} + b I_{xy}),$$
with $I_{xx} = \int y^2 dA$, $I_{yy} = \int x^2 dA$ and $I_{xy} = \int xy\,dA$. Solving this 2 × 2 system for $a$ and $b$ gives
$$\sigma = \frac{M_y I_{xx} - M_x I_{xy}}{I_{xx}I_{yy} - I_{xy}^2}\,x + \frac{M_x I_{yy} - M_y I_{xy}}{I_{xx}I_{yy} - I_{xy}^2}\,y .$$
If $I_{xy} = 0$ it collapses to $\sigma = M_x y/I_{xx} + M_y x/I_{yy}$.

**Neutral axis.** Setting $\sigma = 0$ gives a line through the centroid. For $M_y = 0$ it is
$$\tan\theta = \frac{I_{xy}}{I_{yy}},$$
measured anticlockwise from $x$. The largest stresses are at the points farthest from this line.

**Principal axes.** Rotating the axes by $\phi$ gives $I_u = I_{xx}\cos^2\phi + I_{yy}\sin^2\phi - 2I_{xy}\sin\phi\cos\phi$; the extremes are
$$I_{\max,\min} = \frac{I_{xx}+I_{yy}}{2} \pm \sqrt{\Big(\frac{I_{xx}-I_{yy}}{2}\Big)^2 + I_{xy}^2},\qquad \tan 2\phi = \frac{2I_{xy}}{I_{yy}-I_{xx}} .$$

**Thin walls.** For walls of thickness $t$ along a centreline, $dA = t\,ds$ and terms in $t^3$ are dropped. A Z-section with web $h$ and flanges $b$ has $I_{xx} = th^3/12 + tbh^2/2$, $I_{yy} = 2tb^3/3$ and $I_{xy} = \pm thb^2/2$.

**Deflection.** The curvatures obey the same coupled system: with $M_y = 0$, $v'' = -M_x I_{yy}/(ED)$ and $u'' = M_x I_{xy}/(ED)$, $D = I_{xx}I_{yy} - I_{xy}^2$. The beam deflects perpendicular to its neutral axis, so a vertical load also moves it sideways.`,
    },
    {
      kind: "visualize",
      title: "Bending a Z, an angle and a channel",
      simId: "thin-walled-section",
      params: { shape: 2, view: 0, h: 200, b: 80, t: 2, Mx: 1.5, My: 0 },
      intro: md`A thin-walled Z-section, web 200 mm, flanges 80 mm, 2 mm thick, with a moment $M_x = 1.5$ kN·m. The walls are coloured by direct stress, the dashed line is the neutral axis, and the thin lines are the principal axes.`,
      prediction: {
        type: "choice",
        prompt: "Where is the largest tensile stress in the Z-section under this moment about x?",
        options: ["At the junction of the top flange and the web, at about twice what σ = Mₓy/Iₓₓ predicts", "Uniformly along the top flange, at Mₓy/Iₓₓ", "At the tip of the top flange", "At the middle of the web"],
        explanation: "The neutral axis tilts about 62° from x, so the top flange's tip is on the compressive side of it, and the junction is farthest out on the tensile side: 70 MPa against 33 MPa from the symmetric formula.",
      },
      explore: md`Find the neutral axis angle in the readouts and check $\tan\theta = I_{xy}/I_{yy}$. Make the flanges narrower and watch the axis swing back towards horizontal as $I_{xy}$ shrinks. Switch to the channel, where $I_{xy} = 0$: the neutral axis is horizontal and the old formula is exact. Then try the angle, apply $M_y$ as well, and see where the stress peaks. Notice that the stress always varies linearly across the section, whatever its shape.`,
    },
    {
      kind: "worked",
      title: "Worked example: a Z-section stringer",
      problem: md`A Z-section has a 200 mm web and 80 mm flanges, all 2 mm thick (centreline dimensions); the top flange points to $+x$. It carries $M_x = 1.5$ kN·m (stretching the fibres at $y > 0$) and $M_y = 0$. Find the neutral axis and the stresses at the top flange's junction with the web and at its tip.`,
      steps: [
        { label: "Section properties", body: md`$I_{xx} = th^3/12 + tbh^2/2 = 1.333\times10^6 + 3.200\times10^6 = 4.533\times10^6$ mm⁴. $I_{yy} = 2tb^3/3 = 6.827\times10^5$ mm⁴. $I_{xy} = thb^2/2 = 1.280\times10^6$ mm⁴. $D = I_{xx}I_{yy} - I_{xy}^2 = 1.456\times10^{12}$ mm⁸.` },
        { label: "Stress formula", body: md`With $M_y = 0$: $\sigma = M_x(I_{yy}y - I_{xy}x)/D = 1.5\times10^6\,(6.827\times10^5\,y - 1.280\times10^6\,x)/1.456\times10^{12}$.` },
        { label: "Neutral axis", body: md`$\tan\theta = I_{xy}/I_{yy} = 1.875$, so $\theta = 61.9°$ from $x$: steep, nearly along the diagonal of the Z.` },
        { label: "Stresses", body: md`Junction $(0, 100)$: $\sigma = +70.3$ MPa. Tip $(80, 100)$: $\sigma = -35.2$ MPa, compression on the "tension" side, because the tip lies beyond the inclined neutral axis. The symmetric formula $M_x y/I_{xx}$ would have given $+33.1$ MPa at both.` },
        { label: "Principal axes", body: md`Mohr's circle: centre $2.608\times10^6$, radius $2.312\times10^6$ mm⁴, so $I_\text{max} = 4.92\times10^6$ and $I_\text{min} = 2.96\times10^5$ mm⁴, with the minor principal axis at $73.2°$ to $x$.` },
      ],
      takeaway: "When Ixy ≠ 0 the neutral axis tilts towards the section's weak principal axis, and the stresses can be more than twice, and of opposite sign to, what the symmetric formula predicts.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ub-z-properties" },
    { kind: "independent", title: "On your own", templateIds: ["ub-stress", "ub-neutral-axis", "ub-principal", "ub-unsymmetric-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why the flexure formula fails for a Z-section, write down the general bending-stress formula, and say how to find the neutral axis and the principal axes.",
      keyIdeas: ["Iₓᵧ = ∫xy dA ≠ 0 without symmetry", "Plane sections: σ linear in x and y; NA through centroid", "Two moment equations give the general formula with D = IₓₓIᵧᵧ − Iₓᵧ²", "NA: σ = 0, tan θ = Iₓᵧ/Iᵧᵧ for Mᵧ = 0", "Principal axes via Mohr's circle, tan 2φ = 2Iₓᵧ/(Iᵧᵧ − Iₓₓ)", "Deflection perpendicular to the NA: vertical load gives sideways deflection"],
      modelAnswer: md`The flexure formula assumes the bending axis is a principal axis, which is guaranteed only when the section has an axis of symmetry. For a Z or angle section the product second moment $I_{xy} = \int xy\,dA$ is not zero. Plane sections stay plane, so the stress is linear in $x$ and $y$ and the neutral axis passes through the centroid; equating $\int\sigma y\,dA$ to $M_x$ and $\int \sigma x\,dA$ to $M_y$ gives two equations whose solution is $\sigma = [(M_yI_{xx} - M_xI_{xy})x + (M_xI_{yy} - M_yI_{xy})y]/(I_{xx}I_{yy} - I_{xy}^2)$. Setting it to zero gives the neutral axis, at $\tan\theta = I_{xy}/I_{yy}$ to the $x$ axis when only $M_x$ acts, and the extreme stresses are at the points farthest from that line. The second moments transform like a symmetric tensor, so Mohr's circle gives the principal values $(I_{xx}+I_{yy})/2 \pm \sqrt{((I_{xx}-I_{yy})/2)^2 + I_{xy}^2}$ at $\tan 2\phi = 2I_{xy}/(I_{yy} - I_{xx})$. Because the beam curves perpendicular to its neutral axis, a vertical load on a Z-section also deflects it sideways.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The same integrals $\int y\,dA$ and $\int x\,dA$ over part of the wall give the [[thin-walled-shear-flow|shear flow]] when the moment varies along the beam, and they need the full unsymmetric form for Z and angle stringers.
- A wing box bends under lift and drag at once: $M_x$ and $M_y$ together, and its stringers are rarely symmetric.
- A stringer that bends sideways under compression can fail by flexural–torsional buckling, a coupling of [[column-buckling|Euler buckling]] with twist, which is why stringers are attached to skins along their length.
- In finite-element beam models of airframes, each beam element carries its own $I_{xx}$, $I_{yy}$ and $I_{xy}$, or its principal axes and their angle.
- The principal-axis calculation is the eigenvalue problem of a 2 × 2 symmetric matrix, the same one as for [[tensors|principal stresses]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ub-stress", "ub-principal", "ub-cantilever-transfer"], count: 3, pass: 2 / 3 },
  ],
};
