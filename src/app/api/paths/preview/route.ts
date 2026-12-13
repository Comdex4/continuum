import { route, body } from "@/lib/server/api";
import { previewPath } from "@/lib/server/paths";

export const POST = route(async (req, { userId }) => {
  const input = await body<{ goal: string; targets?: string[]; minutesPerDay?: number; deadline?: string | null; rationale?: string; plannedBy?: "graph" | "ai" }>(req);
  return previewPath(userId, input);
});
