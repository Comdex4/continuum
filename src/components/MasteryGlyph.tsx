import type { MasteryState } from "@/lib/learning/mastery";
import { MASTERY_LABELS } from "@/lib/learning/mastery";

const FILL: Record<MasteryState, number> = { unseen: 0, introduced: 0.12, developing: 0.35, familiar: 0.55, proficient: 0.8, mastered: 1 };

/** A small instrument dial showing mastery; an amber ring marks a due review. */
export function MasteryGlyph({ state, due = false, size = 12, title }: { state: MasteryState; due?: boolean; size?: number; title?: string }) {
  const f = FILL[state];
  const r = size / 2 - 1;
  const c = size / 2;
  const a = f * Math.PI * 2;
  const x = c + r * Math.sin(a);
  const y = c - r * Math.cos(a);
  const path = f >= 1 ? null : f > 0 ? `M${c},${c} L${c},${c - r} A${r},${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x},${y} Z` : null;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" aria-label={title ?? MASTERY_LABELS[state]}>
      <title>{title ?? `${MASTERY_LABELS[state]}${due ? " · review due" : ""}`}</title>
      <circle cx={c} cy={c} r={r} fill={f >= 1 ? "#f2f1ee" : "none"} stroke={due ? "#e8b47e" : state === "unseen" ? "rgba(255,255,255,.25)" : "rgba(255,255,255,.55)"} strokeWidth={1} strokeDasharray={state === "unseen" ? "1.5 1.5" : undefined} />
      {path && <path d={path} fill="rgba(242,241,238,.85)" />}
    </svg>
  );
}
