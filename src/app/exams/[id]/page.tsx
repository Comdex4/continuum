import type { Metadata } from "next";
import { ExamRunner } from "@/components/exams/ExamRunner";

export const metadata: Metadata = { title: "Practice exam" };

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ExamRunner id={Number(id)} />;
}
