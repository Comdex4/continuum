import { describe, expect, it } from "vitest";
import { TEMPLATE_BY_ID } from "@/content/lessons";
import { freshSeed, instantiate } from "@/lib/practice/generate";

describe("problem selection", () => {
  const t = TEMPLATE_BY_ID["re-meaning"]; // a conceptual template with only two variants

  it("prefers a variant the learner hasn't just seen", () => {
    const seeds = Array.from({ length: 40 }, (_, i) => i * 7919 + 3);
    const byPrompt = new Map<string, number>();
    for (const s of seeds) byPrompt.set(instantiate(t, s).prompt, s);
    expect(byPrompt.size).toBeGreaterThan(1);
    const [seenPrompt, seenSeed] = [...byPrompt.entries()][0];
    for (let k = 0; k < 25; k++) {
      const seed = freshSeed(t, [{ templateId: t.id, seed: seenSeed }]);
      expect(instantiate(t, seed).prompt).not.toBe(seenPrompt);
    }
  });

  it("when every variant was seen, repeats the one seen longest ago", () => {
    const prompts = new Map<string, number>();
    for (let s = 1; prompts.size < 2 && s < 500; s++) prompts.set(instantiate(t, s * 101).prompt, s * 101);
    const [[oldPrompt, oldSeed], [newPrompt, newSeed]] = [...prompts.entries()];
    void newPrompt;
    // Newest first: the second variant was seen most recently.
    const seed = freshSeed(t, [{ templateId: t.id, seed: newSeed }, { templateId: t.id, seed: oldSeed }]);
    expect(instantiate(t, seed).prompt).toBe(oldPrompt);
  });

  it("ignores attempts on other templates", () => {
    expect(Number.isInteger(freshSeed(t, [{ templateId: "something-else", seed: 1 }, { templateId: null, seed: null }]))).toBe(true);
  });
});
