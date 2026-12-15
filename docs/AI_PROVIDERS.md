# AI providers, keys and costs

Continuum's core does not need AI. Lessons, problems, verification, scheduling, mastery, paths (via graph search), notes, flashcards, documents and exams all work offline. AI adds:

| Task | Used for | Default model · effort |
|---|---|---|
| `tutor` | The tutor panel, in nine modes | `claude-opus-5-5` · medium |
| `explain` | Explain-this on selected text, concept peeks | `claude-opus-5-5` · low |
| `generate` | Lessons for concepts with no authored lesson | `claude-opus-5-5` · high |
| `grade` | Marking written explanations against key ideas | `claude-opus-5-5` · low |
| `plan` | Interpreting a natural-language goal | `claude-opus-5-5` · medium |
| `document` | Questions about uploaded documents, with page citations | `claude-opus-5-5` · medium |

Each task can be routed to a different provider and model in **Settings → Routing**.

## Subscriptions are not API access

A Claude Pro or Max plan, ChatGPT Plus or Pro, or a Gemini subscription pays for those companies' own apps. None of them includes API credentials usable by other software, and none offers a supported way to sign in to a third-party app with your subscription. Continuum therefore uses **API keys**, which are billed per token to the account that owns the key. Continuum itself charges nothing.

## Supported providers

| Provider | Key from | Notes |
|---|---|---|
| Anthropic Claude (default) | Claude Platform console, *Settings → API keys* | Native SDK. Prompt caching on the system prompt; effort control and server-side refusal fallbacks on Claude 5 models. |
| OpenAI | OpenAI Platform, *API keys* | Enter the model id you want to use. |
| Google Gemini | Google AI Studio | Through Gemini's OpenAI-compatible endpoint. |
| OpenRouter | openrouter.ai | One key for many vendors' models. |
| Ollama | none | Free and private, on your own machine. Set the base URL if not `http://localhost:11434/v1`. Quality depends on the model. |

Keys can be pasted in **Settings → AI models** (stored encrypted) or set as environment variables (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `OLLAMA_BASE_URL`). A stored key takes precedence over the environment. **Test** sends a one-line request to confirm the key and model work.

If you connect only a non-Claude provider, choose its model under **Routing → Use one model for every task**.

## Routing and fallback

For each request Continuum tries, in order: your route for that task; Claude with the default model; then any other configured provider with a model you have chosen for it. If none is configured, AI features show a short explanation and a link to Settings instead of failing silently.

**Refusal fallbacks.** On Claude 5 models (`claude-opus-5-5`, `claude-opus-5`, `claude-sonnet-5-5`, `claude-fable-5*`) requests are sent with the `server-side-fallback-2026-07-01` beta and `fallbacks: "default"`. If the model's safety classifier declines a request, Anthropic retries it on a fallback model server-side instead of returning a refusal. This is on by default; remove the two parameters in `streamAnthropic()` (`src/lib/ai/server.ts`) to disable it.

## What it costs

Prices are per million tokens (input / output), from the provider's list prices:

| Model | Input | Output |
|---|---|---|
| `claude-opus-5-5` (default) | $4 | $20 |
| `claude-sonnet-5-5` | $2 | $10 |
| `claude-haiku-5-5` | $0.10 | $0.50 |
| `claude-fable-5-2` | $8 | $40 |

Typical actions on the default model (estimates; actual usage depends on context length and reasoning):

| Action | ≈ Tokens in / out | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|---|
| Explain a selection | 1.5k / 0.5k | $0.016 | $0.008 | $0.0004 |
| One tutor turn | 3.5k / 0.7k | $0.028 | $0.014 | $0.0007 |
| Grade a written explanation | 1.2k / 0.25k | $0.010 | $0.005 | $0.0002 |
| Interpret a goal | 2.5k / 0.4k | $0.018 | $0.009 | $0.0004 |
| Generate a full lesson | 3k / 7k | $0.15 | $0.08 | $0.004 |

A study session with ten tutor turns and a few explanations typically costs well under a dollar on Opus 5.5. Generated lessons are cached, so each concept's lesson is paid for once.

### What a subscription's worth of API usage buys

Claude Pro, ChatGPT Plus and Google AI Pro each cost about $20 a month in the US (December 2026: Claude Pro $20, or $17 a month billed yearly; ChatGPT Plus $20; Google AI Pro $19.99). None of them includes API access, so none can power Continuum. For comparison, here is roughly what the same $20 a month buys as API usage, at list prices and without prompt caching. A "study session" here means 10 tutor turns, 5 explanations and 2 graded answers.

| $20 a month buys about | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|
| Study sessions (≈ $0.38 / $0.19 / $0.01 each) | 52 | 105 | 2,100 |
| Tutor turns | 714 | 1,428 | 29,000 |
| Explanations of a selection | 1,250 | 2,500 | 50,000 |
| Full generated lessons | 131 | 263 | 5,260 |

Each row assumes the whole budget goes to that one action. Settings → Costs & budget shows the same table live: pick a plan or enter any amount, and add another vendor's model by entering its per-million-token prices. OpenAI and Gemini prices are not built in because they change often; check the vendor's pricing page. Everything that is not AI (lessons, coding exercises, practice, review, exams) costs nothing.

### Controlling spend

1. **Monthly limit** (Settings → Costs & budget). When the month's estimated spend reaches it, AI requests are refused with a clear message until you raise it.
2. **Routing** cheaper models to high-volume tasks, such as Haiku 5.5 for `explain` and `grade`.
3. **Caching**: identical explanation and generation requests are served from the local cache for free; the tutor's system prompt uses Anthropic prompt caching.
4. **Ollama** for zero-cost local use.

Usage is recorded per request (provider, model, task, tokens, estimated cost, cache hit) and summarised in Settings. Costs for models without a known price (other vendors' models, OpenRouter, custom ids) are recorded as tokens only and count as $0 toward the budget; set a limit in the provider's own console as well.

## Privacy

Requests go directly from your Continuum server to the provider you configured, under that provider's data policy. What is sent: the task's instructions, the relevant lesson or concept text, your recent performance summary for that concept, your message, up to two of your own notes linked to the concept being discussed (the first 1,200 characters of each, so the tutor can build on or gently correct them), and for document questions the retrieved excerpts. Keys never leave the server and are encrypted at rest.

## Adding a provider

Providers that speak the OpenAI chat-completions API need only an entry in `PROVIDERS` (`src/lib/ai/providers.ts`) with a default base URL, an environment variable name and a note. Providers with their own API need a streaming function alongside `streamAnthropic()` and `streamOpenAICompatible()` that yields text events and returns token usage. Add prices to `PRICING` so costs are tracked.
