import type { Lesson, ProblemTemplate } from "../types";
import * as derivative from "./derivative";
import * as partialDerivative from "./partial-derivative";
import * as densityPressure from "./fluid-density-pressure";
import * as hydrostatic from "./hydrostatic-pressure";
import * as continuity from "./continuity-equation";
import * as bernoulli from "./bernoulli";
import * as viscosity from "./viscosity";
import * as reynolds from "./reynolds-number";
import * as lift from "./airfoil-lift";
import * as algebra from "./algebraic-manipulation";
import * as exponents from "./exponents-logarithms";
import * as trig from "./trigonometry";
import * as units from "./units-dimensions";
import * as functions from "./functions-graphs";
import * as rate from "./rate-of-change";
import * as vectors from "./vectors-basics";
import * as dot from "./dot-product";
import * as cross from "./cross-product";
import * as limits from "./limits";
import * as diffRules from "./differentiation-rules";
import * as linApprox from "./linear-approximation";
import * as definite from "./definite-integral";
import * as ftc from "./fundamental-theorem";
import * as techniques from "./integration-techniques";
import * as multivariable from "./multivariable-functions";
import * as gradient from "./gradient";
import * as multiple from "./multiple-integrals";
import * as matrices from "./matrices";
import * as linearSystems from "./linear-systems";
import * as eigen from "./eigenvalues";
import * as ode1 from "./first-order-odes";
import * as ode2 from "./second-order-odes";
import * as pdeIntro from "./pde-intro";
import * as diffusion from "./diffusion-equation";
import * as advection from "./advection-equation";
import * as divergence from "./divergence";
import * as curl from "./curl";
import * as laplacian from "./laplacian";
import * as divTheorem from "./divergence-theorem";
import * as velocityField from "./velocity-field";
import * as materialDerivative from "./material-derivative";
import * as continuityDiff from "./continuity-differential";
import * as kinematics from "./kinematics";
import * as newton from "./newtons-laws";
import * as momentum from "./momentum";
import * as workEnergy from "./work-energy";
import * as orbits from "./orbital-mechanics";
import * as heat from "./temperature-heat";
import * as idealGas from "./ideal-gas";
import * as firstLaw from "./first-law-thermo";
import * as buoyancy from "./buoyancy";
import * as momentumCV from "./momentum-control-volume";
import * as euler from "./euler-equations";
import * as energyEq from "./energy-equation";
import * as navierStokes from "./navier-stokes";
import * as poiseuille from "./poiseuille-flow";
import * as vorticity from "./vorticity";
import * as boundaryLayer from "./boundary-layer";
import * as separation from "./flow-separation";
import * as turbulence from "./turbulence-intro";
import * as rans from "./rans-modeling";
import * as pyNumerics from "./python-numerics";
import * as finiteDiff from "./finite-differences";
import * as numOdes from "./numerical-odes";
import * as stability from "./stability-cfl";
import * as finiteVolume from "./finite-volume";
import * as pvCoupling from "./pressure-velocity-coupling";
import * as cfdWorkflow from "./cfd-workflow";
import * as liftDrag from "./lift-drag-coefficients";
import * as compressible from "./compressible-flow";
import * as shocks from "./shock-waves";
import * as stabilityAero from "./aircraft-stability";
import * as probability from "./probability-basics";
import * as randomVars from "./random-variables";
import * as normalDist from "./normal-distribution";
import * as uncertainty from "./measurement-uncertainty";
import * as leastSquares from "./least-squares";
import * as complexNums from "./complex-numbers";
import * as complexExp from "./complex-exponential";
import * as fourier from "./fourier-series";
import * as forced from "./forced-oscillations";
import * as waves from "./wave-equation";
import * as rotation from "./rotational-dynamics";
import * as secondLaw from "./second-law-entropy";
import * as conduction from "./heat-conduction";
import * as convection from "./convective-heat-transfer";
import * as radiation from "./thermal-radiation";
import * as eField from "./electric-field";
import * as ePotential from "./electric-potential";
import * as dcCircuits from "./dc-circuits";
import * as rcCircuits from "./rc-circuits";
import * as magnetism from "./magnetism-induction";
import * as dimensional from "./dimensional-analysis";
import * as potentialFlow from "./potential-flow";
import * as laplaceT from "./laplace-transform";
import * as feedback from "./feedback-control";
// Batch O: signals and spectral analysis
import * as samplingAliasing from "./sampling-aliasing";
import * as fourierTransform from "./fourier-transform";
import * as dftFft from "./dft-fft";
import * as powerSpectra from "./power-spectra";
import * as digitalFilters from "./digital-filters";
import * as correlation from "./correlation";
// Batch T: ODE systems, complex analysis, conformal mapping, index notation, tensors
import * as odeSystems from "./ode-systems";
import * as complexAnalysis from "./complex-analysis";
import * as conformalMapping from "./conformal-mapping";
import * as indexNotation from "./index-notation";
import * as tensors from "./tensors";
// Batch R: experimental fluid mechanics
import * as flowMeasurement from "./flow-measurement";
import * as hotWireAnemometry from "./hot-wire-anemometry";
import * as pivLesson from "./piv";
import * as wakesVortexShedding from "./wakes-vortex-shedding";
import * as windTunnelTesting from "./wind-tunnel-testing";
// Batch Q: statics and mechanics of materials
import * as staticsEquilibrium from "./statics-equilibrium";
import * as columnBuckling from "./column-buckling";
import * as shaftTorsion from "./shaft-torsion";
import * as beamBending from "./beam-bending";
import * as stressStrain from "./stress-strain";
import * as trussAnalysis from "./truss-analysis";
// Batch U: optics and modern physics
import * as geometricOptics from "./geometric-optics";
import * as waveOptics from "./wave-optics";
import * as specialRelativity from "./special-relativity";
import * as quantumFoundations from "./quantum-foundations";
import * as quantumBoundStates from "./quantum-bound-states";
// Batch S: numerical analysis
import * as rootFinding from "./root-finding";
import * as interpolation from "./interpolation";
import * as numericalLinearAlgebra from "./numerical-linear-algebra";
import * as numericalOptimization from "./numerical-optimization";
import * as verificationGridConvergence from "./verification-grid-convergence";
// Batch P: aerospace
import * as rocketPropulsion from "./rocket-propulsion";
import * as jetPropulsion from "./jet-propulsion";
import * as finiteWings from "./finite-wings";
import * as aircraftPerformance from "./aircraft-performance";
import * as dynamicStability from "./dynamic-stability";
// Batch AC: electrodynamics
import * as gaussLaw from "./gauss-law";
import * as magnetostatics from "./magnetostatics";
import * as acCircuits from "./ac-circuits";
import * as maxwellEquations from "./maxwell-equations";
import * as electromagneticWaves from "./electromagnetic-waves";
// Batch X: gas dynamics and combustion
import * as isentropicNozzleFlow from "./isentropic-nozzle-flow";
import * as obliqueShocksExpansion from "./oblique-shocks-expansion";
import * as fannoRayleighFlow from "./fanno-rayleigh-flow";
import * as combustionThermochemistry from "./combustion-thermochemistry";
import * as rocketNozzlePerformance from "./rocket-nozzle-performance";
// Batch Y: aerospace structures
import * as unsymmetricBending from "./unsymmetric-bending";
import * as thinWalledShearFlow from "./thin-walled-shear-flow";
import * as closedSectionTorsion from "./closed-section-torsion";
import * as plateBuckling from "./plate-buckling";
import * as compositeLaminates from "./composite-laminates";
import * as fatigueFracture from "./fatigue-fracture";
// Batch AB: turbulent flows
import * as turbulenceStatistics from "./turbulence-statistics";
import * as turbulentEnergySpectrum from "./turbulent-energy-spectrum";
import * as wallTurbulence from "./wall-turbulence";
import * as lesAndDns from "./les-and-dns";
import * as turbulenceMeasurement from "./turbulence-measurement";

