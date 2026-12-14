import "server-only";
import { and, asc, desc, eq, gte, inArray, like, lte } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import { CONCEPT_BY_ID } from "@/content/graph";
import { TEMPLATE_BY_ID, templatesFor } from "@/content/lessons";
import type { ErrorType } from "@/content/types";
import { gradeFromPerformance, newCard, retrievability, review, type StoredCard } from "@/lib/learning/fsrs";
import { computeProfile, emptyProfile, type AttemptContext, type Evidence, type KnowledgeProfile, type MasteryState } from "@/lib/learning/mastery";
import type { ProgressMap } from "@/lib/learning/curriculum";
import { instantiate } from "@/lib/practice/generate";
import { verify, type LearnerResponse, type VerifyResult } from "@/lib/practice/verify";
import { getSettings } from "./user";
import { EXERCISE_BY_ID, exercisesFor } from "@/content/code";
import { sameOutput } from "@/lib/code/compare";

/**
 * Progress services: the only code that writes learning evidence. Every
 * answer is re-verified on the server from (templateId, seed), so the client
 * can't report its own correctness.
 */

export interface ConceptProgressView {
  conceptId: string;
  state: MasteryState;
  profile: KnowledgeProfile;
  due: string | null;
  testedOut: boolean;
  lessonStage: number;
  lessonStartedAt: string | null;
  lessonCompletedAt: string | null;
  retrievability: number | null;
}

type Row = typeof schema.conceptProgress.$inferSelect;

function view(row: Row, now = new Date()): ConceptProgressView {
  const profile = row.profile ?? emptyProfile();
  return {
    conceptId: row.conceptId,
    state: row.state,
    profile,
    due: row.due ? row.due.toISOString() : null,
    testedOut: row.testedOut,
    lessonStage: row.lessonStage,
    lessonStartedAt: row.lessonStartedAt?.toISOString() ?? null,
    lessonCompletedAt: row.lessonCompletedAt?.toISOString() ?? null,
    retrievability: retrievability(row.card, now),
  };
}

export async function allProgress(userId: string): Promise<Record<string, ConceptProgressView>> {
  const db = await getDb();
  const rows = await db.select().from(schema.conceptProgress).where(eq(schema.conceptProgress.userId, userId));
  const now = new Date();
  return Object.fromEntries(rows.map((r) => [r.conceptId, view(r, now)]));
}

export function toProgressMap(p: Record<string, ConceptProgressView>): ProgressMap {
  return Object.fromEntries(Object.values(p).map((v) => [v.conceptId, { state: v.state, testedOut: v.testedOut }]));
}

export async function getProgress(userId: string, conceptId: string): Promise<ConceptProgressView | null> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.conceptProgress)
    .where(and(eq(schema.conceptProgress.userId, userId), eq(schema.conceptProgress.conceptId, conceptId)));
  return row ? view(row) : null;
}

async function ensureRow(userId: string, conceptId: string): Promise<Row> {
  const db = await getDb();
  await db.insert(schema.conceptProgress).values({ userId, conceptId }).onConflictDoNothing();
  const [row] = await db
    .select()
    .from(schema.conceptProgress)
    .where(and(eq(schema.conceptProgress.userId, userId), eq(schema.conceptProgress.conceptId, conceptId)));
  return row;
}

