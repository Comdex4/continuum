import type { Lesson, ProblemTemplate, Rng } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const deg = Math.PI / 180;

/** Draw until the value is clearly nonzero (bounded, deterministic). */
/** Redraw until value(t) is at least `min` in size (avoids zero or cancellation-sensitive answers). */
function nonzero<T>(rng: Rng, make: (r: Rng) => T, value: (t: T) => number, min = 1e-6): T {
  let t = make(rng);
  for (let i = 0; i < 50 && Math.abs(value(t)) < min; i++) t = make(rng);
  return t;
}

/** 2D principal values: centre, radius, σ₁ ≥ σ₂, and the angle of σ₁ from x in (−90°, 90°]. */
function principal(sxx: number, syy: number, txy: number) {
  const C = (sxx + syy) / 2;
  const R = Math.hypot((sxx - syy) / 2, txy);
  return { C, R, s1: C + R, s2: C - R, th: (0.5 * Math.atan2(2 * txy, sxx - syy)) / deg };
}

/** "5x - 10y" style linear combination, skipping zero terms ("0" if both vanish). */
function lin(cx: number, cy: number) {
  const parts: string[] = [];
  for (const [c, v] of [[cx, "x"], [cy, "y"]] as const) {
    if (c === 0) continue;
    const mag = Math.abs(c) === 1 ? v : `${Math.abs(c)}${v}`;
    parts.push(parts.length ? `${c < 0 ? "-" : "+"} ${mag}` : `${c < 0 ? "-" : ""}${mag}`);
  }
  return parts.length ? parts.join(" ") : "0";
}

const stressMatrix = (sxx: number, syy: number, txy: number) => md`\begin{pmatrix} ${sxx} & ${txy} \\ ${txy} & ${syy} \end{pmatrix}`;

