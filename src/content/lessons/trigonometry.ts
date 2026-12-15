import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const rad = (d: number) => (d * Math.PI) / 180;

export const templates: ProblemTemplate[] = [
  {
    id: "trig-side",
    conceptId: "trigonometry",
    kind: "standard",
    difficulty: 1,
    context: "side of a right triangle",
    generate(rng) {
      const H = rng.pick([5, 8, 10, 12, 20]);
      const deg = rng.pick([20, 25, 30, 35, 50, 60, 70]);
      const which = rng.pick(["opposite", "adjacent"] as const);
      const v = which === "opposite" ? H * Math.sin(rad(deg)) : H * Math.cos(rad(deg));
      const other = which === "opposite" ? H * Math.cos(rad(deg)) : H * Math.sin(rad(deg));
      return {
        prompt: md`A right triangle has hypotenuse $${H}$ m and one angle $\theta = ${deg}^\circ$. How long is the side **${which}** to $\theta$?`,
        answerLabel: `${which} =`,
        answer: { type: "numeric", value: v, unit: "m", relTol: 0.01 },
        hints: ["SOH CAH TOA: sin = opposite/hypotenuse, cos = adjacent/hypotenuse.", md`${which === "opposite" ? md`opposite $= H\sin\theta$` : md`adjacent $= H\cos\theta$`}.`],
        solution: [md`${which} $= ${H}\,${which === "opposite" ? "\\sin" : "\\cos"}${deg}^\circ = ${H}\times${fmt(which === "opposite" ? Math.sin(rad(deg)) : Math.cos(rad(deg)), 4)} = ${fmt(v, 4)}$ m.`],
        misconceptions: [
          { value: other, errorType: "conceptual", message: `Swap the ratio: the ${which} side pairs with ${which === "opposite" ? "sine" : "cosine"}.` },
          { value: H * (which === "opposite" ? Math.sin(deg) : Math.cos(deg)), errorType: "unit", message: "Your calculator was in radians. The angle is in degrees." },
        ],
      };
    },
  },
  {
    id: "trig-angle",
    conceptId: "trigonometry",
    kind: "standard",
    difficulty: 2,
    context: "angle from two sides",
    generate(rng) {
      const thing = rng.pick(["a wheelchair ramp", "a roof", "a road", "a conveyor belt"]);
      const rise = rng.pick([0.5, 1, 1.5, 2, 3]);
      let run = rng.pick([2, 3, 4, 6, 8, 12]);
      if (run === rise) run += 1;
      const deg = (Math.atan(rise / run) * 180) / Math.PI;
      return {
        prompt: md`${thing[0].toUpperCase() + thing.slice(1)} rises $${rise}$ m over a horizontal distance of $${run}$ m. What angle does it make with the horizontal, in degrees?`,
        answerLabel: md`\theta =`,
        answer: { type: "numeric", value: deg, unit: "deg", relTol: 0.01 },
        hints: [md`Rise is opposite the angle, run is adjacent: use $\tan\theta = \text{rise}/\text{run}$.`, md`$\theta = \tan^{-1}(${rise}/${run})$.`],
        solution: [md`$\tan\theta = ${rise}/${run} = ${fmt(rise / run, 4)}$.`, md`$\theta = \tan^{-1}(${fmt(rise / run, 4)}) = ${fmt(deg, 3)}^\circ$.`],
        misconceptions: [
          { value: (Math.atan(run / rise) * 180) / Math.PI, errorType: "conceptual", message: "That's the angle with the vertical: tan θ = opposite/adjacent = rise/run." },
          { value: (Math.asin(Math.min(1, rise / run)) * 180) / Math.PI, errorType: "conceptual", message: "The run is the adjacent side, not the hypotenuse, so use tan, not sin." },
        ],
      };
    },
  },
  {
    id: "trig-radians",
    conceptId: "trigonometry",
    kind: "standard",
    difficulty: 1,
    context: "degrees to radians",
    generate(rng) {
      const d = rng.pick([30, 45, 60, 90, 120, 135, 180, 270, 15, 10]);
      const r = rad(d);
      return {
        prompt: md`Convert $${d}^\circ$ to radians (give a decimal).`,
        answerLabel: "θ (rad) =",
        answer: { type: "numeric", value: r, relTol: 0.005 },
        hints: [md`A full turn is $360^\circ = 2\pi$ rad, so multiply degrees by $\pi/180$.`],
        solution: [md`$${d}\times\dfrac{\pi}{180} = ${fmt(r, 4)}$ rad.`],
        misconceptions: [{ value: (d * 180) / Math.PI, errorType: "unit", message: "That conversion factor is upside down: radians = degrees × π/180." }],
      };
    },
  },
  {
    id: "trig-concept",
    conceptId: "trigonometry",
    kind: "conceptual",
    difficulty: 2,
    context: "unit circle reasoning",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: md`For an angle $\theta$ between $90^\circ$ and $180^\circ$:`,
          options: [md`$\sin\theta > 0$ and $\cos\theta < 0$`, md`both are positive`, md`$\sin\theta < 0$ and $\cos\theta > 0$`, md`both are negative`],
          fb: ["Right: the point is up and to the left on the unit circle.", "Only in the first quadrant (0°–90°).", "That's the fourth quadrant (270°–360°).", "That's the third quadrant (180°–270°)."],
        },
        {
          prompt: md`The function $y = \sin(2t)$ repeats every:`,
          options: [md`$\pi$`, md`$2\pi$`, md`$4\pi$`, md`$2$`],
          fb: ["Right: 2t covers a full 2π turn when t has gone π.", "That's the period of sin t; doubling the frequency halves the period.", "Doubling t makes it repeat FASTER, not slower.", "Periods of sine involve π."],
        },
        {
          prompt: md`Which is true for every angle $\theta$?`,
          options: [md`$\sin^2\theta + \cos^2\theta = 1$`, md`$\sin\theta + \cos\theta = 1$`, md`$\sin\theta = \cos\theta$`, md`$\tan\theta = \cos\theta/\sin\theta$`],
          fb: ["Right: it's Pythagoras on the unit circle.", "At 45°, sin + cos = 1.414, so this fails.", "Only at 45° and 225°.", "tan θ = sin θ / cos θ."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Picture the point (cos θ, sin θ) going round the unit circle."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "trig-incline",
    conceptId: "trigonometry",
    kind: "transfer",
    difficulty: 3,
    context: "weight component along a slope",
    alsoExercises: ["newtons-laws", "vectors-basics"],
    generate(rng) {
      const m = rng.pick([2, 5, 10, 20, 50]);
      const deg = rng.pick([10, 15, 20, 25, 35, 40]);
      const g = 9.81;
      const F = m * g * Math.sin(rad(deg));
      return {
        prompt: md`A $${m}$ kg crate rests on a frictionless ramp inclined at $${deg}^\circ$. What is the component of its weight that acts **down the slope**? ($g = 9.81$ m/s²)`,
        answerLabel: md`F_\parallel =`,
        answer: { type: "numeric", value: F, unit: "N", relTol: 0.01 },
        hints: [
          "Split the weight mg into a part along the slope and a part perpendicular to it.",
          md`The angle between the weight and the perpendicular to the slope equals the ramp angle, so the along-slope part is $mg\sin\theta$.`,
        ],
        solution: [md`Weight $= ${m}\times9.81 = ${fmt(m * g, 4)}$ N.`, md`Along the slope: $mg\sin${deg}^\circ = ${fmt(m * g, 4)}\times${fmt(Math.sin(rad(deg)), 4)} = ${fmt(F, 3)}$ N.`],
        misconceptions: [
          { value: m * g * Math.cos(rad(deg)), errorType: "conceptual", message: "mg cos θ is the part pressing INTO the slope. A flat ramp (θ = 0) should give zero along it, which needs sin." },
          { value: m * g, errorType: "conceptual", message: "Only part of the weight acts along the slope; resolve it with trigonometry." },
        ],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "trigonometry",
  minutes: 25,
  objective: "Use sine, cosine and tangent to find sides and angles, and read them off the unit circle.",
  stages: [
    {
      kind: "motivation",
      title: "Angles everywhere",
      body: md`A wing meets the air at an angle of attack. A ramp has a slope. A pressure force pushes on a tilted surface. A wave goes up and down, again and again.

Each time, you need to turn an angle into lengths ("how much of this force points sideways?") or lengths into an angle. **Trigonometry** is the dictionary between the two, and the sine wave it produces is the shape of every vibration and oscillation in physics.`,
    },
    {
      kind: "intuition",
      title: "Shadows of a turning arm",
      body: md`Imagine an arm of length 1 pinned at the origin, turned through an angle $\theta$ from the x-axis. Shine a light from above: its shadow on the x-axis has length $\cos\theta$. Shine from the side: its shadow on the y-axis has length $\sin\theta$.

- At $\theta = 0$ the arm lies flat: $\cos 0 = 1$, $\sin 0 = 0$.
- At $90^\circ$ it points straight up: $\cos 90^\circ = 0$, $\sin 90^\circ = 1$.
- Keep turning and the shadows go negative, then come back. That's why sine and cosine are **periodic**.

For a right triangle with hypotenuse $H$, just scale everything by $H$: the side opposite the angle is $H\sin\theta$, the side next to it is $H\cos\theta$.`,
      question: {
        type: "choice",
        prompt: "As θ increases from 0° to 90°, cos θ:",
        options: ["Decreases from 1 to 0", "Increases from 0 to 1", "Stays at 1", "Decreases from 1 to −1"],
        explanation: "The arm rotates from flat to vertical, so its horizontal shadow shrinks from full length to nothing.",
      },
    },
    {
      kind: "formal",
      title: "Definitions and identities",
      body: md`In a right triangle with angle $\theta$:
$$\sin\theta = \frac{\text{opposite}}{\text{hypotenuse}},\qquad \cos\theta = \frac{\text{adjacent}}{\text{hypotenuse}},\qquad \tan\theta = \frac{\text{opposite}}{\text{adjacent}} = \frac{\sin\theta}{\cos\theta}.$$

On the **unit circle**, the point at angle $\theta$ is $(\cos\theta, \sin\theta)$ for any angle, which extends the definitions beyond $90^\circ$. Pythagoras on that circle gives
$$\sin^2\theta + \cos^2\theta = 1.$$

**Radians** measure angle by arc length on the unit circle: $360^\circ = 2\pi$ rad, so radians $=$ degrees $\times \pi/180$. Calculus formulas such as $\frac{d}{dx}\sin x = \cos x$ hold only in radians.

**Inverse functions** recover angles: $\theta = \tan^{-1}(\text{opp}/\text{adj})$. Check the calculator mode, degrees or radians, every time.

A general wave is $y = A\sin(\omega t + \phi)$: amplitude $A$, angular frequency $\omega$, period $T = 2\pi/\omega$.`,
    },
    {
      kind: "visualize",
      title: "Sine and cosine as projections",
      simId: "unit-circle",
      params: { deg: 35, A: 1, spin: 0 },
      intro: md`The white arm sits at angle $\theta$. Its horizontal projection (blue) is $\cos\theta$; its vertical projection (amber) is $\sin\theta$, which is plotted on the right as $\theta$ sweeps a full turn. Drag on the circle or press Spin.`,
      prediction: {
        type: "choice",
        prompt: md`At $\theta = 150^\circ$, what is $\sin\theta$?`,
        options: ["+0.5", "−0.5", "+0.866", "−0.866"],
        explanation: "150° is 30° short of 180°, so the point is at the same height as at 30°: sin 150° = sin 30° = 0.5, and it's above the axis, so positive.",
      },
      explore: md`Watch the readout $\sin^2\theta + \cos^2\theta$: it never budges from 1. Find where $\tan\theta$ becomes undefined (where $\cos\theta = 0$). Spin the arm and see how the circular motion becomes the wave.`,
    },
    {
      kind: "worked",
      title: "Worked example: resolving a cable force",
      problem: md`A cable pulls a sledge with a 400 N force at $25^\circ$ above the horizontal. How much of the force pulls it forward, and how much lifts it?`,
      steps: [
        { label: "Draw the triangle", body: "The force is the hypotenuse; the forward part is adjacent to the 25° angle, the lifting part is opposite it." },
        { label: "Forward", body: md`$F_x = 400\cos25^\circ = 400\times0.906 = 363$ N.` },
        { label: "Lift", body: md`$F_y = 400\sin25^\circ = 400\times0.423 = 169$ N.` },
        { label: "Check", body: md`$\sqrt{363^2 + 169^2} = 400$ N ✓ (that's $\sin^2+\cos^2 = 1$ again).` },
      ],
      takeaway: "Splitting a vector into components with sine and cosine is the single most common use of trigonometry in mechanics.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "trig-side" },
    { kind: "independent", title: "On your own", templateIds: ["trig-radians", "trig-angle", "trig-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Define sine, cosine and tangent, explain the unit-circle picture, and say why radians matter.",
      keyIdeas: [
        "sin = opposite/hypotenuse, cos = adjacent/hypotenuse, tan = opposite/adjacent",
        "Unit circle point (cos θ, sin θ) extends to any angle",
        "sin²θ + cos²θ = 1",
        "Radians = arc length; 2π rad = 360°; needed for calculus",
        "Sine and cosine are periodic: waves and oscillations",
      ],
      modelAnswer: md`In a right triangle, $\sin\theta$ is opposite over hypotenuse, $\cos\theta$ adjacent over hypotenuse, and $\tan\theta$ opposite over adjacent. On the unit circle the point at angle $\theta$ is $(\cos\theta, \sin\theta)$, which defines them for any angle and gives $\sin^2\theta + \cos^2\theta = 1$. Radians measure angle by arc length ($2\pi$ for a full turn), and calculus results like $(\sin x)' = \cos x$ only hold in radians. Because the point returns after a full turn, sine and cosine are periodic, the shape of waves and oscillations.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[vectors-basics|Vectors]] are split into components with $\cos$ and $\sin$; the [[dot-product|dot product]] hides a cosine inside it.
- [[second-order-odes|Oscillators]] (springs, pendulums, aircraft pitch) move as $\cos(\omega t)$.
- On an [[airfoil-lift|airfoil]], lift and drag are the components of the aerodynamic force perpendicular and parallel to the flow.
- The [[diffusion-equation|diffusion equation]] smooths sine-shaped temperature profiles at a rate that depends on their wavelength.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["trig-side", "trig-angle", "trig-incline"], count: 3, pass: 2 / 3 },
  ],
};
