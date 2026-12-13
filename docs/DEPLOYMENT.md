# Deployment

Continuum is a standard Next.js server application. It needs Node.js 20.9+ and a database: either embedded PGlite on a persistent disk, or a Postgres server.

> **Read this first: there is no authentication yet.** Continuum currently runs as a single local user. Anyone who can reach the server can use it, read the learner's data and spend the AI budget through the stored keys. Until accounts are added (see [PROJECT.md](PROJECT.md)), deploy it only for yourself: on your own machine, on a private network, or behind an authenticating reverse proxy (Cloudflare Access, Tailscale, oauth2-proxy, HTTP basic auth).

## Option 1: one machine with embedded PGlite

Good for personal use on a home server or small VM.

```bash
npm ci
```

```bash
npm run build
```

```bash
CONTINUUM_SECRET="$(openssl rand -base64 32)" PORT=3000 npm start
```

Data lives in `.data/pglite` (override with `PGLITE_DIR`). Keep the same `CONTINUUM_SECRET` across restarts, or stored API keys can no longer be decrypted (they would need to be re-entered). PGlite is single-process: run one server instance.

**Backups.** Stop the server and copy `.data/`, or use **Settings → Your data → Export** for a JSON snapshot of the learner's data.

## Option 2: Postgres

For a managed database (Supabase, Neon, RDS, Cloud SQL) or `docker-compose.yml` locally:

```bash
docker compose up -d
```

```bash
DATABASE_URL=postgres://continuum:continuum@localhost:5432/continuum CONTINUUM_SECRET=... npm start
```

Migrations in `drizzle/` are applied automatically on the first request. With Postgres the app is stateless apart from the database, so it can run on any Node host (Fly.io, Render, Railway, a container platform, or Vercel). In production `CONTINUUM_SECRET` is required when `DATABASE_URL` is set; the server refuses to store keys without it.

### Notes for serverless hosts

1. Use `DATABASE_URL`; PGlite needs a persistent local disk.
2. Uploaded documents are stored as extracted text in the database, so no object storage is needed. The upload limit is 25 MB (`MAX_UPLOAD_BYTES` in `src/lib/server/documents.ts`); serverless platforms often cap request bodies at a few megabytes.
3. Tutor responses stream for up to a minute or two on long answers; raise the function timeout if your host's default is short.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `CONTINUUM_SECRET` | In production | Encrypts stored API keys. 32+ random bytes, base64. |
| `DATABASE_URL` | No | Postgres connection string. Unset: PGlite. |
| `PGLITE_DIR` | No | PGlite data directory (default `.data/pglite`). |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` | No | Server-wide provider keys, used when no key is stored in Settings. |
| `OLLAMA_BASE_URL` | No | Ollama endpoint if not the default. |
| `PORT` | No | Listening port for `npm start`. |

Never commit real values; `.env*` files other than `.env.example` are ignored by git.

## Upgrading

Pull, `npm ci`, `npm run build`, restart. New migrations apply on the first request. Authored content is code, so content updates arrive with the release and need no data migration.

## Operations

1. **Health**: `GET /api/state` returns 200 when the app and database are up.
2. **Logs**: server errors are written to stdout. AI request metadata (never content) is in the `ai_usage` table.
3. **Costs**: set a monthly AI limit in Settings, and a spending limit in each provider's console as a second line of defence.
