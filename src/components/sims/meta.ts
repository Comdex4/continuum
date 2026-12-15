import type { ModelKind } from "./SimFrame";

export interface SimMeta {
  id: string;
  title: string;
  subject: "Mathematics" | "Physics" | "Fluid dynamics" | "Computation" | "Aerospace";
  conceptId: string;
  model: ModelKind;
  description: string;
}

/** Instrument catalogue (server-safe; components are registered in registry.tsx). */
export const SIM_LIST: SimMeta[] = [
  { id: "tangent", title: "Secant → tangent", subject: "Mathematics", conceptId: "derivative", model: "exact", description: "Shrink h and watch the difference quotient converge to the derivative." },
  { id: "function", title: "Function explorer", subject: "Mathematics", conceptId: "functions-graphs", model: "exact", description: "Stretch and shift a function, solve f(x) = c graphically, and reflect it into its inverse." },
  { id: "unit-circle", title: "Unit circle", subject: "Mathematics", conceptId: "trigonometry", model: "exact", description: "Sine and cosine as projections of a turning point, unrolled into a wave." },
  { id: "vectors", title: "Vectors", subject: "Mathematics", conceptId: "vectors-basics", model: "exact", description: "Drag two vectors: add them tip to tail, project one on the other, and span a parallelogram." },
  { id: "limit", title: "Approaching a limit", subject: "Mathematics", conceptId: "limits", model: "exact", description: "Close in on a point from both sides: holes, jumps, blow-ups and e." },
  { id: "taylor", title: "Taylor polynomials", subject: "Mathematics", conceptId: "linear-approximation", model: "exact", description: "Add terms to a Taylor polynomial and watch the approximation hug the curve." },
  { id: "riemann", title: "Riemann sums", subject: "Mathematics", conceptId: "definite-integral", model: "exact", description: "Approximate an integral with strips, then watch the accumulated area's slope equal the integrand." },
  { id: "slice", title: "Partial-derivative slices", subject: "Mathematics", conceptId: "partial-derivative", model: "exact", description: "Contours of f(x, y), slices along each axis, and the gradient." },
  { id: "gradient", title: "Gradient and steepest ascent", subject: "Mathematics", conceptId: "gradient", model: "exact", description: "Turn a direction at a point and watch the slope peak along the gradient; trace paths of steepest ascent." },
  { id: "double-integral", title: "Double integrals", subject: "Mathematics", conceptId: "multiple-integrals", model: "exact", description: "Sum f over small cells of a rectangle, triangle or disk, and slice the region into iterated-integral strips." },
  { id: "matrix", title: "Matrix transformations", subject: "Mathematics", conceptId: "matrices", model: "exact", description: "See a 2×2 matrix bend the plane, hunt for its eigenvectors, and solve Ax = b as crossing lines." },
  { id: "slope-field", title: "Slope fields and Euler's method", subject: "Mathematics", conceptId: "first-order-odes", model: "exact", description: "Follow a slope field by hand: compare Euler and RK4 with the exact solution, and make Euler go unstable." },
  { id: "pde1d", title: "Diffusion and advection", subject: "Computation", conceptId: "diffusion-equation", model: "numerical", description: "Solve 1D diffusion and advection with explicit schemes; change the Courant number and watch stability fail." },
  { id: "vector-field", title: "Vector fields: divergence and curl", subject: "Mathematics", conceptId: "divergence", model: "exact", description: "Colour a flow by divergence or curl, move a control box to measure outflow and circulation, and release tracers." },
  { id: "bayes", title: "Bayes' theorem as counting", subject: "Mathematics", conceptId: "probability-basics", model: "exact", description: "A thousand people, a rare condition and an imperfect test: why most positives can be false." },
  { id: "binomial", title: "Binomial distribution", subject: "Mathematics", conceptId: "random-variables", model: "exact", description: "n trials with success probability p: the distribution, its mean np and spread √(np(1−p))." },
  { id: "clt", title: "Central limit theorem", subject: "Mathematics", conceptId: "normal-distribution", model: "numerical", description: "Average samples from skewed or discrete populations and watch the averages become normal with SD σ/√n." },
  { id: "error-propagation", title: "Error propagation", subject: "Mathematics", conceptId: "measurement-uncertainty", model: "numerical", description: "Measure g with a pendulum: propagate length and timing uncertainties by formula and by Monte Carlo." },
  { id: "least-squares", title: "Least-squares line", subject: "Mathematics", conceptId: "least-squares", model: "numerical", description: "Fit noisy data, see the residuals, R² and slope uncertainty, and what one outlier does." },
  { id: "complex-plane", title: "The complex plane", subject: "Mathematics", conceptId: "complex-numbers", model: "exact", description: "Add, multiply and divide complex numbers as arrows: multiplication scales and rotates." },
  { id: "phasor", title: "Phasors and beats", subject: "Mathematics", conceptId: "complex-exponential", model: "exact", description: "Rotating complex exponentials, their real parts, and the beats from two nearby frequencies." },
  { id: "fourier", title: "Fourier series", subject: "Mathematics", conceptId: "fourier-series", model: "exact", description: "Build square, sawtooth, triangle and pulse waves from harmonics; see the spectrum and the Gibbs overshoot." },
  { id: "resonance", title: "Resonance", subject: "Physics", conceptId: "forced-oscillations", model: "exact", description: "The frequency response of a driven, damped oscillator: magnification, phase lag and the resonance peak." },
  { id: "string", title: "Plucked string", subject: "Physics", conceptId: "wave-equation", model: "exact", description: "A plucked string as a sum of normal modes: wave speed, harmonics, and why the pluck point changes the tone." },
  { id: "rolling", title: "The rolling race", subject: "Physics", conceptId: "rotational-dynamics", model: "exact", description: "Spheres, cylinders, shells and hoops race down a slope: how the moment of inertia decides the winner." },
  { id: "carnot", title: "Carnot cycle", subject: "Physics", conceptId: "second-law-entropy", model: "exact", description: "The Carnot cycle as a rectangle on a T–s diagram, with the efficiency limit and heat-pump COP." },
  { id: "conduction", title: "Composite wall", subject: "Physics", conceptId: "heat-conduction", model: "exact", description: "Temperature through films, a structural layer and insulation: thermal resistances in series." },
  { id: "cooling", title: "Lumped cooling", subject: "Physics", conceptId: "convective-heat-transfer", model: "exact", description: "A hot sphere cooling in a fluid: time constant, Biot number and when the lumped model breaks." },
  { id: "blackbody", title: "Blackbody spectrum", subject: "Physics", conceptId: "thermal-radiation", model: "exact", description: "Planck curves from room temperature to the Sun: the T⁴ law, Wien's peak and the visible fraction." },
  { id: "charges", title: "Field of two charges", subject: "Physics", conceptId: "electric-field", model: "exact", description: "Superpose the fields of two point charges: arrows, potential shading and the null point." },
  { id: "capacitor", title: "Parallel-plate capacitor", subject: "Physics", conceptId: "electric-potential", model: "exact", description: "Area, gap, dielectric and voltage: capacitance, charge, field and stored energy, with an air-breakdown warning." },
  { id: "circuit", title: "Source and load", subject: "Physics", conceptId: "dc-circuits", model: "exact", description: "A battery with internal resistance driving a load: current, terminal voltage, maximum power transfer and efficiency." },
  { id: "rc", title: "RC filter", subject: "Physics", conceptId: "rc-circuits", model: "exact", description: "A square wave through an RC low-pass filter: exponential edges, ripple and the cutoff frequency." },
  { id: "generator", title: "AC generator", subject: "Physics", conceptId: "magnetism-induction", model: "exact", description: "A coil turning in a magnetic field: flux, induced EMF and why they are 90° apart." },
  { id: "oscillator", title: "Mass–spring–damper", subject: "Physics", conceptId: "second-order-odes", model: "exact", description: "Change mass, stiffness and damping; see the period and the damping regime." },
  { id: "molecules", title: "Kinetic gas pressure", subject: "Physics", conceptId: "fluid-density-pressure", model: "numerical", description: "Pressure as the momentum flux of molecular impacts." },
  { id: "pressure-tank", title: "Hydrostatic tank", subject: "Fluid dynamics", conceptId: "hydrostatic-pressure", model: "exact", description: "Pressure grows linearly with depth, whatever the container's shape." },
  { id: "venturi", title: "Venturi meter", subject: "Fluid dynamics", conceptId: "bernoulli", model: "exact", description: "Continuity and Bernoulli in a contracting pipe, with piezometers and cavitation." },
  { id: "couette", title: "Shear between plates", subject: "Fluid dynamics", conceptId: "viscosity", model: "exact", description: "Couette–Poiseuille flow: velocity profile, dye lines and wall shear stress." },
  { id: "reynolds", title: "Reynolds' experiment", subject: "Fluid dynamics", conceptId: "reynolds-number", model: "illustrative", description: "Laminar, transitional and turbulent pipe flow, with velocity profiles." },
  { id: "airfoil", title: "Airfoil in potential flow", subject: "Aerospace", conceptId: "airfoil-lift", model: "exact", description: "Joukowski airfoil with the Kutta condition: streamlines, Cp and lift." },
  { id: "projectile", title: "Projectile motion", subject: "Physics", conceptId: "kinematics", model: "exact", description: "Launch speed, angle, height and air drag: trajectory, velocity components and energy bars." },
  { id: "incline", title: "Forces on an incline", subject: "Physics", conceptId: "newtons-laws", model: "exact", description: "A free-body diagram to scale: weight, normal force, static and kinetic friction, applied force." },
  { id: "collision", title: "1D collisions", subject: "Physics", conceptId: "momentum", model: "exact", description: "Two carts, any masses and restitution: momentum is conserved, kinetic energy may not be." },
  { id: "pv-diagram", title: "Ideal gas p–V diagram", subject: "Physics", conceptId: "first-law-thermo", model: "exact", description: "Isobaric, isochoric, isothermal and adiabatic processes with W, Q and ΔU." },
  { id: "buoyancy", title: "Buoyancy", subject: "Fluid dynamics", conceptId: "buoyancy", model: "numerical", description: "Archimedes' principle: floating fraction, apparent weight and the pressure difference behind it." },
  { id: "jet", title: "Jet striking a vane", subject: "Fluid dynamics", conceptId: "momentum-control-volume", model: "exact", description: "Control-volume momentum: the force a jet exerts when a fixed or moving vane turns it." },
  { id: "pipe-energy", title: "Energy and hydraulic grade lines", subject: "Fluid dynamics", conceptId: "energy-equation", model: "exact", description: "Reservoir, pipe friction and a pump: how head is spent along a pipeline." },
  { id: "boundary-layer", title: "Boundary layer on a plate", subject: "Fluid dynamics", conceptId: "boundary-layer", model: "numerical", description: "Blasius growth, transition to turbulence, and laminar separation under a decelerating outer flow." },
  { id: "turbulence", title: "Turbulence: signal and spectrum", subject: "Fluid dynamics", conceptId: "turbulence-intro", model: "illustrative", description: "Reynolds decomposition, averaging windows and the −5/3 energy cascade down to the Kolmogorov scale." },
  { id: "finite-difference", title: "Finite differences: truncation vs round-off", subject: "Computation", conceptId: "finite-differences", model: "exact", description: "Shrink the step h and watch the error fall as h^p, then climb again as round-off takes over, in float64 or float32." },
  { id: "ode-methods", title: "Time-stepping methods", subject: "Computation", conceptId: "numerical-odes", model: "exact", description: "Euler, backward Euler, Heun and RK4 on decay, oscillator and stiff problems, with each method's stability region." },
  { id: "finite-volume", title: "Finite volumes and flux limiters", subject: "Computation", conceptId: "finite-volume", model: "numerical", description: "Advect a square pulse and a smooth bump with upwind, Lax–Wendroff and TVD limiters; mass is conserved exactly." },
  { id: "projection", title: "Pressure projection", subject: "Computation", conceptId: "pressure-velocity-coupling", model: "numerical", description: "Solve a pressure Poisson equation to remove the divergence from a predicted velocity field; compare Jacobi, Gauss–Seidel and SOR." },
  { id: "convection-diffusion", title: "Grid convergence: convection–diffusion", subject: "Computation", conceptId: "cfd-workflow", model: "exact", description: "Refine the mesh, watch the cell Péclet number, and measure the observed order of central and upwind schemes."},
  { id: "drag-polar", title: "Finite wing and drag polar", subject: "Aerospace", conceptId: "lift-drag-coefficients", model: "illustrative", description: "Change aspect ratio, span efficiency and parasite drag; see the lift curve, the parabolic drag polar and the best lift-to-drag ratio." },
  { id: "nozzle", title: "Converging–diverging nozzle", subject: "Aerospace", conceptId: "compressible-flow", model: "exact", description: "Lower the back pressure to choke the throat, push a normal shock through the nozzle, and reach the design condition." },
  { id: "shock", title: "Normal and oblique shocks", subject: "Aerospace", conceptId: "shock-waves", model: "exact", description: "Shock jump conditions, the θ–β–M diagram, and the detached bow shock on a wedge that turns the flow too far." },
  { id: "pitch-stability", title: "Pitch stability", subject: "Aerospace", conceptId: "aircraft-stability", model: "illustrative", description: "Move the centre of gravity past the neutral point and watch the aircraft's response to a gust change from damped oscillation to divergence." },
  { id: "orbit", title: "Two-body orbit", subject: "Aerospace", conceptId: "orbital-mechanics", model: "numerical", description: "Change the periapsis speed: circle, ellipse, escape." },
];
