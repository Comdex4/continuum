import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db/client";
import { CONCEPT_BY_ID } from "@/content/graph";
import { LESSONS, lessonMinutes, templatesFor } from "@/content/lessons";
import { normalizeChoice } from "@/content/types";
import {
  buildPath,
  frontier,
  isKnown,
  minutesPerDayForDeadline,
  nextProbe,
  recordProbe,
  schedulePath,
  startDiagnostic,
  type DiagnosticState,
  type PathPlan,
} from "@/lib/learning/curriculum";
import { instantiate } from "@/lib/practice/generate";
import { analyzeGoal, groupMilestones, type Milestone } from "@/lib/learning/goals";
import { estimateMinutes } from "@/lib/learning/curriculum";
import { CODE_LESSONS } from "@/content/code";
import { randomSeed } from "@/lib/practice/rng";
import { allProgress, markTestedOut, recordEvidence, submitAttempt, toProgressMap } from "./progress";
import type { LearnerResponse } from "@/lib/practice/verify";

export interface PathPreview {
  goal: string;
  plan: PathPlan;
  minutesPerDay: number;
  schedule: ReturnType<typeof schedulePath>;
  plannedBy: "graph" | "ai";
  rationale: string;
  milestones: MilestoneView[];
}

export interface MilestoneView extends Milestone {
  /** What finishing the milestone lets you do: the capstone lesson's objective. */
  outcome: string | null;
  /** Whether a timed checkpoint exam can be drawn from the milestone's concepts. */
  examinable: boolean;
}

export function objectiveOf(id: string): string | null {
  return LESSONS[id]?.objective ?? CODE_LESSONS[id]?.objective ?? null;
}

export function milestonesFor(order: string[], targets: string[], lm: Record<string, number> = lessonMinutes()): MilestoneView[] {
  return groupMilestones(order, { targets, minutesOf: (id) => estimateMinutes(id, lm[id]) }).map((m) => ({
    ...m,
    outcome: objectiveOf(m.targets.at(-1) ?? m.capstone),
    examinable: m.concepts.some((id) => templatesFor(id).length > 0),
  }));
}

export async function previewPath(
  userId: string,
  input: { goal: string; targets?: string[]; minutesPerDay?: number; deadline?: string | null; rationale?: string; plannedBy?: "graph" | "ai" },
): Promise<PathPreview> {
  const targets = input.targets?.filter((t) => CONCEPT_BY_ID[t]) ?? analyzeGoal(input.goal).matches.map((m) => m.conceptId);
  if (!targets.length) throw new Error("Couldn't match that goal to anything in the catalogue. Try naming a topic, e.g. “Navier–Stokes equations”.");
  const progress = toProgressMap(await allProgress(userId));
  const lm = lessonMinutes();
  const plan = buildPath(targets, progress, lm);
  let minutesPerDay = input.minutesPerDay ?? 45;
  if (input.deadline) minutesPerDay = Math.max(minutesPerDay, minutesPerDayForDeadline(plan, new Date(input.deadline)));
  const rationale =
    input.rationale ??
    `Matched your goal to ${targets.map((t) => CONCEPT_BY_ID[t].title).join(", ")} and included every prerequisite you haven't shown you know.`;
  return {
    goal: input.goal,
    plan,
    minutesPerDay,
    schedule: schedulePath(plan, { minutesPerDay, lessonMinutes: lm }),
    plannedBy: input.plannedBy ?? (input.targets ? "ai" : "graph"),
    rationale,
    milestones: milestonesFor(plan.order, plan.targets, lm),
  };
}

export async function createPath(
  userId: string,
  input: { goal: string; targets: string[]; minutesPerDay: number; deadline?: string | null; plannedBy: "graph" | "ai"; rationale?: string },
) {
  const preview = await previewPath(userId, input);
  const db = await getDb();
  // One active path at a time keeps "what should I do today" unambiguous.
  await db.update(schema.learningPaths).set({ status: "paused" }).where(and(eq(schema.learningPaths.userId, userId), eq(schema.learningPaths.status, "active")));
  const [row] = await db
    .insert(schema.learningPaths)
    .values({
      userId,
      goal: input.goal,
      targets: preview.plan.targets,
      order: preview.plan.order,
      minutesPerDay: preview.minutesPerDay,
      deadline: input.deadline ? new Date(input.deadline) : null,
      plannedBy: input.plannedBy,
      rationale: preview.rationale,
    })
    .returning();
  return row;
}

export type PathRow = typeof schema.learningPaths.$inferSelect;

export async function listPaths(userId: string) {
  const db = await getDb();
  return db.select().from(schema.learningPaths).where(eq(schema.learningPaths.userId, userId)).orderBy(desc(schema.learningPaths.createdAt));
}

export async function getPath(userId: string, id: number) {
  const db = await getDb();
  const [row] = await db.select().from(schema.learningPaths).where(and(eq(schema.learningPaths.userId, userId), eq(schema.learningPaths.id, id)));
  return row ?? null;
}

export async function activePath(userId: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.learningPaths)
    .where(and(eq(schema.learningPaths.userId, userId), eq(schema.learningPaths.status, "active")))
    .orderBy(desc(schema.learningPaths.createdAt))
    .limit(1);
  return row ?? null;
}

export async function setPathStatus(userId: string, id: number, status: "active" | "paused" | "archived") {
  const db = await getDb();
  if (status === "active") {
    await db.update(schema.learningPaths).set({ status: "paused" }).where(and(eq(schema.learningPaths.userId, userId), eq(schema.learningPaths.status, "active")));
  }
  await db.update(schema.learningPaths).set({ status }).where(and(eq(schema.learningPaths.userId, userId), eq(schema.learningPaths.id, id)));
}

