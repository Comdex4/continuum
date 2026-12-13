# HTTP API

All endpoints live under `/api`, accept and return JSON unless noted, and act for the current user (the single local user in local mode). They are the same endpoints the interface uses; there is no separate public API yet, so treat them as internal and unversioned.

**Errors** are `{ "error": string, "code"?: string }` with status 400 (bad input), 404 (not found), 402 (`code: "budget"`, monthly AI limit reached) or 409 (`code: "ai_unavailable"`, no AI provider configured) from non-streaming endpoints.

**Streaming** endpoints return `application/x-ndjson`, one JSON object per line:

```
{"type":"text","text":"Bernoulli's principle says"}
{"type":"text","text":" that along a streamline..."}
{"type":"done","provider":"anthropic","model":"claude-opus-5-5","fromCache":false,"costUsd":0.021}
```

or `{"type":"error","message":"..."}`. Streaming endpoints always answer 200 once the request is valid; a missing provider, a reached budget or a provider failure arrives as an `error` line. The text events concatenate to Markdown with `$…$` math.

**Learner responses** (`LearnerResponse`) are one of `{type:"numeric", text}` (units allowed, e.g. `"2.4 kPa"`), `{type:"expression", text}` (mathjs syntax), `{type:"choice", index}`, `{type:"free", text}`.

