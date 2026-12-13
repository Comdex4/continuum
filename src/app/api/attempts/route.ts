import { route, body } from "@/lib/server/api";
import { submitAttempt, type SubmitInput } from "@/lib/server/progress";
import { instantiateById } from "@/lib/practice/generate";
import { recordEvidence } from "@/lib/server/progress";
import { TEMPLATE_BY_ID } from "@/content/lessons";

/** Submit an answer. The server re-generates the problem from (templateId, seed) and verifies it. */
export const POST = route(async (req, { userId }) => {
  const input = await body<SubmitInput & { reveal?: boolean }>(req);
  if (input.reveal) {
    // Revealing the solution before answering counts as an unsuccessful attempt.
    const inst = instantiateById(input.templateId, input.seed);
    const t = TEMPLATE_BY_ID[input.templateId];
    if (!inst || !t) throw new Error("Unknown problem");
    const progress = await recordEvidence(userId, t.conceptId, { context: input.context, correct: false, score: 0, response: { reveal: true } });
    return { result: { correct: false, score: 0, message: "Solution shown." }, solution: inst.solution, progress, previousState: null };
  }
  return submitAttempt(userId, input);
});
