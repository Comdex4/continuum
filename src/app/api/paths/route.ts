import { route, body } from "@/lib/server/api";
import { createPath, listPaths } from "@/lib/server/paths";

export const GET = route(async (_req, { userId }) => listPaths(userId));

export const POST = route(async (req, { userId }) => {
  const input = await body<{ goal: string; targets: string[]; minutesPerDay: number; deadline?: string | null; plannedBy: "graph" | "ai"; rationale?: string; topics?: string[] }>(req);
  return createPath(userId, input);
});
