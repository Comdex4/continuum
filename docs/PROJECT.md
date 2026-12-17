# Project status

The persistent progress record for Continuum: what exists, what is demonstration content, what is missing, and what comes next. Update it with every significant change.

*Last updated: 15 December 2026.*

## Status by area

| Area | Status | Notes |
|---|---|---|
| Learning science basis | Done | [RESEARCH.md](RESEARCH.md) maps each principle to features |
| Concept graph | Done (demo content) | 133 concepts, 44 courses, 5 subjects, from algebra, statistics, signals, complex analysis, tensors and control through statics, mechanics of materials, waves, optics, modern physics, thermodynamics, heat transfer and electromagnetism to experimental fluid mechanics, similarity, potential flow, propulsion, flight mechanics, numerical analysis, CFD and turbulence modelling |
| Authored lessons | 133 of 133 | Every concept has a 10-stage lesson, problem templates with misconceptions (762 in all, at least one transfer template per concept) and an instrument. |
| Problem engine and verification | Done | Seeded templates; numeric with units, expressions, choice; misconception matching; error classification |
| Mastery model | Done | Six states from evidence; delayed-recall requirement for *mastered*; lapse on failed review |
| FSRS scheduling | Done | Concepts and flashcards; adjustable target retention |
| Knowledge universe | Done | three.js scene, search, filters, path curve, keyboard control, list view |
| Lesson player | Done | Ten stage types, inline checks, prediction-gated simulations, explain-back |
| Infinite depth | Done | Concept peeks with breadcrumbs; selection menu with ten AI explanation actions |
| Practice | Done | Adaptive single-concept and interleaved mixed sets |
| Review | Done | Fresh problems for concepts, check/recall fallback, flashcards with keyboard rating |
| Paths | Done | Goal interpretation (whole-word, coverage-based graph matching or AI), research-project goals, milestones with outcomes and checkpoint exams, placement diagnostic, schedule, multiple paths. Research plans: built-in project tasks per milestone plus a final "apply it" stage, tickable; editable beyond-the-catalogue topics (acronym detection); Markdown plan export with week-by-week schedule; with AI, tasks tailored to the project and drafted lessons for outside topics (unreviewed, stored once) |
| Simulations | 101 instruments | See [CONTENT_AUTHORING.md](CONTENT_AUTHORING.md) §4 |
| Notes | Done | Links, backlinks, tags, autosave, versions, cloze and Q/A cards, Markdown export |
| Library | Done | PDF/Markdown/text upload, BM25 search, reader, page-cited tutor answers, path from document |
| Practice exams | Done | Timed, auto-marked, results with error analysis and remediation |
| AI tutor | Done | Nine modes, streaming, context from lesson, mastery, notes and documents |
| AI providers | Done | Claude (default), OpenAI, Gemini, OpenRouter, Ollama; routing, caching, metering, budget, connection test |
| Dashboard | Done | Today's plan, forgetting, struggles, learned, goal progress, forecasts |
| Settings and data | Done | Keys, routing, costs, budget, learning preferences, export, reset |
| Tests | Unit: engines and content. E2E: main flows | See `tests/` |
| Showcase site | Done | Static page in `site/`, deployed to GitHub Pages by `.github/workflows/pages.yml`. The hero is the app's universe engine bundled with the real concept graph and a labelled sample learner; `npm run site:build` (scripts/build-site.ts) regenerates it along with every count and the course map |
| Coding workspace | Done | Python track, Scientific Python, CFD in Python, pandas, SymPy and scikit-learn courses (69 lessons, 439 exercises, 74-problem set), VS Code-style editor, sandboxed Web Worker runners for Python, JavaScript and TypeScript; NumPy, Matplotlib, SciPy, pandas, SymPy and scikit-learn load on first import and figures render under the output |
| Accounts | Not started | Data model is multi-user ready |

## Demonstration content vs. capability

Demonstration content: the concept graph, the 133 authored lessons, their 762 problem templates and the 101 instruments. They exist to show the system end to end in one connected domain.

Capability: everything that operates on content (verification, scheduling, mastery, planning, universe layout, notes, documents, exams, tutoring, provider management) is general and works with any concept graph authored in the same format.

Concepts without an authored lesson show their summary, prerequisites and position in the graph, can be practised through review check questions where provided, and can be taught by an AI-generated lesson when a provider is configured. The interface labels which is which.

## Known limitations

