import { CONCEPTS, CONCEPT_BY_ID, COURSE_BY_ID, DEPENDENTS } from "@/content/graph";
import type { Concept } from "@/content/types";
import { masteryRank, type MasteryState } from "./mastery";

/**
 * Curriculum engine: the learning path is a dependency graph, not a list.
 * Paths are computed from the prerequisite closure of the goal's target
 * concepts, minus what the learner already knows, ordered topologically.
 */

export type ProgressMap = Record<string, { state: MasteryState; testedOut?: boolean } | undefined>;

/** All ancestors of the given concepts (excluding the concepts themselves unless includeSelf). */
export function prerequisiteClosure(targets: string[], includeSelf = true): Set<string> {
  const out = new Set<string>();
  const stack = [...targets];
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    const c = CONCEPT_BY_ID[id];
    if (!c) continue;
    out.add(id);
    stack.push(...c.prereqs);
  }
  if (!includeSelf) for (const t of targets) out.delete(t);
  return out;
}

/** All descendants (concepts that depend on these, transitively). */
export function dependentClosure(ids: string[]): Set<string> {
  const out = new Set<string>();
  const stack = [...ids];
  while (stack.length) {
    const id = stack.pop()!;
    for (const d of DEPENDENTS[id] ?? []) {
      if (!out.has(d)) {
        out.add(d);
        stack.push(d);
      }
    }
  }
  return out;
}

/** Longest prerequisite chain below each concept (0 for roots). */
export const DEPTH: Record<string, number> = (() => {
  const memo: Record<string, number> = {};
  const visit = (id: string): number => {
    if (memo[id] !== undefined) return memo[id];
    const c = CONCEPT_BY_ID[id];
    memo[id] = !c || c.prereqs.length === 0 ? 0 : 1 + Math.max(...c.prereqs.map(visit));
    return memo[id];
  };
  for (const c of CONCEPTS) visit(c.id);
  return memo;
})();

/** Detect cycles; returns the first cycle found, or null. */
export function findCycle(concepts: Concept[] = CONCEPTS): string[] | null {
  const byId = Object.fromEntries(concepts.map((c) => [c.id, c]));
  const color: Record<string, 0 | 1 | 2> = {};
  const stack: string[] = [];
  const dfs = (id: string): string[] | null => {
    color[id] = 1;
    stack.push(id);
    for (const p of byId[id]?.prereqs ?? []) {
      if (color[p] === 1) return [...stack.slice(stack.indexOf(p)), p];
      if (!color[p]) {
        const r = dfs(p);
        if (r) return r;
      }
    }
    stack.pop();
    color[id] = 2;
    return null;
  };
  for (const c of concepts) if (!color[c.id]) {
    const r = dfs(c.id);
    if (r) return r;
  }
  return null;
}

/** Whether the learner can treat this concept as known for path planning. */
export function isKnown(id: string, progress: ProgressMap): boolean {
  const p = progress[id];
  if (!p) return false;
  return !!p.testedOut || masteryRank(p.state) >= masteryRank("familiar");
}

/**
 * Topological order of `ids` (Kahn's algorithm), breaking ties by syllabus
 * order then level, so foundations come first and related concepts cluster.
 */
export function topoOrder(ids: Iterable<string>): string[] {
  const set = new Set(ids);
  const indeg: Record<string, number> = {};
  for (const id of set) indeg[id] = (CONCEPT_BY_ID[id]?.prereqs ?? []).filter((p) => set.has(p)).length;
  const key = (id: string) => {
    const c = CONCEPT_BY_ID[id];
    return (COURSE_BY_ID[c.course]?.order ?? 99) * 100 + c.level * 10 + DEPTH[id] * 0.01;
  };
  const ready = [...set].filter((id) => indeg[id] === 0).sort((a, b) => key(a) - key(b));
  const out: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    out.push(id);
    for (const d of DEPENDENTS[id] ?? []) {
      if (!set.has(d)) continue;
      indeg[d]--;
      if (indeg[d] === 0) {
        ready.push(d);
        ready.sort((a, b) => key(a) - key(b));
      }
    }
  }
  return out;
}

