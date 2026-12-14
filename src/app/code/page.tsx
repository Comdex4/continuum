import type { Metadata } from "next";
import { PROGRAMMING_COURSES, PROGRAMMING_CONCEPTS } from "@/content/code/graph";
import { CODE_LESSONS, PROBLEM_SET, practiceExercisesFor } from "@/content/code";
import { languagesOf } from "@/lib/code/starter";
import { currentUserId } from "@/lib/server/user";
import { allProgress, codeExerciseStatus } from "@/lib/server/progress";
import { CodeHub, type HubConcept, type HubProblem } from "@/components/code/CodeHub";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Code" };

export default async function CodePage() {
  const userId = await currentUserId();
  const [progress, status] = await Promise.all([allProgress(userId), codeExerciseStatus(userId)]);
  const now = Date.now();
  const concepts: HubConcept[] = PROGRAMMING_CONCEPTS.map((c) => {
    const p = progress[c.id];
    const ex = practiceExercisesFor(c.id);
    return {
      id: c.id,
      title: c.title,
      summary: c.summary,
      course: c.course,
      minutes: c.minutes,
      hasLesson: !!CODE_LESSONS[c.id],
      exercises: ex.length,
      solved: ex.filter((e) => status[e.id]?.solved).length,
      state: p?.state ?? "unseen",
      due: !!p?.due && new Date(p.due).getTime() <= now,
      started: !!p?.lessonStartedAt,
      completed: !!p?.lessonCompletedAt,
    };
  });
  const problems: HubProblem[] = PROBLEM_SET.map((e) => ({
    id: e.id,
    title: e.title,
    conceptId: e.conceptId,
    difficulty: e.difficulty,
    tags: e.tags ?? [],
    languages: languagesOf(e),
    status: status[e.id]?.solved ? "solved" : status[e.id] ? "attempted" : "new",
  }));
  return <CodeHub courses={PROGRAMMING_COURSES.map((c) => ({ id: c.id, name: c.name, description: c.description }))} concepts={concepts} problems={problems} />;
}
