import { route, body } from "@/lib/server/api";
import { logActivity, updateLesson } from "@/lib/server/progress";

export const POST = route(async (req, { userId, params }) => {
  const p = await body<{ stage?: number; completed?: boolean; elapsedMs?: number }>(req);
  if (p.elapsedMs) await logActivity(userId, "lesson", params.id, p.elapsedMs);
  return updateLesson(userId, params.id, p);
});
