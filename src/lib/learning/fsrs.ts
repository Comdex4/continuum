import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from "ts-fsrs";

/**
 * Spaced repetition via FSRS (Free Spaced Repetition Scheduler).
 * See docs/RESEARCH.md §1.2. Cards are stored as plain JSON in the database.
 */

export interface StoredCard {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: string | null;
}

export const DEFAULT_RETENTION = 0.9;

export function scheduler(requestRetention = DEFAULT_RETENTION) {
  return fsrs(
    generatorParameters({
      request_retention: requestRetention,
      maximum_interval: 365 * 3,
      enable_fuzz: true,
      // Concept reviews are generated problems, not same-day flashcard drills:
      // short-term (minute-level) learning steps don't apply.
      enable_short_term: false,
    }),
  );
}

export function toStored(card: Card): StoredCard {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
  };
}

export function fromStored(s: StoredCard): Card {
  return {
    due: new Date(s.due),
    stability: s.stability,
    difficulty: s.difficulty,
    elapsed_days: s.elapsed_days,
    scheduled_days: s.scheduled_days,
    learning_steps: s.learning_steps ?? 0,
    reps: s.reps,
    lapses: s.lapses,
    state: s.state as State,
    last_review: s.last_review ? new Date(s.last_review) : undefined,
  };
}

export function newCard(now = new Date()): StoredCard {
  return toStored(createEmptyCard(now));
}

/** Probability of recall right now (0–1). New cards return null. */
export function retrievability(card: StoredCard | null | undefined, now = new Date(), retention = DEFAULT_RETENTION): number | null {
  if (!card || card.state === State.New || !card.last_review) return null;
  return scheduler(retention).get_retrievability(fromStored(card), now, false);
}

export function review(card: StoredCard, grade: Grade, now = new Date(), retention = DEFAULT_RETENTION): StoredCard {
  const result = scheduler(retention).next(fromStored(card), now, grade);
  return toStored(result.card);
}

/**
 * Derive an FSRS grade from observed performance rather than self-report alone
 * (learners are poorly calibrated; RESEARCH.md §1.14).
 */
export function gradeFromPerformance(p: {
  correct: boolean;
  hintsUsed: number;
  timeMs?: number;
  expectedMs?: number;
  confidence?: number | null;
}): Grade {
  if (!p.correct) return Rating.Again;
  if (p.hintsUsed > 0) return Rating.Hard;
  const fast = p.timeMs !== undefined && p.expectedMs !== undefined && p.timeMs < p.expectedMs * 0.6;
  if (fast && (p.confidence ?? 0) >= 3) return Rating.Easy;
  return Rating.Good;
}

export function isDue(card: StoredCard | null | undefined, now = new Date()): boolean {
  if (!card || card.state === State.New) return false;
  return new Date(card.due).getTime() <= now.getTime();
}

export { Rating, State };
export type { Grade };