export interface PathPlan {
  targets: string[];
  /** Concepts to learn, in a valid order. */
  order: string[];
  /** Concepts in the closure already known (skipped). */
  known: string[];
  totalMinutes: number;
  /** Per concept: why it's on the path (which target(s) it leads to). */
  leadsTo: Record<string, string[]>;
}

/** Practice and review overhead on top of first-pass lesson time. */
export const PRACTICE_OVERHEAD = 0.5;

export function estimateMinutes(id: string, lessonMinutes?: number): number {
  const c = CONCEPT_BY_ID[id];
  const base = lessonMinutes ?? c?.minutes ?? 30;
  return Math.round(base * (1 + PRACTICE_OVERHEAD));
}

export function buildPath(
  targets: string[],
  progress: ProgressMap,
  lessonMinutes: Record<string, number> = {},
): PathPlan {
  const valid = targets.filter((t) => CONCEPT_BY_ID[t]);
  const closure = prerequisiteClosure(valid);
  const known: string[] = [];
  const needed = new Set<string>();
  for (const id of closure) {
    if (isKnown(id, progress) && !valid.includes(id)) known.push(id);
    else if (!isKnown(id, progress)) needed.add(id);
  }
  const order = topoOrder(needed);
  const leadsTo: Record<string, string[]> = {};
  for (const t of valid) {
    for (const id of prerequisiteClosure([t])) {
      (leadsTo[id] ??= []).push(t);
    }
  }
  const totalMinutes = order.reduce((s, id) => s + estimateMinutes(id, lessonMinutes[id]), 0);
  return { targets: valid, order, known, totalMinutes, leadsTo };
}

export interface ScheduleDay {
  /** ISO date (yyyy-mm-dd). */
  date: string;
  concepts: string[];
  minutes: number;
  /** Estimated minutes reserved for spaced reviews that day. */
  reviewMinutes: number;
}

/**
 * Lay a path out over days. A share of each day is reserved for reviews,
 * which grow as more concepts are learned (spacing is not optional).
 */
export function schedulePath(
  plan: PathPlan,
  opts: { minutesPerDay: number; start?: Date; lessonMinutes?: Record<string, number> },
): ScheduleDay[] {
  const days: ScheduleDay[] = [];
  const start = opts.start ?? new Date();
  const perDay = Math.max(10, opts.minutesPerDay);
  let day = 0;
  let learned = 0;
  let current: ScheduleDay | null = null;
  const reviewShare = (n: number) => Math.min(0.4, 0.1 + n * 0.01);
  for (const id of plan.order) {
    const m = estimateMinutes(id, opts.lessonMinutes?.[id]);
    let placed = false;
    while (!placed) {
      if (!current) {
        const d = new Date(start);
        d.setDate(d.getDate() + day);
        current = { date: d.toISOString().slice(0, 10), concepts: [], minutes: 0, reviewMinutes: Math.round(perDay * reviewShare(learned)) };
      }
      const capacity = perDay - current.reviewMinutes - current.minutes;
      if (capacity >= m || current.concepts.length === 0) {
        current.concepts.push(id);
        current.minutes += m;
        learned++;
        placed = true;
      } else {
        days.push(current);
        current = null;
        day++;
      }
    }
  }
  if (current) days.push(current);
  return days;
}

/** Minutes per day needed to finish a path by a deadline. */
export function minutesPerDayForDeadline(plan: PathPlan, deadline: Date, start = new Date()): number {
  const days = Math.max(1, Math.ceil((deadline.getTime() - start.getTime()) / 86400000));
  return Math.ceil((plan.totalMinutes / days) * 1.25);
}

/** The next concepts on a path the learner can start now (all prerequisites known). */
export function frontier(order: string[], progress: ProgressMap): string[] {
  const onPath = new Set(order);
  return order.filter((id) => {
    if (isKnown(id, progress)) return false;
    // A prerequisite outside the path was judged known when the path was built.
    return (CONCEPT_BY_ID[id]?.prereqs ?? []).every((p) => !onPath.has(p) || isKnown(p, progress));
  });
}

/** Prerequisites of a concept that the learner doesn't know yet, nearest first. */
export function missingPrerequisites(id: string, progress: ProgressMap): string[] {
  const closure = prerequisiteClosure([id], false);
  const missing = [...closure].filter((p) => !isKnown(p, progress));
  return missing.sort((a, b) => DEPTH[b] - DEPTH[a]);
}