/** Live view of a path against current progress (adapts as the learner improves). */
export async function pathStatus(userId: string, path: PathRow) {
  const progress = await allProgress(userId);
  const map = toProgressMap(progress);
  const lm = lessonMinutes();
  // Re-plan from the original targets: newly known prerequisites drop out, forgotten ones return.
  const replanned = buildPath(path.targets, map, lm);
  const order = [...new Set([...path.order.filter((id) => replanned.order.includes(id) || isKnown(id, map)), ...replanned.order])];
  const done = order.filter((id) => isKnown(id, map));
  const next = frontier(order, map);
  const remainingMinutes = replanned.totalMinutes;
  const schedule = schedulePath(replanned, { minutesPerDay: path.minutesPerDay, lessonMinutes: lm });
  return {
    order,
    done,
    next,
    remainingMinutes,
    schedule,
    progress: order.length ? done.length / order.length : 1,
    milestones: milestonesFor(order, path.targets, lm),
    projectedFinish: schedule.at(-1)?.date ?? null,
    onTrack: path.deadline ? !schedule.length || new Date(schedule.at(-1)!.date) <= path.deadline : null,
  };
}

// ---------------------------------------------------------------------------
// Placement diagnostic
// ---------------------------------------------------------------------------

function askable(id: string) {
  return templatesFor(id).some((t) => t.kind !== "transfer") || !!CONCEPT_BY_ID[id]?.check;
}

export type Probe =
  | { conceptId: string; kind: "problem"; templateId: string; seed: number; prompt: string; answerType: string; answerLabel?: string; unit?: string; options?: string[] }
  | { conceptId: string; kind: "check"; prompt: string; options: { text: string; index: number }[] };

function makeProbe(conceptId: string): Probe {
  const templates = templatesFor(conceptId).filter((t) => t.kind !== "transfer" && t.kind !== "conceptual");
  const pool = templates.length ? templates : templatesFor(conceptId).filter((t) => t.kind !== "transfer");
  const c = CONCEPT_BY_ID[conceptId];
  if (c.check && (!pool.length || Math.random() < 0.3)) {
    const { options } = normalizeChoice(c.check);
    const shuffled = options.map((o, index) => ({ text: o.text, index })).sort(() => Math.random() - 0.5);
    return { conceptId, kind: "check", prompt: c.check.prompt, options: shuffled };
  }
  const t = pool.sort((a, b) => a.difficulty - b.difficulty)[0];
  const seed = randomSeed();
  const inst = instantiate(t, seed);
  return {
    conceptId,
    kind: "problem",
    templateId: t.id,
    seed,
    prompt: inst.prompt,
    answerType: inst.answer.type,
    answerLabel: inst.answerLabel,
    unit: inst.answer.type === "numeric" ? inst.answer.unit : undefined,
    options: inst.answer.type === "choice" ? inst.answer.options : undefined,
  };
}

export async function diagnosticNext(userId: string, pathId: number) {
  const path = await getPath(userId, pathId);
  if (!path) throw new Error("Path not found");
  let state = path.diagnostic as DiagnosticState | null;
  if (!state) {
    state = startDiagnostic(path.order, askable);
    const db = await getDb();
    await db.update(schema.learningPaths).set({ diagnostic: state }).where(eq(schema.learningPaths.id, pathId));
  }
  const id = nextProbe(state);
  if (!id) return { done: true as const, state };
  return { done: false as const, state, probe: makeProbe(id), questionNumber: state.asked.length + 1 };
}

export async function diagnosticAnswer(
  userId: string,
  pathId: number,
  answer: { conceptId: string; templateId?: string; seed?: number; response?: LearnerResponse; optionIndex?: number; skip?: boolean },
) {
  const path = await getPath(userId, pathId);
  if (!path) throw new Error("Path not found");
  const state = (path.diagnostic as DiagnosticState | null) ?? startDiagnostic(path.order, askable);
  let correct = false;
  let feedback = "";
  if (answer.skip) {
    correct = false;
    feedback = "Skipped: we'll teach it.";
  } else if (answer.templateId && answer.seed !== undefined && answer.response) {
    const r = await submitAttempt(userId, { templateId: answer.templateId, seed: answer.seed, response: answer.response, context: "diagnostic" });
    if (r.result.invalid) return { invalid: true as const, message: r.result.message };
    correct = r.result.correct;
    feedback = r.result.message;
  } else if (answer.optionIndex !== undefined) {
    const c = CONCEPT_BY_ID[answer.conceptId];
    if (!c?.check) throw new Error("No check question for this concept");
    const { correctIndex } = normalizeChoice(c.check);
    correct = answer.optionIndex === correctIndex;
    feedback = correct ? "Correct." : "Not quite.";
    await recordEvidence(userId, answer.conceptId, { context: "diagnostic", correct, score: correct ? 1 : 0, response: { optionIndex: answer.optionIndex } });
  }
  const next = recordProbe(state, answer.conceptId, correct);
  const db = await getDb();
  await db.update(schema.learningPaths).set({ diagnostic: next }).where(eq(schema.learningPaths.id, pathId));
  const following = nextProbe(next);
  if (!following) {
    // Place out of everything demonstrated, except the goal itself.
    await markTestedOut(userId, next.known.filter((id) => !path.targets.includes(id)));
  }
  return { invalid: false as const, correct, feedback, done: !following, state: next };
}
