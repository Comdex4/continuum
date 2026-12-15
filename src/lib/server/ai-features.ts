import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db/client";
import { CONCEPTS, CONCEPT_BY_ID, COURSE_BY_ID } from "@/content/graph";
import { LESSONS } from "@/content/lessons";
import { CODE_LESSONS } from "@/content/code";
import { ERROR_LABELS, type ErrorType } from "@/content/types";
import { MASTERY_LABELS } from "@/lib/learning/mastery";
import { completeChat, extractJson, streamChat, type ChatMessage } from "@/lib/ai/server";
import { getProgress } from "./progress";
import { notesForConcept } from "./notes";
import { searchDocuments, getDocument } from "./documents";
import { getSettings } from "./user";

/**
 * Everything Continuum asks a language model to do. Each feature has a
 * deterministic fallback elsewhere; AI is an amplifier, not a dependency.
 */

const HOUSE_STYLE = `You are the tutor inside Continuum, a learning platform for mathematics, physics, fluid dynamics and computation.
Write in clear, precise prose. Use LaTeX with $…$ for inline math and $$…$$ for display math. Use Markdown sparingly (short paragraphs, occasional lists).
Link concepts from Continuum's catalogue with [[concept-id]] when you mention them, using only ids you have been given.
Never invent citations. Say when something is uncertain or outside the scope of a simple model. Be warm but not effusive; feedback describes the work, never the person.`;

export const TUTOR_MODES = {
  socratic: {
    label: "Socratic",
    description: "Guides with questions. Won't hand over answers unless you ask.",
    prompt: "Use the Socratic method. Ask one focused question at a time that moves the learner a step forward. Do not give the final answer unless the learner explicitly asks for the full solution; if they do, give it.",
  },
  explain: {
    label: "Explain",
    description: "Direct, clear explanations.",
    prompt: "Explain directly and clearly at the learner's level. Lead with intuition, then the precise statement, then a short example.",
  },
  deep: {
    label: "Deep dive",
    description: "Rigor, derivations, edge cases.",
    prompt: "Go deep: derive results from first principles, state assumptions and their limits, and connect to more advanced ideas. Be rigorous.",
  },
  intuition: {
    label: "Intuition",
    description: "Pictures, analogies, physical meaning.",
    prompt: "Build intuition: use physical pictures, analogies (and say where each analogy breaks), and orders of magnitude. Minimise formalism.",
  },
  practice: {
    label: "Practice",
    description: "Poses problems and checks answers.",
    prompt: "Act as a practice coach. Pose one problem at a time, appropriate to the learner's level. Wait for their answer, then give specific feedback on their reasoning, and a slightly harder or varied follow-up. Use realistic numbers and units.",
  },
  exam: {
    label: "Exam",
    description: "Timed-exam style questions, no hints.",
    prompt: "Act as an examiner. Ask exam-style questions without hints. After the learner answers, mark it with a short rubric: what earned credit, what lost credit, and the model answer.",
  },
  research: {
    label: "Research",
    description: "Literature context, history, open questions.",
    prompt: "Discuss the topic as a researcher would: history, key results, current methods, open problems. Distinguish established results from active research. Name canonical textbooks or papers only if you are confident they exist; otherwise describe the kind of source to look for.",
  },
  check: {
    label: "Check my work",
    description: "Finds the first error in your working.",
    prompt: "The learner will share their working. Check it line by line. Identify the first error precisely (which line, what kind: arithmetic, algebraic, conceptual, units, sign, assumption), explain why it's wrong, and let them fix it before revealing anything further. If the work is correct, say so and point out anything that could be cleaner.",
  },
  teachback: {
    label: "Teach back",
    description: "You explain; the tutor plays a curious student.",
    prompt: "Role-play a curious, bright student who doesn't yet understand the concept. The learner will teach you. Ask the kind of follow-up questions a real student would, including ones that probe gaps or misconceptions. After a few exchanges, or when asked, step out of role and give honest feedback on the explanation: what was clear, what was missing, what was wrong.",
  },
} as const;

export type TutorMode = keyof typeof TUTOR_MODES;

