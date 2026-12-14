import type { CodeExercise, CodeLesson } from "../types";
import { md } from "../md";
import { ALL, linearPerf, randInts, shuffle } from "./shared";

/**
 * Algorithms, part 1: complexity, hashing, two pointers, sliding window,
 * prefix sums, binary search. Problems are LeetCode-style and solvable in
 * Python, JavaScript and TypeScript; most are timed, and each timed problem
 * with a `naive` solution is checked in CI to reject the brute force.
 */

const DEDUPE_JS = md`
function dedupe(items) {
  const result = [];
  for (const x of items) {
    if (!result.includes(x)) result.push(x);
  }
  return result;
}`;

export const exercises: CodeExercise[] = [
  // ── Complexity ────────────────────────────────────────────────────────
  {
    id: "algo-cx-predict",
    conceptId: "algo-complexity",
    type: "predict",
    title: "Count the steps",
    difficulty: 2,
    prompt: md`Predict both counts. The first loop doubles ´i´; the second is a pair of nested loops.`,
    code: md`
count = 0
n = 8
i = 1
while i < n:
    count += 1
    i *= 2
print(count)
for a in range(4):
    for b in range(a):
        count += 1
print(count)`,
    output: "3\n9",
    hints: ["i goes 1, 2, 4, then 8 stops the loop.", "The inner loop runs 0, 1, 2, 3 times."],
    explanation: md`Doubling reaches n in about log₂ n steps (3 for n = 8). The nested loops run 0 + 1 + 2 + 3 = 6 times: about n²/2, which is still O(n²).`,
  },
  {
    id: "algo-max-profit",
    conceptId: "algo-complexity",
    type: "function",
    languages: ALL,
    title: "Best time to buy and sell",
    difficulty: 2,
    tags: ["array", "one pass"],
    prompt: md`´prices[i]´ is a stock's price on day ´i´. Buy on one day and sell on a **later** day. Return the largest profit possible, or 0 if no trade makes money.

Checking every pair of days is O(n²); the tests time it on up to 16,000 days. Find a single pass.`,
    signature: { name: "max_profit", params: [{ name: "prices", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[7, 1, 5, 3, 6, 4]], expected: 5, note: "buy at 1, sell at 6" },
      { args: [[7, 6, 4, 3, 1]], expected: 0, note: "prices only fall" },
      { args: [[2, 4, 1]], expected: 2, hidden: true },
      { args: [[1]], expected: 0, hidden: true },
      { args: [[3, 3]], expected: 0, hidden: true },
    ],
    perf: linearPerf((n, rng) => [randInts(n, rng, 1, 10000)], "O(n)", 150),
    solutions: {
      python: md`
def max_profit(prices):
    best = 0
    low = float("inf")
    for p in prices:
        low = min(low, p)
        best = max(best, p - low)
    return best`,
      javascript: md`
function maxProfit(prices) {
  let best = 0;
  let low = Infinity;
  for (const p of prices) {
    low = Math.min(low, p);
    best = Math.max(best, p - low);
  }
  return best;
}`,
    },
    naive: {
      python: md`
def max_profit(prices):
    best = 0
    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):
            best = max(best, prices[j] - prices[i])
    return best`,
      javascript: md`
function maxProfit(prices) {
  let best = 0;
  for (let i = 0; i < prices.length; i++)
    for (let j = i + 1; j < prices.length; j++) best = Math.max(best, prices[j] - prices[i]);
  return best;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "If you sell on day j, the best day to have bought is the cheapest day before j.",
      "Walk once through the prices, keeping the lowest price so far and the best profit so far.",
    ],
    explanation: md`For each selling day the best buy is the minimum so far, so one variable replaces the inner loop: O(n) time, O(1) space. Remembering a running summary instead of rescanning is the most common way to remove a loop.`,
  },
  {
    id: "algo-missing-number",
    conceptId: "algo-complexity",
    type: "function",
    languages: ALL,
    title: "Missing number",
    difficulty: 1,
    tags: ["math", "array"],
    prompt: md`´nums´ holds ´n´ distinct numbers taken from ´0, 1, …, n´, so exactly one is missing. Return it, in O(n) time. (Checking ´k in nums´ for each ´k´ is O(n²).)`,
    signature: { name: "missing_number", params: [{ name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[3, 0, 1]], expected: 2 },
      { args: [[0, 1]], expected: 2 },
      { args: [[9, 6, 4, 2, 3, 5, 7, 0, 1]], expected: 8 },
      { args: [[1]], expected: 0, hidden: true },
      { args: [[0]], expected: 1, hidden: true },
    ],
    perf: linearPerf((n, rng) => {
      const gone = rng.int(Math.floor(n / 2), n);
      return [shuffle(Array.from({ length: n + 1 }, (_, i) => i).filter((x) => x !== gone), rng)];
    }, "O(n)", 150),
    solutions: {
      python: md`
def missing_number(nums):
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)`,
      javascript: md`
function missingNumber(nums) {
  const n = nums.length;
  let total = (n * (n + 1)) / 2;
  for (const x of nums) total -= x;
  return total;
}`,
    },
    naive: {
      python: md`
def missing_number(nums):
    for k in range(len(nums) + 1):
        if k not in nums:
            return k`,
      javascript: md`
function missingNumber(nums) {
  for (let k = 0; k <= nums.length; k++) if (!nums.includes(k)) return k;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: ["What should the numbers 0..n add up to?", "0 + 1 + … + n = n(n + 1)/2. Subtract what's actually there."],
    explanation: md`The full set sums to n(n+1)/2; subtracting the actual sum leaves the missing value. A set of the values also works in O(n) time but O(n) space. ´k in nums´ on a list scans the list, so the loop version is O(n²).`,
  },
  {
    id: "algo-dedupe-fix",
    conceptId: "algo-complexity",
    type: "function",
    languages: ALL,
    fix: true,
    title: "Fix the slow dedupe",
    difficulty: 2,
    kind: "transfer",
    tags: ["hash set", "optimisation"],
    prompt: md`This ´dedupe´ is **correct**: it keeps the first copy of each value, in order. But ´x not in result´ scans the whole result list each time, so the function is O(n²). Make it O(n) without changing what it returns. Run the tests first: they pass. Then Submit and look at the timing.`,
    signature: { name: "dedupe", params: [{ name: "items", type: "int[]" }], returns: "int[]" },
    starter: {
      python: md`
def dedupe(items):
    result = []
    for x in items:
        if x not in result:
            result.append(x)
    return result`,
      javascript: DEDUPE_JS,
      typescript: DEDUPE_JS,
    },
    tests: [
      { args: [[3, 1, 3, 2, 1]], expected: [3, 1, 2] },
      { args: [[]], expected: [] },
      { args: [[5, 5, 5]], expected: [5], hidden: true },
      { args: [[1, 2, 3]], expected: [1, 2, 3], hidden: true },
    ],
    perf: linearPerf((n, rng) => [randInts(n, rng, 0, n)], "O(n)", 150),
    solutions: {
      python: md`
def dedupe(items):
    seen = set()
    result = []
    for x in items:
        if x not in seen:
            seen.add(x)
            result.append(x)
    return result`,
      javascript: md`
function dedupe(items) {
  const seen = new Set();
  const result = [];
  for (const x of items) {
    if (!seen.has(x)) {
      seen.add(x);
      result.push(x);
    }
  }
  return result;
}`,
    },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: ["Keep the result list for the order, but answer 'have I seen x?' with something faster than a list.", "A set (Set in JavaScript) checks membership in about constant time."],
    explanation: md`The list does two jobs: keeping order and answering membership. Lists are slow at the second. Adding a set for membership keeps the order and makes each check O(1), so the whole function is O(n).`,
  },

  // ── Hashing ───────────────────────────────────────────────────────────
  {
    id: "algo-hash-predict",
    conceptId: "algo-hashing",
    type: "predict",
    title: "Remember where you saw it",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
seen = {}
for i, ch in enumerate("abcab"):
    if ch in seen:
        print(ch, "first at", seen[ch], "again at", i)
    seen[ch] = i`,
    output: "a first at 0 again at 3\nb first at 1 again at 4",
    hints: ["The dictionary maps each character to the last index it was seen at."],
  },
  {
    id: "algo-two-sum",
    conceptId: "algo-hashing",
    type: "function",
    languages: ALL,
    title: "Two sum",
    difficulty: 2,
    tags: ["hash map", "classic"],
    prompt: md`Return the indices of the two numbers in ´nums´ that add up to ´target´ (in either order). Exactly one pair works, and you can't use the same element twice. Timed on up to 16,000 numbers: aim for one pass.`,
    signature: { name: "two_sum", params: [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }], returns: "int[]" },
    compare: { mode: "unordered" },
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2], note: "don't pair 3 with itself" },
      { args: [[3, 3], 6], expected: [0, 1] },
      { args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4], hidden: true },
      { args: [[0, 4, 3, 0], 0], expected: [0, 3], hidden: true },
    ],
    perf: linearPerf((n) => [Array.from({ length: n }, (_, i) => 2 * i), 4 * n - 6]),
    solutions: {
      python: md`
def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []`,
      javascript: md`
function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const want = target - nums[i];
    if (seen.has(want)) return [seen.get(want), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
    },
    naive: {
      python: md`
def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]`,
      javascript: md`
