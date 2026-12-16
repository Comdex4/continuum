import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const g = 9.81;
const LN2 = Math.LN2;

/** Short-period approximation: natural frequency and damping ratio. */
function shortPeriod(zaV: number, Ma: number, Mq: number, Mad: number) {
  const w2 = zaV * Mq - Ma;
  const w = Math.sqrt(w2);
  const twoZw = -(Mq + Mad + zaV);
  return { w, z: twoZw / (2 * w), twoZw };
}

export const templates: ProblemTemplate[] = [
  {
    id: "dyn-lanchester",
    conceptId: "dynamic-stability",
    kind: "standard",
    difficulty: 1,
    context: "Lanchester's phugoid period",
    generate(rng) {
      const V0 = rng.pick([25, 40, 60, 120, 230]);
      const ans = (Math.PI * Math.SQRT2 * V0) / g;
      return {
        prompt: md`An aircraft trimmed at ${V0} m/s is disturbed and starts a phugoid. Using Lanchester's approximation (constant angle of attack, thrust balancing drag), what is the period of the oscillation?`,
        answerLabel: "T =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`At constant $C_L$, lift grows as $V^2$; exchanging height for speed at constant energy gives $\omega_p = \sqrt2\,g/V_0$.`, md`$T = 2\pi/\omega_p = \pi\sqrt2\,V_0/g$.`],
        solution: [md`$\omega_p = \sqrt2\times9.81/${V0} = ${fmt((Math.SQRT2 * g) / V0, 4)}$ rad/s.`, md`$T = 2\pi/\omega_p = ${fmt(ans, 4)}$ s, about $0.45\,V_0$ seconds with $V_0$ in m/s.`],
        misconceptions: [
          { value: (2 * Math.PI * V0) / g, errorType: "algebraic" as const, message: "Lift varies as V², so a speed change u gives a lift change 2u/V₀ times the weight: ω = √2·g/V₀, not g/V₀." },
          { value: (Math.PI * V0) / g, errorType: "algebraic" as const, message: "T = 2π/ω with ω = √2·g/V₀, which gives π√2·V₀/g." },
        ],
      };
    },
  },
  {
    id: "dyn-phugoid-half",
    conceptId: "dynamic-stability",
    kind: "standard",
    difficulty: 2,
    context: "how fast a phugoid dies away",
    generate(rng) {
      const V0 = rng.pick([50, 70, 120, 230]);
      const E = rng.pick([8, 12, 17, 20]);
      const wn = (Math.SQRT2 * g) / V0;
      const z = 1 / (Math.SQRT2 * E);
      const ans = LN2 / (z * wn);
      return {
        prompt: md`An aircraft trimmed at ${V0} m/s with $L/D = ${E}$ starts a phugoid. Using the Lanchester model with drag ($\zeta \approx 1/(\sqrt2\,L/D)$), how long does the oscillation take to halve in amplitude?`,
        answerLabel: "t_½ =",
        answer: { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`The envelope decays as $e^{-\zeta\omega_nt}$, so $t_{1/2} = \ln2/(\zeta\omega_n)$.`, md`$\omega_n = \sqrt2\,g/V_0$.`],
        solution: [
          md`$\omega_n = \sqrt2\times9.81/${V0} = ${fmt(wn, 4)}$ rad/s; $\zeta = 1/(\sqrt2\times${E}) = ${fmt(z, 4)}$.`,
          md`$t_{1/2} = 0.693/(${fmt(z, 4)}\times${fmt(wn, 4)}) = ${fmt(ans, 4)}$ s, which simplifies to $\ln2\,(L/D)V_0/g$.`,
          md`That is ${fmt(ans / ((2 * Math.PI) / (wn * Math.sqrt(1 - z * z))), 3)} periods: a clean aircraft's phugoid is barely damped, which is why pilots, or autopilots, damp it themselves.`,
        ],
        misconceptions: [
          { value: LN2 / wn, errorType: "conceptual" as const, message: "The decay rate is ζω_n, not ω_n: a lightly damped mode takes many cycles to fade." },
          { value: ans / Math.SQRT2, errorType: "algebraic" as const, message: "ζ ≈ 1/(√2·L/D), not 1/(L/D)." },
          { value: 1 / (z * wn), errorType: "conceptual" as const, message: "1/(ζω_n) is the time for the amplitude to fall to 1/e. To halve it takes ln 2 times that." },
        ],
      };
    },
  },
  {
    id: "dyn-modes",
    conceptId: "dynamic-stability",
    kind: "standard",
    difficulty: 2,
    context: "reading a mode from its eigenvalues",
    generate(rng) {
      const phug = rng.pick([true, false]);
      const sig = phug ? rng.pick([-0.005, -0.01, -0.02]) : rng.pick([-1, -1.5, -2.5]);
      const wd = phug ? rng.pick([0.06, 0.08, 0.12]) : rng.pick([2, 3, 4]);
      const ask = rng.pick(["zeta", "period", "half"] as const);
      const wn = Math.hypot(sig, wd);
      const z = -sig / wn;
      const ans = ask === "zeta" ? z : ask === "period" ? (2 * Math.PI) / wd : LN2 / -sig;
      const what = ask === "zeta" ? "its damping ratio" : ask === "period" ? "the period of the oscillation" : "the time for the oscillation to halve";
      const misconceptions =
        ask === "zeta"
          ? [{ value: -sig / wd, errorType: "algebraic" as const, message: "ζ = −σ/ω_n with ω_n = √(σ² + ω_d²), not −σ/ω_d." }]
          : ask === "period"
            ? [{ value: 1 / wd, errorType: "algebraic" as const, message: "ω_d is in rad/s: the period is 2π/ω_d." }]
            : [
                { value: 1 / -sig, errorType: "conceptual" as const, message: "1/|σ| is the time to fall to 1/e of the amplitude; halving takes ln 2/|σ|." },
                { value: LN2 / wd, errorType: "conceptual" as const, message: "The real part σ sets the decay; the imaginary part sets the oscillation." },
              ];
      return {
        prompt: md`A linearised longitudinal model of an aircraft has the eigenvalue pair $\lambda = ${sig} \pm ${wd}i$ s⁻¹ (the ${phug ? "phugoid" : "short-period mode"}). What is ${what}?`,
        answerLabel: ask === "zeta" ? "ζ =" : ask === "period" ? "T =" : "t_½ =",
        answer: ask === "zeta" ? { type: "numeric", value: ans, relTol: 0.01 } : { type: "numeric", value: ans, unit: "s", relTol: 0.01 },
        hints: [md`A pair $\lambda = \sigma \pm i\omega_d$ means a response $e^{\sigma t}\cos\omega_dt$, with $\sigma = -\zeta\omega_n$ and $\omega_d = \omega_n\sqrt{1 - \zeta^2}$.`],
        solution: [
          md`$\omega_n = |\lambda| = \sqrt{${sig}^2 + ${wd}^2} = ${fmt(wn, 4)}$ rad/s, $\zeta = -\sigma/\omega_n = ${fmt(z, 4)}$.`,
          md`Period $2\pi/\omega_d = ${fmt((2 * Math.PI) / wd, 4)}$ s; time to half amplitude $\ln2/|\sigma| = ${fmt(LN2 / -sig, 4)}$ s.`,
          md`So the answer is $${fmt(ans, 4)}$${ask === "zeta" ? "" : " s"}. A positive real part would mean the oscillation grows: dynamic instability.`,
        ],
        misconceptions,
      };
    },
  },
  {
    id: "dyn-short",
    conceptId: "dynamic-stability",
    kind: "standard",
    difficulty: 3,
    context: "short-period frequency and damping",
    generate(rng) {
      const zaV = rng.pick([-1.5, -2, -2.5]);
      const Ma = rng.pick([-6, -9, -12]);
      const Mq = rng.pick([-1.5, -2, -3]);
      const Mad = rng.pick([-0.6, -1]);
      const askW = rng.pick([false, true]);
      const sp = shortPeriod(zaV, Ma, Mq, Mad);
      const ans = askW ? sp.w : sp.z;
      return {
        prompt: md`A light aircraft's stability derivatives are $Z_\alpha/V_0 = ${zaV}$ s⁻¹, $M_\alpha = ${Ma}$ s⁻², $M_q = ${Mq}$ s⁻¹ and $M_{\dot\alpha} = ${Mad}$ s⁻¹. Using the short-period approximation, what is the mode's ${askW ? "natural frequency (in rad/s)" : "damping ratio"}?`,
        answerLabel: askW ? "ω_sp =" : "ζ_sp =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`At constant speed: $s^2 - (M_q + M_{\dot\alpha} + Z_\alpha/V_0)\,s + \big(\tfrac{Z_\alpha}{V_0}M_q - M_\alpha\big) = 0$.`,
          md`So $\omega_{sp}^2 = \tfrac{Z_\alpha}{V_0}M_q - M_\alpha$ and $2\zeta_{sp}\omega_{sp} = -(M_q + M_{\dot\alpha} + Z_\alpha/V_0)$.`,
        ],
        solution: [
          md`$\omega_{sp}^2 = (${zaV})(${Mq}) - (${Ma}) = ${fmt(sp.w * sp.w, 4)}$ s⁻², $\omega_{sp} = ${fmt(sp.w, 4)}$ rad/s.`,
          md`$2\zeta\omega = ${fmt(sp.twoZw, 4)}$ s⁻¹, so $\zeta_{sp} = ${fmt(sp.twoZw, 4)}/(2\times${fmt(sp.w, 4)}) = ${fmt(sp.z, 4)}$.`,
          md`Damped period $2\pi/(\omega\sqrt{1 - \zeta^2}) = ${fmt((2 * Math.PI) / (sp.w * Math.sqrt(1 - sp.z * sp.z)), 3)}$ s: a quick, well-damped nod, as pilots like it.`,
        ],
        misconceptions: askW
          ? [{ value: Math.sqrt(-Ma), errorType: "assumption" as const, message: "Pitch damping and lift both stiffen the mode: ω² = (Z_α/V₀)M_q − M_α, not just −M_α." }]
          : [
              { value: sp.twoZw / (2 * Math.sqrt(-Ma)), errorType: "assumption" as const, message: "Use the full ω_sp² = (Z_α/V₀)M_q − M_α when dividing." },
              { value: -(Mq + zaV) / (2 * sp.w), errorType: "conceptual" as const, message: "The α-dot derivative (the tail's delayed downwash) adds damping too: include M_α̇." },
            ],
      };
    },
  },
  {
    id: "dyn-eigen",
    conceptId: "dynamic-stability",
    kind: "standard",
    difficulty: 3,
    context: "damping from the phugoid's state matrix",
    alsoExercises: ["eigenvalues"],
    generate(rng) {
      const V0 = rng.pick([30, 40, 60]);
      const E = rng.pick([8, 10, 14]);
      const a = Number(((2 * g) / (V0 * E)).toPrecision(3));
      const b = Number(((2 * g) / (V0 * V0)).toPrecision(3));
      const det = g * b;
      const wn = Math.sqrt(det);
      const ans = a / (2 * wn);
      return {
        prompt: md`A glider's linearised phugoid, with speed perturbation $u$ (m/s) and flight-path angle $\gamma$ (rad), obeys
$$\frac{d}{dt}\begin{pmatrix}u\\ \gamma\end{pmatrix} = \begin{pmatrix}-${a} & -9.81\\ ${b} & 0\end{pmatrix}\begin{pmatrix}u\\ \gamma\end{pmatrix}.$$
What is the damping ratio of the oscillation?`,
        answerLabel: "ζ =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`For a 2×2 matrix the characteristic equation is $\lambda^2 - (\text{tr}A)\lambda + \det A = 0$.`, md`Compare with $\lambda^2 + 2\zeta\omega_n\lambda + \omega_n^2$: $\omega_n = \sqrt{\det A}$, $\zeta = -\text{tr}A/(2\omega_n)$.`],
        solution: [
          md`$\det A = 0 - (-9.81)(${b}) = ${fmt(det, 4)}$ s⁻², so $\omega_n = ${fmt(wn, 4)}$ rad/s (period $${fmt((2 * Math.PI) / wn, 3)}$ s).`,
          md`$\text{tr}A = -${a}$, so $\zeta = ${a}/(2\times${fmt(wn, 4)}) = ${fmt(ans, 4)}$.`,
          md`These entries are Lanchester's: $2g/V_0^2$ and $2g/(V_0\,L/D)$, here with $V_0 \approx ${V0}$ m/s and $L/D \approx ${E}$, so $\zeta \approx 1/(\sqrt2\,L/D) = ${fmt(1 / (Math.SQRT2 * E), 3)}$.`,
        ],
        misconceptions: [
          { value: a / (2 * Math.sqrt(b)), errorType: "algebraic" as const, message: "ω_n² is the determinant, 9.81 × the lower-left entry, not the entry alone." },
          { value: a / wn, errorType: "algebraic" as const, message: "The trace equals −2ζω_n: divide by 2ω_n." },
        ],
      };
    },
  },
  {
    id: "dyn-concept",
    conceptId: "dynamic-stability",
    kind: "conceptual",
    difficulty: 2,
    context: "longitudinal modes",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "During a phugoid oscillation, which quantity stays nearly constant?",
          options: ["The angle of attack", "The airspeed", "The altitude", "The pitch attitude"],
          fb: ["Right. The short period has long since settled, so the aircraft keeps its trimmed α while speed, height and pitch attitude swing.", "Speed changes by the most in a phugoid.", "Height is exchanged with speed.", "The nose rises and falls with the flight path."],
        },
        {
          prompt: "Why does an aircraft with a higher L/D have a more lightly damped phugoid?",
          options: ["Drag is what drains energy from the height–speed exchange; less drag means less damping, ζ ≈ 1/(√2·L/D)", "It is heavier", "A higher L/D means more static stability", "The short period interferes more"],
          fb: ["Right. Lanchester's frictionless phugoid never decays; drag supplies the damping.", "Weight doesn't appear in ζ ≈ 1/(√2·L/D).", "Static stability is set by the CG and neutral point.", "The two modes are well separated in frequency."],
        },
        {
          prompt: "Moving the CG aft toward the neutral point mainly changes which mode?",
          options: ["The short period: its frequency falls as C_mα → 0, and beyond the neutral point it becomes a divergence", "The phugoid period", "Neither: the CG only affects trim", "Both modes equally"],
          fb: ["Right. M_α is the short period's stiffness; the phugoid depends mainly on speed and L/D.", "The phugoid is almost independent of the static margin while it is positive.", "The CG sets C_mα, the stiffness of the short period.", "The short period is far more sensitive."],
        },
        {
          prompt: "A fast jet and a slow light aircraft are both disturbed. Whose phugoid has the longer period?",
          options: ["The fast jet's: T ≈ π√2·V₀/g grows in proportion to speed", "The light aircraft's", "They are equal", "It depends only on weight"],
          fb: ["Right. At 230 m/s the period is about 104 s; at 50 m/s about 23 s.", "Slower aircraft have shorter phugoids.", "The period scales with speed.", "Weight drops out of Lanchester's result."],
        },
        {
          prompt: "A mode of the linearised flight dynamics has eigenvalues 0.02 ± 0.3i s⁻¹. What does the aircraft do?",
          options: ["Oscillates with growing amplitude: it is dynamically unstable", "Oscillates and decays", "Diverges without oscillating", "Stays exactly where it is disturbed to"],
          fb: ["Right. A positive real part means e^(0.02t) growth: doubling every ln 2/0.02 ≈ 35 s.", "Decay needs a negative real part.", "The imaginary part means it oscillates.", "Only a zero eigenvalue gives neutral behaviour."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["The short period is a fast angle-of-attack oscillation at constant speed; the phugoid a slow speed–height exchange at constant angle of attack."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "dyn-sas",
    conceptId: "dynamic-stability",
    kind: "transfer",
    difficulty: 4,
    context: "a pitch damper for a poorly damped short period",
    alsoExercises: ["feedback-control"],
    generate(rng) {
      const zaV = rng.pick([-1, -1.2, -1.5]);
      const Ma = rng.pick([-12, -16, -20]);
      const Mq = rng.pick([-0.8, -1]);
      const Mad = rng.pick([-0.3, -0.4]);
      const Mde = rng.pick([-15, -20, -25]);
      const K = rng.pick([0.1, 0.15, 0.2]);
      const before = shortPeriod(zaV, Ma, Mq, Mad);
      const Mq2 = Mq + Mde * K;
      const after = shortPeriod(zaV, Ma, Mq2, Mad);
      const ans = after.z;
      return {
        prompt: md`At high altitude a jet's short period is poorly damped: $Z_\alpha/V_0 = ${zaV}$ s⁻¹, $M_\alpha = ${Ma}$ s⁻², $M_q = ${Mq}$ s⁻¹, $M_{\dot\alpha} = ${Mad}$ s⁻¹. A pitch damper feeds back pitch rate to the elevator, $\delta_e = ${K}\,q$ (rad per rad/s), and the elevator's control power is $M_{\delta_e} = ${Mde}$ s⁻². What damping ratio does the short period have with the damper on?`,
        answerLabel: "ζ_sp =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`The feedback adds a pitching acceleration $M_{\delta_e}\delta_e = M_{\delta_e}K\,q$: it acts exactly like extra pitch damping, $M_q' = M_q + M_{\delta_e}K$.`,
          md`Then use the short-period approximation with $M_q'$, recomputing both $\omega_{sp}$ and $\zeta_{sp}$.`,
        ],
        solution: [
          md`Without the damper: $\omega = ${fmt(before.w, 4)}$ rad/s, $\zeta = ${fmt(before.z, 3)}$.`,
          md`$M_q' = ${Mq} + (${Mde})(${K}) = ${fmt(Mq2, 4)}$ s⁻¹.`,
          md`$\omega' = \sqrt{(${zaV})(${fmt(Mq2, 4)}) - (${Ma})} = ${fmt(after.w, 4)}$ rad/s; $2\zeta'\omega' = ${fmt(after.twoZw, 4)}$, so $\zeta' = ${fmt(ans, 4)}$.`,
          "This is a stability augmentation system: feedback (here proportional on rate, the derivative of attitude) changes the closed-loop poles the pilot feels.",
        ],
        misconceptions: [
          { value: before.z, errorType: "conceptual" as const, message: "That is the damping without the damper. The feedback adds M_δe·K to M_q." },
          { value: after.twoZw / (2 * before.w), errorType: "strategy" as const, message: "M_q also appears in ω_sp² = (Z_α/V₀)M_q − M_α: recompute the frequency too." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "dynamic-stability",
  minutes: 50,
  objective: "Describe an aircraft's phugoid and short-period modes, estimate their periods and damping from Lanchester's model and the short-period approximation, and read frequency, damping and time to half amplitude from eigenvalues.",
  stages: [
    {
      kind: "motivation",
      title: "Let go of the stick",
      body: md`Trim an aircraft, nudge the stick and let go. Within a second or two the nose bobs and settles: the **short-period mode**. Then, more slowly, something else starts: the aircraft climbs a little and slows, noses over and dives, speeds up and climbs again, a roller-coaster with a period of half a minute or more: the **phugoid**. [[aircraft-stability|Static stability]] only said the aircraft tends back toward trim; how it gets there, how fast and how many overshoots it makes is dynamic stability. Flight-control designers specify both modes, and pilots judge an aircraft by them.`,
    },
    {
      kind: "intuition",
      title: "A pendulum made of energy",
      body: md`Frederick Lanchester explained the phugoid in 1908. Suppose the aircraft holds its angle of attack, so its lift coefficient is fixed. Lift then grows with the square of speed. Fly a little faster than trim and lift exceeds weight: the path curves upward. Climbing trades speed for height, until lift falls below weight and the path curves down; diving trades the height back for speed. Kinetic and potential energy slosh back and forth like a pendulum's, at nearly constant total energy. Only drag removes energy, so a clean aircraft's phugoid dies away very slowly.

The short period is different: a fast pitching oscillation at almost constant speed. Static stability is the spring (a nose-up disturbance makes a nose-down moment) and the tail, swinging up and down through the air, is the damper. It is a [[second-order-odes|damped oscillator]] in angle of attack.`,
      question: {
        type: "choice",
        prompt: "Lanchester's phugoid period is T = π√2·V₀/g. If an aircraft's trim speed doubles, its phugoid period:",
        options: ["Doubles", "Halves", "Grows by √2", "Stays the same"],
        explanation: "The period is proportional to speed: about 0.45 s per m/s. A 50 m/s light aircraft swings every 23 s, a 230 m/s airliner every 104 s.",
      },
    },
    {
      kind: "formal",
      title: "Two modes from one linear system",
      body: md`**Linearised longitudinal dynamics.** Small perturbations in speed $u$, angle of attack $\alpha$, pitch rate $q$ and pitch angle $\theta$ obey $\dot{\mathbf x} = A\mathbf x$. Its four [[eigenvalues]] usually form two complex pairs,
$$(s^2 + 2\zeta_p\omega_ps + \omega_p^2)(s^2 + 2\zeta_{sp}\omega_{sp}s + \omega_{sp}^2) = 0,$$
a slow, lightly damped phugoid and a fast, well-damped short period. A pair $\lambda = \sigma \pm i\omega_d$ gives a response $e^{\sigma t}\cos\omega_dt$:
$$\omega_n = |\lambda|,\quad \zeta = -\frac{\sigma}{\omega_n},\quad T_d = \frac{2\pi}{\omega_d},\quad t_{1/2} = \frac{\ln2}{\zeta\omega_n}.$$
Any eigenvalue with $\sigma > 0$ means instability (time to double $\ln2/\sigma$).

**Phugoid (Lanchester).** At constant $\alpha$ with thrust balancing drag, $\dot u = -g\gamma - \dfrac{2g}{V_0(L/D)}u$ and $V_0\dot\gamma = \dfrac{2g}{V_0}u$, so
$$\omega_p = \frac{\sqrt2\,g}{V_0},\qquad T_p = \frac{\pi\sqrt2\,V_0}{g} \approx 0.45\,V_0\ \text{s},\qquad \zeta_p \approx \frac{1}{\sqrt2\,(L/D)}.$$
The height swing is about $V_0\Delta V/g$ for a speed swing $\Delta V$.

**Short period.** At constant speed, with $Z_\alpha$ the vertical force and $M_\alpha$, $M_q$, $M_{\dot\alpha}$ the pitching accelerations per unit $\alpha$, $q$ and $\dot\alpha$:
$$\omega_{sp}^2 = \frac{Z_\alpha}{V_0}M_q - M_\alpha,\qquad 2\zeta_{sp}\omega_{sp} = -\Big(M_q + M_{\dot\alpha} + \frac{Z_\alpha}{V_0}\Big).$$
$M_\alpha = (qS\bar c/I_y)\,C_{m\alpha}$ is the static stability from [[aircraft-stability]]: moving the CG aft weakens it and the short period slows, then diverges once the CG passes the neutral point.

**Requirements.** Military flying-qualities specifications ask for a phugoid damping ratio of at least 0.04 for the best rating, and a short-period damping ratio roughly between 0.3 and 2 depending on the flight phase. Too little damping in the short period invites pilot-induced oscillation; too much makes the aircraft feel sluggish.`,
    },
    {
      kind: "visualize",
      title: "A phugoid, simulated",
      simId: "phugoid",
      params: { V0: 50, LD: 10, dv: 10 },
      intro: md`The full nonlinear point-mass equations at constant angle of attack and constant thrust, integrated numerically. Left: the flight path. Right: the speed history with Lanchester's linear prediction (period and decay envelope) overlaid.`,
      prediction: {
        type: "choice",
        prompt: "At 50 m/s the phugoid period is about 23 s. Raise the trim speed to 100 m/s. What will the period be?",
        options: ["About 45 s", "About 23 s", "About 11 s", "About 32 s"],
        explanation: "T = π√2·V₀/g is proportional to V₀: doubling speed doubles the period, to about 45 s.",
      },
      explore: md`Raise $L/D$: the swings take longer and longer to fade, just as $\zeta \approx 1/(\sqrt2\,L/D)$ says. Lower it to 5 and the phugoid dies in a couple of cycles. Increase the initial speed disturbance: for small kicks the simulation and Lanchester agree almost exactly; for large ones the path becomes visibly lopsided (sharper pull-ups, flatter dives) and the linear theory starts to drift. Notice how large the height swing gets for a fast aircraft: hundreds of metres from a few percent of speed.`,
    },
    {
      kind: "worked",
      title: "Worked example: an airliner's phugoid and a light aircraft's short period",
      problem: md`(a) An airliner cruises at 230 m/s with $L/D = 17$. Estimate its phugoid period, damping ratio and time to half amplitude. (b) A light aircraft has $Z_\alpha/V_0 = -2.0$ s⁻¹, $M_\alpha = -9.0$ s⁻², $M_q = -2.0$ s⁻¹ and $M_{\dot\alpha} = -1.0$ s⁻¹. Find its short-period frequency, damping ratio and period.`,
      steps: [
        { label: "Phugoid period", body: md`$\omega_p = \sqrt2\times9.81/230 = 0.0603$ rad/s, $T_p = 2\pi/\omega_p = 104$ s.` },
        { label: "Phugoid damping", body: md`$\zeta_p = 1/(\sqrt2\times17) = 0.042$, so $t_{1/2} = 0.693/(0.042\times0.0603) = 276$ s: about two and a half cycles to halve. Barely above the 0.04 that flying-qualities specifications ask for, typical of clean jets; the autopilot does the rest.` },
        { label: "Short-period frequency", body: md`$\omega_{sp}^2 = (-2.0)(-2.0) - (-9.0) = 13.0$ s⁻², $\omega_{sp} = 3.61$ rad/s.` },
        { label: "Short-period damping", body: md`$2\zeta\omega = 2.0 + 1.0 + 2.0 = 5.0$ s⁻¹, $\zeta_{sp} = 5.0/(2\times3.61) = 0.69$. Damped period $2\pi/(3.61\sqrt{1 - 0.69^2}) = 2.4$ s, halving in $0.693/2.5 = 0.28$ s: one quick, nearly dead-beat nod.` },
      ],
      takeaway: "The two modes are usually separated by a factor of ten or more in frequency, so each can be approximated alone: the phugoid at constant angle of attack, the short period at constant speed.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "dyn-lanchester" },
    { kind: "independent", title: "On your own", templateIds: ["dyn-phugoid-half", "dyn-modes", "dyn-short", "dyn-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Describe the two longitudinal modes of an aircraft, explain the physics of each, give Lanchester's phugoid results, and explain how eigenvalues give a mode's period and damping.",
      keyIdeas: ["Linearised dynamics ẋ = Ax; eigenvalue pairs are modes", "σ ± iω_d: ζ = −σ/|λ|, T = 2π/ω_d, t½ = ln 2/|σ|", "Phugoid: speed–height exchange at constant α", "ω_p = √2·g/V₀, T ≈ 0.45 V₀ s, ζ ≈ 1/(√2·L/D)", "Short period: fast α oscillation at constant speed; M_α spring, M_q damper", "Requirements on damping; aft CG destabilises the short period"],
      modelAnswer: md`Linearising the longitudinal equations about trim gives $\dot{\mathbf x} = A\mathbf x$, whose eigenvalues usually form two complex pairs. Each pair $\sigma \pm i\omega_d$ is a mode with natural frequency $|\lambda|$, damping ratio $-\sigma/|\lambda|$, period $2\pi/\omega_d$ and time to half amplitude $\ln2/|\sigma|$; a positive real part means instability. The phugoid is a slow exchange of kinetic and potential energy at nearly constant angle of attack: Lanchester's model gives $\omega_p = \sqrt2\,g/V_0$, a period of about $0.45\,V_0$ seconds, and with drag a damping ratio of about $1/(\sqrt2\,L/D)$, so clean aircraft have lightly damped phugoids. The short period is a fast oscillation in angle of attack and pitch rate at nearly constant speed: the static stability derivative $M_\alpha$ acts as the spring and the pitch damping $M_q + M_{\dot\alpha}$ (mostly from the tail) with the lift slope as the damper, $\omega_{sp}^2 = (Z_\alpha/V_0)M_q - M_\alpha$. Moving the CG aft weakens the spring until the mode diverges. Flying-qualities specifications set minimum damping for both modes, and stability augmentation adds damping by feedback when the airframe alone has too little.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The lateral–directional motion has its own three modes: a fast roll subsidence, a slow spiral mode that may diverge gently, and the Dutch roll, a coupled yawing and rolling oscillation that yaw dampers suppress on swept-wing jets.
- Stability augmentation and fly-by-wire systems use [[feedback-control|feedback]] to move these eigenvalues where pilots want them, and let designers fly with relaxed static stability for less trim drag.
- Autopilot altitude- and speed-hold loops are designed around the phugoid; a pilot holding pitch attitude suppresses it almost without noticing.
- The same eigenvalue reading applies to any linear model: in [[laplace-transform|transfer-function]] language, the modes are the poles.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["dyn-phugoid-half", "dyn-eigen", "dyn-short", "dyn-sas"], count: 3, pass: 2 / 3 },
  ],
};
