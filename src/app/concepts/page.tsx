import type { Metadata } from "next";
import { CONCEPTS, COURSES, SUBJECTS } from "@/content/graph";
import { LESSONS } from "@/content/lessons";
import { CODE_LESSONS } from "@/content/code";
import { SIM_LIST } from "@/components/sims/meta";
import { currentUserId } from "@/lib/server/user";
import { allProgress } from "@/lib/server/progress";
import { ConceptList, type ListConcept } from "@/components/universe/ConceptList";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Concepts" };

export default async function ConceptsPage() {
  const userId = await currentUserId();
  const progress = await allProgress(userId);
  const now = Date.now();
  const concepts: ListConcept[] = CONCEPTS.map((c) => {
    const p = progress[c.id];
    return {
      id: c.id,
      title: c.title,
      summary: c.summary,
      course: c.course,
      level: c.level,
      minutes: c.minutes,
      prereqs: c.prereqs.length,
      authored: !!LESSONS[c.id] || !!CODE_LESSONS[c.id],
      instrument: SIM_LIST.some((s) => s.conceptId === c.id),
      state: p?.state ?? "unseen",
      testedOut: p?.testedOut ?? false,
      due: !!p?.due && new Date(p.due).getTime() <= now,
    };
  });
  return (
    <ConceptList
      subjects={SUBJECTS.map((s) => ({ id: s.id, name: s.name, description: s.description }))}
      courses={[...COURSES].sort((a, b) => a.order - b.order).map((c) => ({ id: c.id, name: c.name, subject: c.subject, order: c.order }))}
      concepts={concepts}
    />
  );
}
