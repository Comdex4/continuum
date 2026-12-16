import type { ErrorType, Lesson, ProblemTemplate, Rng } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Round away floating-point noise for display. */
const r3 = (v: number) => +v.toFixed(3);

function matrix(a: number, b: number, c: number, d: number) {
  return md`\begin{pmatrix} ${r3(a)} & ${r3(b)} \\ ${r3(c)} & ${r3(d)} \end{pmatrix}`;
}

/** "2x − y" style linear combination, skipping zero terms. */
function lin(cx: number, cy: number) {
  const parts: string[] = [];
  for (const [c, v] of [[cx, "x"], [cy, "y"]] as const) {
    if (c === 0) continue;
    const mag = Math.abs(c) === 1 ? v : `${Math.abs(c)}${v}`;
    parts.push(parts.length ? `${c < 0 ? "-" : "+"} ${mag}` : `${c < 0 ? "-" : ""}${mag}`);
  }
  return parts.join(" ");
}

function eigenText(tau: number, det: number) {
  const disc = tau * tau - 4 * det;
  if (disc >= 0) {
    const s = Math.sqrt(disc);
    return md`\lambda = ${fmt((tau + s) / 2, 3)},\ ${fmt((tau - s) / 2, 3)}`;
  }
  return md`\lambda = ${fmt(tau / 2, 3)} \pm ${fmt(Math.sqrt(-disc) / 2, 3)}i`;
}

type Kind = "stable spiral" | "unstable spiral" | "stable node" | "unstable node" | "saddle" | "centre";

function classify(tau: number, det: number): Kind {
  if (det < 0) return "saddle";
  if (tau === 0) return "centre";
  const disc = tau * tau - 4 * det;
  if (disc < 0) return tau < 0 ? "stable spiral" : "unstable spiral";
  return tau < 0 ? "stable node" : "unstable node";
}

const LABEL: Record<Kind, string> = {
  "stable spiral": "Stable spiral: trajectories wind into the origin",
  "unstable spiral": "Unstable spiral: trajectories wind outward",
  "stable node": "Stable node: trajectories enter the origin without circling",
  "unstable node": "Unstable node: trajectories leave the origin without circling",
  saddle: "Saddle: trajectories come in along one direction and leave along another",
  centre: "Centre: closed orbits around the origin",
};

const NEAR_MISSES: Record<Kind, Kind[]> = {
  "stable spiral": ["unstable spiral", "stable node", "centre"],
  "unstable spiral": ["stable spiral", "unstable node", "centre"],
  "stable node": ["unstable node", "stable spiral", "saddle"],
  "unstable node": ["stable node", "unstable spiral", "saddle"],
  saddle: ["stable node", "unstable node", "centre"],
  centre: ["stable spiral", "unstable spiral", "saddle"],
};

/** Why a wrong classification is wrong, given the true trace and determinant. */
function whyNot(pick: Kind, tau: number, det: number): { fb: string; err: ErrorType } {
  const disc = tau * tau - 4 * det;
  if (det < 0) return { fb: `det A = ${r3(det)} < 0, so the eigenvalues are real with opposite signs: that is a saddle, unstable along one eigenvector.`, err: "conceptual" };
  if (pick === "saddle") return { fb: `A saddle needs det A < 0, but det A = ${r3(det)}. The eigenvalues have the same sign (or are complex).`, err: "conceptual" };
  if (pick === "centre") return { fb: `A centre needs trace 0 (purely imaginary eigenvalues). Here tr A = ${r3(tau)}, so the real part ${r3(tau / 2)} makes trajectories ${tau < 0 ? "decay" : "grow"}.`, err: "conceptual" };
  if (tau === 0) return { fb: "tr A = 0 and det A > 0: the eigenvalues are purely imaginary, so the linear system has closed orbits. Nothing grows or decays.", err: "conceptual" };
  const pickStable = pick.startsWith("stable");
  if (pickStable !== tau < 0) return { fb: `The real part of the eigenvalues is tr A / 2 = ${r3(tau / 2)}, which is ${tau < 0 ? "negative: trajectories decay" : "positive: trajectories grow"}.`, err: "sign" };
  if (pick.endsWith("spiral")) return { fb: `τ² − 4Δ = ${r3(disc)} > 0: the eigenvalues are real, so trajectories do not rotate. They curve in along the eigenvectors.`, err: "conceptual" };
  return { fb: `τ² − 4Δ = ${r3(disc)} < 0: the eigenvalues are complex, so trajectories rotate as they ${tau < 0 ? "decay" : "grow"}.`, err: "conceptual" };
}

