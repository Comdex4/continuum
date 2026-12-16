import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { particleResponseTime, subPixelPeak } from "@/components/sims/expfluids";

const md = String.raw;

const MU_WATER = 1.0e-3;
const RHO_WATER = 998;

export const templates: ProblemTemplate[] = [
  {
    id: "piv-velocity",
    conceptId: "piv",
    kind: "standard",
    difficulty: 1,
    context: "from correlation peak to velocity",
    generate(rng) {
      const pitch = rng.pick([4.5, 5.5, 6.5, 7.4]);
      const M = rng.pick([0.05, 0.08, 0.1, 0.2, 0.25]);
      const dx = rng.pick([3.6, 5.2, 6.8, 7.4, -4.4, -6.1]);
      const dy = rng.pick([-2.4, -1.3, 0.8, 1.9, 2.7]);
      const dt = rng.pick([20, 50, 100, 200]);
      const s = pitch / M;
      const d = Math.hypot(dx, dy);
      const U = (d * s) / dt;
      return {
        prompt: md`A PIV camera with ${pitch} μm pixels images the light sheet at magnification $M = ${M}$. In one interrogation window the correlation peak lies at $(\Delta x, \Delta y) = (${dx}, ${dy})$ pixels, and the two laser pulses were ${dt} μs apart. What is the speed of the flow in that window?`,
        answerLabel: "|U| =",
        answer: { type: "numeric", value: U, unit: "m/s", relTol: 0.01 },
        hints: [
          md`One pixel on the sensor corresponds to pitch$/M$ in the flow.`,
          md`Displacement magnitude $\sqrt{\Delta x^2 + \Delta y^2}$ in pixels, times the scale, divided by $\Delta t$.`,
        ],
        solution: [
          md`Scale: $${pitch}/${M} = ${fmt(s, 3)}$ μm of flow per pixel.`,
          md`$|\Delta| = \sqrt{${dx}^2 + ${dy}^2} = ${fmt(d, 4)}$ px $= ${fmt(d * s, 4)}$ μm.`,
          md`$|U| = ${fmt(d * s, 4)}\ \text{μm} / ${dt}\ \text{μs} = ${fmt(U, 3)}$ m/s (a micrometre per microsecond is a metre per second).`,
        ],
        misconceptions: [
          { value: (d * pitch) / dt, errorType: "conceptual", message: "The pixel pitch is measured on the sensor. Divide by the magnification to get the size of a pixel in the flow." },
          { value: (d * pitch * M) / dt, errorType: "algebraic", message: "The image is smaller than the object (M < 1), so a pixel covers pitch ÷ M of the flow, not pitch × M." },
          { value: (Math.abs(dx) * s) / dt, errorType: "conceptual", message: "That is only the x-component. The speed combines both components: √(Δx² + Δy²)." },
        ],
      };
    },
  },
  {
    id: "piv-timing",
    conceptId: "piv",
    kind: "standard",
    difficulty: 2,
    context: "choosing the pulse separation with the quarter rule",
    generate(rng) {
      const W = rng.pick([16, 32, 64]);
      const s = rng.pick([20, 40, 65, 100]);
      const Umax = rng.pick([0.5, 2, 5, 12, 30]);
      const dt = ((W / 4) * s) / Umax;
      return {
        prompt: md`A PIV set-up maps ${s} μm of the flow onto each pixel and uses ${W} × ${W} pixel interrogation windows. The fastest flow in the field of view is about ${Umax} m/s. What is the longest pulse separation $\Delta t$ that respects the quarter rule?`,
        answerLabel: "Δt =",
        answer: { type: "numeric", value: dt, unit: "us", relTol: 0.01 },
        hints: [
          md`The quarter rule: the particle-image displacement should not exceed a quarter of the window, here ${W / 4} px.`,
          md`$\Delta t = \dfrac{(W/4)\times\text{scale}}{U_{\max}}$.`,
        ],
        solution: [
          md`Largest displacement: ${W / 4} px $\times$ ${s} μm/px $= ${W / 4 * s}$ μm in the flow.`,
          md`$\Delta t = ${W / 4 * s}\ \text{μm} / ${Umax}\ \text{m/s} = ${fmt(dt, 3)}$ μs.`,
          "A much shorter Δt would make the displacements, and so the velocities, small compared with the roughly 0.1 px random error of the peak fit; the quarter rule balances loss of particle pairs against that resolution.",
        ],
        misconceptions: [
          { value: (W * s) / Umax, errorType: "conceptual", message: "Displacing particles by a whole window loses almost every pair: the quarter rule limits it to W/4." },
          { value: ((W / 2) * s) / Umax, errorType: "conceptual", message: "Half a window is the largest shift a correlation can even represent; reliable peaks need displacements below a quarter of the window." },
        ],
      };
    },
  },
  {
    id: "piv-stokes",
    conceptId: "piv",
    kind: "standard",
    difficulty: 2,
    context: "Stokes number of seeding particles",
    alsoExercises: ["viscosity"],
    generate(rng) {
      const c = rng.pick([
        { what: "DEHS oil droplets", fluid: "air", rhoF: 1.2, rhoP: 912, mu: 1.8e-5, ds: [0.5, 1, 2], Us: [10, 20, 50] },
        { what: "hollow glass spheres", fluid: "water", rhoF: RHO_WATER, rhoP: 1100, mu: MU_WATER, ds: [10, 20], Us: [0.2, 0.5, 1] },
        { what: "polyamide particles", fluid: "water", rhoF: RHO_WATER, rhoP: 1030, mu: MU_WATER, ds: [20, 50], Us: [0.2, 0.5, 1] },
      ]);
      const dum = rng.pick(c.ds);
      const U = rng.pick(c.Us);
      const Lmm = rng.pick([1, 2, 5]);
      const tauP = particleResponseTime(c.rhoP, dum * 1e-6, c.mu);
      const tauF = Lmm / 1000 / U;
      const Stk = tauP / tauF;
      return {
        prompt: md`A ${c.fluid} flow is seeded with ${c.what} of diameter ${dum} μm and density ${c.rhoP} kg/m³ ($\mu_{\text{${c.fluid}}} = ${fmt(c.mu, 2)}$ Pa·s). The smallest features to be resolved are about ${Lmm} mm across and move at ${U} m/s; take the flow time scale as $\tau_f = L/U$. What is the particles' Stokes number?`,
        answerLabel: "Stk =",
        answer: { type: "numeric", value: Stk, relTol: 0.02 },
        hints: [
          md`The response time of a small sphere under Stokes drag is $\tau_p = \rho_p d_p^2/(18\mu)$.`,
          md`$\text{Stk} = \tau_p/\tau_f$; tracers need $\text{Stk} \ll 1$, roughly below 0.1.`,
        ],
        solution: [
          md`$\tau_p = \dfrac{${c.rhoP}\times(${fmt(dum * 1e-6, 2)})^2}{18\times ${fmt(c.mu, 2)}} = ${fmt(tauP * 1e6, 3)}$ μs.`,
          md`$\tau_f = ${fmt(Lmm / 1000, 2)}/${U} = ${fmt(tauF * 1e6, 3)}$ μs, so $\text{Stk} = ${fmt(Stk, 3)}$.`,
          Stk < 0.1
            ? "Stk is well below 0.1: the particles follow these features with velocity errors of the order of Stk."
            : "Stk is not small: the particles lag the flow where it changes fastest. Use smaller particles or accept errors of the order of Stk there.",
        ],
        misconceptions: [
          { value: Stk / 4, errorType: "conceptual", message: "The formula uses the diameter, not the radius." },
          { value: Stk * (c.rhoF / c.rhoP), errorType: "conceptual", message: "The particle's inertia sets its lag: use the particle density ρ_p, not the fluid's." },
          { value: Stk / (dum * 1e-6), errorType: "algebraic", message: "τ_p grows with the square of the diameter: d_p², not d_p." },
        ],
      };
    },
  },
  {
    id: "piv-subpixel",
    conceptId: "piv",
    kind: "standard",
    difficulty: 3,
    context: "three-point Gaussian sub-pixel peak fit",
    generate(rng) {
      const eps0 = rng.pick([-0.42, -0.31, -0.18, -0.07, 0.12, 0.23, 0.37, 0.44]);
      const w = rng.pick([0.7, 0.85, 1.0]);
      const i0 = rng.int(3, 9) * rng.pick([1, -1]);
      const peak = rng.pick([0.82, 0.9, 0.95]);
      const [rm, r0, rp] = [-1, 0, 1].map((k) => Number((peak * Math.exp(-((k - eps0) ** 2) / (2 * w * w))).toFixed(3)));
      const eps = subPixelPeak(rm, r0, rp).offset;
      const parabolic = (rm - rp) / (2 * (rm - 2 * r0 + rp));
      return {
        prompt: md`In a PIV correlation map the highest value along $x$ is $R_0 = ${r0}$ at $\Delta x = ${i0}$ px. Its neighbours are $R_{-1} = ${rm}$ (at ${i0 - 1} px) and $R_{+1} = ${rp}$ (at ${i0 + 1} px). Using the three-point Gaussian estimator, what sub-pixel correction $\varepsilon$ must be added to ${i0} px?`,
        answerLabel: "ε (px) =",
        answer: { type: "numeric", value: eps, relTol: 0.02, absTol: 0.003 },
        hints: [
          md`Fit a Gaussian through the three points, which means fitting a parabola to $\ln R$.`,
          md`$\varepsilon = \dfrac{\ln R_{-1} - \ln R_{+1}}{2\left(\ln R_{-1} - 2\ln R_0 + \ln R_{+1}\right)}$.`,
        ],
        solution: [
          md`$\ln R_{-1} = ${fmt(Math.log(rm), 4)}$, $\ln R_0 = ${fmt(Math.log(r0), 4)}$, $\ln R_{+1} = ${fmt(Math.log(rp), 4)}$.`,
          md`$\varepsilon = \dfrac{${fmt(Math.log(rm), 4)} - (${fmt(Math.log(rp), 4)})}{2(${fmt(Math.log(rm) - 2 * Math.log(r0) + Math.log(rp), 4)})} = ${fmt(eps, 3)}$ px, so the displacement is ${fmt(i0 + eps, 4)} px.`,
          md`The peak leans toward the larger neighbour. A parabola through the raw values would give ${fmt(parabolic, 3)} px, pulled toward the whole pixel: for correlation peaks of particle images, which are close to Gaussian, the Gaussian fit is the standard choice.`,
        ],
        misconceptions: [
          { value: parabolic, errorType: "assumption", message: "That is the parabolic fit to the raw values. The Gaussian estimator fits ln R, which suits the near-Gaussian peaks of particle images." },
          { value: -eps, errorType: "sign", message: "Check the sign: the peak lies on the side of the larger neighbour." },
          { value: 2 * eps, errorType: "algebraic", message: "The denominator has a factor of 2: ε = (ln R₋₁ − ln R₊₁) / [2(ln R₋₁ − 2 ln R₀ + ln R₊₁)]." },
        ],
      };
    },
  },
  {
    id: "piv-concept",
    conceptId: "piv",
    kind: "conceptual",
    difficulty: 2,
    context: "what PIV measures and why its rules exist",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why should particle displacements stay below about a quarter of the interrogation window?",
          options: ["Otherwise many particles leave the window between exposures, too few image pairs remain, and the true correlation peak can drown in noise", "Because the laser sheet is a quarter of the window thick", "Because the camera can only shift images by whole quarters", "To keep the particles from colliding"],
          fb: ["Right. Lost pairs weaken the peak; a random peak then wins and the vector is an outlier.", "The sheet thickness limits out-of-plane motion, a separate rule.", "The correlation is evaluated at every integer shift.", "Seeding is far too sparse for collisions."],
        },
        {
          prompt: "Particle images about one pixel across lead to:",
          options: ["Peak locking: sub-pixel estimates biased toward whole-pixel displacements", "Higher accuracy, because the peak is sharper", "Out-of-plane loss of particles", "A larger quarter-rule limit"],
          fb: ["Right. The peak is too narrow for the three-point fit; aim for images of about 2–3 px.", "Too sharp a peak leaves the sub-pixel fit with nothing to fit.", "That depends on the sheet and the flow, not the image size.", "The quarter rule depends on the window size, not the image size."],
        },
        {
          prompt: "What velocity does a PIV vector represent?",
          options: ["The average displacement of the tracer particles in the interrogation window (and sheet thickness), divided by Δt", "The fluid velocity at the window's centre, exactly", "The velocity of the fastest particle in the window", "The instantaneous velocity at the moment of the second pulse"],
          fb: ["Right. It is a spatial average over the window and a finite difference over Δt, of the particles, which must follow the fluid.", "It is an average over the window, and only as good as the tracers.", "The correlation peak is set by the common displacement of many particles.", "It is a displacement over the interval between pulses."],
        },
        {
          prompt: "With 32 × 32 px windows overlapping by 50%, vectors are spaced:",
          options: ["16 px apart, though each still averages over 32 px", "32 px apart", "8 px apart", "64 px apart"],
          fb: ["Right. Overlap adds vectors but not resolution: neighbouring vectors share half their particles.", "That is without overlap.", "That would need 75% overlap.", "Windows never step by more than their own size."],
        },
        {
          prompt: "Why is PIV illuminated with two short laser pulses rather than continuous light?",
          options: ["Nanosecond pulses freeze the particle images, and the pulse separation Δt can be set independently of the camera's frame rate", "Lasers are cheaper than lamps", "Continuous light would heat the flow", "Two pulses double the number of particles"],
          fb: ["Right. Each frame of a double-frame camera catches one pulse, so Δt can be microseconds.", "High-energy pulsed lasers are expensive; they are used because they freeze motion.", "That is not the main reason.", "The same particles are imaged twice."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["PIV measures how far a pattern of particle images moves between two exposures."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "piv-settling",
    conceptId: "piv",
    kind: "transfer",
    difficulty: 3,
    context: "will the seeding sink before the run ends?",
    alsoExercises: ["viscosity", "newtons-laws"],
    generate(rng) {
      const c = rng.pick([
        { what: "hollow glass spheres", rhoP: 1100, d: 10 },
        { what: "silver-coated hollow glass spheres", rhoP: 1400, d: 10 },
        { what: "solid glass beads", rhoP: 2500, d: 20 },
        { what: "polyamide particles", rhoP: 1030, d: 20 },
      ]);
      const minutes = rng.pick([5, 10, 30]);
      const ug = ((c.d * 1e-6) ** 2 * (c.rhoP - RHO_WATER) * 9.81) / (18 * MU_WATER);
      const dist = ug * minutes * 60 * 1000;
      return {
        prompt: md`A water tunnel is seeded with ${c.what} (diameter ${c.d} μm, density ${c.rhoP} kg/m³) in water of density 998 kg/m³ and viscosity $1.0\times10^{-3}$ Pa·s. Balancing gravity, buoyancy and Stokes drag, how far does a particle sink in ${minutes} minutes?`,
        answerLabel: "distance =",
        answer: { type: "numeric", value: dist, unit: "mm", relTol: 0.01 },
        hints: [
          md`At terminal velocity, weight minus buoyancy equals drag: $(\rho_p - \rho)g\,\tfrac{\pi}{6}d^3 = 3\pi\mu d\,U_g$.`,
          md`$U_g = \dfrac{(\rho_p - \rho)g\,d^2}{18\mu}$; multiply by the time in seconds.`,
        ],
        solution: [
          md`$U_g = \dfrac{(${c.rhoP} - 998)\times 9.81\times(${c.d}\times10^{-6})^2}{18\times 10^{-3}} = ${fmt(ug * 1e6, 3)}$ μm/s.`,
          md`In ${minutes * 60} s it sinks ${fmt(dist, 3)} mm.`,
          dist > 20
            ? "That is far more than a light sheet's thickness: the seeding settles out during the run. Use near-neutrally buoyant particles or keep the water stirred."
            : "The settling speed is tiny next to the flow speed, so it barely biases the measured vertical velocity, but over a long run the seeding slowly sinks out of the sheet: a reason to match particle and fluid densities closely and to mix between runs.",
          md`Check the Stokes-drag assumption: the particle Reynolds number $U_g d/\nu$ is $${fmt((ug * c.d * 1e-6) / 1e-6, 2)}$, far below 1.`,
        ],
        misconceptions: [
          { value: (dist * c.rhoP) / (c.rhoP - RHO_WATER), errorType: "conceptual", message: "Buoyancy matters: the net downward force uses ρ_p − ρ_water, which is small for near-neutral particles." },
          { value: dist / 4, errorType: "conceptual", message: "The 18 in the denominator comes from using the diameter; using the radius as d gives a quarter of the answer." },
          { value: dist / 60, errorType: "unit", message: "Convert minutes to seconds before multiplying by the settling speed." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "piv",
  minutes: 50,
  objective: "Explain how PIV turns two images of tracer particles into a velocity field, choose seeding, pulse separation and windows that satisfy its rules, carry out the peak-to-displacement step, and name its main error sources.",
  stages: [
    {
      kind: "motivation",
      title: "A whole velocity field in one shot",
      body: md`A pitot tube or a hot wire measures one point at a time. To see a vortex street, a jet or the flow inside a beating heart valve, you want the whole [[velocity-field]] at one instant. Particle image velocimetry does exactly that: it photographs tiny particles carried by the flow, twice in quick succession, and measures how far patterns of them moved. A single image pair yields thousands of velocity vectors, and it can reveal structures that point probes would average away. It is now the most widely used quantitative technique in experimental fluid mechanics, and the most common source of the data that [[cfd-workflow|CFD]] is validated against.`,
    },
    {
      kind: "intuition",
      title: "Follow the pattern, not the particle",
      body: md`Picture a light sheet slicing through a seeded flow, and a camera looking at it. Two laser pulses a short time $\Delta t$ apart give two images. You could try to match each particle with itself in the second image, but at useful seeding densities that is hopeless.

Instead, cut both images into small **interrogation windows** and ask, window by window: by what shift does the speckle pattern of image A best line up with image B? Slide one window over the other and score the overlap at every shift. The score, the **cross-correlation**, has a sharp peak at the shift where the patterns match. That peak's position is the average particle displacement in the window, and displacement divided by $\Delta t$, scaled from pixels to metres, is the velocity.`,
      question: {
        type: "choice",
        prompt: "The flow is twice as fast as planned, and Δt is unchanged. In each window the correlation peak:",
        options: ["Moves twice as far from the origin, and weakens because more particles leave the window", "Stays in the same place, because the window size is fixed", "Moves half as far", "Splits into two"],
        explanation: "Displacement is UΔt, so it doubles; more pairs are lost across the window edges, so the peak also gets weaker. That is why Δt is chosen for the fastest flow.",
      },
    },
    {
      kind: "formal",
      title: "From images to vectors",
      body: md`**Set-up.** Seed the flow with tracers, illuminate a plane with a double-pulsed laser sheet (pulses of a few nanoseconds), and record two frames, one per pulse, a time $\Delta t$ apart. A pixel of pitch $p$ on a sensor at magnification $M$ sees $p/M$ of the flow.

**Correlation.** For windows $I_A$ and $I_B$ (mean subtracted),
$$R(\Delta x, \Delta y) = \sum_{i,j} I_A(i, j)\, I_B(i + \Delta x,\, j + \Delta y),$$
usually computed with FFTs. The highest peak gives the integer displacement; a **three-point Gaussian fit** through the peak and its neighbours gives the sub-pixel part,
$$\varepsilon = \frac{\ln R_{-1} - \ln R_{+1}}{2(\ln R_{-1} - 2\ln R_0 + \ln R_{+1})},$$
applied separately in $x$ and $y$. Then
$$\mathbf u = \frac{\Delta\mathbf s\,(p/M)}{\Delta t}.$$

**Design rules** (rules of thumb that grew out of Keane and Adrian's analysis):
- at least about 10 particle-image pairs per window;
- in-plane displacement below a quarter of the window (the **quarter rule**), and out-of-plane motion below a quarter of the sheet thickness;
- displacement varying across a window by less than about one particle-image diameter;
- particle images about 2–3 px across: smaller ones cause **peak locking**, a bias toward whole pixels.

Well-designed PIV has a random error of roughly 0.05–0.1 px. Windows of $W$ px overlapping by 50% give vectors every $W/2$ px, though each vector still averages over the whole window.

**Seeding.** A tracer must follow the flow. Under Stokes drag a particle relaxes toward the fluid velocity with time constant
$$\tau_p = \frac{\rho_p d_p^2}{18\mu},$$
and the Stokes number $\text{Stk} = \tau_p/\tau_f$, against the flow's time scale $\tau_f$, should be well below 0.1. Typical choices are oil droplets of about 1 μm in air ($\tau_p \approx 3$ μs) and hollow glass spheres of about 10 μm in water ($\tau_p \approx 6$ μs, nearly neutrally buoyant). They must also scatter enough light: in air that is what keeps droplets from being even smaller.

**Error sources.** Random correlation noise; peak locking; loss of pairs in and out of the sheet; velocity gradients within a window; particle lag; calibration of the scale and timing; lens distortion; reflections near walls. Spurious vectors (outliers from noise peaks) are found with a normalised median test against their neighbours and replaced. Multi-pass processing with window deformation improves accuracy in gradients, stereo PIV adds the third component, and high-speed lasers and cameras give time-resolved fields.`,
    },
    {
      kind: "visualize",
      title: "Inside one interrogation window",
      simId: "piv-correlation",
      params: { dx: 5.3, dy: 1.7, win: 32, ppw: 12, dp: 2.5, loss: 10, shear: 0 },
      intro: md`Two synthetic particle images of one interrogation window, the second displaced by a known amount, and their cross-correlation map. The instrument finds the highest peak, refines it with the three-point Gaussian fit, and compares the result with the displacement it imposed.`,
      prediction: {
        type: "choice",
        prompt: "You raise the displacement to 12 px in a 32 px window, beyond the quarter rule. The correlation peak will:",
        options: ["Weaken, because fewer particles stay inside the window to form pairs", "Become taller and sharper", "Stay just as strong, simply further from the centre", "Split into two equal peaks"],
        explanation: "At 12 px in a 32 px window, about 40% of the particles in the first image have left the window by the second. They have no partner, so they add noise rather than signal. With fewer particles or more noise, a noise peak can then win, which is why Δt is chosen to keep displacements below W/4.",
      },
      explore: md`Shrink the particle images to 0.6 px and step $\Delta x$ from 5.0 to 6.0 in tenths: the peak collapses to about one pixel, the three-point fit has little to work with, and the error swings over a range of a tenth of a pixel or more instead of staying nearly constant. Over a whole field this is **peak locking**: measured displacements bunch near whole pixels. Raise the out-of-plane loss to 60%: the peak weakens, the peak ratio falls, and on some particle patterns a noise peak wins. Add shear: the peak smears out and the error grows. Cut the particles per window to 2 or 3 and step through the patterns: several now give a wrong peak. Then return to images of 2–3 px, a displacement under a quarter of the window and ten or more particles, and the error drops back to well under a tenth of a pixel for most patterns`,
    },
    {
      kind: "worked",
      title: "Worked example: planning PIV of a cylinder wake",
      problem: md`A 20 mm cylinder sits in a water tunnel running at 0.25 m/s. The camera has 2560 × 2048 pixels of pitch 6.5 μm and should see a field 100 mm wide; the laser is green (532 nm). Choose the windows, the pulse separation and the seeding, and check the particle-image size.`,
      steps: [
        { label: "Scale", body: md`$100\ \text{mm}/2560\ \text{px} = 39.1$ μm per pixel, so $M = 6.5/39.1 = 0.166$.` },
        { label: "Windows", body: md`32 × 32 px windows are 1.25 mm across. With 50% overlap, vectors fall every 0.625 mm: 32 vectors across the cylinder diameter.` },
        { label: "Pulse separation", body: md`Allow for speeds up to about $1.5U = 0.375$ m/s beside the cylinder (potential flow would give $2U$; separation lowers the real peak). The quarter rule allows 8 px $= 0.3125$ mm, so $\Delta t \le 0.3125\ \text{mm}/0.375\ \text{m/s} = 833$ μs; choose 800 μs.` },
        { label: "Seeding", body: md`Hollow glass spheres, 10 μm, 1100 kg/m³: $\tau_p = 1100\times(10^{-5})^2/(18\times 10^{-3}) = 6.1$ μs. The flow time scale $D/U = 80$ ms gives $\text{Stk} \approx 8\times10^{-5}$: excellent tracers.` },
        { label: "Particle-image size", body: md`The geometric image is $Md_p = 1.7$ μm, but diffraction spreads it to $d_{\text{diff}} = 2.44f_\#(1 + M)\lambda$. At $f_\# = 8$: $2.44\times 8\times 1.166\times 0.532 = 12.1$ μm, so $d_\tau \approx \sqrt{1.7^2 + 12.1^2} = 12.2$ μm $\approx 1.9$ px. At $f/5.6$ the images shrink to 1.3 px and peak locking threatens; $f/8$ to $f/11$ gives 1.9–2.6 px.` },
      ],
      takeaway: "PIV is designed backwards from its rules: the quarter rule sets Δt, the Stokes number picks the particles, and diffraction, not the particle itself, usually sets the image size.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "piv-velocity" },
    { kind: "independent", title: "On your own", templateIds: ["piv-timing", "piv-stokes", "piv-subpixel", "piv-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how PIV produces a velocity vector from two images, the rules that make the measurement reliable, and its main sources of error.",
      keyIdeas: [
        "Seeded flow, double-pulsed laser sheet, two frames Δt apart",
        "Interrogation windows; cross-correlation peak = mean particle displacement",
        "Three-point Gaussian sub-pixel fit; u = Δs (p/M)/Δt",
        "Quarter rule; ≥ ~10 pairs per window; out-of-plane motion < ¼ sheet",
        "Particle images 2–3 px to avoid peak locking",
        "Tracers: τ_p = ρ_p d_p²/18μ, Stokes number ≪ 1",
        "Errors: noise, peak locking, lost pairs, gradients, lag, calibration; outlier detection",
      ],
      modelAnswer: md`The flow is seeded with small tracers and a plane is lit by two short laser pulses a time $\Delta t$ apart, each recorded in its own camera frame. Both images are divided into interrogation windows, and for each window the cross-correlation between the two images is computed; its highest peak marks the average displacement of the particle pattern. A Gaussian fit through the peak and its neighbours gives the displacement to a fraction of a pixel, and the velocity is the displacement times the scale $p/M$, divided by $\Delta t$. The measurement is reliable when each window holds about ten or more particle pairs, the displacement is below a quarter of the window, out-of-plane motion is below a quarter of the sheet thickness, the displacement doesn't vary much across the window, and particle images are 2–3 px across. The tracers must follow the flow, $\tau_p = \rho_pd_p^2/(18\mu)$ with Stokes number well below 0.1, yet scatter enough light. Errors come from correlation noise (about 0.1 px), peak locking, lost pairs, gradients, particle lag, calibration and reflections; spurious vectors are detected by comparing each with its neighbours.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Phase-averaged PIV of [[wakes-vortex-shedding|vortex streets]] resolves the vortices that a single hot wire only hears as a frequency.
- In [[wind-tunnel-testing|wind tunnels]], PIV maps wakes and separated regions that probes would disturb.
- Velocity fields from PIV give [[vorticity]] by differentiation, and turbulence statistics for testing [[rans-modeling|turbulence models]].
- Where the flow reverses, PIV succeeds where a [[hot-wire-anemometry|hot wire]] cannot tell direction.
- Every PIV vector carries an uncertainty that must be propagated into derived quantities ([[measurement-uncertainty]]).`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["piv-timing", "piv-subpixel", "piv-settling"], count: 3, pass: 2 / 3 },
  ],
};
