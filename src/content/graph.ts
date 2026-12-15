import type { Concept, Course, Subject } from "./types";
import { PROGRAMMING_CONCEPTS, PROGRAMMING_COURSES, PROGRAMMING_SUBJECT } from "./code/graph";

/**
 * The demonstration knowledge graph:
 * "Fluid dynamics from a high-school background to the Navier–Stokes equations and CFD."
 *
 * Edges are hard prerequisites, chosen to reflect what a concept genuinely uses,
 * not the order a textbook happens to present it in. The graph is acyclic
 * (verified in tests). Concepts with an authored lesson are listed in
 * src/content/lessons/index.ts; every other concept is a real node that can be
 * explored, placed, and (with an AI provider) taught on demand.
 */

export const SUBJECTS: Subject[] = [
  {
    id: "mathematics",
    name: "Mathematics",
    description: "The language: functions, calculus, linear algebra and differential equations.",
  },
  {
    id: "physics",
    name: "Physics",
    description: "Mechanics and thermodynamics, the laws every fluid obeys.",
  },
  {
    id: "fluids",
    name: "Fluid Dynamics",
    description: "From pressure and buoyancy to the Navier–Stokes equations and turbulence.",
  },
  {
    id: "computation",
    name: "Computation",
    description: "Numerical methods and computational fluid dynamics.",
  },
  {
    id: "aerospace",
    name: "Aerospace",
    description: "Applying fluid dynamics to wings, aircraft and high-speed flow.",
  },
  PROGRAMMING_SUBJECT,
];

export const COURSES: Course[] = [
  { id: "algebra-trig", subject: "mathematics", order: 1, name: "Algebra & Trigonometry", description: "Manipulating equations, exponents, logarithms and angles." },
  { id: "functions", subject: "mathematics", order: 2, name: "Functions & Graphing", description: "Relationships between quantities and how to picture them." },
  { id: "vectors", subject: "mathematics", order: 3, name: "Vectors", description: "Quantities with direction, and how to combine them." },
  { id: "differential-calculus", subject: "mathematics", order: 4, name: "Differential Calculus", description: "Instantaneous rates of change." },
  { id: "integral-calculus", subject: "mathematics", order: 5, name: "Integral Calculus", description: "Accumulation, area and the fundamental theorem." },
  { id: "multivariable-calculus", subject: "mathematics", order: 6, name: "Multivariable Calculus", description: "Calculus of functions of several variables." },
  { id: "linear-algebra", subject: "mathematics", order: 7, name: "Linear Algebra", description: "Matrices, linear systems and eigenvalues." },
  { id: "probability-statistics", subject: "mathematics", order: 7.5, name: "Probability & Statistics", description: "Chance, distributions, uncertainty and fitting models to data." },
  { id: "odes", subject: "mathematics", order: 8, name: "Ordinary Differential Equations", description: "Equations for how a quantity changes in time." },
  { id: "pdes", subject: "mathematics", order: 9, name: "Partial Differential Equations", description: "Equations for fields changing in space and time." },
  { id: "vector-calculus", subject: "mathematics", order: 10, name: "Vector Calculus", description: "Divergence, curl and the integral theorems." },
  { id: "classical-mechanics", subject: "physics", order: 11, name: "Classical Mechanics", description: "Motion, force, momentum and energy." },
  { id: "thermodynamics", subject: "physics", order: 12, name: "Thermodynamics", description: "Heat, work, temperature and gases." },
  { id: "fluid-properties", subject: "fluids", order: 13, name: "Fluid Properties", description: "What a fluid is, and how we describe one." },
  { id: "fluid-statics", subject: "fluids", order: 14, name: "Fluid Statics", description: "Pressure and forces in fluids at rest." },
  { id: "fluid-kinematics", subject: "fluids", order: 15, name: "Fluid Kinematics", description: "Describing motion: velocity fields and streamlines." },
  { id: "conservation-mass", subject: "fluids", order: 16, name: "Conservation of Mass", description: "What flows in must flow out, or accumulate." },
  { id: "conservation-momentum", subject: "fluids", order: 17, name: "Conservation of Momentum", description: "Newton's second law for a flowing fluid." },
  { id: "conservation-energy", subject: "fluids", order: 18, name: "Conservation of Energy", description: "The first law applied to flows." },
  { id: "bernoulli-course", subject: "fluids", order: 19, name: "Bernoulli's Equation", description: "Pressure, speed and height along a streamline." },
  { id: "viscosity-course", subject: "fluids", order: 20, name: "Viscosity", description: "Internal friction in fluids." },
  { id: "reynolds-course", subject: "fluids", order: 21, name: "Reynolds Number", description: "Inertia versus viscosity, and when flow becomes turbulent." },
  { id: "navier-stokes-course", subject: "fluids", order: 22, name: "Navier–Stokes Equations", description: "The governing equations of viscous flow." },
  { id: "boundary-layers", subject: "fluids", order: 23, name: "Boundary Layer Theory", description: "The thin region near walls where viscosity matters." },
  { id: "turbulence", subject: "fluids", order: 24, name: "Turbulence", description: "Chaotic, multiscale flow and how we model it." },
  { id: "numerical-methods", subject: "computation", order: 25, name: "Numerical Methods", description: "Turning continuous equations into computations." },
  { id: "cfd", subject: "computation", order: 26, name: "Computational Fluid Dynamics", description: "Solving the flow equations on a computer." },
  { id: "applied-aero", subject: "aerospace", order: 27, name: "Applied Aerospace", description: "Lift, drag, compressibility and stability." },
  ...PROGRAMMING_COURSES,
];

