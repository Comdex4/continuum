/**
 * Builds the static showcase in site/ from the app's own code and content.
 *
 *   npm run site:build
 *
 * 1. Bundles the real knowledge-universe engine (src/components/universe/engine.ts)
 *    with the real concept graph into site/universe.js, so the hero is the
 *    app's own black hole and galaxy rather than a picture of it.
 * 2. Writes the content counts into every element of site/index.html that
 *    carries data-count="…", and regenerates the course map between the
 *    <!-- curriculum --> markers, so the page can't drift from the content.
 *
 * The learner shown in the hero is a sample: progress along one real path
 * ("Understand how aircraft wings generate lift", planned by the app's goal
 * planner). The page labels it as a sample.
 */
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { CONCEPTS, COURSES, SUBJECTS } from "@/content/graph";
import { LESSONS, TEMPLATES } from "@/content/lessons";
import { CODE_EXERCISES, CODE_LESSONS } from "@/content/code";
import { PROGRAMMING_COURSES } from "@/content/code/graph";
import { SIM_LIST } from "@/components/sims/meta";
import { analyzeGoal } from "@/lib/learning/goals";
import { frontier, isKnown, prerequisiteClosure, topoOrder, type ProgressMap } from "@/lib/learning/curriculum";
import type { MasteryState } from "@/lib/learning/mastery";
import { computeLayout } from "@/lib/universe/layout";
import type { UniverseData } from "@/components/universe/types";

// Run from the repository root (npm run site:build).
const ROOT = process.cwd();
const SITE = path.join(ROOT, "site");

// ---------------------------------------------------------------------------
// Sample learner
// ---------------------------------------------------------------------------

const GOAL = "Understand how aircraft wings generate lift";
const targets = analyzeGoal(GOAL).matches.map((m) => m.conceptId);
const order = topoOrder(prerequisiteClosure(targets));

type Sample = { state: MasteryState; due: boolean; retrievability: number | null };
const sample: Record<string, Sample> = {};
order.forEach((id, i) => {
  const f = i / order.length;
  if (f < 0.2) sample[id] = { state: "mastered", due: false, retrievability: 0.96 };
  else if (f < 0.42) sample[id] = { state: "proficient", due: i % 4 === 1, retrievability: i % 4 === 1 ? 0.78 : 0.91 };
  else if (f < 0.62) sample[id] = { state: "familiar", due: i % 3 === 0, retrievability: i % 3 === 0 ? 0.74 : 0.86 };
  else if (f < 0.68) sample[id] = { state: "developing", due: false, retrievability: null };
  else if (f < 0.74) sample[id] = { state: "introduced", due: false, retrievability: null };
});
// A first step into programming, so that galaxy isn't entirely dark.
const firstCode = CONCEPTS.filter((c) => c.course === PROGRAMMING_COURSES[0].id).slice(0, 3);
firstCode.forEach((c, i) => (sample[c.id] = { state: i === 0 ? "proficient" : "familiar", due: false, retrievability: 0.9 }));

const progressMap: ProgressMap = Object.fromEntries(Object.entries(sample).map(([id, s]) => [id, { state: s.state }]));
const known = order.filter((id) => isKnown(id, progressMap)).length;

const data: UniverseData = {
  layout: computeLayout(),
  subjects: SUBJECTS.map((s) => ({ id: s.id, name: s.name })),
  courses: COURSES.map((c) => ({ id: c.id, name: c.name, subject: c.subject, order: c.order })),
  concepts: CONCEPTS.map((c) => ({
    id: c.id,
    title: c.title,
    course: c.course,
    summary: c.summary,
    prereqs: c.prereqs,
    level: c.level,
    minutes: c.minutes,
    authored: !!LESSONS[c.id] || !!CODE_LESSONS[c.id],
    state: sample[c.id]?.state ?? "unseen",
    testedOut: false,
    due: sample[c.id]?.due ?? false,
    retrievability: sample[c.id]?.retrievability ?? null,
  })),
  path: { id: 1, goal: GOAL, order, next: frontier(order, progressMap), progress: known / order.length },
  focus: null,
};

