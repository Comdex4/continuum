import { route, intParam, HttpError } from "@/lib/server/api";
import { getPath } from "@/lib/server/paths";
import { generateTopicLesson, getTopicLesson } from "@/lib/server/ai-features";
import { topicKey } from "@/lib/learning/project-tasks";

async function load(userId: string, params: Record<string, string>) {
  const path = await getPath(userId, intParam(params.id));
  if (!path) throw new HttpError(404, "Path not found");
  const topic = path.extras?.topics.find((t) => t.id === params.topicId);
  if (!topic) throw new HttpError(404, "Topic not found on this path");
  return { path, topic };
}

export const GET = route(async (_req, { userId, params }) => {
  const { path, topic } = await load(userId, params);
  return (await getTopicLesson(userId, topicKey(path.id, topic.id))) ?? { none: true };
});

/** Draft a lesson for a topic the catalogue doesn't teach (needs an AI provider). */
export const POST = route(async (_req, { userId, params }) => {
  const { path, topic } = await load(userId, params);
  return generateTopicLesson(userId, { key: topicKey(path.id, topic.id), topic: topic.title, goal: path.goal, route: path.order });
});