function pickClass(rng: Rng) {
  const target = rng.pick<Kind>(["stable spiral", "unstable spiral", "stable node", "unstable node", "saddle", "centre"]);
  let found: [number, number, number, number] = [-1, 2, -2, -1];
  for (let tries = 0; tries < 400; tries++) {
    const a = rng.int(-4, 4);
    const b = rng.int(-4, 4);
    const c = rng.int(-4, 4);
    const d = rng.int(-4, 4);
    const det = a * d - b * c;
    const tau = a + d;
    if (det === 0 || tau * tau === 4 * det || (b === 0 && c === 0)) continue;
    found = [a, b, c, d];
    if (classify(tau, det) === target) break;
  }
  return found;
}

/** Moments of inertia (kg·m²) of uniform rectangular blocks, rounded to 3 s.f. for display. */
const BLOCKS = [
  { name: "a phone 15 cm × 7 cm × 0.8 cm", I1: 4.57e-4, I2: 3.76e-4, I3: 0.827e-4, unit: md`10^{-4}`, scale: 1e-4 },
  { name: "a hardback book 24 cm × 17 cm × 3 cm", I1: 50.5e-4, I2: 34.1e-4, I3: 17.4e-4, unit: md`10^{-4}`, scale: 1e-4 },
  { name: "a cereal box 30 cm × 20 cm × 7 cm", I1: 54.2e-4, I2: 39.5e-4, I3: 18.7e-4, unit: md`10^{-4}`, scale: 1e-4 },
];

