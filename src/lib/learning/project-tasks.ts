import { CONCEPT_BY_ID } from "@/content/graph";
import type { Milestone } from "./goals";

/**
 * Built-in project tasks: one concrete thing to do on your own project after
 * finishing a milestone that ends in a given course. They are general on
 * purpose (they work for any goal) and are shown as such; with an AI
 * provider a path can replace them with tasks tailored to the goal.
 */
export const COURSE_TASKS: Record<string, string> = {
  "algebra-trig": "Write down every equation your project depends on and rearrange each one for the quantity you will actually measure or compute.",
  functions: "Sketch, by hand, how your project's main output should vary with its most important input, before you compute anything.",
  vectors: "Draw your project's geometry with a coordinate system and write every force, velocity or field it involves as components.",
  "differential-calculus": "Identify the rates of change that matter in your project and estimate one of them from data or a quick calculation.",
  "integral-calculus": "Express one total your project needs (a force, flow rate, energy or charge) as an integral, and evaluate or estimate it.",
  "multivariable-calculus": "Write your project's key quantity as a function of several variables and work out which partial derivative it is most sensitive to.",
  "linear-algebra": "Write one part of your problem as a linear system Ax = b, and check its size and whether it is well posed.",
  "probability-statistics": "List the measured inputs of your project with their uncertainties and propagate them to your main result.",
  "complex-fourier": "Take a signal from your project (or a representative one) and look at its frequency content: which frequencies matter?",
  odes: "Reduce part of your project to an ODE model, solve it, and compare its time scale with what you expect.",
  "laplace-control": "Write a transfer function for one dynamic part of your project and read its speed and stability from the poles.",
  pdes: "Write the governing PDE for your project, classify it, and state the boundary and initial conditions it needs.",
  "vector-calculus": "Write your project's conservation law in integral form over a control volume that suits your geometry.",
  "classical-mechanics": "Draw a free-body diagram for the main object in your project and check the force or energy balance with rough numbers.",
  "oscillations-waves": "Estimate the natural frequencies in your project and compare them with any forcing frequencies: is resonance possible?",
  thermodynamics: "Write an energy balance for your project's system and estimate each term's size.",
  "heat-transfer": "Build a thermal-resistance network for your project and find which resistance controls the heat flow.",
  electromagnetism: "Sketch the circuit or field arrangement in your project and estimate the voltages, currents or fields involved.",
  "fluid-properties": "Collect the fluid properties for your project (density, viscosity, and others) at its operating conditions, with sources.",
  "fluid-statics": "Compute the hydrostatic pressures and buoyant forces in your project's setup, even if they turn out to be small.",
  "fluid-kinematics": "Sketch the expected streamlines in your project and mark where the flow speeds up, slows down or turns.",
  "conservation-mass": "Apply mass conservation to your project's flow to relate inflow, outflow and any speeds you need.",
  "conservation-momentum": "Draw a control volume around your project's key region and estimate the net force from the momentum balance.",
  "conservation-energy": "Apply the steady-flow energy equation to your project and estimate losses, heat and work terms.",
  "bernoulli-course": "Use Bernoulli or a potential-flow model to estimate the pressures in your project, and note where the model must break down.",
  "viscosity-course": "Estimate the wall shear stress in your project and decide whether viscous effects matter there.",
  "reynolds-course": "Compute your project's key dimensionless numbers (Re and any others that apply) and use them to decide what regime you are in.",
  "navier-stokes-course": "Write the Navier–Stokes equations for your project in dimensionless form and identify which terms you can neglect.",
  "boundary-layers": "Estimate the boundary-layer thickness in your project and decide whether it is laminar, turbulent or likely to separate.",
  turbulence: "Estimate the largest and smallest eddy scales in your project and decide what level of turbulence modelling it needs.",
  "numerical-methods": "Choose a numerical method for one equation in your project and estimate the stable time step or grid spacing.",
  cfd: "Set up the simplest version of your project as a CFD case, refine the mesh twice and check that your key result converges.",
  "applied-aero": "Estimate your project's lift, drag or Mach-number effects with the formulas from this milestone before computing them in detail.",
  "py-foundations": "Write a short script that computes one number your project needs, with the inputs as named variables.",
  "py-data": "Load or generate a dataset from your project and organise it in lists or dictionaries you can query.",
  "py-practice": "Turn your project's calculation into a small, tested module with functions and docstrings.",
  algorithms: "Find the slowest part of your project's code and improve its complexity, measuring the speed-up.",
  "sci-python": "Reproduce one calculation from your project in NumPy, plot it with labelled axes and units, and check it against a hand estimate or a known solution.",
  // Batch O: signals and spectral analysis
  signals: "Record or simulate a signal from your project at well over twice its highest frequency, compute its averaged power spectrum, and report the dominant frequencies with their resolution.",
  // Batch T: complex analysis, index notation and tensors
  "complex-variables": "Find a two-dimensional region of your project where the flow or field is close to ideal, write a complex potential for it, and check its stagnation points or field lines against a sketch or a measurement.",
  "tensor-calculus": "Write the governing equation or constitutive law your project relies on in index notation, then evaluate its stress or strain-rate tensor at one point and find the principal values and directions.",
  // Batch R: experimental fluid mechanics
  "experimental-fluids": "Plan one measurement for your project: choose the instrument (a pressure probe, hot wire, PIV or a force balance), estimate the signal you expect, list the corrections it needs, and write its uncertainty budget before taking any data.",
  // Batch V: pandas, SymPy and scikit-learn
  "pandas-data": "Load a dataset from your project into a DataFrame, count its missing values and check its units, then summarise it by group or over time in one table and one labelled plot.",
  "sympy-maths": "Derive one formula your project relies on in SymPy, check it by substitution or against a known special case, then lambdify it and compare it with your numerical results.",
  "sklearn-ml": "Fit a model to data from your project, judge it on held-out data or by cross-validation against a simple baseline, and plot its residuals or confusion matrix.",
  // Batch Q: statics and mechanics of materials
  statics: "Draw a free-body diagram of the main structure or part in your project, find its support reactions from the equilibrium equations, and check them with a second moment point.",
  "mechanics-of-materials": "Find the most heavily loaded member or section in your project, compute its stress (axial, bending or torsional) and its deflection or twist, and state its factor of safety against yield and, if it is in compression, against buckling.",
  // Batch U: optics and modern physics
  optics: "Pick one optical element in your project (a lens, window, fibre, grating or camera), trace its rays or compute its interference or diffraction limit, and check the result against a measurement or the manufacturer's specification.",
  "modern-physics": "Find the fastest, smallest or most energetic component of your project, compute its Lorentz factor, de Broglie wavelength or photon energies, and decide with numbers whether classical physics is good enough there.",
  // Batch S: numerical analysis
  "numerical-analysis": "Pick the key computed number in your project, compute it on three systematically refined grids or step sizes, and report its observed order, Richardson-extrapolated value and grid convergence index; then name the slowest numerical kernel underneath it (a root solve, a linear solve or an optimisation) and check that it has converged too.",
  // Batch P: aerospace
  "aero-propulsion": "Size the propulsion for your project: estimate the thrust it needs, then the propellant or fuel flow from specific impulse or TSFC, and check the mass this implies.",
  "flight-mechanics": "Draw the drag and power-required curves for your vehicle, mark the speeds for best range and endurance, and estimate how its phugoid and short-period modes would behave.",
  // Batch W: CFD in Python
  "cfd-python": "Write a small NumPy solver for a simplified version of your project's flow (1-D or 2-D), run it on three grids refined by 2, and report the observed order of accuracy and a Richardson-extrapolated value of the quantity you care most about.",
  // Batch AC: electrodynamics
  electrodynamics: "Pick the strongest electric or magnetic field, or the highest frequency, in your project: estimate it with Gauss's or Ampère's law (or the RLC resonance, or the radiated intensity), then decide with numbers whether the static, lumped-circuit picture is enough or whether displacement currents and wave effects matter at that size and frequency.",
  // Batch X: gas dynamics and combustion
  "gas-dynamics": "Find the compressible parts of your project: estimate the highest Mach number in it, check whether any throat, duct or passage could choke (by area, friction or heating), and if any flow turns supersonically, sketch where its shocks and expansion fans sit and estimate their pressure ratios.",
  "combustion": "Write the balanced reaction and equivalence ratio for whatever burns in your project, estimate its adiabatic flame temperature while stating each simplification, and, if it drives a nozzle, work out c*, the thrust coefficient at your operating pressure and the specific impulse that follow.",
  // Batch Y: aerospace structures
  "aero-structures": "Idealise the main load-carrying structure in your project as a thin-walled section, find its shear centre and its bending and torsional stiffness, then check its skin panels for buckling and estimate the fatigue life or critical crack length at its worst stress concentration.",
  // Batch AB: turbulent flows
  "turbulent-flows": "Estimate your flow's integral scale, Kolmogorov scale and (if there is a wall) viscous length from u′, L, ε and ν, then use them to choose either a measurement plan (sampling rate, record length for converged statistics, probe or window size) or a simulation approach (RANS, LES or DNS, with its grid spacing and first-cell y⁺), and state the uncertainty you expect in the result.",
};

