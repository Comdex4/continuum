/** Tutor modes, shared with the client (prompts live server-side in ai-features.ts). */
export const TUTOR_MODE_LIST = [
  { id: "socratic", label: "Socratic", description: "Guides with questions. Won't hand over answers unless you ask." },
  { id: "explain", label: "Explain", description: "Direct, clear explanations." },
  { id: "deep", label: "Deep dive", description: "Rigor, derivations, edge cases." },
  { id: "intuition", label: "Intuition", description: "Pictures, analogies, physical meaning." },
  { id: "practice", label: "Practice", description: "Poses problems and checks your answers." },
  { id: "exam", label: "Exam", description: "Exam-style questions, no hints." },
  { id: "research", label: "Research", description: "History, literature, open questions." },
  { id: "check", label: "Check my work", description: "Finds the first error in your working." },
  { id: "teachback", label: "Teach back", description: "You explain; the tutor plays a curious student." },
] as const;

export type TutorModeId = (typeof TUTOR_MODE_LIST)[number]["id"];

export const EXPLAIN_ACTION_LIST = [
  { id: "explain", label: "Explain" },
  { id: "simpler", label: "Simpler" },
  { id: "deeper", label: "Deeper" },
  { id: "derive", label: "Derivation" },
  { id: "visual", label: "Visualize" },
  { id: "analogy", label: "Analogy" },
  { id: "why", label: "Why?" },
  { id: "origin", label: "Where from?" },
  { id: "prereqs", label: "Prerequisites" },
  { id: "example", label: "Example" },
  { id: "practice", label: "Test me" },
] as const;

export type ExplainActionId = (typeof EXPLAIN_ACTION_LIST)[number]["id"];
