/**
 * Content model for coding tracks.
 *
 * Code exercises are checked by running the learner's code against tests in a
 * sandboxed Web Worker (see src/lib/code). Everything here is plain data plus
 * a few pure functions (input generators, validators), so every exercise and
 * every reference solution can be run in CI (tests/unit/code-content.test.ts).
 */

import type { ChoiceQuestion, Markdown, ProblemKind, Rng } from "../types";

export type CodeLanguage = "python" | "javascript" | "typescript";

export const LANGUAGES: Record<CodeLanguage, { name: string; short: string; note?: string }> = {
  python: { name: "Python", short: "PY" },
  javascript: { name: "JavaScript", short: "JS" },
  typescript: { name: "TypeScript", short: "TS", note: "Types are removed before running; they are not type-checked." },
};

/**
 * Value types used in function signatures. Arguments and results cross the
 * sandbox boundary as JSON; ListNode and TreeNode are converted from and to
 * LeetCode-style arrays ([1,2,3] and level order with nulls).
 */
export type ValueType =
  | "int"
  | "float"
  | "str"
  | "bool"
  | "int[]"
  | "float[]"
  | "str[]"
  | "bool[]"
  | "int[][]"
  | "str[][]"
  | "dict"
  | "any"
  | "ListNode"
  | "TreeNode"
  | "ListNode[]"
  | "void";

export interface Param {
  name: string;
  type: ValueType;
}

/** A function signature. `name` and param names are snake_case; JS/TS use camelCase. */
export interface Signature {
  name: string;
  params: Param[];
  returns: ValueType;
}

export interface FunctionTest {
  args: unknown[];
  /** Expected return value, or the expected final value of the mutated argument. */
  expected?: unknown;
  /** Hidden tests run on Submit only, and their inputs are not shown until after. */
  hidden?: boolean;
  /** Short description shown when this test fails, e.g. "empty list". */
  note?: string;
}

export interface CompareSpec {
  /**
   * exact: deep equality (floats within 1e-9 relative).
   * unordered: the top-level list may be in any order.
   * unordered-deep: lists at every level may be in any order (e.g. groups of anagrams).
   * float: numbers within `tol` (default 1e-6 relative).
   */
  mode?: "exact" | "unordered" | "unordered-deep" | "float";
  tol?: number;
}

/**
 * Efficiency check. Inputs are generated at growing sizes, the call is timed
 * in the sandbox, and the growth exponent is estimated from a log–log fit.
 */
export interface PerfSpec {
  gen: (n: number, rng: Rng) => unknown[];
  /** Input sizes for Python, increasing. JavaScript uses sizes × `jsScale` (default 8). */
  sizes: number[];
  jsScale?: number;
  /** Human-readable target, e.g. "O(n)". */
  target: string;
  /** Largest acceptable empirical growth exponent, e.g. 1.35 for O(n) or O(n log n). */
  maxExponent: number;
  /** A call at the largest size must finish within this many ms (Python; JS gets a fifth). */
  limitMs: number;
}

export interface Forbid {
  /** Regular expression source tested against the code. */
  pattern: string;
  message: string;
}

interface ExerciseBase {
  id: string;
  conceptId: string;
  title: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** "transfer" exercises apply the concept in an unfamiliar setting. */
  kind?: ProblemKind;
  prompt: Markdown;
  /** Hint ladder: each hint gives a little more away. */
  hints: string[];
  /** Walkthrough shown after solving (or after giving up). */
  explanation?: Markdown;
  /** Topic tags shown in the problem set, e.g. "hash map". */
  tags?: string[];
}

