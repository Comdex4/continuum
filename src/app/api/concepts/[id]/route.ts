import { route, HttpError } from "@/lib/server/api";
import { CONCEPT_BY_ID, COURSE_BY_ID, DEPENDENTS } from "@/content/graph";
import { hasLesson, templatesFor } from "@/content/lessons";
import { allProgress, toProgressMap } from "@/lib/server/progress";
import { missingPrerequisites } from "@/lib/learning/curriculum";
import { notesForConcept } from "@/lib/server/notes";

/** Everything the concept peek panel needs. */
export const GET = route(async (_req, { userId, params }) => {
  const c = CONCEPT_BY_ID[params.id];
  if (!c) throw new HttpError(404, "Unknown concept");
  const progress = await allProgress(userId);
  const brief = (id: string) => ({ id, title: CONCEPT_BY_ID[id].title, state: progress[id]?.state ?? "unseen" });
  return {
    concept: c,
    course: COURSE_BY_ID[c.course],
    progress: progress[c.id] ?? null,
    prereqs: c.prereqs.map(brief),
    dependents: (DEPENDENTS[c.id] ?? []).map(brief),
    missing: missingPrerequisites(c.id, toProgressMap(progress)).map(brief),
    hasLesson: hasLesson(c.id),
    practiceCount: templatesFor(c.id).length,
    notes: (await notesForConcept(userId, c.id)).map((n) => ({ id: n.id, title: n.title })),
  };
});