async function learnerContext(userId: string, conceptId?: string | null): Promise<string> {
  const settings = await getSettings(userId);
  const level = settings.explanationLevel ?? "standard";
  const parts = [`Preferred explanation level: ${level}.`];
  if (!conceptId || !CONCEPT_BY_ID[conceptId]) return parts.join("\n");
  const c = CONCEPT_BY_ID[conceptId];
  const course = COURSE_BY_ID[c.course];
  parts.push(`Current concept: ${c.title} [[${c.id}]] (course: ${course.name}). ${c.summary}`);
  if (c.prereqs.length) parts.push(`Prerequisites: ${c.prereqs.map((p) => `${CONCEPT_BY_ID[p].title} [[${p}]]`).join(", ")}.`);
  const lesson = LESSONS[c.id] ?? CODE_LESSONS[c.id];
  if (lesson) parts.push(`Lesson objective: ${lesson.objective}`);
  const p = await getProgress(userId, c.id);
  if (p) {
    const prof = p.profile;
    parts.push(
      `Learner state on this concept: ${MASTERY_LABELS[p.state]}; ${prof.attempts} attempts, accuracy ${prof.accuracy === null ? "n/a" : Math.round(prof.accuracy * 100) + "%"}, hint rate ${prof.hintRate === null ? "n/a" : Math.round(prof.hintRate * 100) + "%"}.`,
    );
    const errs = Object.entries(prof.errorCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (errs.length) parts.push(`Most frequent recent error types: ${errs.map(([e, n]) => `${ERROR_LABELS[e as ErrorType]} (${n})`).join(", ")}.`);
  }
  for (const pre of c.prereqs) {
    const pp = await getProgress(userId, pre);
    if (!pp || pp.state === "unseen" || pp.state === "introduced") parts.push(`Note: prerequisite ${CONCEPT_BY_ID[pre].title} looks weak or unlearned.`);
  }
  const notes = await notesForConcept(userId, c.id);
  if (notes.length) {
    parts.push(`The learner's own notes on this concept (may contain errors worth correcting gently):\n${notes.slice(0, 2).map((n) => `# ${n.title}\n${n.body.slice(0, 1200)}`).join("\n\n")}`);
  }
  return parts.join("\n");
}

function catalogueIds(conceptId?: string | null): string {
  // Give the model nearby ids it may link to (keeps the prompt small).
  const c = conceptId ? CONCEPT_BY_ID[conceptId] : null;
  const near = c
    ? CONCEPTS.filter((x) => x.course === c.course || c.prereqs.includes(x.id) || x.prereqs.includes(c.id))
    : CONCEPTS.filter((x) => x.level <= 2);
  return near.map((x) => `${x.id}: ${x.title}`).join("\n");
}

export async function tutorStream(
  userId: string,
  input: { threadId?: number; mode: TutorMode; conceptId?: string | null; documentId?: number | null; message: string; selection?: string },
) {
  const db = await getDb();
  let threadId = input.threadId;
  if (!threadId) {
    const [t] = await db
      .insert(schema.tutorThreads)
      .values({
        userId,
        conceptId: input.conceptId ?? null,
        documentId: input.documentId ?? null,
        mode: input.mode,
        title: input.message.slice(0, 80),
      })
      .returning();
    threadId = t.id;
  } else {
    const [t] = await db.select().from(schema.tutorThreads).where(and(eq(schema.tutorThreads.id, threadId), eq(schema.tutorThreads.userId, userId)));
    if (!t) throw new Error("Conversation not found");
    if (t.mode !== input.mode) await db.update(schema.tutorThreads).set({ mode: input.mode }).where(eq(schema.tutorThreads.id, threadId));
  }
  const history = await db.select().from(schema.tutorMessages).where(eq(schema.tutorMessages.threadId, threadId)).orderBy(schema.tutorMessages.id);
  const userContent = input.selection ? `Regarding this passage:\n> ${input.selection.replace(/\n/g, "\n> ")}\n\n${input.message}` : input.message;
  await db.insert(schema.tutorMessages).values({ threadId, role: "user", content: userContent });

  const mode = TUTOR_MODES[input.mode] ?? TUTOR_MODES.socratic;
  let documentContext = "";
  if (input.documentId) {
    const doc = await getDocument(userId, input.documentId);
    const hits = await searchDocuments(userId, input.message, [input.documentId], 6);
    if (doc && hits.length) {
      documentContext = `\n\nExcerpts from the learner's document "${doc.title}" (cite as [p. N] when you use them; clearly separate what the document says from your own additions):\n${hits.map((h) => `[p. ${h.page}] ${h.text}`).join("\n\n")}`;
    }
  }
  // Stable part first (cached), volatile learner context after.
  const system = `${HOUSE_STYLE}\n\nMode: ${mode.label}. ${mode.prompt}\n\nConcept ids you may link:\n${catalogueIds(input.conceptId)}\n\n---\n${await learnerContext(userId, input.conceptId)}${documentContext}`;
  const messages: ChatMessage[] = [
    ...history.slice(-20).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: userContent },
  ];
  const tid = threadId;
  return {
    threadId: tid,
    stream: streamChat(userId, { task: "tutor", system, messages }),
    save: async (text: string) => {
      if (text.trim()) await db.insert(schema.tutorMessages).values({ threadId: tid, role: "assistant", content: text });
    },
  };
}

export async function listThreads(userId: string, conceptId?: string | null) {
  const db = await getDb();
  const where = conceptId
    ? and(eq(schema.tutorThreads.userId, userId), eq(schema.tutorThreads.conceptId, conceptId))
    : eq(schema.tutorThreads.userId, userId);
  return db.select().from(schema.tutorThreads).where(where).orderBy(desc(schema.tutorThreads.createdAt)).limit(30);
}

export async function threadMessages(userId: string, threadId: number) {
  const db = await getDb();
  const [t] = await db.select().from(schema.tutorThreads).where(and(eq(schema.tutorThreads.id, threadId), eq(schema.tutorThreads.userId, userId)));
  if (!t) return null;
  const messages = await db.select().from(schema.tutorMessages).where(eq(schema.tutorMessages.threadId, threadId)).orderBy(schema.tutorMessages.id);
  return { thread: t, messages };
}

// ---------------------------------------------------------------------------
// Infinite depth: explain actions on any selection
// ---------------------------------------------------------------------------

export const EXPLAIN_ACTIONS = {
  explain: "Explain this",
  simpler: "Explain more simply",
  deeper: "Go deeper",
  derive: "Show the derivation",
  visual: "Describe a visual picture",
  analogy: "Give an analogy",
  why: "Why is this true?",
  origin: "Where does this come from?",
  prereqs: "What do I need to know first?",
  example: "Give a worked example",
  practice: "Give me a practice question",
} as const;

export type ExplainAction = keyof typeof EXPLAIN_ACTIONS;

const ACTION_PROMPTS: Record<ExplainAction, string> = {
  explain: "Explain the selected passage clearly in context, in under 250 words.",
  simpler: "Re-explain the selected passage as simply as possible, for someone with only high-school math. Use one concrete picture. Under 200 words.",
  deeper: "Go one level deeper than the passage: the precise statement, the assumptions hidden in it, and how it generalises. Under 350 words.",
  derive: "Derive the selected result step by step from more basic principles, stating each assumption. Number the steps.",
  visual: "Describe a mental image or sketch (what to draw, what the axes or arrows mean) that makes the passage obvious. Under 220 words.",
  analogy: "Give one strong analogy for the passage, then say precisely where the analogy breaks down. Under 220 words.",
  why: "Explain why the statement is true (the mechanism or proof idea), not just what it says. Under 280 words.",
  origin: "Explain where this idea comes from: which more basic principle, law or definition it follows from, and (briefly) its history. Under 280 words.",
  prereqs: "List the specific ideas someone needs before this passage makes sense, each with a one-line reminder and a [[concept-id]] link when one exists. Then say which one is most likely the sticking point.",
  example: "Give one fully worked numerical example that uses the passage, with realistic values and units, showing every step.",
  practice: "Pose one practice question that tests the passage. Put the answer and a short solution after a line containing only '---', so the interface can hide it.",
};

export async function explainStream(userId: string, input: { action: ExplainAction; selection: string; conceptId?: string | null; context?: string }) {
  const settings = await getSettings(userId);
  const system = `${HOUSE_STYLE}\n\nConcept ids you may link:\n${catalogueIds(input.conceptId)}`;
  const c = input.conceptId ? CONCEPT_BY_ID[input.conceptId] : null;
  const user = `${c ? `Context: the learner is studying "${c.title}". ${c.summary}\n` : ""}${input.context ? `Surrounding text: ${input.context.slice(0, 800)}\n` : ""}Selected passage:\n> ${input.selection.slice(0, 1500)}\n\nTask: ${ACTION_PROMPTS[input.action]}\nLevel: ${settings.explanationLevel ?? "standard"}.`;
  return streamChat(userId, {
    task: "explain",
    system,
    messages: [{ role: "user", content: user }],
    // Same passage + action + level → served from cache.
    cacheKey: input.action === "practice" ? undefined : `explain|${input.action}|${settings.explanationLevel}|${input.conceptId}|${input.selection}`,
  });
}

// ---------------------------------------------------------------------------
// Goal interpretation
// ---------------------------------------------------------------------------

const GoalSchema = z.object({
  targets: z.array(z.string()).min(1).max(8),
  rationale: z.string(),
  uncovered: z.array(z.string()).max(12).optional(),
  minutesPerDay: z.number().int().min(10).max(240).optional(),
});

export async function interpretGoal(userId: string, goal: string) {
  const catalogue = CONCEPTS.map((c) => `${c.id} | ${c.title} | ${COURSE_BY_ID[c.course].name}`).join("\n");
  const system = `You map a learner's goal onto target concepts in a fixed catalogue. Choose the most advanced concepts that capture the goal, one for each distinct part of it (prerequisites are added automatically, so don't list them). A goal may be a whole research project: cover each technical area it needs that the catalogue has. Also list, honestly, the topics the goal needs that the catalogue does not cover. Reply with JSON only: {"targets": [up to 8 concept ids], "rationale": "one or two sentences addressed to the learner", "uncovered": ["short topic names the catalogue lacks"], "minutesPerDay": optional integer if the goal implies a time budget}.`;
  const { text } = await completeChat(userId, {
    task: "plan",
    system,
    messages: [{ role: "user", content: `Catalogue (id | title | course):\n${catalogue}\n\nGoal: ${goal}` }],
  });
  const parsed = GoalSchema.safeParse(extractJson(text));
  if (!parsed.success) throw new Error("The model's plan couldn't be read.");
  const targets = parsed.data.targets.filter((t) => CONCEPT_BY_ID[t]);
  if (!targets.length) throw new Error("The model chose no valid concepts.");
  return { ...parsed.data, targets };
}

// ---------------------------------------------------------------------------
// Grading explanations (active recall, teach-back)
// ---------------------------------------------------------------------------

const GradeSchema = z.object({
  score: z.number().min(0).max(1),
  covered: z.array(z.string()),
  missing: z.array(z.string()),
  misconceptions: z.array(z.string()),
  feedback: z.string(),
});

export type ExplanationGrade = z.infer<typeof GradeSchema>;

export async function gradeExplanation(
  userId: string,
  input: { conceptId: string; prompt: string; keyIdeas: string[]; modelAnswer: string; response: string },
): Promise<ExplanationGrade> {
  const system = `You grade a learner's explanation against key ideas. Be fair: credit ideas expressed in different words; penalise statements that are wrong more than omissions. Reply with JSON only: {"score": 0..1, "covered": [key ideas present], "missing": [key ideas absent], "misconceptions": [incorrect statements, quoted briefly], "feedback": "2-4 sentences, specific, about the work, with LaTeX in $…$"}.`;
  const { text } = await completeChat(userId, {
    task: "grade",
    system,
    messages: [
      {
        role: "user",
        content: `Concept: ${CONCEPT_BY_ID[input.conceptId]?.title}\nPrompt: ${input.prompt}\nKey ideas:\n${input.keyIdeas.map((k, i) => `${i + 1}. ${k}`).join("\n")}\nReference answer: ${input.modelAnswer}\n\nLearner's explanation:\n${input.response}`,
      },
    ],
  });
  const parsed = GradeSchema.safeParse(extractJson(text));
  if (!parsed.success) throw new Error("The grader's response couldn't be read.");
  return parsed.data;
}

// ---------------------------------------------------------------------------
// Lesson generation for concepts without authored lessons
// ---------------------------------------------------------------------------

const GeneratedLessonSchema = z.object({
  objective: z.string(),
  motivation: z.string(),
  intuition: z.string(),
  formal: z.string(),
  worked: z.object({ problem: z.string(), steps: z.array(z.object({ label: z.string(), body: z.string() })).min(1) }),
  checks: z
    .array(
      z.object({
        prompt: z.string(),
        options: z.array(z.string()).min(3).max(5),
        correctIndex: z.number().int().min(0),
        explanation: z.string(),
      }),
    )
    .min(2)
    .max(6),
  recall: z.object({ prompt: z.string(), keyIdeas: z.array(z.string()).min(2), modelAnswer: z.string() }),
  application: z.string(),
});

export type GeneratedLesson = z.infer<typeof GeneratedLessonSchema>;

export async function getGeneratedLesson(userId: string, conceptId: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.generatedContent)
    .where(and(eq(schema.generatedContent.userId, userId), eq(schema.generatedContent.kind, "lesson"), eq(schema.generatedContent.conceptId, conceptId)))
    .orderBy(desc(schema.generatedContent.createdAt))
    .limit(1);
  return row ? { lesson: row.payload as GeneratedLesson, model: row.model, provider: row.provider, createdAt: row.createdAt } : null;
}

