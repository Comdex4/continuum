import type { CodeExercise, CodeLesson } from "../types";
import { md } from "../md";

/**
 * Symbolic Maths with SymPy: exact algebra, equation solving, calculus,
 * series, ODEs with dsolve, and lambdify to turn exact results into NumPy
 * functions.
 *
 * SymPy loads in the browser sandbox the first time code imports it
 * (src/lib/code/packages.ts). SymPy expressions can't cross the sandbox
 * boundary as values, so exercises return exact results as text (str of a
 * SymPy object, whose printed form is canonical for a given expression) or
 * as floats when a number is the point. Every exercise, reference solution
 * and lesson example runs in CI (tests/unit/code-content.test.ts).
 */

export const exercises: CodeExercise[] = [
  // ── Symbols and simplification ────────────────────────────────────────
  {
    id: "sym-sym-predict",
    conceptId: "sym-symbols",
    type: "predict",
    title: "Exact, not approximate",
    difficulty: 1,
    prompt: md`´expand´ multiplies out, ´factor´ does the reverse, and SymPy numbers such as ´Rational´ and ´sqrt´ stay exact, while plain Python floats are rounded. Predict the output.`,
    code: md`
import sympy as sp

x = sp.symbols("x")
print(sp.expand((x + 1)**2))
print(sp.factor(x**2 - 4))
print(sp.Rational(1, 10) + sp.Rational(2, 10), 0.1 + 0.2)
print(sp.sqrt(12))`,
    output: md`
x**2 + 2*x + 1
(x - 2)*(x + 2)
3/10 0.30000000000000004
2*sqrt(3)`,
    hints: ["SymPy prints powers with ** and products with *, highest power first.", "0.1 and 0.2 have no exact binary form, so their float sum is slightly off; 1/10 + 2/10 as Rationals is exactly 3/10.", "√12 = √(4·3) = 2√3, and SymPy pulls out square factors automatically."],
  },
  {
    id: "sym-sym-exact",
    conceptId: "sym-symbols",
    type: "function",
    title: "Add fractions exactly",
    difficulty: 1,
    prompt: md`´fractions´ is a list of [numerator, denominator] pairs of integers. Write ´exact_sum(fractions)´ that adds them exactly with ´sp.Rational´ and returns the result as text, for example "1/2". Dividing two Python integers with / would give a rounded float instead.`,
    signature: { name: "exact_sum", params: [{ name: "fractions", type: "int[][]" }], returns: "str" },
    starter: { python: md`
import sympy as sp


def exact_sum(fractions):
    total = sp.Integer(0)
    for num, den in fractions:
        # Add num/den exactly
        pass
    return str(total)` },
    tests: [
      { args: [[[1, 3], [1, 6]]], expected: "1/2" },
      { args: [[[1, 10], [2, 10]]], expected: "3/10" },
      { args: [[[1, 2], [1, 3], [1, 6]]], expected: "1" },
      { args: [[[1, 7], [1, 7], [1, 7], [1, 7], [1, 7], [1, 7], [1, 7]]], expected: "1", hidden: true, note: "seven sevenths" },
      { args: [[[-1, 4], [1, 6]]], expected: "-1/12", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp


def exact_sum(fractions):
    total = sp.Integer(0)
    for num, den in fractions:
        total += sp.Rational(num, den)
    return str(total)` },
    hints: ["sp.Rational(num, den) is the exact fraction num/den.", "total += sp.Rational(num, den)"],
  },
  {
    id: "sym-sym-forms",
    conceptId: "sym-symbols",
    type: "function",
    title: "Expanded and factored",
    difficulty: 2,
    prompt: md`Write ´forms(expr_text)´: turn the text into a SymPy expression with ´sp.sympify´ and return a list of two strings, the expanded form and the factored form, in that order.`,
    signature: { name: "forms", params: [{ name: "expr_text", type: "str" }], returns: "str[]" },
    starter: { python: md`
import sympy as sp


def forms(expr_text):
    e = sp.sympify(expr_text)
    pass` },
    tests: [
      { args: ["(x - 1)*(x + 2)"], expected: ["x**2 + x - 2", "(x - 1)*(x + 2)"] },
      { args: ["x**3 - x"], expected: ["x**3 - x", "x*(x - 1)*(x + 1)"] },
      { args: ["(x + y)**2"], expected: ["x**2 + 2*x*y + y**2", "(x + y)**2"], hidden: true, note: "two symbols" },
      { args: ["2*x**2 - 8"], expected: ["2*x**2 - 8", "2*(x - 2)*(x + 2)"], hidden: true },
    ],
    solutions: { python: md`
import sympy as sp


def forms(expr_text):
    e = sp.sympify(expr_text)
    return [str(sp.expand(e)), str(sp.factor(e))]` },
    hints: ["sp.expand(e) multiplies everything out; sp.factor(e) writes it as a product.", "Return [str(sp.expand(e)), str(sp.factor(e))]."],
  },
  {
    id: "sym-sym-fix-third",
    conceptId: "sym-symbols",
    type: "function",
    fix: true,
    title: "Fix: a decimal in an exact answer",
    difficulty: 2,
    prompt: md`´cone_volume(r, h)´ should return the exact volume of a cone, πr²h/3, as text: "12*pi" for r = 3 and h = 4. The starter's answer contains a decimal number. Find out where it comes from and fix it.`,
    signature: { name: "cone_volume", params: [{ name: "r", type: "int" }, { name: "h", type: "int" }], returns: "str" },
    starter: { python: md`
import sympy as sp


def cone_volume(r, h):
    return str(1/3 * sp.pi * r**2 * h)` },
    tests: [
      { args: [3, 4], expected: "12*pi" },
      { args: [1, 1], expected: "pi/3" },
      { args: [2, 5], expected: "20*pi/3", hidden: true },
      { args: [0, 7], expected: "0", hidden: true, note: "a flat cone" },
    ],
    solutions: { python: md`
import sympy as sp


def cone_volume(r, h):
    return str(sp.pi * r**2 * h / 3)` },
    hints: ["Python works out 1/3 before SymPy sees anything, and 1/3 of two ints is the float 0.333...", "Start the product with a SymPy object, or divide by 3 at the end: sp.pi * r**2 * h / 3.", "sp.Rational(1, 3) * sp.pi * r**2 * h works too."],
    explanation: md`Python evaluates ´1/3´ on its own, as a float, and SymPy then carries that rounded number into the result as ´0.333333333333333´. Once the expression starts with a SymPy object (´sp.pi * ...´) every operation stays exact, and ´/ 3´ becomes an exact division. The same trap appears with ´x**(1/2)´: write ´sp.sqrt(x)´ or ´x**sp.Rational(1, 2)´.`,
  },
  {
    id: "sym-sym-identity",
    conceptId: "sym-symbols",
    type: "function",
    title: "Is it an identity?",
    difficulty: 3,
    prompt: md`Write ´is_identity(lhs, rhs)´ that returns True if the two expressions (given as text) are equal for every value of their symbols, and False otherwise. Test whether ´simplify´ reduces their difference to 0. The symbols come from ´sympify´ and have no assumptions, so SymPy may not treat x as positive.`,
    signature: { name: "is_identity", params: [{ name: "lhs", type: "str" }, { name: "rhs", type: "str" }], returns: "bool" },
    starter: { python: md`
import sympy as sp


def is_identity(lhs, rhs):
    pass` },
    tests: [
      { args: ["sin(x)**2 + cos(x)**2", "1"], expected: true },
      { args: ["(x**2 - 1)/(x - 1)", "x + 1"], expected: true },
      { args: ["x**2", "x"], expected: false },
      { args: ["cos(2*x)", "1 - 2*sin(x)**2"], expected: true },
      { args: ["exp(x)*exp(y)", "exp(x + y)"], expected: true, hidden: true },
      { args: ["sqrt(x**2)", "x"], expected: false, hidden: true, note: "x might be negative" },
      { args: ["log(x*y)", "log(x) + log(y)"], expected: false, hidden: true, note: "x and y might be negative" },
    ],
    solutions: { python: md`
import sympy as sp


def is_identity(lhs, rhs):
    return sp.simplify(sp.sympify(lhs) - sp.sympify(rhs)) == 0` },
    hints: ["sp.sympify turns each text into an expression.", "sp.simplify(left - right) == 0 is True when the difference simplifies to zero."],
    explanation: md`´==´ between SymPy objects compares their structure, not their mathematical value, so ´(x + 1)**2 == x**2 + 2*x + 1´ is False. Simplifying the difference and comparing it with 0 tests the mathematics. √(x²) is |x|, not x, unless x is declared positive, which is why SymPy refuses those last two "identities".`,
  },
  {
    id: "sym-sym-subs",
    conceptId: "sym-symbols",
    type: "function",
    title: "Exact values by substitution",
    difficulty: 2,
    prompt: md`Write ´evaluate(expr_text, values)´: ´values´ is a dictionary from symbol names to integers, such as {"x": 1, "y": 3}. Substitute them into the expression and return the exact result as text, "5/2" rather than 2.5.`,
    signature: { name: "evaluate", params: [{ name: "expr_text", type: "str" }, { name: "values", type: "dict" }], returns: "str" },
    starter: { python: md`
import sympy as sp


def evaluate(expr_text, values):
    e = sp.sympify(expr_text)
    pass` },
    tests: [
      { args: ["x**2 + y/2", { x: 1, y: 3 }], expected: "5/2" },
      { args: ["sqrt(x**2 + y**2)", { x: 3, y: 4 }], expected: "5" },
      { args: ["sin(x)", { x: 0 }], expected: "0" },
      { args: ["a*b - c/a", { a: 2, b: 3, c: 1 }], expected: "11/2", hidden: true },
      { args: ["sqrt(x)", { x: 8 }], expected: "2*sqrt(2)", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp


def evaluate(expr_text, values):
    e = sp.sympify(expr_text)
    return str(e.subs({sp.Symbol(name): v for name, v in values.items()}))` },
    hints: ["e.subs takes a dictionary from symbols to values.", "sp.Symbol(\"x\") is the symbol named x, the same one sympify created.", "str(e.subs({sp.Symbol(name): v for name, v in values.items()}))"],
  },

  // ── Solving equations ─────────────────────────────────────────────────
  {
    id: "sym-solve-predict",
    conceptId: "sym-solving",
    type: "predict",
    title: "What solve returns",
    difficulty: 2,
    prompt: md`´solve´ treats a bare expression as "= 0" and returns a list of solutions; for a system it returns a dictionary. ´solveset´ returns a set and lets you restrict the domain. Predict the output.`,
    code: md`
import sympy as sp

x, y = sp.symbols("x y")
print(sp.solve(x**2 - 5*x + 6, x))
print(sp.solve(sp.Eq(2*x + y, 7), y))
print(sp.solve([x + y - 3, x - y - 1], [x, y]))
print(sp.solveset(x**2 + 1, x, domain=sp.S.Reals))`,
    output: md`
[2, 3]
[7 - 2*x]
{x: 2, y: 1}
EmptySet`,
    hints: ["x² − 5x + 6 = (x − 2)(x − 3).", "Solving 2x + y = 7 for y leaves x in the answer.", "x² + 1 = 0 has no real solution, so over the reals the solution set is empty."],
  },
  {
    id: "sym-solve-roots",
    conceptId: "sym-solving",
    type: "function",
    title: "Exact roots of a quadratic",
    difficulty: 1,
    prompt: md`Write ´roots_of(a, b, c)´ that solves ax² + bx + c = 0 for x with ´sp.solve´ and returns the roots as a list of strings, in any order. Complex roots are fine: SymPy writes the imaginary unit as I.`,
    signature: { name: "roots_of", params: [{ name: "a", type: "int" }, { name: "b", type: "int" }, { name: "c", type: "int" }], returns: "str[]" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def roots_of(a, b, c):
    pass` },
    tests: [
      { args: [1, -5, 6], expected: ["2", "3"] },
      { args: [1, 0, -2], expected: ["-sqrt(2)", "sqrt(2)"] },
      { args: [2, -3, 1], expected: ["1/2", "1"] },
      { args: [1, 2, 5], expected: ["-1 - 2*I", "-1 + 2*I"], note: "complex roots" },
      { args: [1, -2, 1], expected: ["1"], hidden: true, note: "a double root is listed once" },
    ],
    compare: { mode: "unordered" },
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def roots_of(a, b, c):
    return [str(r) for r in sp.solve(a * x**2 + b * x + c, x)]` },
    hints: ["sp.solve(a * x**2 + b * x + c, x) returns a list of roots.", "Turn each root into text with str."],
  },
  {
    id: "sym-solve-for",
    conceptId: "sym-solving",
    type: "function",
    title: "Rearrange a formula",
    difficulty: 2,
    prompt: md`The kinematics formula v² = u² + 2as links final speed v, initial speed u, acceleration a and distance s. Write ´solve_for(unknown)´ that solves it for the symbol named ´unknown´ ("v", "u", "a" or "s"), using the symbols as declared in the starter, and returns every solution as text, in any order.`,
    signature: { name: "solve_for", params: [{ name: "unknown", type: "str" }], returns: "str[]" },
    starter: { python: md`
import sympy as sp

v, u, a, s = sp.symbols("v u a s")
EQUATION = sp.Eq(v**2, u**2 + 2 * a * s)


def solve_for(unknown):
    pass` },
    tests: [
      { args: ["a"], expected: ["(-u**2 + v**2)/(2*s)"] },
      { args: ["v"], expected: ["-sqrt(2*a*s + u**2)", "sqrt(2*a*s + u**2)"], note: "two signs" },
      { args: ["s"], expected: ["(-u**2 + v**2)/(2*a)"], hidden: true },
      { args: ["u"], expected: ["-sqrt(-2*a*s + v**2)", "sqrt(-2*a*s + v**2)"], hidden: true },
    ],
    compare: { mode: "unordered" },
    solutions: { python: md`
import sympy as sp

v, u, a, s = sp.symbols("v u a s")
EQUATION = sp.Eq(v**2, u**2 + 2 * a * s)


def solve_for(unknown):
    return [str(sol) for sol in sp.solve(EQUATION, sp.Symbol(unknown))]` },
    hints: ["sp.Symbol(unknown) is the symbol with that name, the same as the one in EQUATION.", "sp.solve(EQUATION, symbol) solves for that symbol and keeps the others in the answer."],
    explanation: md`For v SymPy returns both signs, because without assumptions v could be negative. Declaring ´sp.symbols("v", positive=True)´ would leave only the positive root; assumptions are how you tell SymPy the physics it can't know.`,
  },
  {
    id: "sym-solve-fix",
    conceptId: "sym-solving",
    type: "function",
    fix: true,
    title: "Fix: no solutions at all",
    difficulty: 2,
    prompt: md`´solve_equation(lhs, rhs)´ should solve the equation lhs = rhs for x and return the solutions as strings, in any order. The starter returns an empty list even for x² = 4. Find out why and fix it.`,
    signature: { name: "solve_equation", params: [{ name: "lhs", type: "str" }, { name: "rhs", type: "str" }], returns: "str[]" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def solve_equation(lhs, rhs):
    equation = sp.sympify(lhs) == sp.sympify(rhs)
    return [str(r) for r in sp.solve(equation, x)]` },
    tests: [
      { args: ["x**2", "4"], expected: ["-2", "2"] },
      { args: ["3*x + 1", "x - 5"], expected: ["-3"] },
      { args: ["x**3", "8"], expected: ["2", "-1 - sqrt(3)*I", "-1 + sqrt(3)*I"], hidden: true, note: "complex roots too" },
    ],
    compare: { mode: "unordered" },
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def solve_equation(lhs, rhs):
    equation = sp.Eq(sp.sympify(lhs), sp.sympify(rhs))
    return [str(r) for r in sp.solve(equation, x)]` },
    hints: ["Print equation: what is it?", "== asks whether the two expressions are the same expression right now, and answers False.", "sp.Eq(left, right) builds an equation object instead."],
    explanation: md`In Python ´==´ always produces a True/False answer immediately, and for SymPy it compares structure: ´x**2´ and ´4´ are different expressions, so the "equation" was the constant False, which has no solutions. ´sp.Eq(lhs, rhs)´ is an unevaluated equation; equivalently, pass ´lhs - rhs´, which solve sets to zero.`,
  },
  {
    id: "sym-solve-system",
    conceptId: "sym-solving",
    type: "function",
    title: "Where two lines meet",
    difficulty: 2,
    prompt: md`Write ´intersection(m1, c1, m2, c2)´ that finds where the lines y = m1·x + c1 and y = m2·x + c2 cross, solving the two equations together for x and y, and returns [x, y] as exact strings. Parallel lines never meet: return None for them.`,
    signature: { name: "intersection", params: [{ name: "m1", type: "int" }, { name: "c1", type: "int" }, { name: "m2", type: "int" }, { name: "c2", type: "int" }], returns: "any" },
    starter: { python: md`
import sympy as sp

x, y = sp.symbols("x y")


def intersection(m1, c1, m2, c2):
    pass` },
    tests: [
      { args: [1, 0, -1, 2], expected: ["1", "1"] },
      { args: [2, 1, 3, -1], expected: ["2", "5"] },
      { args: [1, 0, 3, 1], expected: ["-1/2", "-1/2"] },
      { args: [2, 1, 2, 3], expected: null, note: "parallel" },
      { args: [-1, 4, 2, 4], expected: ["0", "4"], hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x, y = sp.symbols("x y")


def intersection(m1, c1, m2, c2):
    sol = sp.solve([sp.Eq(y, m1 * x + c1), sp.Eq(y, m2 * x + c2)], [x, y], dict=True)
    if not sol:
        return None
    return [str(sol[0][x]), str(sol[0][y])]` },
    hints: ["sp.solve([eq1, eq2], [x, y], dict=True) returns a list of solution dictionaries.", "For parallel lines that list is empty.", "Otherwise read sol[0][x] and sol[0][y]."],
  },
  {
    id: "sym-solve-nsolve",
    conceptId: "sym-solving",
    type: "function",
    title: "When there is no formula",
    difficulty: 2,
    prompt: md`cos x = a·x has no closed-form solution. Write ´crossing(a)´ that finds its root numerically with ´sp.nsolve´, starting the search at x = 0.5, and returns it as a float.`,
    signature: { name: "crossing", params: [{ name: "a", type: "float" }], returns: "float" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def crossing(a):
    pass` },
    tests: [
      { args: [1], expected: 0.7390851332151607 },
      { args: [2], expected: 0.45018361129487355 },
      { args: [0.5], expected: 1.0298665293222589 },
      { args: [3], expected: 0.3167508287712212, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def crossing(a):
    return float(sp.nsolve(sp.cos(x) - a * x, x, 0.5))` },
    hints: ["Write the equation as an expression that is zero at the root: cos(x) - a*x.", "sp.nsolve(expression, x, 0.5) runs a numerical root finder from 0.5.", "Wrap the result in float()."],
  },

  // ── Calculus ──────────────────────────────────────────────────────────
  {
    id: "sym-calc-predict",
    conceptId: "sym-calculus",
    type: "predict",
    title: "diff, integrate, limit",
    difficulty: 2,
    prompt: md`´diff´ differentiates, ´integrate´ with just a symbol gives an antiderivative (without + C) and with a tuple (x, a, b) a definite integral, and ´limit´ takes an optional direction, "+" or "-". ´sp.oo´ is infinity. Predict the output.`,
    code: md`
import sympy as sp

x = sp.symbols("x")
print(sp.diff(x**3 + sp.sin(x), x))
print(sp.integrate(2*x, x))
print(sp.integrate(sp.exp(-x), (x, 0, sp.oo)))
print(sp.limit(sp.sin(x)/x, x, 0), sp.limit(1/x, x, 0, "-"))`,
    output: md`
3*x**2 + cos(x)
x**2
1
1 -oo`,
    hints: ["The derivative of sin is cos.", "The integral of e^(−x) from 0 to ∞ is [−e^(−x)] from 0 to ∞ = 0 − (−1).", "Approaching 0 from below, 1/x heads to minus infinity, printed -oo."],
  },
  {
    id: "sym-calc-slope",
    conceptId: "sym-calculus",
    type: "function",
    title: "Exact slope at a point",
    difficulty: 1,
    prompt: md`Write ´slope_at(f_text, a)´ that differentiates f(x) with ´sp.diff´, substitutes x = a, and returns the exact value as text ("1/3", not 0.333...).`,
    signature: { name: "slope_at", params: [{ name: "f_text", type: "str" }, { name: "a", type: "int" }], returns: "str" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def slope_at(f_text, a):
    f = sp.sympify(f_text)
    pass` },
    tests: [
      { args: ["x**3", 2], expected: "12" },
      { args: ["sin(x)", 0], expected: "1" },
      { args: ["exp(2*x)", 0], expected: "2" },
      { args: ["log(x)", 3], expected: "1/3" },
      { args: ["x*exp(x)", 1], expected: "2*E", hidden: true, note: "E is Euler's number" },
      { args: ["sqrt(x)", 4], expected: "1/4", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def slope_at(f_text, a):
    f = sp.sympify(f_text)
    return str(sp.diff(f, x).subs(x, a))` },
    hints: ["sp.diff(f, x) is the derivative as an expression.", ".subs(x, a) puts the number in; a is an int, so the result stays exact."],
  },
  {
    id: "sym-calc-area",
    conceptId: "sym-calculus",
    type: "function",
    title: "Exact definite integrals",
    difficulty: 2,
    prompt: md`Write ´area(f_text, a, b)´ that returns the exact value of the integral of f(x) from a to b as text. The limits arrive as text too, so that they can be "pi", "E" or "oo" (infinity): convert them with ´sp.sympify´.`,
    signature: { name: "area", params: [{ name: "f_text", type: "str" }, { name: "a", type: "str" }, { name: "b", type: "str" }], returns: "str" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def area(f_text, a, b):
    f = sp.sympify(f_text)
    pass` },
    tests: [
      { args: ["x**2", "0", "3"], expected: "9" },
      { args: ["sin(x)", "0", "pi"], expected: "2" },
      { args: ["1/x", "1", "E"], expected: "1" },
      { args: ["exp(-x)", "0", "oo"], expected: "1", note: "an improper integral" },
      { args: ["x*exp(-x)", "0", "oo"], expected: "1", hidden: true },
      { args: ["1/(1 + x**2)", "-oo", "oo"], expected: "pi", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def area(f_text, a, b):
    f = sp.sympify(f_text)
    return str(sp.integrate(f, (x, sp.sympify(a), sp.sympify(b))))` },
    hints: ["sp.integrate(f, (x, lower, upper)) is a definite integral.", "sp.sympify(\"pi\") is the exact constant π; sp.sympify(\"oo\") is infinity."],
  },
  {
    id: "sym-calc-fix",
    conceptId: "sym-calculus",
    type: "function",
    fix: true,
    title: "Fix: 2.00000000000000",
    difficulty: 2,
    prompt: md`The area under one arch of sin(nx), from 0 to π/n, is exactly 2/n. ´half_wave(n)´ should return it as exact text ("2/3" for n = 3), but the starter returns decimals such as "2.00000000000000". Fix it.`,
    signature: { name: "half_wave", params: [{ name: "n", type: "int" }], returns: "str" },
    starter: { python: md`
import math
import sympy as sp

x = sp.symbols("x")


def half_wave(n):
    return str(sp.integrate(sp.sin(n * x), (x, 0, math.pi / n)))` },
    tests: [
      { args: [1], expected: "2" },
      { args: [2], expected: "1" },
      { args: [3], expected: "2/3" },
      { args: [4], expected: "1/2", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def half_wave(n):
    return str(sp.integrate(sp.sin(n * x), (x, 0, sp.pi / n)))` },
    hints: ["math.pi is a float, 3.141592653589793, not π.", "SymPy's exact π is sp.pi."],
    explanation: md`´math.pi´ is a 16-digit approximation, so SymPy can only return an approximate answer; with ´sp.pi´ it evaluates cos(π) = −1 exactly. The rule is the same as for ´1/3´: keep every number symbolic (´sp.pi´, ´sp.E´, ´sp.Rational´, ´sp.sqrt´) until you deliberately ask for decimals with ´evalf´.`,
  },
  {
    id: "sym-calc-limit",
    conceptId: "sym-calculus",
    type: "function",
    title: "Limits from either side",
    difficulty: 2,
    prompt: md`Write ´limit_of(f_text, a, side)´ that returns the limit of f(x) as x approaches a from the side "+" (above) or "-" (below), as text. ´a´ arrives as text so that it can be "oo".`,
    signature: { name: "limit_of", params: [{ name: "f_text", type: "str" }, { name: "a", type: "str" }, { name: "side", type: "str" }], returns: "str" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def limit_of(f_text, a, side):
    pass` },
    tests: [
      { args: ["sin(x)/x", "0", "+"], expected: "1" },
      { args: ["1/x", "0", "+"], expected: "oo" },
      { args: ["1/x", "0", "-"], expected: "-oo" },
      { args: ["(1 + 1/x)**x", "oo", "-"], expected: "E" },
      { args: ["(exp(x) - 1)/x", "0", "+"], expected: "1", hidden: true },
      { args: ["x*log(x)", "0", "+"], expected: "0", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def limit_of(f_text, a, side):
    return str(sp.limit(sp.sympify(f_text), x, sp.sympify(a), side))` },
    hints: ["sp.limit(f, x, a, side) takes the direction as its fourth argument.", "Convert both f_text and a with sp.sympify."],
  },
  {
    id: "sym-calc-partial",
    conceptId: "sym-calculus",
    type: "function",
    title: "A gradient, exactly",
    difficulty: 2,
    prompt: md`Write ´gradient_at(f_text, px, py)´ that returns the two partial derivatives of f(x, y), ∂f/∂x and ∂f/∂y, evaluated at the point (px, py), as a list of two exact strings.`,
    signature: { name: "gradient_at", params: [{ name: "f_text", type: "str" }, { name: "px", type: "int" }, { name: "py", type: "int" }], returns: "str[]" },
    starter: { python: md`
import sympy as sp

x, y = sp.symbols("x y")


def gradient_at(f_text, px, py):
    f = sp.sympify(f_text)
    pass` },
    tests: [
      { args: ["x**2*y + y**3", 1, 2], expected: ["4", "13"] },
      { args: ["sin(x*y)", 0, 3], expected: ["3", "0"] },
      { args: ["exp(x - y)", 1, 1], expected: ["1", "-1"], hidden: true },
      { args: ["x/y", 2, 4], expected: ["1/4", "-1/8"], hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x, y = sp.symbols("x y")


def gradient_at(f_text, px, py):
    f = sp.sympify(f_text)
    point = {x: px, y: py}
    return [str(sp.diff(f, x).subs(point)), str(sp.diff(f, y).subs(point))]` },
    hints: ["sp.diff(f, x) treats y as a constant, and sp.diff(f, y) treats x as one.", "subs({x: px, y: py}) substitutes both at once."],
  },

  // ── Series ────────────────────────────────────────────────────────────
  {
    id: "sym-series-predict",
    conceptId: "sym-series",
    type: "predict",
    title: "Truncated series",
    difficulty: 2,
    prompt: md`´sp.series(f, x, x0, n)´ expands f about x0 up to, but not including, the (x − x0)ⁿ term, and adds an O() term for what was cut off. ´removeO´ drops it, leaving a polynomial, which SymPy prints highest power first. Predict the output.`,
    code: md`
import sympy as sp

x = sp.symbols("x")
s = sp.series(sp.exp(x), x, 0, 4)
print(s)
print(s.removeO())
print(sp.series(sp.log(1 + x), x, 0, 3).coeff(x, 2))
print(sp.series(1/(1 - x), x, 0, 3).removeO().subs(x, sp.Rational(1, 10)))`,
    output: md`
1 + x + x**2/2 + x**3/6 + O(x**4)
x**3/6 + x**2/2 + x + 1
-1/2
111/100`,
    hints: ["eˣ = 1 + x + x²/2! + x³/3! + ...; n = 4 keeps the terms up to x³.", "ln(1 + x) = x − x²/2 + ...", "1/(1 − x) ≈ 1 + x + x²; at x = 1/10 that is 1 + 1/10 + 1/100."],
  },
  {
    id: "sym-series-coeffs",
    conceptId: "sym-series",
    type: "function",
    title: "Taylor coefficients",
    difficulty: 2,
    prompt: md`Write ´taylor_coeffs(f_text, n)´ that returns the first n coefficients of the Maclaurin series of f (the coefficients of x⁰, x¹, ..., xⁿ⁻¹) as a list of exact strings, zeros included.`,
    signature: { name: "taylor_coeffs", params: [{ name: "f_text", type: "str" }, { name: "n", type: "int" }], returns: "str[]" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def taylor_coeffs(f_text, n):
    pass` },
    tests: [
      { args: ["exp(x)", 4], expected: ["1", "1", "1/2", "1/6"] },
      { args: ["cos(x)", 5], expected: ["1", "0", "-1/2", "0", "1/24"] },
      { args: ["1/(1 - x)", 3], expected: ["1", "1", "1"] },
      { args: ["sin(x)", 6], expected: ["0", "1", "0", "-1/6", "0", "1/120"], hidden: true },
      { args: ["log(1 + x)", 4], expected: ["0", "1", "-1/2", "1/3"], hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def taylor_coeffs(f_text, n):
    poly = sp.series(sp.sympify(f_text), x, 0, n).removeO()
    return [str(poly.coeff(x, k)) for k in range(n)]` },
    hints: ["sp.series(f, x, 0, n).removeO() is the polynomial up to xⁿ⁻¹.", "poly.coeff(x, k) is the coefficient of xᵏ; for k = 0 it gives the constant term.", "Alternatively, the k-th coefficient is the k-th derivative at 0 divided by k!."],
  },
  {
    id: "sym-series-error",
    conceptId: "sym-series",
    type: "function",
    title: "How fast does the error shrink?",
    difficulty: 3,
    prompt: md`Let T be the Maclaurin series of f with the O(xⁿ) term removed, and E(h) = |f(h) − T(h)| the error of using T at x = h. Write ´error_ratio(f_text, n, h)´ that returns E(h) / E(h/2) as a float. For a small h it is close to 2ᵐ, where xᵐ is the first term that T leaves out.`,
    signature: { name: "error_ratio", params: [{ name: "f_text", type: "str" }, { name: "n", type: "int" }, { name: "h", type: "float" }], returns: "float" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def error_ratio(f_text, n, h):
    f = sp.sympify(f_text)
    pass` },
    tests: [
      { args: ["exp(x)", 3, 0.1], expected: 8.10177423138864 },
      { args: ["cos(x)", 4, 0.2], expected: 15.984008949854369, note: "cos has no x³ term, so the first one left out is x⁴" },
      { args: ["sin(x)", 2, 0.1], expected: 7.9970005178138495, hidden: true },
      { args: ["log(1 + x)", 3, 0.05], expected: 7.85593339466903, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-6 },
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def error_ratio(f_text, n, h):
    f = sp.sympify(f_text)
    T = sp.series(f, x, 0, n).removeO()

    def err(step):
        return abs(float((f - T).subs(x, step)))

    return err(h) / err(h / 2)` },
    hints: ["T = sp.series(f, x, 0, n).removeO()", "The error at h is abs(float((f - T).subs(x, h))).", "Compute it at h and at h / 2 and divide."],
    explanation: md`If the first neglected term is c·xᵐ, the error is about c·hᵐ, so halving h divides it by about 2ᵐ: 8 when x³ is the first term left out, 16 when it is x⁴. The ratio drifts slightly from 2ᵐ because the later terms still contribute at h = 0.1. This is exactly how the order of accuracy of a finite-difference formula is measured.`,
  },
  {
    id: "sym-series-fix",
    conceptId: "sym-series",
    type: "function",
    fix: true,
    title: "Fix: a series that won't become a number",
    difficulty: 2,
    prompt: md`´approx(f_text, n, h)´ should evaluate the Maclaurin polynomial of f (series up to O(xⁿ)) at x = h and return a float: 1.105 for eˣ with n = 3 and h = 0.1. The starter stops with a TypeError. Find out why and fix it.`,
    signature: { name: "approx", params: [{ name: "f_text", type: "str" }, { name: "n", type: "int" }, { name: "h", type: "float" }], returns: "float" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def approx(f_text, n, h):
    T = sp.series(sp.sympify(f_text), x, 0, n)
    return float(T.subs(x, h))` },
    tests: [
      { args: ["exp(x)", 3, 0.1], expected: 1.105 },
      { args: ["cos(x)", 4, 0.5], expected: 0.875 },
      { args: ["1/(1 - x)", 4, 0.5], expected: 1.875, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def approx(f_text, n, h):
    T = sp.series(sp.sympify(f_text), x, 0, n).removeO()
    return float(T.subs(x, h))` },
    hints: ["Print T: it ends in an O(...) term.", "The O term stands for \"everything left out\", which has no numerical value.", "Call .removeO() on the series before substituting."],
    explanation: md`A series from ´sp.series´ carries its O() term, which records the order of the neglected part; it isn't a number, so the whole expression can't be converted to a float. ´removeO()´ turns the series into an ordinary polynomial that you can evaluate, differentiate or lambdify.`,
  },
  {
    id: "sym-series-leading",
    conceptId: "sym-series",
    type: "function",
    title: "The leading term",
    difficulty: 2,
    prompt: md`Near x = 0, the size of an expression is set by the first non-zero term of its Maclaurin series. Write ´leading_term(f_text)´ that returns that term as text, for example "-x**3/6" for sin(x) − x.`,
    signature: { name: "leading_term", params: [{ name: "f_text", type: "str" }], returns: "str" },
    starter: { python: md`
import sympy as sp

x = sp.symbols("x")


def leading_term(f_text):
    pass` },
    tests: [
      { args: ["sin(x) - x"], expected: "-x**3/6" },
      { args: ["1 - cos(x)"], expected: "x**2/2" },
      { args: ["tan(x) - sin(x)"], expected: "x**3/2" },
      { args: ["exp(x) - 1 - x"], expected: "x**2/2", hidden: true },
      { args: ["log(1 + x) - x"], expected: "-x**2/2", hidden: true },
      { args: ["x*cos(x)"], expected: "x", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x = sp.symbols("x")


def leading_term(f_text):
    return str(sp.sympify(f_text).as_leading_term(x))` },
    hints: ["Expressions have an as_leading_term(x) method.", "Or expand with sp.series(f, x, 0, 8).removeO() and pick the term with the lowest power of x."],
  },
  {
    id: "sym-series-about",
    conceptId: "sym-series",
    type: "function",
    title: "Expanding about another point",
    difficulty: 3,
    prompt: md`Write ´coeffs_about(f_text, a, n)´ that returns the first n coefficients of the Taylor series of f about x = a, the coefficients of (x − a)⁰, (x − a)¹, ..., as exact strings. A clean way: substitute x = a + t and expand in t about 0.`,
    signature: { name: "coeffs_about", params: [{ name: "f_text", type: "str" }, { name: "a", type: "int" }, { name: "n", type: "int" }], returns: "str[]" },
    starter: { python: md`
import sympy as sp

x, t = sp.symbols("x t")


def coeffs_about(f_text, a, n):
    f = sp.sympify(f_text)
    pass` },
    tests: [
      { args: ["log(x)", 1, 4], expected: ["0", "1", "-1/2", "1/3"] },
      { args: ["sqrt(x)", 4, 3], expected: ["2", "1/4", "-1/64"] },
      { args: ["exp(x)", 1, 3], expected: ["E", "E", "E/2"] },
      { args: ["1/x", 2, 3], expected: ["1/2", "-1/4", "1/8"], hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

x, t = sp.symbols("x t")


def coeffs_about(f_text, a, n):
    f = sp.sympify(f_text)
    poly = sp.series(f.subs(x, a + t), t, 0, n).removeO()
    return [str(poly.coeff(t, k)) for k in range(n)]` },
    hints: ["f.subs(x, a + t) shifts the expansion point to t = 0.", "Expand in t, remove the O term and read the coefficients of tᵏ."],
  },

  // ── ODEs with dsolve ──────────────────────────────────────────────────
  {
    id: "sym-ode-predict",
    conceptId: "sym-dsolve",
    type: "predict",
    title: "General and particular solutions",
    difficulty: 2,
    prompt: md`´dsolve´ returns an equation ´Eq(y(t), ...)´ whose right-hand side holds constants C1, C2, ... unless initial conditions are given with ´ics´; ´.rhs´ is the right-hand side. Predict the output.`,
    code: md`
import sympy as sp

t = sp.symbols("t")
y = sp.Function("y")
print(sp.dsolve(sp.Eq(y(t).diff(t), 3*y(t)), y(t)))
sol = sp.dsolve(y(t).diff(t, 2) + y(t), y(t), ics={y(0): 0, y(t).diff(t).subs(t, 0): 2})
print(sol.rhs)
print(sol.rhs.subs(t, sp.pi / 2))`,
    output: md`
Eq(y(t), C1*exp(3*t))
2*sin(t)
2`,
    hints: ["y′ = 3y grows exponentially: y = C1·e^(3t).", "y″ + y = 0 gives sines and cosines; y(0) = 0 removes the cosine and y′(0) = 2 sets the amplitude.", "sin(π/2) = 1."],
  },
  {
    id: "sym-ode-decay",
    conceptId: "sym-dsolve",
    type: "function",
    title: "Exponential decay",
    difficulty: 2,
    prompt: md`Write ´decay_solution(k, y0)´ that solves y′ = −k·y with y(0) = y0 using ´dsolve´ and returns the solution's right-hand side as text, such as "5*exp(-2*t)". ´k´ may arrive as text such as "1/3", so pass it through ´sp.sympify´.`,
    signature: { name: "decay_solution", params: [{ name: "k", type: "any" }, { name: "y0", type: "int" }], returns: "str" },
    starter: { python: md`
import sympy as sp

t = sp.symbols("t")
y = sp.Function("y")


def decay_solution(k, y0):
    k = sp.sympify(k)
    pass` },
    tests: [
      { args: [2, 5], expected: "5*exp(-2*t)" },
      { args: [1, 1], expected: "exp(-t)" },
      { args: ["1/3", 6], expected: "6*exp(-t/3)" },
      { args: [0, 4], expected: "4", hidden: true, note: "k = 0: nothing changes" },
    ],
    solutions: { python: md`
import sympy as sp

t = sp.symbols("t")
y = sp.Function("y")


def decay_solution(k, y0):
    k = sp.sympify(k)
    sol = sp.dsolve(sp.Eq(y(t).diff(t), -k * y(t)), y(t), ics={y(0): y0})
    return str(sol.rhs)` },
    hints: ["The ODE is sp.Eq(y(t).diff(t), -k * y(t)).", "sp.dsolve(ode, y(t), ics={y(0): y0})", "Return str(sol.rhs)."],
  },
  {
    id: "sym-ode-oscillator",
    conceptId: "sym-dsolve",
    type: "function",
    title: "A mass on a spring",
    difficulty: 2,
    prompt: md`An undamped oscillator obeys x″ + ω²x = 0. Write ´oscillator(omega, x0, v0)´ that solves it with the initial position x(0) = x0 and velocity x′(0) = v0 and returns the right-hand side of the solution as text. The initial velocity is written ´x(t).diff(t).subs(t, 0)´ inside ´ics´.`,
    signature: { name: "oscillator", params: [{ name: "omega", type: "int" }, { name: "x0", type: "int" }, { name: "v0", type: "int" }], returns: "str" },
    starter: { python: md`
import sympy as sp

t = sp.symbols("t")
x = sp.Function("x")


def oscillator(omega, x0, v0):
    pass` },
    tests: [
      { args: [1, 0, 2], expected: "2*sin(t)" },
      { args: [2, 1, 0], expected: "cos(2*t)" },
      { args: [3, 1, 3], expected: "sin(3*t) + cos(3*t)" },
      { args: [2, 0, 1], expected: "sin(2*t)/2", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

t = sp.symbols("t")
x = sp.Function("x")


def oscillator(omega, x0, v0):
    ode = sp.Eq(x(t).diff(t, 2) + omega**2 * x(t), 0)
    sol = sp.dsolve(ode, x(t), ics={x(0): x0, x(t).diff(t).subs(t, 0): v0})
    return str(sol.rhs)` },
    hints: ["x(t).diff(t, 2) is the second derivative.", "ics={x(0): x0, x(t).diff(t).subs(t, 0): v0}"],
  },
  {
    id: "sym-ode-fix",
    conceptId: "sym-dsolve",
    type: "function",
    fix: true,
    title: "Fix: dsolve refuses the equation",
    difficulty: 2,
    prompt: md`Newton's law of cooling, T′ = −k(T − T_env) with T(0) = T0, gives a body's temperature over time. ´cooling(k, T_env, T0)´ should return the solution's right-hand side as text, but ´dsolve´ raises a ValueError. Read the message and fix the code.`,
    signature: { name: "cooling", params: [{ name: "k", type: "any" }, { name: "T_env", type: "int" }, { name: "T0", type: "int" }], returns: "str" },
    starter: { python: md`
import sympy as sp

t = sp.symbols("t")
T = sp.symbols("T")


def cooling(k, T_env, T0):
    k, T_env = sp.sympify(k), sp.sympify(T_env)
    ode = sp.Eq(sp.diff(T, t), -k * (T - T_env))
    sol = sp.dsolve(ode, T, ics={T.subs(t, 0): T0})
    return str(sol.rhs)` },
    tests: [
      { args: [1, 20, 100], expected: "20 + 80*exp(-t)" },
      { args: [2, 0, 5], expected: "5*exp(-2*t)" },
      { args: ["1/10", 25, 90], expected: "25 + 65*exp(-t/10)", hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

t = sp.symbols("t")
T = sp.Function("T")


def cooling(k, T_env, T0):
    k, T_env = sp.sympify(k), sp.sympify(T_env)
    ode = sp.Eq(T(t).diff(t), -k * (T(t) - T_env))
    sol = sp.dsolve(ode, T(t), ics={T(0): T0})
    return str(sol.rhs)` },
    hints: ["T is a plain symbol, a constant, so sp.diff(T, t) is 0.", "The unknown must be a function of t: T = sp.Function(\"T\"), then write T(t) everywhere.", "The initial condition becomes {T(0): T0}."],
    explanation: md`A symbol is a fixed unknown number, so its derivative with respect to t is zero and there is no differential equation left. ´sp.Function("T")´ makes an undefined function, and ´T(t)´ is "T as a function of t", which ´diff´ leaves as a Derivative for ´dsolve´ to solve.`,
  },
  {
    id: "sym-ode-check",
    conceptId: "sym-dsolve",
    type: "function",
    title: "Is it a solution?",
    difficulty: 2,
    prompt: md`Write ´solves(candidate)´ that returns True if y(t) = candidate (given as text) satisfies y″ − 3y′ + 2y = 0, and False otherwise. Substitute: differentiate the candidate, build the left-hand side and simplify it.`,
    signature: { name: "solves", params: [{ name: "candidate", type: "str" }], returns: "bool" },
    starter: { python: md`
import sympy as sp

t = sp.symbols("t")


def solves(candidate):
    y = sp.sympify(candidate)
    pass` },
    tests: [
      { args: ["exp(t)"], expected: true },
      { args: ["exp(2*t)"], expected: true },
      { args: ["exp(3*t)"], expected: false },
      { args: ["5*exp(t) - exp(2*t)"], expected: true, note: "a combination of solutions" },
      { args: ["t*exp(t)"], expected: false, hidden: true },
      { args: ["0"], expected: true, hidden: true },
    ],
    solutions: { python: md`
import sympy as sp

t = sp.symbols("t")


def solves(candidate):
    y = sp.sympify(candidate)
    residual = y.diff(t, 2) - 3 * y.diff(t) + 2 * y
    return sp.simplify(residual) == 0` },
    hints: ["y.diff(t) and y.diff(t, 2) are the derivatives of the candidate.", "Build y'' - 3y' + 2y and check whether sp.simplify makes it 0.", "sp.checkodesol does the same for an ODE written with a Function."],
  },
  {
    id: "sym-ode-charge",
    conceptId: "sym-dsolve",
    type: "function",
    title: "Charging a capacitor",
    difficulty: 3,
    prompt: md`A capacitor C charging through a resistor R from a supply V_s obeys V′ = (V_s − V)/(RC), with V(0) = 0. Write ´time_to_fraction(R, C, fraction)´: solve the ODE with ´dsolve´, then ´solve´ V(t) = fraction·V_s for t, and return that time as a float. Use the symbols from the starter: t is declared positive, which keeps ´solve´ from also returning complex times. ´C´ and ´fraction´ may arrive as text such as "1/1000".`,
    signature: { name: "time_to_fraction", params: [{ name: "R", type: "any" }, { name: "C", type: "any" }, { name: "fraction", type: "any" }], returns: "float" },
    starter: { python: md`
import sympy as sp

t = sp.symbols("t", positive=True)
Vs = sp.symbols("V_s", positive=True)
V = sp.Function("V")


def time_to_fraction(R, C, fraction):
    R, C, fraction = sp.sympify(R), sp.sympify(C), sp.sympify(fraction)
    pass` },
    tests: [
      { args: [1000, "1/1000", "1/2"], expected: 0.6931471805599453, note: "RC = 1 s, half charged at ln 2" },
      { args: [2, 3, "1/2"], expected: 4.1588830833596715 },
      { args: [1, 1, "19/20"], expected: 2.995732273553991 },
      { args: [10000, "1/100000", "63/100"], expected: 0.09942522733438669, hidden: true, note: "63% after about one time constant" },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import sympy as sp

t = sp.symbols("t", positive=True)
Vs = sp.symbols("V_s", positive=True)
V = sp.Function("V")


def time_to_fraction(R, C, fraction):
    R, C, fraction = sp.sympify(R), sp.sympify(C), sp.sympify(fraction)
    ode = sp.Eq(V(t).diff(t), (Vs - V(t)) / (R * C))
    sol = sp.dsolve(ode, V(t), ics={V(0): 0})
    hits = sp.solve(sp.Eq(sol.rhs, fraction * Vs), t)
    return float(hits[0])` },
    hints: ["The ODE is sp.Eq(V(t).diff(t), (Vs - V(t)) / (R * C)) with ics={V(0): 0}.", "sp.solve(sp.Eq(sol.rhs, fraction * Vs), t) gives a list with one time.", "Return float(hits[0])."],
    explanation: md`The solution is V = V_s(1 − e^(−t/RC)), so the time to reach a fraction f is t = −RC·ln(1 − f): ln 2 time constants to half charge and about one time constant (63%) for 1 − 1/e. V_s cancels, which is why declaring it positive is enough and no value is needed.`,
  },

  // ── From symbols to NumPy ─────────────────────────────────────────────
  {
    id: "sym-lamb-predict",
    conceptId: "sym-lambdify",
    type: "predict",
    title: "Exact expression, NumPy function",
    difficulty: 2,
    prompt: md`´lambdify´ turns an expression into an ordinary Python function that computes with NumPy, so it accepts whole arrays. ´evalf(n)´ gives n significant digits. Predict the output.`,
    code: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")
f = sp.lambdify(x, x**2 + 1, "numpy")
print(f(np.array([0.0, 1.0, 2.0])))
print(sp.pi.evalf(10))
g = sp.lambdify(x, sp.diff(sp.sin(x), x), "numpy")
print(g(0.0))`,
    output: md`
[1. 2. 5.]
3.141592654
1.0`,
    hints: ["f squares every element and adds 1; NumPy prints float arrays as [1. 2. 5.].", "Ten significant digits of π, rounded.", "The derivative of sin is cos, and cos(0) = 1."],
  },
  {
    id: "sym-lamb-table",
    conceptId: "sym-lambdify",
    type: "function",
    title: "A table of values",
    difficulty: 1,
    prompt: md`Write ´tabulate(f_text, xs)´ that turns f(x) into a NumPy function with ´sp.lambdify´ and returns its values at all the points ´xs´ at once (a NumPy array is fine).`,
    signature: { name: "tabulate", params: [{ name: "f_text", type: "str" }, { name: "xs", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")


def tabulate(f_text, xs):
    pass` },
    tests: [
      { args: ["x**2 + 1", [0, 1, 2]], expected: [1, 2, 5] },
      { args: ["sin(x)", [0, 1.5707963267948966]], expected: [0, 1] },
      { args: ["exp(-x)*x", [0, 1, 2]], expected: [0, 0.36787944117144233, 0.2706705664732254], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")


def tabulate(f_text, xs):
    f = sp.lambdify(x, sp.sympify(f_text), "numpy")
    return f(np.asarray(xs, dtype=float))` },
    hints: ["f = sp.lambdify(x, sp.sympify(f_text), \"numpy\")", "Call f on np.asarray(xs, dtype=float)."],
  },
  {
    id: "sym-lamb-newton",
    conceptId: "sym-lambdify",
    type: "function",
    title: "Newton's method with an exact derivative",
    difficulty: 3,
    prompt: md`Newton's method repeats x ← x − f(x)/f′(x). Write ´newton_root(f_text, x0)´: get f′ with ´sp.diff´, lambdify both f and f′, then iterate from x0 until a step is smaller than 1e-12 (at most 50 steps) and return the root as a float.`,
    signature: { name: "newton_root", params: [{ name: "f_text", type: "str" }, { name: "x0", type: "float" }], returns: "float" },
    starter: { python: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")


def newton_root(f_text, x0):
    expr = sp.sympify(f_text)
    pass` },
    tests: [
      { args: ["x**2 - 2", 1], expected: 1.414213562373095 },
      { args: ["cos(x) - x", 1], expected: 0.7390851332151607 },
      { args: ["x**3 - 2*x - 5", 2], expected: 2.0945514815423265 },
      { args: ["exp(x) - 3", 1], expected: 1.0986122886681098, hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")


def newton_root(f_text, x0):
    expr = sp.sympify(f_text)
    f = sp.lambdify(x, expr, "numpy")
    fprime = sp.lambdify(x, sp.diff(expr, x), "numpy")
    xn = float(x0)
    for _ in range(50):
        step = f(xn) / fprime(xn)
        xn -= step
        if abs(step) < 1e-12:
            break
    return float(xn)` },
    hints: ["fprime = sp.lambdify(x, sp.diff(expr, x), \"numpy\")", "In a loop: step = f(xn) / fprime(xn); xn -= step.", "Stop when abs(step) < 1e-12."],
    explanation: md`Writing the derivative by hand is where Newton's method usually goes wrong; ´sp.diff´ gets it right and ´lambdify´ makes both functions fast. x³ − 2x − 5 = 0 is the equation Newton himself used to demonstrate the method.`,
  },
  {
    id: "sym-lamb-fix",
    conceptId: "sym-lambdify",
    type: "function",
    fix: true,
    title: "Fix: one number instead of a list",
    difficulty: 2,
    prompt: md`´slopes(f_text, xs)´ should return f′ at every point of ´xs´. It works for x², but for 3x + 1 it returns a single 3 instead of [3, 3, 3]. Find out why and make it return one value per point for every f.`,
    signature: { name: "slopes", params: [{ name: "f_text", type: "str" }, { name: "xs", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")


def slopes(f_text, xs):
    fprime = sp.lambdify(x, sp.diff(sp.sympify(f_text), x), "numpy")
    return fprime(np.asarray(xs, dtype=float))` },
    tests: [
      { args: ["x**2", [0, 1, 2]], expected: [0, 2, 4] },
      { args: ["3*x + 1", [0, 1, 2]], expected: [3, 3, 3], note: "a constant derivative" },
      { args: ["5", [1, 2]], expected: [0, 0], hidden: true },
      { args: ["sin(x)", [0]], expected: [1], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")


def slopes(f_text, xs):
    xs = np.asarray(xs, dtype=float)
    fprime = sp.lambdify(x, sp.diff(sp.sympify(f_text), x), "numpy")
    return fprime(xs) + np.zeros_like(xs)` },
    hints: ["The derivative of 3x + 1 is the number 3, with no x in it.", "lambdify makes a function that returns 3 whatever it is given, so it never sees the array's shape.", "Broadcast the result against the input: fprime(xs) + np.zeros_like(xs)."],
    explanation: md`A lambdified function only does what the expression says, and a constant expression ignores its argument. Adding ´np.zeros_like(xs)´ (or using ´np.broadcast_to´) gives the result the shape of the input for every expression. It's worth guarding against whenever the expression comes from a derivative or a simplification that might lose the variable.`,
  },
  {
    id: "sym-lamb-grid",
    conceptId: "sym-lambdify",
    type: "function",
    title: "A field on a grid",
    difficulty: 2,
    prompt: md`Write ´field(f_text, nx, ny)´: lambdify f(x, y) with both symbols as arguments and evaluate it on a grid of ´nx´ values of x and ´ny´ values of y, each evenly spaced from 0 to 1, using ´np.meshgrid´ so that row i belongs to y[i] and column j to x[j].`,
    signature: { name: "field", params: [{ name: "f_text", type: "str" }, { name: "nx", type: "int" }, { name: "ny", type: "int" }], returns: "any" },
    starter: { python: md`
import numpy as np
import sympy as sp

x, y = sp.symbols("x y")


def field(f_text, nx, ny):
    pass` },
    tests: [
      { args: ["x + 10*y", 3, 2], expected: [[0, 0.5, 1], [10, 10.5, 11]] },
      { args: ["x*y", 2, 2], expected: [[0, 0], [0, 1]] },
      { args: ["sin(pi*x)*y", 3, 2], expected: [[0, 0, 0], [0, 1, 1.2246467991473532e-16]], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np
import sympy as sp

x, y = sp.symbols("x y")


def field(f_text, nx, ny):
    f = sp.lambdify((x, y), sp.sympify(f_text), "numpy")
    X, Y = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny))
    return f(X, Y)` },
    hints: ["sp.lambdify((x, y), expr, \"numpy\") makes a function of two arguments.", "X, Y = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny))", "Return f(X, Y)."],
  },
  {
    id: "sym-lamb-tangent",
    conceptId: "sym-lambdify",
    type: "function",
    title: "Tangent line values",
    difficulty: 3,
    prompt: md`Write ´tangent_values(f_text, a, xs)´ that builds the tangent line to f at x = a, f(a) + f′(a)(x − a), as a SymPy expression, lambdifies it, and returns its values at the points ´xs´, one per point, even when the tangent is horizontal.`,
    signature: { name: "tangent_values", params: [{ name: "f_text", type: "str" }, { name: "a", type: "int" }, { name: "xs", type: "float[]" }], returns: "float[]" },
    starter: { python: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")


def tangent_values(f_text, a, xs):
    xs = np.asarray(xs, dtype=float)
    f = sp.sympify(f_text)
    pass` },
    tests: [
      { args: ["x**2", 1, [0, 1, 2]], expected: [-1, 1, 3] },
      { args: ["exp(x)", 0, [-1, 0, 1]], expected: [0, 1, 2] },
      { args: ["cos(x)", 0, [0, 5]], expected: [1, 1], note: "a horizontal tangent" },
      { args: ["log(x)", 1, [1, 2]], expected: [0, 1], hidden: true },
    ],
    compare: { mode: "float", tol: 1e-9 },
    solutions: { python: md`
import numpy as np
import sympy as sp

x = sp.symbols("x")


def tangent_values(f_text, a, xs):
    xs = np.asarray(xs, dtype=float)
    f = sp.sympify(f_text)
    line = f.subs(x, a) + sp.diff(f, x).subs(x, a) * (x - a)
    g = sp.lambdify(x, line, "numpy")
    return g(xs) + np.zeros_like(xs)` },
    hints: ["line = f.subs(x, a) + sp.diff(f, x).subs(x, a) * (x - a)", "Lambdify the line and evaluate it at xs.", "A horizontal tangent is a constant, so broadcast the result as in the previous exercise."],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "sym-symbols",
    language: "python",
    minutes: 40,
    objective: "Declare symbols, build expressions, keep numbers exact, substitute values, and choose a form with expand, factor, cancel, apart and simplify, using assumptions where they matter.",
    stages: [
      {
        kind: "read",
        title: "Symbols and exact numbers",
        body: md`
SymPy does algebra the way you do it on paper: with **symbols** rather than numbers, and with exact fractions and roots instead of rounded decimals.

´´´python
import sympy as sp

x, y = sp.symbols("x y")
expr = (x + y)**2 - x*y
print(expr)
print(expr.subs(x, 2))               # substitute a value
print(expr.subs({x: 2, y: 3}))       # or several
print(sp.Rational(1, 3) + sp.Rational(1, 3), 1/3 + 1/3)
print(sp.sqrt(8), sp.sqrt(8).evalf())
print(sp.pi.evalf(30))               # as many digits as you ask for
print(sp.sympify("x**2 - 2*x + 1"))  # text to expression
´´´

Powers are written ´**´: ´x^2´ is an error, because ´^´ means something else in Python. Integers divided with ´/´ become floats before SymPy sees them, so write ´sp.Rational(1, 3)´, or put a SymPy object first (´x / 3´ is exact). ´evalf´ turns an exact value into decimals only when you ask. The first import downloads SymPy once, about 5 MB.`,
        question: { type: "choice", prompt: "For a SymPy symbol x, what does `x^2` give?", options: ["An error: a power is written x**2", "x squared", "2x", "The exact value of x to two digits"], explanation: "In Python ^ is the bitwise exclusive-or operator, which SymPy symbols don't support; powers are **." },
      },
      {
        kind: "read",
        title: "Choosing a form",
        body: md`
There is no single "simplest" form, so SymPy gives you a function for each kind of rewrite:

´´´python
import sympy as sp

x = sp.symbols("x")
print(sp.expand((x - 2)**3))                     # multiply out
print(sp.factor(x**3 - 6*x**2 + 12*x - 8))       # back to a product
print(sp.cancel((x**2 - 1) / (x - 1)))           # cancel common factors
print(sp.apart(1 / (x**2 - 1)))                  # partial fractions
print(sp.together(1/x + 1/(x + 1)))              # one fraction
print(sp.simplify(sp.sin(x)**2 + sp.cos(x)**2))  # try everything
print(sp.trigsimp(2*sp.sin(x)*sp.cos(x)))
´´´

´simplify´ tries many rewrites and picks the shortest result; the specific functions are faster and predictable. To check that two expressions are equal, simplify their **difference** and compare with 0, because ´==´ compares structure:

´´´python
import sympy as sp

a, b = sp.symbols("a b")
lhs, rhs = (a + b)**2, a**2 + 2*a*b + b**2
print(lhs == rhs, sp.simplify(lhs - rhs) == 0)

x = sp.symbols("x")
p = sp.symbols("p", positive=True)
print(sp.sqrt(x**2), sp.sqrt(p**2))              # √(x²) is |x| unless x > 0
print(sp.expand_log(sp.log(p**3)), sp.expand_log(sp.log(x**3)))
´´´

**Assumptions** such as ´positive=True´, ´real=True´ or ´integer=True´ tell SymPy what the symbol stands for. Without them, SymPy won't use rules like √(x²) = x or log(x³) = 3 log x, which fail for negative or complex x.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "sym-sym-predict" },
      { kind: "exercise", title: "Exact numbers", exerciseId: "sym-sym-exact" },
      { kind: "exercise", title: "Forms", exerciseId: "sym-sym-forms" },
      { kind: "exercise", title: "Debugging", exerciseId: "sym-sym-fix-third" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How does SymPy keep results exact, how do you test whether two expressions are equal, and what are assumptions for?`,
        keyIdeas: ["Symbols, Rational, sqrt and pi stay exact; Python's 1/3 or math.pi are floats before SymPy sees them", "== compares structure; simplify(a - b) == 0 compares mathematics", "Assumptions such as positive=True allow rewrites like sqrt(x**2) = x that are false in general"],
        modelAnswer: md`SymPy works with symbols and exact numbers (´Rational´, ´sqrt´, ´pi´), and only produces decimals when asked with ´evalf´; a float such as Python's ´1/3´ or ´math.pi´ is already rounded before SymPy sees it. ´==´ compares the structure of two expressions, so to test equality you simplify the difference and compare it with 0. Assumptions such as ´positive=True´ tell SymPy what a symbol stands for, which allows rewrites like √(x²) = x that are false for negative x.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sym-sym-identity", "sym-sym-subs"], pass: 1 },
    ],
  },
  {
    conceptId: "sym-solving",
    language: "python",
    minutes: 40,
    objective: "Write equations with Eq, solve them exactly with solve and solveset, rearrange formulas, solve systems, and fall back on nsolve when there is no closed form.",
    stages: [
      {
        kind: "read",
        title: "Eq and solve",
        body: md`
´sp.solve(expr, x)´ finds the values of x that make ´expr´ zero. For an equation with two sides, build it with ´sp.Eq´:

´´´python
import sympy as sp

x = sp.symbols("x")
print(sp.solve(x**2 - 5*x + 6, x))          # expr = 0
print(sp.solve(sp.Eq(x**2, 2), x))           # exact roots
print(sp.solve(x**2 + 2*x + 5, x))           # complex roots; I is √−1

v, u, a, s = sp.symbols("v u a s")
print(sp.solve(sp.Eq(v**2, u**2 + 2*a*s), a))   # rearrange for a
print(sp.solve(sp.Eq(v**2, u**2 + 2*a*s), v))   # two signs
´´´

Never write an equation with ´==´: Python evaluates ´x**2 == 2´ straight away and gets False, and solving False finds nothing. Solving for one symbol of a formula rearranges it, a job that is easy to get wrong by hand when the formula is long.`,
      },
      {
        kind: "read",
        title: "Systems, solution sets and numbers",
        body: md`
Pass a list of equations and a list of unknowns to solve a system. ´solveset´ returns a mathematical set and lets you say where to look:

´´´python
import sympy as sp

x, y = sp.symbols("x y")
print(sp.solve([x + 2*y - 4, 3*x - y - 5], [x, y]))
print(sp.linsolve([x + 2*y - 4, 3*x - y - 5], [x, y]))
print(sp.solveset(x**2 - 4, x, domain=sp.S.Reals))
print(sp.solveset(sp.sin(x), x, domain=sp.Interval(0, 10)))
print(sp.solveset(sp.exp(x) + 1, x, domain=sp.S.Reals))
´´´

Many equations, even simple-looking ones such as cos x = x, have no closed-form solution, and ´solve´ raises an error instead of guessing. ´nsolve´ finds a root numerically from a starting guess, to any precision:

´´´python
import sympy as sp

x = sp.symbols("x")
try:
    sp.solve(sp.cos(x) - x, x)
except NotImplementedError:
    print("solve: no closed form")
print(sp.nsolve(sp.cos(x) - x, x, 1))
print(sp.nsolve(sp.cos(x) - x, x, 1, prec=30))
´´´`,
        question: { type: "choice", prompt: "What does `sp.solve(x**2 == 4, x)` return?", options: ["[], because x**2 == 4 is evaluated as False first", "[-2, 2]", "[2]", "An error"], explanation: "== compares the two expressions immediately; use sp.Eq(x**2, 4) or x**2 - 4." },
      },
      { kind: "predict", title: "Predict", exerciseId: "sym-solve-predict" },
      { kind: "exercise", title: "Roots", exerciseId: "sym-solve-roots" },
      { kind: "exercise", title: "Rearranging", exerciseId: "sym-solve-for" },
      { kind: "exercise", title: "Debugging", exerciseId: "sym-solve-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do you write and solve an equation in SymPy, and what do you do when there is no exact solution?`,
        keyIdeas: ["Write equations with sp.Eq(lhs, rhs) or as an expression equal to zero, never with ==", "solve returns a list (a dict for systems); solving for one symbol rearranges a formula", "solveset restricts the domain; nsolve finds a numerical root from a starting guess"],
        modelAnswer: md`An equation is ´sp.Eq(lhs, rhs)´, or an expression that ´solve´ sets to zero; ´==´ would be evaluated to False first. ´sp.solve(eq, x)´ returns a list of exact solutions, and for a list of equations a dictionary; solving for one symbol of a formula rearranges it. ´solveset´ returns a set and takes a domain such as the reals. When no closed form exists, ´nsolve´ finds a root numerically from a starting guess.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sym-solve-system", "sym-solve-nsolve"], pass: 1 },
    ],
  },
  {
    conceptId: "sym-calculus",
    language: "python",
    minutes: 45,
    objective: "Differentiate (including higher and partial derivatives), integrate definite and indefinite integrals including improper ones, and take limits from either side, exactly.",
    stages: [
      {
        kind: "read",
        title: "Derivatives",
        body: md`
´sp.diff(f, x)´ differentiates exactly; a number after the symbol asks for a higher derivative, and several symbols give mixed partial derivatives:

´´´python
import sympy as sp

x, y = sp.symbols("x y")
f = x**3 * sp.exp(-x)
print(sp.diff(f, x))
print(sp.factor(sp.diff(f, x)))
print(sp.diff(f, x, 2))
print(sp.solve(sp.diff(f, x), x))           # where the slope is zero
g = x**2 * y + sp.sin(x * y)
print(sp.diff(g, x))                         # y held constant
print(sp.diff(g, x, y))                      # ∂²g/∂x∂y
d = sp.Derivative(sp.tan(x), x)
print(d, "=", d.doit())
´´´

The result of ´diff´ is an ordinary expression: factor it, solve it, substitute into it. ´sp.Derivative´ writes a derivative without evaluating it until you call ´doit´, which is handy for displaying a step.`,
      },
      {
        kind: "read",
        title: "Integrals and limits",
        body: md`
´sp.integrate(f, x)´ is an antiderivative (SymPy leaves out the + C); ´sp.integrate(f, (x, a, b))´ is a definite integral, and the limits may be ´sp.oo´:

´´´python
import sympy as sp

x = sp.symbols("x")
print(sp.integrate(x * sp.exp(-x), x))
print(sp.integrate(sp.sin(x)**2, (x, 0, sp.pi)))
print(sp.integrate(sp.exp(-x**2), (x, -sp.oo, sp.oo)))
print(sp.integrate(sp.exp(-x**2), x))           # needs a special function, erf
print(sp.limit(sp.sin(x) / x, x, 0))
print(sp.limit((1 + 1/x)**x, x, sp.oo))
print(sp.limit(1/x, x, 0, "+"), sp.limit(1/x, x, 0, "-"))
´´´

When an antiderivative needs a special function, SymPy uses it (´erf´ above, the Gaussian error function), and when it finds none at all it returns the integral unevaluated, as an ´Integral´ object. For a number in that case, ´sp.Integral(f, (x, a, b)).evalf()´ integrates numerically. ´limit´ takes a direction, "+" or "-", for one-sided limits.`,
        question: { type: "choice", prompt: "What does `sp.integrate(x**2, (x, 0, 3))` return?", options: ["9", "9.0", "x**3/3", "x**3/3 + C"], explanation: "A tuple with limits makes it a definite integral, evaluated exactly: 3³/3 = 9." },
      },
      { kind: "predict", title: "Predict", exerciseId: "sym-calc-predict" },
      { kind: "exercise", title: "Derivatives", exerciseId: "sym-calc-slope" },
      { kind: "exercise", title: "Integrals", exerciseId: "sym-calc-area" },
      { kind: "exercise", title: "Debugging", exerciseId: "sym-calc-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do you take derivatives, integrals and limits in SymPy, and what does SymPy do when an integral has no elementary antiderivative?`,
        keyIdeas: ["diff(f, x, n) for higher derivatives, diff(f, x, y) for mixed partials; results are expressions", "integrate(f, x) has no + C; integrate(f, (x, a, b)) is definite and accepts oo", "Special functions such as erf appear when needed; an unevaluated Integral can be evaluated numerically with evalf"],
        modelAnswer: md`´sp.diff(f, x)´ differentiates, ´sp.diff(f, x, 2)´ gives the second derivative and ´sp.diff(f, x, y)´ a mixed partial, each as an expression you can simplify, solve or substitute into. ´sp.integrate(f, x)´ gives an antiderivative without the constant, and ´sp.integrate(f, (x, a, b))´ an exact definite integral, with ´sp.oo´ allowed as a limit. ´sp.limit(f, x, a, "+")´ takes one-sided limits. If the antiderivative needs a special function SymPy uses one, such as erf; if it finds none it returns an unevaluated Integral, which ´evalf´ can evaluate numerically.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sym-calc-limit", "sym-calc-partial"], pass: 1 },
    ],
  },
  {
    conceptId: "sym-series",
    language: "python",
    minutes: 35,
    objective: "Expand functions in Taylor series about any point with series, read and use coefficients, remove the O term, and measure how the truncation error shrinks with the step.",
    stages: [
      {
        kind: "read",
        title: "series and the O term",
        body: md`
´sp.series(f, x, x0, n)´ expands f about x = x0 up to, but not including, the (x − x0)ⁿ term, and records what was cut off as an O() term:

´´´python
import sympy as sp

x = sp.symbols("x")
print(sp.series(sp.sin(x), x, 0, 8))
print(sp.series(sp.cos(x), x, 0, 6).removeO())     # a plain polynomial
print(sp.series(sp.log(x), x, 1, 4))               # about x = 1
print(sp.series(sp.sqrt(1 + x), x, 0, 3))
print(sp.series(sp.exp(x), x, 0, 5).coeff(x, 4))   # the x⁴ coefficient, 1/4!
print((sp.sin(x) - x).as_leading_term(x))
´´´

The O term is a promise about size, not a value: you can't substitute a number into it, so call ´removeO()´ before evaluating. Leading terms answer "how does this behave for small x?": sin x − x behaves like −x³/6, which is why the small-angle approximation sin x ≈ x is so good.`,
      },
      {
        kind: "read",
        title: "How good is a truncated series?",
        body: md`
If the first term a polynomial leaves out is c·xᵐ, its error at a small x = h is about c·hᵐ: halving h divides the error by about 2ᵐ. For cos x ≈ 1 − x²/2 the first missing term is x⁴/24:

´´´python
import sympy as sp

x = sp.symbols("x")
T = sp.series(sp.cos(x), x, 0, 4).removeO()
print(T)
for h in [0.4, 0.2, 0.1, 0.05]:
    err = abs(float((sp.cos(x) - T).subs(x, h)))
    print(f"h = {h:<5} error = {err:.3e}   error / h**4 = {err / h**4:.5f}")
print(float(sp.Rational(1, 24)))
´´´

´error / h⁴´ settles at 1/24, the coefficient of the first neglected term. This is the same reasoning that gives finite-difference formulas their order of accuracy, and a quick symbolic check of such a formula is to expand it in a series.`,
        question: { type: "choice", prompt: "`sp.series(sp.cos(x), x, 0, 4)` gives:", options: ["1 - x**2/2 + O(x**4)", "1 - x**2/2 + x**4/24 + O(x**6)", "cos(x) + O(x**4)", "1 - x**2/2 + O(x**3)"], explanation: "n = 4 keeps the terms below x⁴; cos has no x³ term, so the result is 1 − x²/2 + O(x⁴)." },
      },
      { kind: "predict", title: "Predict", exerciseId: "sym-series-predict" },
      { kind: "exercise", title: "Coefficients", exerciseId: "sym-series-coeffs" },
      { kind: "exercise", title: "Error", exerciseId: "sym-series-error" },
      { kind: "exercise", title: "Debugging", exerciseId: "sym-series-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What does ´sp.series(f, x, x0, n)´ return, how do you turn it into something you can evaluate, and how does its error depend on the step?`,
        keyIdeas: ["series expands about x0 up to the (x − x0)ⁿ term and adds an O() term for the rest", "removeO() gives a polynomial that can be evaluated; coeff(x, k) reads coefficients", "If the first omitted term is c·hᵐ, the error is about c·hᵐ, so halving h divides it by 2ᵐ"],
        modelAnswer: md`´sp.series(f, x, x0, n)´ returns the Taylor expansion of f about x0 with the terms below (x − x0)ⁿ, plus an O() term standing for everything left out. The O term has no value, so ´removeO()´ is needed before substituting numbers; ´coeff(x, k)´ reads individual coefficients and ´as_leading_term´ the dominant term. If the first omitted term is c·xᵐ, the error at a small step h is about c·hᵐ, so halving h divides it by about 2ᵐ.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sym-series-leading", "sym-series-about"], pass: 1 },
    ],
  },
  {
    conceptId: "sym-dsolve",
    language: "python",
    minutes: 45,
    objective: "Write ODEs with Function symbols, find general solutions with dsolve, impose initial conditions with ics, and check solutions by substitution.",
    stages: [
      {
        kind: "read",
        title: "Writing and solving an ODE",
        body: md`
The unknown in a differential equation is a function, so declare it with ´sp.Function´ and always write it with its argument, ´y(t)´:

´´´python
import sympy as sp

t, k = sp.symbols("t k", positive=True)
y = sp.Function("y")
ode = sp.Eq(y(t).diff(t), -k * y(t))
print(ode)
print(sp.dsolve(ode, y(t)))
print(sp.dsolve(y(t).diff(t, 2) + 4 * y(t), y(t)))
print(sp.dsolve(y(t).diff(t, 2) + 2 * y(t).diff(t) + y(t), y(t)))
print(sp.classify_ode(ode, y(t))[:3])
´´´

Without initial conditions the result is the **general solution**, with one constant (C1, C2, ...) per order. The critically damped case y″ + 2y′ + y = 0 shows the (C1 + C2·t)e⁻ᵗ form that a repeated root produces. ´classify_ode´ lists the methods SymPy recognises for an equation, which helps when ´dsolve´ is slow or fails.`,
      },
      {
        kind: "read",
        title: "Initial conditions and checking",
        body: md`
´ics´ is a dictionary of conditions. A value of the function is written ´x(0)´; a value of a derivative is the derivative with t then substituted, ´x(t).diff(t).subs(t, 0)´:

´´´python
import sympy as sp

t = sp.symbols("t")
x = sp.Function("x")
ode = sp.Eq(x(t).diff(t, 2) + 2 * x(t).diff(t) + 5 * x(t), 0)    # a damped oscillator
sol = sp.dsolve(ode, x(t), ics={x(0): 1, x(t).diff(t).subs(t, 0): 0})
print(sol)
print(sp.checkodesol(ode, sol))           # (True, 0): it satisfies the ODE
print(sol.rhs.subs(t, 1).evalf(6))

V = sp.Function("V")
R, C, Vs = sp.symbols("R C V_s", positive=True)
charge = sp.dsolve(sp.Eq(V(t).diff(t), (Vs - V(t)) / (R * C)), V(t), ics={V(0): 0})
print(charge)                              # a capacitor charging through a resistor
´´´

´checkodesol´ substitutes a solution back into the equation and reports whether what's left is zero. Many ODEs, nonlinear ones especially, have no closed-form solution; for those, ´solve_ivp´ from the Scientific Python course integrates numerically, and the exact solutions found here make good test cases for it.`,
        question: { type: "choice", prompt: "Why does `y = sp.symbols('y')` not work as the unknown of an ODE?", options: ["A symbol is a constant, so its derivative with respect to t is 0", "Symbols can't be differentiated at all", "dsolve only accepts single-letter functions", "Symbols must be declared positive first"], explanation: "The unknown must depend on t: y = sp.Function('y'), used as y(t)." },
      },
      { kind: "predict", title: "Predict", exerciseId: "sym-ode-predict" },
      { kind: "exercise", title: "First order", exerciseId: "sym-ode-decay" },
      { kind: "exercise", title: "Second order", exerciseId: "sym-ode-oscillator" },
      { kind: "exercise", title: "Debugging", exerciseId: "sym-ode-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`How do you set up an ODE for ´dsolve´, give it initial conditions, and check the result?`,
        keyIdeas: ["The unknown is sp.Function('y'), always written y(t); derivatives are y(t).diff(t, n)", "dsolve returns Eq(y(t), ...) with constants C1, C2 unless ics fixes them", "ics uses y(0) for values and y(t).diff(t).subs(t, 0) for derivatives; checkodesol substitutes the solution back"],
        modelAnswer: md`Declare the unknown with ´sp.Function("y")´ and write it as ´y(t)´, so that ´y(t).diff(t)´ is a real derivative, then build the equation with ´sp.Eq´. ´sp.dsolve(ode, y(t))´ returns ´Eq(y(t), ...)´ with one constant per order; passing ´ics={y(0): y0, y(t).diff(t).subs(t, 0): v0}´ fixes them. ´sp.checkodesol(ode, sol)´ substitutes the solution back and reports whether the equation is satisfied, and ´sol.rhs´ is the solution itself.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sym-ode-check", "sym-ode-charge"], pass: 1 },
    ],
  },
  {
    conceptId: "sym-lambdify",
    language: "python",
    minutes: 35,
    objective: "Evaluate exact results numerically with evalf, turn expressions into fast NumPy functions with lambdify, and use symbolic derivatives inside numerical code and plots.",
    stages: [
      {
        kind: "read",
        title: "From exact to numbers",
        body: md`
Sooner or later an exact result has to become numbers. For a single value, ´evalf´ (or ´sp.N´) gives as many digits as you ask for; ´float()´ converts to an ordinary Python float:

´´´python
import sympy as sp

x = sp.symbols("x")
expr = sp.sqrt(2) * sp.exp(x) / (1 + x**2)
print(expr.subs(x, 1), "=", expr.subs(x, 1).evalf(8))
print(sp.N(sp.pi, 40))
print(float(expr.subs(x, sp.Rational(1, 2))))
´´´

Substituting point by point is slow, though: every ´subs´ and ´evalf´ walks the expression tree in Python. For many points, ´lambdify´ translates the expression once into a NumPy function:

´´´python
import time
import numpy as np
import sympy as sp

x = sp.symbols("x")
expr = sp.sin(x) * sp.exp(-x / 5)
f = sp.lambdify(x, expr, "numpy")       # like: lambda x: np.sin(x) * np.exp(-x / 5)
xs = np.linspace(0, 10, 2001)

t0 = time.perf_counter()
slow = [float(expr.subs(x, v)) for v in xs[:100]]
t1 = time.perf_counter()
fast = f(xs)
t2 = time.perf_counter()
print(np.allclose(slow, fast[:100]))
print(f"subs: {(t1 - t0) / 100 * 1e6:.0f} µs per point; lambdify: {(t2 - t1) / len(xs) * 1e6:.3f} µs per point")
´´´`,
      },
      {
        kind: "read",
        title: "Exact derivatives in numerical code",
        body: md`
The usual pattern: derive something exactly in SymPy (a derivative, a solution, a Jacobian), then lambdify it for the numerical work:

´´´python
import numpy as np
import matplotlib.pyplot as plt
import sympy as sp

x = sp.symbols("x")
expr = sp.sin(x) * sp.exp(-x / 5)
deriv = sp.diff(expr, x)
f = sp.lambdify(x, expr, "numpy")
fprime = sp.lambdify(x, deriv, "numpy")

xs = np.linspace(0, 10, 400)
fig, ax = plt.subplots(figsize=(6, 3))
ax.plot(xs, f(xs), label="f(x)")
ax.plot(xs, fprime(xs), "--", label="f′(x) from sp.diff")
ax.axhline(0, color="gray", lw=0.5)
ax.set_xlabel("x")
ax.legend()
plt.show()

g = sp.lambdify((x,), sp.Integer(3))      # a constant expression...
print(g(xs).__class__.__name__, g(xs))     # ...returns one number, not an array
´´´

Lambdified functions take several arguments too, ´sp.lambdify((x, y), expr, "numpy")´, which works with ´np.meshgrid´ grids. One trap: if the expression doesn't contain the variable (a constant derivative, for example), the function returns a single number whatever array you pass it. Add ´np.zeros_like(xs)´ to the result when you need one value per point.`,
        question: { type: "choice", prompt: "`f = sp.lambdify(x, x**2, 'numpy')`; what is `f(np.array([1, 2, 3]))`?", options: ["array([1, 4, 9])", "x**2", "[1, 2, 3, 1, 2, 3]", "An error: f expects a symbol"], explanation: "lambdify makes an ordinary NumPy function, which squares every element." },
      },
      { kind: "predict", title: "Predict", exerciseId: "sym-lamb-predict" },
      { kind: "exercise", title: "lambdify", exerciseId: "sym-lamb-table" },
      { kind: "exercise", title: "Newton's method", exerciseId: "sym-lamb-newton" },
      { kind: "exercise", title: "Debugging", exerciseId: "sym-lamb-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`When do you use ´evalf´ and when ´lambdify´, and what can go wrong with a lambdified constant?`,
        keyIdeas: ["evalf or N give a single value to any precision; float() converts to a Python float", "lambdify translates an expression once into a NumPy function that works on whole arrays, far faster than subs in a loop", "A constant expression lambdifies to a function returning one number; broadcast with np.zeros_like(xs)"],
        modelAnswer: md`´evalf´ (or ´sp.N´) evaluates one exact value to as many digits as you want, and ´float()´ gives an ordinary float. For many points, ´lambdify´ translates the expression once into a NumPy function that works on whole arrays, much faster than calling ´subs´ in a loop, which is how exact derivatives and solutions get into numerical code and plots. If the expression has no variable in it, the lambdified function returns a single number for any input, so add ´np.zeros_like(xs)´ when one value per point is needed.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["sym-lamb-grid", "sym-lamb-tangent"], pass: 1 },
    ],
  },
];
