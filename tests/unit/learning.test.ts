import { describe, expect, it } from "vitest";
import { CONCEPTS, CONCEPT_BY_ID, COURSES } from "@/content/graph";
import {
  buildPath, findCycle, nextProbe, prerequisiteClosure, recordProbe, schedulePath, startDiagnostic, topoOrder,
} from "@/lib/learning/curriculum";
import { analyzeGoal, groupMilestones, matchGoalTerms, uncoveredTerms } from "@/lib/learning/goals";
import { computeProfile, type Evidence } from "@/lib/learning/mastery";
import { gradeFromPerformance, newCard, retrievability, review, Rating } from "@/lib/learning/fsrs";

describe("concept graph", () => {
  it("has no dangling prerequisites or unknown courses", () => {
    const courseIds = new Set(COURSES.map((c) => c.id));
    for (const c of CONCEPTS) {
      expect(courseIds.has(c.course), `${c.id} course`).toBe(true);
      for (const p of c.prereqs) expect(CONCEPT_BY_ID[p], `${c.id} -> ${p}`).toBeDefined();
    }
  });
  it("is acyclic", () => {
    expect(findCycle()).toBeNull();
  });
  it("gives every course at least one concept", () => {
    const used = new Set(CONCEPTS.map((c) => c.course));
    expect(used.size).toBe(COURSES.length);
  });
  it("has unique ids", () => {
    expect(new Set(CONCEPTS.map((c) => c.id)).size).toBe(CONCEPTS.length);
  });
});

describe("paths", () => {
  it("orders prerequisites before dependents", () => {
    const order = topoOrder(prerequisiteClosure(["navier-stokes"]));
    const pos = Object.fromEntries(order.map((id, i) => [id, i]));
    for (const id of order) for (const p of CONCEPT_BY_ID[id].prereqs) expect(pos[p]).toBeLessThan(pos[id]);
    expect(order[order.length - 1]).toBe("navier-stokes");
  });

  it("skips concepts the learner already knows", () => {
    const full = buildPath(["bernoulli"], {});
    const partial = buildPath(["bernoulli"], { "algebraic-manipulation": { state: "proficient" }, "trigonometry": { state: "familiar" } });
    expect(partial.order.length).toBeLessThan(full.order.length);
    expect(partial.order).not.toContain("algebraic-manipulation");
  });

  it("matches natural-language goals to concepts", () => {
    const ids = (g: string) => matchGoalTerms(g).map((m) => m.conceptId);
    expect(ids("I want to understand the Navier-Stokes equations")).toContain("navier-stokes");
    expect(ids("Teach me how aircraft wings generate lift")).toContain("airfoil-lift");
    expect(ids("Prepare me for my calculus final: integrals")).toContain("definite-integral");
    expect(ids("PIV measurements of a jet")).toContain("piv");
  });

  it("matches whole words, not substrings", () => {
    // "cyclist" contains "list"; it must not pull in the Python lists lesson.
    expect(matchGoalTerms("understand the drag on a cyclist").map((m) => m.conceptId)).not.toContain("py-lists");
  });

  it("gives a multi-part research goal one destination per part, with evidence", () => {
    const m = matchGoalTerms("My research project: simulate supersonic flow through a scramjet inlet with CFD and compare shock positions to oblique shock theory");
    const ids = m.map((x) => x.conceptId);
    expect(ids).toContain("shock-waves");
    expect(ids).toContain("cfd-workflow");
    expect(m.find((x) => x.conceptId === "shock-waves")!.evidence).toContain("oblique shock");
  });

  it("reports subject terms the catalogue does not cover", () => {
    const a = analyzeGoal("heat transfer in a scramjet combustor");
    expect(a.uncovered).toContain("combustor");
    expect(a.uncovered).not.toContain("scramjet");
    expect(a.uncovered).not.toContain("heat");
    expect(uncoveredTerms("my research project on boundary layers")).toEqual([]);
  });

  it("cuts a route into ordered milestones that cover it exactly", () => {
    const plan = buildPath(["cfd-workflow", "shock-waves"], {});
    const ms = groupMilestones(plan.order, { targets: plan.targets });
    expect(ms.flatMap((m) => m.concepts)).toEqual(plan.order);
    expect(ms.length).toBeGreaterThan(2);
    expect(ms.length).toBeLessThanOrEqual(10);
    for (const m of ms) expect(m.concepts).toContain(m.capstone);
    expect(ms.flatMap((m) => m.targets).sort()).toEqual([...plan.targets].sort());
  });

  it("schedules within the daily budget", () => {
    const plan = buildPath(["bernoulli"], {});
    const days = schedulePath(plan, { minutesPerDay: 60 });
    expect(days.flatMap((d) => d.concepts)).toEqual(plan.order);
    for (const d of days) if (d.concepts.length > 1) expect(d.minutes + d.reviewMinutes).toBeLessThanOrEqual(60);
  });
});

