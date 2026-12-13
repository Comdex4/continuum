import { describe, expect, it } from "vitest";
import { computeLayout, CORE_RADIUS } from "@/lib/universe/layout";
import { CONCEPTS } from "@/content/graph";
import { DEPTH } from "@/lib/learning/curriculum";

describe("universe layout", () => {
  const L = computeLayout();

  it("places every concept at a finite position outside the core", () => {
    expect(Object.keys(L.concepts)).toHaveLength(CONCEPTS.length);
    for (const c of CONCEPTS) {
      const p = L.concepts[c.id];
      expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)).toBe(true);
      expect(Math.hypot(p.x, p.z)).toBeGreaterThan(CORE_RADIUS);
    }
  });

  it("keeps stars apart so they can be clicked", () => {
    const ids = Object.keys(L.concepts);
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const a = L.concepts[ids[i]];
        const b = L.concepts[ids[j]];
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(0.8);
      }
  });

  it("is deterministic", () => {
    expect(computeLayout()).toEqual(L);
  });

  it("moves outward with prerequisite depth on average", () => {
    const r = (id: string) => Math.hypot(L.concepts[id].x, L.concepts[id].z);
    const shallow = CONCEPTS.filter((c) => DEPTH[c.id] <= 1).map((c) => r(c.id));
    const deep = CONCEPTS.filter((c) => DEPTH[c.id] >= 6).map((c) => r(c.id));
    const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
    expect(mean(deep)).toBeGreaterThan(mean(shallow));
  });
});
