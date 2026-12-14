import type { CodeExercise, CodeLesson } from "../types";
import { md } from "../md";

/**
 * Writing Real Python: errors → recursion.
 * Every exercise and example is run in CI (tests/unit/code-content.test.ts).
 *
 * Several exercises test code that can't be called directly with JSON values
 * (classes with operators, generators, closures, decorators). Their starter
 * includes a small `check` function the tests call; learners leave it as is.
 */

export const exercises: CodeExercise[] = [
  // ── Errors ────────────────────────────────────────────────────────────
  {
    id: "py-err-predict",
    conceptId: "py-errors",
    type: "predict",
    title: "Which blocks run?",
    difficulty: 2,
    prompt: md`´try´ runs until something raises; the first matching ´except´ handles it; ´else´ runs only if nothing was raised; ´finally´ always runs. Predict the output.`,
    code: md`
def convert(text):
    try:
        n = int(text)
    except ValueError:
        print("bad:", text)
        return None
    else:
        print("ok:", n)
        return n
    finally:
        print("done", text)

convert("42")
convert("4x2")`,
    output: md`
ok: 42
done 42
bad: 4x2
done 4x2`,
    hints: ["finally runs even when the function returns from inside try, except or else."],
  },
  {
    id: "py-err-safe-int",
    conceptId: "py-errors",
    type: "function",
    title: "Parse or None",
    difficulty: 1,
    prompt: md`Write ´safe_int(text)´ that returns the text as an integer, or ´None´ if it isn't a valid integer. Use ´try´/´except ValueError´ rather than checking characters yourself.`,
    signature: { name: "safe_int", params: [{ name: "text", type: "str" }], returns: "any" },
    tests: [
      { args: ["42"], expected: 42 },
      { args: ["forty"], expected: null },
      { args: [" -7 "], expected: -7, note: "int() ignores surrounding spaces" },
      { args: [""], expected: null, hidden: true },
      { args: ["3.5"], expected: null, hidden: true },
    ],
    solutions: { python: md`
def safe_int(text):
    try:
        return int(text)
    except ValueError:
        return None` },
    hints: ["Put int(text) inside try.", "except ValueError: return None"],
  },
  {
    id: "py-err-fix-except",
    conceptId: "py-errors",
    type: "function",
    fix: true,
    title: "Fix: catching the wrong error",
    difficulty: 1,
    prompt: md`´safe_divide(a, b)´ should return ´None´ when dividing by zero, but it still crashes. Run it, read the error type, and fix it.`,
    signature: { name: "safe_divide", params: [{ name: "a", type: "float" }, { name: "b", type: "float" }], returns: "any" },
    starter: { python: md`
def safe_divide(a, b):
    try:
        return a / b
    except ValueError:
        return None` },
    tests: [
      { args: [6, 3], expected: 2 },
      { args: [1, 0], expected: null },
      { args: [0, 5], expected: 0, hidden: true },
    ],
    solutions: { python: md`
def safe_divide(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        return None` },
    hints: ["The traceback names the exception that was raised.", "Dividing by zero raises ZeroDivisionError."],
  },
  {
    id: "py-err-raise",
    conceptId: "py-errors",
    type: "function",
    title: "Raise your own errors",
    difficulty: 2,
    prompt: md`Complete ´withdraw(balance, amount)´. It should ´raise ValueError("amount must be positive")´ if amount is 0 or less, ´raise ValueError("insufficient funds")´ if amount is more than balance, and otherwise return the new balance. The tests call ´attempt´, which reports either the result or the error message; don't change it.`,
    signature: { name: "attempt", params: [{ name: "balance", type: "int" }, { name: "amount", type: "int" }], returns: "any" },
    starter: { python: md`
def withdraw(balance, amount):
    # Raise ValueError for bad amounts; otherwise return the new balance.
    pass


def attempt(balance, amount):
    """Used by the tests: the new balance, or the error message."""
    try:
        return withdraw(balance, amount)
    except ValueError as e:
        return str(e)` },
    tests: [
      { args: [100, 30], expected: 70 },
      { args: [100, 0], expected: "amount must be positive" },
      { args: [10, 50], expected: "insufficient funds" },
      { args: [50, 50], expected: 0, hidden: true },
      { args: [5, -1], expected: "amount must be positive", hidden: true },
    ],
    solutions: { python: md`
def withdraw(balance, amount):
    if amount <= 0:
        raise ValueError("amount must be positive")
    if amount > balance:
        raise ValueError("insufficient funds")
    return balance - amount


def attempt(balance, amount):
    """Used by the tests: the new balance, or the error message."""
    try:
        return withdraw(balance, amount)
    except ValueError as e:
        return str(e)` },
    hints: ["raise ValueError(\"...\") stops the function and sends the error to the caller.", "Check the amount first, then the balance."],
  },
  {
    id: "py-err-total-valid",
    conceptId: "py-errors",
    type: "function",
    title: "Skip the bad rows",
    difficulty: 2,
    prompt: md`Real data is messy. Write ´total_valid(items)´ that adds up every item that is a valid integer and returns ´[total, number_skipped]´.`,
    signature: { name: "total_valid", params: [{ name: "items", type: "str[]" }], returns: "int[]" },
    tests: [
      { args: [["10", "x", "5", ""]], expected: [15, 2] },
      { args: [[]], expected: [0, 0] },
      { args: [["-3", "3", "1e3"]], expected: [0, 1], hidden: true },
    ],
    solutions: { python: md`
def total_valid(items):
    total = skipped = 0
    for item in items:
        try:
            total += int(item)
        except ValueError:
            skipped += 1
    return [total, skipped]` },
    hints: ["Wrap just the int(...) conversion in try.", "Count the failures in the except block and keep going."],
  },
  {
    id: "py-err-dig",
    conceptId: "py-errors",
    type: "function",
    title: "Safe nested lookup",
    difficulty: 2,
    prompt: md`Write ´dig(data, path)´: follow the keys in ´path´ through nested dictionaries and return the value found, or ´None´ if any key is missing. ´dig({"a": {"b": 1}}, ["a", "b"])´ is 1.`,
    signature: { name: "dig", params: [{ name: "data", type: "dict" }, { name: "path", type: "str[]" }], returns: "any" },
    tests: [
      { args: [{ a: { b: 1 } }, ["a", "b"]], expected: 1 },
      { args: [{ a: { b: 1 } }, ["a", "c"]], expected: null },
      { args: [{ a: 5 }, []], expected: { a: 5 }, note: "empty path: the data itself" },
      { args: [{ a: 5 }, ["a", "b"]], expected: null, hidden: true, note: "5 isn't a dictionary" },
    ],
    solutions: { python: md`
def dig(data, path):
    try:
        for key in path:
            data = data[key]
        return data
    except (KeyError, TypeError):
        return None` },
    hints: ["Loop over the path, replacing data with data[key].", "A missing key raises KeyError; indexing a number raises TypeError. Catch both: except (KeyError, TypeError):"],
  },
  {
    id: "py-err-predict-2",
    conceptId: "py-errors",
    type: "predict",
    title: "Where does it stop?",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
values = ["3", "0", "x"]
for v in values:
    try:
        print(12 // int(v))
    except ZeroDivisionError:
        print("zero")
    except ValueError as e:
        print("not a number")
print("end")`,
    output: md`
4
zero
not a number
end`,
    hints: ["Each exception type goes to its own except."],
  },

  // ── Classes ───────────────────────────────────────────────────────────
  {
    id: "py-cls-predict",
    conceptId: "py-classes",
    type: "predict",
    title: "Each object has its own state",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
class Counter:
    def __init__(self, start=0):
        self.count = start

    def tick(self):
        self.count += 1
        return self.count

a = Counter()
b = Counter(10)
a.tick()
a.tick()
print(a.count, b.tick())
print(type(a).__name__, isinstance(b, Counter))`,
    output: md`
2 11
Counter True`,
    hints: ["self is the particular object the method was called on."],
  },
  {
    id: "py-cls-counter",
    conceptId: "py-classes",
    type: "class",
    title: "A tally counter",
    difficulty: 1,
    prompt: md`Write a class ´Tally´ with methods ´click()´ (add one), ´total()´ (return the count) and ´reset()´ (back to zero). The tests create an object and call methods in sequence, for example ´Tally()´, ´click()´, ´click()´, ´total()´ → 2.`,
    className: "Tally",
    methods: ["click", "total", "reset"],
    starter: { python: md`
class Tally:
    def __init__(self):
        pass

    def click(self):
        pass

    def total(self):
        pass

    def reset(self):
        pass` },
    tests: [
      { ops: ["Tally", "click", "click", "total"], args: [[], [], [], []], expected: [null, null, null, 2] },
      { ops: ["Tally", "total", "click", "reset", "total", "click", "total"], args: [[], [], [], [], [], [], []], expected: [null, 0, null, null, 0, null, 1] },
    ],
    solutions: { python: md`
class Tally:
    def __init__(self):
        self.count = 0

    def click(self):
        self.count += 1

    def total(self):
        return self.count

    def reset(self):
        self.count = 0` },
    hints: ["Store the count on the object in __init__: self.count = 0.", "Every method reads or changes self.count."],
  },
  {
    id: "py-cls-bank",
    conceptId: "py-classes",
    type: "class",
    title: "Bank account",
    difficulty: 2,
    prompt: md`Write ´Account(owner, balance=0)´ with ´deposit(amount)´, ´withdraw(amount)´ and ´get_balance()´. ´withdraw´ returns ´True´ and takes the money if there's enough, otherwise returns ´False´ and changes nothing. ´deposit´ returns the new balance.`,
    className: "Account",
    methods: ["deposit", "withdraw", "get_balance"],
    starter: { python: md`
class Account:
    def __init__(self, owner, balance=0):
        pass` },
    tests: [
      { ops: ["Account", "deposit", "withdraw", "get_balance"], args: [["Ada"], [50], [20], []], expected: [null, 50, true, 30] },
      { ops: ["Account", "withdraw", "get_balance"], args: [["Bo", 10], [25], []], expected: [null, false, 10], note: "not enough money" },
      { ops: ["Account", "withdraw", "withdraw", "get_balance"], args: [["Cy", 5], [5], [1], []], expected: [null, true, false, 0], hidden: true },
    ],
    solutions: { python: md`
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        return self.balance

    def withdraw(self, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        return True

    def get_balance(self):
        return self.balance` },
    hints: ["__init__ stores owner and balance on self.", "withdraw checks first, then changes the balance."],
  },
  {
    id: "py-cls-fix-self",
    conceptId: "py-classes",
    type: "class",
    title: "Fix: the forgotten self",
    difficulty: 2,
    prompt: md`´Cart´ should collect item prices and report the total, but adding an item crashes. Fix it.`,
    className: "Cart",
    methods: ["add", "total", "count"],
    starter: { python: md`
class Cart:
    def __init__(self):
        items = []

    def add(self, price):
        self.items.append(price)

    def total(self):
        return sum(self.items)

    def count(self):
        return len(self.items)` },
    tests: [
      { ops: ["Cart", "add", "add", "total", "count"], args: [[], [3], [4], [], []], expected: [null, null, null, 7, 2] },
      { ops: ["Cart", "total"], args: [[], []], expected: [null, 0], hidden: true },
    ],
    solutions: { python: md`
class Cart:
    def __init__(self):
        self.items = []

    def add(self, price):
        self.items.append(price)

    def total(self):
        return sum(self.items)

    def count(self):
        return len(self.items)` },
    hints: ["Read the error: the object has no attribute 'items'.", "items = [] makes a local variable that disappears when __init__ ends. Store it on the object: self.items = []."],
  },
  {
    id: "py-cls-rect",
    conceptId: "py-classes",
    type: "class",
    title: "Rectangle",
    difficulty: 1,
    prompt: md`Write ´Rect(width, height)´ with ´area()´, ´perimeter()´, ´scale(factor)´ (multiplies both sides, returns nothing) and ´is_square()´.`,
    className: "Rect",
    methods: ["area", "perimeter", "scale", "is_square"],
    starter: { python: md`
class Rect:
    def __init__(self, width, height):
        pass` },
    tests: [
      { ops: ["Rect", "area", "perimeter", "is_square"], args: [[3, 4], [], [], []], expected: [null, 12, 14, false] },
      { ops: ["Rect", "scale", "area", "is_square"], args: [[2, 2], [3], [], []], expected: [null, null, 36, true] },
    ],
    solutions: { python: md`
class Rect:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

    def perimeter(self):
        return 2 * (self.width + self.height)

    def scale(self, factor):
        self.width *= factor
        self.height *= factor

    def is_square(self):
        return self.width == self.height` },
    hints: ["Store width and height in __init__.", "Every method uses self.width and self.height."],
  },
  {
    id: "py-cls-thermostat",
    conceptId: "py-classes",
    type: "class",
    title: "Thermostat",
    difficulty: 2,
    prompt: md`Write ´Thermostat(low, high)´ that starts at ´low´. ´set(temp)´ sets the target but clamps it into ´[low, high]´ and returns the value actually set. ´up()´ and ´down()´ change it by 1 (also clamped). ´get()´ returns the current target.`,
    className: "Thermostat",
    methods: ["set", "up", "down", "get"],
    starter: { python: md`
class Thermostat:
    def __init__(self, low, high):
        pass` },
    tests: [
      { ops: ["Thermostat", "get", "set", "up", "get"], args: [[16, 24], [], [20], [], []], expected: [null, 16, 20, null, 21] },
      { ops: ["Thermostat", "set", "up", "get", "set", "down", "get"], args: [[10, 12], [99], [], [], [0], [], []], expected: [null, 12, null, 12, 10, null, 10] },
    ],
    solutions: { python: md`
class Thermostat:
    def __init__(self, low, high):
        self.low = low
        self.high = high
        self.target = low

    def set(self, temp):
        self.target = max(self.low, min(self.high, temp))
        return self.target

    def up(self):
        self.set(self.target + 1)

    def down(self):
        self.set(self.target - 1)

    def get(self):
        return self.target` },
    hints: ["Clamp with max(low, min(high, temp)).", "up and down can reuse set."],
  },

  // ── Special methods ───────────────────────────────────────────────────
  {
    id: "py-dun-predict",
    conceptId: "py-dunder",
    type: "predict",
    title: "What does == mean for objects?",
    difficulty: 3,
    prompt: md`Without ´__eq__´, ´==´ on objects means "the same object". Predict the output.`,
    code: md`
class Plain:
    def __init__(self, x):
        self.x = x

class Smart:
    def __init__(self, x):
        self.x = x
    def __eq__(self, other):
        return self.x == other.x
    def __repr__(self):
        return f"Smart({self.x})"

print(Plain(1) == Plain(1))
print(Smart(1) == Smart(1))
print([Smart(2), Smart(3)])`,
    output: md`
False
True
[Smart(2), Smart(3)]`,
    hints: ["Two separate Plain objects are never the same object.", "Lists show their items with repr."],
  },
  {
    id: "py-dun-money",
    conceptId: "py-dunder",
    type: "function",
    title: "Money that behaves like a number",
    difficulty: 3,
    prompt: md`Give ´Money´ (an amount in cents) these special methods: ´__add__´ (returns a new Money), ´__eq__´, ´__lt__´ (so ´sorted´ and ´min´ work) and ´__repr__´ returning e.g. ´Money(4.25)´ for 425 cents, always with two decimals. The tests call ´check´; leave it as it is.`,
    signature: { name: "check", params: [{ name: "a", type: "int" }, { name: "b", type: "int" }], returns: "any" },
    starter: { python: md`
class Money:
    def __init__(self, cents):
        self.cents = cents

    # Add __add__, __eq__, __lt__ and __repr__ here.


def check(a, b):
    """Used by the tests."""
    x, y = Money(a), Money(b)
    return [repr(x + y), x == Money(a), x < y, repr(min(x, y)), [repr(m) for m in sorted([y, x])]]` },
    tests: [
      { args: [150, 275], expected: ["Money(4.25)", true, true, "Money(1.50)", ["Money(1.50)", "Money(2.75)"]] },
      { args: [500, 5], expected: ["Money(5.05)", true, false, "Money(0.05)", ["Money(0.05)", "Money(5.00)"]] },
      { args: [0, 0], expected: ["Money(0.00)", true, false, "Money(0.00)", ["Money(0.00)", "Money(0.00)"]], hidden: true },
    ],
    solutions: { python: md`
class Money:
    def __init__(self, cents):
        self.cents = cents

    def __add__(self, other):
        return Money(self.cents + other.cents)

    def __eq__(self, other):
        return isinstance(other, Money) and self.cents == other.cents

    def __lt__(self, other):
        return self.cents < other.cents

    def __repr__(self):
        return f"Money({self.cents / 100:.2f})"


def check(a, b):
    """Used by the tests."""
    x, y = Money(a), Money(b)
    return [repr(x + y), x == Money(a), x < y, repr(min(x, y)), [repr(m) for m in sorted([y, x])]]` },
    hints: ["x + y calls x.__add__(y); return Money(self.cents + other.cents).", "sorted and min only need __lt__.", "f\"{value:.2f}\" formats with two decimals."],
  },
  {
    id: "py-dun-dataclass",
    conceptId: "py-dunder",
    type: "function",
    title: "Version numbers with a dataclass",
    difficulty: 3,
    prompt: md`Write ´latest(versions)´ that returns the highest version string, e.g. ´"1.10.0"´ beats ´"1.9.3"´ (comparing as text would get this wrong). Use a ´@dataclass(order=True)´ with ´major´, ´minor´, ´patch´ fields: ordering then compares the fields in order for you.`,
    signature: { name: "latest", params: [{ name: "versions", type: "str[]" }], returns: "str" },
    starter: { python: md`
from dataclasses import dataclass


@dataclass(order=True)
class Version:
    major: int
    minor: int
    patch: int


def latest(versions):
    pass` },
    tests: [
      { args: [["1.9.3", "1.10.0", "0.99.99"]], expected: "1.10.0" },
      { args: [["2.0.0"]], expected: "2.0.0" },
      { args: [["1.2.10", "1.2.9"]], expected: "1.2.10", hidden: true },
    ],
    solutions: { python: md`
from dataclasses import dataclass


@dataclass(order=True)
class Version:
    major: int
    minor: int
    patch: int


def latest(versions):
    def parse(s):
        return Version(*(int(part) for part in s.split(".")))
    return max(versions, key=parse)` },
    hints: ["Turn \"1.10.0\" into Version(1, 10, 0): split on \".\" and convert each part with int.", "max(versions, key=parse) compares the parsed versions but returns the original string."],
  },
  {
    id: "py-dun-fix-hash",
    conceptId: "py-dunder",
    type: "function",
    fix: true,
    title: "Fix: unhashable points",
    difficulty: 3,
    prompt: md`´count_distinct(coords)´ should count distinct points using a set of ´Point´ objects, but it crashes. Defining ´__eq__´ switches off the default hashing. Fix ´Point´ so it can go in a set (two equal points must have equal hashes).`,
    signature: { name: "count_distinct", params: [{ name: "coords", type: "int[][]" }], returns: "int" },
    starter: { python: md`
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __eq__(self, other):
        return (self.x, self.y) == (other.x, other.y)


def count_distinct(coords):
    return len({Point(x, y) for x, y in coords})` },
    tests: [
      { args: [[[1, 2], [1, 2], [3, 4]]], expected: 2 },
      { args: [[]], expected: 0 },
      { args: [[[0, 0], [0, 1], [1, 0], [0, 0]]], expected: 3, hidden: true },
    ],
    solutions: { python: md`
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __eq__(self, other):
        return (self.x, self.y) == (other.x, other.y)

    def __hash__(self):
        return hash((self.x, self.y))


def count_distinct(coords):
    return len({Point(x, y) for x, y in coords})` },
    hints: ["The error says the type is unhashable.", "Add __hash__ returning hash((self.x, self.y)). (Or use @dataclass(frozen=True).)"],
  },
  {
    id: "py-dun-len-contains",
    conceptId: "py-dunder",
    type: "function",
    title: "A container of your own",
    difficulty: 2,
    prompt: md`Give ´Bag´ the methods ´__len__´ (number of items, counting repeats) and ´__contains__´ (so ´in´ works). The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "items", type: "str[]" }, { name: "probe", type: "str" }], returns: "any" },
    starter: { python: md`
class Bag:
    def __init__(self, items):
        self.counts = {}
        for item in items:
            self.counts[item] = self.counts.get(item, 0) + 1

    # Add __len__ and __contains__ here.


def check(items, probe):
    """Used by the tests."""
    b = Bag(items)
    return [len(b), probe in b]` },
    tests: [
      { args: [["a", "b", "a"], "a"], expected: [3, true] },
      { args: [[], "z"], expected: [0, false] },
      { args: [["x"], "y"], expected: [1, false], hidden: true },
    ],
    solutions: { python: md`
class Bag:
    def __init__(self, items):
        self.counts = {}
        for item in items:
            self.counts[item] = self.counts.get(item, 0) + 1

    def __len__(self):
        return sum(self.counts.values())

    def __contains__(self, item):
        return item in self.counts


def check(items, probe):
    """Used by the tests."""
    b = Bag(items)
    return [len(b), probe in b]` },
    hints: ["len(b) calls b.__len__().", "probe in b calls b.__contains__(probe)."],
  },
  {
    id: "py-dun-predict-2",
    conceptId: "py-dunder",
    type: "predict",
    title: "Dataclasses for free",
    difficulty: 2,
    prompt: md`´@dataclass´ writes ´__init__´, ´__repr__´ and ´__eq__´ from the field list. Predict the output.`,
    code: md`
from dataclasses import dataclass

@dataclass
class Card:
    rank: int
    suit: str

a = Card(10, "hearts")
print(a)
print(a == Card(10, "hearts"), a.rank)`,
    output: md`
Card(rank=10, suit='hearts')
True 10`,
    hints: ["The generated repr shows each field as name=value."],
  },

  // ── Iterators and generators ──────────────────────────────────────────
  {
    id: "py-it-predict",
    conceptId: "py-iterators",
    type: "predict",
    title: "Lazy evaluation",
    difficulty: 3,
    prompt: md`A generator runs only when the next value is asked for, and pauses at each ´yield´. Predict the order of the output.`,
    code: md`
def numbers():
    print("start")
    yield 1
    print("between")
    yield 2
    print("end")

gen = numbers()
print("created")
for n in gen:
    print("got", n)`,
    output: md`
created
start
got 1
between
got 2
end`,
    hints: ["Calling numbers() doesn't run any of its body yet."],
  },
  {
    id: "py-it-countdown",
    conceptId: "py-iterators",
    type: "function",
    title: "Your first generator",
    difficulty: 1,
    prompt: md`Write a **generator** ´countdown(n)´ that yields n, n−1, …, 1. The tests call ´check´, which also confirms it's a generator.`,
    signature: { name: "check", params: [{ name: "n", type: "int" }], returns: "any" },
    starter: { python: md`
def countdown(n):
    pass


def check(n):
    """Used by the tests."""
    g = countdown(n)
    return [type(g).__name__, list(g)]` },
    tests: [
      { args: [3], expected: ["generator", [3, 2, 1]] },
      { args: [0], expected: ["generator", []] },
      { args: [1], expected: ["generator", [1]], hidden: true },
    ],
    solutions: { python: md`
def countdown(n):
    while n > 0:
        yield n
        n -= 1


def check(n):
    """Used by the tests."""
    g = countdown(n)
    return [type(g).__name__, list(g)]` },
    hints: ["A function containing yield is a generator function.", "Loop while n > 0: yield n, then decrease it."],
  },
  {
    id: "py-it-chunks",
    conceptId: "py-iterators",
    type: "function",
    title: "Chunks",
    difficulty: 2,
    prompt: md`Write a generator ´chunks(items, size)´ yielding consecutive lists of ´size´ items (the last may be shorter). The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "items", type: "int[]" }, { name: "size", type: "int" }], returns: "any" },
    starter: { python: md`
def chunks(items, size):
    pass


def check(items, size):
    """Used by the tests."""
    return list(chunks(items, size))` },
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [[1, 2], [3, 4], [5]] },
      { args: [[], 3], expected: [] },
      { args: [[1, 2, 3], 3], expected: [[1, 2, 3]], hidden: true },
    ],
    solutions: { python: md`
def chunks(items, size):
    for start in range(0, len(items), size):
        yield items[start:start + size]


def check(items, size):
    """Used by the tests."""
    return list(chunks(items, size))` },
    hints: ["range(0, len(items), size) gives each chunk's start.", "yield items[start:start + size]"],
  },
  {
    id: "py-it-fib",
    conceptId: "py-iterators",
    type: "function",
    title: "An infinite sequence",
    difficulty: 2,
    prompt: md`Write an **infinite** generator ´fib()´ yielding 0, 1, 1, 2, 3, 5, … forever. ´check´ takes the first n values with ´itertools.islice´, so your generator never has to stop.`,
    signature: { name: "check", params: [{ name: "n", type: "int" }], returns: "int[]" },
    starter: { python: md`
from itertools import islice


def fib():
    pass


def check(n):
    """Used by the tests."""
    return list(islice(fib(), n))` },
    tests: [
      { args: [7], expected: [0, 1, 1, 2, 3, 5, 8] },
      { args: [1], expected: [0] },
      { args: [12], expected: [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89], hidden: true },
    ],
    solutions: { python: md`
from itertools import islice


def fib():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b


def check(n):
    """Used by the tests."""
    return list(islice(fib(), n))` },
    hints: ["while True: is fine inside a generator: it only runs as far as asked.", "Keep two numbers a, b and update them together: a, b = b, a + b."],
  },
  {
    id: "py-it-fix-exhausted",
    conceptId: "py-iterators",
    type: "function",
    fix: true,
    title: "Fix: the empty second pass",
    difficulty: 2,
    prompt: md`´stats(nums)´ should return ´[sum of squares, count]´, but the count is always 0. A generator can only be consumed once. Fix it.`,
    signature: { name: "stats", params: [{ name: "nums", type: "int[]" }], returns: "int[]" },
    starter: { python: md`
def stats(nums):
    squares = (x * x for x in nums)
    total = sum(squares)
    count = len(list(squares))
    return [total, count]` },
    tests: [
      { args: [[1, 2, 3]], expected: [14, 3] },
      { args: [[]], expected: [0, 0] },
      { args: [[5]], expected: [25, 1], hidden: true },
    ],
    solutions: { python: md`
def stats(nums):
    squares = [x * x for x in nums]
    total = sum(squares)
    count = len(squares)
    return [total, count]` },
    hints: ["After sum() has pulled every value out of the generator, there is nothing left.", "Use a list (square brackets) when you need the values more than once."],
  },
  {
    id: "py-it-range-class",
    conceptId: "py-iterators",
    type: "function",
    title: "The iterator protocol by hand",
    difficulty: 3,
    prompt: md`A ´for´ loop calls ´iter()´ on the object, then ´next()´ until ´StopIteration´. Make ´Steps(start, stop, step)´ iterable by writing ´__iter__´ (return self) and ´__next__´ (return the next value or ´raise StopIteration´). The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "start", type: "int" }, { name: "stop", type: "int" }, { name: "step", type: "int" }], returns: "int[]" },
    starter: { python: md`
class Steps:
    def __init__(self, start, stop, step):
        self.current = start
        self.stop = stop
        self.step = step

    # Add __iter__ and __next__ here.


def check(start, stop, step):
    """Used by the tests."""
    return [x for x in Steps(start, stop, step)]` },
    tests: [
      { args: [0, 10, 3], expected: [0, 3, 6, 9] },
      { args: [5, 5, 1], expected: [] },
      { args: [1, 4, 1], expected: [1, 2, 3], hidden: true },
    ],
    solutions: { python: md`
class Steps:
    def __init__(self, start, stop, step):
        self.current = start
        self.stop = stop
        self.step = step

    def __iter__(self):
        return self

    def __next__(self):
        if self.current >= self.stop:
            raise StopIteration
        value = self.current
        self.current += self.step
        return value


def check(start, stop, step):
    """Used by the tests."""
    return [x for x in Steps(start, stop, step)]` },
    hints: ["__iter__ just returns self.", "__next__: if current has reached stop, raise StopIteration; otherwise return current and advance it."],
  },
  {
    id: "py-it-evens",
    conceptId: "py-iterators",
    type: "function",
    title: "Filtered generator",
    difficulty: 1,
    prompt: md`Write a generator ´evens_upto(n)´ yielding the even numbers from 0 to n inclusive. The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "n", type: "int" }], returns: "int[]" },
    starter: { python: md`
def evens_upto(n):
    pass


def check(n):
    """Used by the tests."""
    return list(evens_upto(n))` },
    tests: [
      { args: [7], expected: [0, 2, 4, 6] },
      { args: [0], expected: [0] },
      { args: [8], expected: [0, 2, 4, 6, 8], hidden: true },
    ],
    solutions: { python: md`
def evens_upto(n):
    for k in range(0, n + 1, 2):
        yield k


def check(n):
    """Used by the tests."""
    return list(evens_upto(n))` },
    hints: ["for k in range(0, n + 1, 2): yield k"],
  },

  // ── Functions as values ───────────────────────────────────────────────
  {
    id: "py-fun-predict",
    conceptId: "py-functional",
    type: "predict",
    title: "Functions are values",
    difficulty: 2,
    prompt: md`Functions can be stored, passed and returned like any other value. Predict the output.`,
    code: md`
def shout(s):
    return s.upper() + "!"

def apply(f, value):
    return f(value)

say = shout
print(apply(say, "hi"))
print(sorted(["bb", "a", "ccc"], key=len))
print(list(map(lambda n: n * 10, [1, 2])))`,
    output: md`
HI!
['a', 'bb', 'ccc']
[10, 20]`,
    hints: ["key=len sorts by each item's length."],
  },
  {
    id: "py-fun-sort-words",
    conceptId: "py-functional",
    type: "function",
    title: "Sort with a key",
    difficulty: 1,
    prompt: md`Write ´sort_words(words)´ ordering words by length (shortest first), ties alphabetically, ignoring case for the alphabetical part.`,
    signature: { name: "sort_words", params: [{ name: "words", type: "str[]" }], returns: "str[]" },
    tests: [
      { args: [["pear", "Fig", "apple", "kiwi"]], expected: ["Fig", "kiwi", "pear", "apple"] },
      { args: [["b", "A"]], expected: ["A", "b"] },
      { args: [[]], expected: [], hidden: true },
    ],
    solutions: { python: md`
def sort_words(words):
    return sorted(words, key=lambda w: (len(w), w.lower()))` },
    hints: ["key=lambda w: (len(w), w.lower())"],
  },
  {
    id: "py-fun-multiplier",
    conceptId: "py-functional",
    type: "function",
    title: "A function that makes functions",
    difficulty: 2,
    prompt: md`Write ´make_multiplier(k)´ that **returns a function** multiplying its argument by k. The inner function remembers k: that's a **closure**. The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "k", type: "int" }, { name: "xs", type: "int[]" }], returns: "int[]" },
    starter: { python: md`
def make_multiplier(k):
    pass


def check(k, xs):
    """Used by the tests."""
    times_k = make_multiplier(k)
    return [times_k(x) for x in xs]` },
    tests: [
      { args: [3, [1, 2, 3]], expected: [3, 6, 9] },
      { args: [0, [5]], expected: [0] },
      { args: [-1, [4, -4]], expected: [-4, 4], hidden: true },
    ],
    solutions: { python: md`
def make_multiplier(k):
    def multiply(x):
        return x * k
    return multiply


def check(k, xs):
    """Used by the tests."""
    times_k = make_multiplier(k)
    return [times_k(x) for x in xs]` },
    hints: ["Define a function inside make_multiplier and return it (without calling it).", "Or: return lambda x: x * k"],
  },
  {
    id: "py-fun-counter",
    conceptId: "py-functional",
    type: "function",
    title: "A closure with state",
    difficulty: 3,
    prompt: md`Write ´make_counter()´ returning a function that returns 1, then 2, then 3, … on successive calls. Each counter is independent. You'll need ´nonlocal´ to change the enclosing variable. The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "n", type: "int" }], returns: "any" },
    starter: { python: md`
def make_counter():
    pass


def check(n):
    """Used by the tests."""
    a = make_counter()
    b = make_counter()
    first = [a() for _ in range(n)]
    return [first, b()]` },
    tests: [
      { args: [3], expected: [[1, 2, 3], 1] },
      { args: [1], expected: [[1], 1] },
    ],
    solutions: { python: md`
def make_counter():
    count = 0
    def counter():
        nonlocal count
        count += 1
        return count
    return counter


def check(n):
    """Used by the tests."""
    a = make_counter()
    b = make_counter()
    first = [a() for _ in range(n)]
    return [first, b()]` },
    hints: ["Keep count = 0 in make_counter and return an inner function.", "Without nonlocal, count += 1 inside the inner function makes a new local variable and fails."],
  },
  {
    id: "py-fun-fix-late",
    conceptId: "py-functional",
    type: "function",
    fix: true,
    title: "Fix: every lambda sees the last i",
    difficulty: 3,
    prompt: md`´make_adders(n)´ should return functions that add 0, 1, …, n−1. They all add n−1 instead, because a lambda looks up ´i´ when it is **called**, not when it is made. Fix it. The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "n", type: "int" }, { name: "x", type: "int" }], returns: "int[]" },
    starter: { python: md`
def make_adders(n):
    adders = []
    for i in range(n):
        adders.append(lambda x: x + i)
    return adders


def check(n, x):
    """Used by the tests."""
    return [f(x) for f in make_adders(n)]` },
    tests: [
      { args: [3, 10], expected: [10, 11, 12] },
      { args: [1, 5], expected: [5] },
      { args: [4, 0], expected: [0, 1, 2, 3], hidden: true },
    ],
    solutions: { python: md`
def make_adders(n):
    adders = []
    for i in range(n):
        adders.append(lambda x, i=i: x + i)
    return adders


def check(n, x):
    """Used by the tests."""
    return [f(x) for f in make_adders(n)]` },
    hints: ["Default argument values are evaluated when the function is created.", "lambda x, i=i: x + i captures the current i."],
  },
  {
    id: "py-fun-top-words",
    conceptId: "py-functional",
    type: "function",
    title: "Top words",
    difficulty: 2,
    prompt: md`Write ´top_words(counts, k)´: given a dictionary of word counts, return the k words with the highest counts, highest first, ties alphabetically.`,
    signature: { name: "top_words", params: [{ name: "counts", type: "dict" }, { name: "k", type: "int" }], returns: "str[]" },
    tests: [
      { args: [{ the: 5, a: 5, cat: 2, sat: 1 }, 3], expected: ["a", "the", "cat"] },
      { args: [{ x: 1 }, 5], expected: ["x"] },
      { args: [{}, 2], expected: [], hidden: true },
    ],
    solutions: { python: md`
def top_words(counts, k):
    ordered = sorted(counts, key=lambda w: (-counts[w], w))
    return ordered[:k]` },
    hints: ["Sort the keys with key=lambda w: (-counts[w], w): the minus sign puts big counts first.", "Slice the first k."],
  },

  // ── Decorators ────────────────────────────────────────────────────────
  {
    id: "py-dec-predict",
    conceptId: "py-decorators",
    type: "predict",
    title: "What @ does",
    difficulty: 3,
    prompt: md`´@announce´ above ´def greet´ means ´greet = announce(greet)´. Predict the output.`,
    code: md`
def announce(func):
    def wrapper(name):
        print("before")
        result = func(name)
        print("after")
        return result
    return wrapper

@announce
def greet(name):
    print("hello", name)
    return len(name)

print(greet("ada"))`,
    output: md`
before
hello ada
after
3`,
    hints: ["Calling greet now calls wrapper, which calls the original greet in the middle."],
  },
  {
    id: "py-dec-count",
    conceptId: "py-decorators",
    type: "function",
    title: "Count the calls",
    difficulty: 2,
    prompt: md`Write a decorator ´count_calls´ that counts how many times the decorated function is called, in an attribute ´wrapper.calls´. Use ´functools.wraps´ so the function keeps its name. The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "n", type: "int" }], returns: "any" },
    starter: { python: md`
import functools


def count_calls(func):
    pass


def check(n):
    """Used by the tests."""
    @count_calls
    def square(x):
        return x * x
    results = [square(i) for i in range(n)]
    return [square.calls, square.__name__, results]` },
    tests: [
      { args: [3], expected: [3, "square", [0, 1, 4]] },
      { args: [0], expected: [0, "square", []] },
    ],
    solutions: { python: md`
import functools


def count_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)
    wrapper.calls = 0
    return wrapper


