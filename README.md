# Continuum

**Endless, interconnected learning.** Continuum is a learning environment for difficult technical subjects. It takes someone with secondary-school mathematics, one verified step at a time, toward graduate-level understanding, and keeps a live map of what they know, how it connects, and what they are starting to forget.

It ships with a demonstration course that runs from algebra and calculus through fluid mechanics, aerodynamics and computational fluid dynamics: 72 concepts in a prerequisite graph, with 9 fully authored lessons, 42 parametric problem templates and 9 interactive simulations.

> **Demonstration content vs. capability.** The concept graph, the nine authored lessons and their problem templates are hand-written demonstration content. Everything else (scheduling, mastery tracking, verification, paths, notes, documents, exams, the universe, the AI layer) is general machinery that works for any content. Concepts without an authored lesson can be taught by an AI-generated lesson when a model is connected; these are labelled as AI-generated in the interface.

## What it does

| Area | What works today |
|---|---|
| **Knowledge universe** | A three.js galaxy of every concept: brightness is mastery, stars dim as predicted recall fades, due reviews glow amber, prerequisite lines appear on hover, your active path is drawn as a curve. Search, subject filters, keyboard control, and a plain list view at `/concepts`. |
| **Lessons** | Ten-stage lessons: hook, intuition, prediction-first simulation, worked example, guided problem, independent practice, explain-it-back, application, mastery check. Finishing a lesson does **not** mark a concept mastered. |
| **Infinite depth** | Concept links open a peek with a breadcrumb trail. Select any text to ask for a simpler, deeper, worked or intuitive explanation (AI). |
| **Practice** | Problems are generated from `(template, seed)` and checked by code: numeric answers with units and tolerance, algebraic expressions by randomized evaluation, multiple choice. Wrong answers are matched against known misconceptions and classified (unit, sign, magnitude, conceptual...). Interleaved mixed practice across concepts. |
| **Retention** | FSRS spaced scheduling per concept and per flashcard. Reviews show a *new* problem, not the one you saw before. Target retention is adjustable. |
| **Mastery** | Six states (unseen → introduced → developing → familiar → proficient → mastered) computed from evidence. Proficient needs independent correct answers, a transfer problem and a passed explanation or mastery check; mastered needs correct recall at least three days later. A failed review drops the state back. |
| **Paths** | Describe a goal in plain language; Continuum finds the destination concepts, walks the prerequisite graph, runs a short placement diagnostic to skip what you already know, and schedules the route against your minutes per day. Works without AI; AI improves goal interpretation. |
| **Simulations** | Nine instruments (Venturi meter, Reynolds' experiment, airfoil in potential flow, Couette shear, hydrostatic tank, kinetic gas pressure, tangent, partial-derivative slices, two-body orbit). Inside a lesson each one asks for a committed prediction before its controls unlock; on its own page it is free to explore. Every instrument states its model and assumptions. |
| **Notes** | Markdown with LaTeX, `[[concept]]` and `[[note]]` links, backlinks, tags, autosave, version history with restore, `{{cloze}}` and `Q:`/`A:` flashcards that join the review queue, Markdown export. |
| **Library** | Upload PDF, Markdown or text. Text is extracted per page, chunked, indexed with BM25 and linked to concepts. Search across documents, read with page navigation and find, ask the tutor about a page with citations, or build a path to understand the document. |
| **Practice exams** | Timed exams drawn from verified templates across chosen concepts, with results, error analysis, worked solutions and remediation links. |
| **AI tutor** | Nine modes (Socratic, explain, deep dive, intuition, practice, exam coach, research, check my understanding, teach-back). Streams; sees the current lesson, your mastery and recent errors; cites document pages. |
| **Dashboard** | Today's plan (reviews, next path lessons, targeted practice) sized to your time budget; what you're likely to forget; where you're struggling and why; what you've learned; goal progress; a 14-day review forecast. |
| **AI providers** | Anthropic Claude (default, `claude-opus-5-5`), OpenAI, Google Gemini, OpenRouter and local Ollama. Bring your own key, per-task model routing, usage and cost tracking, monthly budget, response caching, streaming. |

## Quick start

Requirements: Node.js 20.9 or newer. Nothing else: the database is embedded Postgres (PGlite) stored in `.data/`.

```bash
git clone https://github.com/Comdex4/continuum.git
```

```bash
cd continuum && npm install
```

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
| `npm run test:e2e` | End-to-end tests (Playwright; starts the dev server) |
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

## Stack

Next.js 16 (App Router) and React 19, TypeScript, Tailwind CSS 4, Drizzle ORM on PGlite or Postgres, ts-fsrs, mathjs, three.js, KaTeX, unpdf, the Anthropic and OpenAI SDKs, Vitest and Playwright.

## Licence

No licence has been chosen yet; all rights reserved by the repository owner until one is added.