export async function generateLesson(userId: string, conceptId: string) {
  const c = CONCEPT_BY_ID[conceptId];
  if (!c) throw new Error("Unknown concept");
  const prereqs = c.prereqs.map((p) => `${CONCEPT_BY_ID[p].title} [[${p}]]`).join(", ") || "none";
  const system = `${HOUSE_STYLE}\n\nYou write short, rigorous lessons (8–12 minutes) following evidence-based design: motivation, intuition before formalism, a precise formal statement, a worked example with labelled steps, retrieval checks with plausible distractors drawn from real misconceptions, a free-recall prompt, and a real-world application. Reply with JSON only matching:\n{"objective": str, "motivation": md, "intuition": md, "formal": md, "worked": {"problem": md, "steps": [{"label": str, "body": md}]}, "checks": [{"prompt": md, "options": [md], "correctIndex": int, "explanation": md}], "recall": {"prompt": str, "keyIdeas": [str], "modelAnswer": md}, "application": md}\nIn JSON strings, escape backslashes in LaTeX (\\\\frac).\n\nConcept ids you may link:\n${catalogueIds(conceptId)}`;
  const { text, model, provider } = await completeChat(userId, {
    task: "generate",
    system,
    messages: [
      {
        role: "user",
        content: `Write the lesson for "${c.title}" [[${c.id}]] (course: ${COURSE_BY_ID[c.course].name}, level ${c.level}/5). Summary: ${c.summary}\nThe learner already knows: ${prereqs}.`,
      },
    ],
  });
  const parsed = GeneratedLessonSchema.safeParse(extractJson(text));
  if (!parsed.success) throw new Error("The generated lesson was malformed. Try again.");
  const lesson = parsed.data;
  lesson.checks = lesson.checks.filter((q) => q.correctIndex < q.options.length);
  const db = await getDb();
  await db.insert(schema.generatedContent).values({ userId, kind: "lesson", conceptId, payload: lesson, model, provider });
  return { lesson, model, provider };
}