export const templates: ProblemTemplate[] = [
  {
    id: "odesys-dominant",
    conceptId: "ode-systems",
    kind: "standard",
    difficulty: 2,
    context: "dominant eigenvalue of a linear system",
    generate(rng) {
      const [l1, l2] = rng.pick<[number, number]>([[-1, -3], [-1, -4], [-2, -5], [1, -2], [2, -1], [-1, 2], [-3, 1], [-2, -3], [3, -1]]);
      const k = rng.pick([1, 2, -2]);
      // A = P diag(l1, l2) P⁻¹ with P = [[1, 1], [k, k + 1]] (det P = 1), so the entries are integers.
      const a11 = (k + 1) * l1 - k * l2;
      const a12 = l2 - l1;
      const a21 = k * (k + 1) * (l1 - l2);
      const a22 = (k + 1) * l2 - k * l1;
      const tau = a11 + a22;
      const det = a11 * a22 - a12 * a21;
      const big = Math.max(l1, l2);
      const small = Math.min(l1, l2);
      return {
        prompt: md`Solutions of $\dot{\mathbf x} = A\mathbf x$ with $A = ${matrix(a11, a12, a21, a22)}$ (time in seconds) are combinations of $e^{\lambda_1 t}\mathbf v_1$ and $e^{\lambda_2 t}\mathbf v_2$. Which eigenvalue governs the long-time behaviour, that is, the one with the larger real part?`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: big, unit: "s^-1", relTol: 0.005 },
        hints: [md`The eigenvalues solve $\lambda^2 - (\operatorname{tr}A)\lambda + \det A = 0$.`, md`Here $\operatorname{tr}A = ${tau}$ and $\det A = ${det}$.`],
        solution: [
          md`$\operatorname{tr}A = ${a11} + (${a22}) = ${tau}$, $\det A = (${a11})(${a22}) - (${a12})(${a21}) = ${det}$.`,
          md`$\lambda^2 - (${tau})\lambda + ${det} = 0$ gives $\lambda = ${big}$ and $${small}$ s⁻¹.`,
          big < 0
            ? md`Both are negative, so every solution decays; the $e^{${small}t}$ part dies first and the solution ends up decaying like $e^{${big}t}$ along that eigenvector.`
            : md`$\lambda = ${big} > 0$, so almost every solution eventually grows like $e^{${big}t}$: the origin is unstable${small < 0 ? " (a saddle)" : ""}.`,
        ],
        misconceptions: [
          { value: small, errorType: "conceptual" as const, message: "That is the other eigenvalue. Its term changes faster, so it stops mattering first: the larger real part dominates as t grows." },
          { value: tau, errorType: "conceptual" as const, message: "The trace is the sum of the eigenvalues, not one of them." },
          { value: a11, errorType: "conceptual" as const, message: "Diagonal entries are eigenvalues only for triangular matrices. Solve det(A − λI) = 0." },
        ],
      };
    },
  },
  {
    id: "odesys-classify",
    conceptId: "ode-systems",
    kind: "standard",
    difficulty: 2,
    context: "classify an equilibrium",
    generate(rng) {
      const [a, b, c, d] = pickClass(rng);
      const tau = a + d;
      const det = a * d - b * c;
      const truth = classify(tau, det);
      const wrong = NEAR_MISSES[truth];
      const notes = wrong.map((k) => whyNot(k, tau, det));
      const disc = tau * tau - 4 * det;
      return {
        prompt: md`Classify the equilibrium at the origin of $\dot x = ${lin(a, b)}$, $\dot y = ${lin(c, d)}$.`,
        answer: {
          type: "choice",
          options: [LABEL[truth], ...wrong.map((k) => LABEL[k])],
          correctIndex: 0,
          optionFeedback: [`Right: τ = ${tau}, Δ = ${det}, τ² − 4Δ = ${disc}.`, ...notes.map((n) => n.fb)],
          optionErrorTypes: [undefined, ...notes.map((n) => n.err)],
        },
        hints: [md`Compute the trace $\tau = a + d$ and the determinant $\Delta = ad - bc$.`, md`$\Delta < 0$: saddle. $\Delta > 0$: the sign of $\tau$ gives stability, and the sign of $\tau^2 - 4\Delta$ says spiral (negative) or node (positive).`],
        solution: [
          md`$\tau = ${tau}$, $\Delta = ${det}$, $\tau^2 - 4\Delta = ${disc}$, so $${eigenText(tau, det)}$.`,
          `${LABEL[truth]}.`,
        ],
      };
    },
  },
  {
    id: "odesys-spiral",
    conceptId: "ode-systems",
    kind: "standard",
    difficulty: 3,
    context: "period and decay of a spiral",
    generate(rng) {
      const s = rng.pick([-0.1, -0.2, -0.25, -0.5]);
      const p = rng.pick([0, 0.5, 1]);
      const b = rng.pick([1, 2, 4]);
      const c = rng.pick([2, 4, 5, 8]);
      const w = Math.sqrt(b * c - p * p);
      const T = (2 * Math.PI) / w;
      const askPeriod = rng.pick([true, false]);
      const ratio = Math.exp(s * T);
      return {
        prompt: askPeriod
          ? md`Trajectories of $\dot{\mathbf x} = A\mathbf x$, $A = ${matrix(s + p, b, -c, s - p)}$ (per second), spiral into the origin. How long does one turn of the spiral take?`
          : md`Trajectories of $\dot{\mathbf x} = A\mathbf x$, $A = ${matrix(s + p, b, -c, s - p)}$ (per second), spiral into the origin. After each full turn the state vector has been multiplied by the same factor. What is it?`,
        answerLabel: askPeriod ? "T =" : "factor =",
        answer: askPeriod ? { type: "numeric", value: T, unit: "s", relTol: 0.005 } : { type: "numeric", value: ratio, relTol: 0.005 },
        hints: [md`$\lambda = \tfrac{\tau}{2} \pm i\sqrt{\Delta - \tau^2/4} = \sigma \pm i\omega$.`, askPeriod ? md`One turn is $2\pi$ radians at angular rate $\omega$.` : md`Over one turn, $T = 2\pi/\omega$, everything is scaled by $e^{\sigma T}$.`],
        solution: [
          md`$\tau = ${r3(2 * s)}$, $\Delta = ${r3((s + p) * (s - p) + b * c)}$, so $\sigma = ${s}$ s⁻¹ and $\omega = \sqrt{${r3((s + p) * (s - p) + b * c)} - ${r3(s * s)}} = ${fmt(w, 4)}$ rad/s.`,
          md`One turn takes $T = 2\pi/\omega = ${fmt(T, 4)}$ s.`,
          md`In that time the solution is scaled by $e^{\sigma T} = e^{${s}\times${fmt(T, 4)}} = ${fmt(ratio, 4)}$. (After exactly one turn $e^{AT} = e^{\sigma T}I$, so this holds for every starting point.)`,
        ],
        misconceptions: askPeriod
          ? [
              { value: 1 / w, errorType: "conceptual" as const, message: "ω is an angular rate in rad/s: one turn takes 2π/ω." },
              { value: (2 * Math.PI) / Math.sqrt(b * c), errorType: "algebraic" as const, message: "ω² = Δ − τ²/4. Use the full determinant, diagonal entries included." },
              { value: (2 * Math.PI) / Math.abs(s), errorType: "conceptual" as const, message: "The real part σ sets the decay; the imaginary part ω sets the rotation." },
            ]
          : [
              { value: Math.exp(s), errorType: "conceptual" as const, message: "e^σ is the factor per second. A turn lasts T = 2π/ω seconds." },
              { value: Math.exp(2 * Math.PI * s), errorType: "algebraic" as const, message: "The exponent is σT = 2πσ/ω: divide by ω." },
              { value: Math.exp(-s * T), errorType: "sign" as const, message: "σ < 0, so the state shrinks: the factor is below 1." },
            ],
      };
    },
  },
  {
    id: "odesys-lotka",
    conceptId: "ode-systems",
    kind: "standard",
    difficulty: 3,
    context: "predator–prey cycle",
    generate(rng) {
      const al = rng.pick([0.6, 0.8, 1, 1.2]);
      const be = rng.pick([0.4, 0.5, 0.8]);
      const de = rng.pick([0.1, 0.2, 0.25]);
      const ga = rng.pick([0.4, 0.5, 0.6, 0.9]);
      const ask = rng.pick(["prey", "predator", "period"] as const);
      const xs = ga / de;
      const ys = al / be;
      const T = (2 * Math.PI) / Math.sqrt(al * ga);
      const intro = md`Hares $x$ and lynx $y$ (both in thousands) follow the Lotka–Volterra model $\dot x = ${al}x - ${be}xy$, $\dot y = ${de}xy - ${ga}y$, with time in years.`;
      if (ask === "period") {
        return {
          prompt: md`${intro} Small oscillations about the coexistence equilibrium are nearly periodic. Linearise there and estimate the period.`,
          answerLabel: "T =",
          answer: { type: "numeric", value: T, unit: "year", relTol: 0.005 },
          hints: [md`The coexistence equilibrium is $x^* = \gamma/\delta$, $y^* = \alpha/\beta$.`, md`There the Jacobian is $\begin{pmatrix} 0 & -\beta x^* \\ \delta y^* & 0\end{pmatrix}$, whose eigenvalues are $\pm i\sqrt{\alpha\gamma}$.`],
          solution: [
            md`At $(x^*, y^*) = (${fmt(xs, 3)}, ${fmt(ys, 3)})$ the Jacobian is $\begin{pmatrix} 0 & ${fmt(-be * xs, 3)} \\ ${fmt(de * ys, 3)} & 0\end{pmatrix}$, so $\lambda^2 = -\alpha\gamma = ${fmt(-al * ga, 3)}$.`,
            md`$\lambda = \pm ${fmt(Math.sqrt(al * ga), 4)}i$ per year: a centre, with period $T = 2\pi/\sqrt{\alpha\gamma} = ${fmt(T, 4)}$ years.`,
            "The populations cycle with the lynx peak lagging the hare peak by a quarter period. Real hare–lynx records cycle every ten years or so; the model gets the mechanism, not the details.",
          ],
          misconceptions: [
            { value: (2 * Math.PI) / (al * ga), errorType: "algebraic" as const, message: "The eigenvalues are ±i√(αγ): take the square root." },
            { value: 1 / Math.sqrt(al * ga), errorType: "conceptual" as const, message: "√(αγ) is an angular frequency; the period is 2π divided by it." },
          ],
        };
      }
      const prey = ask === "prey";
      const ans = prey ? xs : ys;
      return {
        prompt: md`${intro} At what ${prey ? "hare" : "lynx"} population (in thousands) can both species coexist in steady state?`,
        answerLabel: prey ? "x* =" : "y* =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`Set both rates to zero with $x, y \ne 0$.`, prey ? md`$\dot y = y(\delta x - \gamma) = 0$ fixes $x$.` : md`$\dot x = x(\alpha - \beta y) = 0$ fixes $y$.`],
        solution: [
          prey ? md`$\dot y = 0$ with $y \ne 0$ needs $${de}x = ${ga}$, so $x^* = ${fmt(xs, 4)}$ thousand hares.` : md`$\dot x = 0$ with $x \ne 0$ needs $${be}y = ${al}$, so $y^* = ${fmt(ys, 4)}$ thousand lynx.`,
          "Notice the cross-over: the prey level is set by the predators' equation, and vice versa.",
        ],
        misconceptions: [
          { value: prey ? ys : xs, errorType: "conceptual" as const, message: prey ? "That's the lynx level. The hare level comes from the lynx equation: lynx numbers hold steady only when δx = γ." : "That's the hare level. The lynx level comes from the hare equation: hares hold steady only when βy = α." },
          { value: prey ? de / ga : be / al, errorType: "algebraic" as const, message: "Check the division: solve the linear equation for the population." },
        ],
      };
    },
  },
  {
    id: "odesys-concept",
    conceptId: "ode-systems",
    kind: "conceptual",
    difficulty: 2,
    context: "phase-plane reasoning",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "The linearisation of a nonlinear system at an equilibrium has eigenvalues ±2i. What can you conclude about the nonlinear system there?",
          options: ["Nothing definite: the nonlinear terms decide between a centre and a slow spiral in or out", "It is a centre", "It is unstable", "It is stable"],
          fb: ["Right. Purely imaginary eigenvalues are the borderline case, where linearisation is not trustworthy.", "Only for the linear system. A small nonlinear term can turn closed orbits into slow spirals.", "The linear part neither grows nor decays, so it can't show that.", "The linear part neither grows nor decays, so it can't show that."],
        },
        {
          prompt: "Why can't two trajectories of an autonomous system (ẋ = f(x), smooth f) cross in the phase plane?",
          options: ["Each state has exactly one future: solutions through a point are unique", "They can cross at equilibria only", "Energy is conserved", "The vector field is divergence-free"],
          fb: ["Right. A crossing point would have two different velocities. That is also why 2D systems can't be chaotic: chaos needs three dimensions.", "Equilibria are reached only as t → ±∞; trajectories don't cross there either.", "Most systems, damped ones included, don't conserve energy, yet trajectories still never cross.", "Divergence-free fields are special; uniqueness holds for any smooth f."],
        },
        {
          prompt: "Writing mẍ + cẋ + kx = 0 as a first-order system (x, v), the eigenvalues of its matrix are:",
          options: ["the roots of mλ² + cλ + k = 0", "−c/m and −k/m", "±√(k/m)", "c/m and k/m"],
          fb: ["Right: A = [[0, 1], [−k/m, −c/m]] has characteristic equation λ² + (c/m)λ + k/m = 0, the same as the ODE's.", "Those are entries of A = [[0, 1], [−k/m, −c/m]], not its eigenvalues.", "That ignores damping and the sign: undamped motion has λ = ±i√(k/m).", "c/m is minus the trace of A and k/m its determinant; the eigenvalues solve λ² + (c/m)λ + k/m = 0."],
        },
        {
          prompt: "Every trajectory of the Van der Pol oscillator, except the one starting exactly at the origin, approaches the same closed orbit. That orbit is:",
          options: ["a limit cycle, which only nonlinear systems can have", "a centre", "a stable spiral", "an equilibrium"],
          fb: ["Right. Linear systems have families of closed orbits (centres) or none; an isolated, attracting closed orbit needs nonlinearity.", "A centre is surrounded by other closed orbits, and nearby trajectories don't approach it.", "A spiral winds into a point, not onto a loop.", "An equilibrium is a point where the motion stops."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think about what the eigenvalues of the linearisation can and can't tell you, and about uniqueness of solutions."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "odesys-spin-transfer",
    conceptId: "ode-systems",
    kind: "transfer",
    difficulty: 4,
    context: "the tennis-racket (intermediate-axis) instability",
    alsoExercises: ["rotational-dynamics"],
    generate(rng) {
      const B = rng.pick(BLOCKS);
      const rev = rng.pick([2, 3, 4]);
      const Om = 2 * Math.PI * rev;
      const { I1, I2, I3, scale } = B;
      const p = ((I2 - I3) * Om) / I1;
      const q = ((I1 - I2) * Om) / I3;
      const lam = Math.sqrt(p * q);
      const ans = 1 / lam;
      const s = (v: number) => fmt(v / scale, 3);
      return {
        prompt: md`Toss ${B.name} spinning at ${rev} rev/s about its intermediate axis and it flips over as it flies. Its principal moments of inertia are $I_1 = ${s(I1)}$, $I_2 = ${s(I2)}$ and $I_3 = ${s(I3)}$, all $\times ${B.unit}$ kg·m², and the spin is about axis 2. With no torque, Euler's equations are
$$I_1\dot\omega_1 = (I_2 - I_3)\,\omega_2\omega_3,\quad I_2\dot\omega_2 = (I_3 - I_1)\,\omega_3\omega_1,\quad I_3\dot\omega_3 = (I_1 - I_2)\,\omega_1\omega_2.$$
Linearise about $\boldsymbol\omega = (0, \Omega, 0)$. A small wobble grows like $e^{\lambda t}$: what is its e-folding time $1/\lambda$?`,
        answerLabel: "1/λ =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [
          md`With $\omega_1, \omega_3$ small, $\omega_2 \approx \Omega$ stays constant to first order, leaving a 2×2 system for $(\omega_1, \omega_3)$.`,
          md`$\dot\omega_1 = \dfrac{(I_2 - I_3)\Omega}{I_1}\omega_3$, $\dot\omega_3 = \dfrac{(I_1 - I_2)\Omega}{I_3}\omega_1$: the eigenvalues satisfy $\lambda^2 = $ the product of the two coefficients.`,
          md`$\Omega$ must be in rad/s.`,
        ],
        solution: [
          md`$\Omega = 2\pi\times${rev} = ${fmt(Om, 4)}$ rad/s.`,
          md`The linear system is $\begin{pmatrix}\dot\omega_1\\ \dot\omega_3\end{pmatrix} = \begin{pmatrix} 0 & ${fmt(p, 3)} \\ ${fmt(q, 3)} & 0\end{pmatrix}\begin{pmatrix}\omega_1\\ \omega_3\end{pmatrix}$ (per second).`,
          md`$\lambda^2 = ${fmt(p, 4)}\times${fmt(q, 4)}$, so $\lambda = \pm${fmt(lam, 4)}$ s⁻¹: a saddle, unstable.`,
          md`$1/\lambda = ${fmt(ans, 3)}$ s. In a toss lasting half a second the wobble grows by about $e^{${fmt(0.5 * lam, 2)}}$, enough to flip the object over.`,
          md`About axis 1 or 3 instead, the two coefficients have opposite signs, $\lambda^2 < 0$, and the linearisation is a centre: the spin just wobbles.`,
        ],
        misconceptions: [
          { value: ans * 2 * Math.PI, errorType: "unit" as const, message: "Convert the spin to rad/s: multiply rev/s by 2π." },
          { value: lam, errorType: "conceptual" as const, message: "That's the growth rate λ (per second). The e-folding time is 1/λ." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "ode-systems",
  minutes: 50,
  objective: "Write coupled ODEs as a first-order system, solve linear systems with eigenvalues and eigenvectors, classify equilibria from the trace and determinant, and linearise a nonlinear system to predict its behaviour near equilibrium.",
  stages: [
    {
      kind: "motivation",
      title: "When one equation isn't enough",
      body: md`Hares and lynx, a swinging pendulum, an aircraft's speed and pitch, the voltages in a circuit: in each, two or more quantities drive each other's rates of change. One [[first-order-odes|first-order ODE]] can't capture that, and a [[second-order-odes|second-order ODE]] is really two first-order equations in disguise. Writing a model as a *system* $\dot{\mathbf x} = \mathbf f(\mathbf x)$ gives one picture for all of them: the state is a point in the *phase plane*, the equations give it a velocity, and the solutions are its paths. Where those paths go (into a point, round a loop, off to infinity) is decided largely by [[eigenvalues]].`,
    },
    {
      kind: "intuition",
      title: "The phase plane is a flow",
      body: md`Think of $(\dot x, \dot y) = (f(x, y), g(x, y))$ as a [[velocity-field|velocity field]] on the $(x, y)$ plane and the state as a particle carried by it. Time is hidden: the plane shows every possible history at once.

*Equilibria* are where the velocity vanishes. Close to one, the field is nearly linear, $\dot{\boldsymbol\xi} \approx J\boldsymbol\xi$, and linear fields have only a few shapes. If $J$ has real eigenvalues, some trajectories run straight in or out along its eigenvectors and the rest curve between them. If the eigenvalues are complex, $\sigma \pm i\omega$, the state rotates at rate $\omega$ while its distance grows or shrinks like $e^{\sigma t}$: a spiral.`,
      question: {
        type: "choice",
        prompt: "For ẋ = y, ẏ = −x (an undamped spring with x the position and y the velocity), the trajectories are:",
        options: ["circles around the origin", "spirals into the origin", "straight lines through the origin", "spirals outward"],
        explanation: "x² + y² stays constant (d/dt of it is 2xy − 2yx = 0), so each trajectory is a circle: the eigenvalues are ±i, with no growth or decay.",
      },
    },
    {
      kind: "formal",
      title: "Linear systems, trace–determinant, linearisation",
      body: md`**Linear systems.** For $\dot{\mathbf x} = A\mathbf x$, try $\mathbf x = \mathbf v e^{\lambda t}$: it works when $A\mathbf v = \lambda\mathbf v$. With distinct eigenvalues,
$$\mathbf x(t) = c_1\mathbf v_1 e^{\lambda_1 t} + c_2\mathbf v_2 e^{\lambda_2 t},$$
with $c_1, c_2$ fixed by the initial state. Complex $\lambda = \sigma \pm i\omega$ give real solutions $e^{\sigma t}(\ldots\cos\omega t + \ldots\sin\omega t)$.

**Trace and determinant.** For a 2×2 matrix, $\lambda^2 - \tau\lambda + \Delta = 0$ with $\tau = \operatorname{tr}A$, $\Delta = \det A$:

| Condition | Eigenvalues | Equilibrium |
|---|---|---|
| $\Delta < 0$ | real, opposite signs | saddle (unstable) |
| $\Delta > 0$, $\tau^2 > 4\Delta$ | real, same sign | node: stable if $\tau < 0$ |
| $\Delta > 0$, $\tau^2 < 4\Delta$ | complex | spiral: stable if $\tau < 0$ |
| $\Delta > 0$, $\tau = 0$ | $\pm i\omega$ | centre (closed orbits) |

**Second-order ODEs.** $m\ddot x + c\dot x + kx = 0$ is the system $\dot x = v$, $\dot v = -(k/m)x - (c/m)v$, with $\tau = -c/m$ and $\Delta = k/m$. An underdamped oscillator is a stable spiral; an overdamped one is a stable node.

**Linearisation.** At an equilibrium $\mathbf x^*$ of $\dot{\mathbf x} = \mathbf f(\mathbf x)$, a small displacement obeys $\dot{\boldsymbol\xi} = J\boldsymbol\xi$, where the Jacobian $J_{ij} = \partial f_i/\partial x_j$ is evaluated at $\mathbf x^*$ (see [[partial-derivative|partial derivatives]]). If no eigenvalue of $J$ has zero real part, the nonlinear portrait near $\mathbf x^*$ looks like the linear one (the Hartman–Grobman theorem). Centres are the fragile exception: nonlinear terms may keep the orbits closed or turn them into slow spirals.

**Beyond linear.** Nonlinear systems can also have *limit cycles*: isolated closed orbits that attract (or repel) their neighbours. In the plane, trajectories can't cross, so bounded trajectories end at equilibria or closed orbits; chaos needs at least three dimensions.`,
    },
    {
      kind: "visualize",
      title: "Phase portraits",
      simId: "phase-portrait",
      params: { system: 0, a: -0.5, b: 2, c: -2, d: -0.5 },
      intro: md`Arrows show the direction field and dots drift with it. Click the plane to launch a trajectory (it is integrated forward and backward with RK4). Equilibria are marked with their type, found from the eigenvalues of the Jacobian.`,
      prediction: {
        type: "choice",
        prompt: "A = [[−0.5, 2], [−2, −0.5]]: trace −1, determinant 4.25. What will trajectories do?",
        options: ["Spiral into the origin", "Spiral outward", "Run straight into the origin", "Circle the origin forever"],
        explanation: "τ² − 4Δ = 1 − 17 < 0, so the eigenvalues are complex, −0.5 ± 2i. The negative real part makes the spiral shrink.",
      },
      explore: md`Raise $d$ past $+0.5$: the trace turns positive and the same spiral unwinds outward. Set $b = c = 1$: the determinant goes negative and you get a saddle, with trajectories hugging its two eigenvectors. Then try the nonlinear systems. In the damped pendulum, the hanging position is a stable spiral and the inverted one a saddle; the saddle's incoming trajectories separate swinging from going over the top. Lotka–Volterra orbits close around the coexistence point. In Van der Pol, every trajectory, from inside or outside, settles onto one limit cycle.`,
    },
    {
      kind: "worked",
      title: "Worked example: a damped pendulum, hanging and inverted",
      problem: md`A pendulum obeys $\ddot\theta + c\dot\theta + (g/L)\sin\theta = 0$ with $g/L = 4.0$ s⁻² (so $L \approx 2.45$ m) and $c = 0.4$ s⁻¹. Classify its equilibria and say what happens near each.`,
      steps: [
        { label: "As a system", body: md`With $\omega = \dot\theta$: $\dot\theta = \omega$, $\dot\omega = -4\sin\theta - 0.4\,\omega$. Equilibria need $\omega = 0$ and $\sin\theta = 0$: $\theta = 0$ (hanging) and $\theta = \pi$ (inverted).` },
        { label: "Jacobian", body: md`$J = \begin{pmatrix} 0 & 1 \\ -4\cos\theta & -0.4 \end{pmatrix}$.` },
        { label: "Hanging", body: md`At $\theta = 0$: $\tau = -0.4$, $\Delta = 4$, $\tau^2 - 4\Delta = -15.84 < 0$. So $\lambda = -0.2 \pm 1.990i$: a stable spiral. Swings last $2\pi/1.990 = 3.16$ s, and each one is $e^{-0.2\times3.16} = 0.53$ times the last.` },
        { label: "Inverted", body: md`At $\theta = \pi$: $\cos\pi = -1$, so $\Delta = -4 < 0$: a saddle. $\lambda = \tfrac12(-0.4 \pm\sqrt{0.16 + 16}) = 1.810$ or $-2.210$ s⁻¹. A pendulum balanced upside down falls away along the unstable eigenvector, its error growing $e$-fold every $1/1.810 = 0.55$ s.` },
        { label: "The whole picture", body: md`The saddle's two incoming trajectories (its *stable manifold*) divide the phase plane: start between them and the pendulum swings back and forth; start outside and it goes over the top first. Damping makes every trajectory end at a hanging position.` },
      ],
      takeaway: "Find the equilibria, evaluate the Jacobian at each, and read the local picture from its eigenvalues. Then join the local pictures together.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "odesys-dominant" },
    { kind: "independent", title: "On your own", templateIds: ["odesys-classify", "odesys-spiral", "odesys-lotka", "odesys-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how to solve and classify a linear 2D system, how to linearise a nonlinear one, and what linearisation can and cannot tell you.",
      keyIdeas: ["x = v e^{λt} with Av = λv; general solution is a sum of eigen-solutions", "Complex λ = σ ± iω: rotation at ω, growth or decay at σ", "Trace and determinant classify: Δ < 0 saddle; sign of τ gives stability; τ² − 4Δ gives spiral or node", "Jacobian J = ∂f_i/∂x_j at the equilibrium", "Valid when no eigenvalue has zero real part; centres are fragile", "Limit cycles are nonlinear; trajectories can't cross"],
      modelAnswer: md`A linear system $\dot{\mathbf x} = A\mathbf x$ has solutions $\mathbf v e^{\lambda t}$ along eigenvectors, and the general solution is a combination of them. Complex eigenvalues $\sigma \pm i\omega$ mean rotation at rate $\omega$ with growth or decay $e^{\sigma t}$. In 2D the trace $\tau$ and determinant $\Delta$ classify the origin: $\Delta < 0$ is a saddle; otherwise the sign of $\tau$ gives stability, and $\tau^2 - 4\Delta$ separates spirals (negative) from nodes (positive), with centres at $\tau = 0$. For a nonlinear system, find the equilibria and evaluate the Jacobian $\partial f_i/\partial x_j$ at each: if no eigenvalue has zero real part, the local picture matches the linear one. Purely imaginary eigenvalues are inconclusive, and features such as limit cycles exist only in nonlinear systems. Trajectories never cross, so in the plane bounded motion ends at equilibria or closed orbits.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[aircraft-stability|Aircraft dynamic stability]]: the phugoid and short-period modes are eigenvalue pairs of the linearised longitudinal equations, and their damping and period come straight from $\sigma$ and $\omega$.
- [[feedback-control]] designs a controller to move the eigenvalues (the poles of the [[laplace-transform|transfer function]]) into the left half-plane.
- [[numerical-odes|Time-stepping]] stability depends on the eigenvalues of the Jacobian times the step size; widely spread eigenvalues make a system *stiff*.
- Three coupled ODEs are enough for chaos: Lorenz's 1963 model of convection showed how sensitive dependence on the initial state limits how far ahead weather can be forecast.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["odesys-classify", "odesys-spiral", "odesys-spin-transfer"], count: 3, pass: 2 / 3 },
  ],
};