// ---------------------------------------------------------------------------
// Goal matching (no AI): map natural language onto target concepts.
// ---------------------------------------------------------------------------

const STOP = new Set(
  "a an the and or of to in on for from with me my i want teach help understand learn how what is are be about enough everything need needed do does can into through behind this that by as at it its scratch basics basic".split(
    " ",
  ),
);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[–—-]/g, " ")
    .replace(/[^a-z0-9∇∂ ]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

export interface GoalMatch {
  conceptId: string;
  score: number;
}

/**
 * Score concepts against a goal by keyword overlap (title, keywords, course).
 * Returns the best matches, then prunes targets that are prerequisites of
 * other targets so the path aims at the most advanced intent.
 */
export function matchGoal(goal: string, limit = 3): GoalMatch[] {
  const g = goal.toLowerCase();
  const gTokens = new Set(tokens(goal));
  const scored: GoalMatch[] = [];
  for (const c of CONCEPTS) {
    let score = 0;
    const title = c.title.toLowerCase();
    if (g.includes(title.replace(/^the /, ""))) score += 6;
    for (const k of c.keywords) {
      const kl = k.toLowerCase();
      if (kl.length > 3 && g.includes(kl)) score += kl.includes(" ") ? 4 : 3;
    }
    for (const t of tokens(c.title)) if (gTokens.has(t)) score += 1.5;
    const course = COURSE_BY_ID[c.course];
    for (const t of tokens(course.name)) if (gTokens.has(t)) score += 0.75;
    if (score > 0) scored.push({ conceptId: c.id, score: score + c.level * 0.1 });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter((s) => s.score >= Math.max(2, (scored[0]?.score ?? 0) * 0.45)).slice(0, limit * 2);
  // Remove targets that another target already requires.
  const pruned = top.filter(
    (s) => !top.some((o) => o !== s && prerequisiteClosure([o.conceptId], false).has(s.conceptId)),
  );
  return pruned.slice(0, limit);
}

// ---------------------------------------------------------------------------
// Diagnostic placement: adaptive probing of the prerequisite graph.
// ---------------------------------------------------------------------------

export interface DiagnosticState {
  /** Concepts on the path that are still undetermined. */
  candidates: string[];
  /** Concepts demonstrated as known. */
  known: string[];
  /** Concepts demonstrated as unknown. */
  unknown: string[];
  asked: string[];
}

export function startDiagnostic(order: string[], askable: (id: string) => boolean): DiagnosticState {
  return { candidates: order.filter(askable), known: [], unknown: [], asked: [] };
}

/**
 * Pick the next concept to probe: the undetermined concept whose answer
 * resolves the most others. A correct answer implies its prerequisites are
 * known; an incorrect one implies its dependents are not.
 */
export function nextProbe(state: DiagnosticState, maxQuestions = 8): string | null {
  if (state.asked.length >= maxQuestions) return null;
  const open = state.candidates.filter((id) => !state.known.includes(id) && !state.unknown.includes(id));
  if (!open.length) return null;
  let best: string | null = null;
  let bestScore = -1;
  for (const id of open) {
    const below = [...prerequisiteClosure([id], false)].filter((x) => open.includes(x)).length;
    const above = [...dependentClosure([id])].filter((x) => open.includes(x)).length;
    // Balanced splits are most informative (binary search on the graph).
    const score = Math.min(below, above) * 2 + Math.max(below, above) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return best;
}

export function recordProbe(state: DiagnosticState, id: string, correct: boolean): DiagnosticState {
  const next: DiagnosticState = {
    candidates: state.candidates,
    known: [...state.known],
    unknown: [...state.unknown],
    asked: [...state.asked, id],
  };
  if (correct) {
    for (const p of prerequisiteClosure([id])) if (!next.known.includes(p)) next.known.push(p);
  } else {
    if (!next.unknown.includes(id)) next.unknown.push(id);
    for (const d of dependentClosure([id])) if (!next.unknown.includes(d)) next.unknown.push(d);
  }
  return next;
}
