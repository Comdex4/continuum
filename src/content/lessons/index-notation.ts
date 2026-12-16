import type { Lesson, ProblemTemplate, Rng } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

type V3 = [number, number, number];
type M3 = [V3, V3, V3];

const vec = (v: readonly number[]) => `(${v.join(", ")})`;
const mat = (A: M3) => md`\begin{pmatrix} ${A.map((r) => r.join(" & ")).join(md` \\ `)} \end{pmatrix}`;
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mulv = (A: M3, x: V3): V3 => [dot(A[0], x), dot(A[1], x), dot(A[2], x)];
const transpose = (A: M3): M3 => [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]];
const trace = (A: M3) => A[0][0] + A[1][1] + A[2][2];
const sumAll = (A: M3) => A.flat().reduce((s, v) => s + v, 0);

function randVec(rng: Rng, lo = -3, hi = 3): V3 {
  return [rng.int(lo, hi), rng.int(lo, hi), rng.int(lo, hi)];
}
function randMat(rng: Rng): M3 {
  return [randVec(rng), randVec(rng), randVec(rng)];
}
/** Draw until the value is nonzero (bounded, deterministic). */
function nonzero<T>(rng: Rng, make: (r: Rng) => T, value: (t: T) => number): T {
  let t = make(rng);
  for (let i = 0; i < 50 && Math.abs(value(t)) < 1e-9; i++) t = make(rng);
  return t;
}

const SUB = ["1", "2", "3"];

