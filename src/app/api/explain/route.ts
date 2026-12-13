import { route, body } from "@/lib/server/api";
import { EXPLAIN_ACTIONS, explainStream, type ExplainAction } from "@/lib/server/ai-features";
import { ndjsonResponse } from "@/lib/ai/server";

export const POST = route(async (req, { userId }) => {
  const input = await body<{ action: ExplainAction; selection: string; conceptId?: string; context?: string }>(req);
  if (!(input.action in EXPLAIN_ACTIONS)) throw new Error("Unknown action");
  if (!input.selection?.trim()) throw new Error("Nothing selected");
  return ndjsonResponse(await explainStream(userId, input));
});