## Shell and search

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/state` | Header counts: concepts due, flashcards due, whether AI is available |
| GET | `/api/search?q=` | Command-palette search over concepts, notes and documents |
| GET | `/api/concepts/:id` | Concept, prerequisites, dependents, lesson availability, the learner's progress |

## Lessons and practice

| Method | Path | Body | Purpose |
|---|---|---|---|
| POST | `/api/lesson/:conceptId` | `{stage?, completed?, elapsedMs?}` | Record lesson progress. Completion makes a concept *developing*, never *mastered*. |
| POST | `/api/problems/next` | `{conceptId, preferKinds?, templateId?}` | Next problem for the learner: `{templateId, seed, conceptId, kind, difficulty, prompt, answerType, answerLabel, unit, variables, options, hints}`, or `{none: true}` if the concept has no templates. The answer and solution are not included. |
| POST | `/api/attempts` | `{templateId, seed, response, context, hintsUsed?, timeMs?, confidence?, reveal?}` | Verify an answer server-side. Returns `{result: {correct, feedback, errorType, ...}, solution, hints, progress}`. `context` is one of `lesson-check`, `lesson-guided`, `lesson-independent`, `lesson-mastery`, `practice`, `review`, `exam`, `diagnostic` (`recall` and `teachback` are used by `/api/grade`). |
| POST | `/api/evidence` | `{conceptId, context, correct, score, confidence?, response?}` | Record non-template evidence, such as an inline check |
| POST | `/api/grade` | `{conceptId, context, prompt, keyIdeas, modelAnswer, response, selfScore?, confidence?}` | Grade a written explanation: AI rubric grading if available, else the learner's self-score (weighted as weaker evidence) |

## Review

| Method | Path | Body | Purpose |
|---|---|---|---|
| POST | `/api/review/next` | `{skip?: string[]}` | Most at-risk due concept and a fresh problem (or a check question / recall prompt when it has no templates) |
| POST | `/api/review/grade` | `{conceptId, optionIndex? , selfRating?}` | Grade a check question or self-rated recall |
| POST | `/api/flashcards/:id` | `{rating: 1-4}` | Review a flashcard (Again, Hard, Good, Easy) |

## Paths

| Method | Path | Body | Purpose |
|---|---|---|---|
| POST | `/api/plan-goal` | `{goal, useAi?}` | Interpret a goal: `{targets, rationale, plannedBy: "graph"|"ai"}` |
| POST | `/api/paths/preview` | `{goal, targets?, minutesPerDay?, deadline?}` | Ordered route, time estimate and schedule without saving |
| GET / POST | `/api/paths` | `{goal, targets, minutesPerDay, deadline?, plannedBy, rationale?}` | List or create paths. A new path becomes active. |
| GET / PATCH | `/api/paths/:id` | `{status: "active"|"paused"|"archived"}` | Path detail with live progress; change status |
| GET / POST | `/api/paths/:id/diagnostic` | `{conceptId, templateId?, seed?, response?, optionIndex?, skip?}` | Placement: next question, then submit an answer or "don't know yet". Correct answers test out the concept and its prerequisites. |

## Exams

| Method | Path | Body | Purpose |
|---|---|---|---|
| GET / POST | `/api/exams` | `{conceptIds, count?, minutes?, title?}` | List exams; create one from auto-markable templates |
| GET / POST | `/api/exams/:id` | `{responses: (LearnerResponse|null)[], elapsedMs?}` | Fetch questions (no answers); submit and receive the marked result with solutions |

## Notes and flashcards

| Method | Path | Body | Purpose |
|---|---|---|---|
| GET / POST | `/api/notes` | `{title, body, folder?, source?, conceptIds?}` | List notes; create one |
| GET / PUT / DELETE | `/api/notes/:id` | `{title, body, folder?, conceptIds?}` | Read with backlinks and cards; save (snapshots a version, re-extracts links and flashcards); delete |
| GET | `/api/notes/:id/versions` | | Version history |
| GET | `/api/notes/export` | | All notes as one Markdown file (download) |

## Documents

| Method | Path | Body | Purpose |
|---|---|---|---|
| GET / POST | `/api/documents` | multipart `file` | List documents; upload a PDF, `.md` or `.txt` (extracts, chunks, indexes, links concepts) |
| GET / DELETE | `/api/documents/:id` | | Document with pages and linked concepts; delete |
| GET | `/api/documents/search?q=&doc=` | | BM25 search across all documents or one |

## AI

| Method | Path | Body | Purpose |
|---|---|---|---|
| POST | `/api/tutor` | `{mode, message, threadId?, conceptId?, documentId?, selection?}` | **Streams.** A tutor turn. Modes: `socratic`, `explain`, `deep`, `intuition`, `practice`, `exam`, `research`, `check`, `teachback`. An early `{"type":"notice","text":"thread:N"}` line gives the thread id. |
| GET | `/api/tutor/threads?concept=` | | Tutor threads, optionally for one concept |
| GET | `/api/tutor/threads/:id` | | Messages in a thread |
| POST | `/api/explain` | `{action, selection, conceptId?, context?}` | **Streams.** Explain selected text. Actions: `explain`, `simpler`, `deeper`, `derive`, `visual`, `analogy`, `why`, `origin`, `prereqs`, `example`. Cached. |
| GET / POST | `/api/ai/lesson/:conceptId` | | Read (`{none: true}` if absent), or generate and store, an AI lesson for a concept with no authored lesson. Generated lessons are labelled as AI-generated in the interface. |
| GET | `/api/ai/status` | | Provider configuration summary |
| POST | `/api/ai/test` | `{provider, model}` | One tiny request to check a key and model: `{ok, message, latencyMs}` |

## Settings and data

| Method | Path | Body | Purpose |
|---|---|---|---|
| GET / PUT | `/api/settings` | partial `UserSettings` | `desiredRetention` (0.70–0.97), `minutesPerDay`, `explanationLevel` (`simpler`/`standard`/`rigorous`), `confidenceRatings`, `ai.routes`, `ai.monthlyBudgetUsd` |
| POST / DELETE | `/api/settings/keys` | `{provider, apiKey?, baseUrl?}` / `?provider=` | Store (encrypted) or remove provider credentials. Returns provider status with only the key's last four characters. |
| GET | `/api/usage` | | This month's AI cost, requests, cache hits, breakdown by task and model, recent requests |
| GET | `/api/export` | | Everything the user owns as JSON (keys excluded) |
| POST | `/api/reset` | `{scope: "progress"|"everything"}` | Erase learning progress, or all user data including notes, documents and keys |
