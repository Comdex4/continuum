/**
 * Content model for Continuum.
 *
 * Authored content lives in TypeScript (not JSON) because problem templates need
 * real functions: parameter generators, solvers and misconception models.
 * Everything a learner sees is reproducible from (templateId, seed).
 */

export type SubjectId = "mathematics" | "physics" | "fluids" | "computation" | "aerospace" | "programming";

/** A galaxy in the knowledge universe. */
export interface Subject {
  id: SubjectId;
  name: string;
  description: string;
}

/** A solar system: a course or discipline within a subject. */
export interface Course {
  id: string;
  subject: SubjectId;
  name: string;
  /** Position in the demonstration syllabus (1–27), used for ordering ties. */
  order: number;
  description: string;
}

/**
 * Level is a rough academic level used for layout and for estimating effort.
 * 1 = secondary school, 2 = first-year university, 3 = second-year,
 * 4 = upper undergraduate, 5 = graduate.
 */
export type Level = 1 | 2 | 3 | 4 | 5;

/** A star: an individual concept. */
export interface Concept {
  id: string;
  title: string;
  course: string;
  level: Level;
  summary: string;
  /** Hard prerequisites: concepts that should be understood first. */
  prereqs: string[];
  /** Estimated minutes to learn to "familiar" (lesson + initial practice). */
  minutes: number;
  keywords: string[];
  /** Optional quick diagnostic question used by placement when no templates exist. */
  check?: ChoiceQuestion;
}

// ---------------------------------------------------------------------------
// Questions and answers
// ---------------------------------------------------------------------------

export interface ChoiceOption {
  text: string;
  correct?: boolean;
  /** Shown when this option is chosen. */
  feedback?: string;
  errorType?: ErrorType;
}

/**
 * Authoring convention: the correct option is written FIRST (or marked
 * `correct: true`). Options are shuffled deterministically for display.
 */
export interface ChoiceQuestion {
  type: "choice";
  prompt: string;
  options: (string | ChoiceOption)[];
  explanation?: string;
}

export function normalizeChoice(q: ChoiceQuestion): { options: ChoiceOption[]; correctIndex: number } {
  const options = q.options.map((o) => (typeof o === "string" ? { text: o } : o));
  const marked = options.findIndex((o) => o.correct);
  return { options, correctIndex: marked >= 0 ? marked : 0 };
}

export type ErrorType =
  | "arithmetic"
  | "algebraic"
  | "conceptual"
  | "assumption"
  | "unit"
  | "sign"
  | "magnitude"
  | "rounding"
  | "prerequisite"
  | "strategy"
  | "syntax"
  | "runtime"
  | "logic"
  | "efficiency"
  | "unknown";

export const ERROR_LABELS: Record<ErrorType, string> = {
  arithmetic: "Arithmetic slip",
  algebraic: "Algebraic manipulation",
  conceptual: "Conceptual misunderstanding",
  assumption: "Incorrect assumption",
  unit: "Unit conversion",
  sign: "Sign error",
  magnitude: "Order-of-magnitude error",
  rounding: "Precision / rounding",
  prerequisite: "Missing prerequisite",
  strategy: "Problem-solving strategy",
  syntax: "Code syntax",
  runtime: "Code crashed or hung",
  logic: "Wrong result from code",
  efficiency: "Too slow on large inputs",
  unknown: "Unclassified",
};

export type AnswerSpec =
  | {
      type: "numeric";
      value: number;
      /** Unit the canonical value is expressed in, mathjs syntax (e.g. "Pa", "m/s"). */
      unit?: string;
      /** Relative tolerance (default 0.01 = 1%). */
      relTol?: number;
      absTol?: number;
    }
  | {
      type: "expression";
      /** Canonical expression in mathjs syntax. */
      expr: string;
      variables: string[];
      /** Sampling range for each variable (default [0.5, 3]). */
      domain?: Record<string, [number, number]>;
      /** Accept answers that differ by an additive constant (antiderivatives). */
      upToConstant?: boolean;
    }
  | {
      type: "choice";
      options: string[];
      correctIndex: number;
      optionFeedback?: (string | undefined)[];
      optionErrorTypes?: (ErrorType | undefined)[];
      /**
       * Options have a natural order (e.g. laminar → transitional → turbulent)
       * and are shown as written. Otherwise they are shuffled per seed, so
       * authors can always write the correct option first.
       */
      ordered?: boolean;
    }
  | {
      type: "free";
      modelAnswer: string;
      keyIdeas: string[];
    };

/** A known wrong answer and the reasoning error that produces it. */
export interface Misconception {
  /** Numeric value (in the answer's unit) or expression (mathjs syntax). */
  value: number | string;
  errorType: ErrorType;
  message: string;
}

export interface ProblemInstance {
  prompt: string;
  answer: AnswerSpec;
  /** Hint ladder: each hint gives a little more away. */
  hints: string[];
  /** Full worked solution, one step per entry. */
  solution: string[];
  misconceptions?: Misconception[];
  /** Label for the answer input, e.g. "v₂ =". */
  answerLabel?: string;
}

export type ProblemKind = "standard" | "transfer" | "conceptual" | "estimation";

export interface ProblemTemplate {
  id: string;
  conceptId: string;
  kind: ProblemKind;
  /** 1 (routine) – 5 (hard). */
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Short description of the situation, used to vary context in selection. */
  context: string;
  /** Other concepts this template also exercises (transfer problems). */
  alsoExercises?: string[];
  generate: (rng: Rng) => ProblemInstance;
}

export interface Rng {
  next(): number;
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  /** Uniform value rounded to a "nice" number of significant figures. */
  nice(min: number, max: number, sig?: number): number;
}

// ---------------------------------------------------------------------------
// Lessons
// ---------------------------------------------------------------------------

/**
 * Body text is Markdown with LaTeX ($…$, $$…$$) and concept links:
 * [[concept-id]] or [[concept-id|label]]. Concept links open an
 * infinite-depth branch into that concept.
 */
export type Markdown = string;

export type LessonStage =
  | { kind: "motivation"; title: string; body: Markdown; question?: ChoiceQuestion }
  | { kind: "intuition"; title: string; body: Markdown; question?: ChoiceQuestion }
  | { kind: "formal"; title: string; body: Markdown; question?: ChoiceQuestion }
  | {
      kind: "visualize";
      title: string;
      simId: string;
      /** Initial parameters for the simulation. */
      params?: Record<string, number>;
      intro: Markdown;
      /** A prediction the learner must commit to before using the simulation. */
      prediction?: ChoiceQuestion;
      /** What to try and notice once the simulation is unlocked. */
      explore: Markdown;
    }
  | {
      kind: "worked";
      title: string;
      problem: Markdown;
      steps: { label: string; body: Markdown }[];
      takeaway?: Markdown;
    }
  | { kind: "guided"; title: string; templateId: string; intro?: Markdown }
  | { kind: "independent"; title: string; templateIds: string[]; intro?: Markdown }
  | {
      kind: "recall";
      title: string;
      prompt: Markdown;
      keyIdeas: string[];
      modelAnswer: Markdown;
    }
  | { kind: "application"; title: string; body: Markdown; question?: ChoiceQuestion }
  | {
      kind: "mastery";
      title: string;
      templateIds: string[];
      /** Number of problems drawn from templateIds. */
      count: number;
      /** Fraction correct required to pass (e.g. 2/3). */
      pass: number;
    };

export interface Lesson {
  conceptId: string;
  /** Estimated minutes to complete. */
  minutes: number;
  /** One sentence: what you'll be able to do after this lesson. */
  objective: string;
  stages: LessonStage[];
}
