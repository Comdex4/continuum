import type { CodeError } from "./engine";
import { packageList } from "./packages";

/**
 * Plain-language explanations of common errors, aimed at someone who has
 * never read a traceback. Matched on error type and message; the original
 * message is always shown too.
 */

export interface Explanation {
  title: string;
  body: string;
}

type Rule = { type: RegExp; message?: RegExp; explain: (m: RegExpMatchArray | null, e: CodeError) => Explanation };

const RULES: Rule[] = [
  { type: /^TimeLimit$/, explain: () => ({ title: "It ran too long", body: "The code was stopped after the time limit. Usually a loop never ends: check that the loop condition eventually becomes false, or that a recursive function reaches its base case." }) },
  { type: /^IndentationError$/, message: /expected an indented block/, explain: () => ({ title: "A block is missing its indented body", body: "After a line ending in a colon (if, for, while, def, class), Python expects the next line to be indented, usually by 4 spaces. If the block should do nothing yet, write `pass`." }) },
  { type: /^IndentationError$/, message: /unexpected indent/, explain: () => ({ title: "A line is indented when it shouldn't be", body: "Indentation means \"this line belongs to the block above\". This line is indented but there is no block for it to belong to. Line it up with the line before." }) },
  { type: /^IndentationError$|^TabError$/, explain: () => ({ title: "The indentation doesn't line up", body: "Lines in the same block must start at exactly the same column. Use 4 spaces per level and don't mix tabs with spaces." }) },
  { type: /^SyntaxError$/, message: /expected ':'/, explain: () => ({ title: "Missing colon", body: "Lines that start a block (if, elif, else, for, while, def, class, try) must end with a colon `:`." }) },
  { type: /^SyntaxError$/, message: /unterminated string|EOL while scanning/, explain: () => ({ title: "A string isn't closed", body: "A string started with a quote but the matching closing quote is missing on that line." }) },
  { type: /^SyntaxError$/, message: /was never closed|unexpected EOF/, explain: () => ({ title: "A bracket isn't closed", body: "An opening (, [ or { has no matching closing bracket. The real mistake is often on an earlier line than the one reported." }) },
  { type: /^SyntaxError$/, message: /invalid syntax. Maybe you meant '==' or ':='|cannot assign to/, explain: () => ({ title: "= versus ==", body: "A single `=` stores a value in a variable. To compare two values, use `==`." }) },
  { type: /^SyntaxError$/, message: /Missing parentheses in call to 'print'/, explain: () => ({ title: "print needs parentheses", body: "In Python 3, print is a function: write `print(\"hello\")`." }) },
  { type: /^SyntaxError$/, explain: () => ({ title: "Python couldn't read this line", body: "This is a grammar mistake, found before anything ran. Check the line shown (and the one before it) for a missing colon, bracket, quote or comma, or a misspelled keyword." }) },
  { type: /^NameError$/, message: /name '(.+)' is not defined/, explain: (m) => ({ title: `Python doesn't know the name "${m?.[1]}"`, body: `Either it's misspelled (names are case-sensitive), it's used before it is assigned, or it was created inside a function and you're using it outside. If it's meant to be text, put it in quotes: "${m?.[1]}".` }) },
  { type: /^UnboundLocalError$/, explain: () => ({ title: "A variable is used before it's assigned in this function", body: "Because the function assigns to this name somewhere, Python treats it as local to the function, so reading it before that assignment fails. Pass the value in as a parameter, or return the new value instead of reassigning an outer variable." }) },
  { type: /^TypeError$/, message: /can only concatenate str \(not "(\w+)"\) to str/, explain: (m) => ({ title: "Adding text and a number", body: `\`+\` can join two strings, but here one side is a ${m?.[1]}. Convert it with \`str(...)\`, or use an f-string: \`f"Total: {total}"\`.` }) },
  { type: /^TypeError$/, message: /unsupported operand type\(s\) for (.+): '(\w+)' and '(\w+)'/, explain: (m) => ({ title: `Can't use ${m?.[1]} on ${m?.[2]} and ${m?.[3]}`, body: `The two values have types that don't work with this operator. Check where each one comes from. A common cause is a function that forgot to \`return\`, giving None.` }) },
  { type: /^TypeError$/, message: /'NoneType' object is not (subscriptable|iterable)/, explain: () => ({ title: "Using None as if it were a list", body: "Something that should be a list is None. Most often a function doesn't `return` its result, or a method like `.sort()` that changes a list in place (and returns None) was assigned to a variable." }) },
  { type: /^TypeError$/, message: /missing (\d+) required positional argument/, explain: () => ({ title: "Too few arguments", body: "The function was called with fewer values than it has parameters. Compare the call with the `def` line." }) },
  { type: /^TypeError$/, message: /takes (\d+) positional arguments? but (\d+) (were|was) given/, explain: () => ({ title: "Too many arguments", body: "The function was called with more values than it accepts. Inside a class, remember that methods need `self` as their first parameter." }) },
  { type: /^TypeError$/, message: /object is not callable/, explain: () => ({ title: "Calling something that isn't a function", body: "Parentheses after a name call it. Here the name holds a value, not a function, often because a variable has the same name as a function (like `list = [...]` hiding `list()`)." }) },
  { type: /^TypeError$/, message: /'(\w+)' object does not support item assignment/, explain: (m) => ({ title: `A ${m?.[1]} can't be changed in place`, body: "Strings and tuples are immutable. Build a new one instead, e.g. with slicing and `+`, or convert to a list, change it, and join it back." }) },
  { type: /^TypeError$/, message: /unhashable type: '(\w+)'/, explain: (m) => ({ title: `A ${m?.[1]} can't be a dictionary key or set item`, body: "Keys and set items must be immutable. Convert a list to a tuple first, e.g. `tuple(sorted(word))`." }) },
  { type: /^TypeError$/, message: /Cannot read properties of (undefined|null)/, explain: (m) => ({ title: `Reading a property of ${m?.[1]}`, body: "A value you expected to be an object or array is missing. Check array bounds and that every function returns a value." }) },
  { type: /^TypeError$/, message: /is not a function/, explain: () => ({ title: "Calling something that isn't a function", body: "Check the method name (JavaScript arrays use `push`, `pop`, `slice`, `includes`) and that the variable holds what you think." }) },
  { type: /^IndexError$/, explain: () => ({ title: "Index out of range", body: "A list with n items has indices 0 to n − 1, so `items[len(items)]` is one too far. Check loop bounds (`range(len(items))`, not `range(len(items) + 1)`) and empty lists." }) },
  { type: /^KeyError$/, explain: (_, e) => ({ title: `The key ${e.message} isn't in the dictionary`, body: "Check with `if key in d:` first, or use `d.get(key, default)`. For counting, `d[key] = d.get(key, 0) + 1` avoids this." }) },
  { type: /^ValueError$/, message: /invalid literal for int\(\)/, explain: () => ({ title: "That text isn't a whole number", body: "`int()` only converts text that looks like an integer, such as \"42\". Strip spaces, or use `float()` for decimals." }) },
  { type: /^ValueError$/, message: /too many values to unpack|not enough values to unpack/, explain: () => ({ title: "Unpacking the wrong number of values", body: "`a, b = something` needs exactly two values on the right. Check what `something` actually contains." }) },
  { type: /^ZeroDivisionError$/, explain: () => ({ title: "Division by zero", body: "Guard the division, for example by handling an empty list before computing an average." }) },
  { type: /^AttributeError$/, message: /'NoneType' object has no attribute/, explain: () => ({ title: "Using None as an object", body: "Something is None where an object was expected: a function that forgot to `return`, or a linked-list or tree node that is None at the end. Check for None before using `.next`, `.left` and so on." }) },
  { type: /^AttributeError$/, message: /'list' object has no attribute 'push'/, explain: () => ({ title: "Python lists use append", body: "In Python it's `items.append(x)`; `push` is JavaScript." }) },
  { type: /^AttributeError$/, message: /'(\w+)' object has no attribute '(\w+)'/, explain: (m) => ({ title: `A ${m?.[1]} has no "${m?.[2]}"`, body: "Check the spelling, and check the value's type: it may not be what you expect at this point." }) },
  { type: /^RecursionError$|^RangeError$/, message: /recursion|call stack/i, explain: () => ({ title: "Too many nested calls", body: "A recursive function kept calling itself. Make sure there is a base case that stops it, and that every call moves closer to it. For very deep inputs, use a loop and your own stack." }) },
  { type: /^ModuleNotFoundError$/, explain: () => ({ title: "That module isn't available here", body: `The sandbox has Python's standard library (math, collections, itertools, heapq, bisect, functools...) plus ${packageList()}, which load the first time you import them (scikit-learn is imported as sklearn). Nothing else can be installed: the sandbox has no network access.` }) },
  { type: /^PackageError$/, explain: () => ({ title: "A scientific package didn't load", body: `${packageList()} are downloaded from this site the first time code imports them. Check your connection and run the code again.` }) },
  { type: /^ImportError$/, message: /matplotlib is required for plotting/, explain: () => ({ title: "pandas draws its plots with Matplotlib", body: "Packages load when your code imports them, and pandas doesn't import Matplotlib until it plots. Add `import matplotlib.pyplot as plt` at the top of your code and run it again." }) },
  { type: /^EOFError$/, explain: () => ({ title: "The program asked for input that wasn't provided", body: "`input()` was called but there was no more input. In the playground, type input lines in the Input box before running." }) },
  { type: /^RecursionError$/, explain: () => ({ title: "Too many nested calls", body: "Add or fix the base case of the recursive function." }) },
  { type: /^ReferenceError$/, message: /(\w+) is not defined/, explain: (m) => ({ title: `"${m?.[1]}" is not defined`, body: "Check the spelling, and declare variables with `let` or `const` before using them." }) },
  { type: /^SetupError$/, explain: (_, e) => ({ title: "The checker couldn't find your code's entry point", body: e.message }) },
  { type: /^AssertionError$/, explain: () => ({ title: "An assert failed", body: "An `assert` statement found its condition false. The condition describes what should be true at that point." }) },
];

export function explainError(e: CodeError): Explanation | null {
  for (const r of RULES) {
    if (!r.type.test(e.type)) continue;
    const m = r.message ? e.message.match(r.message) : null;
    if (r.message && !m) continue;
    return r.explain(m, e);
  }
  return null;
}
