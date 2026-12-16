import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

/** Signed term for display: " + 3x", " - x", " + 2" (v = ""), or "" when the coefficient is zero. */
function term(c: number, v: string) {
  if (c === 0) return "";
  const mag = Math.abs(c) === 1 && v ? v : `${Math.abs(c)}${v}`;
  return ` ${c < 0 ? "-" : "+"} ${mag}`;
}

type C = [number, number];
const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cinv = (a: C): C => {
  const d = a[0] * a[0] + a[1] * a[1];
  return [a[0] / d, -a[1] / d];
};

export const templates: ProblemTemplate[] = [
  {
    id: "cplx-conjugate",
    conceptId: "complex-analysis",
    kind: "standard",
    difficulty: 2,
    context: "stream function from a potential",
    generate(rng) {
      const A = rng.pick([1, 2, 3]);
      const B = rng.pick([-3, -2, -1, 1, 2, 3]);
      const Cc = rng.pick([-3, -2, -1, 1, 2, 3]);
      const phi = md`${A === 1 ? "" : A}(x^2 - y^2)${term(B, "x")}${term(Cc, "y")}`;
      const expr = `${2 * A}*x*y + (${B})*y - (${Cc})*x`;
      return {
        prompt: md`A plane irrotational flow has velocity potential $\phi = ${phi}$. Find its stream function $\psi$ (the harmonic conjugate of $\phi$), up to an added constant.`,
        answerLabel: "ψ =",
        answer: { type: "expression", expr, variables: ["x", "y"], upToConstant: true },
        hints: [md`The Cauchy–Riemann equations for $w = \phi + i\psi$: $\psi_y = \phi_x$ and $\psi_x = -\phi_y$.`, md`Integrate $\psi_y = ${2 * A}x${term(B, "")}$ with respect to $y$, leaving an unknown $g(x)$; then use $\psi_x = -\phi_y$ to find $g$.`],
        solution: [
          md`$\phi_x = ${2 * A}x${term(B, "")}$ and $\phi_y = ${-2 * A}y${term(Cc, "")}$.`,
          md`$\psi_y = \phi_x$ gives $\psi = ${2 * A}xy${term(B, "y")} + g(x)$.`,
          md`$\psi_x = ${2 * A}y + g'(x)$ must equal $-\phi_y = ${2 * A}y${term(-Cc, "")}$, so $g(x) = ${-Cc === 1 ? "" : -Cc === -1 ? "-" : -Cc}x + \text{const}$.`,
          md`$\psi = ${2 * A}xy${term(B, "y")}${term(-Cc, "x")}$. Together, $w = \phi + i\psi = ${A === 1 ? "" : A}z^2 + (${B}${Cc < 0 ? "+" : "-"}${Math.abs(Cc) === 1 ? "" : Math.abs(Cc)}i)z$: a corner flow plus a uniform stream.`,
        ],
        misconceptions: [
          { value: `${2 * A}*x*y + (${B})*y + (${Cc})*x`, errorType: "sign" as const, message: "ψ_x = −φ_y, with a minus sign: the y-term of φ gives −(coefficient)·x in ψ." },
          { value: `-(${expr})`, errorType: "sign" as const, message: "That's −ψ. With w = φ + iψ analytic, ψ_y = +φ_x." },
          { value: `${A}*x*y + (${B})*y - (${Cc})*x`, errorType: "algebraic" as const, message: "Check by differentiating: ∂ψ/∂y must equal ∂φ/∂x, which includes 2Ax." },
        ],
      };
    },
  },
  {
    id: "cplx-velocity",
    conceptId: "complex-analysis",
    kind: "standard",
    difficulty: 2,
    context: "velocity from a complex potential",
    generate(rng) {
      const kind = rng.pick(["cylinder", "corner", "source"] as const);
      let prompt: string;
      let dw: C;
      let psi: number;
      let steps: string[];
      if (kind === "cylinder") {
        const U = rng.pick([5, 10, 20]);
        const [x, y] = rng.pick<C>([[1, 1], [2, 1], [-1, 1.5], [1.5, -1]]);
        const z: C = [x, y];
        const iz2 = cinv(cmul(z, z));
        dw = [U * (1 - iz2[0]), -U * iz2[1]];
        const iz = cinv(z);
        psi = U * (y + iz[1]);
        prompt = md`Flow past a cylinder of radius 1 m has complex potential $w = ${U}\left(z + \dfrac{1}{z}\right)$ m²/s, with $z = x + iy$ in metres. What is the vertical velocity component $v$ at $(${x}, ${y})$?`;
        steps = [md`$\dfrac{dw}{dz} = ${U}\left(1 - \dfrac{1}{z^2}\right)$. At $z = ${x} ${y < 0 ? "-" : "+"} ${Math.abs(y)}i$: $z^2 = ${fmt(x * x - y * y, 3)} ${2 * x * y < 0 ? "-" : "+"} ${fmt(Math.abs(2 * x * y), 3)}i$.`];
      } else if (kind === "corner") {
        const A = rng.pick([0.5, 1, 2]);
        const [x, y] = rng.pick<C>([[2, 1], [1, 1], [3, 1], [1.5, 2]]);
        const z2 = cmul([x, y], [x, y]);
        dw = [3 * A * z2[0], 3 * A * z2[1]];
        psi = A * (3 * x * x * y - y * y * y);
        prompt = md`The complex potential $w = ${A}z^3$ (m²/s, $z$ in metres) describes flow in a 60° corner. What is the vertical velocity component $v$ at $(${x}, ${y})$?`;
        steps = [md`$\dfrac{dw}{dz} = ${3 * A}z^2$, and $z^2 = ${fmt(z2[0], 3)} + ${fmt(z2[1], 3)}i$.`];
      } else {
        const U = rng.pick([2, 5]);
        const Q = rng.pick([4, 6, 10]);
        const [x, y] = rng.pick<C>([[1, 1], [-1, 1], [2, -1], [0.5, 1]]);
        const iz = cinv([x, y]);
        dw = [U + (Q / (2 * Math.PI)) * iz[0], (Q / (2 * Math.PI)) * iz[1]];
        psi = U * y + (Q / (2 * Math.PI)) * Math.atan2(y, x);
        prompt = md`A source of ${Q} m²/s at the origin in a ${U} m/s stream has complex potential $w = ${U}z + \dfrac{${Q}}{2\pi}\ln z$. What is the vertical velocity component $v$ at $(${x}, ${y})$ m?`;
        steps = [md`$\dfrac{dw}{dz} = ${U} + \dfrac{${Q}}{2\pi z}$, and $\dfrac{1}{z} = ${fmt(iz[0], 3)} ${iz[1] < 0 ? "-" : "+"} ${fmt(Math.abs(iz[1]), 3)}i$.`];
      }
      const v = -dw[1];
      return {
        prompt,
        answerLabel: "v =",
        answer: { type: "numeric", value: v, unit: "m/s", relTol: 0.005 },
        hints: [md`The complex velocity is $\dfrac{dw}{dz} = u - iv$.`, md`So $v$ is *minus* the imaginary part of $dw/dz$.`],
        solution: [
          ...steps,
          md`$\dfrac{dw}{dz} = ${fmt(dw[0], 4)} ${dw[1] < 0 ? "-" : "+"} ${fmt(Math.abs(dw[1]), 4)}i = u - iv$.`,
          md`So $u = ${fmt(dw[0], 4)}$ m/s and $v = ${fmt(v, 4)}$ m/s.`,
        ],
        misconceptions: [
          { value: dw[1], errorType: "sign" as const, message: "dw/dz = u − iv, so v is minus its imaginary part." },
          { value: psi, errorType: "conceptual" as const, message: "That's ψ, the stream function's value. Velocities come from the derivative dw/dz." },
          { value: dw[0], errorType: "conceptual" as const, message: "That's u, the real part of dw/dz. The question asks for v." },
        ],
      };
    },
  },
  {
    id: "cplx-oval",
    conceptId: "complex-analysis",
    kind: "standard",
    difficulty: 3,
    context: "stagnation points of a Rankine oval",
    generate(rng) {
      const U = rng.pick([2, 5, 10]);
      const b = rng.pick([0.5, 1, 2]);
      const m = rng.pick([5, 10, 20]);
      const ans = Math.sqrt(b * b + (m * b) / (Math.PI * U));
      return {
        prompt: md`A source and a sink, each of strength ${m} m²/s, sit at $z = -${b}$ m and $z = +${b}$ m in a ${U} m/s stream:
$$w = ${U}z + \frac{${m}}{2\pi}\ln(z + ${b}) - \frac{${m}}{2\pi}\ln(z - ${b}).$$
The dividing streamline is a closed oval (a Rankine oval). How far from the centre are its stagnation points?`,
        answerLabel: "x_s =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.005 },
        hints: [md`Stagnation points are where $dw/dz = 0$.`, md`$\dfrac{1}{z + b} - \dfrac{1}{z - b} = \dfrac{-2b}{z^2 - b^2}$, so $dw/dz = U - \dfrac{mb}{\pi(z^2 - b^2)}$.`],
        solution: [
          md`$dw/dz = 0$ when $z^2 - b^2 = \dfrac{mb}{\pi U} = \dfrac{${m}\times${b}}{\pi\times${U}} = ${fmt((m * b) / (Math.PI * U), 4)}$ m².`,
          md`$z = \pm\sqrt{${b * b} + ${fmt((m * b) / (Math.PI * U), 4)}} = \pm${fmt(ans, 4)}$ m, on the axis, upstream and downstream.`,
          "Flow between source and sink stays inside the oval; the stream passes round it as if it were a solid body.",
        ],
        misconceptions: [
          { value: Math.sqrt((m * b) / (Math.PI * U)), errorType: "algebraic" as const, message: "z² − b² = mb/(πU): add b² before taking the square root." },
          { value: Math.sqrt(b * b + (m * b) / (2 * Math.PI * U)), errorType: "algebraic" as const, message: "The two log terms combine to −2b/(z² − b²); the factor 2 cancels the 2π, leaving π." },
          { value: b + m / (2 * Math.PI * U), errorType: "conceptual" as const, message: "That's the half-body result for a source alone. The sink pulls the stagnation points closer." },
        ],
      };
    },
  },
  {
    id: "cplx-harmonic",
    conceptId: "complex-analysis",
    kind: "standard",
    difficulty: 3,
    context: "harmonic part of an analytic function",
    generate(rng) {
      const a = rng.pick([1, 2, 3, -1, -2]);
      const [x, y] = rng.pick<C>([[1, 2], [2, 1], [1, 1], [2, -1], [1, 3]]);
      const ans = a * (3 * x * x * y - y * y * y);
      return {
        prompt: md`$u(x, y) = ${a === 1 ? "" : a === -1 ? "-" : a}x^3 + b\,xy^2$ is the real part of an analytic function $f = u + iv$ for exactly one value of $b$. Find that $b$, then the imaginary part $v$ with $v(0, 0) = 0$. What is $v(${x}, ${y})$?`,
        answerLabel: "v =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: [md`The real part of an analytic function is harmonic: $u_{xx} + u_{yy} = 0$.`, md`Then $v_y = u_x$ and $v_x = -u_y$.`],
        solution: [
          md`$u_{xx} + u_{yy} = ${6 * a}x + 2bx = 0$ for all $x$, so $b = ${-3 * a}$.`,
          md`$v_y = u_x = ${3 * a}x^2 ${-3 * a < 0 ? "-" : "+"} ${Math.abs(3 * a)}y^2$ gives $v = ${3 * a}x^2y ${a < 0 ? "+" : "-"} ${Math.abs(a) === 1 ? "" : Math.abs(a)}y^3 + g(x)$; $v_x = ${6 * a}xy = -u_y$ forces $g' = 0$, and $v(0,0) = 0$ makes $g = 0$.`,
          md`$v(${x}, ${y}) = ${a}\,(3\cdot${x * x}\cdot(${y}) - (${y * y * y})) = ${ans}$. In fact $f = ${a === 1 ? "" : a === -1 ? "-" : a}z^3$.`,
        ],
        misconceptions: [
          { value: -ans, errorType: "sign" as const, message: "v_y = +u_x and v_x = −u_y. Check the sign by differentiating your v." },
          { value: a * (x * x * x - 3 * x * y * y), errorType: "conceptual" as const, message: "That's u at the point. The question asks for the conjugate v." },
        ],
      };
    },
  },
  {
    id: "cplx-concept",
    conceptId: "complex-analysis",
    kind: "conceptual",
    difficulty: 2,
    context: "analytic functions and flows",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Which of these is an analytic function of z = x + iy?",
          options: ["eˣcos y + i eˣsin y", "eˣcos y − i eˣsin y", "x² + y² + 2ixy", "x² − y² − 2ixy"],
          fb: ["Right: it is e^z, and u_x = v_y = eˣcos y, u_y = −v_x = −eˣsin y.", "That's the conjugate of e^z; u_x = eˣcos y but v_y = −eˣcos y.", "u_y = 2y but −v_x = −2y: the second Cauchy–Riemann equation fails off the real axis.", "That's the conjugate of z²; conjugating reverses orientation and breaks Cauchy–Riemann."],
        },
        {
          prompt: "For a complex potential w = φ + iψ, the derivative dw/dz equals:",
          options: ["u − iv", "u + iv", "φ + iψ", "the speed |u|"],
          fb: ["Right: dw/dz = φ_x + iψ_x = u − iv. Its modulus is the speed, its argument minus the flow direction.", "The sign of the imaginary part is flipped: ψ_x = −v.", "That's w itself, not its derivative.", "Only its modulus is the speed; dw/dz also carries the direction."],
        },
        {
          prompt: "The Cauchy–Riemann equations for w = φ + iψ say what about the flow?",
          options: ["It is irrotational and incompressible", "It is steady and inviscid", "It is incompressible and inviscid", "It is two-dimensional and steady"],
          fb: ["Right: u = φ_x = ψ_y and v = φ_y = −ψ_x hold together exactly when ∇×u = 0 (a potential exists) and ∇·u = 0 (a stream function exists).", "Steadiness and viscosity don't enter the equations.", "Incompressibility gives ψ, but irrotationality is what gives φ.", "Two-dimensionality is assumed, but steadiness isn't what the equations express."],
        },
        {
          prompt: "Lines of constant φ and lines of constant ψ cross at right angles everywhere except:",
          options: ["where dw/dz = 0 (stagnation points)", "on solid walls", "far from any body", "nowhere: they always cross at right angles"],
          fb: ["Right. ∇φ·∇ψ = 0 by Cauchy–Riemann, but at a stagnation point both gradients vanish, so the angle is undefined (several curves meet there).", "Walls are streamlines, and equipotentials meet them at right angles.", "Far away the flow is a uniform stream: a square grid.", "At stagnation points both gradients vanish; for w = z² the lines meet at 45° there."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Use u_x = v_y and u_y = −v_x, and dw/dz = u − iv."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cplx-heat-transfer",
    conceptId: "complex-analysis",
    kind: "transfer",
    difficulty: 3,
    context: "heat flow from a harmonic conjugate",
    alsoExercises: ["heat-conduction"],
    generate(rng) {
      const mat = rng.pick([
        { name: "stainless steel", k: 16 },
        { name: "carbon steel", k: 45 },
        { name: "aluminium", k: 200 },
      ]);
      const A = rng.pick([500, 1000, 2000]);
      const [a, b] = rng.pick<C>([[0.1, 0.05], [0.2, 0.1], [0.05, 0.05], [0.1, 0.1]]);
      const ans = 2 * mat.k * A * a * b;
      return {
        prompt: md`In a large ${mat.name} plate ($k = ${mat.k}$ W/(m·K)) the steady temperature near a point is fitted by $T = 300 + ${A}(x^2 - y^2)$ K, with $x, y$ in metres and no variation through the thickness. How much heat per metre of thickness crosses the straight cut from $(0, 0)$ to $(${a}, ${b})$ m?`,
        answerLabel: "Q′ =",
        answer: { type: "numeric", value: ans, unit: "W/m", relTol: 0.005 },
        hints: [
          md`$T$ is harmonic, so it is the real part of an analytic function; its conjugate $\psi$ is constant along heat-flow lines.`,
          md`With $\mathbf q = -k\nabla T$ and Cauchy–Riemann, the heat crossing a curve from $P_1$ to $P_2$ is $k\,|\psi(P_2) - \psi(P_1)|$, whatever the curve's shape.`,
          md`$T - 300 = \operatorname{Re}(${A}z^2)$, so $\psi = ${2 * A}xy$.`,
        ],
        solution: [
          md`$T - 300 = ${A}\operatorname{Re}(z^2)$, so the conjugate is $\psi = ${A}\operatorname{Im}(z^2) = ${2 * A}xy$ (K).`,
          md`Across a curve with unit normal $\mathbf n$, $-k\nabla T\cdot\mathbf n\,ds = -k\,(T_x\,dy - T_y\,dx) = -k\,(\psi_y\,dy + \psi_x\,dx) = -k\,d\psi$.`,
          md`$Q' = k\,|\psi(${a}, ${b}) - \psi(0, 0)| = ${mat.k}\times${2 * A}\times${a}\times${b} = ${fmt(ans, 4)}$ W/m.`,
          "The same trick gives flow rates between streamlines in a fluid and the charge on a conductor in electrostatics: one function, three kinds of physics.",
        ],
        misconceptions: [
          { value: mat.k * A * a * b, errorType: "algebraic" as const, message: "Im(z²) = 2xy, so ψ = 2Axy." },
          { value: mat.k * A * Math.abs(a * a - b * b), errorType: "conceptual" as const, message: "That's k times the temperature difference between the ends of the cut. Heat flows across the cut, measured by the conjugate ψ." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "complex-analysis",
  minutes: 50,
  objective: "Test a function for complex differentiability with the Cauchy–Riemann equations, construct harmonic conjugates, and use a complex potential w = φ + iψ to get a plane flow's streamlines, velocity and stagnation points from one function.",
  stages: [
    {
      kind: "motivation",
      title: "One function for a whole flow",
      body: md`In [[potential-flow]] a plane flow needs two functions, the velocity potential $\phi$ and the stream function $\psi$, related by four partial derivatives. Those relations are exactly what makes $w = \phi + i\psi$ a differentiable function of the single [[complex-numbers|complex]] variable $z = x + iy$. Once you see that, a flow is just a function such as $z^2$ or $z + 1/z$: one derivative gives the velocity everywhere, its zeros are the stagnation points, and (next lesson) mapping $z$ to a new variable carries a solved flow onto a new shape. The same mathematics describes 2D [[electric-potential|electrostatics]], steady [[heat-conduction]] and groundwater seepage.`,
    },
    {
      kind: "intuition",
      title: "A derivative that ignores direction",
      body: md`On the real line, $h \to 0$ from two sides. In the complex plane $h$ can approach $0$ from any direction, and a complex derivative must give the same answer for all of them. That is a strong demand. $f(z) = z^2$ meets it: $\big((z + h)^2 - z^2\big)/h = 2z + h \to 2z$ from every direction. $f(z) = \bar z$ fails: $(\overline{z + h} - \bar z)/h = \bar h/h$, which is $+1$ for real $h$ and $-1$ for imaginary $h$.

Geometrically, a differentiable $f$ acts near each point like multiplication by the complex number $f'(z)$: a rotation and a uniform stretch. Tiny squares map to tiny squares. That is the root of everything in this lesson and the next.`,
      question: {
        type: "choice",
        prompt: "For f(z) = |z|², at a point z₀ ≠ 0, the difference quotient (f(z₀ + h) − f(z₀))/h for small h:",
        options: ["depends on the direction of h, so f′(z₀) doesn't exist", "tends to 2|z₀|", "tends to 2z₀", "tends to 0"],
        explanation: "|z₀ + h|² − |z₀|² ≈ z₀h̄ + z̄₀h, so the quotient is z̄₀ + z₀(h̄/h), and h̄/h depends on the direction of h. Only at z₀ = 0 does the dependence vanish.",
      },
    },
    {
      kind: "formal",
      title: "Cauchy–Riemann, harmonic functions and the complex potential",
      body: md`**Cauchy–Riemann.** Write $f = u + iv$. Approaching along $x$ gives $f' = u_x + iv_x$; along $y$ (where $h = i\,\delta y$) gives $f' = (u_y + iv_y)/i = v_y - iu_y$. Equating them:
$$u_x = v_y, \qquad u_y = -v_x.$$
Conversely, if the partial derivatives are continuous and satisfy these equations, $f$ is differentiable. A function differentiable throughout a region is **analytic** (holomorphic) there. Sums, products, quotients (away from zeros) and compositions of analytic functions are analytic: polynomials, $e^z$, $\sin z$, $\ln z$ (with a branch cut).

**Harmonic functions.** Differentiating the equations: $u_{xx} + u_{yy} = v_{yx} - v_{xy} = 0$, and likewise for $v$. So the real and imaginary parts of an analytic function satisfy [[laplacian|Laplace's equation]]. Given a harmonic $u$, its **harmonic conjugate** $v$ comes from integrating $v_y = u_x$, $v_x = -u_y$; it is unique up to a constant. Also $\nabla u\cdot\nabla v = u_xv_x + u_yv_y = 0$: level curves of $u$ and $v$ cross at right angles wherever $f' \ne 0$.

**The complex potential.** For 2D incompressible, irrotational flow, $u = \phi_x = \psi_y$ and $v = \phi_y = -\psi_x$: these are the Cauchy–Riemann equations for $w(z) = \phi + i\psi$. Irrotational gives $\phi$, incompressible gives $\psi$, and together they make $w$ analytic. Then
$$\frac{dw}{dz} = \phi_x + i\psi_x = u - iv \quad\text{(the complex velocity)},$$
the speed is $|dw/dz|$, and stagnation points are the zeros of $dw/dz$.

| Flow | $w(z)$ |
|---|---|
| Uniform stream, speed $U$ at angle $\alpha$ | $Ue^{-i\alpha}z$ |
| Source of strength $Q$ at $z_0$ | $\dfrac{Q}{2\pi}\ln(z - z_0)$ |
| Vortex, clockwise circulation $\Gamma$ | $\dfrac{i\Gamma}{2\pi}\ln(z - z_0)$ |
| Doublet | $\dfrac{\kappa}{z}$ |
| Flow in a corner of angle $\pi/n$ | $Az^n$ |
| Cylinder of radius $a$ | $U\left(z + \dfrac{a^2}{z}\right)$ |

(The vortex sign matches the clockwise convention of [[potential-flow]]; a counterclockwise vortex is $-\tfrac{i\Gamma}{2\pi}\ln z$.)

**Circulation and flux in one integral.** Around a closed counterclockwise curve $C$,
$$\oint_C \frac{dw}{dz}\,dz = \oint (u\,dx + v\,dy) + i\oint (u\,dy - v\,dx) = \Gamma_C + iQ_C,$$
the counterclockwise circulation plus $i$ times the net outflow. For $\frac{Q}{2\pi}\ln z$, $\oint dz/z = 2\pi i$ gives $iQ$: all the outflow, no circulation.`,
    },
    {
      kind: "visualize",
      title: "Streamlines and equipotentials of one function",
      simId: "complex-potential",
      params: { flow: 0, n: 2 },
      intro: md`Solid lines are streamlines ($\psi$ = const), blue lines equipotentials ($\phi$ = const), both drawn as contours of the real and imaginary parts of $w(z)$. Drag the probe: the readouts give $dw/dz$, the velocity, and the two Cauchy–Riemann residuals $\phi_x - \psi_y$ and $\phi_y + \psi_x$, found by finite differences.`,
      prediction: {
        type: "choice",
        prompt: "For w = z², flow into a 90° corner, what is the speed at the corner z = 0?",
        options: ["Zero: dw/dz = 2z vanishes there, a stagnation point", "Infinite, because the corner is sharp", "The same as everywhere else", "Undefined, because w isn't analytic there"],
        explanation: "dw/dz = 2z, so the speed is 2|z|: zero at the corner and growing linearly away from it.",
      },
      explore: md`Move the probe: for every analytic choice the residuals stay at round-off level and the two families of curves cross at right angles, except at stagnation points. Now set the corner exponent $n$ below 1, a flow turning round a *convex* corner: the speed at the tip becomes infinite. That is why a sharp trailing edge needs the Kutta condition in [[conformal-mapping]]. Try the cylinder with circulation and watch the stagnation points slide round. Finally choose the non-analytic pair: the second residual is no longer zero, the curves stop crossing at right angles, and $\phi$ and $\psi$ no longer describe the same flow.`,
    },
    {
      kind: "worked",
      title: "Worked example: from a potential to a corner flow",
      problem: md`Water ($\rho = 1000$ kg/m³) has velocity potential $\phi = 2(x^3 - 3xy^2)$ m²/s, with $x, y$ in metres. Check that it is a possible flow, find $\psi$ and $w$, identify the walls, and find the speed and pressure 0.5 m from the corner.`,
      steps: [
        { label: "Harmonic?", body: md`$\phi_{xx} = 12x$ and $\phi_{yy} = -12x$, so $\nabla^2\phi = 0$: irrotational *and* incompressible.` },
        { label: "Conjugate", body: md`$\psi_y = \phi_x = 6x^2 - 6y^2$ gives $\psi = 6x^2y - 2y^3 + g(x)$. Then $\psi_x = 12xy + g'(x)$ must equal $-\phi_y = 12xy$, so $g$ is constant: $\psi = 2(3x^2y - y^3)$.` },
        { label: "Recognise w", body: md`$\phi + i\psi = 2\big[(x^3 - 3xy^2) + i(3x^2y - y^3)\big] = 2z^3$. In polar form $w = 2r^3e^{3i\theta}$, so $\psi = 2r^3\sin3\theta$, which is zero on $\theta = 0$ and $\theta = 60°$: walls of a 60° corner.` },
        { label: "Velocity", body: md`$dw/dz = 6z^2$, so the speed is $6r^2 = 6\times0.5^2 = 1.5$ m/s at $r = 0.5$ m, and zero at the corner. On the wall $\theta = 60°$, $dw/dz = 6r^2e^{2\pi i/3}$, giving $(u, v) = 6r^2(-\tfrac12, -\tfrac{\sqrt3}{2})$: flow comes in along that wall and leaves along $\theta = 0$.` },
        { label: "Pressure", body: md`Bernoulli from the stagnation point: $p - p_{\text{corner}} = -\tfrac12\rho V^2 = -\tfrac12\times1000\times1.5^2 = -1125$ Pa.` },
      ],
      takeaway: "Check harmonicity, build the conjugate, recognise w(z), and the flow's walls, speeds and pressures all follow from one derivative.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cplx-conjugate" },
    { kind: "independent", title: "On your own", templateIds: ["cplx-velocity", "cplx-harmonic", "cplx-oval", "cplx-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what makes a function of z analytic, how the Cauchy–Riemann equations follow, what they imply, and how a complex potential describes a plane flow.",
      keyIdeas: ["Same derivative from every direction of approach", "u_x = v_y, u_y = −v_x", "Real and imaginary parts are harmonic; level curves orthogonal", "Harmonic conjugate from integrating Cauchy–Riemann", "w = φ + iψ analytic ⇔ irrotational and incompressible", "dw/dz = u − iv; stagnation where dw/dz = 0"],
      modelAnswer: md`A function of $z$ is analytic where its derivative exists, meaning the difference quotient has the same limit from every direction. Comparing the $x$ and $y$ directions gives the Cauchy–Riemann equations $u_x = v_y$, $u_y = -v_x$. They imply that $u$ and $v$ are harmonic and that their level curves cross at right angles where $f' \ne 0$; given a harmonic $u$, integrating the equations gives its conjugate $v$. For a 2D irrotational, incompressible flow, $\phi$ and $\psi$ satisfy exactly these equations, so $w = \phi + i\psi$ is analytic. The complex velocity $dw/dz = u - iv$ gives the velocity everywhere, its zeros are stagnation points, $\psi$ = const are streamlines, and elementary flows such as streams, sources, vortices and doublets are simple functions that add.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[conformal-mapping]] uses analytic maps to move a known flow onto a new shape, which is how the [[airfoil-lift|airfoil]] instrument computes the flow round a wing section.
- In 2D [[electric-potential|electrostatics]] the potential and the field lines are the real and imaginary parts of one analytic function, as are the temperature and heat-flow lines in steady [[heat-conduction]].
- Contour integrals of analytic functions (the residue theorem) evaluate hard real integrals and invert [[laplace-transform|Laplace transforms]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cplx-velocity", "cplx-oval", "cplx-heat-transfer"], count: 3, pass: 2 / 3 },
  ],
};