const FALLBACK_TASK = "Write a paragraph explaining how this milestone's ideas apply to your project, and one question it leaves open.";

/** The general tasks that close any research-style goal. */
export const CAPSTONE_TASKS = [
  "Write a one-page summary of the theory your project rests on, citing the lessons where each idea is developed.",
  "List your project's modelling assumptions. For each, note the lesson that justifies it and the condition under which it fails.",
  "Choose a validation case with a known answer (a textbook solution, a published experiment or a classic benchmark) and reproduce it before tackling your real problem.",
];

/**
 * Built-in tasks for a milestone: one per course of its destinations (or of
 * its capstone if it has none), most advanced last, at most two.
 */
export function builtinTasks(m: Pick<Milestone, "capstone" | "targets">): string[] {
  const ids = m.targets.length ? m.targets : [m.capstone];
  const courses = [...new Set(ids.map((id) => CONCEPT_BY_ID[id]?.course).filter(Boolean) as string[])];
  const tasks = courses.slice(-2).map((c) => COURSE_TASKS[c] ?? FALLBACK_TASK);
  return tasks.length ? [...new Set(tasks)] : [FALLBACK_TASK];
}

// ---------------------------------------------------------------------------
// What a saved path keeps beyond its route of catalogue concepts.
// ---------------------------------------------------------------------------