/** Rebuild a concept's knowledge profile from all of its evidence. */
export async function recompute(userId: string, conceptId: string, patch: Partial<Row> = {}): Promise<ConceptProgressView> {
  const db = await getDb();
  const row = { ...(await ensureRow(userId, conceptId)), ...patch };
  const rows = await db
    .select()
    .from(schema.attempts)
    .where(and(eq(schema.attempts.userId, userId), eq(schema.attempts.conceptId, conceptId)))
    .orderBy(asc(schema.attempts.createdAt));
  const evidence: Evidence[] = rows.map((a) => ({
    at: a.createdAt,
    context: a.context as AttemptContext,
    correct: a.correct,
    score: a.score,
    hintsUsed: a.hintsUsed,
    timeMs: a.timeMs,
    difficulty: a.difficulty,
    kind: a.kind,
    confidence: a.confidence,
    errorType: (a.errorType as ErrorType | null) ?? null,
  }));
  const settings = await getSettings(userId);
  const profile = computeProfile({
    evidence,
    card: row.card,
    lessonStarted: !!row.lessonStartedAt,
    lessonCompleted: !!row.lessonCompletedAt,
    hasTransfer: templatesFor(conceptId).some((t) => t.kind === "transfer") || exercisesFor(conceptId).some((x) => x.kind === "transfer"),
    testedOut: row.testedOut,
    retention: settings.desiredRetention,
  });
  const next = {
    ...patch,
    state: profile.state,
    profile,
    due: row.card ? new Date(row.card.due) : null,
    updatedAt: new Date(),
  };
  const [updated] = await db
    .update(schema.conceptProgress)
    .set(next)
    .where(and(eq(schema.conceptProgress.userId, userId), eq(schema.conceptProgress.conceptId, conceptId)))
    .returning();
  return view(updated);
}

/** Schedule (or reschedule) a concept's spaced-review card. */
async function scheduleCard(userId: string, row: Row, grade: Parameters<typeof review>[1] | null): Promise<StoredCard> {
  const db = await getDb();
  const settings = await getSettings(userId);
  const before = row.card ?? null;
  const base = before ?? newCard();
  const after = review(base, grade ?? 3, new Date(), settings.desiredRetention);
  await db.insert(schema.reviewLogs).values({
    userId,
    itemKey: `concept:${row.conceptId}`,
    rating: grade ?? 3,
    before,
    after,
  });
  return after;
}

export interface SubmitInput {
  templateId: string;
  seed: number;
  response: LearnerResponse;
  context: AttemptContext;
  hintsUsed?: number;
  timeMs?: number;
  confidence?: number | null;
}

export interface SubmitResult {
  result: VerifyResult;
  solution: string[];
  progress: ConceptProgressView | null;
  /** State before the attempt, so the UI can announce real changes. */
  previousState: MasteryState | null;
}

export async function submitAttempt(userId: string, input: SubmitInput): Promise<SubmitResult> {
  const template = TEMPLATE_BY_ID[input.templateId];
  if (!template) throw new Error(`Unknown problem template: ${input.templateId}`);
  const instance = instantiate(template, input.seed);
  const result = verify(instance, input.response);
  if (result.invalid || result.needsGrading) {
    return { result, solution: instance.solution, progress: null, previousState: null };
  }
  const db = await getDb();
  const row = await ensureRow(userId, template.conceptId);
  const previousState = row.state;
  const hintsUsed = Math.max(0, input.hintsUsed ?? 0);
  await db.insert(schema.attempts).values({
    userId,
    conceptId: template.conceptId,
    templateId: template.id,
    seed: input.seed,
    context: input.context,
    kind: template.kind,
    difficulty: template.difficulty,
    correct: result.correct,
    score: result.score,
    errorType: result.errorType ?? null,
    response: input.response,
    hintsUsed,
    timeMs: input.timeMs ?? null,
    confidence: input.confidence ?? null,
  });
  if (input.timeMs) {
    await db.insert(schema.activity).values({ userId, kind: input.context, conceptId: template.conceptId, durationMs: Math.min(input.timeMs, 15 * 60_000) });
  }

  const card = await maybeSchedule(userId, row, { context: input.context, correct: result.correct, hintsUsed, timeMs: input.timeMs, expectedMs: template.difficulty * 45_000, confidence: input.confidence });
  const progress = await recompute(userId, template.conceptId, { card });
  return { result, solution: instance.solution, progress, previousState };
}

/** Non-problem evidence: recall prompts, teach-back, inline lesson checks. */
/**
 * Spaced repetition: a review attempt (or practice on a due concept) is an
 * FSRS review graded from performance, not from self-report. A first
 * unaided success in practice starts the forgetting clock.
 */
