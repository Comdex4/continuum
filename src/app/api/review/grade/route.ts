import { route, body } from "@/lib/server/api";
import { reviewConceptDirect } from "@/lib/server/progress";
import { CONCEPT_BY_ID } from "@/content/graph";
import { normalizeChoice } from "@/content/types";

export const POST = route(async (req, { userId }) => {
  const { conceptId, optionIndex, selfRating } = await body<{ conceptId: string; optionIndex?: number; selfRating?: 1 | 2 | 3 | 4 }>(req);
  const c = CONCEPT_BY_ID[conceptId];
  if (!c) throw new Error("Unknown concept");
  if (optionIndex !== undefined && c.check) {
    const { correctIndex, options } = normalizeChoice(c.check);
    const correct = optionIndex === correctIndex;
    const progress = await reviewConceptDirect(userId, conceptId, { correct, rating: correct ? 3 : 1, response: { optionIndex } });
    return { correct, explanation: c.check.explanation ?? null, feedback: options[optionIndex]?.feedback ?? null, progress };
  }
  const rating = selfRating ?? 3;
  const progress = await reviewConceptDirect(userId, conceptId, { correct: rating > 1, rating, response: { self: rating } });
  return { correct: rating > 1, progress };
});
