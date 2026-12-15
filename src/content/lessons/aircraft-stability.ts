import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "as-margin",
    conceptId: "aircraft-stability",
    kind: "standard",
    difficulty: 2,
    context: "neutral point and static margin",
    generate(rng) {
      const VH = rng.pick([0.4, 0.5, 0.6]);
      const ratio = rng.pick([0.7, 0.8]);
      const de = rng.pick([0.3, 0.4, 0.5]);
      const xcg = rng.pick([0.2, 0.25, 0.3]);
      const xnp = 0.25 + VH * ratio * (1 - de);
      const ans = (xnp - xcg) * 100;
      return {
        prompt: md`An aircraft has tail volume coefficient $V_H = ${VH}$, tail-to-wing lift-slope ratio $a_t/a_w = ${ratio}$ and downwash gradient $d\varepsilon/d\alpha = ${de}$. The wing's aerodynamic centre is at 25% of the mean aerodynamic chord (MAC). Using $x_{np} = 0.25 + V_H\frac{a_t}{a_w}\left(1 - \frac{d\varepsilon}{d\alpha}\right)$, what is the static margin, in % MAC, with the CG at ${+(xcg * 100).toFixed(6)}% MAC?`,
        answerLabel: "Static margin (% MAC) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Static margin $= x_{np} - x_{cg}$.`],
        solution: [md`$x_{np} = 0.25 + ${VH}(${ratio})(${fmt(1 - de, 2)}) = ${fmt(xnp, 4)}$; margin $= ${fmt(xnp, 4)} - ${xcg} = ${fmt(ans / 100, 3)}$, i.e. ${fmt(ans, 3)}% MAC.`, "Typical aircraft fly with 5–20% static margin: positive means stable."],
        misconceptions: [{ value: (0.25 + VH * ratio - xcg) * 100, errorType: "conceptual" as const, message: "Downwash reduces the tail's effectiveness: multiply by (1 − dε/dα)." }],
      };
    },
  },
  {
    id: "as-trim",
    conceptId: "aircraft-stability",
    kind: "standard",
    difficulty: 2,
    context: "trim angle of attack",
    generate(rng) {
      const Cm0 = rng.pick([0.04, 0.06, 0.08]);
      const Cma = rng.pick([-0.6, -0.9, -1.2]);
      const ans = (-Cm0 / Cma) * (180 / Math.PI);
      return {
        prompt: md`An aircraft's pitching-moment curve is $C_m = ${Cm0} ${Cma}\,\alpha$ (α in radians). At what angle of attack, in degrees, is it trimmed ($C_m = 0$)?`,
        answerLabel: "α_trim (°) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$\alpha_{trim} = -C_{m0}/C_{m\alpha}$, then convert radians to degrees.`],
        solution: [md`$\alpha_{trim} = ${Cm0}/${-Cma} = ${fmt(-Cm0 / Cma, 3)}$ rad $= ${fmt(ans, 3)}°$.`, "A stable aircraft needs C_m0 > 0 together with C_mα < 0 to trim at a positive (lifting) angle of attack."],
        misconceptions: [{ value: -Cm0 / Cma, errorType: "unit" as const, message: "Convert radians to degrees." }],
      };
    },
  },
  {
    id: "as-vh",
    conceptId: "aircraft-stability",
    kind: "standard",
    difficulty: 1,
    context: "horizontal tail volume coefficient",
    generate(rng) {
      const lt = rng.pick([4.5, 5, 6]);
      const St = rng.pick([2.5, 3, 3.5]);
      const S = rng.pick([16, 18]);
      const c = rng.pick([1.4, 1.5]);
      const ans = (lt * St) / (S * c);
      return {
        prompt: md`A light aircraft has wing area ${S} m², mean chord ${c} m, horizontal tail area ${St} m², and ${lt} m between the wing's and the tail's aerodynamic centres. What is its tail volume coefficient $V_H = \dfrac{l_tS_t}{S\bar c}$?`,
        answerLabel: "V_H =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: ["A 'volume' because it's an area times a length, divided by another area times a length."],
        solution: [md`$V_H = \dfrac{${lt}\times${St}}{${S}\times${c}} = ${fmt(ans, 3)}$.`, "Typical values are 0.4–0.7 for light aircraft and up to about 1 for airliners."],
        misconceptions: [{ value: St / S, errorType: "conceptual" as const, message: "The tail's moment arm matters too: V_H = l_t S_t /(S c̄)." }],
      };
    },
  },
  {
    id: "as-concept",
    conceptId: "aircraft-stability",
    kind: "conceptual",
    difficulty: 2,
    context: "stability ideas",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "What does static longitudinal stability require of the pitching-moment curve?",
          options: ["dC_m/dα < 0: a nose-up disturbance creates a nose-down moment", "C_m = 0 at all angles", "dC_m/dα > 0", "Zero lift at trim"],
          fb: ["Right: equivalently, the CG must be ahead of the neutral point.", "That's neutral stability: no restoring moment.", "That reinforces any disturbance: unstable.", "Trim must be at the lift needed to fly."],
        },
        {
          prompt: "A pilot loads heavy baggage at the very back, moving the CG behind the neutral point. What happens?",
          options: ["The aircraft becomes statically unstable: pitch disturbances grow and it may be uncontrollable", "It becomes more stable", "Nothing changes in flight", "It just needs more fuel"],
          fb: ["Right: aft-CG loading has caused fatal accidents; weight-and-balance limits exist for this reason.", "Moving the CG aft reduces stability.", "Static margin depends directly on the CG.", "Fuel burn isn't the issue."],
        },
        {
          prompt: "Many modern fighters are designed with negative static margin. How do they fly?",
          options: ["Fly-by-wire computers move the control surfaces many times a second to stabilise them, gaining agility and lower trim drag", "They are always in a dive", "The pilot reacts faster than the instability", "They aren't actually unstable"],
          fb: ["Right: artificial stability (e.g. F-16): the instability makes the aircraft respond quickly to commands.", "They fly normally.", "The divergence is too fast for a human.", "They are genuinely unstable without the computer."],
        },
        {
          prompt: "Static stability alone doesn't guarantee that disturbances die out. What else is needed?",
          options: ["Dynamic stability: enough damping so the oscillation decays (e.g. the short-period mode)", "A heavier aircraft", "A longer runway", "Higher engine thrust"],
          fb: ["Right: a statically stable aircraft can still oscillate with growing amplitude if damping is negative.", "Mass changes the dynamics but isn't the requirement.", "Unrelated.", "Thrust isn't the issue."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Ask which way the moment acts after a disturbance."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "as-cg",
    conceptId: "aircraft-stability",
    kind: "transfer",
    difficulty: 2,
    context: "weight and balance before a flight",
    alsoExercises: ["newtons-laws"],
    generate(rng) {
      const pilot = rng.pick([70, 85, 100]);
      const bag = rng.pick([20, 40, 60]);
      const fuel = rng.pick([60, 100]);
      const items = [
        { m: 750, x: 2.15 },
        { m: pilot, x: 2.0 },
        { m: fuel, x: 2.4 },
        { m: bag, x: 3.2 },
      ];
      const M = items.reduce((s, i) => s + i.m, 0);
      const ans = items.reduce((s, i) => s + i.m * i.x, 0) / M;
      return {
        prompt: md`Before a flight you compute the CG of a light aircraft (distances aft of the datum): empty aircraft 750 kg at 2.15 m, pilot ${pilot} kg at 2.0 m, fuel ${fuel} kg at 2.4 m, baggage ${bag} kg at 3.2 m. Where is the loaded CG?`,
        answerLabel: "x_cg =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.002 },
        hints: [md`$x_{cg} = \dfrac{\sum m_ix_i}{\sum m_i}$: the point about which the weights' moments balance.`],
        solution: [md`$\sum m = ${M}$ kg, $\sum mx = ${fmt(ans * M, 5)}$ kg·m, $x_{cg} = ${fmt(ans, 4)}$ m.`, "The flight manual gives the allowed CG range; aft of it, the static margin is too small."],
        misconceptions: [{ value: items.reduce((s, i) => s + i.x, 0) / 4, errorType: "conceptual" as const, message: "Weight each position by its mass." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "aircraft-stability",
  minutes: 40,
  objective: "Determine longitudinal static stability from the CG and neutral point, find the trim condition, and distinguish static from dynamic stability.",
  stages: [
    {
      kind: "motivation",
      title: "Why a paper dart needs a paperclip on its nose",
      body: md`Fold a paper aeroplane and it tumbles. Add a paperclip to the nose and it glides. Nothing about the wing changed: you moved the centre of gravity. Every aircraft, from a glider to an airliner, must be balanced so that a gust that pitches it nose-up produces a moment that pitches it back. Getting that wrong is unflyable; getting it right with too much margin is sluggish and draggy.`,
    },
    {
      kind: "intuition",
      title: "A weathervane in pitch",
      body: md`A weathervane points into the wind because its tail is far behind the pivot: if it's knocked sideways, the tail feels a force that swings it back. An aircraft's horizontal tail does the same in pitch, about the centre of gravity.

When the angle of attack increases, every lifting surface gains lift. Lift added *behind* the CG pitches the nose down (restoring); lift added *ahead* pitches it up (destabilising). The **neutral point** is the place where the total extra lift effectively acts. If the CG is ahead of it, the aircraft is stable; the distance between them, the **static margin**, measures how strongly.`,
      question: {
        type: "choice",
        prompt: "Moving the CG forward (towards the nose) makes an aircraft:",
        options: ["More stable, but it needs more tail down-force to trim", "Less stable", "Unaffected", "Unstable"],
        explanation: "The static margin grows; the price is extra trim force (and drag), and eventually not enough elevator to raise the nose for landing.",
      },
    },
    {
      kind: "formal",
      title: "Static and dynamic longitudinal stability",
      body: md`**Pitching moment about the CG** (coefficients based on wing area $S$ and mean chord $\bar c$):
$$C_m = C_{m0} + C_{m\alpha}\,\alpha + C_{m\delta}\,\delta_e.$$

**Static stability:** $C_{m\alpha} < 0$. **Trim:** $C_m = 0$, so $\alpha_{trim} = -(C_{m0} + C_{m\delta}\delta_e)/C_{m\alpha}$; trimming at positive lift needs $C_{m0} > 0$ (a tail set at negative incidence provides it).

**Neutral point** for a wing–tail aircraft (positions as fractions of $\bar c$, wing aerodynamic centre at $x_{ac}\approx0.25$):
$$x_{np} = x_{ac} + V_H\frac{a_t}{a_w}\left(1 - \frac{d\varepsilon}{d\alpha}\right),\qquad V_H = \frac{l_tS_t}{S\bar c},$$
$$C_{m\alpha} = -a_w\,(x_{np} - x_{cg}),\qquad\text{static margin} = x_{np} - x_{cg}.$$

**Dynamic stability.** Disturbed, a statically stable aircraft oscillates. The **short-period mode** (a few seconds, mainly angle-of-attack change) behaves like a damped spring,
$$\ddot\alpha + 2\zeta\omega_n\dot\alpha + \omega_n^2\alpha = 0,\qquad\omega_n^2\propto-C_{m\alpha},$$
with damping mostly from the tail. The slow **phugoid** (tens of seconds) trades height for speed. If $C_{m\alpha} > 0$, $\omega_n^2 < 0$: the motion diverges exponentially ([[second-order-odes|second-order ODE]] with a negative stiffness).

**The tail's moment** is a [[cross-product|cross product]]: $\mathbf M = \mathbf r\times\mathbf F$ with $\mathbf r$ from the CG to the tail.`,
    },
    {
      kind: "visualize",
      title: "Moving the centre of gravity",
      simId: "pitch-stability",
      params: { xcg: 0.25, VH: 0.5, de: 0, kick: 4 },
      intro: md`An aircraft with the CG at 25% MAC and the neutral point at 49%. A gust pitches it up by 4°; the response below shows a short, damped oscillation, and the $C_m$ curve on the right slopes downward.`,
      prediction: {
        type: "choice",
        prompt: "Move the CG back to 55% MAC (behind the neutral point). What will the gust response do?",
        options: ["Diverge: the disturbance grows exponentially and the aircraft pitches away", "Oscillate faster but still decay", "Stay exactly the same", "Decay more quickly"],
        explanation: "With the CG behind the neutral point, C_mα > 0: the moment reinforces the disturbance, the 'spring' has negative stiffness, and no trim point exists.",
      },
      explore: md`Bring the CG just ahead of the neutral point: the oscillation gets slow and weakly restoring. Then enlarge the tail ($V_H$): the neutral point moves aft and damping increases. Use the elevator to move the trim angle.`,
    },
    {
      kind: "worked",
      title: "Worked example: how far aft can the CG go?",
      problem: md`A trainer has $V_H = 0.55$, $a_t/a_w = 0.75$, $d\varepsilon/d\alpha = 0.42$, and its designers want at least 8% static margin. What is the aft CG limit? With the CG at 30% MAC and $a_w = 4.9$ /rad, find $C_{m\alpha}$.`,
      steps: [
        { label: "Neutral point", body: md`$x_{np} = 0.25 + 0.55(0.75)(0.58) = 0.25 + 0.239 = 0.489$, i.e. 48.9% MAC.` },
        { label: "Aft limit", body: md`$x_{cg,max} = 0.489 - 0.08 = 0.409$: the CG must stay ahead of about 41% MAC.` },
        { label: "Stiffness at 30% MAC", body: md`Margin $0.489 - 0.30 = 0.189$; $C_{m\alpha} = -4.9\times0.189 = -0.93$ per rad.` },
        { label: "Forward limit", body: md`The forward limit comes from control power instead: there must be enough elevator to reach landing $C_L$ with the CG far forward.` },
      ],
      takeaway: "The neutral point is fixed by the design; the CG range keeps the static margin within limits.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "as-vh" },
    { kind: "independent", title: "On your own", templateIds: ["as-margin", "as-trim", "as-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain the neutral point and static margin, how trim is achieved, and the difference between static and dynamic stability.",
      keyIdeas: ["Static stability: C_mα < 0, restoring moment", "Neutral point: where incremental lift acts; CG must be ahead", "Static margin = x_np − x_cg; tail volume moves x_np aft", "Trim: C_m = 0; C_m0 > 0 needed for positive lift", "Dynamic: short period like a damped oscillator; divergence if C_mα > 0"],
      modelAnswer: md`An aircraft is statically stable in pitch if a nose-up disturbance produces a nose-down moment: $dC_m/d\alpha < 0$. The neutral point is where the extra lift from an angle-of-attack change effectively acts; the horizontal tail moves it aft, by an amount set by the tail volume coefficient and reduced by downwash. The static margin, $x_{np} - x_{cg}$, must be positive. Trim is the angle where $C_m = 0$, adjusted with the elevator; to trim at positive lift a stable aircraft needs $C_{m0} > 0$. Dynamic stability asks whether the resulting motion decays: the short-period mode behaves like a damped oscillator whose stiffness is $-C_{m\alpha}$, so a CG behind the neutral point turns it into an exponential divergence.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The lift slopes $a_w$, $a_t$ come from [[lift-drag-coefficients|finite-wing aerodynamics]].
- Flight-dynamics models are systems of [[second-order-odes|ODEs]] whose [[eigenvalues|eigenvalues]] give the short-period and phugoid modes.
- Tail aerodynamics near stall are a classic [[cfd-workflow|CFD]] validation problem.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["as-vh", "as-margin", "as-cg"], count: 3, pass: 2 / 3 },
  ],
};