export const templates: ProblemTemplate[] = [
  {
    id: "idx-evaluate",
    conceptId: "index-notation",
    kind: "standard",
    difficulty: 1,
    context: "evaluate a contraction",
    generate(rng) {
      const kind = rng.pick(["dot", "trace", "row", "bilinear"] as const);
      const { a, b, A, k } = nonzero(
        rng,
        (r) => ({ a: randVec(r), b: randVec(r), A: randMat(r), k: r.int(0, 2) }),
        (t) => (kind === "dot" ? dot(t.a, t.b) : kind === "trace" ? trace(t.A) : kind === "row" ? mulv(t.A, t.a)[t.k] : dot(t.a, mulv(t.A, t.b))),
      );
      const given = md`$\mathbf a = ${vec(a)}$, $\mathbf b = ${vec(b)}$ and $A = ${mat(A)}$ (row index first)`;
      if (kind === "dot") {
        const ans = dot(a, b);
        return {
          prompt: md`With ${given}, evaluate $a_ib_i$.`,
          answerLabel: "aᵢbᵢ =",
          answer: { type: "numeric", value: ans, relTol: 0.001 },
          hints: [md`$i$ is repeated, so it is summed: $a_1b_1 + a_2b_2 + a_3b_3$.`],
          solution: [md`$a_ib_i = (${a[0]})(${b[0]}) + (${a[1]})(${b[1]}) + (${a[2]})(${b[2]}) = ${ans}$: the dot product.`],
          misconceptions: [{ value: (a[0] + a[1] + a[2]) * (b[0] + b[1] + b[2]), errorType: "conceptual" as const, message: "One repeated index means one sum over matching pairs, a₁b₁ + a₂b₂ + a₃b₃, not every product aᵢbⱼ." }],
        };
      }
      if (kind === "trace") {
        const ans = trace(A);
        return {
          prompt: md`With ${given}, evaluate $A_{ii}$.`,
          answerLabel: "Aᵢᵢ =",
          answer: { type: "numeric", value: ans, relTol: 0.001 },
          hints: [md`Both indices are $i$: only diagonal entries appear, summed.`],
          solution: [md`$A_{ii} = A_{11} + A_{22} + A_{33} = ${A[0][0]} + (${A[1][1]}) + (${A[2][2]}) = ${ans}$: the trace.`],
          misconceptions: [{ value: sumAll(A), errorType: "conceptual" as const, message: "A_ii has the same index twice, so only the diagonal entries A₁₁, A₂₂, A₃₃ appear." }],
        };
      }
      if (kind === "row") {
        const Ax = mulv(A, a);
        const ans = Ax[k];
        return {
          prompt: md`With ${given}, evaluate $A_{${SUB[k]}j}a_j$.`,
          answerLabel: `A${"₁₂₃"[k]}ⱼaⱼ =`,
          answer: { type: "numeric", value: ans, relTol: 0.001 },
          hints: [md`$j$ is summed; the first index stays ${SUB[k]}, so you walk along row ${SUB[k]} of $A$.`],
          solution: [md`$A_{${SUB[k]}j}a_j = (${A[k][0]})(${a[0]}) + (${A[k][1]})(${a[1]}) + (${A[k][2]})(${a[2]}) = ${ans}$: component ${SUB[k]} of $A\mathbf a$.`],
          misconceptions: [{ value: mulv(transpose(A), a)[k], errorType: "conceptual" as const, message: `The first index labels the row: A_${SUB[k]}j runs along row ${SUB[k]}, not column ${SUB[k]}.` }],
        };
      }
      const ans = dot(a, mulv(A, b));
      return {
        prompt: md`With ${given}, evaluate $A_{ij}a_ib_j$.`,
        answerLabel: "Aᵢⱼaᵢbⱼ =",
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`Both $i$ and $j$ are summed: nine terms. Do the $j$ sum first: $A_{ij}b_j = (A\mathbf b)_i$.`, md`Then dot with $\mathbf a$.`],
        solution: [md`$A\mathbf b = ${vec(mulv(A, b))}$.`, md`$a_i(A\mathbf b)_i = ${ans}$, the scalar $\mathbf a^{\mathsf T}A\mathbf b$.`],
        misconceptions: [{ value: dot(b, mulv(A, a)), errorType: "conceptual" as const, message: "a goes with the first index i and b with the second index j: you've computed A_ij b_i a_j." }],
      };
    },
  },
  {
    id: "idx-delta",
    conceptId: "index-notation",
    kind: "standard",
    difficulty: 2,
    context: "Kronecker delta contractions",
    generate(rng) {
      const projection = rng.pick([true, false]);
      if (!projection) {
        const { a, b } = nonzero(rng, (r) => ({ a: randVec(r), b: randVec(r) }), (t) => dot(t.a, t.b));
        const c = rng.pick([1, 2, 4, 5]);
        const ans = dot(a, b) + 3 * c;
        return {
          prompt: md`In three dimensions, with $\mathbf a = ${vec(a)}$ and $\mathbf b = ${vec(b)}$, evaluate $\delta_{ij}a_ib_j + ${c}\,\delta_{kk}$.`,
          answerLabel: "value =",
          answer: { type: "numeric", value: ans, relTol: 0.001 },
          hints: [md`$\delta_{ij}$ is 1 when $i = j$ and 0 otherwise, so it turns $b_j$ into $b_i$.`, md`$\delta_{kk}$ is a sum: $\delta_{11} + \delta_{22} + \delta_{33}$.`],
          solution: [md`$\delta_{ij}a_ib_j = a_ib_i = ${dot(a, b)}$.`, md`$\delta_{kk} = 3$, so the total is $${dot(a, b)} + ${c}\times3 = ${ans}$.`],
          misconceptions: [
            { value: dot(a, b) + c, errorType: "conceptual" as const, message: "δ_kk has a repeated index, so it is summed: 1 + 1 + 1 = 3." },
            { value: (a[0] + a[1] + a[2]) * (b[0] + b[1] + b[2]) + 3 * c, errorType: "conceptual" as const, message: "δ_ij kills every term with i ≠ j, leaving a₁b₁ + a₂b₂ + a₃b₃." },
          ],
        };
      }
      const n = rng.pick<V3>([[0.6, 0.8, 0], [0, 0.6, 0.8], [0.8, 0, 0.6]]);
      const { a, k } = nonzero(rng, (r) => ({ a: randVec(r), k: r.int(0, 2) }), (t) => t.a[t.k] - n[t.k] * dot(n, t.a));
      const na = dot(n, a);
      const ans = a[k] - n[k] * na;
      return {
        prompt: md`$P_{ij} = \delta_{ij} - n_in_j$, with the unit vector $\mathbf n = ${vec(n)}$, projects vectors onto the plane perpendicular to $\mathbf n$. For $\mathbf a = ${vec(a)}$, find component ${SUB[k]} of $P_{ij}a_j$.`,
        answerLabel: `(Pa)${"₁₂₃"[k]} =`,
        answer: { type: "numeric", value: ans, relTol: 0.002, absTol: 1e-9 },
        hints: [md`Expand: $P_{ij}a_j = \delta_{ij}a_j - n_in_ja_j$.`, md`$\delta_{ij}a_j = a_i$ and $n_ja_j = \mathbf n\cdot\mathbf a$.`],
        solution: [
          md`$P_{ij}a_j = a_i - n_i(n_ja_j)$, and $n_ja_j = ${fmt(na, 4)}$.`,
          md`Component ${SUB[k]}: $${a[k]} - ${n[k]}\times${fmt(na, 4)} = ${fmt(ans, 4)}$.`,
          "Check: the projected vector has zero component along n, and applying P twice changes nothing (PᵢⱼPⱼₖ = Pᵢₖ).",
        ],
        misconceptions: [
          { value: a[k] - n[k], errorType: "algebraic" as const, message: "n_j a_j is the number n·a; it multiplies n_i." },
          { value: a[k] - n[k] * n[k] * a[k], errorType: "conceptual" as const, message: "j is summed over all three components: n_j a_j = n·a, not n_i a_i for the single component you want." },
        ],
      };
    },
  },
  {
    id: "idx-levi",
    conceptId: "index-notation",
    kind: "standard",
    difficulty: 2,
    context: "Levi-Civita symbol and the cross product",
    generate(rng) {
      const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const { a, b, i } = nonzero(rng, (r) => ({ a: randVec(r), b: randVec(r), i: r.int(0, 2) }), (t) => cross(t.a, t.b)[t.i]);
      const j = (i + 1) % 3;
      const k = (i + 2) % 3;
      const ans = cross(a, b)[i];
      return {
        prompt: md`With $\mathbf a = ${vec(a)}$ and $\mathbf b = ${vec(b)}$, evaluate $\varepsilon_{${SUB[i]}jk}\,a_jb_k$.`,
        answerLabel: `ε${"₁₂₃"[i]}ⱼₖaⱼbₖ =`,
        answer: { type: "numeric", value: ans, relTol: 0.001 },
        hints: [md`Of the nine $(j, k)$ terms only two survive: $j$ and $k$ must be the two indices other than ${SUB[i]}.`, md`$\varepsilon_{${SUB[i]}${SUB[j]}${SUB[k]}} = +1$ (a cyclic order) and $\varepsilon_{${SUB[i]}${SUB[k]}${SUB[j]}} = -1$.`],
        solution: [
          md`$\varepsilon_{${SUB[i]}jk}a_jb_k = a_${SUB[j]}b_${SUB[k]} - a_${SUB[k]}b_${SUB[j]} = (${a[j]})(${b[k]}) - (${a[k]})(${b[j]}) = ${ans}$.`,
          md`This is component ${SUB[i]} of $\mathbf a\times\mathbf b$.`,
        ],
        misconceptions: [
          { value: -ans, errorType: "sign" as const, message: `ε_${SUB[i]}${SUB[j]}${SUB[k]} = +1 because (${SUB[i]}, ${SUB[j]}, ${SUB[k]}) is a cyclic order of (1, 2, 3). Swapping j and k gives b × a.` },
          { value: a[j] * b[k] + a[k] * b[j], errorType: "conceptual" as const, message: "Odd permutations of (1, 2, 3) carry ε = −1, so the second surviving term is subtracted." },
        ],
      };
    },
  },
  {
    id: "idx-linear-field",
    conceptId: "index-notation",
    kind: "standard",
    difficulty: 3,
    context: "derivatives of a linear velocity field",
    generate(rng) {
      const ask = rng.pick(["div", "vort", "accel"] as const);
      const comp = rng.int(0, 2);
      const x = nonzero(rng, (r) => randVec(r, -2, 2), (v) => Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]));
      const vortOf = (A: M3, c: number) => {
        const p = (c + 1) % 3;
        const q = (c + 2) % 3;
        return A[q][p] - A[p][q];
      };
      const A = nonzero(rng, randMat, (M) => (ask === "div" ? trace(M) : ask === "vort" ? vortOf(M, comp) : mulv(M, mulv(M, x))[comp]));
      const intro = md`A steady velocity field is $u_i = A_{ij}x_j$ with $A = ${mat(A)}$ s⁻¹ (row index first), positions in metres.`;
      if (ask === "div") {
        const ans = trace(A);
        return {
          prompt: md`${intro} What is its divergence $\partial u_i/\partial x_i$?`,
          answerLabel: "∂uᵢ/∂xᵢ =",
          answer: { type: "numeric", value: ans, unit: "s^-1", relTol: 0.001 },
          hints: [md`$\partial u_i/\partial x_k = A_{ij}\,\partial x_j/\partial x_k = A_{ij}\delta_{jk} = A_{ik}$.`, md`Now set $k = i$ and sum.`],
          solution: [md`$\partial u_i/\partial x_i = A_{ii} = ${A[0][0]} + (${A[1][1]}) + (${A[2][2]}) = ${ans}$ s⁻¹.`, ans === 0 ? "Zero: this flow is incompressible." : "Nonzero, so fluid elements change volume: this field is not incompressible."],
          misconceptions: [{ value: sumAll(A), errorType: "conceptual" as const, message: "∂u_i/∂x_i pairs each component with its own coordinate: only A₁₁, A₂₂, A₃₃ appear." }],
        };
      }
      if (ask === "vort") {
        const ans = vortOf(A, comp);
        const p = (comp + 1) % 3;
        const q = (comp + 2) % 3;
        return {
          prompt: md`${intro} What is the vorticity component $\omega_${SUB[comp]} = \varepsilon_{${SUB[comp]}jk}\,\partial u_k/\partial x_j$?`,
          answerLabel: `ω${"₁₂₃"[comp]} =`,
          answer: { type: "numeric", value: ans, unit: "s^-1", relTol: 0.001 },
          hints: [md`$\partial u_k/\partial x_j = A_{kj}$.`, md`Only $(j, k) = (${SUB[p]}, ${SUB[q]})$ with $\varepsilon = +1$ and $(${SUB[q]}, ${SUB[p]})$ with $\varepsilon = -1$ survive.`],
          solution: [md`$\omega_${SUB[comp]} = \partial u_${SUB[q]}/\partial x_${SUB[p]} - \partial u_${SUB[p]}/\partial x_${SUB[q]} = A_{${SUB[q]}${SUB[p]}} - A_{${SUB[p]}${SUB[q]}} = (${A[q][p]}) - (${A[p][q]}) = ${ans}$ s⁻¹.`, "Only the antisymmetric part of A contributes to the vorticity."],
          misconceptions: [{ value: -ans, errorType: "sign" as const, message: `ε_${SUB[comp]}${SUB[p]}${SUB[q]} = +1: the term with j = ${SUB[p]}, k = ${SUB[q]} is ∂u_${SUB[q]}/∂x_${SUB[p]} = A_${SUB[q]}${SUB[p]}, and it is added.` }],
        };
      }
      const u = mulv(A, x);
      const acc = mulv(A, u);
      const ans = acc[comp];
      return {
        prompt: md`${intro} Find the convective acceleration component $u_j\,\partial u_${SUB[comp]}/\partial x_j$ at $\mathbf x = ${vec(x)}$ m.`,
        answerLabel: `a${"₁₂₃"[comp]} =`,
        answer: { type: "numeric", value: ans, unit: "m/s^2", relTol: 0.001 },
        hints: [md`$\partial u_i/\partial x_j = A_{ij}$, so $u_j\,\partial u_i/\partial x_j = A_{ij}u_j$.`, md`First find $\mathbf u = A\mathbf x$ at the point.`],
        solution: [md`$\mathbf u = A\mathbf x = ${vec(u)}$ m/s.`, md`$u_j\,\partial u_${SUB[comp]}/\partial x_j = A_{${SUB[comp]}j}u_j = (${A[comp][0]})(${u[0]}) + (${A[comp][1]})(${u[1]}) + (${A[comp][2]})(${u[2]}) = ${ans}$ m/s².`, "The flow is steady, yet fluid particles accelerate as they move to places where the velocity differs."],
        misconceptions: [
          { value: mulv(transpose(A), u)[comp], errorType: "conceptual" as const, message: "∂u_i/∂x_j = A_ij: the derivative index j is the second index of A." },
          { value: u[comp], errorType: "conceptual" as const, message: "That's the velocity component. The acceleration needs its derivatives too." },
        ],
      };
    },
  },
  {
    id: "idx-concept",
    conceptId: "index-notation",
    kind: "conceptual",
    difficulty: 2,
    context: "rules of index notation",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Which expression is NOT valid index notation?",
          options: ["aᵢbᵢcᵢ", "aᵢbⱼcⱼ", "Aᵢⱼbⱼ + cᵢ", "εᵢⱼₖaⱼbₖ"],
          fb: ["Right: i appears three times in one term, so it's unclear which pair is summed.", "Valid: j is summed and i is free, giving the vector a(b·c).", "Valid: both terms have the single free index i.", "Valid: the cross product, with i free and j, k summed."],
        },
        {
          prompt: "In Aᵢⱼxⱼ = bᵢ, which indices are free and which are summed?",
          options: ["i is free (three equations); j is summed", "j is free; i is summed", "Both are summed, giving one equation", "Both are free, giving nine equations"],
          fb: ["Right. Each value of i gives one equation; j runs over 1, 2, 3 inside each.", "j is repeated on the left, so it is the dummy index.", "i appears once in each term, so it is free.", "Only i is free: three equations, each a sum over j."],
        },
        {
          prompt: "If Sⱼₖ is symmetric (Sⱼₖ = Sₖⱼ), then εᵢⱼₖSⱼₖ equals:",
          options: ["0", "Sᵢᵢ", "2Sⱼₖ", "It depends on S"],
          fb: ["Right. Swapping the dummy names j ↔ k changes the sign of ε but not S, so the sum equals minus itself.", "The free index i can't be matched by a trace.", "The result has one free index, i; it can't contain j or k.", "It vanishes for every symmetric S: that is why ∇·(∇×u) = εᵢⱼₖ∂ᵢ∂ⱼuₖ = 0."],
        },
        {
          prompt: "In three dimensions, δᵢⱼδᵢⱼ equals:",
          options: ["3", "9", "1", "6"],
          fb: ["Right: δᵢⱼδᵢⱼ = δᵢᵢ = 3, the sum of the squared entries of the identity matrix.", "Only the three diagonal pairs contribute.", "Repeated indices are summed: δ₁₁² + δ₂₂² + δ₃₃² = 3.", "6 is εᵢⱼₖεᵢⱼₖ, the number of nonzero ε entries."],
        },
        {
          prompt: "The convective term uⱼ ∂uᵢ/∂xⱼ in the momentum equation is, in vector form:",
          options: ["(u·∇)u", "u(∇·u)", "∇(u·u)", "u × (∇ × u)"],
          fb: ["Right: uⱼ∂ⱼ is the derivative along u, applied to each component uᵢ.", "That would be uᵢ∂ⱼuⱼ: the indices pair differently.", "∂ᵢ(uⱼuⱼ) = 2uⱼ∂ᵢuⱼ, with the free index on the derivative instead.", "That's uⱼ∂ᵢuⱼ − uⱼ∂ⱼuᵢ, a different combination."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["A repeated index is summed; an index appearing once in every term is free; no index may appear more than twice in a term."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "idx-stagnation-transfer",
    conceptId: "index-notation",
    kind: "transfer",
    difficulty: 3,
    context: "pressure field of a stagnation-point flow",
    alsoExercises: ["navier-stokes"],
    generate(rng) {
      const k = rng.pick([20, 50, 100]);
      const [xc, yc] = rng.pick<[number, number]>([[2, 1], [5, 2], [1, 3], [4, 4]]);
      const x = xc / 100;
      const y = yc / 100;
      const rho = 1.2;
      const askGrad = rng.pick([true, false]);
      const ans = askGrad ? -rho * k * k * y : 0.5 * rho * k * k * (x * x + y * y);
      return {
        prompt: md`Air ($\rho = 1.2$ kg/m³, $\mu = 1.8\times10^{-5}$ Pa·s) from a jet hits a wall at $y = 0$. Outside the thin boundary layer, the flow near the stagnation point is $u = ${k}x$, $v = -${k}y$, $w = 0$ (m/s, with $x, y$ in m). Using the steady Navier–Stokes equations in index form, $\rho u_j\,\partial u_i/\partial x_j = -\partial p/\partial x_i + \mu\,\partial^2u_i/\partial x_j\partial x_j$, ${askGrad ? md`find $\partial p/\partial y$ at $(x, y) = (${x}, ${y})$ m.` : md`find how much lower the pressure is at $(${x}, ${y})$ m than at the stagnation point.`}`,
        answerLabel: askGrad ? "∂p/∂y =" : "p₀ − p =",
        answer: askGrad ? { type: "numeric", value: ans, unit: "Pa/m", relTol: 0.005 } : { type: "numeric", value: ans, unit: "Pa", relTol: 0.005 },
        hints: [
          md`Write $u_i = A_{ij}x_j$ with $A = \operatorname{diag}(${k}, -${k}, 0)$. Then $\partial u_i/\partial x_j = A_{ij}$ is constant, so the viscous term vanishes.`,
          md`$u_j\,\partial u_i/\partial x_j = A_{ij}A_{jk}x_k$, which gives $(${k * k}x, ${k * k}y, 0)$.`,
          ...(askGrad ? [] : [md`Integrate $\partial p/\partial x_i = -\rho\,${k * k}\,x_i$ from the origin.`]),
        ],
        solution: [
          md`$\partial u_i/\partial x_j = A_{ij}$ is constant, so $\partial^2u_i/\partial x_j\partial x_j = 0$: viscosity drops out of this flow exactly.`,
          md`Convective acceleration: $u_j\,\partial u_i/\partial x_j = A_{ij}A_{jk}x_k = (${k * k}x,\ ${k * k}y,\ 0)$ m/s².`,
          askGrad
            ? md`$\partial p/\partial y = -\rho\times${k * k}\,y = -1.2\times${k * k}\times${y} = ${fmt(ans, 4)}$ Pa/m: the pressure falls away from the wall.`
            : md`$p = p_0 - \tfrac12\rho\,${k * k}\,(x^2 + y^2)$, so $p_0 - p = 0.6\times${k * k}\times(${x}^2 + ${y}^2) = ${fmt(ans, 4)}$ Pa.`,
          "The same answer follows from Bernoulli, because this flow is irrotational. The index form shows why the viscous term is exactly zero here, so the inviscid result also holds for the viscous equations outside the boundary layer.",
        ],
        misconceptions: askGrad
          ? [
              { value: -ans, errorType: "sign" as const, message: "Fluid decelerates as it approaches the wall, so the pressure must rise toward the wall: ∂p/∂y = −ρ k² y < 0 for y > 0." },
              { value: -rho * k * y, errorType: "algebraic" as const, message: "u_j ∂u_i/∂x_j multiplies a velocity (∝ k) by a gradient (∝ k): the result is ∝ k²." },
            ]
          : [
              { value: rho * k * k * (x * x + y * y), errorType: "algebraic" as const, message: "Integrating ρk²x gives ½ρk²x²: keep the ½." },
              { value: 0.5 * rho * k * k * x * x, errorType: "conceptual" as const, message: "Both momentum components contribute: integrate the y-gradient as well." },
            ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "index-notation",
  minutes: 45,
  objective: "Read and write vector and tensor expressions in index notation: apply the summation convention, use the Kronecker delta and Levi-Civita symbol, and write gradient, divergence, curl and the Navier–Stokes equations component by component.",
  stages: [
    {
      kind: "motivation",
      title: "Three equations in one line",
      body: md`The vector form of the [[navier-stokes|Navier–Stokes equations]] hides what happens component by component, and some objects don't fit vector notation at all: the stress in a fluid needs two directions, and the Reynolds stresses of [[rans-modeling|turbulence models]] are averages of velocity products $\overline{u_i'u_j'}$. Index notation is the grammar used for all of these in fluid mechanics papers, textbooks and CFD codes. It also turns vector identities that take a page of components into two-line calculations.`,
    },
    {
      kind: "intuition",
      title: "Indices are slots",
      body: md`$a_i$ stands for all three components of $\mathbf a$ at once. An index that appears **twice** in a term is summed over 1, 2, 3; its name doesn't matter ($a_ib_i = a_kb_k$), so it is called a *dummy* index. An index that appears **once** in a term is *free*: the expression holds for each of its values, and every term must carry the same free indices.

Count the free indices to know what you have: none is a scalar ($a_ib_i$), one is a vector ($A_{ij}x_j$), two is a matrix or second-order tensor ($a_ib_j$, the nine products). The Kronecker delta $\delta_{ij}$ is the identity matrix in this language, and the Levi-Civita symbol $\varepsilon_{ijk}$ handles everything to do with cross products and rotation.`,
      question: {
        type: "choice",
        prompt: "How many separate scalar equations does ∂uᵢ/∂t + uⱼ ∂uᵢ/∂xⱼ = −(1/ρ) ∂p/∂xᵢ + ν ∂²uᵢ/∂xⱼ∂xⱼ stand for, in 3D?",
        options: ["3: i is free and j is summed", "9", "1", "27"],
        explanation: "i appears once in every term (free: one equation per component), and j appears twice in its terms (summed). So it is the three momentum equations.",
      },
    },
    {
      kind: "formal",
      title: "The rules, δ, ε and vector calculus",
      body: md`**Rules.** (1) An index repeated in a term is summed from 1 to 3. (2) No index appears more than twice in a term. (3) Free indices match in every term of an equation.

**Matrix operations.** $(A\mathbf x)_i = A_{ij}x_j$, $(AB)_{ik} = A_{ij}B_{jk}$, $\operatorname{tr}A = A_{ii}$, $(A^{\mathsf T})_{ij} = A_{ji}$, $\mathbf a\cdot\mathbf b = a_ib_i$.

**Kronecker delta.** $\delta_{ij} = 1$ if $i = j$, else 0. It substitutes: $\delta_{ij}a_j = a_i$, $\delta_{ij}A_{jk} = A_{ik}$; and $\delta_{ii} = 3$. Also $\partial x_i/\partial x_j = \delta_{ij}$.

**Levi-Civita symbol.** $\varepsilon_{123} = \varepsilon_{231} = \varepsilon_{312} = 1$, $\varepsilon_{132} = \varepsilon_{213} = \varepsilon_{321} = -1$, and 0 if any index repeats. Then
$$(\mathbf a\times\mathbf b)_i = \varepsilon_{ijk}a_jb_k, \qquad \det A = \varepsilon_{ijk}A_{1i}A_{2j}A_{3k},$$
and the workhorse identity
$$\varepsilon_{kij}\,\varepsilon_{kmn} = \delta_{im}\delta_{jn} - \delta_{in}\delta_{jm}.$$
A sum of $\varepsilon_{ijk}$ against anything symmetric in $j, k$ vanishes.

**Vector calculus** with $\partial_i = \partial/\partial x_i$:
$$(\nabla\phi)_i = \partial_i\phi,\quad \nabla\cdot\mathbf u = \partial_iu_i,\quad (\nabla\times\mathbf u)_i = \varepsilon_{ijk}\partial_ju_k,\quad \nabla^2\phi = \partial_j\partial_j\phi.$$
For example, $\nabla\cdot(\nabla\times\mathbf u) = \varepsilon_{ijk}\partial_i\partial_ju_k = 0$, because $\partial_i\partial_j$ is symmetric and $\varepsilon_{ijk}$ antisymmetric in $i, j$. See [[divergence]], [[curl]] and [[laplacian]].

**Incompressible Navier–Stokes.**
$$\partial_iu_i = 0, \qquad \frac{\partial u_i}{\partial t} + u_j\frac{\partial u_i}{\partial x_j} = -\frac1\rho\frac{\partial p}{\partial x_i} + \nu\frac{\partial^2u_i}{\partial x_j\partial x_j}.$$
The convective term $u_j\partial_ju_i$ is $(\mathbf u\cdot\nabla)\mathbf u$; the viscous term is the Laplacian of each component.`,
    },
    {
      kind: "visualize",
      title: "Unrolling a sum",
      simId: "einstein-summation",
      params: { expr: 4, i: 1 },
      intro: md`Pick an expression and the values of its free indices. The instrument writes out every term of the implied sum with the numbers of a fixed example, highlighting the entries used, and steps through the dummy indices while it accumulates the result.`,
      prediction: {
        type: "choice",
        prompt: "(a × b)₁ = ε₁ⱼₖaⱼbₖ is a sum over j and k. How many of its nine terms are nonzero?",
        options: ["2", "9", "3", "6"],
        explanation: "ε₁ⱼₖ is nonzero only for (j, k) = (2, 3) and (3, 2), giving a₂b₃ − a₃b₂.",
      },
      explore: md`Step through the $\varepsilon$ sum and watch seven of its nine terms vanish. Switch to $A_{ij}x_j$ and change $i$: the sum walks along row $i$. With $\delta_{ij}a_j$ only $j = i$ survives, which is all substitution means. $A_{ij}B_{jk}$ has two free indices: each choice of $(i, k)$ is one entry of the matrix product, a row of $A$ dotted with a column of $B$.`,
    },
    {
      kind: "worked",
      title: "Worked example: where Bernoulli's equation comes from",
      problem: md`Show that $(\mathbf u\cdot\nabla)\mathbf u = \nabla\!\left(\tfrac12|\mathbf u|^2\right) - \mathbf u\times\boldsymbol\omega$, where $\boldsymbol\omega = \nabla\times\mathbf u$, and use it on the steady Euler equation.`,
      steps: [
        { label: "Write in indices", body: md`$(\mathbf u\times\boldsymbol\omega)_i = \varepsilon_{ijk}u_j\omega_k$ with $\omega_k = \varepsilon_{kmn}\partial_mu_n$, so $(\mathbf u\times\boldsymbol\omega)_i = \varepsilon_{ijk}\varepsilon_{kmn}u_j\partial_mu_n$.` },
        { label: "Use the ε–δ identity", body: md`Cycling indices, $\varepsilon_{ijk} = \varepsilon_{kij}$, so $\varepsilon_{kij}\varepsilon_{kmn} = \delta_{im}\delta_{jn} - \delta_{in}\delta_{jm}$.` },
        { label: "Substitute", body: md`$(\mathbf u\times\boldsymbol\omega)_i = u_j\partial_iu_j - u_j\partial_ju_i$. The first term is $\partial_i(\tfrac12u_ju_j)$ and the second is $\big((\mathbf u\cdot\nabla)\mathbf u\big)_i$. Rearranging gives the identity.` },
        { label: "Apply it", body: md`Steady inviscid flow: $(\mathbf u\cdot\nabla)\mathbf u = -\nabla p/\rho$ becomes $\nabla\!\left(\dfrac p\rho + \tfrac12|\mathbf u|^2\right) = \mathbf u\times\boldsymbol\omega$ (incompressible). The right side is perpendicular to $\mathbf u$, so $p/\rho + \tfrac12|\mathbf u|^2$ is constant along streamlines; if $\boldsymbol\omega = 0$ it is constant everywhere, which is why [[potential-flow]] can use Bernoulli across streamlines.` },
      ],
      takeaway: "Write each side in components, contract pairs of ε with the ε–δ identity, and read the result back as vectors.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "idx-evaluate" },
    { kind: "independent", title: "On your own", templateIds: ["idx-delta", "idx-levi", "idx-linear-field", "idx-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State the rules of the summation convention, what δᵢⱼ and εᵢⱼₖ do, and how gradient, divergence, curl and the Navier–Stokes equations look in index form.",
      keyIdeas: ["Repeated index summed (dummy); single index free and matching in every term", "At most two of an index per term", "δᵢⱼ substitutes; δᵢᵢ = 3", "εᵢⱼₖ gives cross product and curl; antisymmetric so it kills symmetric pairs", "ε–δ identity: εₖᵢⱼεₖₘₙ = δᵢₘδⱼₙ − δᵢₙδⱼₘ", "∂ᵢφ, ∂ᵢuᵢ, εᵢⱼₖ∂ⱼuₖ, ∂ⱼ∂ⱼφ; NS: ∂ₜuᵢ + uⱼ∂ⱼuᵢ = −∂ᵢp/ρ + ν∂ⱼ∂ⱼuᵢ"],
      modelAnswer: md`An index repeated in a term is summed from 1 to 3 and can be renamed freely; an index that appears once is free, must appear in every term, and the equation holds for each of its values. No index may appear more than twice in a term. The Kronecker delta is the identity: $\delta_{ij}a_j = a_i$ and $\delta_{ii} = 3$. The Levi-Civita symbol is $+1$ for cyclic orders of 123, $-1$ for anticyclic ones and 0 otherwise; it gives $(\mathbf a\times\mathbf b)_i = \varepsilon_{ijk}a_jb_k$, vanishes when contracted with anything symmetric, and pairs of it reduce with $\varepsilon_{kij}\varepsilon_{kmn} = \delta_{im}\delta_{jn} - \delta_{in}\delta_{jm}$. The gradient is $\partial_i\phi$, the divergence $\partial_iu_i$, the curl $\varepsilon_{ijk}\partial_ju_k$ and the Laplacian $\partial_j\partial_j\phi$, so incompressible Navier–Stokes reads $\partial_iu_i = 0$ and $\partial_tu_i + u_j\partial_ju_i = -\partial_ip/\rho + \nu\partial_j\partial_ju_i$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[tensors]] take the next step: the stress $\sigma_{ij}$ and strain rate $S_{ij}$ have two free indices, and the viscous force is $\partial_j(2\mu S_{ij})$.
- [[rans-modeling|RANS models]] are written entirely in indices: the Reynolds stress $-\rho\overline{u_i'u_j'}$ and the eddy-viscosity closure.
- The [[vorticity]] transport equation, with its stretching term $\omega_j\partial_ju_i$, takes a few lines this way.
- In NumPy, \`np.einsum("ij,j->i", A, x)\` is $A_{ij}x_j$ and \`np.einsum("ii", A)\` is the trace: the summation convention as code.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["idx-levi", "idx-linear-field", "idx-stagnation-transfer"], count: 3, pass: 2 / 3 },
  ],
};
