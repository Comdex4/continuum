# Product Vision: Continuum

**Endless, interconnected learning.** Continuum is a learning environment for difficult technical subjects. It lets someone with a high-school mathematics background work, one verified step at a time, toward graduate-level understanding, while showing them a living map of what they know, what connects, and what they are forgetting.

## 1. The three foundations

1. **Infinite depth.** Anything you don't understand can be opened: a term, an equation, a step. Continuum branches into the prerequisite, teaches it at the depth you need, and returns you to where you were, with a breadcrumb trail that never lets you lose the original goal.
2. **The knowledge universe.** A persistent, explorable map of every concept you have met. Brightness is retention, size is mastery, lines are prerequisites. Forgetting is visible as dimming. It is a working instrument, not decoration: every star opens a concept, and an ordinary list/search view is always one keystroke away.
3. **Interactive simulations.** Engineering and mathematics are learned by experimenting with the underlying principle: predict, manipulate, observe, explain. Every simulation states its model assumptions and its limits.

## 2. Who it is for (initial wedge)

| Persona | Need | What wins them |
|---|---|---|
| Engineering undergraduate | Pass hard courses, and actually understand them | Prerequisite repair, exam prep, verified practice |
| Independent technical learner | A route from "where I am" to "where I want to be" | Goal → path generation, diagnostics, honest mastery tracking |
| Undergraduate researcher | Read papers above their level | Document-to-learning-path, equation breakdown, citations |

## 3. Competitive landscape

| Product | Strength we learn from | Gap Continuum fills |
|---|---|---|
| Brilliant | Interactive, intuition-first lessons | Fixed catalogue; no personal paths, no retention model, shallow at advanced levels |
| Khan Academy | Prerequisite structure, mastery progression | Ends around early university; limited engineering; little simulation |
| Anki | Best-in-class retention (FSRS) | No teaching; cards must be authored; facts rather than skills |
| Obsidian | Linked personal knowledge | No pedagogy; the graph shows notes, not understanding |
| Desmos / PhET | Superb interactive visualization | Not connected to a curriculum or to the learner's state |
| NotebookLM | Learn from your own sources, with citations | No practice, mastery or long-term retention loop |
| Chat assistants | Flexible explanations at any depth | No memory of what you know, unverified answers, no structure, so the learner is the curriculum designer |
| Duolingo | Bite-sized progression | Gamification-heavy; not designed for deep technical understanding |

**Differentiation.** No current product joins *(a)* a prerequisite graph, *(b)* a memory model, *(c)* verified practice, *(d)* simulations, and *(e)* an AI tutor that sees all of the above. Continuum's moat is the **learner model**: an evolving, honest estimate of what you can do and what you'll forget, which every feature reads and writes.

## 4. Product principles

1. **Understanding over engagement.** Metrics are retention, mastery and transfer, never minutes or streaks.
2. **Verified, not plausible.** Numeric and symbolic answers are checked by code. AI output is labelled as AI output.
3. **Honest about state.** Lesson completion is not mastery. Demonstration content is labelled. Features that need an AI key say so.
4. **Local-first and portable.** Runs on a laptop with no accounts or API keys; all data exports to open formats.
5. **Quiet, precise interface.** The visual language of a scientific instrument: black field, white type, fine lines, one restrained accent.
6. **Cost-aware AI.** Deterministic content first; AI for what only AI can do; every response cached and metered.

## 5. Requirements (MVP, Phase 2)

Functional requirements, with the acceptance test for each:

| ID | Requirement | Acceptance |
|---|---|---|
| R1 | Concept graph covering the fluid-dynamics demonstration course | ~80 concepts across all 27 listed topics, with real prerequisite edges; no cycles (tested) |
| R2 | Goal → personalized path | Natural-language goal produces an ordered path with time estimate and schedule; works without AI via graph search, better with AI |
| R3 | Diagnostic and test-out | Diagnostic questions on frontier concepts; correct answers prune prerequisites |
| R4 | Bite-sized lessons with 10 stages | At least 8 fully authored lessons in one connected section |
| R5 | Infinite depth | Concept links in lessons open a branch with breadcrumb and return; selection menu offers AI explanation actions |
| R6 | Adaptive practice with verification | Numeric (with units), expression and multiple-choice answers verified by code; error types classified |
| R7 | Mastery and FSRS | Six mastery states plus due-for-review; reviews scheduled by FSRS |
| R8 | Knowledge universe | Pan/zoom/select; brightness and size reflect state; prerequisites visible; list view alternative |
| R9 | AI tutor | Modes, context-aware, streaming, BYOK, usage metering |
| R10 | Notes | Markdown + LaTeX, `[[concept]]` links, backlinks, tags, search, version history, cloze flashcards, export |
| R11 | Documents | PDF/text upload, extraction, search with page references, AI explanation with source vs. AI distinction |
| R12 | Simulations | At least three polished, prediction-first, with stated assumptions |
| R13 | Dashboard | Answers the five questions: learn today, likely to forget, struggling, learned, goal progress |

## 6. Decisions where we pushed back on the brief

These are the places where the original specification was changed, and why.

1. **No separate Python backend in the MVP.** A FastAPI service doubles the deployment and maintenance surface for one developer. Answer verification uses `mathjs` (expression equivalence by randomized numeric evaluation, unit algebra). Scientific Python runs **in the browser via Pyodide** in Phase 3, which also solves sandboxing for free. A SymPy microservice is only justified for formal proof or symbolic-integration checking, and is planned behind an interface.
2. **Supabase is optional, not foundational.** Postgres via Drizzle ORM, with **PGlite** (Postgres compiled to WASM) for zero-setup local use. The same schema deploys to Supabase, Neon or RDS. Supabase Auth can be added in Phase 4 without schema changes, because every row is already keyed by `user_id`.
3. **No shadcn/ui.** Its defaults are exactly the "generic AI dashboard" look the brief asks to avoid. Continuum has a small bespoke component set (≈15 primitives) styled from design tokens.
4. **Vanilla three.js, not React Three Fiber.** The universe is one bespoke scene with custom shaders; R3F's abstractions add little and cost bundle size and debuggability.
5. **Templates before LLM-generated problems.** "Unlimited practice" from an LLM is expensive and, worse, unverifiable. The backbone is parametric problem templates with deterministic solvers and misconception detectors. AI-generated problems are Phase 3, and must carry a machine-checkable answer specification before they are shown.
6. **Consumer AI subscriptions are not API access.** Claude Pro/Max, ChatGPT Plus and Gemini Advanced subscriptions do not include API access usable by third-party apps, and none offers an officially supported "sign in with your subscription" flow for arbitrary web apps. Continuum supports bring-your-own API keys, OpenRouter (one key, many models), and **Ollama for free local models**. See [AI_PROVIDERS.md](AI_PROVIDERS.md).
7. **Gamification is minimal by design.** Progress is shown as knowledge (the universe, mastery, retention), per the research in [RESEARCH.md](RESEARCH.md).

## 7. Naming

The product is named **Continuum**: learning as a continuous, connected space rather than a list of courses. Supporting vocabulary used in the interface:

- *Universe*: the knowledge map
- *Path*: a goal-directed route through concepts
- *Branch*: a temporary dive into a prerequisite
- *Review*: spaced retrieval
- *Instrument*: a simulation
