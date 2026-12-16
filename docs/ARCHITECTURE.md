# Architecture

Continuum is a single Next.js application. The browser renders React pages; server components and route handlers talk to Postgres through Drizzle; the learning engines are plain TypeScript modules shared by both sides. There is no separate backend service, and nothing runs that the app cannot run on a laptop.

```
┌──────────────────────── Browser ────────────────────────┐
│  Pages (React 19)    three.js universe    Simulations    │
│  Lesson player · Practice · Review · Notes · Library     │
│  Tutor panel (streams NDJSON)                            │
└──────────────┬──────────────────────────────▲────────────┘
               │ fetch /api/*                 │ server-rendered HTML
┌──────────────▼──────────────────────────────┴────────────┐
│  Next.js server (App Router)                              │
│  Route handlers  → lib/server/* services                  │
│  Server pages    → lib/server/* services                  │
│                                                           │
│  Engines (pure TS, unit-tested)                           │
│   learning/fsrs · learning/mastery · learning/curriculum  │
│   practice/generate · practice/verify · documents/text    │
│   notes/parse · universe/layout                           │
│                                                           │
│  AI layer: ai/providers (catalogue, pricing)              │
│            ai/server (routing, streaming, cache, metering)│
└──────────────┬──────────────────────────────┬────────────┘
               │ Drizzle                      │ HTTPS (user's key)
        ┌──────▼──────┐               ┌───────▼────────────────────┐
        │ PGlite or   │               │ Anthropic · OpenAI · Gemini │
        │ Postgres    │               │ OpenRouter · Ollama (local) │
        └─────────────┘               └─────────────────────────────┘
```

## Directory map

| Path | Contents |
|---|---|
| `src/content/` | The demonstration curriculum: `graph.ts` (subjects, courses, 72 concepts with prerequisites), `lessons/*.ts` (authored lessons and problem templates), `types.ts` (the content model) |
| `src/lib/learning/` | `fsrs.ts` (ts-fsrs wrapper), `mastery.ts` (evidence → mastery state), `curriculum.ts` (prerequisite closure, topological ordering, path planning, scheduling) |
| `src/lib/practice/` | `rng.ts` (seeded PRNG), `generate.ts` (template instantiation and selection), `verify.ts` (numeric, unit, expression, choice checking and misconception matching), `payload.ts` (strips answers before sending to the client) |
| `src/lib/documents/` | Text extraction, page chunking, BM25 search, concept linking |
| `src/lib/notes/` | Note parsing: links, tags, cloze and Q/A cards, Markdown rendering helpers |
| `src/lib/universe/` | Deterministic 3D layout of the concept graph |
| `src/lib/ai/` | Provider catalogue, pricing, default routes (`providers.ts`, client-safe); request routing, streaming, caching, budget, usage logging (`server.ts`, server-only) |
| `src/lib/server/` | Domain services: progress, notes, documents, paths, AI features (tutor, explain, grade, plan, lesson generation), user and settings, secret encryption, the route wrapper |
| `src/lib/db/` | Drizzle schema and the client (PGlite or node-postgres, migrations on first use) |
| `src/app/` | Pages and `/api` route handlers |
| `src/components/` | UI, grouped by area; `shell/` holds the app frame, command palette, tutor panel, concept peek and selection menu |
| `drizzle/` | SQL migrations |
| `tests/unit/`, `tests/e2e/` | Vitest and Playwright suites |

## Data model

Every user-owned row carries `user_id`. Local mode uses a single user, `local`, created on first request (`lib/server/user.ts`). Adding authentication means replacing `currentUserId()`; no table changes are needed.

| Table | Purpose |
|---|---|
| `users` | Id, name, `settings` JSON (retention target, minutes per day, explanation level, AI routes and budget) |
| `concept_progress` | Per user and concept: FSRS card, lesson started/completed, tested-out flag, cached mastery state |
| `attempts` | Every answer: template, seed, correctness, hints used, time, confidence, error type, context (lesson, practice, review, exam, diagnostic...) |
| `review_logs` | FSRS review history |
| `learning_paths` | Goal text, target concepts, ordered route, tested-out concepts, schedule, status |
| `notes`, `note_versions` | Markdown notes with parsed links and tags; version snapshots |
| `flashcards` | Cards extracted from notes, each with its own FSRS card |
| `documents`, `document_chunks` | Uploaded files, extracted pages, chunks with BM25 term data and linked concepts |
| `tutor_threads`, `tutor_messages` | Tutor conversations with their context |
| `ai_credentials` | Encrypted API keys and base URLs per provider |
| `ai_usage` | One row per AI request: provider, model, task, tokens, estimated cost, cache hit |
| `ai_cache` | Cached AI responses keyed by a hash of provider, model and request |
| `generated_content` | AI-generated lessons, stored so they are generated once |
| `activity` | Time-on-task events for the dashboard |
| `exams` | Exam definitions, answers and results |

Authored content (concepts, lessons, templates) is **code, not data**: templates need functions for parameter generation, solutions and misconceptions, and keeping them in TypeScript gives type checking and tests. The database stores only learner state and user content, so content updates ship as code without migrations.

## Engines

### Practice and verification

A problem template has a `generate(rng)` function. Given a seed, it produces the prompt, an answer specification, hints, a worked solution and a list of misconceptions. The pair `(templateId, seed)` reproduces the exact problem, so the server never needs to store generated problems and the client never receives the answer: `/api/problems/next` sends a stripped payload, and `/api/attempts` regenerates the instance server-side to check the submission.

