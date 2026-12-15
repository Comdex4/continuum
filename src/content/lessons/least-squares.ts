import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { fitLine } from "@/components/sims/stats";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "lsq-slope",
    conceptId: "least-squares",
    kind: "standard",
    difficulty: 2,
    context: "fitting a line to four points",
    generate(rng) {
      const a = rng.pick([0.5, 1, 2]);
      const b = rng.pick([1.5, 2, -1, 3]);
      const e = rng.pick([
        [0.2, -0.3, 0.1, 0.4],
        [-0.2, 0.3, 0.3, -0.1],
        [0.4, -0.1, -0.3, 0.2],
      ]);
      const x = [1, 2, 3, 4];
      const y = x.map((xi, i) => +(a + b * xi + e[i]).toFixed(2));
      const fit = fitLine(x, y);
      const ends = (y[3] - y[0]) / 3;
      return {
        prompt: md`Fit a straight line $y = a + bx$ by least squares to the points $(x, y)$: ${x.map((xi, i) => `(${xi}, ${y[i]})`).join(", ")}. What is the slope $b$?`,
        answerLabel: "b =",
        answer: { type: "numeric", value: fit.slope, relTol: 0.005, absTol: 0.005 },
        hints: [md`$b = \dfrac{\sum(x_i - \bar x)(y_i - \bar y)}{\sum(x_i - \bar x)^2}$.`, md`$\bar x = 2.5$ and $\sum(x_i - \bar x)^2 = 5$.`],
        solution: [
          md`$\bar y = ${fmt(y.reduce((s, v) => s + v, 0) / 4, 4)}$.`,
          md`$\sum(x_i-\bar x)(y_i-\bar y) = ${fmt(fit.slope * 5, 4)}$, so $b = ${fmt(fit.slope * 5, 4)}/5 = ${fmt(fit.slope, 4)}$ (intercept $a = ${fmt(fit.intercept, 4)}$).`,
        ],
        misconceptions: [{ value: ends, errorType: "strategy" as const, message: "That's the slope between the end points only. Least squares uses every point, weighting each by its distance from x̄." }].filter((m) => Math.abs(m.value - fit.slope) > Math.max(0.01, Math.abs(fit.slope) * 0.01)),
      };
    },
  },
  {
    id: "lsq-residual",
    conceptId: "least-squares",
    kind: "standard",
    difficulty: 1,
    context: "residuals",
    generate(rng) {
      const a = rng.pick([1.2, 3.5, -0.8]);
      const b = rng.pick([0.45, 2.1, -1.3]);
      const x0 = rng.pick([2, 4, 5, 8]);
      const r = rng.pick([0.35, -0.6, 0.8, -0.25]);
      const y0 = +(a + b * x0 + r).toFixed(2);
      const ans = y0 - (a + b * x0);
      return {
        prompt: md`A fitted calibration line is $y = ${a} + ${b}x$. At $x = ${x0}$ the measured value was $y = ${y0}$. What is the residual at this point?`,
        answerLabel: "residual =",
        answer: { type: "numeric", value: ans, absTol: 0.006 },
        hints: ["Residual = observed − fitted."],
        solution: [md`Fitted: $${a} + ${b}(${x0}) = ${fmt(a + b * x0, 4)}$.`, md`Residual $= ${y0} - ${fmt(a + b * x0, 4)} = ${fmt(ans, 3)}$.`],
        misconceptions: [{ value: -ans, errorType: "sign" as const, message: "The residual is observed minus fitted: positive when the point lies above the line." }],
      };
    },
  },
  {
    id: "lsq-power",
    conceptId: "least-squares",
    kind: "standard",
    difficulty: 3,
    context: "power laws on log–log axes",
    generate(rng) {
      const n = rng.pick([1, 1.75, 2, 0.5]);
      const C = rng.pick([3, 0.8, 12]);
      const x1 = 2;
      const x2 = rng.pick([5, 8, 10]);
      const y1 = +(C * x1 ** n).toPrecision(4);
      const y2 = +(C * x2 ** n).toPrecision(4);
      const ans = Math.log(y2 / y1) / Math.log(x2 / x1);
      return {
        prompt: md`Pressure drop in a pipe is expected to follow $\Delta p = C Q^n$. At $Q = ${x1}$ L/s, $\Delta p = ${y1}$ kPa; at $Q = ${x2}$ L/s, $\Delta p = ${y2}$ kPa. Plotted on log–log axes the points lie on a straight line. What is the exponent $n$?`,
        answerLabel: "n =",
        answer: { type: "numeric", value: ans, absTol: 0.01 },
        hints: [md`$\log \Delta p = \log C + n\log Q$: a straight line whose slope is $n$.`, md`$n = \dfrac{\ln(\Delta p_2/\Delta p_1)}{\ln(Q_2/Q_1)}$.`],
        solution: [md`$n = \ln(${y2}/${y1})/\ln(${x2}/${x1}) = ${fmt(ans, 3)}$.`, ans > 1.6 ? "An exponent near 2 signals turbulent flow; laminar flow gives n = 1." : ans < 1.2 && ans > 0.8 ? "n ≈ 1: pressure drop proportional to flow rate, the laminar (Poiseuille) signature." : "Log–log slopes reveal the exponent directly, whatever its value."],
        misconceptions: [{ value: (y2 - y1) / (x2 - x1), errorType: "strategy" as const, message: "That's the slope on linear axes. A power law is a straight line on log–log axes; take the slope of log Δp against log Q." }].filter((m) => Math.abs(m.value - ans) > 0.02),
      };
    },
  },
  {
    id: "lsq-se",
    conceptId: "least-squares",
    kind: "standard",
    difficulty: 2,
    context: "uncertainty of a fitted slope",
    generate(rng) {
      const N = rng.pick([5, 7, 11]);
      const s = rng.pick([0.2, 0.5, 1.5]);
      const sxx = (N * (N * N - 1)) / 12;
      const ans = s / Math.sqrt(sxx);
      return {
        prompt: md`A line is fitted to ${N} points at $x = 0, 1, \dots, ${N - 1}$. The residuals scatter with standard deviation $s = ${s}$. What is the standard error of the fitted slope? (Here $\sum(x_i - \bar x)^2 = ${sxx}$.)`,
        answerLabel: "SE(b) =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$\operatorname{SE}(b) = s/\sqrt{\sum(x_i - \bar x)^2}$.`],
        solution: [md`$\operatorname{SE}(b) = ${s}/\sqrt{${sxx}} = ${fmt(ans, 3)}$.`, "Spreading the x values out (a larger Σ(x − x̄)²) pins the slope down better than adding points close together."],
        misconceptions: [{ value: s / Math.sqrt(N), errorType: "conceptual" as const, message: "That's the standard error of a mean. A slope's uncertainty depends on how spread out the x values are: divide by √Σ(x − x̄)²." }].filter((m) => Math.abs(m.value - ans) / ans > 0.01),
      };
    },
  },
  {
    id: "lsq-concept",
    conceptId: "least-squares",
    kind: "conceptual",
    difficulty: 2,
    context: "reading a fit critically",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A straight-line fit has R² = 0.98, but the residuals form a clear U-shape against x. What should you conclude?",
          options: ["The straight-line model is missing curvature; try a different model", "The fit is excellent because R² is close to 1", "The data contain an outlier", "The noise is too large"],
          fb: ["Right. Patterned residuals mean the model is wrong in a systematic way, whatever R² says.", "R² measures how much variation the line explains, not whether the model's form is right.", "A U-shape across all points is curvature, not one bad point.", "Large noise gives random-looking residuals, not a pattern."],
        },
        {
          prompt: "Why can a single outlier change a least-squares fit so much?",
          options: ["Squaring the residuals gives a large residual a disproportionate weight", "Least squares ignores small residuals", "Outliers change the number of points", "Least squares fits the median"],
          fb: ["Right. A residual 5× larger counts 25× more. Robust methods (e.g. least absolute deviations) reduce this.", "Every residual counts; large ones count most.", "The number of points is not the issue.", "That would be a robust method; least squares fits the mean."],
        },
        {
          prompt: "A line fitted to data from x = 0 to 10 is used to predict y at x = 50. What is the main risk?",
          options: ["Extrapolation: nothing tells you the relationship stays linear outside the data", "The slope's standard error is zero there", "R² changes", "Least squares can't be evaluated outside the data"],
          fb: ["Right. The fit only describes the range you measured; uncertainty also grows with distance from x̄.", "Prediction uncertainty grows with distance from the data.", "R² is a property of the fit, not of a prediction.", "You can evaluate the line anywhere; that's the danger."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Look at what the residuals and the range of the data tell you."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "lsq-drag",
    conceptId: "least-squares",
    kind: "transfer",
    difficulty: 3,
    context: "fitting F = kV² through the origin",
    alsoExercises: ["flow-separation"],
    generate(rng) {
      const k = rng.pick([0.25, 0.4, 0.6]);
      const e = rng.pick([
        [0.04, -0.03, 0.01],
        [-0.05, 0.02, 0.02],
        [0.03, 0.03, -0.02],
      ]);
      const V = [10, 20, 30];
      const F = V.map((v, i) => +(k * v * v * (1 + e[i])).toPrecision(3));
      const X = V.map((v) => v * v);
      const ans = X.reduce((s, x, i) => s + x * F[i], 0) / X.reduce((s, x) => s + x * x, 0);
      const naive = F.reduce((s, f, i) => s + f / X[i], 0) / 3;
      return {
        prompt: md`In a wind-tunnel test, drag on a model is measured at three speeds: ${V.map((v, i) => `$V = ${v}$ m/s, $F = ${F[i]}$ N`).join("; ")}. Fit $F = kV^2$ (a line through the origin in $V^2$) by least squares. Find $k$.`,
        answerLabel: "k =",
        answer: { type: "numeric", value: ans, unit: "N*s^2/m^2", relTol: 0.003 },
        hints: [md`Let $x = V^2$. Minimising $\sum(F_i - kx_i)^2$ gives $k = \sum x_iF_i / \sum x_i^2$.`],
        solution: [
          md`$x = 100, 400, 900$; $\sum x_iF_i = ${fmt(X.reduce((s, x, i) => s + x * F[i], 0), 5)}$, $\sum x_i^2 = 980000$.`,
          md`$k = ${fmt(ans, 4)}$ N·s²/m². With $k = \tfrac12\rho C_DA$ this gives the drag coefficient once $\rho$ and $A$ are known.`,
        ],
        misconceptions: [{ value: naive, errorType: "strategy" as const, message: "Averaging F/V² weights every point equally. Least squares on F weights the high-speed points (large x) more, because their absolute residuals are larger." }].filter((m) => Math.abs(m.value - ans) / ans > 0.008),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "least-squares",
  minutes: 45,
  objective: "Fit lines and power laws to data by least squares, read R² and residuals critically, and quote fitted parameters with standard errors.",
  stages: [
    {
      kind: "motivation",
      title: "From scattered points to a law",
      body: md`Data never fall exactly on a curve. Drag measured at several speeds, pressure drop at several flow rates, temperature against time: each point is off a little. Yet you want *one* line, *one* exponent, *one* coefficient, and an honest statement of how well you know it.

Least squares is the standard answer, used in every lab report, every calibration and every comparison of simulation to experiment. It's also linear algebra in disguise: the best fit solves a small linear system.`,
    },
    {
      kind: "intuition",
      title: "Make the misses small, on balance",
      body: md`For a candidate line, each point misses by a vertical **residual**. Squaring the residuals makes them all positive and penalises big misses heavily; the least-squares line is the one with the smallest total squared miss.

A few consequences follow directly. The best line passes through the centroid $(\bar x, \bar y)$. Points far from $\bar x$ have the most leverage on the slope, which is why spreading measurements out pins down a slope better than repeating them in the middle. And one wild point can drag the line, because its squared residual is huge.

After fitting, look at the residuals: random scatter means the model's form is fine; a pattern means the model is wrong, however good $R^2$ looks.`,
      question: {
        type: "choice",
        prompt: "Every least-squares line y = a + bx passes through which point?",
        options: ["(x̄, ȳ), the centroid of the data", "The origin", "The first data point", "The point with the largest residual"],
        explanation: "Setting ∂/∂a of the squared error to zero gives ȳ = a + b x̄.",
      },
    },
    {
      kind: "formal",
      title: "The least-squares solution",
      body: md`Minimise $S(a,b) = \sum_i (y_i - a - bx_i)^2$. Setting $\partial S/\partial a = \partial S/\partial b = 0$ gives the **normal equations**, whose solution is
$$b = \frac{S_{xy}}{S_{xx}} = \frac{\sum(x_i-\bar x)(y_i-\bar y)}{\sum(x_i-\bar x)^2},\qquad a = \bar y - b\bar x.$$
In matrix form, for a model $y \approx X\beta$ with design matrix $X$ (rows $[1,\ x_i]$), $\ X^{\mathsf T}X\beta = X^{\mathsf T}y$: any model *linear in its parameters* (polynomials included) is fitted the same way.

Quality and uncertainty:
$$R^2 = 1 - \frac{\sum r_i^2}{\sum (y_i - \bar y)^2},\qquad s = \sqrt{\frac{\sum r_i^2}{n-2}},\qquad \operatorname{SE}(b) = \frac{s}{\sqrt{S_{xx}}}.$$

**Linearising.** A power law $y = Cx^n$ becomes $\ln y = \ln C + n\ln x$: fit a line on log–log axes and its slope is $n$. An exponential $y = Ae^{kx}$ becomes $\ln y = \ln A + kx$.

**Through the origin** ($y = kx$): $k = \sum x_iy_i/\sum x_i^2$.`,
    },
    {
      kind: "visualize",
      title: "Fit, residuals and an outlier",
      simId: "least-squares",
      params: { b: 1, noise: 1, N: 12, outlier: 0, seed: 1 },
      intro: md`Points are drawn from $y = 2 + bx$ plus noise. The amber line is the least-squares fit, red segments are residuals, and the readouts give the slope with its standard error.`,
      prediction: {
        type: "choice",
        prompt: "Keeping the noise fixed, going from 12 to 48 points over the same x range changes the slope's standard error by roughly:",
        options: ["Half", "A quarter", "No change", "Double"],
        explanation: "S_xx grows in proportion to n, so SE(b) = s/√S_xx shrinks like 1/√n: four times the points, half the uncertainty.",
      },
      explore: md`Add the outlier and watch the line tilt toward it; $R^2$ falls and the slope's standard error grows. Set the noise to zero: the fit becomes exact and $R^2 = 1$. Then step through data sets at high noise to see how much the fitted slope wanders, which is exactly what its standard error predicts.`,
    },
    {
      kind: "worked",
      title: "Worked example: is it laminar?",
      problem: md`Pressure drop in a small tube at flow rates 1, 2, 4 and 8 mL/s is 0.51, 1.02, 2.10 and 4.05 kPa. Is the flow laminar ($\Delta p \propto Q$) or turbulent ($\Delta p \propto Q^{1.75}$)?`,
      steps: [
        { label: "Linearise", body: md`Take logs: $\ln Q = 0, 0.693, 1.386, 2.079$; $\ln\Delta p = -0.673, 0.020, 0.742, 1.399$.` },
        { label: "Fit", body: md`$\bar u = 1.040$, $S_{uu} = 2.402$, $S_{uv} = 2.405$, so the slope is $n = 1.00$.` },
        { label: "Judge", body: md`The exponent is 1 within the scatter: laminar, Poiseuille-like flow. A turbulent pipe would show $n \approx 1.75$–2.` },
      ],
      takeaway: "Log–log fitting turns an unknown power law into a straight line whose slope is the exponent.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "lsq-residual" },
    { kind: "independent", title: "On your own", templateIds: ["lsq-slope", "lsq-power", "lsq-se", "lsq-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "What does least squares minimise, how do you get the slope and intercept, how do you fit a power law, and how do you judge whether a fit is trustworthy?",
      keyIdeas: ["Minimise the sum of squared residuals", "b = S_xy/S_xx, a = ȳ − b x̄ (normal equations)", "Power law: straight line on log–log axes", "SE(b) = s/√S_xx", "Check residuals for patterns; beware outliers and extrapolation"],
      modelAnswer: md`Least squares chooses the parameters that minimise $\sum r_i^2$, the squared vertical residuals. For a line, the normal equations give $b = S_{xy}/S_{xx}$ and $a = \bar y - b\bar x$. A power law $y = Cx^n$ is fitted as a line in $\ln y$ against $\ln x$, with slope $n$. The slope's standard error is $s/\sqrt{S_{xx}}$, where $s$ is the residual SD. Trust the fit if the residuals look random; a pattern means the model's form is wrong, outliers can dominate because errors are squared, and predictions outside the data range are extrapolations.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The normal equations are a [[linear-systems|linear system]]; for large or ill-conditioned fits they are solved by QR factorisation.
- The order of accuracy in a [[cfd-workflow|grid-convergence study]] is a log–log slope of error against cell size.
- Drag polars, [[lift-drag-coefficients|$C_L$–$\alpha$ curves]] and turbulence-model constants are all least-squares fits to experimental data.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["lsq-slope", "lsq-power", "lsq-drag"], count: 3, pass: 2 / 3 },
  ],
};
