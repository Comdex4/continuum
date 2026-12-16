import { beforeAll, describe, expect, it } from "vitest";
import { loadPyodide } from "pyodide";
import { createJsEngine, createPythonEngine, type Engine } from "@/lib/code/engine";
import { judge, type Runner } from "@/lib/code/judge";
import type { FunctionExercise } from "@/content/code/types";
import { explainError } from "@/lib/code/explain";
import { fastestEach, fitExponent, nearMiss } from "@/lib/code/complexity";

let py: Engine;
const js = createJsEngine();

function runnerFor(engines: { python: Engine; javascript: Engine }): Runner {
  const pick = (l: string) => (l === "python" ? engines.python : engines.javascript);
  return {
    run: async (l, c, s, e) => pick(l).run(c, s, e),
    call: async (l, c, en, a) => pick(l).call(c, en, a),
    perf: async (l, c, en, i, lim) => pick(l).perf(c, en, i, lim),
  };
}

beforeAll(async () => {
  py = createPythonEngine((await loadPyodide()) as never);
}, 60_000);

const twoSum: FunctionExercise = {
  id: "t-two-sum", conceptId: "x", title: "Two sum", difficulty: 2, prompt: "", hints: [], type: "function",
  languages: ["python", "javascript"],
  signature: { name: "two_sum", params: [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }], returns: "int[]" },
  tests: [{ args: [[2, 7, 11, 15], 9], expected: [0, 1] }, { args: [[3, 3], 6], expected: [0, 1], hidden: true }],
  compare: { mode: "unordered" },
  perf: { gen: (n, r) => { const a = Array.from({ length: n }, () => r.int(0, 1e9)); a[n - 2] = -1; a[n - 1] = -2; return [a, -3]; }, sizes: [500, 1000, 2000, 4000], target: "O(n)", maxExponent: 1.35, limitMs: 1500 },
  solutions: {},
};

describe("python engine", () => {
  it("runs code and captures output and errors with user line numbers", () => {
    expect(py.run("print('hi')\nx = 1 + 1\nprint(x)").stdout).toBe("hi\n2\n");
    const r = py.run("a = [1]\n\nprint(a[3])");
    expect(r.error?.type).toBe("IndexError");
    expect(r.error?.line).toBe(3);
    expect(explainError(r.error!)?.title).toMatch(/out of range/);
    const s = py.run("if True\n  print(1)");
    expect(s.error?.type).toBe("SyntaxError");
    expect(s.error?.line).toBe(1);
  });
  it("feeds stdin to input()", () => {
    expect(py.run("n = input()\nprint('hello', n)", "Ana\n").stdout).toBe("hello Ana\n");
  });
  it("converts linked lists and trees", () => {
    const code = "def rev(head):\n    prev = None\n    while head:\n        head.next, prev, head = prev, head, head.next\n    return prev";
    expect(py.call(code, { kind: "function", name: "rev", params: ["ListNode"], returns: "ListNode" }, [[1, 2, 3]]).value).toEqual([3, 2, 1]);
    const t = "def inv(root):\n    if root: root.left, root.right = inv(root.right), inv(root.left)\n    return root";
    expect(py.call(t, { kind: "function", name: "inv", params: ["TreeNode"], returns: "TreeNode" }, [[4, 2, 7, 1, 3]]).value).toEqual([4, 7, 2, null, null, 3, 1]);
  });
  it("traces execution line by line", () => {
    const tr = py.trace!("x = 1\nfor i in range(2):\n    x += i\nprint(x)");
    expect(tr.steps.length).toBeGreaterThan(4);
    expect(tr.steps.at(-1)!.stack[0].vars.find((v) => v[0] === "x")?.[1]).toBe("2");
    expect(tr.stdout).toBe("2\n");
  });
});

describe("js engine", () => {
  it("runs, logs and reports line numbers", () => {
    expect(js.run("console.log('a', [1,2], {b: 1})").stdout).toBe("a [ 1, 2 ] { b: 1 }\n");
    const r = js.run("const a = 1;\n\nundefinedThing();");
    expect(r.error?.type).toBe("ReferenceError");
    expect(r.error?.line).toBe(3);
  });
});

describe("judge", () => {
  it("passes an efficient solution and rejects a quadratic one", async () => {
    const runner = runnerFor({ python: py, javascript: js });
    const fast = "def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen: return [seen[target - x], i]\n        seen[x] = i";
    const slow = "def two_sum(nums, target):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == target: return [i, j]";
    const a = await judge(twoSum, "python", fast, runner, { mode: "submit" });
    expect(a.pass).toBe(true);
    const b = await judge(twoSum, "python", slow, runner, { mode: "submit" });
    expect(b.pass).toBe(false);
    expect(b.errorType).toBe("efficiency");
    const jsSlow = "function twoSum(nums, target) { for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if (nums[i] + nums[j] === target) return [i, j]; }";
    const c = await judge(twoSum, "javascript", jsSlow, runner, { mode: "submit" });
    expect(c.tests.every((t) => t.status === "pass")).toBe(true);
    expect(c.perf?.pass).toBe(false);
  }, 60_000);
  it("fits growth exponents", () => {
    expect(fitExponent([1000, 2000, 4000], [1, 4, 16])).toBeCloseTo(2);
    expect(fitExponent([1000, 2000, 4000], [0.1, 0.1, 0.2])).toBeNull();
  });
  it("keeps the faster time at each size when combining runs", () => {
    expect(fastestEach([1, 5, 9], [2, 3])).toEqual([1, 3, 9]);
    expect(fastestEach([], [4])).toEqual([4]);
  });
  it("measures a narrow timing failure once more, but not clearly slow code", async () => {
    const fast = "def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen: return [seen[target - x], i]\n        seen[x] = i";
    const real = runnerFor({ python: py, javascript: js });
    // Real engines check correctness; the timing runs are scripted (sizes 500…4000, limit 1500 ms, max exponent 1.35).
    const scripted = async (runs: { times: number[]; timeout?: boolean }[]) => {
      let calls = 0;
      const runner: Runner = { ...real, perf: async () => ({ ok: true, ...runs[Math.min(calls++, runs.length - 1)] }) };
      const v = await judge(twoSum, "python", fast, runner, { mode: "submit" });
      return { v, calls };
    };
    // Linear, with a pause at the largest size: a fit of about 1.4 fails narrowly, and a clean second run passes.
    const paused = [2, 4, 8, 40];
    const once = await scripted([{ times: paused }, { times: [2, 4, 8, 16] }]);
    expect(once.calls).toBe(2);
    expect(once.v.perf?.pass).toBe(true);
    expect(once.v.perf?.times).toEqual([2, 4, 8, 16]);
    expect(once.v.pass).toBe(true);
    // The same pause twice still fails.
    const twice = await scripted([{ times: paused }, { times: paused }]);
    expect(twice.calls).toBe(2);
    expect(twice.v.perf?.pass).toBe(false);
    // Quadratic growth is not noise: no second run.
    const quadratic = await scripted([{ times: [2, 8, 32, 128] }, { times: [2, 4, 8, 16] }]);
    expect(quadratic.calls).toBe(1);
    expect(quadratic.v.perf?.pass).toBe(false);
    expect(nearMiss(1.35, quadratic.v.perf!)).toBe(false);
    // Nor is a run the sandbox had to stop.
    const stopped = await scripted([{ times: [2, 4, 8], timeout: true }, { times: [2, 4, 8, 16] }]);
    expect(stopped.calls).toBe(1);
    expect(stopped.v.perf?.pass).toBe(false);
  }, 60_000);
});