/** A topic the goal needs that the catalogue doesn't teach. */
export interface PlanTopic {
  id: string;
  title: string;
  done: boolean;
}

export interface PathExtras {
  topics: PlanTopic[];
  /** Tasks tailored to the goal by a language model, replacing the built-in ones. */
  tailored?: { byCapstone: Record<string, string[]>; final: string[]; model: string | null; createdAt: string };
  /** Completed project tasks, keyed by taskKey(). */
  doneTasks: string[];
}

export const EMPTY_EXTRAS: PathExtras = { topics: [], doneTasks: [] };

export function taskKey(scope: string, text: string) {
  return `${scope}::${text}`;
}

/** Where a path topic's generated lesson is stored. */
export function topicKey(pathId: number, topicId: string) {
  return `path:${pathId}:${topicId}`;
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "topic"
  );
}

/** Turn topic names into plan topics with unique, URL-safe ids. */
export function makeTopics(titles: string[], existing: PlanTopic[] = []): PlanTopic[] {
  const out = [...existing];
  const ids = new Set(out.map((t) => t.id));
  for (const raw of titles) {
    const title = raw.trim().replace(/\s+/g, " ").slice(0, 80);
    if (!title || out.some((t) => t.title.toLowerCase() === title.toLowerCase())) continue;
    let id = slugify(title);
    for (let i = 2; ids.has(id); i++) id = `${slugify(title)}-${i}`;
    ids.add(id);
    out.push({ id, title, done: false });
  }
  return out.slice(0, 20);
}

/** The tasks shown for a milestone: tailored ones when present, else built-in. */
export function tasksFor(m: Pick<Milestone, "capstone" | "targets">, extras?: PathExtras | null): { tasks: string[]; tailored: boolean } {
  const t = extras?.tailored?.byCapstone[m.capstone];
  return t?.length ? { tasks: t, tailored: true } : { tasks: builtinTasks(m), tailored: false };
}

export function finalTasks(extras?: PathExtras | null): { tasks: string[]; tailored: boolean } {
  const t = extras?.tailored?.final;
  return t?.length ? { tasks: t, tailored: true } : { tasks: CAPSTONE_TASKS, tailored: false };
}
