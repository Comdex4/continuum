import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { keepDistinct, sigRound } from "./na-helpers";

const md = String.raw;

/** Three solutions f₃ (coarse), f₂, f₁ (fine) from f = f* + C·hᵖ(1 + D·h), shown to `s` significant figures. */
function study(fstar: number, C: number, p: number, h1: number, r: number, D: number, s = 7) {
  const at = (h: number) => sigRound(fstar + C * h ** p * (1 + D * h), s);
  return { f1: at(h1), f2: at(r * h1), f3: at(r * r * h1) };
}

const fx = (v: number) => v.toPrecision(7);

export const templates: ProblemTemplate[] = [
  {
    id: "na-gc-order",
    conceptId: "verification-grid-convergence",
    kind: "standard",
    difficulty: 2,
    context: "observed order from three grids",
    generate(rng) {
      const formal = rng.pick([1, 2, 2, 4]);
      const r = rng.pick([2, 2, 3, 1.5]);
      const fstar = rng.nice(0.2, 5, 4);
      const C = rng.pick([1, -1]) * rng.nice(0.5, 3, 2) * fstar * (formal === 4 ? 5 : formal === 2 ? 2 : 0.2);
      const D = rng.pick([0, 0.3, -0.4]);
      const { f1, f2, f3 } = study(fstar, C, formal, 0.05, r, D);
      const e21 = f2 - f1;
      const e32 = f3 - f2;
      const p = Math.log(Math.abs(e32 / e21)) / Math.log(r);
      return {
        prompt: md`A quantity is computed on three systematically refined grids with refinement ratio $r = ${r}$: $f_3 = ${fx(f3)}$ (coarse), $f_2 = ${fx(f2)}$ and $f_1 = ${fx(f1)}$ (fine). Estimate the observed order of accuracy $p$.`,
        answerLabel: "p =",
        answer: { type: "numeric", value: p, relTol: 0.02 },
        hints: [md`If the error behaves like $Ch^p$, then $\dfrac{f_3 - f_2}{f_2 - f_1} = r^p$.`, md`$p = \dfrac{\ln|\varepsilon_{32}/\varepsilon_{21}|}{\ln r}$ with $\varepsilon_{21} = f_2 - f_1$, $\varepsilon_{32} = f_3 - f_2$.`],
        solution: [
          md`$\varepsilon_{21} = ${fmt(e21, 4)}$, $\varepsilon_{32} = ${fmt(e32, 4)}$, ratio $${fmt(e32 / e21, 4)}$.`,
          md`$p = \ln(${fmt(e32 / e21, 4)})/\ln ${r} = ${fmt(p, 4)}$${Math.abs(p - formal) / formal < 0.05 ? md`, consistent with a scheme of formal order ${formal}` : md`. A formal order of ${formal} with higher-order terms still visible would give this: the grids are not yet fully in the asymptotic range`}.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: Math.log(Math.abs(e32 / e21)), errorType: "algebraic", message: "Divide by ln r: the error ratio equals rᵖ, not eᵖ." },
            { value: e32 / e21, errorType: "conceptual", message: "That ratio is rᵖ. Take its logarithm and divide by ln r to get p." },
          ],
          p,
        ),
      };
    },
  },
  {
    id: "na-gc-richardson",
    conceptId: "verification-grid-convergence",
    kind: "standard",
    difficulty: 2,
    context: "Richardson extrapolation",
    generate(rng) {
      const p = rng.pick([1, 2, 2, 4]);
      const r = rng.pick([2, 2, 1.5]);
      const fstar = rng.nice(0.5, 50, 4);
      const rel = rng.pick([0.01, 0.003, 0.02]) * rng.pick([1, -1]);
      const f2 = sigRound(fstar * (1 + rel), 6);
      const f1 = sigRound(fstar * (1 + rel / r ** p), 6);
      const ans = f1 + (f1 - f2) / (r ** p - 1);
      return {
        prompt: md`A scheme of order $p = ${p}$ gives $f_2 = ${f2}$ on a grid and $f_1 = ${f1}$ on a grid refined by $r = ${r}$. Estimate the grid-independent value by Richardson extrapolation.`,
        answerLabel: "f_ext =",
        answer: { type: "numeric", value: ans, relTol: 0.0002 },
        hints: [md`With $f_i \approx f_{\text{exact}} + Ch_i^p$ and $h_2 = rh_1$, eliminate $C$ between the two equations.`, md`$f_{\text{ext}} = f_1 + \dfrac{f_1 - f_2}{r^p - 1}$.`],
        solution: [md`$r^p - 1 = ${fmt(r ** p - 1, 4)}$.`, md`$f_{\text{ext}} = ${f1} + \dfrac{${fmt(f1 - f2, 4)}}{${fmt(r ** p - 1, 4)}} = ${fmt(ans, 7)}$.`, md`The estimated error of the fine-grid value is $|f_1 - f_{\text{ext}}| = ${fmt(Math.abs(f1 - ans), 3)}$. The extrapolated value is usually more accurate than $f_1$, but its own error is not known: report $f_1$ with an error band (the GCI) rather than claiming $f_{\text{ext}}$ is exact.`],
        misconceptions: keepDistinct(
          [
            { value: f1 - (f1 - f2) / (r ** p - 1), errorType: "sign", message: "Extrapolate beyond f₁, continuing the trend from f₂ to f₁: add (f₁ − f₂)/(rᵖ − 1)." },
            { value: f1 + (f1 - f2) / r ** p, errorType: "algebraic", message: "The denominator is rᵖ − 1." },
            { value: f1 + (f1 - f2) / (r - 1), errorType: "algebraic", message: "Raise r to the order p: the denominator is rᵖ − 1." },
          ],
          ans,
          0.0005,
        ),
      };
    },
  },
  {
    id: "na-gc-gci",
    conceptId: "verification-grid-convergence",
    kind: "standard",
    difficulty: 3,
    context: "grid convergence index",
    generate(rng) {
      const p = rng.pick([1.2, 1.6, 1.9, 2, 2.3]);
      const r = rng.pick([2, 1.5, 1.4]);
      const fstar = rng.nice(0.1, 10, 4);
      const rel = rng.pick([0.004, 0.01, 0.025]) * rng.pick([1, -1]);
      const f2 = sigRound(fstar * (1 + rel), 6);
      const f1 = sigRound(fstar * (1 + rel / r ** p), 6);
      const ea = Math.abs((f1 - f2) / f1);
      const ans = (100 * 1.25 * ea) / (r ** p - 1);
      return {
        prompt: md`A three-grid study with refinement ratio $r = ${r}$ found an observed order $p = ${p}$. The two finest grids give $f_2 = ${f2}$ and $f_1 = ${f1}$. What is the grid convergence index on the fine grid, $\text{GCI}_{21}$, with safety factor $F_s = 1.25$? Give it as a percentage of $f_1$.`,
        answerLabel: "GCI₂₁ (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$\text{GCI}_{21} = \dfrac{F_s\,e_a}{r^p - 1}$ with the relative difference $e_a = \left|\dfrac{f_1 - f_2}{f_1}\right|$.`],
        solution: [
          md`$e_a = |${fmt(f1 - f2, 4)}/${f1}| = ${fmt(ea, 4)}$ and $r^p - 1 = ${fmt(r ** p - 1, 4)}$.`,
          md`$\text{GCI}_{21} = 1.25\times${fmt(ea, 4)}/${fmt(r ** p - 1, 4)} = ${fmt(ans / 100, 4)} = ${fmt(ans, 3)}\,\%$.`,
          md`Report $f_1 = ${f1} \pm ${fmt((ans / 100) * Math.abs(f1), 2)}$ (discretisation uncertainty). The factor 1.25 turns the Richardson error estimate into a band intended to cover the true error with about 95 % confidence.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: ans / 1.25, errorType: "conceptual", message: "That is the Richardson error estimate itself. The GCI multiplies it by the safety factor F_s = 1.25." },
            { value: (ans / 1.25) * 3, errorType: "assumption", message: "F_s = 3 is for two-grid studies with an assumed order. With three grids and an observed p, use 1.25." },
            { value: 100 * 1.25 * ea, errorType: "algebraic", message: "Divide by rᵖ − 1: the fine-grid error is smaller than the difference between the grids." },
          ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-gc-cells",
    conceptId: "verification-grid-convergence",
    kind: "standard",
    difficulty: 2,
    context: "the cost of reducing discretisation error",
    generate(rng) {
      const d = rng.pick([2, 3]);
      const p = rng.pick([1, 2]);
      const F = rng.pick([2, 4, 10]);
      const unsteady = rng.pick([false, true]);
      const ans = F ** ((d + (unsteady ? 1 : 0)) / p);
      return {
        prompt: md`A ${d}-D ${unsteady ? "unsteady simulation, whose time step must shrink in proportion to the cell size (a fixed CFL number)," : "steady simulation"} uses a scheme of order $p = ${p}$ in space${unsteady ? " and time" : ""}. By what factor does the ${unsteady ? "total work (cells × time steps)" : "number of cells"} grow if the discretisation error is to fall by a factor of ${F}?`,
        answerLabel: "factor =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Error $\propto h^p$, so the spacing must shrink by $F^{1/p}$.`, unsteady ? md`Cells grow as $(1/h)^{${d}}$ and time steps as $1/h$.` : md`Cells grow as $(1/h)^{${d}}$.`],
        solution: [md`$h$ shrinks by $${F}^{1/${p}} = ${fmt(F ** (1 / p), 4)}$.`, md`${unsteady ? "Work grows" : "Cells grow"} by $${fmt(F ** (1 / p), 4)}^{${d + (unsteady ? 1 : 0)}} = ${fmt(ans, 4)}$. Higher order pays: the exponent is ${d + (unsteady ? 1 : 0)}/p.`],
        misconceptions: keepDistinct(
          [
            { value: F ** (1 / p), errorType: "conceptual", message: "That is the refinement of h in one direction. Every direction is refined, so cells grow by that factor to the power of the dimension." },
            { value: F, errorType: "conceptual", message: "Error is not proportional to the cell count: it scales as hᵖ, and cells as h^(−d)." },
            ...(unsteady ? [{ value: F ** (d / p), errorType: "assumption" as const, message: "At fixed CFL the number of time steps also grows by the refinement factor." }] : []),
          ],
          ans,
        ),
      };
    },
  },
  {
    id: "na-gc-ratio",
    conceptId: "verification-grid-convergence",
    kind: "conceptual",
    difficulty: 2,
    context: "monotone, oscillatory or divergent",
    generate(rng) {
      const kind = rng.pick([0, 1, 2]);
      const fstar = rng.nice(0.2, 3, 3);
      const e = rng.pick([0.02, 0.05]) * fstar;
      const q = rng.pick([0.25, 0.5]);
      const errs = kind === 0 ? [e, e * q, e * q * q] : kind === 1 ? [e, -e * q, e * q * q] : [e * 0.4, -e * 0.7, e * 1.1];
      const [f3, f2, f1] = errs.map((v) => sigRound(fstar + v, 5));
      const R = (f2 - f1) / (f3 - f2);
      const labels = ["Monotone convergence (0 < R < 1)", "Oscillatory convergence (−1 < R < 0)", "Divergence (|R| > 1)"];
      const options = [labels[kind], ...labels.filter((_, i) => i !== kind), "Exact convergence: no discretisation error remains"];
      const fb = [
        kind === 0 ? "Right. Richardson extrapolation and the GCI apply." : kind === 1 ? "Right. The procedure can still be applied to the magnitudes, but treat the estimate with caution; oscillation often signals a pre-asymptotic or non-smooth solution." : "Right. The differences grow with refinement: something is wrong (bugs, poor mesh quality, unconverged iterations, or a singularity), and no error estimate is possible.",
        ...[0, 1, 2].filter((i) => i !== kind).map((i) => (i === 0 ? "Monotone convergence needs ε₂₁ and ε₃₂ of the same sign, with |ε₂₁| < |ε₃₂|." : i === 1 ? "Oscillatory convergence needs ε₂₁ and ε₃₂ of opposite signs, with |ε₂₁| < |ε₃₂|." : "Divergence needs |ε₂₁| > |ε₃₂|: the change grows with refinement.")),
        "The values differ, so discretisation error is clearly present.",
      ];
      return {
        prompt: md`Three grids, refined systematically, give $f_3 = ${f3}$ (coarse), $f_2 = ${f2}$ and $f_1 = ${f1}$ (fine). Classify the behaviour using $R = \varepsilon_{21}/\varepsilon_{32} = (f_2 - f_1)/(f_3 - f_2)$.`,
        answer: { type: "choice", options, correctIndex: 0, optionFeedback: fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: [md`Compute $\varepsilon_{21} = f_2 - f_1$ and $\varepsilon_{32} = f_3 - f_2$, then their ratio.`],
        solution: [md`$\varepsilon_{21} = ${fmt(f2 - f1, 3)}$, $\varepsilon_{32} = ${fmt(f3 - f2, 3)}$, so $R = ${fmt(R, 3)}$.`, fb[0]],
      };
    },
  },
  {
    id: "na-gc-concept",
    conceptId: "verification-grid-convergence",
    kind: "conceptual",
    difficulty: 2,
    context: "verification and validation",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "What is the difference between verification and validation?",
          options: ["Verification checks that the equations are solved correctly (code and discretisation errors); validation checks that they are the right equations, by comparison with experiment", "They are two names for the same activity", "Verification compares with experiments; validation checks the code", "Validation is only needed for turbulent flows"],
          fb: ["Right: 'solving the equations right' versus 'solving the right equations'. Verification comes first; validating an unverified result can hide compensating errors.", "They answer different questions and use different evidence.", "That is the wrong way round.", "Every model, laminar or turbulent, needs validation against reality."],
        },
        {
          prompt: "A code is verified with the method of manufactured solutions. What does that involve?",
          options: ["Choose an exact solution, add the source terms it needs to satisfy the equations, and check that the error falls at the scheme's formal order as the grid is refined", "Run the code on a production case and see whether the answer looks reasonable", "Compare the code with wind-tunnel data", "Run it twice and check the results are identical"],
          fb: ["Right. It tests every term of the discretised equations against an exact answer.", "Plausibility is not verification: many bugs give plausible-looking answers.", "That is validation, which cannot separate code errors from modelling errors.", "That checks repeatability, not correctness."],
        },
        {
          prompt: "A steady CFD run is stopped when residuals have fallen by only two orders of magnitude, then used in a grid-convergence study. What is the risk?",
          options: ["Iterative error may be comparable to the grid differences, corrupting the observed order and the GCI", "None: grid convergence only concerns the mesh", "The run will crash on the finer grid", "The GCI becomes more conservative automatically"],
          fb: ["Right. Iterative errors should be far smaller than the differences between grids before the study means anything.", "The procedure assumes the only error that changes with h is discretisation error.", "Loose convergence does not usually crash a run.", "It can just as easily make the estimate too small."],
        },
        {
          prompt: "Why must the grids in a convergence study be refined systematically (same topology, same refinement ratio everywhere)?",
          options: ["The analysis assumes the error is C·hᵖ with one representative h; non-uniform or ad hoc refinement changes C as well as h", "To keep the file sizes manageable", "Because solvers cannot read non-uniform meshes", "It is not necessary: any three meshes will do"],
          fb: ["Right. Changing the mesh structure between grids makes the observed order meaningless.", "Storage has nothing to do with it.", "Solvers handle non-uniform meshes routinely.", "Arbitrary meshes violate the error model the procedure relies on."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Separate the errors: modelling (wrong equations), discretisation (finite h), iteration (unconverged), round-off, and mistakes in the code."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "na-gc-cfd-study",
    conceptId: "verification-grid-convergence",
    kind: "transfer",
    difficulty: 4,
    context: "uncertainty of a CFD drag coefficient",
    alsoExercises: ["cfd-workflow", "exponents-logarithms"],
    generate(rng) {
      const N1 = rng.pick([8, 16, 27]) * 1e6;
      const r = 2;
      const p = rng.pick([1.4, 1.7, 2.0, 2.2]);
      const fstar = rng.nice(0.25, 0.6, 3);
      const C = rng.pick([1, -1]) * rng.pick([0.04, 0.06, 0.1]) * fstar;
      const f3 = sigRound(fstar + C, 5);
      const f2 = sigRound(fstar + C / r ** p, 5);
      const f1 = sigRound(fstar + C / r ** (2 * p), 5);
      const po = Math.log(Math.abs((f3 - f2) / (f2 - f1))) / Math.log(r);
      const rp = r ** po;
      const ea = Math.abs((f1 - f2) / f1);
      const gci = (100 * 1.25 * ea) / (rp - 1);
      const ext = f1 + (f1 - f2) / (rp - 1);
      const formalGci = (100 * 1.25 * ea) / (r ** 2 - 1);
      return {
        prompt: md`A hypothetical mesh study of a car's drag coefficient used three geometrically similar 3-D meshes of ${fmt(N1 / 1e6, 3)}, ${fmt(N1 / 8e6, 3)} and ${fmt(N1 / 64e6, 3)} million cells, with a scheme of formal order 2. The results were $C_D = ${f1}$ (finest), $${f2}$ and $${f3}$ (coarsest). Find the observed order and the fine-grid GCI with $F_s = 1.25$, as a percentage.`,
        answerLabel: "GCI₂₁ (%) =",
        answer: { type: "numeric", value: gci, relTol: 0.02 },
        hints: [
          md`The refinement ratio comes from the cell counts: $r = (N_1/N_2)^{1/3}$ in 3-D.`,
          md`$p = \ln|\varepsilon_{32}/\varepsilon_{21}|/\ln r$, then $\text{GCI}_{21} = 1.25\,|(f_1 - f_2)/f_1|/(r^p - 1)$.`,
        ],
        solution: [
          md`$r = 8^{1/3} = 2$. $\varepsilon_{21} = ${fmt(f2 - f1, 3)}$, $\varepsilon_{32} = ${fmt(f3 - f2, 3)}$, so $p = \ln(${fmt((f3 - f2) / (f2 - f1), 4)})/\ln 2 = ${fmt(po, 3)}$.`,
          md`$e_a = ${fmt(ea, 3)}$, $r^p - 1 = ${fmt(rp - 1, 3)}$, so $\text{GCI}_{21} = ${fmt(gci, 3)}\,\%$: $C_D = ${f1} \pm ${fmt((gci / 100) * f1, 2)}$, with Richardson estimate $${fmt(ext, 5)}$.`,
          md`That band is the *numerical* uncertainty. Validation then compares $C_D$ with a wind-tunnel value: only a difference larger than the combined numerical and experimental uncertainties says something about the turbulence model or the geometry.`,
        ],
        misconceptions: keepDistinct(
          [
            { value: formalGci, errorType: "assumption", message: "Use the observed order from the three grids, not the formal order 2: the grids may not show second-order behaviour." },
            { value: (100 * 1.25 * ea) / (8 ** po - 1), errorType: "conceptual", message: "The refinement ratio is the ratio of cell sizes, (N₁/N₂)^(1/3) = 2 in 3-D, not the ratio of cell counts." },
            { value: gci / 1.25, errorType: "conceptual", message: "Include the safety factor F_s = 1.25." },
          ],
          gci,
        ),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "verification-grid-convergence",
  minutes: 50,
  objective: "Measure the order of accuracy of a computation, estimate its discretisation error by Richardson extrapolation and the grid convergence index, and distinguish verification from validation.",
  stages: [
    {
      kind: "motivation",
      title: "How wrong is this number?",
      body: md`A simulation produces a drag coefficient of 0.312. Is that good to three figures, or to one? Without an answer the number is not engineering. Every computed result carries discretisation error from the finite mesh and time step, plus iterative and round-off errors, before anyone asks whether the equations themselves describe reality. Journals and design standards (the ASME V&V 20 standard, the AIAA guide, the editorial policy of the *Journal of Fluids Engineering*) require evidence of grid convergence for this reason. The tools are simple: compute on several grids, check that the answer changes the way theory says it should, and turn the changes into an error band.`,
    },
    {
      kind: "intuition",
      title: "Errors that shrink on schedule",
      body: md`A second-order scheme has error roughly $Ch^2$. Halve the grid spacing and the error should fall by 4; halve it again and by another 4. If you see that pattern, you are in the *asymptotic range*, where the error model holds. Then two things follow. The pattern itself verifies that the scheme behaves as designed (an unexpected order usually means a bug or a non-smooth solution). And because you know how the error shrinks, you can extrapolate to $h = 0$: the differences between grids tell you how far the finest grid still is from the limit.

Refining is expensive: in 3-D, halving $h$ means 8 times the cells, and 16 times the work if the time step halves too. So the question is never "is the mesh fine enough?" in the abstract, but "what is the error on the mesh I can afford, and is it small enough for my purpose?"`,
      question: {
        type: "choice",
        prompt: "A first-order method has error 0.08 with step h. Roughly what error do you expect with step h/4?",
        options: ["0.02", "0.005", "0.04", "0.08"],
        explanation: "Error ∝ h for first order: a quarter of the step gives a quarter of the error. A second-order method would give 0.005.",
      },
    },
    {
      kind: "formal",
      title: "Observed order, Richardson extrapolation and the GCI",
      body: md`**Sources of error.** Modelling error (the equations are an approximation), discretisation error (finite $h$, $\Delta t$), iterative error (unconverged solver), round-off, and mistakes. *Verification* deals with the numerical ones: code verification (is the scheme implemented correctly?) and solution verification (how large is the discretisation error in this result?). *Validation* compares verified results with experiments to assess the modelling error.

**Order of accuracy.** If $f(h) \approx f_{\text{exact}} + Ch^p$, then $\log|f - f_{\text{exact}}|$ against $\log h$ is a line of slope $p$ ([[finite-differences]] and [[numerical-odes]] give each scheme's formal $p$). With an exact solution (or a manufactured one), measure $p$ directly; the *method of manufactured solutions* picks an exact solution, adds the source terms needed to make it satisfy the equations, and checks that the observed order matches the formal order.

**Three grids.** With spacings $h_1 < h_2 < h_3$ and constant ratio $r = h_2/h_1 = h_3/h_2$, let $\varepsilon_{21} = f_2 - f_1$ and $\varepsilon_{32} = f_3 - f_2$.
$$p = \frac{\ln|\varepsilon_{32}/\varepsilon_{21}|}{\ln r}, \qquad R = \frac{\varepsilon_{21}}{\varepsilon_{32}}.$$
$0 < R < 1$ is monotone convergence; $-1 < R < 0$ is oscillatory; $|R| > 1$ is divergence, and then no estimate is possible.

**Richardson extrapolation.** Eliminating $C$ between two grids,
$$f_{\text{ext}} = f_1 + \frac{f_1 - f_2}{r^p - 1}.$$
Repeated, this is Romberg integration. The estimate is only as good as the assumption that $Ch^p$ dominates the error.

**Grid convergence index** (Roache). With $e_a = |(f_1 - f_2)/f_1|$,
$$\text{GCI}_{21} = \frac{F_s\,e_a}{r^p - 1},$$
with safety factor $F_s = 1.25$ for a three-grid study using the observed $p$, and $F_s = 3$ for two grids with an assumed $p$. It is intended as a band containing the true error with about 95 % confidence. Check the asymptotic range with $\text{GCI}_{32} \approx r^p\,\text{GCI}_{21}$.

**Practicalities.** Refine systematically (same mesh topology, the same $r$ everywhere, $r \gtrsim 1.3$); for unstructured meshes use a representative $h = (V/N)^{1/d}$, so that in 3-D $r = (N_1/N_2)^{1/3}$; converge the iterations far below the grid differences; and expect lower observed orders where the solution is not smooth (shocks, corners, singular gradients). Refining by $r$ multiplies the cell count by $r^d$, and the work by $r^{d+1}$ at fixed CFL number.`,
    },
    {
      kind: "visualize",
      title: "A grid-convergence study on problems with known answers",
      simId: "grid-convergence-richardson",
      params: { pb: 0, N3: 8, r: 2, Fs: 1.25 },
      intro: md`The trapezoid rule for $\int_0^\pi \sin x\,dx = 2$ on 8, 16 and 32 intervals gives 1.974232, 1.993570 and 1.998393. The observed order is 2.004, the Richardson extrapolate 1.999996 (error $4\times10^{-6}$, against $1.6\times10^{-3}$ for the finest grid), and the GCI is 0.10 %, a band that does contain the true error. The plot shows the error for a whole sequence of grids on log–log axes; the three study grids are highlighted.`,
      prediction: {
        type: "choice",
        prompt: "Now the integrand is √x on [0, 1], still with the trapezoid rule, a second-order method. What observed order will the same three grids show?",
        options: ["About 1.5: √x has an infinite slope at 0, which spoils the smoothness the formal order assumes", "2, because the trapezoid rule is second order", "1, because the integrand is not smooth", "The study diverges"],
        explanation: "On 8, 16, 32 intervals p = 1.46, tending to 1.5 on finer grids: the error near x = 0 dominates and scales like h^1.5.",
      },
      explore: md`Pick the √x problem and check that the GCI band still covers the true error once $p$ is the observed one. Try forward Euler: on 8, 16, 32 steps $p = 1.06$; with $N_3 = 2$ the grids are pre-asymptotic ($p = 1.29$, asymptotic check 1.09) and the true error of $f_1$ falls just outside the GCI band. Switch $F_s$ to 3 to see how much more conservative the two-grid factor is. Simpson's rule is fourth order: its errors are so small that on very fine grids round-off flattens the curve, and extrapolation stops helping. Use $r = 3$ and compare.`,
    },
    {
      kind: "worked",
      title: "Worked example: the trapezoid rule on three grids",
      problem: md`The trapezoid rule for $\int_0^\pi \sin x\,dx$ gives $f_3 = 1.974231602$ ($N = 8$), $f_2 = 1.993570344$ ($N = 16$) and $f_1 = 1.998393361$ ($N = 32$). Find the observed order, the extrapolated value and the GCI, and compare with the exact value 2.`,
      steps: [
        { label: "Differences", body: md`$\varepsilon_{32} = 0.019338742$, $\varepsilon_{21} = 0.004823017$; $R = 0.249$, so convergence is monotone.` },
        { label: "Observed order", body: md`$p = \ln(0.019338742/0.004823017)/\ln 2 = \ln(4.0097)/0.6931 = 2.0035$: the formal order 2, confirmed.` },
        { label: "Extrapolate", body: md`$f_{\text{ext}} = 1.998393361 + 0.004823017/(2^{2.0035} - 1) = 1.998393361 + 0.001602503 = 1.999995864$. Its error is $4.1\times10^{-6}$, about 390 times smaller than that of $f_1$ ($1.61\times10^{-3}$).` },
        { label: "GCI", body: md`$e_a = 0.004823017/1.998393361 = 0.0024135$; $\text{GCI}_{21} = 1.25\times0.0024135/3.0097 = 0.00100 = 0.100\,\%$. Band $\pm 0.0020$; the true error $0.0016$ lies inside.` },
        { label: "Asymptotic check", body: md`$\text{GCI}_{32}/(2^p\,\text{GCI}_{21}) = 1.002$: the grids are in the asymptotic range, so the estimate can be trusted.` },
      ],
      takeaway: "Three grids give an order, an extrapolated value and an error band; agreement between the observed and formal orders is what makes the band credible.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "na-gc-order" },
    { kind: "independent", title: "On your own", templateIds: ["na-gc-richardson", "na-gc-gci", "na-gc-cells", "na-gc-ratio", "na-gc-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how to show that a computed result has converged: the error sources, how to measure the order of accuracy, how Richardson extrapolation and the GCI work, and how verification differs from validation.",
      keyIdeas: [
        "Errors: modelling, discretisation, iteration, round-off, mistakes",
        "Verification (equations solved right: code and solution) vs validation (right equations: experiment)",
        "Error ≈ C hᵖ; p from the log–log slope or ln(ε₃₂/ε₂₁)/ln r",
        "R = ε₂₁/ε₃₂: monotone, oscillatory, divergent",
        "f_ext = f₁ + (f₁ − f₂)/(rᵖ − 1)",
        "GCI = F_s e_a/(rᵖ − 1), F_s = 1.25 (three grids) or 3 (two)",
        "Systematic refinement, converged iterations, asymptotic range; cost grows like r^d per refinement",
      ],
      modelAnswer: md`A computed result has modelling, discretisation, iterative and round-off errors, plus possible mistakes. Verification addresses the numerical ones: code verification checks the implementation, for example with manufactured solutions whose error must fall at the formal order, and solution verification estimates the discretisation error of a particular result. Validation then compares verified results with experiments to judge the model itself. If the error behaves like $Ch^p$, three systematically refined grids with ratio $r$ give the observed order $p = \ln|\varepsilon_{32}/\varepsilon_{21}|/\ln r$, and the ratio $R = \varepsilon_{21}/\varepsilon_{32}$ tells whether convergence is monotone, oscillatory or absent. Richardson extrapolation removes the leading error term, $f_{\text{ext}} = f_1 + (f_1 - f_2)/(r^p - 1)$, and the grid convergence index turns that estimate into a band, $\text{GCI} = F_se_a/(r^p - 1)$ with $F_s = 1.25$ for three grids. The procedure assumes systematic refinement, converged iterations and the asymptotic range, which can be checked by comparing $\text{GCI}_{32}$ with $r^p\,\text{GCI}_{21}$. Each refinement multiplies the cost by $r^d$, or $r^{d+1}$ for unsteady runs, so higher-order schemes pay off.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- In the [[cfd-workflow|CFD workflow]], a mesh study with a GCI on every reported quantity (drag, pressure drop, heat flux) is the standard evidence that a result is grid independent.
- Comparing with experiments ([[wind-tunnel-testing]], [[measurement-uncertainty]]) is validation: the comparison only means something if the numerical uncertainty is known and smaller than the experimental one.
- Time-step studies work the same way, with $\Delta t$ for $h$; stability limits such as the [[stability-cfl|CFL condition]] fix how far the coarse end can go.
- Resolution has the same meaning in signal processing: a spectral peak, like a boundary layer, must be resolved by enough samples or cells ([[sampling-aliasing]], [[dft-fft]]) before refinement stops changing it.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["na-gc-order", "na-gc-gci", "na-gc-cells", "na-gc-cfd-study"], count: 3, pass: 2 / 3 },
  ],
};
