import { desc, eq } from "drizzle-orm";
import { route, body } from "@/lib/server/api";
import { getDb, schema } from "@/lib/db/client";
import { templatesFor } from "@/content/lessons";
import { CONCEPT_BY_ID } from "@/content/graph";
import { problemPayload } from "@/lib/practice/payload";
import { randomSeed } from "@/lib/practice/rng";
import { instantiateById } from "@/lib/practice/generate";

export const GET = route(async (_req, { userId }) => {
  const db = await getDb();
  return db.select().from(schema.exams).where(eq(schema.exams.userId, userId)).orderBy(desc(schema.exams.startedAt)).limit(20);
});

/** Build a practice exam: interleaved problems across concepts, harder and transfer items included. */
export const POST = route(async (req, { userId }) => {
  const { conceptIds, count = 8, minutes = 30, title } = await body<{ conceptIds: string[]; count?: number; minutes?: number; title?: string }>(req);
  const pool = (Array.isArray(conceptIds) ? conceptIds : []).filter((id) => CONCEPT_BY_ID[id] && templatesFor(id).length);
  if (!pool.length) throw new Error("Choose at least one concept with practice problems.");
  const n = Math.max(3, Math.min(20, Math.round(Number(count)) || 8));
  // 0 means untimed; otherwise a whole number of minutes, at most three hours.
  const mins = Number.isFinite(Number(minutes)) ? Math.max(0, Math.min(180, Math.round(Number(minutes)))) : 30;
  const items: { templateId: string; seed: number; conceptId: string }[] = [];
  const used = new Set<string>();
  for (let i = 0; items.length < n && i < n * 6; i++) {
    const conceptId = pool[i % pool.length];
    // Exams are auto-marked, so self-assessed free-response items are left out.
    const ts = templatesFor(conceptId).filter((t) => !used.has(t.id) && instantiateById(t.id, 1)?.answer.type !== "free");
    if (!ts.length) continue;
    // Bias toward harder and transfer items: exams test independent, flexible use.
    const t = ts.sort((a, b) => b.difficulty + (b.kind === "transfer" ? 1 : 0) - (a.difficulty + (a.kind === "transfer" ? 1 : 0)) + (Math.random() - 0.5) * 2)[0];
    used.add(t.id);
    items.push({ templateId: t.id, seed: randomSeed(), conceptId });
  }
  const db = await getDb();
  const [exam] = await db
    .insert(schema.exams)
    .values({ userId, title: (typeof title === "string" && title.trim().slice(0, 200)) || `Practice exam: ${pool.map((id) => CONCEPT_BY_ID[id].title).slice(0, 3).join(", ")}${pool.length > 3 ? "…" : ""}`, config: { conceptIds: pool, minutes: mins, count: n }, items })
    .returning();
  return { exam, problems: items.map((it) => problemPayload(it.templateId, it.seed)) };
});
