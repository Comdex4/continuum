import { route, body } from "@/lib/server/api";
import { selectProblem } from "@/lib/practice/generate";
import { problemPayload } from "@/lib/practice/payload";
import { getProgress, recentAttempts } from "@/lib/server/progress";

export const POST = route(async (req, { userId }) => {
  const { conceptId, preferKinds, templateId } = await body<{ conceptId: string; preferKinds?: string[]; templateId?: string }>(req);
  if (templateId) return problemPayload(templateId, Math.floor(Math.random() * 2 ** 31));
  const p = await getProgress(userId, conceptId);
  const recent = await recentAttempts(userId, conceptId, 24);
  const weak = Object.entries(p?.profile.errorCounts ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([e]) => e);
  const ref = selectProblem(conceptId, {
    accuracy: p?.profile.accuracy,
    recentTemplateIds: recent.slice(0, 8).map((r) => r.templateId).filter(Boolean).reverse() as string[],
    recentInstances: recent,
    weakErrorTypes: weak,
    preferKinds,
  });
  if (!ref) return { none: true };
  return problemPayload(ref.templateId, ref.seed);
});
