# Contributing

## Setup

```bash
npm install
```

```bash
npm run dev
```

No accounts or keys are needed. To exercise AI features, add a key in Settings or `.env.local` (see `.env.example`). Never commit keys; `.env*` files are git-ignored.

## Before you push

```bash
npm run typecheck && npm run lint && npm test
```

For UI changes, also run the end-to-end suite and look at the pages you changed in a browser:

```bash
npm run test:e2e
```

The suite builds the app and serves it on port 3100 with its own database in `.data/e2e`, so it never touches your learning data. If Playwright's own browser download isn't available, point it at an installed Chromium with `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chromium`. Set `E2E_BASE_URL` to test a server you started yourself.

## Conventions

1. **TypeScript strict**, no `any` without a comment explaining why.
2. **Engines are pure.** Code in `src/lib/learning`, `src/lib/practice`, `src/lib/documents`, `src/lib/notes` and `src/lib/universe` has no database or network access and has unit tests. Side effects live in `src/lib/server`.
3. **Server-only code** imports `"server-only"`. Client components never import from `src/lib/server` or `src/lib/ai/server.ts`.
4. **Route handlers** are thin: parse input, call a service, return JSON, all wrapped in `route()` from `src/lib/server/api.ts`.
5. **Every user-owned table has `user_id`**, and every query filters by it.
6. **Schema changes**: edit `src/lib/db/schema.ts`, run `npm run db:generate`, commit the generated migration.
7. **Design**: use the tokens and classes in [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). No rounded cards, drop shadows or gradients; amber only for "attention now".
8. **Honesty in the interface**: label AI output, demonstration content and estimates as such. Never let completing a lesson imply mastery.
9. **AI calls** go through `streamChat()` / `completeChat()` so they are routed, cached, metered and budgeted. Pick the cheapest task route that does the job.
10. **Content**: see [docs/CONTENT_AUTHORING.md](docs/CONTENT_AUTHORING.md).

## Commits and pull requests

Small, focused commits with a message that explains why. A pull request should describe the change, how you tested it, and include screenshots for UI changes. Update [docs/PROJECT.md](docs/PROJECT.md) when a feature's status changes.
