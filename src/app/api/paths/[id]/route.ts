import { route, body, intParam, HttpError } from "@/lib/server/api";
import { getPath, pathStatus, setPathStatus } from "@/lib/server/paths";

export const GET = route(async (_req, { userId, params }) => {
  const path = await getPath(userId, intParam(params.id));
  if (!path) throw new HttpError(404, "Path not found");
  return { path, status: await pathStatus(userId, path) };
});

export const PATCH = route(async (req, { userId, params }) => {
  const { status } = await body<{ status: "active" | "paused" | "archived" }>(req);
  await setPathStatus(userId, intParam(params.id), status);
  return { ok: true };
});
