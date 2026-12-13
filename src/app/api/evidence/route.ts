import { route, body } from "@/lib/server/api";
import { recordEvidence } from "@/lib/server/progress";
import type { AttemptContext } from "@/lib/learning/mastery";

const ALLOWED: AttemptContext[] = ["lesson-check", "recall", "teachback"];

export const POST = route(async (req, { userId }) => {
  const e = await body<{ conceptId: string; context: AttemptContext; correct: boolean; score: number; confidence?: number; response?: unknown; errorType?: string }>(req);
  if (!ALLOWED.includes(e.context)) throw new Error("Unsupported evidence context");
  return recordEvidence(userId, e.conceptId, e);
});
