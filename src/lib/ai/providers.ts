/**
 * Provider catalogue. Shared by server and client (no secrets here).
 *
 * Claude (Anthropic) is the primary provider. OpenAI, Gemini, OpenRouter and
 * Ollama are supported through their OpenAI-compatible endpoints. Consumer
 * subscriptions (Claude Pro/Max, ChatGPT Plus, Gemini Advanced) do not include
 * API access usable by third-party apps: see docs/AI_PROVIDERS.md.
 */

export type ProviderId = "anthropic" | "openai" | "gemini" | "openrouter" | "ollama";

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  /** Whether an API key is required. */
  needsKey: boolean;
  defaultBaseUrl?: string;
  envKey?: string;
  envBaseUrl?: string;
  /** Example model ids for the settings UI. Anthropic ids are the defaults. */
  modelExamples: string[];
  keyUrl?: string;
  note: string;
}

export const PROVIDERS: ProviderInfo[] = [
  {
    id: "anthropic",
    name: "Anthropic Claude",
    needsKey: true,
    envKey: "ANTHROPIC_API_KEY",
    modelExamples: ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"],
    keyUrl: "https://platform.claude.com/settings/keys",
    note: "Primary provider. Uses a Claude Platform API key (separate from a claude.ai subscription).",
  },
  {
    id: "openai",
    name: "OpenAI",
    needsKey: true,
    envKey: "OPENAI_API_KEY",
    defaultBaseUrl: "https://api.openai.com/v1",
    modelExamples: [],
    keyUrl: "https://platform.openai.com/api-keys",
    note: "Uses an OpenAI Platform API key (ChatGPT subscriptions don't include API access). Enter the model id you want to use.",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    needsKey: true,
    envKey: "GEMINI_API_KEY",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
    modelExamples: [],
    keyUrl: "https://aistudio.google.com/apikey",
    note: "Uses a Google AI Studio key through Gemini's OpenAI-compatible endpoint. Enter the model id you want to use.",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    needsKey: true,
    envKey: "OPENROUTER_API_KEY",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    modelExamples: ["anthropic/claude-opus-5-5"],
    keyUrl: "https://openrouter.ai/keys",
    note: "One key for many providers' models, billed by OpenRouter.",
  },
  {
    id: "ollama",
    name: "Ollama (local)",
    needsKey: false,
    envBaseUrl: "OLLAMA_BASE_URL",
    defaultBaseUrl: "http://localhost:11434/v1",
    modelExamples: [],
    keyUrl: "https://ollama.com",
    note: "Free, private, runs on your machine. Quality depends heavily on the model you pull.",
  },
];

export const PROVIDER_BY_ID = Object.fromEntries(PROVIDERS.map((p) => [p.id, p])) as Record<ProviderId, ProviderInfo>;

export type AiTask = "tutor" | "explain" | "generate" | "grade" | "plan" | "document";

export const TASK_LABELS: Record<AiTask, string> = {
  tutor: "Tutor conversations",
  explain: "Explain-this actions",
  generate: "Lesson & problem generation",
  grade: "Grading explanations",
  plan: "Goal interpretation",
  document: "Document analysis",
};

/** Default Claude model per task. Effort trades depth for cost and latency. */
export const DEFAULT_ROUTES: Record<AiTask, { model: string; effort: "low" | "medium" | "high"; maxTokens: number }> = {
  tutor: { model: "claude-opus-5-5", effort: "medium", maxTokens: 8000 },
  explain: { model: "claude-opus-5-5", effort: "low", maxTokens: 4000 },
  generate: { model: "claude-opus-5-5", effort: "high", maxTokens: 32000 },
  grade: { model: "claude-opus-5-5", effort: "low", maxTokens: 2000 },
  plan: { model: "claude-opus-5-5", effort: "medium", maxTokens: 4000 },
  document: { model: "claude-opus-5-5", effort: "medium", maxTokens: 8000 },
};

/**
 * USD per million tokens. Claude prices from Anthropic's published rates at
 * the time of writing; check current pricing. Other providers' prices change
 * often and depend on the model, so they're estimated only if listed here.
 */
export const PRICING: Record<string, { input: number; output: number; cacheRead?: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-fable-5-2": { input: 8, output: 40, cacheRead: 0.2 },
};

export function estimateCost(model: string, input: number, output: number, cachedInput = 0): number | null {
  const key = model.replace(/^anthropic\//, "");
  const p = PRICING[key];
  if (!p) return null;
  const uncached = Math.max(0, input - cachedInput);
  return (uncached * p.input + cachedInput * (p.cacheRead ?? p.input) + output * p.output) / 1e6;
}
