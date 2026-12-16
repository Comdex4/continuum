import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { keepDistinct, paren } from "./na-helpers";

const md = String.raw;

/** International Standard Atmosphere pressure in the troposphere (Pa), h in metres. */
const isaPressure = (h: number) => 101325 * Math.pow(1 - (0.0065 * h) / 288.15, 5.25588);

/** Lagrange interpolation through (xs, ys), evaluated at x. */
function lagrange(xs: number[], ys: number[], x: number): number {
  let s = 0;
  for (let j = 0; j < xs.length; j++) {
    let L = 1;
    for (let k = 0; k < xs.length; k++) if (k !== j) L *= (x - xs[k]) / (xs[j] - xs[k]);
    s += ys[j] * L;
  }
  return s;
}

export const templates: ProblemTemplate[] = [
  {
    id: "na-interp-linear",
    conceptId: "interpolation",
    kind: "standard",
    difficulty: 1,
    context: "linear interpolation in a property table",
    generate(rng) {
      const k = rng.int(0, 4);
      const h0 = k * 1000;
      const h1 = h0 + 1000;
      const p0 = Math.round(isaPressure(h0));
      const p1 = Math.round(isaPressure(h1));
      const hq = h0 + rng.pick([150, 250, 400, 600, 750, 850]);
      const t = (hq - h0) / (h1 - h0);
      const ans = p0 + t * (p1 - p0);
      const exact = isaPressure(hq);
      return {
        prompt: md`A standard-atmosphere table gives the pressure as ${p0} Pa at ${h0} m and ${p1} Pa at ${h1} m. Estimate the pressure at ${hq} m by linear interpolation.`,
        answerLabel: "p ≈",
        answer: { type: "numeric", value: ans, unit: "Pa", relTol: 0.0005 },
        hints: [md`The fraction of the way along the interval is $t = (h - h_0)/(h_1 - h_0)$.`, md`$p \approx p_0 + t\,(p_1 - p_0)$.`],
        solution: [
          md`$t = (${hq} - ${h0})/1000 = ${t}$.`,
          md`$p \approx ${p0} + ${t}\times(${p1} - ${p0}) = ${fmt(ans, 6)}$ Pa.`,
          md`The standard-atmosphere formula gives ${fmt(exact, 6)} Pa: the straight line sits slightly above the true curve (by ${fmt(ans - exact, 2)} Pa) because pressure falls along a curve that is convex.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: p1 + t * (p0 - p1), errorType: "algebraic", message: "Measure t from the first table entry: p = p₀ + t(p₁ − p₀)." },
            { value: (p0 + p1) / 2, errorType: "conceptual", message: "The midpoint value is only right halfway between the entries; weight by how far along the interval you are." },
          ],
          ans,
          0.002,
        ),
      };
    },
  },
  {
    id: "na-interp-lagrange",
    conceptId: "interpolation",
    kind: "standard",
    difficulty: 2,
    context: "quadratic interpolation through three points",
    generate(rng) {
      const xs = rng.pick([[0, 1, 3], [1, 2, 4], [0, 2, 3], [-1, 0, 2], [1, 3, 4]]);
      const ys = [rng.int(-4, 6), rng.int(-4, 6), rng.int(-4, 6)];
      if (ys[0] === ys[1] && ys[1] === ys[2]) ys[2] += 3;
      const i = rng.int(0, 1);
      const x = (xs[i] + xs[i + 1]) / 2;
      const ans = lagrange(xs, ys, x);
      const L = xs.map((_, j) => lagrange(xs, xs.map((__, k) => (k === j ? 1 : 0)), x));
      const lin = ys[i] + ((x - xs[i]) / (xs[i + 1] - xs[i])) * (ys[i + 1] - ys[i]);
      return {
        prompt: md`Find the value at $x = ${x}$ of the quadratic that passes through $(${xs[0]}, ${ys[0]})$, $(${xs[1]}, ${ys[1]})$ and $(${xs[2]}, ${ys[2]})$.`,
        answerLabel: "p(x) =",
        answer: { type: "numeric", value: ans, relTol: 0.002, absTol: 0.002 },
        hints: [md`Lagrange form: $p(x) = \sum_j y_j L_j(x)$ with $L_j(x) = \prod_{k\neq j}\dfrac{x - x_k}{x_j - x_k}$.`, md`Each $L_j$ is 1 at its own node and 0 at the others. Evaluate the three $L_j$ at $x = ${x}$ first.`],
        solution: [
          md`$L_0(${x}) = ${fmt(L[0], 4)}$, $L_1(${x}) = ${fmt(L[1], 4)}$, $L_2(${x}) = ${fmt(L[2], 4)}$ (they add up to 1, as they must).`,
          md`$p(${x}) = ${ys[0]}\times${paren(fmt(L[0], 4))} + ${paren(String(ys[1]))}\times${paren(fmt(L[1], 4))} + ${paren(String(ys[2]))}\times${paren(fmt(L[2], 4))} = ${fmt(ans, 5)}$.`,
        ],
        misconceptions: keepDistinct(
          [{ value: lin, errorType: "conceptual", message: "That is linear interpolation between the two neighbouring points. The quadratic uses all three, so it bends." }],
          ans,
          0.02,
        ).filter((m) => Math.abs((m.value as number) - ans) > 0.02),
      };
    },
  },
  {
    id: "na-interp-error-bound",
    conceptId: "interpolation",
    kind: "standard",
    difficulty: 2,
    context: "table spacing for linear interpolation",
    generate(rng) {
      const v = rng.pick([
        { f: md`\sin x`, on: md`[0, \pi/2]`, M2: 1, why: md`$|f''| = |\sin x| \le 1$` },
        { f: md`e^x`, on: md`[0, 1]`, M2: Math.E, why: md`$f'' = e^x \le e$` },
        { f: md`\ln x`, on: md`[1, 2]`, M2: 1, why: md`$|f''| = 1/x^2 \le 1$` },
        { f: md`\sqrt{x}`, on: md`[1, 4]`, M2: 0.25, why: md`$|f''| = \tfrac14 x^{-3/2} \le \tfrac14$` },
      ]);
      const tol = rng.pick([1e-4, 1e-5, 1e-6, 5e-5]);
      const ans = Math.sqrt((8 * tol) / v.M2);
      return {
        prompt: md`A table of $f(x) = ${v.f}$ on $${v.on}$ is to be read by linear interpolation with error no larger than $${fmt(tol, 2)}$. What is the largest table spacing $h$ that guarantees this?`,
        answerLabel: "h =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`For linear interpolation, $|f(x) - p_1(x)| \le \dfrac{h^2}{8}\max|f''|$.`, md`Here ${v.why}.`],
        solution: [md`${v.why}, so require $\dfrac{h^2}{8}\times${fmt(v.M2, 4)} \le ${fmt(tol, 2)}$.`, md`$h \le \sqrt{8\times${fmt(tol, 2)}/${fmt(v.M2, 4)}} = ${fmt(ans, 3)}$.`, "The bound comes from the error formula f″(ξ)(x − x₀)(x − x₁)/2, whose node factor is largest, h²/4, at the middle of the interval."],
        misconceptions: keepDistinct(
          [
            { value: Math.sqrt((2 * tol) / v.M2), errorType: "conceptual", message: "The factor is h²/8, not h²/2: the product (x − x₀)(x − x₁) is at most h²/4 in size, then divided by 2." },
            { value: (8 * tol) / v.M2, errorType: "algebraic", message: "The error scales with h², so take the square root." },
          ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-interp-cheb",
    conceptId: "interpolation",
    kind: "standard",
    difficulty: 2,
    context: "placing Chebyshev nodes",
    generate(rng) {
      const { a, b } = rng.pick([{ a: 0, b: 1 }, { a: 0, b: 2 }, { a: 1, b: 3 }, { a: -2, b: 2 }, { a: 0, b: 10 }]);
      const n = rng.pick([4, 5, 6, 8, 10]);
      const c = Math.cos(Math.PI / (2 * n));
      const ans = (a + b) / 2 + ((b - a) / 2) * c;
      return {
        prompt: md`To avoid Runge's phenomenon, $${n}$ interpolation nodes on $[${a}, ${b}]$ are placed at the Chebyshev points $x_k = \tfrac{a+b}{2} + \tfrac{b-a}{2}\cos\!\left(\tfrac{(2k+1)\pi}{2n}\right)$, $k = 0, \dots, n-1$. Where is the node closest to $b$?`,
        answerLabel: "x₀ =",
        answer: { type: "numeric", value: ans, relTol: 0.001, absTol: 0.0005 },
        hints: [md`The largest cosine is for $k = 0$: $\cos(\pi/2n)$.`, md`Map from $[-1, 1]$ to $[a, b]$: centre plus half-width times the cosine.`],
        solution: [md`$\cos(\pi/${2 * n}) = ${fmt(c, 5)}$.`, md`$x_0 = ${fmt((a + b) / 2, 4)} + ${fmt((b - a) / 2, 4)}\times${fmt(c, 5)} = ${fmt(ans, 5)}$: close to, but not at, the end point. The nodes crowd towards both ends, which is what tames the error there.`],
        misconceptions: keepDistinct(
          [
            { value: b, errorType: "conceptual", message: "Chebyshev points (zeros of Tₙ) never include the end points; the largest is at cos(π/2n)." },
            { value: ((b - a) / 2) * c, errorType: "algebraic", message: "Map from [−1, 1] properly: add the centre (a + b)/2 as well as scaling by (b − a)/2." },
          ],
          ans,
          0.002,
        ),
      };
    },
  },
  {
    id: "na-interp-spline",
    conceptId: "interpolation",
    kind: "standard",
    difficulty: 3,
    context: "a natural cubic spline through three points",
    generate(rng) {
      const h = rng.pick([1, 2, 0.5]);
      const x0 = rng.pick([0, 1, 2]);
      let ys = [rng.int(0, 6), rng.int(0, 6), rng.int(0, 6)];
      if (ys[0] - 2 * ys[1] + ys[2] === 0) ys = [ys[0], ys[1] + 2, ys[2]];
      const M1 = (3 * (ys[0] - 2 * ys[1] + ys[2])) / (2 * h * h);
      const ans = (ys[0] + ys[1]) / 2 - (M1 * h * h) / 16;
      return {
        prompt: md`A natural cubic spline ($S'' = 0$ at both ends) passes through $(${x0}, ${ys[0]})$, $(${x0 + h}, ${ys[1]})$ and $(${x0 + 2 * h}, ${ys[2]})$. Find its value at $x = ${x0 + h / 2}$.`,
        answerLabel: "S =",
        answer: { type: "numeric", value: ans, relTol: 0.002, absTol: 0.002 },
        hints: [
          md`Unknowns are the second derivatives $M_0, M_1, M_2$, with $M_0 = M_2 = 0$. The continuity of $S'$ at the middle node gives $h M_0 + 4h M_1 + h M_2 = \dfrac{6}{h}(y_0 - 2y_1 + y_2)$.`,
          md`On $[x_0, x_1]$, $S(x) = \dfrac{M_1(x-x_0)^3}{6h} + y_0\dfrac{x_1 - x}{h} + \left(y_1 - \dfrac{M_1h^2}{6}\right)\dfrac{x - x_0}{h}$. At the midpoint this is $\tfrac12(y_0 + y_1) - M_1h^2/16$.`,
        ],
        solution: [
          md`$M_1 = \dfrac{6(y_0 - 2y_1 + y_2)}{4h^2} = \dfrac{6\times${ys[0] - 2 * ys[1] + ys[2]}}{4\times${fmt(h * h, 3)}} = ${fmt(M1, 4)}$.`,
          md`$S(${x0 + h / 2}) = \tfrac12(${ys[0]} + ${ys[1]}) - \dfrac{${fmt(M1, 4)}\times${fmt(h * h, 3)}}{16} = ${fmt(ans, 5)}$.`,
          "The cubic term bends the curve away from the straight chord in the direction set by the curvature at the middle node.",
        ],
        misconceptions: keepDistinct(
          [
            { value: (ys[0] + ys[1]) / 2, errorType: "conceptual", message: "That is the straight chord (piecewise-linear interpolation). The spline curves, with second derivative M₁ at the middle node." },
            { value: (ys[0] + ys[1]) / 2 + (M1 * h * h) / 16, errorType: "sign", message: "Check the sign of the cubic correction: positive curvature (M₁ > 0) pulls the curve below the chord." },
          ],
          ans,
          0.02,
        ).filter((m) => Math.abs((m.value as number) - ans) > 0.02),
      };
    },
  },
  {
    id: "na-interp-concept",
    conceptId: "interpolation",
    kind: "conceptual",
    difficulty: 2,
    context: "choosing an interpolant",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why does a single high-degree polynomial through many equally spaced points often interpolate badly?",
          options: ["The node factor ∏(x − xᵢ) becomes huge near the ends, so the error grows there (Runge's phenomenon)", "Round-off makes any polynomial of degree above 3 useless", "Polynomials cannot pass exactly through the points", "The interpolating polynomial is not unique"],
          fb: ["Right. Clustering nodes towards the ends (Chebyshev points) or using piecewise interpolants fixes it.", "Round-off is not the main issue; the exact interpolant itself oscillates.", "They pass exactly through every node; the trouble is between them.", "Through n distinct points there is exactly one polynomial of degree at most n − 1."],
        },
        {
          prompt: "What does a cubic spline guarantee that piecewise-linear interpolation does not?",
          options: ["Continuous first and second derivatives at the nodes", "Exactness for every cubic polynomial whatever the end conditions", "No error at all between nodes", "Only positive values"],
          fb: ["Right: a C² curve, smooth enough for slopes and curvatures to be meaningful.", "A natural spline (S″ = 0 at the ends) does not reproduce a cubic whose second derivative is non-zero there.", "Both have errors between the nodes; the spline's shrinks faster, like h⁴ with suitable end conditions.", "Splines can overshoot and go negative near steep data."],
        },
        {
          prompt: "Tabulated data are known at x = 0, 1, …, 10. Why is evaluating the interpolant at x = 12 risky?",
          options: ["That is extrapolation: the error factor ∏(x − xᵢ) grows rapidly outside the nodes and nothing constrains the curve there", "Interpolants are undefined outside the data", "It is fine as long as the polynomial has high degree", "Splines automatically become straight lines outside the data"],
          fb: ["Right. Interpolants are trustworthy only between their nodes.", "A polynomial can be evaluated anywhere; the issue is accuracy.", "High degree makes extrapolation worse.", "Different codes extend splines differently; none makes extrapolation safe."],
        },
        {
          prompt: "Halving the node spacing h of a piecewise-linear interpolant of a smooth function reduces its maximum error by about:",
          options: ["A factor of 4", "A factor of 2", "A factor of 16", "Nothing: linear interpolation has a fixed error"],
          fb: ["Right: the error bound is h²·max|f″|/8, second order.", "That would be first order; linear interpolation is second-order accurate.", "That is the h⁴ behaviour of a cubic spline.", "It shrinks like h²."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Remember the error formula: a derivative of f times the node factor ∏(x − xᵢ), divided by a factorial."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "na-interp-sampling",
    conceptId: "interpolation",
    kind: "transfer",
    difficulty: 3,
    context: "how fast to sample for linear interpolation",
    alsoExercises: ["sampling-aliasing"],
    generate(rng) {
      const f = rng.pick([50, 120, 200, 1000, 2500]);
      const eps = rng.pick([0.01, 0.005, 0.001, 0.02]);
      const ans = (Math.PI * f) / Math.sqrt(2 * eps);
      return {
        prompt: md`A sensor records a ${f} Hz tone, and the record is later read between samples by straight-line (linear) interpolation. What sample rate keeps the interpolation error below ${fmt(eps * 100, 2)} % of the tone's amplitude everywhere? Use the error bound for linear interpolation.`,
        answerLabel: "f_s ≥",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.01 },
        hints: [md`With sample spacing $\Delta t = 1/f_s$: $|e| \le \dfrac{\Delta t^2}{8}\max|x''|$.`, md`For $x = A\sin(2\pi ft)$, $\max|x''| = A(2\pi f)^2$. So the relative error bound is $(\pi f\Delta t)^2/2$.`],
        solution: [
          md`Require $\dfrac{(2\pi f)^2}{8f_s^2} \le ${eps}$, i.e. $f_s \ge \dfrac{\pi f}{\sqrt{2\times${eps}}} = ${fmt(ans, 4)}$ Hz.`,
          md`That is ${fmt(ans / f, 3)} samples per cycle. The sampling theorem's $2f = ${2 * f}$ Hz is enough to *identify* the tone ([[sampling-aliasing]]), but only with ideal band-limited (sinc) reconstruction; drawing straight lines between samples needs far more of them.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: 2 * f, errorType: "conceptual", message: "Twice the frequency avoids aliasing, but linear interpolation between samples that sparse is wildly wrong. Use the h²/8 error bound." },
            { value: f / Math.sqrt(8 * eps), errorType: "algebraic", message: "The second derivative of sin(2πft) carries (2πf)², not f²." },
          ],
          ans,
        ),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "interpolation",
  minutes: 45,
  objective: "Interpolate data with polynomials and splines, bound the error from the node spacing and the function's derivatives, and avoid Runge's phenomenon with Chebyshev nodes or piecewise interpolants.",
  stages: [
    {
      kind: "motivation",
      title: "Values between the values you have",
      body: md`Property tables, calibration curves, wind-tunnel polars and CFD meshes all give numbers at discrete points, and you nearly always need values in between: the air density at 2350 m, the velocity at a probe location that is not a mesh node, a smooth path for a robot arm through a few waypoints. Interpolation also sits inside other algorithms: numerical integration rules integrate an interpolating polynomial, finite-difference formulas differentiate one, and semi-Lagrangian schemes interpolate the solution at every time step. How you interpolate decides how accurate all of these are, and one natural-looking choice fails spectacularly.`,
    },
    {
      kind: "intuition",
      title: "Through the points, and well-behaved between them",
      body: md`Through two points there is one straight line; through three, one parabola; through $n$ points with distinct $x$ values, exactly one polynomial of degree at most $n-1$. Passing through the points is easy. The question is what the curve does *between* them.

With a few points, the polynomial behaves. With many equally spaced points, it starts to wiggle near the ends of the interval, and adding points makes the wiggles worse. The cure is either to put the points somewhere better (crowded towards the ends) or to stop using one polynomial for everything: join short, low-degree pieces instead, as a draughtsman's flexible *spline* does.`,
      question: {
        type: "choice",
        prompt: "How many data points are needed to determine a unique cubic polynomial through them?",
        options: ["4", "3", "6", "Infinitely many"],
        explanation: "A cubic has four coefficients, so four points (with distinct x) fix it.",
      },
    },
    {
      kind: "formal",
      title: "Polynomial interpolation, its error, and splines",
      body: md`**Lagrange form.** Through nodes $x_0, \dots, x_{n-1}$ with values $y_i$,
$$p(x) = \sum_{j} y_j\,L_j(x), \qquad L_j(x) = \prod_{k\ne j}\frac{x - x_k}{x_j - x_k},$$
where $L_j$ is 1 at $x_j$ and 0 at every other node. (Newton's divided-difference form builds the same polynomial incrementally; solving for monomial coefficients with the Vandermonde matrix gives it too, but that [[linear-systems|linear system]] becomes very ill-conditioned as $n$ grows.)

**Error.** If $f$ has $n$ continuous derivatives, for some $\xi$ in the interval
$$f(x) - p(x) = \frac{f^{(n)}(\xi)}{n!}\prod_{i=0}^{n-1}(x - x_i).$$
It looks like a Taylor remainder ([[linear-approximation]]) with the powers $(x - a)^n$ replaced by the node factor $w(x) = \prod(x - x_i)$. For linear interpolation on spacing $h$, $|w| \le h^2/4$, giving
$$|f - p_1| \le \frac{h^2}{8}\max|f''|.$$

**Runge's phenomenon.** For $f = 1/(1+25x^2)$ on $[-1, 1]$ the derivatives grow so quickly that with equally spaced nodes the maximum error *grows* with $n$: about 1.9 with 11 nodes and 60 with 21. On equispaced nodes $|w(x)|$ is far larger near the ends than in the middle.

**Chebyshev nodes.** The points $x_k = \cos\!\big(\tfrac{(2k+1)\pi}{2n}\big)$, mapped to $[a, b]$ by $\tfrac{a+b}{2} + \tfrac{b-a}{2}x_k$, make $\max|w|$ as small as possible: $2^{1-n}$ on $[-1, 1]$. For Runge's function the error then shrinks, to 0.11 with 11 nodes and 0.015 with 21.

**Piecewise interpolation.** Use a low-degree piece on each interval instead.
- *Piecewise linear*: continuous, error $O(h^2)$, but kinks at the nodes.
- *Cubic spline*: a cubic on each interval, with $S$, $S'$ and $S''$ continuous at the nodes. Writing $M_i = S''(x_i)$, continuity of $S'$ gives one equation per interior node,
$$h_{i-1}M_{i-1} + 2(h_{i-1} + h_i)M_i + h_iM_{i+1} = 6\left(\frac{y_{i+1} - y_i}{h_i} - \frac{y_i - y_{i-1}}{h_{i-1}}\right),$$
a tridiagonal system solved in $O(n)$ operations. Two end conditions close it: *natural* ($M_0 = M_{n-1} = 0$), *clamped* (given end slopes) or *not-a-knot*. With clamped ends the error is at most $\tfrac{5}{384}h^4\max|f''''|$; the natural condition is less accurate near the ends unless $f''$ really is zero there.`,
    },
    {
      kind: "visualize",
      title: "Runge's phenomenon and two cures",
      simId: "interpolation-runge",
      params: { fn: 0, method: 0, nodes: 0, n: 11 },
      intro: md`Runge's function $1/(1+25x^2)$ (dashed) and the degree-10 polynomial through 11 equally spaced points (amber). It matches well in the middle and swings wildly near $x = \pm1$, where the maximum error is about 1.9. The lower panel plots the error on a log scale, together with the node factor $|w(x)|$.`,
      prediction: {
        type: "choice",
        prompt: "Keep the nodes equally spaced and increase their number from 11 to 21. What happens to the maximum error?",
        options: ["It grows, to roughly 60", "It falls, because there are more points", "It stays about the same", "It drops to zero at the ends and stays large in the middle"],
        explanation: "With equispaced nodes the node factor near the ends outgrows the factorial, so the error rises from about 1.9 to about 60. More data in the wrong places makes a single polynomial worse.",
      },
      explore: md`Push $n$ up and watch the end oscillations explode while the middle improves. Switch the nodes to Chebyshev: they bunch towards the ends, $\max|w|$ drops to $2^{1-n}$, and the error now *falls* as $n$ grows. Then go back to equispaced nodes and choose piecewise linear (error about $0.067$ at $n = 11$) and the natural cubic spline ($0.022$). Try $\sin(\pi x)$ and $e^x$ as well: for these very smooth functions even equispaced polynomials converge quickly. The step function defeats every method near the jump; interpolation cannot invent resolution the data do not have.`,
    },
    {
      kind: "worked",
      title: "Worked example: a square root from a table",
      problem: md`A table gives $\sqrt{x}$ at $x = 1, 4, 9$ (values 1, 2, 3). Estimate $\sqrt 5$ by quadratic interpolation, and explain the error with the error formula.`,
      steps: [
        { label: "Lagrange basis at x = 5", body: md`$L_0 = \dfrac{(5-4)(5-9)}{(1-4)(1-9)} = -\dfrac16$, $L_1 = \dfrac{(5-1)(5-9)}{(4-1)(4-9)} = \dfrac{16}{15}$, $L_2 = \dfrac{(5-1)(5-4)}{(9-1)(9-4)} = \dfrac{1}{10}$. They sum to 1.` },
        { label: "Combine", body: md`$p(5) = 1\times(-\tfrac16) + 2\times\tfrac{16}{15} + 3\times\tfrac1{10} = \tfrac{68}{30} = 2.2667$.` },
        { label: "Compare", body: md`$\sqrt5 = 2.2361$, so the error $f - p$ is $-0.031$. Linear interpolation between 4 and 9 gives $2 + \tfrac15 = 2.2$, an error of $+0.036$.` },
        { label: "Explain with the formula", body: md`$f - p = \dfrac{f'''(\xi)}{3!}(5-1)(5-4)(5-9)$ with $f''' = \tfrac38x^{-5/2} > 0$ and node factor $-16$, so the error must be negative: the parabola overshoots. Its size depends on where $\xi$ falls in $[1, 9]$, anywhere from $-1.0$ to $-0.004$; the actual $-0.031$ corresponds to $\xi \approx 4.0$.` },
      ],
      takeaway: "The interpolation error is a derivative of f times the node factor ∏(x − xᵢ): smooth functions and well-placed nodes give small errors.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "na-interp-linear" },
    { kind: "independent", title: "On your own", templateIds: ["na-interp-lagrange", "na-interp-error-bound", "na-interp-cheb", "na-interp-spline", "na-interp-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how polynomial interpolation works and what controls its error, why equally spaced high-degree interpolation can fail, and how Chebyshev nodes and splines avoid the problem.",
      keyIdeas: [
        "n points with distinct x → one polynomial of degree ≤ n − 1 (Lagrange form)",
        "Error = f⁽ⁿ⁾(ξ)/n! × ∏(x − xᵢ)",
        "Linear interpolation error ≤ h² max|f″|/8",
        "Runge's phenomenon: equispaced, high degree, error grows near the ends",
        "Chebyshev nodes cluster at the ends and minimise max|∏(x − xᵢ)|",
        "Cubic splines: piecewise cubics, C², tridiagonal system, O(h⁴) error with good end conditions",
      ],
      modelAnswer: md`Through $n$ points with distinct abscissae there is exactly one polynomial of degree at most $n-1$, which the Lagrange form writes as $\sum y_jL_j(x)$ with basis polynomials that are 1 at their own node and 0 at the others. Its error is $f^{(n)}(\xi)/n!$ times the node factor $\prod(x - x_i)$; for linear interpolation this gives $h^2\max|f''|/8$. With many equally spaced nodes the node factor becomes enormous near the ends of the interval, and for functions like $1/(1+25x^2)$ the error grows without bound as nodes are added: Runge's phenomenon. Chebyshev nodes, clustered towards the ends, minimise the maximum of the node factor and make the error converge. Alternatively, piecewise interpolation keeps the degree low: piecewise-linear is second order, and cubic splines join cubics with continuous first and second derivatives, found from a tridiagonal system, with fourth-order accuracy under suitable end conditions. Extrapolating beyond the data is unreliable with any of them.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Numerical integration rules (trapezoid, Simpson) integrate an interpolating polynomial exactly, and [[finite-differences|finite-difference]] formulas differentiate one: their orders of accuracy come from the error formula above.
- Reconstructing a signal between samples is interpolation: the sampling theorem ([[sampling-aliasing]]) promises exact recovery only with ideal sinc interpolation, and zero-padding in the [[dft-fft|DFT]] interpolates the spectrum without adding resolution.
- In [[finite-volume]] codes, face values are interpolated from cell centres; upwind, central and higher-order schemes are different interpolants with different accuracy and stability.
- Fitting a smooth curve to *noisy* data is a different job: there you want [[least-squares]] fitting, not a curve forced through every point.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["na-interp-lagrange", "na-interp-error-bound", "na-interp-sampling"], count: 3, pass: 2 / 3 },
  ],
};