async function maybeSchedule(
  userId: string,
  row: Row,
  a: { context: AttemptContext; correct: boolean; hintsUsed: number; timeMs?: number; expectedMs: number; confidence?: number | null },
): Promise<StoredCard | null> {
  let card = row.card;
  const isDue = card && new Date(card.due) <= new Date();
  if (a.context === "review" || ((a.context === "practice" || a.context === "exam") && isDue)) {
    const grade = gradeFromPerformance({ correct: a.correct, hintsUsed: a.hintsUsed, timeMs: a.timeMs, expectedMs: a.expectedMs, confidence: a.confidence });
    card = await scheduleCard(userId, row, grade);
  } else if (!card && a.correct && a.hintsUsed === 0 && (a.context === "practice" || a.context === "lesson-independent")) {
    card = await scheduleCard(userId, row, 3);
  }
  return card;
}

export interface CodeAttemptInput {
  exerciseId: string;
  context: AttemptContext;
  language: string;
  /** The learner's code (or, for predict exercises, their predicted output). */
  code: string;
  correct: boolean;
  /** Fraction of tests passed. */
  score: number;
  errorType?: string | null;
  hintsUsed?: number;
  timeMs?: number;
  confidence?: number;
}

const CODE_CONTEXTS: AttemptContext[] = ["lesson-check", "lesson-guided", "lesson-independent", "lesson-mastery", "practice", "review"];

/**
 * Record an attempt at a code exercise. Code runs (and is judged) in the
 * learner's own browser sandbox, so for programs the verdict comes from the
 * client: Continuum is single-user and self-hosted, and running submitted code
 * on the server would need a second sandbox. Predictions are re-checked here.
 */
export async function recordCodeAttempt(userId: string, input: CodeAttemptInput) {
  const ex = EXERCISE_BY_ID[input.exerciseId];
  if (!ex) throw new Error(`Unknown exercise: ${input.exerciseId}`);
  if (!CODE_CONTEXTS.includes(input.context)) throw new Error("Unsupported context");
  let correct = !!input.correct;
  let score = Math.max(0, Math.min(1, Number(input.score) || 0));
  if (ex.type === "predict") {
    correct = sameOutput(String(input.code ?? ""), ex.output);
    score = correct ? 1 : 0;
  }
  const db = await getDb();
  const row = await ensureRow(userId, ex.conceptId);
  const previousState = row.state;
  const hintsUsed = Math.max(0, Math.floor(input.hintsUsed ?? 0));
  const timeMs = input.timeMs ? Math.max(0, Math.floor(input.timeMs)) : undefined;
  await db.insert(schema.attempts).values({
    userId,
    conceptId: ex.conceptId,
    templateId: `code:${ex.id}`,
    context: input.context,
    kind: ex.kind ?? "standard",
    difficulty: ex.difficulty,
    correct,
    score,
    errorType: correct ? null : (input.errorType ?? null),
    response: { language: input.language, code: String(input.code ?? "").slice(0, 20_000) },
    hintsUsed,
    timeMs: timeMs ?? null,
    confidence: input.confidence ?? null,
  });
  if (timeMs) await db.insert(schema.activity).values({ userId, kind: input.context, conceptId: ex.conceptId, durationMs: Math.min(timeMs, 15 * 60_000) });
  const card = await maybeSchedule(userId, row, { context: input.context, correct, hintsUsed, timeMs, expectedMs: ex.difficulty * 4 * 60_000, confidence: input.confidence });
  const progress = await recompute(userId, ex.conceptId, { card });
  return { correct, progress, previousState };
}

export async function recordEvidence(
  userId: string,
  conceptId: string,
  e: { context: AttemptContext; correct: boolean; score: number; confidence?: number | null; response?: unknown; errorType?: string | null },
) {
  if (!CONCEPT_BY_ID[conceptId]) throw new Error(`Unknown concept: ${conceptId}`);
  const db = await getDb();
  await ensureRow(userId, conceptId);
  await db.insert(schema.attempts).values({
    userId,
    conceptId,
    context: e.context,
    kind: e.context,
    difficulty: 2,
    correct: e.correct,
    score: Math.max(0, Math.min(1, e.score)),
    errorType: e.errorType ?? null,
    response: e.response ?? null,
    confidence: e.confidence ?? null,
  });
  return recompute(userId, conceptId);
}

