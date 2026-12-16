import type { CodeExercise, CodeLesson } from "../types";
import { md } from "../md";
import { ALL, linearPerf, randInts } from "./shared";

/**
 * Algorithms, part 2: sorting, stacks and queues, linked lists, trees,
 * graphs, heaps. ListNode and TreeNode arguments are written as LeetCode
 * arrays in the tests and converted for each language by the harness.
 */

const NO_SORT = [{ pattern: "\\bsorted\\(|\\.sort\\(|\\bheapq\\b", message: "Implement the sorting yourself here: built-in sort and heapq are off limits." }];

export const exercises: CodeExercise[] = [
  // ── Sorting ───────────────────────────────────────────────────────────
  {
    id: "algo-sort-predict",
    conceptId: "algo-sorting",
    type: "predict",
    title: "Sort keys",
    difficulty: 2,
    prompt: md`Predict both lines. Python's sort is **stable**: items with equal keys keep their original order.`,
    code: md`
words = ["pear", "fig", "banana", "kiwi"]
print(sorted(words, key=len))
print(sorted(words, key=lambda w: (-len(w), w)))`,
    output: "['fig', 'pear', 'kiwi', 'banana']\n['banana', 'kiwi', 'pear', 'fig']",
    hints: ["pear and kiwi both have length 4; stability keeps pear first in the first line.", "The tuple key sorts by length descending, then alphabetically."],
  },
  {
    id: "algo-merge-sorted",
    conceptId: "algo-sorting",
    type: "function",
    languages: ALL,
    title: "Merge two sorted lists",
    difficulty: 1,
    tags: ["merge", "two pointers"],
    prompt: md`´a´ and ´b´ are sorted ascending. Return one sorted list with all their values, in O(n + m), **without** calling a sort. This merge step is the heart of merge sort.`,
    signature: { name: "merge_sorted", params: [{ name: "a", type: "int[]" }, { name: "b", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[1, 3, 5], [2, 4, 6]], expected: [1, 2, 3, 4, 5, 6] },
      { args: [[], [1]], expected: [1] },
      { args: [[1, 1], [1]], expected: [1, 1, 1] },
      { args: [[-5, 0], [-10, 10]], expected: [-10, -5, 0, 10], hidden: true },
    ],
    forbid: NO_SORT,
    perf: linearPerf((n) => [Array.from({ length: n >> 1 }, (_, i) => 2 * i), Array.from({ length: n >> 1 }, (_, i) => 2 * i + 1)], "O(n + m)"),
    solutions: {
      python: md`
def merge_sorted(a, b):
    out = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    out.extend(a[i:])
    out.extend(b[j:])
    return out`,
      javascript: md`
function mergeSorted(a, b) {
  const out = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++]);
  while (i < a.length) out.push(a[i++]);
  while (j < b.length) out.push(b[j++]);
  return out;
}`,
    },
    complexity: { time: "O(n + m)", space: "O(n + m)" },
    hints: ["Keep an index into each list.", "Repeatedly take the smaller front value; when one list runs out, append the rest of the other."],
  },
  {
    id: "algo-merge-sort",
    conceptId: "algo-sorting",
    type: "function",
    languages: ALL,
    title: "Merge sort",
    difficulty: 3,
    tags: ["divide and conquer", "recursion"],
    prompt: md`Return a sorted copy of ´nums´ using **merge sort**: split in half, sort each half recursively, merge. No built-in sorting. Timed up to 16,000 values: an O(n²) sort such as insertion sort is too slow.`,
    signature: { name: "merge_sort", params: [{ name: "nums", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[5, 2, 3, 1]], expected: [1, 2, 3, 5] },
      { args: [[5, 1, 1, 2, 0, 0]], expected: [0, 0, 1, 1, 2, 5] },
      { args: [[]], expected: [] },
      { args: [[1]], expected: [1], hidden: true },
      { args: [[3, -1, 2, -1]], expected: [-1, -1, 2, 3], hidden: true },
    ],
    forbid: NO_SORT,
    perf: { gen: (n, rng) => [randInts(n, rng, -100000, 100000)], sizes: [1000, 2000, 4000, 8000, 16000], target: "O(n log n)", maxExponent: 1.4, limitMs: 800 },
    solutions: {
      python: md`
def merge_sort(nums):
    if len(nums) <= 1:
        return list(nums)
    mid = len(nums) // 2
    left = merge_sort(nums[:mid])
    right = merge_sort(nums[mid:])
    out = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    out.extend(left[i:])
    out.extend(right[j:])
    return out`,
      javascript: md`
function mergeSort(nums) {
  if (nums.length <= 1) return [...nums];
  const mid = nums.length >> 1;
  const left = mergeSort(nums.slice(0, mid));
  const right = mergeSort(nums.slice(mid));
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) out.push(left[i] <= right[j] ? left[i++] : right[j++]);
  while (i < left.length) out.push(left[i++]);
  while (j < right.length) out.push(right[j++]);
  return out;
}`,
    },
    naive: {
      python: md`
def merge_sort(nums):
    a = list(nums)
    for i in range(1, len(a)):
        j = i
        while j > 0 and a[j - 1] > a[j]:
            a[j - 1], a[j] = a[j], a[j - 1]
            j -= 1
    return a`,
      javascript: md`
function mergeSort(nums) {
  const a = [...nums];
  for (let i = 1; i < a.length; i++)
    for (let j = i; j > 0 && a[j - 1] > a[j]; j--) [a[j - 1], a[j]] = [a[j], a[j - 1]];
  return a;
}`,
    },
    complexity: { time: "O(n log n)", space: "O(n)" },
    hints: [
      "Base case: a list of 0 or 1 items is already sorted.",
      "Recursively sort nums[:mid] and nums[mid:], then merge them with two indices (as in 'Merge two sorted lists').",
    ],
    explanation: md`The list is halved log₂ n times, and each level of halving does O(n) merging work in total, giving O(n log n). Insertion sort does O(n²) swaps on random data, which is why it fails the timing.`,
  },
  {
    id: "algo-sort-colors",
    conceptId: "algo-sorting",
    type: "function",
    languages: ALL,
    title: "Sort colours in one pass",
    difficulty: 3,
    tags: ["partition", "in place", "two pointers"],
    prompt: md`´nums´ contains only 0, 1 and 2. Sort it **in place**, in one pass, without a sort function (return nothing). Hint at the classic: the Dutch national flag partition.`,
    signature: { name: "sort_colors", params: [{ name: "nums", type: "int[]" }], returns: "void" },
    mutates: 0,
    tests: [
      { args: [[2, 0, 2, 1, 1, 0]], expected: [0, 0, 1, 1, 2, 2] },
      { args: [[2, 0, 1]], expected: [0, 1, 2] },
      { args: [[0]], expected: [0] },
      { args: [[1, 0]], expected: [0, 1], hidden: true },
      { args: [[2, 2, 1, 1, 0, 0]], expected: [0, 0, 1, 1, 2, 2], hidden: true },
    ],
    forbid: NO_SORT,
    perf: linearPerf((n, rng) => [randInts(n, rng, 0, 2)]),
    solutions: {
      python: md`
def sort_colors(nums):
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1`,
      javascript: md`
function sortColors(nums) {
  let low = 0, mid = 0, high = nums.length - 1;
  while (mid <= high) {
    if (nums[mid] === 0) {
      [nums[low], nums[mid]] = [nums[mid], nums[low]];
      low++;
      mid++;
    } else if (nums[mid] === 1) mid++;
    else {
      [nums[mid], nums[high]] = [nums[high], nums[mid]];
      high--;
    }
  }
}`,
    },
    naive: {
      python: md`
def sort_colors(nums):
    n = len(nums)
    for i in range(n):
        for j in range(n - 1 - i):
            if nums[j] > nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]`,
      javascript: md`
function sortColors(nums) {
  const n = nums.length;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n - 1 - i; j++) if (nums[j] > nums[j + 1]) [nums[j], nums[j + 1]] = [nums[j + 1], nums[j]];
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "Keep three regions: 0s before low, 2s after high, and the unknown part between mid and high.",
      "Look at nums[mid]: a 0 swaps to low, a 2 swaps to high (don't advance mid then: the swapped-in value is unchecked), a 1 just advances mid.",
    ],
    explanation: md`This is the **partition** step that quicksort is built on, with three groups. Counting the 0s, 1s and 2s and rewriting the list is also O(n), but takes two passes.`,
  },
  {
    id: "algo-frequency-sort",
    conceptId: "algo-sorting",
    type: "function",
    languages: ALL,
    title: "Sort characters by frequency",
    difficulty: 2,
    tags: ["sorting", "hash map", "custom key"],
    prompt: md`Rearrange ´s´ so the most frequent characters come first, each character's copies together. Break ties by character code, smaller first (so ´"A"´ before ´"a"´). Using the built-in sort with a key is the point here.`,
    signature: { name: "frequency_sort", params: [{ name: "s", type: "str" }], returns: "str" },
    tests: [
      { args: ["tree"], expected: "eert" },
      { args: ["cccaaa"], expected: "aaaccc", note: "tie: a before c" },
      { args: ["Aabb"], expected: "bbAa" },
      { args: [""], expected: "", hidden: true },
      { args: ["2a554442f544asfasssffffasss"], expected: "sssssssffffff44444aaaa55522", hidden: true },
    ],
    solutions: {
      python: md`
from collections import Counter

def frequency_sort(s):
    counts = Counter(s)
    order = sorted(counts, key=lambda ch: (-counts[ch], ch))
    return "".join(ch * counts[ch] for ch in order)`,
      javascript: md`
function frequencySort(s) {
  const counts = new Map();
  for (const ch of s) counts.set(ch, (counts.get(ch) || 0) + 1);
  const order = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || (a < b ? -1 : 1));
  return order.map((ch) => ch.repeat(counts.get(ch))).join("");
}`,
    },
    complexity: { time: "O(n + k log k) for k distinct characters", space: "O(n)" },
    hints: ["Count each character first.", "Sort the distinct characters by (−count, character), then build the string."],
  },

  // ── Stacks and queues ─────────────────────────────────────────────────
  {
    id: "algo-stack-predict",
    conceptId: "algo-stacks-queues",
    type: "predict",
    title: "Last in, first out",
    difficulty: 1,
    prompt: md`Predict the output.`,
    code: md`
from collections import deque

stack = []
queue = deque()
for x in [1, 2, 3]:
    stack.append(x)
    queue.append(x)
print(stack.pop(), stack.pop())
print(queue.popleft(), queue.popleft())`,
    output: "3 2\n1 2",
    hints: ["A list used as a stack pops from the end.", "A deque used as a queue pops from the front."],
  },
  {
    id: "algo-valid-parentheses",
    conceptId: "algo-stacks-queues",
    type: "function",
    languages: ALL,
    title: "Valid parentheses",
    difficulty: 1,
    tags: ["stack", "classic"],
    prompt: md`´s´ contains only the characters ´()[]{}´. Return true if every bracket is closed by the same type, in the correct order.`,
    signature: { name: "is_valid", params: [{ name: "s", type: "str" }], returns: "bool" },
    tests: [
      { args: ["()"], expected: true },
      { args: ["()[]{}"], expected: true },
      { args: ["(]"], expected: false },
      { args: ["([)]"], expected: false, hidden: true, note: "crossed" },
      { args: ["{[]}"], expected: true, hidden: true },
      { args: ["("], expected: false, hidden: true, note: "left open" },
      { args: ["]"], expected: false, hidden: true, note: "nothing to close" },
    ],
    solutions: {
      python: md`
def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack`,
      javascript: md`
function isValid(s) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const ch of s) {
    if (ch in pairs) {
      if (stack.length === 0 || stack.pop() !== pairs[ch]) return false;
    } else stack.push(ch);
  }
  return stack.length === 0;
}`,
    },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: ["Push every opening bracket.", "A closing bracket must match the most recent unmatched opening one: the top of the stack. At the end the stack must be empty."],
  },
  {
    id: "algo-min-stack",
    conceptId: "algo-stacks-queues",
    type: "class",
    languages: ALL,
    title: "Min stack",
    difficulty: 3,
    tags: ["stack", "design"],
    prompt: md`Design ´MinStack´ with ´push(x)´, ´pop()´, ´top()´ and ´get_min()´ (´getMin´ in JavaScript), **all O(1)**. ´pop´, ´top´ and ´get_min´ are only called on a non-empty stack. Timed with many calls: scanning for the minimum is O(n) per call.`,
    className: "MinStack",
    methods: ["push", "pop", "top", "get_min"],
    starter: {
      python: md`
class MinStack:
    def __init__(self):
        pass

    def push(self, x):
        pass

    def pop(self):
        pass

    def top(self):
        pass

    def get_min(self):
        pass`,
      javascript: md`
class MinStack {
  constructor() {
  }

  push(x) {
  }

  pop() {
  }

  top() {
  }

  getMin() {
  }
}`,
    },
    tests: [
      { ops: ["MinStack", "push", "push", "push", "get_min", "pop", "top", "get_min"], args: [[], [-2], [0], [-3], [], [], [], []], expected: [null, null, null, null, -3, null, 0, -2] },
      { ops: ["MinStack", "push", "push", "get_min", "pop", "get_min"], args: [[], [1], [1], [], [], []], expected: [null, null, null, 1, null, 1], hidden: true, note: "repeated minimum" },
    ],
    perf: {
      gen: (n, rng) => {
        const ops = ["MinStack"];
        const args: unknown[][] = [[]];
        for (let i = 0; i < n; i++) {
          ops.push("push", "get_min");
          args.push([rng.int(-100000, 100000)], []);
        }
        return [ops, args];
      },
      sizes: [1000, 2000, 4000, 8000, 16000],
      // Two calls per element: at the usual 8× the largest JavaScript run makes 256,000
      // calls, enough for garbage collection to bend the curve of a correct answer.
      jsScale: 4,
      target: "O(1) per operation",
      maxExponent: 1.4,
      limitMs: 500,
    },
    solutions: {
      python: md`
class MinStack:
    def __init__(self):
        self.items = []          # pairs: (value, minimum at this depth)

    def push(self, x):
        low = min(x, self.items[-1][1]) if self.items else x
        self.items.append((x, low))

    def pop(self):
        self.items.pop()

    def top(self):
        return self.items[-1][0]

    def get_min(self):
        return self.items[-1][1]`,
      javascript: md`
class MinStack {
  constructor() {
    this.items = [];
  }

  push(x) {
    const low = this.items.length ? Math.min(x, this.items[this.items.length - 1][1]) : x;
    this.items.push([x, low]);
  }

  pop() {
    this.items.pop();
  }

  top() {
    return this.items[this.items.length - 1][0];
  }

  getMin() {
    return this.items[this.items.length - 1][1];
  }
}`,
    },
    naive: {
      python: md`
class MinStack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        self.items.pop()

    def top(self):
        return self.items[-1]

    def get_min(self):
        low = self.items[0]
        for x in self.items:
            if x < low:
                low = x
        return low`,
      javascript: md`
class MinStack {
  constructor() {
    this.items = [];
  }

  push(x) {
    this.items.push(x);
  }

  pop() {
    this.items.pop();
  }

  top() {
    return this.items[this.items.length - 1];
  }

  getMin() {
    let low = this.items[0];
    for (const x of this.items) if (x < low) low = x;
    return low;
  }
}`,
    },
    complexity: { time: "O(1) per operation", space: "O(n)" },
    hints: [
      "When you pop, the minimum might change back to an older value, so a single 'current min' variable isn't enough.",
      "Store with each item the minimum of the stack at the moment it was pushed.",
    ],
  },
  {
    id: "algo-daily-temperatures",
    conceptId: "algo-stacks-queues",
    type: "function",
    languages: ALL,
    title: "Days until warmer",
    difficulty: 3,
    tags: ["monotonic stack", "classic"],
    prompt: md`For each day in ´temps´, return how many days you'd wait for a **warmer** temperature, or 0 if none comes. Timed: looking ahead from every day is O(n²) when temperatures fall for a long time.`,
    signature: { name: "daily_temperatures", params: [{ name: "temps", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[73, 74, 75, 71, 69, 72, 76, 73]], expected: [1, 1, 4, 2, 1, 1, 0, 0] },
      { args: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
      { args: [[30, 60, 90]], expected: [1, 1, 0] },
      { args: [[90, 80, 70]], expected: [0, 0, 0], hidden: true },
      { args: [[50, 50, 51]], expected: [2, 1, 0], hidden: true, note: "equal isn't warmer" },
    ],
    perf: linearPerf((n) => [Array.from({ length: n }, (_, i) => n - i)]),
    solutions: {
      python: md`
def daily_temperatures(temps):
    answer = [0] * len(temps)
    stack = []                       # indices of days still waiting, temps falling
    for i, t in enumerate(temps):
        while stack and temps[stack[-1]] < t:
            j = stack.pop()
            answer[j] = i - j
        stack.append(i)
    return answer`,
      javascript: md`
function dailyTemperatures(temps) {
  const answer = new Array(temps.length).fill(0);
  const stack = [];
  for (let i = 0; i < temps.length; i++) {
    while (stack.length && temps[stack[stack.length - 1]] < temps[i]) {
      const j = stack.pop();
      answer[j] = i - j;
    }
    stack.push(i);
  }
  return answer;
}`,
    },
    naive: {
      python: md`
def daily_temperatures(temps):
    answer = [0] * len(temps)
    for i in range(len(temps)):
        for j in range(i + 1, len(temps)):
            if temps[j] > temps[i]:
                answer[i] = j - i
                break
    return answer`,
      javascript: md`
function dailyTemperatures(temps) {
  const answer = new Array(temps.length).fill(0);
  for (let i = 0; i < temps.length; i++)
    for (let j = i + 1; j < temps.length; j++)
      if (temps[j] > temps[i]) {
        answer[i] = j - i;
        break;
      }
  return answer;
}`,
    },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: [
      "Keep a stack of days that haven't found a warmer day yet.",
      "When today is warmer than the day on top of the stack, today is that day's answer: pop it and repeat. Then push today.",
    ],
    explanation: md`The stack always holds days in falling temperature order: a **monotonic stack**. Each day is pushed once and popped at most once, so the total work is O(n) despite the inner while loop.`,
  },
  {
    id: "algo-eval-rpn",
    conceptId: "algo-stacks-queues",
    type: "function",
    languages: ALL,
    title: "Evaluate reverse Polish notation",
    difficulty: 2,
    tags: ["stack"],
    prompt: md`Evaluate an expression in reverse Polish notation, where each operator follows its two operands: ´["2", "1", "+", "3", "*"]´ means (2 + 1) × 3 = 9. Operators are ´+ - * /´; division truncates toward zero (−7 / 2 is −3).`,
    signature: { name: "eval_rpn", params: [{ name: "tokens", type: "str[]" }], returns: "int" },
    tests: [
      { args: [["2", "1", "+", "3", "*"]], expected: 9 },
      { args: [["4", "13", "5", "/", "+"]], expected: 6 },
      { args: [["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"]], expected: 22 },
      { args: [["7", "-2", "/"]], expected: -3, hidden: true, note: "truncate toward zero" },
      { args: [["42"]], expected: 42, hidden: true },
    ],
    solutions: {
      python: md`
def eval_rpn(tokens):
    stack = []
    for tok in tokens:
        if tok in {"+", "-", "*", "/"}:
            b = stack.pop()
            a = stack.pop()
            if tok == "+":
                stack.append(a + b)
            elif tok == "-":
                stack.append(a - b)
            elif tok == "*":
                stack.append(a * b)
            else:
                stack.append(int(a / b))
        else:
            stack.append(int(tok))
    return stack[0]`,
      javascript: md`
function evalRpn(tokens) {
  const stack = [];
  for (const tok of tokens) {
    if ("+-*/".includes(tok) && tok.length === 1) {
      const b = stack.pop(), a = stack.pop();
      if (tok === "+") stack.push(a + b);
      else if (tok === "-") stack.push(a - b);
      else if (tok === "*") stack.push(a * b);
      else stack.push(Math.trunc(a / b));
    } else stack.push(Number(tok));
  }
  return stack[0];
}`,
    },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: ["Numbers go on a stack.", "An operator pops two values. The first popped is the right operand."],
  },
  {
    id: "algo-queue-two-stacks",
    conceptId: "algo-stacks-queues",
    type: "class",
    languages: ALL,
    title: "Queue from two stacks",
    difficulty: 2,
    tags: ["stack", "queue", "design", "amortised"],
    prompt: md`Implement a first-in-first-out ´MyQueue´ with ´push(x)´, ´pop()´ (remove and return the front), ´peek()´ and ´empty()´, using only two stacks (lists where you only append and pop from the end). Each operation should be amortised O(1).`,
    className: "MyQueue",
    methods: ["push", "pop", "peek", "empty"],
    starter: {
      python: md`
class MyQueue:
    def __init__(self):
        self.inbox = []
        self.outbox = []

    def push(self, x):
        pass

    def pop(self):
        pass

    def peek(self):
        pass

    def empty(self):
        pass`,
      javascript: md`
class MyQueue {
  constructor() {
    this.inbox = [];
    this.outbox = [];
  }

  push(x) {
  }

  pop() {
  }

  peek() {
  }

  empty() {
  }
}`,
    },
    tests: [
      { ops: ["MyQueue", "push", "push", "peek", "pop", "empty"], args: [[], [1], [2], [], [], []], expected: [null, null, null, 1, 1, false] },
      { ops: ["MyQueue", "push", "pop", "push", "push", "pop", "peek", "empty", "pop", "empty"], args: [[], [5], [], [6], [7], [], [], [], [], []], expected: [null, null, 5, null, null, 6, 7, false, 7, true], hidden: true },
    ],
    solutions: {
      python: md`
class MyQueue:
    def __init__(self):
        self.inbox = []
        self.outbox = []

    def push(self, x):
        self.inbox.append(x)

    def _shift(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def pop(self):
        self._shift()
        return self.outbox.pop()

    def peek(self):
        self._shift()
        return self.outbox[-1]

    def empty(self):
        return not self.inbox and not self.outbox`,
      javascript: md`
class MyQueue {
  constructor() {
    this.inbox = [];
    this.outbox = [];
  }

  push(x) {
    this.inbox.push(x);
  }

  shift() {
    if (this.outbox.length === 0) while (this.inbox.length) this.outbox.push(this.inbox.pop());
  }

  pop() {
    this.shift();
    return this.outbox.pop();
  }

  peek() {
    this.shift();
    return this.outbox[this.outbox.length - 1];
  }

  empty() {
    return this.inbox.length === 0 && this.outbox.length === 0;
  }
}`,
    },
    complexity: { time: "amortised O(1)", space: "O(n)" },
    hints: [
      "Pouring one stack into another reverses the order, which turns last-in-first-out into first-in-first-out.",
      "Only pour inbox into outbox when outbox is empty. Each item is moved at most once.",
    ],
    explanation: md`One pop might move many items, but each item is moved from inbox to outbox only once in its life, so n operations cost O(n) in total: **amortised** O(1) each.`,
  },

  // ── Linked lists ──────────────────────────────────────────────────────
  {
    id: "algo-ll-predict",
    conceptId: "algo-linked-lists",
    type: "predict",
    title: "Rewire a pointer",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = Node(1, Node(2, Node(3)))
head.next = head.next.next
node = head
while node:
    print(node.val)
    node = node.next`,
    output: "1\n3",
    hints: ["head.next.next is the node holding 3.", "Pointing head.next at it skips the 2."],
  },
  {
    id: "algo-reverse-list",
    conceptId: "algo-linked-lists",
    type: "function",
    languages: ALL,
    title: "Reverse a linked list",
    difficulty: 2,
    tags: ["linked list", "classic"],
    prompt: md`Reverse the singly linked list starting at ´head´ and return the new head. Tests show lists as arrays: ´[1, 2, 3]´ is 1 → 2 → 3. Do it by re-pointing ´next´ fields, in O(1) extra space.`,
    signature: { name: "reverse_list", params: [{ name: "head", type: "ListNode" }], returns: "ListNode" },
    tests: [
      { args: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1] },
      { args: [[1, 2]], expected: [2, 1] },
      { args: [[]], expected: [] },
      { args: [[7]], expected: [7], hidden: true },
    ],
    solutions: {
      python: md`
def reverse_list(head):
    prev = None
    node = head
    while node:
        nxt = node.next
        node.next = prev
        prev = node
        node = nxt
    return prev`,
      javascript: md`
function reverseList(head) {
  let prev = null, node = head;
  while (node) {
    const next = node.next;
    node.next = prev;
    prev = node;
    node = next;
  }
  return prev;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: ["Walk the list keeping the previous node.", "Before re-pointing node.next to prev, save the original next, or you lose the rest of the list."],
  },
  {
    id: "algo-merge-two-lists",
    conceptId: "algo-linked-lists",
    type: "function",
    languages: ALL,
    title: "Merge two sorted linked lists",
    difficulty: 2,
    tags: ["linked list", "dummy head"],
    prompt: md`Merge two sorted linked lists into one sorted list by splicing their nodes together, and return its head.`,
    signature: { name: "merge_two_lists", params: [{ name: "l1", type: "ListNode" }, { name: "l2", type: "ListNode" }], returns: "ListNode" },
    tests: [
      { args: [[1, 2, 4], [1, 3, 4]], expected: [1, 1, 2, 3, 4, 4] },
      { args: [[], []], expected: [] },
      { args: [[], [0]], expected: [0] },
      { args: [[5], [1, 2, 3]], expected: [1, 2, 3, 5], hidden: true },
    ],
    solutions: {
      python: md`
def merge_two_lists(l1, l2):
    dummy = tail = ListNode()
    while l1 and l2:
        if l1.val <= l2.val:
            tail.next, l1 = l1, l1.next
        else:
            tail.next, l2 = l2, l2.next
        tail = tail.next
    tail.next = l1 or l2
    return dummy.next`,
      javascript: md`
function mergeTwoLists(l1, l2) {
  const dummy = new ListNode();
  let tail = dummy;
  while (l1 && l2) {
    if (l1.val <= l2.val) {
      tail.next = l1;
      l1 = l1.next;
    } else {
      tail.next = l2;
      l2 = l2.next;
    }
    tail = tail.next;
  }
  tail.next = l1 || l2;
  return dummy.next;
}`,
    },
    complexity: { time: "O(n + m)", space: "O(1)" },
    hints: ["Start with a dummy node so you never special-case the first node.", "Attach the smaller front node to the tail, advance that list, and finally attach whatever is left."],
  },
  {
    id: "algo-middle-node",
    conceptId: "algo-linked-lists",
    type: "function",
    languages: ALL,
    title: "Middle of a linked list",
    difficulty: 1,
    tags: ["linked list", "fast and slow pointers"],
    prompt: md`Return the middle node of the list (the second middle when there are two). The tests show the list from that node on. Do it in one pass, without counting first.`,
    signature: { name: "middle_node", params: [{ name: "head", type: "ListNode" }], returns: "ListNode" },
    tests: [
      { args: [[1, 2, 3, 4, 5]], expected: [3, 4, 5] },
      { args: [[1, 2, 3, 4, 5, 6]], expected: [4, 5, 6] },
      { args: [[1]], expected: [1] },
      { args: [[1, 2]], expected: [2], hidden: true },
    ],
    solutions: {
      python: md`
def middle_node(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow`,
      javascript: md`
function middleNode(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: ["Move one pointer one step and another two steps at a time.", "When the fast pointer reaches the end, the slow one is halfway."],
  },
  {
    id: "algo-remove-nth",
    conceptId: "algo-linked-lists",
    type: "function",
    languages: ALL,
    title: "Remove the nth node from the end",
    difficulty: 3,
    tags: ["linked list", "two pointers", "dummy head"],
    prompt: md`Remove the ´n´-th node counting from the **end** (n = 1 is the last node) and return the head. ´n´ is between 1 and the length. Try one pass with two pointers ´n´ apart.`,
    signature: { name: "remove_nth_from_end", params: [{ name: "head", type: "ListNode" }, { name: "n", type: "int" }], returns: "ListNode" },
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [1, 2, 3, 5] },
      { args: [[1], 1], expected: [] },
      { args: [[1, 2], 1], expected: [1] },
      { args: [[1, 2], 2], expected: [2], hidden: true, note: "removing the head" },
    ],
    solutions: {
      python: md`
def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)
    fast = slow = dummy
    for _ in range(n):
        fast = fast.next
    while fast.next:
        fast = fast.next
        slow = slow.next
    slow.next = slow.next.next
    return dummy.next`,
      javascript: md`
function removeNthFromEnd(head, n) {
  const dummy = new ListNode(0, head);
  let fast = dummy, slow = dummy;
  for (let i = 0; i < n; i++) fast = fast.next;
  while (fast.next) {
    fast = fast.next;
    slow = slow.next;
  }
  slow.next = slow.next.next;
  return dummy.next;
}`,
    },
    complexity: { time: "O(n)", space: "O(1)" },
    hints: [
      "Put a dummy node before head so removing the head is not a special case.",
      "Move fast n steps ahead; then move both until fast is at the last node. slow is now just before the node to remove.",
    ],
  },

  // ── Trees ─────────────────────────────────────────────────────────────
  {
    id: "algo-tree-predict",
    conceptId: "algo-trees",
    type: "predict",
    title: "Traversal orders",
    difficulty: 2,
    prompt: md`Predict the preorder (node, left, right) and inorder (left, node, right) traversals of this tree: 2 at the root, 1 on its left, 4 on its right, and 3 as the left child of 4.`,
    code: md`
class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def pre(n):
    return [n.val] + pre(n.left) + pre(n.right) if n else []

def ino(n):
    return ino(n.left) + [n.val] + ino(n.right) if n else []

root = Node(2, Node(1), Node(4, Node(3)))
print(pre(root))
print(ino(root))`,
    output: "[2, 1, 4, 3]\n[1, 2, 3, 4]",
    hints: ["Preorder visits a node before its subtrees.", "This is a binary search tree, so inorder comes out sorted."],
  },
  {
    id: "algo-max-depth",
    conceptId: "algo-trees",
    type: "function",
    languages: ALL,
    title: "Maximum depth",
    difficulty: 1,
    tags: ["tree", "recursion"],
    prompt: md`Return the number of nodes on the longest path from the root down to a leaf. Trees are written in level order with ´null´ for missing children: ´[3, 9, 20, null, null, 15, 7]´ has 3 at the root, 9 and 20 below it, and 15 and 7 under 20.`,
    signature: { name: "max_depth", params: [{ name: "root", type: "TreeNode" }], returns: "int" },
    tests: [
      { args: [[3, 9, 20, null, null, 15, 7]], expected: 3 },
      { args: [[1, null, 2]], expected: 2 },
      { args: [[]], expected: 0, note: "empty tree" },
      { args: [[1, 2, null, 3, null, 4]], expected: 4, hidden: true },
    ],
    solutions: {
      python: md`
def max_depth(root):
    if root is None:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))`,
      javascript: md`
function maxDepth(root) {
  if (!root) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}`,
    },
    complexity: { time: "O(n)", space: "O(height)" },
    hints: ["An empty tree has depth 0.", "Otherwise it's 1 + the larger depth of the two subtrees."],
  },
  {
    id: "algo-invert-tree",
    conceptId: "algo-trees",
    type: "function",
    languages: ALL,
    title: "Invert a binary tree",
    difficulty: 1,
    tags: ["tree", "recursion"],
    prompt: md`Mirror the tree: swap the left and right child of every node. Return the root.`,
    signature: { name: "invert_tree", params: [{ name: "root", type: "TreeNode" }], returns: "TreeNode" },
    tests: [
      { args: [[4, 2, 7, 1, 3, 6, 9]], expected: [4, 7, 2, 9, 6, 3, 1] },
      { args: [[2, 1, 3]], expected: [2, 3, 1] },
      { args: [[]], expected: [] },
      { args: [[1, 2]], expected: [1, null, 2], hidden: true },
    ],
    solutions: {
      python: md`
def invert_tree(root):
    if root:
        root.left, root.right = invert_tree(root.right), invert_tree(root.left)
    return root`,
      javascript: md`
function invertTree(root) {
  if (root) [root.left, root.right] = [invertTree(root.right), invertTree(root.left)];
  return root;
}`,
    },
    complexity: { time: "O(n)", space: "O(height)" },
    hints: ["Do it for the root, then let recursion do it for each subtree."],
  },
  {
    id: "algo-level-order",
    conceptId: "algo-trees",
    type: "function",
    languages: ALL,
    title: "Level order traversal",
    difficulty: 2,
    tags: ["tree", "BFS", "queue"],
    prompt: md`Return the values level by level, left to right: ´[[3], [9, 20], [15, 7]]´.`,
    signature: { name: "level_order", params: [{ name: "root", type: "TreeNode" }], returns: "int[][]" },
    tests: [
      { args: [[3, 9, 20, null, null, 15, 7]], expected: [[3], [9, 20], [15, 7]] },
      { args: [[1]], expected: [[1]] },
      { args: [[]], expected: [] },
      { args: [[1, 2, 3, 4, null, null, 5]], expected: [[1], [2, 3], [4, 5]], hidden: true },
    ],
    solutions: {
      python: md`
from collections import deque

def level_order(root):
    if root is None:
        return []
    levels = []
    queue = deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        levels.append(level)
    return levels`,
      javascript: md`
function levelOrder(root) {
  if (!root) return [];
  const levels = [];
  let current = [root];
  while (current.length) {
    levels.push(current.map((n) => n.val));
    const next = [];
    for (const n of current) {
      if (n.left) next.push(n.left);
      if (n.right) next.push(n.right);
    }
    current = next;
  }
  return levels;
}`,
    },
    complexity: { time: "O(n)", space: "O(width)" },
    hints: ["Use a queue (breadth-first search).", "At the start of each level, the queue holds exactly that level: process len(queue) nodes, adding their children."],
  },
  {
    id: "algo-validate-bst",
    conceptId: "algo-trees",
    type: "function",
    languages: ALL,
    title: "Validate a binary search tree",
    difficulty: 3,
    tags: ["tree", "BST", "recursion"],
    prompt: md`Return true if the tree is a valid binary search tree: every value in a node's left subtree is **strictly** smaller than the node, and every value in its right subtree strictly larger. Checking only each node's direct children isn't enough.`,
    signature: { name: "is_valid_bst", params: [{ name: "root", type: "TreeNode" }], returns: "bool" },
    tests: [
      { args: [[2, 1, 3]], expected: true },
      { args: [[5, 1, 4, null, null, 3, 6]], expected: false },
      { args: [[5, 4, 6, null, null, 3, 7]], expected: false, hidden: true, note: "3 is below 5's right side" },
      { args: [[2, 2, 2]], expected: false, hidden: true, note: "strict" },
      { args: [[]], expected: true, hidden: true },
    ],
    solutions: {
      python: md`
def is_valid_bst(root):
    def ok(node, low, high):
        if node is None:
            return True
        if not (low < node.val < high):
            return False
        return ok(node.left, low, node.val) and ok(node.right, node.val, high)

    return ok(root, float("-inf"), float("inf"))`,
      javascript: md`
function isValidBst(root) {
  const ok = (node, low, high) => {
    if (!node) return true;
    if (!(low < node.val && node.val < high)) return false;
    return ok(node.left, low, node.val) && ok(node.right, node.val, high);
  };
  return ok(root, -Infinity, Infinity);
}`,
    },
    complexity: { time: "O(n)", space: "O(height)" },
    hints: [
      "Every node must lie in a range set by all its ancestors, not just its parent.",
      "Recurse with (low, high) bounds: going left, the node's value becomes the new high; going right, the new low.",
    ],
  },
  {
    id: "algo-path-sum",
    conceptId: "algo-trees",
    type: "function",
    languages: ALL,
    title: "Root-to-leaf path sum",
    difficulty: 2,
    tags: ["tree", "DFS"],
    prompt: md`Return true if some path from the root down to a **leaf** (a node with no children) has values adding up to ´target´.`,
    signature: { name: "has_path_sum", params: [{ name: "root", type: "TreeNode" }, { name: "target", type: "int" }], returns: "bool" },
    tests: [
      { args: [[5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1], 22], expected: true },
      { args: [[1, 2, 3], 5], expected: false },
      { args: [[], 0], expected: false, note: "no paths at all" },
      { args: [[1, 2], 1], expected: false, hidden: true, note: "1 alone isn't a leaf" },
      { args: [[-2, null, -3], -5], expected: true, hidden: true },
    ],
    solutions: {
      python: md`
def has_path_sum(root, target):
    if root is None:
        return False
    remaining = target - root.val
    if root.left is None and root.right is None:
        return remaining == 0
    return has_path_sum(root.left, remaining) or has_path_sum(root.right, remaining)`,
      javascript: md`
function hasPathSum(root, target) {
  if (!root) return false;
  const remaining = target - root.val;
  if (!root.left && !root.right) return remaining === 0;
  return hasPathSum(root.left, remaining) || hasPathSum(root.right, remaining);
}`,
    },
    complexity: { time: "O(n)", space: "O(height)" },
    hints: ["Subtract the node's value from the target as you go down.", "Only check for zero at a leaf."],
  },
  {
    id: "algo-lca-bst",
    conceptId: "algo-trees",
    type: "function",
    languages: ALL,
    title: "Lowest common ancestor in a BST",
    difficulty: 2,
    tags: ["BST"],
    prompt: md`In a binary search tree, return the **value** of the lowest node that has both ´p´ and ´q´ (values present in the tree) as descendants; a node counts as its own descendant. Use the ordering: O(height).`,
    signature: { name: "lowest_common_ancestor", params: [{ name: "root", type: "TreeNode" }, { name: "p", type: "int" }, { name: "q", type: "int" }], returns: "int" },
    tests: [
      { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 8], expected: 6 },
      { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 4], expected: 2, note: "a node is its own ancestor" },
      { args: [[2, 1], 2, 1], expected: 2, hidden: true },
      { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 3, 5], expected: 4, hidden: true },
    ],
    solutions: {
      python: md`
def lowest_common_ancestor(root, p, q):
    node = root
    while node:
        if p < node.val and q < node.val:
            node = node.left
        elif p > node.val and q > node.val:
            node = node.right
        else:
            return node.val`,
      javascript: md`
function lowestCommonAncestor(root, p, q) {
  let node = root;
  while (node) {
    if (p < node.val && q < node.val) node = node.left;
    else if (p > node.val && q > node.val) node = node.right;
    else return node.val;
  }
}`,
    },
    complexity: { time: "O(height)", space: "O(1)" },
    hints: ["If both values are smaller than the node, the answer is in the left subtree; both larger, the right.", "Otherwise they split here (or one of them is here): this node is the answer."],
  },

  // ── Graphs ────────────────────────────────────────────────────────────
  {
    id: "algo-graph-predict",
    conceptId: "algo-graphs",
    type: "predict",
    title: "Breadth-first order",
    difficulty: 2,
    prompt: md`Predict the order in which breadth-first search visits the nodes.`,
    code: md`
from collections import deque

graph = {"A": ["B", "C"], "B": ["D"], "C": ["D", "E"], "D": [], "E": []}
seen = {"A"}
queue = deque(["A"])
order = []
while queue:
    node = queue.popleft()
    order.append(node)
    for nxt in graph[node]:
        if nxt not in seen:
            seen.add(nxt)
            queue.append(nxt)
print(order)`,
    output: "['A', 'B', 'C', 'D', 'E']",
    hints: ["BFS finishes everything one step from A before anything two steps away.", "D is reached from B first and is marked seen, so C doesn't add it again."],
  },
  {
    id: "algo-num-islands",
    conceptId: "algo-graphs",
    type: "function",
    languages: ALL,
    title: "Number of islands",
    difficulty: 3,
    tags: ["grid", "DFS", "BFS", "classic"],
    prompt: md`´grid´ is a map of ´"1"´ (land) and ´"0"´ (water). An island is land connected up, down, left or right (not diagonally). Return the number of islands.`,
    signature: { name: "num_islands", params: [{ name: "grid", type: "str[][]" }], returns: "int" },
    tests: [
      { args: [[["1", "1", "1", "1", "0"], ["1", "1", "0", "1", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "0", "0", "0"]]], expected: 1 },
      { args: [[["1", "1", "0", "0", "0"], ["1", "1", "0", "0", "0"], ["0", "0", "1", "0", "0"], ["0", "0", "0", "1", "1"]]], expected: 3 },
      { args: [[["0"]]], expected: 0, hidden: true },
      { args: [[["1", "0", "1"], ["0", "1", "0"], ["1", "0", "1"]]], expected: 5, hidden: true, note: "diagonals don't connect" },
    ],
    solutions: {
      python: md`
def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != "1":
                continue
            count += 1
            stack = [(r, c)]
            grid[r][c] = "0"                 # mark visited
            while stack:
                i, j = stack.pop()
                for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a, b = i + di, j + dj
                    if 0 <= a < rows and 0 <= b < cols and grid[a][b] == "1":
                        grid[a][b] = "0"
                        stack.append((a, b))
    return count`,
      javascript: md`
function numIslands(grid) {
  const rows = grid.length, cols = grid[0].length;
  let count = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== "1") continue;
      count++;
      grid[r][c] = "0";
      const stack = [[r, c]];
      while (stack.length) {
        const [i, j] = stack.pop();
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b = j + dj;
          if (a >= 0 && a < rows && b >= 0 && b < cols && grid[a][b] === "1") {
            grid[a][b] = "0";
            stack.push([a, b]);
          }
        }
      }
    }
  return count;
}`,
    },
    complexity: { time: "O(rows × cols)", space: "O(rows × cols)" },
    hints: [
      "Scan every cell. Each unvisited land cell starts a new island.",
      "From it, flood the whole island (DFS with a stack or BFS with a queue), marking cells visited so they're never counted again.",
    ],
  },
  {
    id: "algo-flood-fill",
    conceptId: "algo-graphs",
    type: "function",
    languages: ALL,
    title: "Flood fill",
    difficulty: 1,
    tags: ["grid", "DFS"],
    prompt: md`Starting from pixel ´(sr, sc)´, change it and every pixel connected to it (up, down, left, right) **with the same original colour** to ´color´, like a paint bucket. Return the image.`,
    signature: { name: "flood_fill", params: [{ name: "image", type: "int[][]" }, { name: "sr", type: "int" }, { name: "sc", type: "int" }, { name: "color", type: "int" }], returns: "int[][]" },
    tests: [
      { args: [[[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2], expected: [[2, 2, 2], [2, 2, 0], [2, 0, 1]] },
      { args: [[[0, 0, 0], [0, 0, 0]], 0, 0, 0], expected: [[0, 0, 0], [0, 0, 0]], note: "same colour: nothing to do" },
      { args: [[[0, 0, 0], [0, 1, 1]], 1, 1, 1], expected: [[0, 0, 0], [0, 1, 1]], hidden: true },
    ],
    solutions: {
      python: md`
def flood_fill(image, sr, sc, color):
    old = image[sr][sc]
    if old == color:
        return image
    stack = [(sr, sc)]
    while stack:
        r, c = stack.pop()
        if 0 <= r < len(image) and 0 <= c < len(image[0]) and image[r][c] == old:
            image[r][c] = color
            stack.extend([(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)])
    return image`,
      javascript: md`
function floodFill(image, sr, sc, color) {
  const old = image[sr][sc];
  if (old === color) return image;
  const stack = [[sr, sc]];
  while (stack.length) {
    const [r, c] = stack.pop();
    if (r >= 0 && r < image.length && c >= 0 && c < image[0].length && image[r][c] === old) {
      image[r][c] = color;
      stack.push([r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]);
    }
  }
  return image;
}`,
    },
    complexity: { time: "O(pixels)", space: "O(pixels)" },
    hints: ["Remember the starting pixel's original colour.", "If it already equals the new colour, return immediately; otherwise you'd revisit cells forever."],
  },
  {
    id: "algo-course-schedule",
    conceptId: "algo-graphs",
    type: "function",
    languages: ALL,
    title: "Course schedule",
    difficulty: 4,
    tags: ["graph", "topological sort", "cycle detection"],
    prompt: md`There are ´num_courses´ courses numbered from 0. Each pair ´[a, b]´ in ´prerequisites´ means you must take ´b´ before ´a´. Return true if all courses can be finished, that is, if the prerequisites contain no cycle.`,
    signature: { name: "can_finish", params: [{ name: "num_courses", type: "int" }, { name: "prerequisites", type: "int[][]" }], returns: "bool" },
    tests: [
      { args: [2, [[1, 0]]], expected: true },
      { args: [2, [[1, 0], [0, 1]]], expected: false },
      { args: [1, []], expected: true, hidden: true },
      { args: [3, [[1, 0], [2, 1], [0, 2]]], expected: false, hidden: true, note: "a longer cycle" },
      { args: [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], expected: true, hidden: true },
    ],
    solutions: {
      python: md`
from collections import deque

def can_finish(num_courses, prerequisites):
    after = [[] for _ in range(num_courses)]
    needs = [0] * num_courses
    for a, b in prerequisites:
        after[b].append(a)
        needs[a] += 1
    ready = deque(c for c in range(num_courses) if needs[c] == 0)
    taken = 0
    while ready:
        c = ready.popleft()
        taken += 1
        for nxt in after[c]:
            needs[nxt] -= 1
            if needs[nxt] == 0:
                ready.append(nxt)
    return taken == num_courses`,
      javascript: md`
function canFinish(numCourses, prerequisites) {
  const after = Array.from({ length: numCourses }, () => []);
  const needs = new Array(numCourses).fill(0);
  for (const [a, b] of prerequisites) {
    after[b].push(a);
    needs[a]++;
  }
  const ready = [];
  for (let c = 0; c < numCourses; c++) if (needs[c] === 0) ready.push(c);
  let taken = 0;
  while (ready.length) {
    const c = ready.pop();
    taken++;
    for (const next of after[c]) if (--needs[next] === 0) ready.push(next);
  }
  return taken === numCourses;
}`,
    },
    complexity: { time: "O(V + E)", space: "O(V + E)" },
    hints: [
      "Build an adjacency list and count, for each course, how many prerequisites it still needs.",
      "Repeatedly take a course that needs nothing (Kahn's algorithm). If you can take all of them, there's no cycle.",
    ],
    explanation: md`Kahn's algorithm produces a **topological order**. Courses on a cycle never reach zero remaining prerequisites, so they're never taken and the count falls short. A depth-first search that detects a 'back edge' to a node still on the current path works too.`,
  },
  {
    id: "algo-shortest-path-grid",
    conceptId: "algo-graphs",
    type: "function",
    languages: ALL,
    title: "Shortest path in a binary grid",
    difficulty: 3,
    tags: ["BFS", "grid", "shortest path"],
    prompt: md`In an n × n grid of 0 (open) and 1 (blocked), return the number of cells on the shortest path from the top-left to the bottom-right cell, moving in any of the **8** directions through open cells. Return -1 if there's no path.`,
    signature: { name: "shortest_path_binary_matrix", params: [{ name: "grid", type: "int[][]" }], returns: "int" },
    tests: [
      { args: [[[0, 1], [1, 0]]], expected: 2 },
      { args: [[[0, 0, 0], [1, 1, 0], [1, 1, 0]]], expected: 4 },
      { args: [[[1, 0, 0], [1, 1, 0], [1, 1, 0]]], expected: -1, note: "start is blocked" },
      { args: [[[0]]], expected: 1, hidden: true },
      { args: [[[0, 0, 1], [1, 1, 1], [1, 0, 0]]], expected: -1, hidden: true },
    ],
    solutions: {
      python: md`
from collections import deque

def shortest_path_binary_matrix(grid):
    n = len(grid)
    if grid[0][0] or grid[n - 1][n - 1]:
        return -1
    dist = {(0, 0): 1}
    queue = deque([(0, 0)])
    while queue:
        r, c = queue.popleft()
        if (r, c) == (n - 1, n - 1):
            return dist[(r, c)]
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                a, b = r + dr, c + dc
                if 0 <= a < n and 0 <= b < n and grid[a][b] == 0 and (a, b) not in dist:
                    dist[(a, b)] = dist[(r, c)] + 1
                    queue.append((a, b))
    return -1`,
      javascript: md`
function shortestPathBinaryMatrix(grid) {
  const n = grid.length;
  if (grid[0][0] || grid[n - 1][n - 1]) return -1;
  const dist = grid.map((row) => row.map(() => 0));
  dist[0][0] = 1;
  const queue = [[0, 0]];
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head];
    if (r === n - 1 && c === n - 1) return dist[r][c];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const a = r + dr, b = c + dc;
        if (a >= 0 && a < n && b >= 0 && b < n && grid[a][b] === 0 && dist[a][b] === 0) {
          dist[a][b] = dist[r][c] + 1;
          queue.push([a, b]);
        }
      }
  }
  return -1;
}`,
    },
    complexity: { time: "O(n²)", space: "O(n²)" },
    hints: [
      "Breadth-first search finds shortest paths when every step costs the same.",
      "Record each cell's distance when you first add it to the queue; never add a cell twice.",
    ],
  },
  {
    id: "algo-count-components",
    conceptId: "algo-graphs",
    type: "function",
    languages: ALL,
    title: "Connected components",
    difficulty: 2,
    tags: ["graph", "union-find", "DFS"],
    prompt: md`A graph has ´n´ nodes numbered from 0 and undirected ´edges´. Return the number of connected components.`,
    signature: { name: "count_components", params: [{ name: "n", type: "int" }, { name: "edges", type: "int[][]" }], returns: "int" },
    tests: [
      { args: [5, [[0, 1], [1, 2], [3, 4]]], expected: 2 },
      { args: [5, [[0, 1], [1, 2], [2, 3], [3, 4]]], expected: 1 },
      { args: [3, []], expected: 3, hidden: true },
      { args: [4, [[0, 1], [2, 3], [1, 0]]], expected: 2, hidden: true },
    ],
    solutions: {
      python: md`
def count_components(n, edges):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]    # path halving
            x = parent[x]
        return x

    components = n
    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            components -= 1
    return components`,
      javascript: md`
function countComponents(n, edges) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  let components = n;
  for (const [a, b] of edges) {
    const ra = find(a), rb = find(b);
    if (ra !== rb) {
      parent[ra] = rb;
      components--;
    }
  }
  return components;
}`,
    },
    complexity: { time: "O(E α(n)) with union-find", space: "O(n)" },
    hints: ["Start with n separate components.", "Each edge that joins two different components reduces the count by one. Union-find tracks which component each node is in."],
  },

  // ── Heaps ─────────────────────────────────────────────────────────────
  {
    id: "algo-heap-predict",
    conceptId: "algo-heaps",
    type: "predict",
    title: "What heapq keeps at the front",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
import heapq

heap = []
for x in [5, 1, 8, 3]:
    heapq.heappush(heap, x)
print(heap[0])
print(heapq.heappop(heap), heapq.heappop(heap))
heapq.heappush(heap, 2)
print(heap[0], len(heap))`,
    output: "1\n1 3\n2 3",
    hints: ["heap[0] is always the smallest item.", "After popping 1 and 3, the heap holds 5 and 8; then 2 is pushed."],
  },
  {
    id: "algo-kth-largest",
    conceptId: "algo-heaps",
    type: "function",
    languages: ALL,
    title: "Kth largest element",
    difficulty: 2,
    tags: ["heap", "classic"],
    prompt: md`Return the ´k´-th largest value in ´nums´ (counting duplicates: in ´[3, 2, 3]´ the 2nd largest is 3). Timed with ´k´ about n/2: removing the maximum k times is O(n·k). A heap of size k gives O(n log k); sorting (O(n log n)) also passes.`,
    signature: { name: "find_kth_largest", params: [{ name: "nums", type: "int[]" }, { name: "k", type: "int" }], returns: "int" },
    tests: [
      { args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 },
      { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4 },
      { args: [[1], 1], expected: 1 },
      { args: [[-1, -1], 2], expected: -1, hidden: true },
    ],
    perf: linearPerf((n, rng) => [randInts(n, rng, -10000, 10000), Math.floor(n / 2)], "O(n log k)", 250),
    solutions: {
      python: md`
import heapq

def find_kth_largest(nums, k):
    heap = []                        # the k largest so far; heap[0] is the smallest of them
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0]`,
      javascript: md`
function findKthLargest(nums, k) {
  // JavaScript has no built-in heap; sorting is O(n log n) and fine here.
  return [...nums].sort((a, b) => b - a)[k - 1];
}`,
    },
    naive: {
      python: md`
def find_kth_largest(nums, k):
    nums = list(nums)
    for _ in range(k - 1):
        best = 0
        for i in range(1, len(nums)):
            if nums[i] > nums[best]:
                best = i
        nums.pop(best)
    return max(nums)`,
      javascript: md`
function findKthLargest(nums, k) {
  nums = [...nums];
  for (let t = 0; t < k - 1; t++) {
    let best = 0;
    for (let i = 1; i < nums.length; i++) if (nums[i] > nums[best]) best = i;
    nums.splice(best, 1);
  }
  return Math.max(...nums);
}`,
    },
    complexity: { time: "O(n log k)", space: "O(k)" },
    hints: ["Keep only the k largest values seen so far, in a min-heap.", "When the heap grows past k, pop its smallest. At the end, the smallest of the k largest is the answer: heap[0]."],
  },
  {
    id: "algo-k-closest",
    conceptId: "algo-heaps",
    type: "function",
    languages: ALL,
    title: "K closest points to the origin",
    difficulty: 2,
    tags: ["heap", "sorting"],
    prompt: md`Return the ´k´ points closest to ´(0, 0)´ (straight-line distance), in any order. The answer is unique in every test.`,
    signature: { name: "k_closest", params: [{ name: "points", type: "int[][]" }, { name: "k", type: "int" }], returns: "int[][]" },
    compare: { mode: "unordered" },
    tests: [
      { args: [[[1, 3], [-2, 2]], 1], expected: [[-2, 2]] },
      { args: [[[3, 3], [5, -1], [-2, 4]], 2], expected: [[3, 3], [-2, 4]] },
      { args: [[[0, 1], [1, 0]], 2], expected: [[0, 1], [1, 0]], hidden: true },
      { args: [[[1, 1], [2, 2], [3, 3]], 1], expected: [[1, 1]], hidden: true },
    ],
    solutions: {
      python: md`
import heapq

def k_closest(points, k):
    return heapq.nsmallest(k, points, key=lambda p: p[0] * p[0] + p[1] * p[1])`,
      javascript: md`
function kClosest(points, k) {
  const d = (p) => p[0] * p[0] + p[1] * p[1];
  return [...points].sort((a, b) => d(a) - d(b)).slice(0, k);
}`,
    },
    complexity: { time: "O(n log k) with a heap", space: "O(k)" },
    hints: ["Compare squared distances: no square root needed.", "heapq.nsmallest(k, points, key=...) keeps a heap of size k for you."],
  },
  {
    id: "algo-top-k-frequent",
    conceptId: "algo-heaps",
    type: "function",
    languages: ALL,
    title: "Top k frequent elements",
    difficulty: 2,
    tags: ["heap", "hash map", "bucket sort"],
    prompt: md`Return the ´k´ most frequent values in ´nums´, in any order. The answer is unique.`,
    signature: { name: "top_k_frequent", params: [{ name: "nums", type: "int[]" }, { name: "k", type: "int" }], returns: "int[]" },
    compare: { mode: "unordered" },
    tests: [
      { args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2] },
      { args: [[1], 1], expected: [1] },
      { args: [[4, 4, 4, 5, 5, 6, 6, 6, 6], 2], expected: [6, 4], hidden: true },
    ],
    solutions: {
      python: md`
from collections import Counter

def top_k_frequent(nums, k):
    return [x for x, _ in Counter(nums).most_common(k)]`,
      javascript: md`
function topKFrequent(nums, k) {
  const counts = new Map();
  for (const x of nums) counts.set(x, (counts.get(x) || 0) + 1);
  // Bucket by count: bucket[c] holds values seen c times. O(n).
  const buckets = Array.from({ length: nums.length + 1 }, () => []);
  for (const [x, c] of counts) buckets[c].push(x);
  const out = [];
  for (let c = nums.length; c > 0 && out.length < k; c--) out.push(...buckets[c]);
  return out.slice(0, k);
}`,
    },
    complexity: { time: "O(n log k) with a heap, O(n) with buckets", space: "O(n)" },
    hints: ["Count first.", "Then pick the k largest counts: a heap (Counter.most_common does this) or buckets indexed by count."],
  },
  {
    id: "algo-merge-k-lists",
    conceptId: "algo-heaps",
    type: "function",
    languages: ALL,
    title: "Merge k sorted lists",
    difficulty: 4,
    tags: ["heap", "linked list", "divide and conquer", "classic"],
    prompt: md`Merge ´k´ sorted linked lists into one sorted linked list. With N nodes in total, aim for O(N log k): a heap holding the current front of each list, or merging the lists in pairs.`,
    signature: { name: "merge_k_lists", params: [{ name: "lists", type: "ListNode[]" }], returns: "ListNode" },
    tests: [
      { args: [[[1, 4, 5], [1, 3, 4], [2, 6]]], expected: [1, 1, 2, 3, 4, 4, 5, 6] },
      { args: [[]], expected: [] },
      { args: [[[]]], expected: [] },
      { args: [[[2], [], [1]]], expected: [1, 2], hidden: true },
    ],
    solutions: {
      python: md`
import heapq

def merge_k_lists(lists):
    heap = [(node.val, i, node) for i, node in enumerate(lists) if node]
    heapq.heapify(heap)
    dummy = tail = ListNode()
    while heap:
        _, i, node = heapq.heappop(heap)
        tail.next = tail = node
        if node.next:
            heapq.heappush(heap, (node.next.val, i, node.next))
    return dummy.next`,
      javascript: md`
function mergeKLists(lists) {
  const merge = (a, b) => {
    const dummy = new ListNode();
    let tail = dummy;
    while (a && b) {
      if (a.val <= b.val) { tail.next = a; a = a.next; }
      else { tail.next = b; b = b.next; }
      tail = tail.next;
    }
    tail.next = a || b;
    return dummy.next;
  };
  if (lists.length === 0) return null;
  // Merge in pairs: log k rounds, each touching every node once.
  while (lists.length > 1) {
    const next = [];
    for (let i = 0; i < lists.length; i += 2) next.push(merge(lists[i], lists[i + 1] || null));
    lists = next;
  }
  return lists[0];
}`,
    },
    complexity: { time: "O(N log k)", space: "O(k)" },
    hints: [
      "Only the k front nodes can be the next smallest.",
      "Push (value, list index, node) for each front into a min-heap; pop the smallest, attach it, push its successor. The index breaks ties so nodes are never compared.",
    ],
  },
  {
    id: "algo-median-finder",
    conceptId: "algo-heaps",
    type: "class",
    languages: ALL,
    title: "Running median",
    difficulty: 5,
    tags: ["heap", "design", "two heaps"],
    prompt: md`Design ´MedianFinder´ with ´add_num(x)´ and ´find_median()´ (´addNum´ and ´findMedian´ in JavaScript), which returns the median of all numbers added so far (the mean of the two middle values when the count is even). In Python, aim for O(log n) per add with two heaps.`,
    className: "MedianFinder",
    methods: ["add_num", "find_median"],
    starter: {
      python: md`
import heapq

class MedianFinder:
    def __init__(self):
        pass

    def add_num(self, x):
        pass

    def find_median(self):
        pass`,
      javascript: md`
class MedianFinder {
  constructor() {
  }

  addNum(x) {
  }

  findMedian() {
  }
}`,
    },
    tests: [
      { ops: ["MedianFinder", "add_num", "add_num", "find_median", "add_num", "find_median"], args: [[], [1], [2], [], [3], []], expected: [null, null, null, 1.5, null, 2] },
      {
        ops: ["MedianFinder", "add_num", "find_median", "add_num", "find_median", "add_num", "find_median", "add_num", "find_median"],
        args: [[], [5], [], [-1], [], [10], [], [3], []],
        expected: [null, null, 5, null, 2, null, 5, null, 4],
        hidden: true,
      },
    ],
    solutions: {
      python: md`
import heapq

class MedianFinder:
    def __init__(self):
        self.low = []    # max-heap (negated values): the smaller half
        self.high = []   # min-heap: the larger half

    def add_num(self, x):
        heapq.heappush(self.low, -x)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def find_median(self):
        if len(self.low) > len(self.high):
            return float(-self.low[0])
        return (-self.low[0] + self.high[0]) / 2`,
      javascript: md`
class MedianFinder {
  constructor() {
    this.sorted = [];
  }

  // No built-in heap in JavaScript: keep a sorted array, inserting with binary search.
  addNum(x) {
    let lo = 0, hi = this.sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.sorted[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    this.sorted.splice(lo, 0, x);
  }

  findMedian() {
    const s = this.sorted, n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }
}`,
    },
    complexity: { time: "O(log n) add, O(1) median (two heaps)", space: "O(n)" },
    hints: [
      "Split the numbers into a lower half and an upper half. The median only depends on the largest of the lower half and the smallest of the upper half.",
      "Keep the lower half in a max-heap (push negated values with heapq) and the upper half in a min-heap; rebalance so the lower half has the same size or one more.",
    ],
  },
  {
    id: "algo-last-stone",
    conceptId: "algo-heaps",
    type: "function",
    languages: ALL,
    title: "Last stone weight",
    difficulty: 1,
    tags: ["heap", "simulation"],
    prompt: md`Repeatedly smash the two heaviest stones together. If they weigh the same both are destroyed; otherwise the lighter one is destroyed and the heavier loses the lighter one's weight. Return the weight of the last stone, or 0 if none is left.`,
    signature: { name: "last_stone_weight", params: [{ name: "stones", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[2, 7, 4, 1, 8, 1]], expected: 1 },
      { args: [[1]], expected: 1 },
      { args: [[2, 2]], expected: 0, hidden: true },
      { args: [[10, 4, 2, 10]], expected: 2, hidden: true },
    ],
    solutions: {
      python: md`
import heapq

def last_stone_weight(stones):
    heap = [-s for s in stones]      # negate: heapq is a min-heap
    heapq.heapify(heap)
    while len(heap) > 1:
        a = -heapq.heappop(heap)
        b = -heapq.heappop(heap)
        if a != b:
            heapq.heappush(heap, -(a - b))
    return -heap[0] if heap else 0`,
      javascript: md`
function lastStoneWeight(stones) {
  const s = [...stones];
  while (s.length > 1) {
    s.sort((a, b) => a - b);
    const a = s.pop(), b = s.pop();
    if (a !== b) s.push(a - b);
  }
  return s.length ? s[0] : 0;
}`,
    },
    complexity: { time: "O(n log n)", space: "O(n)" },
    hints: ["You always need the two largest: a max-heap.", "Python's heapq is a min-heap, so store negated weights."],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "algo-sorting",
    language: "python",
    minutes: 45,
    objective: "Understand how merge sort works, partition in place, and use custom sort keys.",
    stages: [
      {
        kind: "read",
        title: "Why O(n log n)",
        body: md`
Simple sorts (insertion, selection, bubble) compare items pairwise and take **O(n²)**. **Merge sort** splits the list in half, sorts each half recursively, then **merges** the two sorted halves in one linear pass. There are log₂ n levels of halving and each level does O(n) merging: **O(n log n)**.

´´´python
def merge(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i]); i += 1
        else:
            out.append(b[j]); j += 1
    return out + a[i:] + b[j:]

def merge_sort(xs, depth=0):
    print("  " * depth + str(xs))
    if len(xs) <= 1:
        return xs
    mid = len(xs) // 2
    return merge(merge_sort(xs[:mid], depth + 1), merge_sort(xs[mid:], depth + 1))

print(merge_sort([5, 2, 9, 1, 7, 3]))
´´´

In practice you call ´sorted´ (Python's Timsort, O(n log n), stable). But the merge step and the **partition** step (used by quicksort) solve many problems on their own.`,
      },
      { kind: "exercise", title: "The merge step", exerciseId: "algo-merge-sorted" },
      { kind: "exercise", title: "The whole sort", exerciseId: "algo-merge-sort" },
      {
        kind: "read",
        title: "Sorting with keys",
        body: md`
´sorted(items, key=f)´ sorts by ´f(item)´. A tuple key sorts by its first element, then the second to break ties. Negate a number to sort it descending inside a tuple.

´´´python
people = [("Ana", 31), ("Bo", 25), ("Cy", 31), ("Di", 22)]
print(sorted(people, key=lambda p: p[1]))
print(sorted(people, key=lambda p: (-p[1], p[0])))
´´´

Sorting first often makes a hard problem easy: duplicates become neighbours, intervals line up, two pointers become possible.`,
        question: {
          type: "choice",
          prompt: "Which key sorts words by length, longest first, and alphabetically among equal lengths?",
          options: ["key=lambda w: (-len(w), w)", "key=lambda w: (len(w), w), reverse=True", "key=len", "key=lambda w: (w, -len(w))"],
          explanation: "reverse=True would also reverse the alphabetical tie-break; negating only the length keeps ties A to Z.",
        },
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-sort-predict" },
      { kind: "exercise", title: "Custom order", exerciseId: "algo-frequency-sort" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain why merge sort takes O(n log n) time.`,
        keyIdeas: ["The list is halved repeatedly: about log₂ n levels", "Merging all the pieces on one level costs O(n) in total", "log n levels × O(n) each = O(n log n)"],
        modelAnswer: md`Halving n items repeatedly takes about log₂ n levels before pieces have one item. At each level, the merges together touch every item once, which is O(n). So the total is O(n) per level times log n levels.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-sort-colors"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-stacks-queues",
    language: "python",
    minutes: 40,
    objective: "Use stacks for matching and 'most recent' problems, queues for order of arrival, and the monotonic stack for next-greater questions.",
    stages: [
      {
        kind: "read",
        title: "Stacks and queues",
        body: md`
A **stack** is last-in-first-out: a Python list with ´append´ and ´pop()´. A **queue** is first-in-first-out: ´collections.deque´ with ´append´ and ´popleft()´ (´list.pop(0)´ is O(n), deque's popleft is O(1)).

A stack fits whenever the most recent unfinished thing must be dealt with first: matching brackets, undo, nested structures, depth-first search.

´´´python
def depth(s):
    stack, deepest = [], 0
    for ch in s:
        if ch == "(":
            stack.append(ch)
            deepest = max(deepest, len(stack))
        elif ch == ")":
            stack.pop()
    return deepest

print(depth("(a(b)(c(d)))"))
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-stack-predict" },
      { kind: "exercise", title: "Matching", exerciseId: "algo-valid-parentheses" },
      { kind: "exercise", title: "Evaluate", exerciseId: "algo-eval-rpn" },
      {
        kind: "read",
        title: "The monotonic stack",
        body: md`
"For each item, find the next item to the right that is bigger" looks like O(n²). Keep a stack of items still **waiting** for their answer. Each new item answers every waiting item smaller than it (pop them), then waits itself. The stack stays in decreasing order, and each item is pushed and popped once: O(n).

´´´python
nums = [2, 1, 5, 3, 4]
next_bigger = [None] * len(nums)
stack = []
for i, x in enumerate(nums):
    while stack and nums[stack[-1]] < x:
        next_bigger[stack.pop()] = x
    stack.append(i)
print(next_bigger)
´´´`,
        question: {
          type: "choice",
          prompt: "Why is the monotonic stack O(n) despite the while loop inside the for loop?",
          options: ["Each index is pushed once and popped at most once", "The while loop runs at most once per iteration", "The stack never holds more than 2 items", "Python optimises nested loops"],
          explanation: "Total pops can't exceed total pushes, which is n.",
        },
      },
      { kind: "exercise", title: "Next warmer day", exerciseId: "algo-daily-temperatures" },
      { kind: "exercise", title: "Design", exerciseId: "algo-min-stack" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain how a stack checks that brackets are balanced.`,
        keyIdeas: ["Push opening brackets", "A closing bracket must match the top of the stack, which is popped", "At the end the stack must be empty"],
        modelAnswer: md`Push each opening bracket. A closing bracket must close the most recent unmatched opening bracket, which is on top: if the stack is empty or the top is a different type, it's invalid; otherwise pop. Anything left on the stack at the end was never closed.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-queue-two-stacks"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-linked-lists",
    language: "python",
    minutes: 40,
    objective: "Traverse and rewire linked lists, using a dummy head and fast and slow pointers.",
    stages: [
      {
        kind: "read",
        title: "Nodes and pointers",
        body: md`
A **linked list** is a chain of nodes, each holding a value and a reference to the next node. There's no indexing: to reach the 5th node you follow ´next´ 4 times. Inserting or removing next to a node you hold is O(1): just change pointers.

In problems you get the head node. These classes are provided (the tests convert arrays like ´[1, 2, 3]´ to and from nodes):

´´´python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

head = ListNode(1, ListNode(2, ListNode(3)))
node = head
while node:
    print(node.val, "->", node.next.val if node.next else None)
    node = node.next
´´´

Draw boxes and arrows on paper. Most bugs are a lost pointer: save ´node.next´ before you overwrite it.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-ll-predict" },
      { kind: "exercise", title: "The classic", exerciseId: "algo-reverse-list" },
      {
        kind: "read",
        title: "Dummy heads, fast and slow pointers",
        body: md`
A **dummy** node placed before the head means the first real node is never a special case; return ´dummy.next´ at the end.

**Fast and slow pointers** move at different speeds. When fast (2 steps) reaches the end, slow (1 step) is in the middle. Started n apart, they find the n-th node from the end. They also detect cycles: in a loop, fast eventually laps slow.

´´´python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next

nodes = [ListNode(i) for i in range(5)]
for a, b in zip(nodes, nodes[1:]):
    a.next = b
nodes[-1].next = nodes[2]            # make a cycle: 4 -> 2

slow = fast = nodes[0]
while fast and fast.next:
    slow, fast = slow.next, fast.next.next
    if slow is fast:
        print("cycle detected at node", slow.val)
        break
´´´`,
        question: {
          type: "choice",
          prompt: "Why use a dummy node before the head?",
          options: ["So inserting or removing at the head needs no special case", "To make the list faster", "Because ListNode can't be None", "To store the list's length"],
          explanation: "Every real node then has a predecessor, including the first.",
        },
      },
      { kind: "exercise", title: "Splice two lists", exerciseId: "algo-merge-two-lists" },
      { kind: "exercise", title: "Fast and slow", exerciseId: "algo-middle-node" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain how to reverse a linked list in place.`,
        keyIdeas: ["Walk with prev and node pointers", "Save node.next before changing it", "Point node.next at prev, then advance both", "prev ends as the new head"],
        modelAnswer: md`Keep ´prev = None´ and ´node = head´. At each step save ´nxt = node.next´, point ´node.next´ back at ´prev´, then move ´prev = node´ and ´node = nxt´. When node is None, ´prev´ is the new head. O(n) time, O(1) space.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-remove-nth"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-trees",
    language: "python",
    minutes: 45,
    objective: "Solve tree problems recursively, traverse level by level, and use the ordering of binary search trees.",
    stages: [
      {
        kind: "read",
        title: "Think recursively",
        body: md`
A binary tree is a node with a value, a left subtree and a right subtree (either can be empty). Almost every tree problem has the same shape: **handle the empty tree, then combine the answers from the two subtrees.**

´´´python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def size(node):
    if node is None:
        return 0
    return 1 + size(node.left) + size(node.right)

def total(node):
    return 0 if node is None else node.val + total(node.left) + total(node.right)

root = TreeNode(1, TreeNode(2, TreeNode(4)), TreeNode(3))
print(size(root), total(root))
´´´

Tests write trees in **level order** with ´null´ for gaps: ´[1, 2, 3, 4]´ is the tree above.`,
      },
      { kind: "predict", title: "Traversals", exerciseId: "algo-tree-predict" },
      { kind: "exercise", title: "Depth", exerciseId: "algo-max-depth" },
      { kind: "exercise", title: "Mirror", exerciseId: "algo-invert-tree" },
      {
        kind: "read",
        title: "Levels and search trees",
        body: md`
**Breadth-first** traversal visits the tree level by level with a queue. At the start of each round the queue holds exactly one level.

In a **binary search tree** everything in a node's left subtree is smaller and everything in its right subtree is larger, so an inorder traversal is sorted and a search goes down one path: O(height).

´´´python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def insert(node, x):
    if node is None:
        return TreeNode(x)
    if x < node.val:
        node.left = insert(node.left, x)
    else:
        node.right = insert(node.right, x)
    return node

def inorder(node):
    return inorder(node.left) + [node.val] + inorder(node.right) if node else []

root = None
for x in [8, 3, 10, 1, 6, 14]:
    root = insert(root, x)
print(inorder(root))
´´´`,
        question: {
          type: "choice",
          prompt: "To validate a BST, comparing each node only with its two children is:",
          options: ["Not enough: a node deep in the right subtree must still be larger than the root", "Enough, since the property is local", "Enough if the tree is balanced", "Required to be done level by level"],
          explanation: "Pass down (low, high) bounds from all ancestors.",
        },
      },
      { kind: "exercise", title: "Level by level", exerciseId: "algo-level-order" },
      { kind: "exercise", title: "Bounds", exerciseId: "algo-validate-bst" },
      { kind: "exercise", title: "Down to a leaf", exerciseId: "algo-path-sum" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Describe the general recipe for a recursive tree function, using maximum depth as the example.`,
        keyIdeas: ["Base case: the empty tree", "Recursively solve the left and right subtrees", "Combine: 1 + max(left, right)", "Each node is visited once: O(n)"],
        modelAnswer: md`Decide the answer for an empty tree (depth 0). Otherwise trust the recursion to solve both subtrees and combine their answers with the current node: ´1 + max(depth(left), depth(right))´. Every node is visited once, so it's O(n), with recursion depth equal to the tree's height.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-lca-bst"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-graphs",
    language: "python",
    minutes: 50,
    objective: "Represent graphs and explore them with depth-first and breadth-first search, on grids and adjacency lists.",
    stages: [
      {
        kind: "read",
        title: "Graphs and DFS",
        body: md`
A **graph** is nodes joined by edges. Store it as an **adjacency list**: a dict or list mapping each node to its neighbours. A grid is a graph too: each cell's neighbours are the cells up, down, left and right.

**Depth-first search** follows one path as far as it can before backing up. The essential rule: **mark nodes as seen** so you never process one twice (and never loop forever).

´´´python
edges = [(0, 1), (1, 2), (3, 4)]
graph = {i: [] for i in range(5)}
for a, b in edges:
    graph[a].append(b)
    graph[b].append(a)

def reachable(start):
    seen = {start}
    stack = [start]
    while stack:
        node = stack.pop()
        for nxt in graph[node]:
            if nxt not in seen:
                seen.add(nxt)
                stack.append(nxt)
    return sorted(seen)

print(reachable(0), reachable(3))
´´´`,
      },
      { kind: "exercise", title: "Paint bucket", exerciseId: "algo-flood-fill" },
      { kind: "exercise", title: "Count the islands", exerciseId: "algo-num-islands" },
      {
        kind: "read",
        title: "BFS finds shortest paths",
        body: md`
**Breadth-first search** uses a queue and visits nodes in order of distance from the start: everything 1 step away, then 2 steps, and so on. So the first time BFS reaches a node is along a shortest path (when every edge costs the same).

´´´python
from collections import deque

grid = ["..#.",
        "..#.",
        "....",
        "#.#."]
start, goal = (0, 0), (0, 3)
dist = {start: 0}
queue = deque([start])
while queue:
    r, c = queue.popleft()
    for a, b in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
        if 0 <= a < 4 and 0 <= b < 4 and grid[a][b] == "." and (a, b) not in dist:
            dist[(a, b)] = dist[(r, c)] + 1
            queue.append((a, b))
print(dist[goal])
´´´`,
        question: {
          type: "choice",
          prompt: "Why does BFS (not DFS) give shortest paths in an unweighted graph?",
          options: ["It reaches nodes in order of their distance from the start", "It uses less memory", "It visits fewer nodes", "DFS can't handle grids"],
          explanation: "The queue processes all nodes at distance d before any at distance d + 1.",
        },
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-graph-predict" },
      { kind: "exercise", title: "Shortest path", exerciseId: "algo-shortest-path-grid" },
      { kind: "exercise", title: "Components", exerciseId: "algo-count-components" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain the difference between BFS and DFS and when you'd choose each.`,
        keyIdeas: ["DFS uses a stack (or recursion) and goes deep first", "BFS uses a queue and goes level by level", "BFS gives shortest paths in unweighted graphs", "Both mark nodes seen and run in O(V + E)"],
        modelAnswer: md`Both explore everything reachable in O(V + E), marking nodes as seen. DFS uses a stack and goes deep before backing up; it's simple for connectivity, flood fills and cycle detection. BFS uses a queue and explores in order of distance, so it's the choice for shortest paths when every step costs the same.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-course-schedule"], pass: 1 },
    ],
  },
  {
    conceptId: "algo-heaps",
    language: "python",
    minutes: 40,
    objective: "Use a heap to repeatedly take the smallest item, for top-k problems, merging sorted streams and running medians.",
    stages: [
      {
        kind: "read",
        title: "Priority queues",
        body: md`
A **heap** keeps its smallest item at the front, with O(log n) push and pop. Python's ´heapq´ works on a plain list: ´heap[0]´ is the minimum. For a **max**-heap, push negated values.

´´´python
import heapq

tasks = []
heapq.heappush(tasks, (2, "write tests"))
heapq.heappush(tasks, (1, "fix bug"))
heapq.heappush(tasks, (3, "refactor"))
while tasks:
    priority, name = heapq.heappop(tasks)
    print(priority, name)
´´´

Tuples compare element by element, so ´(priority, item)´ pops by priority. JavaScript has no built-in heap; in interviews you'd write one or use sorting where it's fast enough.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "algo-heap-predict" },
      { kind: "exercise", title: "Simulate", exerciseId: "algo-last-stone" },
      {
        kind: "read",
        title: "Top k with a small heap",
        body: md`
To find the k largest of n items, keep a **min**-heap of size k: push each item, and pop the smallest whenever the heap grows past k. What survives are the k largest, and ´heap[0]´ is the k-th largest. That's O(n log k), better than sorting when k is small.

´´´python
import heapq

scores = [52, 91, 77, 64, 88, 95, 70]
k = 3
heap = []
for s in scores:
    heapq.heappush(heap, s)
    if len(heap) > k:
        heapq.heappop(heap)
print(sorted(heap, reverse=True), "third best:", heap[0])
´´´`,
        question: {
          type: "choice",
          prompt: "To keep the k LARGEST items, which heap do you maintain?",
          options: ["A min-heap of size k, so the smallest of them is easy to evict", "A max-heap of all n items", "A min-heap of all n items", "A max-heap of size k"],
          explanation: "The candidate to throw out is the smallest of the current top k, which a min-heap exposes.",
        },
      },
      { kind: "exercise", title: "Kth largest", exerciseId: "algo-kth-largest" },
      { kind: "exercise", title: "Closest points", exerciseId: "algo-k-closest" },
      { kind: "exercise", title: "Merge many", exerciseId: "algo-merge-k-lists" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain how a heap of size k finds the k-th largest element, and its running time.`,
        keyIdeas: ["Keep a min-heap of the k largest seen so far", "Push each item; pop when size exceeds k", "heap[0] is the k-th largest", "O(n log k)"],
        modelAnswer: md`Scan the items, pushing each onto a min-heap and popping whenever it holds more than k. The heap always contains the k largest so far, and its minimum, ´heap[0]´, is the k-th largest. Each push or pop costs O(log k), so the total is O(n log k).`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["algo-top-k-frequent", "algo-median-finder"], pass: 1 / 2 },
    ],
  },
];
