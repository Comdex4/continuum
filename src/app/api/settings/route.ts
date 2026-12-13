import { route, body } from "@/lib/server/api";
import { getSettings, updateSettings } from "@/lib/server/user";
import type { UserSettings } from "@/lib/db/schema";

export const GET = route(async (_req, { userId }) => getSettings(userId));

export const PUT = route(async (req, { userId }) => {
  const patch = await body<Partial<UserSettings>>(req);
  if (patch.desiredRetention !== undefined && (patch.desiredRetention < 0.7 || patch.desiredRetention > 0.97)) {
    throw new Error("Desired retention must be between 0.70 and 0.97");
  }
  return updateSettings(userId, patch);
});
