import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const deg = Math.PI / 180;

type C = [number, number];
const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cinv = (a: C): C => {
  const d = a[0] * a[0] + a[1] * a[1];
  return [a[0] / d, -a[1] / d];
};
const cabs = (a: C) => Math.hypot(a[0], a[1]);
const cplx = (p: number, q: number) => md`${p} ${q < 0 ? "-" : "+"} ${Math.abs(q) === 1 ? "" : Math.abs(q)}i`;

/** Joukowski circle through ζ = c with centre c(−ε + im): radius and trailing-edge angle β. */
function circle(c: number, eps: number, m: number) {
  const a = c * Math.hypot(1 + eps, m);
  const beta = Math.atan2(m, 1 + eps);
  return { a, beta };
}

export const templates: ProblemTemplate[] = [
  {
    id: "conf-ellipse",
    conceptId: "conformal-mapping",
    kind: "standard",
    difficulty: 1,
    context: "image of a circle under the Joukowski map",
    generate(rng) {
      const c = rng.pick([0.5, 1, 2]);
      const k = rng.pick([1.1, 1.2, 1.25, 1.5, 2]);
      const a = +(k * c).toFixed(3);
      const major = rng.pick([true, false]);
      const ans = major ? a + (c * c) / a : a - (c * c) / a;
      return {
        prompt: md`The Joukowski map $z = \zeta + c^2/\zeta$ with $c = ${c}$ m takes the circle $|\zeta| = ${a}$ m to an ellipse. What is the ellipse's semi-${major ? "major" : "minor"} axis?`,
        answerLabel: major ? "semi-major =" : "semi-minor =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.005 },
        hints: [md`Put $\zeta = ae^{i\theta}$: then $c^2/\zeta = (c^2/a)e^{-i\theta}$.`, md`$z = (a + c^2/a)\cos\theta + i(a - c^2/a)\sin\theta$.`],
        solution: [
          md`With $\zeta = ${a}e^{i\theta}$, $z = \left(${a} + \tfrac{${c * c}}{${a}}\right)\cos\theta + i\left(${a} - \tfrac{${c * c}}{${a}}\right)\sin\theta$.`,
          md`Semi-axes: $${fmt(a + (c * c) / a, 4)}$ m along $x$ and $${fmt(a - (c * c) / a, 4)}$ m along $y$. The semi-${major ? "major" : "minor"} axis is ${fmt(ans, 4)} m.`,
          md`As $a \to c$ the ellipse flattens to the slit from $-2c$ to $2c$: a flat plate.`,
        ],
        misconceptions: [
          { value: major ? a + c : a - c, errorType: "algebraic" as const, message: "The image of ζ = a is a + c²/a, not a + c." },
          { value: a, errorType: "conceptual" as const, message: "The map changes the shape: points on the circle move by c²/ζ." },
        ],
      };
    },
  },
  {
    id: "conf-scale",
    conceptId: "conformal-mapping",
    kind: "standard",
    difficulty: 2,
    context: "local magnification of a conformal map",
    generate(rng) {
      const s = 2;
      const square = rng.pick([true, false]);
      if (square) {
        const [p, q] = rng.pick<C>([[1, 1], [2, 1], [1, 2], [3, 1], [2, 2]]);
        const r = Math.hypot(p, q);
        const ans = 2 * r * s;
        return {
          prompt: md`Under $z = \zeta^2$, a tiny square of side ${s} mm at $\zeta_0 = ${cplx(p, q)}$ (lengths in metres) maps to a tiny square. What is the side of the image square?`,
          answerLabel: "side =",
          answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.005 },
          hints: [md`Near $\zeta_0$, $z - z_0 \approx f'(\zeta_0)(\zeta - \zeta_0)$: lengths scale by $|f'(\zeta_0)|$.`, md`$f'(\zeta) = 2\zeta$.`],
          solution: [
            md`$|f'(\zeta_0)| = 2|\zeta_0| = 2\sqrt{${p * p} + ${q * q}} = ${fmt(2 * r, 4)}$.`,
            md`Side $= ${fmt(2 * r, 4)}\times${s} = ${fmt(ans, 4)}$ mm, rotated by $\arg f'(\zeta_0) = ${fmt(Math.atan2(q, p) / deg, 3)}°$: still a square, because the map is conformal there.`,
          ],
          misconceptions: [
            { value: r * r * s, errorType: "conceptual" as const, message: "Lengths scale by |f′(ζ₀)|, not by |f(ζ₀)|." },
            { value: r * s, errorType: "algebraic" as const, message: "f′(ζ) = 2ζ: include the 2." },
          ],
        };
      }
      const [p, q] = rng.pick<C>([[1, 1], [2, 1], [0, 1.5], [-1, 2], [1.5, 0.5]]);
      const z: C = [p, q];
      const iz2 = cinv(cmul(z, z));
      const fp: C = [1 - iz2[0], -iz2[1]];
      const mag = cabs(fp);
      const ans = mag * s;
      const r2 = p * p + q * q;
      const image = cabs([p + cinv(z)[0], q + cinv(z)[1]]);
      return {
        prompt: md`Under the Joukowski map $z = \zeta + 1/\zeta$, a tiny square of side ${s} mm at $\zeta_0 = ${cplx(p, q)}$ maps to a tiny square. What is the side of the image square?`,
        answerLabel: "side =",
        answer: { type: "numeric", value: ans, unit: "mm", relTol: 0.005 },
        hints: [md`Lengths scale by $|f'(\zeta_0)|$ with $f'(\zeta) = 1 - 1/\zeta^2$.`, md`Compute $1/\zeta_0^2$ as a complex number before subtracting.`],
        solution: [
          md`$\zeta_0^2 = ${fmt(p * p - q * q, 3)} ${2 * p * q < 0 ? "-" : "+"} ${fmt(Math.abs(2 * p * q), 3)}i$, so $1/\zeta_0^2 = ${fmt(iz2[0], 4)} ${iz2[1] < 0 ? "-" : "+"} ${fmt(Math.abs(iz2[1]), 4)}i$.`,
          md`$f'(\zeta_0) = ${fmt(fp[0], 4)} ${fp[1] < 0 ? "-" : "+"} ${fmt(Math.abs(fp[1]), 4)}i$, $|f'(\zeta_0)| = ${fmt(mag, 4)}$.`,
          md`Side $= ${fmt(mag, 4)}\times${s} = ${fmt(ans, 4)}$ mm, turned through $${fmt(Math.atan2(fp[1], fp[0]) / deg, 3)}°$.`,
        ],
        misconceptions: [
          { value: Math.abs(1 - 1 / r2) * s, errorType: "algebraic" as const, message: "f′ is complex: subtract the complex number 1/ζ₀², not its modulus." },
          { value: image * s, errorType: "conceptual" as const, message: "Lengths scale by |f′(ζ₀)|, not by |f(ζ₀)|." },
        ],
      };
    },
  },
  {
    id: "conf-kutta",
    conceptId: "conformal-mapping",
    kind: "standard",
    difficulty: 3,
    context: "circulation from the Kutta condition",
    generate(rng) {
      const c = rng.pick([0.25, 0.3, 0.5]);
      const eps = rng.pick([0.05, 0.08, 0.1]);
      const m = rng.pick([0, 0.02, 0.04, 0.06]);
      const alpha = rng.pick([2, 4, 6, 8]);
      const V = rng.pick([20, 30, 50]);
      const rho = 1.225;
      const ex = +(eps * c).toFixed(4);
      const my = +(m * c).toFixed(4);
      const { a, beta } = circle(c, eps, m);
      const G = 4 * Math.PI * a * V * Math.sin(alpha * deg + beta);
      const askLift = rng.pick([true, false]);
      const k = askLift ? rho * V : 1;
      const ans = G * k;
      return {
        prompt: md`A Joukowski airfoil comes from $z = \zeta + c^2/\zeta$ with $c = ${c}$ m, applied to the circle centred at $\zeta_c = ${my === 0 ? `-${ex}` : `-${ex} + ${my}i`}$ m that passes through the critical point $\zeta = c$. Air ($\rho = 1.225$ kg/m³) approaches at ${V} m/s and ${alpha}° angle of attack. Using the Kutta condition, find ${askLift ? "the lift per metre of span" : "the circulation"}.`,
        answerLabel: askLift ? "L′ =" : "Γ =",
        answer: { type: "numeric", value: ans, unit: askLift ? "N/m" : "m^2/s", relTol: 0.01 },
        hints: [
          md`The radius is $a = |c - \zeta_c|$, and the radius to $\zeta = c$ points at angle $-\beta$, with $\tan\beta = ${my}/(${c} + ${ex})$.`,
          md`Kutta: the rear stagnation point must sit at the critical point, which needs $\Gamma = 4\pi aV\sin(\alpha + \beta)$.`,
          ...(askLift ? [md`Kutta–Joukowski: $L' = \rho V\Gamma$.`] : []),
        ],
        solution: [
          md`$a = \sqrt{(${c} + ${ex})^2 + ${my}^2} = ${fmt(a, 4)}$ m and $\beta = \arctan\dfrac{${my}}{${fmt(c + ex, 4)}} = ${fmt(beta / deg, 3)}°$.`,
          md`$\Gamma = 4\pi\times${fmt(a, 4)}\times${V}\times\sin(${alpha}° + ${fmt(beta / deg, 3)}°) = ${fmt(G, 4)}$ m²/s.`,
          ...(askLift ? [md`$L' = \rho V\Gamma = 1.225\times${V}\times${fmt(G, 4)} = ${fmt(ans, 4)}$ N/m.`] : []),
          md`With chord $\approx 4c = ${fmt(4 * c, 3)}$ m this is $C_L \approx ${fmt((2 * G) / (V * 4 * c), 3)}$.`,
        ],
        misconceptions: [
          { value: 4 * Math.PI * a * V * Math.sin(alpha * deg) * k, errorType: "conceptual" as const, message: "Camber tilts the circle: the critical point sits at angle −β, so the stagnation point must move through α + β." },
          { value: 2 * Math.PI * a * V * Math.sin(alpha * deg + beta) * k, errorType: "algebraic" as const, message: "Setting dW/dζ = 0 at the critical point gives Γ = 4πaV sin(α + β): the stream and doublet each contribute 2πaV sin(α + β)." },
          { value: 4 * Math.PI * c * V * Math.sin(alpha * deg + beta) * k, errorType: "assumption" as const, message: "The circle's radius is |c − ζ_c|, a little larger than c: that extra size is what makes the airfoil thick." },
        ],
      };
    },
  },
  {
    id: "conf-cl",
    conceptId: "conformal-mapping",
    kind: "standard",
    difficulty: 3,
    context: "lift coefficient of a Joukowski airfoil",
    generate(rng) {
      const eps = rng.pick([0.05, 0.1, 0.15]);
      const m = rng.pick([0.02, 0.04, 0.06]);
      const alpha = rng.pick([0, 2, 3, 5]);
      const { a, beta } = circle(1, eps, m);
      const ans = 2 * Math.PI * a * Math.sin(alpha * deg + beta);
      return {
        prompt: md`A Joukowski airfoil is the image under $z = \zeta + c^2/\zeta$ of the circle through $\zeta = c$ centred at $\zeta_c = c(-${eps} + ${m}i)$. Taking its chord as $4c$, what is its ideal (Kutta) lift coefficient at $\alpha = ${alpha}°$?`,
        answerLabel: "C_L =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`$a/c = \sqrt{(1 + \varepsilon)^2 + m^2}$ and $\tan\beta = m/(1 + \varepsilon)$.`, md`$L' = \rho V\Gamma$ with $\Gamma = 4\pi aV\sin(\alpha + \beta)$, and $C_L = L'/(\tfrac12\rho V^2\cdot 4c) = 2\pi\,(a/c)\sin(\alpha + \beta)$.`],
        solution: [
          md`$a/c = \sqrt{${fmt((1 + eps) ** 2, 4)} + ${fmt(m * m, 3)}} = ${fmt(a, 4)}$, $\beta = \arctan(${m}/${1 + eps}) = ${fmt(beta / deg, 3)}°$.`,
          md`$C_L = 2\pi\times${fmt(a, 4)}\times\sin(${alpha}° + ${fmt(beta / deg, 3)}°) = ${fmt(ans, 4)}$.`,
          md`The zero-lift angle is $-\beta = ${fmt(-beta / deg, 3)}°$ (camber), and the slope $2\pi a/c$ is a little above $2\pi$ (thickness). A real, viscous airfoil falls slightly below both.`,
        ],
        misconceptions: [
          { value: 2 * Math.PI * Math.sin(alpha * deg), errorType: "conceptual" as const, message: "That's the flat plate. Camber adds β to the angle and thickness enlarges the circle." },
          { value: 2 * Math.PI * a * Math.sin(alpha * deg), errorType: "conceptual" as const, message: "Camber shifts the zero-lift angle to −β: use sin(α + β)." },
          { value: 2 * Math.PI * Math.sin(alpha * deg + beta), errorType: "conceptual" as const, message: "Thickness makes the circle larger than c, multiplying the lift by a/c." },
        ],
      };
    },
  },
  {
    id: "conf-concept",
    conceptId: "conformal-mapping",
    kind: "conceptual",
    difficulty: 2,
    context: "conformal maps and the Kutta condition",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why must the circulation round a Joukowski airfoil take the Kutta value?",
          options: ["Any other value leaves the rear stagnation point off the critical point, and the mapped flow turns round the sharp trailing edge at infinite speed", "It makes the drag zero", "Circulation is conserved, so it must equal the circle's", "It makes the flow irrotational"],
          fb: ["Right. dz/dζ = 0 at the trailing edge, so dw/dz is finite only if dW/dζ = 0 there too. Real flow can't turn a sharp edge, so the boundary layer sheds vorticity until this holds.", "Ideal flow has zero drag for every circulation.", "Every value of Γ gives a valid ideal flow; the Kutta condition picks one.", "The flow is irrotational for every Γ: the circulation sits inside the body."],
        },
        {
          prompt: "An analytic map z = f(ζ) with f′(ζ₀) ≠ 0 preserves, near ζ₀:",
          options: ["angles between curves, including their sense", "lengths", "areas", "the shape of large circles"],
          fb: ["Right. Near ζ₀ every small vector is rotated by arg f′ and scaled by |f′|, so angles survive while sizes change.", "Lengths scale by |f′(ζ₀)|.", "Areas scale by |f′(ζ₀)|².", "Only infinitesimal shapes survive; large circles generally become other curves."],
        },
        {
          prompt: "A circle through ζ = ±c centred on the imaginary axis (above the origin) maps under z = ζ + c²/ζ to:",
          options: ["a circular-arc camber line with zero thickness", "a symmetric airfoil", "an ellipse", "a thick cambered airfoil"],
          fb: ["Right. Passing through both critical points collapses the circle to a two-sided arc of height 2m for centre im (camber h/chord = m/2).", "A symmetric airfoil needs the centre on the real axis, shifted left.", "An ellipse comes from a circle centred at the origin, inside neither critical point.", "Thickness needs the centre shifted left as well, so the circle encloses ζ = −c."],
        },
        {
          prompt: "How are velocities in the airfoil plane (w) and the circle plane (W) related?",
          options: ["dw/dz = (dW/dζ) / (dz/dζ)", "dw/dz = (dW/dζ)·(dz/dζ)", "They are equal everywhere", "dw/dz = dW/dζ + dz/dζ"],
          fb: ["Right: the chain rule. Far away dz/dζ → 1, so the free stream is the same in both planes.", "The chain rule divides: dw/dz = (dW/dζ)(dζ/dz).", "Only far away, where dz/dζ → 1.", "Derivatives compose by the chain rule, not by adding."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A conformal map acts locally like multiplication by f′; where f′ = 0, angles multiply."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "conf-strut-transfer",
    conceptId: "conformal-mapping",
    kind: "transfer",
    difficulty: 4,
    context: "cavitation on a hydrofoil strut",
    alsoExercises: ["potential-flow", "bernoulli"],
    generate(rng) {
      const ratio = rng.pick([0.1, 0.15, 0.2, 0.25]);
      const h = rng.pick([1, 1.5, 2]);
      const rho = 1025;
      const pinf = 101300 + rho * 9.81 * h;
      const dp = pinf - 2300;
      const k = (1 + ratio) ** 2 - 1;
      const ans = Math.sqrt((2 * dp) / (rho * k));
      return {
        prompt: md`A hydrofoil boat's vertical strut has an elliptical cross-section, thickness ${Math.round(ratio * 100)}% of its length, aligned with the flow. Model the section as the Joukowski image of a circle and the sea water ($\rho = 1025$ kg/m³) as ideal. Atmospheric pressure is 101.3 kPa and the vapour pressure 2.3 kPa. At what boat speed does cavitation first appear on the strut ${h} m below the surface?`,
        answerLabel: "V =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.01 },
        hints: [
          md`An ellipse with semi-axes $A$ (along the flow) and $B$ is the image of $|\zeta| = a$ under $z = \zeta + c^2/\zeta$, with $A = a + c^2/a$ and $B = a - c^2/a$.`,
          md`On the circle the speed is largest at $\zeta = ia$: $|dW/d\zeta| = 2V$, while $|dz/d\zeta| = 1 + c^2/a^2$ there. This gives $V_{\max} = V(1 + B/A)$.`,
          md`Cavitation starts when $p_\infty - \tfrac12\rho\left(V_{\max}^2 - V^2\right)$ falls to the vapour pressure, with $p_\infty = p_{\text{atm}} + \rho g h$.`,
        ],
        solution: [
          md`$V_{\max} = \dfrac{2Va^2}{a^2 + c^2}$, and $\dfrac{A + B}{A} = \dfrac{2a}{a + c^2/a} = \dfrac{2a^2}{a^2 + c^2}$, so $V_{\max} = V(1 + B/A) = ${fmt(1 + ratio, 3)}V$ and $C_{p,\min} = 1 - ${fmt(1 + ratio, 3)}^2 = ${fmt(-k, 4)}$.`,
          md`$p_\infty = 101\,300 + 1025\times9.81\times${h} = ${fmt(pinf, 5)}$ Pa.`,
          md`$p_\infty - p_v = \tfrac12\rho V^2\times${fmt(k, 4)}$ gives $V = \sqrt{\dfrac{2\times${fmt(dp, 5)}}{1025\times${fmt(k, 4)}}} = ${fmt(ans, 3)}$ m/s (${fmt(ans * 1.94384, 3)} knots).`,
          "A circular strut would cavitate at less than half that speed: slenderness keeps the suction peak low. In practice ventilation from the free surface and the real boundary layer change the details, so designers keep a margin below this estimate.",
        ],
        misconceptions: [
          { value: Math.sqrt((2 * dp) / (rho * 3)), errorType: "conceptual" as const, message: "That's a circular cylinder (C_p,min = −3). The ellipse's peak speed is only V(1 + B/A)." },
          { value: Math.sqrt((2 * (101300 - 2300)) / (rho * k)), errorType: "assumption" as const, message: "Include the hydrostatic pressure ρgh at the strut's depth." },
          { value: Math.sqrt((2 * dp) / (rho * (1 + ratio) ** 2)), errorType: "conceptual" as const, message: "C_p = 1 − (V_max/V)²: the pressure drop is ½ρ(V_max² − V²), not ½ρV_max²." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "conformal-mapping",
  minutes: 50,
  objective: "Use conformal maps to carry a known potential flow onto a new geometry, map a circle to a Joukowski airfoil, and apply the Kutta condition to find the circulation and lift.",
  stages: [
    {
      kind: "motivation",
      title: "Solve once, reuse everywhere",
      body: md`The [[potential-flow|flow past a circle]] is easy: a stream, a doublet and a vortex. The flow past a wing section is not. In 1910 Joukowski found a function that turns a circle into a wing-like shape, and because analytic functions preserve the structure of ideal flow, it turns the easy flow into the hard one too. With Kutta's condition for the sharp trailing edge, this gave the first quantitative theory of airfoil lift, the $2\pi$ lift slope you met in [[airfoil-lift]]. The airfoil instrument computes its flow exactly this way; here you take the machinery apart.`,
    },
    {
      kind: "intuition",
      title: "Maps that keep angles",
      body: md`Near a point $\zeta_0$, an [[complex-analysis|analytic]] map behaves like $z - z_0 \approx f'(\zeta_0)(\zeta - \zeta_0)$: every small arrow is turned by $\arg f'(\zeta_0)$ and stretched by $|f'(\zeta_0)|$, the same for all directions. So tiny squares become tiny squares and right angles stay right angles. That is what *conformal* means.

The square grid of a uniform stream, its streamlines and equipotentials, therefore maps to a curved grid that still crosses at right angles: another ideal flow. The exceptions are *critical points*, where $f'(\zeta_0) = 0$. There $z - z_0 \approx \tfrac12 f''(\zeta_0)(\zeta - \zeta_0)^2$, and angles are doubled.`,
      question: {
        type: "choice",
        prompt: "Under z = ζ², two lines crossing at 90° at ζ = 0 map to curves meeting at:",
        options: ["180°: angles double at a critical point", "90°", "45°", "0°"],
        explanation: "f′(0) = 0, so the map is not conformal there: arguments double, so a 90° corner opens out to a straight line. This is how corner flows come from a uniform stream.",
      },
    },
    {
      kind: "formal",
      title: "Joukowski's map and the Kutta condition",
      body: md`**Transplanting a flow.** If $W(\zeta)$ is the complex potential of a flow in the $\zeta$-plane and $z = f(\zeta)$ is conformal, then $w(z) = W(\zeta(z))$ is a complex potential in the $z$-plane: a composition of analytic functions is analytic. Streamlines, including solid boundaries, map to streamlines; circulation and source strengths are unchanged; and by the chain rule
$$\frac{dw}{dz} = \frac{dW/d\zeta}{dz/d\zeta}.$$

**The Joukowski map** $z = \zeta + c^2/\zeta$ has critical points $\zeta = \pm c$ and $z \approx \zeta$ far away, so the free stream is the same in both planes. It takes
- the circle $|\zeta| = c$ to the slit from $-2c$ to $2c$ (a flat plate);
- a circle $|\zeta| = a > c$ to an ellipse with semi-axes $a \pm c^2/a$;
- a circle through $\zeta = c$ centred at $-\varepsilon c$ to a symmetric airfoil with chord $\approx 4c$ and thickness $t/c \approx 1.3\varepsilon$ for small $\varepsilon$;
- a circle through $\pm c$ centred at $imc$ to a circular arc of camber $h/\text{chord} = m/2$; both shifts together give a cambered airfoil.

Near $\zeta = c$, $z - 2c = (\zeta - c)^2/\zeta$: the circle's smooth edge (an angle of $180°$ measured through the fluid) opens to $360°$, a cusped trailing edge.

**Flow and the Kutta condition.** For a circle of radius $a$ centred at $\mu$, a stream $V$ at angle $\alpha$ and clockwise circulation $\Gamma$,
$$W(\zeta) = V\left[(\zeta - \mu)e^{-i\alpha} + \frac{a^2e^{i\alpha}}{\zeta - \mu}\right] + \frac{i\Gamma}{2\pi}\ln(\zeta - \mu).$$
Every $\Gamma$ gives a valid ideal flow. But $dz/d\zeta = 0$ at the trailing edge, so $dw/dz$ is infinite there unless $dW/d\zeta = 0$ too: the rear stagnation point must sit on the critical point. With $c - \mu = ae^{-i\beta}$ this fixes
$$\Gamma = 4\pi aV\sin(\alpha + \beta), \qquad L' = \rho V\Gamma, \qquad C_L = 2\pi\,\frac{a}{c}\sin(\alpha + \beta)\ \ (\text{chord} \approx 4c).$$
The zero-lift angle is $-\beta \approx -2h/c$ (camber), and thickness raises the slope by $a/c \approx 1 + \varepsilon$. A thin flat plate recovers $C_L = 2\pi\sin\alpha \approx 2\pi\alpha$.`,
    },
    {
      kind: "visualize",
      title: "Through the Joukowski map",
      simId: "conformal-map",
      params: { view: 0, eps: 0.1, m: 0 },
      intro: md`Left: the $\zeta$-plane, with the circle through the critical point $\zeta = 1$ (here $c = 1$) and a polar grid around it. Right: the images under $z = \zeta + 1/\zeta$. Drag the probe on the left: its little right-angled cross is mapped too, and the readouts give $|f'|$ and $\arg f'$.`,
      prediction: {
        type: "choice",
        prompt: "The circle is shifted left by ε = 0.1 so it still passes through ζ = 1 but now encloses ζ = −1. What does it map to?",
        options: ["A symmetric airfoil with a sharp trailing edge", "An ellipse", "A flat plate", "A slightly larger circle"],
        explanation: "The point ζ = 1 on the circle is a critical point, so the smooth circle folds into a cusp there; the rest becomes a rounded nose and a thickness of about 12% of the chord.",
      },
      explore: md`Set $\varepsilon = m = 0$ for the flat plate, then raise only $m$ for a circular arc, then both. Drag the probe around: the image cross stays square, scaled by $|f'|$; bring it to $\zeta = 1$ and the right angle opens out to a straight line. Switch to streamlines and vary the circulation. Below the Kutta value the rear stagnation point sits on the upper surface and the flow whips round the trailing edge, which in ideal flow means infinite speed; at $\Gamma/\Gamma_{\text{Kutta}} = 1$ the flow leaves the edge smoothly; above it, the stagnation point moves onto the lower surface.`,
    },
    {
      kind: "worked",
      title: "Worked example: lift of a Joukowski airfoil",
      problem: md`Take $c = 0.25$ m, a circle through $\zeta = c$ centred at $\mu = c(-0.1 + 0.04i)$, air at $\rho = 1.225$ kg/m³ and 30 m/s, and $\alpha = 4°$. Describe the section, then find the circulation, the lift per metre of span and $C_L$.`,
      steps: [
        { label: "Geometry", body: md`$\mu = (-0.025 + 0.010i)$ m, so $a = |c - \mu| = 0.25\sqrt{1.1^2 + 0.04^2} = 0.2752$ m and $\tan\beta = 0.04/1.1$, $\beta = 2.08°$. Mapping the circle point by point gives a section with chord 1.008 m (close to $4c$), 11.8% thick, with 1.8% camber.` },
        { label: "Kutta", body: md`$\Gamma = 4\pi aV\sin(\alpha + \beta) = 4\pi\times0.2752\times30\times\sin6.08° = 10.99$ m²/s.` },
        { label: "Lift", body: md`$L' = \rho V\Gamma = 1.225\times30\times10.99 = 404$ N per metre of span.` },
        { label: "Coefficient", body: md`$C_L = L'/(\tfrac12\rho V^2\,\text{chord}) = 404/(551.3\times1.008) = 0.727$. Thin-airfoil theory, $2\pi(\alpha + \beta)$, gives 0.667: thickness adds about 10% through the factor $a/c = 1.10$, and the chord being slightly longer than $4c$ takes back about 1%.` },
        { label: "Reality check", body: md`Measured lift slopes of real sections are slightly *below* $2\pi$, because the boundary layer thickens toward the trailing edge and weakens the circulation a little. Ideal theory with the Kutta condition still predicts the lift to within roughly 10% below stall.` },
      ],
      takeaway: "Geometry fixes a and β; the Kutta condition turns them into Γ; Kutta–Joukowski turns Γ into lift.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "conf-ellipse" },
    { kind: "independent", title: "On your own", templateIds: ["conf-scale", "conf-kutta", "conf-cl", "conf-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what a conformal map preserves and why it carries one ideal flow to another, how the Joukowski map makes an airfoil from a circle, and how the Kutta condition fixes the lift.",
      keyIdeas: ["Locally multiplication by f′: rotate and scale, so angles kept where f′ ≠ 0", "Composition of analytic functions is analytic: streamlines map to streamlines", "dw/dz = (dW/dζ)/(dz/dζ); free stream unchanged as z ≈ ζ far away", "z = ζ + c²/ζ: critical points ±c; circle through c becomes a cusped airfoil", "Kutta: rear stagnation point on the critical point, Γ = 4πaV sin(α + β)", "L′ = ρVΓ; C_L ≈ 2π(a/c) sin(α + β)"],
      modelAnswer: md`An analytic map acts near each point like multiplication by $f'$, so where $f' \ne 0$ it rotates and scales all small arrows equally and preserves angles. A composition of analytic functions is analytic, so a complex potential in one plane becomes a complex potential in the other: streamlines and solid boundaries map to streamlines and boundaries, and velocities follow from $dw/dz = (dW/d\zeta)/(dz/d\zeta)$. The Joukowski map $z = \zeta + c^2/\zeta$ leaves the far field unchanged and has critical points at $\pm c$; a circle through $\zeta = c$ that encloses $-c$ becomes an airfoil whose cusped trailing edge is the image of the critical point, with thickness set by a leftward shift of the centre and camber by an upward one. Any circulation gives an ideal flow, but only one puts the rear stagnation point on the critical point so that the velocity at the trailing edge is finite: $\Gamma = 4\pi aV\sin(\alpha + \beta)$. The lift is $\rho V\Gamma$ per unit span, so $C_L \approx 2\pi(a/c)\sin(\alpha + \beta)$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- The [[airfoil-lift|airfoil]] instrument computes its streamlines and pressures with exactly this map.
- Kármán–Trefftz maps give a finite trailing-edge angle, and Schwarz–Christoffel maps take a half-plane to any polygon: flow over steps, through slots and into channels.
- Panel methods replaced conformal maps for arbitrary shapes, but they are checked against Joukowski airfoils, whose exact answers are known.
- The same maps give fringe fields of capacitors in [[electric-potential|electrostatics]] and heat flow round corners in [[heat-conduction]].
- What ideal theory leaves out, [[flow-separation]] and stall, starts where the boundary layer can no longer follow the surface.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["conf-kutta", "conf-scale", "conf-strut-transfer"], count: 3, pass: 2 / 3 },
  ],
};
