"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { SimProps } from "./SimFrame";
import { SIM_LIST, type SimMeta } from "./meta";

const loading = () => <div className="ticks flex h-[360px] items-center justify-center border border-line"><p className="label pulse-dot">Loading instrument</p></div>;

const COMPONENTS: Record<string, ComponentType<SimProps>> = {
  tangent: dynamic(() => import("./TangentSim"), { ssr: false, loading }),
  function: dynamic(() => import("./FunctionSim"), { ssr: false, loading }),
  "unit-circle": dynamic(() => import("./UnitCircleSim"), { ssr: false, loading }),
  vectors: dynamic(() => import("./VectorSim"), { ssr: false, loading }),
  limit: dynamic(() => import("./LimitSim"), { ssr: false, loading }),
  taylor: dynamic(() => import("./TaylorSim"), { ssr: false, loading }),
  riemann: dynamic(() => import("./RiemannSim"), { ssr: false, loading }),
  gradient: dynamic(() => import("./GradientSim"), { ssr: false, loading }),
  "double-integral": dynamic(() => import("./DoubleIntegralSim"), { ssr: false, loading }),
  projectile: dynamic(() => import("./ProjectileSim"), { ssr: false, loading }),
  incline: dynamic(() => import("./InclineSim"), { ssr: false, loading }),
  collision: dynamic(() => import("./CollisionSim"), { ssr: false, loading }),
  "pv-diagram": dynamic(() => import("./PvSim"), { ssr: false, loading }),
  buoyancy: dynamic(() => import("./BuoyancySim"), { ssr: false, loading }),
  jet: dynamic(() => import("./JetSim"), { ssr: false, loading }),
  "pipe-energy": dynamic(() => import("./PipeEnergySim"), { ssr: false, loading }),
  "boundary-layer": dynamic(() => import("./BoundaryLayerSim"), { ssr: false, loading }),
  turbulence: dynamic(() => import("./TurbulenceSim"), { ssr: false, loading }),
  "finite-difference": dynamic(() => import("./FiniteDifferenceSim"), { ssr: false, loading }),
  "ode-methods": dynamic(() => import("./OdeMethodsSim"), { ssr: false, loading }),
  "finite-volume": dynamic(() => import("./FiniteVolumeSim"), { ssr: false, loading }),
  projection: dynamic(() => import("./ProjectionSim"), { ssr: false, loading }),
  "convection-diffusion": dynamic(() => import("./ConvectionDiffusionSim"), { ssr: false, loading }),
  "drag-polar": dynamic(() => import("./DragPolarSim"), { ssr: false, loading }),
  nozzle: dynamic(() => import("./NozzleSim"), { ssr: false, loading }),
  shock: dynamic(() => import("./ShockSim"), { ssr: false, loading }),
  "pitch-stability": dynamic(() => import("./PitchStabilitySim"), { ssr: false, loading }),
  bayes: dynamic(() => import("./BayesSim"), { ssr: false, loading }),
  binomial: dynamic(() => import("./BinomialSim"), { ssr: false, loading }),
  clt: dynamic(() => import("./CltSim"), { ssr: false, loading }),
  "error-propagation": dynamic(() => import("./ErrorPropagationSim"), { ssr: false, loading }),
  "least-squares": dynamic(() => import("./LeastSquaresSim"), { ssr: false, loading }),
  "complex-plane": dynamic(() => import("./ComplexPlaneSim"), { ssr: false, loading }),
  phasor: dynamic(() => import("./PhasorSim"), { ssr: false, loading }),
  fourier: dynamic(() => import("./FourierSim"), { ssr: false, loading }),
  resonance: dynamic(() => import("./ResonanceSim"), { ssr: false, loading }),
  string: dynamic(() => import("./StringSim"), { ssr: false, loading }),
  rolling: dynamic(() => import("./RollingSim"), { ssr: false, loading }),
  carnot: dynamic(() => import("./CarnotSim"), { ssr: false, loading }),
  conduction: dynamic(() => import("./ConductionSim"), { ssr: false, loading }),
  cooling: dynamic(() => import("./CoolingSim"), { ssr: false, loading }),
  blackbody: dynamic(() => import("./BlackbodySim"), { ssr: false, loading }),
  charges: dynamic(() => import("./ChargesSim"), { ssr: false, loading }),
  capacitor: dynamic(() => import("./CapacitorSim"), { ssr: false, loading }),
  circuit: dynamic(() => import("./CircuitSim"), { ssr: false, loading }),
  rc: dynamic(() => import("./RcSim"), { ssr: false, loading }),
  generator: dynamic(() => import("./GeneratorSim"), { ssr: false, loading }),
  poles: dynamic(() => import("./PolesSim"), { ssr: false, loading }),
  pid: dynamic(() => import("./PidSim"), { ssr: false, loading }),
  similarity: dynamic(() => import("./SimilaritySim"), { ssr: false, loading }),
  potential: dynamic(() => import("./PotentialSim"), { ssr: false, loading }),
  matrix: dynamic(() => import("./MatrixSim"), { ssr: false, loading }),
  "slope-field": dynamic(() => import("./SlopeFieldSim"), { ssr: false, loading }),
  pde1d: dynamic(() => import("./PdeSim"), { ssr: false, loading }),
  "vector-field": dynamic(() => import("./VectorFieldSim"), { ssr: false, loading }),
  slice: dynamic(() => import("./SliceSim"), { ssr: false, loading }),
  oscillator: dynamic(() => import("./OscillatorSim"), { ssr: false, loading }),
  molecules: dynamic(() => import("./MoleculesSim"), { ssr: false, loading }),
  "pressure-tank": dynamic(() => import("./TankSim"), { ssr: false, loading }),
  venturi: dynamic(() => import("./VenturiSim"), { ssr: false, loading }),
  couette: dynamic(() => import("./CouetteSim"), { ssr: false, loading }),
  reynolds: dynamic(() => import("./ReynoldsSim"), { ssr: false, loading }),
  airfoil: dynamic(() => import("./AirfoilSim"), { ssr: false, loading }),
  orbit: dynamic(() => import("./OrbitSim"), { ssr: false, loading }),
  // Batch O: signals and spectral analysis
  "aliasing-scope": dynamic(() => import("./AliasingScopeSim"), { ssr: false, loading }),
  "fourier-pairs": dynamic(() => import("./FourierPairsSim"), { ssr: false, loading }),
  "dft-bins": dynamic(() => import("./DftBinsSim"), { ssr: false, loading }),
  "spectrum-analyser": dynamic(() => import("./SpectrumAnalyserSim"), { ssr: false, loading }),
  "digital-filter": dynamic(() => import("./DigitalFilterSim"), { ssr: false, loading }),
  "xcorr-delay": dynamic(() => import("./XcorrDelaySim"), { ssr: false, loading }),
  // Batch T: ODE systems, complex analysis, conformal mapping, index notation, tensors
  "phase-portrait": dynamic(() => import("./PhasePortraitSim"), { ssr: false, loading }),
  "complex-potential": dynamic(() => import("./ComplexPotentialSim"), { ssr: false, loading }),
  "conformal-map": dynamic(() => import("./ConformalMapSim"), { ssr: false, loading }),
  "einstein-summation": dynamic(() => import("./EinsteinSummationSim"), { ssr: false, loading }),
  "tensor-mohr": dynamic(() => import("./TensorMohrSim"), { ssr: false, loading }),
  // Batch R: experimental fluid mechanics
  "pitot-manometer": dynamic(() => import("./PitotManometerSim"), { ssr: false, loading }),
  "hot-wire-calibration": dynamic(() => import("./HotWireCalibrationSim"), { ssr: false, loading }),
  "piv-correlation": dynamic(() => import("./PivCorrelationSim"), { ssr: false, loading }),
  "vortex-shedding": dynamic(() => import("./VortexSheddingSim"), { ssr: false, loading }),
  "tunnel-corrections": dynamic(() => import("./TunnelCorrectionsSim"), { ssr: false, loading }),
  // Batch Q: statics and mechanics of materials
  "beam-loader": dynamic(() => import("./BeamLoaderSim"), { ssr: false, loading }),
  "truss-solver": dynamic(() => import("./TrussSolverSim"), { ssr: false, loading }),
  "axial-bar": dynamic(() => import("./AxialBarSim"), { ssr: false, loading }),
  "shaft-twist": dynamic(() => import("./ShaftTwistSim"), { ssr: false, loading }),
  "euler-column": dynamic(() => import("./EulerColumnSim"), { ssr: false, loading }),
  // Batch U: optics and modern physics
  "thin-lens-rays": dynamic(() => import("./ThinLensRaysSim"), { ssr: false, loading }),
  "slit-interference": dynamic(() => import("./SlitInterferenceSim"), { ssr: false, loading }),
  "spacetime-diagram": dynamic(() => import("./SpacetimeDiagramSim"), { ssr: false, loading }),
  "photoelectric-effect": dynamic(() => import("./PhotoelectricSim"), { ssr: false, loading }),
  "particle-in-box": dynamic(() => import("./ParticleInBoxSim"), { ssr: false, loading }),
  "hydrogen-spectrum": dynamic(() => import("./HydrogenSpectrumSim"), { ssr: false, loading }),
  // Batch S: numerical analysis
  "root-finding-iteration": dynamic(() => import("./RootFindingSim"), { ssr: false, loading }),
  "interpolation-runge": dynamic(() => import("./InterpolationSim"), { ssr: false, loading }),
  "gradient-descent-contour": dynamic(() => import("./GradientDescentSim"), { ssr: false, loading }),
  "grid-convergence-richardson": dynamic(() => import("./GridConvergenceSim"), { ssr: false, loading }),
  "linear-system-conditioning": dynamic(() => import("./LinearSystemSim"), { ssr: false, loading }),
  // Batch P: aerospace
  "rocket-staging": dynamic(() => import("./RocketStagingSim"), { ssr: false, loading }),
  "propulsive-efficiency": dynamic(() => import("./PropulsiveEfficiencySim"), { ssr: false, loading }),
  "lifting-line": dynamic(() => import("./LiftingLineSim"), { ssr: false, loading }),
  "power-curves": dynamic(() => import("./PowerCurvesSim"), { ssr: false, loading }),
  phugoid: dynamic(() => import("./PhugoidSim"), { ssr: false, loading }),
  // Batch AC: electrodynamics
  "gauss-surface-explorer": dynamic(() => import("./GaussSurfaceSim"), { ssr: false, loading }),
  "magnetostatics-field-explorer": dynamic(() => import("./MagnetostaticsFieldSim"), { ssr: false, loading }),
  "rlc-phasor-resonance": dynamic(() => import("./RlcPhasorSim"), { ssr: false, loading }),
  "em-plane-wave": dynamic(() => import("./EmPlaneWaveSim"), { ssr: false, loading }),
  // Batch X: gas dynamics and combustion
  "shock-expansion-airfoil": dynamic(() => import("./ShockExpansionAirfoilSim"), { ssr: false, loading }),
  "fanno-rayleigh-duct": dynamic(() => import("./FannoRayleighSim"), { ssr: false, loading }),
  "adiabatic-flame-calculator": dynamic(() => import("./AdiabaticFlameSim"), { ssr: false, loading }),
  "rocket-nozzle-performance-calc": dynamic(() => import("./RocketNozzleSim"), { ssr: false, loading }),
  // Batch Y: aerospace structures
  "thin-walled-section": dynamic(() => import("./ThinWalledSectionSim"), { ssr: false, loading }),
  "open-closed-torsion": dynamic(() => import("./OpenClosedTorsionSim"), { ssr: false, loading }),
  "plate-buckling-panel": dynamic(() => import("./PlateBucklingSim"), { ssr: false, loading }),
  "laminate-stiffness": dynamic(() => import("./LaminateStiffnessSim"), { ssr: false, loading }),
  "crack-growth-life": dynamic(() => import("./CrackGrowthSim"), { ssr: false, loading }),
  // Batch AB: turbulent flows
  "turbulence-model-spectrum": dynamic(() => import("./TurbulenceModelSpectrumSim"), { ssr: false, loading }),
  "law-of-the-wall-profile": dynamic(() => import("./LawOfTheWallSim"), { ssr: false, loading }),
  "synthetic-turbulent-signal": dynamic(() => import("./SyntheticTurbulenceSignalSim"), { ssr: false, loading }),
  "turbulence-simulation-cost": dynamic(() => import("./TurbulenceCostSim"), { ssr: false, loading }),
};

/** Every instrument in the catalogue (meta.ts) with its component. */
export const SIMS: Record<string, { meta: SimMeta; Component: ComponentType<SimProps> }> = Object.fromEntries(
  SIM_LIST.filter((m) => COMPONENTS[m.id]).map((m) => [m.id, { meta: m, Component: COMPONENTS[m.id] }]),
);

export function Sim({ id, ...props }: SimProps & { id: string }) {
  const s = SIMS[id];
  if (!s) return <p className="text-bad text-sm">Unknown instrument “{id}”.</p>;
  const C = s.Component;
  return <C {...props} />;
}
