<p align="center">
  <img src="site/screenshots/universe.webp" alt="The Continuum knowledge universe: a galaxy of concepts where brightness is mastery, amber marks reviews that are due, and the active learning path is drawn as a curve." width="100%">
</p>

<h1 align="center">Continuum</h1>

<p align="center"><b>Endless, interconnected learning.</b></p>

<p align="center">
  <a href="https://comdex4.github.io/continuum/">Showcase site</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/RESEARCH.md">Learning science</a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="docs/AI_PROVIDERS.md">AI and costs</a>
</p>

Continuum is a learning environment for difficult technical subjects. It takes someone with secondary-school mathematics, one verified step at a time, toward graduate-level understanding, and keeps a live map of what they know, how it connects, and what they are starting to forget.

It ships with a demonstration course that runs from algebra, calculus, statistics, signals and spectral analysis, complex analysis, tensors and control through statics and mechanics of materials, waves, optics and modern physics, heat transfer, electromagnetism, fluid mechanics and its experimental methods, similarity and potential flow, propulsion and flight mechanics, numerical analysis and computational fluid dynamics: 133 concepts in a prerequisite graph, every one with a fully authored ten-stage lesson: 762 parametric problem templates and 101 interactive instruments.

> **Demonstration content vs. capability.** The concept graph, the authored lessons, their problem templates and the coding exercises are hand-written demonstration content. Everything else (scheduling, mastery tracking, verification, paths, notes, documents, exams, the universe, the AI layer) is general machinery that works for any content. Concepts without an authored lesson can be taught by an AI-generated lesson when a model is connected; these are labelled as AI-generated in the interface.

## A tour

<table>
  <tr>
    <td width="50%"><img src="site/screenshots/today.webp" alt="The Today dashboard with a time-budgeted plan, concepts at risk of being forgotten and a review forecast."></td>
    <td width="50%"><img src="site/screenshots/universe-concept.webp" alt="A concept selected in the universe, with its mastery state, prerequisites and what it unlocks."></td>
  </tr>
  <tr>
    <td><b>Today.</b> Reviews, the next lessons on your path and targeted practice, sized to your minutes per day.</td>
    <td><b>Concept panel.</b> Every star opens onto its evidence: mastery state, next review, prerequisites and what it unlocks.</td>
  </tr>
  <tr>
    <td><img src="site/screenshots/lesson.webp" alt="A lesson on Bernoulli's equation with a ten-stage rail and rendered equations."></td>
    <td><img src="site/screenshots/lesson-sim.webp" alt="A lesson's prediction stage: the learner commits to a prediction before the Venturi simulation unlocks."></td>
  </tr>
  <tr>
    <td><b>Lessons.</b> Ten stages, from hook and intuition to a mastery check. Finishing one does not mark a concept mastered.</td>
    <td><b>Predict first.</b> Inside a lesson, a simulation's controls stay locked until you commit to a prediction.</td>
  </tr>
  <tr>
    <td><img src="site/screenshots/practice.webp" alt="A practice problem with a numeric answer, units and classified feedback."></td>
    <td><img src="site/screenshots/paths.webp" alt="A learning path toward understanding how wings generate lift."></td>
  </tr>
  <tr>
    <td><b>Verified practice.</b> Generated from a template and a seed, checked on the server; wrong answers are matched to known misconceptions.</td>
    <td><b>Paths.</b> State a goal or paste your research project. You get a lesson plan with milestones, checkpoint exams, project tasks and outside topics, scheduled against your time and downloadable.</td>
  </tr>
  <tr>
    <td><img src="site/screenshots/airfoil.webp" alt="The airfoil instrument: streamlines, pressure coefficient and lift around a Joukowski airfoil."></td>
    <td><img src="site/screenshots/exam.webp" alt="Practice exam results with a score, error types and remediation links."></td>
  </tr>
  <tr>
    <td><b>Instruments.</b> 64 simulations, each stating its model and assumptions.</td>
    <td><b>Practice exams.</b> Timed, drawn from verified templates, followed by error analysis and worked solutions.</td>
  </tr>
  <tr>
    <td><img src="site/screenshots/notes.webp" alt="A Markdown note with LaTeX, concept links, backlinks and cloze flashcards."></td>
    <td><img src="site/screenshots/library.webp" alt="An uploaded PDF in the library reader with page navigation and linked concepts."></td>
  </tr>
  <tr>
    <td><b>Notes.</b> Markdown and LaTeX with links, backlinks and history; cloze and Q/A cards join your reviews.</td>
    <td><b>Library.</b> Upload PDFs and text; search, read, ask the tutor with page citations, or build a path from a document.</td>
  </tr>
  <tr>
    <td><img src="site/screenshots/code-problem.webp" alt="An algorithm problem in the VS Code-style editor: a nested-loop answer passes every test but fails the efficiency check, which reports its measured growth rate."></td>
    <td><img src="site/screenshots/code-numpy.webp" alt="The code playground running a Jacobi solver for heat conduction in a square plate with NumPy, with the Matplotlib contour plot shown under the output."></td>
  </tr>
  <tr>
    <td><b>Coding.</b> Predict, run and fix code from a first program to interview problems, timed on growing inputs so a slow algorithm fails with its measured growth rate.</td>
    <td><b>Scientific Python.</b> NumPy, Matplotlib, SciPy, pandas, SymPy and scikit-learn run in the browser sandbox. The courses build up to finite-difference solvers, a lid-driven cavity, data analysis, symbolic maths and machine learning, and plots appear under the output.</td>
  </tr>
