import { CONCEPTS, CONCEPT_BY_ID, COURSE_BY_ID } from "@/content/graph";
import { DEPTH, prerequisiteClosure } from "./curriculum";

/**
 * Goal analysis without AI.
 *
 * A goal can be one phrase ("learn Bernoulli") or a paragraph describing a
 * research project. Matching is by whole words and phrases against concept
 * titles, keywords and course names, with light stemming so "simulate" finds
 * "simulation". Concepts are chosen greedily by how much of the goal they
 * cover that earlier choices did not, so a multi-part goal gets one
 * destination per part instead of five variations on its strongest term.
 * Terms that appear nowhere in the catalogue are reported, not ignored.
 */

const STOP = new Set(
  (
    "a an the and or of to in on for from with me my i im i'm want teach help understand learn learning how what is are be about enough everything " +
    "need needed do does can into through behind this that by as at it its scratch basics basic so then than also some any all get getting " +
    "we our us you your will would should could make making use using used via vs per like eg e g etc"
  ).split(/\s+/),
);

/** Words common in goal descriptions that say nothing about the subject matter. */
const GENERIC = new Set(
  (
    "try trying tried project projects research researching researcher thesis dissertation paper papers study studies course class exam final finals test tests homework assignment " +
    "undergraduate graduate phd masters master degree school university college semester year week weeks month months day days " +
    "work working job career interview prepare preparing ready comfortable well better good able want wants goal goals plan " +
    "write writing build building create compare comparing comparison analyse analyze analysis model modelling modeling results result " +
    "theory theoretical experiment experimental investigate investigation explore understand understanding apply applying application applications " +
    "first second third new own simple simple real world problem problems question questions topic topics area areas field fields " +
    "against between within without around under over based approach method methods technique techniques tool tools data value values " +
    "design designing improve improving optimise optimize optimising optimizing efficient system systems use using learn learning " +
    "suppress suppressing reduce reducing increase increasing predict predicting measure measuring behind water"
  ).split(/\s+/),
);

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[–—\-/]/g, " ")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9∇∂ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A deliberately crude stemmer: enough to join simulate/simulation/simulating. */
export function stem(w: string): string {
  let s = w;
  // Two passes so plurals and derived forms meet: integrals → integral → integr.
  for (let pass = 0; pass < 2; pass++) {
    for (const suf of SUFFIXES) {
      if (s.length - suf.length >= 4 && s.endsWith(suf)) {
        s = s.slice(0, -suf.length);
        break;
      }
    }
  }
  return s;
}

const SUFFIXES = [
  "ational",
  "ations",
  "ation",
  "ments",
  "ment",
  "ities",
  "ity",
  "ically",
  "ical",
  "ings",
  "ing",
  "ions",
  "ion",
  "ates",
  "ate",
  "ers",
  "er",
  "ies",
  "ics",
  "ic",
  "es",
  "ed",
  "al",
  "at",
  "s",
  "e",
  "y",
];

function words(s: string): string[] {
  return normalize(s).split(" ").filter(Boolean);
}

function contentWords(s: string): string[] {
  return words(s).filter((t) => t.length > 2 && !STOP.has(t));
}