export async function updateLesson(userId: string, conceptId: string, p: { stage?: number; completed?: boolean }) {
  if (!CONCEPT_BY_ID[conceptId]) throw new Error(`Unknown concept: ${conceptId}`);
  const row = await ensureRow(userId, conceptId);
  const patch: Partial<Row> = {};
  if (!row.lessonStartedAt) patch.lessonStartedAt = new Date();
  if (p.stage !== undefined && p.stage > row.lessonStage) patch.lessonStage = p.stage;
  if (p.completed && !row.lessonCompletedAt) {
    patch.lessonCompletedAt = new Date();
    // Completing a lesson schedules the first review; it does not imply mastery.
    if (!row.card) patch.card = await scheduleCard(userId, row, 3);
  }
  return recompute(userId, conceptId, patch);
}

/** Mark concepts as known from a placement diagnostic. */
export async function markTestedOut(userId: string, conceptIds: string[]) {
  for (const id of conceptIds) {
    if (!CONCEPT_BY_ID[id]) continue;
    const row = await ensureRow(userId, id);
    if (row.testedOut) continue;
    // Tested-out concepts still get a review card, so a wrong placement surfaces.
    const card = row.card ?? (await scheduleCard(userId, row, 3));
    await recompute(userId, id, { testedOut: true, card });
  }
}

export interface ReviewItem {
  conceptId: string;
  title: string;
  retrievability: number | null;
  due: string;
  overdueDays: number;
}

/** Concepts whose review is due, most-at-risk first. */
export async function reviewQueue(userId: string, horizon = new Date()): Promise<ReviewItem[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.conceptProgress)
    .where(and(eq(schema.conceptProgress.userId, userId), lte(schema.conceptProgress.due, horizon)));
  const now = new Date();
  return rows
    .filter((r) => r.card && CONCEPT_BY_ID[r.conceptId])
    .map((r) => ({
      conceptId: r.conceptId,
      title: CONCEPT_BY_ID[r.conceptId].title,
      retrievability: retrievability(r.card, now),
      due: r.due!.toISOString(),
      overdueDays: Math.max(0, (now.getTime() - r.due!.getTime()) / 86_400_000),
    }))
    .sort((a, b) => (a.retrievability ?? 1) - (b.retrievability ?? 1));
}

/** Upcoming review load per day for the next `days` days. */
export async function reviewForecast(userId: string, days = 14): Promise<{ date: string; count: number }[]> {
  const db = await getDb();
  const end = new Date(Date.now() + days * 86_400_000);
  const rows = await db
    .select({ due: schema.conceptProgress.due })
    .from(schema.conceptProgress)
    .where(and(eq(schema.conceptProgress.userId, userId), lte(schema.conceptProgress.due, end)));
  const cards = await db
    .select({ due: schema.flashcards.due })
    .from(schema.flashcards)
    .where(and(eq(schema.flashcards.userId, userId), lte(schema.flashcards.due, end), eq(schema.flashcards.suspended, false)));
  const out: { date: string; count: number }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < days; i++) {
    const d = new Date(today.getTime() + i * 86_400_000);
    out.push({ date: d.toISOString().slice(0, 10), count: 0 });
  }
  for (const r of [...rows, ...cards]) {
    if (!r.due) continue;
    const idx = Math.max(0, Math.floor((r.due.getTime() - today.getTime()) / 86_400_000));
    if (idx < days) out[idx].count++;
  }
  return out;
}

