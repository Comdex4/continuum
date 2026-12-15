import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const signed = (v: number) => (v < 0 ? `- ${fmt(-v, 4)}` : `+ ${fmt(v, 4)}`);

export const templates: ProblemTemplate[] = [
  {
    id: "alg-linear-solve",
    conceptId: "algebraic-manipulation",
    kind: "standard",
    difficulty: 1,
    context: "one-step and two-step linear equation",
    generate(rng) {
      const a = rng.pick([2, 3, 4, 5, -2, -3, 0.5]);
      const b = rng.pick([-9, -7, -5, -3, 3, 4, 6, 8]);
      let c = rng.int(-12, 20);
      if (c === b) c += 5;
      const x = (c - b) / a;
      return {
        prompt: md`Solve for $x$: $\quad ${fmt(a, 4)}x ${signed(b)} = ${c}$`,
        answerLabel: "x =",
        answer: { type: "numeric", value: x, absTol: 1e-6, relTol: 0.001 },
        hints: [
          `Undo the operations in reverse order: first remove the ${b > 0 ? "added" : "subtracted"} ${Math.abs(b)}, then the multiplication by ${fmt(a, 4)}.`,
          md`${b > 0 ? "Subtract" : "Add"} ${Math.abs(b)} on both sides: $${fmt(a, 4)}x = ${c - b}$.`,
        ],
        solution: [
          md`${b > 0 ? "Subtract" : "Add"} $${Math.abs(b)}$ on both sides: $${fmt(a, 4)}x = ${c} ${signed(-b)} = ${c - b}$.`,
          md`Divide both sides by $${fmt(a, 4)}$: $x = ${c - b}/${fmt(a, 4)} = ${fmt(x, 4)}$.`,
          md`Check: $${fmt(a, 4)}\times${fmt(x, 4)} ${signed(b)} = ${fmt(a * x + b, 4)}$ ✓`,
        ],
        misconceptions: [
          { value: (c + b) / a, errorType: "sign", message: `To remove ${b > 0 ? "+" : "−"}${Math.abs(b)} you must ${b > 0 ? "subtract" : "add"} it on both sides; the sign flips when a term moves across.` },
          { value: c / a - b, errorType: "algebraic", message: "Divide the WHOLE right-hand side by the coefficient, after moving the constant: undo operations in reverse order." },
        ],
      };
    },
  },
  {
    id: "alg-both-sides",
    conceptId: "algebraic-manipulation",
    kind: "standard",
    difficulty: 2,
    context: "unknown on both sides",
    generate(rng) {
      const a = rng.pick([5, 6, 7, 8, 9]);
      const c = rng.pick([2, 3, 4]);
      const b = rng.pick([-6, -4, -2, 3, 5, 7]);
      let d = rng.int(-10, 18);
      if (d === b || d === -b) d += 3;
      const x = (d - b) / (a - c);
      return {
        prompt: md`Solve for $x$: $\quad ${a}x ${signed(b)} = ${c}x ${signed(d)}$`,
        answerLabel: "x =",
        answer: { type: "numeric", value: x, absTol: 1e-6, relTol: 0.001 },
        hints: [
          "Collect the x terms on one side and the plain numbers on the other.",
          md`Subtract $${c}x$ from both sides: $${a - c}x ${signed(b)} = ${d}$.`,
        ],
        solution: [
          md`Subtract $${c}x$: $${a - c}x ${signed(b)} = ${d}$.`,
          md`${b > 0 ? "Subtract" : "Add"} $${Math.abs(b)}$: $${a - c}x = ${d - b}$.`,
          md`Divide by $${a - c}$: $x = ${fmt(x, 4)}$.`,
        ],
        misconceptions: [
          { value: (d - b) / (a + c), errorType: "sign", message: `Moving ${c}x to the left subtracts it: the coefficient becomes ${a} − ${c}, not ${a} + ${c}.` },
          { value: (d + b) / (a - c), errorType: "sign", message: "Moving the constant across the equals sign changes its sign." },
        ],
      };
    },
  },
  {
    id: "alg-subject",
    conceptId: "algebraic-manipulation",
    kind: "standard",
    difficulty: 2,
    context: "changing the subject of a formula",
    generate(rng) {
      const v = rng.pick([
        {
          formula: "v = u + a t",
          target: "t",
          vars: ["v", "u", "a"],
          expr: "(v - u)/a",
          tex: md`t = \dfrac{v - u}{a}`,
          steps: [md`Subtract $u$: $v - u = at$.`, md`Divide by $a$: $t = \dfrac{v-u}{a}$.`],
          mis: [
            { value: "(v + u)/a", errorType: "sign" as const, message: "Subtracting u from both sides gives v − u, not v + u." },
            { value: "v/a - u", errorType: "algebraic" as const, message: "Remove the added u BEFORE dividing; otherwise you must divide u by a as well." },
          ],
        },
        {
          formula: "p = rho g h",
          target: "h",
          vars: ["p", "rho", "g"],
          expr: "p/(rho*g)",
          tex: md`h = \dfrac{p}{\rho g}`,
          steps: [md`$h$ is multiplied by $\rho g$; divide both sides by $\rho g$: $h = p/(\rho g)$.`],
          mis: [
            { value: "p*rho*g", errorType: "algebraic" as const, message: "Undo multiplication by dividing, not by multiplying again." },
            { value: "rho*g/p", errorType: "algebraic" as const, message: "That's upside down: h = p / (ρg)." },
          ],
        },
        {
          formula: "E = (1/2) m v^2",
          target: "v",
          vars: ["E", "m"],
          expr: "sqrt(2*E/m)",
          tex: md`v = \sqrt{\dfrac{2E}{m}}`,
          steps: [md`Multiply by 2 and divide by $m$: $v^2 = 2E/m$.`, md`Take the (positive) square root: $v = \sqrt{2E/m}$.`],
          mis: [
            { value: "2*E/m", errorType: "algebraic" as const, message: "That is v², not v: finish by taking the square root." },
            { value: "sqrt(E/(2*m))", errorType: "algebraic" as const, message: "To undo a factor of ½, multiply by 2 rather than dividing by 2." },
          ],
        },
        {
          formula: "F = m v^2 / r",
          target: "r",
          vars: ["F", "m", "v"],
          expr: "m*v^2/F",
          tex: md`r = \dfrac{m v^2}{F}`,
          steps: [md`Multiply both sides by $r$: $Fr = mv^2$.`, md`Divide by $F$: $r = mv^2/F$.`],
          mis: [{ value: "F/(m*v^2)", errorType: "algebraic" as const, message: "Upside down: r ends up in the numerator once you multiply both sides by r." }],
        },
      ]);
      return {
        prompt: md`Rearrange $${v.formula.replace("rho", "\\rho")}$ to make $${v.target}$ the subject. Type the right-hand side using ${v.vars.map((x) => `\`${x}\``).join(", ")}${v.vars.includes("rho") ? " (write ρ as `rho`)" : ""}.`,
        answerLabel: `${v.target} =`,
        answer: { type: "expression", expr: v.expr, variables: v.vars, domain: Object.fromEntries(v.vars.map((x) => [x, [1, 4]])) },
        hints: ["Ask what has been done to the target letter, in what order, then undo those operations in reverse order on both sides.", ...v.steps.slice(0, 1)],
        solution: [...v.steps, md`$${v.tex}$`],
        misconceptions: v.mis,
      };
    },
  },
  {
    id: "alg-valid-step",
    conceptId: "algebraic-manipulation",
    kind: "conceptual",
    difficulty: 1,
    context: "which step keeps the equation true",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`Starting from $3(x - 2) = 12$, which next line is correct?`,
          options: [md`$x - 2 = 4$`, md`$3x - 2 = 12$`, md`$x - 2 = 9$`, md`$3x = 14$`],
          fb: [
            "Right: dividing both sides by 3 keeps the balance.",
            "The 3 multiplies the whole bracket: 3(x − 2) = 3x − 6.",
            "Subtracting 3 doesn't undo multiplication by 3; divide instead.",
            "3(x − 2) is 3x − 6, so 3x = 18 after adding 6.",
          ],
          et: ["algebraic", "algebraic", "algebraic"] as const,
        },
        {
          prompt: md`From $\dfrac{x}{4} + 1 = 3$, which line follows correctly?`,
          options: [md`$\dfrac{x}{4} = 2$`, md`$x + 1 = 12$`, md`$\dfrac{x}{4} = 4$`, md`$\dfrac{x}{4} = 3$`],
          fb: [
            "Right: subtract 1 from both sides. (Multiplying every term by 4 to get x + 4 = 12 also works.)",
            "Multiplying by 4 must multiply EVERY term, including the 1: x + 4 = 12.",
            "Subtracting 1 from 3 gives 2, not 4.",
            "The +1 was dropped from the left without being subtracted from the right.",
          ],
          et: ["algebraic", "arithmetic", "strategy"] as const,
        },
        {
          prompt: md`To solve $x^2 = 25$, the complete answer is:`,
          options: [md`$x = 5$ or $x = -5$`, md`$x = 5$ only`, md`$x = 12.5$`, md`$x = 625$`],
          fb: [
            "Right: both 5² and (−5)² equal 25.",
            "(−5)² is also 25, so −5 is a solution too (in physics you may then reject it if a length must be positive).",
            "The inverse of squaring is the square root, not halving.",
            "That squares again instead of undoing the square.",
          ],
          et: ["conceptual", "algebraic", "algebraic"] as const,
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, ...v.et] },
        hints: ["Whatever you do must be done to the whole of each side."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "alg-stopping",
    conceptId: "algebraic-manipulation",
    kind: "transfer",
    difficulty: 3,
    context: "braking distance formula",
    alsoExercises: ["kinematics"],
    generate(rng) {
      const d = rng.pick([20, 30, 40, 50, 60, 80]);
      const a = rng.pick([5, 6, 7, 8]);
      const v = Math.sqrt(2 * a * d);
      return {
        prompt: md`A car braking with constant deceleration $a$ from speed $v$ stops in a distance $d = \dfrac{v^2}{2a}$. Skid marks show the car stopped in $d = ${d}$ m with $a = ${a}$ m/s². How fast was it going when it started braking?`,
        answerLabel: "v =",
        answer: { type: "numeric", value: v, unit: "m/s", relTol: 0.01 },
        hints: [md`Rearrange for $v$ first: multiply both sides by $2a$, then take the square root.`, md`$v = \sqrt{2ad}$.`],
        solution: [
          md`Multiply by $2a$: $v^2 = 2ad$.`,
          md`Square root: $v = \sqrt{2\times${a}\times${d}} = \sqrt{${2 * a * d}} = ${fmt(v, 3)}$ m/s (about ${fmt(v * 3.6, 3)} km/h).`,
        ],
        misconceptions: [
          { value: 2 * a * d, errorType: "algebraic", message: "That's v². Take the square root to get v." },
          { value: Math.sqrt((a * d) / 2), errorType: "algebraic", message: "Undo the division by 2a by MULTIPLYING by 2a." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "algebraic-manipulation",
  minutes: 18,
  objective: "Solve linear equations and rearrange formulas by doing the same operation to both sides.",
  stages: [
    {
      kind: "motivation",
      title: "One formula, many questions",
      body: md`An engineer knows that pressure under water is $p = \rho g h$. Sometimes she has the depth and needs the pressure. Just as often she has a pressure reading and needs the depth, or wants to know what fluid density would give a certain pressure.

You don't need three formulas. You need one formula and the skill of **rearranging** it. Every later topic, from Bernoulli's equation to the Navier–Stokes equations, assumes you can do this without thinking.`,
    },
    {
      kind: "intuition",
      title: "An equation is a balance",
      body: md`Think of $2x + 3 = 11$ as a balance scale: the left pan holds two bags of unknown weight $x$ and 3 single weights; the right pan holds 11.

1. Take 3 weights off **both** pans: it still balances, $2x = 8$.
2. Halve what's on **both** pans: $x = 4$.

Any operation is allowed (add, subtract, multiply, divide by something non-zero, take a square root) **as long as you do it to both sides**. The strategy is to undo what was done to $x$, in reverse order: here $x$ was doubled, then had 3 added, so you subtract 3 first, then halve.`,
      question: {
        type: "choice",
        prompt: md`To solve $5x - 7 = 18$, what should you do first?`,
        options: ["Add 7 to both sides", "Divide both sides by 5", "Subtract 7 from both sides", "Multiply both sides by 5"],
        explanation: "The last thing done to x was subtracting 7, so undo that first by adding 7. Dividing first also works, but then you must divide the 7 too.",
      },
    },
    {
      kind: "formal",
      title: "The rules",
      body: md`For an equation $A = B$ and any number $k$:

$$A + k = B + k,\qquad A - k = B - k,\qquad kA = kB,\qquad \frac{A}{k} = \frac{B}{k}\ (k \ne 0).$$

**Linear equations** $ax + b = c$ always have one solution when $a \ne 0$: $x = \dfrac{c - b}{a}$.

**Changing the subject** of a formula is the same game with letters. To make $t$ the subject of $v = u + at$:
$$v - u = at \quad\Rightarrow\quad t = \frac{v - u}{a}.$$

Three traps:

- **Divide whole sides.** From $3x + 6 = 12$, dividing by 3 gives $x + 2 = 4$, not $x + 6 = 4$.
- **Never divide by zero.** Dividing both sides by something that might be zero can lose solutions.
- **Square roots give two answers.** $x^2 = 9$ means $x = \pm 3$; physics then tells you which one makes sense.

Always **check** by substituting your answer back into the original equation.`,
    },
    {
      kind: "visualize",
      title: "Solving an equation by looking",
      simId: "function",
      params: { fn: 0, a: 2, b: 1, h: 0, k: 1, c: 7, inverse: 0 },
      intro: md`The white line is $y = 2x + 1$. The amber dashed line is $y = c$. Where they cross, $2x + 1 = c$, so that crossing's $x$ is the solution. Drag on the plot to move $c$.`,
      prediction: {
        type: "choice",
        prompt: md`Right now $c = 7$ and the solution is $x = 3$. If you raise $c$ by 2 (to 9), the solution becomes:`,
        options: ["x = 4", "x = 5", "x = 3.5", "x = 6"],
        explanation: "The line rises 2 for every 1 step in x, so adding 2 to the right-hand side moves the solution by 2 ÷ 2 = 1.",
      },
      explore: md`Set $a = 0$: the line is flat, and $0\cdot x + 1 = c$ has **no** solution unless $c = 1$, when *every* $x$ works. That's why dividing by $a$ needs $a \ne 0$. Then try the base function $x^2$ with $c = 4$: two crossings, $x = \pm 2$.`,
    },
    {
      kind: "worked",
      title: "Worked example: depth from a pressure gauge",
      problem: md`A diver's gauge reads a gauge pressure of $p = 2.5\times10^5$ Pa in seawater ($\rho = 1025$ kg/m³, $g = 9.81$ m/s²). How deep is she?`,
      steps: [
        { label: "Rearrange first", body: md`$p = \rho g h$ has $h$ multiplied by $\rho g$, so divide both sides by $\rho g$: $h = \dfrac{p}{\rho g}$.` },
        { label: "Substitute", body: md`$h = \dfrac{2.5\times10^5}{1025\times9.81} = \dfrac{2.5\times10^5}{10\,055} \approx 24.9$ m.` },
        { label: "Check", body: md`$1025\times9.81\times24.9 \approx 2.50\times10^5$ Pa ✓. Units: Pa / (kg/m³ · m/s²) = m, as a depth should be.` },
      ],
      takeaway: "Rearrange symbolically before substituting numbers: it's less work, and you can check the units of the formula.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "alg-linear-solve" },
    { kind: "independent", title: "On your own", templateIds: ["alg-both-sides", "alg-valid-step", "alg-subject"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how to solve an equation for an unknown, and what can go wrong.",
      keyIdeas: [
        "Do the same operation to both sides to keep the equation true",
        "Undo the operations applied to the unknown in reverse order",
        "Operate on whole sides (every term)",
        "Never divide by zero; square roots give ± solutions",
        "Check by substituting back",
      ],
      modelAnswer: md`An equation stays true if you do the same thing to both sides. To isolate the unknown, undo what was done to it in reverse order: remove added or subtracted terms, then divide by its coefficient. Each operation must apply to the whole of each side. Don't divide by something that could be zero, remember that undoing a square gives $\pm$, and finish by substituting your answer back to check it.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`Rearranging is the engine of every later calculation:

- Bernoulli's equation is solved for a velocity, a pressure or a height depending on what the gauge measured ([[bernoulli]]).
- [[exponents-logarithms|Logarithms]] are exactly the tool for rearranging when the unknown is in an exponent.
- [[units-dimensions|Dimensional analysis]] checks a rearranged formula: both sides must have the same units.
- A CFD solver does this millions of times at once, solving [[linear-systems|systems of linear equations]].`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["alg-linear-solve", "alg-subject", "alg-stopping"], count: 3, pass: 2 / 3 },
  ],
};