function twoSum(nums, target) {
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++) if (nums[i] + nums[j] === target) return [i, j];
}`,
    },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: [
      "For each number x, the partner you need is target − x.",
      "Keep a dictionary from value to index of the numbers already passed. Check for the partner before adding x.",
    ],
    explanation: md`Checking the partner in a hash map is O(1), so one pass suffices. Checking before inserting stops an element from pairing with itself (´[3, 2, 4]´ with target 6).`,
  },
  {
    id: "algo-longest-consecutive",
    conceptId: "algo-hashing",
    type: "function",
    languages: ALL,
    title: "Longest consecutive run",
    difficulty: 3,
    tags: ["hash set"],
    prompt: md`Return the length of the longest run of consecutive integers that can be made from the values in ´nums´ (in any order). For ´[100, 4, 200, 1, 3, 2]´ the run 1, 2, 3, 4 gives 4. Aim for O(n).`,
    signature: { name: "longest_consecutive", params: [{ name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[100, 4, 200, 1, 3, 2]], expected: 4 },
      { args: [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]], expected: 9 },
      { args: [[]], expected: 0 },
      { args: [[1, 2, 0, 1]], expected: 3, hidden: true, note: "duplicates" },
      { args: [[9]], expected: 1, hidden: true },
    ],
    perf: linearPerf((n, rng) => [randInts(n, rng, 0, 2 * n)], "O(n)", 250),
    solutions: {
      python: md`
def longest_consecutive(nums):
    values = set(nums)
    best = 0
    for x in values:
        if x - 1 not in values:          # x starts a run
            length = 1
            while x + length in values:
                length += 1
            best = max(best, length)
    return best`,
      javascript: md`
function longestConsecutive(nums) {
  const values = new Set(nums);
  let best = 0;
  for (const x of values) {
    if (values.has(x - 1)) continue;
    let length = 1;
    while (values.has(x + length)) length++;
    best = Math.max(best, length);
  }
  return best;
}`,
    },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: [
      "Put the values in a set so 'is x + 1 here?' is O(1).",
      "Only start counting from x when x − 1 is absent: then each run is walked once.",
    ],
    explanation: md`Sorting gives O(n log n). For O(n), count upward only from the start of each run (x where x − 1 is missing). Each value is then visited by at most one inner while loop, so the total work is linear.`,
  },
  {
    id: "algo-nearby-duplicate",
    conceptId: "algo-hashing",
    type: "function",
    languages: ALL,
    title: "Nearby duplicate",
    difficulty: 2,
    tags: ["hash map"],
    prompt: md`Return true if there are two **different** indices ´i´ and ´j´ with ´nums[i] == nums[j]´ and ´abs(i - j) <= k´.`,
    signature: { name: "contains_nearby_duplicate", params: [{ name: "nums", type: "int[]" }, { name: "k", type: "int" }], returns: "bool" },
    tests: [
      { args: [[1, 2, 3, 1], 3], expected: true },
      { args: [[1, 0, 1, 1], 1], expected: true },
      { args: [[1, 2, 3, 1, 2, 3], 2], expected: false },
      { args: [[], 0], expected: false, hidden: true },
      { args: [[99, 99], 2], expected: true, hidden: true },
    ],
    perf: linearPerf((n) => [Array.from({ length: n }, (_, i) => i), n]),
    solutions: {
      python: md`
def contains_nearby_duplicate(nums, k):
    last = {}
    for i, x in enumerate(nums):
        if x in last and i - last[x] <= k:
            return True
        last[x] = i
    return False`,
      javascript: md`
function containsNearbyDuplicate(nums, k) {
  const last = new Map();
  for (let i = 0; i < nums.length; i++) {
    if (last.has(nums[i]) && i - last.get(nums[i]) <= k) return true;
    last.set(nums[i], i);
  }
  return false;
}`,
    },
    naive: {
      python: md`
def contains_nearby_duplicate(nums, k):
    for i in range(len(nums)):
        for j in range(i + 1, min(i + k + 1, len(nums))):
            if nums[i] == nums[j]:
                return True
    return False`,
      javascript: md`
function containsNearbyDuplicate(nums, k) {
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < Math.min(i + k + 1, nums.length); j++) if (nums[i] === nums[j]) return true;
  return false;
}`,
    },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: ["Only the most recent position of each value matters.", "Map each value to the last index where you saw it."],
  },
  {
    id: "algo-isomorphic",
    conceptId: "algo-hashing",
    type: "function",
    languages: ALL,
    title: "Isomorphic strings",
    difficulty: 2,
    tags: ["hash map", "string"],
    prompt: md`Two strings of equal length are **isomorphic** if the characters of ´s´ can be replaced to get ´t´, where each character always maps to the same character and no two characters map to the same one. ´"egg"´ and ´"add"´ are; ´"foo"´ and ´"bar"´ are not.`,
    signature: { name: "is_isomorphic", params: [{ name: "s", type: "str" }, { name: "t", type: "str" }], returns: "bool" },
    tests: [
      { args: ["egg", "add"], expected: true },
      { args: ["foo", "bar"], expected: false },
      { args: ["paper", "title"], expected: true },
      { args: ["badc", "baba"], expected: false, hidden: true, note: "two letters map to the same one" },
      { args: ["ab", "aa"], expected: false, hidden: true },
    ],
    solutions: {
      python: md`
def is_isomorphic(s, t):
    fwd, back = {}, {}
    for a, b in zip(s, t):
        if fwd.get(a, b) != b or back.get(b, a) != a:
            return False
        fwd[a] = b
        back[b] = a
    return True`,
      javascript: md`
