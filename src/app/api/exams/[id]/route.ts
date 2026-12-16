import { and, eq } from "drizzle-orm";
import { route, body, intParam, HttpError } from "@/lib/server/api";
import { getDb, schema } from "@/lib/db/client";
import { problemPayload } from "@/lib/practice/payload";
import { submitAttempt } from "@/lib/server/progress";
import { instantiateById } from "@/lib/practice/generate";
import { CONCEPT_BY_ID } from "@/content/graph";
import type { LearnerResponse } from "@/lib/practice/verify";

async function load(userId: string, id: number) {
  const db = await getDb();
  const [exam] = await db.select().from(schema.exams).where(and(eq(schema.exams.userId, userId), eq(schema.exams.id, id)));
  if (!exam) throw new HttpError(404, "Exam not found");
  return exam;
}

export const GET = route(async (_req, { userId, params }) => {
  const exam = await load(userId, intParam(params.id));
  return { exam, problems: exam.items.map((it) => problemPayload(it.templateId, it.seed)) };
});

/** Discard an exam that was never submitted (e.g. one whose time ran out unanswered). */
export const DELETE = route(async (_req, { userId, params }) => {
  const exam = await load(userId, intParam(params.id));
  if (exam.submittedAt) throw new HttpError(409, "Submitted exams are kept as a record.");
  const db = await getDb();
  await db.delete(schema.exams).where(and(eq(schema.exams.userId, userId), eq(schema.exams.id, exam.id)));
  return { ok: true };
});

/** Submit all answers. Each is verified, recorded as exam evidence, and summarised with remediation. */
export const POST = route(async (req, { userId, params }) => {
  const exam = await load(userId, intParam(params.id));
  if (exam.submittedAt) throw new Error("This exam was already submitted.");
  const { responses, elapsedMs } = await body<{ responses: (LearnerResponse | null)[]; elapsedMs?: number }>(req);
  const results = [];
  for (let i = 0; i < exam.items.length; i++) {
    const it = exam.items[i];
    const r = responses[i];
    const inst = instantiateById(it.templateId, it.seed)!;
    if (!r || (("text" in r) && !r.text?.trim())) {
      results.push({ conceptId: it.conceptId, correct: false, score: 0, message: "Not answered.", errorType: null, solution: inst.solution });
      continue;
    }
    const s = await submitAttempt(userId, { templateId: it.templateId, seed: it.seed, response: r, context: "exam" });
    const v = s.result;
    results.push({
      conceptId: it.conceptId,
      correct: v.invalid ? false : v.correct,
      score: v.invalid ? 0 : v.score,
      message: v.message,
      errorType: v.errorType ?? null,
      solution: inst.solution,
    });
  }
  const byConcept: Record<string, { total: number; score: number }> = {};
  for (const r of results) {
    const b = (byConcept[r.conceptId] ??= { total: 0, score: 0 });
    b.total++;
    b.score += r.score;
  }
  const errors: Record<string, number> = {};
  for (const r of results) if (r.errorType) errors[r.errorType] = (errors[r.errorType] ?? 0) + 1;
  const score = results.reduce((s, r) => s + r.score, 0) / results.length;
  const remediation = Object.entries(byConcept)
    .filter(([, b]) => b.score / b.total < 0.6)
    .map(([id]) => ({ conceptId: id, title: CONCEPT_BY_ID[id].title }));
  // The clock can run on while a tab sits closed; never report more than the time allowed.
  const minutes = (exam.config as { minutes?: number } | null)?.minutes ?? 0;
  const limitMs = minutes > 0 ? minutes * 60_000 : null;
  const elapsed = elapsedMs == null ? null : limitMs ? Math.min(elapsedMs, limitMs) : elapsedMs;
  const summary = { results, byConcept, errors, remediation, elapsedMs: elapsed };
  const db = await getDb();
  await db.update(schema.exams).set({ responses, results: summary, score, submittedAt: new Date() }).where(eq(schema.exams.id, exam.id));
  return { score, ...summary };
});
