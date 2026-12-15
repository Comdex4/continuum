import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

export const templates: ProblemTemplate[] = [
  {
    id: "wv-speed",
    conceptId: "wave-equation",
    kind: "standard",
    difficulty: 1,
    context: "wave speed on a string",
    generate(rng) {
      const T = rng.pick([40, 60, 80, 120]);
      const mu = rng.pick([0.8, 1.5, 3, 5]);
      const ans = Math.sqrt(T / (mu / 1000));
      return {
        prompt: md`A guitar string is under ${T} N of tension and has linear density ${mu} g/m. How fast do transverse waves travel along it?`,
        answerLabel: "c =",
        answer: { type: "numeric", value: ans, unit: "m/s", relTol: 0.003 },
        hints: [md`$c = \sqrt{T/\mu}$ with $\mu$ in kg/m.`],
        solution: [md`$\mu = ${mu}\times10^{-3}$ kg/m, so $c = \sqrt{${T}/${fmt(mu / 1000, 3)}} = ${fmt(ans, 4)}$ m/s.`],
        misconceptions: [
          { value: Math.sqrt(T / mu), errorType: "unit" as const, message: "Convert μ from g/m to kg/m before using c = √(T/μ)." },
          { value: T / (mu / 1000), errorType: "algebraic" as const, message: "That's c², the ratio T/μ. Take the square root." },
        ],
      };
    },
  },
  {
    id: "wv-fundamental",
    conceptId: "wave-equation",
    kind: "standard",
    difficulty: 2,
    context: "fundamental frequency of a string",
    generate(rng) {
      const L = rng.pick([0.33, 0.65, 0.9, 1.2]);
      const c = rng.pick([150, 250, 420]);
      const ans = c / (2 * L);
      return {
        prompt: md`A string of length ${L} m, fixed at both ends, carries waves at ${c} m/s. What is its fundamental frequency?`,
        answerLabel: "f₁ =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.003 },
        hints: ["The fundamental fits half a wavelength between the fixed ends: λ = 2L.", md`$f = c/\lambda$.`],
        solution: [md`$\lambda_1 = 2L = ${fmt(2 * L, 3)}$ m, so $f_1 = ${c}/${fmt(2 * L, 3)} = ${fmt(ans, 4)}$ Hz.`],
        misconceptions: [{ value: c / L, errorType: "conceptual" as const, message: "Between two nodes there is only half a wavelength: λ₁ = 2L, so f₁ = c/(2L)." }],
      };
    },
  },
  {
    id: "wv-harmonic",
    conceptId: "wave-equation",
    kind: "standard",
    difficulty: 2,
    context: "wavelengths of the modes",
    generate(rng) {
      const L = rng.pick([0.5, 0.8, 1.5, 2]);
      const n = rng.pick([2, 3, 4, 5]);
      const ans = (2 * L) / n;
      return {
        prompt: md`A cable of length ${L} m is fixed at both ends. What is the wavelength of its mode number ${n} (the mode with ${n} antinodes)?`,
        answerLabel: "λ =",
        answer: { type: "numeric", value: ans, unit: "m", relTol: 0.002 },
        hints: [md`Mode $n$ fits $n$ half-wavelengths: $L = n\lambda/2$.`],
        solution: [md`$\lambda_${n} = 2L/n = 2(${L})/${n} = ${fmt(ans, 4)}$ m. Its shape is $\sin(${n}\pi x/L)$, with ${n - 1} node${n === 2 ? "" : "s"} between the ends.`],
        misconceptions: [{ value: L / n, errorType: "conceptual" as const, message: "Each loop is half a wavelength, so λ = 2L/n." }],
      };
    },
  },
  {
    id: "wv-pipe",
    conceptId: "wave-equation",
    kind: "standard",
    difficulty: 2,
    context: "sound in a closed pipe",
    generate(rng) {
      const L = rng.pick([0.2, 0.35, 0.5, 1]);
      const c = 343;
      const ans = c / (4 * L);
      return {
        prompt: md`A pipe of length ${L} m is closed at one end and open at the other. Taking the speed of sound as 343 m/s, what is its lowest resonant frequency?`,
        answerLabel: "f₁ =",
        answer: { type: "numeric", value: ans, unit: "Hz", relTol: 0.005 },
        hints: ["The closed end is a displacement node, the open end an antinode.", "So the pipe holds a quarter wavelength: λ = 4L."],
        solution: [md`$\lambda = 4L = ${fmt(4 * L, 3)}$ m, so $f_1 = 343/${fmt(4 * L, 3)} = ${fmt(ans, 4)}$ Hz. Only odd multiples of it are resonances.`],
        misconceptions: [{ value: c / (2 * L), errorType: "conceptual" as const, message: "That's for a pipe open (or closed) at both ends. With one closed end, a quarter wavelength fits: f = c/(4L)." }],
      };
    },
  },
  {
    id: "wv-concept",
    conceptId: "wave-equation",
    kind: "conceptual",
    difficulty: 3,
    context: "travelling and standing waves",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "A string is plucked exactly at its midpoint. Which harmonics are missing from its sound?",
          options: ["All even-numbered harmonics", "All odd harmonics", "None", "All but the fundamental"],
          fb: ["Right. Even modes have a node at the midpoint, so a pluck there can't excite them: bₙ ∝ sin(nπ/2) = 0 for even n.", "The odd modes have antinodes at the middle and are excited strongly.", "Modes with a node at the pluck point are missing.", "Odd modes 3, 5, 7, … are present too."],
        },
        {
          prompt: "What does d'Alembert's solution u = F(x − ct) + G(x + ct) say about a disturbance on a long string?",
          options: ["It splits into two shapes moving left and right at speed c without changing form", "It spreads out and decays like heat", "It stays where it is and oscillates", "It travels at a speed that depends on its amplitude"],
          fb: ["Right. The ideal wave equation has no dispersion or damping: shapes travel unchanged.", "That's the diffusion equation's behaviour.", "That's one mode of a standing wave, not a general disturbance.", "For the linear wave equation every amplitude travels at c."],
        },
        {
          prompt: "You double the tension in a string. What happens to its pitch?",
          options: ["It rises by a factor √2", "It doubles", "It halves", "It doesn't change"],
          fb: ["Right: f ∝ c = √(T/μ), so 2× tension gives √2 × frequency (about a fifth higher, musically).", "Frequency goes with the square root of tension.", "More tension raises the pitch.", "Wave speed, and so pitch, depend on tension."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Think of the solution as a sum of modes sin(nπx/L)cos(nπct/L)."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "wv-tune",
    conceptId: "wave-equation",
    kind: "transfer",
    difficulty: 3,
    context: "tuning a cable's natural frequency",
    alsoExercises: ["forced-oscillations"],
    generate(rng) {
      const T1 = rng.pick([2000, 5000, 12000]);
      const f1 = rng.pick([2.0, 3.5, 5]);
      const f2 = rng.pick([1.25, 1.5, 0.8].map((k) => +(k * f1).toFixed(3)));
      const ans = T1 * (f2 / f1) ** 2;
      return {
        prompt: md`A stay cable on a footbridge has fundamental frequency ${f1} Hz at tension ${T1} N. To move it away from the footfall frequency, engineers want ${f2} Hz instead. What tension is needed (same cable, same length)?`,
        answerLabel: "T =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.003 },
        hints: [md`$f_1 = \dfrac{1}{2L}\sqrt{T/\mu}$, so $f \propto \sqrt T$.`, md`$T_2 = T_1(f_2/f_1)^2$.`],
        solution: [md`$T_2 = ${T1}\times(${f2}/${f1})^2 = ${fmt(ans, 4)}$ N.`],
        misconceptions: [{ value: (T1 * f2) / f1, errorType: "conceptual" as const, message: "Frequency goes with √T, so tension must change with the square of the frequency ratio." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "wave-equation",
  minutes: 50,
  objective: "Derive and solve the wave equation u_tt = c²u_xx: wave speed, travelling (d'Alembert) and standing-wave solutions, normal modes and their frequencies.",
  stages: [
    {
      kind: "motivation",
      title: "Disturbances that travel",
      body: md`Pluck a string, tap a beam, clap in a room, drop a stone in a pond: the disturbance doesn't stay put or spread out like heat; it *travels*, at a definite speed, and keeps its shape. Musical instruments, ultrasound, seismology, acoustics in jet engines and pressure waves in pipes all obey the same equation.

The wave equation is also the third member of the classic family of PDEs, alongside [[diffusion-equation|diffusion]] and [[laplacian|Laplace's equation]], and the natural place to see Fourier series in action.`,
    },
    {
      kind: "intuition",
      title: "A chain of oscillators",
      body: md`Picture the string as beads joined by tension. Each bead is pulled back toward its neighbours, harder where the string is more sharply bent. Curvature is $u_{xx}$, and the restoring force produces acceleration $u_{tt}$: so $u_{tt} \propto u_{xx}$.

Taut and light means fast: $c = \sqrt{T/\mu}$.

Fix both ends and only certain shapes fit: whole numbers of half-wavelengths. These **normal modes** each oscillate at their own frequency, $f_n = nc/2L$, and any motion of the string is a mix of them, which is why a plucked string sounds a note plus overtones.`,
      question: {
        type: "choice",
        prompt: "A string's fundamental frequency is 110 Hz. What is the frequency of its third mode?",
        options: ["330 Hz", "220 Hz", "990 Hz", "36.7 Hz"],
        explanation: "fₙ = n f₁ for a string fixed at both ends: 3 × 110 = 330 Hz.",
      },
    },
    {
      kind: "formal",
      title: "The wave equation and its solutions",
      body: md`Newton's law for a small element of a string with tension $T$ and linear density $\mu$, at small slopes:
$$\frac{\partial^2u}{\partial t^2} = c^2\frac{\partial^2u}{\partial x^2},\qquad c = \sqrt{T/\mu}.$$
(For sound in a gas $c = \sqrt{\gamma RT}$; for a pipe the same equation governs pressure.)

**d'Alembert:** on an infinite string every solution is $u = F(x - ct) + G(x + ct)$: two shapes travelling in opposite directions at speed $c$.

**Fixed ends** $u(0,t) = u(L,t) = 0$: separation of variables gives normal modes
$$u_n = \sin\frac{n\pi x}{L}\Big(A_n\cos\omega_nt + B_n\sin\omega_nt\Big),\qquad \omega_n = \frac{n\pi c}{L},\quad f_n = \frac{nc}{2L},\quad \lambda_n = \frac{2L}{n}.$$
The general solution is their sum, with $A_n$ the [[fourier-series|Fourier sine coefficients]] of the initial shape and $B_n$ those of the initial velocity divided by $\omega_n$.

A pipe closed at one end supports only odd modes, $f_n = nc/4L$ with $n$ odd.`,
    },
    {
      kind: "visualize",
      title: "Pluck a string",
      simId: "string",
      params: { a: 0.2, N: 20, T: 70, mu: 1.5 },
      intro: md`The string starts as a triangle peaked at the pluck point and evolves as the exact sum of its modes. The bars show how strongly each mode is excited.`,
      prediction: {
        type: "choice",
        prompt: "Move the pluck point to exactly the middle. Which modes go silent?",
        options: ["All the even-numbered modes", "All the odd modes", "None of them", "All except the fundamental"],
        explanation: "Even modes have a node at the midpoint, and you can't excite a mode by pushing at its node: bₙ ∝ sin(nπ/2) = 0.",
      },
      explore: md`Pluck near the end (0.05): the high modes get much stronger and the sound would be brighter, which is why guitarists pick near the bridge for a sharp tone. Quadruple the tension and the fundamental doubles. With only 1–3 modes the triangle's corners round off: you're seeing a truncated Fourier series in motion.`,
    },
    {
      kind: "worked",
      title: "Worked example: tuning a string",
      problem: md`A 0.65 m steel string of linear density 1.2 g/m should sound A at 110 Hz. What tension is needed, and what are the next two overtones?`,
      steps: [
        { label: "Wave speed needed", body: md`$f_1 = c/2L \Rightarrow c = 2(0.65)(110) = 143$ m/s.` },
        { label: "Tension", body: md`$T = \mu c^2 = 1.2\times10^{-3}\times143^2 = 24.5$ N.` },
        { label: "Overtones", body: md`$f_2 = 220$ Hz and $f_3 = 330$ Hz: whole-number multiples, which is why a string sounds a clear pitch (a stiff bar's overtones are not harmonic, so it sounds like a clang).` },
      ],
      takeaway: "c = √(T/μ) fixes the speed; the boundary conditions fix which wavelengths, and so which frequencies, are allowed.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "wv-speed" },
    { kind: "independent", title: "On your own", templateIds: ["wv-fundamental", "wv-harmonic", "wv-pipe", "wv-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Write the wave equation, explain where c comes from, and describe both the travelling-wave and normal-mode pictures of its solutions.",
      keyIdeas: ["u_tt = c² u_xx from tension acting on curvature", "c = √(T/μ) for a string", "d'Alembert: F(x − ct) + G(x + ct), shapes travel unchanged", "Fixed ends: modes sin(nπx/L), fₙ = nc/(2L)", "Initial shape → Fourier coefficients of the modes"],
      modelAnswer: md`For a string, tension pulling on curvature accelerates each element, giving $u_{tt} = c^2u_{xx}$ with $c = \sqrt{T/\mu}$. On a long string the general solution is $F(x - ct) + G(x + ct)$: two shapes travelling in opposite directions without changing form. With both ends fixed, separation of variables gives standing-wave modes $\sin(n\pi x/L)\cos(\omega_nt)$ with $f_n = nc/2L$, and any motion is a sum of them, weighted by the Fourier sine coefficients of the initial shape and velocity.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Sound is a pressure wave; at high speed its speed $c$ sets the [[compressible-flow|Mach number]], and steepened sound waves become [[shock-waves|shocks]].
- Discretising $u_{tt} = c^2u_{xx}$ gives the CFL condition $c\Delta t/\Delta x \le 1$ ([[stability-cfl]]).
- The first-order [[advection-equation]] is "half" of the wave equation: it carries only the $F(x - ct)$ part.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["wv-fundamental", "wv-pipe", "wv-tune"], count: 3, pass: 2 / 3 },
  ],
};
