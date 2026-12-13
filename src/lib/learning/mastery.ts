import type { ErrorType } from "@/content/types";
import { isDue, retrievability, type StoredCard } from "./fsrs";

/**
 * The knowledge profile: an honest, evolving estimate of what a learner can do
 * with a concept. See docs/RESEARCH.md §1.6 (mastery learning) and §1.14
 * (calibration). Completing a lesson never implies mastery.
 */

export type MasteryState = "unseen" | "introduced" | "developing" | "familiar" | "proficient" | "mastered";

export const MASTERY_ORDER: MasteryState[] = ["unseen", "introduced", "developing", "familiar", "proficient", "mastered"];

export const MASTERY_LABELS: Record<MasteryState, string> = {
  unseen: "Never encountered",
  introduced: "Introduced",
  developing: "Developing",
  familiar: "Familiar",
  proficient: "Proficient",
  mastered: "Mastered",
};

export const MASTERY_DESCRIPTIONS: Record<MasteryState, string> = {
  unseen: "Not started.",
  introduced: "You've started learning this.",
  developing: "Some correct answers, often with support.",
  familiar: "Solves routine problems independently.",
  proficient: "Independent, accurate, can explain it, and has transferred it to an unfamiliar problem.",
  mastered: "Proficient, and still correct on a delayed review days later.",
};

export function masteryRank(s: MasteryState): number {
  return MASTERY_ORDER.indexOf(s);
}

export type AttemptContext =
  | "lesson-check"
  | "lesson-guided"
  | "lesson-independent"
  | "lesson-mastery"
  | "practice"
  | "review"
  | "diagnostic"
  | "exam"
  | "recall"
  | "teachback";

export interface Evidence {
  at: Date;
  context: AttemptContext;
  correct: boolean;
  /** 0–1 */
  score: number;
  hintsUsed: number;
  timeMs?: number | null;
  difficulty: number;
  /** "transfer" problems apply the concept in an unfamiliar combination. */
  kind: string;
  confidence?: number | null;
  errorType?: ErrorType | null;
}

export interface ProfileInput {
  evidence: Evidence[];
  card?: StoredCard | null;
  lessonStarted?: boolean;
  lessonCompleted?: boolean;
  /** Whether this concept has transfer templates (if not, transfer isn't required). */
  hasTransfer?: boolean;
  /** Set when a diagnostic placed the learner past this concept. */
  testedOut?: boolean;
  now?: Date;
  retention?: number;
}

export interface KnowledgeProfile {
  state: MasteryState;
  due: boolean;
  /** Continuous 0–1 summary used for visuals (star size). */
  mastery: number;
  attempts: number;
  correct: number;
  /** Recency- and support-weighted accuracy over recent attempts, or null if none. */
  accuracy: number | null;
  independentCorrect: number;
  transferCorrect: number;
  hintRate: number | null;
  avgTimeMs: number | null;
  maxDifficultySolved: number;
  /** 0–1 quality of explanations (recall / teach-back), or null. */
  explanation: number | null;
  /** Mean confidence-implied probability minus actual accuracy (positive = overconfident). */
  calibrationGap: number | null;
  retrievability: number | null;
  firstProficientAt: string | null;
  delayedRecall: boolean;
  errorCounts: Partial<Record<ErrorType, number>>;
  lastActivity: string | null;
  testedOut: boolean;
}

const SUPPORTED_CONTEXTS: AttemptContext[] = ["lesson-check", "lesson-guided"];
const EXPLANATION_CONTEXTS: AttemptContext[] = ["recall", "teachback"];
const CONFIDENCE_P: Record<number, number> = { 1: 0.35, 2: 0.65, 3: 0.9 };
const DELAY_MS = 3 * 24 * 3600 * 1000;

function contextWeight(c: AttemptContext): number {
  switch (c) {
    case "lesson-check":
    case "lesson-guided":
      return 0.5;
    case "review":
    case "diagnostic":
      return 1.2;
    case "exam":
      return 1.3;
    default:
      return 1;
  }
}

