import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "fd-forward",
    conceptId: "finite-differences",
    kind: "standard",
    difficulty: 1,
    context: "a forward difference by hand",
    generate(rng) {
      const x0 = rng.pick([1, 2, 3]);
      const h = rng.pick([0.1, 0.2, 0.5]);
      const central = rng.pick([false, true]);
      const ans = central ? 2 * x0 : 2 * x0 + h;
      const f = (x: number) => x * x;
      return {
        prompt: md`Estimate $f'(${x0})$ for $f(x) = x^2$ using the ${central ? "central" : "forward"} difference with $h = ${h}$.`,
        answerLabel: "Estimate =",
        answer: { type: "numeric", value: ans, relTol: 1e-6, absTol: 1e-9 },
        hints: [central ? md`$\dfrac{f(x+h) - f(x-h)}{2h}$` : md`$\dfrac{f(x+h) - f(x)}{h}$`],
        solution: [
          central
            ? md`$\dfrac{${fmt(f(x0 + h), 4)} - ${fmt(f(x0 - h), 4)}}{${fmt(2 * h, 3)}} = ${fmt(ans, 4)}$: exact, because the central difference has no error for quadratics.`
            : md`$\dfrac{${fmt(f(x0 + h), 4)} - ${x0 * x0}}{${h}} = ${fmt(ans, 4)}$. The exact value is ${2 * x0}; the error $h$ is the truncation error $\tfrac{h}{2}f''$.`,
        ],
        misconceptions: central
          ? [{ value: 2 * x0 + h, errorType: "conceptual" as const, message: "That's the forward difference; the central one uses x + h and x − h." }]
          : [{ value: 2 * x0, errorType: "conceptual" as const, message: "That's the exact derivative; the forward difference with finite h has error h·f″/2." }],
      };
    },
  },
  {
    id: "fd-order",
    conceptId: "finite-differences",
    kind: "standard",
    difficulty: 2,
    context: "how error scales with h",
    generate(rng) {
      const s = rng.pick([
        { name: "forward difference (first order)", p: 1 },
        { name: "central difference (second order)", p: 2 },
        { name: "five-point central difference (fourth order)", p: 4 },
      ]);
      const k = rng.pick([2, 10]);
      const ans = k ** s.p;
      return {
        prompt: md`Using the ${s.name}, the error at step $h$ is 0.003. Ignoring round-off, by what factor does the error shrink if $h$ is divided by ${k}?`,
        answerLabel: "Factor =",
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`Error $\approx Ch^p$.`],
        solution: [md`Error ∝ $h^{${s.p}}$, so the factor is $${k}^{${s.p}} = ${ans}$.`],
        misconceptions: [{ value: k, errorType: "conceptual" as const, message: `Error scales like h^p with p = ${s.p}, not linearly.` }].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "fd-second",
    conceptId: "finite-differences",
    kind: "standard",
    difficulty: 2,
    context: "second derivative from a table",
    generate(rng) {
      const h = rng.pick([0.1, 0.5, 1]);
      const fm = rng.pick([2.0, 3.5, 5.0]);
      const f0 = rng.pick([1.0, 2.5]);
      const fp = rng.pick([3.0, 4.5, 6.0]);
      const ans = (fp - 2 * f0 + fm) / (h * h);
      return {
        prompt: md`Measured values: $f(x_0 - h) = ${fm}$, $f(x_0) = ${f0}$, $f(x_0 + h) = ${fp}$, with $h = ${h}$. Estimate $f''(x_0)$.`,
        answerLabel: "f″ ≈",
        answer: { type: "numeric", value: ans, relTol: 1e-6 },
        hints: [md`$f''\approx\dfrac{f_+ - 2f_0 + f_-}{h^2}$.`],
        solution: [md`$\dfrac{${fp} - 2(${f0}) + ${fm}}{${h}^2} = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: (fp - 2 * f0 + fm) / h, errorType: "algebraic" as const, message: "Divide by h², not h." }].filter((m) => Math.abs(m.value - ans) > 1e-9),
      };
    },
  },
  {
    id: "fd-concept",
    conceptId: "finite-differences",
    kind: "conceptual",
    difficulty: 2,
    context: "truncation and round-off",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why is the central difference (f(x+h) − f(x−h))/2h more accurate than the forward difference for small h?",
          options: ["In the Taylor expansions, the h·f″ terms cancel, leaving an error proportional to h²", "It uses more decimal places", "It avoids round-off entirely", "It's only more accurate for polynomials"],
          fb: ["Right: symmetry cancels the even-order terms, so the leading error is (h²/6) f‴.", "Precision is the same.", "Round-off still grows like ε/h.", "It's second order for any smooth function."],
        },
        {
          prompt: "Why does the error of a finite difference grow again when h becomes extremely small?",
          options: ["Round-off: f(x+h) and f(x) agree in almost all digits, so their difference is mostly rounding error, and it's divided by a tiny h", "The Taylor series stops converging", "The computer runs out of memory", "The truncation error grows"],
          fb: ["Right: round-off error ~ ε|f|/h rises as h falls; the best h balances it against truncation.", "Taylor series still hold; the arithmetic is the problem.", "Memory isn't involved.", "Truncation keeps falling."],
        },
        {
          prompt: "At the boundary of a grid, where there is no point to the left, you can still get a second-order derivative by:",
          options: ["Using a one-sided formula with more points, e.g. (−3f₀ + 4f₁ − f₂)/2h", "Using the forward difference (f₁ − f₀)/h", "Ignoring the boundary", "Doubling h"],
          fb: ["Right: matching more Taylor terms with points on one side recovers second order.", "That's only first order.", "Boundaries matter: they often control the solution.", "That makes it less accurate."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Write the Taylor series for f(x ± h)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fd-wall",
    conceptId: "finite-differences",
    kind: "transfer",
    difficulty: 2,
    context: "heat flux from thermocouple readings",
    alsoExercises: ["temperature-heat"],
    generate(rng) {
      const k = rng.pick([0.8, 1.4, 45]);
      const dx = rng.pick([0.01, 0.02]);
      const T0 = rng.pick([60, 80, 100]);
      const dT = rng.pick([3, 5, 8]);
      const Tm = T0 + dT;
      const Tp = T0 - dT * 1.1;
      const ans = (-k * (Tp - Tm)) / (2 * dx);
      return {
        prompt: md`Three thermocouples ${+(dx * 100).toFixed(6)} cm apart in a wall ($k = ${k}$ W/(m·K)) read ${Tm} °C, ${T0} °C and ${fmt(Tp, 3)} °C. Estimate the heat flux $q = -k\,dT/dx$ at the middle sensor with a central difference.`,
        answerLabel: "q =",
        answer: { type: "numeric", value: ans, unit: "W/m^2", relTol: 0.01 },
        hints: [md`$\dfrac{dT}{dx}\approx\dfrac{T_+ - T_-}{2\Delta x}$, with $\Delta x$ in metres.`],
        solution: [md`$\dfrac{dT}{dx} = \dfrac{${fmt(Tp, 3)} - ${Tm}}{${fmt(2 * dx, 2)}} = ${fmt((Tp - Tm) / (2 * dx), 4)}$ K/m, $q = ${fmt(ans, 4)}$ W/m².`],
        misconceptions: [
          { value: (-k * (Tp - Tm)) / dx, errorType: "algebraic" as const, message: "The outer sensors are 2Δx apart." },
          { value: (k * (Tp - Tm)) / (2 * dx), errorType: "sign" as const, message: "Heat flows down the temperature gradient: q = −k dT/dx." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "finite-differences",
  minutes: 40,
  objective: "Derive finite-difference approximations from Taylor series, predict their order of accuracy, and balance truncation against round-off.",
  stages: [
    {
      kind: "motivation",
      title: "Derivatives from data",
      body: md`A computer can't take a limit. It only knows a function at grid points: sensor readings, pixels, or the unknowns of a simulation. Replacing $\dfrac{du}{dx}$ by a difference of neighbouring values turns every differential equation into algebra a computer can solve. Whether that algebra gives the right answer depends on how good the replacement is.`,
    },
    {
      kind: "intuition",
      title: "A secant instead of a tangent",
      body: md`The derivative is the slope of the tangent. Take two nearby points on the curve and the slope of the line through them is close: that's a **finite difference**. Using points on *both* sides of $x$, symmetrically, cancels much of the curvature error, so the central difference is far more accurate than a one-sided one for the same spacing.

Shrinking $h$ helps, up to a point. Eventually the two function values agree in almost all their digits, and their difference is dominated by rounding.`,
      question: {
        type: "choice",
        prompt: "For f(x) = x² at x = 1 with h = 0.1, which estimate is exact?",
        options: ["Central: (1.21 − 0.81)/0.2 = 2", "Forward: (1.21 − 1)/0.1 = 2.1", "Backward: (1 − 0.81)/0.1 = 1.9", "None of them"],
        explanation: "The central difference is exact for any quadratic: its error involves only f‴ and higher derivatives.",
      },
    },
    {
      kind: "formal",
      title: "Taylor series and order of accuracy",
      body: md`Expand about $x$:
$$f(x\pm h) = f \pm hf' + \frac{h^2}{2}f'' \pm \frac{h^3}{6}f''' + \frac{h^4}{24}f'''' \pm\cdots$$

| Formula | Approximates | Leading error | Order |
|---|---|---|---|
| $\dfrac{f(x+h) - f(x)}{h}$ | $f'$ | $\tfrac{h}{2}f''$ | 1 |
| $\dfrac{f(x+h) - f(x-h)}{2h}$ | $f'$ | $\tfrac{h^2}{6}f'''$ | 2 |
| $\dfrac{f(x+h) - 2f(x) + f(x-h)}{h^2}$ | $f''$ | $\tfrac{h^2}{12}f''''$ | 2 |
| $\dfrac{-f_{+2} + 8f_{+1} - 8f_{-1} + f_{-2}}{12h}$ | $f'$ | $\tfrac{h^4}{30}f^{(5)}$ | 4 |

**Order $p$** means error $\approx Ch^p$: halving $h$ cuts it by $2^p$. On a log–log plot of error against $h$, the slope is $p$.

**Round-off.** Each $f$ value carries an error of about $\varepsilon|f|$, so a first-derivative formula has round-off error $\sim\varepsilon|f|/h$. The total error is smallest near
$$h_{opt}\sim\varepsilon^{1/(p+1)}:\quad\text{about }10^{-8}\text{ for forward differences in float64}.$$`,
    },
    {
      kind: "visualize",
      title: "The V-shaped error curve",
      simId: "finite-difference",
      params: { fn: 0, x0: 1, logh: -2, scheme: 0, prec: 0 },
      intro: md`The top plot shows the stencil and the slope it produces; the bottom plot shows the error for every $h$, computed in real float64 arithmetic.`,
      prediction: {
        type: "choice",
        prompt: "Switch from forward to central differences. What happens to the right-hand (truncation) side of the curve?",
        options: ["It gets twice as steep (slope 2) and the minimum error drops", "It gets shallower", "Nothing changes", "The round-off side disappears"],
        explanation: "Second-order truncation error falls like h²; the minimum moves to h ~ ε^(1/3) ≈ 10⁻⁵, with error around 10⁻¹¹.",
      },
      explore: md`Try the second-derivative formula: its round-off side rises like $\varepsilon/h^2$, twice as steeply, so its best $h$ is much larger. Then try the fourth-order formula.`,
    },
    {
      kind: "worked",
      title: "Worked example: deriving the second-derivative stencil",
      problem: md`Show that $\dfrac{f(x+h) - 2f(x) + f(x-h)}{h^2} = f''(x) + O(h^2)$.`,
      steps: [
        { label: "Add the expansions", body: md`$f(x+h) + f(x-h) = 2f + h^2f'' + \tfrac{h^4}{12}f'''' + \cdots$: the odd terms cancel.` },
        { label: "Subtract 2f and divide", body: md`$\dfrac{f_+ - 2f + f_-}{h^2} = f'' + \tfrac{h^2}{12}f'''' + \cdots$` },
        { label: "Read off the order", body: md`The leading error is $\tfrac{h^2}{12}f''''$: second order.` },
        { label: "Check on a known case", body: md`For $f = x^4$ at $x = 1$, $h = 0.1$: $(1.4641 - 2 + 0.6561)/0.01 = 12.02$, against the exact 12. Error $0.02 = \tfrac{0.01}{12}\times24$. ✓` },
      ],
      takeaway: "Combine Taylor series to cancel unwanted terms; the first surviving term is the truncation error.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fd-forward" },
    { kind: "independent", title: "On your own", templateIds: ["fd-order", "fd-second", "fd-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How do you derive a finite-difference formula and its error, and why is there an optimal step size?",
      keyIdeas: ["Taylor-expand f(x ± h)", "Combine to isolate the derivative", "First surviving term = truncation error ∝ h^p", "Central differences are second order", "Round-off ∝ ε/h, so the best h balances the two"],
      modelAnswer: md`Write Taylor series for the function at the stencil points, combine them so the wanted derivative survives and lower terms cancel, and the first leftover term is the truncation error, proportional to $h^p$. Forward differences are first order; central differences cancel the even terms and are second order. Shrinking $h$ reduces truncation error, but round-off error grows like $\varepsilon/h$ because nearly equal values are subtracted, so the total error is smallest at an intermediate $h$, about $\varepsilon^{1/(p+1)}$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[numerical-odes|Time-stepping methods]] are finite differences in time.
- Replacing $u_{xx}$ in the [[diffusion-equation|diffusion equation]] with the three-point stencil gives a solvable system; its time step is limited by [[stability-cfl|stability]].
- The [[finite-volume|finite-volume method]] reuses these approximations for fluxes at cell faces.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fd-second", "fd-order", "fd-wall"], count: 3, pass: 2 / 3 },
  ],
};
