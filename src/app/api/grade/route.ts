import { route, body } from "@/lib/server/api";
import { gradeExplanation } from "@/lib/server/ai-features";
import { recordEvidence } from "@/lib/server/progress";
import { isAiAvailable } from "@/lib/ai/server";

/**
 * Grade a free-text explanation. With AI: rubric grading against key ideas.
 * Without: the client falls back to self-assessment (selfScore).
 */
export const POST = route(async (req, { userId }) => {
  const input = await body<{
    conceptId: string;
    context: "recall" | "teachback";
    prompt: string;
    keyIdeas: string[];
    modelAnswer: string;
    response: string;
    selfScore?: number;
    confidence?: number;
  }>(req);
  if (input.selfScore !== undefined) {
    const score = Math.max(0, Math.min(1, input.selfScore));
    const progress = await recordEvidence(userId, input.conceptId, {
      context: input.context,
      correct: score >= 0.6,
      score: score * 0.8, // self-assessment is weaker evidence than rubric grading
      confidence: input.confidence,
      response: { text: input.response, self: true },
    });
    return { graded: "self", score, progress };
  }
  if (!(await isAiAvailable(userId))) return { graded: "unavailable" };
  const grade = await gradeExplanation(userId, input);
  const progress = await recordEvidence(userId, input.conceptId, {
    context: input.context,
    correct: grade.score >= 0.6,
    score: grade.score,
    confidence: input.confidence,
    response: { text: input.response, grade },
  });
  return { graded: "ai", ...grade, progress };
});
