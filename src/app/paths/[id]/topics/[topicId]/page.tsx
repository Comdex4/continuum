import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { currentUserId } from "@/lib/server/user";
import { getPath } from "@/lib/server/paths";
import { getTopicLesson } from "@/lib/server/ai-features";
import { isAiAvailable } from "@/lib/ai/server";
import { topicKey } from "@/lib/learning/project-tasks";
import { TopicLessonView } from "@/components/paths/TopicLessonView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Topic" };

export default async function TopicPage({ params }: { params: Promise<{ id: string; topicId: string }> }) {
  const { id, topicId } = await params;
  const userId = await currentUserId();
  const path = await getPath(userId, Number(id));
  if (!path) notFound();
  const topic = path.extras?.topics.find((t) => t.id === topicId);
  if (!topic) notFound();
  const [generated, ai] = await Promise.all([getTopicLesson(userId, topicKey(path.id, topic.id)), isAiAvailable(userId)]);
  return (
    <TopicLessonView
      path={{ id: path.id, goal: path.goal }}
      topic={topic}
      ai={ai}
      generated={generated ? { ...generated, createdAt: generated.createdAt.toISOString() } : null}
    />
  );
}
