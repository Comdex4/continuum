import type { CodeExercise, CodeLesson } from "../types";
import { md } from "../md";

/**
 * Python Data Structures: lists → nested data.
 * Every exercise and example is run in CI (tests/unit/code-content.test.ts).
 */

export const exercises: CodeExercise[] = [
  // ── Lists ─────────────────────────────────────────────────────────────
  {
    id: "py-list-predict",
    conceptId: "py-lists",
    type: "predict",
    title: "Indexing and slicing",
    difficulty: 1,
    prompt: md`Indexes start at 0; negative indexes count from the end; a slice ´[a:b]´ includes ´a´ but stops **before** ´b´. Type exactly what this prints.`,
    code: md`
letters = ["a", "b", "c", "d", "e"]
print(letters[0], letters[-1])
print(letters[1:3])
print(letters[:2] + letters[3:])
print(len(letters[::2]))`,
    output: md`
a e
['b', 'c']
['a', 'b', 'd', 'e']
3`,
    hints: ["letters[1:3] is items 1 and 2.", "[::2] takes every second item starting at 0: a, c, e."],
    explanation: md`´[1:3]´ stops before index 3. ´[:2] + [3:]´ glues two slices together, skipping index 2. ´[::2]´ steps by 2: a, c, e, so its length is 3.`,
  },
  {
    id: "py-list-alias-predict",
    conceptId: "py-lists",
    type: "predict",
    title: "Two names, one list",
    difficulty: 2,
    prompt: md`Assignment never copies a list: it gives the **same** list a second name. Predict the output.`,
    code: md`
a = [1, 2, 3]
b = a
c = a[:]
b.append(4)
c.append(5)
print(a)
print(b)
print(c)
print(a is b, a is c)`,
    output: md`
[1, 2, 3, 4]
[1, 2, 3, 4]
[1, 2, 3, 5]
True False`,
    hints: ["b = a makes b another name for the same list.", "a[:] is a slice of the whole list: a new copy."],
    explanation: md`´b´ and ´a´ are the same object, so appending through ´b´ changes what ´a´ shows. ´a[:]´ made a separate copy, so ´c´ changes on its own. ´is´ asks "same object?".`,
  },
  {
    id: "py-list-sum-evens",
    conceptId: "py-lists",
    type: "function",
    title: "Sum of the even numbers",
    difficulty: 1,
    prompt: md`Write ´sum_evens(nums)´ that returns the sum of the even numbers in the list (0 if there are none).`,
    signature: { name: "sum_evens", params: [{ name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[1, 2, 3, 4]], expected: 6 },
      { args: [[1, 3, 5]], expected: 0, note: "no even numbers" },
      { args: [[]], expected: 0, note: "empty list" },
      { args: [[-2, -3, 10]], expected: 8, hidden: true },
    ],
    solutions: { python: md`
def sum_evens(nums):
    total = 0
    for x in nums:
        if x % 2 == 0:
            total += x
    return total` },
    hints: ["Loop over the list with for x in nums.", "x % 2 == 0 tests for even; add those to a running total."],
  },
  {
    id: "py-list-fix-remove",
    conceptId: "py-lists",
    type: "function",
    fix: true,
    title: "Fix: removing while looping",
    difficulty: 2,
    prompt: md`´remove_negatives´ should return the list without its negative numbers, but it sometimes misses one. Find out why (step through it in the playground if you like) and fix it.`,
    signature: { name: "remove_negatives", params: [{ name: "nums", type: "int[]" }], returns: "int[]" },
    starter: {
      python: md`
def remove_negatives(nums):
    for x in nums:
        if x < 0:
            nums.remove(x)
    return nums`,
    },
    tests: [
      { args: [[3, -1, 4]], expected: [3, 4] },
      { args: [[-1, -2, 5]], expected: [5], note: "two negatives in a row" },
      { args: [[-5, -6, -7, -8]], expected: [], hidden: true },
      { args: [[1, 2]], expected: [1, 2], hidden: true },
    ],
    solutions: { python: md`
def remove_negatives(nums):
    result = []
    for x in nums:
        if x >= 0:
            result.append(x)
    return result` },
    hints: ["When an item is removed, everything after it shifts left one place, but the loop still moves on to the next position.", "Don't change a list while looping over it. Build a new list of the items you keep."],
    explanation: md`Removing during a ´for´ loop shifts later items left, so the item right after a removed one is skipped. Building a new list (or a comprehension, next lessons) avoids the problem.`,
  },
  {
    id: "py-list-max-index",
    conceptId: "py-lists",
    type: "function",
    title: "Where is the biggest?",
    difficulty: 2,
    prompt: md`Write ´index_of_max(nums)´ returning the index of the largest number (the first one if it appears more than once). The list is never empty.`,
    signature: { name: "index_of_max", params: [{ name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[3, 9, 2]], expected: 1 },
      { args: [[5]], expected: 0 },
      { args: [[7, 7, 1]], expected: 0, note: "ties: the first one" },
      { args: [[-4, -2, -9]], expected: 1, hidden: true },
    ],
    solutions: { python: md`
def index_of_max(nums):
    best = 0
    for i in range(1, len(nums)):
        if nums[i] > nums[best]:
            best = i
    return best` },
    hints: ["Keep the index of the best item so far, starting at 0.", "Use > (not >=) so a tie keeps the earlier index."],
  },
  {
    id: "py-list-reverse-parsons",
    conceptId: "py-lists",
    type: "parsons",
    title: "Reverse by hand",
    difficulty: 1,
    prompt: md`Build a reversed copy of a list with a loop, inserting each item at the front.`,
    lines: ["items = [1, 2, 3, 4]", "backwards = []", "for x in items:", "    backwards.insert(0, x)", "print(backwards)"],
    distractors: ["    backwards.append(x)"],
    output: "[4, 3, 2, 1]",
    hints: ["insert(0, x) puts x at the front."],
  },
  {
    id: "py-list-rotate",
    conceptId: "py-lists",
    type: "function",
    title: "Rotate right",
    difficulty: 2,
    prompt: md`Write ´rotate(nums, k)´ that returns a new list rotated **right** by ´k´ places: ´rotate([1, 2, 3, 4, 5], 2)´ is ´[4, 5, 1, 2, 3]´. ´k´ may be larger than the length.`,
    signature: { name: "rotate", params: [{ name: "nums", type: "int[]" }, { name: "k", type: "int" }], returns: "int[]" },
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [4, 5, 1, 2, 3] },
      { args: [[1, 2, 3], 0], expected: [1, 2, 3] },
      { args: [[1, 2, 3], 4], expected: [3, 1, 2], note: "k larger than the length" },
      { args: [[], 3], expected: [], hidden: true },
      { args: [[9], 7], expected: [9], hidden: true },
    ],
    solutions: { python: md`
def rotate(nums, k):
    if not nums:
        return []
    k = k % len(nums)
    return nums[-k:] + nums[:-k] if k else nums[:]` },
    hints: ["Rotating by the length gives the same list, so use k % len(nums).", "The last k items move to the front: nums[-k:] + nums[:-k].", "Watch out for k == 0 (nums[-0:] is the whole list) and the empty list."],
  },
  {
    id: "py-list-second-largest",
    conceptId: "py-lists",
    type: "function",
    title: "Second largest",
    difficulty: 2,
    prompt: md`Write ´second_largest(nums)´ returning the second largest **distinct** value, or ´None´ if there isn't one.`,
    signature: { name: "second_largest", params: [{ name: "nums", type: "int[]" }], returns: "any" },
    tests: [
      { args: [[4, 1, 7, 3]], expected: 4 },
      { args: [[5, 5, 5]], expected: null, note: "no second distinct value" },
      { args: [[2, 9, 9]], expected: 2 },
      { args: [[]], expected: null, hidden: true },
      { args: [[-1, -5]], expected: -5, hidden: true },
    ],
    solutions: { python: md`
def second_largest(nums):
    distinct = sorted(set(nums))
    if len(distinct) < 2:
        return None
    return distinct[-2]` },
    hints: ["Duplicates of the largest don't count.", "sorted(...) returns a new sorted list; [-2] is the second from the end."],
  },
  {
    id: "py-list-running-sum",
    conceptId: "py-lists",
    type: "function",
    title: "Running total",
    difficulty: 1,
    prompt: md`Write ´running_sum(nums)´: item ´i´ of the result is the sum of ´nums[0]´ to ´nums[i]´. ´[1, 2, 3, 4]´ gives ´[1, 3, 6, 10]´.`,
    signature: { name: "running_sum", params: [{ name: "nums", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[1, 2, 3, 4]], expected: [1, 3, 6, 10] },
      { args: [[5]], expected: [5] },
      { args: [[]], expected: [], hidden: true },
      { args: [[3, -3, 3]], expected: [3, 0, 3], hidden: true },
    ],
    solutions: { python: md`
def running_sum(nums):
    out = []
    total = 0
    for x in nums:
        total += x
        out.append(total)
    return out` },
    hints: ["Keep a running total and append it after adding each number."],
  },

  // ── Tuples ────────────────────────────────────────────────────────────
  {
    id: "py-tup-predict",
    conceptId: "py-tuples",
    type: "predict",
    title: "Unpacking, enumerate and zip",
    difficulty: 2,
    prompt: md`Predict the output. ´enumerate´ pairs each item with its index; ´zip´ pairs items from two lists.`,
    code: md`
point = (3, 4)
x, y = point
print(x * y)
for i, name in enumerate(["ada", "alan"]):
    print(i, name)
for a, b in zip([1, 2, 3], "xy"):
    print(a, b)`,
    output: md`
12
0 ada
1 alan
1 x
2 y`,
    hints: ["zip stops at the shorter input."],
    explanation: md`Unpacking assigns the parts of a tuple to names. ´enumerate´ counts from 0. ´zip´ stops when the shorter input ("xy") runs out, so 3 is never paired.`,
  },
  {
    id: "py-tup-min-max",
    conceptId: "py-tuples",
    type: "function",
    title: "Smallest and largest at once",
    difficulty: 1,
    prompt: md`Write ´min_max(nums)´ that returns a **tuple** ´(smallest, largest)´ from a non-empty list, in a single pass, without calling ´min´ or ´max´.`,
    signature: { name: "min_max", params: [{ name: "nums", type: "int[]" }], returns: "any" },
    starter: { python: md`
def min_max(nums: list[int]) -> tuple[int, int]:
    # Return (smallest, largest)
    pass` },
    tests: [
      { args: [[3, 1, 4, 1, 5]], expected: [1, 5] },
      { args: [[7]], expected: [7, 7] },
      { args: [[-2, -8, 0]], expected: [-8, 0], hidden: true },
    ],
    forbid: [{ pattern: "\\b(min|max)\\(", message: "Track both values yourself in one loop, without min() or max()." }],
    solutions: { python: md`
def min_max(nums):
    lo = hi = nums[0]
    for x in nums:
        if x < lo:
            lo = x
        elif x > hi:
            hi = x
    return lo, hi` },
    hints: ["Start both at nums[0].", "return lo, hi returns a tuple."],
  },
  {
    id: "py-tup-fix-enumerate",
    conceptId: "py-tuples",
    type: "function",
    fix: true,
    title: "Fix: numbering lines",
    difficulty: 1,
    prompt: md`´number_lines´ should label lines starting at **1**: ´["hi", "yo"]´ → ´["1: hi", "2: yo"]´. It's off by one. Fix it.`,
    signature: { name: "number_lines", params: [{ name: "lines", type: "str[]" }], returns: "str[]" },
    starter: { python: md`
def number_lines(lines):
    out = []
    for i, line in enumerate(lines):
        out.append(f"{i}: {line}")
    return out` },
    tests: [
      { args: [["hi", "yo"]], expected: ["1: hi", "2: yo"] },
      { args: [[]], expected: [] },
      { args: [["a", "b", "c"]], expected: ["1: a", "2: b", "3: c"], hidden: true },
    ],
    solutions: { python: md`
def number_lines(lines):
    out = []
    for i, line in enumerate(lines, start=1):
        out.append(f"{i}: {line}")
    return out` },
    hints: ["enumerate starts at 0 unless told otherwise.", "enumerate(lines, start=1)"],
  },
  {
    id: "py-tup-pair-sums",
    conceptId: "py-tuples",
    type: "function",
    title: "Add two lists",
    difficulty: 1,
    prompt: md`Write ´add_lists(a, b)´ returning a list where each item is ´a[i] + b[i]´. The lists have the same length. Use ´zip´.`,
    signature: { name: "add_lists", params: [{ name: "a", type: "int[]" }, { name: "b", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[1, 2, 3], [10, 20, 30]], expected: [11, 22, 33] },
      { args: [[], []], expected: [] },
      { args: [[-1], [1]], expected: [0], hidden: true },
    ],
    solutions: { python: md`
def add_lists(a, b):
    return [x + y for x, y in zip(a, b)]` },
    hints: ["for x, y in zip(a, b): gives matching pairs."],
  },
  {
    id: "py-tup-sort-people",
    conceptId: "py-tuples",
    type: "function",
    title: "Sort by age, then name",
    difficulty: 2,
    prompt: md`´people´ is a list of ´[name, age]´ pairs. Return the **names** ordered by age (youngest first), with ties in alphabetical order. Tuples compare item by item, which makes this a one-liner with a ´key´.`,
    signature: { name: "names_by_age", params: [{ name: "people", type: "any" }], returns: "str[]" },
    tests: [
      { args: [[["Zoe", 30], ["Al", 25], ["Bo", 30]]], expected: ["Al", "Bo", "Zoe"] },
      { args: [[]], expected: [] },
      { args: [[["b", 1], ["a", 1], ["c", 0]]], expected: ["c", "a", "b"], hidden: true },
    ],
    solutions: { python: md`
def names_by_age(people):
    ordered = sorted(people, key=lambda p: (p[1], p[0]))
    return [name for name, age in ordered]` },
    hints: ["sorted(people, key=...) sorts by whatever the key function returns.", "Return a tuple (age, name) from the key: ages compare first, names break ties."],
  },
  {
    id: "py-tup-dot",
    conceptId: "py-tuples",
    type: "function",
    title: "Dot product",
    difficulty: 1,
    prompt: md`Write ´dot(a, b)´: the sum of ´a[i] * b[i]´ over all positions.`,
    signature: { name: "dot", params: [{ name: "a", type: "int[]" }, { name: "b", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[1, 2, 3], [4, 5, 6]], expected: 32 },
      { args: [[], []], expected: 0 },
      { args: [[2, -1], [3, 3]], expected: 3, hidden: true },
    ],
    solutions: { python: md`
def dot(a, b):
    return sum(x * y for x, y in zip(a, b))` },
    hints: ["zip the two lists and multiply each pair."],
  },
  {
    id: "py-tup-predict-2",
    conceptId: "py-tuples",
    type: "predict",
    title: "Swap and return two values",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
def divide(a, b):
    return a // b, a % b

q, r = divide(17, 5)
q, r = r, q
print(q, r)
print(divide(9, 3))`,
    output: md`
2 3
(3, 0)`,
    hints: ["17 // 5 is 3 and 17 % 5 is 2; then they are swapped.", "Printing a tuple shows it in parentheses."],
  },

  // ── Dictionaries ──────────────────────────────────────────────────────
  {
    id: "py-dict-predict",
    conceptId: "py-dicts",
    type: "predict",
    title: "Lookups and updates",
    difficulty: 1,
    prompt: md`Predict the output.`,
    code: md`
ages = {"ada": 36, "alan": 41}
ages["grace"] = 85
ages["ada"] += 1
print(ages["ada"], len(ages))
print("alan" in ages, 41 in ages)
print(ages.get("linus"), ages.get("linus", 0))`,
    output: md`
37 3
True False
None 0`,
    hints: ["in checks keys, not values.", "get returns None (or your default) instead of raising KeyError."],
  },
  {
    id: "py-dict-word-count",
    conceptId: "py-dicts",
    type: "function",
    title: "Count the words",
    difficulty: 1,
    prompt: md`Write ´word_counts(text)´ returning a dictionary from each word (split on spaces, lowercased) to how many times it appears.`,
    signature: { name: "word_counts", params: [{ name: "text", type: "str" }], returns: "dict" },
    tests: [
      { args: ["the cat the hat"], expected: { the: 2, cat: 1, hat: 1 } },
      { args: ["Go go GO"], expected: { go: 3 }, note: "case-insensitive" },
      { args: [""], expected: {}, hidden: true },
    ],
    solutions: { python: md`
def word_counts(text):
    counts = {}
    for word in text.lower().split():
        counts[word] = counts.get(word, 0) + 1
    return counts` },
    hints: ["text.lower().split() gives the words.", "counts[w] = counts.get(w, 0) + 1 handles words not seen yet."],
  },
  {
    id: "py-dict-fix-keyerror",
    conceptId: "py-dicts",
    type: "function",
    fix: true,
    title: "Fix: the first time you see a key",
    difficulty: 1,
    prompt: md`´letter_counts´ crashes with a ´KeyError´. Fix it so it returns how many times each letter appears.`,
    signature: { name: "letter_counts", params: [{ name: "word", type: "str" }], returns: "dict" },
    starter: { python: md`
def letter_counts(word):
    counts = {}
    for ch in word:
        counts[ch] += 1
    return counts` },
    tests: [
      { args: ["banana"], expected: { b: 1, a: 3, n: 2 } },
      { args: [""], expected: {} },
      { args: ["zz"], expected: { z: 2 }, hidden: true },
    ],
    solutions: { python: md`
def letter_counts(word):
    counts = {}
    for ch in word:
        counts[ch] = counts.get(ch, 0) + 1
    return counts` },
    hints: ["counts[ch] += 1 reads counts[ch] first, which doesn't exist the first time.", "Use counts.get(ch, 0) + 1, or check if ch in counts first."],
  },
  {
    id: "py-dict-invert",
    conceptId: "py-dicts",
    type: "function",
    title: "Invert a dictionary",
    difficulty: 2,
    prompt: md`Write ´invert(d)´ that swaps keys and values. Values are unique strings.`,
    signature: { name: "invert", params: [{ name: "d", type: "dict" }], returns: "dict" },
    tests: [
      { args: [{ a: "x", b: "y" }], expected: { x: "a", y: "b" } },
      { args: [{}], expected: {} },
    ],
    solutions: { python: md`
def invert(d):
    out = {}
    for key, value in d.items():
        out[value] = key
    return out` },
    hints: ["for key, value in d.items(): loops over pairs."],
  },
  {
    id: "py-dict-parsons",
    conceptId: "py-dicts",
    type: "parsons",
    title: "Tally votes",
    difficulty: 2,
    prompt: md`Arrange the lines to tally votes and print the winner.`,
    lines: ['votes = ["red", "blue", "red"]', "tally = {}", "for v in votes:", "    tally[v] = tally.get(v, 0) + 1", "winner = max(tally, key=tally.get)", "print(winner, tally[winner])"],
    distractors: ["    tally[v] += 1"],
    output: "red 2",
    hints: ["max(d, key=d.get) finds the key with the largest value."],
  },
  {
    id: "py-dict-most-common",
    conceptId: "py-dicts",
    type: "function",
    title: "Most common letter",
    difficulty: 2,
    prompt: md`Write ´most_common(word)´ returning the letter that appears most often. If several tie, return the one that comes first alphabetically. The word is non-empty.`,
    signature: { name: "most_common", params: [{ name: "word", type: "str" }], returns: "str" },
    tests: [
      { args: ["mississippi"], expected: "i", note: "i and s both appear 4 times" },
      { args: ["abc"], expected: "a" },
      { args: ["zzy"], expected: "z", hidden: true },
    ],
    solutions: { python: md`
def most_common(word):
    counts = {}
    for ch in word:
        counts[ch] = counts.get(ch, 0) + 1
    best = None
    for ch in sorted(counts):
        if best is None or counts[ch] > counts[best]:
            best = ch
    return best` },
    hints: ["Count first, then pick.", "Looping over sorted(counts) and keeping strictly larger counts gives the alphabetical winner on ties."],
  },
  {
    id: "py-dict-anagram",
    conceptId: "py-dicts",
    type: "function",
    title: "Anagrams?",
    difficulty: 2,
    prompt: md`Write ´is_anagram(a, b)´: True if the two words use exactly the same letters the same number of times.`,
    signature: { name: "is_anagram", params: [{ name: "a", type: "str" }, { name: "b", type: "str" }], returns: "bool" },
    tests: [
      { args: ["listen", "silent"], expected: true },
      { args: ["aab", "abb"], expected: false },
      { args: ["", ""], expected: true, hidden: true },
      { args: ["ab", "abc"], expected: false, hidden: true },
    ],
    solutions: { python: md`
def is_anagram(a, b):
    counts = {}
    for ch in a:
        counts[ch] = counts.get(ch, 0) + 1
    for ch in b:
        counts[ch] = counts.get(ch, 0) - 1
    return all(v == 0 for v in counts.values())` },
    hints: ["Count letters in both words and compare the dictionaries.", "Two dictionaries are equal when they have the same keys and values."],
  },
  {
    id: "py-dict-group-initial",
    conceptId: "py-dicts",
    type: "function",
    title: "Group by first letter",
    difficulty: 2,
    prompt: md`Write ´group_by_initial(words)´ returning a dictionary from each first letter to the list of words starting with it, in their original order.`,
    signature: { name: "group_by_initial", params: [{ name: "words", type: "str[]" }], returns: "dict" },
    tests: [
      { args: [["apple", "bean", "avocado"]], expected: { a: ["apple", "avocado"], b: ["bean"] } },
      { args: [[]], expected: {} },
      { args: [["x"]], expected: { x: ["x"] }, hidden: true },
    ],
    solutions: { python: md`
def group_by_initial(words):
    groups = {}
    for w in words:
        groups.setdefault(w[0], []).append(w)
    return groups` },
    hints: ["If the letter isn't a key yet, start it with an empty list.", "groups.setdefault(key, []) returns the list, creating it if needed."],
  },

  // ── Sets ──────────────────────────────────────────────────────────────
  {
    id: "py-set-predict",
    conceptId: "py-sets",
    type: "predict",
    title: "Set operations",
    difficulty: 2,
    prompt: md`Sets keep one of each item. Their printed order isn't meaningful, so this code sorts before printing. Predict the output.`,
    code: md`
a = set("banana")
b = {"a", "p", "e"}
print(len(a))
print(sorted(a | b))
print(sorted(a & b))
print(sorted(a - b))`,
    output: md`
3
['a', 'b', 'e', 'n', 'p']
['a']
['b', 'n']`,
    hints: ["set('banana') is {'b', 'a', 'n'}.", "| is union (in either), & is intersection (in both), - is difference."],
  },
  {
    id: "py-set-unique",
    conceptId: "py-sets",
    type: "function",
    title: "How many different?",
    difficulty: 1,
    prompt: md`Write ´count_unique(items)´ returning how many different values the list contains.`,
    signature: { name: "count_unique", params: [{ name: "items", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[1, 2, 2, 3, 3, 3]], expected: 3 },
      { args: [[]], expected: 0 },
      { args: [[5, 5]], expected: 1, hidden: true },
    ],
    solutions: { python: md`
def count_unique(items):
    return len(set(items))` },
    hints: ["A set drops duplicates."],
  },
  {
    id: "py-set-has-dupes",
    conceptId: "py-sets",
    type: "function",
    title: "Any duplicates? (fast)",
    difficulty: 2,
    kind: "transfer",
    prompt: md`Write ´has_duplicates(nums)´: True if any value appears twice. This one is also **timed on lists of up to 20,000 numbers**: comparing every pair is too slow. Checking whether a value is in a set takes about the same time however big the set is; checking a list means scanning it.`,
    signature: { name: "has_duplicates", params: [{ name: "nums", type: "int[]" }], returns: "bool" },
    tests: [
      { args: [[1, 2, 3, 1]], expected: true },
      { args: [[1, 2, 3]], expected: false },
      { args: [[]], expected: false, hidden: true },
      { args: [[7, 7]], expected: true, hidden: true },
    ],
    perf: {
      gen: (n) => [Array.from({ length: n }, (_, i) => (i * 7919) % 1_000_003)],
      sizes: [1250, 2500, 5000, 10000, 20000],
      target: "O(n)",
      maxExponent: 1.4,
      limitMs: 150,
    },
    solutions: { python: md`
def has_duplicates(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False` },
    naive: { python: md`
def has_duplicates(nums):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False` },
    complexity: { time: "O(n)", space: "O(n)" },
    hints: ["Keep a set of values you have already seen.", "If x is already in the set, you found a duplicate."],
    explanation: md`Two nested loops compare n² pairs: 400 million at n = 20,000. A set answers "seen before?" in about constant time, so one pass is enough.`,
  },
  {
    id: "py-set-common",
    conceptId: "py-sets",
    type: "function",
    title: "In both lists",
    difficulty: 1,
    prompt: md`Write ´common(a, b)´ returning the values that appear in both lists, **sorted**, each once.`,
    signature: { name: "common", params: [{ name: "a", type: "int[]" }, { name: "b", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[1, 2, 2, 3], [2, 3, 4]], expected: [2, 3] },
      { args: [[1], [2]], expected: [] },
      { args: [[5, 1, 5], [5, 1]], expected: [1, 5], hidden: true },
    ],
    solutions: { python: md`
def common(a, b):
    return sorted(set(a) & set(b))` },
    hints: ["Intersection of two sets: set(a) & set(b).", "sorted(...) turns any collection into a sorted list."],
  },
  {
    id: "py-set-fix-missing",
    conceptId: "py-sets",
    type: "function",
    fix: true,
    title: "Fix: missing letters",
    difficulty: 2,
    prompt: md`´missing_letters(text)´ should return, as a sorted string, the lowercase letters a–z that **don't** appear in the text (upper or lower case). It returns the wrong thing. Fix it.`,
    signature: { name: "missing_letters", params: [{ name: "text", type: "str" }], returns: "str" },
    starter: { python: md`
def missing_letters(text):
    alphabet = set("abcdefghijklmnopqrstuvwxyz")
    used = set(text)
    return "".join(sorted(used - alphabet))` },
    tests: [
      { args: ["The quick brown fox jumps over the lazy dog"], expected: "" },
      { args: ["abc xyz"], expected: "defghijklmnopqrstuvw" },
      { args: ["HELLO world"], expected: "abcfgijkmnpqstuvxyz", hidden: true },
    ],
    solutions: { python: md`
def missing_letters(text):
    alphabet = set("abcdefghijklmnopqrstuvwxyz")
    used = set(text.lower())
    return "".join(sorted(alphabet - used))` },
    hints: ["Difference is not symmetric: a - b is what's in a but not in b.", "Capital letters count too: lowercase the text first."],
  },
  {
    id: "py-set-first-repeat",
    conceptId: "py-sets",
    type: "function",
    title: "First repeated character",
    difficulty: 2,
    prompt: md`Write ´first_repeat(s)´ returning the first character that appears for a second time while reading left to right, or an empty string if none does.`,
    signature: { name: "first_repeat", params: [{ name: "s", type: "str" }], returns: "str" },
    tests: [
      { args: ["abcbad"], expected: "b", note: "b repeats before a" },
      { args: ["abc"], expected: "" },
      { args: ["aa"], expected: "a", hidden: true },
    ],
    solutions: { python: md`
def first_repeat(s):
    seen = set()
    for ch in s:
        if ch in seen:
            return ch
        seen.add(ch)
    return ""` },
    hints: ["Walk the string, remembering what you've seen in a set."],
  },
  {
    id: "py-set-pangram",
    conceptId: "py-sets",
    type: "function",
    title: "Pangram",
    difficulty: 1,
    prompt: md`Write ´is_pangram(text)´: True if every letter a–z appears at least once (ignoring case).`,
    signature: { name: "is_pangram", params: [{ name: "text", type: "str" }], returns: "bool" },
    tests: [
      { args: ["The quick brown fox jumps over the lazy dog"], expected: true },
      { args: ["Hello"], expected: false },
      { args: ["abcdefghijklmnopqrstuvwxy"], expected: false, hidden: true },
    ],
    solutions: { python: md`
def is_pangram(text):
    return set("abcdefghijklmnopqrstuvwxyz") <= set(text.lower())` },
    hints: ["Make a set of the letters used.", "set_a <= set_b asks whether every item of a is in b."],
  },

  // ── Comprehensions ────────────────────────────────────────────────────
  {
    id: "py-comp-predict",
    conceptId: "py-comprehensions",
    type: "predict",
    title: "Read a comprehension",
    difficulty: 2,
    prompt: md`Read each comprehension as "the expression, for each item, if the condition". Predict the output.`,
    code: md`
nums = [1, 2, 3, 4, 5, 6]
print([n * n for n in nums if n % 2 == 0])
print({n % 3 for n in nums})
print({w: len(w) for w in ["hi", "hey"]})
print(["even" if n % 2 == 0 else "odd" for n in nums[:3]])`,
    output: md`
[4, 16, 36]
{0, 1, 2}
{'hi': 2, 'hey': 3}
['odd', 'even', 'odd']`,
    hints: ["The if at the end filters; the if/else at the front chooses a value."],
  },
  {
    id: "py-comp-squares",
    conceptId: "py-comprehensions",
    type: "function",
    title: "Squares, in one line",
    difficulty: 1,
    prompt: md`Write ´squares(nums)´ returning the square of every number, using a **list comprehension** (no ´for´ statement on its own line).`,
    signature: { name: "squares", params: [{ name: "nums", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[1, 2, 3]], expected: [1, 4, 9] },
      { args: [[]], expected: [] },
      { args: [[-3]], expected: [9], hidden: true },
    ],
    forbid: [{ pattern: "\\n\\s*(for|while)\\s", message: "Use a list comprehension instead of a loop statement." }],
    solutions: { python: md`
def squares(nums):
    return [n * n for n in nums]` },
    hints: ["[expression for n in nums]"],
  },
  {
    id: "py-comp-long-words",
    conceptId: "py-comprehensions",
    type: "function",
    title: "Filter and transform",
    difficulty: 1,
    prompt: md`Write ´long_words_upper(words, n)´ returning the words longer than ´n´ characters, in capitals, in their original order. One comprehension is enough.`,
    signature: { name: "long_words_upper", params: [{ name: "words", type: "str[]" }, { name: "n", type: "int" }], returns: "str[]" },
    tests: [
      { args: [["a", "tree", "is", "green"], 2], expected: ["TREE", "GREEN"] },
      { args: [[], 3], expected: [] },
      { args: [["abc"], 3], expected: [], hidden: true, note: "exactly n is not longer" },
    ],
    solutions: { python: md`
def long_words_upper(words, n):
    return [w.upper() for w in words if len(w) > n]` },
    hints: ["[w.upper() for w in words if ...]"],
  },
  {
    id: "py-comp-dict-lengths",
    conceptId: "py-comprehensions",
    type: "function",
    title: "Dictionary comprehension",
    difficulty: 1,
    prompt: md`Write ´lengths(words)´ returning a dictionary from each word to its length, using a dictionary comprehension.`,
    signature: { name: "lengths", params: [{ name: "words", type: "str[]" }], returns: "dict" },
    tests: [
      { args: [["sun", "moon"]], expected: { sun: 3, moon: 4 } },
      { args: [[]], expected: {} },
    ],
    solutions: { python: md`
def lengths(words):
    return {w: len(w) for w in words}` },
    hints: ["{key: value for w in words}"],
  },
  {
    id: "py-comp-flatten",
    conceptId: "py-comprehensions",
    type: "function",
    title: "Flatten",
    difficulty: 2,
    prompt: md`Write ´flatten(rows)´ turning a list of lists into one list, in order. A comprehension can have two ´for´ clauses, read left to right like nested loops.`,
    signature: { name: "flatten", params: [{ name: "rows", type: "int[][]" }], returns: "int[]" },
    tests: [
      { args: [[[1, 2], [3], []]], expected: [1, 2, 3] },
      { args: [[]], expected: [] },
      { args: [[[5], [6, 7]]], expected: [5, 6, 7], hidden: true },
    ],
    solutions: { python: md`
def flatten(rows):
    return [x for row in rows for x in row]` },
    hints: ["[x for row in rows for x in row]: the outer loop comes first."],
  },
  {
    id: "py-comp-parsons",
    conceptId: "py-comprehensions",
    type: "parsons",
    title: "Loop to comprehension",
    difficulty: 2,
    prompt: md`Arrange the lines: the loop version builds a list; then a comprehension builds the same list and the program checks they match.`,
    lines: ["evens = []", "for n in range(10):", "    if n % 2 == 0:", "        evens.append(n)", "same = [n for n in range(10) if n % 2 == 0]", "print(evens == same, same)"],
    distractors: ["same = [n for n in range(10) if n % 2]"],
    output: "True [0, 2, 4, 6, 8]",
    hints: ["n % 2 is 1 (true) for odd numbers."],
  },
  {
    id: "py-comp-evens-squared",
    conceptId: "py-comprehensions",
    type: "function",
    title: "Odd squares",
    difficulty: 1,
    prompt: md`Write ´odd_squares(n)´ returning the squares of the odd numbers from 1 to n inclusive.`,
    signature: { name: "odd_squares", params: [{ name: "n", type: "int" }], returns: "int[]" },
    tests: [
      { args: [7], expected: [1, 9, 25, 49] },
      { args: [0], expected: [] },
      { args: [2], expected: [1], hidden: true },
    ],
    solutions: { python: md`
def odd_squares(n):
    return [k * k for k in range(1, n + 1, 2)]` },
    hints: ["range(1, n + 1, 2) gives the odd numbers."],
  },

  // ── Nested data ───────────────────────────────────────────────────────
  {
    id: "py-nest-predict",
    conceptId: "py-nested-data",
    type: "predict",
    title: "The grid trap",
    difficulty: 3,
    prompt: md`´[[0] * 3] * 2´ looks like a 2×3 grid of zeros. Predict what happens when one cell changes.`,
    code: md`
bad = [[0] * 3] * 2
good = [[0] * 3 for _ in range(2)]
bad[0][0] = 9
good[0][0] = 9
print(bad)
print(good)`,
    output: md`
[[9, 0, 0], [9, 0, 0]]
[[9, 0, 0], [0, 0, 0]]`,
    hints: ["* 2 repeats the reference to the same inner list."],
    explanation: md`Multiplying the outer list copies the **reference** twice, so both rows are the same list. The comprehension creates a fresh inner list for each row.`,
  },
  {
    id: "py-nest-row-sums",
    conceptId: "py-nested-data",
    type: "function",
    title: "Row and column sums",
    difficulty: 2,
    prompt: md`Write ´col_sums(grid)´ returning the sum of each **column** of a rectangular grid (at least one row).`,
    signature: { name: "col_sums", params: [{ name: "grid", type: "int[][]" }], returns: "int[]" },
    tests: [
      { args: [[[1, 2, 3], [4, 5, 6]]], expected: [5, 7, 9] },
      { args: [[[7]]], expected: [7] },
      { args: [[[1], [2], [3]]], expected: [6], hidden: true },
    ],
    solutions: { python: md`
def col_sums(grid):
    cols = len(grid[0])
    return [sum(row[c] for row in grid) for c in range(cols)]` },
    hints: ["Loop over column indices c in range(len(grid[0])).", "For each column, add up row[c] for every row."],
  },
  {
    id: "py-nest-transpose",
    conceptId: "py-nested-data",
    type: "function",
    title: "Transpose",
    difficulty: 2,
    prompt: md`Write ´transpose(grid)´: rows become columns. ´[[1, 2, 3], [4, 5, 6]]´ becomes ´[[1, 4], [2, 5], [3, 6]]´.`,
    signature: { name: "transpose", params: [{ name: "grid", type: "int[][]" }], returns: "int[][]" },
    tests: [
      { args: [[[1, 2, 3], [4, 5, 6]]], expected: [[1, 4], [2, 5], [3, 6]] },
      { args: [[[1]]], expected: [[1]] },
      { args: [[[1, 2]]], expected: [[1], [2]], hidden: true },
    ],
    solutions: { python: md`
def transpose(grid):
    return [[grid[r][c] for r in range(len(grid))] for c in range(len(grid[0]))]` },
    hints: ["The result has len(grid[0]) rows.", "Result row c is [grid[r][c] for every r]. (Or: list(map(list, zip(*grid))).)"],
  },
  {
    id: "py-nest-fix-grid",
    conceptId: "py-nested-data",
    type: "function",
    fix: true,
    title: "Fix: one cell, many changes",
    difficulty: 2,
    prompt: md`´mark(rows, cols, r, c)´ should return a grid of zeros with a single 1 at row ´r´, column ´c´. Every row gets a 1 instead. Fix it.`,
    signature: { name: "mark", params: [{ name: "rows", type: "int" }, { name: "cols", type: "int" }, { name: "r", type: "int" }, { name: "c", type: "int" }], returns: "int[][]" },
    starter: { python: md`
def mark(rows, cols, r, c):
    grid = [[0] * cols] * rows
    grid[r][c] = 1
    return grid` },
    tests: [
      { args: [2, 3, 0, 1], expected: [[0, 1, 0], [0, 0, 0]] },
      { args: [1, 1, 0, 0], expected: [[1]] },
      { args: [3, 2, 2, 0], expected: [[0, 0], [0, 0], [1, 0]], hidden: true },
    ],
    solutions: { python: md`
def mark(rows, cols, r, c):
    grid = [[0] * cols for _ in range(rows)]
    grid[r][c] = 1
    return grid` },
    hints: ["[[0] * cols] * rows repeats one inner list.", "Build each row separately with a comprehension."],
  },
  {
    id: "py-nest-records",
    conceptId: "py-nested-data",
    type: "function",
    title: "List of records",
    difficulty: 2,
    prompt: md`´students´ is a list of dictionaries like ´{"name": "Ada", "scores": [90, 80]}´. Write ´top_student(students)´ returning the name with the highest **average** score (the first one on a tie). The list is non-empty and every student has at least one score.`,
    signature: { name: "top_student", params: [{ name: "students", type: "any" }], returns: "str" },
    tests: [
      { args: [[{ name: "Ada", scores: [90, 80] }, { name: "Alan", scores: [100, 60, 95] }]], expected: "Ada" },
      { args: [[{ name: "Solo", scores: [1] }]], expected: "Solo" },
      { args: [[{ name: "A", scores: [50] }, { name: "B", scores: [40, 60] }]], expected: "A", hidden: true, note: "tie" },
    ],
    solutions: { python: md`
def top_student(students):
    best = students[0]
    for s in students[1:]:
        if sum(s["scores"]) / len(s["scores"]) > sum(best["scores"]) / len(best["scores"]):
            best = s
    return best["name"]` },
    hints: ["Average = sum(scores) / len(scores).", "Keep the best record so far; replace it only on a strictly higher average."],
  },
  {
    id: "py-nest-find",
    conceptId: "py-nested-data",
    type: "function",
    title: "Find in a grid",
    difficulty: 1,
    prompt: md`Write ´find(grid, target)´ returning ´[row, col]´ of the first cell equal to target, scanning row by row, or ´[-1, -1]´ if it isn't there.`,
    signature: { name: "find", params: [{ name: "grid", type: "int[][]" }, { name: "target", type: "int" }], returns: "int[]" },
    tests: [
      { args: [[[1, 2], [3, 4]], 3], expected: [1, 0] },
      { args: [[[1, 2], [3, 4]], 9], expected: [-1, -1] },
      { args: [[[5, 5], [5, 5]], 5], expected: [0, 0], hidden: true },
    ],
    solutions: { python: md`
def find(grid, target):
    for r, row in enumerate(grid):
        for c, value in enumerate(row):
            if value == target:
                return [r, c]
    return [-1, -1]` },
    hints: ["Two loops: rows, then cells in the row.", "Return as soon as you find it."],
  },
  {
    id: "py-nest-neighbors",
    conceptId: "py-nested-data",
    type: "function",
    title: "Count neighbours",
    difficulty: 3,
    prompt: md`In a grid of 0s and 1s, write ´neighbors(grid, r, c)´ returning how many of the up to 8 cells around ´(r, c)´ contain 1. Cells off the edge don't count, nor does the cell itself. (This is the core of Conway's Game of Life.)`,
    signature: { name: "neighbors", params: [{ name: "grid", type: "int[][]" }, { name: "r", type: "int" }, { name: "c", type: "int" }], returns: "int" },
    tests: [
      { args: [[[1, 1, 1], [1, 1, 1], [1, 1, 1]], 1, 1], expected: 8 },
      { args: [[[1, 1, 1], [1, 1, 1], [1, 1, 1]], 0, 0], expected: 3, note: "corner" },
      { args: [[[0, 0], [0, 1]], 1, 1], expected: 0, note: "the cell itself doesn't count" },
      { args: [[[1, 0, 1], [0, 0, 0], [1, 0, 1]], 1, 1], expected: 4, hidden: true },
    ],
    solutions: { python: md`
def neighbors(grid, r, c):
    count = 0
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            if dr == 0 and dc == 0:
                continue
            rr, cc = r + dr, c + dc
            if 0 <= rr < len(grid) and 0 <= cc < len(grid[0]):
                count += grid[rr][cc]
    return count` },
    hints: ["Loop over offsets dr and dc in (-1, 0, 1).", "Skip (0, 0), and check 0 <= row < number of rows (same for columns) before reading."],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "py-lists",
    language: "python",
    minutes: 30,
    objective: "Store many values in order, read them by position, change them, loop over them, and avoid the aliasing trap.",
    stages: [
      {
        kind: "read",
        title: "Many values, one name",
        body: md`
A **list** holds values in order. Square brackets make one; ´len´ counts it; an **index** in brackets reads one item. The first item is index 0.

´´´python
scores = [72, 85, 90, 64]
print(scores[0], scores[3])
print(scores[-1])        # negative: count from the end
print(len(scores))
scores.append(99)        # add to the end
scores[0] = 75           # lists can be changed
print(scores)
´´´

A **slice** ´scores[a:b]´ is a new list from index ´a´ up to, but not including, ´b´. Leave out either end to go to the edge.

´´´python
scores = [72, 85, 90, 64, 99]
print(scores[1:3])
print(scores[:2], scores[2:])
print(scores[::-1])      # step -1: reversed copy
´´´

Reading past the end is an error. Run this, read the message, then fix the index:

´´´python error
scores = [72, 85, 90]
print(scores[3])
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-list-predict" },
      {
        kind: "read",
        title: "Looping, sorting, and two names for one list",
        body: md`
´for x in items´ visits each item in order. Common tools: ´sum´, ´min´, ´max´, ´sorted(items)´ (a **new** sorted list) and ´items.sort()´ (sorts **in place**, returns None).

´´´python
temps = [18, 25, 21, 30]
total = 0
for t in temps:
    total += t
print(total / len(temps))
print(sorted(temps), temps)
temps.sort(reverse=True)
print(temps)
´´´

Assignment doesn't copy a list. ´b = a´ gives the same list a second name: change it through one name and the other sees it. Use ´a[:]´ or ´list(a)´ when you want a copy.

´´´python
a = [1, 2]
b = a
b.append(3)
print(a)
´´´`,
        question: {
          type: "choice",
          prompt: "After `b = a` and `b.append(3)`, what is `a`?",
          options: ["The same list as b, including the 3", "Unchanged: b was a copy", "An error: two names can't share a list", "None"],
          explanation: "b = a doesn't copy anything: both names refer to one list, so the 3 shows up through either name.",
        },
      },
      { kind: "exercise", title: "Loop over a list", exerciseId: "py-list-sum-evens" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-list-fix-remove" },
      { kind: "parsons", title: "Build a list", exerciseId: "py-list-reverse-parsons" },
      { kind: "exercise", title: "Indexes", exerciseId: "py-list-max-index" },
      { kind: "exercise", title: "Slices", exerciseId: "py-list-rotate" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain what ´b = a´ does when ´a´ is a list, and how you would make an independent copy.`,
        keyIdeas: ["b = a makes a second name for the same list, not a copy", "Changes through one name are visible through the other", "a[:] or list(a) or a.copy() makes a new list"],
        modelAnswer: md`Assignment binds a new name to the same list object, so ´b.append(...)´ also changes what ´a´ shows. To get an independent list, copy it: ´a[:]´, ´list(a)´ or ´a.copy()´.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-list-second-largest", "py-list-running-sum", "py-list-alias-predict"], pass: 2 / 3 },
    ],
  },
  {
    conceptId: "py-tuples",
    language: "python",
    minutes: 25,
    objective: "Group values into tuples, unpack them, return several values, and loop with enumerate and zip.",
    stages: [
      {
        kind: "read",
        title: "Fixed groups of values",
        body: md`
A **tuple** is like a list that can't be changed, written with parentheses (or just commas). Use one for a value made of a few parts: a point, a date, a name and an age.

´´´python
point = (3, 4)
print(point[0], len(point))
x, y = point             # unpacking
print(x, y)
a, b = 1, 2
a, b = b, a              # swap without a temporary variable
print(a, b)
´´´

A function can return several values: it returns one tuple, which the caller unpacks.

´´´python
def stats(nums):
    return min(nums), max(nums), sum(nums) / len(nums)

lo, hi, mean = stats([4, 8, 6])
print(lo, hi, mean)
´´´

Tuples can't be changed:

´´´python error
point = (3, 4)
point[0] = 10
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-tup-predict" },
      {
        kind: "read",
        title: "enumerate, zip and sorting with keys",
        body: md`
´enumerate(items)´ gives ´(index, item)´ pairs; ´zip(a, b)´ gives ´(a[i], b[i])´ pairs. Both are better than ´range(len(...))´ when you need positions or parallel lists.

´´´python
names = ["ada", "alan", "grace"]
years = [1815, 1912, 1906]
for i, (name, year) in enumerate(zip(names, years), start=1):
    print(i, name.title(), year)
´´´

Tuples compare item by item, which makes multi-level sorting easy: sort by a tuple key.

´´´python
people = [("Zoe", 30), ("Al", 25), ("Bo", 30)]
print(sorted(people, key=lambda p: (p[1], p[0])))
´´´

(´lambda p: ...´ is a tiny unnamed function; more on those later.)`,
      },
      { kind: "exercise", title: "Return two values", exerciseId: "py-tup-min-max" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-tup-fix-enumerate" },
      { kind: "exercise", title: "zip", exerciseId: "py-tup-pair-sums" },
      { kind: "exercise", title: "Sorting with a key", exerciseId: "py-tup-sort-people" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`When would you use a tuple rather than a list? What do ´enumerate´ and ´zip´ give you?`,
        keyIdeas: ["Tuples are immutable, for fixed groups of related values", "Unpacking assigns each part to a name; functions return several values as a tuple", "enumerate gives (index, item); zip pairs items from several sequences"],
        modelAnswer: md`Use a tuple for a fixed bundle of values that belong together and shouldn't change, like a coordinate; use a list for a growing collection of similar items. Tuples unpack into names, which is how functions return several values. ´enumerate´ yields (index, item) pairs, ´zip´ yields items from several sequences side by side.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-tup-dot", "py-tup-predict-2"], pass: 1 },
    ],
  },
  {
    conceptId: "py-dicts",
    language: "python",
    minutes: 30,
    objective: "Look values up by key, count things, iterate over items, and handle missing keys safely.",
    stages: [
      {
        kind: "read",
        title: "Look things up by name",
        body: md`
A **dictionary** maps **keys** to **values**. Looking up a key is fast however big the dictionary is (it uses hashing, which you'll meet again in the algorithms course).

´´´python
capitals = {"France": "Paris", "Japan": "Tokyo"}
print(capitals["Japan"])
capitals["Kenya"] = "Nairobi"      # add or replace
print(len(capitals), "France" in capitals)
for country, city in capitals.items():
    print(country, "->", city)
´´´

Asking for a key that isn't there is a ´KeyError´. ´get´ returns a default instead:

´´´python error
capitals = {"France": "Paris"}
print(capitals.get("Peru", "unknown"))
print(capitals["Peru"])
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-dict-predict" },
      {
        kind: "read",
        title: "The counting pattern",
        body: md`
Counting is the most common dictionary job. The first time you see a key it isn't there yet, so start from 0 with ´get´:

´´´python
text = "to be or not to be"
counts = {}
for word in text.split():
    counts[word] = counts.get(word, 0) + 1
print(counts)
print(max(counts, key=counts.get))
´´´

The standard library has this built in: ´from collections import Counter´; ´Counter(text.split()).most_common(2)´. Write it by hand first so you know what it does.`,
      },
      { kind: "exercise", title: "Count", exerciseId: "py-dict-word-count" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-dict-fix-keyerror" },
      { kind: "parsons", title: "Tally", exerciseId: "py-dict-parsons" },
      { kind: "exercise", title: "Iterate over items", exerciseId: "py-dict-invert" },
      { kind: "exercise", title: "Count, then choose", exerciseId: "py-dict-most-common" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain how to count how often each word appears in a text with a dictionary, and why ´counts[w] += 1´ alone fails.`,
        keyIdeas: ["Keys are words, values are counts", "counts[w] += 1 reads the key first, which raises KeyError the first time", "counts.get(w, 0) + 1 starts missing keys at 0"],
        modelAnswer: md`Loop over the words; use each word as a key whose value is its count. ´counts[w] += 1´ must read ´counts[w]´ before adding, and the first time that key doesn't exist, so it raises ´KeyError´. ´counts[w] = counts.get(w, 0) + 1´ treats a missing key as 0.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-dict-anagram", "py-dict-group-initial"], pass: 1 },
    ],
  },
  {
    conceptId: "py-sets",
    language: "python",
    minutes: 25,
    objective: "Use sets for uniqueness, fast membership tests, and union, intersection and difference.",
    stages: [
      {
        kind: "read",
        title: "Unique items, fast membership",
        body: md`
A **set** holds each value at most once, in no particular order. Like dictionary keys, checking ´x in s´ is fast however large the set is. Checking ´x in some_list´ has to scan the list.

´´´python
tags = {"python", "code", "python"}
print(len(tags))
tags.add("learning")
print("code" in tags, "java" in tags)
print(set([3, 1, 3, 2]))
´´´

Use ´set()´ for an empty set: ´{}´ is an empty dictionary.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-set-predict" },
      {
        kind: "read",
        title: "Set algebra",
        body: md`
´´´python
mine = {"tea", "toast", "eggs"}
yours = {"coffee", "toast", "eggs"}
print(sorted(mine | yours))   # union: in either
print(sorted(mine & yours))   # intersection: in both
print(sorted(mine - yours))   # difference: mine only
print(sorted(mine ^ yours))   # in exactly one
print({"tea"} <= mine)        # subset
´´´

Here's why membership speed matters. Time both versions (they print seconds):

´´´python
import time
items = list(range(20000))
as_set = set(items)
start = time.perf_counter()
hits = sum(1 for k in range(2000) if k * 7 in items)
print("list:", round(time.perf_counter() - start, 3))
start = time.perf_counter()
hits = sum(1 for k in range(2000) if k * 7 in as_set)
print("set: ", round(time.perf_counter() - start, 3))
´´´`,
      },
      { kind: "exercise", title: "Uniqueness", exerciseId: "py-set-unique" },
      { kind: "exercise", title: "Intersection", exerciseId: "py-set-common" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-set-fix-missing" },
      { kind: "exercise", title: "Fast enough?", exerciseId: "py-set-has-dupes" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Why is ´x in a_set´ usually much faster than ´x in a_list´ for large collections? Name the four set operations.`,
        keyIdeas: ["A list check scans items one by one: time grows with its length", "A set uses hashing to jump straight to where x would be: about constant time", "Union |, intersection &, difference -, symmetric difference ^"],
        modelAnswer: md`To find ´x´ in a list Python compares it with each item in turn, so the time grows with the list's length. A set stores items by their hash, so it can go straight to where ´x´ would be; the time barely depends on size. Sets support union ´|´, intersection ´&´, difference ´-´ and symmetric difference ´^´.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-set-first-repeat", "py-set-pangram"], pass: 1 },
    ],
  },
  {
    conceptId: "py-comprehensions",
    language: "python",
    minutes: 25,
    objective: "Build lists, sets and dictionaries in a single expression, with filters and conditional values.",
    stages: [
      {
        kind: "read",
        title: "A loop in one expression",
        body: md`
Building a list with a loop is so common that Python has a shorthand, the **comprehension**. These two produce the same list:

´´´python
squares = []
for n in range(6):
    if n % 2 == 0:
        squares.append(n * n)
print(squares)

print([n * n for n in range(6) if n % 2 == 0])
´´´

Read it as: **expression** ´for´ item ´in´ sequence ´if´ condition. The condition is optional.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-comp-predict" },
      {
        kind: "read",
        title: "Sets, dictionaries, choices and nesting",
        body: md`
Curly braces give a set or (with ´key: value´) a dictionary. ´a if cond else b´ at the front chooses a value per item. Two ´for´ clauses work like nested loops.

´´´python
words = ["apple", "Bean", "avocado", "cherry"]
print({w[0].lower() for w in words})
print({w: len(w) for w in words if len(w) > 4})
print(["long" if len(w) > 5 else "short" for w in words])
print([(r, c) for r in range(2) for c in range(3)])
´´´

Keep comprehensions short. If one needs more than one condition and a nested loop, a regular loop is often clearer.`,
      },
      { kind: "exercise", title: "Map", exerciseId: "py-comp-squares" },
      { kind: "exercise", title: "Filter and map", exerciseId: "py-comp-long-words" },
      { kind: "parsons", title: "Equivalent forms", exerciseId: "py-comp-parsons" },
      { kind: "exercise", title: "Dictionaries", exerciseId: "py-comp-dict-lengths" },
      { kind: "exercise", title: "Two for clauses", exerciseId: "py-comp-flatten" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Rewrite this in words: ´[f(x) for x in xs if p(x)]´. Where does a filter go, and where does an if/else choice go?`,
        keyIdeas: ["Apply f to each x in xs, keeping only those where p(x) is true", "A filter (if) goes at the end", "A choice (a if cond else b) goes at the front, as the expression"],
        modelAnswer: md`"For each ´x´ in ´xs´ for which ´p(x)´ is true, compute ´f(x)´ and collect the results in a list." A trailing ´if´ filters items out; an ´a if cond else b´ in the expression position keeps every item but chooses its value.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-comp-evens-squared", "py-comp-predict"], pass: 1 },
    ],
  },
  {
    conceptId: "py-nested-data",
    language: "python",
    minutes: 30,
    objective: "Work with lists of lists and lists of dictionaries: grids, rows and columns, records, and copying safely.",
    stages: [
      {
        kind: "read",
        title: "Grids",
        body: md`
A list can hold lists. A **grid** is a list of rows; ´grid[r][c]´ is row ´r´, column ´c´.

´´´python
grid = [
    [1, 2, 3],
    [4, 5, 6],
]
print(grid[1][2])
print(len(grid), "rows,", len(grid[0]), "columns")
for row in grid:
    print(" ".join(str(x) for x in row))
for r in range(len(grid)):
    for c in range(len(grid[0])):
        if (r + c) % 2 == 0:
            print("even cell at", r, c, "holds", grid[r][c])
´´´

Use **Step through** on this example to watch ´r´ and ´c´ change.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-nest-predict" },
      {
        kind: "read",
        title: "Records",
        body: md`
Real data is often a list of dictionaries, one per record, much like rows in a spreadsheet or JSON from an API:

´´´python
books = [
    {"title": "Dune", "year": 1965, "tags": ["sf"]},
    {"title": "Emma", "year": 1815, "tags": ["classic", "romance"]},
]
for b in books:
    print(b["title"], b["year"], len(b["tags"]))
print([b["title"] for b in books if b["year"] < 1900])
print(max(books, key=lambda b: b["year"])["title"])
´´´

Copying: ´list(grid)´ copies the outer list only (a **shallow** copy), so the rows are still shared. ´import copy´ and ´copy.deepcopy(grid)´ copies everything.`,
      },
      { kind: "exercise", title: "Columns", exerciseId: "py-nest-row-sums" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-nest-fix-grid" },
      { kind: "exercise", title: "Transpose", exerciseId: "py-nest-transpose" },
      { kind: "exercise", title: "Records", exerciseId: "py-nest-records" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Why does ´[[0] * 3] * 3´ make a broken grid, and how do you build one correctly?`,
        keyIdeas: ["Multiplying a list of lists repeats references to the same inner list", "Changing one cell then changes that column in every row", "Build each row separately: [[0] * 3 for _ in range(3)]"],
        modelAnswer: md`´* 3´ on the outer list copies the reference to one inner list three times, so all rows are the same object and setting one cell changes it in every row. A comprehension, ´[[0] * 3 for _ in range(3)]´, creates a new row each time.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-nest-find", "py-nest-neighbors"], pass: 1 },
    ],
  },
];
