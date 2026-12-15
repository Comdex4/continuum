import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { StoredCard } from "@/lib/learning/fsrs";
import type { KnowledgeProfile, MasteryState } from "@/lib/learning/mastery";
import type { PathExtras } from "@/lib/learning/project-tasks";

/**
 * Every user-owned table carries user_id, so multi-user isolation is a
 * query-scoping concern from day one (docs/ARCHITECTURE.md §Data isolation).
 */

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull().default("Learner"),
  settings: jsonb("settings").$type<UserSettings>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export interface UserSettings {
  desiredRetention?: number;
  minutesPerDay?: number;
  explanationLevel?: "simpler" | "standard" | "rigorous";
  confidenceRatings?: boolean;
  ai?: {
    /** Preferred provider id per task class. */
    routes?: Partial<Record<AiTask, { provider: string; model: string }>>;
    monthlyBudgetUsd?: number;
  };
}

export type AiTask = "tutor" | "explain" | "generate" | "grade" | "plan" | "document";

/** Materialised knowledge state per concept, recomputed from evidence. */
export const conceptProgress = pgTable(
  "concept_progress",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    conceptId: text("concept_id").notNull(),
    state: text("state").$type<MasteryState>().notNull().default("unseen"),
    profile: jsonb("profile").$type<KnowledgeProfile>(),
    card: jsonb("card").$type<StoredCard | null>(),
    due: timestamp("due", { withTimezone: true }),
    testedOut: boolean("tested_out").notNull().default(false),
    lessonStage: integer("lesson_stage").notNull().default(0),
    lessonStartedAt: timestamp("lesson_started_at", { withTimezone: true }),
    lessonCompletedAt: timestamp("lesson_completed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.conceptId] }), index("concept_progress_due_idx").on(t.userId, t.due)],
);

/** Every answer a learner submits. The raw evidence behind the knowledge profile. */
export const attempts = pgTable(
  "attempts",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    conceptId: text("concept_id").notNull(),
    templateId: text("template_id"),
    seed: integer("seed"),
    context: text("context").notNull(),
    kind: text("kind").notNull().default("standard"),
    difficulty: integer("difficulty").notNull().default(2),
    correct: boolean("correct").notNull(),
    score: doublePrecision("score").notNull(),
    errorType: text("error_type"),
    response: jsonb("response"),
    hintsUsed: integer("hints_used").notNull().default(0),
    timeMs: integer("time_ms"),
    confidence: integer("confidence"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("attempts_user_concept_idx").on(t.userId, t.conceptId), index("attempts_user_time_idx").on(t.userId, t.createdAt)],
);

export const reviewLogs = pgTable("review_logs", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  /** "concept:<id>" or "flashcard:<id>" */
  itemKey: text("item_key").notNull(),
  rating: integer("rating").notNull(),
  before: jsonb("before").$type<StoredCard | null>(),
  after: jsonb("after").$type<StoredCard>(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const learningPaths = pgTable("learning_paths", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  goal: text("goal").notNull(),
  targets: jsonb("targets").$type<string[]>().notNull(),
  order: jsonb("concept_order").$type<string[]>().notNull(),
  minutesPerDay: integer("minutes_per_day").notNull().default(45),
  deadline: timestamp("deadline", { withTimezone: true }),
  status: text("status").notNull().default("active"),
  /** "graph" (deterministic keyword match) or "ai" (model-assisted interpretation) */
  plannedBy: text("planned_by").notNull().default("graph"),
  rationale: text("rationale"),
  diagnostic: jsonb("diagnostic"),
  /** Project tasks, topics beyond the catalogue and their state: see PathExtras. */
  extras: jsonb("extras").$type<PathExtras>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notes = pgTable(
  "notes",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    folder: text("folder").notNull().default(""),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    /** Concepts linked via [[concept-id]], extracted on save. */
    conceptIds: jsonb("concept_ids").$type<string[]>().notNull().default([]),
    /** Other notes linked via [[Note title]]. */
    noteLinks: jsonb("note_links").$type<string[]>().notNull().default([]),
    source: text("source"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notes_user_idx").on(t.userId)],
);

export const noteVersions = pgTable("note_versions", {
  id: serial("id").primaryKey(),
  noteId: integer("note_id").notNull().references(() => notes.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const flashcards = pgTable("flashcards", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  noteId: integer("note_id").references(() => notes.id, { onDelete: "cascade" }),
  conceptId: text("concept_id"),
  /** Stable key within a note so cards survive edits (e.g. "c1"). */
  clozeKey: text("cloze_key"),
  front: text("front").notNull(),
  back: text("back").notNull(),
  card: jsonb("card").$type<StoredCard>().notNull(),
  due: timestamp("due", { withTimezone: true }).notNull(),
  suspended: boolean("suspended").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  filename: text("filename").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  pageCount: integer("page_count").notNull().default(1),
  /** Concepts detected in the document by keyword match (and optionally AI). */
  conceptIds: jsonb("concept_ids").$type<string[]>().notNull().default([]),
  status: text("status").notNull().default("ready"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const documentChunks = pgTable(
  "document_chunks",
  {
    id: serial("id").primaryKey(),
    documentId: integer("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
    page: integer("page").notNull(),
    idx: integer("idx").notNull(),
    text: text("text").notNull(),
  },
  (t) => [index("document_chunks_doc_idx").on(t.documentId)],
);

export const tutorThreads = pgTable("tutor_threads", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  conceptId: text("concept_id"),
  documentId: integer("document_id"),
  mode: text("mode").notNull().default("socratic"),
  title: text("title").notNull().default("Conversation"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tutorMessages = pgTable("tutor_messages", {
  id: serial("id").primaryKey(),
  threadId: integer("thread_id").notNull().references(() => tutorThreads.id, { onDelete: "cascade" }),
  role: text("role").$type<"user" | "assistant">().notNull(),
  content: text("content").notNull(),
  meta: jsonb("meta"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Bring-your-own-key credentials, encrypted at rest (AES-256-GCM). */
export const aiCredentials = pgTable("ai_credentials", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  encryptedKey: text("encrypted_key").notNull(),
  /** Last 4 characters, for display only. */
  hint: text("hint").notNull(),
  baseUrl: text("base_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    task: text("task").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    cachedInputTokens: integer("cached_input_tokens").notNull().default(0),
    costUsd: doublePrecision("cost_usd").notNull().default(0),
    fromCache: boolean("from_cache").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_usage_user_time_idx").on(t.userId, t.createdAt)],
);

/** Response cache for deterministic-enough AI requests (explanations, generated lessons). */
export const aiCache = pgTable("ai_cache", {
  key: text("key").primaryKey(),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  response: text("response").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** AI-generated content (lessons for unauthored concepts), stored so it is generated once. */
export const generatedContent = pgTable("generated_content", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  conceptId: text("concept_id"),
  payload: jsonb("payload").notNull(),
  provider: text("provider"),
  model: text("model"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Coarse study-time tracking (lesson/practice/review minutes). */
export const activity = pgTable(
  "activity",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    conceptId: text("concept_id"),
    durationMs: integer("duration_ms").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_user_time_idx").on(t.userId, t.createdAt)],
);

export const exams = pgTable("exams", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  config: jsonb("config").notNull(),
  /** [{templateId, seed, conceptId}] */
  items: jsonb("items").$type<{ templateId: string; seed: number; conceptId: string }[]>().notNull(),
  responses: jsonb("responses"),
  results: jsonb("results"),
  score: doublePrecision("score"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
});