`verify.ts` checks:

1. **Numeric** answers parsed with mathjs, including units (`2.5 kPa` against a canonical value in `Pa`), with relative and absolute tolerance. A correct magnitude with incompatible units is reported as a unit error.
2. **Expressions** by evaluating learner and canonical expressions at random points in a stated domain (optionally up to an additive constant).
3. **Choices** by index, with per-option feedback and error type.

A wrong answer is compared with each misconception's predicted value; a match gives targeted feedback and an error type. Otherwise heuristics detect sign errors, powers of ten (magnitude) and rounding.

Selection (`selectProblem`) targets a difficulty from recent accuracy, avoids recently seen templates, and withholds transfer problems until accuracy is reasonable.

### Mastery

`mastery.ts` derives a state from the evidence rather than storing a counter. Rules, in order:

| State | Requires |
|---|---|
| introduced | lesson started or any attempt |
| developing | 2 correct answers or lesson completed |
| familiar | 3 independent correct with ≥ 60% recent accuracy, or tested out in placement |
| proficient | 4 independent correct, ≥ 75% weighted accuracy, a correct transfer problem when one exists, and a passed explanation (AI-graded ≥ 0.6) or lesson mastery check |
| mastered | proficient, plus a correct unaided answer at least 3 days later |

Independent means no hints and not inside a guided stage. A failed review drops proficient or mastered back to familiar. Recent accuracy, hint rate, timing, error counts and confidence calibration are computed alongside.

### Memory (FSRS)

Each concept and each flashcard has an FSRS card (`ts-fsrs`). Review outcomes map to FSRS ratings from correctness, hints and time. Retrievability (predicted recall now) drives the universe's dimming, the "likely to forget" list and the review order. The learner's target retention (default 0.9) sets intervals.

### Curriculum and paths

`curriculum.ts` computes the prerequisite closure of target concepts, orders it topologically (ties broken by course order and level), removes concepts already familiar or tested out, estimates time from per-concept minutes, and lays the route over calendar days at the learner's minutes per day. Goal interpretation first matches keywords against the graph; with AI available, the `plan` task maps the goal to concept ids with a rationale. The placement diagnostic asks one question per frontier concept and prunes prerequisites of concepts answered correctly.

### Documents

PDFs are extracted per page with unpdf; Markdown and text become pages by length. Pages are split into paragraph-sized chunks, tokenised and indexed for BM25. Chunks are linked to concepts by keyword match. The tutor's `document` context retrieves the top chunks for a question and cites them as `[p. N]`.

### Universe

`universe/layout.ts` assigns each subject an angular sector and each course a cluster, then places concepts by depth in the prerequisite graph (foundations near the core) with golden-angle spacing. The layout is deterministic and tested for separation. `components/universe/engine.ts` renders it with three.js: a point-sprite shader for stars, line segments for prerequisites, a shader black hole and dust, DOM labels, and screen-space picking.

## AI layer

All AI calls go through `streamChat()` in `lib/ai/server.ts`:

1. **Route**: the learner's route for the task, else Claude `claude-opus-5-5`, else any configured provider. Each task has its own effort level and output limit.
2. **Cache**: deterministic requests (explanations, generated lessons) are keyed and served from `ai_cache` at no cost.
3. **Budget**: if this month's estimated spend has reached the learner's limit, the request is refused with HTTP 402.
4. **Stream**: Anthropic via `@anthropic-ai/sdk` (system prompt marked for prompt caching; server-side refusal fallbacks on Claude 5 models); others via the OpenAI-compatible API.
5. **Meter**: tokens and estimated cost are written to `ai_usage`.

Responses stream to the browser as NDJSON (`{"type":"text"}`, `{"type":"done"}`, `{"type":"error"}`). See [AI_PROVIDERS.md](AI_PROVIDERS.md).

## Request flow example: answering a practice problem

1. `PracticeSession` posts `{ conceptId: "bernoulli" }` to `/api/problems/next`. The server picks a template and seed and returns the prompt, hints count and answer type, not the answer.
2. The learner submits. `/api/attempts` regenerates the instance from `(templateId, seed)`, verifies, classifies any error, inserts an `attempts` row, updates the FSRS card and recomputes mastery, and returns feedback, the worked solution and the new state.
3. The universe and dashboard read the same tables on their next render.

## Security

API keys are encrypted with AES-256-GCM using `CONTINUUM_SECRET` (or a generated local secret) and are never returned to the browser; the UI sees only the last four characters. Answers are verified server-side. Uploaded documents are parsed as text only. User-written code runs only in the browser, in a dedicated Web Worker per language (Pyodide for Python; plain JavaScript, and TypeScript after sucrase strips types). Workers have network APIs removed, run under a wall-clock limit and are terminated and recreated when it is exceeded. The Python worker's `fetch` is replaced by a gate rather than removed: it only ever allows GET requests for the files of NumPy, Matplotlib, SciPy and their dependencies, listed from Pyodide's lock file and served from the app's own origin, and only while the worker is loading the packages that the code about to run imports (`prepare`, before the time limit starts). Learner code that calls `fetch` gets the same error as before. `scripts/copy-runtimes.mjs` downloads those wheels at install time and checks each against the lock file's SHA-256. Tests, the timing (complexity) check and grading also run client-side; see `src/lib/code/`. The timing check keeps the fastest of up to three calls at each input size and fits the growth exponent; because noise only ever adds time, a narrow failure is measured once more and the faster time at each size is kept, while clearly slow code is not re-run.