export async function recentAttempts(userId: string, conceptId: string, limit = 12) {
  const db = await getDb();
  return db
    .select()
    .from(schema.attempts)
    .where(and(eq(schema.attempts.userId, userId), eq(schema.attempts.conceptId, conceptId)))
    .orderBy(desc(schema.attempts.createdAt))
    .limit(limit);
}

export async function studyMinutes(userId: string, sinceDays = 7): Promise<{ date: string; minutes: number }[]> {
  const db = await getDb();
  const since = new Date(Date.now() - sinceDays * 86_400_000);
  const rows = await db
    .select()
    .from(schema.activity)
    .where(and(eq(schema.activity.userId, userId), gte(schema.activity.createdAt, since)));
  const byDay = new Map<string, number>();
  for (const r of rows) {
    const k = r.createdAt.toISOString().slice(0, 10);
    byDay.set(k, (byDay.get(k) ?? 0) + r.durationMs / 60_000);
  }
  const out = [];
  for (let i = sinceDays - 1; i >= 0; i--) {
    const k = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date: k, minutes: Math.round(byDay.get(k) ?? 0) });
  }
  return out;
}

export async function logActivity(userId: string, kind: string, conceptId: string | null, durationMs: number) {
  const db = await getDb();
  await db.insert(schema.activity).values({ userId, kind, conceptId, durationMs: Math.max(0, Math.min(durationMs, 30 * 60_000)) });
}

/** Most frequent recent error types across all concepts. */
export async function errorSummary(userId: string, sinceDays = 30) {
  const db = await getDb();
  const since = new Date(Date.now() - sinceDays * 86_400_000);
  const rows = await db
    .select({ errorType: schema.attempts.errorType, conceptId: schema.attempts.conceptId })
    .from(schema.attempts)
    .where(and(eq(schema.attempts.userId, userId), gte(schema.attempts.createdAt, since), eq(schema.attempts.correct, false)));
  const counts: Record<string, number> = {};
  for (const r of rows) if (r.errorType) counts[r.errorType] = (counts[r.errorType] ?? 0) + 1;
  return counts;
}

export async function conceptsByIds(userId: string, ids: string[]) {
  if (!ids.length) return [];
  const db = await getDb();
  return db
    .select()
    .from(schema.conceptProgress)
    .where(and(eq(schema.conceptProgress.userId, userId), inArray(schema.conceptProgress.conceptId, ids)));
}

/** A review without a generated problem (check question or self-rated recall). */
export async function reviewConceptDirect(userId: string, conceptId: string, input: { correct: boolean; rating: 1 | 2 | 3 | 4; response?: unknown }) {
  if (!CONCEPT_BY_ID[conceptId]) throw new Error(`Unknown concept: ${conceptId}`);
  const db = await getDb();
  const row = await ensureRow(userId, conceptId);
  await db.insert(schema.attempts).values({
    userId,
    conceptId,
    context: "review",
    kind: "check",
    difficulty: 2,
    correct: input.correct,
    score: input.correct ? 1 : 0,
    response: input.response ?? null,
  });
  const card = await scheduleCard(userId, row, input.rating);
  return recompute(userId, conceptId, { card });
}

/** Per code exercise: attempted, solved, and solved in a review or practice without hints. */
export async function codeExerciseStatus(userId: string): Promise<Record<string, { attempts: number; solved: boolean; lastAt: string }>> {
  const db = await getDb();
  const rows = await db
    .select({ templateId: schema.attempts.templateId, correct: schema.attempts.correct, createdAt: schema.attempts.createdAt })
    .from(schema.attempts)
    .where(and(eq(schema.attempts.userId, userId), like(schema.attempts.templateId, "code:%")));
  const out: Record<string, { attempts: number; solved: boolean; lastAt: string }> = {};
  for (const r of rows) {
    const id = r.templateId!.slice(5);
    const o = (out[id] ??= { attempts: 0, solved: false, lastAt: r.createdAt.toISOString() });
    o.attempts++;
    o.solved ||= r.correct;
    if (r.createdAt.toISOString() > o.lastAt) o.lastAt = r.createdAt.toISOString();
  }
  return out;
}
