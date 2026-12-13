import { route, body, intParam } from "@/lib/server/api";
import { diagnosticAnswer, diagnosticNext } from "@/lib/server/paths";
import type { LearnerResponse } from "@/lib/practice/verify";

export const GET = route(async (_req, { userId, params }) => diagnosticNext(userId, intParam(params.id)));

export const POST = route(async (req, { userId, params }) => {
  const a = await body<{ conceptId: string; templateId?: string; seed?: number; response?: LearnerResponse; optionIndex?: number; skip?: boolean }>(req);
  return diagnosticAnswer(userId, intParam(params.id), a);
});
