import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { isenP, normalShock, maxDeflection, thetaFromBeta } from "@/components/sims/gas";
import { DEG, shockAngle, obliqueState, prandtlMeyer, machFromNu, diamondAerofoil, ackeret } from "@/components/sims/gasdyn";

const md = String.raw;
const G = 1.4;

export const templates: ProblemTemplate[] = [
  {
    id: "os-beta-from-theta",
    conceptId: "oblique-shocks-expansion",
    kind: "standard",
    difficulty: 3,
    context: "weak shock angle on a wedge from the θ–β–M relation",
    alsoExercises: ["root-finding"],
    generate(rng) {
      const M = rng.pick([1.8, 2, 2.5, 3, 4]);
      const th = rng.pick([5, 8, 10, 12, 15]);
      const b = shockAngle(M, th * DEG)!;
      const bs = shockAngle(M, th * DEG, true)!;
      const mu = Math.asin(1 / M);
      const ans = b / DEG;
      return {
        prompt: md`A Mach ${M} stream of air meets a wedge whose surface turns the flow through ${th}°. An attached oblique shock forms at the nose. What angle does the (weak) shock make with the free stream?`,
        answerLabel: "β =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.005 },
        hints: [
          md`The θ–β–M relation: $\tan\theta = 2\cot\beta\,\dfrac{M_1^2\sin^2\beta - 1}{M_1^2(\gamma + \cos2\beta) + 2}$.`,
          md`It has no closed-form inverse. Bracket the weak root between the Mach angle $\mu = \arcsin(1/M_1) = ${fmt(mu / DEG, 4)}°$ and the angle of maximum deflection, then bisect.`,
        ],
        solution: [
          md`Search $\beta$ upward from $\mu = ${fmt(mu / DEG, 4)}°$, where $\theta = 0$. The deflection rises to its maximum, $\theta_{max} = ${fmt(maxDeflection(M).theta / DEG, 4)}°$, then falls back to 0 at $\beta = 90°$.`,
          md`Bisection on the rising part gives $\beta = ${fmt(ans, 4)}°$. Check: $\theta(\beta = ${fmt(ans, 4)}°) = ${fmt(thetaFromBeta(M, b) / DEG, 4)}°$.`,
          md`The other root, $\beta = ${fmt(bs / DEG, 4)}°$, is the strong shock; on a sharp wedge in open flow the weak one is what forms.`,
        ],
        misconceptions: [
          { value: bs / DEG, errorType: "conceptual" as const, message: "That is the strong-shock root. Attached shocks on wedges and ramps take the weak solution unless a high downstream pressure forces the strong one." },
          { value: mu / DEG, errorType: "conceptual" as const, message: "That is the Mach angle, the limit of an infinitely weak wave. A finite deflection needs a steeper shock." },
          { value: th, errorType: "conceptual" as const, message: "The shock angle β is measured from the free stream and is always larger than the deflection θ." },
        ],
      };
    },
  },
  {
    id: "os-theta-from-beta",
    conceptId: "oblique-shocks-expansion",
    kind: "standard",
    difficulty: 2,
    context: "deflection from a measured shock angle",
    generate(rng) {
      const M = rng.pick([2, 2.5, 3, 3.5]);
      const mu = Math.asin(1 / M) / DEG;
      const beta = Math.round(mu + rng.pick([6, 9, 12, 15]));
      const th = thetaFromBeta(M, beta * DEG);
      const ans = th / DEG;
      const Mn = M * Math.sin(beta * DEG);
      return {
        prompt: md`A schlieren photograph of a Mach ${M} air stream over a ramp shows an attached oblique shock at ${beta}° to the oncoming flow. Through what angle does the ramp turn the flow?`,
        answerLabel: "θ =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [
          md`Given $\beta$, the θ–β–M relation gives $\theta$ directly: $\tan\theta = 2\cot\beta\,\dfrac{M_1^2\sin^2\beta - 1}{M_1^2(\gamma + \cos2\beta) + 2}$.`,
          md`Equivalently: the normal component $M_{n1} = M_1\sin\beta$ crosses a normal shock, and the tangential velocity is unchanged.`,
        ],
        solution: [
          md`$M_1^2\sin^2\beta - 1 = ${fmt(Mn * Mn - 1, 4)}$ and $M_1^2(\gamma + \cos2\beta) + 2 = ${fmt(M * M * (G + Math.cos(2 * beta * DEG)) + 2, 4)}$, with $2\cot\beta = ${fmt(2 / Math.tan(beta * DEG), 4)}$.`,
          md`$\tan\theta = ${fmt(Math.tan(th), 4)}$, so $\theta = ${fmt(ans, 4)}°$.`,
          md`The normal Mach number $M_1\sin\beta = ${fmt(Mn, 4)}$ is what the shock "sees": a weak normal shock, so a small loss of stagnation pressure.`,
        ],
        misconceptions: [
          { value: beta, errorType: "conceptual" as const, message: "The shock angle and the flow deflection are different: the flow turns through θ, which is less than β." },
          { value: beta - mu, errorType: "assumption" as const, message: "θ is not β − μ. Use the θ–β–M relation, which comes from the normal-shock jump in the velocity component across the shock." },
        ],
      };
    },
  },
  {
    id: "os-downstream-mach",
    conceptId: "oblique-shocks-expansion",
    kind: "standard",
    difficulty: 3,
    context: "Mach number behind an oblique shock",
    alsoExercises: ["shock-waves"],
    generate(rng) {
      const M = rng.pick([2, 2.5, 3, 4]);
      const th = rng.pick([6, 10, 14]);
      const b = shockAngle(M, th * DEG)!;
      const st = obliqueState(M, b, th * DEG);
      const Mn2 = normalShock(M * Math.sin(b)).M2;
      const ans = st.M2;
      return {
        prompt: md`A Mach ${M} air stream is turned through ${th}° by a wedge; the weak oblique shock stands at $\beta = ${fmt(b / DEG, 4)}°$. What is the Mach number behind the shock?`,
        answerLabel: "M₂ =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Only the normal component crosses a shock: $M_{n1} = M_1\sin\beta$, and the normal-shock relation gives $M_{n2}$.`,
          md`Behind the shock the flow is parallel to the wedge, at $\beta - \theta$ to the shock, so $M_2 = M_{n2}/\sin(\beta - \theta)$.`,
        ],
        solution: [
          md`$M_{n1} = ${M}\sin${fmt(b / DEG, 4)}° = ${fmt(M * Math.sin(b), 4)}$.`,
          md`Normal shock: $M_{n2}^2 = \dfrac{1 + 0.2M_{n1}^2}{1.4M_{n1}^2 - 0.2}$, so $M_{n2} = ${fmt(Mn2, 4)}$.`,
          md`$M_2 = ${fmt(Mn2, 4)}/\sin(${fmt(b / DEG, 4)}° - ${th}°) = ${fmt(ans, 4)}$: still supersonic, as behind every weak oblique shock except very close to $\theta_{max}$.`,
        ],
        misconceptions: [
          { value: Mn2, errorType: "conceptual" as const, message: "That is only the normal component behind the shock. Divide by sin(β − θ) to include the unchanged tangential component." },
          { value: normalShock(M).M2, errorType: "conceptual" as const, message: "That is the Mach number behind a normal shock at M₁. An oblique shock only processes the normal component M₁ sin β." },
        ],
      };
    },
  },
  {
    id: "os-prandtl-meyer",
    conceptId: "oblique-shocks-expansion",
    kind: "standard",
    difficulty: 2,
    context: "Mach number after an expansion corner",
    alsoExercises: ["root-finding"],
    generate(rng) {
      const M1 = rng.pick([1.5, 2, 2.5, 3]);
      const turn = rng.pick([5, 10, 15, 20]);
      const nu1 = prandtlMeyer(M1) / DEG;
      const ans = machFromNu((nu1 + turn) * DEG);
      const wrong = nu1 > turn ? machFromNu((nu1 - turn) * DEG) : NaN;
      return {
        prompt: md`A Mach ${M1} stream of air flows round a convex corner that turns it ${turn}° away from its original direction. What is the Mach number after the expansion fan?`,
        answerLabel: "M₂ =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [
          md`Through an expansion fan $\nu(M_2) = \nu(M_1) + \theta$, with $\nu(M) = \sqrt{\tfrac{\gamma+1}{\gamma-1}}\arctan\sqrt{\tfrac{\gamma-1}{\gamma+1}(M^2-1)} - \arctan\sqrt{M^2-1}$.`,
          md`$\nu(${M1}) = ${fmt(nu1, 4)}°$. Then invert $\nu$ by bisection or a table.`,
        ],
        solution: [
          md`$\nu(${M1}) = ${fmt(nu1, 4)}°$ (with $\sqrt{6} = 2.449$ for $\gamma = 1.4$).`,
          md`$\nu(M_2) = ${fmt(nu1, 4)}° + ${turn}° = ${fmt(nu1 + turn, 4)}°$.`,
          md`Inverting: $M_2 = ${fmt(ans, 4)}$. The expansion is isentropic, so $p_2/p_1 = (p/p_0)_2/(p/p_0)_1 = ${fmt(isenP(ans) / isenP(M1), 4)}$.`,
        ],
        misconceptions: [
          ...(Number.isFinite(wrong) ? [{ value: wrong, errorType: "sign" as const, message: "Turning away from the flow is an expansion: ν increases by θ, so the Mach number rises." }] : []),
          { value: M1, errorType: "conceptual" as const, message: "Turning a supersonic stream always changes its Mach number: away from itself it expands and speeds up." },
        ],
      };
    },
  },
  {
    id: "os-flat-plate",
    conceptId: "oblique-shocks-expansion",
    kind: "standard",
    difficulty: 4,
    context: "lift of a flat plate by shock–expansion theory",
    alsoExercises: ["lift-drag-coefficients"],
    generate(rng) {
      const M = rng.pick([1.6, 2, 2.5, 3]);
      const a = rng.pick([3, 5, 8]);
      const r = diamondAerofoil(M, a * DEG, 0)!;
      const ak = ackeret(M, a * DEG, 0);
      const ans = r.cl;
      const q = (G / 2) * M * M;
      const mis = [
        { value: (r.lf.p - 1) / q, errorType: "conceptual" as const, message: "The upper surface contributes too: its expansion fan drops the pressure below p∞ and adds suction lift." },
      ];
      if (Math.abs(ak.cl - ans) / ans > 0.025) mis.push({ value: ak.cl, errorType: "conceptual" as const, message: "That is the linearised (Ackeret) estimate 4α/√(M² − 1). Shock–expansion theory keeps the nonlinear shock and fan, which matters at this angle." });
      return {
        prompt: md`A thin flat plate flies at $\alpha = ${a}°$ in air at $M_\infty = ${M}$. Using shock–expansion theory (an oblique shock on the lower surface, a Prandtl–Meyer fan on the upper), find its lift coefficient.`,
        answerLabel: "c_l =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Lower surface: a weak oblique shock turning the flow by $\alpha$. Upper surface: an expansion fan turning it by $\alpha$, so $\nu_u = \nu(M_\infty) + \alpha$.`,
          md`The pressure difference acts normal to the plate: $c_l = \dfrac{p_l - p_u}{q_\infty}\cos\alpha$ with $q_\infty = \tfrac{\gamma}{2}p_\infty M_\infty^2$.`,
        ],
        solution: [
          md`Lower surface: $\beta = ${fmt(r.lf.beta / DEG, 4)}°$, $M_{n1} = ${fmt(M * Math.sin(r.lf.beta), 4)}$, so $p_l/p_\infty = ${fmt(r.lf.p, 4)}$.`,
          md`Upper surface: $\nu = ${fmt(prandtlMeyer(M) / DEG, 4)}° + ${a}°$ gives $M_u = ${fmt(r.uf.M, 4)}$ and $p_u/p_\infty = ${fmt(r.uf.p, 4)}$.`,
          md`$q_\infty/p_\infty = 0.7\times${M}^2 = ${fmt(q, 4)}$, so $c_l = \dfrac{${fmt(r.lf.p, 4)} - ${fmt(r.uf.p, 4)}}{${fmt(q, 4)}}\cos${a}° = ${fmt(ans, 4)}$.`,
          md`The same force tilted back gives wave drag $c_d = c_l\tan\alpha = ${fmt(r.cd, 4)}$. Linear theory predicts $c_l = 4\alpha/\sqrt{M^2 - 1} = ${fmt(ak.cl, 4)}$.`,
        ],
        misconceptions: mis,
      };
    },
  },
  {
    id: "os-diamond-drag",
    conceptId: "oblique-shocks-expansion",
    kind: "standard",
    difficulty: 4,
    context: "wave drag of a diamond aerofoil at zero incidence",
    generate(rng) {
      const M = rng.pick([1.8, 2, 2.5, 3]);
      const tc = rng.pick([0.04, 0.06, 0.08, 0.1]);
      const r = diamondAerofoil(M, 0, tc)!;
      const q = (G / 2) * M * M;
      const ans = r.cd;
      const eps = Math.atan(tc) / DEG;
      return {
        prompt: md`A symmetric diamond (double-wedge) aerofoil with thickness-to-chord ratio ${tc} flies at zero incidence at $M_\infty = ${M}$ in air. Use shock–expansion theory to find its wave-drag coefficient.`,
        answerLabel: "c_d =",
        answer: { type: "numeric", value: ans, relTol: 0.015 },
        hints: [
          md`Half-angle $\varepsilon = \arctan(t/c)$. Front faces: an oblique shock turning by $\varepsilon$. At the shoulder: an expansion by $2\varepsilon$.`,
          md`Each face has frontal height $t/2$. Drag per unit span $= 2\times(p_2 - p_3)\,t/2$, so $c_d = \dfrac{(p_2 - p_3)}{q_\infty}\dfrac{t}{c}$.`,
        ],
        solution: [
          md`$\varepsilon = \arctan${tc} = ${fmt(eps, 4)}°$. Front faces: $\beta = ${fmt(r.uf.beta / DEG, 4)}°$, $p_2/p_\infty = ${fmt(r.uf.p, 4)}$, $M_2 = ${fmt(r.uf.M, 4)}$.`,
          md`Shoulder fan: $\nu_3 = \nu(${fmt(r.uf.M, 4)}) + ${fmt(2 * eps, 4)}° = ${fmt(prandtlMeyer(r.uf.M) / DEG + 2 * eps, 4)}°$, so $M_3 = ${fmt(r.ur.M, 4)}$ and $p_3/p_\infty = ${fmt(r.uf.p, 4)}\times${fmt(r.ur.p / r.uf.p, 4)} = ${fmt(r.ur.p, 4)}$.`,
          md`$c_d = \dfrac{${fmt(r.uf.p, 4)} - ${fmt(r.ur.p, 4)}}{${fmt(q, 4)}}\times${tc} = ${fmt(ans, 4)}$.`,
          md`Ackeret's linear theory, $c_d = 4(t/c)^2/\sqrt{M^2 - 1} = ${fmt(ackeret(M, 0, tc).cd, 4)}$, is close for thin sections: wave drag grows with the square of thickness.`,
        ],
        misconceptions: [
          { value: ((r.uf.p - 1) / q) * tc, errorType: "conceptual" as const, message: "The rear faces are not at free-stream pressure: the expansion at the shoulder drops them below p∞, which adds drag." },
          { value: ((r.uf.p - r.ur.p) / q) * tc * 2, errorType: "algebraic" as const, message: "Each face's frontal height is t/2, so the two faces together project t, not 2t." },
        ],
      };
    },
  },
  {
    id: "os-concept",
    conceptId: "oblique-shocks-expansion",
    kind: "conceptual",
    difficulty: 2,
    context: "oblique shocks, expansion fans and detachment",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A Mach 2 air stream meets a wedge of half-angle 25°. What happens?",
          options: ["The shock detaches and stands ahead of the nose as a curved bow shock, because 25° exceeds θ_max ≈ 23° at Mach 2", "An attached weak oblique shock forms at about 53°", "An attached strong shock forms", "An expansion fan forms at the nose"],
          fb: ["Right. No attached straight shock can turn Mach 2 flow by more than 22.97°, so the shock moves upstream and curves; the flow behind its centre is subsonic.", "There is no attached solution: θ is above the maximum deflection.", "Neither branch exists above θ_max.", "A wedge turns the flow into itself: that compresses, it doesn't expand."],
        },
        {
          prompt: "Which statement about an expansion fan is true?",
          options: ["It is isentropic: stagnation pressure is unchanged while the static pressure falls", "It is a shock that lowers pressure", "It raises the entropy like a weak shock", "It slows the flow down"],
          fb: ["Right. A fan is a continuous spread of Mach waves, each infinitely weak, so no entropy is generated and p₀ is conserved.", "Expansion shocks would violate the second law; expansions are always gradual fans.", "Only compressions through shocks generate entropy.", "An expansion speeds a supersonic stream up."],
        },
        {
          prompt: "For a weak oblique shock, as the deflection angle θ increases at fixed M₁, the shock angle β:",
          options: ["Increases, and the shock strengthens", "Decreases toward the Mach angle", "Stays at the Mach angle", "Jumps to 90°"],
          fb: ["Right. Larger θ needs a larger normal Mach number M₁ sin β, so β rises from μ toward the β at θ_max.", "β = μ is the limit of zero deflection.", "Only an infinitesimal wave sits at the Mach angle.", "That is the normal-shock limit of the strong branch, not the weak one."],
        },
        {
          prompt: "Why does a supersonic aerofoil have drag even in inviscid flow?",
          options: ["Its shocks and expansions leave higher pressure on forward-facing surfaces than on rearward-facing ones: wave drag", "Because of skin friction in the boundary layer", "Because of trailing vortices, as on any finite wing", "It doesn't: d'Alembert's paradox holds in supersonic flow too"],
          fb: ["Right. Shock–expansion theory gives c_d ∝ (α² + thickness²)/√(M² − 1) for thin sections, with no viscosity anywhere.", "Friction is extra; wave drag exists without it.", "Induced drag needs a finite span; a two-dimensional aerofoil has none.", "d'Alembert's result is for subsonic potential flow, where pressures recover around the body."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Compressions turn the flow into itself through shocks; expansions turn it away through isentropic fans; θ_max limits how far an attached shock can turn it."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "os-inlet-ramp",
    conceptId: "oblique-shocks-expansion",
    kind: "transfer",
    difficulty: 4,
    context: "pressure recovery of a ramp inlet",
    alsoExercises: ["shock-waves", "jet-propulsion"],
    generate(rng) {
      const M = rng.pick([1.8, 2, 2.2, 2.5]);
      const th = rng.pick([6, 8, 10]);
      const b = shockAngle(M, th * DEG)!;
      const o = obliqueState(M, b, th * DEG);
      const n = normalShock(o.M2);
      const ans = 100 * o.p0 * n.p0;
      return {
        prompt: md`A supersonic aircraft at $M_\infty = ${M}$ has an external-compression inlet with a ${th}° ramp. The ramp's weak oblique shock is followed by a normal shock at the inlet lip. What percentage of the free-stream stagnation pressure reaches the subsonic diffuser? ($\gamma = 1.4$)`,
        answerLabel: "Recovery (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`Ramp shock: solve θ–β–M for the weak $\beta$, then $M_{n1} = M_\infty\sin\beta$ gives $p_{02}/p_{01}$ and $M_2 = M_{n2}/\sin(\beta - \theta)$.`,
          md`Then a normal shock at $M_2$. Stagnation-pressure ratios multiply.`,
        ],
        solution: [
          md`Ramp: $\beta = ${fmt(b / DEG, 4)}°$, $M_{n1} = ${fmt(M * Math.sin(b), 4)}$, $p_{02}/p_{01} = ${fmt(o.p0, 4)}$ and $M_2 = ${fmt(o.M2, 4)}$.`,
          md`Normal shock at $M_2 = ${fmt(o.M2, 4)}$: $p_{03}/p_{02} = ${fmt(n.p0, 4)}$.`,
          md`Recovery $= ${fmt(o.p0, 4)}\times${fmt(n.p0, 4)} = ${fmt(ans / 100, 4)}$, i.e. ${fmt(ans, 3)}%, against ${fmt(100 * normalShock(M).p0, 3)}% for a single normal shock at $M_\infty$.`,
          "Splitting the compression into a weak oblique shock and a weaker normal shock wastes much less stagnation pressure, because loss grows steeply with the normal Mach number. More ramps (or an isentropic ramp) do better still.",
        ],
        misconceptions: [
          { value: 100 * normalShock(M).p0, errorType: "conceptual" as const, message: "That is a single normal shock at the flight Mach number: the ramp's job is to slow the flow first so the final normal shock is weaker." },
          { value: 100 * o.p0, errorType: "conceptual" as const, message: "The flow behind the ramp shock is still supersonic: it needs a terminal normal shock before the subsonic diffuser, and that loses more." },
          ...(o.p0 < 0.98 ? [{ value: 100 * n.p0, errorType: "conceptual" as const, message: "Include the ramp shock's own (small) loss: the recoveries multiply." }] : []),
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "oblique-shocks-expansion",
  minutes: 55,
  objective: "Solve the θ–β–M relation for weak and strong oblique shocks, recognise detachment, compute Prandtl–Meyer expansions, and combine them in shock–expansion theory to find the lift and wave drag of a supersonic flat plate or diamond aerofoil.",
  stages: [
    {
      kind: "motivation",
      title: "Turning a supersonic stream",
      body: md`Every supersonic wing, inlet ramp and nozzle lip turns the flow, and supersonic flow can only be turned in two ways. Turning it into itself compresses it through an oblique shock; turning it away from itself expands it through a fan of Mach waves. In [[shock-waves]] you met the oblique shock and the θ–β–M diagram. This lesson completes the toolkit: both branches of that diagram and what happens beyond its edge, the Prandtl–Meyer expansion, and **shock–expansion theory**, which strings the two together to predict the lift and the wave drag of a supersonic aerofoil without a computer.`,
    },
    {
      kind: "intuition",
      title: "Compression corners and expansion corners",
      body: md`Picture the flow along a wall with a corner. If the wall bends *into* the flow (a concave corner), the gas must be squeezed; information can't travel upstream in supersonic flow, so the squeeze arrives all at once as a straight oblique shock from the corner. Only the velocity component normal to the shock is slowed; the tangential component carries on, so the flow turns. A steeper shock means a stronger normal component and a bigger turn, up to a limit: beyond $\theta_{max}$ no straight shock can do it and the shock jumps off the corner, curving into a bow shock ahead of the body.

If the wall bends *away* (a convex corner), the gas expands to fill the space. Expansion waves spread apart instead of piling up, so the turn happens through a fan of Mach waves centred on the corner. Each wave is infinitely weak, so the fan is isentropic: pressure falls, Mach number rises, nothing is lost. A flat plate at incidence has both: a shock underneath and a fan on top, and the pressure difference between them is its lift.`,
      question: {
        type: "choice",
        prompt: "A flat plate at a small positive angle of attack in supersonic flow. Its upper surface sees:",
        options: ["An expansion fan at the leading edge: pressure below free stream", "An oblique shock at the leading edge: pressure above free stream", "Free-stream pressure, since the plate is thin", "A normal shock"],
        explanation: "Above the plate the surface falls away from the oncoming flow, a convex turn, so the flow expands through a Prandtl–Meyer fan and the pressure drops. Underneath, the surface turns into the flow and an oblique shock raises the pressure.",
      },
    },
    {
      kind: "formal",
      title: "θ–β–M, Prandtl–Meyer, and shock–expansion theory",
      body: md`**Oblique shock.** A shock at angle $\beta$ to a stream of Mach $M_1$ acts as a normal shock on $M_{n1} = M_1\sin\beta$ and leaves the tangential velocity unchanged. The flow turns through $\theta$, where
$$\tan\theta = 2\cot\beta\,\frac{M_1^2\sin^2\beta - 1}{M_1^2(\gamma + \cos2\beta) + 2}.$$
Downstream, $M_{n2}$ comes from the normal-shock relation and $M_2 = M_{n2}/\sin(\beta - \theta)$; pressure, density, temperature and stagnation-pressure ratios are the normal-shock ratios at $M_{n1}$.

**Two branches and detachment.** For each $M_1$, $\theta$ rises from 0 at the Mach angle $\mu = \arcsin(1/M_1)$ to a maximum $\theta_{max}$, then falls back to 0 at $\beta = 90°$ (a normal shock). Below $\theta_{max}$ there are two solutions:

| Mach 2, θ = 10° | β | $p_2/p_1$ | $M_2$ |
|---|---|---|---|
| weak | 39.3° | 1.71 | 1.64 |
| strong | 83.7° | 4.44 | 0.60 |

The weak shock is what forms on wedges and ramps; the strong one appears only when a high downstream pressure forces it. Inverting the relation is a [[root-finding]] job: bracket $\beta$ between $\mu$ and $\beta_{\theta_{max}}$ for the weak root. For $\theta > \theta_{max}$ (22.97° at Mach 2, 34.07° at Mach 3, 45.6° as $M\to\infty$) the shock **detaches**.

**Prandtl–Meyer expansion.** Turning a stream through $\theta$ away from itself changes the Prandtl–Meyer function by exactly $\theta$:
$$\nu(M) = \sqrt{\frac{\gamma+1}{\gamma-1}}\arctan\sqrt{\frac{\gamma-1}{\gamma+1}(M^2-1)} - \arctan\sqrt{M^2-1},\qquad \nu(M_2) = \nu(M_1) + \theta.$$
For air $\nu(2) = 26.38°$, and the most any stream can turn is $\nu(\infty) = 130.45°$. The fan is isentropic, so $p_2/p_1 = (p/p_0)_{M_2}/(p/p_0)_{M_1}$. It is bounded by Mach lines at $\mu_1$ and $\mu_2$ to the local flow.

**Shock–expansion theory.** For a body made of straight segments, march along each surface from the leading edge: a shock (if the first face turns the flow into itself) or a fan, then a fan at every convex corner. Each face then has a uniform pressure, and integrating the pressures gives the force. With $q_\infty = \tfrac{\gamma}{2}p_\infty M_\infty^2$, a flat plate at incidence $\alpha$ has
$$c_l = \frac{p_l - p_u}{q_\infty}\cos\alpha,\qquad c_d = \frac{p_l - p_u}{q_\infty}\sin\alpha,$$
and a diamond aerofoil at zero incidence has $c_d = \dfrac{p_{front} - p_{rear}}{q_\infty}\dfrac{t}{c}$. For thin sections at small angles this reduces to **Ackeret's linear theory**, $c_l = 4\alpha/\sqrt{M^2 - 1}$ and $c_d = 4\left(\alpha^2 + (t/c)^2\right)/\sqrt{M^2 - 1}$ for the diamond: a supersonic aerofoil pays **wave drag** for both lift and thickness. The theory is exact for the surface pressures as long as every shock stays attached and the waves reflected from the fans and shocks are not followed, which affects only the flow downstream of the body.`,
    },
    {
      kind: "visualize",
      title: "Beyond θ_max: detachment",
      simId: "shock",
      params: { mode: 1, M1: 2, theta: 20 },
      intro: md`The oblique-shock instrument from [[shock-waves]]: a wedge in a Mach 2 stream, with the θ–β–M curves for several Mach numbers.`,
      prediction: {
        type: "choice",
        prompt: "Raise the wedge half-angle from 20° to 25° at Mach 2. What happens to the shock?",
        options: ["It detaches: no attached shock can turn Mach 2 flow by more than about 23°", "It steepens to about 60° and stays attached", "It becomes a strong shock attached to the nose", "It weakens"],
        explanation: "θ_max at Mach 2 is 22.97°. Beyond it neither branch exists, so the shock stands off the nose as a curved bow shock with subsonic flow behind its centre.",
      },
      explore: md`Find $\theta_{max}$ for Mach 1.5, 2, 3 and 5 by raising the wedge angle until the shock detaches; compare with the peaks of the curves. Notice how close to $\mu$ the shock sits for small wedge angles at high Mach number.`,
    },
    {
      kind: "visualize",
      title: "Shock–expansion theory on an aerofoil",
      simId: "shock-expansion-airfoil",
      params: { M: 2, alpha: 5, tc: 0 },
      intro: md`A flat plate or diamond aerofoil in a supersonic stream. Each face is coloured by its pressure; shocks are drawn as lines at their angle $\beta$, expansion fans as the Mach lines that bound them. The readouts compare shock–expansion theory with Ackeret's linear theory.`,
      prediction: {
        type: "choice",
        prompt: "A flat plate at α = 5° and Mach 2. Which surface contributes more lift?",
        options: ["The lower surface's shock: it raises the pressure about 0.32p∞ above free stream, while the upper fan lowers it about 0.25p∞", "The upper surface's suction, as on a subsonic aerofoil", "They contribute exactly equally", "Only the lower surface contributes"],
        explanation: "Lower: oblique shock, p_l = 1.315p∞. Upper: expansion, p_u = 0.747p∞. The compression side does a little more, and the difference grows with angle because shocks steepen nonlinearly.",
      },
      explore: md`Increase $\alpha$ and watch the shock–expansion lift curve bend above the straight linear-theory line, and the drag grow like $\alpha^2$. Add thickness at $\alpha = 0$: lift stays zero but wave drag appears, roughly $4(t/c)^2/\sqrt{M^2-1}$. Lower the Mach number toward 1.3 with a thick section and a large angle until the lower-surface shock detaches: shock–expansion theory no longer applies. Raise the Mach number and see both lift and drag coefficients fall as $1/\sqrt{M^2-1}$.`,
    },
    {
      kind: "worked",
      title: "Worked example: a flat plate at Mach 2",
      problem: md`A thin flat plate flies at $\alpha = 5°$ at $M_\infty = 2$ in air. Use shock–expansion theory to find $c_l$ and $c_d$, and compare with linear theory.`,
      steps: [
        { label: "Lower surface: oblique shock", body: md`The surface turns the flow 5° into itself. The weak root of θ–β–M at $M = 2$, $\theta = 5°$ is $\beta = 34.30°$, so $M_{n1} = 2\sin34.30° = 1.127$ and $p_l/p_\infty = 1 + \tfrac{2.8}{2.4}(1.127^2 - 1) = 1.315$.` },
        { label: "Upper surface: expansion fan", body: md`The surface turns 5° away. $\nu(2) = 26.38°$, so $\nu_u = 31.38°$ and $M_u = 2.186$. Isentropic: $p_u/p_\infty = (1 + 0.2\times2^2)^{3.5}/(1 + 0.2\times2.186^2)^{3.5} = 0.7475$.` },
        { label: "Coefficients", body: md`$q_\infty/p_\infty = 0.7\times4 = 2.8$. The net force is normal to the plate: $c_n = (1.3154 - 0.7475)/2.8 = 0.2028$, so $c_l = c_n\cos5° = 0.2021$ and $c_d = c_n\sin5° = 0.0177$.` },
        { label: "Linear theory", body: md`Ackeret: $c_l = 4\alpha/\sqrt{3} = 4\times0.08727/1.732 = 0.2015$ and $c_d = 4\alpha^2/\sqrt{3} = 0.0176$, within 0.5% here. The two diverge at larger angles and lower Mach numbers, where the shock's nonlinearity matters.` },
      ],
      takeaway: "Turn into the flow: oblique shock (weak root). Turn away: Prandtl–Meyer fan, ν₂ = ν₁ + θ. Constant pressure on each straight face; integrate and resolve into lift and drag.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "os-beta-from-theta" },
    { kind: "independent", title: "On your own", templateIds: ["os-theta-from-beta", "os-downstream-mach", "os-prandtl-meyer", "os-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how an oblique shock and an expansion fan each turn a supersonic flow, what the weak and strong branches and detachment are, and how shock–expansion theory gives the lift and drag of a supersonic aerofoil.",
      keyIdeas: [
        "Oblique shock = normal shock on M₁ sin β; tangential velocity unchanged",
        "θ–β–M: weak and strong roots below θ_max; weak forms on wedges",
        "θ > θ_max: detached bow shock",
        "Expansion fan isentropic: ν(M₂) = ν(M₁) + θ",
        "Uniform pressure per straight face; integrate for lift and wave drag",
        "Linear limit c_l = 4α/√(M² − 1); wave drag from incidence and thickness",
      ],
      modelAnswer: md`A supersonic stream turned into itself is compressed through an oblique shock. The shock acts as a normal shock on the component $M_1\sin\beta$ and leaves the tangential component unchanged, which turns the flow through $\theta$ according to the θ–β–M relation. For each deflection below a maximum $\theta_{max}$ there are two shock angles: the weak one, which forms on wedges and ramps and leaves the flow supersonic, and the strong one, nearly normal, with subsonic flow behind it, which appears only if a high back pressure forces it. Above $\theta_{max}$ no attached shock exists and a curved bow shock stands off the body. A stream turned away from itself expands through a centred fan of Mach waves; the fan is isentropic and increases the Prandtl–Meyer function by exactly the turning angle, $\nu(M_2) = \nu(M_1) + \theta$, raising the Mach number and lowering the pressure. Shock–expansion theory marches along each straight face of a body, applying a shock or a fan at every corner, so every face has a uniform pressure. Integrating those pressures gives the force: for a flat plate the lower-surface shock and upper-surface fan produce lift and, because the force is normal to the plate, wave drag $c_l\tan\alpha$; for a diamond, thickness alone produces wave drag. For thin sections this reduces to Ackeret's theory, $c_l = 4\alpha/\sqrt{M^2-1}$ with drag proportional to $\alpha^2 + (t/c)^2$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Supersonic inlets use one or more ramps so the flow is compressed by weak oblique shocks before a final weak normal shock, recovering far more stagnation pressure than a single normal shock (see [[jet-propulsion]]).
- Supersonic wings and missile fins are thin and sharp-edged because wave drag grows with the square of thickness and blunt edges detach the shock.
- Shock diamonds in an over- or under-expanded [[isentropic-nozzle-flow|nozzle]] plume are oblique shocks and expansion fans reflecting off the jet boundary.
- The method of characteristics generalises Prandtl–Meyer turning to curved walls and is how minimum-length supersonic nozzles are designed.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["os-flat-plate", "os-diamond-drag", "os-inlet-ramp", "os-downstream-mach"], count: 3, pass: 2 / 3 },
  ],
};
