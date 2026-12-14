import type { CodeExercise, CodeLesson } from "../types";
import { md } from "../md";

/**
 * Python Foundations: first program → functions.
 * Every exercise and example is run in CI (tests/unit/code-content.test.ts).
 */

export const exercises: CodeExercise[] = [
  // ── Your first program ────────────────────────────────────────────────
  {
    id: "py-first-predict",
    conceptId: "py-first-program",
    type: "predict",
    title: "Text or arithmetic?",
    difficulty: 1,
    prompt: md`Quotes make a value **text**. Without quotes, Python works the expression out first. Type exactly what this prints.`,
    code: md`
print("3 + 4")
print(3 + 4)
print("3" + "4")`,
    output: md`
3 + 4
7
34`,
    hints: ["The first line prints text inside quotes exactly as written.", "Adding two strings joins them end to end."],
    explanation: md`´"3 + 4"´ is text, printed as is. ´3 + 4´ is arithmetic: 7. ´"3" + "4"´ joins two pieces of text: ´34´.`,
  },
  {
    id: "py-first-parsons",
    conceptId: "py-first-program",
    type: "parsons",
    title: "Countdown",
    difficulty: 1,
    prompt: md`Put the lines in order so the program prints a countdown from 3 and then ´Liftoff!´.`,
    lines: ['print("3")', 'print("2")', 'print("1")', 'print("Liftoff!")'],
    distractors: ['print(Liftoff!)'],
    output: md`
3
2
1
Liftoff!`,
    hints: ["Python runs lines from top to bottom.", "Text needs quotes around it."],
  },
  {
    id: "py-first-hello",
    conceptId: "py-first-program",
    type: "program",
    title: "Hello, Python",
    difficulty: 1,
    prompt: md`
Write a program that prints exactly these two lines:

´´´text
Hello, Python!
6 x 7 = 42
´´´

Let Python calculate the 42: print the text and the result of ´6 * 7´.`,
    starter: md`
# Print the two lines here
`,
    tests: [{ stdout: "Hello, Python!\n6 x 7 = 42" }],
    forbid: [{ pattern: "42", message: "Let Python compute 42 from 6 * 7 rather than typing it." }],
    solution: md`
print("Hello, Python!")
print("6 x 7 =", 6 * 7)`,
    hints: ["print can show several values separated by commas; it puts a space between them.", 'print("6 x 7 =", 6 * 7)'],
  },
  {
    id: "py-first-fix",
    conceptId: "py-first-program",
    type: "program",
    title: "Fix the welcome message",
    difficulty: 1,
    prompt: md`
This program has three mistakes. Run it, read each error message, and fix them one at a time until it prints:

´´´text
Welcome to Continuum
Let's write code
15
´´´`,
    starter: md`
print("Welcome to Continuum)
Print("Let's write code")
print(10 + 5`,
    tests: [{ stdout: "Welcome to Continuum\nLet's write code\n15" }],
    solution: md`
print("Welcome to Continuum")
print("Let's write code")
print(10 + 5)`,
    hints: ["The first string is missing its closing quote.", "Python is case-sensitive: Print is not print.", "Every opening bracket needs a closing one."],
    explanation: md`Errors are Python telling you exactly where it got confused. Fix the first one, run again, and repeat: that loop is most of programming.`,
  },
  {
    id: "py-first-box",
    conceptId: "py-first-program",
    type: "program",
    title: "Draw a box",
    difficulty: 1,
    prompt: md`
Print this box exactly (5 characters wide, 3 lines):

´´´text
+---+
|   |
+---+
´´´`,
    starter: md`
# Your code here
`,
    tests: [{ stdout: "+---+\n|   |\n+---+" }],
    solution: md`
print("+---+")
print("|   |")
print("+---+")`,
    hints: ["Each line of the box is one print.", 'The middle line is "|", three spaces, then "|".'],
  },
  {
    id: "py-first-predict-2",
    conceptId: "py-first-program",
    type: "predict",
    title: "Comments and commas",
    difficulty: 1,
    prompt: md`Type exactly what this prints.`,
    code: md`
# print("hidden")
print("a", "b", "c")
print(2 * 5, "apples")  # comment at the end`,
    output: md`
a b c
10 apples`,
    hints: ["Anything after # is ignored by Python.", "Commas in print put one space between values."],
  },

  // ── Variables and types ───────────────────────────────────────────────
  {
    id: "py-var-predict",
    conceptId: "py-variables",
    type: "predict",
    title: "Names and values",
    difficulty: 1,
    prompt: md`Type exactly what this prints.`,
    code: md`
x = 5
y = x
x = x + 1
print(x, y)`,
    output: "6 5",
    hints: ["´y = x´ copies the value x has at that moment.", "Changing x afterwards does not change y."],
    explanation: md`´y = x´ makes y refer to the value 5. Then ´x = x + 1´ computes 6 and points x at it. y still refers to 5.`,
  },
  {
    id: "py-var-swap",
    conceptId: "py-variables",
    type: "parsons",
    title: "Swap two values",
    difficulty: 1,
    prompt: md`Arrange the lines to swap the values of ´a´ and ´b´ using a temporary variable, then print them.`,
    lines: ['a = "left"', 'b = "right"', "temp = a", "a = b", "b = temp", "print(a, b)"],
    distractors: ["a = temp"],
    output: "right left",
    hints: ["Save a's value before you overwrite it.", "After a = b, the old a only survives in temp."],
  },
  {
    id: "py-var-age",
    conceptId: "py-variables",
    type: "program",
    title: "Ten years from now",
    difficulty: 1,
    prompt: md`
The program receives two lines of input: a name and an age. Print

´´´text
NAME will be AGE+10 in ten years
´´´

For input ´Ana´ and ´30´ it prints ´Ana will be 40 in ten years´.

´input()´ always gives you **text**: convert the age with ´int(...)´ before adding.`,
    starter: md`
name = input()
age = input()
# Print the sentence`,
    tests: [
      { stdin: "Ana\n30\n", stdout: "Ana will be 40 in ten years" },
      { stdin: "Kofi\n7\n", stdout: "Kofi will be 17 in ten years" },
      { stdin: "Mei\n91\n", stdout: "Mei will be 101 in ten years", hidden: true },
    ],
    solution: md`
name = input()
age = input()
print(name, "will be", int(age) + 10, "in ten years")`,
    hints: ['´"30" + 10´ is an error: text plus a number.', "int(age) turns the text into a number.", 'print(name, "will be", int(age) + 10, "in ten years")'],
  },
  {
    id: "py-var-fix",
    conceptId: "py-variables",
    type: "program",
    title: "Fix: next year",
    difficulty: 1,
    prompt: md`The program reads an age and should print ´Next year you will be N´. It crashes. Fix it.`,
    starter: md`
age = input()
print("Next year you will be " + age + 1)`,
    tests: [
      { stdin: "29\n", stdout: "Next year you will be 30" },
      { stdin: "0\n", stdout: "Next year you will be 1", hidden: true },
    ],
    solution: md`
age = int(input())
print("Next year you will be " + str(age + 1))`,
    hints: ["The error says you can't add text and a number.", "Convert the input with int(), add 1, then convert back with str() to join it to the text."],
  },
  {
    id: "py-var-sum",
    conceptId: "py-variables",
    type: "program",
    title: "Sum and product",
    difficulty: 1,
    prompt: md`Read two whole numbers (one per line). Print their sum on the first line and their product on the second.`,
    starter: md`
a = int(input())
b = int(input())
`,
    tests: [
      { stdin: "3\n4\n", stdout: "7\n12" },
      { stdin: "-2\n10\n", stdout: "8\n-20" },
      { stdin: "0\n99\n", stdout: "99\n0", hidden: true },
    ],
    solution: md`
a = int(input())
b = int(input())
print(a + b)
print(a * b)`,
    hints: ["Two print calls, one for each line."],
  },
  {
    id: "py-var-types-predict",
    conceptId: "py-variables",
    type: "predict",
    title: "Converting types",
    difficulty: 2,
    prompt: md`Type exactly what this prints.`,
    code: md`
print(int("7") + 3)
print(str(7) + "3")
print(float("2.5") * 2)
print(type(True).__name__)`,
    output: md`
10
73
5.0
bool`,
    hints: ["str(7) is the text '7'.", "A float times an int is a float, printed with a decimal point."],
  },

  // ── Arithmetic ────────────────────────────────────────────────────────
  {
    id: "py-arith-predict",
    conceptId: "py-arithmetic",
    type: "predict",
    title: "Four kinds of division",
    difficulty: 1,
    prompt: md`Type exactly what this prints.`,
    code: md`print(7 / 2, 7 // 2, 7 % 2, 2 ** 10)`,
    output: "3.5 3 1 1024",
    hints: ["/ always gives a float.", "// is division rounded down; % is the remainder.", "** is a power."],
  },
  {
    id: "py-arith-time",
    conceptId: "py-arithmetic",
    type: "program",
    title: "Minutes to hours",
    difficulty: 1,
    prompt: md`Read a number of minutes and print it as hours and minutes: input ´135´ prints ´2 hours and 15 minutes´.`,
    starter: md`
total = int(input())
`,
    tests: [
      { stdin: "135\n", stdout: "2 hours and 15 minutes" },
      { stdin: "59\n", stdout: "0 hours and 59 minutes" },
      { stdin: "120\n", stdout: "2 hours and 0 minutes", hidden: true },
    ],
    solution: md`
total = int(input())
print(total // 60, "hours and", total % 60, "minutes")`,
    hints: ["How many whole hours fit in the minutes? That's // 60.", "What's left over? That's % 60."],
  },
  {
    id: "py-arith-temp",
    conceptId: "py-arithmetic",
    type: "program",
    title: "Celsius to Fahrenheit",
    difficulty: 1,
    prompt: md`Read a temperature in Celsius (it may have decimals) and print it in Fahrenheit, rounded to 1 decimal place. F = C × 9/5 + 32. Input ´36.6´ prints ´97.9´.`,
    starter: md`
c = float(input())
`,
    tests: [
      { stdin: "100\n", stdout: "212.0" },
      { stdin: "-40\n", stdout: "-40.0" },
      { stdin: "36.6\n", stdout: "97.9", hidden: true },
    ],
    solution: md`
c = float(input())
print(round(c * 9 / 5 + 32, 1))`,
    hints: ["round(x, 1) rounds to one decimal place."],
  },
  {
    id: "py-arith-digits",
    conceptId: "py-arithmetic",
    type: "parsons",
    title: "Sum of digits",
    difficulty: 2,
    prompt: md`Arrange the lines so the program adds up the three digits of 472 (and prints 13).`,
    lines: ["n = 472", "hundreds = n // 100", "tens = n // 10 % 10", "ones = n % 10", "print(hundreds + tens + ones)"],
    distractors: ["ones = n / 10"],
    output: "13",
    hints: ["n % 10 is the last digit.", "n // 10 drops the last digit."],
  },
  {
    id: "py-arith-hms",
    conceptId: "py-arithmetic",
    type: "program",
    title: "Seconds to h:m:s",
    difficulty: 2,
    prompt: md`Read a number of seconds and print it as ´h:m:s´ (no padding). ´3725´ prints ´1:2:5´.`,
    starter: md`
s = int(input())
`,
    tests: [
      { stdin: "3725\n", stdout: "1:2:5" },
      { stdin: "59\n", stdout: "0:0:59" },
      { stdin: "86399\n", stdout: "23:59:59", hidden: true },
    ],
    solution: md`
s = int(input())
h = s // 3600
m = s % 3600 // 60
print(str(h) + ":" + str(m) + ":" + str(s % 60))`,
    hints: ["There are 3600 seconds in an hour.", "After removing the hours (s % 3600), divide by 60 for minutes."],
  },
  {
    id: "py-arith-precedence",
    conceptId: "py-arithmetic",
    type: "predict",
    title: "Order of operations",
    difficulty: 2,
    prompt: md`Type exactly what this prints.`,
    code: md`print(10 - 2 * 3, (10 - 2) * 3, 2 ** 3 ** 2, -3 // 2)`,
    output: "4 24 512 -2",
    hints: ["* happens before -.", "** is evaluated right to left: 3 ** 2 first.", "// rounds down, towards minus infinity."],
    explanation: md`´2 ** 3 ** 2´ is ´2 ** 9 = 512´. And ´-3 // 2´ is ´-2´, because floor division rounds *down*, not towards zero.`,
  },

  // ── Strings ───────────────────────────────────────────────────────────
  {
    id: "py-str-predict",
    conceptId: "py-strings",
    type: "predict",
    title: "Indexing and slicing",
    difficulty: 1,
    prompt: md`Type exactly what this prints.`,
    code: md`
s = "continuum"
print(s[0], s[-1], s[2:5], len(s))`,
    output: "c m nti 9",
    hints: ["Indices start at 0. s[-1] is the last character.", "s[2:5] includes index 2 but stops before 5."],
  },
  {
    id: "py-str-initials",
    conceptId: "py-strings",
    type: "program",
    title: "Initials",
    difficulty: 2,
    prompt: md`
Read a first and last name on one line and print the initials in capitals with dots: ´ada lovelace´ prints ´A.L.´

´name.split()´ breaks text into a list of words; ´words[0]´ is the first word, and ´words[0][0]´ is its first letter.`,
    starter: md`
name = input()
words = name.split()
`,
    tests: [
      { stdin: "ada lovelace\n", stdout: "A.L." },
      { stdin: "Grace Hopper\n", stdout: "G.H." },
      { stdin: "  alan   turing \n", stdout: "A.T.", hidden: true },
    ],
    solution: md`
name = input()
words = name.split()
print(words[0][0].upper() + "." + words[1][0].upper() + ".")`,
    hints: ["words[1][0] is the first letter of the second word.", ".upper() makes a letter a capital."],
  },
  {
    id: "py-str-palindrome",
    conceptId: "py-strings",
    type: "program",
    title: "Is it a palindrome?",
    difficulty: 2,
    prompt: md`Read a word and print ´True´ if it reads the same backwards (ignoring capital letters), otherwise ´False´. ´s[::-1]´ is ´s´ reversed, and ´==´ compares two values.`,
    starter: md`
word = input()
`,
    tests: [
      { stdin: "Racecar\n", stdout: "True" },
      { stdin: "python\n", stdout: "False" },
      { stdin: "Noon\n", stdout: "True", hidden: true },
    ],
    solution: md`
word = input().lower()
print(word == word[::-1])`,
    hints: ["Lower-case the word first so R and r match.", "print(word == word[::-1]) prints True or False."],
  },
  {
    id: "py-str-fix",
    conceptId: "py-strings",
    type: "program",
    title: "Fix: the total",
    difficulty: 1,
    prompt: md`This should print ´Total: 14.00´ but prints the braces instead. Fix it.`,
    starter: md`
price = 3.5
quantity = 4
print("Total: {price * quantity:.2f}")`,
    tests: [{ stdout: "Total: 14.00" }],
    solution: md`
price = 3.5
quantity = 4
print(f"Total: {price * quantity:.2f}")`,
    hints: ["Values are only filled into {braces} in an f-string.", 'Put an f just before the opening quote: f"..."'],
  },
  {
    id: "py-str-title",
    conceptId: "py-strings",
    type: "program",
    title: "Word count and title case",
    difficulty: 2,
    prompt: md`Read a sentence. Print the number of words on the first line, and the sentence in Title Case (´.title()´) on the second.`,
    starter: md`
sentence = input()
`,
    tests: [
      { stdin: "the quick brown fox\n", stdout: "4\nThe Quick Brown Fox" },
      { stdin: "hello\n", stdout: "1\nHello" },
      { stdin: "learning   by   doing\n", stdout: "3\nLearning   By   Doing", hidden: true },
    ],
    solution: md`
sentence = input()
print(len(sentence.split()))
print(sentence.title())`,
    hints: ["len(...) of the list from split() counts the words."],
  },
  {
    id: "py-str-methods-predict",
    conceptId: "py-strings",
    type: "predict",
    title: "String methods",
    difficulty: 2,
    prompt: md`Type exactly what this prints.`,
    code: md`
s = "banana"
print(s.count("a"), s.find("n"), s.replace("a", "o"), s[::2])
print("-".join(["a", "b", "c"]), "an" in s)`,
    output: md`
3 2 bonono bnn
a-b-c True`,
    hints: ["find returns the index of the first match.", "s[::2] takes every second character from the start."],
  },
  {
    id: "py-str-parsons",
    conceptId: "py-strings",
    type: "parsons",
    title: "A formatted greeting",
    difficulty: 1,
    prompt: md`Arrange the lines to print ´Hello, ADA! Your name has 3 letters.´`,
    lines: ['name = "ada"', "shout = name.upper()", 'print(f"Hello, {shout}! Your name has {len(name)} letters.")'],
    distractors: ["shout = name.upper"],
    output: "Hello, ADA! Your name has 3 letters.",
    hints: ["You need name before you can use it.", "A method needs parentheses to be called."],
  },

  // ── Conditionals ──────────────────────────────────────────────────────
  {
    id: "py-cond-predict",
    conceptId: "py-conditionals",
    type: "predict",
    title: "Which branches run?",
    difficulty: 1,
    prompt: md`Type exactly what this prints.`,
    code: md`
x = 7
if x > 5:
    print("big")
if x > 10:
    print("huge")
elif x > 6:
    print("medium")
else:
    print("small")`,
    output: md`
big
medium`,
    hints: ["The first if is separate from the if/elif/else chain below it.", "In a chain, only the first true branch runs."],
  },
  {
    id: "py-cond-fizzbuzz-one",
    conceptId: "py-conditionals",
    type: "program",
    title: "FizzBuzz for one number",
    difficulty: 2,
    prompt: md`Read a whole number. Print ´FizzBuzz´ if it is divisible by both 3 and 5, ´Fizz´ if only by 3, ´Buzz´ if only by 5, otherwise the number itself.`,
    starter: md`
n = int(input())
`,
    tests: [
      { stdin: "15\n", stdout: "FizzBuzz" },
      { stdin: "9\n", stdout: "Fizz" },
      { stdin: "10\n", stdout: "Buzz" },
      { stdin: "7\n", stdout: "7" },
      { stdin: "0\n", stdout: "FizzBuzz", hidden: true },
    ],
    solution: md`
n = int(input())
if n % 15 == 0:
    print("FizzBuzz")
elif n % 3 == 0:
    print("Fizz")
elif n % 5 == 0:
    print("Buzz")
else:
    print(n)`,
    hints: ["Divisible by 3 means n % 3 == 0.", "Check the both-3-and-5 case first, or it will never be reached."],
  },
  {
    id: "py-cond-leap",
    conceptId: "py-conditionals",
    type: "program",
    title: "Leap years",
    difficulty: 2,
    prompt: md`
Read a year and print ´leap´ or ´not leap´. A year is a leap year if it is divisible by 4, **except** years divisible by 100, which are only leap years if they are also divisible by 400.`,
    starter: md`
year = int(input())
`,
    tests: [
      { stdin: "2024\n", stdout: "leap" },
      { stdin: "1900\n", stdout: "not leap" },
      { stdin: "2000\n", stdout: "leap" },
      { stdin: "2023\n", stdout: "not leap", hidden: true },
      { stdin: "2100\n", stdout: "not leap", hidden: true },
    ],
    solution: md`
year = int(input())
if year % 400 == 0 or (year % 4 == 0 and year % 100 != 0):
    print("leap")
else:
    print("not leap")`,
    hints: ["Write the rule as one condition with and/or.", "year % 4 == 0 and year % 100 != 0, or year % 400 == 0."],
  },
  {
    id: "py-cond-fix-grades",
    conceptId: "py-conditionals",
    type: "program",
    title: "Fix: grade bands",
    difficulty: 2,
    prompt: md`90 and above is an A, 70–89 a B, 50–69 a C, below 50 an F. This program gives almost everyone a C. Fix it.`,
    starter: md`
score = int(input())
if score >= 50:
    print("C")
elif score >= 70:
    print("B")
elif score >= 90:
    print("A")
else:
    print("F")`,
    tests: [
      { stdin: "95\n", stdout: "A" },
      { stdin: "75\n", stdout: "B" },
      { stdin: "55\n", stdout: "C" },
      { stdin: "10\n", stdout: "F" },
      { stdin: "90\n", stdout: "A", hidden: true },
      { stdin: "50\n", stdout: "C", hidden: true },
    ],
    solution: md`
score = int(input())
if score >= 90:
    print("A")
elif score >= 70:
    print("B")
elif score >= 50:
    print("C")
else:
    print("F")`,
    hints: ["A score of 95 is also >= 50. Which branch does Python check first?", "Order the checks from the highest band down."],
  },
  {
    id: "py-cond-parsons",
    conceptId: "py-conditionals",
    type: "parsons",
    title: "The larger number",
    difficulty: 1,
    prompt: md`Arrange the lines to print the larger of ´a´ and ´b´.`,
    lines: ["a = 8", "b = 13", "if a > b:", "    print(a)", "else:", "    print(b)"],
    distractors: ["elif:"],
    output: "13",
    hints: ["The variables must exist before the if.", "else: has no condition."],
  },
  {
    id: "py-cond-triangle",
    conceptId: "py-conditionals",
    type: "program",
    title: "Classify a triangle",
    difficulty: 3,
    prompt: md`
Read three side lengths (one per line). Print ´invalid´ if they can't form a triangle (some side is at least the sum of the other two), otherwise ´equilateral´ (all equal), ´isosceles´ (exactly two equal) or ´scalene´.`,
    starter: md`
a = int(input())
b = int(input())
c = int(input())
`,
    tests: [
      { stdin: "3\n3\n3\n", stdout: "equilateral" },
      { stdin: "3\n4\n5\n", stdout: "scalene" },
      { stdin: "5\n5\n8\n", stdout: "isosceles" },
      { stdin: "1\n2\n3\n", stdout: "invalid" },
      { stdin: "10\n2\n2\n", stdout: "invalid", hidden: true },
      { stdin: "2\n7\n7\n", stdout: "isosceles", hidden: true },
    ],
    solution: md`
a = int(input())
b = int(input())
c = int(input())
if a >= b + c or b >= a + c or c >= a + b:
    print("invalid")
elif a == b == c:
    print("equilateral")
elif a == b or b == c or a == c:
    print("isosceles")
else:
    print("scalene")`,
    hints: ["Check invalid first: otherwise 1, 2, 3 would count as scalene.", "Python allows chained comparisons: a == b == c."],
  },
  {
    id: "py-cond-ticket",
    conceptId: "py-conditionals",
    type: "program",
    title: "Ticket prices",
    difficulty: 2,
    prompt: md`Read an age. Under 5 rides free (print ´0´), under 18 pays ´8´, 65 or over pays ´10´, everyone else pays ´15´.`,
    starter: md`
age = int(input())
`,
    tests: [
      { stdin: "3\n", stdout: "0" },
      { stdin: "12\n", stdout: "8" },
      { stdin: "40\n", stdout: "15" },
      { stdin: "70\n", stdout: "10" },
      { stdin: "5\n", stdout: "8", hidden: true },
      { stdin: "65\n", stdout: "10", hidden: true },
      { stdin: "18\n", stdout: "15", hidden: true },
    ],
    solution: md`
age = int(input())
if age < 5:
    print(0)
elif age < 18:
    print(8)
elif age >= 65:
    print(10)
else:
    print(15)`,
    hints: ["Check the boundaries: is 5 free? Is 18 a child?"],
  },

  // ── Loops ─────────────────────────────────────────────────────────────
  {
    id: "py-loop-predict",
    conceptId: "py-loops",
    type: "predict",
    title: "A growing pattern",
    difficulty: 1,
    prompt: md`Type exactly what this prints. (Multiplying a string repeats it.)`,
    code: md`
for i in range(1, 4):
    print(i * "*")`,
    output: md`
*
**
***`,
    hints: ["range(1, 4) gives 1, 2, 3: it stops before 4."],
  },
  {
    id: "py-loop-sum",
    conceptId: "py-loops",
    type: "program",
    title: "Add up 1 to n",
    difficulty: 1,
    prompt: md`Read n and print 1 + 2 + … + n using a loop.`,
    starter: md`
n = int(input())
total = 0
`,
    tests: [
      { stdin: "5\n", stdout: "15" },
      { stdin: "1\n", stdout: "1" },
      { stdin: "100\n", stdout: "5050", hidden: true },
      { stdin: "0\n", stdout: "0", hidden: true },
    ],
    forbid: [{ pattern: "sum\\(", message: "Practise the loop: build the total yourself instead of calling sum()." }],
    solution: md`
n = int(input())
total = 0
for i in range(1, n + 1):
    total += i
print(total)`,
    hints: ["range(1, n + 1) goes from 1 up to and including n.", "Inside the loop: total += i. After the loop: print(total)."],
  },
  {
    id: "py-loop-fizzbuzz",
    conceptId: "py-loops",
    type: "program",
    title: "FizzBuzz",
    difficulty: 2,
    prompt: md`Read n and print FizzBuzz for every number from 1 to n, one per line.`,
    starter: md`
n = int(input())
`,
    tests: [
      { stdin: "5\n", stdout: "1\n2\nFizz\n4\nBuzz" },
      { stdin: "15\n", stdout: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz" },
      { stdin: "1\n", stdout: "1", hidden: true },
    ],
    solution: md`
n = int(input())
for i in range(1, n + 1):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`,
    hints: ["Put the one-number FizzBuzz inside a for loop.", "Use the loop variable, not n, inside the loop."],
  },
  {
    id: "py-loop-fix",
    conceptId: "py-loops",
    type: "program",
    title: "Fix: count to n",
    difficulty: 1,
    prompt: md`This should print the numbers 1 to n, one per line, but it's off. Fix it.`,
    starter: md`
n = int(input())
for i in range(n):
    print(i)`,
    tests: [
      { stdin: "3\n", stdout: "1\n2\n3" },
      { stdin: "1\n", stdout: "1", hidden: true },
    ],
    solution: md`
n = int(input())
for i in range(1, n + 1):
    print(i)`,
    hints: ["range(n) gives 0 to n - 1.", "You want to start at 1 and include n."],
    explanation: md`Off-by-one errors are the most common bug in programming. ´range(a, b)´ includes a and excludes b, so 1 to n is ´range(1, n + 1)´.`,
  },
  {
    id: "py-loop-vowels",
    conceptId: "py-loops",
    type: "parsons",
    title: "Count the vowels",
    difficulty: 2,
    prompt: md`Arrange the lines to count the vowels in a word (it should print 5).`,
    lines: ['word = "education"', "count = 0", "for ch in word:", '    if ch in "aeiou":', "        count += 1", "print(count)"],
    distractors: ["    count = 0", "        print(count)"],
    output: "5",
    hints: ["Start the counter before the loop.", "Print once, after the loop has finished."],
  },
  {
    id: "py-loop-digits",
    conceptId: "py-loops",
    type: "program",
    title: "Digit sum with while",
    difficulty: 2,
    prompt: md`Read a non-negative whole number and print the sum of its digits, using a ´while´ loop with ´% 10´ and ´// 10´ (not strings).`,
    starter: md`
n = int(input())
total = 0
`,
    tests: [
      { stdin: "472\n", stdout: "13" },
      { stdin: "9\n", stdout: "9" },
      { stdin: "1000001\n", stdout: "2", hidden: true },
      { stdin: "0\n", stdout: "0", hidden: true },
    ],
    forbid: [{ pattern: "str\\(", message: "Use arithmetic (% 10 and // 10) rather than converting to a string." }],
    solution: md`
n = int(input())
total = 0
while n > 0:
    total += n % 10
    n //= 10
print(total)`,
    hints: ["n % 10 is the last digit; n //= 10 removes it.", "Repeat while n > 0."],
  },
  {
    id: "py-loop-triangle",
    conceptId: "py-loops",
    type: "program",
    title: "Number triangle",
    difficulty: 2,
    prompt: md`
Read n and print n rows; row k lists 1 to k separated by spaces. For 3:

´´´text
1
1 2
1 2 3
´´´`,
    starter: md`
n = int(input())
`,
    tests: [
      { stdin: "3\n", stdout: "1\n1 2\n1 2 3" },
      { stdin: "1\n", stdout: "1" },
      { stdin: "5\n", stdout: "1\n1 2\n1 2 3\n1 2 3 4\n1 2 3 4 5", hidden: true },
    ],
    solution: md`
n = int(input())
for row in range(1, n + 1):
    line = ""
    for k in range(1, row + 1):
        line += str(k) + " "
    print(line.strip())`,
    hints: ["Use a loop inside a loop: the outer picks the row, the inner builds it.", 'print(*range(1, row + 1)) is a shortcut, if you know about * unpacking.'],
  },
  {
    id: "py-loop-collatz",
    conceptId: "py-loops",
    type: "program",
    title: "Collatz steps",
    difficulty: 2,
    prompt: md`Start from n. If it's even, halve it; if odd, make it 3n + 1. Count the steps until it reaches 1, and print the count.`,
    starter: md`
n = int(input())
steps = 0
`,
    tests: [
      { stdin: "6\n", stdout: "8" },
      { stdin: "1\n", stdout: "0" },
      { stdin: "27\n", stdout: "111", hidden: true },
    ],
    solution: md`
n = int(input())
steps = 0
while n != 1:
    if n % 2 == 0:
        n //= 2
    else:
        n = 3 * n + 1
    steps += 1
print(steps)`,
    hints: ["You don't know how many steps in advance: that's a while loop.", "Use //= so n stays a whole number."],
  },

  // ── Functions ─────────────────────────────────────────────────────────
  {
    id: "py-fn-predict",
    conceptId: "py-functions",
    type: "predict",
    title: "Defaults and returns",
    difficulty: 1,
    prompt: md`Type exactly what this prints.`,
    code: md`
def area(width, height=2):
    return width * height

def shout(text):
    print(text.upper())

print(area(3), area(3, 4))
result = shout("hi")
print(result)`,
    output: md`
6 12
HI
None`,
    hints: ["height=2 is used when no second argument is given.", "shout prints but doesn't return anything."],
    explanation: md`A function without ´return´ gives back ´None´. Printing shows something on screen; returning hands a value back to the caller. They are different things.`,
  },
  {
    id: "py-fn-even",
    conceptId: "py-functions",
    type: "function",
    title: "is_even",
    difficulty: 1,
    prompt: md`Write ´is_even(n)´ that **returns** ´True´ when n is even and ´False´ otherwise.`,
    signature: { name: "is_even", params: [{ name: "n", type: "int" }], returns: "bool" },
    tests: [
      { args: [4], expected: true },
      { args: [7], expected: false },
      { args: [0], expected: true },
      { args: [-3], expected: false, hidden: true },
      { args: [1000001], expected: false, hidden: true },
    ],
    solutions: { python: md`
def is_even(n):
    return n % 2 == 0` },
    hints: ["n % 2 == 0 is already True or False.", "return n % 2 == 0"],
  },
  {
    id: "py-fn-max3",
    conceptId: "py-functions",
    type: "function",
    title: "Largest of three",
    difficulty: 1,
    prompt: md`Write ´largest(a, b, c)´ that returns the largest of three numbers, using ´if´ statements (not the built-in ´max´).`,
    signature: { name: "largest", params: [{ name: "a", type: "int" }, { name: "b", type: "int" }, { name: "c", type: "int" }], returns: "int" },
    tests: [
      { args: [1, 2, 3], expected: 3 },
      { args: [9, 2, 3], expected: 9 },
      { args: [1, 8, 3], expected: 8 },
      { args: [5, 5, 1], expected: 5, hidden: true },
      { args: [-4, -9, -7], expected: -4, hidden: true },
    ],
    forbid: [{ pattern: "max\\(", message: "Practise the logic: compare the values with if instead of calling max()." }],
    solutions: { python: md`
def largest(a, b, c):
    best = a
    if b > best:
        best = b
    if c > best:
        best = c
    return best` },
    hints: ["Keep the best value so far in a variable.", "Compare it with each of the others in turn."],
  },
  {
    id: "py-fn-fix-vowels",
    conceptId: "py-functions",
    type: "function",
    fix: true,
    title: "Fix: print isn't return",
    difficulty: 1,
    prompt: md`´count_vowels´ prints the right number, but the tests get ´None´. Fix it so it **returns** the count.`,
    signature: { name: "count_vowels", params: [{ name: "word", type: "str" }], returns: "int" },
    starter: {
      python: md`
def count_vowels(word):
    count = 0
    for ch in word.lower():
        if ch in "aeiou":
            count += 1
    print(count)`,
    },
    tests: [
      { args: ["education"], expected: 5 },
      { args: ["rhythm"], expected: 0 },
      { args: ["AEIOU"], expected: 5, hidden: true },
    ],
    solutions: { python: md`
def count_vowels(word):
    count = 0
    for ch in word.lower():
        if ch in "aeiou":
            count += 1
    return count` },
    hints: ["What does a function give back when it has no return statement?", "Replace print(count) with return count."],
  },
  {
    id: "py-fn-temp",
    conceptId: "py-functions",
    type: "function",
    title: "Temperature converter",
    difficulty: 1,
    prompt: md`Write ´to_fahrenheit(celsius)´ that returns the temperature in Fahrenheit (C × 9/5 + 32). Don't round.`,
    signature: { name: "to_fahrenheit", params: [{ name: "celsius", type: "float" }], returns: "float" },
    tests: [
      { args: [0], expected: 32 },
      { args: [100], expected: 212 },
      { args: [-40], expected: -40 },
      { args: [37.5], expected: 99.5, hidden: true },
    ],
    compare: { mode: "float" },
    solutions: { python: md`
def to_fahrenheit(celsius):
    return celsius * 9 / 5 + 32` },
    hints: ["return celsius * 9 / 5 + 32"],
  },
  {
    id: "py-fn-factorial-parsons",
    conceptId: "py-functions",
    type: "parsons",
    title: "Factorial with a loop",
    difficulty: 2,
    prompt: md`Arrange the lines into a function that returns n! (n × (n−1) × … × 1), then print ´factorial(5)´.`,
    lines: ["def factorial(n):", "    result = 1", "    for k in range(2, n + 1):", "        result *= k", "    return result", "print(factorial(5))"],
    distractors: ["        return result", "    result = 0"],
    output: "120",
    hints: ["Return after the loop has finished, not inside it.", "Start a product at 1, not 0."],
  },
  {
    id: "py-fn-prime",
    conceptId: "py-functions",
    type: "function",
    title: "is_prime",
    difficulty: 2,
    prompt: md`Write ´is_prime(n)´: True if n is a prime number (divisible only by 1 and itself; 0 and 1 are not prime). Checking divisors up to √n is enough.`,
    signature: { name: "is_prime", params: [{ name: "n", type: "int" }], returns: "bool" },
    tests: [
      { args: [2], expected: true },
      { args: [15], expected: false },
      { args: [17], expected: true },
      { args: [1], expected: false },
      { args: [0], expected: false, hidden: true },
      { args: [97], expected: true, hidden: true },
      { args: [7919], expected: true, hidden: true },
      { args: [7917], expected: false, hidden: true },
    ],
    solutions: { python: md`
def is_prime(n):
    if n < 2:
        return False
    d = 2
    while d * d <= n:
        if n % d == 0:
            return False
        d += 1
    return True` },
    hints: ["Handle n < 2 first.", "Return False as soon as you find a divisor; return True after the loop.", "while d * d <= n checks divisors up to the square root."],
  },
  {
    id: "py-fn-grade",
    conceptId: "py-functions",
    type: "function",
    title: "Letter grade",
    difficulty: 1,
    prompt: md`Write ´grade(score)´ returning ´"A"´ (90+), ´"B"´ (70–89), ´"C"´ (50–69) or ´"F"´.`,
    signature: { name: "grade", params: [{ name: "score", type: "int" }], returns: "str" },
    tests: [
      { args: [95], expected: "A" },
      { args: [70], expected: "B" },
      { args: [69], expected: "C" },
      { args: [0], expected: "F" },
      { args: [90], expected: "A", hidden: true },
      { args: [50], expected: "C", hidden: true },
    ],
    solutions: { python: md`
def grade(score):
    if score >= 90:
        return "A"
    if score >= 70:
        return "B"
    if score >= 50:
        return "C"
    return "F"` },
    hints: ["return ends the function, so after a return you don't need elif."],
  },
  {
    id: "py-fn-count-digits",
    conceptId: "py-functions",
    type: "function",
    title: "Count the digits",
    difficulty: 2,
    prompt: md`Write ´count_digits(n)´ for a non-negative whole number. ´count_digits(0)´ is 1.`,
    signature: { name: "count_digits", params: [{ name: "n", type: "int" }], returns: "int" },
    tests: [
      { args: [12345], expected: 5 },
      { args: [7], expected: 1 },
      { args: [0], expected: 1 },
      { args: [1000000], expected: 7, hidden: true },
    ],
    solutions: { python: md`
def count_digits(n):
    count = 1
    while n >= 10:
        n //= 10
        count += 1
    return count` },
    hints: ["Either loop with //= 10, or use len(str(n)).", "Make sure 0 gives 1."],
  },
];

export const lessons: CodeLesson[] = [
  {
    conceptId: "py-first-program",
    language: "python",
    minutes: 20,
    objective: "Run Python code, print text and numbers, and read an error message without panic.",
    stages: [
      {
        kind: "read",
        title: "A program is a list of instructions",
        body: md`
Python runs your code **one line at a time, from top to bottom**. The simplest instruction is ´print´, which shows a value.

Run the example below (the **Run** button, or Ctrl+Enter). Then change it: edit the text, add a line, and run it again. You can't break anything.

´´´python
print("Hello, world!")
print("Python runs these lines", "from top to bottom.")
# A line starting with # is a comment. Python ignores it.
print(7 * 6)
´´´

Two things to notice:

- Text goes inside **quotes**: ´"Hello"´. Python calls a piece of text a **string**.
- Without quotes, Python **evaluates** what you wrote: ´7 * 6´ becomes ´42´.`,
        question: {
          type: "choice",
          prompt: "Which line prints the number 10?",
          options: ["print(5 + 5)", 'print("5 + 5")', 'print("10" + "")', "print(5, 5)"],
          explanation: "Only print(5 + 5) does arithmetic. The quoted versions are text.",
        },
      },
      { kind: "predict", title: "Predict, then run", exerciseId: "py-first-predict", intro: md`Programmers read code and predict what it does. Commit to an answer before you see the output: getting it wrong is how you learn.` },
      {
        kind: "read",
        title: "Errors are messages, not failures",
        body: md`
This code is broken on purpose. Run it and read what Python says.

´´´python error
print("Hello"
´´´

Python stops at the first problem and tells you the **line** and the **kind** of error. Below the error you'll see a plain-language explanation. Fix the code (add the missing ´)´) and run it again.

Everyone who programs sees errors all day. Reading them carefully is a skill, and you start practising it now.`,
      },
      { kind: "parsons", title: "Order matters", exerciseId: "py-first-parsons" },
      { kind: "exercise", title: "Your first program", exerciseId: "py-first-hello" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-first-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`In your own words: how does Python run a program, and what is the difference between ´print("5 + 5")´ and ´print(5 + 5)´?`,
        keyIdeas: ["Lines run one at a time, top to bottom", "Quotes make text (a string) that is printed as written", "Without quotes Python evaluates the expression first"],
        modelAnswer: md`Python executes the lines in order from the top. ´print("5 + 5")´ prints the text exactly as written because the quotes make it a string, while ´print(5 + 5)´ first evaluates the arithmetic and prints 10.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-first-box", "py-first-predict-2"], pass: 1 },
    ],
  },
  {
    conceptId: "py-variables",
    language: "python",
    minutes: 25,
    objective: "Store values in variables, know their types, convert between them, and read input.",
    stages: [
      {
        kind: "read",
        title: "Variables are names for values",
        body: md`
´=´ in Python is **assignment**, not "equals". ´score = 10´ means *make the name ´score´ refer to the value 10*. The right side is worked out first, then the name on the left is pointed at the result.

´´´python
score = 10
score = score + 5     # work out score + 5 (15), then point score at it
name = "Ada"
print(name, "has", score, "points")
´´´

Names can use letters, digits and underscores, but can't start with a digit. By convention Python uses ´snake_case´: ´total_price´, not ´totalPrice´.

Press **Step through** on the example to watch each variable change line by line.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-var-predict" },
      {
        kind: "read",
        title: "Every value has a type",
        body: md`
The four basic types:

| Type | Examples | Used for |
|---|---|---|
| ´int´ | ´42´, ´-7´, ´0´ | whole numbers |
| ´float´ | ´3.14´, ´2.0´ | numbers with a decimal point |
| ´str´ | ´"hi"´, ´'42'´ | text |
| ´bool´ | ´True´, ´False´ | yes/no facts |

The type decides what an operation means: ´+´ adds numbers but **joins** strings. Mixing them is an error. Convert with ´int()´, ´float()´ and ´str()´:

´´´python
age_text = "20"
print(type(age_text))
age = int(age_text)
print(age + 1)
print("Age: " + str(age))
´´´

´input()´ reads one line of text typed by the user, and it is **always a string**, even if it looks like a number. In the examples, type the input in the **Input** box before running.

´´´python
name = input()
print("Hello,", name)
´´´`,
        question: {
          type: "choice",
          prompt: 'What does int("4") + int("5") give?',
          options: ["9", '"45"', "45", "An error"],
          explanation: "Both strings are converted to numbers first, then added.",
        },
      },
      { kind: "parsons", title: "Swap", exerciseId: "py-var-swap" },
      { kind: "exercise", title: "Input and output", exerciseId: "py-var-age" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-var-fix" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`What does ´=´ do in Python? Why does ´"3" + "4"´ give ´"34"´, and how would you add them as numbers?`,
        keyIdeas: ["= assigns: evaluates the right side and names the result", "Strings and numbers are different types", "+ joins strings", "Convert with int() to add as numbers"],
        modelAnswer: md`´=´ evaluates the right-hand side and makes the name on the left refer to that value; it isn't a statement of equality. "3" and "4" are strings, and ´+´ joins strings, giving "34". To add them as numbers, convert first: ´int("3") + int("4")´ is 7.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-var-sum", "py-var-types-predict"], pass: 1 },
    ],
  },
  {
    conceptId: "py-arithmetic",
    language: "python",
    minutes: 25,
    objective: "Use Python's arithmetic operators, including floor division and remainder, and know their precedence.",
    stages: [
      {
        kind: "read",
        title: "Seven operators",
        body: md`
| Operator | Meaning | Example | Result |
|---|---|---|---|
| ´+´ ´-´ ´*´ | add, subtract, multiply | ´7 * 3´ | ´21´ |
| ´/´ | divide (always a float) | ´7 / 2´ | ´3.5´ |
| ´//´ | floor division: divide and round **down** | ´7 // 2´ | ´3´ |
| ´%´ | remainder (modulo) | ´7 % 2´ | ´1´ |
| ´**´ | power | ´2 ** 10´ | ´1024´ |

Precedence follows maths: ´**´ first, then ´* / // %´, then ´+ -´. Use brackets whenever it helps a reader.

´´´python
print(7 / 2, 7 // 2, 7 % 2)
print(2 + 3 * 4, (2 + 3) * 4)
import math
print(math.sqrt(2), round(math.pi, 3))
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-arith-predict" },
      {
        kind: "read",
        title: "What % is good for",
        body: md`
The remainder operator answers surprisingly many questions:

- **Even or odd?** ´n % 2 == 0´ means even.
- **Last digit:** ´n % 10´. Drop the last digit with ´n // 10´.
- **Wrapping around:** hours on a clock: ´(hour + 5) % 24´.
- **Splitting units:** 135 minutes is ´135 // 60´ hours and ´135 % 60´ minutes.

´´´python
minutes = 135
print(minutes // 60, "h", minutes % 60, "min")
hour = 22
print("In 5 hours it will be", (hour + 5) % 24)
´´´`,
      },
      { kind: "exercise", title: "Split the minutes", exerciseId: "py-arith-time" },
      { kind: "parsons", title: "Digits", exerciseId: "py-arith-digits" },
      { kind: "exercise", title: "A formula", exerciseId: "py-arith-temp" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain what ´//´ and ´%´ do, and how you would use them to get the last digit of a number and to remove it.`,
        keyIdeas: ["// divides and rounds down", "% gives the remainder", "n % 10 is the last digit", "n // 10 removes the last digit"],
        modelAnswer: md`´a // b´ divides and rounds down to a whole number; ´a % b´ is what's left over. For a whole number n, ´n % 10´ is its last digit and ´n // 10´ is the number with that digit removed.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-arith-hms", "py-arith-precedence"], pass: 1 },
    ],
  },
  {
    conceptId: "py-strings",
    language: "python",
    minutes: 30,
    objective: "Index, slice and transform strings, and build output with f-strings.",
    stages: [
      {
        kind: "read",
        title: "Strings are sequences",
        body: md`
A string is a sequence of characters, numbered from **0**. Negative indices count from the end.

´´´text
 c  o  n  t  i  n  u  u  m
 0  1  2  3  4  5  6  7  8
-9 -8 -7 -6 -5 -4 -3 -2 -1
´´´

A **slice** ´s[start:stop]´ takes characters from start up to, but not including, stop. Leave either out to go to the edge, and add a step with ´s[start:stop:step]´.

´´´python
s = "continuum"
print(s[0], s[-1])
print(s[0:4], s[4:], s[:3])
print(s[::-1])      # step -1: reversed
print(len(s))
´´´

Strings can't be changed in place (they are **immutable**): methods like ´upper()´ return a *new* string.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-str-predict" },
      {
        kind: "read",
        title: "Methods and f-strings",
        body: md`
Useful methods: ´lower()´, ´upper()´, ´strip()´ (remove surrounding spaces), ´replace(a, b)´, ´split()´ (into a list of words), ´"-".join(words)´, ´find(x)´, ´count(x)´, ´startswith(x)´. The ´in´ operator tests for a substring.

An **f-string** fills values into text: put ´f´ before the quote and expressions in braces. ´:.2f´ formats a number with 2 decimals.

´´´python
name = "  Ada Lovelace "
clean = name.strip()
print(clean.upper(), clean.split())
price = 3.5
print(f"{clean} owes {price * 3:.2f}")
print("love" in clean.lower())
´´´`,
      },
      { kind: "parsons", title: "Build a greeting", exerciseId: "py-str-parsons" },
      { kind: "exercise", title: "Initials", exerciseId: "py-str-initials" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-str-fix" },
      { kind: "exercise", title: "Palindromes", exerciseId: "py-str-palindrome" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain how indexing and slicing work, including negative indices and why ´s[2:5]´ has 3 characters.`,
        keyIdeas: ["Indices start at 0", "Negative indices count from the end; -1 is last", "A slice includes start and excludes stop", "Length of a slice is stop minus start"],
        modelAnswer: md`Each character has an index starting at 0; -1 is the last character, -2 the one before. ´s[a:b]´ takes characters from index a up to but not including b, so it has b − a characters: ´s[2:5]´ is indices 2, 3 and 4.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-str-title", "py-str-methods-predict"], pass: 1 },
    ],
  },
  {
    conceptId: "py-conditionals",
    language: "python",
    minutes: 30,
    objective: "Write conditions with comparisons and and/or/not, and choose between branches with if, elif and else.",
    stages: [
      {
        kind: "read",
        title: "Making decisions",
        body: md`
Comparisons give a ´bool´: ´==´ (equal), ´!=´ (not equal), ´<´, ´<=´, ´>´, ´>=´. Note ´==´ compares while ´=´ assigns.

´if´ runs its **indented block** only when the condition is true. ´elif´ ("else if") and ´else´ add alternatives; Python takes the **first** branch whose condition is true and skips the rest.

´´´python
temperature = 18
if temperature > 25:
    print("hot")
elif temperature > 15:
    print("mild")
else:
    print("cold")
print("done")   # not indented: always runs
´´´

The colon ´:´ and the indentation (4 spaces) are how Python knows which lines belong to which branch.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-cond-predict" },
      {
        kind: "read",
        title: "Combining conditions",
        body: md`
´and´ needs both sides true, ´or´ needs at least one, ´not´ flips a value. Python also allows chained comparisons like ´0 <= x < 10´.

´´´python
age = 16
has_ticket = True
if age >= 12 and has_ticket:
    print("you can go in")
if not has_ticket or age < 12:
    print("sorry")
x = 7
print(0 <= x < 10)
´´´

**Order matters in an elif chain.** If an earlier condition is also true for a case meant for a later branch, the later branch is never reached. Check the most specific case first.`,
      },
      { kind: "parsons", title: "Arrange the branches", exerciseId: "py-cond-parsons" },
      { kind: "exercise", title: "FizzBuzz, one number", exerciseId: "py-cond-fizzbuzz-one" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-cond-fix-grades" },
      { kind: "exercise", title: "Leap years", exerciseId: "py-cond-leap" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Why does the order of conditions in an ´if/elif´ chain matter? Use the grade-band bug as an example.`,
        keyIdeas: ["Only the first true branch runs", "A broad condition placed first captures cases meant for later branches", "Order from most specific (or highest band) to most general"],
        modelAnswer: md`Python checks conditions top to bottom and runs only the first true branch. If ´score >= 50´ comes first, a score of 95 matches it and gets a C; the A branch is never reached. Checking 90, then 70, then 50 puts each score in the right band.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-cond-triangle", "py-cond-ticket"], pass: 1 },
    ],
  },
  {
    conceptId: "py-loops",
    language: "python",
    minutes: 35,
    objective: "Repeat work with for and while loops, use range correctly, and build results with accumulators.",
    stages: [
      {
        kind: "read",
        title: "for and range",
        body: md`
A ´for´ loop runs its block once for each item in a sequence. ´range(stop)´, ´range(start, stop)´ and ´range(start, stop, step)´ make sequences of numbers; like slices, they **stop before** ´stop´.

´´´python
for letter in "abc":
    print(letter)
for i in range(3):
    print("round", i)
print(list(range(2, 11, 3)))
´´´

The **accumulator** pattern builds a result as the loop runs: start with an empty value before the loop, update it inside, use it after. Press **Step through** to watch ´total´ grow.

´´´python
total = 0
for n in range(1, 6):
    total += n      # same as total = total + n
print(total)
´´´`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-loop-predict" },
      {
        kind: "read",
        title: "while, break and continue",
        body: md`
A ´while´ loop repeats as long as its condition is true: use it when you don't know in advance how many times. Make sure something inside changes the condition, or it loops forever (the sandbox stops it after a few seconds).

´´´python
n = 1
while n < 100:
    n *= 2
print(n)

for word in ["apple", "skip", "pear", "stop", "plum"]:
    if word == "skip":
        continue      # jump to the next item
    if word == "stop":
        break         # leave the loop
    print(word)
´´´`,
        question: {
          type: "choice",
          prompt: "How many times does `for i in range(2, 8, 2):` run?",
          options: ["3", "4", "6", "8"],
          explanation: "It gives 2, 4, 6 and stops before 8.",
        },
      },
      { kind: "exercise", title: "Accumulate", exerciseId: "py-loop-sum" },
      { kind: "parsons", title: "Count with a loop", exerciseId: "py-loop-vowels" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-loop-fix" },
      { kind: "exercise", title: "FizzBuzz", exerciseId: "py-loop-fizzbuzz" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`When would you use a ´while´ loop instead of a ´for´ loop? Describe the accumulator pattern with an example.`,
        keyIdeas: ["for goes through a known sequence or range", "while repeats until a condition changes, when the count isn't known", "Accumulator: initialise before the loop, update inside, use after"],
        modelAnswer: md`´for´ fits when you're stepping through a known sequence or range; ´while´ fits when you repeat until something happens and don't know how many steps it takes (like halving until a number reaches 1). An accumulator starts before the loop (´total = 0´), is updated each pass (´total += x´) and holds the result after the loop.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-loop-digits", "py-loop-triangle", "py-loop-collatz"], pass: 2 / 3 },
    ],
  },
  {
    conceptId: "py-functions",
    language: "python",
    minutes: 35,
    objective: "Define functions with parameters and return values, and understand print versus return and local scope.",
    stages: [
      {
        kind: "read",
        title: "Packaging code under a name",
        body: md`
´def´ defines a function: a named block of code that takes **parameters** and can ´return´ a result. Defining it doesn't run it; **calling** it does.

´´´python
def greet(name):
    return "Hello, " + name + "!"

message = greet("Ada")     # call: name is "Ada" inside the function
print(message)
print(greet("Grace"))
´´´

From now on most exercises ask for a **function**. The tests call your function with different inputs and check what it *returns*, the same way professional code is tested.`,
      },
      { kind: "predict", title: "Predict", exerciseId: "py-fn-predict" },
      {
        kind: "read",
        title: "Print versus return, and scope",
        body: md`
- ´print´ shows a value on screen. The caller gets nothing back.
- ´return´ hands a value back to the caller, and **ends the function immediately**.

Variables created inside a function are **local**: they exist only while it runs. Pass information in through parameters and get it out with return.

´´´python
def add(a, b):
    result = a + b
    return result

total = add(2, 3) + add(10, 20)
print(total)
# print(result)  # uncomment: NameError, result only existed inside add
´´´

Default values make parameters optional: ´def power(x, exponent=2):´.`,
      },
      { kind: "exercise", title: "Your first function", exerciseId: "py-fn-even" },
      { kind: "exercise", title: "Debugging", exerciseId: "py-fn-fix-vowels" },
      { kind: "parsons", title: "A loop in a function", exerciseId: "py-fn-factorial-parsons" },
      { kind: "exercise", title: "Logic in a function", exerciseId: "py-fn-max3" },
      {
        kind: "recall",
        title: "Explain it back",
        prompt: md`Explain the difference between ´print´ and ´return´ in a function, and what a function returns if it has no return statement.`,
        keyIdeas: ["print shows output but gives nothing back", "return sends a value back to the caller and ends the function", "No return means the function returns None"],
        modelAnswer: md`´print´ writes to the screen for a human; the caller can't use it. ´return´ passes a value back to whoever called the function so it can be stored or used, and stops the function there. A function that never returns gives back ´None´.`,
      },
      { kind: "checkpoint", title: "Checkpoint", exerciseIds: ["py-fn-prime", "py-fn-grade", "py-fn-count-digits"], pass: 2 / 3 },
    ],
  },
];
