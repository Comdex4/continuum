import { and, desc, eq, gte } from "drizzle-orm";
import { route } from "@/lib/server/api";
import { getDb, schema } from "@/lib/db/client";

export const GET = route(async (_req, { userId }) => {
  const db = await getDb();
  const since = new Date();
  since.setUTCDate(1);
  since.setUTCHours(0, 0, 0, 0);
  const rows = await db
    .select()
    .from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.userId, userId), gte(schema.aiUsage.createdAt, new Date(Date.now() - 90 * 86_400_000))))
    .orderBy(desc(schema.aiUsage.createdAt));
  const month = rows.filter((r) => r.createdAt >= since);
  const byModel: Record<string, { requests: number; input: number; output: number; cost: number }> = {};
  const byTask: Record<string, { requests: number; cost: number }> = {};
  for (const r of month) {
    const m = (byModel[r.model] ??= { requests: 0, input: 0, output: 0, cost: 0 });
    m.requests++;
    m.input += r.inputTokens;
    m.output += r.outputTokens;
    m.cost += r.costUsd;
    const t = (byTask[r.task] ??= { requests: 0, cost: 0 });
    t.requests++;
    t.cost += r.costUsd;
  }
  return {
    monthCost: month.reduce((s, r) => s + r.costUsd, 0),
    monthRequests: month.length,
    cacheHits: month.filter((r) => r.fromCache).length,
    byModel,
    byTask,
    recent: rows.slice(0, 25),
  };
});
