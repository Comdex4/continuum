import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const deg = (r: number) => (r * 180) / Math.PI;
const signed = (v: number) => (v < 0 ? `- ${-v}` : `+ ${v}`);

export const templates: ProblemTemplate[] = [
  {
    id: "cx-mult",
    conceptId: "complex-numbers",
    kind: "standard",
    difficulty: 1,
    context: "multiplying complex numbers",
    generate(rng) {
      const a = rng.pick([1, 2, 3, -2]);
      const b = rng.pick([2, 3, -1, 4]);
      const c = rng.pick([2, -1, 4, 5]);
      const d = rng.pick([1, -3, 2, 3]);
      const ans = a * c - b * d;
      return {
        prompt: md`Compute $(${a} ${signed(b)}i)(${c} ${signed(d)}i)$. What is its real part?`,
        answerLabel: "Re =",
        answer: { type: "numeric", value: ans, absTol: 1e-9 },
        hints: ["Expand like ordinary brackets, then use i² = −1."],
        solution: [md`$(${a} ${signed(b)}i)(${c} ${signed(d)}i) = ${a * c} ${signed(a * d)}i ${signed(b * c)}i ${signed(b * d)}i^2$.`, md`With $i^2 = -1$: real part $${a * c} - (${b * d}) = ${ans}$, imaginary part $${a * d + b * c}$.`],
        misconceptions: [{ value: a * c + b * d, errorType: "sign" as const, message: "i² = −1, so the product of the imaginary parts is subtracted from the real part." }].filter((m) => m.value !== ans),
      };
    },
  },
  {
    id: "cx-arg",
    conceptId: "complex-numbers",
    kind: "standard",
    difficulty: 2,
    context: "modulus and argument, with quadrants",
    generate(rng) {
      const a = rng.pick([-3, -1, 1, 2, -2]);
      const b = rng.pick([1, 2, -2, 3]);
      const ans = deg(Math.atan2(b, a));
      const naive = deg(Math.atan(b / a));
      return {
        prompt: md`Find the argument (in degrees, between $-180°$ and $180°$) of $z = ${a} ${signed(b)}i$.`,
        answerLabel: "arg z =",
        answer: { type: "numeric", value: ans, unit: "deg", absTol: 0.2 },
        hints: ["Sketch z in the complex plane first: which quadrant is it in?", md`$\tan\theta = b/a$, but $\arctan$ only returns angles in $(-90°, 90°)$; add or subtract $180°$ if $a < 0$.`],
        solution: [md`$z$ lies in the ${a > 0 ? (b > 0 ? "first" : "fourth") : b > 0 ? "second" : "third"} quadrant; $\arctan(${b}/${a}) = ${fmt(naive, 4)}°$.`, md`So $\arg z = ${fmt(ans, 4)}°$ and $|z| = \sqrt{${a * a + b * b}} = ${fmt(Math.hypot(a, b), 4)}$.`],
        misconceptions: [{ value: naive, errorType: "conceptual" as const, message: "arctan(b/a) can't tell (−a, −b) from (a, b). With a negative real part, z is on the left of the plane: adjust by 180°." }].filter((m) => Math.abs(m.value - ans) > 0.5),
      };
    },
  },
  {
    id: "cx-divide",
    conceptId: "complex-numbers",
    kind: "standard",
    difficulty: 2,
    context: "dividing by multiplying by the conjugate",
    generate(rng) {
      const a = rng.pick([1, 3, 5, 2]);
      const b = rng.pick([2, -1, 4, 3]);
      const c = rng.pick([1, 2, 3]);
      const d = rng.pick([1, -2, 2, 4]);
      const den = c * c + d * d;
      const ans = (a * c + b * d) / den;
      return {
        prompt: md`Write $\dfrac{${a} ${signed(b)}i}{${c} ${signed(d)}i}$ as $x + iy$. What is $x$?`,
        answerLabel: "x =",
        answer: { type: "numeric", value: ans, relTol: 0.002, absTol: 1e-6 },
        hints: [md`Multiply top and bottom by the conjugate $${c} ${signed(-d)}i$.`, md`The denominator becomes $${c}^2 + ${d * d} = ${den}$.`],
        solution: [md`Numerator: $(${a} ${signed(b)}i)(${c} ${signed(-d)}i) = ${a * c + b * d} ${signed(b * c - a * d)}i$.`, md`$x = ${a * c + b * d}/${den} = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: a / c, errorType: "algebraic" as const, message: "You can't divide real parts separately. Multiply by the conjugate of the denominator to make it real." }].filter((m) => Math.abs(m.value - ans) > 1e-3),
      };
    },
  },
  {
    id: "cx-power",
    conceptId: "complex-numbers",
    kind: "standard",
    difficulty: 3,
    context: "powers in polar form",
    generate(rng) {
      const n = rng.pick([3, 4, 5, 6]);
      const ans = 2 ** n * Math.cos((n * Math.PI) / 3);
      return {
        prompt: md`Let $z = 1 + i\sqrt3$. Using polar form, find the real part of $z^{${n}}$.`,
        answerLabel: "Re =",
        answer: { type: "numeric", value: ans, absTol: 1e-6 },
        hints: [md`$|z| = 2$ and $\arg z = 60°$.`, md`$z^n$ has modulus $|z|^n$ and argument $n\arg z$.`],
        solution: [md`$z^{${n}} = 2^{${n}}(\cos ${60 * n}° + i\sin ${60 * n}°)$.`, md`Real part $= ${2 ** n}\cos ${60 * n}° = ${fmt(ans, 4)}$.`],
        misconceptions: [{ value: 2 ** n, errorType: "conceptual" as const, message: "That's the modulus. The angle multiplies too, and the real part is |z|ⁿ cos(nθ)." }].filter((m) => Math.abs(m.value - ans) > 1e-6),
      };
    },
  },
  {
    id: "cx-concept",
    conceptId: "complex-numbers",
    kind: "conceptual",
    difficulty: 2,
    context: "geometry of complex arithmetic",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "What does multiplying a complex number by i do to it in the complex plane?",
          options: ["Rotates it 90° anticlockwise, keeping its length", "Reflects it in the real axis", "Doubles its length", "Moves it one unit up"],
          fb: ["Right: |i| = 1 and arg i = 90°, so multiplying by i adds 90° to the argument.", "That's the conjugate.", "|i| = 1, so lengths are unchanged.", "That's adding i, not multiplying by it."],
        },
        {
          prompt: "Why is z·z̄ always a real, non-negative number?",
          options: ["z·z̄ = (a + bi)(a − bi) = a² + b² = |z|²", "Because i·i = 1", "Because conjugates cancel to zero", "It isn't: it can be negative"],
          fb: ["Right. That's why multiplying by the conjugate makes a denominator real.", "i·i = −1; the cross terms cancel instead.", "They don't cancel to zero; the imaginary parts cancel.", "a² + b² ≥ 0 always."],
        },
        {
          prompt: "Multiplying two complex numbers does what to their moduli and arguments?",
          options: ["Multiplies the moduli and adds the arguments", "Adds the moduli and multiplies the arguments", "Multiplies both", "Adds both"],
          fb: ["Right: r₁e^{iθ₁}·r₂e^{iθ₂} = r₁r₂e^{i(θ₁+θ₂)}.", "It's the other way round.", "Angles add under multiplication, like exponents.", "Moduli multiply; only angles add."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think of complex numbers as arrows with a length and an angle."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "cx-impedance",
    conceptId: "complex-numbers",
    kind: "transfer",
    difficulty: 3,
    context: "AC impedance",
    generate(rng) {
      const R = rng.pick([50, 100, 220]);
      const X = rng.pick([30, 75, -40, -120]);
      const ans = Math.hypot(R, X);
      return {
        prompt: md`In AC circuit analysis a resistor and a reactive element in series have complex impedance $Z = ${R} ${signed(X)}i$ Ω. The current amplitude is the voltage amplitude divided by $|Z|$. What is $|Z|$?`,
        answerLabel: "|Z| =",
        answer: { type: "numeric", value: ans, unit: "ohm", relTol: 0.002 },
        hints: [md`$|a + bi| = \sqrt{a^2 + b^2}$.`],
        solution: [md`$|Z| = \sqrt{${R}^2 + ${X * X}} = ${fmt(ans, 4)}$ Ω; the current lags or leads the voltage by $\arg Z = ${fmt(deg(Math.atan2(X, R)), 3)}°$.`],
        misconceptions: [{ value: R + Math.abs(X), errorType: "conceptual" as const, message: "Resistance and reactance are perpendicular in the complex plane: combine them like the sides of a right triangle." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "complex-numbers",
  minutes: 40,
  objective: "Do arithmetic with complex numbers, convert between rectangular and polar form, and interpret multiplication as scaling and rotation.",
  stages: [
    {
      kind: "motivation",
      title: "The numbers that make oscillations easy",
      body: md`The equation $x^2 + 1 = 0$ has no real solution. Inventing a number $i$ with $i^2 = -1$ looks like a trick, but it turns out to be the natural language for anything that rotates or oscillates: AC circuits, vibrations, waves, quantum mechanics, signal processing, and the stability of numerical schemes.

The reason is geometric. Complex numbers are points in a plane, and multiplying by one rotates and stretches. Once you see that, sines, cosines and their identities become simple arithmetic.`,
    },
    {
      kind: "intuition",
      title: "Numbers as arrows",
      body: md`Draw $z = a + bi$ as the point $(a, b)$, or an arrow from the origin. Adding complex numbers adds arrows tip to tail, exactly like vectors.

Multiplication is the new part. Every arrow has a length $|z|$ and an angle $\arg z$. Multiplying two complex numbers **multiplies their lengths and adds their angles**. So multiplying by $i$ (length 1, angle 90°) rotates a quarter turn; doing it twice rotates 180°, which is multiplying by $-1$. That's why $i^2 = -1$ isn't mysterious at all.`,
      question: {
        type: "choice",
        prompt: "z has length 2 at angle 30°; w has length 3 at angle 45°. What is z·w?",
        options: ["Length 6 at angle 75°", "Length 5 at angle 75°", "Length 6 at angle 1350°", "Length 5 at angle 37.5°"],
        explanation: "Lengths multiply (2 × 3 = 6) and angles add (30° + 45° = 75°).",
      },
    },
    {
      kind: "formal",
      title: "Rectangular and polar form",
      body: md`A complex number $z = a + bi$ has real part $a$, imaginary part $b$ and **conjugate** $\bar z = a - bi$.

| Operation | Rectangular |
|---|---|
| Sum | $(a + bi) + (c + di) = (a + c) + (b + d)i$ |
| Product | $(a + bi)(c + di) = (ac - bd) + (ad + bc)i$ |
| Modulus | $|z| = \sqrt{a^2 + b^2} = \sqrt{z\bar z}$ |
| Quotient | $\dfrac{z}{w} = \dfrac{z\bar w}{|w|^2}$ |

**Polar form**: $z = r(\cos\theta + i\sin\theta)$ with $r = |z|$ and $\theta = \arg z$, found with the quadrant-aware $\operatorname{atan2}(b, a)$. Then
$$z_1z_2 = r_1r_2\big(\cos(\theta_1+\theta_2) + i\sin(\theta_1+\theta_2)\big),\qquad z^n = r^n(\cos n\theta + i\sin n\theta)\ \text{(de Moivre)}.$$
Every polynomial of degree $n$ has exactly $n$ complex roots (with multiplicity), which is why characteristic equations of ODEs always have solutions.`,
    },
    {
      kind: "visualize",
      title: "Arithmetic you can see",
      simId: "complex-plane",
      params: { r1: 1.2, a1: 30, r2: 1.5, a2: 60, op: 1 },
      intro: md`Set $z$ and $w$ by length and angle, and choose an operation. The white arrow is the result.`,
      prediction: {
        type: "choice",
        prompt: "z has |z| = 1.2 at 30°, w has |w| = 1.5 at 60°. Where does z·w point?",
        options: ["Length 1.8, angle 90°", "Length 2.7, angle 90°", "Length 1.8, angle 45°", "Length 2.7, angle 1800°"],
        explanation: "1.2 × 1.5 = 1.8 and 30° + 60° = 90°: straight up the imaginary axis.",
      },
      explore: md`Switch to division: lengths divide and angles subtract. Set $|w| = 1$ and drag $\arg w$: multiplication becomes pure rotation. Try the conjugate: a reflection in the real axis.`,
    },
    {
      kind: "worked",
      title: "Worked example: a division",
      problem: md`Simplify $\dfrac{3 + 4i}{1 - 2i}$ and give its modulus.`,
      steps: [
        { label: "Conjugate", body: md`Multiply top and bottom by $1 + 2i$: denominator $1^2 + 2^2 = 5$.` },
        { label: "Numerator", body: md`$(3 + 4i)(1 + 2i) = 3 + 6i + 4i + 8i^2 = -5 + 10i$.` },
        { label: "Result", body: md`$\dfrac{-5 + 10i}{5} = -1 + 2i$, with modulus $\sqrt5$. Check: $|3 + 4i|/|1 - 2i| = 5/\sqrt5 = \sqrt5$.` },
      ],
      takeaway: "Multiplying by the conjugate turns any denominator real; moduli divide directly.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "cx-mult" },
    { kind: "independent", title: "On your own", templateIds: ["cx-arg", "cx-divide", "cx-power", "cx-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "How do you add, multiply and divide complex numbers, and what does multiplication do geometrically?",
      keyIdeas: ["i² = −1; z = a + bi is a point in the plane", "Addition is vector addition", "Multiplication multiplies moduli and adds arguments", "Divide by multiplying by the conjugate; z z̄ = |z|²", "Use atan2 for the argument (quadrants)"],
      modelAnswer: md`A complex number $a + bi$, with $i^2 = -1$, is a point in the plane. Addition adds components like vectors. Multiplication expands the brackets with $i^2 = -1$; geometrically it multiplies lengths and adds angles, so multiplying by $i$ rotates 90°. To divide, multiply top and bottom by the denominator's conjugate, since $z\bar z = |z|^2$ is real. The argument comes from $\operatorname{atan2}(b, a)$, which handles all four quadrants.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[complex-exponential|Euler's formula]] writes the polar form as $re^{i\theta}$, turning oscillations into rotating arrows.
- Complex roots of the characteristic equation are what make [[second-order-odes|damped oscillators]] oscillate.
- Complex [[eigenvalues]] of a matrix signal rotation; their real parts decide whether a system, or a [[stability-cfl|numerical scheme]], is stable.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["cx-arg", "cx-divide", "cx-impedance"], count: 3, pass: 2 / 3 },
  ],
};
