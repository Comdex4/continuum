import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CONCEPT_BY_ID, COURSE_BY_ID, SUBJECT_BY_ID } from "@/content/graph";
import { LESSONS } from "@/content/lessons";
import { currentUserId } from "@/lib/server/user";
import { allProgress } from "@/lib/server/progress";
import { getGeneratedLesson } from "@/lib/server/ai-features";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { GeneratedLessonView } from "@/components/lesson/GeneratedLessonView";
import { CodeLessonPlayer } from "@/components/code/CodeLessonPlayer";
import { CODE_LESSONS } from "@/content/code";
import { SIM_LIST } from "@/components/sims/meta";
import type { MasteryState } from "@/lib/learning/mastery";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: CONCEPT_BY_ID[id]?.title ?? "Lesson" };
}

export default async function LearnPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const { id } = await params;
  const { from } = await searchParams;
  const concept = CONCEPT_BY_ID[id];
  if (!concept) notFound();
  const userId = await currentUserId();
  const progress = await allProgress(userId);
  const course = COURSE_BY_ID[concept.course];
  const ctx = {
    concept,
    course,
    subject: SUBJECT_BY_ID[course.subject],
    progress: progress[id] ?? null,
    prereqs: concept.prereqs.map((p) => ({ id: p, title: CONCEPT_BY_ID[p].title, state: (progress[p]?.state ?? "unseen") as MasteryState })),
    trail: (from ?? "").split(",").filter((x) => CONCEPT_BY_ID[x]).map((x) => ({ id: x, title: CONCEPT_BY_ID[x].title })),
    instruments: SIM_LIST.filter((s) => s.conceptId === id),
  };
  const codeLesson = CODE_LESSONS[id];
  if (codeLesson) return <CodeLessonPlayer lesson={codeLesson} {...ctx} />;
  const lesson = LESSONS[id];
  if (lesson) return <LessonPlayer lesson={lesson} {...ctx} />;
  const generated = await getGeneratedLesson(userId, id);
  return <GeneratedLessonView generated={generated ? { ...generated, createdAt: generated.createdAt.toISOString() } : null} {...ctx} />;
}