/**
 * Authored lessons: the fully developed section of the demonstration course.
 * Every concept here has a 10-stage lesson, problem templates with
 * misconception models, and an interactive instrument.
 */
const MODULES = [algebra, exponents, trig, units, functions, rate, vectors, dot, cross, limits, derivative, diffRules, linApprox, definite, ftc, techniques, multivariable, partialDerivative, gradient, multiple, matrices, linearSystems, eigen, ode1, ode2, pdeIntro, diffusion, advection, divergence, curl, laplacian, divTheorem, kinematics, newton, momentum, workEnergy, orbits, heat, idealGas, firstLaw, densityPressure, hydrostatic, buoyancy, velocityField, materialDerivative, continuity, continuityDiff, bernoulli, momentumCV, euler, energyEq, viscosity, navierStokes, poiseuille, reynolds, vorticity, boundaryLayer, separation, turbulence, rans, pyNumerics, finiteDiff, numOdes, stability, finiteVolume, pvCoupling, cfdWorkflow, lift, liftDrag, compressible, shocks, stabilityAero, probability, randomVars, normalDist, uncertainty, leastSquares, complexNums, complexExp, fourier, forced, waves, rotation, secondLaw, conduction, convection, radiation, eField, ePotential, dcCircuits, rcCircuits, magnetism, dimensional, potentialFlow, laplaceT, feedback,
  // Batch O: signals and spectral analysis
  samplingAliasing, fourierTransform, dftFft, powerSpectra, digitalFilters, correlation,
  // Batch T: ODE systems, complex analysis, conformal mapping, index notation, tensors
  odeSystems, complexAnalysis, conformalMapping, indexNotation, tensors,
  // Batch R: experimental fluid mechanics
  flowMeasurement, hotWireAnemometry, pivLesson, wakesVortexShedding, windTunnelTesting,
  // Batch Q: statics and mechanics of materials
  staticsEquilibrium, trussAnalysis, stressStrain, beamBending, shaftTorsion, columnBuckling,
  // Batch U: optics and modern physics
  geometricOptics, waveOptics, specialRelativity, quantumFoundations, quantumBoundStates,
  // Batch S: numerical analysis
  rootFinding, interpolation, numericalLinearAlgebra, numericalOptimization, verificationGridConvergence,
  // Batch P: aerospace
  rocketPropulsion, jetPropulsion, finiteWings, aircraftPerformance, dynamicStability,
  // Batch AC: electrodynamics
  gaussLaw, magnetostatics, acCircuits, maxwellEquations, electromagneticWaves,
  // Batch X: gas dynamics and combustion
  isentropicNozzleFlow, obliqueShocksExpansion, fannoRayleighFlow, combustionThermochemistry, rocketNozzlePerformance,
  // Batch Y: aerospace structures
  unsymmetricBending, thinWalledShearFlow, closedSectionTorsion, plateBuckling, compositeLaminates, fatigueFracture,
  // Batch AB: turbulent flows
  turbulenceStatistics, turbulentEnergySpectrum, wallTurbulence, lesAndDns, turbulenceMeasurement,
];

export const LESSONS: Record<string, Lesson> = Object.fromEntries(MODULES.map((m) => [m.lesson.conceptId, m.lesson]));

export const TEMPLATES: ProblemTemplate[] = MODULES.flatMap((m) => m.templates);

export const TEMPLATE_BY_ID: Record<string, ProblemTemplate> = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

export function templatesFor(conceptId: string): ProblemTemplate[] {
  return TEMPLATES.filter((t) => t.conceptId === conceptId);
}

export function hasLesson(conceptId: string): boolean {
  return conceptId in LESSONS;
}

export function lessonMinutes(): Record<string, number> {
  return Object.fromEntries(Object.values(LESSONS).map((l) => [l.conceptId, l.minutes]));
}
