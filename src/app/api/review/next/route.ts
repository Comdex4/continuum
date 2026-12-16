import { route, body } from "@/lib/server/api";
import { reviewQueue, recentAttempts, getProgress } from "@/lib/server/progress";
import { selectProblem } from "@/lib/practice/generate";
import { problemPayload } from "@/lib/practice/payload";
import { CONCEPT_BY_ID } from "@/content/graph";
import { normalizeChoice } from "@/content/types";
import { practiceExercisesFor } from "@/content/code";

/**
 * Next review item: the most-at-risk due concept, as a fresh problem
 * (a new variant, never the same item). Interleaved by construction because
 * the queue spans concepts.
 */
export const POST = route(async (req, { userId }) => {
  const { skip = [] } = await body<{ skip?: string[] }>(req);
  const queue = (await reviewQueue(userId)).filter((q) => !skip.includes(q.conceptId));
  for (const item of queue) {
    const recent = await recentAttempts(userId, item.conceptId, 24);
    const p = await getProgress(userId, item.conceptId);
    const ref = selectProblem(item.conceptId, {
      accuracy: p?.profile.accuracy,
      recentTemplateIds: recent.slice(0, 6).map((r) => r.templateId).filter(Boolean).reverse() as string[],
      recentInstances: recent,
    });
    if (ref) return { remaining: queue.length, item, problem: problemPayload(ref.templateId, ref.seed) };
    // Code concepts: the exercise attempted least recently (unseen ones first), so a review is never the problem just solved.
    const code = practiceExercisesFor(item.conceptId);
    if (code.length) {
      const seen = recent.map((r) => r.templateId); // newest first
      const age = (id: string) => (seen.includes(`code:${id}`) ? seen.indexOf(`code:${id}`) : Infinity);
      const pick = [...code].sort((a, b) => age(b.id) - age(a.id) || a.difficulty - b.difficulty)[0];
      return { remaining: queue.length, item, codeExercise: { id: pick.id } };
    }
    const c = CONCEPT_BY_ID[item.conceptId];
    if (c.check) {
      const { options } = normalizeChoice(c.check);
      return {
        remaining: queue.length,
        item,
        check: { prompt: c.check.prompt, options: options.map((o, index) => ({ text: o.text, index })).sort(() => Math.random() - 0.5) },
      };
    }
    return { remaining: queue.length, item, recallOnly: true };
  }
  return { remaining: 0 };
});