def check(n):
    """Used by the tests."""
    @count_calls
    def square(x):
        return x * x
    results = [square(i) for i in range(n)]
    return [square.calls, square.__name__, results]` },
    hints: ["Inside count_calls, define wrapper(*args, **kwargs) that adds 1 to wrapper.calls and returns func(*args, **kwargs).", "Set wrapper.calls = 0 before returning wrapper; decorate wrapper with @functools.wraps(func)."],
  },
  {
    id: "py-dec-fix-return",
    conceptId: "py-decorators",
    type: "function",
    fix: true,
    title: "Fix: the result goes missing",
    difficulty: 2,
    prompt: md`After decorating ´add´ with ´logged´, every call returns ´None´. Fix the decorator. The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "a", type: "int" }, { name: "b", type: "int" }], returns: "any" },
    starter: { python: md`
def logged(func):
    def wrapper(*args):
        print("calling", func.__name__, args)
        func(*args)
    return wrapper


@logged
def add(a, b):
    return a + b


def check(a, b):
    """Used by the tests."""
    return add(a, b)` },
    tests: [
      { args: [2, 3], expected: 5 },
      { args: [-1, 1], expected: 0, hidden: true },
    ],
    solutions: { python: md`
def logged(func):
    def wrapper(*args):
        print("calling", func.__name__, args)
        return func(*args)
    return wrapper


@logged
def add(a, b):
    return a + b


def check(a, b):
    """Used by the tests."""
    return add(a, b)` },
    hints: ["wrapper calls func but throws its result away.", "return func(*args)"],
  },
  {
    id: "py-dec-repeat",
    conceptId: "py-decorators",
    type: "function",
    title: "A decorator with an argument",
    difficulty: 3,
    prompt: md`Write ´repeat(times)´ so that ´@repeat(3)´ makes a function run 3 times and return a **list** of the results. ´repeat(times)´ returns the actual decorator. The tests call ´check´.`,
    signature: { name: "check", params: [{ name: "times", type: "int" }], returns: "any" },
    starter: { python: md`
def repeat(times):
    pass


def check(times):
    """Used by the tests."""
    state = {"n": 0}

    @repeat(times)
    def tick():
        state["n"] += 1
        return state["n"]

    return tick()` },
    tests: [
      { args: [3], expected: [1, 2, 3] },
      { args: [1], expected: [1] },
      { args: [0], expected: [], hidden: true },
    ],
    solutions: { python: md`
def repeat(times):
    def decorator(func):
        def wrapper(*args, **kwargs):
            return [func(*args, **kwargs) for _ in range(times)]
        return wrapper
    return decorator


def check(times):
    """Used by the tests."""
    state = {"n": 0}

    @repeat(times)
    def tick():
        state["n"] += 1
        return state["n"]

    return tick()` },
    hints: ["Three levels: repeat(times) returns decorator(func), which returns wrapper(*args).", "wrapper returns [func(*args, **kwargs) for _ in range(times)]."],
  },
  {
    id: "py-dec-cache",
    conceptId: "py-decorators",
    type: "function",
    title: "Make it fast with a cache",
    difficulty: 3,
    kind: "transfer",
    prompt: md`´paths(r, c)´ counts the routes from the top-left to the bottom-right of an r × c grid moving only right or down. The recursive version below is correct but recomputes the same sub-grids over and over: it takes exponential time. Make it fast **without changing the logic**, by decorating it with ´functools.cache´. It's timed on grids up to 200 × 200.`,
    signature: { name: "paths", params: [{ name: "r", type: "int" }, { name: "c", type: "int" }], returns: "int" },
    starter: { python: md`
import functools


def paths(r, c):
    if r == 1 or c == 1:
        return 1
    return paths(r - 1, c) + paths(r, c - 1)` },
    tests: [
      { args: [2, 2], expected: 2 },
      { args: [3, 3], expected: 6 },
      { args: [1, 5], expected: 1 },
      { args: [10, 10], expected: 48620, hidden: true },
    ],
    perf: {
      gen: (n) => [n, n],
      sizes: [8, 11, 14, 200],
      target: "O(r·c) with memoisation",
      maxExponent: 99,
      limitMs: 300,
    },
    solutions: { python: md`
import functools


@functools.cache
def paths(r, c):
    if r == 1 or c == 1:
        return 1
    return paths(r - 1, c) + paths(r, c - 1)` },
    naive: { python: md`
def paths(r, c):
    if r == 1 or c == 1:
        return 1
    return paths(r - 1, c) + paths(r, c - 1)` },
    complexity: { time: "O(r·c)", space: "O(r·c)" },
    hints: ["Try it as is: the tests pass, but Submit times it on large grids.", "Put @functools.cache on the line above def paths. Each (r, c) is then computed once and remembered."],
    explanation: md`Without a cache, ´paths(r, c)´ makes about as many calls as the answer itself, which grows exponentially. With ´@functools.cache´ each of the r·c argument pairs is computed once and looked up afterwards. This is **memoisation**, the idea behind dynamic programming.`,
  },

  // ── Standard library ──────────────────────────────────────────────────
  {
    id: "py-std-predict",
    conceptId: "py-stdlib",
    type: "predict",
    title: "Counter and defaultdict",
    difficulty: 2,
    prompt: md`Predict the output.`,
    code: md`
from collections import Counter, defaultdict

c = Counter("abracadabra")
print(c["a"], c["z"])
print(c.most_common(2))

groups = defaultdict(list)
for word in ["ant", "bee", "asp"]:
    groups[word[0]].append(word)
print(dict(groups))`,
    output: md`
5 0
[('a', 5), ('b', 2)]
{'a': ['ant', 'asp'], 'b': ['bee']}`,
    hints: ["A Counter returns 0 for missing keys instead of raising KeyError.", "b and r both appear twice; most_common keeps the first one seen on a tie."],
  },
  {
    id: "py-std-top-k",
    conceptId: "py-stdlib",
    type: "function",
    title: "Most frequent words",
    difficulty: 2,
    prompt: md`Write ´top_k(words, k)´ returning the k most frequent words, most frequent first, ties alphabetically. Use ´Counter´.`,
    signature: { name: "top_k", params: [{ name: "words", type: "str[]" }, { name: "k", type: "int" }], returns: "str[]" },
    tests: [
      { args: [["b", "a", "b", "c", "a", "b"], 2], expected: ["b", "a"] },
      { args: [["x", "y"], 2], expected: ["x", "y"], note: "tie: alphabetical" },
      { args: [["q"], 3], expected: ["q"], hidden: true },
    ],
    solutions: { python: md`
from collections import Counter


def top_k(words, k):
    counts = Counter(words)
    return sorted(counts, key=lambda w: (-counts[w], w))[:k]` },
    hints: ["counts = Counter(words)", "most_common breaks ties by first appearance, so sort yourself: key=lambda w: (-counts[w], w)."],
  },
  {
    id: "py-std-anagram-groups",
    conceptId: "py-stdlib",
    type: "function",
    title: "Group anagrams",
    difficulty: 2,
    prompt: md`Write ´group_anagrams(words)´ grouping words that are anagrams of each other. Any order of groups (and of words within a group) is accepted. A ´defaultdict(list)´ keyed by the sorted letters does it in one pass.`,
    signature: { name: "group_anagrams", params: [{ name: "words", type: "str[]" }], returns: "str[][]" },
    tests: [
      { args: [["eat", "tea", "tan", "ate", "nat", "bat"]], expected: [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]] },
      { args: [[""]], expected: [[""]] },
      { args: [["ab", "ba", "abc"]], expected: [["ab", "ba"], ["abc"]], hidden: true },
    ],
    compare: { mode: "unordered-deep" },
    solutions: { python: md`
from collections import defaultdict


def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        groups["".join(sorted(w))].append(w)
    return list(groups.values())` },
    hints: ["Anagrams have the same sorted letters: \"\".join(sorted(w)).", "Use that as the key of a defaultdict(list)."],
  },
  {
    id: "py-std-hot-potato",
    conceptId: "py-stdlib",
    type: "function",
    title: "Hot potato with a deque",
    difficulty: 2,
    prompt: md`Players stand in a circle. The potato is passed k times, then whoever holds it is out; passing continues from the next player. Write ´elimination_order(names, k)´ returning the order players leave. ´deque.rotate(-k)´ moves the first k players to the back efficiently.`,
    signature: { name: "elimination_order", params: [{ name: "names", type: "str[]" }, { name: "k", type: "int" }], returns: "str[]" },
    tests: [
      { args: [["a", "b", "c", "d"], 1], expected: ["b", "d", "c", "a"] },
      { args: [["solo"], 5], expected: ["solo"] },
      { args: [["a", "b", "c"], 0], expected: ["a", "b", "c"], hidden: true },
    ],
    solutions: { python: md`
from collections import deque


def elimination_order(names, k):
    circle = deque(names)
    out = []
    while circle:
        circle.rotate(-k)
        out.append(circle.popleft())
    return out` },
    hints: ["Put the names in a deque.", "Repeat: rotate(-k), then popleft() is the player who is out."],
  },
  {
    id: "py-std-ranks",
    conceptId: "py-stdlib",
    type: "function",
    title: "How many at or below? (bisect)",
    difficulty: 3,
    kind: "transfer",
    prompt: md`For each query, count how many scores are ´<=´ it. Write ´count_at_most(scores, queries)´. Timed with up to 16,000 scores and 16,000 queries: scanning all scores for every query is too slow. Sort once, then use ´bisect.bisect_right´, which binary-searches a sorted list.`,
    signature: { name: "count_at_most", params: [{ name: "scores", type: "int[]" }, { name: "queries", type: "int[]" }], returns: "int[]" },
    tests: [
      { args: [[5, 1, 3], [0, 3, 10]], expected: [0, 2, 3] },
      { args: [[], [1]], expected: [0] },
      { args: [[2, 2, 2], [2, 1]], expected: [3, 0], hidden: true },
    ],
    perf: {
      gen: (n, rng) => [Array.from({ length: n }, () => rng.int(0, 1_000_000)), Array.from({ length: n }, () => rng.int(0, 1_000_000))],
      sizes: [1000, 2000, 4000, 8000, 16000],
      target: "O((n + q) log n)",
      maxExponent: 1.4,
      limitMs: 250,
    },
    solutions: { python: md`
import bisect


def count_at_most(scores, queries):
    ordered = sorted(scores)
    return [bisect.bisect_right(ordered, q) for q in queries]` },
    naive: { python: md`
def count_at_most(scores, queries):
    return [sum(1 for s in scores if s <= q) for q in queries]` },
    complexity: { time: "O((n + q) log n)", space: "O(n)" },
    hints: ["Sort the scores once.", "bisect_right(sorted_list, q) is the number of items <= q."],
  },
  {
    id: "py-std-orders",
    conceptId: "py-stdlib",
    type: "function",
    title: "All arrangements",
    difficulty: 2,
    prompt: md`Write ´arrangements(letters)´ returning every distinct ordering of the letters as strings, sorted. Use ´itertools.permutations´.`,
    signature: { name: "arrangements", params: [{ name: "letters", type: "str" }], returns: "str[]" },
    tests: [
      { args: ["abc"], expected: ["abc", "acb", "bac", "bca", "cab", "cba"] },
      { args: ["aab"], expected: ["aab", "aba", "baa"], note: "repeated letters: distinct only" },
      { args: [""], expected: [""], hidden: true },
    ],
    solutions: { python: md`
from itertools import permutations


def arrangements(letters):
    return sorted({"".join(p) for p in permutations(letters)})` },
    hints: ["permutations(\"abc\") yields tuples of letters.", "Join each tuple, put them in a set to drop duplicates, then sort."],
  },
  {
    id: "py-std-first-unique",
    conceptId: "py-stdlib",
    type: "function",
    title: "First unique character",
    difficulty: 1,
    prompt: md`Write ´first_unique(s)´ returning the index of the first character that appears exactly once, or −1.`,
    signature: { name: "first_unique", params: [{ name: "s", type: "str" }], returns: "int" },
    tests: [
      { args: ["leetcode"], expected: 0 },
      { args: ["loveleetcode"], expected: 2 },
      { args: ["aabb"], expected: -1 },
      { args: [""], expected: -1, hidden: true },
    ],
    solutions: { python: md`
from collections import Counter


def first_unique(s):
    counts = Counter(s)
    for i, ch in enumerate(s):
        if counts[ch] == 1:
            return i
    return -1` },
    hints: ["Count everything first with Counter, then scan for the first count of 1."],
  },
  {
    id: "py-std-predict-2",
    conceptId: "py-stdlib",
    type: "predict",
    title: "Heaps and deques",
    difficulty: 3,
    prompt: md`´heapq´ keeps the smallest item at index 0; ´heappop´ removes it. Predict the output.`,
    code: md`
import heapq
from collections import deque

h = [5, 1, 8, 3]
heapq.heapify(h)
print(heapq.heappop(h), heapq.heappop(h))
print(heapq.nsmallest(2, [9, 4, 7, 1]))

d = deque([1, 2, 3])
d.appendleft(0)
d.append(4)
print(d.popleft(), d.pop(), list(d))`,
    output: md`
1 3
[1, 4]
0 4 [1, 2, 3]`,
    hints: ["Each heappop returns the smallest remaining item."],
  },

  // ── Recursion ─────────────────────────────────────────────────────────
  {
    id: "py-rec-predict",
    conceptId: "py-recursion",
    type: "predict",
    title: "Down and back up",
    difficulty: 3,
    prompt: md`Each call waits for the call it made to finish. Predict the output.`,
    code: md`
def show(n):
    if n == 0:
        print("base")
        return
    print("down", n)
    show(n - 1)
    print("up", n)

show(2)`,
    output: md`
down 2
down 1
base
up 1
up 2`,
    hints: ["The 'up' lines run as each call returns, innermost first."],
  },
  {
    id: "py-rec-sum",
    conceptId: "py-recursion",
    type: "function",
    title: "Sum without a loop",
    difficulty: 1,
    prompt: md`Write ´total(nums)´ recursively, **without loops**: the sum of an empty list is 0; otherwise it's the first item plus the total of the rest.`,
    signature: { name: "total", params: [{ name: "nums", type: "int[]" }], returns: "int" },
    tests: [
      { args: [[1, 2, 3]], expected: 6 },
      { args: [[]], expected: 0 },
      { args: [[-5, 5, 10]], expected: 10, hidden: true },
    ],
    forbid: [{ pattern: "\\b(for|while|sum)\\b", message: "Solve it recursively: no for, while or sum()." }],
    solutions: { python: md`
def total(nums):
    if not nums:
        return 0
    return nums[0] + total(nums[1:])` },
    hints: ["Base case: if not nums: return 0.", "Recursive case: nums[0] + total(nums[1:])."],
  },
  {
    id: "py-rec-fix-base",
    conceptId: "py-recursion",
    type: "function",
    fix: true,
    title: "Fix: infinite recursion",
    difficulty: 1,
    prompt: md`´factorial´ never stops calling itself and hits Python's recursion limit. Fix it (´factorial(0)´ is 1).`,
    signature: { name: "factorial", params: [{ name: "n", type: "int" }], returns: "int" },
    starter: { python: md`
def factorial(n):
    return n * factorial(n - 1)` },
    tests: [
      { args: [5], expected: 120 },
      { args: [0], expected: 1 },
      { args: [1], expected: 1, hidden: true },
    ],
    solutions: { python: md`
def factorial(n):
    if n == 0:
        return 1
    return n * factorial(n - 1)` },
    hints: ["Every recursive function needs a base case that returns without recursing.", "if n == 0: return 1"],
  },
  {
    id: "py-rec-power",
    conceptId: "py-recursion",
    type: "function",
    title: "Fast power",
    difficulty: 3,
    prompt: md`Write ´power(x, n)´ computing x to the n (n ≥ 0) recursively using **halving**: x^n = (x^(n/2))² when n is even. That needs only about log₂ n multiplications. Don't use ´**´ or ´pow´.`,
    signature: { name: "power", params: [{ name: "x", type: "int" }, { name: "n", type: "int" }], returns: "int" },
    tests: [
      { args: [2, 10], expected: 1024 },
      { args: [3, 0], expected: 1 },
      { args: [5, 3], expected: 125 },
      { args: [2, 62], expected: 4611686018427387904, hidden: true },
    ],
    forbid: [{ pattern: "\\*\\*|\\bpow\\(", message: "Compute it with multiplication and halving, without ** or pow()." }],
    solutions: { python: md`
def power(x, n):
    if n == 0:
        return 1
    half = power(x, n // 2)
    if n % 2 == 0:
        return half * half
    return half * half * x` },
    hints: ["Compute half = power(x, n // 2) once.", "Even n: half * half. Odd n: half * half * x."],
  },
  {
    id: "py-rec-flatten",
    conceptId: "py-recursion",
    type: "function",
    title: "Flatten any depth",
    difficulty: 2,
    prompt: md`Write ´deep_flatten(items)´: items may contain numbers or lists, nested to any depth. Return all the numbers in order. ´[1, [2, [3, [4]]], 5]´ → ´[1, 2, 3, 4, 5]´.`,
    signature: { name: "deep_flatten", params: [{ name: "items", type: "any" }], returns: "int[]" },
    tests: [
      { args: [[1, [2, [3, [4]]], 5]], expected: [1, 2, 3, 4, 5] },
      { args: [[]], expected: [] },
      { args: [[[[]], [7]]], expected: [7], hidden: true },
    ],
    solutions: { python: md`
def deep_flatten(items):
    out = []
    for item in items:
        if isinstance(item, list):
            out.extend(deep_flatten(item))
        else:
            out.append(item)
    return out` },
    hints: ["isinstance(item, list) tells you whether to recurse.", "A loop over the top level is fine; recurse into each sub-list."],
  },
  {
    id: "py-rec-binary",
    conceptId: "py-recursion",
    type: "function",
    title: "All binary strings",
    difficulty: 2,
    prompt: md`Write ´binary_strings(n)´ returning every string of n characters made of 0s and 1s, in increasing order. Every such string is "0" or "1" followed by a string of length n − 1.`,
    signature: { name: "binary_strings", params: [{ name: "n", type: "int" }], returns: "str[]" },
    tests: [
      { args: [2], expected: ["00", "01", "10", "11"] },
      { args: [0], expected: [""] },
      { args: [3], expected: ["000", "001", "010", "011", "100", "101", "110", "111"], hidden: true },
    ],
    solutions: { python: md`
def binary_strings(n):
    if n == 0:
        return [""]
    shorter = binary_strings(n - 1)
    return ["0" + s for s in shorter] + ["1" + s for s in shorter]` },
    hints: ["Base case: n == 0 gives [\"\"] (one empty string).", "Prefix \"0\" to every shorter string, then \"1\"."],
  },
  {
    id: "py-rec-palindrome",
    conceptId: "py-recursion",
    type: "function",
    title: "Recursive palindrome",
    difficulty: 1,
    prompt: md`Write ´is_pal(s)´ recursively: a string is a palindrome if it's shorter than 2, or its first and last characters match and the middle is a palindrome.`,
    signature: { name: "is_pal", params: [{ name: "s", type: "str" }], returns: "bool" },
    tests: [
      { args: ["racecar"], expected: true },
      { args: ["ab"], expected: false },
      { args: [""], expected: true },
      { args: ["abca"], expected: false, hidden: true },
    ],
    forbid: [{ pattern: "\\[::-1\\]", message: "Solve it recursively rather than reversing the string." }],
    solutions: { python: md`
def is_pal(s):
    if len(s) < 2:
        return True
    return s[0] == s[-1] and is_pal(s[1:-1])` },
    hints: ["Base case: len(s) < 2.", "s[1:-1] is the middle."],
  },
  {
    id: "py-rec-digits",
    conceptId: "py-recursion",
    type: "function",
    title: "Digital root",
    difficulty: 2,
    prompt: md`Write ´digital_root(n)´: add up n's digits; if the result has more than one digit, repeat. ´digital_root(9875)´ → 9+8+7+5 = 29 → 2+9 = 11 → 2.`,
    signature: { name: "digital_root", params: [{ name: "n", type: "int" }], returns: "int" },
    tests: [
      { args: [9875], expected: 2 },
      { args: [7], expected: 7 },
      { args: [0], expected: 0, hidden: true },
      { args: [99999999], expected: 9, hidden: true },
    ],
    solutions: { python: md`
def digit_sum(n):
    if n < 10:
        return n
    return n % 10 + digit_sum(n // 10)


def digital_root(n):
    if n < 10:
        return n
    return digital_root(digit_sum(n))` },
    hints: ["Write a recursive digit_sum first: n % 10 is the last digit, n // 10 drops it.", "digital_root(n) = n if n < 10 else digital_root(digit_sum(n))."],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "py-errors",
    language: "python",
    minutes: 30,
    objective: "Read tracebacks calmly, handle expected failures with try/except, raise your own errors, and debug systematically.",
    stages: [
      {
        kind: "read",
        title: "Reading a traceback",
        body: md`
When something goes wrong at run time Python raises an **exception**. The traceback lists the calls that led there, most recent last. Read it **from the bottom**: the last line says what went wrong, the line above it says where.

´´´python error
def average(nums):
    return sum(nums) / len(nums)

def report(groups):
    for name, nums in groups.items():
        print(name, average(nums))

report({"a": [1, 2, 3], "b": []})
´´´

The bottom line names the exception type (´ZeroDivisionError´) and the line it happened on. The ´b´ group is empty. A systematic way to debug:

1. Read the last line: what kind of error, on which line?
2. Find which **values** made it happen (print them, or use **Step through**).
3. Form a guess, change one thing, run again.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-err-predict" },
      {
        kind: "read",
        title: "Handling and raising",
        body: md`
Some failures are expected: a user types "abc" where a number belongs, a file is missing. ´try´/´except´ handles them. Catch the **specific** exception you expect; a bare ´except:´ also hides real bugs.

´´´python
for text in ["12", "twelve", "7"]:
    try:
        n = int(text)
    except ValueError:
        print(repr(text), "isn't a number")
    else:
        print(n * 2)
´´´

Your own functions should ´raise´ when they're given something they can't handle, rather than returning a misleading value:

´´´python
def set_age(age):
    if not 0 <= age <= 150:
        raise ValueError(f"age out of range: {age}")
    return age

try:
    set_age(200)
except ValueError as e:
    print("Rejected:", e)
´´´`,
      },
      { kind: "exercise", title: "try/except", exerciseId: "py-err-safe-int" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-err-fix-except" },
      { kind: "exercise", title: "raise", exerciseId: "py-err-raise" },
      { kind: "exercise", title: "Messy data", exerciseId: "py-err-total-valid" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do you read a traceback, and when should code catch an exception versus let it propagate or raise its own?`,
        keyIdeas: ["Read from the bottom: the exception type and message, then the line where it happened", "Catch specific exceptions you expect and can handle", "Raise an exception when a function receives input it can't sensibly handle; don't hide bugs with a bare except"],
        modelAnswer: md`Start at the last line (the type and message), then the line just above, which is where it happened; earlier lines show how the program got there. Catch an exception only when it's an expected situation you can deal with, and catch that specific type. When a function can't do its job with the input it was given, ´raise´ a clear error instead of returning a wrong value.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-err-dig", "py-err-predict-2"], pass: 1 },
    ],
  },
  {
    conceptId: "py-classes",
    language: "python",
    minutes: 35,
    objective: "Define classes with __init__, attributes and methods, and create objects that each keep their own state.",
    stages: [
      {
        kind: "read",
        title: "Data and behaviour together",
        body: md`
A **class** is a blueprint; each **object** made from it has its own data (attributes) and shares the class's functions (methods). ´__init__´ runs when an object is created; ´self´ is the object a method is working on.

´´´python
class Dog:
    def __init__(self, name, tricks=None):
        self.name = name
        self.tricks = tricks or []

    def learn(self, trick):
        self.tricks.append(trick)
        return len(self.tricks)

    def describe(self):
        return f"{self.name} knows {', '.join(self.tricks) or 'nothing yet'}"

rex = Dog("Rex")
fido = Dog("Fido", ["sit"])
rex.learn("roll")
print(rex.describe())
print(fido.describe())
´´´

´rex.learn("roll")´ is the same as ´Dog.learn(rex, "roll")´: Python passes the object as ´self´.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-cls-predict" },
      {
        kind: "read",
        title: "Designing a class",
        body: md`
Good classes keep their data consistent: methods are the only way to change it, and they check the rules. Here a queue refuses to grow past its capacity:

´´´python
class BoundedQueue:
    def __init__(self, capacity):
        self.capacity = capacity
        self.items = []

    def push(self, item):
        if len(self.items) >= self.capacity:
            return False
        self.items.append(item)
        return True

    def pop(self):
        return self.items.pop(0) if self.items else None

q = BoundedQueue(2)
print(q.push("a"), q.push("b"), q.push("c"))
print(q.pop(), q.pop(), q.pop())
´´´

Each test in the next exercises creates an object and calls a sequence of methods, the same way the "design" problems in coding interviews are checked.`,
      },
      { kind: "exercise", title: "Your first class", exerciseId: "py-cls-counter" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-cls-fix-self" },
      { kind: "exercise", title: "Rules in methods", exerciseId: "py-cls-bank" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What are ´__init__´ and ´self´, and why does ´items = []´ inside ´__init__´ not give the object an ´items´ attribute?`,
        keyIdeas: ["__init__ runs when an object is created, to set up its attributes", "self is the particular object a method is called on", "A plain assignment makes a local variable; self.items = [] stores it on the object"],
        modelAnswer: md`´__init__´ is called automatically when you create an object, to give it its starting attributes. ´self´ is that object, passed to every method so it can read and change its own data. ´items = []´ is just a local variable that vanishes when ´__init__´ returns; ´self.items = []´ attaches the list to the object.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-cls-rect", "py-cls-thermostat"], pass: 1 },
    ],
  },
  {
    conceptId: "py-dunder",
    language: "python",
    minutes: 30,
    objective: "Make your objects print, compare, sort, hash and act like containers with special methods, or let @dataclass write them.",
    stages: [
      {
        kind: "read",
        title: "Hooks into Python's syntax",
        body: md`
Methods with double underscores ("dunder" methods) are called by Python's own syntax: ´a + b´ calls ´a.__add__(b)´, ´a == b´ calls ´__eq__´, ´a < b´ calls ´__lt__´, ´len(a)´ calls ´__len__´, ´x in a´ calls ´__contains__´, and printing uses ´__repr__´ (or ´__str__´).

´´´python
class Vec:
    def __init__(self, x, y):
        self.x, self.y = x, y
    def __add__(self, other):
        return Vec(self.x + other.x, self.y + other.y)
    def __eq__(self, other):
        return (self.x, self.y) == (other.x, other.y)
    def __repr__(self):
        return f"Vec({self.x}, {self.y})"

print(Vec(1, 2) + Vec(3, 4))
print(Vec(1, 2) == Vec(1, 2))
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-dun-predict" },
      {
        kind: "read",
        title: "Dataclasses",
        body: md`
For classes that mainly hold data, ´@dataclass´ generates ´__init__´, ´__repr__´ and ´__eq__´ from the fields. ´order=True´ adds comparisons (field by field), and ´frozen=True´ makes objects unchangeable and hashable, so they can go in sets and be dictionary keys.

´´´python
from dataclasses import dataclass

@dataclass(order=True, frozen=True)
class Point:
    x: int
    y: int

pts = [Point(2, 1), Point(1, 5), Point(1, 2)]
print(sorted(pts))
print(Point(1, 2) in {Point(1, 2)})
´´´`,
      },
      { kind: "exercise", title: "Operators", exerciseId: "py-dun-money" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-dun-fix-hash" },
      { kind: "exercise", title: "Dataclass ordering", exerciseId: "py-dun-dataclass" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Which special methods make ´print(obj)´, ´a == b´, ´sorted(objs)´ and ´{obj}´ work, and what does ´@dataclass´ write for you?`,
        keyIdeas: ["__repr__ (or __str__) for printing", "__eq__ for ==; __lt__ for sorting and min/max", "__hash__ for sets and dict keys, consistent with __eq__", "@dataclass generates __init__, __repr__, __eq__ (and ordering/hash with options)"],
        modelAnswer: md`Printing uses ´__repr__´ (or ´__str__´), ´==´ uses ´__eq__´, sorting needs ´__lt__´, and putting an object in a set needs ´__hash__´ that agrees with ´__eq__´. ´@dataclass´ writes ´__init__´, ´__repr__´ and ´__eq__´ from the fields; ´order=True´ adds comparisons and ´frozen=True´ makes it immutable and hashable.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-dun-len-contains", "py-dun-predict-2"], pass: 1 },
    ],
  },
  {
    conceptId: "py-iterators",
    language: "python",
    minutes: 30,
    objective: "Understand how for loops pull values from iterators, and write generators that produce values lazily.",
    stages: [
      {
        kind: "read",
        title: "What a for loop really does",
        body: md`
´for x in thing´ calls ´iter(thing)´ to get an **iterator**, then calls ´next()´ on it until it raises ´StopIteration´:

´´´python
it = iter(["a", "b"])
print(next(it))
print(next(it))
try:
    next(it)
except StopIteration:
    print("finished")
´´´

A **generator function** (one containing ´yield´) is the easy way to make an iterator. Each ´yield´ hands out a value and **pauses** the function until the next value is requested.

´´´python
def squares(n):
    for k in range(n):
        yield k * k

print(list(squares(5)))
print(sum(squares(1000)))
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-it-predict" },
      {
        kind: "read",
        title: "Lazy pipelines",
        body: md`
Generators don't build the whole sequence in memory, so they can be huge or even infinite. A generator **expression** looks like a comprehension with parentheses. Chained together they form a pipeline that processes one item at a time:

´´´python
from itertools import count, islice

evens = (n for n in count() if n % 2 == 0)     # infinite!
squares = (n * n for n in evens)
print(list(islice(squares, 5)))
´´´

The catch: an iterator can be used **once**. After it's exhausted, looping again gives nothing.`,
      },
      { kind: "exercise", title: "Your first generator", exerciseId: "py-it-countdown" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-it-fix-exhausted" },
      { kind: "exercise", title: "Chunks", exerciseId: "py-it-chunks" },
      { kind: "exercise", title: "Infinite", exerciseId: "py-it-fib" },
      { kind: "exercise", title: "The protocol by hand", exerciseId: "py-it-range-class" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What happens step by step when a ´for´ loop runs over a generator? Why can't you loop over the same generator twice?`,
        keyIdeas: ["for calls iter() then next() repeatedly until StopIteration", "The generator runs until the next yield, hands out the value and pauses", "Once it has finished it stays exhausted; there's no rewinding"],
        modelAnswer: md`The loop calls ´iter()´ on the generator (which returns itself) and then ´next()´ for each item. Each ´next()´ resumes the function until it reaches ´yield´, which hands out a value and pauses it. When the function ends, ´StopIteration´ ends the loop. The generator keeps no copy of the values, so a second loop finds it already finished.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-it-evens", "py-it-predict"], pass: 1 },
    ],
  },
  {
    conceptId: "py-functional",
    language: "python",
    minutes: 30,
    objective: "Treat functions as values: pass them to sorted, map and filter, write lambdas, and build closures.",
    stages: [
      {
        kind: "read",
        title: "Passing functions around",
        body: md`
A function is an object like any other: you can store it in a variable, put it in a list, pass it to another function, or return it. Many tools take a function as an argument:

´´´python
words = ["banana", "Apple", "cherry", "fig"]
print(sorted(words))                       # capitals sort first
print(sorted(words, key=str.lower))        # compare lowercased
print(sorted(words, key=len, reverse=True))
print(max(words, key=len))
print(list(filter(lambda w: "a" in w, words)))
´´´

´lambda args: expression´ makes a small unnamed function. Use it for one-line keys; use ´def´ for anything bigger.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-fun-predict" },
      {
        kind: "read",
        title: "Closures",
        body: md`
A function defined inside another function can use the outer function's variables, even after the outer function has returned. It **closes over** them:

´´´python
def make_greeter(greeting):
    def greet(name):
        return f"{greeting}, {name}!"
    return greet

hello = make_greeter("Hello")
howdy = make_greeter("Howdy")
print(hello("Ada"), howdy("Alan"))
´´´

To **change** an enclosing variable (not just read it), declare it ´nonlocal´ inside the inner function.`,
      },
      { kind: "exercise", title: "Keys", exerciseId: "py-fun-sort-words" },
      { kind: "exercise", title: "Return a function", exerciseId: "py-fun-multiplier" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-fun-fix-late" },
      { kind: "exercise", title: "State in a closure", exerciseId: "py-fun-counter" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What is a closure? Explain why ´lambda x: x + i´ created in a loop sees the last value of ´i´.`,
        keyIdeas: ["A closure is an inner function that remembers variables from the enclosing scope", "It refers to the variable itself, not a snapshot of its value", "The lambda reads i when called, after the loop has finished; i=i as a default captures the current value"],
        modelAnswer: md`A closure is a function that keeps access to variables from the scope where it was defined. It holds on to the variable, not its value at that moment. Every lambda made in the loop refers to the same ´i´, and they're called after the loop has finished, when ´i´ holds its last value. A default argument (´i=i´) is evaluated at creation time, so it captures each value.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-fun-top-words", "py-fun-predict"], pass: 1 },
    ],
  },
  {
    conceptId: "py-decorators",
    language: "python",
    minutes: 30,
    objective: "Write decorators that wrap functions with extra behaviour, including ones that take arguments, and use functools.cache.",
    stages: [
      {
        kind: "read",
        title: "Functions that wrap functions",
        body: md`
A **decorator** takes a function and returns a new function that usually calls the original with something extra around it. ´@timed´ above a ´def´ is shorthand for ´f = timed(f)´.

´´´python
import functools
import time

def timed(func):
    @functools.wraps(func)          # keep the original name and docstring
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        ms = (time.perf_counter() - start) * 1000
        print(f"{func.__name__} took {ms:.2f} ms")
        return result
    return wrapper

@timed
def total(n):
    return sum(range(n))

print(total(100000))
´´´

´*args, **kwargs´ accept any arguments and pass them straight through.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-dec-predict" },
      {
        kind: "read",
        title: "Caching",
        body: md`
The most useful decorator in the standard library is ´functools.cache´: it remembers each set of arguments and its result, so repeated calls are instant. On recursive functions that recompute the same sub-problems it changes exponential time into polynomial time.

´´´python
import functools

calls = 0

@functools.cache
def fib(n):
    global calls
    calls += 1
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(80), "computed with", calls, "calls")
´´´

Remove the ´@functools.cache´ line and try ´fib(25)´ to feel the difference.`,
      },
      { kind: "exercise", title: "Your first decorator", exerciseId: "py-dec-count" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-dec-fix-return" },
      { kind: "exercise", title: "Decorators with arguments", exerciseId: "py-dec-repeat" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What does ´@deco´ above a function definition do? Why should a wrapper return the wrapped function's result, and what is ´functools.wraps´ for?`,
        keyIdeas: ["@deco means f = deco(f): the name now refers to the returned wrapper", "The wrapper must return func(...)'s result or callers get None", "functools.wraps copies the name and docstring onto the wrapper"],
        modelAnswer: md`´@deco´ replaces the function with whatever ´deco(f)´ returns, usually a wrapper that calls ´f´ with extra behaviour around it. Callers now get the wrapper's return value, so it must return the original result. ´functools.wraps´ copies ´__name__´, the docstring and other metadata so the wrapper still looks like the original.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-dec-cache"], pass: 1 },
    ],
  },
  {
    conceptId: "py-stdlib",
    language: "python",
    minutes: 35,
    objective: "Reach for Counter, defaultdict, deque, heapq, bisect and itertools instead of re-inventing them.",
    stages: [
      {
        kind: "read",
        title: "collections",
        body: md`
- ´Counter´: counts things; ´most_common(k)´; missing keys count as 0.
- ´defaultdict(list)´: a dictionary that creates a default value for a missing key.
- ´deque´: a list with fast appends **and pops at both ends** (´list.pop(0)´ is slow on long lists).

´´´python
from collections import Counter, defaultdict, deque

print(Counter("mississippi").most_common(3))

by_len = defaultdict(list)
for w in ["hi", "yo", "hey", "a"]:
    by_len[len(w)].append(w)
print(dict(by_len))

line = deque(["ann", "bob"])
line.append("cat")
print(line.popleft(), list(line))
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-std-predict" },
      {
        kind: "read",
        title: "heapq, bisect, itertools",
        body: md`
- ´heapq´ keeps a list as a **min-heap**: the smallest item is always at index 0, and push/pop cost O(log n). Perfect for "repeatedly take the smallest".
- ´bisect´ binary-searches a **sorted** list in O(log n).
- ´itertools´ has building blocks for loops: ´permutations´, ´combinations´, ´product´, ´accumulate´, ´islice´, ´groupby´ and more.

´´´python
import heapq, bisect, itertools

tasks = [(3, "write"), (1, "plan"), (2, "test")]
heapq.heapify(tasks)
print([heapq.heappop(tasks)[1] for _ in range(3)])

grades = [50, 60, 70, 80, 90]
print(bisect.bisect_right(grades, 73))    # how many grades are <= 73

print(list(itertools.combinations("abc", 2)))
print(list(itertools.accumulate([1, 2, 3, 4])))
´´´`,
      },
      { kind: "exercise", title: "Counter", exerciseId: "py-std-top-k" },
      { kind: "exercise", title: "defaultdict", exerciseId: "py-std-anagram-groups" },
      { kind: "exercise", title: "deque", exerciseId: "py-std-hot-potato" },
      { kind: "exercise", title: "bisect, and speed", exerciseId: "py-std-ranks" },
      { kind: "exercise", title: "itertools", exerciseId: "py-std-orders" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Name the standard-library tool you'd use for each: counting items; grouping into lists by key; a fast queue; repeatedly taking the smallest item; searching a sorted list.`,
        keyIdeas: ["Counter for counting", "defaultdict(list) for grouping", "deque for a queue (fast popleft)", "heapq for repeatedly taking the smallest", "bisect for binary search in a sorted list"],
        modelAnswer: md`Counting: ´collections.Counter´. Grouping: ´defaultdict(list)´. Queue: ´collections.deque´, whose ´popleft´ is O(1). Smallest-first processing: ´heapq´ (a min-heap). Searching a sorted list: ´bisect´, which binary-searches in O(log n).`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-std-first-unique", "py-std-predict-2"], pass: 1 },
    ],
  },
  {
    conceptId: "py-recursion",
    language: "python",
    minutes: 35,
    objective: "Solve problems by reducing them to smaller copies of themselves: base cases, recursive cases and the call stack.",
    stages: [
      {
        kind: "read",
        title: "A function that calls itself",
        body: md`
A **recursive** function solves a problem by calling itself on a smaller version of it. Two parts:

1. **Base case**: small enough to answer directly.
2. **Recursive case**: shrink the problem, call yourself, build the answer from the result.

´´´python
def count_down(n):
    if n == 0:                 # base case
        print("liftoff")
        return
    print(n)
    count_down(n - 1)          # smaller problem

count_down(3)
´´´

Press **Step through** above and watch the call stack grow: each call gets its own ´n´. Python allows about 1000 nested calls (here up to 3000); without a base case you hit that limit:

´´´python error
def forever(n):
    return forever(n + 1)

forever(0)
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-rec-predict" },
      {
        kind: "read",
        title: "Trusting the recursion",
        body: md`
The trick to writing recursive code is the **leap of faith**: assume the call on the smaller input already works, and only ask "how do I use its answer?".

´´´python
def length(items):
    if not items:
        return 0
    return 1 + length(items[1:])     # trust length(items[1:])

def reverse(s):
    if len(s) <= 1:
        return s
    return reverse(s[1:]) + s[0]

print(length([4, 5, 6]), reverse("python"))
´´´

Recursion shines on **self-similar** data: nested lists, trees, folders inside folders, and on problems like "all arrangements of ...", which you'll meet again as backtracking.`,
      },
      { kind: "exercise", title: "Base and recursive case", exerciseId: "py-rec-sum" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-rec-fix-base" },
      { kind: "exercise", title: "Nested data", exerciseId: "py-rec-flatten" },
      { kind: "exercise", title: "Building all answers", exerciseId: "py-rec-binary" },
      { kind: "exercise", title: "Halving", exerciseId: "py-rec-power" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Describe the two parts every recursive function needs, and what happens on the call stack when ´factorial(3)´ runs.`,
        keyIdeas: ["A base case that returns without recursing", "A recursive case that calls itself on a smaller input and combines the result", "Calls stack up (3, 2, 1, 0) and then return in reverse order, each multiplying"],
        modelAnswer: md`A base case answers the smallest inputs directly; a recursive case reduces the input and uses the result of calling itself. ´factorial(3)´ calls ´factorial(2)´, which calls ´factorial(1)´, then ´factorial(0)´, which returns 1. The calls then finish in reverse order: 1×1, 2×1, 3×2 = 6. Each pending call waits on the stack with its own ´n´.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-rec-palindrome", "py-rec-digits"], pass: 1 },
    ],
  },
];
