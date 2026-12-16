import type { Lesson, Misconception, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { criticalDeg, snellDeg, thinLens } from "@/components/sims/optics";

const md = String.raw;
const RAD = Math.PI / 180;

/** Keep misconceptions that are finite and clearly apart from the answer and from each other. */
function distinct(ans: number, list: Misconception[], gap = 0.025): Misconception[] {
  const kept: Misconception[] = [];
  const far = (a: number, b: number) => Math.abs(a - b) > gap * Math.max(Math.abs(a), Math.abs(b));
  for (const m of list) {
    const v = m.value as number;
    if (Number.isFinite(v) && far(v, ans) && kept.every((k) => far(v, k.value as number))) kept.push(m);
  }
  return kept;
}

const MEDIA = {
  air: { name: "air", n: 1.0 },
  water: { name: "water", n: 1.333 },
  acrylic: { name: "acrylic", n: 1.49 },
  glass: { name: "crown glass", n: 1.52 },
  flint: { name: "flint glass", n: 1.62 },
  diamond: { name: "diamond", n: 2.42 },
};

/** Valid (from, to, angle) combinations for Snell's-law problems, precomputed so every seed works. */
const SNELL_CASES = (() => {
  const pairs = [
    [MEDIA.air, MEDIA.water],
    [MEDIA.air, MEDIA.glass],
    [MEDIA.air, MEDIA.diamond],
    [MEDIA.water, MEDIA.glass],
    [MEDIA.water, MEDIA.air],
    [MEDIA.glass, MEDIA.air],
    [MEDIA.flint, MEDIA.water],
  ] as const;
  const out: { from: { name: string; n: number }; to: { name: string; n: number }; th: number }[] = [];
  for (const [from, to] of pairs)
    for (const th of [20, 25, 30, 35, 40, 50, 60, 70]) {
      const lim = to.n < from.n ? 0.85 * criticalDeg(from.n, to.n) : 90;
      if (th < lim) out.push({ from, to, th });
    }
  return out;
})();

export const templates: ProblemTemplate[] = [
  {
    id: "opt-geo-snell",
    conceptId: "geometric-optics",
    kind: "standard",
    difficulty: 1,
    context: "refraction at a flat interface",
    generate(rng) {
      const { from, to, th } = rng.pick(SNELL_CASES);
      const ans = snellDeg(from.n, to.n, th);
      const inv = Math.asin(Math.min(1, (to.n / from.n) * Math.sin(th * RAD))) / RAD;
      return {
        prompt: md`A ray in ${from.name} ($n = ${from.n}$) meets a flat surface of ${to.name} ($n = ${to.n}$) at ${th}° from the normal. At what angle from the normal does it travel in the ${to.name}?`,
        answerLabel: "θ₂ =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [md`Snell's law: $n_1\sin\theta_1 = n_2\sin\theta_2$, with both angles measured from the normal.`, md`$\sin\theta_2 = (n_1/n_2)\sin\theta_1$; then take the inverse sine.`],
        solution: [
          md`$\sin\theta_2 = \dfrac{${from.n}}{${to.n}}\sin ${th}° = ${fmt((from.n / to.n) * Math.sin(th * RAD), 4)}$.`,
          md`$\theta_2 = ${fmt(ans, 4)}°$. ${to.n > from.n ? "Entering the higher-index medium, the ray bends toward the normal." : "Leaving for the lower-index medium, the ray bends away from the normal."}`,
        ],
        misconceptions: distinct(ans, [
          { value: inv, errorType: "conceptual", message: "The ratio is upside down: n₁ sin θ₁ = n₂ sin θ₂, so sin θ₂ = (n₁/n₂) sin θ₁. Light bends toward the normal in the higher-index medium." },
          { value: (th * from.n) / to.n, errorType: "algebraic", message: "Snell's law scales the sines of the angles, not the angles themselves." },
          { value: 90 - ans, errorType: "conceptual", message: "That angle is measured from the surface. Optical angles are measured from the normal." },
        ]),
      };
    },
  },
  {
    id: "opt-geo-critical",
    conceptId: "geometric-optics",
    kind: "standard",
    difficulty: 2,
    context: "critical angle for total internal reflection",
    generate(rng) {
      const v = rng.pick([
        { a: MEDIA.water, b: MEDIA.air, where: "a swimming pool, looking up at the surface" },
        { a: MEDIA.acrylic, b: MEDIA.air, where: "an acrylic light guide" },
        { a: MEDIA.glass, b: MEDIA.air, where: "a glass prism" },
        { a: MEDIA.diamond, b: MEDIA.air, where: "a cut diamond" },
        { a: MEDIA.flint, b: MEDIA.water, where: "a flint-glass prism immersed in water" },
        { a: MEDIA.glass, b: MEDIA.water, where: "a crown-glass window under water" },
      ]);
      const ans = criticalDeg(v.a.n, v.b.n);
      return {
        prompt: md`In ${v.where}, light travels in ${v.a.name} ($n = ${v.a.n}$) toward its boundary with ${v.b.name} ($n = ${v.b.n}$). Beyond what angle of incidence, from the normal, is it totally internally reflected?`,
        answerLabel: "θ_c =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [md`At the critical angle the refracted ray just skims the surface: $\theta_2 = 90°$.`, md`$n_1\sin\theta_c = n_2\sin 90° = n_2$.`],
        solution: [md`$\sin\theta_c = n_2/n_1 = ${v.b.n}/${v.a.n} = ${fmt(v.b.n / v.a.n, 4)}$.`, md`$\theta_c = ${fmt(ans, 4)}°$. Any ray meeting the boundary more steeply than this, measured from the normal, is reflected completely.`],
        misconceptions: distinct(ans, [
          { value: 90 - ans, errorType: "conceptual", message: "That is the angle from the surface. The critical angle is measured from the normal." },
          { value: Math.atan(v.b.n / v.a.n) / RAD, errorType: "algebraic", message: "At the critical angle sin θ_c = n₂/n₁ (because sin 90° = 1), not tan θ_c." },
          { value: Math.asin(1 / v.a.n) / RAD, errorType: "assumption", message: `The outside medium here is ${v.b.name}, not air: use its index n₂ = ${v.b.n}.` },
        ]),
      };
    },
  },
  {
    id: "opt-geo-lens-image",
    conceptId: "geometric-optics",
    kind: "standard",
    difficulty: 2,
    context: "image distance for a converging lens",
    generate(rng) {
      const f = rng.pick([5, 8, 10, 12, 15, 20]);
      const k = rng.pick([1.25, 1.5, 2.5, 3, 4, 0.5, 0.6, 0.75]);
      const dO = Math.round(f * k * 10) / 10;
      const { dI } = thinLens(f, dO);
      const virtual = dI < 0;
      return {
        prompt: md`An object stands ${dO} cm in front of a thin converging lens of focal length ${f} cm. Where is its image? Give $d_i$ in centimetres: positive for a real image on the far side of the lens, negative for a virtual image on the object's side.`,
        answerLabel: "d_i =",
        answer: { type: "numeric", value: dI, unit: "cm", relTol: 0.01 },
        hints: [md`Thin-lens equation: $\dfrac{1}{d_o} + \dfrac{1}{d_i} = \dfrac{1}{f}$.`, md`$\dfrac{1}{d_i} = \dfrac{1}{${f}} - \dfrac{1}{${dO}}$. Don't forget to take the reciprocal at the end.`],
        solution: [
          md`$\dfrac{1}{d_i} = \dfrac{1}{${f}} - \dfrac{1}{${dO}} = ${fmt(1 / f - 1 / dO, 4)}\ \text{cm}^{-1}$.`,
          md`$d_i = ${fmt(dI, 4)}$ cm.`,
          virtual
            ? md`The object is inside the focal length, so the rays still diverge after the lens: the image is virtual, on the object's side, upright and magnified ($m = ${fmt(-dI / dO, 3)}$). This is a magnifying glass.`
            : md`The image is real and inverted, with $m = -d_i/d_o = ${fmt(-dI / dO, 3)}$; it could be caught on a screen.`,
        ],
        misconceptions: distinct(dI, [
          { value: 1 / (1 / f + 1 / dO), errorType: "algebraic", message: "1/d_i = 1/f − 1/d_o: subtract, don't add." },
          { value: 1 / f - 1 / dO, errorType: "algebraic", message: "That is 1/d_i in cm⁻¹. Take the reciprocal to get d_i." },
          { value: -dI, errorType: "sign", message: virtual ? "With the object inside f the image is virtual, which this convention makes negative." : "A real image on the far side of a converging lens has positive d_i." },
        ]),
      };
    },
  },
  {
    id: "opt-geo-magnification",
    conceptId: "geometric-optics",
    kind: "standard",
    difficulty: 2,
    context: "image height and orientation",
    generate(rng) {
      const f = rng.pick([10, 15, 20, 25]);
      const k = rng.pick([1.5, 2.5, 3, 5, 0.5, 0.8]);
      const dO = f * k;
      const hO = rng.pick([1, 1.5, 2, 3, 5]);
      const { dI, m } = thinLens(f, dO);
      const hI = m * hO;
      return {
        prompt: md`A ${hO} cm tall object is ${dO} cm from a converging lens with $f = ${f}$ cm. What is the height of its image? Give it a sign: positive if upright, negative if inverted.`,
        answerLabel: "h_i =",
        answer: { type: "numeric", value: hI, unit: "cm", relTol: 0.01 },
        hints: [md`First find $d_i$ from $1/d_o + 1/d_i = 1/f$.`, md`Magnification $m = h_i/h_o = -d_i/d_o$.`],
        solution: [
          md`$d_i = \left(\dfrac{1}{${f}} - \dfrac{1}{${dO}}\right)^{-1} = ${fmt(dI, 4)}$ cm.`,
          md`$m = -d_i/d_o = -${fmt(dI, 4)}/${dO} = ${fmt(m, 4)}$, so $h_i = ${fmt(m, 4)}\times${hO} = ${fmt(hI, 4)}$ cm.`,
          m < 0 ? "Negative: the real image is inverted." : "Positive: the virtual image is upright, as in a magnifying glass.",
        ],
        misconceptions: distinct(hI, [
          { value: -hI, errorType: "sign", message: m < 0 ? "A real image formed by a single converging lens is inverted, so h_i is negative." : "A virtual image from a converging lens is upright, so h_i is positive." },
          { value: (-dO / dI) * hO, errorType: "algebraic", message: "The magnification is −d_i/d_o (image distance over object distance), not the other way up." },
          { value: (f / dO) * hO, errorType: "conceptual", message: "m depends on d_i/d_o; find the image distance first." },
        ]),
      };
    },
  },
  {
    id: "opt-geo-diverging",
    conceptId: "geometric-optics",
    kind: "standard",
    difficulty: 3,
    context: "virtual image from a diverging lens",
    generate(rng) {
      const F = rng.pick([10, 15, 20, 30]);
      const dO = rng.pick([12, 20, 25, 40, 60]);
      const { dI, m } = thinLens(-F, dO);
      return {
        prompt: md`A diverging lens (as in glasses for short sight) has a focal length of magnitude ${F} cm. An object is ${dO} cm in front of it. Find the image distance $d_i$ in centimetres, with the real-is-positive sign convention.`,
        answerLabel: "d_i =",
        answer: { type: "numeric", value: dI, unit: "cm", relTol: 0.01 },
        hints: [md`A diverging lens has a negative focal length: $f = -${F}$ cm.`, md`$\dfrac{1}{d_i} = \dfrac{1}{f} - \dfrac{1}{d_o} = -\dfrac{1}{${F}} - \dfrac{1}{${dO}}$.`],
        solution: [
          md`$\dfrac{1}{d_i} = -\dfrac{1}{${F}} - \dfrac{1}{${dO}} = ${fmt(1 / dI, 4)}\ \text{cm}^{-1}$, so $d_i = ${fmt(dI, 4)}$ cm.`,
          md`Negative: a virtual image on the object's side, upright and smaller ($m = ${fmt(m, 3)}$). A diverging lens always makes a reduced, upright, virtual image of a real object, between the lens and its focal point.`,
        ],
        misconceptions: distinct(dI, [
          { value: 1 / (1 / F - 1 / dO), errorType: "sign", message: "A diverging lens has a negative focal length, f = −|f|." },
          { value: -dI, errorType: "sign", message: "The image is virtual, on the object's side: d_i is negative." },
          { value: 1 / dI, errorType: "algebraic", message: "That is 1/d_i. Take the reciprocal." },
        ]),
      };
    },
  },
  {
    id: "opt-geo-concept",
    conceptId: "geometric-optics",
    kind: "conceptual",
    difficulty: 2,
    context: "reasoning with rays",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "When light passes from air into glass, which of these stays the same?",
          options: ["Its frequency", "Its speed", "Its wavelength", "Its direction, whatever the angle"],
          fb: ["Right. The wave crests arrive at the boundary at the same rate they leave it, so f is fixed; v = c/n and λ = λ₀/n both drop.", "Light slows to c/n in glass.", "The wavelength shrinks to λ₀/n because the speed drops while the frequency stays fixed.", "Only a ray along the normal goes straight on; others bend."],
        },
        {
          prompt: "You cover the upper half of a converging lens that is projecting the image of a candle onto a screen. The image:",
          options: ["Stays complete but becomes dimmer", "Loses its upper half", "Loses its lower half", "Becomes virtual"],
          fb: ["Right. Every part of the lens receives light from every point of the candle and sends it to the matching image point; blocking half the lens halves the light, not the picture.", "Each image point is formed by rays through the whole lens, so no part of the image disappears.", "Each image point is formed by rays through the whole lens, so no part of the image disappears.", "Whether the image is real depends on d_o and f, not on how much of the lens is used."],
        },
        {
          prompt: "Total internal reflection can occur when light:",
          options: ["Travels toward a lower-index medium at more than the critical angle", "Travels toward a higher-index medium at a steep enough angle", "Meets any interface at more than 45°", "Hits a silvered surface"],
          fb: ["Right. Only then can n₁ sin θ₁ exceed n₂, leaving no real refraction angle.", "Going into a higher index, sin θ₂ = (n₁/n₂) sin θ₁ is always less than 1, so a refracted ray always exists.", "The critical angle depends on the two indices; 45° is not special.", "A mirror reflects by a different mechanism and never reflects all the light."],
        },
        {
          prompt: "An object sits between a converging lens and its focal point. Its image is:",
          options: ["Virtual, upright and magnified, on the object's side", "Real, inverted and magnified", "Real, inverted and diminished", "Not formed at all"],
          fb: ["Right. The rays still diverge after the lens; traced back, they meet behind the object. This is the magnifying glass.", "That happens for f < d_o < 2f.", "That happens for d_o > 2f.", "No image forms only for an object exactly at the focal point (the image is at infinity)."],
        },
        {
          prompt: "A coin at the bottom of a pool looks shallower than it is because:",
          options: ["Rays from it bend away from the normal as they leave the water, so they seem to come from a higher point", "Water magnifies everything by its refractive index", "Light reflects off the surface before reaching you", "Light travels faster in water"],
          fb: ["Right. Your eye traces the bent rays back in straight lines; near-vertical viewing gives an apparent depth of about the real depth divided by 1.33.", "Refraction at a flat surface shifts the apparent position; it does not uniformly magnify.", "The light you see from the coin is refracted, not reflected.", "Light is slower in water: v = c/n."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what happens to the wave at the boundary, or trace two rays from one point of the object."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "opt-geo-fibre",
    conceptId: "geometric-optics",
    kind: "transfer",
    difficulty: 4,
    context: "acceptance angle of an optical fibre",
    alsoExercises: ["trigonometry"],
    generate(rng) {
      const n1 = rng.pick([1.46, 1.48, 1.5, 1.52]);
      const n2 = Math.round((n1 - rng.pick([0.01, 0.015, 0.02, 0.03, 0.05])) * 1000) / 1000;
      const na = Math.sqrt(n1 * n1 - n2 * n2);
      const ans = Math.asin(na) / RAD;
      const tc = criticalDeg(n1, n2);
      return {
        prompt: md`An optical fibre has a core of index $n_1 = ${n1}$ and a cladding of index $n_2 = ${n2}$. Light enters the flat end face from air. What is the largest angle to the fibre's axis at which incoming light is still trapped in the core by total internal reflection?`,
        answerLabel: "θ_max =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [
          md`Inside, the ray must meet the core–cladding wall at least at the critical angle $\theta_c$, with $\sin\theta_c = n_2/n_1$. Its angle to the axis is then at most $90° - \theta_c$.`,
          md`At the end face, Snell's law links the outside angle $\theta$ to the inside angle $\theta'$ to the axis: $\sin\theta = n_1\sin\theta'$.`,
          md`$n_1\sin(90° - \theta_c) = n_1\cos\theta_c = \sqrt{n_1^2 - n_2^2}$.`,
        ],
        solution: [
          md`Critical angle at the wall: $\theta_c = \arcsin(${n2}/${n1}) = ${fmt(tc, 4)}°$, so inside the core the ray may make at most $${fmt(90 - tc, 4)}°$ with the axis.`,
          md`Refraction at the end face: $\sin\theta_{\max} = n_1\sin(90° - \theta_c) = n_1\cos\theta_c = \sqrt{n_1^2 - n_2^2} = ${fmt(na, 4)}$.`,
          md`$\theta_{\max} = ${fmt(ans, 4)}°$. The quantity $\sqrt{n_1^2 - n_2^2}$ is the fibre's numerical aperture: a small index step gives a narrow acceptance cone.`,
        ],
        misconceptions: distinct(ans, [
          { value: tc, errorType: "conceptual", message: "That is the critical angle at the core–cladding wall, measured from the wall's normal. The question asks for the angle to the fibre's axis outside the fibre." },
          { value: 90 - tc, errorType: "assumption", message: "That is the largest angle inside the core. The ray also refracts at the end face: sin θ = n₁ sin θ′." },
          { value: Math.asin(Math.min(1, n1 - n2)) / RAD, errorType: "algebraic", message: "The numerical aperture is √(n₁² − n₂²), not n₁ − n₂." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "geometric-optics",
  minutes: 45,
  objective: "Trace light through flat surfaces and thin lenses: apply the law of reflection and Snell's law, find critical angles, and locate and size images with the thin-lens equation and its sign convention.",
  stages: [
    {
      kind: "motivation",
      title: "Bending light on purpose",
      body: md`Your eye, a phone camera, a pair of glasses, a microscope and the fibre carrying this page to you all work by bending light at surfaces. Whenever the wavelength is much smaller than the objects involved, light travels in straight lines called rays, and two rules decide what happens at a surface: reflection and refraction. From them follow the bent straw in a glass, the sparkle of a diamond, the way a lens forms an image, and how much a fibre can carry.`,
    },
    {
      kind: "intuition",
      title: "Slower light turns toward the normal",
      body: md`Light travels more slowly in glass or water than in air: at $c/n$, where $n$ is the refractive index. Picture a line of people marching arm in arm from pavement onto sand at an angle. The end that reaches the sand first slows down first, so the whole line swings round to march more steeply into the sand. A light wavefront does the same: entering a slower medium it turns **toward** the normal (the line perpendicular to the surface); leaving it, **away** from the normal.

Going from slow to fast, the ray bends away from the normal, and at a steep enough angle it would have to bend beyond 90°. It can't, so all the light reflects back: **total internal reflection**, which keeps light inside an optical fibre.

A lens is a piece of glass whose surfaces are tilted more the farther you go from its centre, so rays far from the axis are bent more. For a converging lens, rays arriving parallel to the axis all cross at one point, the focal point.`,
      question: {
        type: "choice",
        prompt: "A ray passes from water (n = 1.33) into glass (n = 1.52) at an angle. It bends:",
        options: ["Toward the normal, because light is slower in the glass", "Away from the normal, because glass is a solid", "Not at all, because both are transparent", "Toward the normal only if it is red light"],
        explanation: "What matters is the change in speed. Glass has the higher index, so the light slows and turns toward the normal.",
      },
    },
    {
      kind: "formal",
      title: "Reflection, Snell's law and the thin-lens equation",
      body: md`**Refractive index.** $n = c/v$, where $v$ is the speed of light in the medium ($n \approx 1.000$ for air, 1.333 for water, about 1.5 for glass, 2.42 for diamond). The frequency is fixed across a boundary, so the wavelength inside is $\lambda = \lambda_0/n$.

**Reflection.** The angle of reflection equals the angle of incidence, both measured from the normal.

**Refraction (Snell's law).**
$$n_1\sin\theta_1 = n_2\sin\theta_2.$$

**Total internal reflection.** Going from $n_1$ into a lower index $n_2$, the refraction angle reaches 90° at the critical angle
$$\sin\theta_c = \frac{n_2}{n_1}.$$
For $\theta_1 > \theta_c$ there is no refracted ray and all the light reflects.

**Thin lenses.** Measure the object distance $d_o$ and image distance $d_i$ from the lens. In the real-is-positive convention:
$$\frac{1}{d_o} + \frac{1}{d_i} = \frac{1}{f},\qquad m = \frac{h_i}{h_o} = -\frac{d_i}{d_o}.$$

| Quantity | Positive | Negative |
|---|---|---|
| $f$ | converging lens | diverging lens |
| $d_i$ | real image, on the far side | virtual image, on the object's side |
| $m$ | upright image | inverted image |

The focal length follows from the lens's shape (the lensmaker's equation, $1/f = (n - 1)(1/R_1 - 1/R_2)$), and its power in dioptres is $1/f$ with $f$ in metres.

**Three principal rays** locate any image: a ray parallel to the axis leaves through the far focal point; a ray through the centre goes straight on; a ray through the near focal point leaves parallel to the axis.

**Assumptions.** Rays close to the axis and at small angles to it (paraxial), a lens thin compared with $d_o$, $d_i$ and $f$, and a single wavelength. Steep rays focus slightly short (spherical aberration), and because $n$ varies with wavelength, different colours focus at different points (chromatic aberration).`,
    },
    {
      kind: "visualize",
      title: "Ray diagram",
      simId: "thin-lens-rays",
      params: { kind: 0, f: 10, dO: 30, hO: 2 },
      intro: md`The three principal rays from the tip of the object, traced through a thin lens. Real rays are solid; the dashed lines are backward extensions that locate a virtual image. The vertical scale is stretched so the arrows are easy to see; ray directions follow the thin-lens model exactly.`,
      prediction: {
        type: "choice",
        prompt: "Slide the object from 30 cm toward the focal point at 10 cm. The real image:",
        options: ["Moves away from the lens and grows, running off to infinity as the object reaches F", "Moves toward the lens and shrinks", "Stays where it is but grows", "Flips upright as soon as the object passes 2f"],
        explanation: "As d_o falls toward f, 1/d_i = 1/f − 1/d_o falls toward zero, so d_i and |m| = d_i/d_o grow without bound. The image stays inverted until the object crosses F.",
      },
      explore: md`Find the object distance where the image is the same size as the object ($d_o = 2f$). Push the object inside $f$ and watch the rays diverge: the image jumps to the object's side, upright and enlarged. Switch to a diverging lens: wherever you put the object, the image is virtual, upright and smaller.`,
    },
    {
      kind: "worked",
      title: "Worked example: a projector and a magnifying glass from one lens",
      problem: md`A converging lens has $f = 10$ cm. A 2 cm object is placed (a) 30 cm and (b) 5 cm from it. Find the image in each case.`,
      steps: [
        { label: "(a) Image distance", body: md`$\dfrac{1}{d_i} = \dfrac{1}{10} - \dfrac{1}{30} = \dfrac{2}{30}$, so $d_i = 15$ cm: a real image 15 cm beyond the lens.` },
        { label: "(a) Size", body: md`$m = -d_i/d_o = -15/30 = -0.5$, so $h_i = -1$ cm: inverted and half size. A camera works in this regime, with the object far beyond $2f$.` },
        { label: "(b) Image distance", body: md`$\dfrac{1}{d_i} = \dfrac{1}{10} - \dfrac{1}{5} = -\dfrac{1}{10}$, so $d_i = -10$ cm. The minus sign means a virtual image on the object's side of the lens.` },
        { label: "(b) Size", body: md`$m = -(-10)/5 = +2$, so $h_i = +4$ cm: upright and twice as tall. You see it by looking through the lens: a magnifying glass.` },
        { label: "Check with rays", body: md`In (b) the ray through the centre and the ray leaving through the far focal point diverge; extended backwards they meet 10 cm in front of the lens, 4 cm above the axis. The sign convention is doing the bookkeeping that the dashed lines do in the diagram.` },
      ],
      takeaway: "Solve for 1/d_i, take the reciprocal, and let the signs tell you whether the image is real or virtual, inverted or upright.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "opt-geo-lens-image" },
    { kind: "independent", title: "On your own", templateIds: ["opt-geo-snell", "opt-geo-critical", "opt-geo-magnification", "opt-geo-diverging", "opt-geo-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why light bends at a boundary, state Snell's law and the condition for total internal reflection, and explain how the thin-lens equation and its signs tell you where an image is and what it looks like.",
      keyIdeas: ["n = c/v; light slows in denser media and the frequency stays fixed", "n₁ sin θ₁ = n₂ sin θ₂ with angles from the normal", "Total internal reflection beyond sin θ_c = n₂/n₁, only going toward lower n", "1/d_o + 1/d_i = 1/f and m = −d_i/d_o", "Negative d_i means a virtual image; negative m an inverted one; diverging lenses have f < 0", "Paraxial, thin-lens assumptions"],
      modelAnswer: md`Light travels at $c/n$ in a medium. When a wavefront meets a boundary at an angle, the part that enters the slower medium first slows first, so the wave turns toward the normal; the frequency is unchanged and the wavelength shrinks. Snell's law, $n_1\sin\theta_1 = n_2\sin\theta_2$, quantifies this with angles measured from the normal. Going toward a lower index the ray bends away from the normal, and beyond the critical angle $\sin\theta_c = n_2/n_1$ no refracted ray exists, so all the light reflects. A thin lens bends rays so that $1/d_o + 1/d_i = 1/f$, with magnification $m = -d_i/d_o$. A positive $d_i$ is a real image on the far side; a negative one is virtual, on the object's side. Negative $m$ means inverted. Converging lenses have $f > 0$ and diverging lenses $f < 0$. All of this assumes paraxial rays and a thin lens.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Optical fibres guide light by total internal reflection; their acceptance cone is set by the core and cladding indices.
- Cameras, eyes and projectors are lenses forming real images; glasses add a lens whose power in dioptres, $1/f$, corrects the eye's own focus.
- Snell's law also follows from Fermat's principle: light takes the path of least time, a minimisation you can do with a [[derivative]].
- Ray optics fails when apertures and features approach the wavelength. Then [[wave-optics]] takes over: diffraction sets the sharpest image any lens can form.
- The same refraction law bends sound in the atmosphere and the ocean, and seismic waves in the Earth, wherever the wave speed changes: see the [[wave-equation]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["opt-geo-lens-image", "opt-geo-magnification", "opt-geo-fibre"], count: 3, pass: 2 / 3 },
  ],
};