</table>

<sub>Screenshots show a demonstration learner profile created by scripting the app's own API (a path, some practice, a few notes, an uploaded primer and one exam). Nothing in them is mocked up. More on the <a href="https://comdex4.github.io/continuum/">showcase site</a>.</sub>

## What it does

| Area | What works today |
|---|---|
| **Knowledge universe** | A three.js galaxy of every concept: brightness is mastery, stars dim as predicted recall fades, due reviews glow amber, prerequisite lines appear on hover, your active path is drawn as a curve. Search, subject filters, keyboard control, and a plain list view at `/concepts`. |
| **Lessons** | Ten-stage lessons: hook, intuition, prediction-first simulation, worked example, guided problem, independent practice, explain-it-back, application, mastery check. Finishing a lesson does **not** mark a concept mastered. |
| **Infinite depth** | Concept links open a peek with a breadcrumb trail. Select any text to ask for a simpler, deeper, worked or intuitive explanation (AI). |
| **Practice** | Problems are generated from `(template, seed)` and checked by code: numeric answers with units and tolerance, algebraic expressions by randomized evaluation, multiple choice. Wrong answers are matched against known misconceptions and classified (unit, sign, magnitude, conceptual...). Interleaved mixed practice across concepts. |
| **Retention** | FSRS spaced scheduling per concept and per flashcard. Reviews show a *new* problem, not the one you saw before. Target retention is adjustable. |
| **Mastery** | Six states (unseen → introduced → developing → familiar → proficient → mastered) computed from evidence. Proficient needs independent correct answers, a transfer problem and a passed explanation or mastery check; mastered needs correct recall at least three days later. A failed review drops the state back. |
| **Paths** | Describe a goal in plain language, from one topic to a whole research project. Continuum picks one destination concept per part of the goal (showing which words matched), walks the prerequisite graph, and cuts the route into milestones, each with a stated goal and a checkpoint exam. Each milestone ends with a task to do on your own project, and the plan closes with an "apply it to your project" stage (a theory summary, an assumptions list, a validation case). Topics your goal needs that the catalogue doesn't teach (acronyms such as PIV or LES included) become steps you can edit and tick off. A placement diagnostic skips what you already know, the route is scheduled against your minutes per day, and the whole plan downloads as a Markdown checklist with a week-by-week schedule. Works without AI. With a provider connected, AI improves goal interpretation, can rewrite the project tasks for your specific project, and can draft a lesson for each outside topic. Those drafts are labelled as unreviewed and suggest sources to check against. |
| **Simulations** | 101 instruments across mathematics, physics, fluid dynamics, computation and aerospace: from tangent lines, Riemann sums, aliasing and Joukowski maps to beam and truss solvers, PIV interrogation windows, lifting-line wings, a phugoid, double slits and particles in a box, Venturi meters, boundary layers, converging-diverging nozzles, oblique shocks, finite-volume limiters and a pressure-projection solver. Inside a lesson each one asks for a committed prediction before its controls unlock; on its own page it is free to explore. Every instrument states its model and assumptions. |
| **Notes** | Markdown with LaTeX, `[[concept]]` and `[[note]]` links, backlinks, tags, autosave, version history with restore, `{{cloze}}` and `Q:`/`A:` flashcards that join the review queue, Markdown export. |
| **Library** | Upload PDF, Markdown or text. Text is extracted per page, chunked, indexed with BM25 and linked to concepts. Search across documents, read with page navigation and find, ask the tutor about a page with citations, or build a path to understand the document. |
| **Practice exams** | Timed exams drawn from verified templates across chosen concepts, with results, error analysis, worked solutions and remediation links. |
| **AI tutor** | Nine modes (Socratic, explain, deep dive, intuition, practice, exam coach, research, check my understanding, teach-back). Streams; sees the current lesson, your mastery and recent errors; cites document pages. |
| **Dashboard** | Today's plan (reviews, next path lessons, targeted practice) sized to your time budget; what you're likely to forget; where you're struggling and why; what you've learned; goal progress; a 14-day review forecast. |
| **Coding** | A Python track from first program to LeetCode-style problems, a Scientific Python course (NumPy, Matplotlib and SciPy for arrays, plots, linear algebra, ODE solvers and the finite-difference heat and Laplace solvers behind CFD, with a phrasebook for MATLAB users), CFD in Python (small flow solvers from upwinding, the cell Péclet number and Burgers' shocks to grid-convergence studies, pressure projection on a staggered grid and a lid-driven cavity at Re = 100), and courses on data analysis with pandas, symbolic maths with SymPy and machine learning with scikit-learn, all on data generated in the code. 69 hands-on lessons where you predict, run and fix code, 439 exercises (functions, classes, whole programs, predict-the-output, Parsons puzzles, plots checked by inspecting the figure) and a 74-problem set. Algorithm problems accept Python, JavaScript or TypeScript and are timed on growing inputs, so an O(n²) answer to an O(n) problem fails with a measured growth rate. A VS Code-style editor with autocomplete, snippets, find and replace, multiple cursors, seven themes and a playground. Code runs in a sandboxed Web Worker in your browser; the scientific packages load from the app itself the first time code imports them. |
| **AI providers** | Anthropic Claude (default, `claude-opus-5-5`), OpenAI, Google Gemini, OpenRouter and local Ollama. Bring your own key, per-task model routing, usage and cost tracking, monthly budget, response caching, streaming. |

## Quick start

Requirements: Node.js 20.9 or newer. Nothing else: the database is embedded Postgres (PGlite) stored in `.data/`.

```bash
git clone https://github.com/Comdex4/continuum.git
```

```bash
cd continuum && npm install
```

Installing also downloads NumPy, Matplotlib, SciPy, pandas, SymPy and scikit-learn for the in-browser Python sandbox (about 41 MB, checked against Pyodide's published hashes). Set `CONTINUUM_SKIP_SCI=1` to skip that; the rest of the app is unaffected.

```bash
npm run dev
```

Open http://localhost:3000. Migrations run automatically on first request.

Everything except the AI features works with no key and no account. To turn AI on, open **Settings → AI models** and paste an API key, or copy `.env.example` to `.env.local` and set one there.

> **About subscriptions.** A Claude Pro/Max, ChatGPT Plus or Gemini subscription covers those companies' own apps; it is not API access, and none of them offers a supported way for third-party apps to use your subscription. Continuum calls the provider APIs with your own key, billed per token by the provider. Typical costs are shown in Settings and in [docs/AI_PROVIDERS.md](docs/AI_PROVIDERS.md). For free local use, run [Ollama](https://ollama.com).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright; builds and serves the app on port 3100) |
| `npm run db:generate` | Generate a migration after changing `src/lib/db/schema.ts` |

## Documentation

| Document | Contents |
|---|---|
| [docs/PRODUCT.md](docs/PRODUCT.md) | Vision, users, competitive landscape, requirements, where we departed from the brief |
| [docs/RESEARCH.md](docs/RESEARCH.md) | The learning science behind each feature, with references |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, data model, engines, request flow |
| [docs/AI_PROVIDERS.md](docs/AI_PROVIDERS.md) | Providers, keys, routing, costs, caching, refusal fallbacks, privacy |
| [docs/API.md](docs/API.md) | HTTP API reference |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Visual language, tokens, components |
| [docs/CONTENT_AUTHORING.md](docs/CONTENT_AUTHORING.md) | Adding concepts, lessons, problem templates and simulations |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Running in production, Postgres, secrets, backups |
| [docs/PROJECT.md](docs/PROJECT.md) | Progress, roadmap and known limitations |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Development workflow and conventions |
| [site/](site/) | The showcase site, published to GitHub Pages. Its hero runs the app's own universe engine on the real concept graph; `npm run site:build` regenerates the bundle, the counts and the course map from the content |

## Stack

Next.js 16 (App Router) and React 19, TypeScript, Tailwind CSS 4, Drizzle ORM on PGlite or Postgres, ts-fsrs, mathjs, three.js, KaTeX, unpdf, the Anthropic and OpenAI SDKs, Vitest and Playwright.

## Licence

No licence has been chosen yet; all rights reserved by the repository owner until one is added.
