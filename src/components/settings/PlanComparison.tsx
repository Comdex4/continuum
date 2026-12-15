"use client";

import { useState } from "react";
import clsx from "clsx";
import { CONSUMER_PLANS, PLAN_PRICES_CHECKED, PRICING, STUDY_SESSION, TYPICAL_ACTIONS, actionCost, sessionCost } from "@/lib/ai/providers";

const CLAUDE_MODELS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"] as const;
const short = (m: string) => m.replace("claude-", "").replace(/-(\d)-(\d)/, " $1.$2").replace(/^./, (c) => c.toUpperCase());

function count(budget: number, cost: number): string {
  if (cost <= 0) return "—";
  const n = Math.floor(budget / cost);
  return n >= 10000 ? `${Math.round(n / 1000).toLocaleString()}k` : n.toLocaleString();
}

/**
 * "What would my $20 plan buy here?" A consumer subscription can't be used by
 * Continuum, so this shows what the same monthly amount buys as API usage,
 * for Claude's models (known prices) or any model whose price you enter.
 */
export function PlanComparison() {
  const [planId, setPlanId] = useState<string>(CONSUMER_PLANS[0].id);
  const [customBudget, setCustomBudget] = useState("");
  const [custom, setCustom] = useState({ name: "", input: "", output: "" });
  const plan = CONSUMER_PLANS.find((p) => p.id === planId);
  const budget = planId === "custom" ? Number(customBudget) || 0 : (plan?.monthlyUsd ?? 0);
  const customPrice = { input: Number(custom.input), output: Number(custom.output) };
  const customValid = custom.input !== "" && custom.output !== "" && customPrice.input >= 0 && customPrice.output >= 0 && customPrice.input + customPrice.output > 0;
  const columns = [
    ...CLAUDE_MODELS.map((m) => ({ key: m, label: short(m), price: PRICING[m] })),
    ...(customValid ? [{ key: "custom", label: custom.name.trim() || "Your model", price: customPrice }] : []),
  ];
  const sessionLabel = `${STUDY_SESSION.tutor} tutor turns, ${STUDY_SESSION.explain} explanations, ${STUDY_SESSION.grade} graded answers`;

  return (
    <div className="mt-8 border border-line" data-testid="plan-comparison">
      <div className="border-b border-line p-5">
        <p className="label">What a subscription’s worth of API usage buys</p>
        <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-fg-2">
          Subscriptions such as Claude Pro can’t power Continuum: they pay for the vendor’s own apps and don’t come with API keys. But if you spent the same amount each month on API
          usage instead, this is roughly how far it would go here.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Plan to compare">
          {CONSUMER_PLANS.map((p) => (
            <button key={p.id} role="radio" aria-checked={planId === p.id} className={clsx("chip", planId === p.id && "chip-on")} onClick={() => setPlanId(p.id)}>
              {p.name} · ${p.monthlyUsd}
            </button>
          ))}
          <button role="radio" aria-checked={planId === "custom"} className={clsx("chip", planId === "custom" && "chip-on")} onClick={() => setPlanId("custom")}>
            Other amount
          </button>
          {planId === "custom" && (
            <label className="ml-2 flex items-center gap-1 text-[13px] text-fg-3">
              $
              <input className="field w-24" inputMode="decimal" value={customBudget} onChange={(e) => setCustomBudget(e.target.value)} placeholder="10" aria-label="Monthly amount in dollars" />
              / month
            </label>
          )}
        </div>
        {plan && planId !== "custom" && (
          <p className="mt-2 text-[12px] text-fg-4">
            {plan.vendor} · {plan.note} US price as of {PLAN_PRICES_CHECKED}; check the vendor’s site for current pricing.
          </p>
        )}
      </div>

      <div className="overflow-x-auto p-5">
        <table className="w-full min-w-[520px] text-[13px]">
          <thead>
            <tr className="mono text-left text-[10.5px] text-fg-4 uppercase">
              <th className="pb-2 font-normal">Per month, about</th>
              {columns.map((c) => (
                <th key={c.key} className="pb-2 text-right font-normal">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-line">
              <td className="py-2 text-fg">
                Study sessions <span className="text-fg-4">({sessionLabel})</span>
              </td>
              {columns.map((c) => (
                <td key={c.key} className="mono py-2 text-right text-fg" data-testid={`sessions-${c.key}`}>
                  {count(budget, sessionCost(c.price))}
                </td>
              ))}
            </tr>
            {TYPICAL_ACTIONS.map((a) => (
              <tr key={a.task} className="border-t border-line">
                <td className="py-1.5 text-fg-2">{a.plural}</td>
                {columns.map((c) => (
                  <td key={c.key} className="mono py-1.5 text-right text-fg-3">
                    {count(budget, actionCost(c.price, a.input, a.output))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[11.5px] leading-relaxed text-fg-4">
          Each row assumes the whole budget goes to that one action. List prices without prompt caching, so real tutor costs are usually lower. Everything that isn’t AI (lessons, coding
          exercises, review, exams) costs nothing.
        </p>
      </div>

      <div className="border-t border-line p-5">
        <p className="label">Compare another model</p>
        <p className="mt-1 text-[12px] text-fg-4">
          Other vendors’ prices change often, so enter the model’s current price per million tokens from its pricing page (for example an OpenAI or Gemini model).
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-fg-3">
          <input className="field w-44" value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="Model name" aria-label="Model name" />
          <label className="flex items-center gap-1">
            $<input className="field w-20" inputMode="decimal" value={custom.input} onChange={(e) => setCustom({ ...custom, input: e.target.value })} placeholder="2.00" aria-label="Input price per million tokens" /> in
          </label>
          <label className="flex items-center gap-1">
            $<input className="field w-20" inputMode="decimal" value={custom.output} onChange={(e) => setCustom({ ...custom, output: e.target.value })} placeholder="10.00" aria-label="Output price per million tokens" /> out
          </label>
          <span className="text-fg-4">per million tokens</span>
        </div>
      </div>
    </div>
  );
}
