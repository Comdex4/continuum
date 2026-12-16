import { beforeAll, describe, expect, it } from "vitest";
import { CONCEPT_BY_ID } from "@/content/graph";
import { CODE_EXERCISES, CODE_LESSONS, EXERCISE_BY_ID, isCodeConcept } from "@/content/code";
import type { CodeExercise } from "@/content/code/types";
import { judge, type Runner } from "@/lib/code/judge";
import { normalizeOutput } from "@/lib/code/compare";
import { splitRunnable, defaultStdin } from "@/lib/code/segments";
import { initialCode, languagesOf } from "@/lib/code/starter";
import { nodeRunner, preparePython, pythonEngine } from "./helpers/code-runner";

/**
 * Every piece of coding content is executed: reference solutions must pass
 * every test (and the efficiency check), starters must fail, predicted
 * outputs must match a real run, Parsons answers must produce their output,
 * and lesson examples must run.
 */

let runner: Runner;
beforeAll(async () => {
  runner = await nodeRunner();
}, 60_000);

function solutionOf(ex: CodeExercise, lang: string): string | undefined {
  if (ex.type === "function" || ex.type === "class") return ex.solutions[lang as "python"];
  if (ex.type === "program") return ex.solution;
  return undefined;
}

describe("coding content structure", () => {
  it("has unique exercise ids that belong to programming concepts", () => {
    const ids = CODE_EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of CODE_EXERCISES) {
      expect(CONCEPT_BY_ID[e.conceptId], e.id).toBeTruthy();
      expect(isCodeConcept(e.conceptId), e.id).toBe(true);
      expect(e.hints.length, `${e.id} needs hints`).toBeGreaterThan(0);
      expect(e.prompt, `${e.id}: "$" would be read as maths`).not.toMatch(/(^|[^\\])\$/);
    }
  });

  it("lessons reference existing exercises of their own concept", () => {
    for (const lesson of Object.values(CODE_LESSONS)) {
      expect(isCodeConcept(lesson.conceptId), lesson.conceptId).toBe(true);
      for (const s of lesson.stages) {
        const ids = s.kind === "checkpoint" ? s.exerciseIds : "exerciseId" in s ? [s.exerciseId] : [];
        for (const id of ids) {
          expect(EXERCISE_BY_ID[id], `${lesson.conceptId} → ${id}`).toBeTruthy();
          expect(EXERCISE_BY_ID[id].conceptId, id).toBe(lesson.conceptId);
        }
        if (s.kind === "predict") expect(EXERCISE_BY_ID[s.exerciseId].type).toBe("predict");
        if (s.kind === "parsons") expect(EXERCISE_BY_ID[s.exerciseId].type).toBe("parsons");
      }
      expect(lesson.stages.some((s) => s.kind === "checkpoint"), `${lesson.conceptId} has a checkpoint`).toBe(true);
    }
  });

  it("offers JavaScript and TypeScript solutions wherever those languages are offered", () => {
    for (const e of CODE_EXERCISES) {
      if (e.type !== "function" && e.type !== "class") continue;
      for (const lang of languagesOf(e)) {
        const sol = lang === "typescript" ? (e.solutions.typescript ?? e.solutions.javascript) : e.solutions[lang];
        expect(sol, `${e.id} ${lang}`).toBeTruthy();
      }
    }
  });
});

describe("every exercise runs as authored", () => {
  for (const ex of CODE_EXERCISES) {
    it(`${ex.id} (${ex.type})`, async () => {
      if (ex.type === "predict") {
        const py = await pythonEngine();
        await preparePython(py, ex.code);
        const r = py.run(ex.code);
        expect(r.error, `${ex.id} raised ${r.error?.text}`).toBeNull();
        expect(normalizeOutput(r.stdout)).toBe(normalizeOutput(ex.output));
        return;
      }
      if (ex.type === "parsons") {
        const v = await judge(ex, "python", ex.lines.join("\n"), runner, { mode: "submit" });
        expect(v.pass, `${ex.id}: ${JSON.stringify(v.tests[0])}`).toBe(true);
        return;
      }
      for (const lang of languagesOf(ex)) {
        const sol = lang === "typescript" ? (solutionOf(ex, "typescript") ?? solutionOf(ex, "javascript")) : solutionOf(ex, lang);
        const v = await judge(ex, lang, sol!, runner, { mode: "submit" });
        const failed = v.tests.filter((t) => t.status !== "pass");
        expect(failed, `${ex.id} [${lang}] reference failed: ${JSON.stringify(failed.slice(0, 2))} ${v.error?.text ?? ""}`).toEqual([]);
        if (v.perf) expect(v.perf.pass, `${ex.id} [${lang}] reference too slow: ${v.perf.message} ${JSON.stringify(v.perf.times)}`).toBe(true);
        expect(v.pass, `${ex.id} [${lang}] ${v.summary}`).toBe(true);
        // Starters must not pass. (A "make it fast" starter may be correct but must fail the efficiency check.)
        const s = await judge(ex, lang, initialCode(ex, lang), runner, { mode: "submit", skipPerf: !("perf" in ex && ex.perf) });
        expect(s.pass, `${ex.id} [${lang}] the starter code already passes`).toBe(false);
        // A correct brute-force solution must be caught by the efficiency check.
        const naive = ex.type === "program" ? undefined : lang === "typescript" ? (ex.naive?.typescript ?? ex.naive?.javascript) : ex.naive?.[lang];
        if (naive) {
          const n = await judge(ex, lang, naive, runner, { mode: "submit" });
          expect(n.passed, `${ex.id} [${lang}] naive solution should be correct`).toBe(n.total);
          expect(n.perf?.pass, `${ex.id} [${lang}] naive solution passed the efficiency check: ${n.perf?.message} ${JSON.stringify(n.perf?.times)}`).toBe(false);
        }
      }
    }, 60_000);
  }
});

describe("lesson examples run", () => {
  for (const lesson of Object.values(CODE_LESSONS)) {
    it(lesson.conceptId, async () => {
      const py = await pythonEngine();
      for (const s of lesson.stages) {
        if (s.kind !== "read") continue;
        for (const seg of splitRunnable(s.body)) {
          if (seg.type !== "code") continue;
          await preparePython(py, seg.code);
          const r = py.run(seg.code, defaultStdin(seg.code), true);
          if (seg.expectError) expect(r.error, `${lesson.conceptId}: expected an error from\n${seg.code}`).not.toBeNull();
          else expect(r.error, `${lesson.conceptId}: ${r.error?.text}\n${seg.code}`).toBeNull();
        }
      }
    }, 60_000);
  }
});
