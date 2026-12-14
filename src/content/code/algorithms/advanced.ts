import type { CodeExercise, CodeLesson } from "../types";
import { md } from "../md";
import { ALL, linearPerf, randInts } from "./shared";

/**
 * Algorithms, part 3: backtracking, dynamic programming (1-D and 2-D) and
 * greedy algorithms.
 */

/** Sizes for "exponential recursion vs memoised" checks: the naive version blows up quickly. */
const EXPO_SIZES = [10, 18, 24, 30, 36, 42];

export const exercises: CodeExercise[] = [
  // ── Backtracking ──────────────────────────────────────────────────────
  {
    id: "algo-bt-predict",
    conceptId: "algo-backtracking",
    type: "predict",
    title: "Choose, explore, un-choose",
    difficulty: 3,
    prompt: md`Predict every line, in order.`,
    code: md`
def build(prefix, remaining):
    if not remaining:
        print(prefix)
        return
    for i, ch in enumerate(remaining):
        build(prefix + ch, remaining[:i] + remaining[i + 1:])

build("", "abc")`,
    output: "abc\nacb\nbac\nbca\ncab\ncba",
    hints: ["The first level picks the first letter in order a, b, c.", "Under each first letter, the remaining two letters are arranged in both orders."],
  },
  {
    id: "algo-subsets",
    conceptId: "algo-backtracking",
    type: "function",
    languages: ALL,
    title: "Subsets",
    difficulty: 2,
    tags: ["backtracking", "classic"],
    prompt: md`´nums´ has distinct values. Return every subset (the power set), in any order, including the empty one.`,
    signature: { name: "subsets", params: [{ name: "nums", type: "int[]" }], returns: "int[][]" },
    compare: { mode: "unordered-deep" },
    tests: [
      { args: [[1, 2, 3]], expected: [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]] },
      { args: [[0]], expected: [[], [0]] },
      { args: [[]], expected: [[]], hidden: true },
    ],
    solutions: {
      python: md`
def subsets(nums):
    out = []
    chosen = []

    def go(i):
        if i == len(nums):
            out.append(chosen[:])        # copy: chosen keeps changing
            return
        go(i + 1)                        # leave nums[i] out
        chosen.append(nums[i])           # put it in
        go(i + 1)
        chosen.pop()                     # undo the choice

    go(0)
    return out`,
      javascript: md`
function subsets(nums) {
  const out = [];
  const chosen = [];
  const go = (i) => {
    if (i === nums.length) {
      out.push([...chosen]);
      return;
    }
    go(i + 1);
    chosen.push(nums[i]);
    go(i + 1);
    chosen.pop();
  };
  go(0);
  return out;
}`,
    },
    complexity: { time: "O(n · 2ⁿ)", space: "O(n) besides the output" },
    hints: ["For each value there are two choices: in or out.", "Recurse on the index; append a **copy** of the current choice when you reach the end, and pop after exploring 'in'."],
  },
  {
    id: "algo-permutations",
    conceptId: "algo-backtracking",
    type: "function",
    languages: ALL,
    title: "Permutations",
    difficulty: 3,
    tags: ["backtracking"],
    prompt: md`´nums´ has distinct values. Return every ordering of them, in any order.`,
    signature: { name: "permute", params: [{ name: "nums", type: "int[]" }], returns: "int[][]" },
    compare: { mode: "unordered" },
    tests: [
      { args: [[1, 2, 3]], expected: [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]] },
      { args: [[0, 1]], expected: [[0, 1], [1, 0]] },
      { args: [[1]], expected: [[1]], hidden: true },
    ],
    solutions: {
      python: md`
def permute(nums):
    out = []
    path = []
    used = [False] * len(nums)

    def go():
        if len(path) == len(nums):
            out.append(path[:])
            return
        for i, x in enumerate(nums):
            if not used[i]:
                used[i] = True
                path.append(x)
                go()
                path.pop()
                used[i] = False

    go()
    return out`,
      javascript: md`
function permute(nums) {
  const out = [], path = [], used = nums.map(() => false);
  const go = () => {
    if (path.length === nums.length) {
      out.push([...path]);
      return;
    }
    nums.forEach((x, i) => {
      if (used[i]) return;
      used[i] = true;
      path.push(x);
      go();
      path.pop();
      used[i] = false;
    });
  };
  go();
  return out;
}`,
    },
    complexity: { time: "O(n · n!)", space: "O(n) besides the output" },
    hints: ["Build the ordering one position at a time.", "Try every unused value in the next position; mark it used, recurse, then unmark it."],
  },
  {
    id: "algo-combination-sum",
    conceptId: "algo-backtracking",
    type: "function",
    languages: ALL,
    title: "Combination sum",
    difficulty: 3,
    tags: ["backtracking", "pruning"],
    prompt: md`´candidates´ are distinct positive integers. Return every combination that adds up to ´target´, where each candidate can be used **any number of times**. Combinations are multisets: ´[2, 2, 3]´ and ´[3, 2, 2]´ are the same and must appear once.`,
    signature: { name: "combination_sum", params: [{ name: "candidates", type: "int[]" }, { name: "target", type: "int" }], returns: "int[][]" },
    compare: { mode: "unordered-deep" },
    tests: [
      { args: [[2, 3, 6, 7], 7], expected: [[2, 2, 3], [7]] },
      { args: [[2, 3, 5], 8], expected: [[2, 2, 2, 2], [2, 3, 3], [3, 5]] },
      { args: [[2], 1], expected: [] },
      { args: [[1], 2], expected: [[1, 1]], hidden: true },
    ],
    solutions: {
      python: md`
def combination_sum(candidates, target):
    out = []
    path = []

    def go(start, remaining):
        if remaining == 0:
            out.append(path[:])
            return
        for i in range(start, len(candidates)):
            c = candidates[i]
            if c <= remaining:
                path.append(c)
                go(i, remaining - c)     # i, not i + 1: c may be reused
                path.pop()

    go(0, target)
    return out`,
      javascript: md`
function combinationSum(candidates, target) {
  const out = [], path = [];
  const go = (start, remaining) => {
    if (remaining === 0) {
      out.push([...path]);
      return;
    }
    for (let i = start; i < candidates.length; i++) {
      const c = candidates[i];
      if (c > remaining) continue;
      path.push(c);
      go(i, remaining - c);
      path.pop();
    }
  };
  go(0, target);
  return out;
}`,
    },
    complexity: { time: "exponential in target / min(candidates)", space: "O(target / min(candidates))" },
    hints: [
      "To avoid repeating the same combination in another order, only pick candidates at or after the last one you picked.",
      "Recurse with (start index, remaining target). Passing the same index again allows reuse.",
    ],
  },
  {
    id: "algo-letter-combinations",
    conceptId: "algo-backtracking",
    type: "function",
    languages: ALL,
    title: "Phone keypad letters",
    difficulty: 2,
    tags: ["backtracking", "string"],
    prompt: md`On a phone keypad 2 is abc, 3 def, 4 ghi, 5 jkl, 6 mno, 7 pqrs, 8 tuv, 9 wxyz. Given a string of digits 2–9, return every letter string it could spell, in any order. An empty input gives an empty list.`,
    signature: { name: "letter_combinations", params: [{ name: "digits", type: "str" }], returns: "str[]" },
    compare: { mode: "unordered" },
    tests: [
      { args: ["23"], expected: ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"] },
      { args: [""], expected: [] },
      { args: ["2"], expected: ["a", "b", "c"] },
      { args: ["79"], expected: ["pw", "px", "py", "pz", "qw", "qx", "qy", "qz", "rw", "rx", "ry", "rz", "sw", "sx", "sy", "sz"], hidden: true },
    ],
    solutions: {
      python: md`
KEYS = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}

def letter_combinations(digits):
    if not digits:
        return []
    out = []

    def go(i, prefix):
        if i == len(digits):
            out.append(prefix)
            return
        for ch in KEYS[digits[i]]:
            go(i + 1, prefix + ch)

    go(0, "")
    return out`,
      javascript: md`
function letterCombinations(digits) {
  const keys = { 2: "abc", 3: "def", 4: "ghi", 5: "jkl", 6: "mno", 7: "pqrs", 8: "tuv", 9: "wxyz" };
  if (!digits) return [];
  const out = [];
  const go = (i, prefix) => {
    if (i === digits.length) {
      out.push(prefix);
      return;
    }
    for (const ch of keys[digits[i]]) go(i + 1, prefix + ch);
  };
  go(0, "");
  return out;
}`,
    },
    complexity: { time: "O(4ⁿ · n)", space: "O(n) besides the output" },
    hints: ["Recurse over the digit positions, carrying the prefix built so far.", "At each position, try each letter for that digit."],
  },
  {
    id: "algo-n-queens",
    conceptId: "algo-backtracking",
    type: "function",
    languages: ALL,
    title: "N-queens",
    difficulty: 4,
    tags: ["backtracking", "pruning", "classic"],
    prompt: md`Return the number of ways to place ´n´ queens on an n × n chessboard so that no two attack each other (no shared row, column or diagonal).`,
    signature: { name: "total_n_queens", params: [{ name: "n", type: "int" }], returns: "int" },
    tests: [
      { args: [4], expected: 2 },
      { args: [1], expected: 1 },
      { args: [5], expected: 10, hidden: true },
      { args: [6], expected: 4, hidden: true },
      { args: [8], expected: 92, hidden: true },
    ],
    solutions: {
      python: md`
def total_n_queens(n):
    cols, diag, anti = set(), set(), set()

    def go(row):
        if row == n:
            return 1
        count = 0
        for c in range(n):
            if c in cols or row - c in diag or row + c in anti:
                continue
            cols.add(c); diag.add(row - c); anti.add(row + c)
            count += go(row + 1)
            cols.remove(c); diag.remove(row - c); anti.remove(row + c)
        return count

    return go(0)`,
      javascript: md`
function totalNQueens(n) {
  const cols = new Set(), diag = new Set(), anti = new Set();
  const go = (row) => {
    if (row === n) return 1;
    let count = 0;
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || diag.has(row - c) || anti.has(row + c)) continue;
      cols.add(c); diag.add(row - c); anti.add(row + c);
      count += go(row + 1);
      cols.delete(c); diag.delete(row - c); anti.delete(row + c);
    }
    return count;
  };
  return go(0);
}`,
    },
    complexity: { time: "O(n!) with heavy pruning", space: "O(n)" },
    hints: [
      "Place one queen per row, so rows never clash.",
      "Track used columns and both diagonals: cells on one diagonal share row − col; on the other, row + col.",
    ],
  },
  {
    id: "algo-word-search",
    conceptId: "algo-backtracking",
    type: "function",
    languages: ALL,
    title: "Word search",
    difficulty: 3,
    tags: ["backtracking", "grid", "DFS"],
    prompt: md`Return true if ´word´ can be traced in ´board´ through horizontally or vertically adjacent cells, using each cell at most once.`,
    signature: { name: "exist", params: [{ name: "board", type: "str[][]" }, { name: "word", type: "str" }], returns: "bool" },
    tests: [
      { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "ABCCED"], expected: true },
      { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "SEE"], expected: true },
      { args: [[["A", "B", "C", "E"], ["S", "F", "C", "S"], ["A", "D", "E", "E"]], "ABCB"], expected: false, note: "can't reuse the B" },
      { args: [[["a"]], "a"], expected: true, hidden: true },
      { args: [[["a", "b"], ["c", "d"]], "abcd"], expected: false, hidden: true },
    ],
    solutions: {
      python: md`
def exist(board, word):
    rows, cols = len(board), len(board[0])

    def go(r, c, i):
        if i == len(word):
            return True
        if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != word[i]:
            return False
        board[r][c] = "#"                            # mark as used
        found = go(r + 1, c, i + 1) or go(r - 1, c, i + 1) or go(r, c + 1, i + 1) or go(r, c - 1, i + 1)
        board[r][c] = word[i]                        # restore
        return found

    return any(go(r, c, 0) for r in range(rows) for c in range(cols))`,
      javascript: md`
function exist(board, word) {
  const rows = board.length, cols = board[0].length;
  const go = (r, c, i) => {
    if (i === word.length) return true;
    if (r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] !== word[i]) return false;
    board[r][c] = "#";
    const found = go(r + 1, c, i + 1) || go(r - 1, c, i + 1) || go(r, c + 1, i + 1) || go(r, c - 1, i + 1);
    board[r][c] = word[i];
    return found;
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (go(r, c, 0)) return true;
  return false;
}`,
    },
    complexity: { time: "O(cells · 4^len(word))", space: "O(len(word))" },
    hints: ["Try every cell as a starting point.", "Mark a cell as used before exploring its neighbours and restore it afterwards: that's the backtracking step."],
  },

  // ── Dynamic programming ───────────────────────────────────────────────
  {
    id: "algo-dp-predict",
    conceptId: "algo-dp",
    type: "predict",
    title: "Count the calls",
    difficulty: 3,
    prompt: md`Predict both numbers: how many times ´f´ is called without and with a cache.`,
    code: md`
from functools import cache

calls = 0
def f(n):
    global calls
    calls += 1
    return n if n < 2 else f(n - 1) + f(n - 2)

f(10)
print(calls)

calls = 0
@cache
def g(n):
    global calls
    calls += 1
    return n if n < 2 else g(n - 1) + g(n - 2)

g(10)
print(calls)`,
    output: "177\n11",
    hints: ["Without a cache the call count grows like the Fibonacci numbers themselves.", "With a cache each n from 0 to 10 is computed exactly once."],
    explanation: md`Plain recursion makes 177 calls for n = 10 (and over 2.6 million for n = 30). The cache computes each of the 11 distinct subproblems once. That is dynamic programming in one line.`,
  },
  {
    id: "algo-climb-stairs",
    conceptId: "algo-dp",
    type: "function",
    languages: ALL,
    title: "Climbing stairs",
    difficulty: 1,
    tags: ["dynamic programming", "classic"],
    prompt: md`You climb a staircase of ´n´ steps, 1 or 2 steps at a time. Return how many distinct ways there are to reach the top. Timed up to n = 42: plain recursion is exponential.`,
    signature: { name: "climb_stairs", params: [{ name: "n", type: "int" }], returns: "int" },
    tests: [
      { args: [2], expected: 2 },
      { args: [3], expected: 3 },
      { args: [1], expected: 1 },
      { args: [5], expected: 8, hidden: true },
      { args: [10], expected: 89, hidden: true },
    ],
    perf: { gen: (n) => [n], sizes: EXPO_SIZES, jsScale: 1, target: "O(n)", maxExponent: 2, limitMs: 200 },
    solutions: {
      python: md`
def climb_stairs(n):
    a, b = 1, 1          # ways to reach step 0 and step 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b`,
      javascript: md`
function climbStairs(n) {
  let a = 1, b = 1;
  for (let i = 1; i < n; i++) [a, b] = [b, a + b];
  return b;
}`,
    },
    naive: {
      python: md`
def climb_stairs(n):
    if n <= 1:
        return 1
    return climb_stairs(n - 1) + climb_stairs(n - 2)`,
      javascript: md`
function climbStairs(n) {
  if (n <= 1) return 1;
  return climbStairs(n - 1) + climbStairs(n - 2);
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "Your last move was either 1 step (from n − 1) or 2 steps (from n − 2). So ways(n) = ways(n − 1) + ways(n − 2).",
      "The recursion repeats the same subproblems. Cache it, or build up from the bottom keeping only the last two values.",
    ],
  },
  {
    id: "algo-house-robber",
    conceptId: "algo-dp",
    type: "function",
    languages: ALL,
    title: "House robber",
    difficulty: 2,
    tags: ["dynamic programming", "classic"],
    prompt: md`Houses in a row hold ´nums[i]´ money. You can't take from two **adjacent** houses. Return the most you can take. Timed: trying every choice recursively is exponential.`,
    signature: { name: "rob", params: [{ name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[1, 2, 3, 1]], expected: 4 },
      { args: [[2, 7, 9, 3, 1]], expected: 12 },
      { args: [[5]], expected: 5, hidden: true },
      { args: [[2, 1, 1, 2]], expected: 4, hidden: true, note: "skip two in a row" },
    ],
    perf: { gen: (n, rng) => [randInts(n, rng, 1, 100)], sizes: EXPO_SIZES, jsScale: 1, target: "O(n)", maxExponent: 2, limitMs: 200 },
    solutions: {
      python: md`
def rob(nums):
    take, skip = 0, 0          # best total if we took / didn't take the previous house
    for x in nums:
        take, skip = skip + x, max(take, skip)
    return max(take, skip)`,
      javascript: md`
function rob(nums) {
  let take = 0, skip = 0;
  for (const x of nums) [take, skip] = [skip + x, Math.max(take, skip)];
  return Math.max(take, skip);
}`,
    },
    naive: {
      python: md`
def rob(nums):
    def best(i):
        if i >= len(nums):
            return 0
        return max(best(i + 1), nums[i] + best(i + 2))
    return best(0)`,
      javascript: md`
function rob(nums) {
  const best = (i) => (i >= nums.length ? 0 : Math.max(best(i + 1), nums[i] + best(i + 2)));
  return best(0);
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "At each house: skip it (best from the rest) or take it (its money + best from two houses on).",
      "Keep two running values: the best total if the previous house was taken, and if it wasn't.",
    ],
  },
  {
    id: "algo-coin-change",
    conceptId: "algo-dp",
    type: "function",
    languages: ALL,
    title: "Coin change",
    difficulty: 3,
    tags: ["dynamic programming", "classic"],
    prompt: md`Return the fewest coins (unlimited of each denomination in ´coins´) that make exactly ´amount´, or -1 if it can't be made. Greedy "largest coin first" fails: with coins 1, 3, 4 and amount 6, it gives 4 + 1 + 1, but 3 + 3 is better.`,
    signature: { name: "coin_change", params: [{ name: "coins", type: "int[]" }, { name: "amount", type: "int" }], returns: "int" },
    tests: [
      { args: [[1, 2, 5], 11], expected: 3 },
      { args: [[2], 3], expected: -1 },
      { args: [[1], 0], expected: 0 },
      { args: [[1, 3, 4], 6], expected: 2, hidden: true, note: "greedy fails" },
      { args: [[186, 419, 83, 408], 6249], expected: 20, hidden: true },
    ],
    solutions: {
      python: md`
def coin_change(coins, amount):
    INF = amount + 1
    best = [0] + [INF] * amount          # best[a] = fewest coins for amount a
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and best[a - c] + 1 < best[a]:
                best[a] = best[a - c] + 1
    return best[amount] if best[amount] != INF else -1`,
      javascript: md`
function coinChange(coins, amount) {
  const INF = amount + 1;
  const best = new Array(amount + 1).fill(INF);
  best[0] = 0;
  for (let a = 1; a <= amount; a++)
    for (const c of coins) if (c <= a) best[a] = Math.min(best[a], best[a - c] + 1);
  return best[amount] === INF ? -1 : best[amount];
}`,
    },
    complexity: { time: "O(amount × coins)", space: "O(amount)" },
    hints: [
      "Let best[a] be the fewest coins for amount a. The last coin used was some c, so best[a] = 1 + min over c of best[a − c].",
      "Fill best from 0 up to amount; use a large number for 'impossible'.",
    ],
  },
  {
    id: "algo-lis",
    conceptId: "algo-dp",
    type: "function",
    languages: ALL,
    title: "Longest increasing subsequence",
    difficulty: 5,
    tags: ["dynamic programming", "binary search", "classic"],
    prompt: md`Return the length of the longest **strictly** increasing subsequence of ´nums´ (not necessarily contiguous). The O(n²) DP is a good start, but this one is timed for **O(n log n)**.`,
    signature: { name: "length_of_lis", params: [{ name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[10, 9, 2, 5, 3, 7, 101, 18]], expected: 4 },
      { args: [[0, 1, 0, 3, 2, 3]], expected: 4 },
      { args: [[7, 7, 7, 7]], expected: 1, note: "strictly increasing" },
      { args: [[4, 10, 4, 3, 8, 9]], expected: 3, hidden: true },
      { args: [[]], expected: 0, hidden: true },
    ],
    perf: { gen: (n, rng) => [randInts(n, rng, 0, 1_000_000)], sizes: [500, 1000, 2000, 4000, 8000], target: "O(n log n)", maxExponent: 1.45, limitMs: 250 },
    solutions: {
      python: md`
from bisect import bisect_left

def length_of_lis(nums):
    tails = []      # tails[k] = smallest possible last value of an increasing subsequence of length k + 1
    for x in nums:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)`,
      javascript: md`
function lengthOfLis(nums) {
  const tails = [];
  for (const x of nums) {
    let lo = 0, hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length;
}`,
    },
    naive: {
      python: md`
def length_of_lis(nums):
    best = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i] and best[j] + 1 > best[i]:
                best[i] = best[j] + 1
    return max(best, default=0)`,
      javascript: md`
function lengthOfLis(nums) {
  const best = nums.map(() => 1);
  for (let i = 0; i < nums.length; i++)
    for (let j = 0; j < i; j++) if (nums[j] < nums[i]) best[i] = Math.max(best[i], best[j] + 1);
  return nums.length ? Math.max(...best) : 0;
}`,
    },
    complexity: { time: "O(n log n)", space: "O(n)" },
    hints: [
      "O(n²): best[i] = 1 + max(best[j]) over j < i with nums[j] < nums[i].",
      "O(n log n): keep tails[k], the smallest last value of any increasing subsequence of length k + 1. tails stays sorted, so binary-search where each x goes and replace (or append).",
    ],
    explanation: md`The ´tails´ array isn't itself a subsequence, but its length is the answer: replacing a tail with a smaller value never shortens anything and leaves more room to extend later. Each step is one binary search, giving O(n log n).`,
  },
  {
    id: "algo-word-break",
    conceptId: "algo-dp",
    type: "function",
    languages: ALL,
    title: "Word break",
    difficulty: 3,
    tags: ["dynamic programming", "string"],
    prompt: md`Return true if ´s´ can be split into a sequence of one or more words from ´word_dict´ (words may be reused).`,
    signature: { name: "word_break", params: [{ name: "s", type: "str" }, { name: "word_dict", type: "str[]" }], returns: "bool" },
    tests: [
      { args: ["leetcode", ["leet", "code"]], expected: true },
      { args: ["applepenapple", ["apple", "pen"]], expected: true, note: "words can repeat" },
      { args: ["catsandog", ["cats", "dog", "sand", "and", "cat"]], expected: false },
      { args: ["aaaaaaa", ["aaaa", "aaa"]], expected: true, hidden: true },
      { args: ["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaab", ["a", "aa", "aaa", "aaaa", "aaaaa"]], expected: false, hidden: true, note: "exponential without memoisation" },
    ],
    solutions: {
      python: md`
def word_break(s, word_dict):
    words = set(word_dict)
    ok = [True] + [False] * len(s)       # ok[i]: s[:i] can be split
    for i in range(1, len(s) + 1):
        for j in range(i):
            if ok[j] and s[j:i] in words:
                ok[i] = True
                break
    return ok[len(s)]`,
      javascript: md`
function wordBreak(s, wordDict) {
  const words = new Set(wordDict);
  const ok = new Array(s.length + 1).fill(false);
  ok[0] = true;
  for (let i = 1; i <= s.length; i++)
    for (let j = 0; j < i; j++)
      if (ok[j] && words.has(s.slice(j, i))) {
        ok[i] = true;
        break;
      }
  return ok[s.length];
}`,
    },
    complexity: { time: "O(n²) substring checks", space: "O(n)" },
    hints: ["Let ok[i] mean 'the first i characters can be split'. ok[0] is true.", "ok[i] is true if some j < i has ok[j] true and s[j:i] is a word."],
  },
  {
    id: "algo-decode-ways",
    conceptId: "algo-dp",
    type: "function",
    languages: ALL,
    title: "Decode ways",
    difficulty: 3,
    tags: ["dynamic programming", "string"],
    prompt: md`Letters are encoded as numbers: A = 1, B = 2, …, Z = 26. Given a string of digits, return how many ways it can be decoded. ´"12"´ is "AB" or "L", so 2. A ´"0"´ can only be part of 10 or 20.`,
    signature: { name: "num_decodings", params: [{ name: "s", type: "str" }], returns: "int" },
    tests: [
      { args: ["12"], expected: 2 },
      { args: ["226"], expected: 3 },
      { args: ["06"], expected: 0, note: "no leading zero" },
      { args: ["10"], expected: 1, hidden: true },
      { args: ["2101"], expected: 1, hidden: true },
      { args: ["11106"], expected: 2, hidden: true },
    ],
    solutions: {
      python: md`
def num_decodings(s):
    prev, cur = 1, (1 if s and s[0] != "0" else 0)    # ways for s[:i-1] and s[:i]
    for i in range(1, len(s)):
        nxt = 0
        if s[i] != "0":
            nxt += cur
        if 10 <= int(s[i - 1:i + 1]) <= 26:
            nxt += prev
        prev, cur = cur, nxt
    return cur`,
      javascript: md`
function numDecodings(s) {
  let prev = 1, cur = s && s[0] !== "0" ? 1 : 0;
  for (let i = 1; i < s.length; i++) {
    let next = 0;
    if (s[i] !== "0") next += cur;
    const two = Number(s.slice(i - 1, i + 1));
    if (two >= 10 && two <= 26) next += prev;
    [prev, cur] = [cur, next];
  }
  return cur;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "Ways to decode the first i digits = (ways for i − 1, if digit i is 1–9) + (ways for i − 2, if the last two digits are 10–26).",
      "Like climbing stairs, you only need the last two values.",
    ],
  },

  // ── 2-D dynamic programming ───────────────────────────────────────────
  {
    id: "algo-dp2-predict",
    conceptId: "algo-dp-2d",
    type: "predict",
    title: "Fill the table",
    difficulty: 2,
    prompt: md`Predict the table: each cell is the number of ways to reach it moving only right or down.`,
    code: md`
rows, cols = 3, 4
ways = [[1] * cols for _ in range(rows)]
for r in range(1, rows):
    for c in range(1, cols):
        ways[r][c] = ways[r - 1][c] + ways[r][c - 1]
for row in ways:
    print(row)`,
    output: "[1, 1, 1, 1]\n[1, 2, 3, 4]\n[1, 3, 6, 10]",
    hints: ["The first row and column have only one way each.", "Each other cell adds the cell above and the cell to the left."],
  },
  {
    id: "algo-unique-paths",
    conceptId: "algo-dp-2d",
    type: "function",
    languages: ALL,
    title: "Unique paths",
    difficulty: 2,
    tags: ["dynamic programming", "grid"],
    prompt: md`A robot starts at the top-left of an ´m´ × ´n´ grid and moves only right or down. Return the number of distinct paths to the bottom-right.`,
    signature: { name: "unique_paths", params: [{ name: "m", type: "int" }, { name: "n", type: "int" }], returns: "int" },
    tests: [
      { args: [3, 7], expected: 28 },
      { args: [3, 2], expected: 3 },
      { args: [1, 1], expected: 1, hidden: true },
      { args: [10, 10], expected: 48620, hidden: true },
      { args: [23, 12], expected: 193536720, hidden: true, note: "too big for plain recursion" },
    ],
    solutions: {
      python: md`
def unique_paths(m, n):
    row = [1] * n
    for _ in range(1, m):
        for c in range(1, n):
            row[c] += row[c - 1]     # above (old row[c]) + left (row[c - 1])
    return row[-1]`,
      javascript: md`
function uniquePaths(m, n) {
  const row = new Array(n).fill(1);
  for (let r = 1; r < m; r++) for (let c = 1; c < n; c++) row[c] += row[c - 1];
  return row[n - 1];
}`,
    },
    complexity: { time: "O(m·n)", space: "O(n)" },
    hints: ["Paths to a cell = paths to the cell above + paths to the cell on the left.", "A single row updated in place is enough: row[c] already holds 'above' before you add 'left'."],
  },
  {
    id: "algo-min-path-sum",
    conceptId: "algo-dp-2d",
    type: "function",
    languages: ALL,
    title: "Minimum path sum",
    difficulty: 2,
    tags: ["dynamic programming", "grid"],
    prompt: md`Moving only right or down from the top-left to the bottom-right of ´grid´, return the smallest possible sum of the numbers along the path.`,
    signature: { name: "min_path_sum", params: [{ name: "grid", type: "int[][]" }], returns: "int" },
    tests: [
      { args: [[[1, 3, 1], [1, 5, 1], [4, 2, 1]]], expected: 7 },
      { args: [[[1, 2, 3], [4, 5, 6]]], expected: 12 },
      { args: [[[5]]], expected: 5, hidden: true },
      { args: [[[1, 2], [5, 6], [1, 1]]], expected: 8, hidden: true },
    ],
    solutions: {
      python: md`
def min_path_sum(grid):
    rows, cols = len(grid), len(grid[0])
    best = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if r == 0 and c == 0:
                best[r][c] = grid[r][c]
            elif r == 0:
                best[r][c] = best[r][c - 1] + grid[r][c]
            elif c == 0:
                best[r][c] = best[r - 1][c] + grid[r][c]
            else:
                best[r][c] = min(best[r - 1][c], best[r][c - 1]) + grid[r][c]
    return best[-1][-1]`,
      javascript: md`
function minPathSum(grid) {
  const rows = grid.length, cols = grid[0].length;
  const best = grid.map((row) => row.map(() => 0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const up = r > 0 ? best[r - 1][c] : Infinity;
      const left = c > 0 ? best[r][c - 1] : Infinity;
      best[r][c] = grid[r][c] + (r === 0 && c === 0 ? 0 : Math.min(up, left));
    }
  return best[rows - 1][cols - 1];
}`,
    },
    complexity: { time: "O(rows × cols)", space: "O(rows × cols)" },
    hints: ["The best path to a cell comes from the better of the cell above and the cell to the left.", "Handle the first row and column, which have only one neighbour to come from."],
  },
  {
    id: "algo-lcs",
    conceptId: "algo-dp-2d",
    type: "function",
    languages: ALL,
    title: "Longest common subsequence",
    difficulty: 3,
    tags: ["dynamic programming", "string", "classic"],
    prompt: md`Return the length of the longest sequence of characters that appears, in order (not necessarily contiguous), in both ´a´ and ´b´. For ´"abcde"´ and ´"ace"´ it's 3.`,
    signature: { name: "longest_common_subsequence", params: [{ name: "a", type: "str" }, { name: "b", type: "str" }], returns: "int" },
    tests: [
      { args: ["abcde", "ace"], expected: 3 },
      { args: ["abc", "abc"], expected: 3 },
      { args: ["abc", "def"], expected: 0 },
      { args: ["bsbininm", "jmjkbkjkv"], expected: 1, hidden: true },
      { args: ["oxcpqrsvwf", "shmtulqrypy"], expected: 2, hidden: true },
    ],
    solutions: {
      python: md`
def longest_common_subsequence(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]    # dp[i][j]: LCS of a[:i] and b[:j]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]`,
      javascript: md`
function longestCommonSubsequence(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[m][n];
}`,
    },
    complexity: { time: "O(m·n)", space: "O(m·n), or O(n) keeping two rows" },
    hints: [
      "Compare prefixes: dp[i][j] is the answer for a[:i] and b[:j].",
      "If the last characters match, dp[i][j] = dp[i−1][j−1] + 1; otherwise drop one of them: max(dp[i−1][j], dp[i][j−1]).",
    ],
  },
  {
    id: "algo-edit-distance",
    conceptId: "algo-dp-2d",
    type: "function",
    languages: ALL,
    title: "Edit distance",
    difficulty: 4,
    tags: ["dynamic programming", "string", "classic"],
    prompt: md`Return the fewest single-character insertions, deletions or replacements that turn ´word1´ into ´word2´ (the Levenshtein distance). ´"horse"´ → ´"ros"´ takes 3.`,
    signature: { name: "min_distance", params: [{ name: "word1", type: "str" }, { name: "word2", type: "str" }], returns: "int" },
    tests: [
      { args: ["horse", "ros"], expected: 3 },
      { args: ["intention", "execution"], expected: 5 },
      { args: ["", "a"], expected: 1, hidden: true },
      { args: ["abc", "abc"], expected: 0, hidden: true },
      { args: ["kitten", "sitting"], expected: 3, hidden: true },
    ],
    solutions: {
      python: md`
def min_distance(word1, word2):
    m, n = len(word1), len(word2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i                     # delete everything
    for j in range(n + 1):
        dp[0][j] = j                     # insert everything
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if word1[i - 1] == word2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j],      # delete
                                   dp[i][j - 1],      # insert
                                   dp[i - 1][j - 1])  # replace
    return dp[m][n]`,
      javascript: md`
function minDistance(word1, word2) {
  const m = word1.length, n = word2.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = word1[i - 1] === word2[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
  return dp[m][n];
}`,
    },
    complexity: { time: "O(m·n)", space: "O(m·n)" },
    hints: [
      "dp[i][j]: the distance between word1[:i] and word2[:j]. Turning a prefix into the empty string takes i deletions.",
      "If the last characters match, no edit is needed for them. Otherwise take 1 + the best of delete (i−1, j), insert (i, j−1) and replace (i−1, j−1).",
    ],
  },

  // ── Greedy ────────────────────────────────────────────────────────────
  {
    id: "algo-greedy-predict",
    conceptId: "algo-greedy",
    type: "predict",
    title: "Greedy isn't always right",
    difficulty: 2,
    prompt: md`Predict the output of greedy change-making (always take the largest coin that fits) for two coin systems.`,
    code: md`
def greedy(coins, amount):
    used = []
    for c in sorted(coins, reverse=True):
        while amount >= c:
            amount -= c
            used.append(c)
    return used

print(greedy([1, 5, 10, 25], 30))
print(greedy([1, 3, 4], 6))`,
    output: "[25, 5]\n[4, 1, 1]",
    hints: ["For 6 with coins 1, 3, 4, greedy takes the 4 first.", "The best answer for the second line would be [3, 3]: greedy isn't optimal for every coin system."],
  },
  {
    id: "algo-merge-intervals",
    conceptId: "algo-greedy",
    type: "function",
    languages: ALL,
    title: "Merge intervals",
    difficulty: 2,
    tags: ["intervals", "sorting", "classic"],
    prompt: md`Merge all overlapping intervals ´[start, end]´ and return the result sorted by start. Intervals that touch (´[1, 4]´ and ´[4, 5]´) overlap.`,
    signature: { name: "merge_intervals", params: [{ name: "intervals", type: "int[][]" }], returns: "int[][]" },
    tests: [
      { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
      { args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
      { args: [[[1, 4], [0, 4]]], expected: [[0, 4]], hidden: true, note: "unsorted input" },
      { args: [[[1, 4], [2, 3]]], expected: [[1, 4]], hidden: true, note: "one inside another" },
    ],
    solutions: {
      python: md`
def merge_intervals(intervals):
    out = []
    for start, end in sorted(intervals):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out`,
      javascript: md`
function mergeIntervals(intervals) {
  const out = [];
  for (const [start, end] of [...intervals].sort((a, b) => a[0] - b[0])) {
    if (out.length && start <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], end);
    else out.push([start, end]);
  }
  return out;
}`,
    },
    complexity: { time: "O(n log n)", space: "O(n)" },
    hints: ["Sort by start. Then any interval that overlaps the current merged one comes right after it.", "Extend the last merged interval's end with max(), since an interval may lie entirely inside it."],
  },
  {
    id: "algo-jump-game",
    conceptId: "algo-greedy",
    type: "function",
    languages: ALL,
    title: "Jump game",
    difficulty: 2,
    tags: ["greedy"],
    prompt: md`You start at index 0; ´nums[i]´ is the longest jump you can make from index ´i´. Return true if you can reach the last index. Timed: checking reachability from every earlier index is O(n²).`,
    signature: { name: "can_jump", params: [{ name: "nums", type: "int[]" }], returns: "bool" },
    tests: [
      { args: [[2, 3, 1, 1, 4]], expected: true },
      { args: [[3, 2, 1, 0, 4]], expected: false, note: "stuck at the 0" },
      { args: [[0]], expected: true, hidden: true },
      { args: [[2, 0, 0]], expected: true, hidden: true },
    ],
    perf: linearPerf((n) => [Array.from({ length: n }, () => 1)]),
    solutions: {
      python: md`
def can_jump(nums):
    reach = 0
    for i, jump in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + jump)
    return True`,
      javascript: md`
function canJump(nums) {
  let reach = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > reach) return false;
    reach = Math.max(reach, i + nums[i]);
  }
  return true;
}`,
    },
    naive: {
      python: md`
def can_jump(nums):
    ok = [False] * len(nums)
    ok[0] = True
    for i in range(1, len(nums)):
        for j in range(i):
            if ok[j] and j + nums[j] >= i:
                ok[i] = True
    return ok[-1]`,
      javascript: md`
function canJump(nums) {
  const ok = nums.map(() => false);
  ok[0] = true;
  for (let i = 1; i < nums.length; i++)
    for (let j = 0; j < i; j++) if (ok[j] && j + nums[j] >= i) ok[i] = true;
  return ok[nums.length - 1];
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: ["Track the furthest index you can reach so far.", "If you ever stand at an index beyond that, you're stuck."],
  },
  {
    id: "algo-non-overlapping",
    conceptId: "algo-greedy",
    type: "function",
    languages: ALL,
    title: "Non-overlapping intervals",
    difficulty: 3,
    tags: ["intervals", "greedy", "scheduling"],
    prompt: md`Return the fewest intervals to remove so the rest don't overlap. Intervals that only touch (´[1, 2]´ and ´[2, 3]´) don't overlap.`,
    signature: { name: "erase_overlap_intervals", params: [{ name: "intervals", type: "int[][]" }], returns: "int" },
    tests: [
      { args: [[[1, 2], [2, 3], [3, 4], [1, 3]]], expected: 1 },
      { args: [[[1, 2], [1, 2], [1, 2]]], expected: 2 },
      { args: [[[1, 2], [2, 3]]], expected: 0 },
      { args: [[[1, 100], [11, 22], [1, 11], [2, 12]]], expected: 2, hidden: true },
    ],
    solutions: {
      python: md`
def erase_overlap_intervals(intervals):
    kept = 0
    end = float("-inf")
    for s, e in sorted(intervals, key=lambda iv: iv[1]):     # earliest end first
        if s >= end:
            kept += 1
            end = e
    return len(intervals) - kept`,
      javascript: md`
function eraseOverlapIntervals(intervals) {
  let kept = 0, end = -Infinity;
  for (const [s, e] of [...intervals].sort((a, b) => a[1] - b[1])) {
    if (s >= end) {
      kept++;
      end = e;
    }
  }
  return intervals.length - kept;
}`,
    },
    complexity: { time: "O(n log n)", space: "O(n) for the sorted copy" },
    hints: [
      "Equivalently: keep as many non-overlapping intervals as possible.",
      "Sort by end time and greedily keep each interval that starts at or after the end of the last one kept. Finishing early leaves the most room.",
    ],
    explanation: md`This is the classic activity-selection argument: some optimal schedule starts with the interval that ends first, because swapping it in can't create a conflict. Repeating that choice gives an optimal answer.`,
  },
  {
    id: "algo-gas-station",
    conceptId: "algo-greedy",
    type: "function",
    languages: ALL,
    title: "Gas station",
    difficulty: 4,
    tags: ["greedy"],
    prompt: md`Stations on a circular road have ´gas[i]´ fuel; driving from station ´i´ to ´i + 1´ costs ´cost[i]´. Starting with an empty tank, return the index of the station from which you can drive all the way round, or -1. The answer is unique if it exists. Timed: simulating from every start is O(n²).`,
    signature: { name: "can_complete_circuit", params: [{ name: "gas", type: "int[]" }, { name: "cost", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], expected: 3 },
      { args: [[2, 3, 4], [3, 4, 3]], expected: -1 },
      { args: [[5, 1, 2, 3, 4], [4, 4, 1, 5, 1]], expected: 4, hidden: true },
      { args: [[3], [3]], expected: 0, hidden: true },
    ],
    perf: linearPerf((n) => {
      const gas = Array.from({ length: n }, () => 1);
      const cost = Array.from({ length: n }, () => 1);
      gas[n - 1] = 2;
      cost[n - 2] = 2;
      return [gas, cost];
    }),
    solutions: {
      python: md`
def can_complete_circuit(gas, cost):
    if sum(gas) < sum(cost):
        return -1
    start = 0
    tank = 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:            # can't get past i from start: no start in [start, i] works
            start = i + 1
            tank = 0
    return start`,
      javascript: md`
function canCompleteCircuit(gas, cost) {
  let total = 0, tank = 0, start = 0;
  for (let i = 0; i < gas.length; i++) {
    total += gas[i] - cost[i];
    tank += gas[i] - cost[i];
    if (tank < 0) {
      start = i + 1;
      tank = 0;
    }
  }
  return total < 0 ? -1 : start;
}`,
    },
    naive: {
      python: md`
def can_complete_circuit(gas, cost):
    n = len(gas)
    for start in range(n):
        tank = 0
        for k in range(n):
            i = (start + k) % n
            tank += gas[i] - cost[i]
            if tank < 0:
                break
        else:
            return start
    return -1`,
      javascript: md`
function canCompleteCircuit(gas, cost) {
  const n = gas.length;
  for (let start = 0; start < n; start++) {
    let tank = 0, k = 0;
    for (; k < n; k++) {
      const i = (start + k) % n;
      tank += gas[i] - cost[i];
      if (tank < 0) break;
    }
    if (k === n) return start;
  }
  return -1;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "If the total gas is less than the total cost, no start works. Otherwise one does.",
      "If you start at s and run dry at i, no station between s and i can be a start either (you arrived at each with ≥ 0 fuel). Restart at i + 1.",
    ],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "algo-backtracking",
    language: "python",
    minutes: 45,
    objective: "Generate subsets, permutations and combinations by choosing, exploring and undoing choices, and prune dead ends.",
    stages: [
      {
        kind: "read",
        title: "Choose, explore, un-choose",
        body: md`
**Backtracking** builds a solution one choice at a time. After exploring everything that follows a choice, it **undoes** the choice and tries the next. The template:

´´´text
def go(state):
    if state is complete:
        record a copy of it
        return
    for choice in choices(state):
        make choice
        go(state)
        undo choice
´´´

Here it lists every way to pick 2 of 4 letters. Watch how ´path´ grows and shrinks.

´´´python
letters = "abcd"
path = []
results = []

def go(start):
    if len(path) == 2:
        results.append("".join(path))
        return
    for i in range(start, len(letters)):
        path.append(letters[i])
        go(i + 1)
        path.pop()

go(0)
print(results)
´´´

Two traps: append a **copy** of ´path´ (´path[:]´), not ´path´ itself, which keeps changing; and to avoid repeats like "ab" and "ba", only choose items at or after ´start´.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-bt-predict" },
      { kind: "exercise", title: "In or out", exerciseId: "algo-subsets" },
      { kind: "exercise", title: "Every order", exerciseId: "algo-permutations" },
      {
        kind: "read",
        title: "Pruning",
        body: md`
Backtracking explores a tree of choices that can be exponentially large. **Pruning** stops a branch as soon as it can't lead to a solution: a sum already past the target, a queen already attacked, a letter that doesn't match.

´´´python
# Subsets of [3, 5, 6, 7] summing to 12, abandoning branches that overshoot
nums = [3, 5, 6, 7]
found = []
explored = 0

def go(i, path, total):
    global explored
    explored += 1
    if total == 12:
        found.append(path[:])
        return
    if total > 12 or i == len(nums):
        return
    path.append(nums[i])
    go(i + 1, path, total + nums[i])
    path.pop()
    go(i + 1, path, total)

go(0, [], 0)
print(found, "after exploring", explored, "states")
´´´`,
        question: {
          type: "choice",
          prompt: "Why must you append `path[:]` rather than `path` to the results?",
          options: ["path is one list that keeps changing; without a copy every result would end up the same (empty) list", "Slicing makes it faster", "append can't take a list", "To sort it"],
          explanation: "All the appended references would point to the same list, which ends up empty after the last pop.",
        },
      },
      { kind: "exercise", title: "Reuse allowed", exerciseId: "algo-combination-sum" },
      { kind: "exercise", title: "Keypad", exerciseId: "algo-letter-combinations" },
      { kind: "exercise", title: "On a grid", exerciseId: "algo-word-search" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain the backtracking template and why the "undo" step is needed.`,
        keyIdeas: ["Build a solution one choice at a time, recursively", "Record a copy when the state is complete", "Undo each choice after exploring it so the next choice starts from the same state", "Prune branches that can't succeed"],
        modelAnswer: md`Recursively extend a partial solution: for each available choice, make it, recurse, then undo it. Undoing restores the shared state so the next choice starts from the same place, which lets one list serve the whole search. Record a copy at complete states, and return early from branches that can't succeed.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-n-queens"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-dp",
    language: "python",
    minutes: 50,
    objective: "Recognise overlapping subproblems, write the recurrence, and solve it with memoisation or a bottom-up table.",
    stages: [
      {
        kind: "read",
        title: "Overlapping subproblems",
        body: md`
**Dynamic programming** applies when a problem breaks into smaller versions of itself that **repeat**. Plain recursion recomputes them exponentially often; storing each answer the first time makes every subproblem cost O(1) after that.

The method:

1. **State**: what does a subproblem look like? (e.g. "ways to reach step i")
2. **Recurrence**: how does it follow from smaller ones? (´ways(i) = ways(i-1) + ways(i-2)´)
3. **Base cases**: the smallest states.
4. **Order**: memoise the recursion (top-down) or fill a table from the base cases up (bottom-up).

´´´python
from functools import cache

@cache
def ways(i):
    if i <= 1:
        return 1
    return ways(i - 1) + ways(i - 2)

print(ways(80))

table = [1, 1]
for i in range(2, 81):
    table.append(table[i - 1] + table[i - 2])
print(table[80])
´´´`,
      },
      { kind: "predict", title: "Count the calls", exerciseId: "algo-dp-predict" },
      { kind: "exercise", title: "The first DP", exerciseId: "algo-climb-stairs" },
      { kind: "exercise", title: "Take or skip", exerciseId: "algo-house-robber" },
      {
        kind: "read",
        title: "Choosing the best option",
        body: md`
In optimisation DPs the recurrence takes a min or max over the possible **last decisions**. For coin change, the last coin used was one of the denominations, so

´best[a] = 1 + min(best[a - c] for c in coins if c <= a)´

Fill ´best´ from 0 upward so every value it needs is ready.

´´´python
coins = [1, 3, 4]
amount = 6
INF = float("inf")
best = [0] + [INF] * amount
for a in range(1, amount + 1):
    for c in coins:
        if c <= a:
            best[a] = min(best[a], best[a - c] + 1)
print(best)
´´´`,
        question: {
          type: "choice",
          prompt: "What is the 'state' in the coin change DP above?",
          options: ["An amount a, with best[a] the fewest coins that make it", "A coin, with the number of times it's used", "The list of coins used so far", "The largest coin that fits"],
          explanation: "One number per amount from 0 to the target, each built from smaller amounts.",
        },
      },
      { kind: "exercise", title: "Fewest coins", exerciseId: "algo-coin-change" },
      { kind: "exercise", title: "Split into words", exerciseId: "algo-word-break" },
      { kind: "exercise", title: "Decodings", exerciseId: "algo-decode-ways" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain the steps for designing a dynamic programming solution, using climbing stairs as the example.`,
        keyIdeas: ["Define the state: ways(i) to reach step i", "Write the recurrence from the last decision: ways(i) = ways(i−1) + ways(i−2)", "Base cases: ways(0) = ways(1) = 1", "Compute each state once: memoise or fill a table bottom-up"],
        modelAnswer: md`Pick a state (ways to reach step i), and find the recurrence by looking at the last move: from i − 1 or i − 2, so ways(i) = ways(i − 1) + ways(i − 2). Set base cases ways(0) = ways(1) = 1, then compute each state once, either with a cache or by filling from the bottom. That turns exponential recursion into O(n).`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-lis"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-dp-2d",
    language: "python",
    minutes: 45,
    objective: "Solve DPs with two-dimensional state: paths through grids and comparisons of two strings.",
    stages: [
      {
        kind: "read",
        title: "Grids",
        body: md`
When the state needs two numbers (a cell ´(r, c)´, or prefixes of two strings ´(i, j)´), the table is 2-D. Fill it in an order where every cell's inputs are ready: for right/down moves, row by row, left to right.

´´´python
grid = [[1, 3, 1],
        [1, 5, 1],
        [4, 2, 1]]
rows, cols = len(grid), len(grid[0])
best = [[0] * cols for _ in range(rows)]
for r in range(rows):
    for c in range(cols):
        options = []
        if r > 0:
            options.append(best[r - 1][c])
        if c > 0:
            options.append(best[r][c - 1])
        best[r][c] = grid[r][c] + (min(options) if options else 0)
for row in best:
    print(row)
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-dp2-predict" },
      { kind: "exercise", title: "Count paths", exerciseId: "algo-unique-paths" },
      { kind: "exercise", title: "Cheapest path", exerciseId: "algo-min-path-sum" },
      {
        kind: "read",
        title: "Two strings",
        body: md`
For two strings, let ´dp[i][j]´ describe the prefixes ´a[:i]´ and ´b[:j]´. Row 0 and column 0 are the empty-prefix cases. Then look at the **last characters**: either they match and you extend ´dp[i-1][j-1]´, or you drop one of them.

´´´python
a, b = "kitten", "sitting"
m, n = len(a), len(b)
dp = [[0] * (n + 1) for _ in range(m + 1)]
for i in range(1, m + 1):
    for j in range(1, n + 1):
        if a[i - 1] == b[j - 1]:
            dp[i][j] = dp[i - 1][j - 1] + 1
        else:
            dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
print("longest common subsequence:", dp[m][n])
´´´`,
        question: {
          type: "choice",
          prompt: "Why does the table have size (m + 1) × (n + 1) rather than m × n?",
          options: ["Row 0 and column 0 represent empty prefixes, the base cases", "Python lists are 1-indexed", "To store the answer separately", "It doesn't need to"],
          explanation: "dp[i][0] and dp[0][j] compare a prefix with the empty string.",
        },
      },
      { kind: "exercise", title: "Common subsequence", exerciseId: "algo-lcs" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain the recurrence for the longest common subsequence.`,
        keyIdeas: ["dp[i][j] is the LCS length of a[:i] and b[:j]", "If a[i−1] == b[j−1]: dp[i−1][j−1] + 1", "Otherwise max(dp[i−1][j], dp[i][j−1])", "Base cases: 0 for empty prefixes; O(m·n) time"],
        modelAnswer: md`Define dp[i][j] as the LCS of the first i characters of a and the first j of b. If the last characters match, they can end the common subsequence: dp[i−1][j−1] + 1. If not, one of them is unused: take the better of dropping either. Empty prefixes give 0, and filling the (m+1) × (n+1) table is O(m·n).`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-edit-distance"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-greedy",
    language: "python",
    minutes: 40,
    objective: "Make locally best choices when an exchange argument shows they're safe, especially for intervals.",
    stages: [
      {
        kind: "read",
        title: "When greedy works",
        body: md`
A **greedy** algorithm makes the choice that looks best right now and never reconsiders. It's fast and simple, but only correct when you can argue that the greedy choice is always part of some optimal answer. Typical argument (an **exchange argument**): take any optimal solution, swap in the greedy choice, and show it's no worse.

Interval problems are the classic home of greedy. Sorting is usually the first step.

´´´python
meetings = [(9, 12), (10, 11), (11, 13), (12, 14), (13, 15)]
chosen = []
end = 0
for s, e in sorted(meetings, key=lambda m: m[1]):     # earliest finish first
    if s >= end:
        chosen.append((s, e))
        end = e
print(chosen)
´´´

Finishing earliest leaves the most time for everything else, so it's always safe.`,
      },
      { kind: "predict", title: "When it fails", exerciseId: "algo-greedy-predict" },
      { kind: "exercise", title: "Merge", exerciseId: "algo-merge-intervals" },
      { kind: "exercise", title: "How far can you get?", exerciseId: "algo-jump-game" },
      {
        kind: "read",
        title: "Proving a greedy step",
        body: md`
Before trusting a greedy rule, try to break it with a small example. Coin change with coins 1, 3, 4 breaks "largest coin first", which is why it needs DP. Activity selection by **earliest start** also breaks:

´´´python
meetings = [(1, 10), (2, 3), (4, 5)]
by_start = sorted(meetings)
by_end = sorted(meetings, key=lambda m: m[1])

def pick(order):
    out, end = [], 0
    for s, e in order:
        if s >= end:
            out.append((s, e))
            end = e
    return out

print("earliest start:", pick(by_start))
print("earliest end:  ", pick(by_end))
´´´`,
        question: {
          type: "choice",
          prompt: "Which greedy rule maximises the number of non-overlapping meetings?",
          options: ["Pick the meeting that ends earliest, repeatedly", "Pick the meeting that starts earliest", "Pick the shortest meeting", "Pick the longest meeting"],
          explanation: "Earliest end is provably safe; the others fail on small examples.",
        },
      },
      { kind: "exercise", title: "Schedule", exerciseId: "algo-non-overlapping" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain how you'd decide whether a greedy algorithm is correct for a problem.`,
        keyIdeas: ["Try small counterexamples first", "Exchange argument: swapping the greedy choice into an optimal solution doesn't make it worse", "If greedy fails, consider dynamic programming"],
        modelAnswer: md`First hunt for a small counterexample; many tempting rules fail quickly (largest coin first, earliest start). If none turns up, argue it: take any optimal solution and show that replacing its first choice with the greedy choice keeps it valid and no worse. If that argument fails, the problem probably needs DP.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-gas-station"], pass: 1 },
    ],
  },
];
