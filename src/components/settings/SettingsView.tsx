"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { api, ApiError, formatCost } from "@/lib/client/api";
import { DEFAULT_ROUTES, PRICING, PROVIDERS, TASK_LABELS, estimateCost, type AiTask, type ProviderId } from "@/lib/ai/providers";
import type { UserSettings } from "@/lib/db/schema";
import { PageHeader } from "@/components/ui";
import { useApp } from "@/components/shell/AppProvider";

interface ProviderState {
  id: ProviderId;
  configured: boolean;
  source: "stored" | "env" | null;
  hint: string | null;
  baseUrl: string | null;
}

interface Usage {
  monthCost: number;
  monthRequests: number;
  cacheHits: number;
  byModel: Record<string, { requests: number; input: number; output: number; cost: number }>;
  byTask: Record<string, { requests: number; cost: number }>;
  recent: { id: number; createdAt: string; provider: string; model: string; task: string; inputTokens: number; outputTokens: number; costUsd: number; fromCache: boolean }[];
}

/** Typical token sizes per action, used for the cost table (estimates, not quotes). */
const TYPICAL: { task: AiTask; label: string; input: number; output: number }[] = [
  { task: "explain", label: "Explain a selection", input: 1500, output: 500 },
  { task: "tutor", label: "One tutor turn", input: 3500, output: 700 },
  { task: "grade", label: "Grade a written explanation", input: 1200, output: 250 },
  { task: "plan", label: "Interpret a goal", input: 2500, output: 400 },
  { task: "generate", label: "Generate a full lesson", input: 3000, output: 7000 },
];

const SECTIONS = [
  { id: "ai", label: "AI models" },
  { id: "costs", label: "Costs & budget" },
  { id: "routing", label: "Routing" },
  { id: "learning", label: "Learning" },
  { id: "data", label: "Your data" },
];

