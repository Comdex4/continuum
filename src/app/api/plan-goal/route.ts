import { route, body } from "@/lib/server/api";
import { interpretGoal } from "@/lib/server/ai-features";
import { matchGoal } from "@/lib/learning/curriculum";
import { isAiAvailable } from "@/lib/ai/server";

/** Interpret a goal: with AI when configured, otherwise by graph keyword matching. */
export const POST = route(async (req, { userId }) => {
  const { goal, useAi = true } = await body<{ goal: string; useAi?: boolean }>(req);
  if (useAi && (await isAiAvailable(userId))) {
    try {
      const r = await interpretGoal(userId, goal);
      return { plannedBy: "ai", targets: r.targets, rationale: r.rationale, minutesPerDay: r.minutesPerDay };
    } catch (e) {
      const matches = matchGoal(goal).map((m) => m.conceptId);
      return { plannedBy: "graph", targets: matches, note: `AI planning failed (${e instanceof Error ? e.message : "error"}); used keyword matching.` };
    }
  }
  return { plannedBy: "graph", targets: matchGoal(goal).map((m) => m.conceptId) };
});
