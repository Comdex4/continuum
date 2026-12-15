import { route, body } from "@/lib/server/api";
import { interpretGoal } from "@/lib/server/ai-features";
import { analyzeGoal } from "@/lib/learning/goals";
import { isAiAvailable } from "@/lib/ai/server";

export interface GoalInterpretation {
  plannedBy: "graph" | "ai";
  targets: string[];
  /** For graph matching: the words in the goal that selected each destination. */
  evidence: Record<string, string[]>;
  /** Topics the goal mentions that the catalogue doesn't teach. */
  uncovered: string[];
  rationale?: string;
  minutesPerDay?: number;
  note?: string;
}

/** Interpret a goal: with AI when configured, otherwise by graph keyword matching. */
export const POST = route(async (req, { userId }): Promise<GoalInterpretation> => {
  const { goal, useAi = true } = await body<{ goal: string; useAi?: boolean }>(req);
  const graph = analyzeGoal(goal);
  const evidence = Object.fromEntries(graph.matches.map((m) => [m.conceptId, m.evidence]));
  const fromGraph = { plannedBy: "graph" as const, targets: graph.matches.map((m) => m.conceptId), evidence, uncovered: graph.uncovered };
  if (useAi && (await isAiAvailable(userId))) {
    try {
      const r = await interpretGoal(userId, goal);
      return {
        plannedBy: "ai",
        targets: r.targets,
        evidence: Object.fromEntries(r.targets.filter((t) => evidence[t]).map((t) => [t, evidence[t]])),
        uncovered: r.uncovered ?? graph.uncovered,
        rationale: r.rationale,
        minutesPerDay: r.minutesPerDay,
      };
    } catch (e) {
      return { ...fromGraph, note: `AI planning failed (${e instanceof Error ? e.message : "error"}); used keyword matching.` };
    }
  }
  return fromGraph;
});