export const CONCEPTS: Concept[] = [
  // ── 1. Algebra & trigonometry ────────────────────────────────────────────
  {
    id: "algebraic-manipulation",
    title: "Algebraic Manipulation",
    course: "algebra-trig",
    level: 1,
    summary: "Rearranging equations to isolate an unknown, by doing the same operation to both sides.",
    prereqs: [],
    minutes: 20,
    keywords: ["algebra", "equation", "solve", "rearrange", "isolate"],
    check: {
      type: "choice",
      prompt: "Solve for $v$: $\\;P = \\tfrac{1}{2}\\rho v^2$",
      options: [
        { text: "$v = \\sqrt{2P/\\rho}$", correct: true },
        { text: "$v = \\sqrt{P/(2\\rho)}$", errorType: "algebraic" },
        { text: "$v = 2P/\\rho$", errorType: "algebraic" },
        { text: "$v = \\sqrt{2P\\rho}$", errorType: "algebraic" },
      ],
    },
  },
  {
    id: "exponents-logarithms",
    title: "Exponents & Logarithms",
    course: "algebra-trig",
    level: 1,
    summary: "Powers describe repeated multiplication; logarithms undo them and turn products into sums.",
    prereqs: ["algebraic-manipulation"],
    minutes: 25,
    keywords: ["exponent", "power", "logarithm", "log", "exponential", "scientific notation"],
    check: {
      type: "choice",
      prompt: "What is $\\log_{10}(10^{-3}\\times 10^{5})$?",
      options: [
        { text: "$2$", correct: true },
        { text: "$-15$", errorType: "algebraic" },
        { text: "$8$", errorType: "sign" },
        { text: "$100$", errorType: "conceptual" },
      ],
    },
  },
  {
    id: "trigonometry",
    title: "Trigonometry",
    course: "algebra-trig",
    level: 1,
    summary: "Sine, cosine and tangent relate the angles and side lengths of right triangles, and describe anything periodic.",
    prereqs: ["algebraic-manipulation"],
    minutes: 30,
    keywords: ["sine", "cosine", "tangent", "angle", "triangle", "radian", "trig"],
    check: {
      type: "choice",
      prompt: "A wing is pitched at angle $\\alpha$ to the airflow. Which component of a force $F$ along the flow is perpendicular to the wing chord?",
      options: [
        { text: "$F\\sin\\alpha$", correct: true },
        { text: "$F\\cos\\alpha$", errorType: "conceptual" },
        { text: "$F\\tan\\alpha$", errorType: "conceptual" },
        { text: "$F/\\sin\\alpha$", errorType: "algebraic" },
      ],
    },
  },
  {
    id: "units-dimensions",
    title: "Units & Dimensional Analysis",
    course: "algebra-trig",
    level: 1,
    summary: "Every physical quantity has dimensions; equations must balance them, which catches errors and even predicts formulas.",
    prereqs: ["algebraic-manipulation", "exponents-logarithms"],
    minutes: 20,
    keywords: ["units", "dimensions", "SI", "conversion", "dimensional analysis"],
    check: {
      type: "choice",
      prompt: "Pressure has SI unit pascal (Pa). In base units, 1 Pa equals:",
      options: [
        { text: "$\\mathrm{kg\\,m^{-1}\\,s^{-2}}$", correct: true },
        { text: "$\\mathrm{kg\\,m\\,s^{-2}}$", errorType: "unit" },
        { text: "$\\mathrm{kg\\,m^{-2}}$", errorType: "unit" },
        { text: "$\\mathrm{N\\,m}$", errorType: "unit" },
      ],
    },
  },

  // ── 2. Functions & graphing ──────────────────────────────────────────────
  {
    id: "functions-graphs",
    title: "Functions & Graphs",
    course: "functions",
    level: 1,
    summary: "A function assigns one output to each input; its graph lets you see the whole relationship at once.",
    prereqs: ["algebraic-manipulation"],
    minutes: 25,
    keywords: ["function", "graph", "plot", "domain", "range", "linear", "quadratic"],
    check: {
      type: "choice",
      prompt: "For $f(x) = 3x^2 - 2$, what is $f(-2)$?",
      options: [
        { text: "$10$", correct: true },
        { text: "$-14$", errorType: "sign" },
        { text: "$34$", errorType: "arithmetic" },
        { text: "$-8$", errorType: "algebraic" },
      ],
    },
  },
  {
    id: "rate-of-change",
    title: "Average Rate of Change",
    course: "functions",
    level: 1,
    summary: "The slope of a secant line: how much the output changes per unit change of input, over an interval.",
    prereqs: ["functions-graphs"],
    minutes: 15,
    keywords: ["slope", "rate", "secant", "gradient", "rise over run"],
    check: {
      type: "choice",
      prompt: "A tank's depth goes from 1.2 m at $t = 10$ s to 0.4 m at $t = 50$ s. Average rate of change of depth?",
      options: [
        { text: "$-0.02$ m/s", correct: true },
        { text: "$0.02$ m/s", errorType: "sign" },
        { text: "$-0.016$ m/s", errorType: "arithmetic" },
        { text: "$-0.8$ m/s", errorType: "conceptual" },
      ],
    },
  },

  // ── 3. Vectors ───────────────────────────────────────────────────────────
  {
    id: "vectors-basics",
    title: "Vectors",
    course: "vectors",
    level: 1,
    summary: "Quantities with magnitude and direction, written as components and added tip-to-tail.",
    prereqs: ["trigonometry"],
    minutes: 25,
    keywords: ["vector", "component", "magnitude", "direction", "velocity vector"],
    check: {
      type: "choice",
      prompt: "The velocity $\\mathbf{u} = (3, 4)$ m/s. Its speed is:",
      options: [
        { text: "$5$ m/s", correct: true },
        { text: "$7$ m/s", errorType: "conceptual" },
        { text: "$25$ m/s", errorType: "arithmetic" },
        { text: "$1$ m/s", errorType: "conceptual" },
      ],
    },
  },
  {
    id: "dot-product",
    title: "Dot Product",
    course: "vectors",
    level: 2,
    summary: "Multiplies two vectors into a scalar measuring how much they point the same way; it gives projections and work.",
    prereqs: ["vectors-basics"],
    minutes: 20,
    keywords: ["dot product", "scalar product", "projection", "angle between"],
  },
  {
    id: "cross-product",
    title: "Cross Product",
    course: "vectors",
    level: 2,
    summary: "Produces a vector perpendicular to two others, with magnitude equal to the area they span; used for torque and rotation.",
    prereqs: ["vectors-basics"],
    minutes: 20,
    keywords: ["cross product", "vector product", "torque", "right-hand rule"],
  },

  // ── 4. Differential calculus ─────────────────────────────────────────────
  {
    id: "limits",
    title: "Limits",
    course: "differential-calculus",
    level: 2,
    summary: "The value a function approaches as its input approaches a point: the precise idea underneath 'infinitely close'.",
    prereqs: ["functions-graphs"],
    minutes: 25,
    keywords: ["limit", "approach", "continuity", "infinitesimal"],
    check: {
      type: "choice",
      prompt: "$\\displaystyle\\lim_{h\\to 0}\\frac{(2+h)^2 - 4}{h} = \\;?$",
      options: [
        { text: "$4$", correct: true },
        { text: "$0$", errorType: "conceptual" },
        { text: "undefined", errorType: "conceptual" },
        { text: "$2$", errorType: "algebraic" },
      ],
    },
  },
  {
    id: "derivative",
    title: "The Derivative",
    course: "differential-calculus",
    level: 2,
    summary: "The instantaneous rate of change: the slope of the tangent line, defined as the limit of secant slopes.",
    prereqs: ["rate-of-change", "limits"],
    minutes: 30,
    keywords: ["derivative", "differentiate", "tangent", "instantaneous rate", "dy/dx", "slope", "calculus"],
  },
  {
    id: "differentiation-rules",
    title: "Differentiation Rules",
    course: "differential-calculus",
    level: 2,
    summary: "Power, product, quotient and chain rules let you differentiate almost any formula without limits.",
    prereqs: ["derivative", "exponents-logarithms", "trigonometry"],
    minutes: 40,
    keywords: ["power rule", "product rule", "chain rule", "quotient rule", "differentiation"],
    check: {
      type: "choice",
      prompt: "$\\dfrac{d}{dx}\\,\\sin(x^2) = \\;?$",
      options: [
        { text: "$2x\\cos(x^2)$", correct: true },
        { text: "$\\cos(x^2)$", errorType: "prerequisite" },
        { text: "$\\cos(2x)$", errorType: "conceptual" },
        { text: "$-2x\\cos(x^2)$", errorType: "sign" },
      ],
    },
  },
  {
    id: "linear-approximation",
    title: "Linear Approximation & Taylor Series",
    course: "differential-calculus",
    level: 2,
    summary: "Near a point, a smooth function looks like its tangent line; adding higher derivatives gives the Taylor series.",
    prereqs: ["differentiation-rules"],
    minutes: 35,
    keywords: ["taylor series", "linearization", "approximation", "expansion", "maclaurin"],
  },

  // ── 5. Integral calculus ─────────────────────────────────────────────────
  {
    id: "definite-integral",
    title: "The Definite Integral",
    course: "integral-calculus",
    level: 2,
    summary: "Accumulated quantity over an interval: the limit of Riemann sums, interpreted as signed area.",
    prereqs: ["limits", "functions-graphs"],
    minutes: 30,
    keywords: ["integral", "riemann sum", "area under curve", "accumulation", "integration"],
  },
  {
    id: "fundamental-theorem",
    title: "Fundamental Theorem of Calculus",
    course: "integral-calculus",
    level: 2,
    summary: "Differentiation and integration are inverse operations, so integrals can be evaluated with antiderivatives.",
    prereqs: ["definite-integral", "derivative"],
    minutes: 30,
    keywords: ["fundamental theorem", "antiderivative", "FTC"],
    check: {
      type: "choice",
      prompt: "$\\displaystyle\\int_0^2 3x^2\\,dx = \\;?$",
      options: [
        { text: "$8$", correct: true },
        { text: "$12$", errorType: "conceptual" },
        { text: "$6$", errorType: "arithmetic" },
        { text: "$24$", errorType: "algebraic" },
      ],
    },
  },
  {
    id: "integration-techniques",
    title: "Integration Techniques",
    course: "integral-calculus",
    level: 2,
    summary: "Substitution and integration by parts reverse the chain and product rules.",
    prereqs: ["fundamental-theorem", "differentiation-rules"],
    minutes: 45,
    keywords: ["substitution", "integration by parts", "u-substitution"],
  },

  // ── 6. Multivariable calculus ────────────────────────────────────────────
  {
    id: "multivariable-functions",
    title: "Functions of Several Variables",
    course: "multivariable-calculus",
    level: 3,
    summary: "Quantities that depend on position and time, like pressure p(x, y, z, t), visualized as surfaces and contour maps.",
    prereqs: ["functions-graphs", "vectors-basics"],
    minutes: 20,
    keywords: ["multivariable", "field", "contour", "surface", "scalar field"],
  },
  {
    id: "partial-derivative",
    title: "Partial Derivatives",
    course: "multivariable-calculus",
    level: 3,
    summary: "The rate of change with respect to one variable while holding all others fixed: a derivative along one slice.",
    prereqs: ["derivative", "multivariable-functions"],
    minutes: 30,
    keywords: ["partial derivative", "∂", "partial", "holding constant", "multivariable derivative"],
  },
  {
    id: "gradient",
    title: "The Gradient",
    course: "multivariable-calculus",
    level: 3,
    summary: "A vector of partial derivatives pointing in the direction of steepest increase; pressure gradients push fluids.",
    prereqs: ["partial-derivative", "dot-product"],
    minutes: 30,
    keywords: ["gradient", "nabla", "∇", "steepest ascent", "directional derivative", "pressure gradient"],
  },
  {
    id: "multiple-integrals",
    title: "Multiple Integrals",
    course: "multivariable-calculus",
    level: 3,
    summary: "Integrating over areas and volumes, used to total mass, force and flow over regions.",
    prereqs: ["integration-techniques", "multivariable-functions"],
    minutes: 40,
    keywords: ["double integral", "triple integral", "volume integral", "surface integral"],
  },

  // ── 7. Linear algebra ────────────────────────────────────────────────────
  {
    id: "matrices",
    title: "Matrices & Linear Maps",
    course: "linear-algebra",
    level: 2,
    summary: "A matrix encodes a linear transformation; multiplying matrices composes transformations.",
    prereqs: ["vectors-basics"],
    minutes: 35,
    keywords: ["matrix", "linear transformation", "matrix multiplication"],
  },
  {
    id: "linear-systems",
    title: "Linear Systems",
    course: "linear-algebra",
    level: 2,
    summary: "Solving many simultaneous linear equations, Ax = b, by elimination: the core operation inside every CFD solver.",
    prereqs: ["matrices"],
    minutes: 40,
    keywords: ["linear system", "gaussian elimination", "Ax=b", "solve matrix"],
  },
  {
    id: "eigenvalues",
    title: "Eigenvalues & Eigenvectors",
    course: "linear-algebra",
    level: 3,
    summary: "Directions a transformation only stretches; they govern stability, vibration modes and convergence.",
    prereqs: ["linear-systems"],
    minutes: 40,
    keywords: ["eigenvalue", "eigenvector", "diagonalization", "stability"],
  },

  // ── 7½. Probability & statistics ────────────────────────────────────────
  {
    id: "probability-basics",
    title: "Probability",
    course: "probability-statistics",
    level: 2,
    summary: "Events, the addition and multiplication rules, conditional probability and Bayes' theorem.",
    prereqs: ["algebraic-manipulation"],
    minutes: 40,
    keywords: ["probability", "chance", "conditional probability", "bayes", "bayes theorem", "independent events", "odds", "false positive"],
  },
  {
    id: "random-variables",
    title: "Random Variables & Expectation",
    course: "probability-statistics",
    level: 2,
    summary: "Numbers that come out of chance: distributions, expected value, variance and the binomial distribution.",
    prereqs: ["probability-basics", "functions-graphs"],
    minutes: 40,
    keywords: ["random variable", "expected value", "expectation", "variance", "standard deviation", "binomial", "distribution", "mean"],
  },
  {
    id: "normal-distribution",
    title: "The Normal Distribution & Central Limit Theorem",
    course: "probability-statistics",
    level: 3,
    summary: "Why averages are bell-shaped, z-scores, and how uncertainty in a mean shrinks like 1/√n.",
    prereqs: ["random-variables", "definite-integral", "exponents-logarithms"],
    minutes: 45,
    keywords: ["normal distribution", "gaussian", "bell curve", "central limit theorem", "z score", "confidence interval", "standard error", "statistics", "sampling"],
  },
  {
    id: "measurement-uncertainty",
    title: "Measurement Uncertainty & Error Propagation",
    course: "probability-statistics",
    level: 3,
    summary: "Stating a result with its uncertainty, and carrying uncertainties through a calculation with partial derivatives.",
    prereqs: ["normal-distribution", "partial-derivative", "units-dimensions"],
    minutes: 45,
    keywords: ["uncertainty", "error propagation", "error bars", "measurement error", "experimental error", "uncertainty analysis", "precision", "accuracy", "experiment", "lab report"],
  },
  {
    id: "least-squares",
    title: "Least-Squares Fitting",
    course: "probability-statistics",
    level: 3,
    summary: "Fitting a model to data by minimising squared residuals: lines, power laws, R² and the uncertainty of fitted parameters.",
    prereqs: ["measurement-uncertainty", "linear-systems"],
    minutes: 45,
    keywords: ["least squares", "regression", "linear regression", "curve fitting", "line of best fit", "data fitting", "residual", "r squared", "power law", "data analysis"],
  },

  // ── 8. ODEs ──────────────────────────────────────────────────────────────
  {
    id: "first-order-odes",
    title: "First-Order ODEs",
    course: "odes",
    level: 2,
    summary: "Equations relating a quantity to its rate of change, such as exponential decay, solved by separation of variables.",
    prereqs: ["differentiation-rules", "fundamental-theorem"],
    minutes: 40,
    keywords: ["differential equation", "ODE", "separable", "exponential decay", "growth"],
  },
  {
    id: "second-order-odes",
    title: "Second-Order Linear ODEs",
    course: "odes",
    level: 3,
    summary: "Oscillators and damping: solutions built from exponentials, sines and cosines.",
    prereqs: ["first-order-odes", "trigonometry"],
    minutes: 45,
    keywords: ["oscillation", "damping", "harmonic", "spring", "second order"],
  },

  // ── 9. PDEs ──────────────────────────────────────────────────────────────
  {
    id: "pde-intro",
    title: "Introduction to PDEs",
    course: "pdes",
    level: 3,
    summary: "Equations for fields that vary in space and time, classified as elliptic, parabolic or hyperbolic.",
    prereqs: ["partial-derivative", "first-order-odes"],
    minutes: 35,
    keywords: ["partial differential equation", "PDE", "boundary condition", "initial condition"],
  },
  {
    id: "diffusion-equation",
    title: "The Diffusion Equation",
    course: "pdes",
    level: 3,
    summary: "∂u/∂t = D∇²u: how heat, concentration, and momentum (via viscosity) spread out.",
    prereqs: ["pde-intro"],
    minutes: 40,
    keywords: ["heat equation", "diffusion", "laplacian", "parabolic"],
  },
  {
    id: "advection-equation",
    title: "The Advection Equation",
    course: "pdes",
    level: 3,
    summary: "∂u/∂t + c ∂u/∂x = 0: a quantity carried along by a flow without changing shape.",
    prereqs: ["pde-intro"],
    minutes: 30,
    keywords: ["advection", "transport", "convection", "hyperbolic", "wave"],
  },

  // ── 10. Vector calculus ──────────────────────────────────────────────────
  {
    id: "divergence",
    title: "Divergence",
    course: "vector-calculus",
    level: 3,
    summary: "∇·u measures how much a vector field spreads out from a point: net outflow per unit volume.",
    prereqs: ["gradient"],
    minutes: 30,
    keywords: ["divergence", "div", "source", "sink", "∇·"],
  },
  {
    id: "curl",
    title: "Curl",
    course: "vector-calculus",
    level: 3,
    summary: "∇×u measures local rotation of a vector field; in fluids it is the vorticity.",
    prereqs: ["gradient", "cross-product"],
    minutes: 30,
    keywords: ["curl", "rotation", "vorticity", "∇×"],
  },
  {
    id: "laplacian",
    title: "The Laplacian",
    course: "vector-calculus",
    level: 3,
    summary: "∇² = ∇·∇: compares a value with the average of its neighbours; it appears wherever things diffuse.",
    prereqs: ["divergence"],
    minutes: 25,
    keywords: ["laplacian", "∇²", "laplace equation"],
  },
  {
    id: "divergence-theorem",
    title: "The Divergence Theorem",
    course: "vector-calculus",
    level: 4,
    summary: "Total outflow through a closed surface equals the integral of divergence inside: the bridge between control volumes and differential equations.",
    prereqs: ["divergence", "multiple-integrals"],
    minutes: 40,
    keywords: ["gauss theorem", "divergence theorem", "flux", "control volume"],
  },

  // ── 11. Classical mechanics ──────────────────────────────────────────────
  {
    id: "kinematics",
    title: "Kinematics",
    course: "classical-mechanics",
    level: 1,
    summary: "Describing motion with position, velocity and acceleration, including projectiles.",
    prereqs: ["vectors-basics", "rate-of-change"],
    minutes: 30,
    keywords: ["kinematics", "velocity", "acceleration", "projectile", "motion"],
  },
  {
    id: "newtons-laws",
    title: "Newton's Laws",
    course: "classical-mechanics",
    level: 1,
    summary: "Force equals rate of change of momentum; forces come in action–reaction pairs.",
    prereqs: ["kinematics"],
    minutes: 30,
    keywords: ["newton", "force", "F=ma", "inertia", "free body diagram"],
    check: {
      type: "choice",
      prompt: "A 1200 kg car accelerates from rest to 20 m/s in 8 s. Net force (assume constant)?",
      options: [
        { text: "$3000$ N", correct: true },
        { text: "$1920$ N", errorType: "conceptual" },
        { text: "$150$ N", errorType: "conceptual" },
        { text: "$24\\,000$ N", errorType: "arithmetic" },
      ],
    },
  },
  {
    id: "momentum",
    title: "Momentum & Impulse",
    course: "classical-mechanics",
    level: 1,
    summary: "Momentum p = mv is conserved in isolated systems; a force changes it at the rate F = dp/dt.",
    prereqs: ["newtons-laws"],
    minutes: 25,
    keywords: ["momentum", "impulse", "collision", "conservation of momentum"],
  },
  {
    id: "work-energy",
    title: "Work & Energy",
    course: "classical-mechanics",
    level: 1,
    summary: "Work transfers energy; kinetic plus potential energy is conserved when only conservative forces act.",
    prereqs: ["newtons-laws", "dot-product"],
    minutes: 30,
    keywords: ["energy", "work", "kinetic energy", "potential energy", "conservation of energy"],
    check: {
      type: "choice",
      prompt: "A ball is dropped from 5 m. Ignoring air resistance ($g = 9.81$ m/s²), its speed just before impact is closest to:",
      options: [
        { text: "$9.9$ m/s", correct: true },
        { text: "$49$ m/s", errorType: "algebraic" },
        { text: "$98$ m/s", errorType: "algebraic" },
        { text: "$7.0$ m/s", errorType: "algebraic" },
      ],
    },
  },
  {
    id: "orbital-mechanics",
    title: "Orbital Mechanics",
    course: "classical-mechanics",
    level: 2,
    summary: "Gravity as a central force: circular and elliptical orbits, orbital speed and escape velocity.",
    prereqs: ["work-energy", "momentum"],
    minutes: 40,
    keywords: ["orbit", "gravity", "kepler", "satellite", "escape velocity"],
  },

  // ── 12. Thermodynamics ───────────────────────────────────────────────────
  {
    id: "temperature-heat",
    title: "Temperature & Heat",
    course: "thermodynamics",
    level: 1,
    summary: "Temperature measures average molecular kinetic energy; heat is energy transferred because of a temperature difference.",
    prereqs: ["work-energy"],
    minutes: 20,
    keywords: ["temperature", "heat", "kelvin", "specific heat"],
  },
  {
    id: "ideal-gas",
    title: "The Ideal Gas Law",
    course: "thermodynamics",
    level: 1,
    summary: "p = ρRT links pressure, density and temperature for gases such as air.",
    prereqs: ["temperature-heat", "units-dimensions"],
    minutes: 25,
    keywords: ["ideal gas", "pV=nRT", "gas constant", "air density"],
  },
  {
    id: "first-law-thermo",
    title: "The First Law of Thermodynamics",
    course: "thermodynamics",
    level: 2,
    summary: "Energy is conserved: change in internal energy equals heat added minus work done.",
    prereqs: ["ideal-gas"],
    minutes: 35,
    keywords: ["first law", "internal energy", "enthalpy", "adiabatic"],
  },

  // ── 13. Fluid properties ─────────────────────────────────────────────────
  {
    id: "fluid-density-pressure",
    title: "Density & Pressure",
    course: "fluid-properties",
    level: 1,
    summary: "A fluid as a continuum: density is mass per volume, pressure is force per area acting equally in all directions.",
    prereqs: ["units-dimensions", "newtons-laws"],
    minutes: 20,
    keywords: ["density", "pressure", "continuum", "fluid", "pascal", "force per area"],
  },

  // ── 14. Fluid statics ────────────────────────────────────────────────────
  {
    id: "hydrostatic-pressure",
    title: "Hydrostatic Pressure",
    course: "fluid-statics",
    level: 1,
    summary: "In a fluid at rest, pressure increases linearly with depth: p = p₀ + ρgh.",
    prereqs: ["fluid-density-pressure"],
    minutes: 20,
    keywords: ["hydrostatic", "depth", "pressure with depth", "rho g h", "manometer"],
  },
  {
    id: "buoyancy",
    title: "Buoyancy",
    course: "fluid-statics",
    level: 1,
    summary: "Archimedes' principle: the upward force on a submerged body equals the weight of fluid it displaces.",
    prereqs: ["hydrostatic-pressure"],
    minutes: 20,
    keywords: ["buoyancy", "archimedes", "float", "displaced"],
  },

  // ── 15. Fluid kinematics ─────────────────────────────────────────────────
  {
    id: "velocity-field",
    title: "Velocity Fields & Streamlines",
    course: "fluid-kinematics",
    level: 2,
    summary: "Describing a flow by the velocity at every point (Eulerian view); streamlines are curves everywhere tangent to it.",
    prereqs: ["vectors-basics", "multivariable-functions", "fluid-density-pressure"],
    minutes: 25,
    keywords: ["velocity field", "streamline", "pathline", "eulerian", "lagrangian", "flow visualization"],
  },
  {
    id: "material-derivative",
    title: "The Material Derivative",
    course: "fluid-kinematics",
    level: 3,
    summary: "Rate of change following a fluid particle: Dq/Dt = ∂q/∂t + (u·∇)q, the local change plus what is carried along.",
    prereqs: ["velocity-field", "partial-derivative", "gradient"],
    minutes: 35,
    keywords: ["material derivative", "substantial derivative", "convective derivative", "D/Dt", "advection"],
  },

  // ── 16. Conservation of mass ─────────────────────────────────────────────
  {
    id: "continuity-equation",
    title: "The Continuity Equation",
    course: "conservation-mass",
    level: 1,
    summary: "For steady incompressible flow in a pipe, volume flow rate is constant: A₁v₁ = A₂v₂.",
    prereqs: ["fluid-density-pressure", "algebraic-manipulation"],
    minutes: 20,
    keywords: ["continuity", "conservation of mass", "flow rate", "A1v1=A2v2", "mass flow", "incompressible"],
  },
  {
    id: "continuity-differential",
    title: "Continuity in Differential Form",
    course: "conservation-mass",
    level: 3,
    summary: "∂ρ/∂t + ∇·(ρu) = 0, which for incompressible flow reduces to ∇·u = 0.",
    prereqs: ["continuity-equation", "divergence", "divergence-theorem"],
    minutes: 30,
    keywords: ["continuity equation differential", "div u = 0", "incompressibility constraint"],
  },

  // ── 17. Conservation of momentum ─────────────────────────────────────────
  {
    id: "momentum-control-volume",
    title: "Momentum in a Control Volume",
    course: "conservation-momentum",
    level: 2,
    summary: "The net force on a fluid region equals the rate momentum flows out minus in: the basis of thrust and jet-force calculations.",
    prereqs: ["momentum", "continuity-equation"],
    minutes: 35,
    keywords: ["control volume", "momentum flux", "jet force", "thrust", "reynolds transport"],
  },
  {
    id: "euler-equations",
    title: "The Euler Equations",
    course: "conservation-momentum",
    level: 3,
    summary: "Newton's second law for an inviscid fluid particle: ρ Du/Dt = −∇p + ρg.",
    prereqs: ["material-derivative", "momentum-control-volume", "continuity-differential"],
    minutes: 40,
    keywords: ["euler equations", "inviscid", "momentum equation"],
  },

  // ── 18. Conservation of energy ───────────────────────────────────────────
  {
    id: "energy-equation",
    title: "The Energy Equation for Flows",
    course: "conservation-energy",
    level: 3,
    summary: "The first law for a control volume: enthalpy, kinetic and potential energy flux, heat and shaft work.",
    prereqs: ["first-law-thermo", "momentum-control-volume"],
    minutes: 40,
    keywords: ["energy equation", "steady flow energy", "enthalpy", "head loss", "pump", "turbine"],
  },

  // ── 19. Bernoulli ────────────────────────────────────────────────────────
  {
    id: "bernoulli",
    title: "Bernoulli's Equation",
    course: "bernoulli-course",
    level: 2,
    summary: "Along a streamline in steady, inviscid, incompressible flow: p + ½ρv² + ρgz is constant.",
    prereqs: ["continuity-equation", "hydrostatic-pressure", "work-energy"],
    minutes: 30,
    keywords: ["bernoulli", "venturi", "pitot", "dynamic pressure", "stagnation pressure", "lift"],
  },

  // ── 20. Viscosity ────────────────────────────────────────────────────────
  {
    id: "viscosity",
    title: "Viscosity",
    course: "viscosity-course",
    level: 2,
    summary: "A fluid's resistance to shearing: in a Newtonian fluid, shear stress τ = μ du/dy.",
    prereqs: ["fluid-density-pressure", "derivative"],
    minutes: 25,
    keywords: ["viscosity", "shear stress", "newtonian fluid", "no-slip", "dynamic viscosity", "kinematic viscosity"],
  },

  // ── 21. Reynolds number ──────────────────────────────────────────────────
  {
    id: "reynolds-number",
    title: "The Reynolds Number",
    course: "reynolds-course",
    level: 2,
    summary: "Re = ρVL/μ compares inertial to viscous effects and predicts whether flow is laminar or turbulent.",
    prereqs: ["viscosity", "units-dimensions"],
    minutes: 25,
    keywords: ["reynolds number", "laminar", "turbulent", "transition", "similarity", "dimensionless"],
  },

  // ── 22. Navier–Stokes ────────────────────────────────────────────────────
  {
    id: "navier-stokes",
    title: "The Navier–Stokes Equations",
    course: "navier-stokes-course",
    level: 4,
    summary: "ρ Du/Dt = −∇p + μ∇²u + ρg with ∇·u = 0: Newton's second law for a viscous fluid.",
    prereqs: ["euler-equations", "viscosity", "laplacian", "diffusion-equation"],
    minutes: 60,
    keywords: ["navier-stokes", "navier stokes", "governing equations", "viscous flow", "momentum equation"],
  },
  {
    id: "poiseuille-flow",
    title: "Poiseuille Flow",
    course: "navier-stokes-course",
    level: 4,
    summary: "An exact Navier–Stokes solution: laminar pipe flow with a parabolic velocity profile.",
    prereqs: ["navier-stokes", "reynolds-number"],
    minutes: 40,
    keywords: ["poiseuille", "pipe flow", "parabolic profile", "hagen-poiseuille", "exact solution"],
  },
  {
    id: "vorticity",
    title: "Vorticity Dynamics",
    course: "navier-stokes-course",
    level: 4,
    summary: "The curl of velocity, ω = ∇×u: how rotation is created, stretched and diffused in a flow.",
    prereqs: ["curl", "navier-stokes"],
    minutes: 40,
    keywords: ["vorticity", "vortex", "circulation", "rotation", "kelvin theorem"],
  },

  // ── 23. Boundary layers ──────────────────────────────────────────────────
  {
    id: "boundary-layer",
    title: "Boundary Layers",
    course: "boundary-layers",
    level: 4,
    summary: "At high Re, viscosity matters only in a thin layer near the wall, which grows as δ ~ x/√Re_x.",
    prereqs: ["navier-stokes", "reynolds-number"],
    minutes: 45,
    keywords: ["boundary layer", "prandtl", "blasius", "skin friction", "displacement thickness"],
  },
  {
    id: "flow-separation",
    title: "Flow Separation & Drag",
    course: "boundary-layers",
    level: 4,
    summary: "An adverse pressure gradient can stop the boundary layer and detach it, creating wakes, pressure drag and stall.",
    prereqs: ["boundary-layer", "bernoulli"],
    minutes: 35,
    keywords: ["separation", "drag", "wake", "pressure drag", "stall", "adverse pressure gradient"],
  },

  // ── 24. Turbulence ───────────────────────────────────────────────────────
  {
    id: "turbulence-intro",
    title: "Turbulence",
    course: "turbulence",
    level: 4,
    summary: "Chaotic, rotational, multiscale flow; energy cascades from large eddies down to the viscous Kolmogorov scale.",
    prereqs: ["reynolds-number", "vorticity"],
    minutes: 45,
    keywords: ["turbulence", "eddies", "energy cascade", "kolmogorov", "chaos"],
  },
  {
    id: "rans-modeling",
    title: "RANS Turbulence Modeling",
    course: "turbulence",
    level: 5,
    summary: "Averaging Navier–Stokes leaves unknown Reynolds stresses, closed by models such as k–ε and k–ω SST.",
    prereqs: ["turbulence-intro", "navier-stokes"],
    minutes: 60,
    keywords: ["RANS", "reynolds stress", "k-epsilon", "k-omega", "turbulence model", "closure"],
  },

  // ── 25. Numerical methods ────────────────────────────────────────────────
  {
    id: "python-numerics",
    title: "Python for Numerical Work",
    course: "numerical-methods",
    level: 1,
    summary: "NumPy arrays and vectorised arithmetic on top of core Python: enough to implement numerical methods.",
    prereqs: ["algebraic-manipulation", "py-functions", "py-lists"],
    minutes: 60,
    keywords: ["python", "numpy", "programming", "code", "arrays", "matplotlib"],
  },
  {
    id: "finite-differences",
    title: "Finite Differences",
    course: "numerical-methods",
    level: 3,
    summary: "Approximating derivatives with differences between grid values; truncation error from Taylor series.",
    prereqs: ["linear-approximation", "partial-derivative", "python-numerics"],
    minutes: 40,
    keywords: ["finite difference", "discretization", "grid", "truncation error", "central difference"],
  },
  {
    id: "numerical-odes",
    title: "Numerical Integration of ODEs",
    course: "numerical-methods",
    level: 3,
    summary: "Euler and Runge–Kutta methods march a solution forward in time step by step.",
    prereqs: ["first-order-odes", "finite-differences"],
    minutes: 40,
    keywords: ["euler method", "runge-kutta", "RK4", "time stepping", "numerical integration"],
  },
  {
    id: "stability-cfl",
    title: "Numerical Stability & the CFL Condition",
    course: "numerical-methods",
    level: 4,
    summary: "Why explicit schemes blow up when the time step is too large, and the Courant number limit cΔt/Δx ≤ 1.",
    prereqs: ["numerical-odes", "advection-equation", "eigenvalues"],
    minutes: 40,
    keywords: ["stability", "CFL", "courant number", "von neumann", "time step"],
  },

  // ── 26. CFD ──────────────────────────────────────────────────────────────
  {
    id: "finite-volume",
    title: "The Finite Volume Method",
    course: "cfd",
    level: 4,
    summary: "Integrate conservation laws over small cells and balance fluxes across faces, guaranteeing conservation.",
    prereqs: ["divergence-theorem", "finite-differences", "continuity-differential"],
    minutes: 50,
    keywords: ["finite volume", "FVM", "flux", "cell", "conservative scheme"],
  },
  {
    id: "pressure-velocity-coupling",
    title: "Pressure–Velocity Coupling",
    course: "cfd",
    level: 5,
    summary: "In incompressible flow, pressure enforces ∇·u = 0; projection and SIMPLE methods solve for it.",
    prereqs: ["finite-volume", "navier-stokes", "linear-systems", "stability-cfl"],
    minutes: 60,
    keywords: ["projection method", "SIMPLE", "pressure poisson", "chorin", "incompressible solver"],
  },
  {
    id: "cfd-workflow",
    title: "The CFD Workflow",
    course: "cfd",
    level: 5,
    summary: "Geometry, meshing, boundary conditions, solving, convergence and validation, plus how to tell when results are wrong.",
    prereqs: ["pressure-velocity-coupling", "rans-modeling", "boundary-layer"],
    minutes: 60,
    keywords: ["CFD", "mesh", "boundary conditions", "validation", "verification", "openfoam", "simulation"],
  },

  // ── 27. Applied aerospace ────────────────────────────────────────────────
  {
    id: "airfoil-lift",
    title: "How Wings Generate Lift",
    course: "applied-aero",
    level: 2,
    summary: "A wing turns the flow downward; the resulting pressure difference, lower above and higher below, is lift: L = ½ρV²SC_L.",
    prereqs: ["bernoulli", "newtons-laws", "trigonometry", "velocity-field"],
    minutes: 30,
    keywords: ["lift", "airfoil", "wing", "angle of attack", "lift coefficient", "aircraft", "kutta", "aerodynamics", "aerofoil"],
  },
  {
    id: "lift-drag-coefficients",
    title: "Lift & Drag Coefficients",
    course: "applied-aero",
    level: 3,
    summary: "Dimensionless C_L and C_D let wind-tunnel data scale to full aircraft; drag polars and L/D ratio.",
    prereqs: ["airfoil-lift", "reynolds-number", "flow-separation"],
    minutes: 35,
    keywords: ["drag coefficient", "lift coefficient", "drag polar", "L/D", "induced drag", "aerodynamics", "glide ratio"],
  },
  {
    id: "compressible-flow",
    title: "Compressible Flow & Mach Number",
    course: "applied-aero",
    level: 4,
    summary: "Above roughly Mach 0.3 density changes matter; sound speed, isentropic relations and choked nozzles.",
    prereqs: ["energy-equation", "ideal-gas", "bernoulli"],
    minutes: 50,
    keywords: ["compressible", "mach number", "speed of sound", "isentropic", "nozzle", "supersonic"],
  },
  {
    id: "shock-waves",
    title: "Shock Waves",
    course: "applied-aero",
    level: 4,
    summary: "Near-discontinuous jumps in pressure, density and velocity in supersonic flow; normal and oblique shocks.",
    prereqs: ["compressible-flow", "advection-equation"],
    minutes: 45,
    keywords: ["shock wave", "normal shock", "oblique shock", "supersonic", "sonic boom"],
  },
  {
    id: "aircraft-stability",
    title: "Aircraft Stability",
    course: "applied-aero",
    level: 4,
    summary: "Static and dynamic stability: centre of gravity, neutral point, and why a stable aircraft returns to trim.",
    prereqs: ["lift-drag-coefficients", "second-order-odes", "cross-product"],
    minutes: 45,
    keywords: ["stability", "static margin", "neutral point", "pitch", "trim", "aircraft dynamics"],
  },
  ...PROGRAMMING_CONCEPTS,
];

// ---------------------------------------------------------------------------
// Indexes
// ---------------------------------------------------------------------------

export const CONCEPT_BY_ID: Record<string, Concept> = Object.fromEntries(
  CONCEPTS.map((c) => [c.id, c]),
);
export const COURSE_BY_ID: Record<string, Course> = Object.fromEntries(
  COURSES.map((c) => [c.id, c]),
);
export const SUBJECT_BY_ID: Record<string, Subject> = Object.fromEntries(
  SUBJECTS.map((s) => [s.id, s]),
);

/** Map from concept id to the concepts that list it as a prerequisite. */
export const DEPENDENTS: Record<string, string[]> = (() => {
  const out: Record<string, string[]> = Object.fromEntries(CONCEPTS.map((c) => [c.id, []]));
  for (const c of CONCEPTS) for (const p of c.prereqs) out[p]?.push(c.id);
  return out;
})();

export function getConcept(id: string): Concept | undefined {
  return CONCEPT_BY_ID[id];
}

export function subjectOf(conceptId: string): Subject | undefined {
  const c = CONCEPT_BY_ID[conceptId];
  if (!c) return undefined;
  const course = COURSE_BY_ID[c.course];
  return course ? SUBJECT_BY_ID[course.subject] : undefined;
}
