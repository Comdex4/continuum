import { TEMPLATE_BY_ID } from "@/content/lessons";
import type { ProblemKind } from "@/content/types";
import { instantiate } from "./generate";

/** What the client sees of a problem: never the answer or the solution. */
export interface ProblemPayload {
  templateId: string;
  seed: number;
  conceptId: string;
  kind: ProblemKind;
  difficulty: number;
  context: string;
  prompt: string;
  answerType: "numeric" | "expression" | "choice" | "free";
  answerLabel?: string;
  unit?: string;
  variables?: string[];
  options?: string[];
  hints: string[];
  keyIdeas?: string[];
}

export function problemPayload(templateId: string, seed: number): ProblemPayload {
  const t = TEMPLATE_BY_ID[templateId];
  if (!t) throw new Error(`Unknown template ${templateId}`);
  const inst = instantiate(t, seed);
  const a = inst.answer;
  return {
    templateId,
    seed,
    conceptId: t.conceptId,
    kind: t.kind,
    difficulty: t.difficulty,
    context: t.context,
    prompt: inst.prompt,
    answerType: a.type,
    answerLabel: inst.answerLabel,
    unit: a.type === "numeric" ? a.unit : undefined,
    variables: a.type === "expression" ? a.variables : undefined,
    options: a.type === "choice" ? a.options : undefined,
    keyIdeas: a.type === "free" ? a.keyIdeas : undefined,
    hints: inst.hints,
  };
}
