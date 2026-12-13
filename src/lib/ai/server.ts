import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { and, eq, gte, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import { decrypt, sha256 } from "@/lib/server/secret";
import { getSettings } from "@/lib/server/user";
import { DEFAULT_ROUTES, estimateCost, PROVIDER_BY_ID, PROVIDERS, type AiTask, type ProviderId } from "./providers";

/**
 * Provider-agnostic AI access: credential resolution (env or encrypted BYOK),
 * per-task model routing, streaming, response caching, usage metering and
 * monthly spending limits.
 */

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  task: AiTask;
  system: string;
  messages: ChatMessage[];
  /** If set, identical requests are served from the cache (no new tokens). */
  cacheKey?: string;
  maxTokens?: number;
}

export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "notice"; text: string }
  | { type: "done"; provider: string; model: string; fromCache: boolean; costUsd: number | null };

export class AiUnavailableError extends Error {
  constructor(message = "No AI provider is configured. Add an API key in Settings, or run Ollama locally.") {
    super(message);
  }
}

export class BudgetExceededError extends Error {}

interface Resolved {
  provider: ProviderId;
  model: string;
  apiKey?: string;
  baseUrl?: string;
  effort: "low" | "medium" | "high";
  maxTokens: number;
}

/** Which providers have credentials, without revealing them. */
export async function providerStatus(userId: string) {
  const db = await getDb();
  const stored = await db.select().from(schema.aiCredentials).where(eq(schema.aiCredentials.userId, userId));
  return PROVIDERS.map((p) => {
    const s = stored.find((c) => c.provider === p.id);
    const fromEnv = !!(p.envKey && process.env[p.envKey]) || !!(p.envBaseUrl && process.env[p.envBaseUrl]);
    return {
      id: p.id,
      configured: !!s || fromEnv,
      source: s ? ("stored" as const) : fromEnv ? ("env" as const) : null,
      hint: s?.hint ?? null,
      baseUrl: s?.baseUrl ?? null,
    };
  });
}

async function credentialsFor(userId: string, provider: ProviderId): Promise<{ apiKey?: string; baseUrl?: string } | null> {
  const info = PROVIDER_BY_ID[provider];
  const db = await getDb();
  const [stored] = await db
    .select()
    .from(schema.aiCredentials)
    .where(and(eq(schema.aiCredentials.userId, userId), eq(schema.aiCredentials.provider, provider)));
  if (stored) {
    return { apiKey: stored.encryptedKey ? decrypt(stored.encryptedKey) : undefined, baseUrl: stored.baseUrl ?? info.defaultBaseUrl };
  }
  const envKey = info.envKey ? process.env[info.envKey] : undefined;
  const envBase = info.envBaseUrl ? process.env[info.envBaseUrl] : undefined;
  if (envKey) return { apiKey: envKey, baseUrl: info.defaultBaseUrl };
  if (envBase) return { baseUrl: envBase };
  return null;
}

export async function resolveRoute(userId: string, task: AiTask): Promise<Resolved> {
  const settings = await getSettings(userId);
  const route = settings.ai?.routes?.[task];
  const defaults = DEFAULT_ROUTES[task];
  // Preferred route first, then Anthropic, then anything configured.
  const order: { provider: ProviderId; model: string }[] = [];
  if (route) order.push({ provider: route.provider as ProviderId, model: route.model });
  order.push({ provider: "anthropic", model: defaults.model });
  for (const p of PROVIDERS) {
    // A model the learner already chose for this provider elsewhere, else the provider's suggested default.
    const chosen = settings.ai?.routes && Object.values(settings.ai.routes).find((r) => r?.provider === p.id)?.model;
    const fallbackModel = chosen || p.modelExamples[0];
    if (fallbackModel) order.push({ provider: p.id, model: fallbackModel });
  }
  for (const o of order) {
    const creds = await credentialsFor(userId, o.provider);
    if (creds && o.model) {
      return { provider: o.provider, model: o.model, ...creds, effort: defaults.effort, maxTokens: defaults.maxTokens };
    }
  }
  throw new AiUnavailableError();
}

export async function isAiAvailable(userId: string): Promise<boolean> {
  try {
    await resolveRoute(userId, "tutor");
    return true;
  } catch {
    return false;
  }
}

