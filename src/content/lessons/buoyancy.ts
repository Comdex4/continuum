import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";

const md = String.raw;
const G = 9.81;

export const templates: ProblemTemplate[] = [
  {
    id: "buoy-fraction",
    conceptId: "buoyancy",
    kind: "standard",
    difficulty: 1,
    context: "floating fraction",
    generate(rng) {
      const body = rng.pick([
        { name: "a pine log", rho: 500 },
        { name: "an ice cube", rho: 917 },
        { name: "a block of oak", rho: 750 },
      ]);
      const fluid = rng.pick([
        { name: "fresh water", rho: 1000 },
        { name: "sea water", rho: 1025 },
      ]);
      const ans = (100 * body.rho) / fluid.rho;
      return {
        prompt: md`What percentage of ${body.name} (density ${body.rho} kg/m³) floats below the surface of ${fluid.name} (${fluid.rho} kg/m³)?`,
        answerLabel: "Submerged (%) =",
        answer: { type: "numeric", value: ans, relTol: 0.005 },
        hints: ["Floating: buoyancy = weight.", md`$\rho_f gV_{\text{sub}} = \rho_b gV\Rightarrow V_{\text{sub}}/V = \rho_b/\rho_f$.`],
        solution: [md`$\rho_b/\rho_f = ${body.rho}/${fluid.rho} = ${fmt(ans / 100, 4)}$, i.e. ${fmt(ans, 4)}% submerged.`],
        misconceptions: [{ value: 100 - ans, errorType: "conceptual" as const, message: "That's the fraction ABOVE the surface." }],
      };
    },
  },
  {
    id: "buoy-apparent",
    conceptId: "buoyancy",
    kind: "standard",
    difficulty: 2,
    context: "apparent weight underwater",
    generate(rng) {
      const mat = rng.pick([
        { name: "aluminium", rho: 2700 },
        { name: "steel", rho: 7850 },
        { name: "granite", rho: 2650 },
      ]);
      const m = rng.pick([2, 5, 10]);
      const V = m / mat.rho;
      const ans = m * G - 1000 * V * G;
      return {
        prompt: md`A ${m} kg block of ${mat.name} (density ${mat.rho} kg/m³) hangs fully submerged in fresh water from a spring scale. What does the scale read, in newtons?`,
        answerLabel: "Reading =",
        answer: { type: "numeric", value: ans, unit: "N", relTol: 0.005 },
        hints: [md`$V = m/\rho_b$; buoyancy $B = \rho_wgV$.`, "Scale reading = weight − buoyancy."],
        solution: [md`$V = ${m}/${mat.rho} = ${fmt(V, 4)}$ m³; $B = 1000(9.81)V = ${fmt(1000 * V * G, 4)}$ N; reading $= ${fmt(m * G, 4)} - ${fmt(1000 * V * G, 4)} = ${fmt(ans, 4)}$ N.`],
        misconceptions: [
          { value: m * G, errorType: "conceptual" as const, message: "Subtract the buoyant force." },
          { value: 1000 * V * G, errorType: "conceptual" as const, message: "That's the buoyant force, not the scale reading." },
        ],
      };
    },
  },
  {
    id: "buoy-density",
    conceptId: "buoyancy",
    kind: "standard",
    difficulty: 3,
    context: "Archimedes' crown test",
    generate(rng) {
      const Wair = rng.pick([20, 30, 50]);
      const rho = rng.pick([19300, 10500, 8900]);
      const Wwater = Wair * (1 - 1000 / rho);
      const ans = (1000 * Wair) / (Wair - Wwater);
      return {
        prompt: md`An object weighs ${Wair} N in air and ${fmt(Wwater, 4)} N when fully submerged in water. What is its density?`,
        answerLabel: "ρ =",
        answer: { type: "numeric", value: ans, unit: "kg/m^3", relTol: 0.01 },
        hints: ["The weight loss equals the buoyant force, ρ_w g V.", md`$\rho = \rho_w\dfrac{W_{\text{air}}}{W_{\text{air}} - W_{\text{water}}}$.`],
        solution: [md`Buoyancy $= ${Wair} - ${fmt(Wwater, 4)} = ${fmt(Wair - Wwater, 4)}$ N, so $\rho = 1000\times${Wair}/${fmt(Wair - Wwater, 4)} = ${fmt(ans, 4)}$ kg/m³${rho === 19300 ? " (gold)." : rho === 10500 ? " (silver: not a gold crown!)." : " (copper)."}`],
        misconceptions: [{ value: (1000 * Wwater) / (Wair - Wwater), errorType: "algebraic" as const, message: "Divide the AIR weight by the weight loss." }],
      };
    },
  },
  {
    id: "buoy-concept",
    conceptId: "buoyancy",
    kind: "conceptual",
    difficulty: 2,
    context: "where buoyancy comes from",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Buoyancy exists because:",
          options: ["Fluid pressure increases with depth, so the bottom of a body is pushed up harder than the top is pushed down", "Lighter objects are repelled by water", "Water molecules stick to the surface", "Objects contain air"],
          fb: ["Right: integrate the hydrostatic pressure over the surface and the net force is ρ_f g V upward.", "Even dense steel feels a buoyant force; it's just smaller than its weight.", "Adhesion is a surface effect, tiny for large bodies.", "A solid steel ball has no air, but still feels buoyancy."],
        },
        {
          prompt: "A steel ship floats although steel is denser than water. Why?",
          options: ["Its hull displaces a volume of water whose weight equals the ship's total weight", "Steel becomes lighter in water", "Ships are hollow so they contain no mass", "The engine keeps it up"],
          fb: ["Right: the ship's AVERAGE density (steel plus all the enclosed air) is less than water's.", "Steel's density doesn't change.", "The steel still has mass; the air inside lowers the average density.", "A ship floats with its engines off."],
        },
        {
          prompt: "An ice cube floats in a glass of water filled to the brim. When the ice melts, the water:",
          options: ["Stays exactly at the brim", "Overflows", "Drops below the brim", "Depends on the temperature"],
          fb: ["Right: floating ice displaces exactly its own mass of water, which is the volume of water it melts into.", "The melted water exactly fills the volume the ice displaced.", "It doesn't drop either.", "Not for fresh ice in fresh water."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Buoyancy = weight of displaced fluid; it comes from hydrostatic pressure."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "buoy-airship",
    conceptId: "buoyancy",
    kind: "transfer",
    difficulty: 2,
    context: "lift of a helium airship",
    alsoExercises: ["ideal-gas"],
    generate(rng) {
      const V = rng.pick([5000, 8000, 20000]);
      const rhoAir = 1.225;
      const rhoHe = 0.169;
      const ans = (rhoAir - rhoHe) * V;
      return {
        prompt: md`An airship holds ${V.toLocaleString("en-US")} m³ of helium (0.169 kg/m³) in air at 1.225 kg/m³. What total mass (structure, payload, everything except the helium) can it support?`,
        answerLabel: "Mass =",
        answer: { type: "numeric", value: ans, unit: "kg", relTol: 0.005 },
        hints: ["Gross lift = displaced air weight − helium weight."],
        solution: [md`$(1.225 - 0.169)\times${V} = ${fmt(ans, 4)}$ kg, about ${fmt(ans / V, 3)} kg per cubic metre of gas. That's why airships are so large.`],
        misconceptions: [{ value: rhoAir * V, errorType: "conceptual", message: "Subtract the helium's own mass." }],
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "buoyancy",
  minutes: 25,
  objective: "Derive Archimedes' principle from hydrostatic pressure and use it for floating, sinking and density measurement.",
  stages: [
    {
      kind: "motivation",
      title: "Why steel ships float",
      body: md`A 200 000-tonne tanker floats. A pebble sinks. A hot-air balloon rises, a submarine hovers at any depth it chooses, and Archimedes (so the story goes) caught a dishonest goldsmith without damaging the crown. All of this is one principle, and it follows directly from [[hydrostatic-pressure|hydrostatic pressure]].`,
    },
    {
      kind: "intuition",
      title: "The bottom is pushed harder than the top",
      body: md`Submerge a cube. Water pushes on all six faces. The side forces cancel. But the bottom face is deeper than the top, and pressure grows with depth ($p = p_0 + \rho_fgh$), so the upward push on the bottom beats the downward push on the top. The difference is
$$(\rho_fg\,h_{\text{bottom}} - \rho_fg\,h_{\text{top}})A = \rho_fg\,V.$$
That's the weight of the water the cube displaces. It doesn't matter what the cube is made of: replace it with water and that water would be exactly supported by the same pressures.

The rest is a tug of war. If the body's weight is less than the buoyancy when fully under, it rises until just enough is submerged; if more, it sinks.`,
      question: {
        type: "choice",
        prompt: "A 1-litre steel block and a 1-litre wooden block are both held fully under water. Which feels the larger buoyant force?",
        options: ["They feel the same", "The steel block", "The wooden block", "It depends on depth"],
        explanation: "Buoyancy depends only on the displaced volume: 1 L of water weighs about 9.8 N for both. The steel just weighs much more.",
      },
    },
    {
      kind: "formal",
      title: "Archimedes' principle",
      body: md`$$F_B = \rho_f\,g\,V_{\text{displaced}},$$
acting upward through the **centre of buoyancy** (the centroid of the displaced volume).

| Case | Condition | Result |
|---|---|---|
| Floats | $\rho_b < \rho_f$ | $V_{\text{sub}}/V = \rho_b/\rho_f$ |
| Neutral | $\rho_b = \rho_f$ | stays at any depth |
| Sinks | $\rho_b > \rho_f$ | apparent weight $(\rho_b - \rho_f)gV$ |

Here $\rho_b$ is the body's **average** density (a ship's hull plus all the air inside it).

**Stability:** a floating body is stable against tipping if its metacentre lies above its centre of gravity, which is why ships carry heavy ballast low down.`,
    },
    {
      kind: "visualize",
      title: "Float, hover or sink",
      simId: "buoyancy",
      params: { rhob: 600, fluid: 0, side: 0.2, held: 0 },
      intro: md`A cube of density 600 kg/m³ settles in fresh water. The dashed outline is the displaced volume; the arrows compare weight and buoyancy.`,
      prediction: {
        type: "choice",
        prompt: "Switch the fluid to mercury (13 600 kg/m³). Roughly how much of the cube stays under?",
        options: ["About 4%", "About 60%", "None: it jumps out", "All of it"],
        explanation: "600/13 600 ≈ 4.4%. Even steel (7850) floats on mercury, with 58% submerged.",
      },
      explore: md`Raise the body density past 1000 kg/m³ and it sinks. Switch to "Held fully under" to read the force your hand must supply, then compare fresh and sea water.`,
    },
    {
      kind: "worked",
      title: "Worked example: a submarine's ballast",
      problem: md`A submarine has volume 2000 m³ and mass 1.95 × 10⁶ kg when its ballast tanks are empty. How much sea water (1025 kg/m³) must it take on to hover?`,
      steps: [
        { label: "Displaced mass", body: md`Fully submerged it displaces $1025\times2000 = 2.05\times10^6$ kg of water.` },
        { label: "Neutral buoyancy", body: md`It needs total mass $2.05\times10^6$ kg: take on $1.0\times10^5$ kg of water.` },
        { label: "Volume", body: md`$10^5/1025\approx97.6$ m³ of ballast tank must be flooded.` },
      ],
      takeaway: "To hover, average density must match the fluid's; submarines adjust their mass, not their volume.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "buoy-apparent" },
    { kind: "independent", title: "On your own", templateIds: ["buoy-fraction", "buoy-density", "buoy-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "State Archimedes' principle, explain where it comes from, and say how to decide whether something floats.",
      keyIdeas: ["F_B = ρ_f g V_displaced", "From pressure increasing with depth", "Compare average body density with fluid density", "Floating fraction = ρ_b/ρ_f", "Apparent weight = W − F_B"],
      modelAnswer: md`The buoyant force equals the weight of fluid displaced, $\rho_fgV_{\text{disp}}$. It arises because pressure increases with depth, so the fluid pushes up on the bottom of a body harder than it pushes down on the top. If the body's average density is less than the fluid's it floats with a fraction $\rho_b/\rho_f$ submerged; if greater, it sinks and its apparent weight is reduced by the buoyant force.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- Hot-air balloons and the [[ideal-gas|ideal gas law]]: warm air is less dense at the same pressure.
- Natural convection is buoyancy-driven flow, added as a body force in the [[navier-stokes|Navier–Stokes equations]].
- Density measurement in labs uses exactly the crown method.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["buoy-fraction", "buoy-apparent", "buoy-airship"], count: 3, pass: 2 / 3 },
  ],
};
