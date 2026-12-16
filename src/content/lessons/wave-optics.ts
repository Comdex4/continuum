import type { Lesson, Misconception, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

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

const LASERS = [
  { nm: 405, name: "a 405 nm violet diode laser" },
  { nm: 532, name: "a 532 nm green laser" },
  { nm: 632.8, name: "a 632.8 nm helium–neon laser" },
  { nm: 650, name: "a 650 nm red diode laser" },
];

export const templates: ProblemTemplate[] = [
  {
    id: "opt-wave-fringe-spacing",
    conceptId: "wave-optics",
    kind: "standard",
    difficulty: 1,
    context: "fringe spacing in Young's double slit",
    generate(rng) {
      const las = rng.pick(LASERS);
      const d = rng.pick([0.1, 0.15, 0.2, 0.25, 0.3, 0.5]);
      const L = rng.pick([1, 1.5, 2, 2.5, 3]);
      const ans = ((las.nm * 1e-9 * L) / (d * 1e-3)) * 1e3;
      return {
        prompt: md`Light from ${las.name} falls on two narrow slits ${d} mm apart. On a screen ${L} m away, how far apart are neighbouring bright fringes near the centre?`,
        answerLabel: "Δy =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [md`Bright fringes satisfy $d\sin\theta = m\lambda$. Near the centre, $\sin\theta \approx \tan\theta = y/L$.`, md`So $y_m = m\lambda L/d$ and the spacing is $\Delta y = \lambda L/d$. Put every length in metres.`],
        solution: [md`$\Delta y = \dfrac{\lambda L}{d} = \dfrac{${las.nm}\times10^{-9}\text{ m}\times${L}\text{ m}}{${d}\times10^{-3}\text{ m}} = ${fmt(ans / 1e3, 4)}$ m $= ${fmt(ans, 4)}$ mm.`, "Closer slits or a longer wavelength spread the fringes out."],
        misconceptions: distinct(ans, [
          { value: ans / 2, errorType: "algebraic", message: "Neighbouring bright fringes differ by one whole wavelength of path, Δy = λL/d; λL/(2d) is the distance from a bright fringe to the next dark one." },
          { value: ((d * 1e-3 * L) / (las.nm * 1e-9)) * 1e3, errorType: "algebraic", message: "Δy = λL/d: the spacing grows with wavelength and shrinks as the slits move apart." },
        ]),
      };
    },
  },
  {
    id: "opt-wave-unknown-wavelength",
    conceptId: "wave-optics",
    kind: "standard",
    difficulty: 2,
    context: "measuring a wavelength from fringes",
    generate(rng) {
      const d = rng.pick([0.15, 0.2, 0.25, 0.3]);
      const L = rng.pick([1, 1.2, 1.5, 2]);
      const lam = rng.pick([450, 488, 515, 532, 589, 633, 650]);
      const N = rng.pick([6, 8, 11]);
      const span = Math.round(((N - 1) * lam * 1e-9 * L) / (d * 1e-3) * 1e4) / 10; // mm, 0.1 mm resolution
      const ans = ((d * 1e-3 * span * 1e-3) / ((N - 1) * L)) * 1e9;
      return {
        prompt: md`In a double-slit experiment with slits ${d} mm apart and a screen ${L} m away, the centres of ${N} consecutive bright fringes span ${span} mm, from the first to the last. What is the wavelength of the light?`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
        hints: [md`${N} bright fringes span ${N - 1} fringe spacings, not ${N}.`, md`$\Delta y = \lambda L/d$, so $\lambda = d\,\Delta y/L$.`],
        solution: [
          md`Fringe spacing: $\Delta y = ${span}/${N - 1} = ${fmt(span / (N - 1), 4)}$ mm.`,
          md`$\lambda = \dfrac{d\,\Delta y}{L} = \dfrac{${d}\times10^{-3}\times${fmt(span / (N - 1), 4)}\times10^{-3}}{${L}}$ m $= ${fmt(ans, 4)}$ nm.`,
          "Measuring across many fringes and dividing reduces the effect of the uncertainty in locating each one.",
        ],
        misconceptions: distinct(ans, [
          { value: ((d * 1e-3 * span * 1e-3) / (N * L)) * 1e9, errorType: "arithmetic", message: `${N} fringes have only ${N - 1} gaps between them: divide the span by ${N - 1}.` },
          { value: ((d * 1e-3 * span * 1e-3) / L) * 1e9, errorType: "conceptual", message: "The span covers several fringe spacings. Divide by the number of gaps first." },
        ]),
      };
    },
  },
  {
    id: "opt-wave-thin-film",
    conceptId: "wave-optics",
    kind: "standard",
    difficulty: 3,
    context: "thin-film interference and coatings",
    generate(rng) {
      const lam = rng.pick([500, 520, 550, 580, 600]);
      const v = rng.pick(["coating", "soap-bright", "soap-dark"] as const);
      if (v === "coating") {
        const n = 1.38;
        const ans = lam / (4 * n);
        return {
          prompt: md`A camera lens (glass, $n = 1.52$) is given an anti-reflection coating of magnesium fluoride ($n = ${n}$). What is the thinnest coating that cancels the reflection of ${lam} nm light at normal incidence?`,
          answerLabel: "t =",
          answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
          hints: [md`Reflection off a higher-index medium flips the phase by half a wavelength. Here the light reflects off air→MgF₂ and off MgF₂→glass: both are flips, so they cancel out.`, md`Then destructive interference needs the extra path $2nt$ to be half a wavelength: $2nt = \lambda/2$.`],
          solution: [md`Both reflections flip, so only the path difference matters: $2nt = \lambda/2$.`, md`$t = \dfrac{\lambda}{4n} = \dfrac{${lam}}{4\times${n}} = ${fmt(ans, 4)}$ nm: a "quarter-wave" layer, a quarter of the wavelength inside the coating.`],
          misconceptions: distinct(ans, [
            { value: lam / 4, errorType: "conceptual", message: "Inside the coating the wavelength is λ/n, so the quarter wave is λ/(4n)." },
            { value: lam / (2 * n), errorType: "conceptual", message: "Both reflections are off higher-index surfaces, so both flip phase. Cancellation then needs 2nt = λ/2." },
          ]),
        };
      }
      const n = 1.33;
      const bright = v === "soap-bright";
      const ans = bright ? lam / (4 * n) : lam / (2 * n);
      return {
        prompt: bright
          ? md`A soap film ($n = ${n}$) hangs in air. What is the thinnest film that strongly reflects ${lam} nm light at normal incidence?`
          : md`A soap film ($n = ${n}$) hangs in air. Apart from a film so thin it is black, what is the thinnest film that reflects no ${lam} nm light at normal incidence?`,
        answerLabel: "t =",
        answer: { type: "numeric", value: ans, unit: "nm", relTol: 0.01 },
        hints: [md`Reflection at the front (air→soap) flips the phase by half a wavelength; reflection at the back (soap→air) does not.`, bright ? md`With one flip, constructive interference needs $2nt = (m + \tfrac12)\lambda$; take $m = 0$.` : md`With one flip, destructive interference needs $2nt = m\lambda$; take $m = 1$.`],
        solution: bright
          ? [md`One reflection flips, so the two reflected waves reinforce when $2nt = \lambda/2$.`, md`$t = \dfrac{\lambda}{4n} = \dfrac{${lam}}{4\times${n}} = ${fmt(ans, 4)}$ nm.`]
          : [md`One reflection flips, so the reflected waves cancel when $2nt$ is a whole number of wavelengths. $m = 0$ is the vanishingly thin black film; the next is $2nt = \lambda$.`, md`$t = \dfrac{\lambda}{2n} = \dfrac{${lam}}{2\times${n}} = ${fmt(ans, 4)}$ nm.`],
        misconceptions: distinct(ans, [
          { value: bright ? lam / (2 * n) : lam / (4 * n), errorType: "conceptual", message: "Only the front reflection (off the higher-index soap) flips phase. That half-wavelength flip swaps the conditions for bright and dark." },
          { value: bright ? lam / 4 : lam / 2, errorType: "conceptual", message: "Inside the film the wavelength is λ/n: the path difference that counts is 2nt." },
        ]),
      };
    },
  },
  {
    id: "opt-wave-single-slit",
    conceptId: "wave-optics",
    kind: "standard",
    difficulty: 2,
    context: "width of a single-slit diffraction peak",
    generate(rng) {
      const las = rng.pick(LASERS);
      const a = rng.pick([20, 40, 50, 80, 100]);
      const L = rng.pick([1, 1.5, 2, 2.5]);
      const ans = ((2 * las.nm * 1e-9 * L) / (a * 1e-6)) * 1e3;
      return {
        prompt: md`Light from ${las.name} passes through a single slit ${a} μm wide. How wide is the central bright band, between the first dark fringes on either side, on a screen ${L} m away?`,
        answerLabel: "width =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.01 },
        hints: [md`Single-slit minima: $a\sin\theta = m\lambda$, $m = \pm1, \pm2, \dots$`, md`The central maximum runs from $m = -1$ to $m = +1$: half-width $y_1 \approx \lambda L/a$.`],
        solution: [md`$y_1 = \dfrac{\lambda L}{a} = \dfrac{${las.nm}\times10^{-9}\times${L}}{${a}\times10^{-6}}$ m $= ${fmt(ans / 2, 4)}$ mm.`, md`Full width $2y_1 = ${fmt(ans, 4)}$ mm. Narrower slits make wider patterns: the light spreads more the more tightly it is confined.`],
        misconceptions: distinct(ans, [
          { value: ans / 2, errorType: "conceptual", message: "That is the distance from the centre to the first dark fringe. The band runs to the dark fringes on both sides: 2λL/a." },
          { value: ans / 4, errorType: "conceptual", message: "The first single-slit minimum is at a sin θ = λ, not λ/2: the slit splits into halves whose contributions cancel in pairs." },
        ]),
      };
    },
  },
  {
    id: "opt-wave-grating",
    conceptId: "wave-optics",
    kind: "standard",
    difficulty: 3,
    context: "diffraction grating angles",
    generate(rng) {
      const cases: { lines: number; nm: number; src: string; m: number }[] = [];
      for (const lines of [300, 600, 1200])
        for (const [nm, src] of [[435.8, "the blue mercury line"], [546.1, "the green mercury line"], [589.3, "sodium light"], [656.3, "hydrogen's red H-alpha line"]] as const)
          for (const m of [1, 2]) if ((m * nm * 1e-9 * lines * 1e3) < 0.95) cases.push({ lines, nm, src, m });
      const c = rng.pick(cases);
      const d = 1e-3 / c.lines;
      const s = (c.m * c.nm * 1e-9) / d;
      const ans = Math.asin(s) / RAD;
      return {
        prompt: md`A diffraction grating has ${c.lines} lines per millimetre. At what angle from the straight-through direction does the order $m = ${c.m}$ of ${c.src} (${c.nm} nm) appear, for light arriving perpendicular to the grating?`,
        answerLabel: "θ =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [md`The line spacing is $d = 1/(\text{lines per metre})$.`, md`Grating equation: $d\sin\theta = m\lambda$.`],
        solution: [md`$d = 1/(${c.lines}\times10^{3}\text{ m}^{-1}) = ${fmt(d * 1e6, 4)}$ μm.`, md`$\sin\theta = m\lambda/d = ${c.m}\times${c.nm}\times10^{-9}/${fmt(d, 4)} = ${fmt(s, 4)}$, so $\theta = ${fmt(ans, 4)}°$.`],
        misconceptions: distinct(ans, [
          { value: Math.asin((c.nm * 1e-9) / d) / RAD, errorType: "conceptual", message: `This asks for order m = ${c.m}: d sin θ = mλ.` },
          { value: s / RAD, errorType: "assumption", message: "The small-angle approximation sin θ ≈ θ fails at grating angles this large; take the inverse sine." },
        ]),
      };
    },
  },
  {
    id: "opt-wave-rayleigh",
    conceptId: "wave-optics",
    kind: "standard",
    difficulty: 3,
    context: "diffraction-limited angular resolution",
    generate(rng) {
      const v = rng.pick([
        { what: "the human eye with a pupil", D: rng.pick([3, 5, 7]), unit: "mm", s: 1e-3 },
        { what: "a backyard telescope with an aperture", D: rng.pick([100, 150, 200]), unit: "mm", s: 1e-3 },
        { what: "the Hubble Space Telescope, with its primary mirror", D: 2.4, unit: "m", s: 1 },
      ]);
      const lam = rng.pick([450, 550, 650]);
      const D = v.D * v.s;
      const ans = ((1.22 * lam * 1e-9) / D) * 1e6;
      return {
        prompt: md`What is the smallest angular separation, in microradians, of two point sources that ${v.what} ${v.D} ${v.unit} across can just resolve in ${lam} nm light, by the Rayleigh criterion?`,
        answerLabel: "θ_min (μrad) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`A circular aperture of diameter $D$ blurs a point into an Airy disc whose first dark ring is at $\sin\theta = 1.22\lambda/D$.`, md`Rayleigh: two points are just resolved when one's central peak sits on the other's first dark ring.`],
        solution: [md`$\theta_{\min} = 1.22\lambda/D = 1.22\times${lam}\times10^{-9}/${fmt(D, 3)}$ m $= ${fmt(ans * 1e-6, 4)}$ rad $= ${fmt(ans, 4)}$ μrad.`, "No magnification can recover detail finer than this: a bigger aperture or a shorter wavelength is the only way."],
        misconceptions: distinct(ans, [
          { value: ((lam * 1e-9) / D) * 1e6, errorType: "conceptual", message: "λ/D is the first zero for a slit. A circular aperture's first dark ring is at 1.22λ/D." },
          { value: ((1.22 * lam * 1e-9) / (D / 2)) * 1e6, errorType: "algebraic", message: "D is the diameter of the aperture, not its radius." },
        ]),
      };
    },
  },
  {
    id: "opt-wave-concept",
    conceptId: "wave-optics",
    kind: "conceptual",
    difficulty: 2,
    context: "reading interference and diffraction patterns",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "In Young's experiment the two slits are moved closer together. The fringes on the screen:",
          options: ["Spread farther apart", "Move closer together", "Stay the same", "Disappear"],
          fb: ["Right: Δy = λL/d, so smaller d means wider spacing. Small features make big patterns.", "Spacing is inversely proportional to d.", "Spacing depends on d through Δy = λL/d.", "They remain, as long as the light from both slits is coherent."],
        },
        {
          prompt: "Just before it bursts, the top of a vertical soap film looks black in reflected light. Why?",
          options: ["The film is much thinner than a wavelength, and only the front reflection flips phase, so the two reflections cancel", "The film has absorbed all the light", "The light passes through without reflecting at all", "The film has become thicker than the coherence length"],
          fb: ["Right. With almost no path difference, the half-wave flip at the front surface makes the two reflections cancel for every colour.", "Soap films absorb very little.", "Some light reflects at each surface; the two reflections cancel.", "A very thick film would wash out the colours to white, not black."],
        },
        {
          prompt: "A grating with the same line spacing but more lines illuminated makes its bright maxima:",
          options: ["Sharper, at the same angles", "Wider, at the same angles", "Sharper, at larger angles", "Move to smaller angles"],
          fb: ["Right. The angles come from d sin θ = mλ; the width of each maximum shrinks as 1/N, which is why gratings separate close wavelengths.", "More lines narrow the peaks.", "The angles depend only on d and λ.", "The angles depend only on d and λ."],
        },
        {
          prompt: "Why can't an ordinary light microscope show the shape of a 50 nm virus, however much it magnifies?",
          options: ["Diffraction blurs every point into a spot about half a wavelength or more across, a few hundred nanometres", "The lenses are not made accurately enough", "Viruses are transparent", "The image would be too dim"],
          fb: ["Right. Resolution is limited by λ and the aperture, not by magnification. Electron microscopes beat it with much shorter wavelengths.", "Even a perfect lens is diffraction-limited.", "Staining can make them visible, but not resolve their shape.", "Brightness can be raised; diffraction blur cannot be removed by magnifying."],
        },
        {
          prompt: "Red light (650 nm) and blue light (450 nm) pass in turn through the same double slit. The red fringes are:",
          options: ["Farther apart, by the ratio 650/450", "Closer together", "Equally spaced", "Absent, because red light doesn't diffract"],
          fb: ["Right: Δy = λL/d is proportional to the wavelength.", "Longer wavelengths spread more, not less.", "Spacing is proportional to λ.", "All light diffracts; longer wavelengths diffract more."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Count path differences in wavelengths, and remember that small features make wide patterns."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "opt-wave-disc-pitch",
    conceptId: "wave-optics",
    kind: "transfer",
    difficulty: 4,
    context: "measuring a CD or DVD track pitch with a laser",
    alsoExercises: ["trigonometry"],
    generate(rng) {
      const disc = rng.pick([
        { name: "CD", pitch: 1.6 },
        { name: "DVD", pitch: 0.74 },
      ]);
      const las = rng.pick(LASERS);
      const L = rng.pick([0.1, 0.15, 0.2]);
      const th = Math.asin((las.nm * 1e-3) / disc.pitch);
      const S = Math.round(2 * L * Math.tan(th) * 1000) / 10; // cm, 1 mm resolution
      const half = S / 200; // m
      const sinT = half / Math.hypot(half, L);
      const ans = (las.nm * 1e-3) / sinT;
      return {
        prompt: md`To measure the track spacing of a ${disc.name}, you shine ${las.name} perpendicularly onto the disc through a small hole in a card held parallel to it, ${Math.round(L * 100)} cm away. The tracks act as a reflection grating. The two first-order spots land on the card on either side of the hole, ${S} cm apart. What is the track spacing, in micrometres?`,
        answerLabel: "d =",
        answer: { type: "numeric", value: ans, unit: "um", relTol: 0.01 },
        hints: [
          md`Each first-order spot is $S/2$ from the hole, so $\tan\theta = (S/2)/L$.`,
          md`The angle is large: find $\theta$ (or $\sin\theta$) exactly rather than using $\sin\theta \approx \tan\theta$.`,
          md`Grating equation for the first order: $d\sin\theta = \lambda$.`,
        ],
        solution: [
          md`$\tan\theta = ${fmt(half * 100, 4)}/${Math.round(L * 100)} = ${fmt(half / L, 4)}$, so $\theta = ${fmt(Math.atan(half / L) / RAD, 4)}°$ and $\sin\theta = ${fmt(sinT, 4)}$.`,
          md`$d = \lambda/\sin\theta = ${las.nm}\text{ nm}/${fmt(sinT, 4)} = ${fmt(ans, 4)}$ μm.`,
          md`The ${disc.name} standard specifies ${disc.pitch} μm. Shorter-wavelength lasers can read finer tracks, which is how DVDs and then Blu-ray discs packed in more data.`,
        ],
        misconceptions: distinct(ans, [
          { value: (las.nm * 1e-3 * L) / half, errorType: "assumption", message: "At this angle sin θ and tan θ differ a lot. Find θ from tan θ = (S/2)/L, then use sin θ." },
          { value: (las.nm * 1e-3) / ((S / 100) / Math.hypot(S / 100, L)), errorType: "conceptual", message: "The spots are on both sides of the hole: each is S/2 from the straight-back direction." },
        ]),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "wave-optics",
  minutes: 55,
  objective: "Predict interference and diffraction patterns from path differences: double slits, thin films, single slits and gratings, and the diffraction limit on what any optical instrument can resolve.",
  stages: [
    {
      kind: "motivation",
      title: "When rays are not enough",
      body: md`The colours of a soap bubble, the rainbow sheen on a CD, the coating that makes camera lenses look purple, the spectrometer that tells an astronomer what a star is made of, and the limit on how small a feature a chip-making machine can print all come from light behaving as a wave. Rays cannot explain them. Whenever light takes two or more paths and recombines, what matters is how many wavelengths longer one path is than the other.`,
    },
    {
      kind: "intuition",
      title: "Crest on crest, crest on trough",
      body: md`Two waves arriving at the same point add. If their crests coincide they reinforce; if a crest meets a trough they cancel. Which happens depends on the **path difference**: a whole number of wavelengths gives a bright spot, a half-odd number a dark one.

Send one laser beam through two slits a fraction of a millimetre apart. On a distant screen, each point is a slightly different distance from the two slits, so the path difference sweeps through whole and half wavelengths as you move across: a row of bright and dark fringes. A single slit does the same thing to itself: light from different parts of its width interferes, spreading the beam into a central band with weaker side bands. The narrower the opening, the wider the spread.`,
      question: {
        type: "choice",
        prompt: "At a point on the screen, light from one slit has travelled 1.5 wavelengths farther than light from the other. That point is:",
        options: ["Dark", "Bright", "Half as bright as the centre", "Impossible to say without knowing the slit spacing"],
        explanation: "A path difference of a half-odd number of wavelengths puts crests on troughs: the waves cancel.",
      },
    },
    {
      kind: "formal",
      title: "Path differences, slits, films and resolution",
      body: md`**Two sources.** Waves of equal amplitude with phase difference $\phi = 2\pi\Delta/\lambda$, where $\Delta$ is the path difference, add (as [[complex-exponential|phasors]]) to an intensity
$$I = 4I_0\cos^2(\phi/2).$$
Bright where $\Delta = m\lambda$, dark where $\Delta = (m + \tfrac12)\lambda$.

**Double slit** (spacing $d$, screen at distance $L \gg d$). Bright fringes at $d\sin\theta = m\lambda$; near the centre, $y_m = m\lambda L/d$ and the fringe spacing is
$$\Delta y = \frac{\lambda L}{d}.$$

**Thin films.** Reflection off a medium of higher index flips the phase by half a wavelength; reflection off a lower index does not. At normal incidence the wave through a film of thickness $t$ and index $n$ travels an extra $2nt$. With exactly one flip (a soap film in air), reflection is strong for $2nt = (m + \tfrac12)\lambda$ and cancels for $2nt = m\lambda$; with zero or two flips (a coating between air and glass of higher index) the conditions swap. A quarter-wave coating, $t = \lambda/(4n)$, cancels reflection.

**Single slit** (width $a$). Dark fringes at $a\sin\theta = m\lambda$, $m = \pm1, \pm2, \dots$; the central maximum is twice as wide as the others, $2\lambda L/a$ on a distant screen.

**$N$ slits and gratings.** Principal maxima stay at $d\sin\theta = m\lambda$ but sharpen as $1/N$, with $N - 2$ weak maxima between them. The full Fraunhofer pattern is
$$I(\theta) = I_0\,\operatorname{sinc}^2\!\Big(\frac{a\sin\theta}{\lambda}\Big)\left[\frac{\sin(N\pi d\sin\theta/\lambda)}{N\sin(\pi d\sin\theta/\lambda)}\right]^2,$$
a single-slit envelope times an $N$-slit interference factor, with $\operatorname{sinc}u = \sin(\pi u)/(\pi u)$. The far-field amplitude is the [[fourier-transform|Fourier transform]] of the aperture, which is why a rectangle (a slit) gives a sinc.

**Resolution.** A circular aperture of diameter $D$ images a point as an Airy disc whose first dark ring is at $\sin\theta = 1.22\lambda/D$. By the Rayleigh criterion, two points are just resolved at
$$\theta_{\min} = 1.22\,\frac{\lambda}{D}.$$

**Assumptions.** Monochromatic, coherent light; far-field (Fraunhofer) geometry with the screen much farther away than $d^2/\lambda$; slits long compared with their width.`,
    },
    {
      kind: "visualize",
      title: "Slit pattern explorer",
      simId: "slit-interference",
      params: { lam: 633, N: 2, d: 200, a: 50, L: 1.5 },
      intro: md`The Fraunhofer intensity on a screen, computed from the formula above at exact angles, with the screen's appearance drawn above it. For two or more slits the dashed curve is the single-slit envelope that the fringes fill.`,
      prediction: {
        type: "choice",
        prompt: "With two slits 200 μm apart, you narrow each slit from 50 μm to 25 μm. The fringe spacing:",
        options: ["Stays the same, but the envelope widens so more fringes fit inside it", "Halves", "Doubles", "Stays the same and the envelope narrows"],
        explanation: "Fringe spacing depends on d; the envelope's width depends on a. Halving a doubles the envelope, from 7 bright fringes inside it to 15.",
      },
      explore: md`Make $d/a$ a whole number, say 4, and look for the missing orders where an interference maximum lands on an envelope zero. Raise $N$ from 2 to 10: the bright fringes stay put but sharpen into grating lines, with $N - 2$ small maxima between them. Change the wavelength and watch everything scale with $\lambda$.`,
    },
    {
      kind: "worked",
      title: "Worked example: a helium–neon laser on a double slit",
      problem: md`Light of 633 nm falls on two slits, each 0.050 mm wide, with centres 0.20 mm apart. The screen is 1.5 m away. Find the fringe spacing, the half-width of the central diffraction envelope, and how many bright fringes lie inside it.`,
      steps: [
        { label: "Fringe spacing", body: md`$\Delta y = \lambda L/d = 633\times10^{-9}\times1.5/(0.20\times10^{-3}) = 4.75\times10^{-3}$ m: about 4.7 mm.` },
        { label: "Envelope", body: md`The first single-slit zero is at $\sin\theta = \lambda/a = 633\times10^{-9}/(0.050\times10^{-3}) = 0.0127$, so $y = L\tan\theta \approx 19.0$ mm.` },
        { label: "Count", body: md`Interference maxima sit at $\sin\theta = m\lambda/d$; the envelope zero is at $\lambda/a$. They coincide when $m = d/a = 4$, so the $m = \pm4$ fringes are missing and the central envelope holds $m = -3, \dots, 3$: **7 bright fringes**.` },
        { label: "Check the assumptions", body: md`Far field needs $L \gg d^2/\lambda = (0.20\times10^{-3})^2/633\times10^{-9} \approx 0.063$ m; 1.5 m is well beyond that, so the Fraunhofer formulas apply.` },
      ],
      takeaway: "Slit spacing sets the fringes, slit width sets the envelope, and their ratio d/a says how many fringes the envelope holds.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "opt-wave-fringe-spacing" },
    { kind: "independent", title: "On your own", templateIds: ["opt-wave-unknown-wavelength", "opt-wave-thin-film", "opt-wave-single-slit", "opt-wave-grating", "opt-wave-rayleigh", "opt-wave-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how path difference decides where interference is bright or dark, give the conditions for a double slit, a thin film, a single slit and a grating, and explain what limits the resolution of a lens or telescope.",
      keyIdeas: ["Path difference mλ is bright, (m + ½)λ is dark", "Double slit: d sin θ = mλ, spacing λL/d", "Thin films: half-wave flip on reflection off higher n; path 2nt", "Single slit: dark at a sin θ = mλ; narrower slit, wider pattern", "Gratings: same angles as two slits, much sharper maxima", "Rayleigh: θ_min = 1.22λ/D"],
      modelAnswer: md`Waves that travel different paths and recombine add crest to crest when the path difference is a whole number of wavelengths, and cancel when it is a half-odd number. Two slits spaced $d$ apart give bright fringes where $d\sin\theta = m\lambda$, spaced $\lambda L/d$ apart on a distant screen. In a thin film the wave through the film travels an extra $2nt$, and reflection off a higher-index surface adds a half-wave flip, so a soap film in air reflects strongly when $2nt = (m + \tfrac12)\lambda$, and a quarter-wave coating $t = \lambda/4n$ on glass cancels reflection. A single slit of width $a$ is dark where $a\sin\theta = m\lambda$, so narrower slits spread light more. A grating has maxima at the same angles as two slits, $d\sin\theta = m\lambda$, but far sharper, which separates wavelengths. Diffraction at an aperture of diameter $D$ blurs every point into a spot of angular radius $1.22\lambda/D$, so two points closer than that cannot be resolved however much the image is magnified.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Spectrometers use gratings to split light into wavelengths; in [[quantum-bound-states]] those wavelengths become fingerprints of atoms.
- Electrons and neutrons diffract too: the same grating equation, with the [[quantum-foundations|de Broglie wavelength]], reveals the spacing of atoms in crystals.
- Interferometers compare path lengths to a fraction of a wavelength: they measure lens surfaces, flatness, refractive indices, and gravitational waves.
- The single-slit sinc is the [[fourier-transform]] of a rectangle. Optics engineers design apertures and filters in the same frequency language as [[digital-filters]].
- Rayleigh's limit sets the smallest feature a lithography machine can print and the sharpest image a telescope can form, which is why both push to shorter wavelengths and larger apertures.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["opt-wave-unknown-wavelength", "opt-wave-thin-film", "opt-wave-disc-pitch"], count: 3, pass: 2 / 3 },
  ],
};