export function SettingsView({ initialSettings, initialProviders, secretConfigured }: { initialSettings: UserSettings; initialProviders: ProviderState[]; secretConfigured: boolean }) {
  const { refresh } = useApp();
  const [settings, setSettings] = useState(initialSettings);
  const [providers, setProviders] = useState(initialProviders);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadUsage = () => api<Usage>("/api/usage").then(setUsage).catch(() => {});
  useEffect(() => {
    loadUsage();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const patch = async (p: Partial<UserSettings>, message = "Saved") => {
    try {
      const s = await api<UserSettings>("/api/settings", { method: "PUT", body: p });
      setSettings(s);
      setToast(message);
    } catch (e) {
      setToast(e instanceof ApiError ? e.message : String(e));
    }
  };

  const anyConfigured = providers.some((p) => p.configured);

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <PageHeader eyebrow="Settings" title="Instruments & controls" lede="Everything except AI works offline and free. AI features use your own provider keys, billed by the provider, with spending shown here." />
      <div className="mt-10 grid gap-12 lg:grid-cols-[180px_1fr]">
        <nav className="sticky top-20 hidden h-fit space-y-1 lg:block" aria-label="Settings sections">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="mono block py-1 text-[11px] tracking-[0.12em] text-fg-3 uppercase hover:text-fg">
              {s.label}
            </a>
          ))}
        </nav>
        <div className="min-w-0 space-y-16">
          {/* ---------------- AI models ---------------- */}
          <section id="ai" className="scroll-mt-20">
            <h2 className="display text-4xl">AI models</h2>
            <div className="mt-5 grid gap-px border border-line bg-line md:grid-cols-2">
              <div className="bg-bg p-5 text-[13.5px] leading-relaxed text-fg-2">
                <p className="label mb-2">Subscriptions aren’t API access</p>
                A Claude Pro/Max or ChatGPT subscription covers the chat apps, not programmatic use. Continuum calls provider APIs directly, so it needs an <em>API key</em> from the
                provider’s developer console, billed per token on that account. Nothing is billed by Continuum.
              </div>
              <div className="bg-bg p-5 text-[13.5px] leading-relaxed text-fg-2">
                <p className="label mb-2">What works without a key</p>
                Authored lessons, problem generation and exact marking, spaced review, the universe, instruments, notes, flashcards, document search and practice exams. AI adds the
                tutor, explain-anything branching, generated lessons, written-answer grading and goal interpretation.
              </div>
            </div>
            <ul className="mt-6 border-t border-line">
              {PROVIDERS.map((p) => (
                <ProviderRow
                  key={p.id}
                  info={p}
                  state={providers.find((s) => s.id === p.id)!}
                  onChange={(ps) => {
                    setProviders(ps);
                    refresh();
                    loadUsage();
                  }}
                  onToast={setToast}
                />
              ))}
            </ul>
            <p className="mt-4 text-[12px] leading-relaxed text-fg-4">
              Keys are encrypted at rest (AES-256-GCM) and never sent back to the browser. {secretConfigured ? "Encryption key: CONTINUUM_SECRET." : "Encryption key: generated locally in .data/secret. Set CONTINUUM_SECRET for deployments."} Keys set as
              environment variables (e.g. ANTHROPIC_API_KEY) are used when none is stored here.
            </p>
          </section>

          {/* ---------------- Costs ---------------- */}
          <section id="costs" className="scroll-mt-20">
            <h2 className="display text-4xl">Costs & budget</h2>
            <div className="mt-5 grid gap-px border border-line bg-line md:grid-cols-[1.3fr_1fr]">
              <div className="bg-bg p-5">
                <p className="label">Typical cost per action · default model</p>
                <table className="mt-3 w-full text-[13px]">
                  <thead>
                    <tr className="mono text-left text-[10.5px] text-fg-4 uppercase">
                      <th className="pb-2 font-normal">Action</th>
                      {["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"].map((m) => (
                        <th key={m} className="pb-2 text-right font-normal">
                          {m.replace("claude-", "").replace(/-(\d)-(\d)/, " $1.$2")}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {TYPICAL.map((t) => (
                      <tr key={t.task} className="border-t border-line">
                        <td className="py-1.5 text-fg-2">{t.label}</td>
                        {["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"].map((m) => (
                          <td key={m} className="mono py-1.5 text-right text-fg-3">
                            {formatCost(estimateCost(m, t.input, t.output) ?? 0)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-[11.5px] leading-relaxed text-fg-4">
                  Estimates from list prices (per million tokens: {Object.entries(PRICING).slice(0, 3).map(([m, p]) => `${m.replace("claude-", "")} $${p.input}/$${p.output}`).join(", ")}). Actual usage depends on context length and how much the model
                  reasons. Repeated explanations are served from a local cache at no cost; the tutor’s system prompt uses prompt caching. Other providers’ costs are logged as tokens only.
                </p>
              </div>
              <div className="bg-bg p-5">
                <p className="label">This month</p>
                <p className="display mt-2 text-6xl">{usage ? formatCost(usage.monthCost) : "—"}</p>
                <p className="mono mt-1 text-[11px] text-fg-4">
                  {usage ? `${usage.monthRequests} requests · ${usage.cacheHits} from cache` : "Loading…"}
                </p>
                <BudgetInput value={settings.ai?.monthlyBudgetUsd} onSave={(v) => patch({ ai: { ...settings.ai, monthlyBudgetUsd: v } }, v ? `Budget set to $${v}` : "Budget removed")} spent={usage?.monthCost ?? 0} />
              </div>
            </div>
            {usage && usage.recent.length > 0 && (
              <div className="mt-px border border-t-0 border-line">
                <div className="grid gap-px bg-line md:grid-cols-2">
                  <div className="bg-bg p-5">
                    <p className="label">By task · this month</p>
                    <ul className="mt-3 space-y-1">
                      {Object.entries(usage.byTask).map(([t, v]) => (
                        <li key={t} className="flex justify-between text-[13px] text-fg-2">
                          <span>{TASK_LABELS[t as AiTask] ?? t}</span>
                          <span className="mono text-fg-3">
                            {v.requests} · {formatCost(v.cost)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-bg p-5">
                    <p className="label">By model · this month</p>
                    <ul className="mt-3 space-y-1">
                      {Object.entries(usage.byModel).map(([m, v]) => (
                        <li key={m} className="flex justify-between text-[13px] text-fg-2">
                          <span className="mono text-[12px]">{m}</span>
                          <span className="mono text-fg-3">
                            {(v.input / 1000).toFixed(1)}k in · {(v.output / 1000).toFixed(1)}k out · {formatCost(v.cost)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <details className="border-t border-line px-5 py-3">
                  <summary className="label cursor-pointer">Recent requests</summary>
                  <table className="mono mt-3 w-full text-[11px] text-fg-3">
                    <tbody>
                      {usage.recent.map((r) => (
                        <tr key={r.id} className="border-t border-line">
                          <td className="py-1">{new Date(r.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                          <td>{r.task}</td>
                          <td>{r.model}</td>
                          <td className="text-right">{r.fromCache ? "cache" : `${r.inputTokens}/${r.outputTokens}`}</td>
                          <td className="text-right">{formatCost(r.costUsd)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </div>
            )}
          </section>

          {/* ---------------- Routing ---------------- */}
          <section id="routing" className="scroll-mt-20">
            <h2 className="display text-4xl">Routing</h2>
            <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-fg-2">
              Which model handles each kind of work. By default everything uses Claude Opus 5.5, with reasoning effort tuned per task. If a route’s provider isn’t configured, Continuum
              falls back to Claude, then to any provider you have set up. Claude 5 models have server-side refusal fallbacks enabled, so a declined request is retried on a fallback model
              rather than failing.
            </p>
            <UseEverywhere
              providers={providers.filter((p) => p.configured).map((p) => p.id)}
              needsModel={providers.filter(
                (p) =>
                  p.configured &&
                  !PROVIDERS.find((x) => x.id === p.id)?.modelExamples.length &&
                  !Object.values(settings.ai?.routes ?? {}).some((r) => r?.provider === p.id),
              ).map((p) => p.id)}
              anthropicReady={providers.some((p) => p.id === "anthropic" && p.configured)}
              onApply={(provider, model) => {
                const routes = Object.fromEntries((Object.keys(TASK_LABELS) as AiTask[]).map((t) => [t, { provider, model }]));
                patch({ ai: { ...settings.ai, routes } }, `All tasks → ${model}`).then(refresh);
              }}
            />
            <ul className="mt-5 border-t border-line">
              {(Object.keys(TASK_LABELS) as AiTask[]).map((t) => (
                <RouteRow
                  key={`${t}:${JSON.stringify(settings.ai?.routes?.[t] ?? null)}`}
                  task={t}
                  value={settings.ai?.routes?.[t]}
                  providers={providers.filter((p) => p.configured).map((p) => p.id)}
                  disabled={!anyConfigured}
                  onSave={(v) => {
                    const routes = { ...(settings.ai?.routes ?? {}) };
                    if (v) routes[t] = v;
                    else delete routes[t];
                    patch({ ai: { ...settings.ai, routes } }, v ? `${TASK_LABELS[t]} → ${v.model}` : `${TASK_LABELS[t]} reset to default`);
                  }}
                />
              ))}
            </ul>
          </section>

          {/* ---------------- Learning ---------------- */}
          <section id="learning" className="scroll-mt-20">
            <h2 className="display text-4xl">Learning</h2>
            <div className="mt-5 grid gap-px border border-line bg-line md:grid-cols-2">
              <div className="bg-bg p-5">
                <p className="label">Target retention · {Math.round((settings.desiredRetention ?? 0.9) * 100)}%</p>
                <input
                  type="range"
                  className="sim-range mt-4 w-full"
                  min={0.7}
                  max={0.97}
                  step={0.01}
                  defaultValue={settings.desiredRetention ?? 0.9}
                  onMouseUp={(e) => patch({ desiredRetention: Number((e.target as HTMLInputElement).value) }, "Retention target saved")}
                  onKeyUp={(e) => patch({ desiredRetention: Number((e.target as HTMLInputElement).value) }, "Retention target saved")}
                  onChange={(e) => setSettings((s) => ({ ...s, desiredRetention: Number(e.target.value) }))}
                  aria-label="Target retention"
                />
                <p className="mt-3 text-[12.5px] leading-relaxed text-fg-3">
                  The recall probability at which a review is scheduled. Higher means more frequent reviews and fewer lapses; 90% is a good balance. Above ~95% the workload rises steeply.
                </p>
              </div>
              <div className="bg-bg p-5">
                <p className="label">Default study time</p>
                <div className="mt-3 flex border border-line-2">
                  {[15, 30, 45, 60, 90].map((m) => (
                    <button
                      key={m}
                      className={clsx("mono flex-1 py-1.5 text-[12px]", (settings.minutesPerDay ?? 45) === m ? "bg-fg text-bg" : "text-fg-3 hover:text-fg")}
                      onClick={() => patch({ minutesPerDay: m })}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <p className="label mt-6">Explanation depth</p>
                <div className="mt-3 flex border border-line-2">
                  {(["simpler", "standard", "rigorous"] as const).map((l) => (
                    <button
                      key={l}
                      className={clsx("mono flex-1 py-1.5 text-[11px] uppercase", (settings.explanationLevel ?? "standard") === l ? "bg-fg text-bg" : "text-fg-3 hover:text-fg")}
                      onClick={() => patch({ explanationLevel: l })}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[12.5px] text-fg-3">Applies to AI explanations and the tutor.</p>
              </div>
            </div>
          </section>

          {/* ---------------- Data ---------------- */}
          <section id="data" className="scroll-mt-20">
            <h2 className="display text-4xl">Your data</h2>
            <div className="mt-5 grid gap-px border border-line bg-line md:grid-cols-3">
              <div className="bg-bg p-5">
                <p className="label">Export</p>
                <p className="mt-2 text-[12.5px] text-fg-3">Everything you’ve done, as JSON (no API keys). Notes also export as Markdown.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a className="btn btn-sm" href="/api/export">
                    All data
                  </a>
                  <a className="btn btn-sm" href="/api/notes/export">
                    Notes (.md)
                  </a>
                </div>
              </div>
              <div className="bg-bg p-5">
                <p className="label">Reset progress</p>
                <p className="mt-2 text-[12.5px] text-fg-3">Erase attempts, mastery, reviews, paths and exams. Notes, documents and keys stay.</p>
                <button
                  className="btn btn-sm mt-4"
                  onClick={async () => {
                    if (!confirm("Erase all learning progress? This can’t be undone.")) return;
                    await api("/api/reset", { method: "POST", body: { scope: "progress" } });
                    refresh();
                    setToast("Progress erased");
                  }}
                >
                  Reset progress
                </button>
              </div>
              <div className="bg-bg p-5">
                <p className="label text-bad">Erase everything</p>
                <p className="mt-2 text-[12.5px] text-fg-3">Also deletes notes, flashcards, documents, tutor history and stored keys.</p>
                <button
                  className="btn btn-sm mt-4 hover:border-bad hover:text-bad"
                  onClick={async () => {
                    if (prompt("Type ERASE to delete everything.") !== "ERASE") return;
                    await api("/api/reset", { method: "POST", body: { scope: "everything" } });
                    window.location.href = "/";
                  }}
                >
                  Erase everything
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
      {toast && (
        <div className="mono fixed right-6 bottom-6 z-50 border border-line-3 bg-bg-2 px-4 py-2.5 text-[12px] text-fg" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

function ProviderRow({
  info,
  state,
  onChange,
  onToast,
}: {
  info: (typeof PROVIDERS)[number];
  state: ProviderState;
  onChange: (ps: ProviderState[]) => void;
  onToast: (m: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [baseUrl, setBaseUrl] = useState(state.baseUrl ?? "");
  const [model, setModel] = useState(info.modelExamples[0] ?? "");
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState<{ ok: boolean; message: string; latencyMs: number } | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      const ps = await api<ProviderState[]>("/api/settings/keys", { method: "POST", body: { provider: info.id, apiKey: key, baseUrl: baseUrl || undefined } });
      setKey("");
      onChange(ps);
      onToast(`${info.name} saved`);
    } catch (e) {
      onToast(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ps = await api<ProviderState[]>(`/api/settings/keys?provider=${info.id}`, { method: "DELETE" });
    onChange(ps);
    setTest(null);
    onToast(`${info.name} removed`);
  };

  const runTest = async () => {
    setBusy(true);
    setTest(null);
    try {
      setTest(await api("/api/ai/test", { method: "POST", body: { provider: info.id, model } }));
    } catch (e) {
      setTest({ ok: false, message: e instanceof ApiError ? e.message : String(e), latencyMs: 0 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="border-b border-line">
      <button className="flex w-full items-center gap-4 py-4 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className={clsx("h-1.5 w-1.5 rounded-full", state.configured ? "bg-good" : "bg-fg-4")} />
        <span className="flex-1 text-[15px] text-fg">{info.name}</span>
        <span className="mono text-[11px] text-fg-3">
          {state.source === "stored" ? (info.needsKey ? `key ···${state.hint}` : state.baseUrl) : state.source === "env" ? "from environment" : "not configured"}
        </span>
        <span className="text-fg-4">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="grid gap-6 pb-6 pl-6 md:grid-cols-[1fr_1fr]">
          <div className="space-y-3">
            <p className="text-[12.5px] leading-relaxed text-fg-3">{info.note}</p>
            {info.needsKey && (
              <input
                className="field w-full"
                type="password"
                autoComplete="off"
                placeholder={state.configured ? "Replace key…" : "Paste API key"}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                aria-label={`${info.name} API key`}
              />
            )}
            {info.id !== "anthropic" && (
              <input className="field w-full" placeholder={info.defaultBaseUrl ?? "Base URL"} value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} aria-label="Base URL" />
            )}
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-sm btn-primary" disabled={busy || (info.needsKey && key.trim().length < 8)} onClick={save}>
                Save
              </button>
              {state.source === "stored" && (
                <button className="btn btn-sm btn-ghost" onClick={remove}>
                  Remove
                </button>
              )}
              {info.keyUrl && (
                <a className="btn btn-sm btn-ghost" href={info.keyUrl} target="_blank" rel="noreferrer noopener">
                  {info.needsKey ? "Get a key ↗" : "Website ↗"}
                </a>
              )}
            </div>
          </div>
          <div className="space-y-3">
            <p className="label">Test connection</p>
            <div className="flex gap-2">
              <input className="field mono flex-1 text-[12px]" list={`models-${info.id}`} placeholder="model id" value={model} onChange={(e) => setModel(e.target.value)} aria-label="Model to test" />
              <datalist id={`models-${info.id}`}>
                {info.modelExamples.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
              <button className="btn btn-sm" disabled={busy || !state.configured || !model.trim()} onClick={runTest}>
                {busy ? "…" : "Test"}
              </button>
            </div>
            {test && <p className={clsx("text-[12.5px]", test.ok ? "text-good" : "text-bad")}>{test.message}{test.latencyMs ? ` · ${(test.latencyMs / 1000).toFixed(1)} s` : ""}</p>}
            <p className="text-[11.5px] text-fg-4">Sends one tiny request (a fraction of a cent on paid providers).</p>
          </div>
        </div>
      )}
    </li>
  );
}

function RouteRow({
  task,
  value,
  providers,
  disabled,
  onSave,
}: {
  task: AiTask;
  value?: { provider: string; model: string };
  providers: ProviderId[];
  disabled: boolean;
  onSave: (v: { provider: string; model: string } | null) => void;
}) {
  const d = DEFAULT_ROUTES[task];
  const [provider, setProvider] = useState(value?.provider ?? "");
  const [model, setModel] = useState(value?.model ?? "");
  const dirty = (provider || "") !== (value?.provider ?? "") || (model || "") !== (value?.model ?? "");
  const examples = PROVIDERS.find((p) => p.id === provider)?.modelExamples ?? [];
  return (
    <li className="grid items-center gap-3 border-b border-line py-3 md:grid-cols-[1fr_150px_1fr_auto]">
      <div>
        <p className="text-[14px] text-fg-2">{TASK_LABELS[task]}</p>
        <p className="mono text-[10.5px] text-fg-4">
          default: {d.model} · effort {d.effort}
        </p>
      </div>
      <select
        className="field text-[12px]"
        value={provider}
        disabled={disabled}
        onChange={(e) => {
          setProvider(e.target.value);
          setModel(PROVIDERS.find((p) => p.id === e.target.value)?.modelExamples[0] ?? "");
        }}
        aria-label={`${TASK_LABELS[task]} provider`}
      >
        <option value="">Default (Claude)</option>
        {providers.map((p) => (
          <option key={p} value={p}>
            {PROVIDERS.find((x) => x.id === p)?.name}
          </option>
        ))}
      </select>
      <input
        className="field mono text-[12px]"
        list={`route-${task}`}
        placeholder={provider ? "model id" : d.model}
        disabled={!provider}
        value={model}
        onChange={(e) => setModel(e.target.value)}
        aria-label={`${TASK_LABELS[task]} model`}
      />
      <datalist id={`route-${task}`}>
        {examples.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <button className="btn btn-sm" disabled={!dirty || (!!provider && !model.trim())} onClick={() => onSave(provider ? { provider, model: model.trim() } : null)}>
        Save
      </button>
    </li>
  );
}

function BudgetInput({ value, onSave, spent }: { value?: number; onSave: (v: number | undefined) => void; spent: number }) {
  const [v, setV] = useState(value ? String(value) : "");
  const n = Number(v);
  return (
    <div className="mt-6">
      <label className="label" htmlFor="budget">
        Monthly limit (USD)
      </label>
      <div className="mt-2 flex gap-2">
        <input id="budget" className="field mono w-28" inputMode="decimal" placeholder="none" value={v} onChange={(e) => setV(e.target.value)} />
        <button className="btn btn-sm" onClick={() => onSave(v.trim() && n > 0 ? n : undefined)}>
          Set
        </button>
      </div>
      {value ? (
        <>
          <div className="mt-3 h-px bg-line-2">
            <div className={clsx("h-px", spent / value > 0.9 ? "bg-bad" : "bg-fg")} style={{ width: `${Math.min(100, (spent / value) * 100)}%` }} />
          </div>
          <p className="mono mt-1.5 text-[11px] text-fg-4">
            {Math.round((spent / value) * 100)}% of ${value} used. AI features pause at the limit.
          </p>
        </>
      ) : (
        <p className="mt-2 text-[11.5px] text-fg-4">AI features pause when the month’s estimated spend reaches the limit.</p>
      )}
    </div>
  );
}

function UseEverywhere({
  providers,
  needsModel,
  anthropicReady,
  onApply,
}: {
  providers: ProviderId[];
  needsModel: ProviderId[];
  anthropicReady: boolean;
  onApply: (provider: ProviderId, model: string) => void;
}) {
  const [provider, setProvider] = useState<ProviderId | "">(needsModel[0] ?? providers[0] ?? "");
  const [model, setModel] = useState("");
  if (!providers.length) return null;
  const warn = !anthropicReady && needsModel.length > 0;
  return (
    <div className={clsx("mt-5 border p-4", warn ? "border-accent/50" : "border-line")}>
      {warn && (
        <p className="mb-3 text-[13px] leading-relaxed text-accent">
          {needsModel.map((id) => PROVIDERS.find((p) => p.id === id)?.name).join(" and ")} {needsModel.length > 1 ? "are" : "is"} connected, but no model is chosen yet. Enter the model id
          you want, exactly as the provider names it, to turn AI features on.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="label mr-2">Use one model for every task</span>
        <select className="field w-44 text-[12px]" value={provider} onChange={(e) => setProvider(e.target.value as ProviderId)} aria-label="Provider for all tasks">
          {providers.map((p) => (
            <option key={p} value={p}>
              {PROVIDERS.find((x) => x.id === p)?.name}
            </option>
          ))}
        </select>
        <input
          className="field mono min-w-48 flex-1 text-[12px]"
          placeholder={PROVIDERS.find((x) => x.id === provider)?.modelExamples[0] ?? "model id"}
          value={model}
          onChange={(e) => setModel(e.target.value)}
          aria-label="Model for all tasks"
        />
        <button className="btn btn-sm" disabled={!provider || !model.trim()} onClick={() => provider && onApply(provider, model.trim())}>
          Apply to all
        </button>
      </div>
    </div>
  );
}
