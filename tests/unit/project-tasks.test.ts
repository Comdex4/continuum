import { describe, expect, it } from "vitest";
import { COURSES } from "@/content/graph";
import { CAPSTONE_TASKS, COURSE_TASKS, EMPTY_EXTRAS, builtinTasks, finalTasks, makeTopics, slugify, taskKey, tasksFor } from "@/lib/learning/project-tasks";
import { uncoveredTerms } from "@/lib/learning/goals";

describe("project tasks", () => {
  it("has a built-in task for every course", () => {
    for (const c of COURSES) expect(COURSE_TASKS[c.id], c.id).toBeTruthy();
  });
  it("draws a milestone's tasks from its destinations' courses, at most two", () => {
    const t = builtinTasks({ capstone: "lift", targets: [] });
    expect(t.length).toBeGreaterThan(0);
    expect(t.length).toBeLessThanOrEqual(2);
    expect(builtinTasks({ capstone: "lift", targets: ["reynolds-number", "lift", "drag"] }).length).toBeLessThanOrEqual(2);
  });
  it("prefers tailored tasks and falls back to built-in ones", () => {
    const m = { capstone: "lift", targets: [] };
    expect(tasksFor(m, null).tailored).toBe(false);
    const extras = { ...EMPTY_EXTRAS, tailored: { byCapstone: { lift: ["Estimate the lift on your wing at cruise."] }, final: ["Validate against a wind-tunnel case."], model: "m", createdAt: "" } };
    expect(tasksFor(m, extras)).toEqual({ tasks: ["Estimate the lift on your wing at cruise."], tailored: true });
    expect(tasksFor({ capstone: "drag", targets: [] }, extras).tailored).toBe(false);
    expect(finalTasks(extras).tasks).toEqual(["Validate against a wind-tunnel case."]);
    expect(finalTasks(EMPTY_EXTRAS).tasks).toEqual(CAPSTONE_TASKS);
  });
  it("makes unique, URL-safe topic ids and ignores duplicates", () => {
    const t = makeTopics(["PIV", "piv", "Large-eddy simulation", "  ", "Large eddy simulation"]);
    expect(t.map((x) => x.title)).toEqual(["PIV", "Large-eddy simulation", "Large eddy simulation"]);
    expect(new Set(t.map((x) => x.id)).size).toBe(3);
    for (const x of t) expect(x.id).toMatch(/^[a-z0-9-]+$/);
    expect(makeTopics(["Wind tunnels"], t).length).toBe(4);
    expect(makeTopics(Array.from({ length: 30 }, (_, i) => `Topic ${i}`)).length).toBe(20);
    expect(slugify("Ünïcode & stuff!")).toBe("unicode-stuff");
  });
  it("keys tasks by scope", () => {
    expect(taskKey("final", "x")).not.toBe(taskKey("lift", "x"));
  });
});

describe("topics beyond the catalogue", () => {
  it("detects acronyms the catalogue doesn't teach", () => {
    const u = uncoveredTerms("For my research project I will measure vortex shedding behind a cylinder with PIV and compare LES, DNS and LBM results");
    expect(u).toContain("LBM");
    // PIV (Batch R) and LES and DNS (Batch AB) have their own concepts, so they are no longer outside the catalogue.
    expect(u).not.toContain("PIV");
    expect(u).not.toContain("LES");
    expect(u).not.toContain("DNS");
  });
  it("keeps plurals whole and skips acronyms it teaches or that are common", () => {
    const u = uncoveredTerms("Compare RANS and DES models for a UAV wing using CFD, as a PhD project in the USA");
    expect(u).not.toContain("RAN");
    expect(u).not.toContain("CFD");
    expect(u).not.toContain("PhD");
    expect(u).not.toContain("USA");
    expect(u).toContain("DES");
  });
});
