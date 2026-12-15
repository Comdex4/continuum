import { route, body, intParam, HttpError } from "@/lib/server/api";
import { getPath, pathStatus, setPathStatus, updateExtras, type ExtrasOp } from "@/lib/server/paths";

export const GET = route(async (_req, { userId, params }) => {
  const path = await getPath(userId, intParam(params.id));
  if (!path) throw new HttpError(404, "Path not found");
  return { path, status: await pathStatus(userId, path) };
});

/** Change a path's status, or tick off / add / remove its project tasks and topics. */
export const PATCH = route(async (req, { userId, params }) => {
  const input = await body<{ status?: "active" | "paused" | "archived"; change?: ExtrasOp }>(req);
  const id = intParam(params.id);
  if (input.change) return { extras: await updateExtras(userId, id, input.change) };
  if (!input.status) throw new HttpError(400, "Nothing to change");
  await setPathStatus(userId, id, input.status);
  return { ok: true };
});
