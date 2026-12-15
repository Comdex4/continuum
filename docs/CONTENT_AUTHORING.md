# Authoring content

Content is TypeScript in `src/content/`. That is deliberate: problem templates are functions, and the type checker and tests catch broken references, missing prerequisites and wrong answers before a learner does.

## 1. Concepts

Add an entry to `CONCEPTS` in `src/content/graph.ts`:

```ts
{
  id: "stagnation-pressure",          // kebab-case, stable forever (progress is keyed by it)
  title: "Stagnation pressure",
  course: "inviscid-flow",            // an id from COURSES
  level: 2,                            // 1 school … 5 graduate
  summary: "The pressure where flow is brought to rest: static plus dynamic pressure.",
  prereqs: ["bernoulli"],              // hard prerequisites only
  minutes: 20,                         // to reach "familiar"
  keywords: ["pitot", "total pressure", "stagnation point"],
  check: {                             // optional: placement/review question when there are no templates
    type: "choice",
    prompt: "A Pitot tube reads 101.8 kPa where static pressure is 101.3 kPa. The 0.5 kPa difference is…",
    options: ["the dynamic pressure ½ρV²", "hydrostatic head", "viscous loss"],
  },
},
```

Rules, enforced by `tests/unit/learning.test.ts`: ids are unique; every prerequisite exists; the graph is acyclic; every concept belongs to a real course. Keep prerequisites minimal (what you *must* know), since paths include the whole prerequisite closure. Keywords feed goal matching, document linking and search.

## 2. Lessons

A lesson lives in `src/content/lessons/<concept>.ts` and exports `lesson` and `templates`. Register the module in `lessons/index.ts`. A full lesson has these stages, in order:

| Stage `kind` | Purpose |
|---|---|
| `motivation` | Why this matters: a concrete situation or puzzle |
| `intuition` | The idea without formalism, usually with an inline check question |
| `formal` | Definitions and equations |
| `visualize` | A simulation, gated by a `prediction` the learner commits to first, then `explore` prompts |
| `worked` | A worked example, step by step |
| `guided` | One problem from a template, with hints available |
| `independent` | Problems without scaffolding |
| `recall` | Explain it back in your own words; graded against `keyIdeas` (AI) or self-assessed |
| `application` | Where it is used in engineering practice |
| `mastery` | `count` problems from `templateIds`; pass threshold `pass` |

Body text is Markdown with KaTeX (`$…$`, `$$…$$`) and concept links `[[concept-id]]` or `[[concept-id|label]]`, which open an infinite-depth peek. Use `String.raw` (aliased `md`) for strings with backslashes. Choice questions list the correct option **first** (or mark it `correct: true`); options are shuffled deterministically when shown. Per-option `feedback` and `errorType` make wrong choices teach.

Write the lesson so that finishing it is *not* mastery: the mastery stage and later spaced reviews are what move the learner up.

## 3. Problem templates

```ts
{
  id: "pitot-speed",
  conceptId: "stagnation-pressure",
  kind: "standard",                    // standard | transfer | conceptual | estimation
  difficulty: 2,                        // 1–5
  context: "Pitot tube on an aircraft",
  alsoExercises: ["bernoulli"],         // optional
  generate(rng) {
    const rho = 1.225;
    const dp = rng.nice(200, 2000, 2);  // Pa
    const V = Math.sqrt((2 * dp) / rho);
    return {
      prompt: md`A Pitot-static probe measures a difference of $${dp}$ Pa at sea level ($\rho = 1.225$ kg/m³). What is the airspeed?`,
      answerLabel: "V =",
      answer: { type: "numeric", value: V, unit: "m/s", relTol: 0.01 },
      hints: [md`$p_0 - p = \tfrac12 \rho V^2$.`, md`Solve for $V$: $V = \sqrt{2\Delta p/\rho}$.`],
      solution: [md`$V = \sqrt{2 \times ${dp} / 1.225} = ${fmt(V, 3)}$ m/s.`],
      misconceptions: [
        { value: (2 * dp) / rho, errorType: "algebraic", message: "That is V², not V: take the square root." },
        { value: Math.sqrt(dp / rho), errorType: "algebraic", message: "Dynamic pressure is ½ρV²; don't drop the factor of 2." },
      ],
    };
  },
}
```

1. **Determinism**: use only `rng` for randomness, so `(id, seed)` always reproduces the same problem. Never call `Math.random()`.
2. **Answers** are `numeric` (with a mathjs unit and tolerance; learners may answer in any compatible unit), `expression` (mathjs syntax, checked by random evaluation over `domain`), `choice`, or `free` (graded against `keyIdeas`; excluded from exams and auto-marking).
3. **Misconceptions** are the heart of a good template: compute the value each common mistake produces. A match gives specific feedback and classifies the error.
4. **Hints** form a ladder: each reveals a little more. Using a hint makes the attempt count as supported evidence.
5. **Choice options** are written with the correct one first (`correctIndex: 0`) and shuffled per seed when shown. Set `ordered: true` when the options have a natural order, such as regimes or ranges.
6. Give each concept at least one `transfer` template (an unfamiliar context); proficiency requires solving one.

`tests/unit/content.test.ts` instantiates every template with 60 seeds and checks that output is finite, that the canonical answer verifies as correct, that every misconception is rejected *and* classified with its declared error type, and that every concept link resolves. It also checks that each lesson has all ten stages, that its template references exist, and that its concept has a transfer template.

## 4. Simulations

An instrument is a React component in `src/components/sims/` that renders inside `SimFrame` (title, prediction gate, controls, readouts and a stated model). Register it in `meta.ts` (server-safe catalogue) and `registry.tsx` (lazy component). Declare `model` honestly:

| `model` | Meaning |
|---|---|
| `exact` | Closed-form solution of the stated model |
| `numerical` | Numerical integration of the stated model |
| `illustrative` | Qualitatively right, not quantitatively predictive (say so in the assumptions) |

Use it from a lesson's `visualize` stage with `simId` and optional starting `params`.

## 5. AI-generated lessons

Concepts without an authored lesson can get one generated on demand (`/api/ai/lesson/:id`) when a provider is configured. Generated lessons are stored, labelled as AI-generated, use self-check questions rather than verified templates, and never replace authored content. Authoring a lesson for a concept supersedes its generated one.

## 6. Coding lessons and exercises

Coding content lives in `src/content/code/`: courses and concept ids in `graph.ts`, Python modules in `python/`, the algorithms course in `algorithms/`, and each module is registered in `index.ts`. Types are in `types.ts`.

1. **Lessons** are short steps of prose with runnable examples. Write prose with the `md` tag from `md.ts` (´ stands for a backtick). Fenced ```python blocks run and must succeed; use ```text for output or pseudo-code.
2. **Exercises** are one of `function`, `class`, `program`, `predict` or `parsons`. Give a starter that fails, a reference solution, hints and tests. Function and class exercises can list `languages` and per-language starters and solutions; ops are camelCased for JavaScript automatically.
3. **Efficiency checks.** Add `perf` (an input generator, sizes, target complexity, a time limit) when a naive answer should fail. `linearPerf()` in `algorithms/shared.ts` covers the O(n) case.
4. **Tests enforce all of this.** `tests/unit/code-content.test.ts` runs every reference solution in every language, checks that every starter fails, that a naive solution passes the tests but fails `perf`, that predict outputs match a real run, and that every lesson example runs. Run it with `npx vitest run tests/unit/code-content.test.ts`.

## Checklist before opening a PR

`npm run typecheck`, `npm test`, open the lesson at `/learn/<id>`, work through every stage, answer one problem correctly and one with each misconception, and look at the concept in the universe.