async function monthSpend(userId: string): Promise<number> {
  const db = await getDb();
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${schema.aiUsage.costUsd}), 0)` })
    .from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.userId, userId), gte(schema.aiUsage.createdAt, start)));
  return Number(row?.total ?? 0);
}

/** Claude 5-generation models accept `effort` and server-side refusal fallbacks. */
function supportsEffort(model: string) {
  return /^claude-(opus|sonnet|haiku|fable|mythos)-5/.test(model);
}
function supportsFallback(model: string) {
  return /^claude-(opus-5|sonnet-5-5|fable-5)/.test(model);
}

async function* streamAnthropic(r: Resolved, req: ChatRequest): AsyncGenerator<StreamEvent, { input: number; output: number; cached: number; model: string }> {
  const client = new Anthropic({ apiKey: r.apiKey });
  const params: Anthropic.Beta.MessageCreateParams = {
    model: r.model,
    max_tokens: req.maxTokens ?? r.maxTokens,
    // A stable system prompt is cached, so repeated tutor turns re-use it cheaply.
    system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
    messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
  };
  if (supportsEffort(r.model)) params.output_config = { effort: r.effort };
  if (supportsFallback(r.model)) {
    params.betas = ["server-side-fallback-2026-07-01"];
    params.fallbacks = "default";
  }
  const stream = client.beta.messages.stream(params);
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield { type: "text", text: event.delta.text };
    }
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") {
    yield { type: "notice", text: "The model declined to continue this response." };
  } else if (final.stop_reason === "max_tokens") {
    yield { type: "notice", text: "The response reached its length limit." };
  }
  const u = final.usage;
  const cached = u.cache_read_input_tokens ?? 0;
  const input = (u.input_tokens ?? 0) + cached + (u.cache_creation_input_tokens ?? 0);
  return { input, output: u.output_tokens ?? 0, cached, model: final.model ?? r.model };
}

async function* streamOpenAICompatible(r: Resolved, req: ChatRequest): AsyncGenerator<StreamEvent, { input: number; output: number; cached: number; model: string }> {
  const client = new OpenAI({ apiKey: r.apiKey ?? "ollama", baseURL: r.baseUrl });
  const maxTokens = req.maxTokens ?? r.maxTokens;
  const stream = await client.chat.completions.create({
    model: r.model,
    stream: true,
    stream_options: { include_usage: true },
    ...(r.provider === "openai" ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens }),
    messages: [{ role: "system", content: req.system }, ...req.messages],
  });
  let input = 0;
  let output = 0;
  for await (const chunk of stream) {
    const text = chunk.choices?.[0]?.delta?.content;
    if (text) yield { type: "text", text };
    if (chunk.usage) {
      input = chunk.usage.prompt_tokens ?? 0;
      output = chunk.usage.completion_tokens ?? 0;
    }
  }
  return { input, output, cached: 0, model: r.model };
}

/**
 * Stream a completion. Handles caching, budget enforcement and usage logging.
 * Throws AiUnavailableError / BudgetExceededError before any output.
 */
export async function* streamChat(userId: string, req: ChatRequest): AsyncGenerator<StreamEvent> {
  const db = await getDb();
  const r = await resolveRoute(userId, req.task);
  const key = req.cacheKey ? sha256(`${r.provider}|${r.model}|${req.cacheKey}`) : null;

  if (key) {
    const [hit] = await db.select().from(schema.aiCache).where(eq(schema.aiCache.key, key));
    if (hit) {
      yield { type: "text", text: hit.response };
      await db.insert(schema.aiUsage).values({ userId, provider: r.provider, model: r.model, task: req.task, fromCache: true });
      yield { type: "done", provider: r.provider, model: r.model, fromCache: true, costUsd: 0 };
      return;
    }
  }

  const settings = await getSettings(userId);
  const budget = settings.ai?.monthlyBudgetUsd;
  if (budget !== undefined && budget > 0 && (await monthSpend(userId)) >= budget) {
    throw new BudgetExceededError(`Monthly AI budget of $${budget.toFixed(2)} reached. Raise it in Settings to continue.`);
  }

  const gen = r.provider === "anthropic" ? streamAnthropic(r, req) : streamOpenAICompatible(r, req);
  let full = "";
  let usage = { input: 0, output: 0, cached: 0, model: r.model };
  while (true) {
    const step = await gen.next();
    if (step.done) {
      usage = step.value;
      break;
    }
    if (step.value.type === "text") full += step.value.text;
    yield step.value;
  }
  const costUsd = r.provider === "ollama" ? 0 : estimateCost(usage.model, usage.input, usage.output, usage.cached);
  await db.insert(schema.aiUsage).values({
    userId,
    provider: r.provider,
    model: usage.model,
    task: req.task,
    inputTokens: usage.input,
    outputTokens: usage.output,
    cachedInputTokens: usage.cached,
    costUsd: costUsd ?? 0,
  });
  if (key && full.trim()) {
    await db.insert(schema.aiCache).values({ key, provider: r.provider, model: r.model, response: full }).onConflictDoNothing();
  }
  yield { type: "done", provider: r.provider, model: usage.model, fromCache: false, costUsd };
}

/** Non-streaming convenience wrapper. */
export async function completeChat(userId: string, req: ChatRequest): Promise<{ text: string; model: string; provider: string }> {
  let text = "";
  let model = "";
  let provider = "";
  for await (const ev of streamChat(userId, req)) {
    if (ev.type === "text") text += ev.text;
    if (ev.type === "done") {
      model = ev.model;
      provider = ev.provider;
    }
  }
  return { text, model, provider };
}

/** Extract the first JSON object/array from model output. */
export function extractJson<T>(text: string): T | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[[{]/);
  if (start < 0) return null;
  for (let end = candidate.length; end > start; end--) {
    const ch = candidate[end - 1];
    if (ch !== "}" && ch !== "]") continue;
    try {
      return JSON.parse(candidate.slice(start, end)) as T;
    } catch {
      /* keep shrinking */
    }
  }
  return null;
}

/** Turn a StreamEvent generator into a streaming HTTP response (newline-delimited JSON). */
export function ndjsonResponse(gen: AsyncGenerator<StreamEvent>, onComplete?: (text: string) => Promise<void>): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      let text = "";
      try {
        for await (const ev of gen) {
          if (ev.type === "text") text += ev.text;
          controller.enqueue(encoder.encode(JSON.stringify(ev) + "\n"));
        }
        if (onComplete) await onComplete(text);
      } catch (e) {
        const message = e instanceof Error ? e.message : "AI request failed";
        controller.enqueue(encoder.encode(JSON.stringify({ type: "error", message: friendlyError(e, message) }) + "\n"));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}

function friendlyError(e: unknown, fallback: string): string {
  if (e instanceof Anthropic.AuthenticationError) return "The Anthropic API key was rejected. Check it in Settings.";
  if (e instanceof Anthropic.RateLimitError) return "Rate limited by Anthropic. Wait a moment and try again.";
  if (e instanceof Anthropic.NotFoundError) return "That Claude model wasn't found. Check the model id in Settings.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach the Anthropic API. Check your network connection.";
  if (e instanceof Anthropic.APIError) return `Anthropic API error (${e.status}): ${e.message}`;
  if (e instanceof OpenAI.AuthenticationError) return "The API key was rejected by the provider. Check it in Settings.";
  if (e instanceof OpenAI.APIConnectionError) return "Couldn't reach the AI provider. If you use Ollama, is it running?";
  if (e instanceof OpenAI.APIError) return `Provider error (${e.status}): ${e.message}`;
  return fallback;
}

/**
 * Check a provider's credentials with a tiny request (a few dozen tokens).
 * Usage is logged like any other request so the cost is visible.
 */
export async function testProvider(userId: string, provider: ProviderId, model: string): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const creds = await credentialsFor(userId, provider);
  if (!creds) return { ok: false, message: "No key or base URL configured for this provider.", latencyMs: 0 };
  const r: Resolved = { provider, model, ...creds, effort: "low", maxTokens: 300 };
  const req: ChatRequest = { task: "plan", system: "Reply with the single word: ready", messages: [{ role: "user", content: "Status?" }] };
  const t0 = Date.now();
  try {
    const gen = provider === "anthropic" ? streamAnthropic(r, req) : streamOpenAICompatible(r, req);
    let text = "";
    let usage = { input: 0, output: 0, cached: 0, model };
    while (true) {
      const step = await gen.next();
      if (step.done) {
        usage = step.value;
        break;
      }
      if (step.value.type === "text") text += step.value.text;
    }
    const db = await getDb();
    const cost = provider === "ollama" ? 0 : estimateCost(usage.model, usage.input, usage.output, usage.cached);
    await db.insert(schema.aiUsage).values({ userId, provider, model: usage.model, task: "plan", inputTokens: usage.input, outputTokens: usage.output, costUsd: cost ?? 0 });
    return { ok: true, message: `Connected to ${usage.model}${text.trim() ? `: “${text.trim().slice(0, 40)}”` : ""}`, latencyMs: Date.now() - t0 };
  } catch (e) {
    return { ok: false, message: friendlyProviderError(e), latencyMs: Date.now() - t0 };
  }
}

function friendlyProviderError(e: unknown): string {
  const status = (e as { status?: number })?.status;
  if (status === 401 || status === 403) return "The provider rejected the key (401/403). Check it was copied completely and has API access.";
  if (status === 404) return "Model not found for this key. Check the model id.";
  if (status === 429) return "Rate limited or out of credit (429). Check billing on the provider's console.";
  const msg = e instanceof Error ? e.message : String(e);
  if (/ECONNREFUSED|fetch failed/i.test(msg)) return "Couldn't reach the provider. For Ollama, check it's running and the base URL is right.";
  return msg.slice(0, 200);
}