/** Write (or fix) a function; checked against tests, optionally for efficiency. */
export interface FunctionExercise extends ExerciseBase {
  type: "function";
  signature: Signature;
  /** Languages this exercise can be solved in. Default: Python only. */
  languages?: CodeLanguage[];
  /** Starter code per language; generated from the signature when absent. */
  starter?: Partial<Record<CodeLanguage, string>>;
  /** A fix-the-bug exercise: the starter is a buggy solution. */
  fix?: boolean;
  tests: FunctionTest[];
  compare?: CompareSpec;
  /** Custom check for problems with many valid answers; return true or a reason. */
  validate?: (args: unknown[], output: unknown) => true | string;
  /** Index of an argument the function must modify in place (returns: "void"). */
  mutates?: number;
  perf?: PerfSpec;
  forbid?: Forbid[];
  /** Reference solutions. Python is required; JS is required when JS is offered. */
  solutions: Partial<Record<CodeLanguage, string>>;
  /** A correct but too slow solution; CI checks that the efficiency check rejects it. */
  naive?: Partial<Record<CodeLanguage, string>>;
  complexity?: { time: string; space: string };
}

/** Design a class (LeetCode "design" problems); tests are sequences of calls. */
export interface ClassExercise extends ExerciseBase {
  type: "class";
  /** Class name, identical in every language. */
  className: string;
  /** Method names in snake_case (Python); JS/TS use camelCase. */
  methods: string[];
  languages?: CodeLanguage[];
  starter: Partial<Record<CodeLanguage, string>>;
  /** Each test: operations (first is the constructor), their arguments, expected outputs (null for void). */
  tests: { ops: string[]; args: unknown[][]; expected: unknown[]; hidden?: boolean; note?: string }[];
  perf?: PerfSpec;
  solutions: Partial<Record<CodeLanguage, string>>;
  naive?: Partial<Record<CodeLanguage, string>>;
  complexity?: { time: string; space: string };
}

/** Write a whole program; checked by its printed output. Python only. */
export interface ProgramExercise extends ExerciseBase {
  type: "program";
  starter: string;
  tests: { stdin?: string; stdout: string; hidden?: boolean; note?: string }[];
  forbid?: Forbid[];
  solution: string;
}

/** Read code and type exactly what it prints, before running it. */
export interface PredictExercise extends ExerciseBase {
  type: "predict";
  code: string;
  /** The exact output (verified against a real run in CI). */
  output: string;
}

/** Put scrambled lines in order (indentation is given). Checked by running the result. */
export interface ParsonsExercise extends ExerciseBase {
  type: "parsons";
  /** The lines of a correct program, in order. They are shown shuffled. */
  lines: string[];
  /** Plausible lines that do not belong. */
  distractors?: string[];
  /** Expected output of the assembled program. */
  output: string;
}

export type CodeExercise = FunctionExercise | ClassExercise | ProgramExercise | PredictExercise | ParsonsExercise;

// ---------------------------------------------------------------------------
// Lessons
// ---------------------------------------------------------------------------

/**
 * In `read` stages, fenced ```python blocks become editable, runnable
 * examples; use ```text for code that should only be shown.
 */
export type CodeStage =
  | { kind: "read"; title: string; body: Markdown; question?: ChoiceQuestion }
  | { kind: "predict"; title: string; exerciseId: string; intro?: Markdown }
  | { kind: "parsons"; title: string; exerciseId: string; intro?: Markdown }
  | { kind: "exercise"; title: string; exerciseId: string; intro?: Markdown }
  | { kind: "recall"; title: string; prompt: Markdown; keyIdeas: string[]; modelAnswer: Markdown }
  | {
      kind: "checkpoint";
      title: string;
      /** Exercises solved in order without the walkthrough; hints count against you. */
      exerciseIds: string[];
      /** Fraction that must pass first time, e.g. 2/3. */
      pass: number;
    };

export interface CodeLesson {
  conceptId: string;
  language: CodeLanguage;
  minutes: number;
  objective: string;
  stages: CodeStage[];
}

/** File extension used for editor tab names. */
export const FILE_EXT: Record<CodeLanguage, string> = { python: "py", javascript: "js", typescript: "ts" };