/** Whole-phrase test with an optional plural, on normalized text. */
function hasPhrase(text: string, phrase: string): boolean {
  if (!phrase) return false;
  const esc = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^| )${esc}(s|es)?(?= |$)`).test(text);
}

export interface GoalMatch {
  conceptId: string;
  score: number;
  /** The words or phrases in the goal that led to this concept. */
  evidence: string[];
}

interface Scored {
  conceptId: string;
  score: number;
  terms: Map<string, number>;
}

function scoreConcepts(goal: string): Scored[] {
  const text = normalize(goal);
  const goalStems = new Map<string, string>();
  for (const w of contentWords(goal))
    if (!goalStems.has(stem(w))) goalStems.set(stem(w), w);
  const out: Scored[] = [];
  for (const c of CONCEPTS) {
    const terms = new Map<string, number>();
    const add = (term: string, pts: number) =>
      terms.set(term, Math.max(terms.get(term) ?? 0, pts));
    const title = normalize(c.title.replace(/\(.*?\)/g, "")).replace(
      /^the /,
      "",
    );
    if (title.includes(" ") && hasPhrase(text, title)) add(title, 6);
    for (const k of c.keywords) {
      const kl = normalize(k);
      if (kl.length < 3 || STOP.has(kl)) continue;
      if (kl.includes(" ")) {
        if (hasPhrase(text, kl)) add(kl, 4);
      } else {
        const g = goalStems.get(stem(kl));
        // Both sides must be specific: "project" must not match "projection".
        if (g && !GENERIC.has(kl) && !GENERIC.has(g)) add(g, 3);
      }
    }
    for (const t of contentWords(c.title)) {
      const g = goalStems.get(stem(t));
      if (g && !GENERIC.has(g)) add(g, 1.5);
    }
    for (const t of contentWords(COURSE_BY_ID[c.course]?.name ?? "")) {
      const g = goalStems.get(stem(t));
      if (g && !GENERIC.has(g)) add(g, 0.75);
    }
    // A phrase hit subsumes hits on its own words.
    for (const phrase of [...terms.keys()].filter((t) => t.includes(" "))) {
      for (const w of phrase.split(" "))
        if (terms.has(w) && w !== phrase) terms.delete(w);
    }
    const score = [...terms.values()].reduce((s, v) => s + v, 0);
    if (score > 0)
      out.push({ conceptId: c.id, score: score + c.level * 0.1, terms });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** How many destinations a goal of this length can reasonably name. */
export function destinationLimit(goal: string): number {
  const n = contentWords(goal).length;
  return Math.max(3, Math.min(8, 2 + Math.floor(n / 6)));
}

/**
 * Choose destination concepts for a goal. Greedy coverage: each pick must add
 * enough goal terms that earlier picks didn't already explain. Destinations
 * that another destination already requires are dropped (they stay on the
 * route as prerequisites).
 */
export function matchGoalTerms(
  goal: string,
  limit = destinationLimit(goal),
): GoalMatch[] {
  const scored = scoreConcepts(goal);
  if (!scored.length) return [];
  const top = scored[0].score;
  const covered = new Set<string>();
  const chosen: Scored[] = [];
  const pool = scored.filter((s) => s.score >= 2.5);
  while (chosen.length < limit * 2) {
    let best: Scored | null = null;
    let bestGain = 0;
    for (const s of pool) {
      if (chosen.includes(s)) continue;
      let gain = 0;
      for (const [t, v] of s.terms) if (!covered.has(t)) gain += v;
      gain += s.score * 0.01; // tie-break toward the stronger overall match
      if (gain > bestGain) {
        bestGain = gain;
        best = s;
      }
    }
    // The first pick only has to be a real match; later picks must add something substantial.
    if (!best || bestGain < (chosen.length ? Math.max(2.9, top * 0.2) : 2.5))
      break;
    chosen.push(best);
    for (const t of best.terms.keys()) covered.add(t);
  }
  const pruned = chosen.filter(
    (s) =>
      !chosen.some(
        (o) =>
          o !== s && prerequisiteClosure([o.conceptId], false).has(s.conceptId),
      ),
  );
  return pruned
    .slice(0, limit)
    .map((s) => ({
      conceptId: s.conceptId,
      score: s.score,
      evidence: [...s.terms.keys()],
    }));
}

/** Every stem that appears anywhere in the catalogue's titles, keywords, courses and summaries. */
const VOCAB: Set<string> = (() => {
  const v = new Set<string>();
  for (const c of CONCEPTS) {
    for (const s of [
      c.title,
      c.summary,
      COURSE_BY_ID[c.course]?.name ?? "",
      ...c.keywords,
    ])
      for (const w of words(s)) v.add(stem(w));
  }
  return v;
})();

/**
 * Subject terms in the goal that the catalogue has nothing on, e.g. "scramjet"
 * or "electronics". Shown to the learner so a plan never pretends to cover
 * what it doesn't.
 */
/** Acronyms are often the most specific topics in a research goal (PIV, LES, MEMS). */
const COMMON_ACRONYMS = new Set(["phd", "msc", "bsc", "meng", "ok", "us", "usa", "uk", "eu", "ai", "it", "id", "faq", "pdf", "gpa", "asap", "tbd", "etc", "vs", "am", "pm", "ta", "pi"]);

export function uncoveredTerms(goal: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of goal.match(/\b[A-Z][A-Z0-9]{1,5}s?\b/g) ?? []) {
    const full = raw.toLowerCase();
    const single = /[A-Z]s$/.test(raw) ? full.slice(0, -1) : full;
    if (COMMON_ACRONYMS.has(single) || /^\d/.test(single)) continue;
    const forms = [full, single, stem(full), stem(single)];
    if (forms.some((f) => seen.has(f))) continue;
    forms.forEach((f) => seen.add(f));
    if (!forms.some((f) => VOCAB.has(f))) out.push(/[A-Z]s$/.test(raw) ? raw.slice(0, -1) : raw);
  }
  for (const w of contentWords(goal)) {
    if (w.length < 4 || GENERIC.has(w) || /^\d+$/.test(w)) continue;
    const s = stem(w);
    if (seen.has(s)) continue;
    seen.add(s);
    if (!VOCAB.has(s)) out.push(w);
  }
  return out.slice(0, 12);
}

export interface GoalAnalysis {
  matches: GoalMatch[];
  uncovered: string[];
}

export function analyzeGoal(goal: string): GoalAnalysis {
  return { matches: matchGoalTerms(goal), uncovered: uncoveredTerms(goal) };
}

// ---------------------------------------------------------------------------
// Milestones: a long route cut into stages a learner can finish and check.
// ---------------------------------------------------------------------------

export interface Milestone {
  index: number;
  /** The milestone's capstone: the most advanced concept in it, which the rest lead up to. */
  capstone: string;
  title: string;
  /** Courses the milestone draws on, in syllabus order. */
  courses: string[];
  concepts: string[];
  /** Destination concepts that fall in this milestone. */
  targets: string[];
  minutes: number;
}

/**
 * Cut a topologically ordered route into milestones. Consecutive concepts
 * from the same course stay together; a milestone closes when the course
 * changes after it has at least `minSize` concepts, or when it reaches
 * `maxSize`. A short tail is folded into the milestone before it.
 */
export function groupMilestones(
  order: string[],
  opts: {
    targets?: string[];
    minutesOf?: (id: string) => number;
    minSize?: number;
    maxSize?: number;
  } = {},
): Milestone[] {
  // Longer routes get larger milestones, so a 40-concept route has about eight stages, not twenty.
  const minSize = opts.minSize ?? Math.max(3, Math.ceil(order.length / 8));
  const maxSize = opts.maxSize ?? minSize * 2 + 1;
  const minutesOf =
    opts.minutesOf ??
    ((id: string) => Math.round((CONCEPT_BY_ID[id]?.minutes ?? 30) * 1.5));
  const groups: string[][] = [];
  let cur: string[] = [];
  for (const id of order) {
    const course = CONCEPT_BY_ID[id]?.course;
    const last = cur.length
      ? CONCEPT_BY_ID[cur[cur.length - 1]]?.course
      : course;
    if (cur.length >= maxSize || (cur.length >= minSize && course !== last)) {
      groups.push(cur);
      cur = [];
    }
    cur.push(id);
  }
  if (cur.length) {
    if (
      groups.length &&
      cur.length < 2 &&
      groups[groups.length - 1].length < maxSize + 2
    )
      groups[groups.length - 1].push(...cur);
    else groups.push(cur);
  }
  const targets = new Set(opts.targets ?? []);
  return groups.map((ids, index) => {
    // A destination names its milestone; otherwise the deepest concept does.
    const inTargets = ids.filter((id) => targets.has(id));
    const capstone = inTargets.at(-1) ?? ids.reduce((best, id) => (DEPTH[id] >= DEPTH[best] ? id : best), ids[0]);
    return {
      index,
      capstone,
      title: CONCEPT_BY_ID[capstone]?.title ?? capstone,
      courses: [
        ...new Set(
          ids.map(
            (id) => COURSE_BY_ID[CONCEPT_BY_ID[id]?.course]?.name ?? "Other",
          ),
        ),
      ],
      concepts: ids,
      targets: ids.filter((id) => targets.has(id)),
      minutes: ids.reduce((s, id) => s + minutesOf(id), 0),
    };
  });
}
