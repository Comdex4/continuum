import { TEMPLATE_BY_ID, templatesFor } from "@/content/lessons";
import type { Misconception, ProblemInstance, ProblemTemplate } from "@/content/types";
import { createRng, randomSeed } from "./rng";
import { expressionsEquivalent } from "./verify";

/**
 * Instantiate a template deterministically from a seed, then remove any
 * misconception that can't be told apart from the correct answer (or from an
 * earlier misconception) for these particular numbers. Without this, a
 * coincidence of parameters could mark a correct answer as a "known error".
 */
export function instantiate(template: ProblemTemplate, seed: number): ProblemInstance {
  const p = template.generate(createRng(seed));
  const kept: Misconception[] = [];
  const spec = p.answer;
  for (const m of p.misconceptions ?? []) {
    if (spec.type === "numeric" && typeof m.value === "number") {
      const tol = Math.max(spec.relTol ?? 0.01, 0.005) * 2.5;
      const distinct = (a: number, b: number) => Math.abs(a - b) > tol * Math.max(Math.abs(a), Math.abs(b)) && Math.abs(a - b) > (spec.absTol ?? 0) * 2;
      if (!Number.isFinite(m.value) || !distinct(m.value, spec.value)) continue;
      if (kept.some((k) => typeof k.value === "number" && !distinct(k.value, m.value as number))) continue;
      kept.push(m);
    } else if (spec.type === "expression" && typeof m.value === "string") {
      try {
        const eq = (a: string, b: string) => expressionsEquivalent(a, b, spec.variables, { domain: spec.domain }).equivalent;
        if (eq(m.value, spec.expr)) continue;
        if (kept.some((k) => typeof k.value === "string" && eq(k.value, m.value as string))) continue;
        kept.push(m);
      } catch {
        /* skip malformed */
      }
    }
  }
  let answer = p.answer;
  if (spec.type === "choice" && !spec.ordered && spec.options.length > 1) {
    // Deterministic per seed, so the client's display and the server's check agree.
    const rng = createRng((seed ^ 0x9e3779b9) >>> 0);
    const order = spec.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = rng.int(0, i);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const permute = <T,>(xs: T[] | undefined) => (xs ? order.map((k) => xs[k]) : undefined);
    answer = {
      ...spec,
      options: order.map((k) => spec.options[k]),
      correctIndex: order.indexOf(spec.correctIndex),
      optionFeedback: permute(spec.optionFeedback),
      optionErrorTypes: permute(spec.optionErrorTypes),
    };
  }
  return { ...p, answer, misconceptions: kept };
}

export function instantiateById(templateId: string, seed: number): ProblemInstance | null {
  const t = TEMPLATE_BY_ID[templateId];
  return t ? instantiate(t, seed) : null;
}

export interface ProblemRef {
  templateId: string;
  seed: number;
  conceptId: string;
}

/**
 * Choose the next practice problem for a concept: prefer templates that
 * target the learner's most frequent recent error type, vary the context, and
 * step difficulty with accuracy (deliberate practice, RESEARCH.md §1.9).
 */
export function selectProblem(
  conceptId: string,
  opts: {
    accuracy?: number | null;
    recentTemplateIds?: string[];
    weakErrorTypes?: string[];
    preferKinds?: string[];
    /** Recent attempts, newest first, so the same question isn't asked again soon. */
    recentInstances?: { templateId: string | null; seed: number | null }[];
  } = {},
): ProblemRef | null {
  const pool = templatesFor(conceptId);
  if (!pool.length) return null;
  const acc = opts.accuracy ?? 0.5;
  const targetDifficulty = opts.accuracy == null ? 2 : acc < 0.5 ? 2 : acc < 0.8 ? 3 : 4;
  const recent = opts.recentTemplateIds ?? [];
  let best: ProblemTemplate | null = null;
  let bestScore = -Infinity;
  for (const t of pool) {
    let score = -Math.abs(t.difficulty - targetDifficulty);
    const lastIdx = recent.lastIndexOf(t.id);
    if (lastIdx >= 0) score -= 3 - Math.min(2, recent.length - 1 - lastIdx); // avoid repeats
    if (opts.preferKinds?.includes(t.kind)) score += 1.5;
    // Transfer problems come after routine success, not first.
    else if (t.kind === "transfer" && (opts.accuracy == null || acc < 0.6)) score -= 1.5;
    if (opts.weakErrorTypes?.length) {
      // Templates that model the learner's frequent errors give targeted feedback.
      const sample = instantiate(t, 1);
      if (sample.misconceptions?.some((m) => opts.weakErrorTypes!.includes(m.errorType))) score += 1;
    }
    score += Math.random() * 0.6;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best ? { templateId: best.id, seed: freshSeed(best, opts.recentInstances ?? []), conceptId } : null;
}

/**
 * A seed whose question the learner hasn't just seen. Some templates (most
 * conceptual ones) have only a few variants, so a random seed would often
 * repeat the last question word for word; this prefers an unseen variant, or
 * failing that the one seen longest ago.
 */
export function freshSeed(t: ProblemTemplate, recent: { templateId: string | null; seed: number | null }[], tries = 16): number {
  const age = new Map<string, number>();
  recent.forEach((r, i) => {
    if (r.templateId !== t.id || r.seed == null) return;
    const prompt = instantiate(t, r.seed).prompt;
    if (!age.has(prompt)) age.set(prompt, i);
  });
  let seed = randomSeed();
  if (!age.size) return seed;
  let bestSeed = seed;
  let bestAge = -1;
  for (let k = 0; k < tries; k++) {
    const a = age.get(instantiate(t, seed).prompt) ?? Infinity;
    if (a === Infinity) return seed;
    if (a > bestAge) {
      bestAge = a;
      bestSeed = seed;
    }
    seed = randomSeed();
  }
  return bestSeed;
}
