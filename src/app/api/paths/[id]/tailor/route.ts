import { route, intParam, HttpError } from "@/lib/server/api";
import { getPath, pathStatus, saveExtras } from "@/lib/server/paths";
import { tailorProjectTasks } from "@/lib/server/ai-features";

/** Replace the built-in project tasks with ones written for this goal (needs an AI provider). */
export const POST = route(async (_req, { userId, params }) => {
  const path = await getPath(userId, intParam(params.id));
  if (!path) throw new HttpError(404, "Path not found");
  const status = await pathStatus(userId, path);
  const r = await tailorProjectTasks(userId, {
    goal: path.goal,
    milestones: status.milestones.map((m) => ({ capstone: m.capstone, title: m.title, concepts: m.concepts })),
    topics: status.extras.topics.map((t) => t.title),
  });
  const extras = { ...status.extras, tailored: { byCapstone: r.byCapstone, final: r.final, model: r.model || null, createdAt: new Date().toISOString() } };
  await saveExtras(path.id, extras);
  return { extras };
});

/** Go back to the built-in tasks. */
export const DELETE = route(async (_req, { userId, params }) => {
  const path = await getPath(userId, intParam(params.id));
  if (!path) throw new HttpError(404, "Path not found");
  const status = await pathStatus(userId, path);
  const { tailored: _drop, ...rest } = status.extras;
  void _drop;
  await saveExtras(path.id, rest);
  return { extras: rest };
});