// ---------------------------------------------------------------------------
// Counts and the course map, written into index.html
// ---------------------------------------------------------------------------

const codeIds = new Set(PROGRAMMING_COURSES.map((c) => c.id));
const stemConcepts = CONCEPTS.filter((c) => !codeIds.has(c.course));
const counts: Record<string, number> = {
  concepts: CONCEPTS.length,
  "stem-concepts": stemConcepts.length,
  "stem-lessons": stemConcepts.filter((c) => LESSONS[c.id]).length,
  templates: TEMPLATES.length,
  instruments: SIM_LIST.length,
  courses: COURSES.length,
  "stem-courses": COURSES.filter((c) => !codeIds.has(c.id)).length,
  "code-courses": PROGRAMMING_COURSES.length,
  "code-lessons": Object.keys(CODE_LESSONS).length,
  exercises: CODE_EXERCISES.length,
  subjects: SUBJECTS.length,
  "path-steps": order.length,
  lit: Object.keys(sample).length,
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function curriculumHtml(): string {
  const cols = SUBJECTS.map((s) => {
    const courses = COURSES.filter((c) => c.subject === s.id).sort((a, b) => a.order - b.order);
    const n = CONCEPTS.filter((c) => courses.some((k) => k.id === c.course)).length;
    const items = courses
      .map((c) => {
        const k = CONCEPTS.filter((x) => x.course === c.id).length;
        return `<li><span>${esc(c.name)}</span><span class="n">${k}</span></li>`;
      })
      .join("");
    return `<div class="galaxy" data-subject="${s.id}"><p class="label">${courses.length} courses · ${n} concepts</p><h3>${esc(s.name)}</h3><ul>${items}</ul></div>`;
  });
  return `\n      ${cols.join("\n      ")}\n      `;
}

let html = fs.readFileSync(path.join(SITE, "index.html"), "utf8");
for (const [key, value] of Object.entries(counts)) {
  const re = new RegExp(`(<[a-z0-9]+[^>]*\\bdata-count="${key}"[^>]*>)[^<]*(<)`, "g");
  html = html.replace(re, `$1${value}$2`);
}
const unknown = [...html.matchAll(/data-count="([^"]+)"/g)].map((m) => m[1]).filter((k) => !(k in counts));
if (unknown.length) throw new Error(`Unknown data-count keys in index.html: ${[...new Set(unknown)].join(", ")}`);
html = html.replace(/(<!-- curriculum -->)[\s\S]*?(<!-- \/curriculum -->)/, `$1${curriculumHtml()}$2`);
fs.writeFileSync(path.join(SITE, "index.html"), html);

// ---------------------------------------------------------------------------
// The universe bundle
// ---------------------------------------------------------------------------

async function bundle() {
  const result = await build({
    stdin: {
      contents: `import { mount } from "./universe-entry";\nmount(${JSON.stringify(data)});\n`,
      resolveDir: path.join(ROOT, "scripts", "site"),
      sourcefile: "site-universe.ts",
      loader: "ts",
    },
    bundle: true,
    minify: true,
    format: "esm",
    target: "es2020",
    legalComments: "eof",
    outfile: path.join(SITE, "universe.js"),
    tsconfig: path.join(ROOT, "tsconfig.json"),
    metafile: true,
    logLevel: "warning",
  });

  const bytes = Object.values(result.metafile.outputs).reduce((s, o) => s + o.bytes, 0);
  console.log(
    `site: ${counts.concepts} concepts, ${counts.courses} courses, ${counts.templates} templates, ${counts.instruments} instruments, ` +
      `${counts["code-lessons"]} coding lessons, ${counts.exercises} exercises; sample path ${order.length} steps, ${known} known; ` +
      `universe.js ${(bytes / 1024).toFixed(0)} KB`,
  );
}

bundle().catch((e) => {
  console.error(e);
  process.exit(1);
});