1. **No authentication.** Single local user. Do not expose a deployment publicly without an authenticating proxy (see [DEPLOYMENT.md](DEPLOYMENT.md)).
2. **AI-generated items are not machine-verified.** Authored lessons and templates are; lessons or questions an AI provider generates (for uploaded documents or new goals) are labelled as such.
3. **Code runs and is graded in the browser.** Python (Pyodide), JavaScript and TypeScript run in a Web Worker per language with the network blocked and a time limit that terminates the worker; nothing runs on the server. Because grading is client-side, a determined learner can fake a pass on their own machine. Memory is not hard-capped beyond the browser's own limits. The scientific packages are limited to NumPy, Matplotlib, SciPy, pandas, SymPy and scikit-learn (with their dependencies); nothing else can be installed, and long simulations must fit the 8-second run limit.
4. **Expression checking is numerical**, by random evaluation. It is robust for algebraic equivalence but does not check form (for example "simplified") and can be fooled by expressions that agree only on the sampled domain.
5. **PDF extraction is text-only.** Equations in PDFs often extract poorly; scanned PDFs without a text layer are not OCR'd.
6. **Document search is lexical (BM25)**, not semantic. Synonyms and paraphrases can be missed.
7. **Cost tracking knows Claude prices only.** Other models record tokens and count as $0 toward the monthly limit.
8. **The universe needs WebGL.** Without it, the list view at `/concepts` is shown instead.
9. **Dark theme only.**
10. **Mobile layout is functional but not tuned**; the universe and notes workspace are best on a laptop or larger.
11. **Simulations are 2D and analytical or simple numerical models**, each with stated assumptions; none is a CFD solver.
12. **TypeScript is not type-checked.** Types are stripped (sucrase) before running, so type errors are not reported.
13. **Editor suggestions are by name, not by type.** After a dot the editor lists common methods for lists, strings, dicts and so on, plus real members of imported standard modules; it is not a language server.
14. **Coding lessons are written in Python.** Exercises in the algorithms course and the problem set accept Python, JavaScript or TypeScript; the Python foundations lessons are Python only.

## Roadmap

### Next (Phase 3)

1. Content gaps still open: compressible-flow and combustion depth for propulsion, aerospace structures, turbulence measurement and spectra beyond the hot-wire lesson, finite elements, and electromagnetism beyond the introductory course. The graph now runs through statistics, signals and spectra, complex analysis and conformal mapping, tensors, Laplace transforms and feedback control, statics and mechanics of materials, optics and modern physics, experimental fluid mechanics, numerical analysis, propulsion and flight mechanics.
2. Scientific coding, next steps: longer-running notebooks that are not bound by the 8-second limit, and 3-D or unstructured-mesh exercises. NumPy, Matplotlib, SciPy, pandas, SymPy and scikit-learn already run in the sandbox, and the CFD in Python course reaches pressure projection and a lid-driven cavity.
3. AI-generated problems with a machine-checkable answer spec, verified before they are shown.
4. Semantic search over documents with embeddings, alongside BM25.
5. Light theme; mobile refinement.

### Then (Phase 4: multi-user)

1. Authentication (Auth.js or Supabase Auth); `currentUserId()` becomes session-based. Row-level security on Postgres.
2. Per-user encryption keys for stored credentials.
3. Shared and community courses; a course import format.
4. Instructor views: cohort mastery and common errors.

### Later

Additional subjects using the same engines; offline PWA; spaced-review notifications; formal-proof and symbolic-integration checking behind the verification interface.

## Decision log

| Date | Decision | Reason |
|---|---|---|
| Dec 2026 | Single Next.js app, no Python service | One deployable; verification in mathjs; Python in the browser later |
| Dec 2026 | PGlite locally, Postgres in production | Zero-setup local use with the same schema |
| Dec 2026 | Content as TypeScript | Templates need functions; type-checked and testable |
| Dec 2026 | Vanilla three.js | One bespoke scene with custom shaders |
| Dec 2026 | Claude `claude-opus-5-5` as default for all AI tasks, effort per task | Best quality; per-task routing lets learners trade cost for quality |
| Dec 2026 | Server-side refusal fallbacks on by default for Claude 5 models | A declined request is retried on a fallback model instead of failing the learner's turn |
| Dec 2026 | Keys encrypted with a server secret | Keys never reach the browser; safe at rest |
| Dec 2026 | Static showcase site, no build step | Same tokens and fonts as the app; screenshots come from a scripted demo profile, not mock-ups |