// ---------------------------------------------------------------------------
// Research plans: tasks tailored to a goal, lessons for topics beyond the catalogue
// ---------------------------------------------------------------------------

const TailoredSchema = z.object({
  milestones: z.array(z.object({ capstone: z.string(), tasks: z.array(z.string().min(10)).min(1).max(3) })),
  final: z.array(z.string().min(10)).min(2).max(5),
});

export async function tailorProjectTasks(
  userId: string,
  input: { goal: string; milestones: { capstone: string; title: string; concepts: string[] }[]; topics: string[] },
) {
  const system = `${HOUSE_STYLE}\n\nYou turn a learner's study route into concrete project work. For each milestone, write 1–3 tasks the learner should do on THEIR OWN project once the milestone's lessons are done: specific, doable in an hour or two, producing something checkable (a sketch, an estimate, a script, a paragraph, a comparison). Use the project's own nouns. Then write 2–5 final tasks that take the project from understanding to results (e.g. a validation case, a first result, a write-up). Never invent facts about the project the goal doesn't state; where something is unknown, the task can be to find it out. Plain text, no Markdown headings. Reply with JSON only: {"milestones": [{"capstone": id, "tasks": [str]}], "final": [str]}.`;
  const route = input.milestones
    .map((m, i) => `${i + 1}. capstone=${m.capstone} "${m.title}": ${m.concepts.map((c) => CONCEPT_BY_ID[c]?.title ?? c).join(", ")}`)
    .join("\n");
  const { text, model } = await completeChat(userId, {
    task: "plan",
    system,
    messages: [{ role: "user", content: `Goal: ${input.goal}\n\nMilestones:\n${route}\n\nTopics the catalogue lacks (studied separately): ${input.topics.join(", ") || "none"}` }],
  });
  const parsed = TailoredSchema.safeParse(extractJson(text));
  if (!parsed.success) throw new Error("The model's tasks couldn't be read. Try again.");
  const valid = new Set(input.milestones.map((m) => m.capstone));
  const byCapstone = Object.fromEntries(parsed.data.milestones.filter((m) => valid.has(m.capstone)).map((m) => [m.capstone, m.tasks]));
  return { byCapstone, final: parsed.data.final, model };
}

