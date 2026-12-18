import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;

const distinct = (ans: number) => (m: { value: number }) => Math.abs(m.value - ans) > 0.02 * Math.max(Math.abs(ans), 1e-9);

/**
 * Cycles to grow a crack from a0 to af (metres) under the Paris law da/dN = C ΔK^m with ΔK = YΔσ√(πa),
 * Y constant (m ≠ 2). C in m/cycle with ΔK in MPa√m.
 */
export function parisCycles(a0: number, af: number, dSigma: number, Y: number, C: number, m: number) {
  const B = C * (Y * dSigma * Math.sqrt(Math.PI)) ** m;
  return (a0 ** (1 - m / 2) - af ** (1 - m / 2)) / (B * (m / 2 - 1));
}

const BARSOM = md`the Barsom–Rolfe fit for ferrite–pearlite steels, $da/dN = 6.9\times10^{-12}\,(\Delta K)^{3.0}$ m/cycle with $\Delta K$ in MPa√m`;

export const templates: ProblemTemplate[] = [
  {
    id: "ff-stress-concentration",
    conceptId: "fatigue-fracture",
    kind: "standard",
    difficulty: 2,
    context: "peak stress at a hole or slot",
    generate(rng) {
      const S = rng.pick([50, 60, 80, 100, 120]);
      const shape = rng.pick(["circle", "slot", "ellipse-along"] as const);
      const a = rng.pick([4, 5, 6, 10]);
      const b = shape === "circle" ? a : shape === "slot" ? a / rng.pick([2, 4, 5]) : a * rng.pick([2, 4]);
      const Kt = 1 + (2 * a) / b;
      const ans = Kt * S;
      const desc =
        shape === "circle"
          ? md`a small circular hole of radius ${a} mm`
          : md`a small elliptical hole whose semi-axis perpendicular to the load is ${a} mm and whose semi-axis along the load is ${fmt(b, 3)} mm`;
      return {
        prompt: md`A wide aluminium panel carries a remote tensile stress of ${S} MPa. It contains ${desc}. Find the peak stress at the edge of the hole, assuming the material stays elastic.`,
        answerLabel: "σ_peak =",
        answer: { type: "numeric", value: ans, unit: "MPa", relTol: 0.01 },
        hints: [md`For an elliptical hole in a wide plate (Inglis), $K_t = 1 + 2a/b$, with $a$ the semi-axis perpendicular to the load.`, md`A circle has $a = b$, so $K_t = 3$.`],
        solution: [
          md`$K_t = 1 + 2\times${a}/${fmt(b, 3)} = ${fmt(Kt, 4)}$.`,
          md`$\sigma_\text{peak} = K_t\,\sigma = ${fmt(Kt, 4)}\times${S} = ${fmt(ans, 4)}$ MPa, at the ends of the axis perpendicular to the load.`,
          shape === "slot" ? md`A sharp slot across the load is a severe raiser: as $b \to 0$ it becomes a crack, and $K_t \to \infty$, which is why cracks need fracture mechanics instead.` : shape === "circle" ? md`The size of the hole does not matter, only its shape: but a bigger hole stresses a bigger volume, which matters for fatigue.` : md`An ellipse elongated along the load is gentler than a circle.`,
        ],
        misconceptions: [
          { value: 3 * S, errorType: "assumption" as const, message: "K_t = 3 is for a circular hole only. An elliptical hole has K_t = 1 + 2a/b." },
          { value: (1 + a / b) * S, errorType: "algebraic" as const, message: "Inglis: K_t = 1 + 2a/b." },
          { value: (1 + (2 * b) / a) * S, errorType: "conceptual" as const, message: "a is the semi-axis perpendicular to the load (across it); b is along the load." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ff-sn-curve",
    conceptId: "fatigue-fracture",
    kind: "standard",
    difficulty: 3,
    context: "reading an S–N line on log–log axes",
    generate(rng) {
      const S1 = rng.pick([200, 240, 300]);
      const N1 = rng.pick([1e4, 2e4, 5e4]);
      const k = rng.pick([3, 4, 5]);
      const S2 = S1 / 2;
      const N2 = N1 * 2 ** k;
      const S = rng.pick([0.6, 0.7, 0.8]) * S1;
      const ans = N1 * (S1 / S) ** k;
      const linear = N1 + ((N2 - N1) * (S1 - S)) / (S1 - S2);
      return {
        prompt: md`Constant-amplitude tests on a riveted joint gave a life of ${fmt(N1, 3)} cycles at a stress amplitude of ${S1} MPa and ${fmt(N2, 3)} cycles at ${S2} MPa. Assuming the S–N curve is a straight line on log–log axes between these points, estimate the life at ${fmt(S, 3)} MPa.`,
        answerLabel: "N =",
        answer: { type: "numeric", value: ans, relTol: 0.02 },
        hints: [md`A straight line on log–log axes is a power law, $N\,S^k = \text{const}$ (Basquin).`, md`$k = \dfrac{\log(N_2/N_1)}{\log(S_1/S_2)}$; then $N = N_1(S_1/S)^k$.`],
        solution: [
          md`$k = \log(${fmt(N2, 3)}/${fmt(N1, 3)})/\log(${S1}/${S2}) = \log ${2 ** k}/\log 2 = ${k}$.`,
          md`$N = ${fmt(N1, 3)}\times(${S1}/${fmt(S, 3)})^{${k}} = ${fmt(ans, 4)}$ cycles.`,
          md`Life is very sensitive to stress: with $k = ${k}$, a 10% stress reduction raises the life by ${fmt(100 * (1 / 0.9 ** k - 1), 3)}%.`,
        ],
        misconceptions: [
          { value: linear, errorType: "conceptual" as const, message: "S–N data are straight on log–log axes, not linear ones: interpolate log N against log S." },
          { value: N1 * (S1 / S), errorType: "conceptual" as const, message: "Life goes as S⁻ᵏ with k found from the two tests, not as 1/S." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ff-miner",
    conceptId: "fatigue-fracture",
    kind: "standard",
    difficulty: 3,
    context: "Miner's rule for a block loading spectrum",
    generate(rng) {
      const N1 = rng.pick([2e4, 5e4, 1e5]);
      const N2 = rng.pick([5e5, 1e6, 2e6]);
      const n1 = rng.pick([5, 10, 20]);
      const n2 = rng.pick([200, 500, 1000]);
      const D = n1 / N1 + n2 / N2;
      const ans = 1 / D;
      return {
        prompt: md`Each flight of a transport aircraft applies ${n1} cycles at a stress amplitude whose life is ${fmt(N1, 3)} cycles, and ${n2} gust cycles at a lower amplitude whose life is ${fmt(N2, 3)} cycles. Using Miner's rule, how many flights until the predicted fatigue failure?`,
        answerLabel: "flights =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [md`Miner: failure when $\sum n_i/N_i = 1$.`, md`Damage per flight: $${n1}/${fmt(N1, 3)} + ${n2}/${fmt(N2, 3)}$.`],
        solution: [
          md`Damage per flight: $${fmt(n1 / N1, 4)} + ${fmt(n2 / N2, 4)} = ${fmt(D, 4)}$.`,
          md`Flights to failure: $1/${fmt(D, 4)} = ${fmt(ans, 4)}$. The ${n2} small cycles cause ${fmt((100 * (n2 / N2)) / D, 3)}% of the damage.`,
          md`Miner's rule ignores the order of loading; real lives scatter by factors of several, so design lives divide the prediction by a scatter factor.`,
        ],
        misconceptions: [
          { value: N1 / n1, errorType: "assumption" as const, message: "The many small cycles also do damage: add n₂/N₂ to the damage per flight." },
          { value: ((N1 + N2) / 2) / (n1 + n2), errorType: "conceptual" as const, message: "Don't average the lives: sum the damage fractions n/N for each amplitude." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ff-stress-intensity",
    conceptId: "fatigue-fracture",
    kind: "standard",
    difficulty: 2,
    context: "stress-intensity factor of centre and edge cracks",
    generate(rng) {
      const edge = rng.pick([false, true]);
      const S = rng.pick([80, 100, 120, 150, 200]);
      const amm = rng.pick([2, 4, 5, 8, 10]);
      const Y = edge ? 1.12 : 1;
      const ans = Y * S * Math.sqrt(Math.PI * amm * 1e-3);
      return {
        prompt: edge
          ? md`A wide plate under a remote tensile stress of ${S} MPa has an edge crack ${amm} mm deep. Find the stress-intensity factor $K_I$ (take $Y = 1.12$).`
          : md`A wide plate under a remote tensile stress of ${S} MPa has a central through-crack ${2 * amm} mm long, perpendicular to the load. Find the stress-intensity factor $K_I$.`,
        answerLabel: "K_I =",
        answer: { type: "numeric", value: ans, unit: "MPa*m^0.5", relTol: 0.01 },
        hints: [md`$K_I = Y\sigma\sqrt{\pi a}$, with $a$ in metres for MPa√m.`, edge ? md`For an edge crack, $a$ is the depth.` : md`For a central crack, $a$ is the half-length.`],
        solution: [md`$K_I = ${Y}\times${S}\times\sqrt{\pi\times${fmt(amm * 1e-3, 3)}} = ${fmt(ans, 4)}$ MPa√m.`, md`Compare it with the material's fracture toughness $K_{Ic}$: if $K_I$ reaches $K_{Ic}$, the crack runs.`],
        misconceptions: [
          { value: Y * S * Math.sqrt(Math.PI * amm), errorType: "unit" as const, message: "Put a in metres: K in MPa√m needs a = 0.00… m, not millimetres." },
          { value: Y * S * Math.sqrt(amm * 1e-3), errorType: "algebraic" as const, message: "K = Yσ√(πa): the π is inside the square root." },
          ...(edge ? [] : [{ value: S * Math.sqrt(Math.PI * 2 * amm * 1e-3), errorType: "conceptual" as const, message: "For a central crack, a is the half-length." }]),
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ff-critical-crack",
    conceptId: "fatigue-fracture",
    kind: "standard",
    difficulty: 3,
    context: "critical crack length from fracture toughness",
    generate(rng) {
      const mat = rng.pick([
        { name: "aluminium alloy 2024-T351", K: 34 },
        { name: "aluminium alloy 7075-T651", K: 29 },
        { name: "titanium alloy Ti-6Al-4V (annealed)", K: 75 },
      ]);
      const edge = rng.pick([true, false]);
      const S = rng.pick([100, 150, 200, 250]);
      const Y = edge ? 1.12 : 1;
      const ac = ((mat.K / (Y * S)) ** 2 / Math.PI) * 1000; // mm
      return {
        prompt: md`A thick plate of ${mat.name} (plane-strain fracture toughness about ${mat.K} MPa√m, a typical value) carries a tensile stress of ${S} MPa. How ${edge ? "deep can an edge crack" : "long can the half-length of a central through-crack"} become before the plate fractures? ${edge ? "Take $Y = 1.12$." : "Take $Y = 1$."}`,
        answerLabel: "a_c =",
        answer: { type: "numeric", value: ac, unit: "mm", relTol: 0.01 },
        hints: [md`Fracture when $Y\sigma\sqrt{\pi a} = K_{Ic}$.`, md`$a_c = \dfrac{1}{\pi}\Big(\dfrac{K_{Ic}}{Y\sigma}\Big)^2$, in metres.`],
        solution: [
          md`$a_c = \dfrac{1}{\pi}\Big(\dfrac{${mat.K}}{${Y}\times${S}}\Big)^2 = ${fmt(ac / 1000, 4)}$ m $= ${fmt(ac, 4)}$ mm.`,
          md`Doubling the stress cuts the critical crack length by four. High-strength alloys working at high stress may tolerate only millimetre-sized cracks, which is why toughness matters as much as strength.`,
        ],
        misconceptions: [
          { value: (mat.K / (Y * S)) ** 2 * 1000, errorType: "algebraic" as const, message: "Solve Yσ√(πa) = K for a: a = (K/Yσ)²/π, so divide by π." },
          { value: ((mat.K / S) ** 2 / Math.PI) * 1000, errorType: "assumption" as const, message: "Include the geometry factor Y." },
          { value: (mat.K / (Y * S * Math.sqrt(Math.PI))) * 1000, errorType: "algebraic" as const, message: "a sits under a square root in K, so the ratio K/(Yσ√π) must be squared." },
        ].filter(distinct(ac)),
      };
    },
  },
  {
    id: "ff-paris",
    conceptId: "fatigue-fracture",
    kind: "standard",
    difficulty: 4,
    context: "integrating the Paris law for crack-growth life",
    generate(rng) {
      const ds = rng.pick([80, 100, 120, 150]);
      const a0 = rng.pick([1, 2, 3]);
      const af = rng.pick([10, 15, 20, 25]);
      const Y = 1;
      const C = 6.9e-12;
      const ans = parisCycles(a0 * 1e-3, af * 1e-3, ds, Y, C, 3);
      const dK0 = Y * ds * Math.sqrt(Math.PI * a0 * 1e-3);
      const constant = (af * 1e-3 - a0 * 1e-3) / (C * dK0 ** 3);
      const dKf = Y * ds * Math.sqrt(Math.PI * af * 1e-3);
      return {
        prompt: md`A wide steel plate has a central through-crack of half-length ${a0} mm and is cycled with a stress range $\Delta\sigma = ${ds}$ MPa ($Y = 1$). Crack growth follows ${BARSOM}. How many cycles until the half-length reaches ${af} mm?`,
        answerLabel: "N =",
        answer: { type: "numeric", value: ans, relTol: 0.01 },
        hints: [
          md`$dN = \dfrac{da}{C\,(Y\Delta\sigma\sqrt{\pi a})^m}$; with $m = 3$ the integrand goes as $a^{-3/2}$.`,
          md`$\displaystyle\int a^{-3/2}\,da = -2a^{-1/2}$, so $N = \dfrac{2\,(a_0^{-1/2} - a_f^{-1/2})}{C\,(Y\Delta\sigma\sqrt\pi)^3}$, with $a$ in metres.`,
        ],
        solution: [
          md`$C(Y\Delta\sigma\sqrt\pi)^3 = 6.9\times10^{-12}\times(${ds}\sqrt\pi)^3 = ${fmt(C * (Y * ds * Math.sqrt(Math.PI)) ** 3, 4)}$.`,
          md`$a_0^{-1/2} - a_f^{-1/2} = ${fmt((a0 * 1e-3) ** -0.5, 4)} - ${fmt((af * 1e-3) ** -0.5, 4)} = ${fmt((a0 * 1e-3) ** -0.5 - (af * 1e-3) ** -0.5, 4)}$ m^−½.`,
          md`$N = ${fmt(ans, 4)}$ cycles. Over this growth $\Delta K$ rises from ${fmt(dK0, 3)} to ${fmt(dKf, 3)} MPa√m, so the crack grows ${fmt((dKf / dK0) ** 3, 3)} times faster at the end than at the start: most of the life is spent while the crack is small.`,
        ],
        misconceptions: [
          { value: constant, errorType: "assumption" as const, message: "ΔK grows with the crack: integrate da/[C(YΔσ√πa)^m] instead of holding ΔK at its initial value." },
          { value: parisCycles(a0, af, ds, Y, C, 3), errorType: "unit" as const, message: "Use metres for a: C was fitted with ΔK in MPa√m and da/dN in m/cycle." },
        ].filter(distinct(ans)),
      };
    },
  },
  {
    id: "ff-fatigue-concept",
    conceptId: "fatigue-fracture",
    kind: "conceptual",
    difficulty: 2,
    context: "fatigue, fracture and damage tolerance",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Why is no 'endurance limit' quoted for aluminium alloys, as it is for many steels?",
          options: ["Their S–N curves keep falling at long lives, so a fatigue strength is quoted at a stated number of cycles (often 5 × 10⁸)", "Aluminium does not suffer fatigue", "Aluminium's endurance limit equals its yield stress", "Because aluminium is always used below 10⁴ cycles"],
          fb: ["Right: steels often show a plateau near half their tensile strength; aluminium alloys don't, so any stress has a finite life.", "Aluminium airframes are very much fatigue-critical: the Comet accidents were the lesson.", "Fatigue strength at long lives is a fraction of the yield stress.", "Airframes see millions of cycles."],
        },
        {
          prompt: "A damage-tolerant design assumes that:",
          options: ["Cracks may already exist or will form, and they must be found by inspection before they reach the critical size", "Nothing ever cracks within the design life", "Cracks are harmless if the material is ductile", "Parts are replaced at a fixed safe life regardless of condition"],
          fb: ["Right: crack-growth analysis from a detectable size to the critical size sets the inspection interval, usually with a factor such as 2.", "That is the safe-life philosophy's assumption, with a scatter factor.", "A crack grows under cycling and eventually reaches K = K_c even in a ductile alloy.", "That is safe life, used for parts such as landing gear where inspection is impractical."],
        },
        {
          prompt: "Under the Paris law with m ≈ 3, where is most of a crack's growth life spent?",
          options: ["While the crack is small, because the growth rate rises steeply as it lengthens", "While it is long, near the critical length", "Evenly over its growth", "Only in the final fracture"],
          fb: ["Right: da/dN ∝ a^{m/2}, so the early millimetres take most of the cycles. That is why the initial and detectable crack sizes matter so much.", "Near a_c it is growing fastest.", "da/dN rises with a, so equal lengths take very unequal numbers of cycles.", "Final fracture is instantaneous."],
        },
        {
          prompt: "Fatigue cracks in airframes almost always start:",
          options: ["At stress concentrations such as rivet holes, cut-outs and fillets, often at the surface", "In the middle of plain panels", "At the neutral axis of beams", "Wherever the material is thickest"],
          fb: ["Right: the local peak stress, K_t times the nominal, drives crack initiation, and surfaces see the highest stress and the worst finish.", "Plain panels have the lowest local stress.", "The neutral axis has no bending stress.", "Thickness has little to do with initiation."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["σ_peak = K_tσ; Miner Σn/N = 1; K = Yσ√(πa); da/dN = CΔK^m."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "ff-inspection-transfer",
    conceptId: "fatigue-fracture",
    kind: "transfer",
    difficulty: 5,
    context: "inspection interval for a cracked fuselage skin",
    alsoExercises: ["integration-techniques", "exponents-logarithms", "stress-strain"],
    generate(rng) {
      const S = rng.pick([80, 90, 100, 110, 120]); // MPa per pressurisation cycle, R = 0
      const Kc = rng.pick([60, 70, 80]);
      const ad = rng.pick([2, 3, 5]); // mm, reliably detectable
      const C = 1e-11;
      const m = 3;
      const Y = 1.12;
      const ac = (Kc / (Y * S)) ** 2 / Math.PI; // m
      const N = parisCycles(ad * 1e-3, ac, S, Y, C, m);
      const ans = N / 2;
      return {
        prompt: md`Each flight pressurises a fuselage once, cycling the hoop stress in a skin from 0 to ${S} MPa. Inspections can reliably find an edge crack ${ad} mm long ($Y = 1.12$). The thin sheet's fracture toughness is ${Kc} MPa√m, and its crack growth follows a representative Paris-law fit for aluminium alloys, $da/dN = 1\times10^{-11}(\Delta K)^3$ m/cycle with $\Delta K$ in MPa√m. Using a factor of 2 on crack-growth life, how many flights apart should the inspections be?`,
        answerLabel: "interval =",
        answer: { type: "numeric", value: ans, relTol: 0.02 },
        hints: [
          md`Critical length: $a_c = \dfrac{1}{\pi}\Big(\dfrac{K_c}{Y\sigma_\text{max}}\Big)^2$.`,
          md`Growth life from $a_d$ to $a_c$: $N = \dfrac{2(a_d^{-1/2} - a_c^{-1/2})}{C(Y\Delta\sigma\sqrt\pi)^3}$ (R = 0, so $\Delta\sigma = \sigma_\text{max}$). Inspect every $N/2$ flights.`,
        ],
        solution: [
          md`$a_c = (${Kc}/(1.12\times${S}))^2/\pi = ${fmt(ac * 1000, 4)}$ mm. (A crack this long would reach stringers and tear straps, which change $Y$ in a real fuselage; the constant-$Y$ model is the first estimate.)`,
          md`$C(Y\Delta\sigma\sqrt\pi)^3 = ${fmt(C * (Y * S * Math.sqrt(Math.PI)) ** 3, 4)}$; $N = 2(${fmt((ad * 1e-3) ** -0.5, 4)} - ${fmt(ac ** -0.5, 4)})/${fmt(C * (Y * S * Math.sqrt(Math.PI)) ** 3, 4)} = ${fmt(N, 4)}$ flights.`,
          md`Inspection interval $= N/2 = ${fmt(ans, 4)}$ flights, so a crack missed at one inspection still gets a second chance before it is critical.`,
          md`Halving the detectable size to ${ad / 2} mm would lengthen the life to ${fmt(parisCycles((ad / 2) * 1e-3, ac, S, Y, C, m), 4)} flights: better inspection buys more than extra toughness, because the early growth is the slow part.`,
        ],
        misconceptions: [
          { value: N, errorType: "assumption" as const, message: "Apply the factor of 2: inspect at half the crack-growth life." },
          { value: parisCycles(ad * 1e-3, ac, S, 1, C, m) / 2, errorType: "assumption" as const, message: "Keep the edge-crack factor Y = 1.12 in ΔK (and in a_c): it raises the growth rate by 1.12³." },
          { value: (ac - ad * 1e-3) / (C * (Y * S * Math.sqrt(Math.PI * ad * 1e-3)) ** m) / 2, errorType: "assumption" as const, message: "ΔK grows as the crack grows: integrate the Paris law rather than using the initial ΔK throughout." },
        ].filter(distinct(ans)),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "fatigue-fracture",
  minutes: 55,
  objective: "Estimate fatigue lives from stress concentrations, S–N curves and Miner's rule, compute stress-intensity factors and critical crack lengths, and integrate the Paris law to set damage-tolerant inspection intervals.",
  stages: [
    {
      kind: "motivation",
      title: "Structures that break at half their strength",
      body: md`In 1954 two de Havilland Comet airliners broke up in flight. The fuselages had been tested statically to well above their working pressure; what had not been appreciated was that every pressurisation cycle grew tiny cracks from the corners of openings until one reached a size the skin could no longer contain. Repeated loads far below the static strength, applied tens of thousands of times, are what limit the life of most metal airframes. Modern airworthiness rules require designers to predict how cracks start, how fast they grow and how large they can get before the structure fails, and to inspect accordingly.`,
    },
    {
      kind: "intuition",
      title: "Start, grow, snap",
      body: md`Fatigue has three acts. First a crack **initiates**, almost always where the local stress is highest: at a hole, a notch, a sharp corner, a scratch. A circular hole triples the stress at its edge; a sharp slot across the load is far worse. Second, the crack **grows** a little with every cycle, slowly while it is short and faster as it lengthens, because a longer crack concentrates stress more strongly at its tip. Third, when the crack reaches a **critical length** for the applied stress, the remaining material cannot hold it and it runs in an instant.

Two kinds of tool follow. S–N curves record how many cycles smooth or notched specimens survive at each stress amplitude, lumping initiation and growth together, and Miner's rule adds up damage from different amplitudes. Fracture mechanics follows the crack itself: a single number, the **stress-intensity factor** $K = Y\sigma\sqrt{\pi a}$, describes the stress field at the tip, sets the growth rate per cycle, and predicts fracture when it reaches the material's **toughness**.`,
      question: {
        type: "choice",
        prompt: "A crack's length doubles while the stress stays the same. The stress-intensity factor at its tip:",
        options: ["Rises by √2, about 41%", "Doubles", "Is unchanged, since the stress is unchanged", "Rises four times"],
        explanation: "K = Yσ√(πa) ∝ √a, so doubling a multiplies K by √2. Under a Paris law with m = 3, the growth rate rises by 2^1.5 ≈ 2.8.",
      },
    },
    {
      kind: "formal",
      title: "Stress concentration, S–N curves, K and the Paris law",
      body: md`**Stress concentration.** The peak elastic stress at a notch is $\sigma_\text{peak} = K_t\,\sigma_\text{nom}$. For an elliptical hole in a wide plate (Inglis), $K_t = 1 + 2a/b$, with $a$ the semi-axis across the load and $b$ the semi-axis along it; a circular hole has $K_t = 3$.

**S–N curves.** Constant-amplitude tests give the life $N$ at each stress amplitude $S$; on log–log axes the curve is close to straight, $N S^k = \text{const}$ (Basquin), with $k$ typically 3 to 5 for joints and larger for polished specimens. Many steels show an **endurance limit**, roughly half the tensile strength, below which life is effectively unlimited; aluminium alloys do not, so their fatigue strength is quoted at a stated life such as $5\times10^8$ cycles. A mean tensile stress shortens life (Goodman and similar corrections).

**Miner's rule.** For a spectrum of $n_i$ cycles at amplitudes whose lives are $N_i$, failure is predicted when
$$D = \sum_i \frac{n_i}{N_i} = 1 .$$
It ignores load sequence, so lives are divided by a scatter factor (often 3 to 5 for safe-life parts).

**Fracture mechanics.** Near a crack tip in a linear elastic body the stresses go as $K/\sqrt{2\pi r}$, and for opening (mode I) loading
$$K_I = Y\sigma\sqrt{\pi a},$$
with $a$ the half-length of a central crack or the depth of an edge crack, and $Y$ a geometry factor (1 for a central crack in a wide plate, 1.12 for an edge crack). Fracture occurs when $K_I = K_{Ic}$, the fracture toughness (typical plane-strain values: about 34 MPa√m for 2024-T351, 29 for 7075-T651, 75 for annealed Ti-6Al-4V; thin sheets fail at higher apparent toughness $K_c$). So the critical crack length is
$$a_c = \frac{1}{\pi}\Big(\frac{K_{Ic}}{Y\sigma_\text{max}}\Big)^2 .$$

**Crack growth.** Over a wide middle range, the growth per cycle follows the Paris law
$$\frac{da}{dN} = C\,(\Delta K)^m,\qquad \Delta K = Y\Delta\sigma\sqrt{\pi a},$$
with $m$ typically 2 to 4 for metals (Barsom and Rolfe give $C = 6.9\times10^{-12}$, $m = 3.0$ for ferrite–pearlite steels, with $da/dN$ in m/cycle and $\Delta K$ in MPa√m). With $Y$ constant and $m \neq 2$, [[integration-techniques|integrating]] $dN = da/[C(Y\Delta\sigma\sqrt{\pi a})^m]$ gives
$$N = \frac{a_0^{1-m/2} - a_f^{1-m/2}}{C\,(Y\Delta\sigma\sqrt\pi)^m\,(m/2 - 1)} .$$

**Design philosophies.** *Safe life*: retire the part at a fraction of its predicted fatigue life. *Fail safe*: multiple load paths, so a failed member's load is carried by others. *Damage tolerance*: assume a crack of the largest size inspection might miss, compute its growth to $a_c$ at limit load, and inspect at a fraction (typically half) of that life.`,
    },
    {
      kind: "visualize",
      title: "Growing a crack to failure",
      simId: "crack-growth-life",
      params: { geom: 1, ds: 120, R: 0, a0: 1, Kc: 34, mat: 3 },
      intro: md`An edge crack 1 mm deep in a wide aluminium plate, cycled from 0 to 120 MPa, with toughness 34 MPa√m and a representative Paris law ($C = 10^{-11}$, $m = 3$). The curve shows crack length against cycles up to the critical length.`,
      prediction: {
        type: "choice",
        prompt: "The crack must grow from 1 mm to about 20 mm to cause fracture. What fraction of the life does the first millimetre of growth, from 1 to 2 mm, take?",
        options: ["About 38%", "About 5%, a twentieth of the distance", "About 1%", "About 90%"],
        explanation: "Life to grow from a₀ to a_f goes as a₀^−½ − a_f^−½. From 1 to 2 mm: 31.6 − 22.4 = 9.3; from 1 to 20.4 mm: 31.6 − 7.0 = 24.6; ratio 0.38. The slow early growth dominates.",
      },
      explore: md`Halve the initial crack length and see how much life you gain, then double the toughness and see how little: $a_c$ moves out, but the crack is racing by then. Raise the stress range by 20% and watch the life fall by about $1.2^3$. Switch to a centre crack ($Y = 1$) and to the steel fits. Add a mean stress with $R > 0$: the instrument keeps $\Delta K$ the same (pure Paris law) but fracture happens sooner because $K_\text{max}$ is higher.`,
    },
    {
      kind: "worked",
      title: "Worked example: how long until it breaks?",
      problem: md`A wide aluminium plate ($K_{Ic} = 34$ MPa√m) with a 1 mm edge crack is cycled from 0 to 120 MPa. Crack growth follows $da/dN = 10^{-11}(\Delta K)^3$ (m/cycle, MPa√m). Find the critical crack length and the number of cycles to failure.`,
      steps: [
        { label: "Initial ΔK", body: md`$\Delta K_0 = 1.12\times120\times\sqrt{\pi\times0.001} = 7.53$ MPa√m: above a typical threshold, so the crack grows.` },
        { label: "Critical length", body: md`$a_c = \dfrac{1}{\pi}\Big(\dfrac{34}{1.12\times120}\Big)^2 = 0.0204$ m $= 20.4$ mm.` },
        { label: "Set up the integral", body: md`$N = \displaystyle\int_{a_0}^{a_c}\frac{da}{C(Y\Delta\sigma\sqrt{\pi a})^3} = \frac{2(a_0^{-1/2} - a_c^{-1/2})}{C(Y\Delta\sigma\sqrt\pi)^3}$, with $C(Y\Delta\sigma\sqrt\pi)^3 = 10^{-11}\times238.2^3 = 1.352\times10^{-4}$.` },
        { label: "Life", body: md`$a_0^{-1/2} = 31.62$, $a_c^{-1/2} = 7.01$ m^−½, so $N = 2\times24.62/1.352\times10^{-4} = 3.64\times10^5$ cycles.` },
        { label: "Interpretation", body: md`Growth from 1 to 2 mm alone takes $1.37\times10^5$ cycles, 38% of the life. Holding $\Delta K$ at its initial value would have predicted $4.5\times10^6$ cycles, twelve times too many: integrating matters.` },
      ],
      takeaway: "Most crack-growth life is spent while the crack is small, so the initial and detectable crack sizes control the answer far more than the toughness does.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "ff-stress-intensity" },
    { kind: "independent", title: "On your own", templateIds: ["ff-stress-concentration", "ff-sn-curve", "ff-miner", "ff-critical-crack", "ff-paris", "ff-fatigue-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain how fatigue cracks start and grow, how S–N curves and Miner's rule are used, and how fracture mechanics gives a critical crack length and an inspection interval.",
      keyIdeas: ["Initiation at stress concentrations: σ_peak = K_tσ, K_t = 3 for a hole", "S–N: straight on log–log, endurance limit for steels but not aluminium", "Miner: Σn/N = 1, sequence ignored, scatter factor", "K = Yσ√(πa); fracture at K = K_Ic; a_c = (K_Ic/Yσ)²/π", "Paris: da/dN = CΔK^m; integrate; life dominated by small cracks", "Damage tolerance: from detectable size to a_c, inspect at a fraction of that life"],
      modelAnswer: md`Fatigue cracks start where the local stress is highest, at notches and holes where the elastic peak is $K_t$ times the nominal stress ($K_t = 3$ for a circular hole). S–N curves give the life at each stress amplitude and are nearly straight on log–log axes; many steels have an endurance limit, while aluminium alloys do not, so their fatigue strength is quoted at a stated life. For variable loading, Miner's rule predicts failure when the sum of $n_i/N_i$ reaches one, ignoring sequence, so a scatter factor is applied. Once a crack exists, linear elastic fracture mechanics characterises its tip by $K = Y\sigma\sqrt{\pi a}$; it fractures when $K$ reaches the toughness $K_{Ic}$, giving a critical length $a_c = (K_{Ic}/Y\sigma)^2/\pi$. Between, the crack grows by the Paris law $da/dN = C\Delta K^m$; integrating with $\Delta K$ increasing as the crack lengthens shows most of the life is spent while the crack is small. Damage-tolerant design computes the growth from the largest crack inspection might miss to $a_c$ and inspects at a fraction, typically half, of that life.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Fuselage lap joints, wing lower covers (in tension under 1 g) and lugs are the classic fatigue-critical details, all with [[stress-strain|stress]] concentrations at fastener holes.
- Variable-amplitude spectra are counted into cycles by rainflow counting before Miner's rule or crack-growth integration is applied; overloads can retard crack growth, which simple Paris integration ignores.
- Geometry factors $Y$ for real details (cracks at holes, in lugs, approaching edges) come from handbooks or finite-element analysis, and change with crack length, so the integral is done numerically.
- [[composite-laminates|Composites]] behave differently: they are insensitive to tension–tension fatigue but vulnerable to impact damage and delamination, handled by a no-growth design philosophy.
- The same tools set inspection intervals for pressure vessels, bridges, rails, pipelines and rotating machinery.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["ff-critical-crack", "ff-paris", "ff-inspection-transfer"], count: 3, pass: 2 / 3 },
  ],
};