function isIsomorphic(s, t) {
  const fwd = new Map();
  const back = new Map();
  for (let i = 0; i < s.length; i++) {
    const a = s[i], b = t[i];
    if ((fwd.has(a) && fwd.get(a) !== b) || (back.has(b) && back.get(b) !== a)) return false;
    fwd.set(a, b);
    back.set(b, a);
  }
  return true;
}`,
    },
    complexity: { time: "O(n)", space: "O(1) (bounded alphabet)" },
    hints: ["One dictionary from s-characters to t-characters catches 'foo' → 'bar'.", "You also need the reverse direction to catch 'badc' → 'baba'."],
  },

  // ── Two pointers ──────────────────────────────────────────────────────
  {
    id: "algo-tp-predict",
    conceptId: "algo-two-pointers",
    type: "predict",
    title: "Pointers meet in the middle",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
s = "level"
i, j = 0, len(s) - 1
steps = 0
while i < j and s[i] == s[j]:
    i += 1
    j -= 1
    steps += 1
print(steps, i, j)`,
    output: "2 2 2",
    hints: ["Compare l/l, then e/e; then i and j meet at the middle letter."],
  },
  {
    id: "algo-valid-palindrome",
    conceptId: "algo-two-pointers",
    type: "function",
    languages: ALL,
    title: "Valid palindrome",
    difficulty: 1,
    tags: ["two pointers", "string"],
    prompt: md`Return true if ´s´ reads the same forwards and backwards after ignoring case and every character that isn't a letter or digit. Try it with two indices moving inward, without building a cleaned copy.`,
    signature: { name: "is_palindrome", params: [{ name: "s", type: "str" }], returns: "bool" },
    tests: [
      { args: ["A man, a plan, a canal: Panama"], expected: true },
      { args: ["race a car"], expected: false },
      { args: [" "], expected: true, note: "nothing left is a palindrome" },
      { args: ["0P"], expected: false, hidden: true, note: "digits count" },
      { args: ["ab_a"], expected: true, hidden: true },
    ],
    solutions: {
      python: md`
def is_palindrome(s):
    i, j = 0, len(s) - 1
    while i < j:
        if not s[i].isalnum():
            i += 1
        elif not s[j].isalnum():
            j -= 1
        elif s[i].lower() != s[j].lower():
            return False
        else:
            i += 1
            j -= 1
    return True`,
      javascript: md`
function isPalindrome(s) {
  const ok = (c) => /[a-z0-9]/i.test(c);
  let i = 0, j = s.length - 1;
  while (i < j) {
    if (!ok(s[i])) i++;
    else if (!ok(s[j])) j--;
    else if (s[i].toLowerCase() !== s[j].toLowerCase()) return false;
    else { i++; j--; }
  }
  return true;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: ["Start i at 0 and j at the end.", "Skip non-alphanumeric characters on either side before comparing."],
  },
  {
    id: "algo-two-sum-sorted",
    conceptId: "algo-two-pointers",
    type: "function",
    languages: ALL,
    title: "Two sum in a sorted array",
    difficulty: 2,
    tags: ["two pointers"],
    prompt: md`´numbers´ is sorted ascending. Return the **1-based** positions ´[i, j]´ (with ´i < j´) of the two numbers that add up to ´target´; exactly one pair works. Use O(1) extra memory: no dictionary this time.`,
    signature: { name: "two_sum_sorted", params: [{ name: "numbers", type: "int[]" }, { name: "target", type: "int" }], returns: "int[]" },
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [1, 2] },
      { args: [[2, 3, 4], 6], expected: [1, 3] },
      { args: [[-1, 0], -1], expected: [1, 2] },
      { args: [[1, 2, 3, 4, 4, 9, 56, 90], 8], expected: [4, 5], hidden: true },
      { args: [[5, 25, 75], 100], expected: [2, 3], hidden: true },
    ],
    perf: linearPerf((n) => [Array.from({ length: n }, (_, i) => 2 * i), 4 * n - 6]),
    solutions: {
      python: md`
def two_sum_sorted(numbers, target):
    i, j = 0, len(numbers) - 1
    while i < j:
        total = numbers[i] + numbers[j]
        if total == target:
            return [i + 1, j + 1]
        if total < target:
            i += 1
        else:
            j -= 1
    return []`,
      javascript: md`
function twoSumSorted(numbers, target) {
  let i = 0, j = numbers.length - 1;
  while (i < j) {
    const total = numbers[i] + numbers[j];
    if (total === target) return [i + 1, j + 1];
    if (total < target) i++;
    else j--;
  }
  return [];
}`,
    },
    naive: {
      python: md`
def two_sum_sorted(numbers, target):
    for i in range(len(numbers)):
        for j in range(i + 1, len(numbers)):
            if numbers[i] + numbers[j] == target:
                return [i + 1, j + 1]`,
      javascript: md`
function twoSumSorted(numbers, target) {
  for (let i = 0; i < numbers.length; i++)
    for (let j = i + 1; j < numbers.length; j++) if (numbers[i] + numbers[j] === target) return [i + 1, j + 1];
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "Start with the smallest and the largest number.",
      "Sum too small? Only moving the left pointer right can increase it. Too big? Move the right pointer left.",
    ],
    explanation: md`When the sum is too small, the left number can't be part of any answer with anything left of j, because those are all smaller; so it is safe to discard it. Each step discards one element, giving O(n).`,
  },
  {
    id: "algo-container-water",
    conceptId: "algo-two-pointers",
    type: "function",
    languages: ALL,
    title: "Container with most water",
    difficulty: 3,
    tags: ["two pointers", "greedy"],
    prompt: md`´height[i]´ is the height of a vertical line at position ´i´. Two lines and the x-axis form a container holding ´min(height[i], height[j]) * (j - i)´ water. Return the most water any container can hold, in O(n).`,
    signature: { name: "max_area", params: [{ name: "height", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
      { args: [[1, 1]], expected: 1 },
      { args: [[4, 3, 2, 1, 4]], expected: 16, hidden: true },
      { args: [[1, 2, 1]], expected: 2, hidden: true },
    ],
    perf: linearPerf((n, rng) => [randInts(n, rng, 0, 10000)]),
    solutions: {
      python: md`
def max_area(height):
    i, j = 0, len(height) - 1
    best = 0
    while i < j:
        best = max(best, min(height[i], height[j]) * (j - i))
        if height[i] < height[j]:
            i += 1
        else:
            j -= 1
    return best`,
      javascript: md`
function maxArea(height) {
  let i = 0, j = height.length - 1, best = 0;
  while (i < j) {
    best = Math.max(best, Math.min(height[i], height[j]) * (j - i));
    if (height[i] < height[j]) i++;
    else j--;
  }
  return best;
}`,
    },
    naive: {
      python: md`
def max_area(height):
    best = 0
    for i in range(len(height)):
        for j in range(i + 1, len(height)):
            best = max(best, min(height[i], height[j]) * (j - i))
    return best`,
      javascript: md`
function maxArea(height) {
  let best = 0;
  for (let i = 0; i < height.length; i++)
    for (let j = i + 1; j < height.length; j++) best = Math.max(best, Math.min(height[i], height[j]) * (j - i));
  return best;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "Start with the widest container: the first and last lines.",
      "The shorter line limits the water. Moving the taller line inward can never help, so move the shorter one.",
    ],
    explanation: md`Every container using the shorter line with any line further in is narrower and no taller, so it can't beat the current one. Discarding the shorter line each step is safe, and the scan is O(n).`,
  },
  {
    id: "algo-three-sum",
    conceptId: "algo-two-pointers",
    type: "function",
    languages: ALL,
    title: "Three sum",
    difficulty: 4,
    tags: ["two pointers", "sorting", "classic"],
    prompt: md`Return every **distinct** triple ´[a, b, c]´ of values from ´nums´ (at three different positions) with ´a + b + c == 0´. Order doesn't matter, but the same triple must not appear twice. Checking all triples is O(n³); aim for O(n²).`,
    signature: { name: "three_sum", params: [{ name: "nums", type: "int[]" }], returns: "int[][]" },
    compare: { mode: "unordered-deep" },
    tests: [
      { args: [[-1, 0, 1, 2, -1, -4]], expected: [[-1, -1, 2], [-1, 0, 1]] },
      { args: [[0, 1, 1]], expected: [] },
      { args: [[0, 0, 0]], expected: [[0, 0, 0]] },
      { args: [[-2, 0, 1, 1, 2]], expected: [[-2, 0, 2], [-2, 1, 1]], hidden: true },
      { args: [[0, 0, 0, 0]], expected: [[0, 0, 0]], hidden: true, note: "no repeated triples" },
    ],
    perf: { gen: (n, rng) => [randInts(n, rng, -n, n)], sizes: [50, 100, 200, 400], jsScale: 4, target: "O(n²)", maxExponent: 2.4, limitMs: 300 },
    solutions: {
      python: md`
def three_sum(nums):
    nums = sorted(nums)
    out = []
    for i in range(len(nums) - 2):
        if i > 0 and nums[i] == nums[i - 1]:
            continue
        lo, hi = i + 1, len(nums) - 1
        while lo < hi:
            total = nums[i] + nums[lo] + nums[hi]
            if total < 0:
                lo += 1
            elif total > 0:
                hi -= 1
            else:
                out.append([nums[i], nums[lo], nums[hi]])
                lo += 1
                while lo < hi and nums[lo] == nums[lo - 1]:
                    lo += 1
                hi -= 1
    return out`,
      javascript: md`
function threeSum(nums) {
  nums = [...nums].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let lo = i + 1, hi = nums.length - 1;
    while (lo < hi) {
      const total = nums[i] + nums[lo] + nums[hi];
      if (total < 0) lo++;
      else if (total > 0) hi--;
      else {
        out.push([nums[i], nums[lo], nums[hi]]);
        lo++;
        while (lo < hi && nums[lo] === nums[lo - 1]) lo++;
        hi--;
      }
    }
  }
  return out;
}`,
    },
    naive: {
      python: md`
def three_sum(nums):
    found = set()
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if nums[i] + nums[j] + nums[k] == 0:
                    found.add(tuple(sorted((nums[i], nums[j], nums[k]))))
    return [list(t) for t in found]`,
      javascript: md`
function threeSum(nums) {
  const found = new Map();
  const n = nums.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++)
        if (nums[i] + nums[j] + nums[k] === 0) {
          const t = [nums[i], nums[j], nums[k]].sort((a, b) => a - b);
          found.set(t.join(","), t);
        }
  return [...found.values()];
}`,
    },
    complexity: { time: "O(n²)", space: "O(1) besides the output" },
    hints: [
      "Sort first. Then fix the first number and the problem becomes 'two sum in a sorted array'.",
      "Skip a first number equal to the previous one, and after a match skip equal values on the left, so triples aren't repeated.",
    ],
    explanation: md`Sorting costs O(n log n). For each first element, a two-pointer scan finds all pairs in O(n), giving O(n²) overall. Sorting also makes duplicates adjacent, so skipping equal neighbours removes repeated triples without a set.`,
  },
  {
    id: "algo-move-zeroes",
    conceptId: "algo-two-pointers",
    type: "function",
    languages: ALL,
    title: "Move zeroes",
    difficulty: 2,
    tags: ["two pointers", "in place"],
    prompt: md`Move every 0 in ´nums´ to the end **in place**, keeping the order of the other values. Return nothing: the tests check the list afterwards. Aim for one pass.`,
    signature: { name: "move_zeroes", params: [{ name: "nums", type: "int[]" }], returns: "void" },
    mutates: 0,
    tests: [
      { args: [[0, 1, 0, 3, 12]], expected: [1, 3, 12, 0, 0] },
      { args: [[0]], expected: [0] },
      { args: [[1, 2]], expected: [1, 2], hidden: true },
      { args: [[0, 0, 1]], expected: [1, 0, 0], hidden: true },
    ],
    perf: linearPerf((n, rng) => [Array.from({ length: n }, () => (rng.next() < 0.5 ? 0 : rng.int(1, 9)))]),
    solutions: {
      python: md`
def move_zeroes(nums):
    write = 0
    for x in nums:
        if x != 0:
            nums[write] = x
            write += 1
    for i in range(write, len(nums)):
        nums[i] = 0`,
      javascript: md`
function moveZeroes(nums) {
  let write = 0;
  for (const x of nums) if (x !== 0) nums[write++] = x;
  for (let i = write; i < nums.length; i++) nums[i] = 0;
}`,
    },
    naive: {
      python: md`
def move_zeroes(nums):
    n = len(nums)
    for i in range(n):
        for j in range(n - 1 - i):
            if nums[j] == 0 and nums[j + 1] != 0:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]`,
      javascript: md`
function moveZeroes(nums) {
  const n = nums.length;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n - 1 - i; j++)
      if (nums[j] === 0 && nums[j + 1] !== 0) [nums[j], nums[j + 1]] = [nums[j + 1], nums[j]];
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: ["Use a 'write' index: where the next non-zero value should go.", "Copy each non-zero value to nums[write], then fill the rest with zeros."],
  },

  // ── Sliding window ────────────────────────────────────────────────────
  {
    id: "algo-sw-predict",
    conceptId: "algo-sliding-window",
    type: "predict",
    title: "Slide, don't recompute",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
nums = [1, 3, 2, 6, 4]
k = 3
window = sum(nums[:k])
best = window
for i in range(k, len(nums)):
    window += nums[i] - nums[i - k]
    best = max(best, window)
    print(window)
print("best", best)`,
    output: "11\n12\nbest 12",
    hints: ["The first window is 1 + 3 + 2 = 6.", "Each step adds the new value and subtracts the one that fell out of the window."],
  },
  {
    id: "algo-max-sum-k",
    conceptId: "algo-sliding-window",
    type: "function",
    languages: ALL,
    title: "Largest sum of k in a row",
    difficulty: 2,
    tags: ["sliding window"],
    prompt: md`Return the largest sum of any ´k´ consecutive values in ´nums´ (´1 <= k <= len(nums)´). Timed with ´k´ about half of n: summing each window from scratch is O(n·k).`,
    signature: { name: "max_sum_k", params: [{ name: "nums", type: "int[]" }, { name: "k", type: "int" }], returns: "int" },
    tests: [
      { args: [[2, 1, 5, 1, 3, 2], 3], expected: 9 },
      { args: [[5], 1], expected: 5 },
      { args: [[-1, -2, -3], 2], expected: -3, note: "all negative" },
      { args: [[1, 2, 3, 4], 4], expected: 10, hidden: true },
      { args: [[3, -1, 4, -1, 5], 2], expected: 4, hidden: true },
    ],
    perf: linearPerf((n, rng) => [randInts(n, rng, -100, 100), Math.floor(n / 2)]),
    solutions: {
      python: md`
def max_sum_k(nums, k):
    window = sum(nums[:k])
    best = window
    for i in range(k, len(nums)):
        window += nums[i] - nums[i - k]
        best = max(best, window)
    return best`,
      javascript: md`
function maxSumK(nums, k) {
  let window = 0;
  for (let i = 0; i < k; i++) window += nums[i];
  let best = window;
  for (let i = k; i < nums.length; i++) {
    window += nums[i] - nums[i - k];
    best = Math.max(best, window);
  }
  return best;
}`,
    },
    naive: {
      python: md`
def max_sum_k(nums, k):
    best = None
    for i in range(len(nums) - k + 1):
        total = 0
        for j in range(i, i + k):
            total += nums[j]
        if best is None or total > best:
            best = total
    return best`,
      javascript: md`
function maxSumK(nums, k) {
  let best = -Infinity;
  for (let i = 0; i + k <= nums.length; i++) {
    let total = 0;
    for (let j = i; j < i + k; j++) total += nums[j];
    best = Math.max(best, total);
  }
  return best;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: ["Neighbouring windows share k − 1 values.", "Moving one step right: add the new value, subtract the value that left."],
  },
  {
    id: "algo-longest-unique-substring",
    conceptId: "algo-sliding-window",
    type: "function",
    languages: ALL,
    title: "Longest substring without repeats",
    difficulty: 3,
    tags: ["sliding window", "hash map", "classic"],
    prompt: md`Return the length of the longest substring of ´s´ with no repeated character. For ´"abcabcbb"´ it's 3 (´"abc"´).`,
    signature: { name: "length_of_longest_substring", params: [{ name: "s", type: "str" }], returns: "int" },
    tests: [
      { args: ["abcabcbb"], expected: 3 },
      { args: ["bbbbb"], expected: 1 },
      { args: ["pwwkew"], expected: 3, note: "a substring, not a subsequence" },
      { args: [""], expected: 0, hidden: true },
      { args: ["dvdf"], expected: 3, hidden: true },
      { args: ["abba"], expected: 2, hidden: true, note: "the left edge never moves back" },
    ],
    solutions: {
      python: md`
def length_of_longest_substring(s):
    last = {}
    left = 0
    best = 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1
        last[ch] = right
        best = max(best, right - left + 1)
    return best`,
      javascript: md`
function lengthOfLongestSubstring(s) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;
    last.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
    complexity: { time: "O(n)", space: "O(alphabet)" },
    hints: [
      "Grow a window to the right. When the new character is already inside it, move the left edge just past its previous position.",
      "Store each character's last index. Only jump left forward, never back (try 'abba').",
    ],
  },
  {
    id: "algo-min-subarray-len",
    conceptId: "algo-sliding-window",
    type: "function",
    languages: ALL,
    title: "Shortest subarray reaching a sum",
    difficulty: 3,
    tags: ["sliding window"],
    prompt: md`All values in ´nums´ are positive. Return the length of the shortest contiguous subarray whose sum is at least ´target´, or 0 if none is. Aim for O(n).`,
    signature: { name: "min_sub_array_len", params: [{ name: "target", type: "int" }, { name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [7, [2, 3, 1, 2, 4, 3]], expected: 2, note: "[4, 3]" },
      { args: [4, [1, 4, 4]], expected: 1 },
      { args: [11, [1, 1, 1, 1, 1, 1, 1, 1]], expected: 0 },
      { args: [15, [1, 2, 3, 4, 5]], expected: 5, hidden: true },
      { args: [6, [10, 2, 3]], expected: 1, hidden: true },
    ],
    perf: linearPerf((n) => [Math.floor(n / 2), Array.from({ length: n }, () => 1)]),
    solutions: {
      python: md`
def min_sub_array_len(target, nums):
    left = 0
    total = 0
    best = 0
    for right, x in enumerate(nums):
        total += x
        while total >= target:
            size = right - left + 1
            if best == 0 or size < best:
                best = size
            total -= nums[left]
            left += 1
    return best`,
      javascript: md`
function minSubArrayLen(target, nums) {
  let left = 0, total = 0, best = 0;
  for (let right = 0; right < nums.length; right++) {
    total += nums[right];
    while (total >= target) {
      const size = right - left + 1;
      if (best === 0 || size < best) best = size;
      total -= nums[left++];
    }
  }
  return best;
}`,
    },
    naive: {
      python: md`
def min_sub_array_len(target, nums):
    best = 0
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            if total >= target:
                if best == 0 or j - i + 1 < best:
                    best = j - i + 1
                break
    return best`,
      javascript: md`
function minSubArrayLen(target, nums) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let total = 0;
    for (let j = i; j < nums.length; j++) {
      total += nums[j];
      if (total >= target) {
        if (best === 0 || j - i + 1 < best) best = j - i + 1;
        break;
      }
    }
  }
  return best;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "Extend the right edge until the sum reaches target.",
      "Then shrink from the left while it still does, recording the length. Each index enters and leaves the window once.",
    ],
  },
  {
    id: "algo-char-replacement",
    conceptId: "algo-sliding-window",
    type: "function",
    languages: ALL,
    title: "Longest repeating run with k changes",
    difficulty: 4,
    tags: ["sliding window", "hash map"],
    prompt: md`´s´ has uppercase letters. You may change up to ´k´ characters to any letter. Return the length of the longest substring that can be made of one repeated letter.`,
    signature: { name: "character_replacement", params: [{ name: "s", type: "str" }, { name: "k", type: "int" }], returns: "int" },
    tests: [
      { args: ["ABAB", 2], expected: 4 },
      { args: ["AABABBA", 1], expected: 4 },
      { args: ["AAAA", 0], expected: 4, hidden: true },
      { args: ["ABCDE", 1], expected: 2, hidden: true },
    ],
    solutions: {
      python: md`
def character_replacement(s, k):
    counts = {}
    left = 0
    top = 0
    best = 0
    for right, ch in enumerate(s):
        counts[ch] = counts.get(ch, 0) + 1
        top = max(top, counts[ch])
        while (right - left + 1) - top > k:
            counts[s[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best`,
      javascript: md`
function characterReplacement(s, k) {
  const counts = {};
  let left = 0, top = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    counts[s[right]] = (counts[s[right]] || 0) + 1;
    top = Math.max(top, counts[s[right]]);
    while (right - left + 1 - top > k) {
      counts[s[left]]--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
    },
    complexity: { time: "O(n)", space: "O(26)" },
    hints: [
      "A window works if (its length) − (count of its most common letter) ≤ k.",
      "Grow on the right; when the window stops working, shrink from the left. Keep letter counts for the window.",
    ],
    explanation: md`The number of changes a window needs is its length minus its most frequent letter's count. ´top´ is never decreased when the window shrinks; that's safe because a smaller ´top´ could never give a longer answer than one already recorded.`,
  },

  // ── Prefix sums ───────────────────────────────────────────────────────
  {
    id: "algo-prefix-predict",
    conceptId: "algo-prefix-sums",
    type: "predict",
    title: "Running totals",
    difficulty: 2,
    prompt: md`Predict both lines.`,
    code: md`
nums = [3, 1, 4, 1, 5]
prefix = [0]
for x in nums:
    prefix.append(prefix[-1] + x)
print(prefix)
print(prefix[4] - prefix[1])`,
    output: "[0, 3, 4, 8, 9, 14]\n6",
    hints: ["prefix[i] is the sum of the first i values.", "prefix[4] − prefix[1] is nums[1] + nums[2] + nums[3]."],
  },
  {
    id: "algo-range-sum",
    conceptId: "algo-prefix-sums",
    type: "class",
    languages: ALL,
    title: "Range sum queries",
    difficulty: 2,
    tags: ["prefix sums", "design"],
    prompt: md`Design ´NumArray(nums)´ with ´sum_range(left, right)´ returning the sum of ´nums[left..right]´ inclusive (´sumRange´ in JavaScript). The tests make one object and then **many** queries over a long list: each query should be O(1).`,
    className: "NumArray",
    methods: ["sum_range"],
    starter: {
      python: md`
class NumArray:
    def __init__(self, nums):
        pass

    def sum_range(self, left, right):
        pass`,
      javascript: md`
class NumArray {
  constructor(nums) {
  }

  sumRange(left, right) {
  }
}`,
      typescript: md`
class NumArray {
  constructor(nums: number[]) {
  }

  sumRange(left: number, right: number): number {
    return 0;
  }
}`,
    },
    tests: [
      { ops: ["NumArray", "sum_range", "sum_range", "sum_range"], args: [[[-2, 0, 3, -5, 2, -1]], [0, 2], [2, 5], [0, 5]], expected: [null, 1, -1, -3] },
      { ops: ["NumArray", "sum_range", "sum_range"], args: [[[5]], [0, 0], [0, 0]], expected: [null, 5, 5], hidden: true },
    ],
    perf: {
      gen: (n, rng) => {
        const ops = ["NumArray"];
        const args: unknown[][] = [[randInts(n, rng, -100, 100)]];
        for (let q = 0; q < n; q++) {
          ops.push("sum_range");
          args.push([rng.int(0, Math.floor(n / 4)), rng.int(Math.floor((3 * n) / 4), n - 1)]);
        }
        return [ops, args];
      },
      sizes: [1000, 2000, 4000, 8000, 16000],
      target: "O(n) to build, O(1) per query",
      maxExponent: 1.4,
      limitMs: 250,
    },
    solutions: {
      python: md`
class NumArray:
    def __init__(self, nums):
        self.prefix = [0]
        for x in nums:
            self.prefix.append(self.prefix[-1] + x)

    def sum_range(self, left, right):
        return self.prefix[right + 1] - self.prefix[left]`,
      javascript: md`
class NumArray {
  constructor(nums) {
    this.prefix = [0];
    for (const x of nums) this.prefix.push(this.prefix[this.prefix.length - 1] + x);
  }

  sumRange(left, right) {
    return this.prefix[right + 1] - this.prefix[left];
  }
}`,
    },
    naive: {
      python: md`
class NumArray:
    def __init__(self, nums):
        self.nums = nums

    def sum_range(self, left, right):
        total = 0
        for i in range(left, right + 1):
            total += self.nums[i]
        return total`,
      javascript: md`
class NumArray {
  constructor(nums) {
    this.nums = nums;
  }

  sumRange(left, right) {
    let total = 0;
    for (let i = left; i <= right; i++) total += this.nums[i];
    return total;
  }
}`,
    },
    complexity: { time: "O(n) build, O(1) query", space: "O(n)" },
    hints: ["Do the work once in the constructor.", "Store prefix[i] = sum of the first i values; then a range sum is prefix[right + 1] − prefix[left]."],
  },
  {
    id: "algo-subarray-sum-k",
    conceptId: "algo-prefix-sums",
    type: "function",
    languages: ALL,
    title: "Count subarrays summing to k",
    difficulty: 4,
    tags: ["prefix sums", "hash map", "classic"],
    prompt: md`Return how many contiguous subarrays of ´nums´ sum to exactly ´k´. Values can be negative, so a sliding window doesn't work. Aim for O(n).`,
    signature: { name: "subarray_sum", params: [{ name: "nums", type: "int[]" }, { name: "k", type: "int" }], returns: "int" },
    tests: [
      { args: [[1, 1, 1], 2], expected: 2 },
      { args: [[1, 2, 3], 3], expected: 2 },
      { args: [[1, -1, 0], 0], expected: 3 },
      { args: [[3, 4, 7, 2, -3, 1, 4, 2], 7], expected: 4, hidden: true },
      { args: [[0, 0, 0], 0], expected: 6, hidden: true },
    ],
    perf: linearPerf((n, rng) => [randInts(n, rng, -10, 10), 0]),
    solutions: {
      python: md`
def subarray_sum(nums, k):
    seen = {0: 1}          # prefix sum -> how many times it has occurred
    total = 0
    count = 0
    for x in nums:
        total += x
        count += seen.get(total - k, 0)
        seen[total] = seen.get(total, 0) + 1
    return count`,
      javascript: md`
function subarraySum(nums, k) {
  const seen = new Map([[0, 1]]);
  let total = 0, count = 0;
  for (const x of nums) {
    total += x;
    count += seen.get(total - k) || 0;
    seen.set(total, (seen.get(total) || 0) + 1);
  }
  return count;
}`,
    },
    naive: {
      python: md`
def subarray_sum(nums, k):
    count = 0
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            if total == k:
                count += 1
    return count`,
      javascript: md`
function subarraySum(nums, k) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    let total = 0;
    for (let j = i; j < nums.length; j++) {
      total += nums[j];
      if (total === k) count++;
    }
  }
  return count;
}`,
    },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: [
      "The sum of nums[i..j] is prefix[j + 1] − prefix[i]. You want that to equal k.",
      "Walking left to right, count how many earlier prefix sums equal (current prefix − k). Keep counts in a dictionary, starting with {0: 1}.",
    ],
    explanation: md`A subarray ending here sums to k exactly when some earlier prefix equals ´total − k´. Counting earlier prefixes in a hash map answers that in O(1), so the whole scan is O(n). The ´{0: 1}´ entry counts subarrays that start at index 0.`,
  },
  {
    id: "algo-pivot-index",
    conceptId: "algo-prefix-sums",
    type: "function",
    languages: ALL,
    title: "Pivot index",
    difficulty: 2,
    tags: ["prefix sums"],
    prompt: md`Return the leftmost index ´i´ where the sum of the values strictly left of ´i´ equals the sum strictly right of it, or -1 if there is none. Aim for O(n): recomputing both sums at every index is O(n²).`,
    signature: { name: "pivot_index", params: [{ name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[1, 7, 3, 6, 5, 6]], expected: 3 },
      { args: [[1, 2, 3]], expected: -1 },
      { args: [[2, 1, -1]], expected: 0, note: "the left sum of index 0 is 0" },
      { args: [[0]], expected: 0, hidden: true },
      { args: [[-1, -1, 0, 1, 1, 0]], expected: 5, hidden: true },
    ],
    perf: linearPerf((n, rng) => [randInts(n, rng, 1, 9)]),
    solutions: {
      python: md`
def pivot_index(nums):
    total = sum(nums)
    left = 0
    for i, x in enumerate(nums):
        if left == total - left - x:
            return i
        left += x
    return -1`,
      javascript: md`
function pivotIndex(nums) {
  const total = nums.reduce((a, b) => a + b, 0);
  let left = 0;
  for (let i = 0; i < nums.length; i++) {
    if (left === total - left - nums[i]) return i;
    left += nums[i];
  }
  return -1;
}`,
    },
    naive: {
      python: md`
def pivot_index(nums):
    for i in range(len(nums)):
        left = 0
        for j in range(i):
            left += nums[j]
        right = 0
        for j in range(i + 1, len(nums)):
            right += nums[j]
        if left == right:
            return i
    return -1`,
      javascript: md`
function pivotIndex(nums) {
  for (let i = 0; i < nums.length; i++) {
    let left = 0, right = 0;
    for (let j = 0; j < i; j++) left += nums[j];
    for (let j = i + 1; j < nums.length; j++) right += nums[j];
    if (left === right) return i;
  }
  return -1;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: ["Compute the total once.", "With a running left sum, the right sum is total − left − nums[i]."],
  },
  {
    id: "algo-product-except-self",
    conceptId: "algo-prefix-sums",
    type: "function",
    languages: ALL,
    title: "Product of everything else",
    difficulty: 3,
    tags: ["prefix products", "classic"],
    prompt: md`Return a list where position ´i´ holds the product of every value in ´nums´ **except** ´nums[i]´, in O(n) and **without division** (zeros would break it anyway).`,
    signature: { name: "product_except_self", params: [{ name: "nums", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { args: [[2, 3]], expected: [3, 2], hidden: true },
      { args: [[0, 0]], expected: [0, 0], hidden: true },
    ],
    perf: linearPerf((n, rng) => [Array.from({ length: n }, () => (rng.next() < 0.5 ? -1 : 1))]),
    solutions: {
      python: md`
def product_except_self(nums):
    n = len(nums)
    out = [1] * n
    left = 1
    for i in range(n):
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(n - 1, -1, -1):
        out[i] *= right
        right *= nums[i]
    return out`,
      javascript: md`
function productExceptSelf(nums) {
  const n = nums.length;
  const out = new Array(n).fill(1);
  let left = 1;
  for (let i = 0; i < n; i++) {
    out[i] = left;
    left *= nums[i];
  }
  let right = 1;
  for (let i = n - 1; i >= 0; i--) {
    out[i] *= right;
    right *= nums[i];
  }
  return out;
}`,
    },
    naive: {
      python: md`
def product_except_self(nums):
    out = []
    for i in range(len(nums)):
        p = 1
        for j in range(len(nums)):
            if j != i:
                p *= nums[j]
        out.append(p)
    return out`,
      javascript: md`
function productExceptSelf(nums) {
  return nums.map((_, i) => {
    let p = 1;
    for (let j = 0; j < nums.length; j++) if (j !== i) p *= nums[j];
    return p;
  });
}`,
    },
    complexity: { time: "O(n)", space: "O(1) besides the output" },
    hints: ["The answer at i is (product of everything left of i) × (product of everything right of i).", "One pass left to right fills the left products; a second pass right to left multiplies in the right products."],
  },

  // ── Binary search ─────────────────────────────────────────────────────
  {
    id: "algo-bs-parsons",
    conceptId: "algo-binary-search",
    type: "parsons",
    title: "Assemble binary search",
    difficulty: 2,
    prompt: md`Arrange the lines into a binary search that finds 23. Two lines don't belong.`,
    lines: [
      "nums = [2, 5, 8, 12, 16, 23, 38]",
      "target = 23",
      "lo, hi = 0, len(nums) - 1",
      "while lo <= hi:",
      "    mid = (lo + hi) // 2",
      "    if nums[mid] == target:",
      '        print("found at", mid)',
      "        break",
      "    elif nums[mid] < target:",
      "        lo = mid + 1",
      "    else:",
      "        hi = mid - 1",
    ],
    distractors: ["    mid = (lo + hi) / 2", "        lo = mid"],
    output: "found at 5",
    hints: ["mid must be an integer index: use //.", "After checking mid, exclude it: lo = mid + 1 or hi = mid − 1, otherwise the loop can get stuck."],
  },
  {
    id: "algo-binary-search",
    conceptId: "algo-binary-search",
    type: "function",
    languages: ALL,
    title: "Binary search",
    difficulty: 1,
    tags: ["binary search", "classic"],
    prompt: md`´nums´ is sorted ascending with distinct values. Return the index of ´target´, or -1 if it isn't there, in O(log n). Don't use ´index´, ´in´ or ´indexOf´: write the search.`,
    signature: { name: "search", params: [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }], returns: "int" },
    tests: [
      { args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
      { args: [[5], 5], expected: 0 },
      { args: [[1, 3], 3], expected: 1, hidden: true },
      { args: [[2, 4, 6, 8, 10], 1], expected: -1, hidden: true },
      { args: [[2, 4, 6, 8, 10], 11], expected: -1, hidden: true },
    ],
    forbid: [{ pattern: "\\.index\\(|\\.indexOf\\(|\\.includes\\(|\\bin nums\\b", message: "Write the search yourself instead of using a built-in lookup." }],
    solutions: {
      python: md`
def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
      javascript: md`
function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
    },
    complexity: { time: "O(log n)", space: "O(1)" },
    hints: ["Keep a range [lo, hi] that must contain the target if it's present.", "Look at the middle; it tells you which half to throw away."],
  },
  {
    id: "algo-koko",
    conceptId: "algo-binary-search",
    type: "function",
    languages: ALL,
    title: "Koko eating bananas",
    difficulty: 3,
    kind: "transfer",
    tags: ["binary search on the answer"],
    prompt: md`There are piles of bananas, ´piles[i]´ in pile ´i´. Each hour Koko picks one pile and eats up to ´speed´ bananas from it (if the pile has fewer, she finishes it and waits for the next hour). Return the smallest integer ´speed´ that lets her finish everything within ´h´ hours (´h >= len(piles)´).

Trying speeds 1, 2, 3, … works but is slow: the tests time it.`,
    signature: { name: "min_eating_speed", params: [{ name: "piles", type: "int[]" }, { name: "h", type: "int" }], returns: "int" },
    tests: [
      { args: [[3, 6, 7, 11], 8], expected: 4 },
      { args: [[30, 11, 23, 4, 20], 5], expected: 30 },
      { args: [[30, 11, 23, 4, 20], 6], expected: 23 },
      { args: [[1], 1], expected: 1, hidden: true },
      { args: [[312884470], 312884469], expected: 2, hidden: true },
    ],
    perf: { gen: (n, rng) => [randInts(n, rng, 1, n), 2 * n], sizes: [500, 1000, 2000, 4000, 8000], target: "O(n log max)", maxExponent: 1.45, limitMs: 200 },
    solutions: {
      python: md`
def min_eating_speed(piles, h):
    def hours(speed):
        return sum((p + speed - 1) // speed for p in piles)

    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if hours(mid) <= h:
            hi = mid          # fast enough: try slower
        else:
            lo = mid + 1      # too slow
    return lo`,
      javascript: md`
function minEatingSpeed(piles, h) {
  const hours = (speed) => piles.reduce((t, p) => t + Math.ceil(p / speed), 0);
  let lo = 1, hi = Math.max(...piles);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (hours(mid) <= h) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}`,
    },
    naive: {
      python: md`
def min_eating_speed(piles, h):
    speed = 1
    while True:
        total = 0
        for p in piles:
            total += (p + speed - 1) // speed
        if total <= h:
            return speed
        speed += 1`,
      javascript: md`
function minEatingSpeed(piles, h) {
  for (let speed = 1; ; speed++) {
    let total = 0;
    for (const p of piles) total += Math.ceil(p / speed);
    if (total <= h) return speed;
  }
}`,
    },
    complexity: { time: "O(n log max)", space: "O(1)" },
    hints: [
      "If a speed is fast enough, every faster speed is too. That 'yes/no switches once' shape is what binary search needs.",
      "Binary search over speeds from 1 to max(piles). For a speed s, the hours needed are the sum of ceil(p / s).",
    ],
    explanation: md`You aren't searching an array here: you're searching the **answer**. Whenever a yes/no test is monotonic (false, false, …, true, true), binary search finds the first true in O(log range) tests. Each test costs O(n), giving O(n log max).`,
  },
  {
    id: "algo-search-rotated",
    conceptId: "algo-binary-search",
    type: "function",
    languages: ALL,
    title: "Search a rotated array",
    difficulty: 4,
    tags: ["binary search"],
    prompt: md`A sorted array of distinct values was rotated at an unknown point (´[0, 1, 2, 4, 5, 6, 7]´ might become ´[4, 5, 6, 7, 0, 1, 2]´). Return the index of ´target´ or -1, in O(log n).`,
    signature: { name: "search_rotated", params: [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }], returns: "int" },
    tests: [
      { args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
      { args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
      { args: [[1], 0], expected: -1 },
      { args: [[3, 1], 1], expected: 1, hidden: true },
      { args: [[5, 1, 3], 5], expected: 0, hidden: true },
      { args: [[1, 3], 3], expected: 1, hidden: true, note: "not rotated" },
    ],
    solutions: {
      python: md`
def search_rotated(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:                 # left half is sorted
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                     # right half is sorted
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1`,
      javascript: md`
function searchRotated(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {
      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {
      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}`,
    },
    complexity: { time: "O(log n)", space: "O(1)" },
    hints: [
      "Whatever mid is, at least one of the halves [lo, mid] and [mid, hi] is sorted normally.",
      "Find the sorted half, check whether target lies inside its range, and keep that half or the other one.",
    ],
  },
  {
    id: "algo-search-range",
    conceptId: "algo-binary-search",
    type: "function",
    languages: ALL,
    title: "First and last position",
    difficulty: 3,
    tags: ["binary search", "bounds"],
    prompt: md`´nums´ is sorted ascending and may contain repeats. Return ´[first, last]´, the first and last index of ´target´, or ´[-1, -1]´. Use two binary searches, O(log n).`,
    signature: { name: "search_range", params: [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }], returns: "int[]" },
    tests: [
      { args: [[5, 7, 7, 8, 8, 10], 8], expected: [3, 4] },
      { args: [[5, 7, 7, 8, 8, 10], 6], expected: [-1, -1] },
      { args: [[], 0], expected: [-1, -1] },
      { args: [[1], 1], expected: [0, 0], hidden: true },
      { args: [[2, 2, 2, 2], 2], expected: [0, 3], hidden: true },
    ],
    solutions: {
      python: md`
def search_range(nums, target):
    def first_at_least(x):
        lo, hi = 0, len(nums)
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] < x:
                lo = mid + 1
            else:
                hi = mid
        return lo

    start = first_at_least(target)
    if start == len(nums) or nums[start] != target:
        return [-1, -1]
    return [start, first_at_least(target + 1) - 1]`,
      javascript: md`
function searchRange(nums, target) {
  const firstAtLeast = (x) => {
    let lo = 0, hi = nums.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (nums[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const start = firstAtLeast(target);
  if (start === nums.length || nums[start] !== target) return [-1, -1];
  return [start, firstAtLeast(target + 1) - 1];
}`,
    },
    complexity: { time: "O(log n)", space: "O(1)" },
    hints: [
      "Write one helper: the first index whose value is ≥ x (a 'lower bound').",
      "The first target is lower_bound(target); the last is lower_bound(target + 1) − 1.",
    ],
    explanation: md`The half-open form ´lo, hi = 0, len(nums)´ with ´hi = mid´ finds a boundary rather than a value. That "first index where a condition becomes true" pattern is the most reusable form of binary search; Python's ´bisect.bisect_left´ is exactly this function.`,
  },
];

const RECALL_BIGO = md`Explain how you would estimate the running time of a function by reading it, and what O(n²) means for an input 10 times larger.`;

export const lessons: CodeLesson[] = [
  {
    conceptId: "algo-complexity",
    language: "python",
    minutes: 35,
    objective: "Estimate how running time grows by reading code, and remove a loop by remembering a running summary.",
    stages: [
      {
        kind: "read",
        title: "How work grows",
        body: md`
Two correct programs can differ hugely in speed. **Big-O** describes how the amount of work grows with the input size n, ignoring constant factors:

- **O(1)**: the same work whatever n is (indexing a list, a dict lookup).
- **O(log n)**: halve the problem each step (binary search). n = 1,000,000 needs about 20 steps.
- **O(n)**: touch each item a fixed number of times (one loop).
- **O(n log n)**: good sorting.
- **O(n²)**: compare every item with every other (two nested loops over the input).

Run this and watch the counts: doubling n doubles the single loop and quadruples the nested one.

´´´python
for n in [1000, 2000, 4000]:
    single = 0
    for i in range(n):
        single += 1
    nested = 0
    for i in range(n):
        for j in range(n):
            nested += 1
    print(n, single, nested)
´´´

Hidden loops count too. ´x in some_list´, ´some_list.index(x)´, ´some_list.remove(x)´, slicing and ´sum(...)´ all walk the list: O(n) each. Put one inside a loop and you have O(n²). ´x in some_set´ and ´d[key]´ are O(1) on average.`,
        question: {
          type: "choice",
          prompt: "A function does `if x in items:` (items is a list) inside a loop over items. Its running time is:",
          options: ["O(n²)", "O(n)", "O(n log n)", "O(1)"],
          explanation: "`in` on a list scans it, O(n), and it runs n times.",
        },
      },
      { kind: "predict", title: "Count the steps", exerciseId: "algo-cx-predict" },
      {
        kind: "read",
        title: "Timed problems",
        body: md`
From here on most problems are **timed**. After the tests pass, Submit runs your function on inputs of growing size (for example 1,000 up to 16,000 items), measures each call, and estimates the growth from how the times scale. A solution whose time quadruples when n doubles is O(n²) and fails, even if it's correct.

The most common fix: **remember instead of recompute**. This finds the largest difference between a later and an earlier value. The first version tries every pair; the second keeps the smallest value seen so far.

´´´python
import time

def slow(values):
    best = 0
    for i in range(len(values)):
        for j in range(i + 1, len(values)):
            best = max(best, values[j] - values[i])
    return best

def fast(values):
    best, low = 0, values[0]
    for v in values:
        low = min(low, v)
        best = max(best, v - low)
    return best

data = [(i * 7919) % 1000 for i in range(1500)]
for f in (slow, fast):
    t = time.perf_counter()
    answer = f(data)
    print(f.__name__, answer, round((time.perf_counter() - t) * 1000), "ms")
´´´

Every problem also lets you pick **Python, JavaScript or TypeScript** in the editor.`,
      },
      { kind: "exercise", title: "One pass", exerciseId: "algo-max-profit" },
      { kind: "exercise", title: "Fix the slow version", exerciseId: "algo-dedupe-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: RECALL_BIGO,
        keyIdeas: [
          "Count how many times the innermost work runs as a function of n",
          "Hidden loops: in on a list, index, remove, slicing and sum are O(n)",
          "O(n²) means 10 times the input takes about 100 times as long",
        ],
        modelAnswer: md`Find the loops, including hidden ones such as ´in´ on a list, and multiply their lengths when they're nested. A single pass is O(n); a loop inside a loop over the same input is O(n²). For O(n²), 10× the input takes about 100× the time, which is why it fails on large inputs.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-missing-number"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-hashing",
    language: "python",
    minutes: 35,
    objective: "Use dictionaries and sets to remember what you've seen, turning O(n²) searches into one pass.",
    stages: [
      {
        kind: "read",
        title: "Trade memory for time",
        body: md`
Many slow solutions ask the same question over and over: "is there an earlier value that…?". A **hash map** (Python ´dict´, JavaScript ´Map´) or **hash set** (´set´, ´Set´) answers it in O(1) on average, so one pass replaces two loops.

The pattern: walk the input once, and **before** adding the current item, ask the map about it.

´´´python
def first_repeat(words):
    seen = set()
    for w in words:
        if w in seen:
            return w
        seen.add(w)
    return None

print(first_repeat(["red", "blue", "green", "blue", "red"]))
´´´

Store whatever you'll need later as the value: an index, a count, a list.

´´´python
counts = {}
for ch in "mississippi":
    counts[ch] = counts.get(ch, 0) + 1
print(counts)
´´´`,
        question: {
          type: "choice",
          prompt: "In one-pass two sum, why check for the partner before adding the current number?",
          options: [
            "So a number can't be paired with itself",
            "Because dictionaries can't be read after writing",
            "To keep the dictionary sorted",
            "It makes no difference",
          ],
          explanation: "With [3, 2, 4] and target 6, adding 3 first would let it find itself as its own partner.",
        },
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-hash-predict" },
      { kind: "exercise", title: "The classic", exerciseId: "algo-two-sum" },
      { kind: "exercise", title: "Map in both directions", exerciseId: "algo-isomorphic" },
      { kind: "exercise", title: "Only start at the start", exerciseId: "algo-longest-consecutive" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain how a dictionary turns two sum from O(n²) into O(n).`,
        keyIdeas: ["For each x the needed partner is target − x", "A dict from value to index answers 'seen the partner?' in O(1)", "Check before inserting so an element can't pair with itself"],
        modelAnswer: md`Instead of comparing each number with every other, walk once and keep a dictionary of values already passed, mapped to their indices. For each x, look up target − x in O(1). One pass of O(1) work is O(n).`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-nearby-duplicate"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-two-pointers",
    language: "python",
    minutes: 40,
    objective: "Walk two indices through a sequence to replace nested loops, especially in sorted arrays.",
    stages: [
      {
        kind: "read",
        title: "Two indices, one pass",
        body: md`
With **two pointers** you keep two positions and move them according to what you see. Two common shapes:

1. **From both ends inward**: palindromes, pairs in a sorted array. Each step moves one pointer, so at most n steps.
2. **Reader and writer**, both moving forward: filtering or compacting a list in place.

´´´python
def reverse_in_place(a):
    i, j = 0, len(a) - 1
    while i < j:
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1

letters = list("pointer")
reverse_in_place(letters)
print("".join(letters))
´´´

In a **sorted** array, comparing a pair's sum with the target tells you which pointer to move: too small, move the left one right (the only way to increase it); too big, move the right one left.

´´´python
nums = [1, 3, 4, 6, 9, 11]
target = 13
i, j = 0, len(nums) - 1
while i < j:
    s = nums[i] + nums[j]
    print(nums[i], nums[j], s)
    if s == target:
        break
    if s < target:
        i += 1
    else:
        j -= 1
´´´`,
        question: {
          type: "choice",
          prompt: "In container-with-most-water, why move the pointer at the shorter line?",
          options: [
            "Any container using the shorter line with a line further in would be narrower and no taller",
            "Shorter lines are always on the left",
            "Moving the taller line is O(n²)",
            "It doesn't matter which one moves",
          ],
          explanation: "The shorter line caps the height, so it can't do better with any narrower partner: discard it.",
        },
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-tp-predict" },
      { kind: "exercise", title: "Inward", exerciseId: "algo-valid-palindrome" },
      { kind: "exercise", title: "Sorted pairs", exerciseId: "algo-two-sum-sorted" },
      { kind: "exercise", title: "Reader and writer", exerciseId: "algo-move-zeroes" },
      { kind: "exercise", title: "Greedy pointers", exerciseId: "algo-container-water" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain why the two-pointer scan for a pair in a sorted array never misses the answer.`,
        keyIdeas: ["If the sum is too small, the left value fails with every remaining right value", "So discarding it is safe; likewise the right value when too big", "Each step discards one value: O(n)"],
        modelAnswer: md`If nums[i] + nums[j] is too small, nums[i] plus anything at or left of j is also too small, so i can't be in the answer and is discarded. The same argument discards j when the sum is too big. Every step safely removes one candidate, so n steps suffice.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-three-sum"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-sliding-window",
    language: "python",
    minutes: 40,
    objective: "Maintain a window over a contiguous range and update it incrementally instead of recomputing it.",
    stages: [
      {
        kind: "read",
        title: "Fixed-size windows",
        body: md`
Many problems ask about **contiguous** ranges: subarrays or substrings. Summing every range from scratch repeats work. A **sliding window** keeps the current range's summary and updates it as the edges move.

For a window of fixed size k: add the value entering on the right, subtract the one leaving on the left.

´´´python
temps = [20, 22, 25, 21, 19, 24, 28]
k = 3
window = sum(temps[:k])
averages = [round(window / k, 1)]
for i in range(k, len(temps)):
    window += temps[i] - temps[i - k]
    averages.append(round(window / k, 1))
print(averages)
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-sw-predict" },
      { kind: "exercise", title: "Fixed window", exerciseId: "algo-max-sum-k" },
      {
        kind: "read",
        title: "Windows that grow and shrink",
        body: md`
When the window's size isn't fixed, use two indices: **extend** the right edge every step, and **shrink** from the left while the window breaks a rule. Each index moves forward only, so the total work is O(n) even with a ´while´ inside the ´for´.

´´´python
# Longest stretch with at most 2 distinct letters
s = "eceba"
counts = {}
left = best = 0
for right, ch in enumerate(s):
    counts[ch] = counts.get(ch, 0) + 1
    while len(counts) > 2:
        counts[s[left]] -= 1
        if counts[s[left]] == 0:
            del counts[s[left]]
        left += 1
    best = max(best, right - left + 1)
print(best)
´´´`,
        question: {
          type: "choice",
          prompt: "A for loop over right contains a while loop that moves left forward. Overall the work is:",
          options: ["O(n): left only ever moves forward, at most n times in total", "O(n²): it's a loop inside a loop", "O(n log n)", "O(1)"],
          explanation: "Count total moves, not nesting: right moves n times and left moves at most n times altogether.",
        },
      },
      { kind: "exercise", title: "Grow and shrink", exerciseId: "algo-min-subarray-len" },
      { kind: "exercise", title: "Window with a dictionary", exerciseId: "algo-longest-unique-substring" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain why a sliding window with a while loop inside a for loop is still O(n).`,
        keyIdeas: ["The right edge advances n times", "The left edge only moves forward, at most n times in total", "Total pointer moves are at most 2n"],
        modelAnswer: md`Count how often each edge moves. The right edge moves once per iteration, n times. The left edge never moves back, so across the whole run it moves at most n times. The total is at most 2n moves, which is O(n), even though the code is nested.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-char-replacement"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-prefix-sums",
    language: "python",
    minutes: 35,
    objective: "Precompute running totals so any range sum is one subtraction, and combine them with a hash map to count subarrays.",
    stages: [
      {
        kind: "read",
        title: "Prefix sums",
        body: md`
Let ´prefix[i]´ be the sum of the first i values (´prefix[0] = 0´). Then the sum of ´nums[a..b]´ inclusive is ´prefix[b + 1] - prefix[a]´: one subtraction instead of a loop. Building the array takes one pass.

´´´python
from itertools import accumulate

rain = [3, 0, 2, 5, 1, 4]
prefix = [0] + list(accumulate(rain))
print(prefix)
print("days 2..4:", prefix[5] - prefix[2])
´´´

This pays off when there are **many** questions about the same data.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-prefix-predict" },
      { kind: "exercise", title: "Design it", exerciseId: "algo-range-sum" },
      { kind: "exercise", title: "Left and right", exerciseId: "algo-pivot-index" },
      {
        kind: "read",
        title: "Prefix sums plus a hash map",
        body: md`
To **count** subarrays summing to k, use: the subarray ending at j and starting after i sums to k exactly when ´prefix[j] - prefix[i] == k´, i.e. ´prefix[i] == prefix[j] - k´. So walk once, keep a dictionary counting each prefix sum seen so far, and add ´seen[total - k]´ at each step.

´´´python
nums = [2, -1, 1, 2]
k = 2
seen = {0: 1}
total = count = 0
for x in nums:
    total += x
    count += seen.get(total - k, 0)
    seen[total] = seen.get(total, 0) + 1
    print(x, total, count)
´´´`,
        question: {
          type: "choice",
          prompt: "Why start the dictionary as {0: 1}?",
          options: ["So subarrays that start at index 0 are counted", "To avoid dividing by zero", "Because dictionaries can't start empty", "To count the empty subarray as an answer"],
          explanation: "A subarray from the start sums to k when total == k, which needs an earlier 'prefix' of 0.",
        },
      },
      { kind: "exercise", title: "Count subarrays", exerciseId: "algo-subarray-sum-k" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain how to get the sum of ´nums[a..b]´ in O(1) after one pass of preparation.`,
        keyIdeas: ["prefix[i] = sum of the first i values", "Range sum = prefix[b + 1] − prefix[a]", "One O(n) build, then each query is O(1)"],
        modelAnswer: md`Build ´prefix´ with ´prefix[0] = 0´ and ´prefix[i + 1] = prefix[i] + nums[i]´. Everything before ´a´ cancels: the sum of ´nums[a..b]´ is ´prefix[b + 1] - prefix[a]´.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-product-except-self"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-binary-search",
    language: "python",
    minutes: 40,
    objective: "Halve the search space each step: find values in sorted data and search for the answer to a yes/no question.",
    stages: [
      {
        kind: "read",
        title: "Halving",
        body: md`
In sorted data, looking at the middle tells you which half can't contain the target. Each step halves the range, so a million items need about 20 steps: **O(log n)**.

´´´python
nums = [3, 8, 15, 21, 30, 42, 57, 64]
target = 42
lo, hi = 0, len(nums) - 1
while lo <= hi:
    mid = (lo + hi) // 2
    print("look at index", mid, "value", nums[mid])
    if nums[mid] == target:
        print("found")
        break
    if nums[mid] < target:
        lo = mid + 1
    else:
        hi = mid - 1
´´´

Off-by-one errors are the classic bug. Decide what ´lo´ and ´hi´ mean (here: the target, if present, is within ´nums[lo..hi]´ inclusive) and keep that true every step.`,
      },
      { kind: "parsons", title: "Assemble it", exerciseId: "algo-bs-parsons" },
      { kind: "exercise", title: "Write it", exerciseId: "algo-binary-search" },
      {
        kind: "read",
        title: "Binary search on the answer",
        body: md`
Binary search works on any yes/no question whose answer switches **once** as a number grows: no, no, …, no, yes, yes. "Can this be done with capacity c?" is typical: if c works, more does too. Search for the first yes.

´´´python
# Smallest daily capacity to ship these parcels, in order, within 4 days
weights = [7, 2, 5, 10, 8]
days = 4

def days_needed(cap):
    d, load = 1, 0
    for w in weights:
        if load + w > cap:
            d, load = d + 1, 0
        load += w
    return d

lo, hi = max(weights), sum(weights)
while lo < hi:
    mid = (lo + hi) // 2
    if days_needed(mid) <= days:
        hi = mid
    else:
        lo = mid + 1
print(lo)
´´´`,
        question: {
          type: "choice",
          prompt: "Binary search on the answer requires the yes/no test to be:",
          options: ["Monotonic: once it says yes, it says yes for every larger value", "Fast: O(1) per test", "Run on a sorted array", "Always true at the midpoint"],
          explanation: "Monotonicity is what lets one test rule out a whole half of the candidates.",
        },
      },
      { kind: "exercise", title: "Search the answer", exerciseId: "algo-koko" },
      { kind: "exercise", title: "Boundaries", exerciseId: "algo-search-range" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain when binary search applies beyond "find x in a sorted list".`,
        keyIdeas: ["It needs a yes/no condition that switches once (monotonic)", "Search the smallest value where it becomes true", "Cost: log(range) tests times the cost of one test"],
        modelAnswer: md`Binary search finds the boundary of any monotonic condition: false for small values and true from some point on. In a sorted list the condition is "value ≥ x"; for minimum-speed or capacity problems it's "this candidate works". Each test discards half the range, so it takes O(log range) tests.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-search-rotated"], pass: 1 },
    ],
  },
];