describe("diagnostic", () => {
  it("a correct answer on an advanced concept places the learner past its prerequisites", () => {
    const plan = buildPath(["bernoulli"], {});
    let s = startDiagnostic(plan.order, () => true);
    const first = nextProbe(s)!;
    expect(first).toBeTruthy();
    s = recordProbe(s, "continuity-equation", true);
    expect(s.known).toContain("fluid-density-pressure");
    s = recordProbe(s, "work-energy", false);
    expect(s.unknown).toContain("bernoulli");
  });
});

describe("mastery model", () => {
  const t0 = new Date("2026-01-01T00:00:00Z");
  const day = 86400000;
  const ev = (o: Partial<Evidence> & { dayOffset?: number }): Evidence => ({
    at: new Date(t0.getTime() + (o.dayOffset ?? 0) * day),
    context: "practice", correct: true, score: 1, hintsUsed: 0, difficulty: 2, kind: "standard", ...o,
  });

  it("lesson completion alone is not mastery", () => {
    const p = computeProfile({ evidence: [], lessonStarted: true, lessonCompleted: true });
    expect(p.state).toBe("developing");
  });

  it("hinted answers count less than independent ones", () => {
    const hinted = computeProfile({ evidence: [1, 2, 3, 4, 5].map(() => ev({ hintsUsed: 2 })) });
    expect(hinted.state).toBe("developing");
    const independent = computeProfile({ evidence: [1, 2, 3].map(() => ev({})) });
    expect(independent.state).toBe("familiar");
  });

  it("requires transfer and explanation for proficiency, and delayed recall for mastery", () => {
    const base = [ev({}), ev({}), ev({}), ev({}), ev({ kind: "transfer" })];
    expect(computeProfile({ evidence: base, hasTransfer: true }).state).toBe("familiar");
    const withRecall = [...base, ev({ context: "recall", score: 0.8 })];
    const p = computeProfile({ evidence: withRecall, hasTransfer: true });
    expect(p.state).toBe("proficient");
    const delayed = [...withRecall, ev({ context: "review", dayOffset: 5 })];
    expect(computeProfile({ evidence: delayed, hasTransfer: true }).state).toBe("mastered");
  });

  it("a failed review demotes", () => {
    const evs = [ev({}), ev({}), ev({}), ev({}), ev({ context: "recall", score: 1 }), ev({ context: "review", dayOffset: 5 }), ev({ context: "review", dayOffset: 20, correct: false, score: 0 })];
    expect(computeProfile({ evidence: evs }).state).toBe("familiar");
  });

  it("detects overconfidence", () => {
    const evs = [1, 2, 3, 4, 5].map((i) => ev({ confidence: 3, correct: i === 1, score: i === 1 ? 1 : 0 }));
    expect(computeProfile({ evidence: evs }).calibrationGap!).toBeGreaterThan(0.5);
  });
});

describe("FSRS", () => {
  it("schedules further out after successful reviews and decays retrievability", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    let card = review(newCard(now), Rating.Good, now);
    const firstDue = new Date(card.due).getTime();
    expect(firstDue).toBeGreaterThan(now.getTime());
    const later = new Date(firstDue);
    card = review(card, Rating.Good, later);
    expect(new Date(card.due).getTime() - later.getTime()).toBeGreaterThan(firstDue - now.getTime());
    const r1 = retrievability(card, later)!;
    const r2 = retrievability(card, new Date(later.getTime() + 60 * 86400000))!;
    expect(r2).toBeLessThan(r1);
  });
  it("derives grades from performance", () => {
    expect(gradeFromPerformance({ correct: false, hintsUsed: 0 })).toBe(Rating.Again);
    expect(gradeFromPerformance({ correct: true, hintsUsed: 1 })).toBe(Rating.Hard);
    expect(gradeFromPerformance({ correct: true, hintsUsed: 0 })).toBe(Rating.Good);
    expect(gradeFromPerformance({ correct: true, hintsUsed: 0, timeMs: 1000, expectedMs: 10000, confidence: 3 })).toBe(Rating.Easy);
  });
});
