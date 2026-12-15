import type { Lesson, ProblemTemplate } from "../types";
import { fmt } from "@/lib/practice/rng";
import { bayesPositive } from "@/components/sims/stats";

const md = String.raw;
const pct = (v: number) => +(v * 100).toFixed(6);

export const templates: ProblemTemplate[] = [
  {
    id: "pb-series",
    conceptId: "probability-basics",
    kind: "standard",
    difficulty: 1,
    context: "independent components in series",
    generate(rng) {
      const n = rng.pick([3, 4, 5, 8]);
      const r = rng.pick([0.9, 0.95, 0.98, 0.99]);
      const ans = r ** n;
      return {
        prompt: md`A sensor chain has ${n} independent components in series; the chain works only if every one works. Each works with probability ${r}. What is the probability the chain works?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, relTol: 0.002 },
        hints: ["For independent events, P(A and B) = P(A)·P(B).", md`All ${n} must work: multiply ${n} copies of ${r}.`],
        solution: [md`$P = ${r}^{${n}} = ${fmt(ans, 4)}$. Chaining reliable parts makes a less reliable system.`],
        misconceptions: [
          { value: r, errorType: "conceptual" as const, message: "The chain needs every component to work, so the probabilities multiply." },
          { value: 1 - n * (1 - r), errorType: "assumption" as const, message: "Subtracting the failure probabilities is only an approximation (it double-counts multiple failures). Multiply instead." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.003),
      };
    },
  },
  {
    id: "pb-atleast",
    conceptId: "probability-basics",
    kind: "standard",
    difficulty: 2,
    context: "at least one, via the complement",
    generate(rng) {
      const n = rng.pick([2, 3, 4, 6, 10]);
      const ans = 1 - (5 / 6) ** n;
      return {
        prompt: md`You roll a fair die ${n} times. What is the probability of at least one six?`,
        answerLabel: "P =",
        answer: { type: "numeric", value: ans, relTol: 0.002 },
        hints: ["“At least one” is the complement of “none”.", md`P(no six in one roll) = 5/6.`],
        solution: [md`$P(\text{no six}) = (5/6)^{${n}} = ${fmt((5 / 6) ** n, 4)}$.`, md`$P(\text{at least one}) = 1 - ${fmt((5 / 6) ** n, 4)} = ${fmt(ans, 4)}$.`],
        misconceptions: [
          { value: n / 6, errorType: "conceptual" as const, message: "Adding 1/6 for each roll counts outcomes with several sixes more than once (and can exceed 1). Use the complement." },
          { value: (1 / 6) ** n, errorType: "conceptual" as const, message: "That's the probability that every roll is a six." },
        ].filter((m) => Math.abs(m.value - ans) / ans > 0.003),
      };
    },
  },
  {
    id: "pb-bayes",
    conceptId: "probability-basics",
    kind: "standard",
    difficulty: 3,
    context: "Bayes' theorem for a diagnostic test",
    generate(rng) {
      const prior = rng.pick([0.005, 0.01, 0.02, 0.05]);
      const sens = rng.pick([0.9, 0.95, 0.99]);
      const fpr = rng.pick([0.02, 0.05, 0.1]);
      const post = bayesPositive(prior, sens, fpr);
      return {
        prompt: md`A condition affects ${pct(prior)} % of people. A test detects it ${pct(sens)} % of the time when it is present, and gives a false positive ${pct(fpr)} % of the time when it is absent. Someone tests positive. What is the probability they have the condition?`,
        answerLabel: "P (%) =",
        answer: { type: "numeric", value: post * 100, relTol: 0.005 },
        hints: ["Imagine 10 000 people. How many have it and test positive? How many don't have it but test positive anyway?", md`$P(D\mid +) = \dfrac{P(+\mid D)P(D)}{P(+\mid D)P(D) + P(+\mid \bar D)P(\bar D)}$.`],
        solution: [
          md`Out of 10 000: true positives $= 10000 \times ${prior} \times ${sens} = ${fmt(10000 * prior * sens, 4)}$; false positives $= 10000 \times ${fmt(1 - prior, 4)} \times ${fpr} = ${fmt(10000 * (1 - prior) * fpr, 4)}$.`,
          md`$P(D\mid +) = ${fmt(10000 * prior * sens, 4)}/(${fmt(10000 * prior * sens, 4)} + ${fmt(10000 * (1 - prior) * fpr, 4)}) = ${fmt(post * 100, 3)}\,\%$. When the condition is rare, false positives from the large healthy group swamp the true ones.`,
        ],
        misconceptions: [
          { value: sens * 100, errorType: "conceptual" as const, message: "That's P(+ | condition), not P(condition | +). Conditional probabilities don't reverse; the base rate matters (base-rate neglect)." },
          { value: (1 - fpr) * 100, errorType: "conceptual" as const, message: "That's the specificity, P(− | no condition). You need the share of positives that are real." },
        ].filter((m) => Math.abs(m.value - post * 100) > 0.5),
      };
    },
  },
  {
    id: "pb-concept",
    conceptId: "probability-basics",
    kind: "conceptual",
    difficulty: 2,
    context: "independence, exclusivity and conditioning",
    generate(rng) {
      const v = rng.pick([
        {
          prompt: "Events A and B each have probability 0.3 and are mutually exclusive (they can't both happen). Are they independent?",
          options: ["No: knowing A happened tells you B certainly didn't", "Yes: exclusive events are always independent", "Yes, because their probabilities are equal", "It depends on the sample size"],
          fb: ["Right. Independence needs P(A and B) = P(A)P(B) = 0.09, but here P(A and B) = 0.", "Exclusive is the opposite of independent when both have nonzero probability.", "Equal probabilities say nothing about dependence.", "Independence is a property of the events, not of a sample."],
        },
        {
          prompt: "A fair coin has landed heads five times in a row. What is the probability the next toss is heads?",
          options: ["1/2: the tosses are independent", "Less than 1/2: tails is due", "More than 1/2: heads is on a streak", "1/64"],
          fb: ["Right. The coin has no memory.", "That's the gambler's fallacy: past independent tosses don't change the next one.", "A fair coin has no streaks to continue.", "1/64 is the chance of six heads in a row before any were tossed."],
        },
        {
          prompt: "Most people with a rare disease have a fever. Does that mean most people with a fever have the disease?",
          options: ["No: P(fever | disease) and P(disease | fever) are different, and the disease is rare", "Yes, the two statements are equivalent", "Yes, if the test is accurate", "Only if fevers are rare"],
          fb: ["Right. P(D | F) = P(F | D)P(D)/P(F); with P(D) small and P(F) much larger, it stays small.", "Conditional probability is not symmetric.", "There is no test here; it's about the base rates.", "Fevers being common makes P(D | F) smaller still, not larger."],
        },
      ]);
      return {
        prompt: v.prompt,
        answer: { type: "choice", options: v.options, correctIndex: 0, optionFeedback: v.fb, optionErrorTypes: [undefined, "conceptual", "conceptual", "conceptual"] },
        hints: ["Write down what the probability is conditioned on."],
        solution: [v.fb[0]],
      };
    },
  },
  {
    id: "pb-retest",
    conceptId: "probability-basics",
    kind: "transfer",
    difficulty: 3,
    context: "a confirmatory second test",
    generate(rng) {
      const prior = rng.pick([0.01, 0.02]);
      const sens = rng.pick([0.9, 0.95]);
      const fpr = rng.pick([0.05, 0.1]);
      const one = bayesPositive(prior, sens, fpr);
      const two = bayesPositive(prior, sens * sens, fpr * fpr);
      return {
        prompt: md`A crack detector flags ${pct(sens)} % of cracked turbine blades and ${pct(fpr)} % of sound ones; ${pct(prior)} % of blades are cracked. Flagged blades are scanned again with an identical, independent detector. What fraction of blades flagged **both** times are actually cracked?`,
        answerLabel: "P (%) =",
        answer: { type: "numeric", value: two * 100, relTol: 0.005 },
        hints: ["Apply Bayes once, then use that posterior as the new prior; or treat “flagged twice” as one test.", md`For independent repeats, $P(++\mid C) = ${sens}^2$ and $P(++\mid \bar C) = ${fpr}^2$.`],
        solution: [
          md`One test: $P(C\mid +) = ${fmt(one * 100, 3)}\,\%$.`,
          md`Two tests: $P(C\mid ++) = \dfrac{${prior}\times${sens}^2}{${prior}\times${sens}^2 + ${fmt(1 - prior, 3)}\times${fpr}^2} = ${fmt(two * 100, 3)}\,\%$. Repeating an independent test is how screening programmes overcome low base rates.`,
        ],
        misconceptions: [
          { value: one * 100, errorType: "conceptual" as const, message: "That's after one flag. The second flag updates it again." },
          { value: sens * sens * 100, errorType: "conceptual" as const, message: "That's P(flagged twice | cracked). You need P(cracked | flagged twice)." },
        ].filter((m) => Math.abs(m.value - two * 100) > 0.5),
      };
    },
  },
];

export const lesson: Lesson = {
  conceptId: "probability-basics",
  minutes: 40,
  objective: "Combine probabilities with the addition, multiplication and complement rules, and use Bayes' theorem to reverse a conditional probability.",
  stages: [
    {
      kind: "motivation",
      title: "Reasoning when you can't be sure",
      body: md`Every measurement has noise, every component can fail, every test can be wrong. Probability is the arithmetic of uncertainty, and research leans on it everywhere: how reliable is a system of parts? How likely is a result to be a fluke? Given a positive test, how worried should you be?

The last question has an answer most people get badly wrong. By the end of this lesson you'll be able to compute it, and see why it's so counter-intuitive.`,
    },
    {
      kind: "intuition",
      title: "Count imaginary people",
      body: md`The most reliable way to think about probability is to count. Imagine 1000 equally likely outcomes, or 1000 people, and ask how many fall in each group.

If 1 % of 1000 people have a condition, that's 10 people. A test that catches 90 % of them flags 9. If it also falsely flags 5 % of the 990 healthy people, that's about 50 more. So of the 59 positives, only 9 are real: about 15 %. A "90 % accurate" test gives a positive that is usually wrong, because the healthy group is so much bigger.

Conditioning means **restricting attention to a subgroup** (here, the positives) and asking what share of it has the property.`,
      question: {
        type: "choice",
        prompt: "Two independent machines each break down on 10 % of days. On what share of days are both broken?",
        options: ["1 %", "20 %", "10 %", "19 %"],
        explanation: "Independent: multiply, 0.1 × 0.1 = 0.01. (19 % is the chance at least one is broken: 1 − 0.9².)",
      },
    },
    {
      kind: "formal",
      title: "The rules",
      body: md`For events $A$, $B$ in a sample space, with $0 \le P \le 1$:

| Rule | Formula |
|---|---|
| Complement | $P(\bar A) = 1 - P(A)$ |
| Addition | $P(A \cup B) = P(A) + P(B) - P(A \cap B)$ |
| Conditional | $P(A\mid B) = \dfrac{P(A \cap B)}{P(B)}$ |
| Multiplication | $P(A \cap B) = P(A\mid B)\,P(B)$ |
| Independence | $P(A \cap B) = P(A)P(B)$, i.e. $P(A\mid B) = P(A)$ |
| Total probability | $P(B) = P(B\mid A)P(A) + P(B\mid \bar A)P(\bar A)$ |

Combining the last two gives **Bayes' theorem**:
$$P(A\mid B) = \frac{P(B\mid A)\,P(A)}{P(B\mid A)P(A) + P(B\mid \bar A)P(\bar A)}.$$
$P(A)$ is the **prior**, $P(A\mid B)$ the **posterior** after seeing $B$.

"At least one" problems are almost always easiest through the complement: $P(\text{at least one}) = 1 - P(\text{none})$.`,
    },
    {
      kind: "visualize",
      title: "A thousand people and a test",
      simId: "bayes",
      params: { prior: 1, sens: 90, fpr: 5 },
      intro: md`Each dot is a person. Amber dots have the condition and test positive; blue dots don't have it but test positive anyway. The posterior is amber ÷ (amber + blue).`,
      prediction: {
        type: "choice",
        prompt: "With 1 % prevalence, 90 % sensitivity and a 5 % false-positive rate, roughly what share of positive results are real?",
        options: ["About 15 %", "About 90 %", "About 50 %", "About 95 %"],
        explanation: "9 true positives against about 50 false positives: 9/59 ≈ 15 %.",
      },
      explore: md`Raise the base rate to 20 % and watch the posterior climb. Then set it back to 1 % and lower the false-positive rate instead: specificity, not sensitivity, is what rescues a test for a rare condition.`,
    },
    {
      kind: "worked",
      title: "Worked example: an alarm that cries wolf",
      problem: md`A monitoring system flags overheating. Real overheating occurs in 2 % of runs; the system flags 95 % of real events and 3 % of normal runs. A run is flagged. What is the probability it really overheated?`,
      steps: [
        { label: "Count", body: md`Per 10 000 runs: real events $200$, of which flagged $190$. Normal runs $9800$, of which flagged $294$.` },
        { label: "Condition on the flag", body: md`Flagged runs: $190 + 294 = 484$. Real among them: $190$.` },
        { label: "Answer", body: md`$P = 190/484 \approx 39\,\%$. More than half of all alarms are false, despite a "95 % detection rate".` },
      ],
      takeaway: "Turn probabilities into counts of an imagined population, then restrict to the group you've observed.",
    },
    { kind: "guided", title: "Your turn, with support", templateId: "pb-atleast" },
    { kind: "independent", title: "On your own", templateIds: ["pb-series", "pb-bayes", "pb-concept"] },
    {
      kind: "recall",
      title: "Explain it from memory",
      prompt: "Explain the multiplication rule, the complement trick for “at least one”, and why P(A | B) differs from P(B | A), using Bayes' theorem.",
      keyIdeas: ["Independent events: probabilities multiply", "At least one = 1 − P(none)", "Conditioning restricts to a subgroup", "Bayes: P(A|B) = P(B|A)P(A)/P(B)", "A small prior (base rate) keeps the posterior small"],
      modelAnswer: md`For independent events, $P(A\cap B) = P(A)P(B)$, so a chain of parts that must all work has reliability equal to the product. "At least one" is easiest as $1 - P(\text{none})$. Conditioning on $B$ restricts attention to outcomes where $B$ happened, so $P(A\mid B) = P(A\cap B)/P(B)$. Bayes' theorem reverses a conditional: $P(A\mid B) = P(B\mid A)P(A)/P(B)$. If $A$ is rare, even a large $P(B\mid A)$ can leave $P(A\mid B)$ small, because most occurrences of $B$ come from the much larger group without $A$.`,
    },
    {
      kind: "application",
      title: "Where this goes",
      body: md`- [[random-variables|Random variables]] attach numbers to outcomes so you can average them.
- Repeated measurements and their scatter lead to the [[normal-distribution|normal distribution]] and [[measurement-uncertainty|uncertainty]] in experiments.
- Bayesian updating is how modern data assimilation blends a forecast with new observations, from weather models to CFD calibrated against experiments.`,
    },
    { kind: "mastery", title: "Check: are you ready to move on?", templateIds: ["pb-bayes", "pb-atleast", "pb-retest"], count: 3, pass: 2 / 3 },
  ],
};
