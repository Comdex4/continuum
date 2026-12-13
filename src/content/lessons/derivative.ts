import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Format polynomial coefficients as LaTeX, e.g. 3x^2 - 2x + 5. */
export function poly(terms: [number, number][], v = "x"): string {
  const parts: string[] = [];
  for (const [c, p] of terms) {
    if (c === 0) continue;
    const sign = c < 0 ? "-" : parts.length ? "+" : "";
    const abs = Math.abs(c);
    const coef = abs === 1 && p !== 0 ? "" : fmt(abs, 4);
    const body = p === 0 ? coef : p === 1 ? `${coef}${v}` : `${coef}${v}^{${p}}`;
    parts.push(`${sign} ${body}`.trim());
  }
  return parts.join(" ").replace(/^\+ /, "") || "0";
}

/** Same polynomial in mathjs syntax. */
export function polyPlain(terms: [number, number][], v = "x"): string {
  return terms
    .filter(([c]) => c !== 0)
    .map(([c, p]) => (p === 0 ? `${c}` : p === 1 ? `${c}*${v}` : `${c}*${v}^${p}`))
    .join(" + ")
    .replace(/\+ -/g, "- ") || "0";
}

export const templates: ProblemTemplate[] = [
  {
    id: "deriv-point",
    conceptId: "derivative",
    kind: "standard",
    difficulty: 2,
    context: "polynomial at a point",
    generate(rng) {
      const a = rng.pick([1, 2, 3, -1, -2, 0.5]);
      const b = rng.int(-6, 6);
      const c = rng.int(-5, 9);
      const x0 = rng.int(-3, 4);
      const slope = 2 * a * x0 + b;
      const value = a * x0 * x0 + b * x0 + c;
      return {
        prompt: md`Let $f(x) = ${poly([[a, 2], [b, 1], [c, 0]])}$. What is the slope of the tangent line to $f$ at $x = ${x0}$?`,
        answerLabel: md`f'(${x0}) =`,
        answer: { type: "numeric", value: slope, absTol: 1e-6 },
        hints: [
          "The slope of the tangent line is the derivative $f'(x)$ evaluated at the point.",
          md`Differentiate term by term: $\frac{d}{dx}x^2 = 2x$, $\frac{d}{dx}x = 1$, and constants have derivative $0$.`,
          md`$f'(x) = ${poly([[2 * a, 1], [b, 0]])}$. Now substitute $x = ${x0}$.`,
        ],
        solution: [
          md`Differentiate: $f'(x) = ${poly([[2 * a, 1], [b, 0]])}$.`,
          md`Evaluate: $f'(${x0}) = ${fmt(2 * a, 4)}\cdot(${x0}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${fmt(slope, 4)}$.`,
        ],
        misconceptions: [
          { value, errorType: "conceptual", message: "That's the value of f at the point, not its slope. The derivative measures how fast f changes there." },
          { value: a * x0 + b, errorType: "algebraic", message: "The derivative of x² is 2x, not x: the exponent comes down as a factor." },
          { value: 2 * a * x0, errorType: "arithmetic", message: "You dropped the linear term: the derivative of bx is b, which contributes to the slope." },
        ].filter((m) => Math.abs(m.value - slope) > 1e-9),
      };
    },
  },
  {
    id: "deriv-expression",
    conceptId: "derivative",
    kind: "standard",
    difficulty: 2,
    context: "derivative function",
    generate(rng) {
      const a = rng.pick([1, 2, -1, 3, 0.5]);
      const b = rng.int(-4, 4);
      const c = rng.int(-6, 6) || 1;
      const d = rng.int(-9, 9);
      const terms: [number, number][] = [[a, 3], [b, 2], [c, 1], [d, 0]];
      const deriv: [number, number][] = [[3 * a, 2], [2 * b, 1], [c, 0]];
      return {
        prompt: md`Find the derivative function of $f(x) = ${poly(terms)}$. Type your answer using \`x\`, e.g. \`6x^2 - 2x + 1\`.`,
        answerLabel: "f'(x) =",
        answer: { type: "expression", expr: polyPlain(deriv), variables: ["x"], domain: { x: [-3, 3] } },
        hints: [
          md`Use the power rule on each term: $\frac{d}{dx}x^n = n\,x^{n-1}$.`,
          "Constant terms have derivative zero; a constant factor stays in front.",
          md`The cubic term becomes $${fmt(3 * a, 4)}x^2$.`,
        ],
        solution: [
          md`Apply the power rule term by term to $${poly(terms)}$.`,
          md`$f'(x) = ${poly(deriv)}$.`,
        ],
        misconceptions: [
          { value: polyPlain([[3 * a, 2], [2 * b, 1], [c, 0], [d, 0]]), errorType: "conceptual", message: "The constant term should vanish: a constant doesn't change, so its rate of change is zero." },
          { value: polyPlain([[a, 2], [b, 1], [c, 0]]), errorType: "algebraic", message: "When you lower the power, multiply by the old exponent: x³ → 3x², not x²." },
        ],
      };
    },
  },
  {
    id: "deriv-velocity",
    conceptId: "derivative",
    kind: "standard",
    difficulty: 3,
    context: "motion of a particle",
    alsoExercises: ["kinematics"],
    generate(rng) {
      const thing = rng.pick(["a dye particle in a channel", "a drone climbing vertically", "a piston", "a float in a rising tank"]);
      const p = rng.pick([0.2, 0.5, 1, 1.5]);
      const q = rng.pick([1, 2, 3, 4]);
      const r = rng.pick([0, 1, 2]);
      const t1 = rng.int(1, 5);
      const v = 3 * p * t1 * t1 - 2 * q * t1 + r;
      return {
        prompt: md`The position of ${thing} is $s(t) = ${poly([[p, 3], [-q, 2], [r, 1]], "t")}$ metres, with $t$ in seconds. What is its velocity at $t = ${t1}$ s?`,
        answerLabel: md`v(${t1}) =`,
        answer: { type: "numeric", value: v, unit: "m/s", absTol: 1e-6 },
        hints: [
          "Velocity is the rate of change of position: $v(t) = s'(t)$.",
          md`$s'(t) = ${poly([[3 * p, 2], [-2 * q, 1], [r, 0]], "t")}$.`,
        ],
        solution: [
          md`$v(t) = s'(t) = ${poly([[3 * p, 2], [-2 * q, 1], [r, 0]], "t")}$ m/s.`,
          md`$v(${t1}) = ${fmt(v, 4)}$ m/s.`,
        ],
        misconceptions: [
          { value: p * t1 ** 3 - q * t1 ** 2 + r * t1, errorType: "conceptual", message: "That's the position at that time. Velocity is the derivative of position." },
          { value: (p * t1 ** 3 - q * t1 ** 2 + r * t1) / t1, errorType: "conceptual", message: "That's the average velocity from t = 0. The question asks for the instantaneous velocity." },
        ],
      };
    },
  },
  {
    id: "deriv-tank",
    conceptId: "derivative",
    kind: "transfer",
    difficulty: 3,
    context: "draining tank",
    alsoExercises: ["hydrostatic-pressure"],
    generate(rng) {
      const h0 = rng.pick([1.2, 1.5, 2, 2.4]);
      const T = rng.pick([60, 80, 100, 120]);
      const t1 = rng.pick([10, 20, 30, 40]);
      // h(t) = h0 (1 - t/T)^2 = h0 - 2 h0 t / T + h0 t^2 / T^2
      const rate = -2 * h0 / T + (2 * h0 * t1) / (T * T);
      return {
        prompt: md`A tank drains through a small hole in its base. Its water depth follows
$$h(t) = ${fmt(h0)}\left(1 - \frac{t}{${T}}\right)^2 \text{ m}$$
for $0 \le t \le ${T}$ s. How fast is the depth changing at $t = ${t1}$ s? (Give a signed rate.)`,
        answerLabel: md`\frac{dh}{dt} =`,
        answer: { type: "numeric", value: rate, unit: "m/s", relTol: 0.01 },
        hints: [
          md`Expand the square first: $h(t) = ${fmt(h0)}\left(1 - \frac{2t}{${T}} + \frac{t^2}{${T * T}}\right)$.`,
          md`Differentiate term by term: $\frac{dh}{dt} = ${fmt(h0)}\left(-\frac{2}{${T}} + \frac{2t}{${T * T}}\right)$.`,
          "The depth is decreasing, so the rate should be negative.",
        ],
        solution: [
          md`$h(t) = ${fmt(h0)} - ${fmt((2 * h0) / T, 4)}\,t + ${fmt(h0 / (T * T), 4)}\,t^2$.`,
          md`$h'(t) = -${fmt((2 * h0) / T, 4)} + ${fmt((2 * h0) / (T * T), 4)}\,t$.`,
          md`$h'(${t1}) = ${fmt(rate, 4)}$ m/s. Negative: the tank is emptying, and the magnitude shrinks as it empties (lower pressure at the hole, slower outflow).`,
        ],
        misconceptions: [
          { value: -rate, errorType: "sign", message: "The depth is falling, so dh/dt must be negative." },
          { value: h0 * (1 - t1 / T) ** 2, errorType: "conceptual", message: "That's the depth itself. The question asks how fast it is changing." },
        ],
      };
    },
  },
  {
    id: "deriv-sign",
    conceptId: "derivative",
    kind: "conceptual",
    difficulty: 1,
    context: "interpreting a derivative",
    generate(rng) {
      const scenarios = [
        {
          s: "The water level in a draining bath falls quickly at first, then more and more slowly.",
          options: ["Negative, and getting closer to zero", "Positive, and decreasing", "Negative, and becoming more negative", "Zero throughout"],
          correct: 0,
          fb: [
            "Right: falling means negative; slowing down means its magnitude shrinks toward zero.",
            "The level is falling, so the rate of change of level is negative.",
            "More negative would mean falling faster and faster.",
            "The level is changing, so the derivative isn't zero.",
          ],
        },
        {
          s: "A car's position increases steadily, then the car brakes to a stop and stays put.",
          options: ["Positive and constant, then decreases to zero and stays zero", "Positive, then negative", "Increasing throughout", "Zero, then positive"],
          correct: 0,
          fb: [
            "Right: steady motion is a constant positive slope; stopped means zero slope.",
            "A negative velocity would mean moving backwards; the car only slows down.",
            "Velocity falls when braking.",
            "The car moves first, then stops.",
          ],
        },
        {
          s: "The temperature of a cup of coffee is at its maximum right now.",
          options: ["Zero at this instant", "Positive at this instant", "Negative at this instant", "Undefined at a maximum"],
          correct: 0,
          fb: [
            "Right: at a smooth maximum the tangent line is horizontal.",
            "If it were positive, the temperature would still be rising, so this wouldn't be the maximum.",
            "If it were negative, the temperature would already be falling, so it wouldn't be the maximum now.",
            "For a smooth curve the derivative exists at a maximum; it equals zero.",
          ],
        },
      ];
      const sc = rng.pick(scenarios);
      return {
        prompt: md`${sc.s} What can you say about the derivative of the quantity with respect to time?`,
        answer: {
          type: "choice",
          options: sc.options,
          correctIndex: sc.correct,
          optionFeedback: sc.fb,
          optionErrorTypes: sc.options.map((_, i) => (i === sc.correct ? undefined : "conceptual")),
        },
        hints: ["The derivative is the slope of the graph of the quantity against time. Sketch it."],
        solution: [sc.fb[sc.correct]],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "derivative",
  minutes: 9,
  objective: "Explain a derivative as an instantaneous rate of change, and compute one for a polynomial.",
  stages: [
    {
      kind: "motivation",
      title: "What does a speedometer measure?",
      body: md`A car's trip computer says you averaged **54 km/h** on the drive. But at the moment you glanced down, the speedometer read **82 km/h**.

An average needs an interval: distance over time. So what does "82 km/h *right now*" even mean, when "right now" lasts zero seconds?

That question, rate of change at an instant, is what the **derivative** answers. It is the most-used idea in engineering: velocity, acceleration, pressure gradients, heat flux and shear stress are all derivatives.`,
      question: {
        type: "choice",
        prompt: "Over a single instant, a car travels zero distance in zero time. Why doesn't that make its speed $0/0$, meaningless?",
        options: [
          "Because we can look at what distance/time approaches as the interval shrinks",
          "Because instants have a tiny but nonzero duration",
          "Because speed is defined only for averages",
          "It does: instantaneous speed is meaningless",
        ],
        explanation:
          "As the interval shrinks, the average speed settles toward one value. That limiting value is the instantaneous rate, which is exactly how a derivative is defined.",
      },
    },
    {
      kind: "intuition",
      title: "Zoom in until the curve is straight",
      body: md`Take any smooth curve and zoom in on one point. Keep zooming. Eventually the curve looks like a **straight line**, the *tangent line*.

A straight line has one slope everywhere. So "the slope of the curve at that point" is just the slope of the line you see when you've zoomed in far enough.

To compute it, start with something you can measure: the slope of a **secant** line through two points on the curve, the [[rate-of-change|average rate of change]]. Then slide the second point toward the first. The secant swings around and settles onto the tangent.

"Settles onto" is made precise by a [[limits|limit]].`,
      question: {
        type: "choice",
        prompt: "Two points on a curve are 0.001 apart horizontally. The secant slope between them is closest to:",
        options: ["The slope of the tangent line at either point", "Zero, because the points are almost the same", "The average slope of the whole curve", "Undefined"],
        explanation: "Close points give a secant almost identical to the tangent line. Zero would be the rise, not the slope (rise ÷ run).",
      },
    },
    {
      kind: "formal",
      title: "The definition",
      body: md`The **derivative** of $f$ at $x$ is the limit of secant slopes as the step $h$ shrinks to zero:

$$f'(x) = \lim_{h\to 0}\frac{f(x+h)-f(x)}{h}$$

It's also written $\dfrac{df}{dx}$ or $\dfrac{dy}{dx}$ ("a tiny change in $y$ per tiny change in $x$").

**Example: $f(x) = x^2$.**

$$\frac{(x+h)^2 - x^2}{h} = \frac{2xh + h^2}{h} = 2x + h \;\xrightarrow{\;h\to 0\;}\; 2x$$

So $\dfrac{d}{dx}x^2 = 2x$. Repeating this for $x^n$ gives the **power rule** $\dfrac{d}{dx}x^n = n\,x^{n-1}$. Derivatives also split over sums and constant factors pass through, so any polynomial can be differentiated term by term. Constants have derivative $0$: they don't change. (The full toolkit is in [[differentiation-rules]].)

**Units.** A derivative has units of *output per input*: metres per second, pascals per metre, kelvin per second.`,
      question: {
        type: "choice",
        prompt: "Using $\\frac{d}{dx}x^2 = 2x$, the slope of $y = x^2$ at $x = 3$ is:",
        options: ["$6$", "$9$", "$3$", "$2$"],
        explanation: "$f'(3) = 2\\cdot 3 = 6$. The value $9$ is $f(3)$, the height, not the slope.",
      },
    },
    {
      kind: "visualize",
      title: "Watch the secant become the tangent",
      simId: "tangent",
      params: { fn: 0, x: 1, h: 1.5 },
      intro: md`The instrument shows $f(x)$, a point $P$, and a second point a distance $h$ away. The faint line is the secant through both points.`,
      prediction: {
        type: "choice",
        prompt: "For $f(x) = x^2$ at $x = 1$: as $h$ shrinks toward $0$, what happens to the secant slope?",
        options: ["It approaches 2", "It approaches 1", "It approaches 0", "It grows without bound"],
        explanation: "The secant slope is $2x + h = 2 + h$ at $x = 1$, which approaches $2$.",
      },
      explore: md`Drag $h$ toward zero and watch the **secant slope** readout converge to the **tangent slope**. Then move $P$: where is the slope negative, zero, largest? Try the other functions, especially $\sin x$, whose slope traces out $\cos x$.`,
    },
    {
      kind: "worked",
      title: "Worked example: a ball thrown upward",
      problem: md`A ball's height is $y(t) = 20t - 4.9t^2$ metres. How fast is it rising at $t = 1$ s, and when does it stop rising?`,
      steps: [
        { label: "Identify the rate", body: md`"How fast it rises" is the rate of change of height: the derivative $y'(t)$, the vertical velocity.` },
        { label: "Differentiate", body: md`Term by term: $\frac{d}{dt}(20t) = 20$ and $\frac{d}{dt}(4.9t^2) = 9.8t$. So $y'(t) = 20 - 9.8t$ m/s.` },
        { label: "Evaluate", body: md`$y'(1) = 20 - 9.8 = 10.2$ m/s. Positive: it is still rising.` },
        { label: "Interpret", body: md`It stops rising when $y'(t) = 0$: $t = 20/9.8 \approx 2.04$ s. That's the top of the flight, where the tangent to the height curve is horizontal.` },
      ],
      takeaway: md`Pattern: translate the question into a rate → differentiate → evaluate → check the sign and units make physical sense.`,
    },
    {
      kind: "guided",
      title: "Your turn, with support",
      templateId: "deriv-point",
      intro: "Hints are available, but try first. Each hint you open is recorded as support.",
    },
    {
      kind: "independent",
      title: "On your own",
      templateIds: ["deriv-expression", "deriv-velocity", "deriv-sign"],
      intro: "No hints until you've made an attempt.",
    },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Without scrolling back: in your own words, what is a derivative, and how does its definition use a limit? Include an example of where one appears in physics.",
      keyIdeas: [
        "Instantaneous rate of change / slope of the tangent line",
        "Limit of secant (average) slopes as the interval h → 0",
        "Units are output per input",
        "A physical example (e.g. velocity = derivative of position)",
      ],
      modelAnswer: md`A derivative is the instantaneous rate of change of a quantity: the slope of the tangent line to its graph. We can't divide by a zero-length interval, so we take the average rate $\frac{f(x+h)-f(x)}{h}$ over a small interval $h$ and find the value it approaches as $h \to 0$. Its units are output per input; velocity, for example, is the derivative of position with respect to time (m/s).`,
    },
    {
      kind: "application",
      title: "Where this shows up in fluids",
      body: md`Fluid dynamics is written almost entirely in derivatives:

- **Shear stress** in a flowing fluid is proportional to the *velocity gradient* $\dfrac{du}{dy}$, how fast the flow speed changes as you move away from a wall. This is [[viscosity]].
- A draining tank's level falls at a rate $\dfrac{dh}{dt}$ set by how fast fluid escapes, which links calculus to [[continuity-equation|conservation of mass]].
- When a quantity depends on *several* variables (position **and** time), we need [[partial-derivative|partial derivatives]], the step on the road to the Navier–Stokes equations.`,
      question: {
        type: "choice",
        prompt: "Near a wall, flow speed $u$ rises from 0 to 2 m/s over the first 1 mm. A reasonable estimate of $du/dy$ there is:",
        options: ["$2000\\ \\text{s}^{-1}$", "$2\\ \\text{s}^{-1}$", "$0.002\\ \\text{s}^{-1}$", "$2\\ \\text{m/s}$"],
        explanation: "$\\Delta u / \\Delta y = 2\\ \\text{m/s} \\div 0.001\\ \\text{m} = 2000\\ \\text{s}^{-1}$. Velocity per distance has units of 1/s.",
      },
    },
    {
      kind: "mastery",
      title: "Check: are you ready to move on?",
      templateIds: ["deriv-point", "deriv-expression", "deriv-tank"],
      count: 3,
      pass: 2 / 3,
    },
  ],
};
