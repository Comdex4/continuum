import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Empirical log-law constants used throughout (published fits: κ ≈ 0.38–0.42, B ≈ 4.9–5.5). */
const KAPPA = 0.41;
const B = 5.0;
const FLUIDS = [
  { name: "water", nu: 1.0e-6, rho: 998 },
  { name: "air", nu: 1.5e-5, rho: 1.2 },
] as const;
const haaland = (Re: number) => 1 / (-1.8 * Math.log10(6.9 / Re)) ** 2;
const sig3 = (v: number) => Number(v.toPrecision(3));

export const templates: ProblemTemplate[] = [
  {
    id: "wallturb-loglaw-velocity",
    conceptId: "wall-turbulence",
    kind: "standard",
    difficulty: 2,
    context: "mean velocity in the log region from the friction velocity",
    generate(rng) {
      const fl = rng.pick(FLUIDS);
      const ut = rng.pick([0.05, 0.1, 0.2, 0.4]);
      const ypT = rng.pick([50, 100, 200, 400, 800]);
      const ymm = Number(((ypT * fl.nu) / ut * 1000).toPrecision(2));
      const yp = (ymm / 1000) * ut / fl.nu;
      const U = ut * (Math.log(yp) / KAPPA + B);
      return {
        prompt: md`In a turbulent boundary layer in ${fl.name} ($\nu = ${fmt(fl.nu, 2)}$ m²/s) the friction velocity is $u_\tau = ${ut}$ m/s. Using the log law with $\kappa = 0.41$ and $B = 5.0$, what is the mean velocity ${ymm} mm from the wall?`,
        answerLabel: "U =",
        answer: { type: "numeric", value: U, unit: "m/s", relTol: 0.01 },
        hints: [md`Convert the height to wall units: $y^+ = y\,u_\tau/\nu$. Check it lies in the log region ($y^+ > 30$).`, md`$U = u_\tau\left(\tfrac{1}{\kappa}\ln y^+ + B\right)$, with the natural logarithm.`],
        solution: [
          md`$y^+ = ${ymm / 1000}\times ${ut}/${fmt(fl.nu, 2)} = ${fmt(yp, 3)}$: in the log region.`,
          md`$u^+ = \ln(${fmt(yp, 3)})/0.41 + 5.0 = ${fmt(U / ut, 4)}$, so $U = ${fmt(U / ut, 4)}\times ${ut} = ${fmt(U, 3)}$ m/s.`,
          "κ and B are empirical. With κ = 0.40 and B = 5.5, another common pair, the answer changes by a few per cent: quote the constants with the result.",
        ],
        misconceptions: [
          { value: ut * (Math.log10(yp) / KAPPA + B), errorType: "algebraic", message: "The log law uses the natural logarithm, ln y⁺." },
          { value: (ut * Math.log(yp)) / KAPPA, errorType: "conceptual", message: "Don't forget the intercept B ≈ 5.0: u⁺ = (1/κ) ln y⁺ + B." },
          { value: ut * yp, errorType: "conceptual", message: "u⁺ = y⁺ holds only in the viscous sublayer (y⁺ < 5). This point is in the log region." },
        ],
      };
    },
  },
  {
    id: "wallturb-friction-velocity",
    conceptId: "wall-turbulence",
    kind: "standard",
    difficulty: 3,
    context: "friction velocity from two points in the log region",
    generate(rng) {
      const nu = 1.5e-5;
      const ut0 = rng.pick([0.3, 0.5, 0.8, 1.2]);
      const y1 = rng.pick([2, 3, 5]);
      const r = rng.pick([4, 5, 8, 10]);
      const y2 = y1 * r;
      const Uat = (y: number) => Number((ut0 * (Math.log(((y / 1000) * ut0) / nu) / KAPPA + B)).toPrecision(4));
      const U1 = Uat(y1);
      const U2 = Uat(y2);
      const ut = (KAPPA * (U2 - U1)) / Math.log(r);
      return {
        prompt: md`A pitot probe traversed through a turbulent boundary layer in air reads $U = ${U1}$ m/s at $y = ${y1}$ mm and $U = ${U2}$ m/s at $y = ${y2}$ mm, both in the log region. Taking $\kappa = 0.41$, what is the friction velocity $u_\tau$?`,
        answerLabel: "u_τ =",
        answer: { type: "numeric", value: ut, unit: "m/s", relTol: 0.02 },
        hints: [md`Write the log law at both heights and subtract: $B$ and $\ln(u_\tau/\nu)$ cancel.`, md`$U_2 - U_1 = \dfrac{u_\tau}{\kappa}\ln\dfrac{y_2}{y_1}$.`],
        solution: [
          md`$U_2 - U_1 = ${fmt(U2 - U1, 4)}$ m/s and $\ln(y_2/y_1) = \ln ${r} = ${fmt(Math.log(r), 4)}$.`,
          md`$u_\tau = 0.41\times ${fmt(U2 - U1, 4)}/${fmt(Math.log(r), 4)} = ${fmt(ut, 3)}$ m/s, so $\tau_w = \rho u_\tau^2 = ${fmt(1.2 * ut * ut, 3)}$ Pa.`,
          "This is the idea behind the Clauser chart: the slope of U against ln y in the log region gives u_τ without measuring the wall shear stress directly. It relies on κ, which is empirical, and on the points really being in the log region.",
        ],
        misconceptions: [
          { value: (KAPPA * (U2 - U1)) / Math.log10(r), errorType: "algebraic", message: "Use the natural logarithm of y₂/y₁." },
          { value: (U2 - U1) / Math.log(r), errorType: "algebraic", message: "The slope of U against ln y is u_τ/κ: multiply by κ = 0.41." },
          { value: (KAPPA * (U2 - U1)) / r, errorType: "conceptual", message: "The velocity grows with the logarithm of height, so divide by ln(y₂/y₁), not by the ratio itself." },
        ],
      };
    },
  },
  {
    id: "wallturb-first-cell",
    conceptId: "wall-turbulence",
    kind: "standard",
    difficulty: 3,
    context: "first-cell height for a target y⁺ in a pipe",
    alsoExercises: ["rans-modeling"],
    generate(rng) {
      const fl = rng.pick(FLUIDS);
      const D = rng.pick([0.02, 0.05, 0.1, 0.3]);
      const ReT = rng.pick([2e4, 5e4, 1e5, 5e5, 1e6]);
      const Ub = sig3((ReT * fl.nu) / D);
      const Re = (Ub * D) / fl.nu;
      const ypT = rng.pick([1, 30]);
      const f = haaland(Re);
      const ut = Ub * Math.sqrt(f / 8);
      const y = (ypT * fl.nu) / ut;
      return {
        prompt: md`${fl.name === "water" ? "Water" : "Air"} ($\nu = ${fmt(fl.nu, 2)}$ m²/s) flows at a bulk velocity of ${Ub} m/s through a smooth pipe of diameter ${D * 1000} mm. For a CFD mesh you want the first cell centre at $y^+ = ${ypT}$. Using the Haaland friction factor, $1/\sqrt f = -1.8\log_{10}(6.9/Re)$ for a smooth pipe, how far from the wall is that?`,
        answerLabel: "y =",
        answer: { type: "numeric", value: y, unit: "m", relTol: 0.02 },
        hints: [md`$Re = U_bD/\nu$, then $f$ from Haaland.`, md`$\tau_w = f\rho U_b^2/8$, so $u_\tau = U_b\sqrt{f/8}$, and $y = y^+\nu/u_\tau$.`],
        solution: [
          md`$Re = ${Ub}\times ${D}/${fmt(fl.nu, 2)} = ${fmt(Re, 3)}$, and Haaland gives $f = ${fmt(f, 4)}$.`,
          md`$u_\tau = ${Ub}\sqrt{${fmt(f, 4)}/8} = ${fmt(ut, 3)}$ m/s; the viscous length is $\nu/u_\tau = ${fmt(fl.nu / ut, 3)}$ m.`,
          md`$y = ${ypT}\times ${fmt(fl.nu / ut, 3)} = ${fmt(y, 3)}$ m.`,
          ypT === 1
            ? "y⁺ ≈ 1 resolves the viscous sublayer, as low-Re turbulence models need. In the result, check the actual y⁺: u_τ varies along a real geometry."
            : "y⁺ ≈ 30 puts the first cell at the start of the log region, where wall functions are valid. Cells in the buffer layer (5 < y⁺ < 30) suit neither approach.",
        ],
        misconceptions: [
          { value: (ypT * fl.nu) / Ub, errorType: "conceptual", message: "Wall units use the friction velocity u_τ = U_b√(f/8), which is only a few per cent of the bulk velocity." },
          { value: y / 2, errorType: "conceptual", message: "u_τ = U_b√(f/8) for the Darcy friction factor; √(f/2) belongs to the Fanning factor, which is a quarter of the Darcy one." },
          { value: y / Math.sqrt(8), errorType: "algebraic", message: "τ_w = fρU_b²/8, so u_τ = U_b√(f/8): the 8 matters." },
        ],
      };
    },
  },
  {
    id: "wallturb-pressure-drop",
    conceptId: "wall-turbulence",
    kind: "standard",
    difficulty: 2,
    context: "pressure gradient in a smooth turbulent pipe",
    generate(rng) {
      const fl = rng.pick(FLUIDS);
      const D = rng.pick([0.025, 0.05, 0.1, 0.2]);
      const ReT = rng.pick([1e4, 3e4, 1e5, 3e5, 1e6]);
      const Ub = sig3((ReT * fl.nu) / D);
      const Re = (Ub * D) / fl.nu;
      const f = haaland(Re);
      const dp = (f * fl.rho * Ub * Ub) / (2 * D);
      return {
        prompt: md`${fl.name === "water" ? "Water" : "Air"} ($\rho = ${fl.rho}$ kg/m³, $\nu = ${fmt(fl.nu, 2)}$ m²/s) flows at ${Ub} m/s through a smooth pipe ${D * 1000} mm in diameter. Using Haaland's $1/\sqrt f = -1.8\log_{10}(6.9/Re)$, what is the pressure drop per metre of pipe?`,
        answerLabel: "Δp/L =",
        answer: { type: "numeric", value: dp, unit: "Pa/m", relTol: 0.02 },
        hints: [md`$Re = U_bD/\nu$; check it is turbulent.`, md`Darcy–Weisbach: $\Delta p/L = f\,\dfrac{\rho U_b^2}{2D}$.`],
        solution: [
          md`$Re = ${fmt(Re, 3)}$, turbulent; $f = ${fmt(f, 4)}$.`,
          md`$\Delta p/L = ${fmt(f, 4)}\times\dfrac{${fl.rho}\times ${Ub}^2}{2\times ${D}} = ${fmt(dp, 3)}$ Pa/m.`,
          md`The laminar law $f = 64/Re$ would give ${fmt(64 / Re, 2)}, ${fmt(f / (64 / Re), 2)} times too small: turbulent momentum transfer, concentrated in the thin wall layer, multiplies the wall friction.`,
        ],
        misconceptions: [
          { value: ((64 / Re) * fl.rho * Ub * Ub) / (2 * D), errorType: "conceptual", message: "f = 64/Re is for laminar flow. At this Reynolds number the flow is turbulent." },
          { value: (f * fl.rho * Ub * Ub) / D, errorType: "algebraic", message: "The dynamic pressure is ½ρU²: Δp/L = fρU²/(2D)." },
        ],
      };
    },
  },
  {
    id: "wallturb-concept",
    conceptId: "wall-turbulence",
    kind: "conceptual",
    difficulty: 2,
    context: "the layers of a turbulent wall flow",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A point sits at y⁺ = 12 in a turbulent boundary layer. It is in the:",
          options: ["Buffer layer, where neither u⁺ = y⁺ nor the log law holds and turbulence production peaks", "Viscous sublayer", "Log region", "Outer (wake) region"],
          fb: ["Right. The buffer layer spans about 5 < y⁺ < 30; near-wall velocity fluctuations peak around y⁺ ≈ 15.", "The sublayer ends near y⁺ = 5.", "The log law starts near y⁺ = 30.", "The outer region starts at a fraction of the boundary-layer thickness, usually hundreds or thousands of wall units."],
        },
        {
          prompt: "Why are κ ≈ 0.41 and B ≈ 5.0 called empirical?",
          options: ["The log law's form follows from scaling arguments, but its constants come from fits to measurements and vary a little between studies", "They are derived exactly from the Navier–Stokes equations", "They depend on the fluid", "They are chosen by each CFD code"],
          fb: ["Right. Published values range over roughly 0.38–0.42 for κ and 4.9–5.5 for B; B also falls on rough walls.", "No closed derivation exists; they are measured.", "In wall units the inner layer is the same for all Newtonian fluids.", "Codes adopt them, but they come from experiments."],
        },
        {
          prompt: "A RANS model uses wall functions, but the first cell centre is at y⁺ = 8. What is the problem?",
          options: ["Wall functions assume the cell is in the log region (y⁺ > 30); in the buffer layer the log law overestimates the velocity there and the predicted wall shear is wrong", "None: any y⁺ below 30 is fine", "The cell is too coarse to resolve the sublayer, which is the only issue", "y⁺ only matters for LES"],
          fb: ["Right. Either refine to y⁺ ≈ 1 with a low-Re treatment, or coarsen to 30 < y⁺ < 300.", "The buffer layer suits neither approach.", "It is too coarse for a resolved sublayer and too fine for wall functions.", "RANS wall treatments depend on it too."],
        },
        {
          prompt: "Compared with a smooth wall at the same u_τ, the log-law velocity profile over a rough wall is:",
          options: ["Shifted down: same slope 1/κ, smaller intercept", "Steeper", "Shifted up", "Replaced by u⁺ = y⁺"],
          fb: ["Right. Roughness adds drag, so for the same u_τ the velocity is lower: the roughness function ΔU⁺ lowers B.", "The slope 1/κ is the same.", "Roughness removes momentum.", "u⁺ = y⁺ needs a smooth viscous sublayer, which roughness destroys."],
        },
        {
          prompt: "Integrating the log law over a pipe's whole cross-section gives a friction law of Prandtl's form, 1/√f = A log₁₀(Re√f) + C. With κ = 0.41 and B = 5.0 it predicts f a few per cent above Colebrook. Why?",
          options: ["The log law is assumed to hold from the wall to the centreline, ignoring the sublayer and the wake near the centre", "Colebrook is wrong for smooth pipes", "The log law is only for boundary layers", "The integration has an algebra error"],
          fb: ["Right. Prandtl kept the form and fitted the constants to Nikuradse's data: 1/√f = 2.0 log₁₀(Re√f) − 0.8, which is Colebrook for a smooth pipe.", "Colebrook matches smooth-pipe data to a few per cent.", "The inner layer is common to pipes, channels and boundary layers.", "The integral is exact; the assumption is the approximation."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think in wall units: sublayer below y⁺ ≈ 5, buffer layer to about 30, log region beyond."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "wallturb-piv-transfer",
    conceptId: "wall-turbulence",
    kind: "transfer",
    difficulty: 4,
    context: "a PIV interrogation window measured in wall units",
    alsoExercises: ["piv"],
    generate(rng) {
      const nu = 1.0e-6;
      const D = rng.pick([0.05, 0.1]);
      const Ub = rng.pick([0.5, 1, 2]);
      const W = rng.pick([0.25, 0.5, 1]);
      const Re = (Ub * D) / nu;
      const f = haaland(Re);
      const ut = Ub * Math.sqrt(f / 8);
      const Wp = ((W / 1000) * ut) / nu;
      return {
        prompt: md`PIV is used to measure near-wall turbulence in water ($\nu = 1.0\times10^{-6}$ m²/s) flowing at ${Ub} m/s through a smooth pipe ${D * 1000} mm in diameter. Each interrogation window is ${W} mm square. Using Haaland's $1/\sqrt f = -1.8\log_{10}(6.9/Re)$, how large is a window in wall units, $W^+ = Wu_\tau/\nu$?`,
        answerLabel: "W⁺ =",
        answer: { type: "numeric", value: Wp, relTol: 0.02 },
        hints: [md`Find $u_\tau = U_b\sqrt{f/8}$ from the friction factor.`, md`Then $W^+ = Wu_\tau/\nu$.`],
        solution: [
          md`$Re = ${fmt(Re, 3)}$, $f = ${fmt(f, 4)}$, $u_\tau = ${Ub}\sqrt{${fmt(f, 4)}/8} = ${fmt(ut, 3)}$ m/s, viscous length $\nu/u_\tau = ${fmt((nu / ut) * 1e6, 3)}$ μm.`,
          md`$W^+ = ${W / 1000}\times ${fmt(ut, 3)}/10^{-6} = ${fmt(Wp, 3)}$.`,
          Wp > 10
            ? `The window spans more than the whole viscous sublayer and much of the buffer layer, where U and u′ change steeply (u′ peaks near y⁺ ≈ 15). The vectors nearest the wall average across that gradient: the mean velocity is biased and the peak of u′ is cut. Smaller windows, a higher magnification or particle tracking are needed there.`
            : `Windows a few wall units across can resolve the buffer layer reasonably well, though the first vector must still be at least half a window from the wall, and the sublayer (y⁺ < 5) is spanned by only about one window.`,
        ],
        misconceptions: [
          { value: ((W / 1000) * Ub) / nu, errorType: "conceptual", message: "Wall units use the friction velocity, not the bulk velocity: W⁺ = W u_τ/ν." },
          { value: 2 * Wp, errorType: "conceptual", message: "With the Darcy friction factor, u_τ = U_b√(f/8); √(f/2) is for the Fanning factor." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "wall-turbulence",
  minutes: 55,
  objective: "Describe the inner layer of a turbulent wall flow in wall units, use the law of the wall to find velocities, friction velocities and first-cell heights, and relate it to turbulent pipe friction and the Colebrook and Haaland correlations.",
  stages: [
    {
      kind: "motivation",
      title: "The thin layer that sets the drag",
      body: md`In a turbulent pipe or [[boundary-layer|boundary layer]] most of the velocity change happens in a layer a fraction of a millimetre thick at the wall. That layer sets the skin friction of ships and aircraft and the pumping power of every pipeline, and it decides how fine a CFD mesh must be next to a wall. Remarkably, measured in the right units it looks the same in a garden hose, an oil pipeline and on a wing: the **law of the wall**.`,
    },
    {
      kind: "intuition",
      title: "Wall units",
      body: md`Right at the wall the fluid sticks, and only the wall shear stress $\tau_w$ and the viscosity matter. From them come a velocity, the **friction velocity** $u_\tau = \sqrt{\tau_w/\rho}$, and a length, the **viscous length** $\nu/u_\tau$, often only microns. Measure height and velocity in these units ($y^+$ and $u^+$) and every smooth wall flow collapses onto one curve near the wall:

- very close to the wall, a **viscous sublayer** where the velocity simply grows linearly;
- further out, a **log region** where turbulent eddies, whose size grows with distance from the wall, carry the momentum and the velocity grows with the logarithm of height;
- between them a **buffer layer** where turbulence is produced most intensely.`,
      question: {
        type: "choice",
        prompt: "Doubling the flow speed in a pipe roughly doubles u_τ (f changes only slowly). The viscous sublayer's physical thickness:",
        options: ["Roughly halves", "Doubles", "Stays the same", "Quadruples"],
        explanation: "The sublayer is about 5ν/u_τ thick, so it thins as u_τ grows. Faster flow means a thinner sublayer and a finer near-wall mesh.",
      },
    },
    {
      kind: "formal",
      title: "The law of the wall and pipe friction",
      body: md`**Wall units.** $u_\tau = \sqrt{\tau_w/\rho}$, $\ell_\nu = \nu/u_\tau$, $y^+ = y/\ell_\nu$, $u^+ = \bar U/u_\tau$, $Re_\tau = \delta/\ell_\nu$ (with $\delta$ the pipe radius or boundary-layer thickness).

**Inner layer.**
- Viscous sublayer, $y^+ \lesssim 5$: $u^+ = y^+$.
- Buffer layer, $5 \lesssim y^+ \lesssim 30$: a smooth blend; the production of turbulence and the peak of $u'$ (near $y^+ \approx 15$) lie here.
- Log region, $y^+ \gtrsim 30$ and $y/\delta \lesssim 0.15$–0.3:
$$u^+ = \frac1\kappa\ln y^+ + B,\qquad \kappa \approx 0.41,\quad B \approx 5.0.$$
The logarithm follows from requiring an overlap between inner ($y^+$) and outer ($y/\delta$) scaling; $\kappa$ and $B$ are **empirical**, with published fits ranging over about 0.38–0.42 and 4.9–5.5. Roughness lowers $B$. Spalding's single formula $y^+ = u^+ + e^{-\kappa B}\left[e^{\kappa u^+} - 1 - \kappa u^+ - \tfrac12(\kappa u^+)^2 - \tfrac16(\kappa u^+)^3\right]$ spans all three layers. Beyond the log region the profile rises above it (the wake).

**Meshing.** Low-Re wall treatments need the first cell at $y^+ \approx 1$; wall functions need $30 \lesssim y^+ \lesssim 300$; avoid the buffer layer. Estimate $u_\tau$ before meshing, then check $y^+$ in the solution ([[rans-modeling]]).

**Pipe friction.** With the Darcy factor, $\tau_w = f\rho U_b^2/8$, so $u_\tau = U_b\sqrt{f/8}$. Integrating the log law over the whole cross-section gives $U_b/u_\tau = \frac1\kappa\ln Re_\tau + B - \frac{3}{2\kappa}$, which, with $Re_\tau = \tfrac{Re}{2}\sqrt{f/8}$, is a law of the form
$$\frac1{\sqrt f} = A\log_{10}(Re\sqrt f) + C:\quad A = 1.99,\ C = -1.02\ \text{for}\ \kappa = 0.41,\ B = 5.0.$$
Prandtl kept this form and fitted the constants to Nikuradse's smooth-pipe data: $A = 2.0$, $C = -0.8$, which is the smooth-pipe limit of **Colebrook**:
$$\frac1{\sqrt f} = -2\log_{10}\left(\frac{\varepsilon/D}{3.7} + \frac{2.51}{Re\sqrt f}\right)\quad\text{(implicit)},\qquad \frac1{\sqrt f} = -1.8\log_{10}\left[\left(\frac{\varepsilon/D}{3.7}\right)^{1.11} + \frac{6.9}{Re}\right]\quad\text{(Haaland, explicit, within about 2\%)}.$$
The pure log-law integral overestimates $f$ by roughly 5–9% because it ignores the sublayer and the wake. Then $\Delta p/L = f\rho U_b^2/(2D)$.`,
    },
    {
      kind: "visualize",
      title: "The law of the wall",
      simId: "law-of-the-wall-profile",
      params: { logRe: 5, fluid: 0, D: 1, yp1: 1, kappa: 0.41, B: 5 },
      intro: md`The top panel is the mean velocity profile in wall units for a smooth pipe, with the sublayer line, the log law and Spalding's composite through the buffer layer. The bottom panel compares the friction factor implied by the log law with Colebrook and Haaland. The readouts turn wall units into millimetres for the pipe you choose.`,
      prediction: {
        type: "choice",
        prompt: "In the same water pipe, the Reynolds number rises from 10⁴ to 10⁶. The physical height of a first cell at y⁺ = 1:",
        options: ["Shrinks about 60-fold", "Shrinks exactly 100-fold", "Stays the same", "Grows"],
        explanation: "y = ν/u_τ and u_τ = U_b√(f/8). U_b grows 100-fold but f falls from about 0.031 to 0.012, so u_τ grows about 61-fold.",
      },
      explore: md`Move $Re$ and watch $Re_\tau$, the extent of the log region and the first-cell height. Change κ and B within their empirical ranges: the log-law line moves, and so does the friction factor it implies. Find a pair that brings the log-law friction close to Colebrook, and notice that it is not the pair that best fits the profile near the wall: the integral ignores the sublayer and the wake. Switch to air and a 25 mm pipe at high Re to see how small a viscous length can be.`,
    },
    {
      kind: "worked",
      title: "Worked example: a water pipe in wall units",
      problem: md`Water ($\nu = 1.0\times10^{-6}$ m²/s, $\rho = 998$ kg/m³) flows at $U_b = 2$ m/s through a smooth 50 mm pipe. Find $u_\tau$, the sublayer thickness, where the log region starts, the velocity 5 mm from the wall and the pressure gradient.`,
      steps: [
        { label: "Friction factor", body: md`$Re = 2\times0.05/10^{-6} = 10^5$. Haaland: $1/\sqrt f = -1.8\log_{10}(6.9\times10^{-5}) = 7.49$, so $f = 0.0178$ (Colebrook gives 0.0180).` },
        { label: "Wall units", body: md`$u_\tau = U_b\sqrt{f/8} = 2\sqrt{0.0178/8} = 0.0944$ m/s and $\ell_\nu = \nu/u_\tau = 10.6$ μm. $Re_\tau = 0.025/\ell_\nu = 2360$.` },
        { label: "Layers", body: md`Sublayer ($y^+ < 5$): 53 μm thick. The log region starts at $y^+ = 30$, 0.32 mm from the wall, and extends to about $0.15R \approx 3.8$ mm by the usual criterion, though in practice the log law fits pipe flow somewhat further out.` },
        { label: "Velocity at 5 mm", body: md`$y^+ = 0.005/1.06\times10^{-5} = 472$; $u^+ = \ln(472)/0.41 + 5.0 = 20.0$, so $\bar U = 1.89$ m/s, close to the bulk velocity, as expected a fifth of the way to the centre.` },
        { label: "Pressure gradient", body: md`$\Delta p/L = f\rho U_b^2/(2D) = 0.0178\times998\times4/0.1 = 711$ Pa/m. The log-law friction law would give $f = 0.0193$, 7% higher than Colebrook.` },
      ],
      takeaway: "Compute u_τ first: every near-wall length, from the sublayer to the first CFD cell, is a multiple of ν/u_τ.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "wallturb-loglaw-velocity" },
    { kind: "independent", title: "On your own", templateIds: ["wallturb-pressure-drop", "wallturb-first-cell", "wallturb-friction-velocity", "wallturb-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain the law of the wall: wall units, the three inner layers and their extent, the empirical log-law constants, how y⁺ guides meshing, and how the log law relates to turbulent pipe friction.",
      keyIdeas: [
        "u_τ = √(τ_w/ρ), ℓ_ν = ν/u_τ, y⁺ = y u_τ/ν, u⁺ = U/u_τ",
        "Viscous sublayer u⁺ = y⁺ for y⁺ < 5",
        "Buffer layer 5–30: turbulence production peaks",
        "Log law u⁺ = (1/κ) ln y⁺ + B, κ ≈ 0.41, B ≈ 5.0, empirical",
        "Meshing: y⁺ ≈ 1 for resolved walls, 30–300 for wall functions, avoid the buffer layer",
        "u_τ = U_b√(f/8); integrated log law gives Prandtl's form; Colebrook/Haaland fitted to data",
      ],
      modelAnswer: md`Near a wall only the wall shear stress and viscosity matter, giving the friction velocity $u_\tau = \sqrt{\tau_w/\rho}$ and the viscous length $\nu/u_\tau$; heights and velocities in these units are $y^+$ and $u^+$. In the viscous sublayer, $y^+ < 5$, $u^+ = y^+$. Beyond $y^+ \approx 30$, and out to a fraction of the boundary-layer thickness or pipe radius, the log law $u^+ = \ln(y^+)/\kappa + B$ holds, with empirical constants $\kappa \approx 0.41$ and $B \approx 5.0$ (fits range over roughly 0.38–0.42 and 4.9–5.5); in between is the buffer layer, where turbulence production peaks. A CFD mesh should put its first cell at $y^+ \approx 1$ to resolve the sublayer or at $30 < y^+ < 300$ for wall functions, never in the buffer layer, and $u_\tau$ must be estimated first. In a pipe $u_\tau = U_b\sqrt{f/8}$; integrating the log law over the cross-section gives a friction law $1/\sqrt f = A\log_{10}(Re\sqrt f) + C$, whose constants Prandtl fitted to data ($2.0$ and $-0.8$), which is Colebrook for smooth pipes; Haaland's explicit formula matches Colebrook within about 2%.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[rans-modeling|RANS]] wall functions are the log law applied at the first cell.
- [[les-and-dns|Wall-resolved LES]] must resolve the buffer-layer streaks, about 100 wall units apart, which is why its cost climbs with Re.
- [[turbulence-measurement|Near-wall measurements]] need probes and PIV windows a few wall units across.
- Pipeline and duct design use Colebrook, Haaland or the Moody chart, all built on this inner-layer physics; skin-friction drag on ships and aircraft comes from the same law.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["wallturb-first-cell", "wallturb-friction-velocity", "wallturb-piv-transfer"], count: 3, pass: 2 / 3 },
  ],
};
