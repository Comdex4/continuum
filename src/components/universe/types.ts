import type { UniverseLayout } from "@/lib/universe/layout";
import type { MasteryState } from "@/lib/learning/mastery";

export interface UniverseConcept {
  id: string;
  title: string;
  course: string;
  summary: string;
  prereqs: string[];
  level: number;
  minutes: number;
  authored: boolean;
  state: MasteryState;
  testedOut: boolean;
  due: boolean;
  retrievability: number | null;
}

export interface UniverseData {
  layout: UniverseLayout;
  subjects: { id: string; name: string }[];
  courses: { id: string; name: string; subject: string; order: number }[];
  concepts: UniverseConcept[];
  path: { id: number; goal: string; order: string[]; next: string[]; progress: number } | null;
  focus: string | null;
}
