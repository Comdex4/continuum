import { route, intParam, HttpError } from "@/lib/server/api";
import { threadMessages } from "@/lib/server/ai-features";

export const GET = route(async (_req, { userId, params }) => {
  const t = await threadMessages(userId, intParam(params.id));
  if (!t) throw new HttpError(404, "Conversation not found");
  return t;
});
