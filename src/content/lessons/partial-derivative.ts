import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "pd-point",
    conceptId: "partial-derivative",
    kind: "standard",
    difficulty: 2,
    context: "partial derivative at a point",
    generate(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([1, 2, -1, -2]);
      const c = rng.pick([2, 3, 4, -3]);
      const x0 = rng.int(1, 3);
      const y0 = rng.int(-2, 3) || 1;
      const wrt = rng.pick(["x", "y"] as const);
      // f = a x^2 y + b y^3 + c x
      const fx = 2 * a * x0 * y0 + c;
      const fy = a * x0 * x0 + 3 * b * y0 * y0;
      const value = wrt === "x" ? fx : fy;
      const f = md`${a === 1 ? "" : a}x^2y ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}y^3 ${c < 0 ? "-" : "+"} ${Math.abs(c)}x`;
      return {
        prompt: md`Let $f(x, y) = ${f}$. Find $\dfrac{\partial f}{\partial ${wrt}}$ at the point $(${x0}, ${y0})$.`,
        answerLabel: md`\partial f/\partial ${wrt} =`,
        answer: { type: "numeric", value, absTol: 1e-9 },
        hints: [
          md`Treat ${wrt === "x" ? "$y$" : "$x$"} as a constant and differentiate with respect to $${wrt}$ only.`,
          wrt === "x"
            ? md`$\partial(${a === 1 ? "" : a}x^2y)/\partial x = ${2 * a}xy$; the $y^3$ term has no $x$, so it contributes $0$.`
            : md`$\partial(${a === 1 ? "" : a}x^2y)/\partial y = ${a === 1 ? "" : a}x^2$; the $${Math.abs(c)}x$ term has no $y$, so it contributes $0$.`,
        ],
        solution: [
          wrt === "x" ? md`$\dfrac{\partial f}{\partial x} = ${2 * a}xy ${c < 0 ? "-" : "+"} ${Math.abs(c)}$.` : md`$\dfrac{\partial f}{\partial y} = ${a === 1 ? "" : a}x^2 ${b < 0 ? "-" : "+"} ${Math.abs(3 * b)}y^2$.`,
          md`At $(${x0}, ${y0})$: $${fmt(value, 4)}$.`,
        ],
        misconceptions: [
          {
            value: wrt === "x" ? fx + 3 * b * y0 * y0 : fy + c,
            errorType: "conceptual",
            message: `A term with no ${wrt} in it is a constant when you differentiate with respect to ${wrt}: its partial derivative is 0.`,
          },
          { value: wrt === "x" ? fy : fx, errorType: "conceptual", message: `That's the partial derivative with respect to the OTHER variable.` },
          { value: wrt === "x" ? 2 * a * x0 + c : fy, errorType: "algebraic", message: "Keep y as a factor: ∂(x²y)/∂x = 2xy, not 2x." },
        ].filter((m) => Math.abs(m.value - value) > 1e-9),
      };
    },
  },
  {
    id: "pd-expression",
    conceptId: "partial-derivative",
    kind: "standard",
    difficulty: 3,
    context: "partial derivative function",
    generate(rng) {
      const a = rng.pick([2, 3, 4]);
      const b = rng.pick([1, 2, 5]);
      const c = rng.pick([1, 3, 7]);
      return {
        prompt: md`Let $g(x, t) = ${a}x^2t^3 + ${b}xt + ${c}x$. Find $\dfrac{\partial g}{\partial t}$ as an expression in $x$ and $t$.`,
        answerLabel: md`\partial g/\partial t =`,
        answer: { type: "expression", expr: `${3 * a}*x^2*t^2 + ${b}*x`, variables: ["x", "t"] },
        hints: ["Hold $x$ fixed. Terms without $t$ disappear.", md`$\partial(t^3)/\partial t = 3t^2$, and $x^2$ is just a constant factor.`],
        solution: [md`$\dfrac{\partial g}{\partial t} = ${3 * a}x^2t^2 + ${b}x$.`],
        misconceptions: [
          { value: `${3 * a}*x^2*t^2 + ${b}*x + ${c}`, errorType: "conceptual", message: `The ${c}x term doesn't depend on t, so its partial derivative with respect to t is 0 (not ${c}).` },
          { value: `${2 * a}*x*t^3 + ${b}*t + ${c}`, errorType: "conceptual", message: "That's ∂g/∂x. The question asks for the rate of change with time." },
        ],
      };
    },
  },
  {
    id: "pd-ideal-gas",
    conceptId: "partial-derivative",
    kind: "transfer",
    difficulty: 3,
    context: "ideal gas sensitivity",
    alsoExercises: ["ideal-gas"],
    generate(rng) {
      const rho = rng.pick([1.0, 1.2, 1.4]);
      const T = rng.pick([250, 280, 300]);
      const R = 287;
      const wrt = rng.pick(["T", "rho"] as const);
      const value = wrt === "T" ? rho * R : R * T;
      return {
        prompt: md`For air treated as an ideal gas, $p(\rho, T) = \rho R T$ with $R = 287$ J/(kg·K). At $\rho = ${rho}$ kg/m³ and $T = ${T}$ K, find $${wrt === "T" ? md`\dfrac{\partial p}{\partial T}` : md`\dfrac{\partial p}{\partial \rho}`}$, ${wrt === "T" ? "how fast pressure rises per kelvin when density is held fixed (a sealed rigid tank)" : "how fast pressure rises per unit density at fixed temperature"}.`,
        answerLabel: wrt === "T" ? md`\partial p/\partial T =` : md`\partial p/\partial \rho =`,
        answer: wrt === "T" ? { type: "numeric", value, unit: "Pa/K", relTol: 0.01 } : { type: "numeric", value, unit: "m^2/s^2", relTol: 0.01 },
        hints: [md`Hold the other variable constant: $p$ is linear in each.`, wrt === "T" ? md`$\partial p/\partial T = \rho R$.` : md`$\partial p/\partial\rho = RT$.`],
        solution: [wrt === "T" ? md`$\rho R = ${rho}\times287 = ${fmt(value, 3)}$ Pa/K.` : md`$RT = 287\times${T} = ${fmt(value, 4)}$ Pa per (kg/m³), i.e. m²/s².`],
        misconceptions: [{ value: rho * R * T, errorType: "conceptual", message: "That's the pressure itself, not its rate of change." }],
      };
    },
  },
  {
    id: "pd-meaning",
    conceptId: "partial-derivative",
    kind: "conceptual",
    difficulty: 2,
    context: "interpreting partial derivatives",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Temperature in a cooling rod is T(x, t). What does ∂T/∂t mean physically?",
          options: [
            "How fast the temperature changes in time at a fixed point along the rod",
            "How temperature changes along the rod at a fixed instant",
            "The total change in temperature over the whole cooling process",
            "How fast heat moves along the rod",
          ],
          fb: [
            "Right: hold x fixed (a thermometer clamped at one spot) and watch T change in time.",
            "That's ∂T/∂x.",
            "That's an integral over time, not a rate.",
            "Heat flux is related to ∂T/∂x (Fourier's law).",
          ],
        },
        {
          prompt: "In a river, u(x, y) is the downstream speed, with y measured up from the riverbed. What does ∂u/∂y describe?",
          options: [
            "How the speed changes with height above the bed at one location",
            "How the speed changes going downstream",
            "The acceleration of the water",
            "The depth of the river",
          ],
          fb: [
            "Right: that velocity gradient is exactly what sets shear stress in viscous flow, τ = μ ∂u/∂y.",
            "That would be ∂u/∂x.",
            "Acceleration is a time rate of change (following the fluid, see the material derivative).",
            "Depth is a length, not a rate of change.",
          ],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A partial derivative changes one variable and freezes all the others."],
        solution: [v.fb[0]],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "partial-derivative",
  minutes: 8,
  objective: "Compute and interpret partial derivatives of functions of several variables.",
  stages: [
    {
      kind: "motivation",
      title: "One question, too many variables",
      body: md`The pressure in the air around a wing depends on where you are and when: $p(x, y, z, t)$. If someone asks "how fast is the pressure changing?", the honest answer is: *changing as what changes?*

Walk along the wing, wait in one place, or climb upward, and you get three different rates. The **partial derivative** lets us ask about one direction at a time. It's the notation that fills the [[navier-stokes|Navier–Stokes equations]].`,
    },
    {
      kind: "intuition",
      title: "Slice the surface",
      body: md`A function of two variables, $f(x, y)$, is a surface over the $xy$-plane, like terrain with height $f$.

To ask how steep it is *in the $x$ direction*, slice the terrain with a vertical plane at fixed $y$. The slice is an ordinary curve, and you already know how to take the slope of a curve: that's a [[derivative]].

That slope is $\dfrac{\partial f}{\partial x}$: the rate of change in $x$ **with $y$ held constant**. Slice the other way for $\dfrac{\partial f}{\partial y}$. Each partial derivative is an ordinary derivative along one slice.`,
      question: {
        type: "choice",
        prompt: "You stand on a hillside. Walking east the ground rises; walking north it's level. Which is true at your location?",
        options: ["∂h/∂x > 0 and ∂h/∂y = 0 (x east, y north)", "∂h/∂x = 0 and ∂h/∂y > 0", "Both partial derivatives are zero", "The partial derivatives can't be determined"],
        explanation: "Rising to the east means positive slope in x; level to the north means zero slope in y.",
      },
    },
    {
      kind: "formal",
      title: "Definition and notation",
      body: md`$$\frac{\partial f}{\partial x}(x, y) = \lim_{h\to 0}\frac{f(x+h,\,y) - f(x,\,y)}{h}$$

Only $x$ is nudged; $y$ stays put. The curly $\partial$ ("partial") signals that other variables are being held fixed.

**How to compute:** treat every other variable as a constant, then use the usual rules.

$$f(x, y) = x^2 y + \sin y \quad\Longrightarrow\quad \frac{\partial f}{\partial x} = 2xy, \qquad \frac{\partial f}{\partial y} = x^2 + \cos y$$

($\sin y$ is a constant as far as $x$ is concerned, so it vanishes from $\partial f/\partial x$.)

Other notations: $f_x$, $\partial_x f$. Collecting the partials into a vector gives the [[gradient]] $\nabla f = (f_x, f_y)$, the direction of steepest ascent.`,
      question: {
        type: "choice",
        prompt: "For $f(x, y) = 3xy^2$, $\\partial f/\\partial y = $",
        options: ["$6xy$", "$3y^2$", "$6y$", "$3x + 2y$"],
        explanation: "Hold $x$ constant: $3x\\cdot\\frac{d}{dy}y^2 = 6xy$. ($3y^2$ is $\\partial f/\\partial x$.)",
      },
    },
    {
      kind: "visualize",
      title: "Slices through a surface",
      simId: "slice",
      params: { fn: 0, x: 0.6, y: -0.4 },
      intro: md`Left: a contour map of $f(x, y)$, lighter for higher values. Right: the two slices through the chosen point, along $x$ (with $y$ fixed) and along $y$ (with $x$ fixed), with their tangent lines.`,
      prediction: {
        type: "choice",
        prompt: "At a point where the contour lines run exactly north–south (parallel to the y-axis), which partial derivative is zero?",
        options: ["∂f/∂y", "∂f/∂x", "Both", "Neither"],
        explanation: "Moving along a contour line doesn't change f. If contours run along y, moving in y keeps f constant: ∂f/∂y = 0.",
      },
      explore: md`Drag the point around. Where are both partials zero? (Peaks, valleys, and saddles.) Notice that each slice's slope matches the readouts. Try the "pressure field" function: the partials tell you which way the pressure would push.`,
    },
    {
      kind: "worked",
      title: "Worked example: a temperature field",
      problem: md`Temperature in a plate is $T(x, y) = 300 + 20x^2 - 5xy$ (kelvin, metres). At $(1, 2)$, how fast does $T$ change moving in $x$? In $y$?`,
      steps: [
        { label: "∂T/∂x", body: md`Hold $y$ fixed: $\dfrac{\partial T}{\partial x} = 40x - 5y$. At $(1,2)$: $40 - 10 = 30$ K/m.` },
        { label: "∂T/∂y", body: md`Hold $x$ fixed: $\dfrac{\partial T}{\partial y} = -5x$. At $(1,2)$: $-5$ K/m.` },
        { label: "Interpret", body: md`Moving in $+x$ it heats up quickly (30 K per metre); moving in $+y$ it cools slightly. Heat flows down the temperature gradient, mostly in the $-x$ direction.` },
      ],
    },
    { kind: "guided", title: "Your turn, with support", templateId: "pd-point" },
    { kind: "independent", title: "On your own", templateIds: ["pd-expression", "pd-meaning", "pd-ideal-gas"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What is a partial derivative, how do you compute one, and how is it related to an ordinary derivative?",
      keyIdeas: [
        "Rate of change with respect to one variable, others held constant",
        "Geometrically: slope of a slice through the surface",
        "Compute by treating other variables as constants",
        "Ordinary derivative along one direction; partials together form the gradient",
      ],
      modelAnswer: md`A partial derivative $\partial f/\partial x$ is the rate of change of a multivariable function with respect to one variable while all the others are held fixed. Geometrically, it's the slope of the curve you get by slicing the surface along that direction, so it's an ordinary derivative along one slice. To compute it, treat the other variables as constants and differentiate as usual.`,
    },
    {
      kind: "application",
      title: "Reading the equations of fluid flow",
      body: md`You can now read the left side of the momentum equation for a fluid:

$$\frac{\partial \mathbf{u}}{\partial t} + (\mathbf{u}\cdot\nabla)\mathbf{u}$$

The first term, $\partial\mathbf{u}/\partial t$, is how velocity changes in time **at a fixed point**. The second is the change you see because the fluid **carries you to a new place** where the velocity is different. Together they form the [[material-derivative|material derivative]], the acceleration of a fluid particle.

And the continuity equation for incompressible flow, $\dfrac{\partial u}{\partial x} + \dfrac{\partial v}{\partial y} + \dfrac{\partial w}{\partial z} = 0$, says that the velocity's partial derivatives must balance so that no fluid piles up. That combination is the [[divergence]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["pd-point", "pd-expression", "pd-ideal-gas"], count: 3, pass: 2 / 3 },
  ],
};
