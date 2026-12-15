import { describe, expect, it } from "vitest";
import { CONCEPT_BY_ID } from "@/content/graph";
import { LESSONS, TEMPLATES, TEMPLATE_BY_ID } from "@/content/lessons";
import { fmtPlain } from "@/lib/practice/rng";
import { instantiate } from "@/lib/practice/generate";
import { verify, type LearnerResponse } from "@/lib/practice/verify";
import type { AnswerSpec } from "@/content/types";
import { SIM_LIST } from "@/components/sims/meta";
import { readFileSync } from "node:fs";

const LINK = /\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g;

function correctResponse(spec: AnswerSpec): LearnerResponse {
  switch (spec.type) {
    case "numeric": return { type: "numeric", text: fmtPlain(spec.value, 6) + (spec.unit ? ` ${spec.unit}` : "") };
    case "expression": return { type: "expression", text: spec.expr };
    case "choice": return { type: "choice", index: spec.correctIndex };
    case "free": return { type: "free", text: spec.modelAnswer, selfScore: 1 };
  }
}

describe("problem templates", () => {
  it("have unique ids and known concepts", () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) {
      expect(CONCEPT_BY_ID[t.conceptId], t.id).toBeDefined();
      for (const c of t.alsoExercises ?? []) expect(CONCEPT_BY_ID[c], `${t.id} also ${c}`).toBeDefined();
    }
  });

  for (const t of TEMPLATES) {
    it(`${t.id} generates verifiable problems`, () => {
      for (let seed = 1; seed <= 60; seed++) {
        const p = instantiate(t, seed * 7919);
        expect(p.prompt.length, `${t.id}#${seed} prompt`).toBeGreaterThan(10);
        expect(p.hints.length, `${t.id} hints`).toBeGreaterThan(0);
        expect(p.solution.length, `${t.id} solution`).toBeGreaterThan(0);
        if (p.answer.type === "numeric") expect(Number.isFinite(p.answer.value), `${t.id}#${seed} finite`).toBe(true);
        const r = verify(p, correctResponse(p.answer));
        expect(r.correct, `${t.id}#${seed}: correct answer should verify (${r.message})`).toBe(true);
        for (const m of p.misconceptions ?? []) {
          if (p.answer.type === "numeric" && typeof m.value === "number") {
            const res = verify(p, { type: "numeric", text: fmtPlain(m.value, 8) + (p.answer.unit ? ` ${p.answer.unit}` : "") });
            expect(res.correct, `${t.id}#${seed}: misconception "${m.message}" must not be accepted`).toBe(false);
            expect(res.errorType, `${t.id}#${seed}: misconception detected`).toBe(m.errorType);
          }
          if (p.answer.type === "expression" && typeof m.value === "string") {
            const res = verify(p, { type: "expression", text: m.value });
            expect(res.correct).toBe(false);
            expect(res.errorType).toBe(m.errorType);
          }
        }
        for (const text of [p.prompt, ...p.hints, ...p.solution]) {
          for (const match of text.matchAll(LINK)) expect(CONCEPT_BY_ID[match[1]], `${t.id} link ${match[1]}`).toBeDefined();
        }
      }
    });
  }
});

describe("lessons", () => {
  for (const lesson of Object.values(LESSONS)) {
    it(`${lesson.conceptId} is complete and well-linked`, () => {
      expect(CONCEPT_BY_ID[lesson.conceptId]).toBeDefined();
      const kinds = lesson.stages.map((s) => s.kind);
      for (const k of ["motivation", "intuition", "formal", "visualize", "worked", "guided", "independent", "recall", "application", "mastery"]) {
        expect(kinds, `${lesson.conceptId} has ${k}`).toContain(k);
      }
      const json = JSON.stringify(lesson);
      for (const match of json.matchAll(LINK)) expect(CONCEPT_BY_ID[match[1]], `${lesson.conceptId} links ${match[1]}`).toBeDefined();
      for (const s of lesson.stages) {
        const ids = s.kind === "guided" ? [s.templateId] : s.kind === "independent" || s.kind === "mastery" ? s.templateIds : [];
        for (const id of ids) expect(TEMPLATE_BY_ID[id], `${lesson.conceptId} template ${id}`).toBeDefined();
      }
      for (const s of lesson.stages) {
        if (s.kind === "visualize") expect(SIM_LIST.some((m) => m.id === s.simId), `${lesson.conceptId} instrument ${s.simId}`).toBe(true);
      }
      // A concept being taught should have a transfer template for proficiency.
      expect(TEMPLATES.some((t) => t.conceptId === lesson.conceptId && t.kind === "transfer"), `${lesson.conceptId} transfer`).toBe(true);
    });
  }
});

describe("instruments", () => {
  it("every catalogued instrument has a component", () => {
    const registry = readFileSync("src/components/sims/registry.tsx", "utf8");
    for (const m of SIM_LIST) expect(registry, m.id).toMatch(new RegExp(`(^|\\s)"?${m.id}"?: dynamic`, "m"));
    expect(new Set(SIM_LIST.map((m) => m.id)).size).toBe(SIM_LIST.length);
  });
});
