import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const DEG = 180 / Math.PI;

export const templates: ProblemTemplate[] = [
  {
    id: "fw-induced-angle",
    conceptId: "finite-wings",
    kind: "standard",
    difficulty: 1,
    context: "induced angle of an elliptically loaded wing",
    generate(rng) {
      const CL = rng.pick([0.3, 0.5, 0.8, 1.2]);
      const AR = rng.pick([6, 8, 9.5, 12]);
      const rad = CL / (Math.PI * AR);
      const ans = rad * DEG;
      return {
        prompt: md`An elliptically loaded wing of aspect ratio ${AR} flies at $C_L = ${CL}$. By how many degrees does the downwash reduce the angle of attack its sections actually see?`,
        answerLabel: "α_i =",
        answer: { type: "numeric", value: ans, unit: "deg", relTol: 0.01 },
        hints: [md`For elliptic loading the downwash is uniform along the span and $\alpha_i = C_L/(\pi AR)$, in radians.`, md`Multiply by $180/\pi$ for degrees.`],
        solution: [md`$\alpha_i = ${CL}/(\pi\times${AR}) = ${fmt(rad, 4)}$ rad.`, md`$= ${fmt(ans, 4)}°$. Each section's lift is tilted back by this angle: that backward component is the induced drag, $C_{Di} = C_L\alpha_i = ${fmt(CL * rad, 3)}$.`],
        misconceptions: [
          { value: (CL / AR) * DEG, errorType: "algebraic" as const, message: "The elliptic-wing result is α_i = C_L/(πAR): don't drop the π." },
          { value: rad, errorType: "unit" as const, message: "C_L/(πAR) is in radians. Convert to degrees by multiplying by 180/π." },
        ],
      };
    },
  },
  {
    id: "fw-lift-slope",
    conceptId: "finite-wings",
    kind: "standard",
    difficulty: 2,
    context: "lift-curve slope of a finite wing",
    generate(rng) {
      const a0 = rng.pick([0.1, 0.105, 0.11]);
      const AR = rng.pick([5, 6, 8, 10]);
      const a0r = a0 * DEG;
      const ar = a0r / (1 + a0r / (Math.PI * AR));
      const ans = ar / DEG;
      return {
        prompt: md`Wind-tunnel tests of an airfoil section give a lift-curve slope of ${a0} per degree. Estimate the lift-curve slope, per degree, of an elliptically loaded wing of aspect ratio ${AR} built from this section.`,
        answerLabel: "a (per degree) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Lifting-line theory: $a = \dfrac{a_0}{1 + a_0/(\pi AR)}$, with both slopes **per radian**.`, md`Convert $a_0$ to per radian first ($\times180/\pi$), then convert the answer back.`],
        solution: [
          md`$a_0 = ${a0}\times57.30 = ${fmt(a0r, 4)}$ per rad.`,
          md`$a = ${fmt(a0r, 4)}/(1 + ${fmt(a0r, 4)}/(\pi\times${AR})) = ${fmt(ar, 4)}$ per rad $= ${fmt(ans, 4)}$ per degree.`,
          md`The wing needs ${fmt(a0 / ans, 3)} times the angle of attack of the section for the same lift coefficient.`,
        ],
        misconceptions: [
          { value: a0 / (1 + a0 / (Math.PI * AR)), errorType: "unit" as const, message: "The formula works in radians: a₀/(πAR) must be dimensionless per radian. Convert a₀ to per radian first." },
          { value: a0, errorType: "conceptual" as const, message: "That is the 2D section's slope. Downwash lowers the effective angle of attack, so the wing's slope is smaller." },
        ],
      };
    },
  },
  {
    id: "fw-induced-drag",
    conceptId: "finite-wings",
    kind: "standard",
    difficulty: 2,
    context: "induced drag from span loading",
    generate(rng) {
      const m = rng.pick([1100, 1500, 2500]);
      const b = rng.pick([10, 11, 13]);
      const V = rng.pick([40, 50, 60]);
      const e = rng.pick([0.8, 0.85, 0.9]);
      const rho = 1.225;
      const W = m * 9.81;
      const q = 0.5 * rho * V * V;
      const ans = (W / b) ** 2 / (Math.PI * q * e);
      return {
        prompt: md`A ${m} kg aircraft with a ${b} m wingspan flies level at ${V} m/s at sea level ($\rho = 1.225$ kg/m³). Its span efficiency is ${e}. What is its induced drag?`,
        answerLabel: "D_i =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.01 },
        hints: [md`$D_i = qS\,\dfrac{C_L^2}{\pi eAR}$ with $C_L = W/(qS)$ and $AR = b^2/S$.`, md`The wing area cancels: $D_i = \dfrac{(W/b)^2}{\pi qe}$.`],
        solution: [
          md`$W = ${fmt(W, 4)}$ N, span loading $W/b = ${fmt(W / b, 4)}$ N/m, $q = \tfrac12\times1.225\times${V}^2 = ${fmt(q, 4)}$ Pa.`,
          md`$D_i = ${fmt(W / b, 4)}^2/(\pi\times${fmt(q, 4)}\times${e}) = ${fmt(ans, 4)}$ N.`,
          "Notice what isn't there: the wing area. Induced drag depends on span loading and speed, which is why gliders have long spans rather than big wings.",
        ],
        misconceptions: [
          { value: ans * e, errorType: "assumption" as const, message: "Include the span efficiency e: a real wing makes more induced drag than an elliptic one." },
          { value: ans / 2, errorType: "algebraic" as const, message: "Dynamic pressure is q = ½ρV²." },
        ],
      };
    },
  },
  {
    id: "fw-span",
    conceptId: "finite-wings",
    kind: "standard",
    difficulty: 3,
    context: "span extension and induced drag",
    generate(rng) {
      const b1 = rng.pick([30, 34, 36]);
      const db = rng.pick([1.5, 2, 3, 4]);
      const b2 = b1 + db;
      const ans = 100 * (1 - (b1 / b2) ** 2);
      return {
        prompt: md`An airliner's ${b1} m wingspan is extended to ${b2} m with raked tips, keeping the same weight, speed and span efficiency. By what percentage does its induced drag fall?`,
        answerLabel: "reduction (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$D_i = \dfrac{(W/b)^2}{\pi qe}$, so at fixed $W$, $q$ and $e$, $D_i \propto 1/b^2$.`],
        solution: [md`$D_{i2}/D_{i1} = (b_1/b_2)^2 = (${b1}/${b2})^2 = ${fmt((b1 / b2) ** 2, 4)}$.`, md`Reduction $= ${fmt(ans, 4)}\%$ of the induced drag. Whether it pays depends on the extra wing weight and bending moment, and on airport gate limits on span.`],
        misconceptions: [
          { value: 100 * (1 - b1 / b2), errorType: "conceptual" as const, message: "Induced drag scales with 1/b², not 1/b: square the span ratio." },
          { value: 100 * ((b2 / b1) ** 2 - 1), errorType: "algebraic" as const, message: "That is how much larger the old drag is than the new one. Compare the new drag with the old: 1 − (b₁/b₂)²." },
        ],
      };
    },
  },
  {
    id: "fw-delta",
    conceptId: "finite-wings",
    kind: "standard",
    difficulty: 3,
    context: "induced-drag penalty from the lifting-line coefficients",
    generate(rng) {
      const r3 = rng.pick([0.08, 0.1, 0.12, -0.15]);
      const r5 = rng.pick([0.02, 0.03, -0.04]);
      const delta = 3 * r3 * r3 + 5 * r5 * r5;
      const ans = 100 * delta;
      return {
        prompt: md`A lifting-line solution writes a wing's circulation as $\Gamma = 2bV\sum A_n\sin n\theta$. For one wing, $A_3/A_1 = ${r3}$ and $A_5/A_1 = ${r5}$, and the higher coefficients are negligible. By what percentage is its induced drag larger than that of an elliptically loaded wing with the same span and lift?`,
        answerLabel: "extra induced drag (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`$C_{Di} = \dfrac{C_L^2}{\pi AR}(1 + \delta)$ with $\delta = \sum_{n\ge3} n\left(\dfrac{A_n}{A_1}\right)^2$.`, md`Each coefficient is weighted by its index $n$, and squared, so its sign doesn't matter.`],
        solution: [md`$\delta = 3\times(${r3})^2 + 5\times(${r5})^2 = ${fmt(3 * r3 * r3, 4)} + ${fmt(5 * r5 * r5, 4)} = ${fmt(delta, 4)}$.`, md`So the induced drag is ${fmt(ans, 4)}% above elliptic, and the span efficiency is $e = 1/(1 + \delta) = ${fmt(1 / (1 + delta), 4)}$.`],
        misconceptions: [
          { value: 100 * (r3 * r3 + r5 * r5), errorType: "algebraic" as const, message: "Each term is weighted by its index: δ = 3(A₃/A₁)² + 5(A₅/A₁)²." },
          { value: 100 * (3 * Math.abs(r3) + 5 * Math.abs(r5)), errorType: "algebraic" as const, message: "The coefficient ratios are squared in δ." },
        ],
      };
    },
  },
  {
    id: "fw-downwash",
    conceptId: "finite-wings",
    kind: "standard",
    difficulty: 3,
    context: "downwash speed at an elliptic wing",
    generate(rng) {
      const big = rng.pick([false, true]);
      const m = big ? rng.pick([60000, 75000]) : rng.pick([900, 1100, 1300]);
      const b = big ? rng.pick([34, 36]) : rng.pick([10, 11]);
      const V = big ? rng.pick([65, 70]) : rng.pick([35, 45, 55]);
      const rho = 1.225;
      const W = m * 9.81;
      const G0 = (4 * W) / (Math.PI * rho * V * b);
      const ans = G0 / (2 * b);
      return {
        prompt: md`${big ? "An airliner" : "A light aircraft"} of mass ${m} kg and span ${b} m flies level at ${V} m/s at sea level ($\rho = 1.225$ kg/m³). Assuming an elliptic lift distribution, how fast is the air moving downward as it passes the wing?`,
        answerLabel: "w =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [
          md`Kutta–Joukowski along the span: $L = \rho V\int\Gamma\,dy = \rho V\Gamma_0\pi b/4$ for $\Gamma = \Gamma_0\sqrt{1 - (2y/b)^2}$.`,
          md`Elliptic loading gives a uniform downwash $w = \Gamma_0/(2b)$ at the wing.`,
        ],
        solution: [
          md`$\Gamma_0 = \dfrac{4W}{\pi\rho Vb} = \dfrac{4\times${fmt(W, 4)}}{\pi\times1.225\times${V}\times${b}} = ${fmt(G0, 4)}$ m²/s.`,
          md`$w = \Gamma_0/(2b) = ${fmt(ans, 4)}$ m/s, an induced angle of $${fmt((ans / V) * DEG, 3)}°$.`,
          md`Far behind the wing the downwash doubles to $${fmt(2 * ans, 3)}$ m/s: the same factor of two as the slipstream of an actuator disk.`,
        ],
        misconceptions: [
          { value: 2 * ans, errorType: "conceptual" as const, message: "That is the downwash far behind the wing. At the wing itself the trailing vortices extend only downstream, so they induce half as much." },
          { value: (Math.PI / 4) * ans, errorType: "assumption" as const, message: "For elliptic loading the average circulation is π/4 of Γ₀, so Γ₀ = 4L/(πρVb), not L/(ρVb)." },
        ],
      };
    },
  },
  {
    id: "fw-concept",
    conceptId: "finite-wings",
    kind: "conceptual",
    difficulty: 2,
    context: "downwash and induced drag",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Two wings have the same span and carry the same lift at the same speed, but one has twice the chord (and area). How do their induced drags compare?",
          options: ["They are the same: D_i = L²/(πqeb²) depends on span, not area", "The bigger wing has half the induced drag", "The bigger wing has twice the induced drag", "The bigger wing has a quarter of the induced drag"],
          fb: ["Right. Its aspect ratio is halved but its C_L is halved too, and the two effects cancel. Span is what matters.", "Halving C_L halves C_L², but the aspect ratio also halves.", "Induced drag doesn't grow with area at fixed lift.", "C_L²/AR changes by (½)²/(½) = ½ in coefficient terms, on twice the area: no change."],
        },
        {
          prompt: "When is an aircraft's induced drag largest in level flight?",
          options: ["At low speed, such as just after take-off, because it scales as 1/V²", "At top speed", "In fast cruise", "It is the same at all speeds"],
          fb: ["Right. Low speed needs a high C_L, and D_i = (W/b)²/(πqe) grows as q falls.", "At high speed the required C_L is small and induced drag is small.", "In fast cruise parasite drag dominates.", "It depends strongly on speed: ∝ 1/V² at fixed weight."],
        },
        {
          prompt: "Why is elliptic loading the best for a flat wing of given span?",
          options: ["Its downwash is uniform, so no part of the span pays more induced drag for its lift than any other", "An elliptical planform has less skin friction", "It gives the most lift per unit area", "It makes the root stall first"],
          fb: ["Right. Any departure from uniform downwash adds Σn(A_n/A₁)² to the induced drag.", "Skin friction depends on wetted area, not on the lift distribution.", "Maximum lift per area is a different question.", "An elliptic wing has the same section C_L everywhere, so it tends to stall all at once."],
        },
        {
          prompt: "Why is a finite wing's lift-curve slope less than its airfoil section's?",
          options: ["Downwash reduces the effective angle of attack, by more the more lift the wing makes", "The tips stall first", "Part of the wing area is lost at the tips", "Viscosity is stronger on a finite wing"],
          fb: ["Right. α_eff = α − α_i with α_i ∝ C_L, so a = a₀/(1 + a₀/(πAR)).", "The slope drops well below stall.", "The wing area is fully counted in C_L.", "This is an inviscid, vortex-wake effect."],
        },
        {
          prompt: "How do winglets reduce induced drag?",
          options: ["They spread the shed vorticity over a larger effective span and recover some of the tip vortex's swirl", "They block the air from going round the tip, eliminating the vortex", "They reduce skin friction at the tips", "They add lift from their own area"],
          fb: ["Right. A lifting wing must shed vorticity; winglets rearrange it, acting roughly like extra span at a lower weight and bending cost.", "A lifting wing always sheds a vortex wake; it can't be blocked.", "Winglets add wetted area and therefore friction.", "Their side force is mostly sideways, not lift."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Induced drag comes from the downwash that the trailing vortices induce at the wing."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "fw-wake",
    conceptId: "finite-wings",
    kind: "transfer",
    difficulty: 4,
    context: "how fast an airliner's wake vortices sink",
    alsoExercises: ["potential-flow"],
    generate(rng) {
      const ac = rng.pick([
        { m: 75000, b: 36 },
        { m: 180000, b: 60 },
        { m: 250000, b: 65 },
        { m: 450000, b: 80 },
      ]);
      const V = rng.pick([70, 75, 80]);
      const rho = 1.225;
      const W = ac.m * 9.81;
      const G0 = (4 * W) / (Math.PI * rho * V * ac.b);
      const bp = (Math.PI * ac.b) / 4;
      const ans = G0 / (2 * Math.PI * bp);
      return {
        prompt: md`Behind an aircraft the trailing vorticity rolls up into two counter-rotating vortices, each with the root circulation $\Gamma_0$. For elliptic loading they lie $b' = \pi b/4$ apart, and each carries the other downward. Estimate the sinking speed of the wake of a ${ac.m / 1000} t airliner with a ${ac.b} m span on approach at ${V} m/s ($\rho = 1.225$ kg/m³).`,
        answerLabel: "w_wake =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.02 },
        hints: [
          md`Lift sets the circulation: $\Gamma_0 = 4W/(\pi\rho Vb)$.`,
          md`A line vortex induces a speed $\Gamma/(2\pi r)$ at distance $r$ ([[potential-flow]]); each vortex sits at $r = b'$ from the other.`,
        ],
        solution: [
          md`$\Gamma_0 = 4\times${fmt(W, 4)}/(\pi\times1.225\times${V}\times${ac.b}) = ${fmt(G0, 4)}$ m²/s.`,
          md`$b' = \pi\times${ac.b}/4 = ${fmt(bp, 4)}$ m, so $w = \Gamma_0/(2\pi b') = ${fmt(ans, 4)}$ m/s.`,
          md`Sinking 300 m below the flight path takes about ${fmt(300 / ans, 3)} s. Wake vortices also decay and drift with the wind, but this is why controllers space light aircraft minutes behind heavy ones.`,
        ],
        misconceptions: [
          { value: (Math.PI / 4) * ans, errorType: "assumption" as const, message: "The rolled-up vortices are πb/4 apart, not a full span apart." },
          { value: 2 * ans, errorType: "conceptual" as const, message: "Each vortex is moved only by the other one: w = Γ₀/(2πb′), not twice that." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "finite-wings",
  minutes: 50,
  objective: "Explain how a finite wing's trailing vortices create downwash and induced drag, use lifting-line results for elliptic and general loadings, and reason about span, aspect ratio, taper and the Oswald efficiency.",
  stages: [
    {
      kind: "motivation",
      title: "Why gliders have long wings and airliners have winglets",
      body: md`A high-performance glider has wings more than twenty times as long as they are wide. Airliners bend their wingtips up into winglets, and air-traffic controllers hold light aircraft back for minutes behind a heavy jet. All three follow from one fact: a wing of finite span leaves a pair of tip vortices behind it. In cruise, the drag those vortices cause is around 40% of an airliner's total, and at take-off and climb it dominates. [[lift-drag-coefficients|The drag polar]] put this into one term, $C_L^2/(\pi eAR)$; this lesson shows where that term comes from and how wing design changes it.`,
    },
    {
      kind: "intuition",
      title: "A wing that tilts its own lift backward",
      body: md`Pressure below a lifting wing is higher than above it, so at the tips air spills around from bottom to top. The wing leaves a sheet of vorticity behind it that rolls up into two vortices, spinning inward over the top. Between them the air is pushed down: the **downwash**.

The wing flies in its own downwash. Each section meets air tilted downward by a small **induced angle** $\alpha_i$, so it sees less angle of attack than its geometry suggests, and its lift, perpendicular to the flow it meets, leans back by $\alpha_i$. The backward component is the **induced drag**: the price of leaving momentum and kinetic energy in the air. Throwing more air down more gently is cheaper, and the amount of air a wing influences is set by its *span*. That is the same idea as a turbofan's big fan.`,
      question: {
        type: "choice",
        prompt: "An aircraft slows down in level flight. What happens to its induced angle and induced drag?",
        options: ["Both increase: a higher C_L is needed, so more downwash", "Both decrease, since the air is slower", "The angle grows but the drag stays the same", "Neither changes, since the lift is the same"],
        explanation: "At lower speed the wing needs a larger C_L; α_i = C_L/(πeAR) grows and D_i = L·α_i grows with it, as 1/V².",
      },
    },
    {
      kind: "formal",
      title: "Prandtl's lifting-line theory",
      body: md`Model the wing as a **bound vortex** of strength $\Gamma(y)$ along the span; Kutta–Joukowski ([[potential-flow]]) gives the lift per unit span, $L' = \rho V\Gamma(y)$. A vortex line can't end in the fluid, so wherever $\Gamma$ changes, vorticity $-d\Gamma/dy$ trails downstream. By Biot–Savart, this sheet induces at the wing a downwash
$$w(y_0) = \frac{1}{4\pi}\int_{-b/2}^{b/2}\frac{d\Gamma/dy}{y_0 - y}\,dy,\qquad \alpha_i = \frac wV.$$
Each section obeys its 2D lift law at the reduced angle: $\Gamma = \tfrac12a_0Vc\,(\alpha - \alpha_{L0} - \alpha_i)$, an integral equation for $\Gamma(y)$.

**Elliptic loading**, $\Gamma = \Gamma_0\sqrt{1 - (2y/b)^2}$, gives a *uniform* downwash $w = \Gamma_0/(2b)$, and with $L = \rho V\Gamma_0\pi b/4$ and $AR = b^2/S$:
$$\alpha_i = \frac{C_L}{\pi AR},\qquad C_{Di} = \frac{C_L^2}{\pi AR},\qquad a = \frac{a_0}{1 + a_0/(\pi AR)}\quad(\text{per rad}).$$
An untwisted elliptical planform produces it.

**General loading.** Writing $y = -\tfrac b2\cos\theta$ and $\Gamma = 2bV\sum A_n\sin n\theta$ turns the equation into a linear system for the $A_n$ (Glauert's method). Then
$$C_L = \pi AR\,A_1,\qquad C_{Di} = \frac{C_L^2}{\pi AR}(1 + \delta),\qquad \delta = \sum_{n\ge2}n\left(\frac{A_n}{A_1}\right)^2 \ge 0.$$
The **span efficiency** $e = 1/(1 + \delta)$ is 1 only for elliptic loading. A rectangular wing of $AR = 8$ has $\delta \approx 0.07$; a straight taper with tip chord 0.3 to 0.4 of the root comes within about 2% (more precisely, 1.3% at $AR = 8$).

**In dimensional form** the wing area drops out:
$$D_i = \frac{L^2}{\pi q e b^2} = \frac{(L/b)^2}{\pi qe}.$$
At fixed weight, induced drag depends on the **span loading** $W/b$ and falls as $1/V^2$.

**Oswald efficiency.** For a whole aircraft, the lift-dependent drag also includes the change of profile drag with angle of attack and fuselage effects. Lumped together, $C_D = C_{D0} + C_L^2/(\pi e_0AR)$ with an Oswald efficiency $e_0$ typically 0.7 to 0.85, below the wing's span efficiency.`,
    },
    {
      kind: "visualize",
      title: "Lifting line: planform, loading and downwash",
      simId: "lifting-line",
      params: { AR: 8, taper: 1, washout: 0, alpha: 5, planform: 0 },
      intro: md`Glauert's lifting-line solution for a straight-tapered or elliptical wing. Top: the planform. Middle: the spanwise lift distribution against the elliptic one with the same lift. Bottom: the section lift coefficient (where stall would start) and the induced angle along the span.`,
      prediction: {
        type: "choice",
        prompt: "A rectangular wing of aspect ratio 8 and an elliptic wing make the same lift. How much more induced drag does the rectangular wing make?",
        options: ["About 7% more", "About 50% more", "None: only the span matters", "About 25% more"],
        explanation: "The rectangular wing carries too much load near its tips; Glauert's coefficients give δ ≈ 0.068, so e ≈ 0.94. Span matters most, but the distribution adds a few percent.",
      },
      explore: md`Drag the taper ratio down from 1: the loading approaches the ellipse and $\delta$ falls to just over 1% near 0.3 to 0.4. Keep going toward a pointed tip and it rises again; watch the section lift coefficient peak near the tips, where stall would start and take the ailerons with it. Add washout (tips twisted nose-down): the tip $c_l$ falls, at a small cost in $e$ at this angle of attack. Switch to the elliptical planform and see the downwash become perfectly flat. Finally change the aspect ratio and compare the lift slope with $a_0/(1 + a_0/\pi AR)$.`,
    },
    {
      kind: "worked",
      title: "Worked example: a light aircraft climbing out",
      problem: md`A 1000 kg aircraft with a 10 m span and 15 m² of wing climbs out at 40 m/s at sea level. Treat its loading as elliptic. Find the induced angle, the induced drag, and the angle of attack needed if its airfoil has $a_0 = 6.0$ per radian. How much does the induced drag fall at a cruise speed of 60 m/s?`,
      steps: [
        { label: "Lift coefficient", body: md`$AR = 10^2/15 = 6.67$, $q = \tfrac12\times1.225\times40^2 = 980$ Pa, $C_L = 9810/(980\times15) = 0.667$.` },
        { label: "Downwash", body: md`$\alpha_i = C_L/(\pi AR) = 0.667/(\pi\times6.67) = 0.0319$ rad $= 1.83°$, a downwash of $40\times0.0319 = 1.27$ m/s at the wing.` },
        { label: "Induced drag", body: md`$C_{Di} = C_L\alpha_i = 0.0213$, so $D_i = qSC_{Di} = 980\times15\times0.0213 = 313$ N. Check with span loading: $(9810/10)^2/(\pi\times980) = 313$ N.` },
        { label: "Angle of attack", body: md`$a = 6.0/(1 + 6.0/(\pi\times6.67)) = 4.66$ per rad, so $\alpha - \alpha_{L0} = 0.667/4.66 = 0.143$ rad $= 8.2°$: 1.8° more than the section alone would need.` },
        { label: "At cruise", body: md`$D_i \propto 1/V^2$: $313\times(40/60)^2 = 139$ N. Induced drag is a low-speed problem.` },
      ],
      takeaway: "Compute C_L first; for elliptic loading α_i = C_L/(πAR) and C_Di = C_L α_i. In dimensional form only span loading and dynamic pressure matter.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "fw-induced-angle" },
    { kind: "independent", title: "On your own", templateIds: ["fw-lift-slope", "fw-induced-drag", "fw-span", "fw-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain why a finite wing has induced drag, what lifting-line theory predicts for elliptic loading, how other loadings compare, and what a designer can do to reduce induced drag.",
      keyIdeas: ["Tip vortices and a trailing vortex sheet; downwash at the wing", "Lift tilts back by α_i: D_i = L·α_i", "Elliptic: uniform downwash, α_i = C_L/(πAR), C_Di = C_L²/(πAR)", "Lift slope a = a₀/(1 + a₀/(πAR))", "General: C_Di = C_L²(1 + δ)/(πAR), e = 1/(1 + δ)", "D_i = (W/b)²/(πqe): span loading and speed; Oswald e₀ for the whole aircraft"],
      modelAnswer: md`A finite wing's bound circulation must leave the wing where it changes along the span, forming a trailing vortex sheet that rolls up into tip vortices. These induce a downwash at the wing, so each section sees the flow tilted by an induced angle $\alpha_i = w/V$; its lift leans back by that angle, and the backward component is induced drag. Prandtl's lifting-line theory solves for the circulation: for elliptic loading the downwash is uniform, $\alpha_i = C_L/(\pi AR)$, $C_{Di} = C_L^2/(\pi AR)$, and the lift slope drops to $a_0/(1 + a_0/\pi AR)$. Any other loading, written as a sine series, has $C_{Di}$ larger by $1 + \delta$ with $\delta = \sum n(A_n/A_1)^2$, so its span efficiency $e = 1/(1 + \delta)$ is below one. In dimensional form $D_i = (W/b)^2/(\pi qe)$: induced drag depends on span loading and falls as $1/V^2$, so designers add span (or winglets), and use taper or twist to approach elliptic loading. For a complete aircraft, the Oswald efficiency $e_0$ also absorbs lift-dependent profile and fuselage drag.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[aircraft-performance|Aircraft performance]]: the induced term of the drag polar sets the minimum-drag and minimum-power speeds, and so range, endurance and the best glide.
- Wing design trades span against structure: bending moment grows with span, so the best span balances induced drag against wing weight. Taper and washout shape the loading and keep stall away from the ailerons.
- Wake vortices set spacing between landing aircraft and can roll a following light aircraft; their circulation is set by the leader's weight, speed and span.
- Formation flight, as geese and some experimental aircraft fly it, uses the upwash outboard of the leader's tip vortex to cut induced drag.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["fw-induced-drag", "fw-delta", "fw-downwash", "fw-wake"], count: 3, pass: 2 / 3 },
  ],
};