export async function getTopicLesson(userId: string, key: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.generatedContent)
    .where(and(eq(schema.generatedContent.userId, userId), eq(schema.generatedContent.kind, "topic-lesson"), eq(schema.generatedContent.conceptId, key)))
    .orderBy(desc(schema.generatedContent.createdAt))
    .limit(1);
  return row ? { lesson: row.payload as GeneratedLesson, model: row.model, provider: row.provider, createdAt: row.createdAt } : null;
}

/** Draft a lesson for a topic outside the catalogue, pitched at the learner's goal and route. */
export async function generateTopicLesson(userId: string, input: { key: string; topic: string; goal: string; route: string[] }) {
  const known = input.route.map((id) => `${id}: ${CONCEPT_BY_ID[id]?.title ?? id}`).join("\n");
  const system = `${HOUSE_STYLE}\n\nYou write short, rigorous lessons (10–15 minutes) on topics outside Continuum's catalogue, for a learner pursuing a specific goal. Follow evidence-based design: motivation tied to the learner's goal, intuition before formalism, a precise formal statement, a worked example with labelled steps, retrieval checks with plausible distractors drawn from real misconceptions, a free-recall prompt, and an application section that ends with 2–4 suggested sources to read next (standard textbooks or well-known review papers, described by author and title only, never with invented URLs or page numbers). If the topic is ambiguous, say which meaning you chose. Reply with JSON only matching:\n{"objective": str, "motivation": md, "intuition": md, "formal": md, "worked": {"problem": md, "steps": [{"label": str, "body": md}]}, "checks": [{"prompt": md, "options": [md], "correctIndex": int, "explanation": md}], "recall": {"prompt": str, "keyIdeas": [str], "modelAnswer": md}, "application": md}\nIn JSON strings, escape backslashes in LaTeX (\\\\frac).\n\nCatalogue concepts on the learner's route, which you may link as [[id|text]]:\n${known}`;
  const { text, model, provider } = await completeChat(userId, {
    task: "generate",
    system,
    messages: [{ role: "user", content: `Topic: ${input.topic}\nThe learner's goal: ${input.goal}` }],
  });
  const parsed = GeneratedLessonSchema.safeParse(extractJson(text));
  if (!parsed.success) throw new Error("The generated lesson was malformed. Try again.");
  const lesson = parsed.data;
  lesson.checks = lesson.checks.filter((q) => q.correctIndex < q.options.length);
  const db = await getDb();
  await db.insert(schema.generatedContent).values({ userId, kind: "topic-lesson", conceptId: input.key, payload: lesson, model, provider });
  return { lesson, model, provider };
}