export const templates: ProblemTemplate[] = [
  {
    id: "tens-traction",
    conceptId: "tensors",
    kind: "standard",
    difficulty: 2,
    context: "traction on an inclined plane",
    generate(rng) {
      const th = rng.pick([15, 30, 45, 60, 120, 135]);
      const c = Math.cos(th * deg);
      const s = Math.sin(th * deg);
      const askNormal = rng.pick([true, false]);
      const { sxx, syy, txy } = nonzero(
        rng,
        (r) => ({ sxx: r.pick([-40, -20, 0, 20, 40, 60, 80, 100]), syy: r.pick([-60, -30, 0, 30, 60]), txy: r.pick([-40, -20, 20, 40]) }),
        (t) => t.sxx * c * c + t.syy * s * s + 2 * t.txy * s * c,
        5,
      );
      const t1 = sxx * c + txy * s;
      const t2 = txy * c + syy * s;
      const sn = t1 * c + t2 * s;
      const tmag = Math.hypot(t1, t2);
      const ans = askNormal ? sn : tmag;
      return {
        prompt: md`At a point in a plate (plane stress) $\sigma = ${stressMatrix(sxx, syy, txy)}$ MPa in $x, y$ axes. Consider the plane whose unit normal makes ${th}° with the $x$-axis. Find ${askNormal ? "the normal stress $\\sigma_n$ on it (tension positive)" : "the magnitude of the traction vector on it"}.`,
        answerLabel: askNormal ? "σₙ =" : "|t| =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.005 },
        hints: [md`$\mathbf n = (\cos${th}°, \sin${th}°) = (${fmt(c, 4)}, ${fmt(s, 4)})$ and $t_i = \sigma_{ij}n_j$.`, askNormal ? md`$\sigma_n = t_in_i = \sigma_{ij}n_in_j$.` : md`$|\mathbf t| = \sqrt{t_1^2 + t_2^2}$; it includes both the normal and shear parts.`],
        solution: [
          md`$t_1 = ${sxx}(${fmt(c, 4)}) + (${txy})(${fmt(s, 4)}) = ${fmt(t1, 4)}$ MPa and $t_2 = (${txy})(${fmt(c, 4)}) + (${syy})(${fmt(s, 4)}) = ${fmt(t2, 4)}$ MPa.`,
          askNormal
            ? md`$\sigma_n = t_1n_1 + t_2n_2 = ${fmt(sn, 4)}$ MPa.`
            : md`$|\mathbf t| = \sqrt{${fmt(t1, 4)}^2 + ${fmt(t2, 4)}^2} = ${fmt(tmag, 4)}$ MPa, of which $${fmt(sn, 4)}$ MPa is normal and $${fmt(Math.abs(t2 * c - t1 * s), 4)}$ MPa is shear.`,
        ],
        misconceptions: askNormal
          ? [
              { value: sxx * c * c + syy * s * s + txy * s * c, errorType: "algebraic" as const, message: "σ_ij n_i n_j counts τ_xy twice (σ₁₂ and σ₂₁): the shear term is 2τ sin θ cos θ." },
              { value: sxx * c + syy * s, errorType: "conceptual" as const, message: "The normal stress uses n twice, σ_ij n_i n_j: first to get the traction, then to project it on n." },
            ]
          : [
              { value: Math.abs(sn), errorType: "conceptual" as const, message: "That's only the normal part. The traction vector also has a shear part along the plane." },
              { value: Math.hypot(sxx * c, syy * s), errorType: "conceptual" as const, message: "The off-diagonal τ_xy contributes to both traction components: t_i = σ_ij n_j." },
            ],
      };
    },
  },
  {
    id: "tens-principal",
    conceptId: "tensors",
    kind: "standard",
    difficulty: 3,
    context: "principal stresses and directions",
    generate(rng) {
      const sxx = rng.pick([-60, -20, 0, 20, 40, 80, 100]);
      const syy = rng.pick([-40, 0, 20, 60]);
      const txy = rng.pick([-50, -30, -20, 20, 30, 50]);
      const ask = rng.pick(["s1", "s2", "tmax", "angle"] as const);
      const P = principal(sxx, syy, txy);
      const ans = ask === "s1" ? P.s1 : ask === "s2" ? P.s2 : ask === "tmax" ? P.R : P.th;
      const half = Math.hypot(sxx - syy, txy);
      const atanAngle = (0.5 * Math.atan((2 * txy) / (sxx - syy || 1e-12))) / deg;
      return {
        prompt: md`A 2D stress state has $\sigma_{xx} = ${sxx}$, $\sigma_{yy} = ${syy}$ and $\tau_{xy} = ${txy}$ MPa. ${
          ask === "s1" ? "What is the larger principal stress σ₁?" : ask === "s2" ? "What is the smaller principal stress σ₂?" : ask === "tmax" ? "What is the largest in-plane shear stress?" : "At what angle from the x-axis (between −90° and 90°) does the direction of σ₁ lie?"
        }`,
        answerLabel: ask === "s1" ? "σ₁ =" : ask === "s2" ? "σ₂ =" : ask === "tmax" ? "τ_max =" : "θ₁ =",
        answer: ask === "angle" ? { type: "numeric", value: ans, unit: "deg", relTol: 0.005, absTol: 0.05 } : { type: "numeric", value: ans, unit: "MPa", relTol: 0.005, absTol: 0.05 },
        hints: [
          md`Principal values are eigenvalues of $\sigma$: $\sigma_{1,2} = C \pm R$ with $C = \tfrac12(\sigma_{xx} + \sigma_{yy})$ and $R = \sqrt{\big(\tfrac12(\sigma_{xx} - \sigma_{yy})\big)^2 + \tau_{xy}^2}$.`,
          ask === "angle" ? md`The direction of $\sigma_1$ satisfies $\tan2\theta_1 = \dfrac{2\tau_{xy}}{\sigma_{xx} - \sigma_{yy}}$; pick the quadrant of $2\theta_1$ from the signs of numerator and denominator (cos 2θ₁ has the sign of σxx − σyy).` : md`On Mohr's circle, $C$ is the centre and $R$ the radius.`,
        ],
        solution: [
          md`$C = ${fmt(P.C, 4)}$ MPa, $R = \sqrt{${fmt((sxx - syy) / 2, 4)}^2 + ${txy}^2} = ${fmt(P.R, 4)}$ MPa.`,
          md`$\sigma_1 = ${fmt(P.s1, 4)}$ MPa, $\sigma_2 = ${fmt(P.s2, 4)}$ MPa, and the largest in-plane shear is $R = ${fmt(P.R, 4)}$ MPa, on planes at 45° to the principal ones.`,
          md`$2\theta_1 = \operatorname{atan2}(${2 * txy}, ${sxx - syy}) = ${fmt(2 * P.th, 4)}°$, so $\sigma_1$ points at $\theta_1 = ${fmt(P.th, 4)}°$; $\sigma_2$ is perpendicular to it.`,
        ],
        misconceptions:
          ask === "angle"
            ? [
                { value: atanAngle, errorType: "conceptual" as const, message: "tan 2θ = 2τ/(σxx − σyy) has two solutions 90° apart. Check which one gives σ₁: when σxx < σyy, σ₁ lies nearer the y-axis." },
                { value: Math.atan2(2 * txy, sxx - syy) / deg, errorType: "algebraic" as const, message: "atan2 gives 2θ₁: halve it." },
              ]
            : ask === "tmax"
              ? [
                  { value: Math.abs(txy), errorType: "conceptual" as const, message: "τ_xy is the shear on the x and y planes. The largest shear acts on planes at 45° to the principal directions: R." },
                  { value: half, errorType: "algebraic" as const, message: "Use half the difference: R = √(((σxx − σyy)/2)² + τ²)." },
                ]
              : [
                  { value: ask === "s1" ? P.C + half : P.C - half, errorType: "algebraic" as const, message: "Use half the difference: R = √(((σxx − σyy)/2)² + τ²)." },
                  { value: ask === "s1" ? Math.max(sxx, syy) : Math.min(sxx, syy), errorType: "conceptual" as const, message: "Shear rotates the principal axes away from x and y, so the extreme normal stresses lie beyond σxx and σyy." },
                ],
      };
    },
  },
  {
    id: "tens-3d-shear",
    conceptId: "tensors",
    kind: "standard",
    difficulty: 3,
    context: "absolute maximum shear in 3D",
    generate(rng) {
      const s11 = rng.pick([20, 40, 60, 80]);
      const s22 = rng.pick([-20, 0, 20]);
      const s12 = rng.pick([10, 20, 30]);
      const s33 = rng.pick([-60, -30, 0, 100, 120]);
      const P = principal(s11, s22, s12);
      const all = [P.s1, P.s2, s33];
      const smax = Math.max(...all);
      const smin = Math.min(...all);
      const ans = (smax - smin) / 2;
      return {
        prompt: md`The stress tensor at a point is $\sigma = \begin{pmatrix} ${s11} & ${s12} & 0 \\ ${s12} & ${s22} & 0 \\ 0 & 0 & ${s33} \end{pmatrix}$ MPa. What is the largest shear stress on any plane through the point?`,
        answerLabel: "τ_max =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.005 },
        hints: [md`$z$ is already a principal direction with value ${s33} MPa; find the other two from the $x$–$y$ block.`, md`In 3D the largest shear is $(\sigma_{\max} - \sigma_{\min})/2$ over all three principal values: the radius of the largest of the three Mohr's circles.`],
        solution: [
          md`The $x$–$y$ block has $C = ${fmt(P.C, 4)}$ and $R = ${fmt(P.R, 4)}$, so its principal values are ${fmt(P.s1, 4)} and ${fmt(P.s2, 4)} MPa; the third is ${s33} MPa.`,
          md`$\tau_{\max} = (${fmt(smax, 4)} - (${fmt(smin, 4)}))/2 = ${fmt(ans, 4)}$ MPa, on planes at 45° between the directions of $\sigma_{\max}$ and $\sigma_{\min}$.`,
          s33 > P.s1 || s33 < P.s2 ? "Here the out-of-plane stress sets it: a 2D analysis would miss the worst plane." : "Here σ₃₃ lies between the in-plane values, so the in-plane circle is the largest.",
        ],
        misconceptions: [
          { value: P.R, errorType: "conceptual" as const, message: "That's the in-plane maximum. Include the third principal value, σ₃₃: the largest Mohr's circle may involve it." },
          { value: smax - smin, errorType: "algebraic" as const, message: "The maximum shear is half the spread of principal values." },
        ],
      };
    },
  },
  {
    id: "tens-strain-rate",
    conceptId: "tensors",
    kind: "standard",
    difficulty: 2,
    context: "strain rate, rotation and viscous stress",
    generate(rng) {
      const ask = rng.pick(["S12", "tau", "omega", "s1"] as const);
      const { a, b, c } = nonzero(
        rng,
        (r) => ({ a: r.pick([0, 5, 10, -5]), b: r.pick([-20, -10, 10, 20, 30]), c: r.pick([-20, -10, 0, 10, 20]) }),
        (t) => (ask === "omega" ? t.c - t.b : ask === "s1" ? Math.hypot(t.a, (t.b + t.c) / 2) : t.b + t.c),
      );
      const fluid = rng.pick([
        { name: "water", mu: 1.0e-3, muText: md`1.0\times10^{-3}` },
        { name: "an engine oil", mu: 0.1, muText: "0.1" },
        { name: "glycerine", mu: 1.4, muText: "1.4" },
      ]);
      const S12 = (b + c) / 2;
      const s1 = Math.hypot(a, S12);
      const field = md`$u = ${lin(a, b)}$, $v = ${lin(c, -a)}$ (m/s, with $x, y$ in metres)`;
      const base = md`A plane flow of ${fluid.name} ($\mu = ${fluid.muText}$ Pa·s) has velocity ${field}.`;
      const q = ask === "S12" ? md`What is the shear strain rate $S_{xy}$?` : ask === "tau" ? md`What is the viscous shear stress $\tau_{xy}$?` : ask === "omega" ? md`What is the vorticity $\omega_z$?` : "What is the largest principal strain rate (the fastest stretching rate of any line element)?";
      const ans = ask === "S12" ? S12 : ask === "tau" ? 2 * fluid.mu * S12 : ask === "omega" ? c - b : s1;
      const unit = ask === "tau" ? "Pa" : "s^-1";
      return {
        prompt: `${base} ${q}`,
        answerLabel: ask === "S12" ? "S_xy =" : ask === "tau" ? "τ_xy =" : ask === "omega" ? "ω_z =" : "s₁ =",
        answer: { type: "numeric", value: ans, unit, relTol: 0.005 },
        hints: [
          md`The velocity gradient is $\dfrac{\partial u_i}{\partial x_j} = \begin{pmatrix} ${a} & ${b} \\ ${c} & ${-a}\end{pmatrix}$ s⁻¹ (row $i$, column $j$).`,
          md`$S_{ij} = \tfrac12(\partial_ju_i + \partial_iu_j)$, $\omega_z = \partial v/\partial x - \partial u/\partial y$, and for a Newtonian fluid $\tau_{ij} = 2\mu S_{ij}$.`,
        ],
        solution: [
          md`$S_{xx} = ${a}$, $S_{yy} = ${-a}$, $S_{xy} = \tfrac12(${b} + ${c}) = ${S12}$ s⁻¹; the antisymmetric part is $\Omega_{xy} = \tfrac12(${b} - ${c}) = ${(b - c) / 2}$ s⁻¹.`,
          ask === "tau"
            ? md`$\tau_{xy} = 2\mu S_{xy} = 2\times${fluid.muText}\times${S12} = ${fmt(ans, 4)}$ Pa.`
            : ask === "omega"
              ? md`$\omega_z = ${c} - (${b}) = ${c - b}$ s⁻¹: fluid elements spin at $\omega_z/2 = ${(c - b) / 2}$ rad/s.`
              : ask === "s1"
                ? md`Principal strain rates: $\pm\sqrt{S_{xx}^2 + S_{xy}^2} = \pm${fmt(s1, 4)}$ s⁻¹ (they sum to zero because the flow is incompressible).`
                : md`$S_{xy} = ${S12}$ s⁻¹ measures how fast the angle between $x$- and $y$-lines closes: at rate $2S_{xy}$.`,
        ],
        misconceptions:
          ask === "S12"
            ? [
                { value: b, errorType: "conceptual" as const, message: "S is the symmetric part: average ∂u/∂y with ∂v/∂x." },
                { value: b + c, errorType: "algebraic" as const, message: "S_xy = ½(∂u/∂y + ∂v/∂x): keep the ½." },
              ]
            : ask === "tau"
              ? [
                  { value: fluid.mu * b, errorType: "conceptual" as const, message: "τ = μ du/dy holds only when v doesn't vary with x. In general τ_xy = μ(∂u/∂y + ∂v/∂x)." },
                  { value: 4 * fluid.mu * S12, errorType: "algebraic" as const, message: "τ_xy = 2μS_xy = μ(∂u/∂y + ∂v/∂x)." },
                ]
              : ask === "omega"
                ? [{ value: b - c, errorType: "sign" as const, message: "ω_z = ∂v/∂x − ∂u/∂y: counterclockwise spin is positive." }]
                : [
                    { value: Math.hypot(a, b + c), errorType: "algebraic" as const, message: "Use S_xy = ½(∂u/∂y + ∂v/∂x) in √(S_xx² + S_xy²)." },
                    { value: Math.abs(S12), errorType: "conceptual" as const, message: "The normal strain rate S_xx = ∂u/∂x also stretches elements: s₁ = √(S_xx² + S_xy²)." },
                  ],
      };
    },
  },
  {
    id: "tens-concept",
    conceptId: "tensors",
    kind: "conceptual",
    difficulty: 2,
    context: "properties of tensors",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why are the principal directions of a stress tensor mutually perpendicular?",
          options: ["The stress tensor is symmetric, and a symmetric matrix has real eigenvalues with orthogonal eigenvectors", "Because shear stresses are always zero", "Because the trace is invariant", "They aren't in general; it's a convenient assumption"],
          fb: ["Right. Symmetry σᵢⱼ = σⱼᵢ follows from the balance of angular momentum on a small element.", "Shear stresses are zero only on the principal planes themselves.", "The trace is invariant for any tensor, symmetric or not.", "It's a theorem for symmetric tensors, not an assumption."],
        },
        {
          prompt: "Adding a pressure, −p δᵢⱼ, to a stress tensor:",
          options: ["shifts every principal value by −p and leaves the principal directions unchanged", "rotates the principal directions", "changes the shear stresses", "changes nothing"],
          fb: ["Right. δᵢⱼ has every direction as an eigenvector, so it only slides Mohr's circle along the σ axis.", "An isotropic tensor has no preferred directions, so it can't rotate anything.", "Its off-diagonal entries are zero in every axis system.", "The normal stresses all change by −p."],
        },
        {
          prompt: "Rotating the element (the axes) by θ moves its point on Mohr's circle by:",
          options: ["2θ", "θ", "θ/2", "90° − θ"],
          fb: ["Right: the transformation formulas contain cos 2θ and sin 2θ. Principal planes 90° apart sit 180° apart on the circle.", "The formulas involve 2θ, so the point moves twice as far.", "It's the other way round: 2θ on the circle.", "There is no such offset; it's 2θ."],
        },
        {
          prompt: "The antisymmetric part of the velocity gradient, Ωᵢⱼ = ½(∂ⱼuᵢ − ∂ᵢuⱼ), describes:",
          options: ["rigid rotation of fluid elements at half the vorticity, with no deformation and no viscous stress", "the rate of stretching", "the rate of volume change", "the pressure"],
          fb: ["Right. A Newtonian fluid's viscous stress depends only on the symmetric part Sᵢⱼ: spinning without deforming costs nothing.", "Stretching is in the symmetric part Sᵢⱼ.", "Volume change is the trace Sᵢᵢ = ∂ᵢuᵢ, in the symmetric part.", "Pressure is the isotropic part of the stress, not part of the velocity gradient."],
        },
        {
          prompt: "Which of these is a property of the tensor itself, the same in every Cartesian axis system?",
          options: ["Its principal values", "σ₁₂ = 0", "σ₁₁ > σ₂₂", "Its matrix is diagonal"],
          fb: ["Right: they are eigenvalues, as are the trace and determinant built from them. Components change with axes; the tensor doesn't.", "Off-diagonal components change when you rotate the axes.", "Individual components change with the axes.", "It's diagonal only in its principal axes."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A tensor is the same object in every axis system; only its components change, by the rule σ′ = QσQᵀ."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "tens-q-transfer",
    conceptId: "tensors",
    kind: "transfer",
    difficulty: 4,
    context: "vortex identification in CFD output",
    alsoExercises: ["ode-systems", "vorticity"],
    generate(rng) {
      const { a, b, c } = nonzero(
        rng,
        (r) => ({ a: r.pick([-30, -10, 10, 20, 40]), b: r.pick([-80, -50, 50, 80]), c: r.pick([-90, -60, 30, 60, 90]) }),
        (t) => t.a * t.a + t.b * t.c,
      );
      const Q = -(a * a + b * c);
      return {
        prompt: md`To find vortices in a CFD solution you post-process the velocity gradient in every cell. In one cell of a 2D incompressible flow, $\partial u/\partial x = ${a}$, $\partial u/\partial y = ${b}$, $\partial v/\partial x = ${c}$ and $\partial v/\partial y = ${-a}$ s⁻¹. The Q-criterion is $Q = \tfrac12\left(\Omega_{ij}\Omega_{ij} - S_{ij}S_{ij}\right)$, with $S$ and $\Omega$ the symmetric and antisymmetric parts of $\partial u_i/\partial x_j$; $Q > 0$ marks rotation-dominated regions. What is $Q$ in this cell?`,
        answerLabel: "Q =",
        answer: { type: "numeric", value: Q, unit: "s^-2", relTol: 0.005 },
        hints: [
          md`$S = \begin{pmatrix} ${a} & ${(b + c) / 2} \\ ${(b + c) / 2} & ${-a}\end{pmatrix}$ and $\Omega = \begin{pmatrix} 0 & ${(b - c) / 2} \\ ${(c - b) / 2} & 0\end{pmatrix}$ s⁻¹.`,
          md`$S_{ij}S_{ij}$ sums the squares of all four entries, both off-diagonal ones included.`,
        ],
        solution: [
          md`$S_{ij}S_{ij} = (${a})^2 + (${-a})^2 + 2\times(${(b + c) / 2})^2 = ${2 * a * a + ((b + c) * (b + c)) / 2}$ s⁻², and $\Omega_{ij}\Omega_{ij} = 2\times(${(b - c) / 2})^2 = ${((b - c) * (b - c)) / 2}$ s⁻².`,
          md`$Q = \tfrac12(${((b - c) * (b - c)) / 2} - ${2 * a * a + ((b + c) * (b + c)) / 2}) = ${Q}$ s⁻². In 2D this simplifies to $Q = -(a^2 + bc) = \det(\partial u_i/\partial x_j)$.`,
          Q > 0
            ? md`$Q > 0$: rotation beats strain, so the cell is flagged as part of a vortex. Seen from a particle there, the local velocity gradient has eigenvalues $\pm i\sqrt{Q} = \pm${fmt(Math.sqrt(Q), 4)}i$ s⁻¹: neighbouring fluid circulates round it, a centre in [[ode-systems|phase-plane]] terms.`
            : md`$Q < 0$: strain dominates, so this is not a vortex. The local velocity gradient has real eigenvalues $\pm\sqrt{-Q} = \pm${fmt(Math.sqrt(-Q), 4)}$ s⁻¹: neighbouring fluid is stretched past it, a saddle in [[ode-systems|phase-plane]] terms.`,
        ],
        misconceptions: [
          { value: -Q, errorType: "sign" as const, message: "Q is rotation minus strain: ½(Ω_ijΩ_ij − S_ijS_ij)." },
          { value: -(a * a) - (b * c) / 2, errorType: "algebraic" as const, message: "Both off-diagonal entries count in S_ijS_ij and Ω_ijΩ_ij: S₁₂² and S₂₁²." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "tensors",
  minutes: 50,
  objective: "Use second-order tensors: find the traction on any plane from the stress tensor, transform components under a rotation of axes, find principal values and directions (with Mohr's circle in 2D), and split a velocity gradient into strain rate and rotation.",
  stages: [
    {
      kind: "motivation",
      title: "Why one vector isn't enough",
      body: md`The force per unit area on a surface inside a material depends on which way the surface faces. In a fluid at rest it is simply $-p\,\mathbf n$, the same pressure on every plane. In a flowing viscous fluid or a loaded solid, it varies with orientation and has a shear part along the surface. Cauchy showed that nine numbers, six of them independent, give the force on every possible plane: the stress tensor. The same structure turns up for the rate at which a fluid deforms, for the moment of inertia of a spinning body and for heat conduction in layered materials. [[index-notation|Index notation]] is the natural language for all of them.`,
    },
    {
      kind: "intuition",
      title: "A machine that turns directions into vectors",
      body: md`Feed the stress tensor a unit normal $\mathbf n$ and it returns the traction $\mathbf t$, the force per area on that plane. Usually $\mathbf t$ is not parallel to $\mathbf n$: there is shear. But some special directions come back parallel, $\sigma\mathbf n = \lambda\mathbf n$. These are the [[eigenvalues|eigenvectors]] of $\sigma$, the *principal directions*, and on the planes they define there is no shear at all. Because $\sigma$ is symmetric, there are always three of them, mutually perpendicular, with real principal values.

Rotate your axes and the nine numbers change, just as a vector's components do, but the tensor, its principal values and its principal directions do not. That is the difference between a tensor and a mere table of numbers.`,
      question: {
        type: "choice",
        prompt: "In a 2D stress state with σxx = σyy = 50 MPa and τxy = 0, what is the shear stress on a plane at 30°?",
        options: ["Zero: every direction is principal", "25 MPa", "50 MPa", "43 MPa"],
        explanation: "σ = 50 I in the plane, so σn = 50 n for every n: the traction is always normal. Mohr's circle has shrunk to a point.",
      },
    },
    {
      kind: "formal",
      title: "Traction, transformation, principal axes, strain rate",
      body: md`**Cauchy's relation.** $t_i = \sigma_{ij}n_j$, with $\sigma_{ij} = \sigma_{ji}$ (from angular momentum balance). The normal stress on the plane is $\sigma_n = \sigma_{ij}n_in_j$, and the shear is the rest of $\mathbf t$.

**Change of axes.** If $Q_{ij} = \mathbf e_i'\cdot\mathbf e_j$ are the direction cosines of new axes, $\sigma'_{ij} = Q_{ip}Q_{jq}\sigma_{pq}$ ($\sigma' = Q\sigma Q^{\mathsf T}$): this rule is what makes $\sigma$ a tensor. In 2D with axes turned by $\theta$:
$$\sigma'_{xx} = C + D\cos2\theta + \tau_{xy}\sin2\theta,\qquad \tau'_{xy} = -D\sin2\theta + \tau_{xy}\cos2\theta,$$
where $C = \tfrac12(\sigma_{xx} + \sigma_{yy})$ and $D = \tfrac12(\sigma_{xx} - \sigma_{yy})$. The trace and determinant don't change: they are invariants.

**Principal values.** $\det(\sigma - \lambda I) = 0$. In 2D, $\sigma_{1,2} = C \pm R$ with $R = \sqrt{D^2 + \tau_{xy}^2}$; $\sigma_1$ points at $\theta_1 = \tfrac12\operatorname{atan2}(2\tau_{xy}, \sigma_{xx} - \sigma_{yy})$. The largest in-plane shear, $R$, acts on planes at 45° to the principal ones. In 3D the largest shear on any plane is $\tfrac12(\sigma_{\max} - \sigma_{\min})$.

**Mohr's circle.** As $\theta$ varies, $(\sigma'_{xx}, \tau'_{xy})$ traces a circle with centre $(C, 0)$ and radius $R$. With $\tau$ plotted positive *downward*, turning the element counterclockwise by $\theta$ moves its point counterclockwise by $2\theta$; the principal stresses are where the circle crosses the axis.

**Velocity gradient.** Split $\partial u_i/\partial x_j$ (row $i$, column $j$) into symmetric and antisymmetric parts:
$$\frac{\partial u_i}{\partial x_j} = S_{ij} + \Omega_{ij},\qquad S_{ij} = \tfrac12(\partial_ju_i + \partial_iu_j),\qquad \Omega_{ij} = \tfrac12(\partial_ju_i - \partial_iu_j) = -\tfrac12\varepsilon_{ijk}\omega_k.$$
$S$ (the strain-rate tensor) stretches elements along its principal axes at its principal rates, and $S_{ii} = \nabla\cdot\mathbf u$ is the rate of volume change. $\Omega$ spins elements rigidly at $\tfrac12$ the [[vorticity]]. Simple shear $u = \dot\gamma y$ has $S_{xy} = \Omega_{xy} = \dot\gamma/2$: half stretching along the 45° diagonals, half rotation.

**Newtonian fluid.** $\sigma_{ij} = -p\,\delta_{ij} + 2\mu S_{ij}$ (incompressible). For simple shear this gives $\tau_{xy} = \mu\dot\gamma$, Newton's law of [[viscosity]], and its divergence gives the viscous term of [[navier-stokes|Navier–Stokes]]: $\partial_j\sigma_{ij} = -\partial_ip + \mu\,\partial_j\partial_ju_i$.`,
    },
    {
      kind: "visualize",
      title: "Rotating a tensor",
      simId: "tensor-mohr",
      params: { mode: 0, sxx: 80, syy: -20, txy: 30, theta: 0 },
      intro: md`Left: a small element turned by $\theta$, with the tractions on its faces drawn to scale, and the principal directions dashed. Right: Mohr's circle, with the point for the element's $x'$-face. Readouts give the principal values and invariants.`,
      prediction: {
        type: "choice",
        prompt: "For σxx = 80, σyy = −20, τxy = 30 MPa, what is the largest normal stress on any plane through the point?",
        options: ["About 88 MPa: larger than σxx", "80 MPa: σxx is the largest", "110 MPa: σxx + τxy", "60 MPa"],
        explanation: "C = 30 and R = √(50² + 30²) = 58.3, so σ₁ = 88.3 MPa, on a plane turned 15.5° from x. Shear rotates the principal axes away from x and y.",
      },
      explore: md`Turn $\theta$ until the shear on the element vanishes: you are on a principal plane, and the point sits on the axis of Mohr's circle. Notice the point moves twice as fast as the element. Another 45° and the shear is largest. Set $\tau_{xy} = 0$ and $\sigma_{xx} = \sigma_{yy}$: the circle shrinks to a point and every direction is principal. Then switch to the velocity gradient. Simple shear ($\partial u/\partial y$ only) stretches the square along one diagonal while rotating it; pure strain ($\partial u/\partial x = -\partial v/\partial y$) stretches without rotating; and $\partial u/\partial y = -\partial v/\partial x$ is rigid rotation, with Mohr's circle of $S$ collapsed to the origin.`,
    },
    {
      kind: "worked",
      title: "Worked example: principal stresses and the traction on a plane",
      problem: md`At a point, $\sigma_{xx} = 80$, $\sigma_{yy} = -20$, $\tau_{xy} = 30$ MPa (plane stress). Find the principal stresses and directions, the largest shear, and the traction on the plane whose normal is at 30° to $x$.`,
      steps: [
        { label: "Centre and radius", body: md`$C = \tfrac12(80 - 20) = 30$ MPa, $D = \tfrac12(80 + 20) = 50$ MPa, $R = \sqrt{50^2 + 30^2} = 58.3$ MPa.` },
        { label: "Principal stresses", body: md`$\sigma_1 = 88.3$ MPa and $\sigma_2 = -28.3$ MPa. Check with the invariants: $\sigma_1 + \sigma_2 = 60 = \sigma_{xx} + \sigma_{yy}$ and $\sigma_1\sigma_2 = -2500 = 80\times(-20) - 30^2$.` },
        { label: "Directions", body: md`$2\theta_1 = \operatorname{atan2}(60, 100) = 31.0°$, so $\sigma_1$ acts along $\theta_1 = 15.5°$ and $\sigma_2$ along $105.5°$. As an eigenvector check: $(\sigma - 88.3I)(\cos15.5°, \sin15.5°) \approx 0$.` },
        { label: "Largest shear", body: md`$\tau_{\max} = R = 58.3$ MPa on planes at $15.5° \pm 45°$, which also carry the normal stress $C = 30$ MPa.` },
        { label: "Traction at 30°", body: md`$\mathbf n = (0.866, 0.5)$: $\mathbf t = (80\times0.866 + 30\times0.5,\ 30\times0.866 - 20\times0.5) = (84.3, 16.0)$ MPa. Normal part $\mathbf t\cdot\mathbf n = 81.0$ MPa; shear part $\sqrt{|\mathbf t|^2 - 81.0^2} = 28.3$ MPa. The formulas agree: $C + D\cos60° + \tau_{xy}\sin60° = 81.0$.` },
      ],
      takeaway: "Principal values are the eigenvalues of the tensor and Mohr's circle is a picture of them: the centre is the mean normal stress and the radius the largest shear.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "tens-traction" },
    { kind: "independent", title: "On your own", templateIds: ["tens-principal", "tens-3d-shear", "tens-strain-rate", "tens-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain what the stress tensor does, how its components change with axes, how to find principal values and directions, and how a velocity gradient splits into strain rate and rotation.",
      keyIdeas: ["tᵢ = σᵢⱼnⱼ; σ symmetric", "σ′ = QσQᵀ: components change, the tensor doesn't", "Principal values = eigenvalues; directions orthogonal; no shear on principal planes", "2D: C ± R, tan 2θ = 2τ/(σxx − σyy); Mohr's circle, 2θ", "Max shear ½(σmax − σmin)", "∂ⱼuᵢ = Sᵢⱼ + Ωᵢⱼ: stretching vs rigid spin at ω/2; σᵢⱼ = −pδᵢⱼ + 2μSᵢⱼ"],
      modelAnswer: md`The stress tensor maps a unit normal to the traction on that plane, $t_i = \sigma_{ij}n_j$, and is symmetric. Rotating the axes changes its components by $\sigma' = Q\sigma Q^{\mathsf T}$, but not the tensor: its trace, determinant and eigenvalues are invariant. The principal values are the eigenvalues, the principal directions are perpendicular eigenvectors, and there is no shear on the planes they define. In 2D they are $C \pm R$ with $C$ the mean normal stress and $R = \sqrt{D^2 + \tau_{xy}^2}$; $\tan2\theta = 2\tau_{xy}/(\sigma_{xx} - \sigma_{yy})$; Mohr's circle shows them, with an element rotation $\theta$ appearing as $2\theta$. The largest shear is half the spread of principal values. A velocity gradient splits into a symmetric strain-rate tensor $S_{ij}$, which stretches elements along its principal axes, and an antisymmetric part that rotates them rigidly at half the vorticity; a Newtonian fluid's stress is $-p\delta_{ij} + 2\mu S_{ij}$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[navier-stokes|Navier–Stokes]]: the viscous force per volume is $\partial_j(2\mu S_{ij})$.
- [[rans-modeling|RANS]] closures model the Reynolds stress tensor with an eddy viscosity: $-\rho\overline{u_i'u_j'} = 2\mu_tS_{ij} - \tfrac23\rho k\,\delta_{ij}$.
- The inertia tensor of [[rotational-dynamics]] has principal axes too; spinning about the middle one is unstable, as the transfer problem in [[ode-systems]] shows.
- CFD post-processing finds vortices with the Q-criterion and similar tensor invariants, as in the transfer problem here.
- Yield criteria for metals use the principal stresses or the deviatoric stress $\sigma_{ij} - \tfrac13\sigma_{kk}\delta_{ij}$.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["tens-principal", "tens-strain-rate", "tens-q-transfer"], count: 3, pass: 2 / 3 },
  ],
};