export function computeProfile(input: ProfileInput): KnowledgeProfile {
  const now = input.now ?? new Date();
  const ev = [...input.evidence].sort((a, b) => a.at.getTime() - b.at.getTime());
  const problems = ev.filter((e) => !EXPLANATION_CONTEXTS.includes(e.context));
  const explanations = ev.filter((e) => EXPLANATION_CONTEXTS.includes(e.context));

  // Replay chronologically to find when proficiency was first reached and
  // whether a delayed retrieval succeeded afterwards.
  let independentCorrect = 0;
  let transferCorrect = 0;
  let firstProficientAt: Date | null = null;
  let delayedRecall = false;
  let lastReviewFailed = false;
  const window: Evidence[] = [];

  const explanationScore = () =>
    explanations.length ? explanations.slice(-3).reduce((s, e) => s + e.score, 0) / Math.min(3, explanations.length) : null;

  for (const e of ev) {
    if (!EXPLANATION_CONTEXTS.includes(e.context)) {
      window.push(e);
      if (window.length > 10) window.shift();
      const independent = e.hintsUsed === 0 && !SUPPORTED_CONTEXTS.includes(e.context);
      if (e.correct && independent) independentCorrect++;
      if (e.correct && independent && e.kind === "transfer") transferCorrect++;
      if (e.context === "review" || e.context === "exam") {
        lastReviewFailed = !e.correct;
        if (lastReviewFailed) delayedRecall = false;
      }
      if (
        firstProficientAt &&
        e.correct &&
        e.hintsUsed === 0 &&
        ["review", "practice", "exam"].includes(e.context) &&
        e.at.getTime() - firstProficientAt.getTime() >= DELAY_MS
      ) {
        delayedRecall = true;
      }
    }
    if (!firstProficientAt) {
      const acc = weightedAccuracy(window);
      const expl = explanationScoreUpTo(explanations, e.at);
      const masteryPassed = ev.some((x) => x.context === "lesson-mastery" && x.correct && x.at <= e.at);
      if (
        independentCorrect >= 4 &&
        acc !== null &&
        acc >= 0.75 &&
        (!input.hasTransfer || transferCorrect >= 1) &&
        ((expl !== null && expl >= 0.6) || masteryPassed)
      ) {
        firstProficientAt = e.at;
      }
    }
  }

  const accuracy = weightedAccuracy(problems.slice(-10));
  const correct = problems.filter((e) => e.correct).length;
  const withHintsInfo = problems.filter((e) => !SUPPORTED_CONTEXTS.includes(e.context));
  const hintRate = withHintsInfo.length ? withHintsInfo.filter((e) => e.hintsUsed > 0).length / withHintsInfo.length : null;
  const timed = problems.filter((e) => typeof e.timeMs === "number" && e.timeMs! > 0);
  const avgTimeMs = timed.length ? timed.reduce((s, e) => s + (e.timeMs ?? 0), 0) / timed.length : null;
  const maxDifficultySolved = problems.filter((e) => e.correct).reduce((m, e) => Math.max(m, e.difficulty), 0);
  const errorCounts: Partial<Record<ErrorType, number>> = {};
  for (const e of problems.slice(-20)) {
    if (!e.correct && e.errorType) errorCounts[e.errorType] = (errorCounts[e.errorType] ?? 0) + 1;
  }
  const confident = problems.filter((e) => typeof e.confidence === "number" && CONFIDENCE_P[e.confidence!] !== undefined);
  const calibrationGap =
    confident.length >= 4
      ? confident.reduce((s, e) => s + CONFIDENCE_P[e.confidence!], 0) / confident.length -
        confident.filter((e) => e.correct).length / confident.length
      : null;

  // ── State ──────────────────────────────────────────────────────────────
  let state: MasteryState = "unseen";
  if (input.lessonStarted || ev.length > 0) state = "introduced";
  if (correct >= 2 || input.lessonCompleted) state = "developing";
  if ((independentCorrect >= 3 && accuracy !== null && accuracy >= 0.6) || input.testedOut) state = "familiar";
  if (firstProficientAt) state = "proficient";
  if (firstProficientAt && delayedRecall) state = "mastered";
  // A failed review means the knowledge has lapsed: drop back until relearned.
  if (lastReviewFailed && masteryRank(state) > masteryRank("familiar")) state = "familiar";

  const r = retrievability(input.card, now, input.retention);
  const due = masteryRank(state) >= masteryRank("developing") && isDue(input.card, now);

  const base: Record<MasteryState, number> = {
    unseen: 0,
    introduced: 0.15,
    developing: 0.35,
    familiar: 0.55,
    proficient: 0.78,
    mastered: 0.95,
  };
  const mastery = Math.max(0, Math.min(1, base[state] + (accuracy !== null ? (accuracy - 0.7) * 0.1 : 0)));

  return {
    state,
    due,
    mastery,
    attempts: problems.length,
    correct,
    accuracy,
    independentCorrect,
    transferCorrect,
    hintRate,
    avgTimeMs,
    maxDifficultySolved,
    explanation: explanationScore(),
    calibrationGap,
    retrievability: r,
    firstProficientAt: firstProficientAt ? firstProficientAt.toISOString() : null,
    delayedRecall,
    errorCounts,
    lastActivity: ev.length ? ev[ev.length - 1].at.toISOString() : null,
    testedOut: !!input.testedOut,
  };
}

function weightedAccuracy(items: Evidence[]): number | null {
  if (!items.length) return null;
  let num = 0;
  let den = 0;
  items.forEach((e, i) => {
    const recency = 0.6 + (0.4 * (i + 1)) / items.length;
    const w = contextWeight(e.context) * recency;
    const supported = e.correct ? Math.max(0.25, 1 - 0.25 * e.hintsUsed) : 0;
    num += w * e.score * supported;
    den += w;
  });
  return den ? num / den : null;
}

function explanationScoreUpTo(explanations: Evidence[], at: Date): number | null {
  const xs = explanations.filter((e) => e.at <= at).slice(-3);
  return xs.length ? xs.reduce((s, e) => s + e.score, 0) / xs.length : null;
}

export function emptyProfile(): KnowledgeProfile {
  return computeProfile({ evidence: [] });
}
